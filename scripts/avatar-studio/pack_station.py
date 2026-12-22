"""Preserve the three lighting channels and the alignment of both camera passes."""
import json
from hashlib import sha256
from pathlib import Path
import sys
from PIL import Image, ImageFilter


def pack(folder):
    target=folder/'pack'
    target.mkdir(exist_ok=True)
    layout=json.loads((folder/'layout.json').read_text())
    atlas=Image.open(folder/'station.png').convert('RGBA')
    result={}
    for key,(x,y,u,v,w,h) in layout.items():
        part=atlas.crop((3*u,3*v,3*(u+w),3*(v+h)))
        left,top,right,bottom=part.getchannel('A').getbbox()
        if min(left,top,part.width-right,part.height-bottom)<6:
            raise ValueError('Clipped garment '+key+' '+str((left,top,right,bottom)))
    outline=Image.new('RGBA',atlas.size,(37,4,5,255))
    outline.putalpha(atlas.getchannel('A').filter(ImageFilter.MaxFilter(7)))
    outline.alpha_composite(atlas)
    for n in (1,2):
        path=target/'station.webp'
        size=tuple(t//3*n for t in atlas.size)
        # Quantize the lights independently, then store them without chroma
        # subsampling. Otherwise gold cord bleeds into the dark wool.
        pixels=outline.resize(size,Image.Resampling.LANCZOS)
        levels=[min(255,round(v/3)*3) for v in range(256)]
        pixels.point(levels*3+list(range(256))).save(path,lossless=True,method=5)
        name=f'station-{n}x-'+sha256(path.read_bytes()).hexdigest()[:10]+'.webp'
        path.rename(target/name)
        for key,(x,y,u,v,w,h) in layout.items():
            result[key+('@2' if n==2 else '')]=[name,x,y,u*n,v*n,w*n,h*n]
    (target/'cuts.json').write_text(json.dumps(result,sort_keys=True))


if __name__=='__main__':
    pack(Path(sys.argv[1]))
