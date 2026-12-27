"""Recover waist visibility from the aligned studio passes, before WebP packing."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from wardrobe_pack import pack, SIZE

# Above this band only the bib can cover the shirt. Below it all hems end.
BAND = (160,420,500,660)


def build(folder,target):
    masks = {}
    for top in sorted({p.name.split("_")[0] for p in folder.glob("top-*_bottom-*.png")}):
        # The same posed upper garment stays fixed. Only pixels visible through
        # its opening or below the turned hem change when the lower cut changes.
        lo,hi = None,None
        for path in folder.glob(top+"_bottom-*.png"):
            if path.stem.endswith("overall"):
                continue  # The tucked shirt and raised bib need their own fit.
            with Image.open(path) as photo:
                assert photo.size == SIZE
                sample = np.asarray(photo.crop(BAND).convert("RGBa"))
            lo = sample if lo is None else np.minimum(lo,sample)
            hi = sample if hi is None else np.maximum(hi,sample)
        delta = (hi-lo).max(2)
        assert delta[0:12].max()<16 and delta.max()>220, top
        # Keep the actual subpixel transition along the edge, but reject noise.
        alpha = np.uint8(np.clip((delta.astype(float)-7)*2.6,0,255))
        coverage = Image.new("L",SIZE)
        coverage.paste(Image.fromarray(alpha),BAND[:2])
        plate = Image.new("RGBA",SIZE,"white")
        plate.putalpha(coverage)
        masks[top+"-waist"] = plate
    # A flared skirt can show at the near hip where the fitted jeans sit
    # entirely behind the jersey. Invert the comparison for this second
    # plate: hold the jeans fixed and change the seven printed tops.
    fitted = ["top-"+key for key in ("stripe","coral","blossom","coast","starlit","forest","cafe")]
    if all((folder/(key+"_bottom-denim.png")).exists() for key in fitted):
        samples = []
        for key in fitted:
            with Image.open(folder/(key+"_bottom-denim.png")) as photo:
                samples.append(np.asarray(photo.crop(BAND).convert("RGBa")))
        # The shared hem ends above row 500. Below it the short sleeves
        # can reveal a different wrist, which must not change the mask.
        delta = np.ptp(np.stack(samples),axis=0).max(2).astype(float)
        rows = 500-BAND[1]
        assert delta[50:55,130:140].min()>70 and delta[66:70,130:140].max()<12
        plate = masks["top-stripe-waist"].copy()
        alpha = np.array(plate.crop(BAND).getchannel("A"))
        alpha[:rows] = np.minimum(alpha[:rows],np.clip((90-delta[:rows])*3,0,255))
        coverage = plate.getchannel("A")
        coverage.paste(Image.fromarray(alpha),BAND[:2])
        plate.putalpha(coverage)
        masks["fitted-denim-waist"] = plate
    pack(target,{"waist":masks})


if __name__=="__main__":
    build(*map(Path,sys.argv[1:]))
