# Stock Ticker & News RSS Widgets

## Overview

- **Stock Ticker**: Scrolling marquee of symbol, last price, $ change, % change (green/red). Data from server proxy; no API keys on client.
- **News Widget**: Card of headlines from allowlisted RSS feeds; tap opens link in system browser (Capacitor) or new tab (web).

## Environment (server)

| Variable | Required | Description |
|----------|----------|-------------|
| `MARKET_DATA_API_KEY` | No (optional) | Finnhub API key for stock quotes. Free tier: 60 req/min. If unset, `GET /api/market/quotes` returns **501** and the UI shows "Market data unavailable". Get key: https://finnhub.io/register |

RSS feeds use a **hardcoded allowlist** in the server (no env override). To add/change feeds, edit `server/src/services/rssNewsService.ts` → `ALLOWLIST`.

## API Endpoints

### GET /api/market/quotes?symbols=TSLA,AAPL,GOOGL

- **Rate limit**: 60 requests per minute per IP.
- **Cache**: Server 60s; client ~55s.
- **Response** (200):
```json
{
  "symbols": [
    { "symbol": "AAPL", "price": 123.45, "change": -1.23, "changePercent": -0.99, "ts": 1234567890 }
  ],
  "provider": "finnhub",
  "cached": false
}
```
- **501** if `MARKET_DATA_API_KEY` is not set.
- **429** if rate limit exceeded.

### GET /api/news/rss

- **Rate limit**: 30 requests per minute per IP.
- **Cache**: Server 10 min; client 5 min.
- **Response** (200):
```json
{
  "items": [
    { "title": "...", "link": "https://...", "source": "Reuters", "publishedAt": "2025-02-20T12:00:00.000Z", "summary": "...", "image": "..." }
  ],
  "cached": false
}
```

## Where widgets are mounted

- **Market Ticker**: Top of authenticated dashboard (below header), for both mobile and desktop.
- **News Ticker**: Immediately below Market Ticker (existing strip; now fed from `/api/news/rss`).
- **News Widget**: First card in the **Borrow** view content (below tickers, above UserProfileCard and New Request).

They do **not** render on login, landing, or onboarding.

## Adding symbols (ticker)

- **Frontend**: Edit `components/MarketTicker.tsx` → `TICKER_SYMBOLS` (e.g. add `'META'`, `'NVDA'`).
- **Backend**: No change; it accepts any comma-separated symbols and returns what Finnhub supports (mainly US stocks).

## Adding RSS feeds

- **Server**: Edit `server/src/services/rssNewsService.ts` → `ALLOWLIST`. Add `{ url: 'https://...', source: 'Display Name' }`. Only allowlisted URLs are fetched (SSRF-safe). Keep list small (e.g. 5–10) to avoid timeouts.

## Run locally

1. **Backend** (with optional market key):
   ```bash
   cd server && npm run dev
   ```
   Set `MARKET_DATA_API_KEY` in `.env` for live quotes; otherwise ticker shows "Market data unavailable".

2. **Frontend**:
   ```bash
   npm run build && npm run dev
   ```
   Ensure `VITE_BACKEND_URL` (or runtime config `BACKEND_URL`) points to the server (e.g. `http://localhost:5000`).

3. **iOS**: `npx cap sync ios` then open in Xcode. News links open in in-app browser (Capacitor Browser).

## Safe defaults

- Missing `MARKET_DATA_API_KEY`: market endpoint returns **501**; UI shows "Market data unavailable" and does not break.
- RSS fetch failures: per-feed errors are skipped; partial results returned. News strip and widget still render with whatever items succeeded.
