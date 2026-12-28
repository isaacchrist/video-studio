#!/usr/bin/env python3
"""Render every shot of a story with Blender, one clip per shot.

Usage: scripts/story/render_shots.py <name> [--final] [--only s01,s03] [--scale 0.5] [--samples 8] [--rebuild]

Preview (default): 540x960, 8 samples, no motion blur (~2.5 s/frame on this laptop).
--final: 1080x1920, 24 samples, motion blur (~10 s/frame). Overrides: story.json "render", then flags.

Needs public/story/<name>/timeline.json (from vo.py). Writes public/story/<name>/shots/<id>.mp4
and <id>.track.json (screen positions of overlay points pinned to the 3D world).

Scenes: for scene "garden",
  - scripts/story/assets/garden.forma (optional) is built by forma into public/story/_assets/garden.glb
  - scripts/story/scenes/garden.py builds public/story/_scenes/garden.blend (rebuilt when a source is newer)
  - with no builder script, a hand-made public/story/_scenes/garden.blend is used as is
    (that is where scenes designed live through the Blender MCP get saved).
"""
import argparse, json, shutil, subprocess, sys, time
sys.stdout.reconfigure(line_buffering=True)  # progress lines show up live in logs
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
VISUAL_KEYS = ("camera", "scene", "hide", "overlays", "keyword", "motion", "step", "beats", "clip", "span")
FORMA = Path.home() / "tools/forma/forma"
BLENDER = shutil.which("blender") or "/usr/local/bin/blender"


def newer(src: Path, dst: Path) -> bool:
    return src.exists() and (not dst.exists() or src.stat().st_mtime > dst.stat().st_mtime)


