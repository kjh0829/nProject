"""Pack the co-photographed waist as a dye-independent holdout and contact pass."""
from hashlib import sha256
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

# The overlap is inside every trouser plate at both zoom levels.
LEFT, TOP, WIDTH, HEIGHT = 245, 428, 196, 122


def exposure(shot):
    rgba=np.asarray(shot.convert('RGBA'),dtype=np.float32)/255
    shirt,leg,depth,alpha=rgba.transpose(2,0,1)
    front=(shirt*alpha>.5)
    lower=(leg*alpha>.5)
    if not front[:10,158:218].all() or lower[:40,145:240].any():
        raise ValueError('A waistband or pocket crossed the jacket')
    if not lower[-8:,104:155].all():
        raise ValueError('Missing trouser surface below the hem')
    # The projected texture has a 1px ink border. Leave one pixel of overlap
    # under that ink when cutting the hidden portion out of the lower fabric.
    hidden=nd.minimum_filter(front,size=5)
    # A short, soft return of the hem on the trousers, not on skin or the
    # backdrop. The visible 3D leg depth changes at fly, pocket and belt.
    fall=nd.gaussian_filter(nd.shift(front.astype(float),(8,2),order=1),4.5)
    contact=nd.gaussian_filter(nd.shift(front.astype(float),(4,1),order=1),2)
    close=np.clip(.55+depth,.65,1)
    shadow=(.25*fall+.23*contact)*close*nd.maximum_filter(lower,size=3)
    if shadow.max()<.15 or shadow[-1].max()>.01:
        raise ValueError('Missing or clipped hem shadow')
    # R removes covered fabric, G attenuates the exposed lower material.
    # Lossless RGB avoids alpha rounding and colour bleed between the passes.
    return Image.fromarray(np.stack([hidden*255,np.round(shadow*64)*4,
                                     np.zeros_like(depth)],axis=2).astype(np.uint8))


def pack(folder):
    target=folder/'pack'
    target.mkdir(exist_ok=True)
    layout=json.loads((folder/'layout.json').read_text())
    records={}
    groups={}
    with Image.open(folder/'dressed.png') as source:
        for key,(x,y,u,v,w,h) in layout.items():
            a,b=u+LEFT-x,v+TOP-y
            shot=source.crop((a*2,b*2,(a+WIDTH)*2,(b+HEIGHT)*2))
            try:
                tile=exposure(shot)
            except ValueError as exc:
                raise ValueError(f'{key}: {exc}') from exc
            groups.setdefault(key.split('_')[0],[]).append((key,tile))
    # Keep future trousers within the mobile surface budget, 16 per sheet.
    chunks=((label,group[i:i+16]) for label,group in groups.items()
            for i in range(0,len(group),16))
    for label,tiles in chunks:
        for scale in (1,2):
            w,h=WIDTH*scale,HEIGHT*scale
            atlas=Image.new('RGB',(4*w,((len(tiles)+3)//4)*h))
            assert max(atlas.size)<=1600 and atlas.width*atlas.height<=1600000
            for i,(key,tile) in enumerate(tiles):
                atlas.paste(tile if scale==2 else tile.resize((w,h),Image.Resampling.BOX),
                            (i%4*w,i//4*h))
            path=target/'exposure.webp'
            atlas.save(path,lossless=True,method=4)
            name=f'{label}-{scale}x-{sha256(path.read_bytes()).hexdigest()[:10]}.webp'
            path.rename(target/name)
            for i,(key,tile) in enumerate(tiles):
                records[key+('@2' if scale==2 else '')]=[name,LEFT,TOP,i%4*w,i//4*h,w,h]
    (target/'cuts.json').write_text(json.dumps(records,sort_keys=True))
    print(f'{len(layout)} fitted pairs, {len(records)} studio passes')


if __name__=='__main__':
    pack(Path(sys.argv[1]))
