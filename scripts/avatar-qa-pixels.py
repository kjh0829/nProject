"""Read decoded texels, including overlaps, for every registered source box."""
import hashlib
import json
import math
import sys
from pathlib import Path

from PIL import Image


def digest(data):
    return hashlib.sha256(data).hexdigest()


def inspect(path, owners):
    with Image.open(path) as image:
        if image.format != "PNG" or image.mode != "RGBA" or image.n_frames != 1:
            raise ValueError(f"{path.name}: expected one RGBA PNG")
        image.load()
        unused = image.copy()
        items = {}
        for item, regions in owners.items():
            values = []
            for x, y, w, h in regions:
                # Include neighbours used by antialiasing and interpolation.
                box = (max(0, math.floor(x)-2), max(0, math.floor(y)-2),
                       min(image.width, math.ceil(x+w)+2), min(image.height, math.ceil(y+h)+2))
                values.append(digest(image.crop(box).tobytes()))
                unused.paste((0, 0, 0, 0), box)
            items[item] = values
        # Colour-management chunks can change output without changing RGBA.
        meta = {k: digest(repr(v).encode()) for k, v in sorted(image.info.items())}
        return dict(items=items, meta=meta, unused=digest(unused.tobytes()))


if __name__ == "__main__":
    root = Path(sys.argv[1])
    print(json.dumps({name: inspect(root / (name + ".png"), boxes)
                      for name, boxes in json.load(sys.stdin).items()}))
