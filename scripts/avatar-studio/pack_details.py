"""Pack only the rephotographed back locks and hands. Preserve the fitted fronts."""
from hashlib import sha256
from pathlib import Path
import argparse
import json
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
from pack_couture import tint
from pack_portraits import TONES
from wardrobe_pack import SIZE, save_webp, toned

BACKS = ['milktea','aurora','moon','twins','ebony','mist','princess','low','plait','ribbon']


def skin_pass(raw):
    # Work on the 3x exposure. Normalize the blur by coverage so the
    # transparent space between fingers does not add a dark fringe.
    pixels = np.array(raw, dtype=np.float32)
    a = pixels[:,:,3:]/255
    rgb = pixels[:,:,:3]
    soft = gaussian_filter(rgb*a,(2,2,0))/np.maximum(.001,gaussian_filter(a,(2,2,0)))
    rgb += np.clip((rgb-soft)*.65,-23,14)*a
    return Image.fromarray(np.uint8(pixels.clip(0,255)))


def pack(folder, out, registry):
    out.mkdir(exist_ok=True,parents=True)
    for manifest in ['long-hair-v2.json','manifest.json']:
        entries = json.loads((registry/manifest).read_text())
        def record(key,plate,x,y,scale):
            w,h=plate.size
            assert x>=0 and y>=0 and x+w/scale<=SIZE[0] and y+h/scale<=SIZE[1]
            label = f'{key}-{scale}x'
            if manifest=='manifest.json':
                # Match the bare and cuffed fingers across different crop origins.
                # Chroma subsampling shifts their contours by a few pixels.
                temp = out/(label+'.webp')
                plate.save(temp,lossless=True,method=4)
                file = f'{label}-{sha256(temp.read_bytes()).hexdigest()[:10]}.webp'
                temp.rename(out/file)
            else:
                file = save_webp(out,label,plate,4)
            entries[key+('@2' if scale==2 else '')]=[file,x,y,0,0,w,h]
        if manifest.startswith('long'):
            for name in BACKS:
                with Image.open(folder/(name+'-back.png')) as src:
                    assert src.size==(1360,2120)
                    plate=tint(src,name)
                small=plate.resize(SIZE,Image.Resampling.LANCZOS)
                small.putalpha(small.getchannel('A').point(lambda v:0 if v<10 else v))
                x,y,r,b=small.getchannel('A').getbbox()
                assert 143<x<285 and 100<y<175 and (300<r<335 if name=='low' else 385<r<520) and 390<b<546, (name,x,y,r,b)
                record('hair-'+name+'-back',small.crop((x,y,r,b)),x,y,1)
                record('hair-'+name+'-back',plate.crop((x*2,y*2,r*2,b*2)),x,y,2)
        else:
            for part in ['hands','arms','mens-hands']:
                with Image.open(folder/(part+'.png')) as src:
                    assert src.size==(2040,3180)
                    x,y,r,b=src.getchannel('A').getbbox()
                    assert 134*3<x<190*3 and 470*3<r<518*3 and 550*3<b<597*3
                    x,y,r,b=x//3-2,y//3-2,r//3+3,b//3+3
                    plate=skin_pass(src.convert('RGBA').crop((3*x,3*y,3*r,3*b)))
                for tone,mul in TONES.items():
                    key='mens-hands-'+tone if part=='mens-hands' else tone+'-'+part
                    for scale in (1,2):
                        size=((r-x)*scale,(b-y)*scale)
                        record(key,toned(plate.resize(size,Image.Resampling.LANCZOS),mul,False),x,y,scale)
        (out/manifest).write_text(json.dumps(entries,sort_keys=True,separators=(',',':')).replace('],','],\n')+'\n')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder',type=Path)
    cli.add_argument('out',type=Path)
    cli.add_argument('--registry',type=Path,default=Path(__file__).resolve().parents[2]/'docs/assets/studio-wardrobe')
    args=cli.parse_args()
    pack(args.folder,args.out,args.registry)
