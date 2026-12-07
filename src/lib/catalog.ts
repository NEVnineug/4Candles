import productsData from '../data/products.json';
import categoriesData from '../data/categories.json';

export interface Variant {
  label: string;
  price: number;
  available: boolean;
  sku?: string;
}
export interface ProductImage {
  sm: string;
  lg: string;
  w: number;
  h: number;
}
export interface Product {
  slug: string;
  name: string;
  brand?: string;
  oldUrl: string;
  category: string;
  categories: string[];
  subcategories: string[];
  labels: ('new' | 'hit')[];
  available: boolean;
  variantLabel?: string;
  variants: Variant[];
  priceMin: number;
  priceMax: number;
  unit?: string;
  images: ProductImage[];
  descriptionHtml: string;
  summary: string;
  props: { name: string; value: string }[];
  order: number;
}
export interface Subcategory {
  slug: string;
  name: string;
  oldUrl: string;
  count: number;
}
export interface Category {
  slug: string;
  name: string;
  short: string;
  oldUrl: string;
  image: string;
  icon: string;
  intro: string;
  subcategories: Subcategory[];
  count: number;
  collection?: boolean;
}

export const products = productsData as Product[];
export const categories = (categoriesData as Category[]).filter((c) => !c.collection);
export const collections = (categoriesData as Category[]).filter((c) => c.collection);
export const allCategories = categoriesData as Category[];

const bySlug = new Map(products.map((p) => [p.slug, p]));
export const getProduct = (slug: string) => bySlug.get(slug);
export const getCategory = (slug: string) => allCategories.find((c) => c.slug === slug);

export function productsIn(categorySlug: string, sub?: string) {
  return products
    .filter((p) => p.categories.includes(categorySlug) && (!sub || p.subcategories.includes(`${categorySlug}/${sub}`)))
    .sort((a, b) => a.order - b.order);
}

export function related(p: Product, limit = 8) {
  const sameSub = products.filter(
    (x) => x.slug !== p.slug && x.subcategories.some((s) => p.subcategories.includes(s)),
  );
  const sameCat = products.filter((x) => x.slug !== p.slug && x.category === p.category && !sameSub.includes(x));
  return [...sameSub, ...sameCat]
    .sort((a, b) => Number(b.available) - Number(a.available))
    .slice(0, limit);
}

export const formatPrice = (n: number) =>
  new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n) + ' ₴';

export function priceLabel(p: Product) {
  return p.priceMin !== p.priceMax ? `від ${formatPrice(p.priceMin)}` : formatPrice(p.priceMin);
}

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}
export const productsWord = (n: number) => `${n} ${plural(n, 'товар', 'товари', 'товарів')}`;

/** Парсить «500 г», «1 кг», «100 мл», «20 кг(ящик)» у базові одиниці (г / мл). */
export function parseQuantity(label: string): { amount: number; base: 'г' | 'мл' } | null {
  const m = label.replace(',', '.').match(/([\d.]+)\s*(кг|г|мл|л)(?![a-zа-яіїєґ])/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const u = m[2].toLowerCase();
  if (u === 'кг') return { amount: n * 1000, base: 'г' };
  if (u === 'г') return { amount: n, base: 'г' };
  if (u === 'л') return { amount: n * 1000, base: 'мл' };
  return { amount: n, base: 'мл' };
}
