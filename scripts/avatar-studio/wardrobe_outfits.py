"""Prepare projected garment prints, then pack photographs of assembled 3D outfits."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

from wardrobe_pack import build_layers, save_webp, SIZE

def prepare(patterns, native, target):
    layers = build_layers(patterns, native, collar_margin=True)
    layers["skin-peach"]["peach-face-smile"].getchannel("A").save(target/"neck-silhouette.png")
    items = json.loads((patterns/"items.json").read_text())
    clothes = [item for item in items if item["slot"] in ("top","bottom")]
    (target/"catalog.json").write_text(json.dumps(clothes,ensure_ascii=False))
    for key, im in {**layers["top"],**layers["bottom"]}.items():
        rgba = np.array(im)
        visible = rgba[:,:,3] > 110
        nearest = ndimage.distance_transform_edt(~visible,return_distances=False,return_indices=True)
        # Blender samples just outside the antialiased silhouette. Extend the
        # printed colour there while keeping the bib cutout alpha.
        rgb = rgba[tuple(nearest)][:,:,:3]
        colour = Image.fromarray(rgb)
        colour.save(target/(key+".png"))
        if key=="overall-bib":
            mask = im.getchannel("A")
            mask.save(target/(key+"-mask.png"))
            # A narrow contact shadow under the edge sits on the shirt only.
            shadow = ndimage.gaussian_filter(ndimage.shift(np.asarray(mask,dtype=float),
                    (1.8,1.2),order=1,mode="constant"),1.25)
            Image.fromarray(np.uint8(np.rint(shadow*.24))).save(target/(key+"-shadow.png"))


def publish(photos, materials, target):
    clothes = json.loads((materials/"catalog.json").read_text())
    # A women-only refresh must not drop the co-fitted menswear exposures.
    index = target/'outfits-v1.json'
    registry = ({key:value for key,value in json.loads(index.read_text()).items()
                 if key.startswith('wear-')} if index.exists() else {})
    for top in [c["id"] for c in clothes if c["slot"]=="top"]:
        for bottom in [c["id"] for c in clothes if c["slot"]=="bottom"]:
            key = top+"_"+bottom
            with Image.open(photos/(key+".png")) as shot:
                assert shot.size==SIZE, key
                garment = shot.convert("RGBA")
            bounds = garment.getchannel("A").getbbox()
            if not bounds:
                raise ValueError("Missing costume "+key)
            crop = garment.crop(bounds)
            name = save_webp(target,"wear-"+key,crop)
            registry[key] = [name,*bounds[:2],0,0,*crop.size]
    (target/"outfits-v1.json").write_text(json.dumps(registry,sort_keys=True,
            separators=(",",":")).replace('],','],\n')+"\n")


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest="command",required=True)
    prep=sub.add_parser("prepare")
    for name in ("patterns","native","target"):
        prep.add_argument(name,type=Path)
    pub=sub.add_parser("pack")
    for name in ("photos","materials","target"):
        pub.add_argument(name,type=Path)
    args=parser.parse_args()
    args.target.mkdir(parents=True,exist_ok=True)
    if args.command=="prepare":
        prepare(args.patterns,args.native,args.target)
    else:
        publish(args.photos,args.materials,args.target)
