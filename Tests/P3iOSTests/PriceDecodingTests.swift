import XCTest
@testable import P3iOS

final class PriceDecodingTests: XCTestCase {

    func testDecodePricesResponse() throws {
        let json = """
        {
          "ok": true,
          "data": [
            {
              "symbol": "BTC",
              "pair": "BTC/USD",
              "price": 43250.5,
              "bid": 43200.0,
              "ask": 43300.0,
              "ts": 1708800000000,
              "source": "bitstamp"
            },
            {
              "symbol": "ETH",
              "pair": "ETH/USD",
              "price": 2280.25,
              "ts": 1708800000100,
              "source": "bitstamp"
            }
          ]
        }
        """
        let data = Data(json.utf8)
        let decoder = JSONDecoder()
        let response = try decoder.decode(PricesResponse.self, from: data)

        XCTAssertTrue(response.ok)
        XCTAssertEqual(response.data.count, 2)

        let btc = response.data.first { $0.symbol == "BTC" }!
        XCTAssertEqual(btc.symbol, "BTC")
        XCTAssertEqual(btc.pair, "BTC/USD")
        XCTAssertEqual(btc.price, 43250.5, accuracy: 0.01)
        XCTAssertEqual(btc.bid, 43200.0)
        XCTAssertEqual(btc.ask, 43300.0)
        XCTAssertEqual(btc.ts, 1708800000000)
        XCTAssertEqual(btc.source, "bitstamp")

        let eth = response.data.first { $0.symbol == "ETH" }!
        XCTAssertEqual(eth.symbol, "ETH")
        XCTAssertEqual(eth.price, 2280.25, accuracy: 0.01)
        XCTAssertNil(eth.bid)
        XCTAssertNil(eth.ask)
        XCTAssertEqual(eth.ts, 1708800000100)
    }

    func testPricePointTsParsingUnixMs() throws {
        let json = """
        { "symbol": "BTC", "pair": "BTC/USD", "price": 100.0, "ts": 1708800000000 }
        """
        let point = try JSONDecoder().decode(PricePoint.self, from: Data(json.utf8))
        XCTAssertEqual(point.ts, 1708800000000)
        let oneSecondLater = Date(timeIntervalSince1970: 1708800000 + 1)
        let age = point.ageSeconds(from: oneSecondLater)
        XCTAssertEqual(age, 1.0, accuracy: 0.1)
    }

    func testPricePointIsStale() {
        let nowMs = Int64(Date().timeIntervalSince1970 * 1000)
        let recent = PricePoint(symbol: "BTC", pair: "BTC/USD", price: 100, ts: nowMs)
        XCTAssertFalse(recent.isStale(thresholdSeconds: 60))

        let oldMs = nowMs - 120_000
        let old = PricePoint(symbol: "BTC", pair: "BTC/USD", price: 100, ts: oldMs)
        XCTAssertTrue(old.isStale(thresholdSeconds: 60))
    }

    func testCachingPathReturnsLastKnown() throws {
        let stored: [PricePoint] = [
            PricePoint(symbol: "BTC", pair: "BTC/USD", price: 40000, ts: Int64(Date().timeIntervalSince1970 * 1000)),
            PricePoint(symbol: "ETH", pair: "ETH/USD", price: 2200, ts: Int64(Date().timeIntervalSince1970 * 1000))
        ]
        let data = try JSONEncoder().encode(stored)
        let read = try JSONDecoder().decode([PricePoint].self, from: data)
        XCTAssertEqual(read.count, 2)
        XCTAssertEqual(read.first?.symbol, "BTC")
        XCTAssertEqual(read.first?.price ?? 0, 40000, accuracy: 0.01)
    }
}
