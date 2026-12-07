import { cart, favorites, formatPrice, escapeHtml, toast, plural } from '../lib/store';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel));

/* ------------------------------------------------------------------ header */
const header = $('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* --------------------------------------------------------------- mega menu */
const megaBtn = $<HTMLButtonElement>('[data-mega-toggle]');
const mega = $('[data-mega]');
let megaTimer: number | undefined;
function setMega(open: boolean) {
  if (!megaBtn || !mega) return;
  megaBtn.setAttribute('aria-expanded', String(open));
  mega.hidden = !open;
}
if (megaBtn && mega) {
  megaBtn.addEventListener('click', () => setMega(megaBtn.getAttribute('aria-expanded') !== 'true'));
  const hoverable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hoverable) {
    const enter = () => {
      clearTimeout(megaTimer);
      megaTimer = window.setTimeout(() => setMega(true), 120);
    };
    const leave = () => {
      clearTimeout(megaTimer);
      megaTimer = window.setTimeout(() => setMega(false), 220);
    };
    megaBtn.addEventListener('mouseenter', enter);
    megaBtn.addEventListener('mouseleave', leave);
    mega.addEventListener('mouseenter', () => clearTimeout(megaTimer));
    mega.addEventListener('mouseleave', leave);
  }
  document.addEventListener('click', (e) => {
    if (!mega.hidden && !mega.contains(e.target as Node) && !megaBtn.contains(e.target as Node)) setMega(false);
  });
}

/* ----------------------------------------------------------------- drawers */
const scrim = $('[data-scrim]');
let openDrawer: HTMLElement | null = null;
let lastFocus: HTMLElement | null = null;

function showDrawer(name: string) {
  const el = $(`[data-drawer="${name}"]`);
  if (!el) return;
  if (openDrawer && openDrawer !== el) hideDrawer(false);
  setMega(false);
  lastFocus = document.activeElement as HTMLElement;
  openDrawer = el;
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  scrim?.classList.add('is-open');
  document.body.classList.add('is-locked');
  $$('[aria-controls="' + el.id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
  requestAnimationFrame(() => $<HTMLElement>('button, a, input', el)?.focus({ preventScroll: true }));
}
function hideDrawer(restore = true) {
  if (!openDrawer) return;
  openDrawer.classList.remove('is-open');
  openDrawer.setAttribute('aria-hidden', 'true');
  $$('[aria-controls="' + openDrawer.id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  openDrawer = null;
  scrim?.classList.remove('is-open');
  document.body.classList.remove('is-locked');
  if (restore) lastFocus?.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-open-menu]')) showDrawer('menu');
  else if (t.closest('[data-open-cart]')) showDrawer('cart');
  else if (t.closest('[data-close-drawer]') || t === scrim) hideDrawer();
});
// Tab trap inside open drawer
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!searchEl?.hidden) closeSearch();
    else if (openDrawer) hideDrawer();
    else setMega(false);
  }
  if (e.key === 'Tab' && openDrawer) {
    const f = $$<HTMLElement>('a[href], button:not([disabled]), input, select, textarea', openDrawer).filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});

/* -------------------------------------------------------------------- cart */
function renderCart() {
  const items = cart.items();
  const count = items.reduce((n, i) => n + i.qty, 0);
  $$('[data-cart-count]').forEach((el) => {
    el.textContent = count > 99 ? '99+' : String(count);
    el.classList.toggle('is-visible', count > 0);
  });
  const drawerCount = $('[data-cart-drawer-count]');
  if (drawerCount) drawerCount.textContent = count ? `· ${count} ${plural(count, 'товар', 'товари', 'товарів')}` : '';
  const lines = $('[data-cart-lines]');
  const empty = $('[data-cart-empty]');
  const foot = $('[data-cart-foot]');
  if (!lines || !empty || !foot) return;
  empty.hidden = items.length > 0;
  foot.hidden = items.length === 0;
  lines.innerHTML = items
    .map(
      (i) => `<li class="cart-line" data-key="${escapeHtml(i.key)}">
      <a href="/product/${escapeHtml(i.slug)}/"><img class="cart-line__img" src="${escapeHtml(i.image || '')}" alt="" width="76" height="76" loading="lazy"></a>
      <div>
        <a class="cart-line__name" href="/product/${escapeHtml(i.slug)}/">${escapeHtml(i.name)}</a>
        ${i.variant ? `<p class="cart-line__variant">${escapeHtml(i.variant)}</p>` : ''}
        <div class="cart-line__row">
          <div class="qty qty--sm">
            <button type="button" data-qty="-1" aria-label="Зменшити кількість"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
            <input type="number" inputmode="numeric" min="1" max="999" value="${i.qty}" aria-label="Кількість" data-qty-input>
            <button type="button" data-qty="1" aria-label="Збільшити кількість"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
          </div>
          <span class="cart-line__price">${formatPrice(i.price * i.qty)}</span>
        </div>
        <button type="button" class="cart-line__remove" data-remove>Видалити</button>
      </div>
    </li>`,
    )
    .join('');
  const total = $('[data-cart-total]');
  if (total) total.textContent = formatPrice(cart.total());
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const line = t.closest<HTMLElement>('[data-key]');
  if (!line || !line.closest('[data-cart-lines], [data-cart-page]')) return;
  const key = line.dataset.key!;
  const item = cart.items().find((i) => i.key === key);
  if (!item) return;
  const q = t.closest<HTMLElement>('[data-qty]');
  if (q) cart.setQty(key, item.qty + Number(q.dataset.qty));
  if (t.closest('[data-remove]')) {
    cart.remove(key);
    toast({ title: 'Товар видалено', text: item.name, action: { label: 'Повернути', onClick: () => cart.add(item, item.qty) } });
  }
});
document.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (!t.matches('[data-qty-input]')) return;
  const line = t.closest<HTMLElement>('[data-key]');
  if (line && line.closest('[data-cart-lines], [data-cart-page]')) cart.setQty(line.dataset.key!, Math.max(1, parseInt(t.value) || 1));
});
window.addEventListener('cart:change', renderCart);
renderCart();

