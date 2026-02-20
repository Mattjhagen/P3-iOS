import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getRssNews } from '../../services/news';

describe('news service', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('getRssNews returns items array with correct shape when API returns 200', async () => {
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          items: [
            {
              title: 'Test Article',
              link: 'https://example.com/1',
              source: 'Reuters',
              publishedAt: '2025-02-20T12:00:00.000Z',
              summary: 'Summary text',
            },
          ],
          cached: false,
        }),
    });

    const result = await getRssNews();

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      title: 'Test Article',
      link: 'https://example.com/1',
      source: 'Reuters',
    });
    expect(result).toHaveProperty('cached');
  });
});
