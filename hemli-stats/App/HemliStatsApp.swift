import SwiftUI
import WidgetKit

@main struct HemliStatsApp: App { var body: some Scene { WindowGroup { SetupView() } } }

struct SetupView: View {
    @State private var issuer = Creds.issuer
    @State private var keyID = Creds.keyID
    @State private var vendor = Creds.vendor
    @State private var pem = Creds.pem
    @State private var status = ""
    var body: some View {
        NavigationStack {
            Form {
                Section("From App Store Connect") {
                    TextField("Issuer ID", text: $issuer).textInputAutocapitalization(.never).autocorrectionDisabled()
                    TextField("Key ID", text: $keyID).textInputAutocapitalization(.never).autocorrectionDisabled()
                    TextField("Vendor number", text: $vendor).keyboardType(.numberPad)
                }
                Section("Key file (.p8): paste everything inside") {
                    TextEditor(text: $pem).font(.caption.monospaced()).frame(minHeight: 140).autocorrectionDisabled()
                }
                Button("Save and test") { Task { await save() } }
                if !status.isEmpty { Text(status).font(.footnote) }
            }
            .navigationTitle("Hemli Stats")
        }
    }
    func save() async {
        Creds.issuer = issuer.trimmingCharacters(in: .whitespacesAndNewlines)
        Creds.keyID = keyID.trimmingCharacters(in: .whitespacesAndNewlines)
        Creds.vendor = vendor.trimmingCharacters(in: .whitespacesAndNewlines)
        Creds.pem = pem.trimmingCharacters(in: .whitespacesAndNewlines)
        do {
            let d = try await ASC.lastDays(7)
            status = "Works. Last 7 days: \(d.map(\.units).reduce(0, +)) downloads."
            WidgetCenter.shared.reloadAllTimelines()
        } catch { status = error.localizedDescription }
    }
}
