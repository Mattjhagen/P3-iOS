import request from 'supertest';
import app from '../../src/index';
import * as marketQuotesService from '../../src/services/marketQuotesService';
import * as rssNewsService from '../../src/services/rssNewsService';
import { vi } from 'vitest';

describe('Market & News routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/market/quotes', () => {
    it('returns 501 when market data is not configured', async () => {
      vi.spyOn(marketQuotesService, 'getQuotes').mockRejectedValueOnce(
        Object.assign(new Error('Market data is not configured. Set MARKET_DATA_API_KEY (e.g. Finnhub).'), {
          status: 501,
        })
      );

      const response = await request(app).get('/api/market/quotes?symbols=AAPL,TSLA');

      expect(response.status).toBe(501);
      expect(response.body).toHaveProperty('error', 'Market data unavailable');
    });

    it('returns 200 with symbols array, provider, cached when configured', async () => {
      vi.spyOn(marketQuotesService, 'getQuotes').mockResolvedValueOnce({
        symbols: [
          { symbol: 'AAPL', price: 175.5, change: 1.2, changePercent: 0.69, ts: Math.floor(Date.now() / 1000) },
        ],
        provider: 'finnhub',
        cached: false,
      });

      const response = await request(app).get('/api/market/quotes?symbols=AAPL');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('symbols');
      expect(Array.isArray(response.body.symbols)).toBe(true);
      expect(response.body.symbols[0]).toMatchObject({
        symbol: 'AAPL',
        price: 175.5,
        change: 1.2,
        changePercent: 0.69,
      });
      expect(response.body).toHaveProperty('provider', 'finnhub');
      expect(response.body).toHaveProperty('cached');
    });
  });

  describe('GET /api/news/rss', () => {
    it('returns 200 with items array and cached', async () => {
      vi.spyOn(rssNewsService, 'getRssNews').mockResolvedValueOnce({
        items: [
          {
            title: 'Test Article',
            link: 'https://example.com/1',
            source: 'Reuters',
            publishedAt: new Date().toISOString(),
            summary: 'Summary',
          },
        ],
        cached: false,
      });

      const response = await request(app).get('/api/news/rss');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('items');
      expect(Array.isArray(response.body.items)).toBe(true);
      expect(response.body.items[0]).toMatchObject({
        title: 'Test Article',
        link: 'https://example.com/1',
        source: 'Reuters',
      });
      expect(response.body).toHaveProperty('cached');
    });
  });
});
