import React from "react";
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { At, CL, DARK, EASE, FPS, INK, LIGHT, SERIF, Shell, ThConfig, WHITE, f, ramp } from "../talking-head/kit";
import { WORDS } from "./words";

/* Colours: the app palette (tap.css). Blue = action/selection, green = good, red = bad, gold = "great" (only the "you" moments). */
const A = DARK.action, A2 = LIGHT.action, GOLD = DARK.great, PALE = DARK.paleText, DIM = DARK.dim;
const SURF = DARK.surface, GREY = DARK.grey, LINE = DARK.line;
const shade = (a: number) => `rgba(15,15,17,${a})`;

/* Timeline (s, output): main clip 0-73.9 (gap at 39.0 cut), "In summary" take from 74.55. */
const C: ThConfig = {
  src: "ai/talk.mp4",
  videoEnd: 83.45,
  endAt: 83.45,
  total: 83.45, // no end card
  opener: false,
  captionsFrom: 2.05, // the cover title carries the first line
  words: WORDS,
  keyWords: ["job.", "extremes,", "Canva,", "Adobe.", "innate", "express", "arrogant.", "friend.", "music", "different.", "tool.", "prompting.", "engineer.", "talk.", "light.", "unique", "spectrum,", "FL", "Studio"],
  parts: [],
  chapters: [],
  scenes: [
    { from: 6.85, to: 10.95, mode: "full" }, { from: 13.35, to: 17.75, mode: "full" }, { from: 23.95, to: 34.1, mode: "full" },
    { from: 38.1, to: 41.85, mode: "full" }, { from: 41.85, to: 46.2, mode: "full" }, { from: 50.35, to: 53.95, mode: "full" },
    { from: 54.0, to: 61.65, mode: "full" }, { from: 64.6, to: 68.2, mode: "full" }, { from: 68.25, to: 70.6, mode: "full" },
    { from: 75.0, to: 80.4, mode: "full" },
  ],
  zoom: [[0, 1], [2.05, 1], [2.15, 1.08], [10.9, 1.08], [11.0, 1], [17.7, 1], [17.8, 1.1], [23.9, 1.1], [24.0, 1], [46.1, 1], [46.2, 1.08], [61.5, 1.08], [61.6, 1], [63.65, 1], [63.75, 1.12], [64.5, 1.12], [64.6, 1], [73.0, 1], [73.78, 1.16], [74.5, 1.16], [74.55, 1], [80.4, 1], [80.5, 1.06], [99, 1.06]],
  tagline: "Find your unique piece.",
};
export const TOTAL = f(C.total);

/* ── helpers ────────────────────────────────────────────────────────────── */
/** All b-roll sound effects at 35%: they sat too loud over the voice. */
const SFX = 0.35;
type SndName = "zap" | "click" | "whoosh" | "boom" | "chime";
/** The hiss "click" read as a hi-hat, and the chime was cut too: clicks play only with `keep` (beat studio). */
const Snd = ({ at, name, vol = 0.45, dur = 20, keep }: { at: number; name: SndName; vol?: number; dur?: number; keep?: boolean }) => {
  if ((name === "click" && !keep) || name === "chime") return null; // no pop/click sounds outside the beat studio
  return <Sequence from={at} durationInFrames={dur} layout="none"><Audio src={staticFile(`ai/${name}.wav`)} volume={vol * SFX} /></Sequence>;
};
const sp = (frame: number, damping = 16, stiffness = 170) => spring({ frame, fps: FPS, config: { damping, stiffness } });
const ease = (frame: number, input: number[], output: number[]) => interpolate(frame, input, output, { ...CL, easing: EASE });

/** B-roll over the speaker: he is blurred out, his voice carries on. `amount` lifts the blur mid-scene. */
function Blur({ children, tint = 0.62, amount = 1 }: { children: React.ReactNode; tint?: number; amount?: number }): React.ReactElement {
  const frame = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const inP = ramp(frame, 0, 8), outP = ramp(frame, d - 7, d);
  const v = inP * (1 - outP) * amount;
  const pop = sp(frame);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ backdropFilter: `blur(${38 * v}px)`, background: shade(tint * v) }} />
      <AbsoluteFill style={{ opacity: Math.min(1, frame / 4) * (1 - outP), transform: `translateY(${(1 - pop) * 110 - outP * 40}px) scale(${0.95 + 0.05 * pop})` }}>{children}</AbsoluteFill>
      <Snd at={0} name="zap" vol={0.24} />
    </AbsoluteFill>
  );
}
/** Small overlay on the face shot: springs in with a click, shrinks out. */
function Pop({ children, style }: { children: React.ReactNode; style: React.CSSProperties }): React.ReactElement {
  const frame = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const s = sp(frame, 12, 200), out = ramp(frame, d - 8, d);
  return (
    <div style={{ position: "absolute", ...style, transform: `scale(${s * (1 - 0.3 * out)}) rotate(${(1 - s) * -6}deg)`, opacity: 1 - out }}>
      {children}
      <Snd at={0} name="click" vol={0.35} />
    </div>
  );
}
const Kicker = ({ children, top, at = 2 }: { children: React.ReactNode; top: number; at?: number }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: "absolute", top, left: 0, right: 0, textAlign: "center", color: PALE, fontSize: 30, fontWeight: 700, letterSpacing: 5, textTransform: "uppercase", opacity: ramp(frame, at, at + 8) }}>{children}</div>;
};
const Title = ({ children, top, at = 4, size = 92, out }: { children: React.ReactNode; top: number; at?: number; size?: number; out?: number }) => {
  const frame = useCurrentFrame();
  const p = sp(frame - at, 15, 140);
  const o = out === undefined ? 0 : ramp(frame, out, out + 8);
  if (frame < at) return null;
  return <div style={{ position: "absolute", top, left: 70, right: 70, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: size, color: WHITE, lineHeight: 1.05, opacity: Math.min(1, p * 1.4) * (1 - o), transform: `translateY(${(1 - p) * 50 - o * 30}px)` }}>{children}</div>;
};
const Chip = ({ children, bg = SURF, fg = WHITE, size = 30 }: { children: React.ReactNode; bg?: string; fg?: string; size?: number }) => (
  <span style={{ background: bg, color: fg, borderRadius: 999, padding: "10px 24px", fontSize: size, fontWeight: 700, whiteSpace: "nowrap", display: "inline-block" }}>{children}</span>
);
/** A generic dark app window (no real brand chrome). */
function Win({ title, x, y, w, h, at = 0, dim = 0, children }: { title: string; x: number; y: number; w: number; h: number; at?: number; dim?: number; children: React.ReactNode }): React.ReactElement | null {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = sp(frame - at, 17, 180);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 26, background: SURF, border: `2px solid ${LINE}`, overflow: "hidden", transform: `translateY(${(1 - p) * 90}px) scale(${0.9 + 0.1 * p})`, opacity: Math.min(1, p * 1.5), filter: dim ? `brightness(${1 - 0.5 * dim})` : undefined }}>
      <div style={{ height: 60, display: "flex", alignItems: "center", gap: 10, padding: "0 24px", background: GREY, borderBottom: `1px solid ${LINE}` }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 16, height: 16, borderRadius: 8, background: i === 0 ? A : "rgba(255,255,255,0.2)" }} />)}
        <span style={{ marginLeft: 14, color: DIM, fontSize: 26, fontWeight: 600 }}>{title}</span>
      </div>
      <div style={{ position: "relative", height: h - 60 }}>{children}</div>
      {frame - at < 20 && <Snd at={at} name="click" vol={0.4} />}
    </div>
  );
}
function Cursor({ path, clicks = [], sound }: { path: [number, number, number][]; clicks?: number[]; sound?: boolean }): React.ReactElement {
  const frame = useCurrentFrame();
  const fr = path.map((p) => p[0]);
  const x = ease(frame, fr, path.map((p) => p[1]));
  const y = ease(frame, fr, path.map((p) => p[2]));
  const c = clicks.find((k) => frame >= k && frame < k + 12);
  const r = c === undefined ? -1 : ramp(frame, c, c + 12);
  return (
    <>
      {r >= 0 && <div style={{ position: "absolute", left: x - 40, top: y - 40, width: 80, height: 80, borderRadius: 40, border: `5px solid ${PALE}`, opacity: 1 - r, transform: `scale(${0.3 + r})` }} />}
      <svg style={{ position: "absolute", left: x - 4, top: y - 2 }} width="46" height="58" viewBox="0 0 22 28"><path d="M2 1 L2 22 L7.5 17 L11.5 26 L15 24.4 L11 15.6 L18.5 15.6 Z" fill={WHITE} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" /></svg>
      {sound && clicks.map((k) => <Snd key={k} at={k} name="click" vol={0.4} keep />)}
    </>
  );
}
type IconKind = "pencil" | "brush" | "camera" | "keys" | "mic" | "prompt";
function Icon({ k, size = 120, color = WHITE, accent = PALE }: { k: IconKind; size?: number; color?: string; accent?: string }): React.ReactElement {
  const s = { fill: "none", stroke: color, strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      {k === "pencil" && <><path d="M28 92 L82 38 L96 52 L42 106 L24 110 Z" {...s} /><path d="M72 48 L86 62" {...s} /></>}
      {k === "brush" && <><path d="M98 18 L58 70" {...s} /><path d="M58 70 C40 66 30 80 24 104 C48 102 62 92 62 76 Z" {...s} /></>}
      {k === "camera" && <><rect x="14" y="38" width="92" height="62" rx="12" {...s} /><circle cx="60" cy="69" r="18" {...s} /><path d="M42 38 L48 26 L72 26 L78 38" {...s} /></>}
      {k === "keys" && <><rect x="14" y="28" width="92" height="66" rx="8" {...s} /><path d="M37 60 V94 M60 60 V94 M83 60 V94" {...s} /><path d="M37 28 V60 M60 28 V60 M83 28 V60" {...s} strokeWidth={13} /></>}
      {k === "mic" && <><rect x="44" y="14" width="32" height="56" rx="16" {...s} /><path d="M28 58 C28 96 92 96 92 58 M60 86 V106" {...s} /></>}
      {k === "prompt" && <><rect x="12" y="28" width="96" height="64" rx="16" {...s} /><path d="M34 48 L48 60 L34 72" {...s} stroke={accent} /><path d="M56 72 H82" {...s} stroke={accent} /></>}
    </svg>
  );
}

