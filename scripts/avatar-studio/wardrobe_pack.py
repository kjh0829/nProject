"""Project the registered cloth prints onto studio dress forms; pack cropped WebP sprites."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.interpolate import RBFInterpolator, RectBivariateSpline

SIZE = (680, 1060)
Y, X = np.indices(SIZE[::-1], dtype=np.float32)


def image(data):
    return Image.fromarray(np.uint8(np.clip(data, 0, 255)))


def pixels(source):
    return np.asarray(source.convert("RGBA"))


def warp(source, x, y):
    # Premultiply the edges before sampling transparent patterns.
    rgba = np.array(source.convert("RGBa"))
    data = np.stack([ndimage.map_coordinates(channel, [y, x], order=1,
                     mode="constant", cval=0) for channel in rgba.transpose(2,0,1)], axis=2)
    return Image.frombytes("RGBa",SIZE,data.tobytes()).convert("RGBA")


def cloth_uv(dst, src, anchors):
    """Continuous UV field. Collar, elbow, waist and ankle never change panels at a scanline."""
    dx,dy,dw,dh=dst
    sx,sy,sw,sh=src
    pairs=[((dx+u*dw,dy+v*dh),(sx+u*sw,sy+v*sh)) for u,v in
           ((0,0),(1,0),(0,1),(1,1),(.5,1))]
    pairs.extend(anchors)
    target,pattern=map(np.asarray,zip(*pairs))
    field=RBFInterpolator(target,pattern,kernel="thin_plate_spline",smoothing=8.)
    gy=np.linspace(0,1059,134)
    gx=np.linspace(0,679,86)
    xx,yy=np.meshgrid(gx,gy)
    uv=field(np.stack([xx,yy],axis=-1).reshape(-1,2)).reshape(len(gy),len(gx),2)
    return [RectBivariateSpline(gy,gx,uv[:,:,i])(Y[:,0],X[0]) for i in (0,1)]


def fit_print(pattern, form, strength=.65, garment=None, collar_margin=False):
    source,target=pixels(pattern),pixels(form)
    inside=source[:,:,3]>140
    outline=target[:,:,3]>90
    def box(mask):
        y,x=np.where(mask)
        return x.min(),y.min(),np.ptp(x),np.ptp(y)
    anchors=[]
    if garment in ("stripe","knit"):
        anchors=[((300,259),(291,243)),((329,250),(322,247)),((350,252),(344,246)),
                 ((390,268),(388,257)),((260,284),(250,270)),((405,296),(415,289)),
                 ((321,323),(317,311)),((417,330),(431,316)),((340,395),(346,392)),
                 ((308,405),(312,402)),((398,404),(410,395)),((289,476),(263,482)),
                 ((423,478),(438,479)),((354,487),(352,499))]
        if garment=="knit":
            anchors.extend([((222,426),(218,420)),((450,428),(462,423)),
                            ((192,494),(185,489)),((453,490),(468,486))])
    if garment=="shoes":
        for left,right in [(160,316),(320,482)]:
            t=outline.copy();t[:,:left]=False;t[:,right:]=False
            a=inside.copy();a[:,:left]=False;a[:,right:]=False
            dx,dy,dw,dh=box(t);sx,sy,sw,sh=box(a)
            for u,v in ((.15,.15),(.8,.25),(.16,.84),(.86,.85)):
                anchors.append(((dx+dw*u,dy+dh*v),(sx+sw*u,sy+sh*v)))
    u,v=cloth_uv(box(outline),box(inside),anchors)
    # Sample the pigment inside the cut edge. Extrude colour into the UV margin
    # to avoid transparent seams when a model is slightly wider than its pattern.
    core=ndimage.binary_erosion(inside,iterations=1)
    nearest=ndimage.distance_transform_edt(~core,return_distances=False,return_indices=True)
    pigment=source[tuple(nearest)][:,:,:3]
    result=target.copy()
    light=target[:,:,:3].astype(float) @ [.27,.59,.14]
    factor=np.clip(1+strength*(light/np.percentile(light[outline],73)-1),.46,1.10)
    if collar_margin:
        # The raised and scooped edges are sewn to individual patterns after
        # projection. Keep the pigment around the neck for those new surfaces.
        margin=(X>285)&(X<380)&(Y>221)&(Y<282)&~outline
        cloth=ndimage.binary_erosion(outline,iterations=4)
        edge=ndimage.distance_transform_edt(~cloth,return_distances=False,return_indices=True)
        factor[margin]=np.clip(factor[tuple(edge)][margin],.88,1.04)
        result[margin,3]=255
    for c in range(3):
        colour=ndimage.map_coordinates(pigment[:,:,c],[v,u],order=1,mode="nearest")
        result[:,:,c]=np.clip(colour*factor,0,255)
    return image(result)


# Three dye stops preserve the native strand, root-shadow and specular passes.
HAIR_DYES={
    "cocoa":("#35252d","#654740","#c29179"),"peach":("#794852","#c18187","#f9c0b1"),
    "blossom":("#572735","#984f62","#e69b9c"),"coast":("#18394e","#367687","#99cfcb"),
    "starlit":("#20233f","#485087","#abb2d4"),"forest":("#38282a","#74523e","#b79a6e"),
    "cafe":("#574047","#ab8875","#f0cfb1"),
}


def dyed_hair(key, pattern, form, capped):
    variant=key.split("-")[1]
    colours=np.array([list(bytes.fromhex(c[1:])) for c in HAIR_DYES[variant]])
    rgba=pixels(form).copy()
    light=rgba[:,:,:3] @ np.array([.27,.59,.14])
    for c in range(3):
        rgba[:,:,c]=np.interp(light,[36,102,193],colours[:,c])
    hair=image(rgba)
    # Register each original pin or clip at the near temple. The feathered
    # margin contains a small lock of matching hair under the ornament.
    regions={"blossom":(276,97,319,196),"starlit":(254,115,312,210),
             "forest":(256,111,303,218),"cafe":(267,129,309,174)}
    if variant in regions:
        x0,y0,x1,y1=regions[variant]
        src=pixels(pattern).copy()
        rx,ry=(x1-x0)/2,(y1-y0)/2
        dist=((X-(x0+rx))/rx)**2+((Y-(y0+ry))/ry)**2
        src[:,:,3]=(src[:,:,3]*np.clip((1.06-dist)*4,0,1)).astype(np.uint8)
        move=6 if capped else 0
        ornament=warp(image(src),X-3,153+(Y-153-move)/.91)
        hair.alpha_composite(ornament)
    return hair


def relief(pattern, x, y, amount=.09):
    """Orthographic accessory relief with rounded edges lit from studio upper left."""
    projected=warp(pattern,x,y)
    rgba=pixels(projected).astype(float)
    dist=ndimage.distance_transform_edt(rgba[:,:,3]>110)
    height=ndimage.gaussian_filter(np.minimum(dist,13),1.75)
    dy,dx=np.gradient(height)
    light=np.clip(1+amount*(.72*dx+.52*dy),.87,1.12)
    rgba[:,:,:3]*=light[:,:,None]
    return image(rgba)


def bag_on_shoulder(pattern):
    # The isolated pattern ends at the original shirt's sloping edge. Carry
    # an intact section of leather back over the new far shoulder. The outfit
    # photo trims the return to the selected collar and sleeve when displayed.
    rise=np.clip((278-Y)/40,0,1)
    rise=rise*rise*(3-2*rise)
    upper=Y<278
    sample_y=np.where(upper,278+(278-Y)*.46,Y)
    sample_x=X-7.5*rise+np.where(upper,(sample_y-278)*.11,0)
    bag=relief(pattern,337+(sample_x-336)/.94,238+(sample_y-244)/.94)
    rgba=np.array(bag)
    rgba[:,:,:3]=np.rint(rgba[:,:,:3]*(1-.14*rise[:,:,None]))
    rgba[Y<231,3]=0
    return Image.fromarray(rgba)


def tuck_tied_hair(hair, face):
    # This style comes from a painted pattern. Keep the near tendril in
    # front and pass the far return behind the actual projected cheek.
    # The part crosses the temple above the outer eye, where its depth turns.
    side=np.clip((X-347)/10,0,1)
    temple=np.clip((Y-144)/18,0,1)
    behind=side*temple**2*(3-2*temple)
    rgba=np.array(hair)
    rgba[:,:,3]=np.rint(rgba[:,:,3]*(1-behind*np.asarray(face.getchannel("A"))/255))
    return Image.fromarray(rgba)


def toned(source, tone, face):
    rgba=pixels(source).astype(float)
    rgb=rgba[:,:,:3]
    skin=np.ones(rgb.shape[:2])
    if face:
        # Leave the lashes, iris, catchlights and the earring clear.
        skin=np.clip((rgb[:,:,0]-rgb[:,:,1]-4)/21,0,1)*np.clip((rgb[:,:,1]-45)/47,0,1)
    rgb*=1+skin[:,:,None]*(np.array(tone)-1)
    return image(rgba)


def save_webp(directory, key, artwork):
    temp=directory/(key+".webp")
    artwork.save(temp,quality=94,method=6,exact=True)
    name=key+"-"+hashlib.sha256(temp.read_bytes()).hexdigest()[:10]+".webp"
    temp.rename(directory/name)
    return name


def pack(directory, groups):
    directory.mkdir(parents=True,exist_ok=True)
    registry={}
    for group, sprites in groups.items():
        width, gutter=1024,3
        layout=[]
        x=y=row=0
        for key,source in sorted(sprites.items(),key=lambda kv:-kv[1].getchannel("A").getbbox()[3]+kv[1].getchannel("A").getbbox()[1]):
            bbox=source.getchannel("A").getbbox()
            cropped=source.crop(bbox)
            if x+cropped.width+gutter>width:
                x,y,row=0,y+row+gutter,0
            layout.append((key,cropped,bbox[:2],x,y))
            x+=cropped.width+gutter
            row=max(row,cropped.height)
        sheet=Image.new("RGBA",(max(sx+im.width for _,im,_,sx,_ in layout),y+row))
        for key,im,pos,sx,sy in layout:
            sheet.paste(im,(sx,sy))
        name=save_webp(directory,group,sheet)
        for key,im,pos,sx,sy in layout:
            registry[key]=[name,*pos,sx,sy,*im.size]
    (directory/"manifest.json").write_text(json.dumps(registry,ensure_ascii=False,
            sort_keys=True,indent=None,separators=(",",":")).replace('],','],\n')+"\n")


def build_layers(patterns,native,collar_margin=False):
    def model(key):
        return Image.open(native/(key+".png")).convert("RGBA")

    groups={}
    def add(group,key,im):
        groups.setdefault(group,{})[key]=im

    for tone,mul in {"peach":(1,1,1),"honey":(.89,.76,.67),"cocoa":(.69,.53,.46),
                     "rose":(1,.96,1.06)}.items():
        for part in ["arms","hands","legs","face-smile","face-sparkle","face-calm"]:
            add("skin-"+tone,tone+"-"+part,toned(model(part),mul,part.startswith("face")))
    add("bottom","denim-cuffs",model("denim-cuffs"))
    add("top","coat-knit",model("coat-knit"))
    for item in json.loads((patterns/"items.json").read_text()):
        key,slot,style=item["id"],item["slot"],item["style"]
        source=Image.open(patterns/(key+".png")).convert("RGBA")
        if (native/(key+".png")).exists():
            rendered=model(key)
        elif slot=="top":
            rendered=fit_print(source,model("tee" if style=="stripe" else "pullover"),garment=style,collar_margin=collar_margin)
        elif style=="skirt":
            rendered=fit_print(source,model("skirt"))
        elif style=="shorts":
            # Follow the two fitted thighs and stop at the rolled hems.
            shape=model("bottom-denim")
            a=np.asarray(shape).copy()
            a[:,:,3]=np.where(Y<598+.07*(X-335),a[:,:,3],0)
            rendered=fit_print(source,image(a),.54)
        elif style=="overall":
            top=source.copy()
            top.paste((0,0,0,0),(0,467,680,1060))
            # Taper the two straps and bib with the upper dress form.
            bib=relief(top,340+(X-340)/.87,234+(Y-251)/.90)
            add("bottom","overall-bib",bib)
            trousers=source.copy()
            trousers.paste((0,0,0,0),(0,0,680,461))
            rendered=fit_print(trousers,model("bottom-denim"),.5)
        elif slot=="shoes":
            rendered=fit_print(source,model("shoes-star" if style=="boots" else "shoes-canvas"),.47,garment="shoes")
        elif slot=="hair" and style in ("short","bob"):
            for suffix in ("","-capped"):
                form=model(style+suffix)
                head=dyed_hair(key,source,form,bool(suffix))
                add(slot,key+suffix,head)
            continue
        elif slot=="hair" and style=="ponytail":
            # Tied style keeps the exposed forehead, ribbon and gathered tail.
            rendered=relief(source,336+(X-334)/.94,160+(Y-156)/.96)
            capped=warp(rendered,X,np.interp(Y,[0,109,161,1060],[0,86,161,1060]))
            for suffix, fitted in (("",rendered),("-capped",capped)):
                add(slot,key+suffix,tuck_tied_hair(fitted,model("face-smile")))
            continue
        elif slot=="hat":
            rendered=relief(source,335+(X-330)/.94,153+(Y-148)/.96)
        elif style=="glasses":
            raise ValueError("Missing fitted studio eyewear photograph for "+key)
        elif style=="bird":
            # Place the toes on the near shoulder crest.
            rendered=relief(source,266+(X-264)/.91,280+(Y-270)/.91)
        elif slot=="accessory" and style=="bag":
            rendered=bag_on_shoulder(source)
        else:
            raise ValueError(f"Missing studio pattern for {key} ({slot}/{style})")
        add(slot,key,rendered)
        if slot=="hair":
            add(slot,key+"-capped",model(key+"-capped"))
    return groups


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    for arg in ("patterns","native","target"):
        cli.add_argument(arg,type=Path)
    args=cli.parse_args()
    pack(args.target,build_layers(args.patterns,args.native))
