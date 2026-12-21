"""Finish the 4x portrait exposures, then cut the wearable heads and hat stencils."""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
from wardrobe_pack import SIZE, save_webp, pack
from wardrobe_hats import ART, BOX, HATS, Hair, dress_head

# The value ramp runs from the purple ink of the nape into warm near-white silk.
PALETTE={
    'lilac':('271933','402449','563455','76477d','a06dae','bd89c9','deb4ea','f9dbff','fff6fe'),
    'part':('201526','34212a','492a30','563437','72453f','935b4e','bc806b','f5c6a1','ffe7cf'),
}


def finish(folder,style):
    src=Image.open(folder/(style+'-ink.png')).convert('RGBA')
    if src.size != (1008,1096):
        raise ValueError('Expected the 4x portrait crop, got '+str(src.size))
    x,y,r,b=src.getchannel('A').getbbox()
    if min(x,y,src.width-r,src.height-b)<8:
        raise ValueError('Hair touches a crop edge')
    lum=np.asarray(src,dtype=np.float32)[:,:,0]
    alpha=np.asarray(src.getchannel('A'),dtype=np.float32)/255
    # Ink only the visible contour. The face holdout stays clear of the far eye.
    inner=ndimage.minimum_filter(alpha,size=5)
    stroke=np.clip((alpha-inner)*.77,0,1)
    lucent=ndimage.gaussian_filter(lum,1.15)
    lum=np.clip(lum+.24*(lum-lucent),0,255)
    lum=lum*(1-stroke)+stroke*26
    ramp=[16,40,66,96,125,149,176,213,255]
    colors=np.array([list(bytes.fromhex(c)) for c in PALETTE[style]])
    plate=np.dstack([np.interp(lum,ramp,channel) for channel in colors.T]+[alpha*255])
    rgb=Image.fromarray(np.uint8(plate)).resize((504,548),Image.Resampling.LANCZOS)
    result=Image.new('RGBA',(SIZE[0]*2,SIZE[1]*2))
    result.paste(rgb,(416,120))
    return result


def build(folder,patterns,native,target):
    target.mkdir(exist_ok=True,parents=True)
    face=Image.open(native/'face-smile.png').getchannel('A').crop(BOX)
    mask=np.asarray(face.resize((face.width*2,face.height*2),Image.Resampling.LANCZOS))
    items=json.loads((patterns/'items.json').read_text())
    hats={}
    for item in items:
        if item['slot']=='hat':
            x,y,w,h=item['source']
            with Image.open(ART/(item['atlas']+'.png')) as sheet:
                hats[item['id']]=sheet.convert('RGBA').crop((x,y,x+w,y+h))
    if hats.keys()!=HATS.keys():
        raise ValueError('Update the studio hat patterns')
    groups,entries={},{}
    def store(key,group,layer,dye=None):
        small=layer.resize(SIZE,Image.Resampling.LANCZOS)
        small.putalpha(small.getchannel('A').point(lambda v:0 if v<10 else v))
        groups.setdefault(group,{})[key]=small
        x,y,r,b=small.getchannel('A').getbbox()
        box=(2*x,2*y,2*r,2*b)
        hd=layer.crop(box)
        w,h=hd.size
        if dye:
            # Keep coverage beside the colour plate in the same texture. A failed
            # download falls back to the normal pair without mixing densities.
            groups.setdefault(group+'-dye',{})[key+'-dye']=dye.resize(SIZE,Image.Resampling.LANCZOS)
            pair=Image.new('RGBA',(2*w+4,h))
            pair.paste(hd)
            pair.paste(dye.crop(box),(w+4,0))
            hd=pair
        name=save_webp(target,'portrait-'+key,hd,3)
        entries[key+'@2']=[name,x,y,0,0,w,h]
        if dye:
            entries[key+'-dye@2']=[name,x,y,w+4,0,w,h]
    for style,fit in [('lilac',Hair(1.035,0,0,.082)),('part',Hair(.99,1,1,.118))]:
        key='hair-'+style
        plain=finish(folder,style)
        store(key,'portrait',plain)
        for hat,art in hats.items():
            plate,dye=dress_head(plain,art,hat,fit,mask,density=2,with_mask=True)
            store(key+'_'+hat,'portrait-'+hat,plate,dye)
    pack(target,groups,'cuts.json',3)
    book=target/'cuts.json'
    entries.update(json.loads(book.read_text()))
    book.write_text(json.dumps(entries,sort_keys=True,separators=(',',':'))+'\n')


if __name__=='__main__':
    build(*map(Path,sys.argv[1:]))
