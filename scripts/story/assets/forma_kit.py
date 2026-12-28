"""Write forma source for story characters and props.

forma (~/tools/forma) has no multi-statement functions, so characters are generated here as
text: each function returns forma lines that define ONE named part, built at the origin facing
-Y, then rotated (degrees about Z) and moved to (x, y). Import with `from forma_kit import *`.
"""
import itertools

_n = itertools.count()
SKIN = (0.80, 0.60, 0.46)
HAIR = (0.30, 0.19, 0.10)


def _t():
    return f"_t{next(_n)}"


def _m(name, c, rough=0.7, emissive=None):
    e = f", emissive=({emissive[0]},{emissive[1]},{emissive[2]})" if emissive else ""
    return f'mat("{name}", color=({c[0]},{c[1]},{c[2]}), roughness={rough}{e})'


def _place(name, temps, rot=0, at=(0, 0, 0)):
    body = " | ".join([temps[0]] + [f"add({t})" for t in temps[1:]])
    return f"{name} = {body} | rot(0,0,{rot}) | move({at[0]},{at[1]},{at[2] if len(at) > 2 else 0})"


ARMS = {  # right-arm bezier points and hand position; the left arm mirrors x
    "forward": ([(0.24, 0, 1.38), (0.29, -0.15, 1.18), (0.26, -0.35, 1.23)], (0.26, -0.40, 1.23)),
    "down": ([(0.25, 0, 1.38), (0.31, 0, 1.10), (0.30, -0.03, 0.86)], (0.30, -0.04, 0.80)),
    "out": ([(0.22, 0, 1.40), (0.50, 0, 1.43), (0.86, 0, 1.46)], (0.92, 0, 1.46)),
    "carry": ([(0.22, 0, 1.38), (0.40, 0.02, 1.47), (0.55, 0.05, 1.50)], (0.58, 0.05, 1.50)),
    "offer": ([(0.24, 0, 1.38), (0.33, -0.12, 1.15), (0.36, -0.42, 1.12)], (0.37, -0.47, 1.12)),
}


def _arms(pose_r, pose_l, sleeve, r, out):
    for pose, s in ((pose_r, 1), (pose_l, -1)):
        pts, hand = ARMS[pose]
        a, h = _t(), _t()
        p = ", ".join(f"({s * x},{y},{z})" for x, y, z in pts)
        out.append(f"{a} = tube(bezier([{p}]), r={r}) | {sleeve}")
        out.append(f"{h} = sphere(0.045) | scale(1,1.3,0.8) | move({s * hand[0]},{hand[1]},{hand[2]}) | {_m('skin', SKIN, 0.5)}")
        yield a
        yield h


def _head(hair, out, skin=SKIN, hair_c=HAIR):
    """Neck, head, eyes and hair. hair: long (with beard) | short | bald | hood."""
    parts = []
    for line, t in [
        ("cyl(0.055, 0.12) | move(0,0,1.52)", "neck"),
        ("sphere(0.105) | subsurf(levels=1) | scale(0.92,1,1.15) | move(0,0,1.68)", "head"),
        ("cone(0.018,0.0,0.045,axis=y) | rot(0,0,180) | move(0,-0.1,1.67)", "nose"),
    ]:
        n = _t()
        out.append(f"{n} = {line} | {_m('skin' if skin == SKIN else 'clay', skin, 0.5)}")
        parts.append(n)
    for x in (-0.038, 0.038):
        n = _t()
        out.append(f"{n} = sphere(0.012) | move({x},-0.093,1.705) | {_m('eye', (0.05, 0.04, 0.03), 0.3)}")
        parts.append(n)
    hm = _m("hair", hair_c, 0.9)
    lines = []
    if hair in ("long", "short"):
        lines.append("sphere(0.118) | subsurf(levels=1) | scale(0.98,1.0,1.06) | move(0,0.03,1.72) | cut(box(0.4,0.2,0.4), at=(0,-0.15,1.56))")
    if hair == "long":
        lines.append("sphere(0.11) | scale(1.05,0.5,1.6) | move(0,0.06,1.56)")
        lines.append("sphere(0.092) | scale(1.12,0.72,0.95) | move(0,-0.035,1.6)")  # full beard, jaw to ears
    if hair == "hood":
        lines.append("sphere(0.16) | scale(1,1.05,1.15) | move(0,0.02,1.7) | cut(box(0.24,0.2,0.3), at=(0,-0.14,1.66))")
    for line in lines:
        n = _t()
        out.append(f"{n} = {line} | {hm}")
        parts.append(n)
    return parts


