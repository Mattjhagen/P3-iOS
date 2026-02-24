import XCTest
@testable import P3iOS

/// Optional integration test using URLProtocol mock (no real network).
final class PriceServiceIntegrationTests: XCTestCase {

    override func setUp() {
        super.setUp()
        URLProtocol.registerClass(MockURLProtocol.self)
    }

    override func tearDown() {
        URLProtocol.unregisterClass(MockURLProtocol.self)
        MockURLProtocol.mockResponse = nil
        super.tearDown()
    }

    func testFetchPricesWithMockResponse() async throws {
        let json = """
        {"ok":true,"data":[{"symbol":"BTC","pair":"BTC/USD","price":50000,"ts":1708800000000,"source":"bitstamp"}]}
        """
        MockURLProtocol.mockResponse = (Data(json.utf8), 200)

        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [MockURLProtocol.self]
        let session = URLSession(configuration: config)
        let client = APIClient(session: session, baseURL: "https://p3lending.space")
        let service = PriceService(client: client)

        let prices = try await service.fetchPrices(symbols: ["BTC"])
        XCTAssertEqual(prices.count, 1)
        XCTAssertEqual(prices[0].symbol, "BTC")
        XCTAssertEqual(prices[0].price, 50000, accuracy: 0.01)
    }
}
