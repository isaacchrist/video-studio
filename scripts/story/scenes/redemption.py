# The "redemption" story world: eight sets 200 m apart along X, one sky, one sun.
#   blender -b --factory-startup -P scripts/story/scenes/redemption.py -- <out.blend> <redemption.glb>
# Cast and props come from forma (assets/redemption_assets.py). This file builds everything
# else: ground, grass, walls, buildings, sky, lights. Set origins must match the assets file.
import bpy, sys, math, random
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from setkit import (material, assign, sphere, limb, revolve, smooth, group, world_sky, sun, color_grade,  # noqa: E402
                    box, ground, scatter, rock, point_light, emit_material, soft_glow_material, checker_material)

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, GLB = argv[0], argv[1]
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
SETS = {"garden": 0, "court": 200, "desert": 400, "village": 600, "golgotha": 800, "church": 1000, "tomb": 1200, "city": 1400}

M = {
    "grass": material("grass", (0.13, 0.38, 0.06), 0.85),
    "blade": material("blade", (0.16, 0.48, 0.07), 0.6),
    "drygrass": material("drygrass", (0.42, 0.36, 0.18), 0.9),
    "dryblade": material("dryblade", (0.55, 0.46, 0.24), 0.8),
    "leaf": material("leaf", (0.12, 0.40, 0.08), 0.7),
    "bark": material("bark", (0.30, 0.20, 0.12), 0.9),
    "water": material("water", (0.12, 0.42, 0.62), 0.04),
    "petal_w": material("petal_w", (0.97, 0.96, 0.93), 0.5),
    "petal_p": material("petal_p", (0.95, 0.40, 0.68), 0.5),
    "hill": material("hill", (0.16, 0.36, 0.12), 0.9),
    "path": material("path", (0.55, 0.45, 0.32), 0.95),
    "sand": material("sand", (0.66, 0.48, 0.28), 0.95),
    "rock": material("rock", (0.55, 0.47, 0.38), 0.95),
    "sandstone": material("sandstone", (0.80, 0.68, 0.50), 0.9),
    "dirt": material("dirt", (0.50, 0.40, 0.28), 0.95),
    "marble": material("marble", (0.80, 0.77, 0.72), 0.35),
    "wood": material("wood", (0.40, 0.26, 0.14), 0.85),
    "asphalt": material("asphalt", (0.17, 0.17, 0.18), 0.8),
    "lane": material("lane", (0.95, 0.85, 0.3), 0.6),
    "concrete": material("concrete", (0.62, 0.61, 0.58), 0.9),
    "window": material("window", (0.20, 0.30, 0.42), 0.15),
    "doorway": emit_material("doorway_glow", (1.0, 0.85, 0.6), 2.5),
}
BUILDING_COLORS = [(0.62, 0.32, 0.24), (0.78, 0.72, 0.60), (0.50, 0.53, 0.58), (0.70, 0.55, 0.38), (0.36, 0.40, 0.48)]


def tree(loc, scale, leaf=M["leaf"]):
    parts = [smooth(assign(revolve(scene, "trunk", [(0.001, 0), (0.32, 0), (0.22, 0.4), (0.18, 1.6), (0.14, 2.4), (0.001, 2.4)], 12), M["bark"]), 1)]
    parts.append(limb(scene, "branch", [(0, 0, 1.9), (0.5, 0.1, 2.4), (1.1, 0.2, 2.9)], 0.08, M["bark"]))
    for c, s in [((0, 0, 3.3), (1.1, 1.1, 0.85)), ((1.0, 0.2, 3.0), (0.8, 0.8, 0.7)), ((-0.9, 0, 3.1), (0.8, 0.8, 0.7)), ((0.3, 0.4, 3.8), (0.7, 0.7, 0.6))]:
        o = sphere("leaves", 1.0, c, s, leaf)
        d = o.modifiers.new("lumpy", "DISPLACE")
        tex = bpy.data.textures.get("leafnoise") or bpy.data.textures.new("leafnoise", "CLOUDS")
        tex.noise_scale = 0.25
        d.texture, d.strength = tex, 0.18
        parts.append(o)
    root = group(scene, "Tree", parts, loc, random.uniform(0, 360))
    root.scale = (scale,) * 3


