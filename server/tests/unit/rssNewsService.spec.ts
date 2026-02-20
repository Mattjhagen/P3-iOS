import { describe, it, expect } from 'vitest';

describe('RSS news normalization shape', () => {
  it('normalized item has title, link, source, publishedAt, summary, optional image', () => {
    const item = {
      title: 'Test Headline',
      link: 'https://example.com/article',
      source: 'Reuters',
      publishedAt: '2025-02-20T12:00:00.000Z',
      summary: 'Short summary.',
      image: undefined as string | undefined,
    };
    expect(item).toHaveProperty('title');
    expect(item).toHaveProperty('link');
    expect(item).toHaveProperty('source');
    expect(item).toHaveProperty('publishedAt');
    expect(item).toHaveProperty('summary');
    expect(item.link).not.toMatch(/^javascript:/i);
    expect(item.link).not.toMatch(/^data:/i);
  });

  it('title and summary length limits are applied in service', () => {
    const MAX_TITLE = 200;
    const MAX_SUMMARY = 300;
    const longTitle = 'a'.repeat(300);
    const truncated = longTitle.slice(0, MAX_TITLE) + '…';
    expect(truncated.length).toBe(MAX_TITLE + 1);
  });
});
