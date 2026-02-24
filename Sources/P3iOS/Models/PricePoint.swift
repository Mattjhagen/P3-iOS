import Foundation

/// Single price point from P3 backend (Bitstamp-backed).
/// `ts` is Unix timestamp in milliseconds.
public struct PricePoint: Codable, Equatable {
    public let symbol: String
    public let pair: String
    public let price: Double
    public let bid: Double?
    public let ask: Double?
    public let ts: Int64
    public let source: String?

    public init(
        symbol: String,
        pair: String,
        price: Double,
        bid: Double? = nil,
        ask: Double? = nil,
        ts: Int64,
        source: String? = nil
    ) {
        self.symbol = symbol
        self.pair = pair
        self.price = price
        self.bid = bid
        self.ask = ask
        self.ts = ts
        self.source = source
    }

    /// Age of this price in seconds (from now).
    public func ageSeconds(from date: Date = Date()) -> Double {
        let tsSeconds = Double(ts) / 1000.0
        return date.timeIntervalSince1970 - tsSeconds
    }

    /// True if price is older than the given threshold in seconds.
    public func isStale(thresholdSeconds: Double = 60) -> Bool {
        ageSeconds() > thresholdSeconds
    }
}
