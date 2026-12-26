"""Publish the jacket light channels and the dressed night coat at 1x and 2x."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess

import numpy as np

from PIL import Image, ImageFilter
from wardrobe_pack import save_webp, SIZE

LANCZOS = Image.Resampling.LANCZOS


def coat_plates(source):
    path = source/'coat-ink.png'
    subprocess.run(['inkscape', str(Path(__file__).with_name('coat-ink.svg')),
                    '--export-filename='+str(path.resolve())],check=True)
    box = (175*3, 220*3, 471*3, 472*3)
    ink = Image.open(path).convert('RGBA').crop(box)
    for name in ['night','bib']:
        with Image.open(source/(name+'.png')) as shot:
            assert shot.size == (2040,3180)
            fabric = shot.convert('RGBA').crop(box)
        alpha = fabric.getchannel('A')
        fabric.alpha_composite(ink)
        fabric.putalpha(alpha)
        yield fabric.resize((592,504), LANCZOS)


def pack(source, photos, target, *, coat_only=False):
    target.mkdir(parents=True,exist_ok=True)
    entries = {}
    def register(key, artwork, x, y, channel=False):
        assert artwork.width%2 == artwork.height%2 == 0
        w,h = artwork.size
        for density, image in [(2,artwork),(1,artwork.resize((w//2,h//2),LANCZOS))]:
            # Lossless data protects independent wool, shirt and brass channels.
            label = f'tailored-{key}-{density}x'
            if channel:
                path = target/(label+'.webp')
                image.save(path,lossless=True,method=4)
                name = label+'-'+sha256(path.read_bytes()).hexdigest()[:10]+'.webp'
                path.rename(target/name)
            else:
                name = save_webp(target,label,image,3)
            entries[key+('@2' if density==2 else '')] = [name,x,y,0,0,*image.size]

    if not coat_only:
        jacket = Image.open(source/'blazer.png').convert('RGBA')
        assert jacket.size == (1020,930)
        border = Image.new('RGBA',jacket.size,(37,4,5,255))
        border.putalpha(jacket.getchannel('A').filter(ImageFilter.MaxFilter(7)))
        border.alpha_composite(jacket)
        register('mens-jacket2',border.resize((680,620),LANCZOS),154,219,True)

    regular,bib = coat_plates(source)
    # The original dressed photos supply the exact waistband, skirt opening,
    # hands' contact edge and lower hem. Blend back below the altered block.
    y,x = np.indices((regular.height,regular.width),dtype=float)/2
    x += 175
    y += 220
    def ramp(t):
        t = np.clip(t,0,1)
        return t*t*(3-2*t)
    # Keep the fitted collar and its stitches in a single exposure. Only
    # crossfade at the waistband, extending the join past the far sleeve.
    end = 418 + ramp((x-409)/16)*25
    mask = Image.fromarray(np.uint8(255*(1-ramp((y-end)/28))))
    outfits = sorted(photos.glob('top-night_bottom-*.png'))
    if not outfits:
        raise ValueError('Expected assembled 680x1060 photos')
    for path in outfits:
        original = Image.open(path).convert('RGBA')
        assert original.size == SIZE
        x,y,r,b = original.getchannel('A').getbbox()
        if (x,r) != (175,471):
            raise ValueError('Check studio camera and cuffs on '+path.stem)
        base = original.crop((x,220,r,b)).resize((592,(b-220)*2),LANCZOS)
        base.paste(bib if path.stem.endswith('-overall') else regular,(0,0),mask)
        register(path.stem,base,x,220)
    (target/'cuts.json').write_text(json.dumps(entries,sort_keys=True,indent=2)+'\n')


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--coat-only', action='store_true', help='Leave the separate menswear pack untouched')
    for name in ('source', 'photos', 'target'):
        parser.add_argument(name, type=Path)
    pack(**vars(parser.parse_args()))
