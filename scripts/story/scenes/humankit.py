# Realistic people for story scenes, built with MPFB (MakeHuman for Blender, installed as a
# Blender extension) from its CC0 / CC-BY asset packs.
#   Packs live in ~/.local/share/story-assets/mpfb/*.zip and are loaded into MPFB's library once.
#   Run Blender WITHOUT --factory-startup: that switches extensions (MPFB) off.
#
#   rig = human("God", (x, y), rot_z_deg, CAST["god"])
#
# A spec is a dict (see CAST below): body shape (0..1 sliders), skin, hair + hair colour, beard,
# clothes with an optional recolour, and a pose (an MPFB BVH pose name) plus bone tweaks in degrees.
# People face -Y at rot 0, like the old forma figures, so existing cameras still fit.
import bpy, glob, json, math, os, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from posekit import aim, reach  # noqa: E402,F401

try:
    from bl_ext.user_default.mpfb.services import HumanService, AnimationService
except ImportError as e:  # pragma: no cover
    raise SystemExit("MPFB extension not available: run blender without --factory-startup") from e

MPFB_DATA = Path.home() / ".config/blender/5.2/extensions/.user/user_default/mpfb/data"

BASE = {
    "clothes": [], "color_adjustments": {}, "expressions": [], "makeup": [], "targets": [],
    "eyebrows": "eyebrow001.mhclo", "eyelashes": "eyelashes01.mhclo", "eyes": "high-poly.mhclo",
    "eyes_material_type": "MAKESKIN", "eyes_material_settings": {}, "teeth": "teeth_base.mhclo", "tongue": "",
    "proxy": "", "rig": "default", "skin_material_type": "ENHANCED_SSS", "skin_material_settings": {},
    "clothes_material_type": "MAKESKIN",
}

# Recolours: linear RGB the texture averages to, and lo = how dark its darkest folds get (fraction of tint).
WHITE_ROBE = {"tint": (0.86, 0.85, 0.82), "lo": 0.6}
CREAM_ROBE = {"tint": (0.70, 0.60, 0.45), "lo": 0.55}
LEATHER = {"tint": (0.22, 0.13, 0.07), "lo": 0.45}
CLAY = (0.48, 0.30, 0.20)

