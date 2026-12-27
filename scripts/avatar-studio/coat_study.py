"""Fit and photograph the night coat with both the knit and the tucked bib."""
from math import exp, sin, pi
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cloth_light
from wardrobe_native import setup_photographs
from wardrobe_collar import seat_neck, mask_neck_ink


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
            # Give the turned edge enough cloth to meet the lower lapel.
            v.x += unit*3.25*bump(346,348,14,21)
        if piece.name.startswith(('Pocket flap perimeter','Tailored pocket')) and x < 340:
            # Keep the flap clear of the last working button.
            v.x -= unit*11
            v.z += unit*2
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


def opening(coat, camera):
    """Return the two rolled front edges in the same camera as the lapels."""
    shell = next(o for o in coat if o.name.startswith('Tailored night coat'))
    view = camera.matrix_world.inverted() @ shell.matrix_world
    unit = camera.data.ortho_scale / 1060
    # The original pattern sweeps 64 vertices from the far to the near edge.
    if len(shell.data.vertices) % 64:
        raise ValueError('Expected the open 64-column night coat')
    edges = {}
    for near, column in [(True,63),(False,0)]:
        rows = []
        for i in range(column,len(shell.data.vertices),64):
            p = view @ shell.data.vertices[i].co
            rows.append((530-p.y/unit,p))
        edges[near] = sorted(rows, key=lambda r:r[0])

    def edge(near, y):
        rows = edges[near]
        for (lo,a),(hi,b) in zip(rows,rows[1:]):
            if lo <= y <= hi:
                return a.lerp(b, (y-lo)/(hi-lo))
        raise ValueError('Opening outside fitted coat')
    # The original seven-point binding cuts across the waist on the
    # inside of the bend. Lay it on the actual edge, one stitch per row.
    for near,name in ((True,'Bound coat opening'),(False,'Bound coat opening.001')):
        cord = bpy.data.objects[name]
        to_local = cord.matrix_world.inverted() @ camera.matrix_world
        seam = cord.data.splines[0].bezier_points
        start,stop = (365,629) if near else (362,621)
        levels = [start]+[y for y,_ in edges[near] if start+2<y<stop-2]+[stop]
        seam.add(len(levels)-len(seam))
        for stitch,y in zip(seam,levels):
            p = edge(near,y)
            p.x += (-1 if near else 1)*unit*1.05
            p.z += unit*1.75
            stitch.handle_left_type = stitch.handle_right_type = 'AUTO'
            stitch.co = to_local @ p
            stitch.radius = min(.94,.36+(y-start)/16,.35+(stop-y)/12)
    return edge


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
    edge = opening(coat,camera)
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
            # The lower roll used to end on the knit, leaving a wedge of
            # shirt between its point and the binding. Ease both edges onto
            # the actual front seam. The fold loses its loft as it narrows.
            y = 530-a.y/unit
            seat = min(1, max(0, (y-306)/45))
            seat *= seat*(3-2*seat)
            if seat:
                seam = edge(is_near,y)
                side = -1 if is_near else 1
                width = max(.45,(366 if is_near else 363)-y)
                width *= .39 if is_near else .30
            for k, vertex in enumerate(row):
                t = k/6
                p = view @ vertex.co
                p.x += (1-t)*dx + t*ex
                p.y += (1-t)*dy + t*ey
                # Lift the free edge clear of the shoulder and roll the fold.
                p.z += unit*(2 + turn*(5*t + 6*t*(1-t)))
                if seat:
                    landed = seam.copy()
                    landed.x += side*unit*(.45 + width*t)
                    landed.z += unit*(1.85 + turn*(2.5*sin(pi*t)+1.8*t))
                    p = p.lerp(landed,seat)
                # Keep the returning edge darker than the ridge of the fold.
                shade[vertex.index].value += turn*(.85*(1-t)**3 + .34*t**5)
                vertex.co = local @ p
            p = view @ row[-1].co
            p.z += .8*unit
            stitch.co = sew @ p
            stitch.radius = 1.15*min(1, .34+i/5, -j/3)


