import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame } from "remotion";
import { At, CARD, COOL, FPS, Full, INK, MUTED, NAVY, ORANGE, PannedShot, SERIF, ScreenCard, Shell, SplitCard, Sticker, WHITE, CL, f, pill, ramp, type ThConfig } from "../talking-head/kit";
import { WORDS } from "./words";

/* Founder intro (5 Dec 2026): "What is Tezera / what it's about / what it's trying to achieve". */
const C: ThConfig = {
  src: "founder/talk.mp4",
  videoEnd: 63.9,
  endAt: 63.0,
  total: 66.2,
  words: WORDS,
  keyWords: ["unique", "piece.", "fit.", "fashion", "communities", "billion", "Africans", "workforce", "purpose", "pay,", "work,", "spirit", "aligned", "Tezera.", "Tezera,"],
  parts: [
    { from: 0, to: 36.5, label: "What is Tezera" },
    { from: 36.5, to: 63.0, label: "What Tezera is trying to achieve" },
  ],
  chapters: [
    { at: 0, dur: 3.2, n: "01", title: "The name", sub: "What is Tezera" },
    { at: 36.5, dur: 4.0, n: "02", title: "The mission", sub: "What Tezera is trying to achieve" },
  ],
  scenes: [
    { from: 5.4, to: 16.0, mode: "full" }, { from: 16.0, to: 18.85, mode: "full" }, { from: 18.85, to: 26.55, mode: "split" },
    { from: 26.55, to: 30.0, mode: "full" }, { from: 30.0, to: 36.5, mode: "split" }, { from: 40.5, to: 45.3, mode: "full" },
    { from: 48.85, to: 60.35, mode: "split" },
  ],
  zoom: [[0, 1.0], [7.3, 1.0], [7.45, 1.1], [15.6, 1.1], [15.75, 1.0], [36.4, 1.0], [36.55, 1.06], [45.2, 1.06], [45.35, 1.15], [48.7, 1.15], [48.85, 1.04], [60.25, 1.04], [60.4, 1.14], [99, 1.14]],
  name: { from: 3.1, to: 5.35, name: "Obose Iyoke", role: "Founder" },
  tagline: <>Every piece has <span style={{ color: ORANGE }}>its place.</span></>,
};
export const TOTAL = f(C.total);

export function FounderIntro(): React.ReactElement {
  return (
    <Shell c={C}>
      <At from={5.4} to={11.9} name="Tessera"><Full dur={f(11.9 - 5.4)} exit="none"><Dictionary /></Full></At>
      <At from={11.9} to={16.0} name="Mosaic"><Full dur={f(16.0 - 11.9)} bg={NAVY} enter="none"><Mosaic /></Full></At>
      <At from={16.0} to={18.85} name="Fit"><Full dur={f(18.85 - 16.0)}><FindsItsGap /></Full></At>
      <At from={18.85} to={22.45} name="Describe"><Describe /></At>
      <At from={22.45} to={26.55} name="Ideal"><ScreenCard dur={f(26.55 - 22.45)} step={2} label="Tezera drafts the ideal hire" shot="ideal" from={[0.5, 0.12, 1.1]} to={[0.5, 0.6, 1.1]} /></At>
      <At from={26.55} to={30.0} name="Phones"><Full dur={f(30 - 26.55)} bg={COOL}><Phones /></Full></At>
      <At from={30.0} to={33.4} name="Ranked"><Ranked /></At>
      <At from={33.4} to={36.5} name="Candidate"><Candidate /></At>
      <At from={40.5} to={45.3} name="Africa"><Full dur={f(45.3 - 40.5)} bg={NAVY} enter="tiles"><Africa /></Full></At>
      <At from={48.85} to={53.6} name="Hired"><Hired /></At>
      <At from={53.7} to={60.35} name="Aligned"><Aligned /></At>
    </Shell>
  );
}

