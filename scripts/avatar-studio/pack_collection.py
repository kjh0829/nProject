"""Crop the raw Blender light channels, register both densities and group small cuts."""
from hashlib import sha256
import json
from pathlib import Path
import sys

from PIL import Image, ImageFilter


def pack(folder):
    target = folder/'pack'
    target.mkdir(exist_ok=True)
    group = folder.name
    records = {}
    atlas = Image.open(folder/(group+'.png')).convert('RGBA')
    layout = json.loads((folder/'layout.json').read_text())
    pieces = []
    for key,(x,y,u,v,w,h) in layout.items():
        plate=atlas.crop((3*u,3*v,3*(u+w),3*(v+h)))
        left,top,right,bottom=plate.getchannel('A').getbbox()
        if min(left,top,3*w-right,3*h-bottom)<6:
            raise ValueError('Clipped '+key+' '+str((left,top,right,bottom)))
        l,t=left//3-2,top//3-2
        r,b=(right+2)//3+2,(bottom+2)//3+2
        raw=plate.crop((3*l,3*t,3*r,3*b))
        ink=Image.new('RGBA',raw.size,(35,5,7,255))
        ink.putalpha(raw.getchannel('A').filter(ImageFilter.MaxFilter(5)))
        ink.alpha_composite(raw)
        pieces.append((key,(x+l,y+t),ink.resize(((r-l)*2,(b-t)*2),Image.Resampling.LANCZOS)))

    def flush(tiles):
        for scale in (1,2):
            width=max(x+pic.width//2 for _,_,pic,x,y in tiles)
            height=max(y+pic.height//2 for _,_,pic,x,y in tiles)
            sheet=Image.new('RGBA',(width*scale,height*scale))
            for key,pos,pic,x,y in tiles:
                size=pic.width//2*scale,pic.height//2*scale
                sheet.paste(pic if scale==2 else pic.resize(size,Image.Resampling.LANCZOS),(x*scale,y*scale))
            levels=[min(255,round(i/4)*4) for i in range(256)]
            path=target/'atlas.webp'
            sheet.point(levels*3+list(range(256))).save(path,lossless=True,method=4)
            name=f'look-{group}-{scale}x-'+sha256(path.read_bytes()).hexdigest()[:10]+'.webp'
            path.rename(target/name)
            for key,pos,pic,x,y in tiles:
                records[key+('@2' if scale==2 else '')]=[name,*pos,x*scale,y*scale,pic.width//2*scale,pic.height//2*scale]

    tiles=[]
    x=y=height=0
    for key,pos,pic in sorted(pieces,key=lambda t:-t[2].height):
        if x+pic.width//2>700:
            x=0
            y+=height+3
            height=0
        if y+pic.height//2>565:
            flush(tiles)
            tiles=[]
            x=y=height=0
        tiles.append((key,pos,pic,x,y))
        x+=pic.width//2+3
        height=max(height,pic.height//2)
    flush(tiles)
    (target/'cuts.json').write_text(json.dumps(records,sort_keys=True))


if __name__=='__main__':
    for name in sys.argv[1:]:
        pack(Path(name))
