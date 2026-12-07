#!/usr/bin/env python3
"""
Перетворює збережені HTML-сторінки 4candles.in.ua на структуровані JSON-дані сайту.

Вхід:  data_raw.json (результат extract.py: товари, лістинги, мітки) + index.html головної
Вихід: src/data/products.json, src/data/categories.json, images.json (список зображень до завантаження)

Запуск:  python3 scripts/import/build_data.py <raw_dir> <repo_dir>
"""
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

RAW = Path(sys.argv[1])
REPO = Path(sys.argv[2])
raw = json.loads((RAW / 'data_raw.json').read_text())
home_html = (RAW / 'site' / 'index.html').read_text(encoding='utf-8')

# ----------------------------------------------------------------- категорії
# slug нового сайту -> (назва, коротка назва, старий URL, зображення, іконка, вступ)
CATS = [
    ('visk', 'Віск', 'Віск', '/magazin/shop/visk/', 'visk', 'flame',
     'Соєві воски Golden Wax, KeraSoy, Cargill NatureWax, а також пальмовий, гелевий віск і парафін — для контейнерних, формових і масажних свічок. Фасування від 500 г до цілого ящика.'),
    ('aromaolii', 'Аромаолії CandleScience', 'Аромаолії', '/magazin/shop/aromaolii-candlescience/', 'aromaolii', 'droplet',
     'Оригінальні аромаолії CandleScience (США) — сертифіковані для свічок, дифузорів і рум-спреїв. Фасування 10, 30 і 100 г, щоб спробувати кілька ароматів без зайвих витрат.'),
    ('gnoty', 'Ґноти та тримачі', 'Ґноти', '/magazin/shop/gnoti-i-trimachi-gnotiv/', 'gnoty', 'wick',
     'Бавовняні ґноти CandleScience Stabilo та LX, дерев’яні ґноти Makesy з потріскуванням, тримачі та наклейки. Не впевнені з розміром — скористайтеся таблицею підбору.'),
    ('formy', 'Силіконові форми', 'Форми', '/magazin/shop/silikonovi-formi/', 'formy', 'sparkles',
     'Силіконові форми для формових свічок, аромасаше та гіпсових кашпо — від класичних «бульбашок» до сезонних новорічних і великодніх дизайнів.'),
    ('tara', 'Тара для свічок', 'Тара', '/magazin/shop/tara-dlya-svichok/', 'tara', 'package',
     'Скляні та металеві баночки з кришками, гіпсові кашпо ручної роботи — тара для контейнерних свічок, що виглядає естетично і на полиці, і в подарунку.'),
    ('aksesuary', 'Аксесуари', 'Аксесуари', '/magazin/shop/aksesuari/', 'aksesuary', 'star',
     'Ємності й водяні бані для воску, ваги, термометри, тримери, дзвіночки для гасіння, шимери, акрилові літери та декор — інструменти, що роблять процес зручним.'),
    ('barvnyky', 'Барвники', 'Барвники', '/magazin/shop/barvn/', 'barvnyky', 'palette',
     'Концентровані барвники Bekro для воску: від ніжних пастельних до глибоких насичених відтінків. Фасування 5, 10, 50 і 100 г.'),
    ('dlya-kashpo', 'Для кашпо', 'Для кашпо', '/magazin/shop/dlya-kashp/', 'dlya-kashpo', 'leaf',
     'Гіпс Г-10, барвники для кашпо, акрилові лаки й емалі, рідке скло та пензлі — усе, щоб створити гіпсове кашпо власноруч.'),
    ('dlya-dyfuzoriv', 'Для дифузорів', 'Дифузори', '/magazin/shop/dlya-difuzoriv/', 'dlya-dyfuzoriv', 'flask',
     'Бази для дифузорів і рум-спреїв, фіброві палички, флакони та аромаолії, придатні для дифузорів, — щоб створювати аромати для дому.'),
    ('dlya-myla', 'Для мила', 'Для мила', '/magazin/shop/dlya-mila/', 'dlya-myla', 'droplet',
     'Органічні бази для рідкого мила — для тих, хто хоче розширити асортимент власного бренду.'),
    ('podarunky', 'Набори та подарунки', 'Подарунки', '/magazin/shop/pod/', 'podarunky', 'gift',
     'Бокси для створення свічок і дифузорів своїми руками, Starter kit із практичним гайдом, подарункові сертифікати, листівки та святковий декор.'),
]
COLLECTIONS = [
    ('novorichna-kolektsiya', 'Новорічна колекція', 'Новий рік', '/magazin/shop/christmas/', 'christmas', 'sparkles',
     'Все для створення святкових свічок: зимові аромати, новорічні силіконові форми, святкові кашпо, бокси та листівки. Створіть затишну атмосферу для себе й близьких.'),
]
OLD_TO_CAT = {c[3]: c[0] for c in CATS + COLLECTIONS}
OLD_TO_CAT.update({
    '/magazin/shop/svichki/rozetka-moldi/': 'formy',
    '/magazin/shop/svichki/rozetka-tara-2103213618/': 'tara',
    '/magazin/shop/svichki/rozetka-aksesuari/': 'aksesuary',
})