def robed(name, at, rot, robe=(0.95, 0.93, 0.88), sash=(0.25, 0.15, 0.08), hair="long",
          arms=("forward", "forward"), extra=(), mat_tag="white", skin=SKIN):
    """A robed figure: God/Jesus (white, long hair), Adam (beige, short), death (dark, hood)."""
    out = []
    rm = _m(f"robe_{mat_tag}", robe, 0.85)
    r, s = _t(), _t()
    out.append(f"{r} = revolve([(0,0),(0.36,0),(0.33,0.25),(0.27,0.7),(0.22,1.0),(0.2,1.2),(0.23,1.38),(0.21,1.45),(0.08,1.52),(0,1.52)], segs=48) | smooth(40) | {rm}")
    out.append(f"{s} = torus(0.228, 0.03) | move(0,0,1.0) | {_m(f'sash_{mat_tag}', sash, 0.8)}")
    parts = [r, s] + _head(hair, out, skin=skin) + list(_arms(arms[0], arms[1], rm, 0.065, out))
    for line in extra:  # extra forma expressions in the figure's local space
        n = _t()
        out.append(f"{n} = {line}")
        parts.append(n)
    out.append(_place(name, parts, rot, at))
    return out


def bare(name, at, rot, skin=SKIN, wrap=(0.42, 0.27, 0.16), hair="bald", arms=("down", "down"), mat_tag="clay"):
    """A bare-chested figure with a wrap: the clay Adam, or a crucified man (arms out)."""
    out = []
    sm = _m(mat_tag, skin, 0.9)
    legs, torso, w = _t(), _t(), _t()
    out.append(f"{legs} = revolve([(0,0),(0.17,0),(0.16,0.5),(0.19,0.9),(0,0.9)], segs=32) | {sm if mat_tag != 'clay' else _m('wrap_' + mat_tag, wrap, 0.9)}")
    out.append(f"{torso} = revolve([(0,0.88),(0.2,0.88),(0.19,1.05),(0.23,1.3),(0.25,1.4),(0.1,1.5),(0,1.5)], segs=40) | smooth(40) | {sm}")
    out.append(f"{w} = revolve([(0,0.72),(0.21,0.72),(0.215,0.98),(0,0.98)], segs=32) | {_m('wrap_' + mat_tag, wrap, 0.9)}")
    parts = [legs, torso, w] + _head(hair, out, skin=skin) + list(_arms(arms[0], arms[1], sm, 0.05, out))
    out.append(_place(name, parts, rot, at))
    return out


def modern(name, at, rot, jacket=(0.22, 0.23, 0.26), shirt=(0.62, 0.16, 0.12), jeans=(0.16, 0.22, 0.38), arms=("down", "down")):
    out = []
    jm = _m("jacket", jacket, 0.8)
    parts = []
    for x in (-0.1, 0.1):
        l, sh = _t(), _t()
        out.append(f"{l} = cyl(0.075, 0.86) | move({x},0,0.47) | {_m('jeans', jeans, 0.8)}")
        out.append(f"{sh} = box(0.11,0.24,0.07) | bevel(all,0.02) | move({x},-0.04,0.035) | {_m('shoe', (0.1, 0.09, 0.08), 0.6)}")
        parts += [l, sh]
    t, s = _t(), _t()
    out.append(f"{t} = revolve([(0,0.85),(0.2,0.85),(0.2,1.05),(0.23,1.3),(0.25,1.4),(0.1,1.5),(0,1.5)], segs=40) | smooth(40) | {jm}")
    out.append(f"{s} = box(0.12,0.03,0.42) | move(0,-0.2,1.22) | {_m('shirt', shirt, 0.7)}")
    parts += [t, s] + _head("short", out) + list(_arms(arms[0], arms[1], jm, 0.06, out))
    out.append(_place(name, parts, rot, at))
    return out


