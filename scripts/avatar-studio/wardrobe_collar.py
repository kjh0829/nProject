"""Fit the sewn opening of a printed jersey around the posed studio neck."""
from pathlib import Path

import bpy
from mathutils import Vector

# Camera pixels in the fixed 680 x 1060 fitting view. The back of the opening
# rises at the nape. The lower front and ease differ for each garment pattern.
#                         back  front  width   slope
COLLARS = {
    "top-stripe":         (244, 262,   .98,   -.10),
    "top-coral":          (244, 266,  1.03,    .08),
    "top-blossom":        (242, 260,   .96,    .10),
    "top-coast":          (242, 258,   .98,    .12),
    "top-starlit":        (233, 249,   .84,    .13),
    "top-forest":         (231, 251,   .88,    .19),
    "top-cafe":           (234, 251,   .87,    .11),
}


def camera_pixel_size(scene):
    corners = scene.camera.data.view_frame(scene=scene)
    return ((max(v.x for v in corners)-min(v.x for v in corners))/680,
            (max(v.y for v in corners)-min(v.y for v in corners))/1060)


def seat_neck(scene):
    # The studio turtleneck only needed a throat. Flare its lowest cross
    # sections into the clavicles under the larger jersey openings. The head
    # and the visible width immediately under the jaw keep their fitted shape.
    neck = [obj for obj in scene.objects if obj.name.startswith("Taper from jaw to collar")]
    if len(neck) != 1:
        raise ValueError("Expected the fitted studio neck")
    obj = neck[0]
    matrix = scene.camera.matrix_world.inverted() @ obj.matrix_world
    inverse = matrix.inverted()
    sx, sy = camera_pixel_size(scene)
    for vertex in obj.data.vertices:
        p = matrix @ vertex.co
        y = 530-p.y/sy
        t = max(0.,min(1.,(y-236)/43))
        t = t*t
        p.x += (p.x+10*sx)*1.65*t
        p.y -= 6*sy*t
        p.z -= .050*t
        vertex.co = inverse @ p
    return obj


def fit_printed_collar(obj, item, scene):
    back, front, ease, slope = COLLARS[item]
    segments = obj["studio_neck_segments"]
    # rings() stores cross-sections from hem to collar. Ease the last four
    # rows into the band, keeping the shoulders and chest in their fitted pose.
    vertices = obj.data.vertices
    matrix = scene.camera.matrix_world.inverted() @ obj.matrix_world
    inverse = matrix.inverted()
    sx, sy = camera_pixel_size(scene)
    rim = [matrix @ v.co for v in vertices[-segments:]]
    centre = sum(rim,Vector())/segments
    depth = max(abs(v.z-centre.z) for v in rim)
    for i,edge in enumerate(rim):
        near = (edge.z-centre.z)/depth
        across = (edge.x-centre.x)/sx
        y = (back+front)/2 + near*(front-back)/2 + across*slope
        dx = (ease-1)*(edge.x-centre.x)
        dy = (530-y)*sy-edge.y
        # Keep front ribbing outside the throat even on the higher collars.
        dz = .015*near
        for ring,weight in enumerate((1.,.62,.26,.06)):
            vert = vertices[len(vertices)-(ring+1)*segments+i]
            point = matrix @ vert.co
            vert.co = inverse @ (point+weight*Vector((dx,dy,dz)))


def mask_neck_ink(scene, prints):
    # Cel ink usually follows the outfit alpha. A skin holdout is an internal
    # seam, so do not trace a second dark outline across the visible throat.
    tree = scene.node_tree
    stroke = next(n for n in tree.nodes if n.type=="SETALPHA")
    alpha = stroke.inputs["Alpha"]
    outline = alpha.links[0].from_socket
    mask = tree.nodes.new("CompositorNodeImage")
    mask.image = bpy.data.images.load(str(Path(prints)/"neck-silhouette.png"))
    mask.image.colorspace_settings.name = "Non-Color"
    outside = tree.nodes.new("CompositorNodeMath")
    outside.operation = "SUBTRACT"
    outside.inputs[0].default_value = 1.
    tree.links.new(mask.outputs["Image"],outside.inputs[1])
    ink = tree.nodes.new("CompositorNodeMath")
    ink.operation = "MULTIPLY"
    tree.links.new(outline,ink.inputs[0])
    tree.links.new(outside.outputs[0],ink.inputs[1])
    tree.links.new(ink.outputs[0],alpha)
