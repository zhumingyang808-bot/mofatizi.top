import type { APIRoute } from 'astro';

export const GET: APIRoute = () => {
  const isProdIndexable = import.meta.env.PUBLIC_INDEXABLE === 'true' || process.env.PUBLIC_INDEXABLE === 'true';

  const body = isProdIndexable
    ? [
        'User-agent: *',
        'Allow: /',
        'Disallow: /search/',
        '',
        'Sitemap: https://mofatizi.top/sitemap-index.xml',
      ].join('\n')
    : [
        'User-agent: *',
        'Disallow: /',
      ].join('\n');

  return new Response(body + '\n', {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