def lamb(name, at, rot):
    out = []
    wool = _m("wool", (0.95, 0.94, 0.9), 1.0)
    parts = []
    for line in [
        f"sphere(0.3) | subsurf(levels=1) | scale(1,1.45,0.82) | move(0,0,0.52) | {wool}",
        f"sphere(0.14) | move(0.14,-0.2,0.66) | {wool}", f"sphere(0.14) | move(-0.14,-0.2,0.66) | {wool}",
        f"sphere(0.15) | move(0.12,0.22,0.64) | {wool}", f"sphere(0.15) | move(-0.12,0.22,0.64) | {wool}",
        f"sphere(0.13) | move(0,0.02,0.76) | {wool}",
        f"sphere(0.11) | scale(0.85,1.25,0.95) | move(0,-0.5,0.74) | {_m('lambface', (0.82, 0.74, 0.62), 0.8)}",
        f"sphere(0.045) | scale(1.6,0.5,0.7) | move(0.11,-0.45,0.8) | {_m('lambface', (0.82, 0.74, 0.62), 0.8)}",
        f"sphere(0.045) | scale(1.6,0.5,0.7) | move(-0.11,-0.45,0.8) | {_m('lambface', (0.82, 0.74, 0.62), 0.8)}",
        f"sphere(0.016) | move(0.05,-0.6,0.77) | {_m('eye', (0.05, 0.04, 0.03), 0.3)}",
        f"sphere(0.016) | move(-0.05,-0.6,0.77) | {_m('eye', (0.05, 0.04, 0.03), 0.3)}",
    ] + [f"cyl(0.035, 0.36) | move({x},{y},0.18) | {_m('hoof', (0.25, 0.2, 0.16), 0.8)}" for x in (-0.13, 0.13) for y in (-0.22, 0.24)]:
        n = _t()
        out.append(f"{n} = {line}")
        parts.append(n)
    out.append(_place(name, parts, rot, at))
    return out


def solid(name, lines, rot=0, at=(0, 0, 0)):
    """A prop from a list of forma expressions (each with its own mat), merged into one part."""
    out, parts = [], []
    for line in lines:
        n = _t()
        out.append(f"{n} = {line}")
        parts.append(n)
    out.append(_place(name, parts, rot, at))
    return out


WOOD = _m("wood", (0.40, 0.26, 0.14), 0.85)
STONE = _m("stone", (0.62, 0.60, 0.56), 0.9)
DARKSTONE = _m("darkstone", (0.42, 0.40, 0.37), 0.95)
BRASS = _m("brass", (0.80, 0.62, 0.25), 0.35)
FRUIT = _m("fruit", (0.98, 0.82, 0.12), 0.4)
FIRE = _m("fire", (1.0, 0.45, 0.08), 0.5, emissive=(6.0, 2.2, 0.3))
FIRE2 = _m("fire2", (1.0, 0.85, 0.3), 0.5, emissive=(8.0, 5.0, 1.2))
GLOW = _m("glowstone", (1.0, 0.95, 0.8), 0.5, emissive=(3.0, 2.7, 2.0))


def cross(name, at, rot=0, h=3.2):
    return solid(name, [f"box(0.18,0.16,{h}) | move(0,0.05,{h / 2}) | {WOOD}",
                        f"box(1.9,0.15,0.17) | move(0,0.05,{h - 0.65}) | {WOOD}"], rot, at)


def tablets(name, at, rot=0):
    lines = []
    for x in (-0.3, 0.3):
        prof = "[(-0.25,0),(0.25,0),(0.25,0.55),(0.2,0.68),(0.1,0.75),(0,0.77),(-0.1,0.75),(-0.2,0.68),(-0.25,0.55)]"
        lines.append(f"extrude2d({prof}, 0, 0.09) | rot(90,0,0) | move({x},0.05,0) | {STONE}")
        for k in range(4):
            lines.append(f"box(0.28,0.02,0.035) | move({x},-0.045,{0.18 + k * 0.12}) | {DARKSTONE}")
    return solid(name, lines, rot, at)