/* ── the spectrum (panic ... pride), the video's through-line ───────────── */
/** marker -1 / 1 sits in the centre of a pole. */
function Spectrum({ w, marker, litL, litR, squeeze = 0 }: { w: number; marker: number; litL: number; litR: number; squeeze?: number }): React.ReactElement {
  const xL = (squeeze * w) / 2, xR = w - (squeeze * w) / 2;
  const hide = 1 - ramp(squeeze, 0.75, 1, 0, 1);
  const pole = (x: number, lit: number) => (
    <div style={{ position: "absolute", left: x - 70, top: -10, width: 140, height: 140, borderRadius: 70, background: lit > 0.5 ? A : GREY, border: `4px solid ${lit > 0.5 ? PALE : LINE}`, transform: `scale(${1 + 0.12 * lit})`, opacity: hide }} />
  );
  const label = (x: number, lit: number, name: string, sub: string, align: "left" | "right") => (
    <div style={{ position: "absolute", top: 160, [align]: align === "left" ? x - 70 : w - x - 70, textAlign: align, opacity: hide * (0.55 + 0.45 * lit), width: 380 }}>
      <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 70, color: WHITE }}>{name}</div>
      <div style={{ fontSize: 30, color: DIM, marginTop: 4 }}>{sub}</div>
    </div>
  );
  return (
    <div style={{ position: "relative", width: w, height: 300 }}>
      <div style={{ position: "absolute", left: xL, width: xR - xL, top: 54, height: 12, borderRadius: 6, background: "rgba(255,255,255,0.25)" }} />
      {pole(xL, litL)}{pole(xR, litR)}
      {label(xL, litL, "Panic", "it's coming for my job", "left")}
      {label(xR, litR, "Pride", "it could never do mine", "right")}
      <div style={{ position: "absolute", left: ((marker + 1) / 2) * (xR - xL) + xL - 34, top: 26, width: 68, height: 68, borderRadius: 34, background: WHITE, border: `10px solid ${A2}`, opacity: hide }} />
    </div>
  );
}
const near = (m: number, side: 1 | -1) => ramp(m * side, 0.6, 0.95);
function SpectrumScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 6.85, at = (t: number) => f(t - B);
  const marker = ease(frame, [at(7.1), at(7.7), at(8.3), at(8.9), at(9.6)], [0, -1, -1, 1, 0]);
  const ext = ramp(frame, at(9.61), at(9.61) + 6);
  return (
    <Blur>
      <Kicker top={520}>The AI and jobs debate</Kicker>
      <Title top={580}>Where do you stand?</Title>
      <div style={{ position: "absolute", left: 150, top: 900 }}>
        <Spectrum w={780} marker={marker} litL={Math.max(ext, near(marker, -1))} litR={Math.max(ext, near(marker, 1))} />
      </div>
      <Snd at={at(7.7)} name="click" vol={0.35} />
      <Snd at={at(8.9)} name="click" vol={0.35} />
    </Blur>
  );
}
function MiniSpectrum({ B, switchAt }: { B: number; switchAt?: number }): React.ReactElement {
  const frame = useCurrentFrame();
  const at = (t: number) => f(t - B);
  const marker = switchAt ? ease(frame, [0, 12, at(switchAt), at(switchAt) + 14], [0, -1, -1, 1]) : ease(frame, [0, 12], [0, -1]);
  return (
    <Pop style={{ left: 60, top: 110, width: 960, height: 300 }}>
      <div style={{ position: "absolute", inset: 0, background: shade(0.86), borderRadius: 48 }} />
      <div style={{ position: "absolute", left: 130, top: 50, transform: "scale(0.62)", transformOrigin: "0 0" }}>
        <Spectrum w={1130} marker={marker} litL={near(marker, -1)} litR={near(marker, 1)} />
      </div>
      {switchAt && <Snd at={at(switchAt)} name="whoosh" vol={0.35} />}
    </Pop>
  );
}