CAST = {
    # God: one figure throughout, as in the reference: 30s, long brown hair and beard, white robe, belt.
    # (Same look as "jesus"; the incarnation needs no costume change.)
    "god": {"body": {"gender": 1.0, "age": 0.5, "muscle": 0.55, "weight": 0.45, "height": 0.64, "proportions": 0.7},
            "race": {"african": 0.3, "asian": 0.1, "caucasian": 0.6}, "skin": "middleage_caucasian_male",
            "hair": "long01", "hair_tint": ((0.10, 0.06, 0.035), 0.35), "beard": "elvs_scruffy_beard1", "beard_tint": ((0.09, 0.055, 0.03), 0.4),
            "clothes": [("donitz_monk_robe", WHITE_ROBE), ("elvs_male_flip_flop_sandals1", LEATHER)], "pose": "standing02"},
    # Adam: young, short hair, long cream robe (the reference's look)
    "adam": {"body": {"gender": 1.0, "age": 0.42, "muscle": 0.62, "weight": 0.45, "height": 0.6, "proportions": 0.75},
             "race": {"african": 0.35, "asian": 0.1, "caucasian": 0.55}, "skin": "young_caucasian_male",
             "hair": "short04", "hair_tint": ((0.12, 0.07, 0.035), 0.4), "beard": None,
             "clothes": [("donitz_monk_robe", CREAM_ROBE), ("elvs_male_flip_flop_sandals1", LEATHER)], "pose": "standing01"},
    # Today's man: dark jacket over a shirt, jeans, shoes (the city scenes)
    "modern": {"body": {"gender": 1.0, "age": 0.45, "muscle": 0.6, "weight": 0.5, "height": 0.62, "proportions": 0.75},
               "race": {"african": 0.3, "asian": 0.1, "caucasian": 0.6}, "skin": "young_caucasian_male",
               "hair": "short02", "hair_tint": ((0.10, 0.07, 0.04), 0.4), "beard": "wdg_scruffy_beard", "beard_tint": ((0.09, 0.06, 0.035), 0.4),
               "clothes": [("male_casualsuit05", None), ("shoes02", None)], "pose": "standing01"},
    # Death / the accuser: tall, hooded, near-black robe
    "death": {"body": {"gender": 1.0, "age": 0.5, "muscle": 0.5, "weight": 0.4, "height": 0.8, "proportions": 0.6},
              "race": {"african": 0.3, "asian": 0.1, "caucasian": 0.6}, "skin": "middleage_caucasian_male",
              "hair": None, "beard": None, "clothes": [("donitz_monk_robe", {"tint": (0.03, 0.03, 0.04), "lo": 0.5}),
                          ("donitz_monk_robe_hood", {"tint": (0.03, 0.03, 0.04), "lo": 0.5})], "pose": "standing02"},
    # Townspeople: robes in earth colours (variants via tint)
    "villager": {"body": {"gender": 1.0, "age": 0.55, "muscle": 0.5, "weight": 0.55, "height": 0.55, "proportions": 0.7},
                 "race": {"african": 0.4, "asian": 0.1, "caucasian": 0.5}, "skin": "middleage_caucasian_male",
                 "hair": "short03", "hair_tint": ((0.06, 0.04, 0.03), 0.4), "beard": "wdg_scruffy_beard", "beard_tint": ((0.06, 0.04, 0.03), 0.4),
                 "clothes": [("donitz_monk_robe", {"tint": (0.45, 0.22, 0.12), "lo": 0.5}), ("elvs_male_flip_flop_sandals1", LEATHER)], "pose": "standing03"},
    # The man of clay, before life: Adam's body, no hair, terracotta clay all over
    "clayman": {"body": {"gender": 1.0, "age": 0.42, "muscle": 0.62, "weight": 0.45, "height": 0.6, "proportions": 0.75},
                "race": {"african": 0.35, "asian": 0.1, "caucasian": 0.55}, "skin": "young_caucasian_male",
                "hair": None, "beard": None, "clothes": [], "pose": "standing01", "clay": CLAY},
    # The man God shapes: Adam's body bare, standing in a mound of clay; starts as clay, turns to flesh
    "man": {"body": {"gender": 1.0, "age": 0.42, "muscle": 0.62, "weight": 0.45, "height": 0.6, "proportions": 0.75},
            "race": {"african": 0.35, "asian": 0.1, "caucasian": 0.55}, "skin": "young_caucasian_male",
            "hair": "short04", "hair_tint": ((0.05, 0.03, 0.02), 0.4), "beard": None, "clothes": [], "pose": "standing01",
            "clay_to_flesh": (0.30, 0.21, 0.15)},
    # Jesus: 30s, brown hair and beard, cream robe
    "jesus": {"body": {"gender": 1.0, "age": 0.5, "muscle": 0.55, "weight": 0.45, "height": 0.62, "proportions": 0.7},
              "race": {"african": 0.3, "asian": 0.1, "caucasian": 0.6}, "skin": "middleage_caucasian_male",
              "hair": "long01", "hair_tint": ((0.10, 0.06, 0.035), 0.35), "beard": "elvs_scruffy_beard1", "beard_tint": ((0.09, 0.055, 0.03), 0.4),
              "clothes": [("donitz_monk_robe", CREAM_ROBE), ("elvs_male_flip_flop_sandals1", LEATHER)], "pose": "standing02"},
}