# Підкатегорії: старий URL -> (cat, sub slug, назва)
SUBS = {}
for old_url, slugs in raw['listings'].items():
    parts = old_url.strip('/').split('/')
    if len(parts) == 4:  # magazin/shop/<cat>/<sub>
        parent = '/'.join(parts[:3])
        cat = OLD_TO_CAT.get('/' + parent + '/')
        if cat:
            SUBS[old_url] = (cat, parts[3].replace('-2103213618', ''))

SUB_NAMES = {
    'akrilovi-li': 'Акрилові літери', 'dekor': 'Декор', 'emnosti-dlya-vosku': 'Ємності для воску', 'instrumenti': 'Інструменти',
    'shimeri': 'Шимери', 'zapalnichki': 'Запальнички', 'blending-elements': 'Blending Elements', 'cholovichi': 'Чоловічі',
    'dlya-difuzoriv': 'Для дифузорів', 'dlya-rum-spreiv': 'Для рум-спреїв', 'kvitkovi-aromati': 'Квіткові', 'novorichni': 'Новорічні',
    'osinni': 'Осінні', 'aromaolii-dlya-difuzoriv': 'Аромаолії для дифузорів', 'baza-ta-palichki': 'Бази та палички',
    'tara-dlya-difuzoriv': 'Тара для дифузорів', 'bavovnyani-gnoti': 'Бавовняні ґноти', 'derevyani-gnoti': 'Дерев’яні ґноти',
    'listivki': 'Листівки', 'formi-dlya-kashpo': 'Форми для кашпо', 'formi-dlya-svichok': 'Форми для свічок', 'kashpo': 'Гіпсові кашпо',
}

# ------------------------------------------------------------------ правила
NAME_RULES = [
    (r'^Аромаолія', 'aromaolii', None),
    (r'^(Віск|Парафін)', 'visk', None),
    (r'^(Ґніт|Гніт).*(бавовн)', 'gnoty', 'bavovnyani-gnoti'),
    (r'^(Ґніт|Гніт).*(дерев)', 'gnoty', 'derevyani-gnoti'),
    (r'^(Ґніт|Гніт|Тримач|Наклейк)', 'gnoty', None),
    (r'^Силіконова форма для (кашпо|підставки)', 'formy', 'formi-dlya-kashpo'),
    (r'^Силіконов\w* форм', 'formy', 'formi-dlya-svichok'),
    (r'^(Кашпо|Кашпо рожеве)', 'tara', 'kashpo'),
    (r'^(Баночка|Пляшечка|Склянка|Банка)', 'tara', None),
    (r'^(Барвник для кашпо|Гіпс|Лак акриловий|Емаль|Рідке скло|Пензлик)', 'dlya-kashpo', None),
    (r'^Барвник', 'barvnyky', None),
    (r'^Листівка', 'podarunky', 'listivki'),
    (r'^(Бокс|Набір для свічковаріння|Електронний подарунковий|Подарунковий сертифікат|Воркбук|Прикраса на ялинку|Свічка|Пало санто|Електронний посібник)', 'podarunky', None),
    (r'^(База для|Еко-база|Палички для дифузора|Флакон|Аромадифузор)', 'dlya-dyfuzoriv', None),
    (r'мила', 'dlya-myla', None),
]
XMAS_RE = re.compile(r'Новорічн|Різдв|ялин|Ялин|Christmas|Holiday|New Year|Сніж|Горлиц|мандарин|Merry|Щедрик|Дива стаються|Peppermint|Gingerbread|Pine|Balsam|Fraser|Winter|Frosted|Hearth|Cranberry|Spruce|Orange Pomander', re.I)


def slugify(old_url: str, used: set) -> str:
    s = old_url.rstrip('/').split('/')[-1]
    s2 = re.sub(r'-2103213618$', '', s)
    if s2 in used:
        s2 = s
    used.add(s2)
    return s2


def plain(h: str) -> str:
    t = re.sub(r'<[^>]+>', ' ', h)
    return re.sub(r'\s+', ' ', html.unescape(t)).strip()


