"""Export the visible lock coverage of each fitted hat in the shared camera."""
import json
import sys
from pathlib import Path

from PIL import Image
from wardrobe_hats import ART, HAIR, dress_head
from wardrobe_pack import SIZE, pack
from pack_long_hair import CUTS


def build(patterns, assets, target):
    items = json.loads((patterns/"items.json").read_text())
    sheets = {}
    for name in ("manifest.json", "long-hair-v2.json"):
        sheets.update(json.loads((assets/name).read_text()))
    cuts = {i["id"]: HAIR[i["style"]] for i in items if i["slot"] == "hair"}
    cuts.update({"hair-"+key: value for key, value in CUTS.items()})
    hair = {}
    for key in cuts:
        sheet, x, y, u, v, w, h = sheets[key]
        plate = Image.new("RGBA", SIZE)
        with Image.open(assets/sheet) as bitmap:
            plate.paste(bitmap.crop((u,v,u+w,v+h)), (x,y))
        hair[key] = plate
    groups = {}
    for hat in (i for i in items if i["slot"] == "hat"):
        key = hat["id"]
        x,y,w,h = hat["source"]
        with Image.open(ART/(hat["atlas"]+".png")) as atlas:
            art = atlas.convert("RGBA").crop((x,y,x+w,y+h))
        group = groups["dye-"+key] = {}
        for style,cut in cuts.items():
            mask = dress_head(hair[style], art, key, cut, None, stencil=True)
            group[style+"_"+key+"-dye"] = mask
    pack(target, groups)


if __name__ == "__main__":
    build(*map(Path,sys.argv[1:]))
