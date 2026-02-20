import { Request, Response, NextFunction } from 'express';
import { getQuotes } from '../services/marketQuotesService';

function parseSymbolsQuery(value: unknown): string[] {
  if (typeof value !== 'string') return [];
  return value
    .split(',')
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
}

export const MarketController = {
  getQuotes: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const symbols = parseSymbolsQuery(req.query.symbols);
      const result = await getQuotes(symbols);
      return res.status(200).json({
        symbols: result.symbols,
        provider: result.provider,
        cached: result.cached,
      });
    } catch (err: any) {
      if (err.status === 501) {
        return res.status(501).json({
          error: 'Market data unavailable',
          message: err.message,
        });
      }
      if (err.status === 429) {
        return res.status(429).json({ error: 'Too many requests. Try again in a minute.' });
      }
      next(err);
    }
  },
};
