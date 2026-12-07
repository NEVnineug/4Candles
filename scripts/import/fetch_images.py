#!/usr/bin/env python3
"""
Завантажує фото товарів з 4candles.in.ua і зберігає їх у public/images/p/
як квадратні WebP 480 px (картки) і 1000 px (сторінка товару).

Запуск: python3 scripts/import/fetch_images.py <images.json> <repo_dir>
"""
import io
import json
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image, ImageOps

images = json.loads(Path(sys.argv[1]).read_text())
out = Path(sys.argv[2]) / 'public' / 'images' / 'p'
out.mkdir(parents=True, exist_ok=True)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
BG = (245, 239, 230)  # --surface-2: фон для прозорих PNG


def square(img: Image.Image, size: int) -> Image.Image:
    img = ImageOps.exif_transpose(img)
    if img.mode in ('RGBA', 'LA', 'P'):
        img = img.convert('RGBA')
        bg = Image.new('RGB', img.size, BG)
        bg.paste(img, mask=img.split()[-1])
        img = bg
    else:
        img = img.convert('RGB')
    return ImageOps.fit(img, (size, size), Image.LANCZOS, centering=(0.5, 0.5))


ok = fail = 0
for key, url in images.items():
    lg = out / f'{key}-lg.webp'
    sm = out / f'{key}-sm.webp'
    if lg.exists() and sm.exists():
        continue
    r = subprocess.run(['curl', '-sfL', '--compressed', '-A', UA, url.replace(' ', '%20')], capture_output=True)
    time.sleep(0.15)
    try:
        img = Image.open(io.BytesIO(r.stdout))
        img.load()
    except Exception as e:  # noqa: BLE001
        fail += 1
        print('FAIL', key, url, e, flush=True)
        continue
    square(img, 1000).save(lg, 'WEBP', quality=76, method=6)
    square(img, 480).save(sm, 'WEBP', quality=74, method=6)
    ok += 1
    if ok % 50 == 0:
        print(ok, 'done', flush=True)
print('ok', ok, 'fail', fail)