def grass_kit():
    """Hidden source objects for scattering."""
    bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.012, depth=0.16, location=(0, 0, -50))
    blade = assign(bpy.context.object, M["blade"])
    bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.014, depth=0.22, location=(0, 0, -50))
    dry = assign(bpy.context.object, M["dryblade"])
    fw = sphere("flower_w", 0.035, (0, 0, -50), (1, 1, 0.45), M["petal_w"])
    fp = sphere("flower_p", 0.035, (0, 0, -50), (1, 1, 0.45), M["petal_p"])
    return blade, dry, fw, fp


BLADE, DRY, FW, FP = grass_kit()


def hills(ox, mat=M["hill"]):
    for x, y, sx, sz in [(-12, 32, 14, 4), (9, 34, 16, 5), (0, 44, 22, 7)]:
        sphere("hill", 1, (ox + x, y, -1), (sx, 6, sz), mat)


# ── garden ───────────────────────────────────────────────────────────────
def garden(ox):
    g = ground("garden_ground", (36, 40), (ox, 8, 0), M["grass"], cuts=40)
    scatter(g, "grass", BLADE, 45000, 3)
    scatter(g, "fw", FW, 700, 4, 0.6)
    scatter(g, "fp", FP, 450, 5, 0.6)
    w = box("stream", (30, 1.1, 0.02), (ox, 4.0, 0.08), M["water"], rot_z=-6)
    w.location.x = ox + 6  # keep the stream right of the gate path
    path = box("gate_path", (1.4, 9, 0.03), (ox - 6, 2.0, 0.05), M["path"])
    for x, y, s in [(-4.5, 11, 1.1), (-9, 13, 1.3), (4.8, 10, 1.0), (8, 15, 1.4), (-1.5, 16, 1.2), (2.5, 18, 1.3), (-3.5, 7, 0.9), (-8.5, 8, 1.0)]:
        tree((ox + x, y, 0), s)
    hills(ox)
    halo = sphere("halo", 0.32, (ox - 0.95, 0.27, 1.72), mat=soft_glow_material("halo", strength=1.0))  # behind God's head, never around it
    halo.visible_shadow = False
    point_light("halo_light", (ox - 1.05, 0.55, 1.9), 15, radius=0.4)


# ── court: open-air hall of judgement ────────────────────────────────────
def court(ox):
    box("court_floor", (14, 14, 0.2), (ox, 2, -0.1), checker_material("court_checker", (0.92, 0.9, 0.86), (0.12, 0.12, 0.13), 10.0))
    ground("court_plaza", (60, 60), (ox, 10, -0.12), M["sandstone"], cuts=4, bumps=0)
    box("court_backwall", (14, 0.6, 6.5), (ox, 6.6, 3.25), M["marble"])
    box("court_cornice", (14.6, 1.0, 0.5), (ox, 6.4, 6.6), M["marble"])
    for x in [-6, -4.2, -2.4, 2.4, 4.2, 6]:
        for y in (5.6,):
            o = bpy.ops.mesh.primitive_cylinder_add(radius=0.32, depth=6.2, location=(ox + x, y, 3.1))
            assign(bpy.context.object, M["marble"])
    for side in (-1, 1):
        for y in [-2, 0, 2, 4]:
            bpy.ops.mesh.primitive_cylinder_add(radius=0.3, depth=5.2, location=(ox + side * 6.6, y, 2.6))
            assign(bpy.context.object, M["marble"])
        box("court_beam", (0.8, 8, 0.4), (ox + side * 6.6, 1, 5.3), M["marble"])
    box("court_dais", (4.2, 2.2, 0.22), (ox, 2.6, 0.11), M["marble"])
    for x in (-5.2, 5.2):
        box("court_bench_side", (1.6, 4.0, 0.5), (ox + x, 1.5, 0.25), M["wood"])
    point_light("court_fill", (ox, -1.5, 4.0), 400, radius=2.0)
    point_light("court_judge", (ox + 0.5, 1.6, 2.6), 120, radius=0.5)


