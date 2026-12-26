"""Fit and photograph the two upper halves of the night coat on the studio rig."""
from math import exp
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wardrobe_native import setup_photographs
from wardrobe_collar import seat_neck, mask_neck_ink
from wardrobe_photograph import with_bib


def fit(piece, camera):
    # Work in the orthographic camera so the knit, two facings and their
    # piping stay registered. Preserve the neck seat, waist and hand anchors.
    transform = camera.matrix_world.inverted() @ piece.matrix_world
    inverse = transform.inverted()
    unit = camera.data.ortho_scale / 1060
    def tailor(point):
        v = transform @ point
        x, y = 340 + v.x/unit, 530 - v.y/unit
        def bump(cx, cy, w, h):
            return exp(-((x-cx)/w)**2 - ((y-cy)/h)**2)
        ease = max(0, min(1, (y-245)/24, (400-y)/42))
        # Recess the ends of the coat opening under the raised collar.
        if piece.name.startswith('Tailored night coat'):
            v.x += unit*(5*bump(350,246,6,7) - 7*bump(326,248,8,7))
        cap = bump(265, 290, 28, 29)
        near = bump(252, 320, 32, 57)
        far = bump(392, 302, 29, 52)
        front = bump(417, 339, 48, 31)
        # Face the near shoulder towards the camera and take fullness out
        # of the far rib cage. Keep a single soft break at the armhole.
        v.x += unit*ease*(2.7*near - 2.8*far - 4.2*front - 2.4*bump(356,327,39,35))
        # Keep the opening over the bib buckle while the outer seam tapers.
        v.x += unit*ease*6.6*bump(390,331,21,34)
        v.y += unit*ease*(3.5*cap + 2.3*far - 1.6*bump(311,291,17,21))
        v.z += unit*ease*(3.6*cap - 4.5*front - 1.5*far)
        # The far sleeve shares its projected edge with the pocket. Pull
        # the outside elbow in without moving the wrist or the coat opening.
        if piece.get('studio_region') == 'arm' and x>402:
            v.x -= unit*5.1*bump(455,434,25,20)
            v.z += unit*1.9*bump(436,430,18,27)
        return inverse @ v
    if piece.type == 'MESH':
        for point in piece.data.vertices:
            point.co = tailor(point.co)
    else:
        for spline in piece.data.splines:
            for p in spline.bezier_points:
                a,b,c = map(tailor,(p.handle_left,p.co,p.handle_right))
                p.co, p.handle_left, p.handle_right = b,a,c


def fold_lapels(coat, camera):
    """Roll the two collars around the knit, then sew the actual outer edges."""
    # From the lower notch up to the nape, in the 680 px fitting camera.
    # The far collar turns away and its notch is foreshortened. Leave the
    # opening over the bib and the lower fastening on the original body.
    near = [(307,296), (315,291), (322,286), (320,285), (315,282),
            (309,279), (304,276), (299,273), (300,267), (302,261),
            (304,255), (306,249), (308,244), (310,240)]
    far = [(391,294), (381,288), (370,282), (371,280), (373,276),
           (375,272), (377,268), (374,264), (371,260), (367,255),
           (363,250), (359,246), (354,242), (350,239)]
    unit = camera.data.ortho_scale / 1060
    def shift(v, x, y):
        return (x-340)*unit-v.x, (530-y)*unit-v.y

    for panel in coat:
        if not panel.name.startswith('Notched folded lapel'):
            continue
        thread = bpy.data.objects[panel.name.replace('Notched folded lapel', 'Notch and lapel topstitch')]
        stitches = thread.data.splines[0].bezier_points
        if len(stitches) != 37 or len(panel.data.vertices) != 7*len(stitches):
            raise ValueError('Check the night coat pattern before fitting its collar')
        # Taper the lining too. A solid rim on the pinched ends of the
        # pattern sticks through the collar or leaves a spur on the bust.
        hem = panel.vertex_groups.new(name="Lapel turn")
        panel.modifiers["Folded edge thickness"].vertex_group = hem.name
        turns = [min(1, i/5, (len(stitches)-1-i)/4) for i in range(len(stitches))]
        for i, turn in enumerate(turns):
            hem.add(list(range(i*7, i*7+7)), turn, 'REPLACE')
        vertices = list(panel.data.vertices)
        shade = panel.data.attributes["Drape shadow"].data
        view = camera.matrix_world.inverted() @ panel.matrix_world
        local = view.inverted()
        sew = thread.matrix_world.inverted() @ camera.matrix_world
        is_near = (view @ vertices[-1].co).x < 0
        outer = near if is_near else far
        inner = ([(329,260), (326,254), (323,249), (317,244), (310.6,240)]
                 if is_near else [(354,258), (352,253), (351,248), (350,243), (349.4,239)])
        for i, stitch in enumerate(stitches):
            j = i-len(stitches)
            row = vertices[7*i:7*i+7]
            a,b = view @ row[0].co, view @ row[-1].co
            dx,dy = shift(a, *inner[j]) if j >= -len(inner) else (0,0)
            if j >= -len(outer):
                ex,ey = shift(b, *outer[j])
            else:
                # Blend back to the long roll below the notch.
                ease = unit*max(0, (j+21)/7)
                ex,ey = (-5*ease,3*ease) if is_near else (-ease,4*ease)
            turn = turns[i]
            for k, vertex in enumerate(row):
                t = k/6
                p = view @ vertex.co
                p.x += (1-t)*dx + t*ex
                p.y += (1-t)*dy + t*ey
                # Lift the free edge clear of the shoulder and roll the fold.
                p.z += unit*(2 + turn*(5*t + 6*t*(1-t)))
                # Keep the returning edge darker than the ridge of the fold.
                shade[vertex.index].value += turn*(.85*(1-t)**3 + .34*t**5)
                vertex.co = local @ p
            p = view @ row[-1].co
            p.z += .8*unit
            stitch.co = sew @ p
            stitch.radius = 1.15*min(1, i/5, -j/3)


def photograph(prints, out):
    scene = bpy.context.scene
    parts = setup_photographs()
    head = set(bpy.data.collections['Peach complexion and facial features'].objects) | {seat_neck(scene)}
    coat = set(bpy.data.collections['Night coat'].objects)
    for piece in parts:
        piece.hide_render = piece not in head | coat
        piece.is_holdout = piece in head
    for piece in coat:
        fit(piece, scene.camera)
    fold_lapels(coat, scene.camera)
    mask_neck_ink(scene, prints)
    tree = scene.node_tree
    mask = next(n for n in tree.nodes if n.type=='IMAGE' and n.image and n.image.name.startswith('neck-silhouette'))
    mask.image.scale(2040,3180)
    mask.image.pack()
    for node in tree.nodes:
        if node.type=='DILATEERODE':
            node.distance = 4
    render = scene.render
    render.resolution_x, render.resolution_y = 2040,3180
    render.resolution_percentage = 100
    render.border_min_x, render.border_max_x = 151/680,495/680
    render.border_min_y, render.border_max_y = 1-508/1060, 1-208/1060
    out.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'night.blend'),copy=True)
    for name in ['night','bib']:
        if name=='bib':
            knit = next(o for o in coat if o.name.startswith('Cream knit with pressed'))
            for slot in knit.material_slots:
                base = slot.material
                slot.link = 'OBJECT'
                slot.material = with_bib(base, prints, 'front')
        render.filepath = str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    photograph(*(Path(s).resolve() for s in sys.argv[-2:]))
