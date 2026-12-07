// Готує збірку з dist/ до роботи в підпапці (GitHub Pages: https://<user>.github.io/<repo>/).
// Сайт написано з абсолютними шляхами ("/catalog/", "/images/…"), що правильно для власного домену.
// Цей скрипт додає префікс бази до всіх таких шляхів у HTML, CSS, JS та JSON.
// Використання: node scripts/github-pages-base.mjs /4Candles
import { readdirSync, readFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const base = (process.argv[2] || process.env.SITE_BASE || '').replace(/\/+$/, '');
if (!/^\/[\w.-]+(\/[\w.-]+)*$/.test(base)) {
  console.error('Вкажіть базу, наприклад: node scripts/github-pages-base.mjs /4Candles');
  process.exit(1);
}
const dist = new URL('../dist/', import.meta.url).pathname;

// Шлях, що починається з "/" (корінь сайту), отримує префікс бази.
// "//cdn…" (протокол-відносні адреси) не чіпаємо.
const prefix = (u) => (u.startsWith('/') && !u.startsWith('//') && !u.startsWith(base + '/') ? base + u : u);

const ATTR = /\b(href|src|action|poster|data-src)="([^"]*)"/g;
const SRCSET = /\bsrcset="([^"]*)"/g;
// Лише шляхи з літерою після «/»: рядок "/" у JS може бути не адресою (наприклад, клавіша «/»)
const QUOTED = /(["'`]|&quot;|&#34;)\/(?=[a-z_?])/g; // "/catalog/…", "/?q="

function fixText(t) {
  return t
    .replace(QUOTED, (m, q) => `${q}${base}/`)
    .replace(/url\(\s*(['"]?)\/(?!\/)/g, (m, q) => `url(${q}${base}/`);
}

function fixHtml(t) {
  t = t.replace(ATTR, (m, name, val) => `${name}="${prefix(val)}"`);
  t = t.replace(SRCSET, (m, val) =>
    `srcset="${val.split(',').map((part) => part.replace(/^(\s*)(\S+)/, (s, sp, u) => sp + prefix(u))).join(',')}"`);
  // <meta http-equiv="refresh" content="0;url=/…"> у сторінках-переадресаціях
  t = t.replace(/(content="\d+;\s*url=)\/(?!\/)/gi, `$1${base}/`);
  // JSON у data-атрибутах і вбудованих скриптах; ATTR вище вже додав базу, повторно не додаємо
  return fixText(t).replaceAll(base + base + '/', base + '/');
}

let files = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    const ext = extname(name);
    if (!['.html', '.css', '.js', '.json'].includes(ext)) continue;
    const src = readFileSync(p, 'utf8');
    let out = ext === '.html' ? fixHtml(src) : fixText(src);
    out = out.replaceAll(base + base + '/', base + '/');
    if (out !== src) { writeFileSync(p, out); files++; }
  }
}

walk(dist);
// _redirects працює лише на Cloudflare Pages / Netlify; GitHub Pages його не читає
rmSync(join(dist, '_redirects'), { force: true });
// без Jekyll-обробки, щоб папка _astro віддавалася як є
writeFileSync(join(dist, '.nojekyll'), '');
console.log(`GitHub Pages: база ${base}, змінено файлів: ${files}`);
