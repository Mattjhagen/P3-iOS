import React, { useEffect, useState } from 'react';
import { getRssNews, type RssNewsItem } from '../services/news';
import { Capacitor } from '@capacitor/core';

function relativeTime(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = Date.now();
    const diff = (now - d.getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return d.toLocaleDateString();
  } catch {
    return '';
  }
}

async function openLink(url: string): Promise<void> {
  if (!url || !url.startsWith('http')) return;
  if (Capacitor.getPlatform() === 'web') {
    window.open(url, '_blank', 'noopener,noreferrer');
  } else {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url });
  }
}

export const NewsWidget: React.FC = () => {
  const [items, setItems] = useState<RssNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNews = React.useCallback(async () => {
    try {
      setError(null);
      const res = await getRssNews();
      setItems(res.items.slice(0, 8));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'News unavailable');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-800">
        <h3 className="text-sm font-bold text-white">Market News</h3>
      </div>
      <div className="min-h-[120px]">
        {loading && items.length === 0 && (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse flex gap-3">
                <div className="h-4 flex-1 rounded bg-zinc-700" />
                <div className="h-3 w-16 rounded bg-zinc-700" />
              </div>
            ))}
          </div>
        )}
        {error && items.length === 0 && (
          <div className="p-4 text-center">
            <p className="text-sm text-zinc-500 mb-2">{error}</p>
            <button
              type="button"
              onClick={fetchNews}
              className="text-xs text-[#00e599] hover:underline"
            >
              Retry
            </button>
          </div>
        )}
        {items.length > 0 && (
          <ul className="divide-y divide-zinc-800">
            {items.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => openLink(item.link)}
                  className="w-full text-left px-4 py-3 block active:bg-zinc-800/50 transition-colors min-h-[44px]"
                >
                  <p className="text-sm text-white font-medium line-clamp-2">{item.title}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {item.source} · {relativeTime(item.publishedAt)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
