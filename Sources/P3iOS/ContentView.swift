import SwiftUI

/// Main content: shows crypto prices from P3 backend (Bitstamp-backed) via PriceService.
public struct ContentView: View {
    public init() {}

    public var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("Crypto Prices")
                        .font(.title2)
                        .fontWeight(.bold)
                    PriceDisplayView(symbols: ["BTC", "ETH"])
                }
                .padding()
            }
            .navigationTitle("P3")
            #if os(iOS)
            .navigationBarTitleDisplayMode(.inline)
            #endif
        }
    }
}

#if DEBUG
struct ContentView_Previews: PreviewProvider {
    static var previews: some View {
        ContentView()
    }
}
#endif
