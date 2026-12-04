"""Reconstruct the painted hands and bare forearms in the fitted wardrobe camera."""
from pathlib import Path

import bpy
import numpy as np
from mathutils.kdtree import KDTree

from cel_style import HAND_MATTE

# Source row and centre on the original 1024 x 1536 art, then fitted camera
# row, centre, width scale and depth. Continue the final registration through
# the fingers as one gesture to preserve the nail beds and thumb web.
LANDMARKS = {
    "near": [
        (415,384,300,272,.54,-21.46), (470,368,341,267,.76,-21.40),
        (520,346,379,255,.58,-21.33), (560,331,403,245,.54,-21.30),
        (600,311,430,231,.65,-21.26), (640,290,462,213,.73,-21.23),
        (670,276,489,194,.64,-21.19), (812,276,579,192,.64,-21.10)],
    "far": [
        (458,645,307,388,.72,-21.96), (480,646,338,399,.72,-21.94),
        (520,662,373,408,.50,-21.92), (560,680,397,417,.51,-21.90),
        (600,701,425,428,.62,-21.87), (640,725,455,439,.66,-21.85),
        (670,741,481,449,.63,-21.82), (812,741,573,456,.63,-21.84)],
}

# Keep the reference arm where it meets the torso in the original illustration.
INSIDE_SEAM = {
    "near": [(415,425),(475,409),(570,378),(640,349),(812,323)],
    "far": [(458,629),(480,624),(500,623),(510,627),(520,629),(530,633),
            (550,643),(570,652),(590,664),(610,674),(640,684),(812,704)],
}


def hand_material():
    art = Path(__file__).resolve().parents[2]/"docs/assets/avatar-art/wardrobe-v1/base.png"
    atlas = bpy.data.images.load(str(art),check_existing=True)
    atlas.pack()
    mat = bpy.data.materials.new("Painted skin | wrist and fingers")
    mat.use_nodes = True
    tree = mat.node_tree
    texture = tree.nodes.new("ShaderNodeTexImage")
    texture.image = atlas
    cel = tree.nodes.new("ShaderNodeGroup")
    cel.node_tree = bpy.data.node_groups["Wardrobe cel shading"]
    tree.links.new(texture.outputs["Color"],cel.inputs["Pigment"])
    cel.inputs["Shadows"].default_value = .18
    cel.inputs["Soft shadows"].default_value = .4
    cel.inputs["Highlights"].default_value = .012
    cel.inputs["Highlight colour"].default_value = (.96,.73,.64,1)
    tree.links.new(cel.outputs[0],tree.nodes.get("Material Output").inputs["Surface"])
    # The reference already includes fine ink around the fingertips.
    mask = tree.nodes.new("ShaderNodeOutputAOV")
    mask.aov_name = HAND_MATTE
    mask.inputs["Value"].default_value = 1
    return atlas,mat


