import WidgetKit
import SwiftUI
import Charts

struct Entry: TimelineEntry { let date: Date; let days: [DayCount]; let error: String? }

struct Provider: TimelineProvider {
    func placeholder(in: Context) -> Entry { Entry(date: .now, days: (0..<7).map { .init(day: "d\($0)", units: [3,5,2,6,4,7,5][$0]) }, error: nil) }
    func getSnapshot(in: Context, completion: @escaping (Entry) -> Void) { completion(placeholder(in: in)) }
    func getTimeline(in: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        Task {
            var e: Entry
            if !Creds.ready { e = Entry(date: .now, days: [], error: "Open Hemli Stats to set up") }
            else {
                do { e = Entry(date: .now, days: try await ASC.lastDays(14), error: nil) }
                catch { e = Entry(date: .now, days: [], error: "Couldn't reach Apple") }
            }
            completion(Timeline(entries: [e], policy: .after(Date().addingTimeInterval(3 * 3600))))
        }
    }
}

struct WidgetView: View {
    @Environment(\.widgetFamily) var family
    let e: Entry
    var latest: DayCount? { e.days.last }
    var week: [DayCount] { Array(e.days.suffix(7)) }
    var body: some View {
        if let err = e.error { Text(err).font(.footnote).multilineTextAlignment(.center) }
        else if family == .accessoryRectangular || family == .accessoryCircular {
            VStack(alignment: .leading) { Text("Hemli downloads").font(.caption2); Text("\(latest?.units ?? 0) latest day").font(.headline) }
        } else {
            VStack(alignment: .leading, spacing: 4) {
                Text("Hemli downloads").font(.footnote.weight(.semibold)).foregroundStyle(.secondary)
                HStack(alignment: .firstTextBaseline) {
                    Text("\(latest?.units ?? 0)").font(.system(size: 40, weight: .bold, design: .rounded)).contentTransition(.numericText())
                    Text("yesterday").font(.footnote).foregroundStyle(.secondary)
                }
                Text("\(week.map(\.units).reduce(0, +)) in 7 days · \(e.days.map(\.units).reduce(0, +)) in 14").font(.caption).foregroundStyle(.secondary)
                if family != .systemSmall {
                    Chart(week) { BarMark(x: .value("Day", String($0.day.suffix(5))), y: .value("Downloads", $0.units)).foregroundStyle(.tint) }
                        .chartYAxis(.hidden).frame(maxHeight: .infinity)
                }
            }.frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

@main struct HemliStatsWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HemliStats", provider: Provider()) { WidgetView(e: $0).containerBackground(.fill.tertiary, for: .widget) }
            .configurationDisplayName("Hemli downloads")
            .description("Daily App Store downloads.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}
