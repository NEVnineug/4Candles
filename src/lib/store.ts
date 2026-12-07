/**
 * Клієнтський стан магазину: кошик та обране (localStorage).
 * Синхронізується між вкладками через подію `storage`.
 */
export interface CartItem {
  key: string; // slug::variantIndex
  slug: string;
  name: string;
  variant?: string;
  price: number;
  image?: string;
  qty: number;
}

const CART_KEY = '4c:cart:v1';
const FAV_KEY = '4c:fav:v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* приватний режим — працюємо в пам'яті */
  }
}

export const cart = {
  items(): CartItem[] {
    return read<CartItem[]>(CART_KEY, []);
  },
  count(): number {
    return this.items().reduce((n, i) => n + i.qty, 0);
  },
  total(): number {
    return this.items().reduce((n, i) => n + i.qty * i.price, 0);
  },
  add(item: Omit<CartItem, 'qty'>, qty = 1) {
    const items = this.items();
    const found = items.find((i) => i.key === item.key);
    if (found) found.qty = Math.min(999, found.qty + qty);
    else items.push({ ...item, qty });
    this.save(items);
  },
  setQty(key: string, qty: number) {
    const items = this.items()
      .map((i) => (i.key === key ? { ...i, qty: Math.max(0, Math.min(999, qty)) } : i))
      .filter((i) => i.qty > 0);
    this.save(items);
  },
  remove(key: string) {
    this.save(this.items().filter((i) => i.key !== key));
  },
  clear() {
    this.save([]);
  },
  save(items: CartItem[]) {
    write(CART_KEY, items);
    window.dispatchEvent(new CustomEvent('cart:change'));
  },
};

export const favorites = {
  list(): string[] {
    return read<string[]>(FAV_KEY, []);
  },
  has(slug: string) {
    return this.list().includes(slug);
  },
  toggle(slug: string): boolean {
    const list = this.list();
    const i = list.indexOf(slug);
    if (i >= 0) list.splice(i, 1);
    else list.unshift(slug);
    write(FAV_KEY, list);
    window.dispatchEvent(new CustomEvent('fav:change'));
    return i < 0;
  },
};

window.addEventListener('storage', (e) => {
  if (e.key === CART_KEY) window.dispatchEvent(new CustomEvent('cart:change'));
  if (e.key === FAV_KEY) window.dispatchEvent(new CustomEvent('fav:change'));
});

export const formatPrice = (n: number) =>
  new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n) + ' ₴';

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Невелике сповіщення внизу екрана. */
export function toast(opts: { title: string; text?: string; image?: string; action?: { label: string; href?: string; onClick?: () => void } }) {
  let host = document.querySelector<HTMLElement>('.toasts');
  if (!host) {
    host = document.createElement('div');
    host.className = 'toasts';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${opts.image ? `<img src="${escapeHtml(opts.image)}" alt="" width="44" height="44">` : ''}
    <div class="toast__text"><strong>${escapeHtml(opts.title)}</strong>${opts.text ? escapeHtml(opts.text) : ''}</div>`;
  if (opts.action) {
    const a = document.createElement(opts.action.href ? 'a' : 'button');
    a.textContent = opts.action.label;
    if (opts.action.href) (a as HTMLAnchorElement).href = opts.action.href;
    if (opts.action.onClick) a.addEventListener('click', opts.action.onClick);
    el.appendChild(a);
  }
  host.appendChild(el);
  while (host.children.length > 2) host.firstElementChild?.remove();
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 320);
  }, 3800);
}
