import { frontendEnv } from './env';
import { RuntimeConfigService } from './runtimeConfigService';

const trimTrailingSlash = (v: string) => v.replace(/\/+$/, '');
const normalizeBackendBaseUrl = (v: string) => trimTrailingSlash(v).replace(/\/api$/i, '');

function getBackendBaseUrl(): string {
  return normalizeBackendBaseUrl(
    RuntimeConfigService.getEffectiveValue('BACKEND_URL', frontendEnv.VITE_BACKEND_URL)
  );
}

export interface QuoteSymbol {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  ts: number;
}

export interface MarketQuotesResponse {
  symbols: QuoteSymbol[];
  provider: string;
  cached: boolean;
}

const CLIENT_CACHE_TTL_MS = 55_000; // slightly under server 60s
let clientCache: { key: string; data: MarketQuotesResponse; expiresAt: number } | null = null;

const DEFAULT_SYMBOLS = ['TSLA', 'AAPL', 'GOOGL', 'MSFT', 'BTC', 'ETH'];

export async function getQuotes(symbols: string[] = DEFAULT_SYMBOLS): Promise<MarketQuotesResponse> {
  const list = symbols.length ? symbols : DEFAULT_SYMBOLS;
  const key = [...list].sort().join(',');
  if (clientCache && clientCache.key === key && clientCache.expiresAt > Date.now()) {
    return clientCache.data;
  }

  const url = `${getBackendBaseUrl()}/api/market/quotes?symbols=${encodeURIComponent(list.join(','))}`;
  let lastErr: Error | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
      if (res.status === 429) {
        const backoff = 2000 * (attempt + 1);
        await new Promise((r) => setTimeout(r, backoff));
        continue;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || data?.error || `Request failed (${res.status})`);
      }
      const result: MarketQuotesResponse = {
        symbols: data.symbols ?? [],
        provider: data.provider ?? 'unknown',
        cached: Boolean(data.cached),
      };
      clientCache = { key, data: result, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS };
      return result;
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
    }
  }

  throw lastErr ?? new Error('Failed to fetch market quotes');
}