def tidy_name(n: str) -> str:
    n = re.sub(r'\s+', ' ', n).strip()
    # типографські лапки: "Ялинка" / ”Starter kit" / “Щедрик” → «…»
    n = re.sub(r'[”“"„]\s*([^”“"„«»]+?)\s*[”“"]', r'«\1»', n)
    return n


# мітки з карток лістингів + з власної сторінки товару
labels_from_cards = raw['labels']
LABEL_MAP = {'Новинка': 'new', 'Хіт продажів': 'hit'}

# порядок популярності: головна сторінка (Топ продажів, Популярні), потім лістинг «Всі товари»
home_order = []
for m in re.finditer(r'<div class="product-name">\s*<p>\s*<a href="([^"]+)"', home_html):
    if m.group(1) not in home_order:
        home_order.append(m.group(1))
top_block = home_html[home_html.find('Топ продажів'):home_html.find('Популярні товари')]
top_sellers = []
for m in re.finditer(r'<div class="product-name">\s*<p>\s*<a href="([^"]+)"', top_block):
    if m.group(1) not in top_sellers:
        top_sellers.append(m.group(1))
all_listing = raw['listings'].get('/magazin/shop/', [])

listing_members = {}  # old product url -> set(list urls)
for lurl, slugs in raw['listings'].items():
    for s in slugs:
        listing_members.setdefault(s, set()).add(lurl)

products = []
used = set()
images = {}
for old_url, p in raw['products'].items():
    name = tidy_name(html.unescape(p['name']))
    crumbs = [h for h, _ in p['crumbs']][3:]
    memberships = set(crumbs) | listing_members.get(old_url, set())

    cats, subs = [], []
    for rx, cat, sub in NAME_RULES:
        if re.search(rx, name):
            cats.append(cat)
            if sub:
                subs.append(f'{cat}/{sub}')
            break
    for m in sorted(memberships):
        c = OLD_TO_CAT.get(m)
        if c and c not in cats and not (c in ('podarunky',) and cats):
            if c == 'novorichna-kolektsiya' or not cats:
                cats.append(c)
        if m in SUBS:
            c2, s2 = SUBS[m]
            key = f'{c2}/{s2}'
            if key not in subs and (c2 in cats or not cats):
                if c2 not in cats:
                    cats.append(c2)
                subs.append(key)
    if not cats:
        cats = ['aksesuary']
    # кашпо-форми та гіпсові матеріали також видно в розділі «Для кашпо»
    if 'formy/formi-dlya-kashpo' in subs and 'dlya-kashpo' not in cats:
        cats.append('dlya-kashpo')
    # аромаолії для дифузорів також у розділі «Для дифузорів»
    if 'aromaolii/dlya-difuzoriv' in subs and 'dlya-dyfuzoriv' not in cats:
        cats.append('dlya-dyfuzoriv')
        subs.append('dlya-dyfuzoriv/aromaolii-dlya-difuzoriv')
    if XMAS_RE.search(name) or '/magazin/shop/christmas/' in memberships:
        if 'novorichna-kolektsiya' not in cats:
            cats.append('novorichna-kolektsiya')
    primary = next(c for c in cats if c != 'novorichna-kolektsiya') if any(c != 'novorichna-kolektsiya' for c in cats) else cats[0]

    # варіанти
    dim_names = [d['name'] for d in p['vdims']]
    variants = []
    seen_labels = set()
    for v in p['variants']:
        props = {x['name']: str(x['value']) for x in v['props']}
        if dim_names:
            label = ' · '.join(props.get(dn, '') for dn in dim_names if props.get(dn)).strip()
        else:
            label = v['name'].replace(name, '').strip() if v['name'] != name else ''
        if not label:
            label = v['name']
        if label in seen_labels:
            continue
        seen_labels.add(label)
        variants.append({'label': label, 'price': round(v['price'], 2), 'available': v['availability'] == 'InStock', 'sku': v.get('sku')})
    # порядок варіантів як у селекторі
    if p['vdims'] and len(p['vdims']) == 1:
        order = [x['value'] for x in p['vdims'][0]['values']]
        variants.sort(key=lambda v: order.index(v['label']) if v['label'] in order else 99)
    if len(variants) == 1:
        variants[0]['label'] = 'Стандарт'

    # характеристики
    props_all = []
    seen_p = set()
    for x in p['variants'][0]['props']:
        if x['name'] in dim_names:
            continue
        k = (x['name'], str(x['value']))
        if k not in seen_p:
            seen_p.add(k)
            props_all.append({'name': x['name'], 'value': str(x['value'])})
    brand = p['variants'][0].get('brand')
    if brand in ('Без бренду', ''):
        brand = None
    if brand and not any(pp['name'] == 'Виробник' for pp in props_all):
        props_all.append({'name': 'Виробник', 'value': brand})

    # мітки
    labs = set()
    for l in labels_from_cards.get(old_url, []):
        if l in LABEL_MAP:
            labs.add(LABEL_MAP[l])
    for l in p.get('own_labels', []):
        if l in LABEL_MAP:
            labs.add(LABEL_MAP[l])
    if old_url in top_sellers and not labs:
        labs.add('hit')

    desc = p['desc']
    if not desc.strip():
        jd = p['variants'][0].get('desc', '')
        desc = f'<p>{html.escape(jd)}</p>' if jd else ''
    # прибрати посилання на старий домен з описів
    desc = re.sub(r'href="https?://4candles\.in\.ua', 'href="', desc)
    summary = plain(desc)
    if len(summary) > 180:
        summary = summary[:177].rsplit(' ', 1)[0] + '…'

    slug = slugify(old_url, used)
    imgs = []
    for i, u in enumerate(p['images'][:6]):
        key = f'{slug}-{i}'
        images[key] = u
        imgs.append({'sm': f'/images/p/{key}-sm.webp', 'lg': f'/images/p/{key}-lg.webp', 'w': 1000, 'h': 1000})

    if old_url in top_sellers:
        order = top_sellers.index(old_url)
    elif old_url in home_order:
        order = 20 + home_order.index(old_url)
    elif old_url in all_listing:
        order = 100 + all_listing.index(old_url)
    else:
        order = 1000
    unit_m = re.search(r'data-unit="([^"]*)"', p.get('price_block', ''))
    products.append({
        'slug': slug,
        'name': name,
        'brand': brand,
        'oldUrl': old_url,
        'category': primary,
        'categories': cats,
        'subcategories': subs,
        'labels': sorted(labs),
        'available': any(v['available'] for v in variants),
        'variantLabel': None if len(variants) == 1 else (dim_names[0] if len(dim_names) == 1 else (' / '.join(dim_names) if dim_names else None)),
        'variants': variants,
        'priceMin': min(v['price'] for v in variants),
        'priceMax': max(v['price'] for v in variants),
        'unit': (p.get('unit') or '').rstrip('.') or None,
        'images': imgs,
        'descriptionHtml': desc,
        'summary': summary,
        'props': props_all,
        'order': order,
    })

