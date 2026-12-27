"""Refit the starlight brooch and explorer dial on their original hair casts.

Pass the exported patterns, installed studio directory, a separate output
directory and the original pack_couture / pack_sculpt exposure folders.
Install the resulting cuts.json with install_couture.py. updates.json
also maps the previous sheet names to their replacements.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

from pack_couture import tint
from pack_long_hair import CUTS
from pack_sculpt import EXPANSION, FIRST, MALE, MENS_SECOND, finish
from wardrobe_hats import ART, BOX, HAIR, dress_head
from wardrobe_pack import SIZE

# Include the old and new projected ornaments and their soft contact shadows.
# Keep the unaltered fit, hair below the hat and other atlas cells byte-exact.
REPAIRS = {'hat-starlit': (248, 82, 375, 226), 'hat-forest': (263, 138, 319, 189)}


def build(patterns, assets, output, shots):
    data = json.loads((patterns / 'items.json').read_text())
    atlas = {}
    for manifest in ('manifest.json', 'long-hair-v2.json'):
        atlas.update(json.loads((assets / manifest).read_text()))
    styles = {i['id']: i['style'] for i in data if i['slot'] == 'hair'}
    art = {}
    for item in data:
        if item['id'] in REPAIRS:
            x,y,w,h = item['source']
            with Image.open(ART / (item['atlas'] + '.png')) as source:
                art[item['id']] = source.crop((x,y,x+w,y+h)).convert('RGBA')

    def exposure(name):
        return next((p for p in shots if (p / name).is_file()), None)

    def cast(key):
        male = key.startswith('male-')
        style = key.split('hair-')[1]
        if male:
            fit = (MALE | MENS_SECOND)[style]
            name = 'male-' + style
        elif key + '_hat-starlit@2' in atlas:
            fit = (FIRST | EXPANSION)[style]
            # A low tie from the fitted exposure, never the uncovered bow.
            name = 'silver-low' if style == 'silver' else style
        else:
            fit = CUTS.get(style, HAIR[styles.get(key, 'bob')])
            folder = exposure(style + '.png')
            if not folder:
                raise FileNotFoundError(style + '.png')
            with Image.open(folder / (style + '.png')) as photo:
                return tint(photo, style).resize(SIZE, Image.Resampling.LANCZOS), fit, 1
        folder = exposure(name + '-ink.png')
        if not folder:
            raise FileNotFoundError(name + '-ink.png')
        return finish(folder, name), fit, 2

    def holdout(male, density):
        src = 'peach-face-smile' + ('-male@3' if male else '')
        file,x,y,u,v,w,h = atlas[src]
        s = 3 if male else 1
        face = Image.new('L', ((BOX[2]-BOX[0])*s, (BOX[3]-BOX[1])*s))
        with Image.open(assets / file) as sheet:
            face.paste(sheet.crop((u,v,u+w,v+h)).getchannel('A'), ((x-BOX[0])*s, (y-BOX[1])*s))
        return np.asarray(face.resize(((BOX[2]-BOX[0])*density, (BOX[3]-BOX[1])*density),
                                      Image.Resampling.LANCZOS))

    sheets = {}
    def replace(key, source, density, area):
        file,x,y,u,v,w,h = atlas[key]
        if file not in sheets:
            with Image.open(assets / file) as bitmap:
                sheets[file] = bitmap.convert('RGBA')
        a,b,r,t = (z*density for z in area)
        left, top = x*density, y*density
        box = max(a,left), max(b,top), min(r,left+w), min(t,top+h)
        if box[0] >= box[2] or box[1] >= box[3]:
            raise ValueError('Empty fitting region: ' + key)
        sheets[file].paste(source.crop(box), (u+box[0]-left, v+box[1]-top))

    heads = [key.removesuffix('_hat-starlit') for key in atlas if key.endswith('_hat-starlit')]
    for head in heads:
        # Legacy male portraits are retained for old catalogs. Current male
        # heads have an independent prefixed key, never a shared female fit.
        if 'male-' + head in heads:
            continue
        photo, fit, density = cast(head)
        face = holdout(head.startswith('male-'), density)
        for hat, area in REPAIRS.items():
            key = head + '_' + hat
            plate, dye = dress_head(photo, art[hat], hat, fit, face, density=density, with_mask=True)
            if density == 2:
                replace(key+'@2', plate, 2, area)
                replace(key+'-dye@2', dye, 2, area)
                plate = plate.resize(SIZE, Image.Resampling.LANCZOS)
                dye = dye.resize(SIZE, Image.Resampling.LANCZOS)
            plate.putalpha(plate.getchannel('A').point(lambda v: 0 if v < 10 else v))
            replace(key, plate, 1, area)
            replace(key+'-dye', dye, 1, area)

    output.mkdir(exist_ok=True, parents=True)
    changes = {}
    for name, sheet in sheets.items():
        prefix = name.rsplit('-',1)[0]
        temp = output / (prefix + '.webp')
        sheet.save(temp, lossless=True, exact=True, method=3)
        dest = prefix + '-' + hashlib.sha256(temp.read_bytes()).hexdigest()[:10] + '.webp'
        temp.replace(output / dest)
        changes[name] = dest
    # Re-register whole sheets, including unchanged cells packed beside
    # the refit. Their camera and atlas coordinates must not move.
    cuts = {key: [changes[name], *bounds] for key, (name, *bounds) in atlas.items() if name in changes}
    (output / 'cuts.json').write_text(json.dumps(cuts, sort_keys=True)+'\n')
    (output / 'updates.json').write_text(json.dumps(changes, indent=2, sort_keys=True)+'\n')
    print(len(changes), 'sheets;', sum((assets / f).stat().st_size for f in changes),
          '->', sum((output / f).stat().st_size for f in changes.values()), 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('patterns', 'assets', 'output'):
        parser.add_argument(arg, type=Path)
    parser.add_argument('shots', type=Path, nargs='+')
    build(**vars(parser.parse_args()))
