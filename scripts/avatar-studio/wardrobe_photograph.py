"""Dress the studio rig in a top and bottom together and photograph the visible surfaces."""
import argparse
import json
import sys
from pathlib import Path

import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from wardrobe_collar import fit_printed_collar, mask_neck_ink, seat_neck


def print_sample(mat, path, coords, mask=False):
    texture = mat.node_tree.nodes.new("ShaderNodeTexImage")
    texture.image = bpy.data.images.load(str(path),check_existing=True)
    texture.extension = "EXTEND"
    if mask:
        texture.image.colorspace_settings.name = "Non-Color"
    mat.node_tree.links.new(coords,texture.inputs["Vector"])
    return texture.outputs["Color"]


def tucked_cuff(nodes, links, coords):
    """Sample clean sleeve knit under the hidden right pocket bow.

    The print was photographed with the pocket in front of the far arm.
    Tucking it behind the bib must also remove its projection on that arm.
    Ease the grain towards the adjacent fold on the sleeve mesh only.
    """
    def vector(op, a, b):
        node = nodes.new("ShaderNodeVectorMath")
        node.operation = op
        links.new(a, node.inputs[0])
        node.inputs[1].default_value = b
        return node.outputs["Vector"]

    offset = vector("SUBTRACT", coords, (416/680, 1-446/1060, 0))
    distance = nodes.new("ShaderNodeVectorMath")
    distance.operation = "LENGTH"
    links.new(vector("MULTIPLY",offset,(680/14,1060/23,0)),distance.inputs[0])
    falloff = nodes.new("ShaderNodeMapRange")
    falloff.interpolation_type = "SMOOTHSTEP"
    links.new(distance.outputs["Value"],falloff.inputs["Value"])
    falloff.inputs["From Min"].default_value = .64
    falloff.inputs["From Max"].default_value = 1.98
    falloff.inputs["To Min"].default_value = 16/680
    falloff.inputs["To Max"].default_value = 0
    shift = nodes.new("ShaderNodeCombineXYZ")
    links.new(falloff.outputs["Result"],shift.inputs["X"])
    sample = nodes.new("ShaderNodeVectorMath")
    sample.operation = "ADD"
    links.new(coords,sample.inputs[0])
    links.new(shift.outputs[0],sample.inputs[1])
    return sample.outputs["Vector"]


