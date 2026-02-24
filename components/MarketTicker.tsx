import React, { useEffect, useState } from 'react';
import { getQuotes, type QuoteSymbol } from '../services/market';

const TICKER_SYMBOLS = ['TSLA', 'AAPL', 'GOOGL', 'MSFT', 'AMZN', 'META', 'NVDA', 'BTC', 'ETH'];
const REFRESH_MS = 60_000;

function formatPrice(n: number): string {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${n.toFixed(2)}`;
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(6)}`;
}

function formatChange(pct: number): string {
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

export const MarketTicker: React.FC = () => {
  const [quotes, setQuotes] = useState<QuoteSymbol[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchQuotes = React.useCallback(async () => {
    try {
      setError(null);
      const res = await getQuotes(TICKER_SYMBOLS);
      setQuotes(res.symbols);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Market data unavailable');
      setQuotes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuotes();
    const interval = setInterval(fetchQuotes, REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchQuotes]);

  if (loading && quotes.length === 0) {
    return (
      <div className="bg-[#0a0a0a] border-b border-zinc-800 h-10 flex items-center overflow-hidden">
        <div className="flex items-center gap-4 px-4 animate-pulse">
          <span className="text-[10px] text-zinc-500">Loading…</span>
        </div>
      </div>
    );
  }

  if (error && quotes.length === 0) {
    return (
      <div className="bg-[#0a0a0a] border-b border-zinc-800 h-10 flex items-center overflow-hidden px-4">
        <span className="text-[10px] text-zinc-500">Market data unavailable</span>
      </div>
    );
  }

  const pills = quotes.map((q) => {
    const up = q.changePercent >= 0;
    return (
      <div
        key={q.symbol}
        className="flex items-center gap-2 shrink-0 px-3 py-1.5 rounded-full bg-zinc-800/80 border border-zinc-700 text-[11px] font-medium"
      >
        <span className="text-white">{q.symbol}</span>
        <span className="text-zinc-400">{formatPrice(q.price)}</span>
        <span className={up ? 'text-[#00e599]' : 'text-red-400'}>{formatChange(q.changePercent)}</span>
      </div>
    );
  });

  if (pills.length === 0) return null;

  const duplicated = [...pills, ...pills];

  return (
    <div className="bg-[#0a0a0a] border-b border-zinc-800 h-10 flex items-center overflow-hidden relative select-none">
      <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[#0a0a0a] to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#0a0a0a] to-transparent z-10 pointer-events-none" />
      <div
        className="flex items-center gap-4 animate-ticker whitespace-nowrap hover:pause-animation active:pause-animation"
        style={{ animationDuration: '60s' }}
      >
        {duplicated.map((pill, i) => (
          <React.Fragment key={i}>{pill}</React.Fragment>
        ))}
      </div>
    </div>
  );
};