/* ── 1 · tessera → tezera, then the tile match-cuts into the mosaic ───── */
const HERO = { x: 325, y: 1160, size: 200 }; // Mosaic hero slot (col 1, row 3)
const ICON = { x: 130, y: 980, size: 120 }; // the Latin card's tile
function Dictionary(): React.ReactElement {
  const frame = useCurrentFrame();
  const at = (s: number) => f(s - 5.4);
  const roots = ramp(frame, at(8.3), at(8.3) + 16);
  const leave = ramp(frame, at(11.2), at(11.85)); // cards clear, tile travels, ground turns navy
  const word = "tezera".split("");
  const card = (top: number, appear: number, icon: React.ReactNode, lang: string, w: string, gloss: string) => {
    const p = spring({ frame: frame - at(appear), fps: FPS, config: { damping: 16, stiffness: 150 } });
    return (
      <div style={{ position: "absolute", left: 90, right: 90, top, height: 200, borderRadius: 28, background: WHITE, border: "2px solid #E5E5E5", display: "flex", alignItems: "center", gap: 36, padding: "0 40px", opacity: Math.min(1, p * 1.4) * (1 - leave), transform: `translateX(${(1 - p) * 120}px)` }}>
        <div style={{ width: ICON.size, height: ICON.size, flexShrink: 0 }}>{icon}</div>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 76, color: INK, lineHeight: 1 }}>{w}</span>
            <span style={{ ...pill(INK, WHITE), fontSize: 24, padding: "6px 16px" }}>{lang}</span>
          </div>
          <div style={{ fontSize: 38, color: MUTED, marginTop: 10, fontWeight: 500 }}>{gloss}</div>
        </div>
      </div>
    );
  };
  // the orange tile: sits in the Latin card, then flies to the mosaic hero slot
  const latinIn = ramp(frame, at(9.44), at(9.44) + 10);
  const tx = interpolate(leave, [0, 1], [ICON.x, HERO.x]), ty = interpolate(leave, [0, 1], [ICON.y, HERO.y]);
  const ts = interpolate(leave, [0, 1], [ICON.size, HERO.size]);
  return (
    <AbsoluteFill style={{ background: interpolate(leave, [0, 1], [0, 1]) > 0.5 ? NAVY : WHITE }}>
      <AbsoluteFill style={{ background: NAVY, opacity: leave }} />
      <AbsoluteFill style={{ padding: "0 90px", justifyContent: "center", transform: `translateY(${-roots * 480}px) scale(${1 - roots * 0.22})`, transformOrigin: "90px 50%", opacity: 1 - leave }}>
        <div style={{ fontSize: 30, letterSpacing: 6, fontWeight: 600, color: ORANGE, opacity: ramp(frame, 6, 14) }}>THE NAME</div>
        <div style={{ display: "flex", marginTop: 10 }}>
          {word.map((ch, i) => {
            const p = spring({ frame: frame - 8 - i * 3, fps: FPS, config: { damping: 12, stiffness: 180 } });
            return <span key={i} style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 210, color: INK, lineHeight: 1.1, display: "inline-block", transform: `translateY(${(1 - p) * 120}px) rotate(${(1 - p) * 12}deg)`, opacity: Math.min(1, p * 2) }}>{ch}</span>;
          })}
        </div>
        <div style={{ fontSize: 36, color: MUTED, marginTop: 6, opacity: ramp(frame, at(5.9), at(5.9) + 8) }}>/ teh · zeh · rah / &nbsp;noun</div>
        <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 68, color: INK, marginTop: 30, opacity: ramp(frame, at(6.3), at(6.3) + 8) }}>
          one <span style={{ color: ORANGE }}>unique</span> piece
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 90, top: 790, fontSize: 30, letterSpacing: 6, fontWeight: 600, color: ORANGE, opacity: roots * (1 - leave) }}>WHERE IT COMES FROM</div>
      {card(ICON.y - 40, 9.44, null, "Latin", "tessera", "one tile of a mosaic")}
      {card(ICON.y + 200, 10.08, (
        <svg viewBox="0 0 120 120" width={ICON.size} height={ICON.size}>
          <rect x="14" y="14" width="92" height="92" rx="14" fill="none" stroke={INK} strokeWidth="6" />
          {[[14, 14], [106, 14], [14, 106], [106, 106]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={13 * spring({ frame: frame - at(10.08) - 6 - i * 4, fps: FPS, config: { damping: 10 } })} fill={ORANGE} />
          ))}
        </svg>
      ), "Greek", "tessares", "four, for its four corners")}
      <div style={{ position: "absolute", left: tx, top: ty, width: ts, height: ts, borderRadius: 22, background: ORANGE, transform: `scale(${latinIn})`, opacity: frame < at(9.44) ? 0 : 1 }} />
    </AbsoluteFill>
  );
}