def scales(name, at, rot=0):
    lines = [f"cyl(0.09,0.03) | move(0,0,0.015) | {BRASS}", f"cyl(0.015,0.55) | move(0,0,0.3) | {BRASS}",
             f"box(0.62,0.025,0.025) | move(0,0,0.56) | {BRASS}"]
    for x in (-0.3, 0.3):
        lines += [f"cyl(0.004,0.22) | move({x},0,0.45) | {BRASS}", f"cyl(0.1,0.015) | move({x},0,0.34) | {BRASS}"]
    return solid(name, lines, rot, at)


def gavel(name, at, rot=0):
    return solid(name, [f"cyl(0.045,0.16,axis=x) | move(0,0,0.045) | {WOOD}",
                        f"cyl(0.014,0.3,axis=y) | move(0,-0.15,0.045) | {WOOD}",
                        f"cyl(0.08,0.02) | move(0.25,-0.05,0.01) | {WOOD}"], rot, at)


def judge_bench(name, at, rot=0):
    return solid(name, [f"box(2.6,0.8,1.15) | bevel(vertical,0.03) | move(0,0,0.575) | {WOOD}",
                        f"box(2.75,0.95,0.08) | move(0,0,1.19) | {WOOD}",
                        f"box(2.4,0.04,0.8) | move(0,-0.42,0.6) | {_m('woodpanel', (0.32, 0.2, 0.1), 0.8)}"], rot, at)


def altar(name, at, rot=0):
    lines = []
    rows = [(1.3, 0.9, 0.3), (1.2, 0.85, 0.3), (1.1, 0.8, 0.28)]
    z = 0
    for k, (w, d, h) in enumerate(rows):
        lines.append(f"box({w},{d},{h}) | bevel(all,0.05) | rot(0,0,{(-1) ** k * 4}) | move(0,0,{z + h / 2}) | {STONE if k % 2 else DARKSTONE}")
        z += h
    for k, (x, y) in enumerate([(-0.25, 0.1), (0.2, -0.1), (0.0, 0.15), (0.3, 0.2), (-0.1, -0.15)]):
        lines.append(f"box(0.6,0.09,0.09) | rot(0,0,{k * 37}) | move({x * 0.6},{y * 0.6},{z + 0.05}) | {WOOD}")
    for k, (x, y, h, r) in enumerate([(0, 0, 0.75, 0.22), (0.18, 0.1, 0.5, 0.14), (-0.17, -0.05, 0.55, 0.15), (0.05, -0.15, 0.45, 0.12), (-0.08, 0.16, 0.5, 0.13)]):
        lines.append(f"cone({r},0.0,{h}) | move({x},{y},{z + 0.1 + h / 2}) | {FIRE}")
        lines.append(f"cone({r * 0.55},0.0,{h * 0.6}) | move({x},{y - 0.03},{z + 0.1 + h * 0.3}) | {FIRE2}")
    return solid(name, lines, rot, at)


def gate(name, at, rot=0):
    lines = []
    for x in (-1.35, 1.35):
        lines += [f"box(0.55,0.55,3.3) | bevel(vertical,0.04) | move({x},0,1.65) | {STONE}",
                  f"box(0.75,0.75,0.3) | move({x},0,0.15) | {DARKSTONE}",
                  f"box(0.75,0.75,0.25) | move({x},0,3.42) | {DARKSTONE}",
                  f"sphere(0.22) | move({x},0,3.8) | {STONE}"]
    lines.append(f"box(3.5,0.65,0.45) | bevel(all,0.04) | move(0,0,3.78) | {STONE}")
    lines.append(f"extrude2d([(-1.2,0),(1.2,0),(0,0.55)], 0, 0.5) | rot(90,0,0) | move(0,0.25,4.0) | {DARKSTONE}")
    return solid(name, lines, rot, at)


