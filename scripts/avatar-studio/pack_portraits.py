"""Pack aligned standard and 3x portraits, with one HD sheet per head and tone."""
import json
import subprocess
import argparse
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter
from wardrobe_pack import save_webp, toned

BOX = (284, 96, 384, 288)
TONES = {'peach': (1,1,1), 'honey': (.89,.76,.67), 'cocoa': (.69,.53,.46), 'rose': (1,.96,1.06)}
EXPRESSIONS = ('smile', 'sparkle', 'calm')


def exposure(path):
    with Image.open(path) as image:
        if image.size != (2040, 3180):
            raise ValueError('Expected 3x studio camera')
        portrait = image.crop(tuple(3*v for v in BOX)).convert('RGBA')
    l, t, r, b = portrait.getchannel('A').getbbox()
    if min(l, t, portrait.width-r, portrait.height-b) < 3:
        raise ValueError('Clipped portrait: '+str(path))
    return portrait


def jaw_contact(source):
    # Sample the isolated jaw at the same 3x camera as the head and neck.
    # Only ink the occlusion over the throat. Keep the original silhouette.
    portrait = exposure(source/'male.png')
    jaw = exposure(source/'jaw.png')
    head = jaw.getchannel('A')
    skin = portrait.getchannel('A')
    under = ImageChops.subtract(skin, head)
    shade = head.filter(ImageFilter.GaussianBlur(12))
    shade = ImageChops.multiply(under, shade).point(lambda a: .52*a)
    rgb = Image.new('RGB', portrait.size, '#853e42')
    shaded = Image.composite(rgb, portrait.convert('RGB'), shade)
    # A lighter inside contour than the perimeter avoids a cut-out effect.
    contact = under.filter(ImageFilter.MaxFilter(11))
    contact = ImageChops.multiply(head, contact).point(lambda a: .63*a)
    shaded.paste(jaw.convert('RGB'), mask=contact)
    shaded.putalpha(skin)
    return shaded


def build(source, output, male_only=False):
    output.mkdir(exist_ok=True, parents=True)
    ink = source/'ink.png'
    subprocess.run(['inkscape', str(Path(__file__).with_name('portrait-ink.svg')),
                    '--export-filename='+str(ink.resolve())], check=True)
    strokes = Image.open(ink).convert('RGBA').resize((864,282), Image.Resampling.LANCZOS)
    if not male_only:
        female = {name: exposure(source/(name+'.png')) for name in EXPRESSIONS}
    male = jaw_contact(source)
    registry = {}
    for body in (['male'] if male_only else ['female', 'male']):
        for tone, multiplier in TONES.items():
            hd = []
            for i, expression in enumerate(EXPRESSIONS):
                if body == 'male':
                    layer = toned(male, multiplier, True)
                    paint = strokes.crop((288*i,0,288*(i+1),282))
                    layer.alpha_composite(paint, ((288-BOX[0])*3, (140-BOX[1])*3))
                else:
                    layer = toned(female[expression], multiplier, True)
                hd.append(layer)
            for density in [1,3]:
                w, h = 100*density, 192*density
                sheet = Image.new('RGBA', (3*w, h))
                for i, layer in enumerate(hd):
                    sheet.paste(layer.resize((w,h),Image.Resampling.LANCZOS), (w*i,0))
                name = save_webp(output, f'face-{body}-{tone}-{density}x', sheet)
                for i, expression in enumerate(EXPRESSIONS):
                    key = tone+'-face-'+expression+('-male' if body == 'male' else '')
                    registry[key+('@3' if density == 3 else '')] = [name,*BOX[:2],i*w,0,w,h]
    (output/'cuts.json').write_text(json.dumps(registry, sort_keys=True, indent=2)+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--male-only', action='store_true')
    build(**vars(parser.parse_args()))
