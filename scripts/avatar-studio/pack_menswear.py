"""Downsample the three-channel light passes and ink the projected silhouette."""
import json,sys
from pathlib import Path
from PIL import Image,ImageFilter
from wardrobe_pack import SIZE,pack
out=Path(sys.argv[1])
parade='--parade' in sys.argv
if parade:
    # The fitted yokes and small enamel settings are exposed at 3x.
    from pack_collection import pack as pack_collection
    pack_collection(out)
    raise SystemExit
src=Image.open(out/'menswear.png').convert('RGBA')
sprites={}
for name,(x,y,u,v,w,h) in json.loads((out/'layout.json').read_text()).items():
    part=src.crop((2*u,2*v,2*(u+w),2*(v+h)))
    border=part.getchannel('A').filter(ImageFilter.MaxFilter(7))
    image=Image.new('RGBA',part.size,(37,4,5,255))
    image.putalpha(border)
    image.alpha_composite(part)
    sprite=Image.new('RGBA',SIZE)
    sprite.paste(image.resize((w,h),Image.Resampling.LANCZOS),(x,y))
    sprites['mens-'+name]=sprite
pack(out/'pack',{'tailor':sprites},'cuts.json',3)
