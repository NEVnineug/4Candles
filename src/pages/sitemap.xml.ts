import type { APIRoute } from 'astro';
import { products, allCategories } from '../lib/catalog';
import { articles, tools } from '../data/academy';

const pages = ['/', '/catalog/', '/academy/', '/corporate/', '/about/', '/delivery/', '/returns/', '/oferta/', '/contacts/'];

export const GET: APIRoute = ({ site }) => {
  const urls = [
    ...pages,
    ...allCategories.flatMap((c) => [`/catalog/${c.slug}/`, ...c.subcategories.map((s) => `/catalog/${c.slug}/${s.slug}/`)]),
    ...products.map((p) => `/product/${p.slug}/`),
    ...articles.map((a) => `/academy/${a.slug}/`),
    ...tools.map((t) => `/academy/${t.slug}/`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${new URL(u, site).href}</loc></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