def set_fasteners(coat, camera):
    """Fit rigid hardware after fitting the cloth. Keep concentric settings."""
    shell = next(o for o in coat if o.name.startswith('Tailored night coat'))
    unit = camera.data.ortho_scale / 1060
    bpy.context.view_layer.update()
    # Sample the finished surface for the centre and pitch of each setting.
    def seat(x,y,cloth):
        local = cloth.matrix_world.inverted() @ camera.matrix_world
        view = local.inverted()
        ray = local.to_3x3() @ Vector((0,0,-1))
        start = Vector(((x-340)*unit,(530-y)*unit,0))
        hit, p, normal, _ = cloth.ray_cast(local @ start,ray)
        if not hit:
            raise ValueError(f'Fastening outside the coat at {x},{y}')
        return view @ p, (local.to_3x3().transposed() @ normal).normalized()

    settings = [(337,404),(335,458),(330,513),
                (403,408),(417,461),(418,514)]
    rings = [('Engraved brass button rim',6.25,1.05,1.12),
             ('Brass button inset',4.63, .85,2.03),
             ('Brass button center',2.46,.94,2.79)]
    def mount(index, x, y, cloth, layers):
        center, n = seat(x,y,cloth)
        if n.z < 0:
            n.negate()
        # A shank allows the face to sit a little flatter than the cloth.
        n = n.lerp(Vector((0,0,1)),.25).normalized()
        u = Vector((0,1,0)).cross(n).normalized()
        v = n.cross(u)
        for label,r,depth,offset in layers:
            obj = bpy.data.objects[label+(f'.{index:03d}' if index else '')]
            to_local = obj.matrix_world.inverted() @ camera.matrix_world
            # Normalise the deformed sphere in its own three principal axes.
            points = [a.co.copy() for a in obj.data.vertices]
            bounds = [(min(axis),max(axis)) for axis in zip(*points)]
            for vertex, point in zip(obj.data.vertices,points):
                a,b,c = Vector([2*(val-lo)/(hi-lo)-1 for val,(lo,hi) in
                                zip(point,bounds)]).normalized()
                vertex.co = to_local @ (center+unit*(r*(a*u+c*v)+(offset-b*depth)*n))
    for index,(x,y) in enumerate(settings):
        mount(index,x,y,shell,rings)
    sleeves = sorted((o for o in coat if o.name.startswith('Fitted sleeve')),key=lambda o:o.name)
    for i,(x,y) in enumerate([(195,484),(202,471),(452,461),(447,447)]):
        mount(i,x,y,sleeves[i//2],[('Working sleeve button',3.65,1.65,1.25)])
    flaps = sorted((o for o in coat if o.name.startswith('Tailored pocket flap')),key=lambda o:o.name)
    for i,(x,y) in enumerate([(297,514),(430,512)]):
        mount(i,x,y,flaps[i],[('Pocket flap fastening',3.35,1.5,1.4)])


def light_wool(piece, camera):
    # The master twill shader reads the per-vertex Drape shadow attribute.
    # Work after tailoring to include both the elbow and pocket offsets.
    arm = piece.name.startswith('Fitted sleeve with diagonal elbow folds')
    if not arm and not piece.name.startswith('Tailored night coat'):
        return
    mesh = piece.data
    shade = mesh.attributes.get('Drape shadow') or mesh.attributes.new('Drape shadow','FLOAT','POINT')
    transform = camera.matrix_world.inverted() @ piece.matrix_world
    unit = camera.data.ortho_scale / 1060
    for vertex, sample in zip(mesh.vertices, shade.data):
        p = transform @ vertex.co
        x, y = 340+p.x/unit, 530-p.y/unit
        sample.value = max(0, min(1, sample.value + cloth_light.coat(x, y, arm)))


def tailor_coat(coat, camera):
    bpy.context.view_layer.update()
    for piece in coat:
        fit(piece, camera)
        light_wool(piece, camera)
    fold_lapels(coat, camera)
    set_fasteners(coat, camera)


def photograph(prints, out):
    from wardrobe_photograph import with_bib
    scene = bpy.context.scene
    parts = setup_photographs()
    head = set(bpy.data.collections['Peach complexion and facial features'].objects) | {seat_neck(scene)}
    coat = set(bpy.data.collections['Night coat'].objects)
    for piece in parts:
        piece.hide_render = piece not in head | coat
        piece.is_holdout = piece in head
    tailor_coat(coat, scene.camera)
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
    render.border_min_y, render.border_max_y = 1-660/1060, 1-208/1060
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
