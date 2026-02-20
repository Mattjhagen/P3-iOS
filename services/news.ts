import { frontendEnv } from './env';
import { RuntimeConfigService } from './runtimeConfigService';

const trimTrailingSlash = (v: string) => v.replace(/\/+$/, '');
const normalizeBackendBaseUrl = (v: string) => trimTrailingSlash(v).replace(/\/api$/i, '');

function getBackendBaseUrl(): string {
  return normalizeBackendBaseUrl(
    RuntimeConfigService.getEffectiveValue('BACKEND_URL', frontendEnv.VITE_BACKEND_URL)
  );
}

export interface RssNewsItem {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
  summary: string;
  image?: string;
}

export interface RssNewsResponse {
  items: RssNewsItem[];
  cached: boolean;
}

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
let clientCache: { data: RssNewsResponse; expiresAt: number } | null = null;

export async function getRssNews(): Promise<RssNewsResponse> {
  if (clientCache && clientCache.expiresAt > Date.now()) {
    return clientCache.data;
  }

  const url = `${getBackendBaseUrl()}/api/news/rss`;
  const res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' } });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Request failed (${res.status})`);
  }
  const result: RssNewsResponse = {
    items: Array.isArray(data.items) ? data.items : [],
    cached: Boolean(data.cached),
  };
  clientCache = { data: result, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS };
  return result;
}
