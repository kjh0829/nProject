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