def ensure_scene(scene: str, rebuild: bool) -> Path:
    blend = ROOT / "public/story/_scenes" / f"{scene}.blend"
    builder = HERE / "scenes" / f"{scene}.py"
    forma_src = HERE / "assets" / f"{scene}.forma"
    glb = ROOT / "public/story/_assets" / f"{scene}.glb"
    if forma_src.exists() and (rebuild or newer(forma_src, glb)):
        glb.parent.mkdir(parents=True, exist_ok=True)
        print(f"forma: {forma_src.name} -> {glb.name}")
        subprocess.run([str(FORMA), "eval", "--scene", "--no-strict", "--out", str(glb), str(forma_src)], check=True, stdout=subprocess.DEVNULL)
    if builder.exists():
        stale = rebuild or not blend.exists() or any(newer(p, blend) for p in (builder, HERE / "scenes/setkit.py", HERE / "scenes/setbits.py", HERE / "scenes/setbase.py", HERE / "scenes/humankit.py", HERE / "scenes/posekit.py", glb))
        if stale:
            blend.parent.mkdir(parents=True, exist_ok=True)
            print(f"blender: building scene {scene}")
            p = subprocess.run([BLENDER, "-b", "-P", str(builder), "--", str(blend), str(glb)],
                               capture_output=True, text=True)
            if "SCENE SAVED" not in p.stdout:
                sys.exit(f"scene build failed:\n{(p.stdout + p.stderr)[-2500:]}")
    elif not blend.exists():
        sys.exit(f"no builder scenes/{scene}.py and no {blend}")
    return blend


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name")
    ap.add_argument("--only", default="")
    ap.add_argument("--scale", type=float)
    ap.add_argument("--samples", type=int)
    ap.add_argument("--step", type=int, help="render every Nth frame and hold it (2 = 15 fps of drawing, played at 30)")
    ap.add_argument("--rebuild", action="store_true")
    ap.add_argument("--final", action="store_true")
    ap.add_argument("--stills", action="store_true", help="first+last frame of each shot -> stills.jpg contact sheet")
    ap.add_argument("--beats", action="store_true", help="one still per beat (shots/<id>_b<k>.png) for shots with beats and no clip; Remotion animates them")
    a = ap.parse_args()

    story_dir = ROOT / "public/story" / a.name
    tl_path = story_dir / "timeline.json"
    if not tl_path.exists():
        sys.exit(f"missing {tl_path}: run scripts/story/vo.py {a.name} first")
    tl = json.loads(tl_path.read_text())
    story = json.loads((ROOT / "src/story" / a.name / "story.json").read_text())
    # Visual keys come fresh from story.json (camera/scene/hide edits need no new voice take)
    by_id = {s["id"]: s for s in story["shots"]}
    for s in tl["shots"]:
        for k in VISUAL_KEYS:
            if k in by_id.get(s["id"], {}):
                s[k] = by_id[s["id"]][k]
            else:
                s.pop(k, None)
    (story_dir / "timeline.json").write_text(json.dumps(tl))  # Remotion reads overlays/keywords from here
    tl_path = story_dir / "timeline.render.json"
    tl_path.write_text(json.dumps(tl))
    # 540p (scaled up to 1080x1920) and 15 drawn frames per second: the user judged this good enough
    cfg = {"scale": 0.5, "samples": 8, "step": 2, "motion_blur": False}
    if a.final:
        cfg.update({"scale": 0.5, "samples": 12, "step": 2, "motion_blur": False})
    cfg.update(story.get("render_final" if a.final else "render", {}))
    scale = a.scale or cfg["scale"]
    samples = a.samples or cfg["samples"]
    blur = "1" if cfg["motion_blur"] else "0"
    step = a.step or cfg["step"]
    only = set(filter(None, a.only.split(",")))
    shots = [s for s in tl["shots"] if not only or s["id"] in only]
    if a.beats:
        shots = [s for s in shots if s.get("beats") and not s.get("clip")]
    out = story_dir / "shots"
    out.mkdir(parents=True, exist_ok=True)

    by_scene = {}
    for s in shots:
        by_scene.setdefault(s["scene"], []).append(s["id"])
    for scene, ids in by_scene.items():
        for sid in ids:  # a frame cut off mid-render leaves an empty placeholder: drop it so it is redrawn
            for f in (out / sid).glob("f_*.png"):
                if f.stat().st_size == 0:
                    f.unlink()
        blend = ensure_scene(scene, a.rebuild)
        t0 = time.time()
        frames = sum(s["frames"] for s in shots if s["id"] in ids)
        drawn = sum(-(-s["frames"] // int(s.get("step") or step)) for s in shots if s["id"] in ids)

        print(f"blender: {scene} shots {','.join(ids)} ({frames} frames, every {step}, at {int(1080 * scale)}x{int(1920 * scale)}, {samples} samples)")
        p = subprocess.run([BLENDER, "-b", str(blend), "-P", str(HERE / "render_worker.py"), "--",
                            str(tl_path), str(out), ",".join(ids), str(scale), str(samples), blur, "beats" if a.beats else "stills" if a.stills else "anim", str(step)],
                           capture_output=True, text=True)
        done = [l for l in p.stdout.splitlines() if l.startswith("SHOT DONE")]
        if a.beats:
            nb = sum(len(s["beats"]) for s in shots if s["id"] in ids)
            print(f"  {nb} beat stills in {time.time() - t0:.0f} s", flush=True)
            if len(done) != len(ids):
                sys.exit(f"render failed:\n{(p.stdout + p.stderr)[-2500:]}")
            continue
        if len(done) != len(ids):
            sys.exit(f"render failed:\n{(p.stdout + p.stderr)[-2500:]}")
        dt = time.time() - t0
        print(f"  rendered in {dt:.0f} s ({dt / max(2 * len(ids) if a.stills else drawn, 1):.2f} s per drawn frame)")
        if a.stills:
            continue
        for sid in ids:
            frames_dir = out / sid
            sh = next(s for s in shots if s["id"] == sid)
            n, stp = sh["frames"], int(sh.get("step") or step)
            if sh.get("span"):
                u0, u1 = sh["span"]
                n = round(u1 * (sh["frames"] - 1)) - round(u0 * (sh["frames"] - 1)) + 1
            # every step-th frame was drawn: play them at fps/step, repeat each to fill fps, hold the last to n frames
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", f"{tl['fps']}/{stp}", "-pattern_type", "glob",
                            "-i", str(frames_dir / "f_*.png"),
                            "-vf", f"fps={tl['fps']},tpad=stop_mode=clone:stop={stp},scale=1080:1920:flags=lanczos",
                            "-frames:v", str(n), "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", str(out / f"{sid}.mp4")], check=True)
            shutil.rmtree(frames_dir)
            print(f"  {sid}.mp4")
    if a.stills:
        stills_sheet(out, [s["id"] for s in shots])


def stills_sheet(out: Path, ids):
    """One labelled pair (first | last frame) per shot, tiled 4 pairs wide."""
    pairs = [i for i in ids if (out / f"{i}_a.png").exists()]
    inputs, chains = [], []
    for k, sid in enumerate(pairs):
        inputs += ["-i", str(out / f"{sid}_a.png"), "-i", str(out / f"{sid}_b.png")]
        chains.append(f"[{2 * k}]scale=200:-1[a{k}];[{2 * k + 1}]scale=200:-1[b{k}];[a{k}][b{k}]hstack,drawtext=text='{sid}':x=6:y=6:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[p{k}]")
    cols = 4
    rows = -(-len(pairs) // cols)
    tiles = "".join(f"[p{k}]" for k in range(len(pairs)))
    layout = "|".join(f"{(k % cols) * 400}_{(k // cols) * 356}" for k in range(len(pairs)))
    if len(pairs) == 1:  # xstack needs two or more inputs
        fc = ";".join(chains).rsplit("[p0]", 1)[0]
    else:
        fc = ";".join(chains) + f";{tiles}xstack=inputs={len(pairs)}:layout={layout}:fill=black"
    sheet = out / "stills.jpg"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *inputs, "-filter_complex", fc, "-frames:v", "1", str(sheet)], check=True)
    print(f"stills: {sheet}")


if __name__ == "__main__":
    main()