def _mean_luma(img):
    import numpy as np
    px = np.empty(len(img.pixels), dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    px = px[px[:, 3] > 0.5] if (px[:, 3] > 0.5).any() else px
    return float((px[:, :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)).mean())


def _retint(obj, rgb, lo=0.55):
    """Recolour a textured cloth/hair: its brightness range is rescaled so the average lands near rgb and
    the darkest folds near lo*rgb. Weave, folds and strands stay; the original colour goes."""
    for slot in obj.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf is None:
            continue
        links = bsdf.inputs["Base Color"].links
        if not links:
            bsdf.inputs["Base Color"].default_value = (*rgb, 1)
            continue
        src = links[0].from_socket
        tex = links[0].from_node
        mean = _mean_luma(tex.image) if getattr(tex, "image", None) else 0.25
        bw = nt.nodes.new("ShaderNodeRGBToBW")
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.clamp = True
        mr.inputs["From Min"].default_value = 0.0
        mr.inputs["From Max"].default_value = max(mean * 1.6, 1e-3)
        mr.inputs["To Min"].default_value = lo
        mr.inputs["To Max"].default_value = 1.0
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs[7].default_value = (*rgb, 1)
        nt.links.new(src, bw.inputs["Color"])
        nt.links.new(bw.outputs["Val"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], mix.inputs[6])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])


def _clay(obj, rgb):
    m = bpy.data.materials.new(obj.name + ".clay")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.85
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 90.0
    noise.inputs["Detail"].default_value = 8.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (rgb[0] * 0.75, rgb[1] * 0.75, rgb[2] * 0.75, 1)
    ramp.color_ramp.elements[1].color = (rgb[0] * 1.15, rgb[1] * 1.1, rgb[2] * 1.05, 1)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    obj.data.materials.clear()
    obj.data.materials.append(m)


def _fleshy_attr(nt):
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_type, a.attribute_name = "VIEW_LAYER", "fleshy"  # view layer, then scene custom property
    return a


