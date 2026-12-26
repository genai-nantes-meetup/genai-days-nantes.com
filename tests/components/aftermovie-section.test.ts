import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import AftermovieSection from '../../src/components/AftermovieSection.astro';
import NextEditionBanner from '../../src/components/NextEditionBanner.astro';
import { EVENT, formatNextEditionDates, getAftermovieEmbedUrl, getYouTubePlaylistId, getYouTubeThumbnailUrl, getYouTubeWatchUrl } from '../../src/lib/event';

const PLAYLIST_ID = getYouTubePlaylistId() as string;
const EMBED = `https://www.youtube-nocookie.com/embed/abc123XYZ_-?list=${PLAYLIST_ID}&rel=0`;

/* Astro escapes "&" in attribute values, so rendered HTML carries "&amp;". */
const inAttribute = (value: string) => value.replaceAll('&', '&amp;');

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

  it('reads the playlist id and opens every video inside that playlist', () => {
    expect(PLAYLIST_ID).toBeTruthy();
    expect(getYouTubeWatchUrl('https://youtu.be/abc123XYZ_-')).toBe(
      `https://www.youtube.com/watch?v=abc123XYZ_-&list=${PLAYLIST_ID}`,
    );
    expect(getYouTubeWatchUrl('https://example.com/video')).toBe('https://example.com/video');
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
    expect(html).toContain(`src="${inAttribute(embedUrl as string)}"`);
    expect(html).toContain('loading="lazy"');
    expect(html).toContain(`title="Aftermovie GenAI Days ${EVENT.year}"`);
    expect(html).toContain(`Rendez-vous les ${formatNextEditionDates('fr')} pour la prochaine édition.`);
  });

  it.runIf(embedUrl)('links the featured talks in order, then the full playlist', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(AftermovieSection);

    const urls = EVENT.aftermovie.featuredTalks.map((slug) => {
      const source = readFileSync(`src/content/sessions/${slug}.md`, 'utf8');
      const url = source.match(/^recordingUrl: "([^"]+)"$/m)?.[1];
      expect(url, `${slug} has a recordingUrl`).toBeDefined();
      return url as string;
    });
    expect(urls).toHaveLength(4);
    const positions = urls.map((url) => html.indexOf(`href="${inAttribute(getYouTubeWatchUrl(url))}"`));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const url of urls) expect(html).toContain(`src="${getYouTubeThumbnailUrl(url)}"`);
    expect(html.indexOf(`href="${EVENT.aftermovie.playlistUrl}"`)).toBeGreaterThan(positions[3]);
    expect(html).toContain('Toutes les conférences');
    expect(html).toContain('aftermovie-section__playlist-mosaic');
    expect(html).toMatch(/\d+ conférences/);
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