# ── desert: altar ────────────────────────────────────────────────────────
def desert(ox):
    g = ground("desert_ground", (70, 70), (ox, 15, 0), M["sand"], cuts=50, bumps=0.6, noise_scale=6)
    scatter(g, "dry", DRY, 3000, 7)
    for k in range(26):
        x, y = random.uniform(-14, 14), random.uniform(-2, 30)
        if abs(x) < 2.5 and y < 4:
            continue
        s = random.uniform(0.2, 0.9)
        rock(f"desert_rock{k}", (ox + x, y, s * 0.3), (s * 1.3, s, s * 0.8), M["rock"], k)
    for x, y, sx, sz in [(-16, 40, 10, 6), (12, 45, 14, 8), (0, 60, 24, 10)]:
        o = box("mesa", (sx, 8, sz), (ox + x, y, sz / 2 - 0.5), M["sandstone"])
        d = o.modifiers.new("erode", "DISPLACE")
        tex = bpy.data.textures.new("mesa_n", "CLOUDS")
        tex.noise_scale = 2.0
        d.texture, d.strength = tex, 0.8
        sub = o.modifiers.new("sub", "SUBSURF")
        sub.levels = sub.render_levels = 3
        o.modifiers.move(1, 0)
    point_light("fire_light", (ox, 1.6, 1.4), 220, (1.0, 0.55, 0.2), 0.4)


# ── village: Nazareth road ───────────────────────────────────────────────
def village(ox):
    ground("village_ground", (60, 60), (ox, 15, 0), M["dirt"], cuts=30, bumps=0.08)
    box("village_road", (3.2, 40, 0.02), (ox + 1.0, 15, 0.03), M["path"])
    for k, (x, y, w, d, h) in enumerate([(-4.5, 3, 4, 4, 3.0), (-5, 9, 4.5, 5, 3.6), (-4.6, 16, 4, 4, 3.2), (5.5, 4, 4, 5, 3.4),
                                          (6, 11, 5, 4, 3.0), (5.2, 18, 4, 4, 3.8), (-3, -2.2, 3, 2.5, 2.6)]):
        box(f"house{k}", (w, d, h), (ox + x, y, h / 2), M["sandstone"], bevel=0.05)
        box(f"house{k}_roof", (w + 0.3, d + 0.3, 0.2), (ox + x, y, h + 0.1), M["wood"])
        face = 1 if x < 0 else -1
        box(f"house{k}_door", (0.05, 0.9, 1.9), (ox + x + face * (w / 2 + 0.02), y, 0.95), M["wood"])
    for x, y, s in [(-8, 22, 1.0), (9, 24, 1.2), (-2, 30, 1.1)]:
        tree((ox + x, y, 0), s, material("olive", (0.32, 0.40, 0.2), 0.8))
    point_light("sky_glow", (ox, 8.5, 8.0), 2500, (1.0, 0.95, 0.85), 1.0)


# ── golgotha ─────────────────────────────────────────────────────────────
def golgotha(ox):
    ground("golgotha_ground", (70, 70), (ox, 15, 0), M["drygrass"], cuts=30, bumps=0.3)
    hill = sphere("golgotha_hill", 1, (ox, 5, -0.4), (12, 8, 2.6), M["drygrass"])
    scatter(hill, "dry", DRY, 4000, 8)
    for k in range(12):
        x, y = random.uniform(-10, 10), random.uniform(-4, 1)
        s = random.uniform(0.2, 0.6)
        rock(f"gol_rock{k}", (ox + x, y, s * 0.3), (s * 1.3, s, s * 0.8), M["rock"], 100 + k)
    for x, y, sx in [(-10, 30, 7), (14, 32, 9)]:
        box("wall", (sx, 1.0, 4), (ox + x, y, 2), M["sandstone"])


