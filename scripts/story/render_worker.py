# Runs inside Blender, on an opened scene .blend. Called by render_shots.py:
#   blender -b <scene.blend> -P render_worker.py -- <timeline.json> <shots_dir> <ids,comma> <scale> <samples> <motion_blur 0|1>
# For each shot: add a camera, animate it from -> to over the shot, render PNG frames, and
# record the screen position of every overlay point given in world coordinates.
# Shot "motion" (scenes/posekit.py) keyframes people and strings before the shot renders.
import bpy, json, math, sys
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

sys.path.insert(0, str(Path(__file__).resolve().parent / "scenes"))
from posekit import Motion  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
TIMELINE, OUTDIR, IDS, SCALE, SAMPLES = argv[0], Path(argv[1]), argv[2].split(","), float(argv[3]), int(argv[4])
MOTION_BLUR = argv[5] == "1"
STILLS = len(argv) > 6 and argv[6] == "stills"  # first + last frame only, for checking cameras
STEP = int(argv[7]) if len(argv) > 7 else 1      # draw every STEP-th frame (render_shots holds each one)
BEATS = len(argv) > 6 and argv[6] == "beats"   # one still per beat: shots/<id>_b<k>.png (Remotion animates them)
W, H = 1080, 1920
scene = bpy.context.scene
tl = json.loads(Path(TIMELINE).read_text())

r = scene.render
for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
    try:
        r.engine = eng
        break
    except TypeError:
        continue
r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, round(SCALE * 100)
r.fps = tl["fps"]
r.use_motion_blur = MOTION_BLUR
r.image_settings.file_format = "PNG"
r.use_overwrite, r.use_placeholder = False, True  # resume: frames already on disk (from a stopped run) are skipped
try:
    scene.eevee.taa_render_samples = SAMPLES
except AttributeError:
    pass
scene.frame_step = STEP


def fast_settings():
    """Cheaper settings that do not show at 720p on a phone: one subdivision on people, fewer shadow
    rays, half-resolution ray tracing."""
    for o in scene.objects:
        for m in getattr(o, "modifiers", []):
            if m.type == "SUBSURF":
                m.render_levels = min(m.render_levels, 1)
    e = scene.eevee
    for attr, val in (("shadow_ray_count", 1), ("shadow_step_count", 4), ("shadow_resolution_scale", 0.5)):
        if hasattr(e, attr):
            try:
                setattr(e, attr, val)
            except (TypeError, AttributeError):
                pass
    rto = getattr(e, "ray_tracing_options", None)
    if rto is not None and hasattr(rto, "resolution_scale"):
        try:
            rto.resolution_scale = "2"
        except TypeError:
            pass


fast_settings()


def world_points(shot):
    """[(key, Vector)] for every overlay point written as {"world": [x, y, z]}."""
    pts = []
    for i, ov in enumerate(shot.get("overlays", [])):
        for field in ("from", "to", "at_point"):
            v = ov.get(field)
            if isinstance(v, dict) and "world" in v:
                pts.append((f"o{i}.{field}", Vector(v["world"])))
        for j, v in enumerate(ov.get("points", [])):
            if isinstance(v, dict) and "world" in v:
                pts.append((f"o{i}.p{j}", Vector(v["world"])))
    return pts


BUILT_HIDDEN = {o.name for o in scene.objects if o.hide_render}  # cutters etc. the set builder hid for good


def apply_hide(names):
    """Hide people/props for this shot: a name hides the object and everything named '<name>.*' (MPFB parts)."""
    for o in scene.objects:
        o.hide_render = o.name in BUILT_HIDDEN or any(o.name == n or o.name.startswith(n + ".") for n in names)


for shot in tl["shots"]:
    if shot["id"] not in IDS:
        continue
    apply_hide(shot.get("hide", []))
    cam_spec = shot["camera"]
    n = shot["frames"]

    cam = bpy.data.cameras.new(f"cam_{shot['id']}")
    cam.lens = cam_spec.get("lens", 35)
    cam.dof.use_dof = cam_spec.get("dof", True)
    cam.dof.aperture_fstop = cam_spec.get("fstop", 2.8)
    co = bpy.data.objects.new(f"cam_{shot['id']}", cam)
    scene.collection.objects.link(co)
    target = bpy.data.objects.new(f"look_{shot['id']}", None)
    scene.collection.objects.link(target)
    t = co.constraints.new("TRACK_TO")
    t.target, t.track_axis, t.up_axis = target, "TRACK_NEGATIVE_Z", "UP_Y"
    cam.dof.focus_object = target
    scene.camera = co

    for frame, key in ((1, "from"), (n, "to")):
        co.location = cam_spec[key]["pos"]
        target.location = cam_spec[key]["look"]
        co.keyframe_insert("location", frame=frame)
        target.keyframe_insert("location", frame=frame)
    ease = cam_spec.get("ease", "ease")
    for ob in (co, target):
        ad = ob.animation_data
        action = ad.action if ad else None
        curves = []
        if action is not None:
            try:
                curves = list(action.fcurves)
            except AttributeError:  # Blender 5 layered actions
                for layer in action.layers:
                    for strip in layer.strips:
                        for bag in strip.channelbags:
                            curves += list(bag.fcurves)
        for fc in curves:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR" if ease == "linear" else "BEZIER"
                kp.easing = "AUTO"

    scene.frame_start, scene.frame_end = 1, n
    scene.frame_step = int(shot.get("step") or STEP)
    shot_dir = OUTDIR / shot["id"]
    shot_dir.mkdir(parents=True, exist_ok=True)
    r.filepath = str(shot_dir / "f_")

    motion = Motion(scene, shot.get("motion"))
    motion.bake(n, tl["fps"])

    # screen-space tracks for overlays pinned to world points (1080x1920 comp space)
    pts = world_points(shot)
    track = {k: [] for k, _ in pts}
    for frame in range(1, n + 1):
        scene.frame_set(frame)
        for k, p in pts:
            v = world_to_camera_view(scene, co, p)
            track[k].append([round(v.x * W, 1), round((1 - v.y) * H, 1)])
    (OUTDIR / f"{shot['id']}.track.json").write_text(json.dumps(track))

    if BEATS:
        for k, beat in enumerate(shot.get("beats") or []):
            # a beat: the action frozen at fraction u of the shot, seen from its own still camera
            frame = max(1, min(n, round(beat.get("u", 0.0) * (n - 1)) + 1))
            for ob in (co, target):
                ob.animation_data_clear()
            bc = beat.get("camera") or {"pos": cam_spec["to"]["pos"], "look": cam_spec["to"]["look"]}
            co.location, target.location = bc["pos"], bc["look"]
            cam.lens = bc.get("lens", cam_spec.get("lens", 35))
            apply_hide(shot.get("hide", []) + beat.get("hide", []))
            scene.frame_set(frame)
            r.filepath = str(OUTDIR / f"{shot['id']}_b{k}.png")
            bpy.ops.render.render(write_still=True)
            print("BEAT DONE", shot["id"], k, flush=True)
    elif STILLS:
        for frame, tag in ((1, "a"), (n, "b")):
            scene.frame_set(frame)
            r.filepath = str(OUTDIR / f"{shot['id']}_{tag}.png")
            bpy.ops.render.render(write_still=True)
    else:
        if shot.get("span"):  # only the action window; Remotion holds its first and last frames around it
            u0, u1 = shot["span"]
            scene.frame_start, scene.frame_end = round(u0 * (n - 1)) + 1, round(u1 * (n - 1)) + 1
        bpy.ops.render.render(animation=True)
    motion.clear()
    print("SHOT DONE", shot["id"], n, "frames")
