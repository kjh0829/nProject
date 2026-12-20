"""The face material is lit once, then toned like the common hands."""
from pathlib import Path
import sys
from PIL import Image
import numpy as np
from wardrobe_pack import pack, toned
source=Path(sys.argv[1])
group={}
for expression in ['smile','sparkle','calm']:
    face=Image.open(source/('male-'+expression+'.png')).convert('RGBA')
    d=np.array(face)
    area=d[151:222,303:379,:3]
    r,g,b=area.astype(float).transpose(2,0,1)
    y,x=np.mgrid[151:222,303:379]
    iris=(((x-327)/7.5)**2+((y-171)/5.5)**2<1)|(((x-365.5)/5.5)**2+((y-176.7)/5.5)**2<1)
    if expression!='calm':
        area[iris]=np.stack([.44*r+.56*g,.17*r+.58*g+.25*b,.53*r+.47*b],axis=-1)[iris]
    tint=np.clip((y-192)/6,0,1)*np.clip((r-b-46)/43,0,1)
    area[:,:,1]=np.minimum(255,g*(1-.12*tint)+r*.12*tint)
    for tone,mul in {'peach':(1,1,1),'honey':(.89,.76,.67),'cocoa':(.69,.53,.46),'rose':(1,.96,1.06)}.items():
        group[tone+'-face-'+expression+'-male']=toned(Image.fromarray(d),mul,True)
pack(source/'face',{'runway-portrait':group},'cuts.json',3)
