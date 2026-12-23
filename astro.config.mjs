// @ts-check
import { defineConfig } from 'astro/config';
import { parseEnv } from 'node:util';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';

import { readdirSync, readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getAlternatePaths } from './src/lib/i18n.ts';
import { getUnlistedSpeakerIds, isUnlistedSession } from './src/lib/listing.ts';
import { getSlashlessRedirect } from './src/lib/trailing-slash.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const eventData = JSON.parse(readFileSync(join(__dirname, 'src/content/event.json'), 'utf8'));

/* SITE_URL (variable de build ou .env) remplace l'URL publique de event.json,
 * par exemple pour une préversion. `import.meta.env.SITE` la relaie au code. */
const envFile = join(__dirname, '.env');
const dotEnv = existsSync(envFile) ? parseEnv(readFileSync(envFile, 'utf8')) : {};
const rawSiteUrl = (process.env.SITE_URL || dotEnv.SITE_URL || eventData.url).trim();
/* Un domaine seul (`example.org`) est accepté : Astro exige une URL complète. */
const siteUrl = (/^https?:\/\//i.test(rawSiteUrl) ? rawSiteUrl : `https://${rawSiteUrl}`).replace(/\/+$/, '');

/* Le sitemap ne voit pas les collections : il relit le frontmatter des sessions
 * pour écarter les pages des sessions de secours et de leurs seuls intervenants,
 * en français et en anglais. Les tableaux de slugs sont écrits en ligne, au
 * format JSON, dans tous les fichiers de session. */
const sessionsDirectory = join(__dirname, 'src/content/sessions');
const sessionFrontmatters = readdirSync(sessionsDirectory)
  .filter((name) => name.endsWith('.md') && !name.startsWith('_'))
  .map((name) => {
    const frontmatter = readFileSync(join(sessionsDirectory, name), 'utf8').split('---')[1];
    const slugsOf = (/** @type {string} */ field) => {
      const match = frontmatter.match(new RegExp(`^${field}:\\s*(\\[.*\\])\\s*$`, 'm'));
      if (match) return JSON.parse(match[1]);
      if (new RegExp(`^${field}:`, 'm').test(frontmatter)) throw new Error(`${name} : ${field} doit tenir sur une ligne.`);
      return [];
    };
    return {
      id: name.replace(/\.md$/, ''),
      data: {
        unlisted: /^unlisted:\s*true\s*$/m.test(frontmatter),
        speakerSlugs: slugsOf('speakerSlugs'),
        guestSlugs: slugsOf('guestSlugs'),
      },
    };
  });
const unlistedPaths = new Set(
  [
    ...sessionFrontmatters.filter(isUnlistedSession).map((session) => `/programme/${session.id}`),
    ...[...getUnlistedSpeakerIds(sessionFrontmatters)].map((id) => `/speakers/${id}`),
  ].flatMap((path) => Object.values(getAlternatePaths(path) ?? { fr: path })),
);

// https://astro.build/config
export default defineConfig({
  site: siteUrl,
  trailingSlash: 'never',
  integrations: [
    react(),
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page);
        return !/^(\/en)?\/stickers\//.test(pathname) && !unlistedPaths.has(pathname);
      },
      /* Chaque URL déclare ses deux versions et le français par défaut,
       * comme les <link rel="alternate" hreflang> du layout. */
      serialize(item) {
        const alternates = getAlternatePaths(new URL(item.url).pathname);
        if (!alternates) return item;
        const toUrl = (/** @type {string} */ path) => new URL(path, siteUrl).href;
        return {
          ...item,
          links: [
            { lang: 'fr', url: toUrl(alternates.fr) },
            { lang: 'en', url: toUrl(alternates.en) },
            { lang: 'x-default', url: toUrl(alternates.fr) },
          ],
        };
      },
    }),
  ],
  /* Les tests tournent sous Node : le plugin Vite de Cloudflare exécute le code
   * dans workerd et casse la pré-optimisation d'Astro sous Vitest. */
  adapter: process.env.VITEST ? undefined : cloudflare(),
  vite: {
    plugins: [
      tailwindcss(),
      /* En dev seulement : Cloudflare redirige déjà /fr/ vers /fr en production,
       * le serveur de dev d'Astro répondait 404. */
      {
        name: 'dev-trailing-slash-redirect',
        apply: 'serve',
        configureServer(server) {
          /* Le hook retourné s'exécute une fois tous les middlewares installés :
           * on se place alors en tête de la pile connect, devant celui d'Astro
           * qui répond 404 aux URL terminées par / sans passer la main. */
          return () => server.middlewares.stack.unshift({ route: '', handle: (request, response, next) => {
            if (request.method !== 'GET' && request.method !== 'HEAD') return next();
            const url = new URL(request.url ?? '/', 'http://localhost');
            const target = getSlashlessRedirect(url.pathname, url.search);
            if (!target) return next();
            response.statusCode = 301;
            response.setHeader('Location', target);
            response.end();
          } });
        },
      },
    ],
  },
});
