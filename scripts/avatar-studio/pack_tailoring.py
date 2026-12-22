"""Publish the jacket light channels and the dressed night coat at 1x and 2x."""
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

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


def pack(source, photos, target):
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
    # Fade the original folded collar into the new shoulder so the throat
    # stays seated even with the darkest skin. Only the far arm extends
    # beyond the waist join. Preserve the waistband in all ten photographs.
    collar = (1-ramp((abs(x-330)-16)/9)) * (1-ramp((y-250)/12))
    end = 418 + ramp((x-409)/16)*25
    mask = Image.fromarray(np.uint8(255*(1-ramp((y-end)/28))*(1-.82*collar)))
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
    pack(*map(Path,sys.argv[1:]))