/* --------------------------------------------------------------- favorites */
function renderFav() {
  const list = favorites.list();
  $$('[data-fav-count]').forEach((el) => {
    el.textContent = String(list.length);
    el.classList.toggle('is-visible', list.length > 0);
  });
  $$<HTMLButtonElement>('[data-fav]').forEach((b) => {
    const on = list.includes(b.dataset.fav!);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Видалити з обраного' : 'Додати в обране');
  });
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-fav]');
  if (!b) return;
  e.preventDefault();
  const added = favorites.toggle(b.dataset.fav!);
  b.classList.remove('is-bump');
  void b.offsetWidth;
  if (added) b.classList.add('is-bump');
  toast({ title: added ? 'Додано в обране' : 'Видалено з обраного', text: b.dataset.favName, action: added ? { label: 'Обране', href: '/favorites/' } : undefined });
});
window.addEventListener('fav:change', renderFav);
renderFav();

/* ----------------------------------------------------------- product cards */
interface CardData {
  slug: string;
  name: string;
  image: string;
  variants: { label: string; price: number; available: boolean }[];
}
function cardState(card: HTMLElement) {
  const data = JSON.parse(card.dataset.product || '{}') as CardData;
  const idx = Number(card.dataset.selected ?? card.dataset.defaultVariant ?? 0);
  return { data, idx };
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const chip = t.closest<HTMLButtonElement>('[data-variant-index]');
  const card = t.closest<HTMLElement>('[data-product]');
  if (chip && card && card.classList.contains('pcard')) {
    e.preventDefault();
    const { data } = cardState(card);
    const idx = Number(chip.dataset.variantIndex);
    card.dataset.selected = String(idx);
    $$('[data-variant-index]', card).forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    const v = data.variants[idx];
    const price = $('[data-price]', card);
    if (price) price.textContent = formatPrice(v.price);
    const add = $<HTMLButtonElement>('[data-add]', card);
    if (add) {
      add.disabled = !v.available;
      const lbl = $('[data-add-label]', add);
      if (lbl) lbl.textContent = v.available ? 'У кошик' : 'Очікується';
    }
    return;
  }
  const add = t.closest<HTMLButtonElement>('[data-add]');
  if (add && card) {
    e.preventDefault();
    const { data, idx } = cardState(card);
    const v = data.variants[idx];
    if (!v?.available) return;
    cart.add({
      key: `${data.slug}::${idx}`,
      slug: data.slug,
      name: data.name,
      variant: data.variants.length > 1 ? v.label : undefined,
      price: v.price,
      image: data.image,
    });
    add.classList.add('is-added');
    setTimeout(() => add.classList.remove('is-added'), 1400);
    toast({
      title: 'Додано в кошик',
      text: data.name + (data.variants.length > 1 ? ` · ${v.label}` : ''),
      image: data.image,
      action: { label: 'Кошик →', onClick: () => showDrawer('cart') },
    });
  }
});

/* ------------------------------------------------------------------ search */
interface Hit {
  s: string; // slug
  n: string; // name
  c: string; // category name
  p: number; // min price
  m: number; // max price
  a: boolean; // available
  i: string; // image
  k: string; // keywords
}
const searchEl = $('[data-search]');
const input = $<HTMLInputElement>('[data-search-input]');
const results = $('[data-search-results]');
const idle = $('[data-search-idle]');
const empty = $('[data-search-empty]');
const all = $<HTMLAnchorElement>('[data-search-all]');
let index: Hit[] | null = null;
let active = -1;

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’'ʼ`"«»“”]/g, '')
    .replace(/ґ/g, 'г')
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