# ── church ───────────────────────────────────────────────────────────────
def church(ox):
    g = ground("church_lawn", (40, 40), (ox, 10, 0), M["grass"], cuts=30, bumps=0.1)
    scatter(g, "grass", BLADE, 14000, 9)
    box("church_path", (1.6, 6, 0.03), (ox, 1.5, 0.05), M["path"])
    for x, y, s in [(-7, 6, 1.3), (7.5, 8, 1.4), (-9, 14, 1.2), (9, 15, 1.1)]:
        tree((ox + x, y, 0), s)
    hills(ox)


# ── tomb ─────────────────────────────────────────────────────────────────
def tomb(ox):
    g = ground("tomb_ground", (60, 60), (ox, 15, 0), M["drygrass"], cuts=30, bumps=0.15)
    scatter(g, "dry", DRY, 3000, 10)
    cliff = box("tomb_cliff", (16, 4, 6.5), (ox, 4.8, 3.0), M["rock"])
    d = cliff.modifiers.new("rough", "DISPLACE")
    tex = bpy.data.textures.new("cliff_n", "CLOUDS")
    tex.noise_scale = 1.2
    d.texture, d.strength = tex, 0.6
    sub = cliff.modifiers.new("sub", "SUBSURF")
    sub.levels = sub.render_levels = 4
    cliff.modifiers.move(1, 0)
    box("tomb_door", (1.5, 0.2, 2.1), (ox, 2.62, 1.05), M["doorway"])
    bpy.ops.mesh.primitive_cylinder_add(radius=0.75, depth=0.2, location=(ox, 2.62, 2.1), rotation=(math.pi / 2, 0, 0))
    assign(bpy.context.object, M["doorway"])
    point_light("tomb_glow", (ox, 2.3, 1.4), 300, (1.0, 0.88, 0.65), 0.6)
    for x, y, s in [(-6, -1, 0.9), (6.5, 0, 1.0)]:
        tree((ox + x, y, 0), s, material("olive", (0.32, 0.40, 0.2), 0.8))


# ── city street ──────────────────────────────────────────────────────────
def city(ox):
    box("city_road", (7, 60, 0.1), (ox, 20, -0.05), M["asphalt"])
    for y in range(-8, 48, 4):
        box("lane_dash", (0.15, 2.0, 0.01), (ox, y, 0.005), M["lane"])
    for side in (-1, 1):
        box("sidewalk", (3, 60, 0.3), (ox + side * 5, 20, 0.0), M["concrete"])
        y = -6
        k = 0
        while y < 46:
            w, h = random.uniform(5, 8), random.uniform(7, 18)
            col = material(f"bld{k % 5}", BUILDING_COLORS[k % 5], 0.85)
            bx = ox + side * 10.5
            box(f"bld{side}_{k}", (7, w - 0.2, h), (bx, y + w / 2, h / 2), col)
            fx = bx - side * 3.52
            for wz in range(1, int(h / 2.6)):
                for wy in range(int((w - 1) / 1.6)):
                    box("win", (0.06, 0.9, 1.3), (fx, y + 0.9 + wy * 1.6, wz * 2.6), M["window"])
            y += w
            k += 1
        for ty in range(0, 40, 9):
            tree((ox + side * 4.6, ty + 3, 0.15), 0.6)
    ground("city_far", (80, 80), (ox, 60, -0.1), M["concrete"], cuts=2, bumps=0)


for name, fn in [("garden", garden), ("court", court), ("desert", desert), ("village", village),
                 ("golgotha", golgotha), ("church", church), ("tomb", tomb), ("city", city)]:
    fn(SETS[name])
    print("built set", name)

before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=GLB)
for o in set(bpy.data.objects) - before:
    if o.type == "MESH":
        for p in o.data.polygons:
            p.use_smooth = True

world_sky(scene, strength=0.3, sun_elev=25, sun_rot=200)
sun(scene, energy=4.0, color=(1.0, 0.92, 0.8), rot=(55, 0, 200))
color_grade(scene)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SCENE SAVED", OUT)
