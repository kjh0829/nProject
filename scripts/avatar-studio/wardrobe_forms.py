"""Additional dress forms and exposed limbs, in the same rig as the studio study."""
import argparse
import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import render as rig
from wardrobe_shoulders import seat_short_sleeve
from wardrobe_hems import SKIRTS, pleated_skirt, tailored_shorts


def build_forms(output, library=None, only=None):
    scene = bpy.context.scene
    # Start with the camera, environment and finished cel materials.
    cotton = bpy.data.materials["Cream bodice knit"]
    originals = list(scene.objects)
    shorts = tailored_shorts(scene,cotton)
    for obj in originals:
        if obj.type in {"MESH", "CURVE"}:
            bpy.data.objects.remove(obj, do_unlink=True)
    skin = bpy.data.materials["Peach skin"]
    groups = {}

    def capture(name, builder):
        before = set(scene.objects)
        builder()
        groups[name] = set(scene.objects) - before

    def legs():
        for side in (-1, 1):
            before = set(scene.objects)
            x, y = rig.low_position(side)
            rows = []
            for z, depth, rx, ry in [(.34,.10,.10,.105),(.52,.11,.102,.10), *rig.DENIM]:
                t = max(0,min(1,(z-.85)/2.15))
                width = rig.interpolate([(.34,.90),(.58,.65),(.94,.69),(1.23,.85),
                                         (1.53,.86),(1.78,.72),(2.31,.81),(3.22,.80)],z)[0]
                rows.append((x*(1-t)+side*.217*t,depth+y*(1-t),z,rx*width,ry*width))
            rig.rings("Bare leg",rows,skin)
            rig.mark_region(before,"leg",side)

    def shirt(short):
        rows = [(x,y,z-.085 if z<3.32 else z,w,d) for x,y,z,w,d in rig.TORSO]
        bodice = rig.rings("Jersey bodice",rig.stitched_rows(rows),cotton,count=60,smooth=1,
                           cap=False,sculpt=rig.tailored_fold)
        bodice["studio_neck_segments"] = 60
        rig.paint_fabric_turn(bodice)
        if short:
            for side in (-1,1):
                before = set(scene.objects)
                # Fold the fabric back inside a real opening around the upper arm.
                rows = rig.sleeve_cap(side) + [(side*.643,.036,4.001,.161,.166),
                                                (side*.647,.036,3.995,.157,.162)]
                sleeve = rig.tube("Short sleeve",rows,cotton,open_end=True)
                sleeve["hem_segments"] = len(sleeve.data.vertices)//len(rows)
                rig.mark_region(before,"arm",side)
        else:
            rig.sleeves(cotton,cotton)

    capture("legs",legs)
    capture("tee",lambda:shirt(True))
    capture("pullover",lambda:shirt(False))
    # High-waisted overalls continue above the denim seat into the bib. The
    # lower ring nests inside the seat so its side seam cannot end in a ledge.
    rise = [(0,cy,z,w,d) for z,cy,w,d in [
        (3.08,.068,.419,.226),(3.17,.065,.419,.234),(3.25,.062,.409,.237),
        (3.33,.058,.394,.234),(3.41,.053,.376,.229),(3.47,.051,.363,.224)]]
    capture("overall-rise",lambda:rig.rings("Raised dungaree seat",rise,cotton,cap=False,smooth=1))
    for cut in SKIRTS:
        capture("skirt-"+cut,lambda:pleated_skirt(cut,cotton))
    # Shorts were cut from already posed trousers. Refit only the raw forms.
    scene.collection.objects.unlink(shorts)
    rig.fit_pose()
    rig.fit_reference_pose(scene)
    for sleeve in groups["tee"]:
        if "hem_segments" in sleeve:
            seat_short_sleeve(sleeve, scene)
    scene.collection.objects.link(shorts)
    groups["shorts"] = {shorts}
    if library:
        # The clothing photographer links these already fitted meshes into the native rig.
        for name, objects in groups.items():
            collection = bpy.data.collections.new("Wardrobe form | "+name)
            scene.collection.children.link(collection)
            for obj in objects:
                for owner in list(obj.users_collection):
                    owner.objects.unlink(obj)
                collection.objects.link(obj)
        bpy.ops.wm.save_as_mainfile(filepath=str(library.resolve()))
        return
    scene.render.use_border=False
    scene.eevee.taa_render_samples=10
    for name, visible in groups.items():
        if only and name not in only:
            continue
        for objects in groups.values():
            for obj in objects:
                obj.hide_render=obj not in visible
        scene.render.filepath=str((output/(name+".png")).resolve())
        bpy.ops.render.render(write_still=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    parser.add_argument("--library",type=Path)
    parser.add_argument("--only",action="append")
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    build_forms(args.output,args.library,args.only)