def projected_material(folder, name, *, tucked=False):
    """Fixed-camera pattern coordinates on the actual sleeve, bodice, or leg mesh."""
    mat = bpy.data.materials.new(name+" studio print")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    coords = nodes.new("ShaderNodeTexCoord").outputs["Window"]
    if tucked:
        coords = tucked_cuff(nodes, links, coords)
    fabric = nodes.new("ShaderNodeEmission")
    links.new(print_sample(mat,folder/(name+".png"),coords),fabric.inputs["Color"])
    links.new(fabric.outputs[0],nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return mat


def with_bib(base, prints, surface_role):
    """Seat the print on the visible cloth. Let hoodie cords pass underneath."""
    mat = base.copy()
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    surface = next(n for n in nodes if n.type=="OUTPUT_MATERIAL" and n.is_active_output).inputs["Surface"]
    uncovered = original = surface.links[0].from_socket
    coords = nodes.new("ShaderNodeTexCoord").outputs["Window"]
    mask = print_sample(mat,prints/"overall-bib-mask.png",coords,mask=True)
    if surface_role=="under":
        cloth = nodes.new("ShaderNodeBsdfTransparent")
    else:
        shadow = nodes.new("ShaderNodeMixShader")
        links.new(print_sample(mat,prints/"overall-bib-shadow.png",coords,mask=True),shadow.inputs[0])
        links.new(original,shadow.inputs[1])
        original = shadow.outputs[0]
        cloth = nodes.new("ShaderNodeEmission")
        links.new(print_sample(mat,prints/"overall-bib.png",coords),cloth.inputs["Color"])
        geometry = nodes.new("ShaderNodeNewGeometry")
        angle = nodes.new("ShaderNodeVectorMath")
        angle.operation = "DOT_PRODUCT"
        links.new(geometry.outputs["Normal"],angle.inputs[0])
        links.new(geometry.outputs["Incoming"],angle.inputs[1])
        light = nodes.new("ShaderNodeMath")
        light.operation = "MULTIPLY_ADD"
        links.new(angle.outputs["Value"],light.inputs[0])
        light.inputs[1].default_value = .17
        light.inputs[2].default_value = .84
        links.new(light.outputs[0],cloth.inputs["Strength"])
    seam = nodes.new("ShaderNodeMixShader")
    links.new(mask,seam.inputs[0])
    links.new(original,seam.inputs[1])
    links.new(cloth.outputs[0],seam.inputs[2])
    dressed = seam.outputs[0]
    if surface_role=="sleeve":
        # Only the sleeve head supports a strap. A foreground forearm can
        # overlap the hip in this camera and must keep its own fabric.
        axes = nodes.new("ShaderNodeSeparateXYZ")
        links.new(coords,axes.inputs[0])
        upper = nodes.new("ShaderNodeMath")
        upper.operation = "GREATER_THAN"
        links.new(axes.outputs["Y"],upper.inputs[0])
        upper.inputs[1].default_value = 1-335/1060
        cap = nodes.new("ShaderNodeMixShader")
        links.new(upper.outputs[0],cap.inputs[0])
        links.new(uncovered,cap.inputs[1])
        links.new(dressed,cap.inputs[2])
        dressed = cap.outputs[0]
    links.new(dressed,surface)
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


def fit_denim_band(jeans, scene):
    """Ease the near hip under the fitted pullover and short jersey."""
    # The same denim is also the foundation of the raised bib. Only the
    # untucked close-fitting tops need this adjustment, not the bib or coat.
    camera = scene.camera
    unit = camera.data.ortho_scale / 1060
    def ease(t):
        t = max(0,min(1,t))
        return t*t*(3-2*t)
    fitted = {duplicate(obj,scene) for obj in jeans}
    for obj in fitted:
        matrix = camera.matrix_world.inverted() @ obj.matrix_world
        inverse = matrix.inverted()
        def shift(co):
            p = matrix @ co
            x, y = 340+p.x/unit,530-p.y/unit
            t = ease((321-x)/28)*ease((488-y)/20)
            p.x += unit*7*t
            p.z -= unit*13*t
            return inverse @ p
        if obj.type == 'MESH':
            for vertex in obj.data.vertices:
                vertex.co = shift(vertex.co)
        elif obj.type == 'CURVE':
            for spline in obj.data.splines:
                for p in spline.bezier_points:
                    a,b,c = map(shift,(p.handle_left,p.co,p.handle_right))
                    p.co,p.handle_left,p.handle_right = b,a,c
    return fitted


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
    include_bib = any(item["style"]=="overall" for item in lower)
    if (any(item["id"]=="bottom-denim" for item in lower) and
            any(item["style"] in ("stripe","knit") for item in upper)):
        fitted_denim = fit_denim_band(jeans,scene)
    if any(item["style"]=="coat" for item in upper):
        from coat_study import tailor_coat
        tailor_coat(tops["coat"], camera)
    fitted, tucked = {}, {}
    bib_materials = {}
    for top in upper:
        key, style = top["id"], top["style"]
        objects = tops[style]
        panel = next(o for o in objects if o.name.startswith(
            ("Jersey bodice","Mint fleece with diagonal","Cream knit with pressed")))
        if style in ("stripe","knit"):
            original_panel = panel
            panel = duplicate(panel,scene)
            fit_printed_collar(panel,key,scene)
            objects = (objects-{original_panel})|{panel}
        fitted[key] = objects
        if not include_bib:
            continue
        tucked[key] = set()
        sleeve = projected_material(prints,key,tucked=True) if key=="top-blossom" else None
        for obj in objects:
            # Keep coat fronts and lapels in front of the bib at every angle.
            if style=="coat" and obj!=panel:
                tucked[key].add(obj)
                continue
            if obj.get("studio_region")=="arm":
                piece = obj.copy()
                scene.collection.objects.link(piece)
            else:
                piece = tuck(obj,camera,scene)
            tucked[key].add(piece)
            if obj.name.startswith(("Folded hood","Bound hood edge")):
                continue
            # Mask raised hoodie details where the bib physically covers them.
            role = "front"
            if obj.get("studio_region")=="arm":
                role = "sleeve"
            elif style=="hoodie" and obj!=panel:
                role = "under"
            for slot in piece.material_slots:
                base = sleeve if sleeve and role=="sleeve" else mats.get(key) or slot.material
                cache_key = (base,role)
                if cache_key not in bib_materials:
                    bib_materials[cache_key] = with_bib(base,prints,role)
                slot.link = "OBJECT"
                slot.material = bib_materials[cache_key]

    parts = {o for o in scene.objects if o.type in ("MESH","CURVE")}
    for obj in parts:
        obj.hide_render = True
    scene.render.use_border = False
    scene.eevee.taa_render_samples = 10
    destination.mkdir(parents=True,exist_ok=True)
    visible = set()
    for top in upper:
        key = top["id"]
        set_material(fitted[key],mats.get(key))
        for bottom in lower:
            cut = bottom["style"]
            garment = (form("skirt-"+bottom["id"].removeprefix("bottom-"))
                       if cut=="skirt" else bottoms[cut])
            if bottom["id"]=="bottom-denim":
                if top["style"] in ("stripe","knit"):
                    garment = fitted_denim
                for obj,saved in original_mats.items():
                    for slot,(link,material) in zip(obj.material_slots,saved):
                        slot.link,slot.material = link,material
            else:
                set_material(garment,mats[bottom["id"]])
            # Hold out skin only where the actual bare leg is closer than the
            # coat lining. The client can then place any skin tone in that opening.
            dressed = neck | garment | (tucked[key] if cut=="overall" else fitted[key])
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
