"""Publish the jacket light channels and the dressed night coat at 1x and 2x."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess

import numpy as np

from PIL import Image, ImageFilter
from scipy import ndimage
from wardrobe_pack import save_webp, SIZE

LANCZOS = Image.Resampling.LANCZOS


def contact_light(fabric):
    """A narrow return under the opening and the raised, warm metal details."""
    rgba = np.array(fabric)
    r,g,b,a = rgba.astype(np.float32).transpose(2,0,1)
    wool = np.clip((b-g-1)/10,0,1) * (a/255)
    gold = np.clip((g-b-31)/18,0,1) * (a/255)
    # Both are projections of the actual photograph, including the notch.
    # Avoid an independent outline that can drift off the rolled edge.
    def cast(mask, offset, blur):
        moved = ndimage.shift(mask,offset,order=0,mode='constant')
        return ndimage.gaussian_filter(moved,blur)
    y = np.arange(len(r))[:,None]/3 + 220
    knit = (1-wool)*(1-gold)*np.clip((y-254)/12,0,1)
    shade = knit*(.20*cast(wool,(5,3),6)+.15*cast(wool,(1,0),2))
    shade += .64*wool*cast(gold,(5,2),2.6)
    rgba[:,:,:3] = np.rint(rgba[:,:,:3]*(1-shade[:,:,None]))
    return Image.fromarray(rgba)


def coat_plates(source):
    path = source/'coat-ink.png'
    subprocess.run(['inkscape', str(Path(__file__).with_name('coat-ink.svg')),
                    '--export-filename='+str(path.resolve())],check=True)
    box = (175*3, 220*3, 471*3, 646*3)
    ink = Image.open(path).convert('RGBA').crop(box)
    for name in ['night','bib']:
        with Image.open(source/(name+'.png')) as shot:
            assert shot.size == (2040,3180)
            fabric = shot.convert('RGBA').crop(box)
        alpha = fabric.getchannel('A')
        fabric.alpha_composite(ink)
        fabric.putalpha(alpha)
        yield contact_light(fabric)


def pack(source, photos, target, *, coat_only=False):
    target.mkdir(parents=True,exist_ok=True)
    entries = {}
    def register(key, artwork, x, y, channel=False):
        assert artwork.width%2 == artwork.height%2 == 0
        w,h = artwork.size
        # A ringing filter would leak a trace of dye into the brass centres.
        filter_mode = Image.Resampling.BOX if artwork.mode == 'L' else LANCZOS
        for density, image in [(2,artwork),(1,artwork.resize((w//2,h//2),filter_mode))]:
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
    # Extract the cool wool before WebP chroma subsampling. The warm inner
    # knit and brass are fixed, including the brooch and the tiny cuff studs.
    # Use one stencil for all bottoms. Their own visibility runs first.
    rgba = np.asarray(regular,dtype=np.int16)
    wool = np.clip((rgba[:,:,2]-rgba[:,:,1]-1)/10,0,1)
    stencil = Image.fromarray(np.uint8(np.rint(255*wool)))
    size = (592,852)
    regular,bib = (im.resize(size,LANCZOS) for im in (regular,bib))
    register('top-night',regular,175,220)
    register('top-night-wool',stencil.resize(size,Image.Resampling.BOX),175,220,True)
    # Keep the actual photographed jeans/skirts and the depth-tested leg
    # openings. Away from the central slit use the full-detail front panels,
    # cuffs and hem at both densities. Both exposures use the same pattern.
    y,x = np.indices((regular.height,regular.width),dtype=float)/2
    x += 175
    y += 220
    def ramp(t):
        t = np.clip(t,0,1)
        return t*t*(3-2*t)
    # Follow the turn below the waist. Cross-fade inside the binding,
    # clear of the last two rows of brass on the high-density front.
    left = 342 - 5*ramp((y-480)/46) - 14*ramp((y-526)/70)
    opening = ramp((x-left)/4) * ramp((411-x)/4) * ramp((y-431)/25)
    # Keep the actual outer silhouette of the dressed shot. In particular
    # the long skirt drapes beyond the far panel before it reaches the hem.
    coverage = np.asarray(regular.getchannel('A'))/255
    opening = np.maximum(opening,(1-coverage)*ramp((y-494)/16))
    opening = np.maximum(opening,ramp((y-601)/22))
    mask = Image.fromarray(np.uint8(255*(1-opening)))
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
