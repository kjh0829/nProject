"""Check photographed silhouettes in the fixed 680 x 1060 portrait camera."""
import json
from math import atan2, degrees
from pathlib import Path
import sys

from PIL import Image


def check_stance(folder, entries, sources=None):
    # Compare the common upper waistband before the shortest jacket ends.
    # Store just the interval at each height so both full and partial packs work.
    waists = {}
    for key, entry in entries.items():
        name = key.removesuffix('@2').removesuffix('@3')
        portrait = '-face-' in name and name.endswith('-male')
        if not (name.startswith(('mens-jacket', 'look-jacket-', 'look-skirt-', 'mens-pants', 'look-trouser-', 'mens-kicks'))
                or name == 'mantle-starlight-station' or portrait):
            continue
        scale = 3 if key.endswith('@3') else 2 if name != key else 1
        filename, x, y, u, v, w, h = entry
        path = folder / filename
        if sources is not None and not path.exists():
            path = sources[filename] / filename
        with Image.open(path) as image:
            plate = image.crop((u, v, u+w, v+h))
        if portrait:
            check_jaw(key, plate, x, y, scale)
            continue
        alpha = plate.getchannel('A')
        if name.startswith(('mens-jacket', 'look-jacket-', 'mens-pants', 'look-trouser-')) or name == 'mantle-starlight-station':
            trousers = name.startswith(('mens-pants', 'look-trouser-'))
            for row in (436, 449, 457):
                def visible(col):
                    return alpha.getpixel(((col-x)*scale, (row-y)*scale)) >= 128
                if not visible(340):
                    raise ValueError(f'{key}: open waist at {row}')
                left = next((i+1 for i in range(340, x-1, -1) if not visible(i)), x)
                end = x + w//scale
                right = next((i-1 for i in range(340, end) if not visible(i)), end-1)
                tops, bottoms = waists.setdefault((scale, row), ([], []))
                (bottoms if trousers else tops).append((key, left, right))
        if name.startswith('look-skirt-'):
            # The new panel replaces the original hem from row 510. Its
            # waist must overlap the seat before the old skirt disappears.
            for row in (506,510,528):
                pixels=alpha.crop((0,(row-y)*scale,w,(row-y)*scale+1))
                rim=pixels.point(lambda a:255 if a>=128 else 0).getbbox()
                if not rim or x+rim[0]/scale>279 or x+rim[2]/scale<421:
                    raise ValueError(f'{key}: open skirt seat at row {row}')
                if pixels.crop(((284-x)*scale,0,(416-x)*scale,1)).getextrema()[0]<200:
                    raise ValueError(f'{key}: hole at row {row}')
        elif name.startswith(('mens-pants', 'look-trouser-', 'mens-kicks')):
            check_legs(key, alpha, x, y, scale)
        else:
            # Same pose as the two-skin composite in avatar-wardrobe-browser.
            def rim(col):
                return next((row for row in range(230, 269)
                             if alpha.getpixel(((col-x)*scale, (row-y)*scale)) >= 128), None)

            # A turned neck alone used to pass on a straight-on jacket.
            # Compare the sleeve heads beyond the raised hood.
            def shoulder(col):
                return next((row for row in range(235, 303)
                             if alpha.getpixel(((col-x)*scale, (row-y)*scale)) >= 128), None)

            chest = (300-y)*scale
            bounds = alpha.crop((0,chest,w,chest+1)).point(lambda a: 255 if a >= 128 else 0).getbbox()
            if not bounds or not 195 <= (bounds[2]-bounds[0])/scale <= 220:
                raise ValueError(f'{key}: review sleeve-to-sleeve width at 300')
            near, far = map(shoulder, (255, 405))
            if near is None or far is None or not 3 <= near-far <= 15:
                raise ValueError(f'{key}: check shoulder turn {near, far}')
            # The turned torso leaves less space on the far side. Test the
            # base cloth here, before adding a cape, sash or shoulder bag.
            for row, gap in ((411, 3), (431, 5)):
                top = (row-y)*scale
                mask = alpha.crop((0, top, w, top+1)).point(lambda a: int(a >= 128)).tobytes()
                edges = [i for i, (a,b) in enumerate(zip(b'\0'+mask, mask+b'\0')) if a != b]
                if len(edges) != 6:
                    raise ValueError(f'{key}: sleeves joined to body or broken at {row}')
                arm, space, body, far_space, far_arm = [(b-a)/scale for a,b in zip(edges, edges[1:])]
                if not (34 <= arm <= 50 and 32 <= far_arm <= 48 and 115 <= body <= 138
                        and space >= 32 and far_space >= gap):
                    raise ValueError(f'{key}: check sleeve and waist fit at {row} {edges}')
            if name in ('mens-jacket3', 'mens-jacket3-yoke', 'look-jacket-3'):
                # A folded hood tapers into the sleeve heads. Twin rolls
                # used to peak at y=242/243 at these two outer points.
                folds = tuple(map(shoulder, (275, 385)))
                if any(row is None or not 251 <= row <= 266 for row in folds):
                    raise ValueError(f'{key}: raised or missing hood ends {folds}')
                seam = alpha.crop(((275-x)*scale, (271-y)*scale, (385-x)*scale, (276-y)*scale))
                if seam.getextrema()[0] < 180:
                    raise ValueError(f'{key}: open hood-to-shoulder seam')
            left, front, right = map(rim, (319, 335, 344))
            if (None in (left, front, right) or left < 234 or front-left < 5
                    or right-left < 3 or front <= right):
                raise ValueError(f'{key}: check collar occlusion and turn {left, front, right}')

    for (scale, row), (tops, bottoms) in waists.items():
        for top, left, right in tops:
            for bottom, start, end in bottoms:
                if start < left or end > right:
                    raise ValueError(f'{top} / {bottom}: exposed waistband at {row} ({scale}x)')