def tomb_stone(name, at, rot=0):
    return solid(name, [f"cyl(1.05,0.32,axis=y) | move(0,0,1.05) | {DARKSTONE}"], rot, at)


def church(name, at, rot=0):
    white = _m("plaster", (0.93, 0.91, 0.86), 0.85)
    roof = _m("roof", (0.38, 0.22, 0.17), 0.8)
    glass = _m("glass", (0.15, 0.25, 0.45), 0.2)
    lines = [f"box(5,8,4) | move(0,4.5,2) | {white}",
             f"extrude2d([(-2.9,0),(2.9,0),(0,2.4)], 0, 8.4) | rot(90,0,0) | move(0,8.7,4) | {roof}",
             f"box(2,2,7.5) | move(0,0.4,3.75) | {white}",
             f"box(2.2,2.2,0.3) | move(0,0.4,7.6) | {roof}",
             f"cone(1.35,0.0,3.4) | move(0,0.4,9.45) | {roof}",
             f"box(0.16,0.16,1.4) | move(0,0.4,11.8) | {BRASS}",
             f"box(0.8,0.16,0.16) | move(0,0.4,12.1) | {BRASS}",
             f"box(1.0,0.1,2.0) | move(0,-0.62,1.0) | {WOOD}",
             f"box(0.7,0.1,1.2) | move(0,-0.62,4.6) | {glass}"]
    for y in (2.5, 4.5, 6.5):
        for x in (-2.52, 2.52):
            lines.append(f"box(0.1,0.7,1.5) | move({x},{y},2.3) | {glass}")
    return solid(name, lines, rot, at)


def workbench(name, at, rot=0):
    lines = [f"box(1.6,0.6,0.08) | move(0,0,0.85) | {WOOD}"]
    lines += [f"box(0.08,0.08,0.85) | move({x},{y},0.425) | {WOOD}" for x in (-0.7, 0.7) for y in (-0.24, 0.24)]
    lines += [f"box(1.0,0.2,0.05) | rot(0,0,8) | move(0.1,0,0.915) | {_m('plank', (0.7, 0.55, 0.36), 0.8)}",
              f"box(0.25,0.06,0.06) | move(-0.45,0.1,0.92) | {WOOD}"]
    return solid(name, lines, rot, at)


def fruit_tree(name, at, rot=0):
    bark = _m("bark", (0.36, 0.25, 0.16), 0.9)
    leaf = _m("leaf", (0.2, 0.46, 0.13), 0.8)
    lines = [f"revolve([(0.0,0),(0.32,0),(0.22,0.4),(0.18,1.6),(0.14,2.4),(0.0,2.4)], segs=24) | {bark}",
             f"tube(bezier([(0,0,1.9),(0.5,0.1,2.4),(1.1,0.2,2.9)]), r=0.08) | {bark}",
             f"tube(bezier([(0,0,2.0),(-0.5,0.2,2.5),(-1.0,-0.1,3.0)]), r=0.08) | {bark}"]
    for (x, y, z), (sx, sy, sz) in [((0, 0, 3.3), (1.1, 1.1, 0.85)), ((1.0, 0.2, 3.0), (0.8, 0.8, 0.7)), ((-0.9, 0, 3.1), (0.8, 0.8, 0.7)),
                                    ((0.2, -0.8, 3.2), (0.75, 0.75, 0.7)), ((0.1, 0.8, 3.0), (0.8, 0.8, 0.7)), ((0.5, 0.4, 3.8), (0.7, 0.7, 0.6)), ((-0.4, -0.3, 3.8), (0.7, 0.7, 0.6))]:
        lines.append(f"sphere(1.0) | subsurf(levels=2) | scale({sx},{sy},{sz}) | move({x},{y},{z}) | {leaf}")
    for x, y, z in [(0.3, -1.5, 2.9), (-0.6, -1.25, 2.8), (1.25, -0.95, 2.75), (-1.45, -0.6, 2.85), (-0.1, -1.45, 3.45), (0.85, -1.25, 3.35)]:
        lines.append(f"sphere(0.09) | scale(1,1,1.25) | move({x},{y},{z}) | {FRUIT}")
    return solid(name, lines, rot, at)
