"""Finish the 4x portrait exposures, then cut the wearable heads and hat stencils."""
import argparse
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
from wardrobe_pack import SIZE, save_webp, pack
from wardrobe_hats import ART, BOX, HATS, Hair, dress_head

# The value ramp runs from the purple ink of the nape into warm near-white silk.
FIRST={'lilac':Hair(1.035,0,0,.082),'part':Hair(.99,1,1,.118)}
EXPANSION={'chocolate':Hair(1.04,0,0,.092),'peach':Hair(1.035,0,1,.084),
           'dandy':Hair(1,0,1,.092),'silver':Hair(.985,-1,1,.073)}

GENT={name: Hair(1,0,1,.096) for name in ('shadow','comma','frost','ronin')}
MALE={'part':Hair(.99,1,1,.10,crown_limit=124),'shadow':Hair(1,0,1,.11,crown_limit=124),
      'dandy':Hair(.97,1,2,.07,crown_limit=124),'comma':Hair(.99,1,1,.10,crown_limit=124),
      'frost':Hair(1,0,1,.12,crown_limit=124),'ronin':Hair(.99,1,1,.08,crown_limit=124)}
# Pack each release separately so the original six textures keep their URLs.
MENS_SECOND={'pomade':Hair(.98,1,0,.08,crown_limit=124),'cloud':Hair(1,0,1,.115,crown_limit=124),
             'merlot':Hair(.99,1,1,.09,crown_limit=124),'wolf':Hair(1,0,1,.105,crown_limit=124)}
PALETTE={
    'pomade':('11111c','191520','251f29','352e39','483f48','605560','897e86','c9bcc0','ffede4'),
    'cloud':('41202b','5e2c32','7e3b32','a74e32','cb693b','e98c54','ffb574','ffdbab','fff3dc'),
    'merlot':('230d24','3a1029','571536','791e42','982949','ba3e60','e16680','ffb39e','ffe8da'),
    'wolf':('372437','514253','735f61','938077','b29d86','cbb899','e9d3ad','fff0ca','fffced'),
    'shadow':('111227','151733','21223f','323458','41476a','626b95','8e9dc6','d2dcff','faf8ff'),
    'comma':('261620','3c2025','552e29','723f32','97583f','bb7351','d89468','ffcd98','ffead1'),
    'frost':('262037','413952','675e80','89829e','b3aec9','d0cee6','ede7ff','fffaff','ffffff'),
    'ronin':('291924','423036','5d3e32','785437','996f4b','b79462','daaf77','ffe4ac','fff9d5'),
    'chocolate':('211524','331d25','492529','663333','854939','a96949','cf8860','f4bd86','ffe2bc'),
    'peach':('402134','642c45','883e52','b85d67','d87e81','ef9d94','ffc1a9','ffdfbc','fff4de'),
    'dandy':('111527','152034','1a304b','1f455f','28607b','377d92','6ba9b7','b8ebeb','e8ffff'),
    'silver':('241e36','3f3554','5b5375','817b9b','a6a1bb','c6c2da','e0dbed','fcf4ff','ffffff'),
    'ribbon':('261337','34184b','56266b','7c439a','a765bf','ca8ddb','f7baff','fde0ff','fff6fe'),
    'lilac':('271933','402449','563455','76477d','a06dae','bd89c9','deb4ea','f9dbff','fff6fe'),
    'part':('201526','34212a','492a30','563437','72453f','935b4e','bc806b','f5c6a1','ffe7cf'),
}


def finish(folder,style):
    src=Image.open(folder/(style+'-ink.png')).convert('RGBA')
    rear=style.endswith('-back')
    if src.size != ((1248,1640) if rear else (1008,1096)):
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
    colors=np.array([list(bytes.fromhex(c)) for c in PALETTE[style.removeprefix('male-').split('-')[0]]])
    plate=np.dstack([np.interp(lum,ramp,channel) for channel in colors.T]+[alpha*255])
    rgb=Image.fromarray(np.uint8(plate)).resize((src.width//2,src.height//2),Image.Resampling.LANCZOS)
    result=Image.new('RGBA',(SIZE[0]*2,SIZE[1]*2))
    result.paste(rgb,(352,200) if rear else (416,120))
    return result


def build(folder,patterns,native,target,styles=FIRST):
    target.mkdir(exist_ok=True,parents=True)
    # Use the same head as the Blender holdout for the lining behind the ear.
    male=styles is MALE or styles is MENS_SECOND
    density=3 if male else 1
    with Image.open(native/('male.png' if male else 'face-smile.png')) as portrait:
        if portrait.size!=tuple(n*density for n in SIZE):
            raise ValueError('Unexpected portrait camera size')
        face=portrait.getchannel('A').crop(tuple(n*density for n in BOX))
    mask=np.asarray(face.resize((2*(BOX[2]-BOX[0]),2*(BOX[3]-BOX[1])),Image.Resampling.LANCZOS))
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
    for style,fit in styles.items():
        key=('male-hair-' if male else 'hair-')+style
        shot=('male-' if male else '')+style
        plain=finish(folder,shot)
        base=plain
        if style in ('chocolate','ronin','wolf'):
            store(key+'-back','portrait-back',finish(folder,shot+'-back'))
        if style=='silver':
            bow=finish(folder,'ribbon')
            dye=Image.new('RGBA',plain.size,'white')
            alpha=plain.getchannel('A')
            alpha.paste(0,mask=bow.getchannel('A'))
            dye.putalpha(alpha)
            store(key,'portrait',Image.alpha_composite(plain,bow),dye)
            base=finish(folder,'silver-low')
        else:
            store(key,'portrait',plain)
        for hat,art in hats.items():
            plate,dye=dress_head(base,art,hat,fit,mask,density=2,with_mask=True)
            store(key+'_'+hat,'portrait-'+hat,plate,dye)
    pack(target,groups,'cuts.json',3)
    book=target/'cuts.json'
    entries.update(json.loads(book.read_text()))
    book.write_text(json.dumps(entries,sort_keys=True,separators=(',',':'))+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    for name in ('shots','patterns','native','output'):
        parser.add_argument(name,type=Path)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--expansion',action='store_true')
    mode.add_argument('--gent',action='store_true')
    mode.add_argument('--male',action='store_true')
    mode.add_argument('--male-expansion',action='store_true')
    args=parser.parse_args()
    build(args.shots,args.patterns,args.native,args.output,
          MENS_SECOND if args.male_expansion else MALE if args.male else
          GENT if args.gent else EXPANSION if args.expansion else FIRST)