def check_jaw(key, plate, x, y, scale):
    # Compare the leading edge just above the tip to the throat below it.
    alpha = plate.getchannel('A').point(lambda a: 255 if a >= 128 else 0)

    def edge(row):
        top = (row-y)*scale
        bounds = alpha.crop((0, top, plate.width, top+1)).getbbox()
        if not bounds:
            raise ValueError(f'{key}: missing jaw or throat at {row}')
        return bounds[2]/scale

    # Locate the last row clear of the throat before checking projection.
    # A fixed sample at the old longer chin would now measure the neck.
    throat = edge(235)
    tip = next((row for row in range(233, 219, -1) if edge(row)-throat >= 3), None)
    if tip is None or not 225 <= tip <= 228:
        raise ValueError(f'{key}: check chin height {tip}')
    projection = edge(tip-1)-throat
    if not 4 <= projection <= 10:
        raise ValueError(f'{key}: check chin projection {projection:g} px')

    # The jaw and throat share the same alpha. Check the internal line too.
    gray = plate.convert('L')
    for col in (328, 334, 340):
        left = (col-x)*scale
        cheek = gray.getpixel((left, (212-y)*scale))
        low = gray.crop((left, (213-y)*scale, left+1, (tip+1-y)*scale)).getextrema()[0]
        if cheek-low < 35:
            raise ValueError(f'{key}: jaw blends into throat at {col}')