/* ── 13.35 the designer: five years of posters, then one prompt ─────────── */
function Poster({ w, h, variant = 0 }: { w: number; h: number; variant?: number }): React.ReactElement {
  const bg = [A2, INK, A][variant], disc = [GOLD, PALE, WHITE][variant];
  const k = w / 640;
  return (
    <div style={{ position: "relative", width: w, height: h, background: bg, overflow: "hidden", borderRadius: 8 * k }}>
      <div style={{ position: "absolute", right: -60 * k, top: 120 * k, width: 420 * k, height: 420 * k, borderRadius: 999, background: disc, opacity: 0.9 }} />
      <div style={{ position: "absolute", left: 44 * k, top: 60 * k, fontFamily: SERIF, fontWeight: 700, fontSize: 92 * k, color: WHITE, lineHeight: 0.95 }}>Lagos<br />Jazz<br />Night</div>
      <div style={{ position: "absolute", left: 44 * k, bottom: 120 * k, fontSize: 34 * k, color: WHITE, fontWeight: 700 }}>SAT 20 DEC · 7PM</div>
      <div style={{ position: "absolute", left: 44 * k, bottom: 74 * k, fontSize: 28 * k, color: "rgba(255,255,255,0.75)" }}>Freedom Park, Lagos Island</div>
    </div>
  );
}
function DesignerScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 13.35, at = (t: number) => f(t - B);
  const drop = at(16.45);
  const fall = (i: number): React.CSSProperties => {
    const k = frame - drop - i * 2;
    return k > 0 ? { transform: `translateY(${k * k * 1.7}px) rotate(${k * k * 0.12 * (i % 2 ? 1 : -1)}deg)` } : {};
  };
  const discX = ease(frame, [10, 26], [-420, 0]);
  const head = ["Lagos", "Jazz", "Night"];
  const shown = Math.max(0, Math.min(3, Math.floor((frame - 30) / 5)));
  const details = ramp(frame, 46, 54);
  const ai = at(15.85);
  const q = sp(frame - at(16.6), 10, 160);
  return (
    <Blur>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${sp(frame - at(14.7), 13, 200)})` }}>
        <Chip bg={WHITE} fg={INK} size={34}>Designer since 2021</Chip>
      </div>
      {frame >= at(15.2) && (
        <div style={{ position: "absolute", top: 240, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 14 }}>
          {[21, 22, 23, 24, 25].map((yr, i) => {
            const p = sp(frame - at(15.2) - i * 3, 13, 200);
            return (
              <div key={yr} style={{ transform: `scale(${p})`, textAlign: "center" }}>
                <div style={{ width: 120, height: 160, borderRadius: 10, background: [A2, A, GREY, INK, A2][i], border: `2px solid ${LINE}`, position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", left: 14, top: 16, width: 60, height: 10, borderRadius: 5, background: WHITE }} />
                  <div style={{ position: "absolute", right: -20, bottom: 20, width: 80, height: 80, borderRadius: 40, background: i % 2 ? PALE : GOLD, opacity: 0.8 }} />
                </div>
                <div style={{ color: PALE, fontSize: 24, fontWeight: 700, marginTop: 6 }}>&apos;{yr}</div>
              </div>
            );
          })}
        </div>
      )}
      <Win title="design app · lagos-jazz-night" x={90} y={480} w={900} h={1040}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 96, background: GREY, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, paddingTop: 26 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={{ width: 52, height: 52, borderRadius: 12, background: i === (frame < 30 ? 1 : 3) ? A : "rgba(255,255,255,0.1)" }} />)}
        </div>
        <div style={{ position: "absolute", left: 150, top: 40, width: 650, height: 900, background: A2, borderRadius: 8, overflow: "hidden", ...fall(4) }}>
          <div style={{ position: "absolute", right: -60 - discX, top: 120, width: 420, height: 420, borderRadius: 999, background: GOLD, opacity: 0.9, ...fall(0) }} />
          <div style={{ position: "absolute", left: 44, top: 60, fontFamily: SERIF, fontWeight: 700, fontSize: 132, color: WHITE, lineHeight: 0.95, ...fall(1) }}>
            {head.slice(0, shown).map((w) => <div key={w}>{w}</div>)}
          </div>
          <div style={{ position: "absolute", left: 44, bottom: 120, fontSize: 40, color: WHITE, fontWeight: 700, opacity: details, ...fall(2) }}>SAT 20 DEC · 7PM</div>
          <div style={{ position: "absolute", left: 44, bottom: 70, fontSize: 32, color: "rgba(255,255,255,0.75)", opacity: details, ...fall(3) }}>Freedom Park, Lagos Island</div>
        </div>
        {frame < drop && <Cursor path={[[0, 700, 900], [10, 260, 420], [26, 640, 420], [30, 360, 230], [44, 360, 230], [50, 420, 860], [drop, 450, 880]]} clicks={[10, 30, 48]} />}
      </Win>
      {frame >= ai && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 640, transform: `scale(${sp(frame - ai, 14, 200)})` }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}><Chip bg={A} size={32}>› jazz night poster, Lagos</Chip></div>
          <div style={{ display: "flex", justifyContent: "center", gap: 20 }}>
            {[0, 1, 2].map((v) => <div key={v} style={{ transform: `scale(${sp(frame - ai - 5 - v * 3, 13, 210)})`, border: `3px solid ${PALE}`, borderRadius: 12 }}><Poster w={250} h={350} variant={v} /></div>)}
          </div>
          <div style={{ textAlign: "center", marginTop: 16 }}><Chip bg={GREY} fg={PALE} size={28}>3 posters · 1 second</Chip></div>
        </div>
      )}
      {frame >= at(16.6) && <div style={{ position: "absolute", left: 0, right: 0, top: 1080, textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: 420, color: WHITE, lineHeight: 1, transform: `scale(${q}) rotate(${(1 - q) * 25}deg)` }}>?</div>}
      <Snd at={ai} name="whoosh" vol={0.4} />
      <Snd at={at(16.6)} name="boom" vol={0.35} dur={24} />
    </Blur>
  );
}

/* ── 23.95 iceberg: tools are the tip, the rest is you ──────────────────── */
const TIP = "300,1100 410,830 500,700 565,640 650,770 710,900 780,1100";
const MASS = "300,1100 780,1100 980,1500 920,2200 650,2860 380,2760 140,2120 170,1460";
/** Iceberg outline (virtual space) and, point for point, the same shape wrapped around Obose (screen space). */
const BERG: [number, number][] = [[300, 1100], [410, 830], [500, 700], [565, 640], [650, 770], [710, 900], [780, 1100], [980, 1500], [920, 2200], [650, 2860], [380, 2760], [140, 2120], [170, 1460]];
const HIM: [number, number][] = [[330, 930], [350, 700], [420, 470], [540, 360], [660, 470], [730, 700], [750, 930], [1010, 1130], [1050, 1450], [900, 1640], [180, 1640], [30, 1450], [70, 1130]];
const WHOLE = { s: 0.55, ty: -122 }; // whole berg on screen: y 230..1450
function IcebergScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 23.95, at = (t: number) => f(t - B);
  // camera: tip -> slow pan to the mass -> hold -> whole berg (held)
  const ty = ease(frame, [at(25.5), at(26.9), at(28.0), at(28.8)], [0, -1150, -1150, WHOLE.ty]);
  const s = ease(frame, [at(28.0), at(28.8)], [1, WHOLE.s]);
  // the "you" beat: glowing trace, the berg blows apart, the outline wraps Obose, then the berg rebuilds
  const trace = ramp(frame, at(29.3), at(30.1));
  const blow = ramp(frame, at(30.15), at(30.45)) * (1 - ramp(frame, at(31.8), at(32.15)));
  const morph = ease(frame, [at(30.2), at(30.75), at(31.8), at(32.15)], [0, 1, 1, 0]);
  const reveal = ramp(frame, at(30.15), at(30.5)) * (1 - ramp(frame, at(31.8), at(32.1)));
  const pts = BERG.map(([vx, vy], i) => {
    const sx = 540 + (vx - 540) * s, sy = ty + vy * s;
    return `${sx + (HIM[i][0] - sx) * morph},${sy + (HIM[i][1] - sy) * morph}`;
  }).join(" ");
  const chip = (x: number, y: number, txt: string, popAt: number, lit: number, flash = 0) => {
    if (frame < popAt) return null;
    const p = sp(frame - popAt, 12, 200);
    const hot = Math.max(lit, flash);
    const dx = (x - 540) * 1.6 * blow, dy = (y - 1700) * 0.9 * blow;
    return <div key={txt} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${blow * (x > 540 ? 40 : -40)}deg) scale(${p * (1 + 0.15 * flash)})`, opacity: 1 - ramp(blow, 0, 0.6), background: hot > 0.5 ? A : shade(0.9), border: `3px solid ${hot > 0.5 ? PALE : "rgba(255,255,255,0.4)"}`, color: WHITE, borderRadius: 999, padding: "16px 40px", fontSize: 60, fontWeight: 700, whiteSpace: "nowrap" }}>{txt}</div>;
  };
  const flash = (t: number) => ramp(frame, at(t), at(t) + 4) * (1 - ramp(frame, at(t) + 14, at(t) + 22));
  const draw = (a: number, b: number) => 1 - ramp(frame, at(a), at(b));
  const inner = ["taste", "eye", "story", "timing", "voice", "feel"];
  const pos: [number, number][] = [[400, 1400], [700, 1560], [340, 1760], [660, 1940], [430, 2160], [690, 2380]];
  const k = frame - at(30.15);
  return (
    <Blur tint={0.55} amount={1 - reveal}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 3200, transformOrigin: "540px 0px", transform: `translateY(${ty}px) scale(${s})` }}>
        <div style={{ position: "absolute", left: -900, right: -900, top: 1100, height: 2600, background: A2, opacity: 0.94 * (1 - blow) }} />
        <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: 1 - blow }} width={1080} height={3200}>
          <polygon points={TIP} fill={WHITE} />
          <polygon points={MASS} fill={A} />
          <path d="M540 2600 C 540 2000 430 1500 420 890" fill="none" stroke={PALE} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={draw(32.1, 32.55)} />
          <path d="M540 2600 C 560 2000 660 1500 640 990" fill="none" stroke={PALE} strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={draw(32.5, 33.33)} />
          <line x1={-900} x2={1980} y1={1100} y2={1100} stroke={WHITE} strokeWidth={5} opacity={0.7} />
        </svg>
        <div style={{ position: "absolute", top: 450, left: 0, right: 0, textAlign: "center", color: WHITE, fontSize: 40, fontWeight: 700, letterSpacing: 6, opacity: ramp(frame, 6, 14) * (1 - ramp(frame, at(28.0), at(28.4))) }}>WHAT PEOPLE SEE</div>
        {chip(420, 890, "Canva", f(0.3), ramp(frame, at(32.55), at(32.55) + 4), flash(27.23))}
        {chip(640, 990, "Adobe", f(0.55), ramp(frame, at(33.33), at(33.33) + 4), flash(28.53))}
        <div style={{ position: "absolute", top: 1210, left: 0, right: 0, textAlign: "center", color: PALE, fontSize: 40, fontWeight: 700, letterSpacing: 6, opacity: ramp(frame, at(26.0), at(26.0) + 8) * (1 - ramp(frame, at(28.0), at(28.4))) }}>WHAT YOU BRING</div>
        {inner.map((w, i) => chip(pos[i][0], pos[i][1], w, at(26.1) + i * 7, 0, 0))}
      </div>
      {k >= 0 && k < 24 && (
        <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>
          {Array.from({ length: 40 }).map((_, i) => {
            const ang = random(`sh${i}`) * Math.PI * 2, dist = k * (25 + random(`sd${i}`) * 45);
            const cx = 540 + Math.cos(ang) * dist, cy = 840 + Math.sin(ang) * dist, sz = 14 + random(`sz${i}`) * 26;
            return <rect key={i} x={cx - sz / 2} y={cy - sz / 2} width={sz} height={sz} rx={4} fill={[WHITE, A, PALE, GOLD][i % 4]} opacity={1 - k / 24} transform={`rotate(${k * 12 + i * 20} ${cx} ${cy})`} />;
          })}
        </svg>
      )}
      <svg style={{ position: "absolute", left: 0, top: 0, filter: `drop-shadow(0 0 ${10 + 14 * morph}px ${GOLD})` }} width={1080} height={1920}>
        <polygon points={pts} fill="none" stroke={GOLD} strokeWidth={10 + 4 * morph} strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - trace} />
      </svg>
      <Title top={70} at={at(32.1)} size={64}>It flows through the tool.</Title>
      {reveal > 0.5 && <div style={{ position: "absolute", top: 180, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${sp(frame - at(30.6), 12, 190)})` }}><Chip bg={GOLD} fg={INK} size={60}>You are the iceberg.</Chip></div>}
      <Snd at={at(25.5)} name="whoosh" vol={0.4} />
      <Snd at={at(28.0)} name="whoosh" vol={0.3} />
      <Snd at={at(30.15)} name="boom" vol={0.4} dur={30} />
      <Snd at={at(30.15)} name="zap" vol={0.4} />
      <Snd at={at(31.8)} name="zap" vol={0.25} />
    </Blur>
  );
}

/* ── 38.1 my friend (1.5x clip) ─────────────────────────────────────────── */
function FriendScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const t = (sec: number) => f(sec - 0.1); // friend.mp4 time -> local frame (starts 0.1 s in)
  const tk = [0.5, 1.0, 1.2, 1.45, 2.0, 2.5, 3.0, 3.5, 3.85].map(t);
  const x = ease(frame, tk, [918, 756, 770, 880, 860, 840, 830, 810, 790]);
  const y = ease(frame, tk, [576, 507, 500, 350, 380, 400, 520, 490, 470]);
  const r = ease(frame, tk, [80, 80, 85, 175, 175, 175, 175, 175, 175]);
  const ring = ramp(frame, t(0.45), t(0.85));
  const lab = sp(frame - t(0.6), 12, 190);
  const lx = Math.min(Math.max(x - 260, 40), 1080 - 560);
  return (
    <AbsoluteFill>
      <OffthreadVideo src={staticFile("ai/friend.mp4")} startFrom={3} muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.08 - 0.08 * sp(frame, 20, 120)})` }} />
      <AbsoluteFill style={{ background: WHITE, opacity: 1 - ramp(frame, 0, 6) }} />
      <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>
        <circle cx={x} cy={y} r={r} fill="none" stroke={WHITE} strokeWidth={9} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ring} transform={`rotate(-90 ${x} ${y})`} />
      </svg>
      {frame >= t(0.6) && (
        <div style={{ position: "absolute", left: lx, top: y + r + 40, transform: `scale(${lab})`, transformOrigin: "50% 0" }}>
          <div style={{ background: WHITE, borderRadius: 30, padding: "18px 34px", display: "inline-block" }}>
            <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 70, color: INK, lineHeight: 1 }}>My friend</div>
            <div style={{ fontSize: 32, color: A2, fontWeight: 700, marginTop: 8 }}>the producer</div>
          </div>
        </div>
      )}
      <div style={{ position: "absolute", top: 110, right: 60, background: shade(0.8), color: WHITE, borderRadius: 999, padding: "10px 24px", fontSize: 28, fontWeight: 700 }}>1.5×</div>
      <Snd at={0} name="zap" vol={0.24} />
      <Snd at={t(0.6)} name="click" vol={0.4} />
    </AbsoluteFill>
  );
}