/* ── 1 · no two pieces alike: grows around the tile ─────────────────────── */
const TRAITS = ["storyteller", "fixer", "builder", "carer", "analyst", "maker", "closer", "teacher", "organiser", "designer", "connector", "planner", "listener", "hustler", "coder", "healer"];
const SHAPES = ["14px", "50%", "14px 60px 14px 60px", "60px 14px", "50% 14px 50% 14px", "14px 14px 60px 14px"];
const TONES = ["#E8EBF4", "#D9DEEE", "#F3E6DE", "#E2EFEA", "#ECE7F6", "#F6EFE0"];
function Mosaic(): React.ReactElement {
  const frame = useCurrentFrame();
  const at = (s: number) => f(s - 11.9);
  const cols = 4, size = 200, gap = 30, gx = 95, gy = 470;
  const hero = 13, hc = hero % cols, hr = Math.floor(hero / cols);
  const focus = ramp(frame, at(14.45), at(14.45) + 10);
  const labels = ramp(frame, at(12.3), at(12.3) + 12);
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <div style={{ position: "absolute", top: 230, left: 90, right: 90, fontFamily: SERIF, fontWeight: 600, fontSize: 96, lineHeight: 1.05, color: WHITE, opacity: ramp(frame, 6, 16) }}>
        No two pieces <span style={{ color: ORANGE }}>alike.</span>
      </div>
      {Array.from({ length: 24 }).map((_, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        const isHero = i === hero;
        const dist = Math.hypot(c - hc, r - hr);
        const p = isHero ? 1 : spring({ frame: frame - 2 - dist * 3, fps: FPS, config: { damping: 13, stiffness: 170 } });
        const dim = isHero ? 1 : 1 - focus * 0.7;
        const grow = isHero ? 1 + focus * 0.28 : 1 - focus * 0.08;
        return (
          <div key={i} style={{ position: "absolute", left: gx + c * (size + gap), top: gy + r * (size + gap), width: size, height: size, borderRadius: isHero ? 22 : SHAPES[i % SHAPES.length], background: isHero ? ORANGE : TONES[(i * 7) % TONES.length], transform: `scale(${p * grow}) rotate(${(1 - p) * 40}deg)`, opacity: dim, display: "flex", alignItems: "center", justifyContent: "center", zIndex: isHero ? 2 : 1 }}>
            <span style={{ fontSize: isHero ? 40 : 28, fontWeight: 600, color: isHero ? WHITE : INK, opacity: isHero ? focus : labels }}>{isHero ? "you" : TRAITS[i % TRAITS.length]}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

/* ── 2 · the gap shaped like you ────────────────────────────────────────── */
function FindsItsGap(): React.ReactElement {
  const frame = useCurrentFrame();
  const at = (s: number) => f(s - 16.0);
  const size = 210, gap = 26, cols = 4;
  const gx = (1080 - cols * size - (cols - 1) * gap) / 2, gy = 620;
  const slot = 6;
  const sx = gx + (slot % cols) * (size + gap), sy = gy + Math.floor(slot / cols) * (size + gap);
  const fly = interpolate(frame, [at(16.9), at(17.92)], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const tx = interpolate(fly, [0, 1], [1100, sx]), ty = interpolate(fly, [0, 1], [1500, sy]) - Math.sin(fly * Math.PI) * 260;
  const snap = frame - at(17.92);
  const ring = snap > 0 ? ramp(frame, at(17.92), at(17.92) + 14) : 0;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 260, left: 90, right: 90, fontFamily: SERIF, fontWeight: 600, fontSize: 92, lineHeight: 1.05, color: INK, opacity: ramp(frame, 4, 14) }}>
        Somewhere, a gap is <span style={{ color: ORANGE }}>shaped like you.</span>
      </div>
      {Array.from({ length: 12 }).map((_, i) => {
        if (i === slot) return <div key={i} style={{ position: "absolute", left: sx, top: sy, width: size, height: size, borderRadius: 22, border: `5px dashed ${ORANGE}`, opacity: 1 - ring }} />;
        const p = ramp(frame, i * 1.2, i * 1.2 + 10);
        return <div key={i} style={{ position: "absolute", left: gx + (i % cols) * (size + gap), top: gy + Math.floor(i / cols) * (size + gap), width: size, height: size, borderRadius: 22, background: i % 3 === 0 ? NAVY : "#E3E6EF", transform: `scale(${p})` }} />;
      })}
      <div style={{ position: "absolute", left: tx, top: ty, width: size, height: size, borderRadius: 22, background: ORANGE, transform: `rotate(${(1 - fly) * 160}deg) scale(${snap > 0 ? 1 + Math.sin(Math.min(snap, 8) / 8 * Math.PI) * 0.08 : 1})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="90" height="90" viewBox="0 0 24 24" style={{ opacity: ring }}><path d="M5 12.5l4.2 4.2L19 7" stroke={WHITE} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      {snap > 0 && <div style={{ position: "absolute", left: sx + size / 2, top: sy + size / 2, width: 0, height: 0 }}><div style={{ position: "absolute", left: -size * (0.5 + ring), top: -size * (0.5 + ring), width: size * (1 + 2 * ring), height: size * (1 + 2 * ring), borderRadius: 40, border: `4px solid ${ORANGE}`, opacity: 1 - ring }} /></div>}
    </AbsoluteFill>
  );
}

/* ── 2 · real screens ───────────────────────────────────────────────────── */
function Describe(): React.ReactElement {
  const frame = useCurrentFrame();
  const dur = f(22.45 - 18.85);
  const brief = "We need a community manager for our fashion brand";
  const typed = Math.floor(interpolate(frame, [f(19.3 - 18.85), f(22.1 - 18.85)], [0, brief.length], CL));
  return (
    <SplitCard dur={dur} step={1} label="You describe the role">
      <PannedShot src="tour/describe.png" w={1400} h={942} from={[0.5, 0.2, 1.0]} to={[0.5, 0.45, 1.15]} dur={dur} />
      <Sticker at={6} style={{ left: 40, right: 40, bottom: 40 }}>
        <div style={{ background: INK, borderRadius: 26, padding: "24px 28px", display: "flex", gap: 22, alignItems: "center" }}>
          <div style={{ display: "flex", gap: 5, alignItems: "center", height: 60 }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} style={{ width: 7, borderRadius: 4, background: ORANGE, height: 14 + Math.abs(Math.sin(frame / 3 + i * 1.3)) * 44 }} />
            ))}
          </div>
          <div style={{ color: WHITE, fontSize: 36, fontWeight: 500, lineHeight: 1.25 }}>
            {brief.slice(0, typed)}
            <span style={{ opacity: frame % 16 < 8 ? 1 : 0, color: ORANGE }}>|</span>
          </div>
        </div>
      </Sticker>
    </SplitCard>
  );
}

function Phones(): React.ReactElement {
  const frame = useCurrentFrame();
  const at = (s: number) => f(s - 26.55);
  const shots = ["m-job", "m-details", "m-questions"];
  const PW = 300, PH = (PW * 1266) / 585;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, left: 90, right: 90, fontFamily: SERIF, fontWeight: 600, fontSize: 84, lineHeight: 1.08, color: INK, opacity: ramp(frame, 4, 14) }}>
        Out there, <span style={{ color: ORANGE }}>the one</span> who lives for this.
      </div>
      {shots.map((s, i) => {
        const p = spring({ frame: frame - 6 - i * 5, fps: FPS, config: { damping: 15, stiffness: 140 } });
        const x = 540 + (i - 1) * 330 - PW / 2;
        const rot = (i - 1) * 6;
        const y = 640 + Math.abs(i - 1) * 50;
        return (
          <div key={s} style={{ position: "absolute", left: x, top: y, width: PW + 24, padding: 12, borderRadius: 52, background: INK, transform: `translateY(${(1 - p) * 900}px) rotate(${rot}deg)`, zIndex: i === 1 ? 2 : 1 }}>
            <div style={{ borderRadius: 40, overflow: "hidden", height: PH }}>
              <Img src={staticFile(`tour/${s}.png`)} style={{ width: PW, height: PH, display: "block" }} />
            </div>
          </div>
        );
      })}
      <Sticker at={at(28.92)} style={{ left: 60, top: 600, zIndex: 5 }}><div style={pill(ORANGE, WHITE)}>lives for fashion</div></Sticker>
      <Sticker at={at(28.0)} style={{ right: 60, top: 1290, zIndex: 5 }}><div style={pill(INK, WHITE)}>applies from a phone</div></Sticker>
    </AbsoluteFill>
  );
}

function Ranked(): React.ReactElement {
  const frame = useCurrentFrame();
  const dur = f(33.4 - 30.0);
  const at = (s: number) => f(s - 30.0);
  const scan = ramp(frame, 6, at(32.5));
  const hl = ramp(frame, at(32.6), at(32.6) + 8);
  return (
    <SplitCard dur={dur} step={3} label="Every applicant, scored">
      <PannedShot
        src="tour/ranked.png" w={1400} h={799} from={[0.45, 0.3, 1.1]} to={[0.5, 0.32, 1.2]} dur={dur}
        overlay={(map, k) => {
          const [x0, yScan] = map(0, 0.2 + scan * 0.6);
          const [, y1] = map(0, 0.195);
          return (
            <>
              <div style={{ position: "absolute", left: x0, right: 0, top: yScan, height: 6, background: ORANGE, opacity: 0.85 * (1 - hl), boxShadow: `0 0 30px ${ORANGE}` }} />
              <div style={{ position: "absolute", left: 12, right: 12, top: y1, height: 70 * k * 1.0, border: `5px solid ${ORANGE}`, borderRadius: 14, opacity: hl, transform: `scale(${1.05 - 0.05 * hl})` }} />
            </>
          );
        }}
      />
      <Sticker at={at(32.06)} style={{ left: 36, bottom: 40 }}><div style={pill(ORANGE, WHITE)}>grows communities</div></Sticker>
      <Sticker at={at(30.3)} style={{ right: 36, bottom: 40 }}><div style={pill(INK, WHITE)}>ranked by match</div></Sticker>
    </SplitCard>
  );
}

function Candidate(): React.ReactElement {
  const frame = useCurrentFrame();
  const dur = f(36.5 - 33.4);
  const at = (s: number) => f(s - 33.4);
  const stamp = spring({ frame: frame - at(34.1), fps: FPS, config: { damping: 9, stiffness: 220 } });
  const hunt = ramp(frame, at(35.2), at(35.2) + 10);
  return (
    <SplitCard dur={dur} step={4} label="The one who fits">
      <PannedShot src="tour/candidate.png" w={1400} h={1614} from={[0.4, 0.0, 1.08]} to={[0.4, 0.32, 1.08]} dur={dur} />
      {frame >= at(34.1) && (
        <div style={{ position: "absolute", right: 40, top: 40, transform: `scale(${2 - stamp}) rotate(-10deg)`, opacity: Math.min(1, stamp * 1.5), border: `6px solid ${ORANGE}`, borderRadius: 20, padding: "12px 26px", color: ORANGE, background: "rgba(255,255,255,0.92)", textAlign: "center" }}>
          <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 84, lineHeight: 1 }}>88%</div>
          <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: 4 }}>MATCH</div>
        </div>
      )}
      {hunt > 0 && (
        <svg width={CARD.w} height={CARD.h - CARD.head} style={{ position: "absolute", left: 0, top: 0, opacity: 1 - ramp(frame, at(36.1), at(36.4)) }}>
          {[0, 1].map((i) => (
            <circle key={i} cx={CARD.w / 2} cy={(CARD.h - CARD.head) / 2 + 40} r={(260 - i * 90) * (1.6 - 0.6 * hunt)} fill="none" stroke={ORANGE} strokeWidth={5} opacity={hunt} />
          ))}
          <path d={`M${CARD.w / 2 - 330} ${(CARD.h - CARD.head) / 2 + 40}h120 M${CARD.w / 2 + 210} ${(CARD.h - CARD.head) / 2 + 40}h120`} stroke={ORANGE} strokeWidth={5} opacity={hunt} />
        </svg>
      )}
    </SplitCard>
  );
}

/* ── 3 · a billion, matched outward ─────────────────────────────────────── */
const AFRICA: [number, number][] = [
  [-5.8, 35.8], [10, 37.3], [11, 33.2], [15, 32.2], [20, 30.8], [25, 31.6], [32, 31.3], [34.2, 27.8], [35.5, 24], [37.2, 21], [39, 16], [43, 12.6], [51.2, 11.8], [49, 6], [44, 1], [40.5, -2.5], [39.5, -6],
  [40.5, -10.5], [40.5, -15], [35, -21], [35.5, -24], [32.8, -26], [31, -29.5], [27.5, -33.5], [20, -34.8], [18.4, -34], [17.5, -29], [15, -26.5], [14.5, -22], [11.8, -17], [12, -13], [13.6, -10], [12.2, -5.5],
  [9, -1], [9.5, 3.8], [8.5, 4.5], [6, 4.3], [2, 6.3], [-2, 5], [-7.5, 4.4], [-11.5, 6.8], [-13.5, 9.5], [-16.8, 12.5], [-17.4, 14.7], [-16, 19.5], [-17, 21], [-14.5, 26], [-11, 28.5], [-9.6, 30.4], [-6.8, 34],
];
const MADAGASCAR: [number, number][] = [[49.3, -12], [50.5, -15.5], [47.2, -25], [44, -24.5], [43.5, -21.5], [44.4, -16.2], [47, -15]];
const inPoly = (x: number, y: number, poly: [number, number][]) => {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};
const MAP = { x: 150, y: 470, w: 780, h: 770 };
const proj = (lon: number, lat: number): [number, number] => [MAP.x + ((lon + 20) / 75) * MAP.w, MAP.y + ((38 - lat) / 74) * MAP.h];
const DOTS: { x: number; y: number; r: number; lit: boolean }[] = (() => {
  const out: { x: number; y: number; r: number; lit: boolean }[] = [];
  for (let lat = 37; lat > -36; lat -= 1.75)
    for (let lon = -19; lon < 55; lon += 1.75)
      if (inPoly(lon, lat, AFRICA) || inPoly(lon, lat, MADAGASCAR)) {
        const [x, y] = proj(lon, lat);
        out.push({ x, y, r: random(`o${lon}${lat}`), lit: random(`l${lon}${lat}`) < 0.16 });
      }
  return out;
})();
const ROLES = [
  { t: "Engineering", x: 70, y: 1370 }, { t: "Design", x: 640, y: 1395 }, { t: "Care", x: 860, y: 1300 },
  { t: "Community", x: 300, y: 1470 }, { t: "Data", x: 70, y: 1560 }, { t: "Sales", x: 780, y: 1500 },
];
function Africa(): React.ReactElement {
  const frame = useCurrentFrame();
  const at = (s: number) => f(s - 40.5);
  const count = interpolate(frame, [at(40.8), at(41.95)], [0, 1_000_000_000], { ...CL, easing: Easing.out(Easing.cubic) });
  const litP = ramp(frame, at(40.9), at(41.7));
  const shift = ramp(frame, at(42.6), at(43.2));
  const arcs = ramp(frame, at(42.8), at(44.6));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 210, left: 90, right: 90, opacity: ramp(frame, at(40.7), at(41.0)), transform: `translateY(${shift * -20}px)` }}>
        <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 124, color: WHITE, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{Math.round(count).toLocaleString("en-US")}</div>
        <div style={{ fontSize: 40, color: "rgba(255,255,255,0.75)", marginTop: 14, fontWeight: 500 }}>
          Africans. <span style={{ color: ORANGE, opacity: shift }}>The world's next workforce.</span>
        </div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${shift * -60}px) scale(${1 - shift * 0.06})`, transformOrigin: "540px 850px" }}>
        {DOTS.map((d, i) => {
          const a = ramp(frame, 6 + d.r * 14, 6 + d.r * 14 + 8);
          const lit = d.lit && litP > d.r;
          return <circle key={i} cx={d.x} cy={d.y} r={lit ? 7.5 : 5.5} fill={lit ? ORANGE : "rgba(255,255,255,0.55)"} opacity={a} />;
        })}
        {ROLES.map((r, i) => {
          const src = DOTS.filter((d) => d.lit)[i * 5 + 3] ?? DOTS[0];
          const ex = r.x + 90, ey = r.y + 20;
          const mx = (src.x + ex) / 2 + (i % 2 ? 120 : -120), my = Math.min(src.y, ey) - 120;
          const len = 1400;
          const p = Math.max(0, Math.min(1, arcs * 1.4 - i * 0.08));
          return <path key={i} d={`M${src.x} ${src.y} Q${mx} ${my} ${ex} ${ey}`} stroke={ORANGE} strokeWidth={4} fill="none" strokeDasharray={len} strokeDashoffset={len * (1 - p)} opacity={0.9} />;
        })}
      </svg>
      {ROLES.map((r, i) => {
        const p = spring({ frame: frame - at(43.4) - i * 3, fps: FPS, config: { damping: 12, stiffness: 180 } });
        return <div key={r.t} style={{ position: "absolute", left: r.x, top: r.y - shift * 60, transform: `scale(${p})`, ...pill(WHITE, INK), fontSize: 30, padding: "12px 24px" }}>{r.t}</div>;
      })}
    </AbsoluteFill>
  );
}

function Hired(): React.ReactElement {
  const frame = useCurrentFrame();
  const dur = f(53.6 - 48.85);
  const at = (s: number) => f(s - 48.85);
  return (
    <SplitCard dur={dur} step="✓" label="In the right seat">
      <PannedShot src="tour/board.png" w={1340} h={920} from={[0.32, 0.2, 1.35]} to={[0.2, 0.22, 2.0]} dur={dur} />
      <Sticker at={at(49.6)} style={{ left: 36, bottom: 40 }}><div style={pill(ORANGE, WHITE)}>purpose, found</div></Sticker>
      <Sticker at={at(52.44)} style={{ right: 36, bottom: 40 }}><div style={pill(INK, WHITE)}>one with the role</div></Sticker>
    </SplitCard>
  );
}

function Aligned(): React.ReactElement {
  const frame = useCurrentFrame();
  const dur = f(60.35 - 53.7);
  const at = (s: number) => f(s - 53.7);
  const items = [
    { t: "Pay", at: 56.3, glyph: "₦" },
    { t: "Work", at: 57.56, glyph: "◆" },
    { t: "Spirit", at: 58.84, glyph: "✦" },
  ];
  const join = ramp(frame, at(59.38), at(59.38) + 12);
  const size = 270, gap = 28 * (1 - join);
  const total = size * 3 + gap * 2;
  const VH = CARD.h - CARD.head;
  return (
    <SplitCard dur={dur} step="★" label="A fit that holds">
      <AbsoluteFill style={{ background: WHITE }}>
        <div style={{ position: "absolute", top: 80, left: 0, right: 0, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: 70, color: INK, opacity: ramp(frame, 6, 14) }}>
          Fulfilled in <span style={{ color: ORANGE }}>every</span> way
        </div>
        {items.map((it, i) => {
          const p = spring({ frame: frame - at(it.at), fps: FPS, config: { damping: 12, stiffness: 190 } });
          const shown = frame >= at(it.at);
          return (
            <div key={it.t} style={{ position: "absolute", left: (CARD.w - total) / 2 + i * (size + gap), top: (VH - size) / 2 + 20, width: size, height: size, borderRadius: join > 0.5 ? (i === 0 ? "28px 0 0 28px" : i === 2 ? "0 28px 28px 0" : 0) : 28, background: shown ? (join > 0 ? ORANGE : INK) : "#F1F2F6", border: shown ? "none" : "4px dashed #D4D4D4", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <div style={{ transform: `scale(${shown ? p : 0})`, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ fontSize: 70, color: join > 0 ? WHITE : ORANGE, lineHeight: 1 }}>{it.glyph}</div>
                <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 64, color: WHITE, marginTop: 10 }}>{it.t}</div>
              </div>
            </div>
          );
        })}
        <div style={{ position: "absolute", bottom: 90, left: 0, right: 0, textAlign: "center", opacity: join }}>
          <span style={{ ...pill(INK, WHITE), fontSize: 36 }}>All three, aligned</span>
        </div>
      </AbsoluteFill>
    </SplitCard>
  );
}

