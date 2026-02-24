import { config } from '../config/config';

export interface QuoteItem {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  ts: number;
}

const CACHE_TTL_MS = 60_000; // 60 seconds
const MAX_SYMBOLS = 20;
const FINNHUB_QUOTE_URL = 'https://finnhub.io/api/v1/quote';

type CacheEntry = { data: QuoteItem[]; expiresAt: number };
const cache = new Map<string, CacheEntry>();

function normalizeSymbols(symbols: string[]): string[] {
  const set = new Set<string>();
  for (const s of symbols) {
    const n = String(s).trim().toUpperCase();
    if (n && set.size < MAX_SYMBOLS) set.add(n);
  }
  return Array.from(set);
}

function parseFinnhubQuote(symbol: string, body: any): QuoteItem | null {
  if (body.c == null || body.d == null || body.dp == null) return null;
  return {
    symbol,
    price: Number(body.c),
    change: Number(body.d),
    changePercent: Number(body.dp),
    ts: Math.floor(Date.now() / 1000),
  };
}

export async function getQuotes(symbols: string[]): Promise<{ symbols: QuoteItem[]; provider: string; cached: boolean }> {
  const normalized = normalizeSymbols(symbols);
  if (normalized.length === 0) {
    return { symbols: [], provider: 'finnhub', cached: false };
  }

  const cacheKey = normalized.slice().sort().join(',');
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return { symbols: hit.data, provider: 'finnhub', cached: true };
  }

  const apiKey = config.market?.apiKey ?? process.env.MARKET_DATA_API_KEY ?? '';
  if (!apiKey) {
    throw Object.assign(new Error('Market data is not configured. Set MARKET_DATA_API_KEY (e.g. Finnhub).'), { status: 501 });
  }

  const results: QuoteItem[] = [];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    for (const symbol of normalized) {
      const url = `${FINNHUB_QUOTE_URL}?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        if (res.status === 429) throw Object.assign(new Error('Rate limit exceeded'), { status: 429 });
        continue;
      }
      const body = await res.json();
      const item = parseFinnhubQuote(symbol, body);
      if (item) results.push(item);
    }
  } finally {
    clearTimeout(timeout);
  }

  cache.set(cacheKey, { data: results, expiresAt: Date.now() + CACHE_TTL_MS });
  return { symbols: results, provider: 'finnhub', cached: false };
}
