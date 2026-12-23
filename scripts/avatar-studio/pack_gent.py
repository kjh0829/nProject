"""Register the posed suit, trousers, shoes and hands at 1x and 2x."""
from hashlib import sha256
from pathlib import Path
import json
import sys

from PIL import Image, ImageFilter

from pack_portraits import TONES
from wardrobe_pack import toned, save_webp


def pack(folder):
    out=folder/'pack'
    out.mkdir(exist_ok=True)
    entries={}

    def register(name, image, x, y, skin=False):
        for density in (1,2):
            cut=image if density==2 else image.resize((image.width//2,image.height//2),Image.Resampling.LANCZOS)
            label=f'{name}-{density}x'
            if skin:
                filename=save_webp(out,label,cut,3)
            else:
                # Keep the three dye channels independent even along fine piping.
                path=out/'lights.webp'
                levels=[min(255,round(v/4)*4) for v in range(256)]
                cut.point(levels*3+list(range(256))).save(path,lossless=True,method=4)
                filename=f'{label}-{sha256(path.read_bytes()).hexdigest()[:10]}.webp'
                path.rename(out/filename)
            entries[name+('@2' if density==2 else '')]=[filename,x,y,0,0,*cut.size]

    atlas=Image.open(folder/'menswear.png').convert('RGBA')
    for key,(x,y,u,v,w,h) in json.loads((folder/'layout.json').read_text()).items():
        part=atlas.crop((2*u,2*v,2*(u+w),2*(v+h)))
        l,t,r,b=part.getchannel('A').getbbox()
        if min(l,t,part.width-r,part.height-b)<5:
            raise ValueError(f'Clipped {key}: {l,t,r,b}')
        edge=Image.new('RGBA',part.size,(37,4,5,255))
        edge.putalpha(part.getchannel('A').filter(ImageFilter.MaxFilter(5)))
        edge.alpha_composite(part)
        register('mens-'+key,edge,x,y)
    skin=Image.open(folder/'hands.png').convert('RGBA')
    assert skin.size==(1360,2120)
    skin=skin.crop((290,902,1020,1180))
    l,t,r,b=skin.getchannel('A').getbbox()
    assert min(l,t,skin.width-r,skin.height-b)>=4
    for tone,multiplier in TONES.items():
        register('mens-hands-'+tone,toned(skin,multiplier,False),145,451,True)
    (out/'cuts.json').write_text(json.dumps(entries,sort_keys=True))


if __name__=='__main__':
    pack(Path(sys.argv[1]))
