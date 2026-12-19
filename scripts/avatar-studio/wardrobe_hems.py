"""Open hems on the fitted studio mannequin, in the wardrobe camera."""
from math import cos, sin
import bmesh
import bpy
from mathutils import Vector

import render as rig
from wardrobe_collar import camera_pixel_size

# Lowest ring, half-width, depth, fold count, fold relief. The waistband
# is shared with the dressed torso. The cloth below the hip is pattern-specific.
SKIRTS = {
    "nocturne": (1.28, .83, .44, 16, .044),
    "check":   (2.32, .70, .37, 14, .050),
    "blossom": (2.27, .75, .40, 12, .043),
    "coast":   (2.37, .72, .37, 10, .055),
    "starlit": (2.23, .73, .39,  9, .054),
    "forest":  (2.20, .66, .36,  8, .027),
    "cafe":    (2.34, .69, .37, 12, .048),
}


def pleated_skirt(name, cotton):
    hem, width, depth, count, relief = SKIRTS[name]
    rows = [(0,.06,z,w,d) for z,w,d in (
        (hem+.027,width-.012,depth-.010), (hem+.006,width-.006,depth-.004),
        (hem,width,depth), (hem+.024,width,depth),
        (2.76,.533+(width-.66)*.35,.303), (3.04,.458,.258),
        (3.20,.415,.241), (3.35,.378,.218))]
    def fold(point, angle):
        x,y,z = point
        ease = max(0,min(1,(3.20-z)/(3.20-hem)))
        wave = cos(count*angle+.45*ease)
        flare = 1+relief*ease*wave
        # Let the centre front hang lower than the return behind the legs.
        # At the rim, the pleat tips hang just below their neighbouring valleys.
        drop = ease**2*(.039*cos(angle)+.017*wave+.028*sin(angle))
        return x*flare+.029*ease, .06+(y-.06)*flare, z-drop
    rig.rings(name+" open pleated hem",rows,cotton,count=128,smooth=2,
              cap=False,sculpt=fold)


def tailored_shorts(scene, cotton):
    """Open and turn two cuffs on the actual posed denim seat and thighs."""
    jeans = next(o for o in scene.objects if o.name.startswith("Joined denim pattern"))
    deps = bpy.context.evaluated_depsgraph_get()
    data = bpy.data.meshes.new_from_object(jeans.evaluated_get(deps),depsgraph=deps)
    view = scene.camera.matrix_world.inverted() @ jeans.matrix_world
    sx,sy = camera_pixel_size(scene)
    bm = bmesh.new()
    bm.from_mesh(data)
    bm.transform(view)
    cut_y = (530-616)*sy
    cut = bmesh.ops.bisect_plane(bm,geom=[*bm.verts,*bm.edges,*bm.faces],dist=1e-6,
                                 plane_co=(0,cut_y,0),plane_no=(0,1,0),clear_inner=True)
    rim = {edge for edge in cut["geom_cut"] if isinstance(edge,bmesh.types.BMEdge) and edge.is_boundary}
    split = (346-340)*sx
    cuffs = [{e for e in rim if (e.verts[0].co.x+e.verts[1].co.x)*.5 < split},
             {e for e in rim if (e.verts[0].co.x+e.verts[1].co.x)*.5 >= split}]
    for index, edges in enumerate(cuffs):
        vertices = {v for edge in edges for v in edge.verts}
        if not vertices or any(sum(e in edges for e in v.link_edges)!=2 for v in vertices):
            raise ValueError("The shorts hem must have two closed thigh openings")
        xs = [v.co.x for v in vertices]
        zs = [v.co.z for v in vertices]
        cx,cz = (min(xs)+max(xs))/2, (min(zs)+max(zs))/2
        rz = max(zs)-cz
        for v in bm.verts:
            if (v.co.x>=split) != bool(index):
                continue
            height = (v.co.y-cut_y)/sy
            ease = max(0,1-max(0,height)/32)**2
            if ease:
                front = max(-1,min(1,(v.co.z-cz)/rz))
                # Near cuff drops at the front; far cuff rides higher.
                lift = (9 if index==0 else 15)-4.2*front
                v.co.y += sy*lift*ease
                v.co.x += (v.co.x-cx)*.036*ease
        # A narrow inward return leaves the rear lip visible in the opening.
        extruded = bmesh.ops.extrude_edge_only(bm,edges=list(edges))
        for v in extruded["geom"]:
            if isinstance(v,bmesh.types.BMVert):
                v.co.x = cx+(v.co.x-cx)*.956
                v.co.z = cz+(v.co.z-cz)*.956
                v.co.y += sy*1.8
    bm.transform(view.inverted())
    bm.normal_update()
    bm.to_mesh(data)
    bm.free()
    for face in data.polygons:
        face.use_smooth = True
    data.materials.clear()
    data.materials.append(cotton)
    shorts = bpy.data.objects.new("Lilac shorts with turned cuffs",data)
    scene.collection.objects.link(shorts)
    shorts.matrix_world = jeans.matrix_world.copy()
    return shorts
