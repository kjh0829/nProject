"""Apply a single studio dye to both camera passes, then fit the eight hats."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

from wardrobe_hats import ART, BOX, HATS, Hair, dress_head
from wardrobe_pack import SIZE, dyed_hair, pack

CUTS = {
    'chocolate': Hair(1.025, 0, 0, .065),
    'milktea': Hair(1.03, 0, 0, .068),
    'ebony': Hair(.995, 0, 1, .045),
    'twins': Hair(.985, 0, 1, .054),
    'moon': Hair(1.015, -1, 1, .059),
}


def build(native, items, target):
    groups={'lengths':{},'fringes':{}}
    for style in CUTS:
        key='hair-'+style
        for group,suffix in [('fringes',''),('lengths','-back')]:
            photo=Image.open(native/(key+suffix+'.png')).convert('RGBA')
            x,y,r,b=photo.getchannel('A').getbbox()
            if photo.size!=SIZE or not (132<x<300 and 47<y<190 and 374<r<518 and b<543):
                raise ValueError(f'{style} {group}: check the camera frame {(x,y,r,b)}')
            if suffix and b<390:
                raise ValueError(f'{style}: missing lower lengths')
            groups[group][key+suffix]=dyed_hair(key,None,photo,False,ornaments=False)
    face=Image.open(native/'face-smile.png').convert('RGBA')
    mask=np.asarray(face.crop(BOX).getchannel('A'))
    hats={i['id']:i for i in items if i['slot']=='hat'}
    if hats.keys()!=HATS.keys():
        raise ValueError('Hat fitting table does not match the wardrobe')
    for hat,item in hats.items():
        x,y,w,h=item['source']
        with Image.open(ART/(item['atlas']+'.png')) as atlas:
            art=atlas.convert('RGBA').crop((x,y,x+w,y+h))
        dressed=groups['long-'+hat]={}
        for style,fit in CUTS.items():
            key='hair-'+style
            dressed[key+'_'+hat]=dress_head(groups['fringes'][key],art,hat,fit,mask)
    pack(target,groups,'long-hair-v2.json')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for arg in ('native','items','target'):
        cli.add_argument(arg,type=Path)
    args=cli.parse_args()
    build(args.native,json.loads(args.items.read_text()),args.target)
