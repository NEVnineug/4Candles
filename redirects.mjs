// Карта старих URL 4candles.in.ua → нові адреси.
// Використовується в astro.config.mjs: генерує сторінки-переадресації (працюють на будь-якому хостингу)
// і файл dist/_redirects зі справжніми 301 (Cloudflare Pages / Netlify).
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const products = read('./src/data/products.json');
const categories = read('./src/data/categories.json');
const academy = [
  ['/akademiya/yak-stvoryty-svoyu-pershu-svichku/', '/academy/persha-svichka/'],
  ['/akademiya/scho-take-frosting-ta-yak-z-nim-borotisya/', '/academy/frosting/'],
  ['/akademiya/stvoryty-gipsove-kashpo/', '/academy/hipsove-kashpo/'],
  ['/akademiya/yak-rozrahuvati-vagu-soevogo-vosku-dlya-svichki/', '/academy/vaha-vosku/'],
  ['/akademiya/yak-obraty-podarunok/', '/academy/universalnyi-podarunok/'],
  ['/akademiya/tablitsya-pidboru-gnota-dlya-svichki-za-diametrom-tari/', '/academy/pidbir-gnota/'],
];

/** @type {Record<string, string>} */
export const redirects = {
  '/magazin/': '/catalog/',
  '/magazin/shop/': '/catalog/',
  '/magazin/znizhki/': '/catalog/',
  '/magazin/visk/': '/catalog/visk/',
  '/magazin/tara-dlya-svichok/': '/catalog/tara/',
  '/magazin/silikonovi-formi/': '/catalog/formy/',
  '/magazin/gnoti-ta-trimachi-gnotiv/': '/catalog/gnoty/',
  '/magazin/dlya-difuzoriv/': '/catalog/dlya-dyfuzoriv/',
  '/magazin/dlya-difuzoriv-7518899/': '/catalog/dlya-dyfuzoriv/',
  '/magazin/barvniki/': '/catalog/barvnyky/',
  '/magazin/aromaolii-candlescience/': '/catalog/aromaolii/',
  '/magazin/aromaolii-candlescience-2103213618/': '/catalog/aromaolii/',
  '/magazin/aksesuari/': '/catalog/aksesuary/',
  '/pokuptsyam/': '/delivery/',
  '/pokuptsyam/pro-nas/': '/about/',
  '/pokuptsyam/dostavka-i-oplata/': '/delivery/',
  '/pokuptsyam/obmin-ta-povernennya/': '/returns/',
  '/pokuptsyam/dogovir-publichnoi-oferti/': '/oferta/',
  '/korporativni-rishennya/': '/corporate/',
  '/akademiya/': '/academy/',
  '/wishlist/goods/': '/favorites/',
  '/shop/cart/': '/cart/',
};
for (const [from, to] of academy) redirects[from] = to;
for (const c of categories) {
  if (c.oldUrl) redirects[c.oldUrl] = `/catalog/${c.slug}/`;
  for (const s of c.subcategories ?? []) if (s.oldUrl) redirects[s.oldUrl] = `/catalog/${c.slug}/${s.slug}/`;
}
for (const p of products) if (p.oldUrl) redirects[p.oldUrl] ??= `/product/${p.slug}/`;
