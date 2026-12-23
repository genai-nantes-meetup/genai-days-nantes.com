/* Le site tourne avec trailingSlash: 'never'. En production, Cloudflare renvoie
 * /fr/ vers /fr (301), puis la route /fr renvoie vers /. Le serveur de dev
 * d'Astro répond 404 sur /fr/ à la place : cette fonction donne la cible de la
 * même redirection pour le middleware de dev déclaré dans astro.config.mjs. */
export function getSlashlessRedirect(pathname: string, search = ''): string | null {
  if (pathname === '/' || !pathname.endsWith('/')) return null;
  /* //evil.com/ deviendrait //evil.com, que les navigateurs lisent comme un
   * autre domaine : on ne redirige jamais un chemin qui commence par // ou /\. */
  if (/^\/[\/\\]/.test(pathname)) return null;

  const target = pathname.replace(/\/+$/, '');
  return `${target === '' ? '/' : target}${search}`;
}
