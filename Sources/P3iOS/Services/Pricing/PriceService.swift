import Foundation

/// Fetches crypto prices from P3 backend; in-memory cache (30s) + UserDefaults fallback.
public final class PriceService {
    public static let shared = PriceService()

    private let client: APIClient
    private let cacheTTL: TimeInterval = 30
    private var memoryCache: [String: (prices: [PricePoint], fetchedAt: Date)] = [:]
    private let cacheQueue = DispatchQueue(label: "com.p3.priceservice.cache")
    private let defaultsKeyPrefix = "p3_last_prices_"

    public init(client: APIClient = .shared) {
        self.client = client
    }

    /// Fetches prices from backend; uses cache if valid, then persists and returns. On failure returns last-known from UserDefaults or throws.
    public func fetchPrices(symbols: [String]) async throws -> [PricePoint] {
        let key = cacheKey(symbols)

        if let cached = getCachedPrices(symbols: symbols), !cached.isEmpty {
            #if DEBUG
            debugLog("[PriceService] Returning \(cached.count) cached prices for \(key)")
            #endif
            return cached
        }

        let query = symbols.joined(separator: ",")
        do {
            let response: PricesResponse = try await client.get(
                path: "api/prices",
                queryItems: [URLQueryItem(name: "symbols", value: query)]
            )
            guard response.ok else {
                if let last = loadPersisted(key: key) {
                    setMemoryCache(key: key, prices: last)
                    return last
                }
                throw PriceServiceError.backendError("ok == false")
            }
            let prices = response.data
            setMemoryCache(key: key, prices: prices)
            persist(key: key, prices: prices)
            #if DEBUG
            debugLog("[PriceService] Fetched \(prices.count) prices for \(query)")
            #endif
            return prices
        } catch {
            #if DEBUG
            debugLog("[PriceService] Network error: \(error); attempting fallback")
            #endif
            if let last = loadPersisted(key: key) {
                return last
            }
            throw error
        }
    }

    /// Returns in-memory cached prices only if within TTL and matching symbols.
    public func getCachedPrices(symbols: [String]) -> [PricePoint]? {
        let key = cacheKey(symbols)
        return cacheQueue.sync {
            guard let entry = memoryCache[key],
                  Date().timeIntervalSince(entry.fetchedAt) < cacheTTL else { return nil }
            return entry.prices
        }
    }

    /// Last known prices from UserDefaults (for offline / fallback display).
    public func getLastKnownPrices(symbols: [String]) -> [PricePoint]? {
        loadPersisted(key: cacheKey(symbols))
    }

    // MARK: - Private

    private func cacheKey(_ symbols: [String]) -> String {
        symbols.sorted().joined(separator: ",")
    }

    private func setMemoryCache(key: String, prices: [PricePoint]) {
        cacheQueue.async { [weak self] in
            self?.memoryCache[key] = (prices, Date())
        }
    }

    private func persist(key: String, prices: [PricePoint]) {
        let storageKey = defaultsKeyPrefix + key
        guard let data = try? JSONEncoder().encode(prices) else { return }
        UserDefaults.standard.set(data, forKey: storageKey)
    }

    private func loadPersisted(key: String) -> [PricePoint]? {
        let storageKey = defaultsKeyPrefix + key
        guard let data = UserDefaults.standard.data(forKey: storageKey) else { return nil }
        return try? JSONDecoder().decode([PricePoint].self, from: data)
    }
}

public enum PriceServiceError: Error {
    case backendError(String)
}

#if DEBUG
private func debugLog(_ message: String) {
    print(message)
}
#endif
