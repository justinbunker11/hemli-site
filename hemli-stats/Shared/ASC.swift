import Foundation
import CryptoKit
import Compression

let appGroup = "group.com.justinbunker.hemlistats"
let hemliAppID = "6835571763"

struct Creds {
    static var store: UserDefaults { UserDefaults(suiteName: appGroup)! }
    static var issuer: String { get { store.string(forKey: "issuer") ?? "" } set { store.set(newValue, forKey: "issuer") } }
    static var keyID: String { get { store.string(forKey: "keyID") ?? "" } set { store.set(newValue, forKey: "keyID") } }
    static var vendor: String { get { store.string(forKey: "vendor") ?? "" } set { store.set(newValue, forKey: "vendor") } }
    static var pem: String { get { store.string(forKey: "pem") ?? "" } set { store.set(newValue, forKey: "pem") } }
    static var ready: Bool { !issuer.isEmpty && !keyID.isEmpty && !vendor.isEmpty && !pem.isEmpty }
}

struct DayCount: Codable, Identifiable { var id: String { day }; let day: String; let units: Int }

enum ASC {
    static func b64url(_ d: Data) -> String {
        d.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    static func jwt() throws -> String {
        let key = try P256.Signing.PrivateKey(pemRepresentation: Creds.pem)
        let now = Int(Date().timeIntervalSince1970)
        let header = ["alg": "ES256", "kid": Creds.keyID, "typ": "JWT"]
        let payload: [String: Any] = ["iss": Creds.issuer, "iat": now, "exp": now + 900, "aud": "appstoreconnect-v1"]
        let h = b64url(try JSONSerialization.data(withJSONObject: header))
        let p = b64url(try JSONSerialization.data(withJSONObject: payload))
        let sig = try key.signature(for: Data("\(h).\(p)".utf8))
        return "\(h).\(p).\(b64url(sig.rawRepresentation))"
    }

    // Gzip -> raw bytes (strip header, inflate)
    static func gunzip(_ d: Data) -> Data? {
        guard d.count > 18, d[0] == 0x1f, d[1] == 0x8b else { return d }
        var i = 10
        let flg = d[3]
        if flg & 4 != 0 { i += 2 + Int(d[i]) + (Int(d[i + 1]) << 8) }
        if flg & 8 != 0 { while d[i] != 0 { i += 1 }; i += 1 }
        if flg & 16 != 0 { while d[i] != 0 { i += 1 }; i += 1 }
        if flg & 2 != 0 { i += 2 }
        let body = d.subdata(in: i..<(d.count - 8))
        let cap = 8_000_000
        let dst = UnsafeMutablePointer<UInt8>.allocate(capacity: cap)
        defer { dst.deallocate() }
        let n = body.withUnsafeBytes { src in
            compression_decode_buffer(dst, cap, src.bindMemory(to: UInt8.self).baseAddress!, body.count, nil, COMPRESSION_ZLIB)
        }
        return n > 0 ? Data(bytes: dst, count: n) : nil
    }

    /// Downloads (first-time installs) for one Pacific-time day. nil = report not available yet.
    static func downloads(on day: String, token: String) async throws -> Int? {
        var c = URLComponents(string: "https://api.appstoreconnect.apple.com/v1/salesReports")!
        c.queryItems = [
            .init(name: "filter[frequency]", value: "DAILY"),
            .init(name: "filter[reportType]", value: "SALES"),
            .init(name: "filter[reportSubType]", value: "SUMMARY"),
            .init(name: "filter[vendorNumber]", value: Creds.vendor),
            .init(name: "filter[reportDate]", value: day),
            .init(name: "filter[version]", value: "1_1"),
        ]
        var r = URLRequest(url: c.url!)
        r.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        r.setValue("application/a-gzip", forHTTPHeaderField: "Accept")
        let (data, resp) = try await URLSession.shared.data(for: r)
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        if code == 404 { return nil }
        guard code == 200 else { throw NSError(domain: "ASC", code: code, userInfo: [NSLocalizedDescriptionKey: "Apple said \(code). Check the key, issuer ID and vendor number."]) }
        guard let raw = gunzip(data), let text = String(data: raw, encoding: .utf8) else { return 0 }
        let rows = text.split(separator: "\n").map { $0.split(separator: "\t", omittingEmptySubsequences: false).map(String.init) }
        guard let head = rows.first, let u = head.firstIndex(of: "Units"),
              let t = head.firstIndex(of: "Product Type Identifier"),
              let a = head.firstIndex(of: "Apple Identifier") else { return 0 }
        // 1F/1T/F1 = first-time downloads. Updates (7F etc.) and in-app purchases are not counted.
        return rows.dropFirst().filter { $0.count > max(u, t, a) && $0[a] == hemliAppID && ["1F", "1T", "F1", "1"].contains($0[t]) }
            .reduce(0) { $0 + (Int($1[u]) ?? 0) }
    }

    static func lastDays(_ n: Int) async throws -> [DayCount] {
        let token = try jwt()
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: "America/Los_Angeles")!
        let f = DateFormatter(); f.calendar = cal; f.timeZone = cal.timeZone; f.dateFormat = "yyyy-MM-dd"
        let days = (1...n).compactMap { cal.date(byAdding: .day, value: -$0, to: Date()) }.map(f.string)
        var out: [DayCount] = []
        try await withThrowingTaskGroup(of: (String, Int?).self) { g in
            for d in days { g.addTask { (d, try await downloads(on: d, token: token)) } }
            for try await (d, u) in g { if let u { out.append(.init(day: d, units: u)) } }
        }
        return out.sorted { $0.day < $1.day }
    }
}
