import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getQuotes } from '../../services/market';

describe('market service', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('getQuotes returns symbols array with correct shape when API returns 200', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          symbols: [
            { symbol: 'AAPL', price: 175.5, change: 1.2, changePercent: 0.69, ts: 1234567890 },
          ],
          provider: 'finnhub',
          cached: false,
        }),
    });

    const result = await getQuotes(['AAPL']);

    expect(result.symbols).toHaveLength(1);
    expect(result.symbols[0]).toMatchObject({
      symbol: 'AAPL',
      price: 175.5,
      change: 1.2,
      changePercent: 0.69,
    });
    expect(result.provider).toBe('finnhub');
    expect(result).toHaveProperty('cached');
  });

  it('getQuotes throws when API returns 501', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: false,
      status: 501,
      json: () => Promise.resolve({ error: 'Market data unavailable' }),
    });

    await expect(getQuotes(['UNIQUE_SYMBOL_501'])).rejects.toThrow();
  });
});