/* ── 41.85 his theory: which jobs AI can take ───────────────────────────── */
function JobsScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 41.85, at = (t: number) => f(t - B);
  const rows: { role: string; icon: IconKind; tag: string; inAt: number; tagAt: number; safe?: boolean }[] = [
    { role: "Graphic designer", icon: "brush", tag: "AI can do it", inAt: 2, tagAt: 8 },
    { role: "Programmer", icon: "prompt", tag: "AI can do it", inAt: at(42.33), tagAt: at(42.67) },
    { role: "Producer", icon: "keys", tag: "safe, apparently", inAt: at(43.6), tagAt: at(44.71), safe: true },
  ];
  return (
    <Blur>
      <Kicker top={380}>My friend&apos;s theory</Kicker>
      {rows.map((rw, i) => {
        if (frame < rw.inAt) return null;
        const p = sp(frame - rw.inAt, 15, 170), tp = sp(frame - rw.tagAt, 10, 220);
        const struck = !rw.safe && frame >= rw.tagAt;
        return (
          <div key={rw.role} style={{ position: "absolute", left: 90, width: 900, top: 470 + i * 260, height: 220, borderRadius: 34, background: rw.safe ? WHITE : SURF, border: `2px solid ${LINE}`, display: "flex", alignItems: "center", gap: 30, padding: "0 40px", transform: `translateX(${(1 - p) * 600}px)`, opacity: Math.min(1, p * 1.5) }}>
            <Icon k={rw.icon} size={110} color={rw.safe ? INK : WHITE} accent={rw.safe ? A2 : PALE} />
            <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 60, color: rw.safe ? INK : WHITE, opacity: struck ? 0.5 : 1, textDecoration: struck ? "line-through" : "none", textDecorationColor: DARK.no }}>{rw.role}</div>
            {frame >= rw.tagAt && <div style={{ position: "absolute", right: 30, top: -26, background: rw.safe ? LIGHT.yes : GREY, color: WHITE, borderRadius: 999, padding: "10px 24px", fontSize: 30, fontWeight: 700, transform: `scale(${tp}) rotate(${rw.safe ? -4 : 3}deg)` }}>{rw.tag}</div>}
            {frame >= rw.tagAt && <Snd at={rw.tagAt} name="click" vol={0.4} />}
          </div>
        );
      })}
    </Blur>
  );
}

