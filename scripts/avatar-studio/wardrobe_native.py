"""Bake separable layers from the fitted studio .blend saved by render.py."""
import argparse
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from wardrobe_collar import seat_neck
from wardrobe_glasses import photograph_glasses

FRAME = (680, 1060)


def setup_photographs():
    scene = bpy.context.scene
    scene.eevee.taa_render_samples = 12
    scene.render.use_border = True
    scene.render.use_crop_to_border = False
    # The hair AOV includes holdout geometry in Eevee. Limit its ink to
    # visible fragments so the hat sprite never contains a ghost of the hair.
    tree = scene.node_tree
    passes = next(n for n in tree.nodes if n.type == "R_LAYERS")
    hair = passes.outputs["Hair coverage"]
    consumers = [link.to_socket for link in hair.links]
    clipped = tree.nodes.new("CompositorNodeMath")
    clipped.operation = "MINIMUM"
    tree.links.new(hair, clipped.inputs[0])
    tree.links.new(passes.outputs["Alpha"],clipped.inputs[1])
    for socket in consumers:
        tree.links.new(clipped.outputs[0],socket)
    parts = {o for o in scene.objects if o.type in {"CURVE", "MESH"}}
    for col in bpy.data.collections:
        col.hide_render = col.hide_viewport = False

    return parts


def bake_native(output, only=None):
    scene = bpy.context.scene
    parts = setup_photographs()

    def group(name):
        return set(bpy.data.collections[name].objects)

    def draw(name, visible, bounds, blockers=()):
        if only and name not in only:
            return
        blockers = set(blockers)
        for obj in parts:
            obj.hide_render = obj not in visible and obj not in blockers
            obj.is_holdout = obj in blockers
        left, top, right, bottom = bounds
        scene.render.border_min_x = left / FRAME[0]
        scene.render.border_max_x = right / FRAME[0]
        scene.render.border_min_y = 1-bottom / FRAME[1]
        scene.render.border_max_y = 1-top / FRAME[1]
        scene.render.filepath = str((output/(name+".png")).resolve())
        bpy.ops.render.render(write_still=True)

    head = group("Peach complexion and facial features")
    if not only or "acc-glasses" in only:
        photograph_glasses(scene,head,output)
    neck = {seat_neck(scene)}
    hands = {o for o in parts if o.name.startswith("Hand from cuff |")}
    general = parts - set().union(*(set(c.objects) for c in bpy.data.collections))
    jeans = {o for o in general if o.get("studio_region") == "leg"}
    bare_hair = group("Hair | Lilac waves")
    beret = group("Hair | Cream beret waves")
    tucked_hair = {o for o in beret if any(s.material and s.material.get("studio_surface")=="hair"
                                           for s in o.material_slots)}
    coat = group("Night coat")
    knit = {o for o in coat if o.name.startswith(("Cream knit", "Folded knit collar"))}
    face = next(o for o in head if o.name.startswith("Sculpted brow"))
    uv = face.data.uv_layers.active.data
    original_uv = [v.uv.copy() for v in uv]
    atlas_width, atlas_height = bpy.data.images["faces.png"].size
    for expression, dx, dy in (("smile",0,0),("sparkle",627,0),("calm",0,627)):
        for cell, base in zip(uv,original_uv):
            cell.uv = (base.x + dx/atlas_width,base.y - dy/atlas_height)
        draw("face-"+expression, head|neck, (232,59,424,292))
    arms = {o for o in parts if o.name.startswith("Bare arm |")}
    if len(hands)!=2 or len(arms)!=2:
        raise ValueError("Rebuild the studio rig with both registered hands and bare arms")
    draw("arms",arms,(126,280,523,607))
    draw("hands",hands,(128,460,524,659))
    draw("hair-lilac",bare_hair,(170,30,482,335),head|neck)
    draw("hair-lilac-capped",tucked_hair,(170,30,482,335),head|neck)
    # Short cuts share the fitted scalp, part and layered studio hair shader.
    # Trim and tuck the locks below the temples in camera coordinates.
    camera = scene.camera
    corners = camera.data.view_frame(scene=scene)
    width = max(p.x for p in corners)-min(p.x for p in corners)
    height = max(p.y for p in corners)-min(p.y for p in corners)
    for suffix, objects in (("",bare_hair),("-capped",tucked_hair)):
        for cut, length, taper in (("short",.29,.24),("bob",.58,.13)):
            layer = cut+suffix
            if only and layer not in only:
                continue
            saved = []
            for obj in objects:
                matrix = camera.matrix_world.inverted() @ obj.matrix_world
                inverse = matrix.inverted()
                points = (obj.data.vertices if obj.type=="MESH" else
                          [p for spline in obj.data.splines for p in spline.bezier_points])
                for point in points:
                    saved.append((point,point.co.copy()))
                    x,y,z = matrix @ point.co
                    px, py = 340+x*680/width, 530-y*1060/height
                    below = max(0,py-157)
                    weight = min(1,below/80)
                    # Tips turn back towards the nape. The fringe over the eyes
                    # stays rooted even in a short cut.
                    dx = -(px-336)*weight*taper
                    dy = -(1-length)*below
                    point.co = inverse @ Vector((x+dx*width/680,y-dy*height/1060,z))
            draw(layer,objects,(170,30,482,335),head|neck)
            for point,co in saved:
                point.co = co
    draw("hat-beret",beret-tucked_hair,(179,20,466,197),tucked_hair|head)
    draw("top-mint",group("Mint hoodie"),(124,205,534,620))
    draw("top-night",coat-knit,(125,205,539,692))
    draw("coat-knit",knit,(220,204,477,549))
    draw("bottom-denim",jeans,(110,412,492,1000))
    sneakers = group("Low canvas shoes")
    cuffs = {o for o in sneakers if o.name.startswith("Turned denim hem")}
    draw("denim-cuffs",cuffs,(136,818,470,984))
    draw("shoes-canvas",sneakers-cuffs,(110,826,495,1044))
    draw("shoes-star",group("Stardust boots"),(110,761,495,1044))


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    parser.add_argument("--only", action="append")
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    args.output.mkdir(exist_ok=True,parents=True)
    bake_native(args.output,args.only)