def clay_to_flesh(rig, rgb):
    """Every material on the person mixes from clay (scene["fleshy"] = 0) to its own look (1).
    Skin and eyes become clay; hair, brows and lashes fade in."""
    bpy.context.scene["fleshy"] = 1.0
    for o in rig.children:
        if o.type != "MESH":
            continue
        fade = any(k in o.name for k in ("short", "long", "eyebrow", "eyelash", "hair"))
        for slot in o.material_slots:
            m = slot.material
            if not m or not m.use_nodes:
                continue
            nt = m.node_tree
            out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
            if out is None or not out.inputs["Surface"].links:
                continue
            src = out.inputs["Surface"].links[0].from_socket
            mix = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(_fleshy_attr(nt).outputs["Fac"], mix.inputs[0])
            if fade:
                nt.links.new(nt.nodes.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
                if hasattr(m, "surface_render_method"):
                    m.surface_render_method = "DITHERED"
            else:
                b = nt.nodes.new("ShaderNodeBsdfPrincipled")
                b.inputs["Roughness"].default_value = 0.8
                noise = nt.nodes.new("ShaderNodeTexNoise")
                noise.inputs["Scale"].default_value = 60.0
                noise.inputs["Detail"].default_value = 10.0
                ramp = nt.nodes.new("ShaderNodeValToRGB")
                ramp.color_ramp.elements[0].color = (rgb[0] * 0.7, rgb[1] * 0.7, rgb[2] * 0.7, 1)
                ramp.color_ramp.elements[1].color = (rgb[0] * 1.15, rgb[1] * 1.12, rgb[2] * 1.1, 1)
                bump = nt.nodes.new("ShaderNodeBump")
                bump.inputs["Strength"].default_value = 0.35
                nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
                nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
                nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
                nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
                nt.links.new(b.outputs[0], mix.inputs[1])
            nt.links.new(src, mix.inputs[2])
            nt.links.new(mix.outputs[0], out.inputs["Surface"])


def _pose_file(name):
    hits = glob.glob(str(MPFB_DATA / "poses" / name / "*.bvh"))
    if not hits:
        raise SystemExit(f"no MPFB pose {name}: see {MPFB_DATA / 'poses'}")
    return hits[0]


# Arm poses by direction (person's frame). Upper arm = shoulder to elbow, lower arm = elbow to wrist.
ARMS = {
    "shape": {"upperarm01.L": (0.25, -0.75, -0.6), "lowerarm01.L": (-0.15, -0.95, -0.2),
              "upperarm01.R": (-0.25, -0.75, -0.6), "lowerarm01.R": (0.15, -0.95, -0.2)},
    "welcome": {"upperarm01.L": (0.55, -0.45, -0.7), "lowerarm01.L": (0.35, -0.9, 0.1),
                "upperarm01.R": (-0.55, -0.45, -0.7), "lowerarm01.R": (-0.35, -0.9, 0.1)},
    "reach_r": {"upperarm01.R": (-0.2, -0.85, -0.45), "lowerarm01.R": (-0.05, -0.97, -0.1)},
    "down": {"upperarm01.L": (0.12, 0.02, -1), "lowerarm01.L": (0.05, -0.15, -1),
             "upperarm01.R": (-0.12, 0.02, -1), "lowerarm01.R": (-0.05, -0.15, -1)},
}


def human(name, loc, rot_z, spec, bones=None):
    """Build one person. loc = (x, y) on the ground. bones = {bone: direction} aims (see aim, ARMS) on top of the pose."""
    info = json.loads(json.dumps(BASE))
    body = {"gender": 0.5, "age": 0.5, "muscle": 0.5, "weight": 0.5, "proportions": 0.5, "height": 0.5,
            "cupsize": 0.5, "firmness": 0.5, **spec["body"], "race": spec["race"]}
    clothes = [c for c, _ in spec.get("clothes", [])]
    if spec.get("beard"):
        clothes.insert(0, spec["beard"])
    info.update({"name": name, "phenotype": body, "skin_mhmat": spec["skin"] + ".mhmat",
                 "hair": (spec["hair"] + ".mhclo") if spec.get("hair") else "",
                 "clothes": [c + ".mhclo" for c in clothes]})
    if spec.get("clay"):
        info["eyebrows"] = info["eyelashes"] = ""
    HumanService.deserialize_from_dict(info, HumanService.get_default_deserialization_settings())
    rig = bpy.data.objects[name]
    parts = {o.name.split(".", 1)[1]: o for o in rig.children if "." in o.name}

    if spec.get("clay"):
        for key, o in parts.items():
            _clay(o, spec["clay"])
    else:
        if spec.get("hair") and spec.get("hair_tint"):
            _retint(parts[spec["hair"]], *spec["hair_tint"])
        if spec.get("beard") and spec.get("beard_tint"):
            _retint(parts[spec["beard"]], *spec["beard_tint"])
        for cname, tint in spec.get("clothes", []):
            if tint:
                _retint(parts[cname], tint["tint"], tint["lo"])

    if spec.get("clay_to_flesh"):
        clay_to_flesh(rig, spec["clay_to_flesh"])

    AnimationService.import_bvh_file_as_pose(rig, _pose_file(spec.get("pose", "standing01")))
    aim(rig, {**spec.get("aim", {}), **(bones or {})})
    rig.location = (loc[0], loc[1], 0.0)
    rig.rotation_euler = (0, 0, math.radians(rot_z))
    # Feet on the ground after posing: drop the lowest point of the body to z=0
    bpy.context.view_layer.update()
    body_obj = parts.get("body")
    if body_obj is not None:
        dg = bpy.context.evaluated_depsgraph_get()
        ev = body_obj.evaluated_get(dg)
        zmin = min((ev.matrix_world @ v.co).z for v in ev.to_mesh().vertices)
        ev.to_mesh_clear()
        rig.location.z -= zmin
    for o in rig.children:
        for m in o.modifiers:
            if m.type == "SUBSURF":
                m.levels, m.render_levels = 1, 2
    return rig
