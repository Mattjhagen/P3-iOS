import SwiftUI

/// Displays crypto prices from P3 backend with optional "Delayed" badge when ts is older than 60s.
public struct PriceDisplayView: View {
    public static let stalenessThresholdSeconds: Double = 60

    @State private var prices: [PricePoint] = []
    @State private var isLoading = true
    @State private var errorMessage: String?
    private let symbols: [String]
    private let priceService: PriceService

    public init(symbols: [String] = ["BTC", "ETH"], priceService: PriceService = .shared) {
        self.symbols = symbols
        self.priceService = priceService
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if isLoading {
                ProgressView("Loading prices…")
                    .padding()
            } else if let msg = errorMessage {
                Text(msg)
                    .foregroundColor(.red)
                    .padding()
            } else {
                ForEach(prices, id: \.symbol) { point in
                    HStack {
                        Text(point.symbol)
                            .fontWeight(.semibold)
                        Spacer()
                        Text(formatPrice(point.price))
                            .monospacedDigit()
                        if point.isStale(thresholdSeconds: Self.stalenessThresholdSeconds) {
                            Text("Delayed")
                                .font(.caption2)
                                .foregroundColor(.orange)
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(Color.orange.opacity(0.2))
                                .cornerRadius(4)
                        }
                    }
                    .padding(.vertical, 4)
                }
            }
        }
        .task {
            await loadPrices()
        }
        .refreshable {
            await loadPrices()
        }
    }

    private func loadPrices() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        do {
            let result = try await priceService.fetchPrices(symbols: symbols)
            prices = result
        } catch {
            if let last = priceService.getLastKnownPrices(symbols: symbols), !last.isEmpty {
                prices = last
                errorMessage = "Showing last known prices (offline)"
            } else {
                errorMessage = error.localizedDescription
            }
        }
    }

    private func formatPrice(_ value: Double) -> String {
        if value >= 1000 {
            return String(format: "$%.2f", value)
        } else if value >= 1 {
            return String(format: "$%.2f", value)
        } else {
            return String(format: "$%.4f", value)
        }
    }
}

#if DEBUG
struct PriceDisplayView_Previews: PreviewProvider {
    static var previews: some View {
        PriceDisplayView()
            .padding()
    }
}
#endif
