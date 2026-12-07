import type { APIRoute } from 'astro';
import { products, getCategory } from '../lib/catalog';

/** Легкий індекс для миттєвого пошуку в браузері. */
export const GET: APIRoute = () => {
  const data = products.map((p) => ({
    s: p.slug,
    n: p.name,
    c: getCategory(p.category)?.name ?? '',
    p: p.priceMin,
    m: p.priceMax,
    a: p.available,
    i: p.images[0]?.sm ?? '',
    k: [p.brand ?? '', ...p.variants.map((v) => v.label), ...p.props.map((x) => x.value), ...p.subcategories].join(' '),
  }));
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
};