def cut_pattern(side,alpha,first):
    """Cut a shared silhouette and register its original pigment at the rim."""
    last = 812
    left,right = (204,432) if side=="near" else (610,820)
    step = 2
    rows,cols = np.mgrid[first-1:last+1,left-1:right+1]
    inside = np.interp(rows,*zip(*INSIDE_SEAM[side]))
    coverage = alpha[rows,cols]*((cols<inside) if side=="near" else (cols>inside))
    coverage[[0,-1]] = 0
    coverage[:,[0,-1]] = 0
    occupied = coverage[1:-1:step,1:-1:step]>.5
    # Each cell is skin. Sew its front and back at every silhouette boundary,
    # including the open spaces between curled fingers. Share all boundary
    # vertices so the subdivided surface turns continuously around the edge.
    ys,xs = np.nonzero(occupied)
    cells = np.stack([np.column_stack((xs+dx,ys+dy)) for dx,dy in
                     ((0,0),(0,1),(1,1),(1,0))],axis=1)
    grid,indices = np.unique(cells.reshape(-1,2),axis=0,return_inverse=True)
    front = indices.reshape(-1,4)
    edges = np.stack([front,np.roll(front,-1,axis=1)],axis=-1).reshape(-1,2)
    unique,counts = np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
    rim = np.unique(unique[counts==1])
    sx,sy = (grid*step+(left-step/2,first-step/2)).T
    # Recover subpixel edges of the original drawing. The modelling grid
    # controls topology, but does not set the staircase of a diagonal finger.
    slopes = np.gradient(coverage)
    samples = []
    for axis in (0,1):
        a,b = (coverage[:-1],coverage[1:]) if axis==0 else (coverage[:,:-1],coverage[:,1:])
        iy,ix = np.where((a>.5)!=(b>.5))
        fraction = (.5-a[iy,ix])/(b[iy,ix]-a[iy,ix])
        samples.extend(zip(ix+left-1+(fraction if axis==1 else 0),
                           iy+first-1+(fraction if axis==0 else 0),iy,ix))
    contour = KDTree(len(samples))
    for i,(cx,cy,_,_) in enumerate(samples):
        contour.insert((cx,cy,0),i)
    contour.balance()
    ink_x,ink_y = sx.copy(),sy.copy()
    for i in rim:
        _,hit,_ = contour.find((sx[i],sy[i],0))
        cx,cy,iy,ix = samples[hit]
        normal = np.array((slopes[1][iy,ix],slopes[0][iy,ix]))
        normal /= max(np.linalg.norm(normal),1e-6)
        shift = np.dot((cx-sx[i],cy-sy[i]),normal)*normal
        sx[i],sy[i] = (sx[i],sy[i])+shift
        ink_x[i],ink_y[i] = (sx[i],sy[i])+.55*normal
    inset = np.array([contour.find((x,y,0))[2] for x,y in zip(sx,sy)])
    inset[rim] = 0
    return front,sx,sy,ink_x,ink_y,inset


def arm_shell(scene,side,atlas,alpha,mat,bare):
    stations = np.asarray(LANDMARKS[side])
    first = int(stations[0,0]) if bare else 654
    front,sx,sy,ink_x,ink_y,inset = cut_pattern(side,alpha,first)
    anchor = [np.interp(sy,stations[:,0],col) for col in stations[:,1:].T]
    source_axis,y,axis,scale,depth = anchor
    x = axis+(sx-source_axis)*scale
    unit = scene.camera.data.ortho_scale/1060
    # Forearm, wrist and palm have different cross-sections. Narrow fingers
    # stay shallow, with a little more depth over the knuckles than at a nail.
    radius = np.interp(sy,[first,668,708,750,812],[.085,.059,.080,.059,.034])
    thickness = radius*np.sqrt(1-np.exp(-1.7*inset*scale*unit/radius))
    local = np.column_stack(((x-340)*unit,(530-y)*unit,depth))
    front_xyz,back_xyz = local.copy(),local.copy()
    front_xyz[:,2] += thickness
    back_xyz[:,2] -= thickness*.82
    interior = np.flatnonzero(inset>0)
    back_id = np.arange(len(sx))
    back_id[interior] = len(sx)+np.arange(len(interior))
    vertices = np.concatenate((front_xyz,back_xyz[interior]))
    faces = np.concatenate((front,back_id[front[:,::-1]]))
    uv = np.column_stack(((ink_x+.5)/atlas.size[0],1-(ink_y+.5)/atlas.size[1]))
    uv = np.concatenate((uv,uv[interior]))
    name = ("Bare arm" if bare else "Hand from cuff")+" | "+side
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices.tolist(),[],faces.tolist())
    data.update()
    data.uv_layers.new().data.foreach_set("uv",uv[faces].astype("f").ravel())
    data.polygons.foreach_set("use_smooth",np.ones(len(faces),dtype=bool))
    obj = bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.matrix_world = scene.camera.matrix_world.copy()
    data.materials.append(mat)
    rounding = obj.modifiers.new("Rolled skin contour","SUBSURF")
    rounding.levels = rounding.render_levels = 1
    return obj


def make_hands(scene):
    atlas,mat = hand_material()
    channels = np.empty(atlas.size[0]*atlas.size[1]*4,dtype="f")
    atlas.pixels.foreach_get(channels)
    alpha = channels.reshape(atlas.size[1],atlas.size[0],4)[::-1,:,3]
    for side in LANDMARKS:
        arm_shell(scene,side,atlas,alpha,mat,bare=False)
        arm = arm_shell(scene,side,atlas,alpha,mat,bare=True)
        arm.hide_render = arm.hide_viewport = True