/* ── 48.1 we'll see next year ───────────────────────────────────────────── */
function YearPop(): React.ReactElement {
  const frame = useCurrentFrame();
  const flip = ramp(frame, f(48.61 - 48.1), f(48.61 - 48.1) + 8);
  return (
    <Pop style={{ left: 0, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
      <div style={{ background: WHITE, borderRadius: 30, width: 300, overflow: "hidden", textAlign: "center" }}>
        <div style={{ background: A2, color: WHITE, fontSize: 28, fontWeight: 700, padding: "10px 0", letterSpacing: 3 }}>CHECK BACK</div>
        <div style={{ height: 150, position: "relative", perspective: 600 }}>
          <div style={{ position: "absolute", inset: 0, fontFamily: SERIF, fontWeight: 700, fontSize: 104, color: INK, lineHeight: "150px", transform: `rotateX(${flip * 90}deg)`, opacity: flip < 1 ? 1 : 0 }}>2026</div>
          <div style={{ position: "absolute", inset: 0, fontFamily: SERIF, fontWeight: 700, fontSize: 104, color: A2, lineHeight: "150px", transform: `rotateX(${(1 - flip) * -90}deg)`, opacity: flip > 0 ? 1 : 0 }}>2027</div>
        </div>
      </div>
      <Snd at={f(48.61 - 48.1)} name="click" vol={0.4} />
    </Pop>
  );
}

/* ── 50.35 one more tool in the box ─────────────────────────────────────── */
const BOX: { k: IconKind; label: string }[] = [
  { k: "pencil", label: "sketch" }, { k: "brush", label: "paint" }, { k: "camera", label: "film" },
  { k: "keys", label: "music" }, { k: "mic", label: "voice" }, { k: "prompt", label: "prompt" },
];
function ToolboxScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 50.35, at = (t: number) => f(t - B);
  const land = at(51.63);
  const pulse = ramp(frame, at(52.89), at(52.89) + 5) * (1 - ramp(frame, at(52.89) + 10, at(52.89) + 18));
  return (
    <Blur>
      <Title top={400}>Same box.<br />New tool.</Title>
      {BOX.map((b, i) => {
        const cx = 110 + (i % 3) * 300, cy = 720 + Math.floor(i / 3) * 330;
        const ai = i === 5;
        const p = ai ? sp(frame - land, 13, 160) : sp(frame - 6 - i * 3, 14, 200);
        return (
          <React.Fragment key={b.label}>
            {ai && <div style={{ position: "absolute", left: cx, top: cy, width: 260, height: 290, borderRadius: 34, border: "4px dashed rgba(255,255,255,0.35)" }} />}
            <div style={{ position: "absolute", left: cx, top: cy, width: 260, height: 290, borderRadius: 34, background: ai ? A : SURF, border: `2px solid ${ai ? PALE : LINE}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, transform: ai ? `translateY(${(1 - p) * -700}px) rotate(${(1 - p) * 30}deg) scale(${1 + 0.08 * pulse})` : `scale(${p * (1 + 0.08 * pulse)})`, opacity: ai && frame < land ? 0 : 1 }}>
              <Icon k={b.k} size={130} />
              <span style={{ color: WHITE, fontSize: 34, fontWeight: 600 }}>{b.label}</span>
            </div>
          </React.Fragment>
        );
      })}
      <Snd at={land + 8} name="click" vol={0.5} />
    </Blur>
  );
}

/* ── 54.0 the desktop: beats, graphics, anything ────────────────────────── */
const PAT = ["1000100010001000", "0000100000001000", "1010101010101010", "0000000100000010"];
const CLICKED: [number, number][] = [[3, 7], [1, 14], [0, 11]];
function DesktopScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 54.0, at = (t: number) => f(t - B);
  const w2 = at(56.69), w3 = at(59.35);
  const step = frame >= 22 ? Math.floor((frame - 22) / 3.5) % 16 : -1;
  const label = frame < w2 ? "Music" : frame < w3 ? "Graphics" : "Anything";
  const lAt = frame < w2 ? 0 : frame < w3 ? w2 : w3;
  const lp = sp(frame - lAt, 14, 180);
  const prompt = "a poster for my first show, warm, grainy";
  const typed = prompt.slice(0, Math.max(0, Math.floor((frame - w3 - 6) * 1.4)));
  const gen = w3 + 40;
  return (
    <Blur>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", fontFamily: SERIF, fontWeight: 600, fontSize: 104, color: WHITE, transform: `translateY(${(1 - lp) * 40}px)`, opacity: Math.min(1, lp * 1.4) }}>{label}</div>
      <Win title="beat studio" x={60} y={360} w={960} h={760} dim={ramp(frame, w2, w2 + 8)}>
        {["kick", "snare", "hats", "clap"].map((row, ri) => (
          <div key={row} style={{ position: "absolute", left: 24, top: 40 + ri * 120, display: "flex", alignItems: "center", gap: 7 }}>
            <span style={{ width: 92, color: DIM, fontSize: 26, fontWeight: 600 }}>{row}</span>
            {PAT[ri].split("").map((b, si) => {
              const clicked = CLICKED.findIndex(([r, s]) => r === ri && s === si);
              const on = b === "1" || (clicked >= 0 && frame >= 6 + clicked * 5);
              const hit = on && si === step;
              return <div key={si} style={{ width: 44, height: 88, borderRadius: 8, background: hit ? WHITE : on ? A : si % 4 === 0 ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.07)", transform: `scaleY(${hit ? 1.08 : 1})` }} />;
            })}
          </div>
        ))}
        {step >= 0 && <div style={{ position: "absolute", left: 140 + step * 51, top: 26, width: 4, height: 480, background: WHITE, opacity: 0.6 }} />}
        <div style={{ position: "absolute", left: 24, right: 24, bottom: 30, height: 150, display: "flex", alignItems: "flex-end", gap: 6 }}>
          {Array.from({ length: 44 }).map((_, i) => <div key={i} style={{ flex: 1, borderRadius: 4, background: i % 11 === 0 ? PALE : "rgba(255,255,255,0.28)", height: 20 + 110 * Math.abs(Math.sin(frame / 4 + i * 0.7)) * (step >= 0 ? 1 : 0.2) }} />)}
        </div>
        {frame < w2 && <Cursor path={[[0, 700, 600], [6, 495 + 7 * 51 - 340, 400], [11, 495 + 14 * 51 - 340, 160], [16, 495 + 11 * 51 - 340, 40], [30, 800, 560]]} clicks={[6, 11, 16]} sound />}
      </Win>
      <Win title="photo editor" x={100} y={520} w={900} h={920} at={w2} dim={ramp(frame, w3, w3 + 8)}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 240, background: GREY, padding: 18 }}>
          {["type", "light", "portrait", "background"].map((l, i) => (
            <div key={l} style={{ height: 70, borderRadius: 12, marginBottom: 12, display: "flex", alignItems: "center", padding: "0 16px", fontSize: 26, color: WHITE, background: i === 1 && frame > w2 + 14 ? A : "rgba(255,255,255,0.07)" }}>{l}</div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 270, top: 30, width: 600, height: 800, background: A2, borderRadius: 8, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: ease(frame, [w2 + 16, w2 + 40], [-300, 260]), top: 60, width: 360, height: 360, borderRadius: 180, background: GOLD, opacity: 0.85 }} />
          <div style={{ position: "absolute", left: 190, top: 250, width: 220, height: 260, borderRadius: "110px 110px 90px 90px", background: LIGHT.page }} />
          <div style={{ position: "absolute", left: 90, top: 520, width: 420, height: 400, borderRadius: "200px 200px 0 0", background: LIGHT.page }} />
          <svg style={{ position: "absolute", left: 0, top: 0 }} width={600} height={800}><path d="M60 700 C 180 600 300 760 540 640" fill="none" stroke={PALE} strokeWidth={18} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - ramp(frame, w2 + 44, w2 + 64)} /></svg>
        </div>
        {frame >= w2 && frame < w3 && <Cursor path={[[w2, 600, 700], [w2 + 12, 120, 140], [w2 + 16, 120, 140], [w2 + 40, 640, 220], [w2 + 44, 330, 760], [w2 + 64, 810, 680]]} clicks={[w2 + 13, w2 + 44]} />}
      </Win>
      <Win title="prompt" x={140} y={700} w={860} h={860} at={w3}>
        <div style={{ position: "absolute", left: 30, right: 30, top: 30, height: 130, borderRadius: 20, background: "rgba(255,255,255,0.07)", border: `3px solid ${frame > gen - 4 ? A : LINE}`, padding: "20px 26px", fontSize: 36, color: WHITE, lineHeight: 1.25 }}>
          {typed}<span style={{ opacity: frame % 14 < 7 ? 1 : 0, color: PALE }}>|</span>
        </div>
        {[0, 1, 2, 3].map((i) => {
          const p = sp(frame - gen - i * 3, 14, 170);
          const hue = [GOLD, A, PALE, LIGHT.yes][i];
          return frame >= gen + i * 3 ? (
            <div key={i} style={{ position: "absolute", left: 30 + (i % 2) * 405, top: 190 + Math.floor(i / 2) * 300, width: 385, height: 280, borderRadius: 18, background: i === 1 ? LIGHT.page : INK, overflow: "hidden", transform: `scale(${p})`, opacity: Math.min(1, p * 1.5) }}>
              <div style={{ position: "absolute", left: 40 + random(`gx${i}`) * 180, top: 40, width: 150, height: 150, borderRadius: 75, background: hue }} />
              <div style={{ position: "absolute", left: 30, bottom: 30, width: 200, height: 20, borderRadius: 10, background: i === 1 ? INK : WHITE }} />
              <div style={{ position: "absolute", left: 30, bottom: 62, width: 280, height: 30, borderRadius: 10, background: i === 1 ? INK : WHITE, opacity: 0.85 }} />
            </div>
          ) : null;
        })}
      </Win>
      <Snd at={gen} name="whoosh" vol={0.35} />
    </Blur>
  );
}

/* ── 64.6 engineer: code by voice ───────────────────────────────────────── */
const CODE: [string, string][] = [
  ["export async function signIn(email) {", WHITE],
  ["  const user = await db.users.find(email);", DIM],
  ["  if (!user) return invite(email);", DIM],
  ["  return session.start(user);", DIM],
  ["}", WHITE],
  ["", WHITE],
  ["test(\"sign-in works\")      passed", DARK.yes],
  ["deploy(\"production\")       live", PALE],
];
function EngineerScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 64.6, at = (t: number) => f(t - B);
  const said = "add sign-in, test it, ship it";
  const typed = said.slice(0, Math.max(0, Math.floor((frame - at(64.9)) * 0.9)));
  const codeAt = at(66.4);
  const talking = (frame > at(64.65) && frame < at(65.4)) || (frame > at(65.87) && frame < at(67.6)) ? 1 : 0.15;
  return (
    <Blur>
      <Kicker top={170}>I&apos;m an engineer</Kicker>
      <Title top={225} size={96}>Code, by voice.</Title>
      <Win title="editor" x={60} y={430} w={960} h={900}>
        {CODE.map(([line, color], i) => {
          const p = ramp(frame, codeAt + i * 3, codeAt + i * 3 + 5);
          return (
            <div key={i} style={{ position: "absolute", left: 24, top: 30 + i * 62, display: "flex", gap: 22, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 29, opacity: p, transform: `translateX(${(1 - p) * 30}px)` }}>
              <span style={{ color: "rgba(255,255,255,0.3)", width: 34, textAlign: "right" }}>{i + 1}</span>
              <span style={{ color, whiteSpace: "pre" }}>{line}</span>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 24, right: 24, bottom: 24, height: 110, borderRadius: 20, background: "rgba(255,255,255,0.07)", display: "flex", alignItems: "center", gap: 20, padding: "0 26px" }}>
          <div style={{ width: 62, height: 62, borderRadius: 31, background: A, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon k="mic" size={44} /></div>
          <span style={{ color: WHITE, fontSize: 34 }}>{typed}</span>
        </div>
      </Win>
      <div style={{ position: "absolute", left: 120, right: 120, top: 1390, height: 150, display: "flex", alignItems: "center", gap: 8 }}>
        {Array.from({ length: 40 }).map((_, i) => <div key={i} style={{ flex: 1, borderRadius: 6, background: PALE, height: 14 + 120 * talking * Math.abs(Math.sin(frame / 3 + i * 0.9) * Math.sin(frame / 7 + i * 0.3)) }} />)}
      </div>
    </Blur>
  );
}

/* ── 68.25 every field ──────────────────────────────────────────────────── */
const FIELDS = ["Design", "Music", "Film", "Code", "Writing", "Marketing", "Law", "Medicine", "Teaching"];
function FieldsScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 68.25, at = (t: number) => f(t - B);
  return (
    <Blur>
      <Title top={380}>Every field,<br />out loud.</Title>
      {FIELDS.map((fl, i) => {
        const p = sp(frame - 3 - i * 2, 14, 200);
        const lit = ramp(frame, at(69.35) + i * 2, at(69.35) + i * 2 + 4);
        return (
          <div key={fl} style={{ position: "absolute", left: 90 + (i % 3) * 305, top: 690 + Math.floor(i / 3) * 230, width: 285, height: 205, borderRadius: 30, background: lit > 0.5 ? A : SURF, border: `2px solid ${lit > 0.5 ? PALE : LINE}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, transform: `scale(${p * (1 + 0.06 * lit)})` }}>
            <Icon k="mic" size={64} />
            <span style={{ color: WHITE, fontSize: 38, fontWeight: 600 }}>{fl}</span>
          </div>
        );
      })}
    </Blur>
  );
}

/* ── 70.6 his voice becomes things, collapses, big bang ─────────────────── */
const MOUTH = { x: 540, y: 800 }; // in the raw frame; Shell zooms around (540, 538)
const ZOOM_O = 538;
const THINGS: { k: IconKind; label: string; t: number; x: number; y: number }[] = [
  { k: "keys", label: "a song", t: 71.35, x: 230, y: 430 },
  { k: "brush", label: "a poster", t: 71.65, x: 850, y: 470 },
  { k: "prompt", label: "an app", t: 71.93, x: 220, y: 1000 },
  { k: "camera", label: "a film", t: 72.2, x: 860, y: 980 },
];
function BangScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const B = 70.6, at = (t: number) => f(t - B);
  const zoom = interpolate(frame, [at(73.0), at(73.78)], [1, 1.16], CL);
  const P = { x: MOUTH.x, y: ZOOM_O + (MOUTH.y - ZOOM_O) * zoom };
  const pull = ease(frame, [at(73.05), at(73.72)], [0, 1]);
  const bang = at(73.78);
  const since = frame - bang;
  const dark = since < 0 ? ramp(frame, at(70.65), at(70.65) + 8) * (0.2 + 0.4 * pull) : 0;
  const waves: React.ReactElement[] = [];
  for (let w = 0; w < 14; w++) {
    const born = at(70.65) + w * 7;
    const age = frame - born;
    if (age < 0 || age > 30 || born > at(73.75)) continue;
    const rr = 50 + age * 16 * (1 - pull);
    waves.push(<circle key={w} cx={P.x} cy={P.y} r={rr} fill="none" stroke={WHITE} strokeWidth={6} strokeDasharray="40 26" opacity={(1 - age / 30) * 0.8 * (1 - pull)} />);
  }
  const core = frame >= at(73.0) && since < 0 ? ramp(frame, at(73.0), bang) : 0;
  const flash = since >= 0 ? ramp(since, 2, 8) * (1 - ramp(frame, d - 14, d)) : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: shade(dark) }} />
      <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>{waves}</svg>
      {THINGS.map((th) => {
        if (frame < at(th.t) || since >= 0) return null;
        const p = sp(frame - at(th.t), 13, 150);
        const bob = Math.sin((frame - at(th.t)) / 6) * 10;
        const x = P.x + (th.x - P.x) * p * (1 - pull), y = P.y + (th.y - P.y) * p * (1 - pull) + bob * (1 - pull);
        return (
          <div key={th.label} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${(0.3 + 0.7 * p) * (1 - pull * 0.9)}) rotate(${pull * 180}deg)`, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ width: 170, height: 170, borderRadius: 36, background: SURF, border: `3px solid ${PALE}`, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon k={th.k} size={110} /></div>
            <Chip bg={WHITE} fg={INK} size={30}>{th.label}</Chip>
            <Snd at={at(th.t)} name="click" vol={0.35} />
          </div>
        );
      })}
      {core > 0 && <div style={{ position: "absolute", left: P.x, top: P.y, width: 40 + 140 * core, height: 40 + 140 * core, transform: "translate(-50%,-50%)", borderRadius: 999, background: "radial-gradient(circle, #FFFFFF 30%, rgba(214,222,242,0.6) 55%, rgba(214,222,242,0) 72%)", opacity: 0.4 + 0.6 * core }} />}
      {since >= 0 && (
        <>
          <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>
            <circle cx={P.x} cy={P.y} r={since * 110} fill="none" stroke={WHITE} strokeWidth={30 * (1 - ramp(since, 0, 12))} opacity={1 - ramp(since, 6, 14)} />
            {Array.from({ length: 70 }).map((_, i) => {
              const ang = random(`a${i}`) * Math.PI * 2, spd = 40 + random(`s${i}`) * 90;
              const r1 = since * spd, r0 = Math.max(0, r1 - 120);
              return <line key={i} x1={P.x + Math.cos(ang) * r0} y1={P.y + Math.sin(ang) * r0} x2={P.x + Math.cos(ang) * r1} y2={P.y + Math.sin(ang) * r1} stroke={i % 5 === 0 ? GOLD : i % 3 === 0 ? PALE : WHITE} strokeWidth={4 + random(`w${i}`) * 8} strokeLinecap="round" />;
            })}
          </svg>
          <AbsoluteFill style={{ background: WHITE, opacity: flash }} />
        </>
      )}
      <Snd at={at(73.05)} name="whoosh" vol={0.5} />
      <Snd at={bang} name="boom" vol={0.9} dur={40} />
      <Snd at={bang} name="zap" vol={0.3} />
    </AbsoluteFill>
  );
}

/* ── 75.0 summary: off the spectrum, into the mosaic, one gold piece ────── */
function SummaryScene(): React.ReactElement {
  const frame = useCurrentFrame();
  const B = 75.0, at = (t: number) => f(t - B);
  const ends = frame > at(76.16) && frame < at(77.6) ? 0.5 + 0.5 * Math.sin((frame - at(76.16)) / 2.5) : 0;
  const marker = ease(frame, [0, at(75.9), at(76.5), at(77.1)], [0, -1, 1, 0]);
  const squeeze = ease(frame, [at(77.82), at(78.7)], [0, 1]);
  const you = sp(frame - at(78.84), 11, 160);
  const one = sp(frame - at(79.22), 13, 180);
  const CELL = 150, X0 = -60, Y0 = 210; // gold piece = cols 3-4, rows 4-5 -> centre (540, 960)
  const tiles: React.ReactElement[] = [];
  if (frame >= at(78.84))
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 8; c++) {
        if ((c === 3 || c === 4) && (r === 4 || r === 5)) continue;
        const dist = Math.hypot(c - 3.5, r - 4.5);
        const p = sp(frame - at(78.84) - dist * 2, 14, 190);
        const col = [GREY, A2, A, SURF][Math.floor(random(`m${c}-${r}`) * 4)];
        tiles.push(<div key={`${c}-${r}`} style={{ position: "absolute", left: X0 + c * CELL + 7, top: Y0 + r * CELL + 7, width: CELL - 14, height: CELL - 14, borderRadius: 22, background: col, transform: `scale(${p})`, opacity: 0.92 - 0.35 * ramp(frame, at(79.22), at(79.22) + 8) }} />);
      }
  return (
    <Blur tint={0.72}>
      <Title top={560} out={at(77.7)}>Wherever you stand</Title>
      {tiles}
      <div style={{ position: "absolute", left: 150, top: 900 }}>
        <Spectrum w={780} marker={marker} litL={Math.max(ends, near(marker, -1))} litR={Math.max(ends, near(marker, 1))} squeeze={squeeze} />
      </div>
      {frame >= at(78.84) && (
        <div style={{ position: "absolute", left: 540 - 143, top: 960 - 143, width: 286, height: 286, borderRadius: 40, background: GOLD, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${you * (1 + 0.03 * Math.sin(frame / 5))}) rotate(${(1 - you) * 20}deg)` }}>
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 120, color: INK }}>you</span>
        </div>
      )}
      {frame >= at(79.22) && <div style={{ position: "absolute", top: 1180, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${one})` }}><Chip bg={WHITE} fg={INK} size={72}>You are unique.</Chip></div>}
      <Snd at={at(78.84)} name="click" vol={0.5} />
      <Snd at={at(77.82)} name="whoosh" vol={0.35} />
    </Blur>
  );
}

/* ── 0.0 cover: the first frame is the thumbnail ─────────────────────── */
function Cover(): React.ReactElement {
  const frame = useCurrentFrame();
  const { durationInFrames: d } = useVideoConfig();
  const out = ramp(frame, d - 7, d);
  const punch = 1 + 0.04 * ramp(frame, 0, d);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - out, transform: `scale(${punch * (1 - 0.15 * out)})` }}>
      <div style={{ background: WHITE, borderRadius: 40, padding: "26px 48px 34px", textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: 132, lineHeight: 1.02, color: INK }}>
        AI will take<br />your <span style={{ background: A2, color: WHITE, borderRadius: 26, padding: "0 24px" }}>job</span>
      </div>
    </AbsoluteFill>
  );
}

/* ── small overlays on the face ─────────────────────────────────────────── */
const Note = ({ children }: { children: React.ReactNode }) => <div style={{ background: WHITE, color: INK, borderRadius: 28, padding: "18px 34px", fontFamily: SERIF, fontWeight: 600, fontSize: 60, lineHeight: 1.05 }}>{children}</div>;
function ToolRow(): React.ReactElement {
  return (
    <Pop style={{ left: 0, right: 0, top: 150, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", gap: 18, background: shade(0.86), borderRadius: 40, padding: 22 }}>
        {(["pencil", "brush", "keys", "prompt"] as IconKind[]).map((k) => <div key={k} style={{ width: 130, height: 130, borderRadius: 26, background: k === "prompt" ? A : SURF, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon k={k} size={96} /></div>)}
      </div>
    </Pop>
  );
}

export function AiTool(): React.ReactElement {
  return (
    <Shell c={C}>
      <At from={0} to={2.05} name="Cover"><Cover /></At>
      <At from={3.6} to={6.7} name="Is this you"><Pop style={{ left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}><Note>Is this you?</Note></Pop></At>
      <At from={6.85} to={10.95} name="Spectrum"><SpectrumScene /></At>
      <At from={11.0} to={13.3} name="Mini spectrum: panic"><MiniSpectrum B={11.0} /></At>
      <At from={13.35} to={17.75} name="Designer"><DesignerScene /></At>
      <At from={20.6} to={23.8} name="Not your tool"><Pop style={{ left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}><Note>You are not your tool.</Note></Pop></At>
      <At from={23.95} to={34.1} name="Iceberg"><IcebergScene /></At>
      <At from={34.3} to={37.9} name="Mini spectrum: pride"><MiniSpectrum B={34.3} switchAt={36.01} /></At>
      <At from={38.1} to={41.85} name="Friend"><FriendScene /></At>
      <At from={41.85} to={46.2} name="Jobs"><JobsScene /></At>
      <At from={48.1} to={50.3} name="2027"><YearPop /></At>
      <At from={50.35} to={53.95} name="Toolbox"><ToolboxScene /></At>
      <At from={54.0} to={61.65} name="Desktop"><DesktopScene /></At>
      <At from={64.6} to={68.2} name="Engineer"><EngineerScene /></At>
      <At from={68.25} to={70.6} name="Fields"><FieldsScene /></At>
      <At from={70.6} to={75.0} name="Big bang"><BangScene /></At>
      <At from={75.0} to={80.4} name="Summary"><SummaryScene /></At>
      <At from={80.5} to={83.4} name="Tool row"><ToolRow /></At>
    </Shell>
  );
}