def check_legs(key, alpha, x, y, scale):
    # The gap between the two thighs moves to x=344 under the new hip.
    split = (344-x)*scale
    pants = key.startswith(('mens-pants','look-trouser-'))
    if pants:
        # The waistband is fixed. Locate the division between the legs
        # independently of the small offset from rotating the pelvis.
        rise = next((row for row in range(520,560)
                     if any(alpha.getpixel(((i-x)*scale,(row-y)*scale)) < 128
                            for i in range(323,361))), None)
        if rise is None or not 536 <= rise <= 543:
            raise ValueError(f'{key}: review trouser rise {rise}')
        # Ease for a wide or tucked hem starts below the seat.
        top = (530-y)*scale
        seat = alpha.crop((0, top, alpha.width, top+1)).point(lambda a: int(a >= 128)).getbbox()
        if not seat or not 133 <= (seat[2]-seat[0])/scale <= 142:
            raise ValueError(f'{key}: review hip width')
    for side, start, end, target in [('left', 0, split, 225), ('right', split, alpha.width, 386)]:
        def centre(row):
            cols = [i for i in range(start, end) if alpha.getpixel((i, (row-y)*scale)) >= 128]
            if not cols:
                raise ValueError(f'{key}: missing {side} silhouette at {row}')
            return x + (cols[0]+cols[-1]) / (2*scale)

        if pants:
            row=alpha.crop((start,(708-y)*scale,end,(708-y)*scale+1))
            span=row.point(lambda a:255 if a>=128 else 0).getbbox()
            if not span or not 45 <= (span[2]-span[0])/scale <= 82:
                raise ValueError(f'{key}: review {side} knee width')
            cuff = {'look-trouser-rider': (759,60), 'look-trouser-watch': (852,55)}.get(key.removesuffix('@2'))
            if cuff:
                top = (cuff[0]-y)*scale
                lip = alpha.crop((start,top,end,top+1)).point(lambda a: int(a >= 128)).getbbox()
                if not lip or abs((lip[2]-lip[0])/scale-cuff[1]) > 2:
                    raise ValueError(f'{key}: check {side} gaiter opening')
        ankle = centre(909 if pants else 938)
        if abs(ankle-target) > 3:
            raise ValueError(f'{key}: {side} ankle centre {ankle} expected near {target}')
        if pants:
            thigh = centre(585)
            for row in (689, 709, 737):
                axis = thigh + (ankle-thigh)*(row-585)/(909-585)
                if abs(centre(row)-axis) > 8:
                    raise ValueError(f'{key}: {side} knee out of line at {row}')
            knee = centre(689)
            # Straight legs alone are insufficient. The far leg supports the
            # pelvis and the closer knee should sit forward of its ankle.
            if side == 'right' and max(abs(knee-target), abs(thigh-target)) > 6:
                raise ValueError(f'{key}: check supporting leg {thigh, knee, ankle}')
            if side == 'left' and not (66 <= thigh-ankle <= 79 and 45 <= knee-ankle <= 56):
                raise ValueError(f'{key}: check near leg {thigh, knee, ankle}')
            change = atan2(knee-thigh, 689-585) - atan2(centre(900)-knee, 900-689)
            print(f'{key} {side}: projected knee change {abs(degrees(change)):.1f} deg')
        else:
            # Only these three lasts share the approved toe projection.
            # Other sole shapes need their own review in the full outfit.
            offset = centre(1004)-ankle
            lasts = {'mens-kicks0': (56,75), 'mens-kicks1': (58,77), 'mens-kicks2': (54,73)}
            last = lasts.get(key.removesuffix('@2'))
            if last:
                expected = 2 if side == 'left' else 25
                if abs(offset-expected) > 2:
                    raise ValueError(f'{key}: {side} sole offset {offset} expected near {expected}')
                top = (1004-y)*scale
                sole = alpha.crop((start,top,end,top+1)).point(lambda a: int(a >= 128)).getbbox()
                if not sole or abs((sole[2]-sole[0])/scale-last[0 if side == 'left' else 1]) > 1:
                    raise ValueError(f'{key}: review {side} forefoot width')
            print(f'{key} {side}: review sole offset {offset:+g} px')


if __name__ == '__main__':
    manifest = (Path(sys.argv[1]) if len(sys.argv) > 1 else
                Path(__file__).resolve().parents[2] / 'docs/assets/studio-wardrobe/manifest.json')
    check_stance(manifest.parent, json.loads(manifest.read_text()))
