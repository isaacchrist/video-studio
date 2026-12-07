/**
 * Talking-head kit: a vertical founder clip with kinetic captions, a 3-part progress
 * bar, mosaic-tile transitions, chapter cards, real-screen cards and an end card.
 * A new video only writes a ThConfig plus its own b-roll scenes (see the
 * talking-head-video skill). Everything here is reusable; scenes are not.
 */
import React, { useEffect, useState } from "react";
import {
  AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, continueRender, delayRender,
  interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { loadBrandFonts } from "../fonts";
import { TezeraLogo } from "../components/TezeraLogo";

/* ── tokens + helpers ───────────────────────────────────────────────────── */
export const INK = "#0D0C23";
export const NAVY = "#0F2240";
export const ORANGE = "#DF592F"; // old brand accent: kept only for the founder video
/** App palette (sources/tezera/frontend/src/app/app/tap.css --t-*): LIGHT for white grounds, DARK for overlays. */
export const LIGHT = { page: "#EDEDF0", surface: "#FFFFFF", grey: "#E9E9EE", line: "#DCDCE3", text: "#0D0C23", dim: "#6B6B78", action: "#0B1F52", pale: "#E6EBF7", tint: "#F1F4FB", yes: "#00A677", no: "#DC2626", great: "#8A6410" };
export const DARK = { page: "#0F0F11", surface: "#151517", grey: "#1C1C20", line: "#2A2A30", text: "#F4F4F5", dim: "#9A9AA3", action: "#2A4BA8", paleText: "#D6DEF2", yes: "#22C55E", no: "#F87171", great: "#E2B448" };
export const COOL = "#F6F6F7";
export const WHITE = "#FFFFFF";
export const MUTED = "#737373";
export const SERIF = '"Recoleta", Georgia, serif';
export const SANS = '"DM Sans", -apple-system, sans-serif';
export const FPS = 30;
export const f = (s: number) => Math.round(s * FPS);
export const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);
export const ramp = (frame: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(frame, [a, b], [from, to], { ...CL, easing: EASE });
export const pill = (bg: string, fg: string): React.CSSProperties => ({ background: bg, color: fg, borderRadius: 999, padding: "14px 28px", fontSize: 34, fontWeight: 600, whiteSpace: "nowrap" });

/* ── config ─────────────────────────────────────────────────────────────── */
export type Word = { t: string; s: number; e: number };
export type Mode = "talk" | "split" | "full" | "card";
export type Chapter = { at: number; dur: number; n: string; title: string; sub: string };
export interface ThConfig {
  src: string; // in public/
  videoEnd: number; // source duration (s)
  endAt: number; // end card starts (s)
  total: number; // composition length (s)
  words: Word[];
  keyWords: string[]; // set in Recoleta, as Whisper wrote them (with punctuation)
  parts: { from: number; to: number; label: string }[];
  chapters: Chapter[]; // tile-wipe cards; ~3-4 s reads well (1.2 s was too fast). A chapter at 0 replaces the opener.
  progress?: boolean; // top progress bars (off: looked like a status video)
  scenes: { from: number; to: number; mode: Exclude<Mode, "talk"> }[]; // b-roll windows: drives caption position
  zoom: [number, number][]; // [sec, scale] punch-in keys
  name?: { from: number; to: number; name: string; role: string };
  tagline: React.ReactNode;
  opener?: boolean; // false: no tile wipe at 0 (open straight on a cover)
  captionsFrom?: number; // captions start here (s), e.g. after a cover title
}
const modeAt = (c: ThConfig, t: number): Mode => {
  if (t >= c.endAt) return "card";
  if (c.chapters.some((ch) => t >= ch.at && t < ch.at + ch.dur)) return "full"; // captions stay on, at the bottom
  if (t < 0.6 && c.opener !== false && !c.chapters.some((ch) => ch.at === 0)) return "card";
  return c.scenes.find((s) => t >= s.from && t < s.to)?.mode ?? "talk";
};

/** Shell: footage, captions, progress, chapters, opener, end card. Put b-roll scenes in children (use <At>). */
export function Shell({ c, children }: { c: ThConfig; children: React.ReactNode }): React.ReactElement {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => { loadBrandFonts().then(() => continueRender(handle)); }, [handle]);
  return (
    <AbsoluteFill style={{ backgroundColor: INK, fontFamily: SANS }}>
      <Speaker c={c} />
      <SplitScrim c={c} />
      {c.name && <At from={c.name.from} to={c.name.to} name="Name"><NameTag name={c.name.name} role={c.name.role} /></At>}
      {children}
      <PartChip c={c} />
      {c.progress && <Progress c={c} />}
      {c.opener !== false && !c.chapters.some((ch) => ch.at === 0) && <At from={0} to={0.8} name="Open"><TileWipe /></At>}
      {c.chapters.map((ch) => <At key={ch.n} from={ch.at} to={ch.at + ch.dur} name={`Chapter ${ch.n}`}><ChapterCard {...ch} /></At>)}
      {c.total > c.endAt && <At from={c.endAt} to={c.total} name="End"><EndCard tagline={c.tagline} /></At>}
      <Captions c={c} />
    </AbsoluteFill>
  );
}
export const At = ({ from, to, name, children }: { from: number; to: number; name: string; children: React.ReactNode }) => (
  <Sequence from={f(from)} durationInFrames={f(to) - f(from)} name={name}>{children}</Sequence>
);

