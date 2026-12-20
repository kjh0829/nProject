"""Bake hair exposure, temple trim and fitted hat masks. No browser warping."""
import json,sys
from pathlib import Path
from functools import lru_cache
from PIL import Image
import numpy as np
import wardrobe_hats as hats
from wardrobe_pack import HAIR_DYES, SIZE, pack, save_webp, dyed_hair
from pack_long_hair import CUTS
from scipy.ndimage import gaussian_filter

TINT={**HAIR_DYES,'lilac':('#422f56','#80679b','#e5cdff'),'silver':('#45324f','#8b7d98','#eadfec')}
for key,ref in dict(mist='chocolate',princess='ebony',hush='forest',low='cafe',ribbon='peach',plait='milktea',
                    bob='starlit',aurora='lilac',part='cocoa',shadow='ebony',dandy='coast',comma='chocolate',
                    frost='silver',ronin='forest').items(): TINT[key]=TINT[ref]

def tint(raw,name):
    source=np.array(raw.convert('RGBA'))
    x,y,r,b=raw.getchannel('A').getbbox()
    pixels=source[y:b,x:r]
    lum=pixels[:,:,:3]@np.array([.27,.59,.14])
    # A narrow graphic rim and a softer inner mass keep pale colours readable.
    lum=gaussian_filter(lum,.76)*.62+lum*.38
    # Diffuse the root into the crown while retaining sharp lines at the tips.
    yy,xx=np.ogrid[y:b,x:r]
    edge=gaussian_filter(lum,3)
    t=np.clip((yy-224)/58,0,1)
    lum=edge+(lum-edge)*(.31+.79*t)
    gleam=np.exp(-((yy-266-.0016*(xx-677)**2)/12)**2)
    lum+=gleam*(4+np.clip((lum-105)/42,0,1)*13)
    for j in range(3):
        stops=[int(c[1+j*2:3+j*2],16) for c in TINT[name]]
        pixels[:,:,j]=np.interp(lum,[33,108,196,240],[*stops,250])
    return Image.fromarray(source)

def build(folder,patterns,native,target,styles):
    items=json.loads((patterns/'items.json').read_text())
    face=np.asarray(Image.open(native/'face-smile.png').crop(hats.BOX).getchannel('A'))
    groups={}
    fabric=hats.fitted_fabric
    designs={}
    for item in items:
        if item['slot']=='hat':
            x,y,w,h=item['source']
            with Image.open(hats.ART/(item['atlas']+'.png')) as sheet:
                designs[item['id']]=sheet.convert('RGBA').crop((x,y,x+w,y+h))
    @lru_cache(None)
    def fitted(hat,cut):return fabric(designs[hat],hat,cut)
    hats.fitted_fabric=lambda art,hat,cut:fitted(hat,cut)
    target.mkdir(exist_ok=True,parents=True)
    data={}
    for name in styles:
        key='hair-'+name
        def save(plate,suffix):
            small=plate.resize(SIZE,Image.Resampling.LANCZOS)
            small.putalpha(small.getchannel('A').point(lambda v:0 if v<10 else v))
            x,y,r,b=small.getchannel('A').getbbox()
            hd=plate.crop((x*2,y*2,r*2,b*2))
            image=save_webp(target,'hd-'+name+suffix,hd,3)
            data[key+suffix+'@2']=[image,x,y,0,0,hd.width,hd.height]
            groups.setdefault('cuts-'+styles[0]+suffix,{})[key+suffix]=small
            return small
        source=tint(Image.open(folder/(name+'.png')),name)
        plain=source.copy()
        if name in ('blossom','forest','cafe','starlit','ribbon'):
            pattern='blossom' if name=='ribbon' else name
            overlay=dyed_hair('hair-'+pattern,Image.open(patterns/('hair-'+pattern+'.png')),Image.new('RGBA',SIZE),False)
            source.alpha_composite(overlay.resize(source.size))
        save(source,'')
        if (folder/(name+'-back.png')).is_file():
            save(tint(Image.open(folder/(name+'-back.png')),name),'-back')
        cropped=plain.resize(SIZE,Image.Resampling.LANCZOS)
        kind=next((i['style'] for i in items if i['id']==key),'short' if name in ('part','shadow','dandy','comma','frost') else 'bob')
        fit=CUTS.get(name,hats.HAIR.get(kind,hats.HAIR['wave']))
        for hat,design in designs.items():
            for stencil in (True,False):
                group=('mask-' if stencil else 'fit-')+styles[0]+'-'+hat
                image=hats.dress_head(cropped,design,hat,fit,face,stencil=stencil)
                groups.setdefault(group,{})[key+'_'+hat+('-dye' if stencil else '')]=image
    pack(target,groups,'cuts.json',3)
    data.update(json.loads((target/'cuts.json').read_text()))
    (target/'cuts.json').write_text(json.dumps(data,sort_keys=True,indent=None,separators=(',',':')).replace('],','],\n')+'\n')

if __name__=='__main__':
    build(*map(Path,sys.argv[1:5]),sys.argv[5:])
