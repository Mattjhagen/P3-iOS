import Foundation

/// Minimal API client for P3 backend. Uses URLSession with 10s timeout.
public final class APIClient {
    public static let shared = APIClient()
    private let session: URLSession
    private let baseURL: () -> String

    public init(
        session: URLSession = .shared,
        baseURL: @autoclosure @escaping () -> String = AppConfiguration.baseURL
    ) {
        self.session = session
        self.baseURL = baseURL
    }

    /// GET request; throws on non-2xx or decode failure.
    public func get<T: Decodable>(
        path: String,
        queryItems: [URLQueryItem] = [],
        timeout: TimeInterval = 10
    ) async throws -> T {
        let url: URL
        if let base = URL(string: baseURL()),
           var comp = URLComponents(url: base.appendingPathComponent(path), resolvingAgainstBaseURL: false) {
            if !queryItems.isEmpty {
                comp.queryItems = (comp.queryItems ?? []) + queryItems
            }
            guard let u = comp.url else { throw APIClientError.invalidURL }
            url = u
        } else {
            throw APIClientError.invalidURL
        }

        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.timeoutInterval = timeout

        #if DEBUG
        debugLog("[APIClient] GET \(url.absoluteString)")
        #endif

        let (data, response) = try await session.data(for: request)

        guard let http = response as? HTTPURLResponse else {
            throw APIClientError.invalidResponse
        }
        guard (200...299).contains(http.statusCode) else {
            #if DEBUG
            debugLog("[APIClient] HTTP \(http.statusCode)")
            #endif
            throw APIClientError.httpStatus(http.statusCode)
        }

        let decoder = JSONDecoder()
        do {
            return try decoder.decode(T.self, from: data)
        } catch {
            #if DEBUG
            debugLog("[APIClient] Decode error: \(error)")
            #endif
            throw APIClientError.decode(error)
        }
    }
}

public enum APIClientError: Error {
    case invalidURL
    case invalidResponse
    case httpStatus(Int)
    case decode(Error)
}

#if DEBUG
private func debugLog(_ message: String) {
    print(message)
}
#endif
