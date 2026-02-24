import Foundation

/// Response shape from GET /api/prices
public struct PricesResponse: Codable {
    public let ok: Bool
    public let data: [PricePoint]

    public init(ok: Bool, data: [PricePoint]) {
        self.ok = ok
        self.data = data
    }
}
