import Foundation

/// Reads BASE_URL from Info.plist key `P3_BASE_URL` (set per build config).
/// Default production: https://p3lending.space
public enum AppConfiguration {
    private static let plistKey = "P3_BASE_URL"
    private static let defaultBaseURL = "https://p3lending.space"

    public static var baseURL: String {
        (Bundle.main.object(forInfoDictionaryKey: plistKey) as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .nonEmpty
            ?? defaultBaseURL
    }
}

private extension String {
    var nonEmpty: String? {
        isEmpty ? nil : self
    }
}