# порядок: спершу популярні, потім доступні, потім за категорією
cat_rank = {c[0]: i for i, c in enumerate(CATS)}
products.sort(key=lambda p: (p['order'] if p['order'] < 1000 else 1000, not p['available'], cat_rank.get(p['category'], 99), p['name']))
for i, p in enumerate(products):
    p['order'] = i

# категорії
categories = []
for is_col, group in ((False, CATS), (True, COLLECTIONS)):
    for slug, name, short, old, img, icon, intro in group:
        members = [p for p in products if slug in p['categories']]
        subs = {}
        for p in members:
            for s in p['subcategories']:
                c, sub = s.split('/')
                if c == slug:
                    subs[sub] = subs.get(sub, 0) + 1
        sub_list = []
        for sub, cnt in sorted(subs.items(), key=lambda x: -x[1]):
            old_sub = next((k for k, v in SUBS.items() if v == (slug, sub)), '')
            sub_list.append({'slug': sub, 'name': SUB_NAMES.get(sub, sub), 'oldUrl': old_sub, 'count': cnt})
        categories.append({
            'slug': slug, 'name': name, 'short': short, 'oldUrl': old, 'image': f'/images/cat/{img}.webp', 'icon': icon,
            'intro': intro, 'subcategories': sub_list if len(sub_list) > 1 or (sub_list and sub_list[0]['count'] < len(members)) else [],
            'count': len(members), **({'collection': True} if is_col else {}),
        })

out = REPO / 'src' / 'data'
(out / 'products.json').write_text(json.dumps(products, ensure_ascii=False, indent=1))
(out / 'categories.json').write_text(json.dumps(categories, ensure_ascii=False, indent=1))
(RAW / 'images.json').write_text(json.dumps(images, ensure_ascii=False, indent=1))
print(len(products), 'products;', len(images), 'images')
for c in categories:
    print(f"{c['slug']:24} {c['count']:4}  subs: " + ', '.join(f"{s['slug']}({s['count']})" for s in c['subcategories']))