async function loadIndex() {
  if (index) return index;
  const res = await fetch('/search.json');
  index = ((await res.json()) as Hit[]).map((h) => ({ ...h, k: norm(`${h.n} ${h.c} ${h.k}`) }));
  return index;
}
function openSearch(q = '') {
  if (!searchEl || !input) return;
  hideDrawer(false);
  setMega(false);
  lastFocus = document.activeElement as HTMLElement;
  searchEl.hidden = false;
  document.body.classList.add('is-locked');
  input.value = q;
  input.focus();
  loadIndex().then(() => runSearch());
}
function closeSearch() {
  if (!searchEl) return;
  searchEl.hidden = true;
  document.body.classList.remove('is-locked');
  lastFocus?.focus({ preventScroll: true });
}
function highlight(name: string, terms: string[]) {
  let out = escapeHtml(name);
  for (const t of terms.filter((x) => x.length > 1)) {
    const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/г/g, '[гґ]')})`, 'gi');
    out = out.replace(re, '<mark>$1</mark>');
  }
  return out;
}
function runSearch() {
  if (!input || !results || !idle || !empty || !all) return;
  const q = norm(input.value);
  active = -1;
  if (!q || !index) {
    idle.hidden = false;
    results.hidden = true;
    empty.hidden = true;
    all.hidden = true;
    return;
  }
  const terms = q.split(' ');
  const scored = index
    .map((h) => {
      if (!terms.every((t) => h.k.includes(t))) return null;
      const n = norm(h.n);
      let score = 0;
      if (n.startsWith(q)) score += 50;
      for (const t of terms) {
        if (n.includes(t)) score += 10;
        if (new RegExp(`(^|\\s)${t.replace(/[.*+?^${}()|[\]\\]/g, '')}`).test(n)) score += 8;
      }
      if (h.a) score += 5;
      return { h, score };
    })
    .filter(Boolean) as { h: Hit; score: number }[];
  scored.sort((a, b) => b.score - a.score);
  idle.hidden = true;
  const top = scored.slice(0, 8);
  results.hidden = top.length === 0;
  empty.hidden = top.length > 0;
  empty.textContent = `За запитом «${input.value.trim()}» нічого не знайдено. Спробуйте інше слово або перегляньте категорії.`;
  all.hidden = scored.length <= 8;
  all.href = `/catalog/?q=${encodeURIComponent(input.value.trim())}`;
  all.firstChild!.textContent = `Показати всі ${scored.length} результатів `;
  results.innerHTML = top
    .map(
      ({ h }, i) => `<li><a class="search-hit" role="option" id="hit-${i}" href="/product/${h.s}/">
        <img src="${h.i}" alt="" width="56" height="56" loading="lazy">
        <span><span class="search-hit__name">${highlight(h.n, input.value.trim().split(/\s+/))}</span><br><span class="search-hit__cat">${escapeHtml(h.c)}</span></span>
        <span class="search-hit__price ${h.a ? '' : 'is-oos'}">${h.a ? (h.p !== h.m ? 'від ' : '') + formatPrice(h.p) : 'Очікується'}</span>
      </a></li>`,
    )
    .join('');
}
input?.addEventListener('input', runSearch);
input?.addEventListener('keydown', (e) => {
  const hits = $$<HTMLAnchorElement>('.search-hit', results!);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!hits.length) return;
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
    hits.forEach((h, i) => h.setAttribute('aria-selected', String(i === active)));
    hits[active].scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', hits[active].id);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (active >= 0 && hits[active]) location.href = hits[active].href;
    else if (input.value.trim()) location.href = `/catalog/?q=${encodeURIComponent(input.value.trim())}`;
  }
});
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-open-search]')) {
    e.preventDefault();
    openSearch();
  } else if (t.closest('[data-search-close]') || t === searchEl) closeSearch();
  const s = t.closest<HTMLElement>('[data-search-suggest]');
  if (s && input) {
    input.value = s.dataset.searchSuggest!;
    runSearch();
    input.focus();
  }
});
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement).isContentEditable;
  if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault();
    openSearch();
  }
});

/* ------------------------------------------------------------------ reveal */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      }),
    { rootMargin: '0px 0px -8% 0px' },
  );
  $$('.reveal').forEach((el) => io.observe(el));
} else $$('.reveal').forEach((el) => el.classList.add('is-in'));

export { showDrawer, hideDrawer, openSearch };
