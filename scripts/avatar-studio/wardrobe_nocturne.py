"""Project the midnight satin print onto the new full-length pleats."""
from pathlib import Path
import json
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from wardrobe_pack import pack, SIZE


def prepare(native,prints,destination):
    key = "bottom-nocturne"
    model = Image.open(native/"skirt-nocturne.png").convert("RGBA")
    source = np.asarray(model)
    ink = source[:,:,3]>125
    y,x = np.indices(ink.shape)
    hem = np.max(y*ink,axis=0)
    distance = ndimage.median_filter(hem,5)[None,:]-y
    # The gold piping follows the turned edge instead of the screen horizon.
    t = np.clip((y-515)/238,0,1)[...,None]
    tone = (1-t)*[48,40,87]+t*[132,112,191]
    tone[(abs(distance-9)<2)|(abs(distance-15)<1)] = [248,210,141]
    spacing = x%31-15
    level = distance-33-(x//31%2)*17
    tone[(abs(level*spacing)<6)&(abs(level)+abs(spacing)<7)] = [255,237,181]
    light = source[:,:,:3] @ np.array([.27,.59,.14])
    shade = np.clip((light/np.median(light[ink]))**1.55,.26,1.42)
    rgb = np.uint8(np.clip(tone*shade[...,None],0,255))
    nearest = ndimage.distance_transform_edt(~ink,return_distances=False,return_indices=True)
    projected = Image.fromarray(rgb[tuple(nearest)])
    projected.save(prints/(key+".png"))
    projected.putalpha(model.getchannel("A"))
    clothes = json.loads((prints/"catalog.json").read_text())
    clothes = [c for c in clothes if c["slot"]=="top"]
    clothes.append(dict(slot="bottom",id=key,style="skirt"))
    (prints/"catalog.json").write_text(json.dumps(clothes))
    pins = {k:Image.open(native/(k+".png")).convert("RGBA") for k in ("acc-camellia","acc-satin")}
    pack(destination,{"bijou":{key:projected,**pins}})


if __name__ == "__main__":
    prepare(*map(Path,sys.argv[1:]))
