"""Dress the studio rig in a top and bottom together and photograph the visible surfaces."""
import argparse
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
from wardrobe_collar import fit_printed_collar, mask_neck_ink, seat_neck


def projected_material(folder, name, cutout=False):
    """Fixed-camera pattern coordinates on the actual sleeve, bodice, or leg mesh."""
    mat = bpy.data.materials.new(name+" studio print")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    window = nodes.new("ShaderNodeTexCoord").outputs["Window"]

    def sample(file):
        texture = nodes.new("ShaderNodeTexImage")
        texture.image = bpy.data.images.load(str(folder/file),check_existing=True)
        texture.extension = "EXTEND"
        links.new(window,texture.inputs["Vector"])
        return texture.outputs["Color"]

    fabric = nodes.new("ShaderNodeEmission")
    links.new(sample(name+".png"),fabric.inputs["Color"])
    surface = fabric.outputs[0]
    if cutout:
        mask = sample(name+"-mask.png")
        mask.node.image.colorspace_settings.name = "Non-Color"
        mix = nodes.new("ShaderNodeMixShader")
        transparent = nodes.new("ShaderNodeBsdfTransparent")
        links.new(mask,mix.inputs[0])
        links.new(transparent.outputs[0],mix.inputs[1])
        links.new(surface,mix.inputs[2])
        surface = mix.outputs[0]
    links.new(surface,nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return mat


def set_material(objects, material):
    if material:
        for obj in objects:
            for slot in obj.material_slots:
                slot.link = "OBJECT"
                slot.material = material


def duplicate(obj, scene):
    copy = obj.copy()
    copy.data = obj.data.copy()
    scene.collection.objects.link(copy)
    return copy


def tuck(obj, camera, scene):
    """Lift and narrow the shirt hem inside a dungaree waistband in the posed mesh."""
    copy = duplicate(obj,scene)
    matrix = camera.matrix_world.inverted() @ copy.matrix_world
    inverse = matrix.inverted()
    bounds = camera.data.view_frame(scene=scene)
    height = max(v.y for v in bounds)-min(v.y for v in bounds)
    points = (copy.data.vertices if copy.type=="MESH" else
              [p for spline in copy.data.splines for p in spline.bezier_points])
    for point in points:
        co = matrix @ point.co
        y = 530-co.y*1060/height
        t = max(0,min(1,(y-414)/48))
        t *= t*(3-2*t)
        co.x *= 1-.16*t
        co.z -= .16*t
        if y>452:
            co.y += .90*(y-452)*height/1060
        point.co = inverse @ co
    return copy


def photograph(library, prints, destination, only_top, only_bottom):
    scene = bpy.context.scene
    camera = scene.camera
    original = {o for o in scene.objects if o.type in ("MESH","CURVE")}
    jeans = {o for o in original if o.get("studio_region")=="leg" and
             not any(o in c.objects.values() for c in bpy.data.collections)}
    if not jeans:
        raise ValueError("The fitted studio denim mesh is missing")
    with bpy.data.libraries.load(str(library)) as (source,dest):
        dest.collections = [name for name in source.collections if name.startswith("Wardrobe form | ")]
    for collection in dest.collections:
        scene.collection.children.link(collection)
    for col in bpy.data.collections:
        col.hide_render = col.hide_viewport = False

    def group(name):
        return set(bpy.data.collections[name].objects)
    def form(name):
        return group("Wardrobe form | "+name)

    neck = group("Peach complexion and facial features") | {seat_neck(scene)}
    mask_neck_ink(scene,prints)
    for obj in neck:
        obj.is_holdout = True
    arms = {o for o in original if o.name.startswith("Bare arm |")}
    if len(arms)!=2:
        raise ValueError("Both posed arms are required to fit the short sleeves")
    # The hands' ink AOV would otherwise outline the entire invisible arm.
    # A plain holdout still supplies the actual interlocking sleeve depth.
    set_material(arms,bpy.data.materials.new("Bare arm holdout"))
    for arm in arms:
        arm.is_holdout = True
    legs = form("legs")
    for leg in legs:
        leg.is_holdout = True
    tops = {"stripe":form("tee"), "knit":form("pullover"), "coat":group("Night coat"),
            "hoodie":group("Mint hoodie")}
    bottoms = {"pants":jeans, "shorts":form("shorts"), "overall":jeans|form("overall-rise")}
    original_mats = {o:[(s.link,s.material) for s in o.material_slots] for o in jeans}
    catalog = json.loads((prints/"catalog.json").read_text())
    upper = [i for i in catalog if i["slot"]=="top" and (not only_top or i["id"] in only_top)]
    lower = [i for i in catalog if i["slot"]=="bottom" and (not only_bottom or i["id"] in only_bottom)]
    mats = {i["id"]:projected_material(prints,i["id"])
            for i in upper+lower if i["id"] not in ("bottom-denim","top-mint","top-night")}
    bib_material = projected_material(prints,"overall-bib",True)
    fitted, tucked, bibs = {}, {}, {}
    for top in upper:
        key, style = top["id"], top["style"]
        objects = tops[style]
        # Use the inner sweater as the support for the bib under an open coat.
        panel = next(o for o in objects if o.name.startswith(
            ("Jersey bodice","Mint fleece with diagonal","Cream knit with pressed")))
        if style in ("stripe","knit"):
            original_panel = panel
            panel = duplicate(panel,scene)
            fit_printed_collar(panel,key,scene)
            objects = (objects-{original_panel})|{panel}
        fitted[key] = objects
        bib = tuck(panel,camera,scene)
        bib.location += camera.matrix_world.to_quaternion() @ Vector((0,0,.028))
        set_material([bib],bib_material)
        bibs[key] = bib
        tucked[key] = {tuck(o,camera,scene) if o.get("studio_region")!="arm" and
                        (style!="coat" or o==panel) else o for o in objects}

    parts = {o for o in scene.objects if o.type in ("MESH","CURVE")}
    for obj in parts:
        obj.hide_render = True
    scene.render.use_border = False
    scene.eevee.taa_render_samples = 10
    destination.mkdir(parents=True,exist_ok=True)
    visible = set()
    for top in upper:
        key = top["id"]
        set_material(fitted[key]|tucked[key],mats.get(key))
        for bottom in lower:
            cut = bottom["style"]
            garment = (form("skirt-"+bottom["id"].removeprefix("bottom-"))
                       if cut=="skirt" else bottoms[cut])
            if bottom["id"]=="bottom-denim":
                for obj,saved in original_mats.items():
                    for slot,(link,material) in zip(obj.material_slots,saved):
                        slot.link,slot.material = link,material
            else:
                set_material(garment,mats[bottom["id"]])
            # Hold out skin only where the actual bare leg is closer than the
            # coat lining. The client can then place any skin tone in that opening.
            dressed = neck | garment | (tucked[key]|{bibs[key]} if cut=="overall" else fitted[key])
            if top["style"]=="stripe":
                dressed |= arms
            if cut in ("shorts","skirt"):
                dressed |= legs
            for obj in visible-dressed:
                obj.hide_render = True
            for obj in dressed-visible:
                obj.hide_render = False
            visible = dressed
            scene.render.filepath = str((destination/(top["id"]+"_"+bottom["id"]+".png")).resolve())
            bpy.ops.render.render(write_still=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ("library","prints","destination"):
        parser.add_argument(arg,type=Path)
    parser.add_argument("--top",action="append")
    parser.add_argument("--bottom",action="append")
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    photograph(args.library,args.prints,args.destination,args.top,args.bottom)
