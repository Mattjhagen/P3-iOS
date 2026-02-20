import Parser from 'rss-parser';

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const FETCH_TIMEOUT_MS = 5000;
const MAX_BODY_SIZE = 500 * 1024; // 500KB per feed
const MAX_TITLE_LENGTH = 200;
const MAX_SUMMARY_LENGTH = 300;
const MAX_ITEMS_TOTAL = 50;

const ALLOWLIST: { url: string; source: string }[] = [
  { url: 'https://www.reutersagency.com/feed/?taxonomy=best-topics&post_type=best', source: 'Reuters' },
  { url: 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml', source: 'WSJ Markets' },
  { url: 'https://www.coindesk.com/arc/outboundfeeds/rss/', source: 'CoinDesk' },
  { url: 'https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&CI=&type=&company=&dateb=&owner=include&count=40&output=atom', source: 'SEC' },
  { url: 'https://www.federalreserve.gov/feeds/press_all.xml', source: 'Federal Reserve' },
  { url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', source: 'CNBC' },
  { url: 'https://feeds.bloomberg.com/markets/news.rss', source: 'Bloomberg' },
];

const parser = new Parser({
  timeout: FETCH_TIMEOUT_MS,
  headers: { 'User-Agent': 'P3-Lending-Protocol-RSS/1.0' },
});

export interface RssNewsItem {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
  summary: string;
  image?: string;
}

let cache: { items: RssNewsItem[]; expiresAt: number } | null = null;

function stripHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeUrl(url: string): string {
  const u = (url || '').trim();
  if (!u) return '';
  const lower = u.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:')) return '';
  return u;
}

function truncate(s: string, max: number): string {
  if (!s || typeof s !== 'string') return '';
  const t = s.trim();
  if (t.length <= max) return t;
  return t.slice(0, max) + '…';
}

function isAllowedUrl(url: string): boolean {
  return ALLOWLIST.some((f) => url === f.url);
}

export async function getRssNews(): Promise<{ items: RssNewsItem[]; cached: boolean }> {
  if (cache && cache.expiresAt > Date.now()) {
    return { items: cache.items, cached: true };
  }

  const allItems: RssNewsItem[] = [];
  const allowed = [...ALLOWLIST];

  for (const feed of allowed) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      const res = await fetch(feed.url, {
        signal: controller.signal as any,
        headers: { 'User-Agent': 'P3-Lending-Protocol-RSS/1.0' },
      });
      clearTimeout(timeout);
      if (!res.ok) continue;
      const contentLength = res.headers.get('content-length');
      if (contentLength && parseInt(contentLength, 10) > MAX_BODY_SIZE) continue;
      const text = await res.text();
      if (text.length > MAX_BODY_SIZE) continue;

      const parsed = await parser.parseString(text);
      const items = (parsed.items || []).slice(0, 15).map((item: any) => {
        const link = safeUrl(item.link || item.guid || '');
        const title = truncate(stripHtml(item.title || ''), MAX_TITLE_LENGTH);
        const summary = truncate(stripHtml(item.contentSnippet || item.content || item.summary || ''), MAX_SUMMARY_LENGTH);
        let publishedAt = '';
        if (item.pubDate) {
          try {
            publishedAt = new Date(item.pubDate).toISOString();
          } catch {
            publishedAt = item.pubDate;
          }
        }
        const image = item.enclosure?.url && !item.enclosure?.url.toLowerCase().startsWith('javascript:') ? item.enclosure.url : undefined;
        return { title, link, source: feed.source, publishedAt, summary, image };
      });
      allItems.push(...items.filter((i) => i.title && i.link));
    } catch {
      // skip failed feed
    }
  }

  allItems.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  const result = allItems.slice(0, MAX_ITEMS_TOTAL);
  cache = { items: result, expiresAt: Date.now() + CACHE_TTL_MS };
  return { items: result, cached: false };
}

export function getAllowlist(): { url: string; source: string }[] {
  return [...ALLOWLIST];
}
