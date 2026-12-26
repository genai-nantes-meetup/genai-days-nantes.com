import { readdirSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import AftermovieSection from '../../src/components/AftermovieSection.astro';
import NextEditionBanner from '../../src/components/NextEditionBanner.astro';
import { EVENT, formatNextEditionDates, getAftermovieEmbedUrl, getYouTubeThumbnailUrl } from '../../src/lib/event';

const EMBED = 'https://www.youtube-nocookie.com/embed/abc123XYZ_-?rel=0';

describe('getAftermovieEmbedUrl', () => {
  it('turns every YouTube link shape into a privacy-enhanced embed URL', () => {
    expect(getAftermovieEmbedUrl('https://www.youtube.com/watch?v=abc123XYZ_-')).toBe(EMBED);
    expect(getAftermovieEmbedUrl('https://youtube.com/watch?v=abc123XYZ_-&t=12')).toBe(EMBED);
    expect(getAftermovieEmbedUrl('https://youtu.be/abc123XYZ_-')).toBe(EMBED);
    expect(getAftermovieEmbedUrl('https://www.youtube.com/embed/abc123XYZ_-')).toBe(EMBED);
  });

  it('builds a cover URL from the same link shapes', () => {
    expect(getYouTubeThumbnailUrl('https://youtu.be/abc123XYZ_-')).toBe('https://i.ytimg.com/vi/abc123XYZ_-/mqdefault.jpg');
    expect(getYouTubeThumbnailUrl('')).toBeNull();
  });

  it('returns null without a video', () => {
    expect(getAftermovieEmbedUrl('')).toBeNull();
    expect(getAftermovieEmbedUrl('https://www.youtube.com/')).toBeNull();
  });
});

describe('AftermovieSection.astro', () => {
  const embedUrl = getAftermovieEmbedUrl();

  it.runIf(embedUrl)('embeds the aftermovie lazily with the next edition dates', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AftermovieSection);

    expect(html).toContain('id="aftermovie"');
    expect(html).toContain(`src="${embedUrl}"`);
    expect(html).toContain('loading="lazy"');
    expect(html).toContain(`title="Aftermovie GenAI Days ${EVENT.year}"`);
    expect(html).toContain(`Rendez-vous les ${formatNextEditionDates('fr')} pour la prochaine édition.`);
  });

  it.runIf(embedUrl)('links every talk video listed in the sessions, labelled by its session title', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AftermovieSection);

    const dir = 'src/content/sessions';
    const urls = readdirSync(dir)
      .filter((name) => name.endsWith('.md'))
      .map((name) => readFileSync(`${dir}/${name}`, 'utf8'))
      .filter((source) => !/^unlisted: true$/m.test(source))
      .map((source) => source.match(/^recordingUrl: "([^"]+)"$/m)?.[1])
      .filter((url): url is string => Boolean(url));
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(html).toContain(`href="${url}"`);
      expect(html).toContain(`src="${getYouTubeThumbnailUrl(url)}"`);
    }
    expect(html).toMatch(/mqdefault\.jpg"[^>]*loading="lazy"/);
    expect(html).toContain('aria-label="Revoir des conférences"');
    expect(html).toContain('aftermovie-section__talk-speakers');
    expect(html).toContain('vidéo YouTube, ouvre un nouvel onglet');
    expect(html).toMatch(/target="_blank" rel="noopener"/);
  });

  it.runIf(embedUrl)('links the banner to the aftermovie section', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(NextEditionBanner);

    expect(html).toMatch(new RegExp(`href="/#aftermovie"[^>]*>Voir l’aftermovie ${EVENT.year}<`));
  });

  it.runIf(!embedUrl)('renders nothing and no banner link while the aftermovie URL is empty', async () => {
    const container = await AstroContainer.create();

    expect((await container.renderToString(AftermovieSection)).trim()).toBe('');
    expect(await container.renderToString(NextEditionBanner)).not.toContain('#aftermovie');
  });
});