/* ── footage ────────────────────────────────────────────────────────────── */
function Speaker({ c }: { c: ThConfig }): React.ReactElement {
  const t = useCurrentFrame() / FPS;
  const scale = interpolate(t, c.zoom.map((z) => z[0]), c.zoom.map((z) => z[1]), CL);
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: "50% 28%" }}>
      <Sequence durationInFrames={f(c.videoEnd)}>
        <OffthreadVideo src={staticFile(c.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </Sequence>
    </AbsoluteFill>
  );
}
function SplitScrim({ c }: { c: ThConfig }): React.ReactElement {
  const frame = useCurrentFrame();
  const on = c.scenes.filter((s) => s.mode === "split").reduce((m, s) => Math.max(m, Math.min(ramp(frame, f(s.from), f(s.from) + 8), 1 - ramp(frame, f(s.to) - 8, f(s.to)))), 0);
  return <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(13,12,35,0) 30%, rgba(13,12,35,${0.72 * on}) 62%)` }} />;
}

/* ── kinetic captions ───────────────────────────────────────────────────── */
type Group = { words: Word[]; start: number; end: number };
function groups(words: Word[]): Group[] {
  const out: Group[] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    if (!next || cur.length >= 3 || /[.,?!]$/.test(w.t) || next.s - w.e > 0.35) {
      out.push({ words: cur, start: cur[0].s, end: w.e });
      cur = [];
    }
  });
  return out;
}
function Captions({ c }: { c: ThConfig }): React.ReactElement | null {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const [gs] = useState(() => groups(c.words));
  const [key] = useState(() => new Set(c.keyWords));
  const mode = modeAt(c, t);
  if (mode === "card" || t < (c.captionsFrom ?? 0)) return null;
  const gi = gs.findIndex((g, i) => t >= g.start - 0.05 && t < (gs[i + 1]?.start ?? 999) - 0.05);
  if (gi < 0 || t > gs[gi].end + 0.7) return null;
  const g = gs[gi];
  if (g.start < (c.captionsFrom ?? 0) - 0.1) return null; // a line the cover already showed
  const local = frame - f(g.start - 0.05);
  const pop = spring({ frame: local, fps: FPS, config: { damping: 14, stiffness: 220, mass: 0.6 } });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: mode === "talk" ? 1330 : 1712, display: "flex", justifyContent: "center" }}>
      <div style={{ transform: `translateY(${(1 - pop) * 40}px) scale(${0.86 + 0.14 * pop})`, opacity: Math.min(1, local / 3), background: LIGHT.surface, borderRadius: 26, padding: "14px 20px 16px", display: "flex", gap: 4, alignItems: "baseline", maxWidth: 980, flexWrap: "wrap", justifyContent: "center" }}>
        {g.words.map((w, i) => {
          const active = t >= w.s && t < (g.words[i + 1]?.s ?? g.end + 0.25);
          const k = key.has(w.t);
          const p = ramp(frame, f(w.s), f(w.s) + 5);
          return (
            <span key={i} style={{ fontFamily: k ? SERIF : SANS, fontWeight: 600, fontSize: k ? 74 : 62, lineHeight: 1.05, color: active ? WHITE : LIGHT.text, background: active ? LIGHT.action : "transparent", borderRadius: 14, padding: "0 12px", opacity: 0.45 + 0.55 * p, transform: `translateY(${(1 - p) * 10}px)`, display: "inline-block" }}>
              {w.t.replace(/[.,]$/, "")}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* ── progress + part chip ───────────────────────────────────────────────── */
function Progress({ c }: { c: ThConfig }): React.ReactElement | null {
  const t = useCurrentFrame() / FPS;
  if (t >= c.endAt) return null;
  return (
    <div style={{ position: "absolute", top: 44, left: 48, right: 48, display: "flex", gap: 10 }}>
      {c.parts.map((p, i) => (
        <div key={i} style={{ flex: p.to - p.from, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.32)", overflow: "hidden" }}>
          <div style={{ width: `${interpolate(t, [p.from, p.to], [0, 100], CL)}%`, height: "100%", background: LIGHT.action }} />
        </div>
      ))}
    </div>
  );
}
function PartChip({ c }: { c: ThConfig }): React.ReactElement | null {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  if (modeAt(c, t) === "card") return null;
  const i = c.parts.findIndex((p) => t >= p.from && t < p.to);
  if (i < 0) return null;
  const ch = c.chapters.find((x) => x.at === c.parts[i].from);
  const lead = ch ? f(ch.dur) + 2 : 20;
  const inP = ramp(frame, f(c.parts[i].from) + lead, f(c.parts[i].from) + lead + 12);
  return (
    <div style={{ position: "absolute", top: 76, left: 48, opacity: inP, transform: `translateX(${(1 - inP) * -30}px)`, display: "flex", alignItems: "center", gap: 12, background: "rgba(13,12,35,0.82)", color: WHITE, borderRadius: 999, padding: "10px 22px 10px 12px", fontSize: 28, fontWeight: 600 }}>
      <span style={{ background: LIGHT.action, borderRadius: 999, padding: "2px 12px", fontSize: 24 }}>0{i + 1}</span>
      {c.parts[i].label}
    </div>
  );
}

/* ── mosaic tiles (transitions) ─────────────────────────────────────────── */
const COLS = 6, ROWS = 11, TW = 1080 / COLS, TH = 1920 / ROWS;
const tileColor = (c: number, r: number) => (random(`c${c}-${r}`) < 0.12 ? DARK.action : random(`d${c}-${r}`) < 0.5 ? LIGHT.action : INK);
/** p(delay) -> 0..1 tile size. Delay runs diagonally, top-left first. */
export function Tiles({ p }: { p: (delay: number) => number }): React.ReactElement {
  const tiles: React.ReactElement[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const s = p((c + r) * 0.75 + random(`j${c}-${r}`) * 2);
      tiles.push(
        <div key={`${c}-${r}`} style={{ position: "absolute", left: c * TW, top: r * TH, width: TW + 1, height: TH + 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: `${s * 101}%`, height: `${s * 101}%`, background: tileColor(c, r), borderRadius: (1 - s) * 30 }} />
        </div>,
      );
    }
  return <AbsoluteFill>{tiles}</AbsoluteFill>;
}
function TileWipe(): React.ReactElement {
  const frame = useCurrentFrame();
  return <Tiles p={(d) => 1 - ramp(frame, d, d + 7)} />;
}
function ChapterCard({ at, n, title, sub }: Chapter): React.ReactElement {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const out = durationInFrames - 22;
  const covered = at === 0; // opener: start fully tiled
  const hold = ramp(frame, 14, 30) * (1 - ramp(frame, out - 10, out));
  const tile = (d: number) => {
    const breathe = 1 - 0.16 * hold * (0.5 + 0.5 * Math.sin(frame / 8 + d * 1.9));
    if (frame >= out) return (1 - ramp(frame, out + d * 0.55, out + d * 0.55 + 7)) * breathe;
    return (covered ? 1 : ramp(frame, d * 0.6, d * 0.6 + 7)) * breathe;
  };
  const textOut = 1 - ramp(frame, out - 6, out + 2);
  const words = title.split(" ");
  const drift = interpolate(frame, [0, durationInFrames], [0, -24], CL);
  return (
    <AbsoluteFill>
      <Tiles p={tile} />
      <div style={{ position: "absolute", left: 50, right: 50, top: 640, height: 600, borderRadius: 40, background: INK, opacity: 0.9 * Math.min(ramp(frame, 6, 16), textOut) }} />
      <AbsoluteFill style={{ justifyContent: "center", padding: "0 90px", opacity: textOut, transform: `translateY(${drift}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 200, color: LIGHT.action, lineHeight: 1, transform: `translateY(${(1 - ramp(frame, 8, 20)) * 60}px)`, opacity: ramp(frame, 8, 16) }}>{n}</div>
          <div style={{ height: 10, borderRadius: 5, background: LIGHT.action, width: ramp(frame, 20, 44) * 260 }} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0 34px", marginTop: 14 }}>
          {words.map((w, i) => {
            const p = spring({ frame: frame - 16 - i * 6, fps: FPS, config: { damping: 15, stiffness: 140 } });
            return <span key={i} style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 132, color: WHITE, lineHeight: 1.05, display: "inline-block", opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 70}px)` }}>{w}</span>;
          })}
        </div>
        <div style={{ fontSize: 34, color: "rgba(255,255,255,0.78)", marginTop: 30, textTransform: "uppercase", fontWeight: 600, letterSpacing: 4 + ramp(frame, 30, 70) * 4, opacity: ramp(frame, 30, 42) }}>{sub}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/* ── scene wrappers ─────────────────────────────────────────────────────── */
/** Full-bleed b-roll. enter "box" grows from a centre tile; "tiles" uncovers through the mosaic. */
/** exit "none" + the next scene's enter "none" = a match cut (same object in the same place). */
export function Full({ dur, bg = WHITE, enter = "box", exit = "fade", children }: { dur: number; bg?: string; enter?: "box" | "tiles" | "none"; exit?: "fade" | "none"; children: React.ReactNode }): React.ReactElement {
  const frame = useCurrentFrame();
  const inP = enter === "none" ? 1 : ramp(frame, 0, 11);
  const outP = exit === "none" ? 0 : ramp(frame, dur - 8, dur);
  const inset = (1 - inP) * 46;
  return (
    <AbsoluteFill style={{ opacity: 1 - outP, transform: `translateY(${outP * -60}px)` }}>
      <AbsoluteFill style={{ background: bg, clipPath: enter === "box" ? `inset(${inset}% ${inset * 0.6}% ${inset}% ${inset * 0.6}% round ${40 * (1 - inP)}px)` : undefined }}>{children}</AbsoluteFill>
      {enter === "tiles" && frame < 22 && <Tiles p={(d) => 1 - ramp(frame, d * 0.7, d * 0.7 + 6)} />}
    </AbsoluteFill>
  );
}

export const CARD = { x: 60, y: 690, w: 960, h: 930, head: 88 };
/** Card over the torso: the face stays visible above it. */
export function SplitCard({ dur, step, label, children }: { dur: number; step: React.ReactNode; label: string; children: React.ReactNode }): React.ReactElement {
  const frame = useCurrentFrame();
  const inS = spring({ frame, fps: FPS, config: { damping: 18, stiffness: 160 } });
  const outP = ramp(frame, dur - 8, dur);
  return (
    <div style={{ position: "absolute", left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: 34, background: WHITE, overflow: "hidden", transform: `translateY(${(1 - inS) * 260 + outP * 140}px) scale(${0.94 + 0.06 * inS})`, opacity: Math.min(1, frame / 5) * (1 - outP), border: "1px solid rgba(0,0,0,0.1)" }}>
      <div style={{ height: CARD.head, display: "flex", alignItems: "center", gap: 16, padding: "0 30px", borderBottom: "1px solid #E5E5E5" }}>
        <span style={{ width: 44, height: 44, borderRadius: 12, background: LIGHT.action, color: WHITE, fontWeight: 600, fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center" }}>{step}</span>
        <span style={{ fontSize: 32, fontWeight: 600, color: INK }}>{label}</span>
        <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, color: MUTED, fontSize: 24, fontWeight: 500 }}><TezeraLogo size={30} variant="mono" color={INK} /> tezera</span>
      </div>
      <div style={{ position: "relative", height: CARD.h - CARD.head, overflow: "hidden", background: "#FAFAFA" }}>{children}</div>
    </div>
  );
}

/** [focusX, focusY, zoom]; zoom 1 = image width fills the card. Keep zoom <= 1.2 or the screen's left edge is cut. */
export type Pan = [number, number, number];
export function PannedShot({ src, w, h, from, to, dur, overlay }: { src: string; w: number; h: number; from: Pan; to: Pan; dur: number; overlay?: (map: (nx: number, ny: number) => [number, number], k: number) => React.ReactNode }): React.ReactElement {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, dur], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const [fx, fy, z] = from.map((v, i) => v + (to[i] - v) * p);
  const VW = CARD.w, VH = CARD.h - CARD.head;
  const dw = VW * z, dh = (dw * h) / w;
  const left = Math.min(0, Math.max(VW - dw, VW / 2 - fx * dw));
  const top = dh <= VH ? (VH - dh) / 2 : Math.min(0, Math.max(VH - dh, VH / 2 - fy * dh));
  return (
    <>
      <Img src={staticFile(src)} style={{ position: "absolute", left, top, width: dw, height: dh }} />
      {overlay?.((nx, ny) => [left + nx * dw, top + ny * dh], dw / w)}
    </>
  );
}
/** Real Tezera screen in a split card. `shot` is a key of TOUR (public/tour/). */
export function ScreenCard({ dur, step, label, shot, from, to }: { dur: number; step: React.ReactNode; label: string; shot: keyof typeof TOUR; from: Pan; to: Pan }): React.ReactElement {
  const [w, h] = TOUR[shot];
  return <SplitCard dur={dur} step={step} label={label}><PannedShot src={`tour/${shot}.png`} w={w} h={h} from={from} to={to} dur={dur} /></SplitCard>;
}

/** Real screens of the Zellora demo hire (Associate Account Manager), from /tour. Size in px. */
export const TOUR = {
  describe: [1400, 942], // "Describe your ideal hire": record / type / upload
  questions: [1400, 890], // AI follow-up question, multiple choice
  ideal: [1400, 1469], // ideal-hire profile, outcomes, scoring criteria
  evaluation: [1400, 1005], // hiring stages + pass thresholds
  ranked: [1400, 799], // applicant table, match % column (row 1 at y 0.235)
  candidate: [1400, 1614], // Oluwaseun 88% match, strengths, video response, criteria scores
  schedule: [1038, 918], // "Set up interview": candidate picks a time
  debrief: [1075, 1070], // AI interview debrief
  board: [1340, 920], // pipeline board, Hired column (Zainab, y 0.35 x 0.24)
  decision: [1400, 938], // "Needs your decision" list
  "m-job": [585, 1266], // phone: public job page
  "m-details": [585, 1266], // phone: apply, about you
  "m-questions": [585, 1266], // phone: screening answers
  "m-book": [585, 1266], // phone: pick interview slot
  "m-booked": [585, 1266], // phone: "You're all set"
} as const;
export function Phone({ shot, width = 300, style }: { shot: keyof typeof TOUR; width?: number; style?: React.CSSProperties }): React.ReactElement {
  const h = (width * 1266) / 585;
  return (
    <div style={{ width: width + 24, padding: 12, borderRadius: 52, background: INK, ...style }}>
      <div style={{ borderRadius: 40, overflow: "hidden", height: h }}><Img src={staticFile(`tour/${shot}.png`)} style={{ width, height: h, display: "block" }} /></div>
    </div>
  );
}

/** Pops in (spring) at local frame `at`. */
export const Sticker = ({ at, children, style }: { at: number; children: React.ReactNode; style: React.CSSProperties }): React.ReactElement | null => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const s = spring({ frame: frame - at, fps: FPS, config: { damping: 11, stiffness: 200 } });
  return <div style={{ position: "absolute", transform: `scale(${s}) rotate(${(1 - s) * -8}deg)`, ...style }}>{children}</div>;
};
export const Headline = ({ children, color = INK, top = 230, size = 92 }: { children: React.ReactNode; color?: string; top?: number; size?: number }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: "absolute", top, left: 90, right: 90, fontFamily: SERIF, fontWeight: 600, fontSize: size, lineHeight: 1.06, color, opacity: ramp(frame, 4, 14) }}>{children}</div>;
};

/* ── name + end ─────────────────────────────────────────────────────────── */
function NameTag({ name, role }: { name: string; role: string }): React.ReactElement {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const inP = ramp(frame, 0, 12);
  const outP = ramp(frame, durationInFrames - 10, durationInFrames);
  return (
    <div style={{ position: "absolute", left: 60, top: 1120, opacity: 1 - outP, transform: `translateX(${(1 - inP) * -80 - outP * 40}px)`, display: "flex", gap: 18 }}>
      <div style={{ width: 12, borderRadius: 6, background: LIGHT.action, transform: `scaleY(${ramp(frame, 4, 18)})`, transformOrigin: "top" }} />
      <div style={{ background: WHITE, borderRadius: 24, padding: "20px 32px" }}>
        <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 66, color: INK, lineHeight: 1.05 }}>{name}</div>
        <div style={{ fontSize: 32, color: MUTED, marginTop: 6, fontWeight: 500, display: "flex", alignItems: "center", gap: 10 }}>
          {role}, <TezeraLogo size={30} variant="mono" color={INK} /> <span style={{ color: INK, fontWeight: 600 }}>tezera</span>
        </div>
      </div>
    </div>
  );
}
function EndCard({ tagline }: { tagline: React.ReactNode }): React.ReactElement {
  const frame = useCurrentFrame();
  const logo = spring({ frame: frame - 14, fps: FPS, config: { damping: 14, stiffness: 150 } });
  const line = ramp(frame, 24, 36);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: WHITE, opacity: ramp(frame, 8, 14) }} />
      {frame < 22 && <Tiles p={(d) => (frame < 11 ? ramp(frame, d * 0.5, d * 0.5 + 5) : 1 - ramp(frame, 11 + d * 0.4, 11 + d * 0.4 + 5))} />}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `scale(${logo})`, display: "flex", alignItems: "center", gap: 26 }}>
          <TezeraLogo size={150} variant="mono" color={INK} />
          <span style={{ fontFamily: SERIF, fontWeight: 600, fontSize: 150, color: INK }}>tezera</span>
        </div>
        <div style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 72, color: INK, marginTop: 60, opacity: line, transform: `translateY(${(1 - line) * 30}px)` }}>{tagline}</div>
        <div style={{ marginTop: 70, opacity: ramp(frame, 36, 46), ...pill(LIGHT.action, WHITE), fontSize: 38, padding: "18px 40px" }}>tezera.ai</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
