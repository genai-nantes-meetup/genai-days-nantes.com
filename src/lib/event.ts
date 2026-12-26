import { getCollection } from 'astro:content';
import eventData from '../content/event.json';
import PRICING from '../content/pricing.json';
import { INTL_LOCALES, type Locale } from './i18n';

export const EVENT = eventData;
// Follows the `site` of astro.config.mjs, which the SITE_URL variable can override.
export const EVENT_URL: string = import.meta.env.SITE || eventData.url;
export const EVENT_YEAR = eventData.year;

// Name declared to search engines (og:site_name, WebSite JSON-LD). Mixed case and without the year,
// so Google can match it to the domain and to how other sites write the event name.
export const SITE_NAME = `${eventData.name} ${eventData.venue.city}`;
export const SITE_ALTERNATE_NAME = `${SITE_NAME} ${eventData.year}`;

export const SOCIAL_PROFILES = [
  { network: 'linkedin', label: 'LinkedIn', url: eventData.social.linkedin },
  { network: 'x', label: 'X', url: eventData.social.x },
] as const;

/* Un profil sans URL reste affiché dans le footer pour caler le rendu, mais
 * ne doit jamais être déclaré aux moteurs ni aux agents IA. */
export const PUBLISHED_SOCIAL_PROFILES = SOCIAL_PROFILES.filter((profile) => profile.url !== '');

/* Le texte éditorial de l'événement dans la langue de la page. La langue
 * de l'événement lui-même (EVENT.language) reste le français. */
export function getEventCopy(locale: Locale = 'fr'): { tagline: string; description: string } {
  return locale === 'en' ? eventData.en : { tagline: eventData.tagline, description: eventData.description };
}

export function toISODateTime(time: string): string {
  return `${eventData.date}T${time}:00${eventData.timezone}`;
}

export function formatEventDateLabel(locale: Locale = 'fr'): string {
  const date = new Date(`${eventData.date}T00:00:00`);
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/* Dates de l'édition suivante, annoncées sur la page de l'édition en cours
 * sans toucher à ses données (date, lieu, JSON-LD Event). Le lieu n'est pas
 * encore annoncé : ne pas l'ajouter ici. */
export function formatNextEditionDates(locale: Locale = 'fr'): string {
  const start = new Date(`${eventData.nextEdition.startDate}T00:00:00`);
  const end = new Date(`${eventData.nextEdition.endDate}T00:00:00`);
  const intlLocale = INTL_LOCALES[locale];
  const day = (date: Date) => new Intl.DateTimeFormat(intlLocale, { day: 'numeric' }).format(date);
  const month = new Intl.DateTimeFormat(intlLocale, { month: 'long' }).format(end);
  const year = new Intl.DateTimeFormat(intlLocale, { year: 'numeric' }).format(end);

  return locale === 'en'
    ? `${month} ${day(start)} and ${day(end)}, ${year}`
    : `${day(start)} et ${day(end)} ${month} ${year}`;
}

/* Id of a YouTube video from the URL forms editors paste into event.json
 * (watch?v=, youtu.be/ and /embed/). null when the URL is empty or is not a
 * YouTube video. */
export function getYouTubeVideoId(url: string): string | null {
  if (url === '') return null;

  const parsed = new URL(url);
  const host = parsed.hostname.replace(/^www\./, '');
  const id = host === 'youtu.be'
    ? parsed.pathname.slice(1)
    : parsed.searchParams.get('v') ?? parsed.pathname.match(/^\/embed\/([^/]+)/)?.[1];

  return id || null;
}

/* Id of the talks playlist, read from aftermovie.playlistUrl so the playlist is
 * set in one place. null when no playlist URL is set. */
export function getYouTubePlaylistId(url: string = eventData.aftermovie.playlistUrl): string | null {
  if (url === '') return null;
  return new URL(url).searchParams.get('list') || null;
}

/* Lien d'intégration d'une vidéo YouTube, ouverte dans la playlist des
 * conférences pour que les visiteurs enchaînent les autres vidéos. Domaine
 * youtube-nocookie.com : pas de cookie YouTube tant que la vidéo n'est pas lue. */
export function getAftermovieEmbedUrl(url: string = eventData.aftermovie.url): string | null {
  const id = getYouTubeVideoId(url);
  if (!id) return null;
  const playlistId = getYouTubePlaylistId();
  const list = playlistId ? `list=${encodeURIComponent(playlistId)}&` : '';
  return `https://www.youtube-nocookie.com/embed/${id}?${list}rel=0`;
}

/* Watch link of a video inside the talks playlist. Falls back to the given URL
 * when it is not a YouTube video or no playlist is set. */
export function getYouTubeWatchUrl(url: string): string {
  const id = getYouTubeVideoId(url);
  const playlistId = getYouTubePlaylistId();
  if (!id || !playlistId) return url;
  return `https://www.youtube.com/watch?v=${id}&list=${encodeURIComponent(playlistId)}`;
}

/* Cover image YouTube generates for every video. mqdefault is 320x180
 * (16:9, no letterbox bars) and weighs about 15 KB, enough for a small card. */
export const YOUTUBE_THUMBNAIL_WIDTH = 320;
export const YOUTUBE_THUMBNAIL_HEIGHT = 180;

export function getYouTubeThumbnailUrl(url: string): string | null {
  const id = getYouTubeVideoId(url);
  return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null;
}

export function formatEventDateShort(): string {
  const [year, month, day] = eventData.date.split('-');
  return `${day}.${month}.${year}`;
}

export function formatEventDateCompact(): string {
  const [year, month, day] = eventData.date.split('-');
  return `${day}/${month}/${year.slice(-2)}`;
}

export function formatEventDateUppercase(locale: Locale = 'fr'): string {
  return formatEventDateLabel(locale).toLocaleUpperCase(INTL_LOCALES[locale]);
}

export async function buildEventJsonLd(siteUrl: string, _registrationUrl: string, locale: Locale = 'fr') {
  const supporter = (await getCollection('partners')).find((partner) => partner.data.featuredPartner);
  const organizer = { '@type': 'Organization', '@id': `${siteUrl}#organizer`, name: eventData.organizer.name, url: siteUrl };

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    '@id': `${siteUrl}#event`,
    name: eventData.name,
    description: getEventCopy(locale).description,
    url: siteUrl,
    image: [`${siteUrl}${eventData.image}`],
    startDate: toISODateTime(eventData.startTime),
    endDate: toISODateTime(eventData.endTime),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    inLanguage: eventData.language,
    isAccessibleForFree: eventData.isAccessibleForFree,
    maximumAttendeeCapacity: PRICING.capacity,
    mainEntityOfPage: { '@type': 'WebPage', '@id': siteUrl },
    ...(PUBLISHED_SOCIAL_PROFILES.length > 0 && {
      sameAs: PUBLISHED_SOCIAL_PROFILES.map((profile) => profile.url),
    }),
    location: {
      '@type': 'Place',
      '@id': `${siteUrl}#venue`,
      name: eventData.venue.name,
      address: {
        '@type': 'PostalAddress',
        streetAddress: eventData.venue.address,
        postalCode: eventData.venue.postalCode,
        addressLocality: eventData.venue.city,
        addressCountry: eventData.venue.country,
      },
    },
    organizer,
    ...(supporter && {
      sponsor: { '@type': 'Organization', name: supporter.data.name, url: supporter.data.website },
    }),
  };
}
