"""Builds the light copies of the thumbnails that the site shows.

Run from the repository root after adding PNGs to images/:

    pip install pillow
    python tools/make_thumbs.py

It writes images/thumbs/<name>.webp (black bars cropped, 16:9) and the
picture wall on the home page: images/wall.webp, images/wall-small.webp, wall.json.
The site still works for clips that have no light copy; it uses their own thumbnail.
"""
import colorsys, json, os, random
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import unquote
from PIL import Image, ImageOps

COLS, ROWS, TW, TH = 10, 18, 400, 224
SKIP = {'akamedashing', 'akame', '15', '65', '23', 'Satoruiceskating', '34', '4', 'mobdrop', '14', '75'}


def crop_bars(im):
    """Remove pure black rows at the top and bottom."""
    box = im.convert('L').resize((64, im.height)).point(lambda v: 255 if v > 14 else 0).getbbox()
    if not box or box[3] - box[1] < im.height * .55:
        return im
    return im.crop((0, box[1], im.width, box[3]))


def accent(im):
    """The strongest colour in the picture, light enough to use on black."""
    best, score = (1, .23, .18), 0
    for n, (r, g, b) in im.resize((80, 45)).quantize(12).convert('RGB').getcolors():
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if s > .25 and v > .25 and n ** .5 * s * v > score:
            best, score = colorsys.hsv_to_rgb(h, min(s, .8), 1), n ** .5 * s * v
    return '#%02x%02x%02x' % tuple(round(c * 255) for c in best)


def make(name):
    im = crop_bars(Image.open(f'images/{name}').convert('RGB'))
    im = ImageOps.fit(im, (854, 480), Image.LANCZOS)
    im.save(f'images/thumbs/{os.path.splitext(name)[0]}.webp', quality=80, method=5)
    return im.resize((TW, TH), Image.LANCZOS), accent(im)


def main():
    clips = json.load(open('data.json', encoding='utf-8'))
    os.makedirs('images/thumbs', exist_ok=True)
    found = {}
    for c in clips:
        name = unquote(c.get('thumbnail', '').split('?')[0].split('/')[-1])
        if '/images/' in c.get('thumbnail', '') and os.path.exists(f'images/{name}'):
            found.setdefault(name, c['id'])
    with ThreadPoolExecutor() as pool:
        made = dict(zip(found, pool.map(make, found)))
    names = [n for n in found if os.path.splitext(n)[0] not in SKIP]
    random.Random(7).shuffle(names)
    if not names:
        raise SystemExit('No thumbnails found in images/')
    slots = [names[i % len(names)] for i in range(COLS * ROWS)]
    wall = Image.new('RGB', (COLS * TW, ROWS * TH))
    for i, n in enumerate(slots):
        wall.paste(made[n][0], (i % COLS * TW, i // COLS * TH))
    wall.save('images/wall.webp', quality=74, method=5)
    wall.resize((wall.width // 2, wall.height // 2), Image.LANCZOS).save('images/wall-small.webp', quality=70, method=5)
    json.dump({'cols': COLS, 'rows': ROWS, 'tiles': [found[n] for n in slots],
               'colors': {found[n]: made[n][1] for n in found}}, open('wall.json', 'w'), separators=(',', ':'))
    print(len(found), 'thumbnails,', len(names), 'on the wall')


if __name__ == '__main__':
    main()
