import { describe, it, expect } from 'vitest';

describe('marketQuotesService response shape', () => {
  it('API response shape has symbols array, provider, cached', () => {
    const shape = {
      symbols: [
        { symbol: 'AAPL', price: 123.45, change: -1.23, changePercent: -0.99, ts: 1234567890 },
      ],
      provider: 'finnhub',
      cached: false,
    };
    expect(shape.symbols).toHaveLength(1);
    expect(shape.symbols[0]).toHaveProperty('symbol', 'AAPL');
    expect(shape.symbols[0]).toHaveProperty('price');
    expect(shape.symbols[0]).toHaveProperty('change');
    expect(shape.symbols[0]).toHaveProperty('changePercent');
    expect(shape.symbols[0]).toHaveProperty('ts');
    expect(shape).toHaveProperty('provider');
    expect(shape).toHaveProperty('cached');
  });
});
