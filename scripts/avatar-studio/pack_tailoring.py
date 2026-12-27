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


def contact_light(fabric, drape=None):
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
    # A soft return across the sleeve, interrupted at the elbow. Dark twill
    # otherwise loses the turning light when downsampled to the item card.
    # Follow the same two darts as the rig and exclude the knit and metal.
    x = np.arange(r.shape[1])[None,:]/3 + 175
    def wash(cx, cy, w, h):
        return np.exp(-((x-cx)/w)**2-((y-cy)/h)**2)
    flex = y-.47*(x-242)
    arm = 248-.44*(y-389)
    roll = (.18*wash(arm-7,347,12,50) + .16*wash(arm-6,436,11,28)
            -.21*wash(arm+14,354,10,61) -.15*wash(arm+12,427,10,33))
    roll += wash(247,396,23,26)*(.22*np.exp(-((flex-386)/7)**2)
                                 -.15*np.exp(-((flex-395)/5)**2))
    roll += .13*wash(425+.31*(y-413),414,8,34) - .18*wash(439+.29*(y-409),407,10,28)
    dart = 307-.42*(y-500)
    fall = .17*wash(dart-12,568,13,58) - .19*wash(dart+4,568,11,59)
    fall += .12*wash(297,456,11,40)-.18*wash(315,461,9,47)
    if drape:
        # A wider return turns the far facing towards the light. Place the
        # crease under the pocket, tapering out towards the rolled hem.
        t = np.clip((y-518)/104,0,1)
        fold = 426 + (11 if drape=='bell' else 6)*t - 3*np.sin(np.pi*t)
        fall += (.19*wash(fold-5,579,6,41) - .24*wash(fold+3,579,4,47)
                 + .11*wash(fold+11,592,6,43) - .16*wash(fold+17,593,4,44))
        fall -= .22*wash(429,522,10,5)
        # Follow the photographed hem on each side, not a horizontal stripe.
        level = (np.arange(len(a))[:,None]/3 + 220)
        edge = np.max(np.where(a>128,level,0),axis=0)
        turn = edge-y
        fall += np.where((edge>610)&(turn>0),
                         .085*np.exp(-((turn-5)/1.2)**2)-.16*np.exp(-((turn-2)/2.4)**2),0)
    gain = (1-shade)*(1+wool*(roll+fall))
    rgba[:,:,:3] = np.clip(np.rint(rgba[:,:,:3]*gain[:,:,None]),0,255)
    return Image.fromarray(rgba)


def coat_plates(source, fronts=None):
    path = source/'coat-ink.png'
    subprocess.run(['inkscape', str(Path(__file__).with_name('coat-ink.svg')),
                    '--export-filename='+str(path.resolve())],check=True)
    box = (175*3, 220*3, 471*3, 646*3)
    ink = Image.open(path).convert('RGBA').crop(box)
    for name in (('flare','bell') if fronts else ('night','bib')):
        with Image.open(source/(('night' if fronts else name)+'.png')) as shot:
            assert shot.size == (2040,3180)
            fabric = shot.convert('RGBA').crop(box)
        if fronts:
            # Reuse the original sleeves, head holdout and collar. Join the
            # front-only exposure inside opaque twill, above the knit hem.
            with Image.open(fronts/(name+'.png')) as shot:
                assert shot.size == (2040,3180)
                fabric.paste(shot.convert('RGBA').crop((box[0],450*3,box[2],box[3])),
                             (0,(450-220)*3))
        alpha = fabric.getchannel('A')
        fabric.alpha_composite(ink)
        fabric.putalpha(alpha)
        yield contact_light(fabric, name if fronts else None)


def pack(source, photos, target, *, coat_only=False, skirt_fronts=False):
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

    def wool_stencil(image):
        rgba = np.asarray(image,dtype=np.int16)
        wool = np.clip((rgba[:,:,2]-rgba[:,:,1]-1)/10,0,1)
        return Image.fromarray(np.uint8(np.rint(255*wool)))

    size = (592,852)
    if skirt_fronts:
        for name,coat in zip(('flare','bell'),coat_plates(source,photos)):
            key = 'top-night-'+name
            register(key,coat.resize(size,LANCZOS),175,220)
            register(key+'-wool',wool_stencil(coat).resize(size,Image.Resampling.BOX),175,220,True)
        (target/'cuts.json').write_text(json.dumps(entries,sort_keys=True,indent=2)+'\n')
        return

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
    stencil = wool_stencil(regular)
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
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--skirt-fronts',action='store_true', help='Pack the original upper and the two open skirt exposures')
    mode.add_argument('--coat-only', action='store_true', help='Leave the separate menswear pack untouched')
    for name in ('source', 'photos', 'target'):
        parser.add_argument(name, type=Path)
    pack(**vars(parser.parse_args()))
