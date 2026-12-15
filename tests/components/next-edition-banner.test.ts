import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import NextEditionBanner from '../../src/components/NextEditionBanner.astro';
import { EVENT, formatNextEditionDates } from '../../src/lib/event';

describe('formatNextEditionDates', () => {
  it('names both days, the month and the year in each language', () => {
    const start = new Date(`${EVENT.nextEdition.startDate}T00:00:00`);
    const end = new Date(`${EVENT.nextEdition.endDate}T00:00:00`);
    const frMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(end);
    const enMonth = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(end);

    expect(formatNextEditionDates('fr')).toBe(`${start.getDate()} et ${end.getDate()} ${frMonth} ${end.getFullYear()}`);
    expect(formatNextEditionDates('en')).toBe(`${enMonth} ${start.getDate()} and ${end.getDate()}, ${end.getFullYear()}`);
  });
});

describe('NextEditionBanner.astro', () => {
  it('announces the next edition dates without a heading or a venue', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NextEditionBanner);

    expect(html).toMatch(new RegExp(`revient les <strong[^>]*>${formatNextEditionDates('fr')}</strong>\\.`));
    expect(html).toContain('event-name');
    expect(html).not.toMatch(/<h[1-6]/);
    expect(html).not.toContain(EVENT.venue.shortName);
  });

  it('renders the English copy on the English home page', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NextEditionBanner, { request: new Request('https://example.com/en') });

    expect(html).toMatch(new RegExp(`is back on <strong[^>]*>${formatNextEditionDates('en')}</strong>\\.`));
    expect(html).toContain('aria-label="Next edition"');
  });
});
