import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { CheckmarkCircle01Icon } from "@hugeicons/core-free-icons";
import { loadBrandFonts } from "../fonts";
import {
  CLAMP,
  COOL_200,
  COOL_50,
  COOL_600,
  COOL_PAGE,
  EASE_ENTER,
  EASE_MOVE,
  FONT_SANS,
  FONT_SERIF,
  INK_ON_DARK,
  NAVY,
  ORANGE,
  PAPER,
  PILL_GRAY_BG,
  PILL_GRAY_BORDER,
  PILL_GRAY_TEXT,
  darkSurface,
  lightSurface,
  riseIn,
  stampIn,
} from "../brand/motion";
import { MatchSting } from "../brand/primitives";

/**
 * Shorts engine: one scene per voiceover line. Scene windows come from the line
 * starts in src/shorts/<name>.timing.json (scripts/shorts-sync.py), so a new
 * Spitch take re-times every video without code changes. Inside a scene, time
 * beats to words with useWord(k) (the k-th word of the scene's line).
 */

export const FPS = 30;
const LEAD = 4; // a scene arrives 4 frames before its first word
const OVERLAP = 9; // push transition length
const TAIL = 2.2; // seconds the sting holds after the voice ends

export interface Word { t: string; s: number; e: number }
export interface Line { text: string; start: number; end: number; words: Word[] }
export interface Timing { voEnd: number; lines: Line[]; captions: { words: { t: string; s: number }[]; start: number; end: number }[] }

export interface SceneDef {
  render: (dur: number) => React.ReactElement;
  /** Cut instead of push: the next scene continues the same picture. */
  cut?: boolean;
  /** Hide the scene's first caption group: the scene sets that phrase in type. */
  noCaptions?: boolean;
}

interface Window { from: number; dur: number; line: Line }

export function windows(timing: Timing): Window[] {
  const starts = timing.lines.map((l, i) => (i === 0 ? 0 : Math.round(l.start * FPS) - LEAD));
  const total = Math.round((Math.max(timing.voEnd, timing.lines[timing.lines.length - 1].end) + TAIL) * FPS);
  return timing.lines.map((line, i) => ({ from: starts[i], dur: (i + 1 < starts.length ? starts[i + 1] : total) - starts[i], line }));
}

export const totalFrames = (timing: Timing): number => {
  const w = windows(timing);
  return w[w.length - 1].from + w[w.length - 1].dur;
};

interface SceneCtxValue { ov: number; from: number; line: Line }
const SceneCtx = React.createContext<SceneCtxValue>({ ov: 0, from: 0, line: { text: "", start: 0, end: 0, words: [] } });

/** Scene-local frame: 0 = the scene's window start. */
export function useF(): number {
  return useCurrentFrame() - React.useContext(SceneCtx).ov;
}

/** Scene-local frame when the k-th word of this scene's line starts. */
export function useWord(k: number): number {
  const { from, line } = React.useContext(SceneCtx);
  const w = line.words[Math.max(0, Math.min(k, line.words.length - 1))];
  return Math.round(w.s * FPS) - from;
}

/** Scene-local frame of the first word that starts with `prefix` (case-insensitive). */
export function useWordOf(prefix: string, after = 0): number {
  const { line } = React.useContext(SceneCtx);
  const k = line.words.findIndex((w, i) => i >= after && w.t.toLowerCase().replace(/[^a-z0-9'-]/g, "").startsWith(prefix.toLowerCase()));
  return useWord(k < 0 ? 0 : k);
}

export function useLayout() {
  const { width, height } = useVideoConfig();
  return { width, height, tall: height / width > 1.5, portrait: height > width };
}

// ─── Motion shorthands (the intro's snappier house entrances) ────────────────

export const rise = (f: number, start: number, dur = 13, dist = 22) => riseIn(f, start, Math.max(6, Math.round(dur * 0.65)), dist);
export const stamp = (f: number, start: number) => stampIn(f, start, 7);
export const ease = (f: number, a: number, b: number, from = 0, to = 1, move = false) =>
  interpolate(f, [a, b], [from, to], { easing: move ? EASE_MOVE : EASE_ENTER, ...CLAMP });

// ─── Grounds + type ──────────────────────────────────────────────────────────

export type Ground = "white" | "cool" | "cool50" | "dark";
const GROUND_BG: Record<Ground, string> = {
  white: lightSurface(PAPER, "rgba(0, 166, 119, 0.06)"),
  cool: lightSurface(COOL_PAGE, "rgba(0, 166, 119, 0.05)"),
  cool50: lightSurface(COOL_50, "rgba(223, 89, 47, 0.06)"),
  dark: darkSurface(),
};

export const Accent = ({ children }: { children: React.ReactNode }) => <span style={{ color: ORANGE }}>{children}</span>;

export function Headline({ children, enter = 4, dark, size = 64 }: { children: React.ReactNode; enter?: number; dark?: boolean; size?: number }): React.ReactElement {
  const f = useF();
  return (
    <div
      style={{
        ...rise(f, enter, 15, 22),
        fontFamily: FONT_SERIF,
        fontWeight: 600,
        fontSize: size,
        lineHeight: 1.1,
        letterSpacing: "-0.01em",
        color: dark ? INK_ON_DARK : NAVY,
        textAlign: "center",
        maxWidth: 940,
        textWrap: "balance",
      }}
    >
      {children}
    </div>
  );
}

/** Ground + centered column with a slow push. Leaves a band for captions. */
export function Stage({ dur, ground, headline, gap = 52, children }: { dur: number; ground: Ground; headline?: React.ReactNode; gap?: number; children?: React.ReactNode }): React.ReactElement {
  const f = useF();
  const { tall } = useLayout();
  const zoom = (tall ? 0.95 : 1) * interpolate(f, [0, dur], [1, 1.04], CLAMP);
  return (
    <AbsoluteFill style={{ background: GROUND_BG[ground] }}>
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap, paddingBottom: 130, transform: `scale(${zoom})` }}>
        {headline ? <Headline dark={ground === "dark"}>{headline}</Headline> : null}
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/** Kinetic type on the dark band: each line rises on its word. */
export function KineticLines({ dur, lines }: { dur: number; lines: { at: number; node: React.ReactNode }[] }): React.ReactElement {
  const f = useF();
  return (
    <Stage dur={dur} ground="dark" gap={22}>
      {lines.map((l, i) => (
        <div key={i} style={{ ...rise(f, l.at, 15, 24), fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 84, lineHeight: 1.1, color: INK_ON_DARK, textAlign: "center", maxWidth: 940, textWrap: "balance" }}>
          {l.node}
        </div>
      ))}
    </Stage>
  );
}

// ─── UI atoms ────────────────────────────────────────────────────────────────

export const COL = 900;

export const card: React.CSSProperties = { background: PAPER, border: `2px solid ${COOL_200}`, borderRadius: 16 };

// Product greens (frontend globals.css --green-*).
export const PG_700 = "#177A50";
export const PG_200 = "#CFE9DC";
export const PG_50 = "#EAF6F0";

export function Pill({ tone = "gray", children, style }: { tone?: "green" | "gray" | "orange"; children: React.ReactNode; style?: React.CSSProperties }): React.ReactElement {
  const c = {
    green: [PG_700, PG_50, PG_200],
    gray: [PILL_GRAY_TEXT, PILL_GRAY_BG, PILL_GRAY_BORDER],
    orange: ["#B64518", "#FCEEE8", "#F6CDBE"],
  }[tone];
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontFamily: FONT_SANS,
        fontWeight: 500,
        fontSize: 22,
        lineHeight: 1,
        padding: "11px 20px",
        borderRadius: 999,
        color: c[0],
        background: c[1],
        border: `2px solid ${c[2]}`,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function CheckPill({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }): React.ReactElement {
  return (
    <Pill tone="green" style={{ fontSize: 24, padding: "12px 22px 12px 16px", ...style }}>
      <HugeiconsIcon icon={CheckmarkCircle01Icon} size={26} color={PG_700} strokeWidth={1.8} />
      {children}
    </Pill>
  );
}

export function Icon({ icon, size = 28, color = NAVY }: { icon: IconSvgElement; size?: number; color?: string }): React.ReactElement {
  return <HugeiconsIcon icon={icon} size={size} color={color} strokeWidth={1.8} />;
}

/** Small caps label above a block (the product's section eyebrow). */
export function Eyebrow({ children, color = COOL_600 }: { children: React.ReactNode; color?: string }): React.ReactElement {
  return <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 18, letterSpacing: "0.12em", textTransform: "uppercase", color }}>{children}</div>;
}

export function TypeLine({ text, start, cpf = 1.2, fontSize = 28, color = NAVY, caret = true }: { text: string; start: number; cpf?: number; fontSize?: number; color?: string; caret?: boolean }): React.ReactElement {
  const f = useF();
  const chars = Math.max(0, Math.min(text.length, Math.floor((f - start) * cpf)));
  const on = caret && chars < text.length && Math.floor(f / 11) % 2 === 0 && f >= start - 12;
  return (
    <div style={{ fontFamily: FONT_SANS, fontWeight: 400, fontSize, lineHeight: 1.45, color }}>
      {text.slice(0, chars)}
      <span style={{ display: "inline-block", width: 3, height: fontSize * 1.05, background: color, verticalAlign: "-4px", marginLeft: 3, opacity: on ? 1 : 0 }} />
    </div>
  );
}

// ─── The close: the brand sting on the brand line ────────────────────────────

const STING_SKIP = 44; // enter the sting at its orbit's end: the merge lands on "Tezera", the tagline on "Hire"

export function SceneSting(): React.ReactElement {
  const f = useF();
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Sequence from={-STING_SKIP + React.useContext(SceneCtx).ov}>
        <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <MatchSting tile={150} tagline />
          <div style={{ ...rise(f, 44, 14, 14), marginTop: 34, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 30, letterSpacing: "0.02em", color: COOL_600 }}>tezera.ai</div>
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
}

// ─── Captions ────────────────────────────────────────────────────────────────

function Captions({ timing, hidden }: { timing: Timing; hidden: [number, number][] }): React.ReactElement | null {
  const f = useCurrentFrame();
  const { tall } = useLayout();
  const t = f / FPS;
  if (hidden.some(([a, b]) => f >= a && f < b)) return null;
  const g = timing.captions.find((c) => t >= c.start && t < c.end);
  if (!g) return null;
  const op = interpolate((t - g.start) * FPS, [0, 3], [0, 1], CLAMP);
  return (
    // 9:16: lift captions above the Reels/TikTok caption + button zone.
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: tall ? 420 : 56 }}>
      <div style={{ opacity: op, background: NAVY, borderRadius: 12, padding: "14px 26px", maxWidth: "86%", textAlign: "center", fontFamily: FONT_SANS, fontWeight: 600, fontSize: 34, lineHeight: 1.3 }}>
        {g.words.map((w, i) => (
          <span key={i} style={{ color: t >= w.s ? INK_ON_DARK : "#7D7B92" }}>
            {w.t}
            {i < g.words.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
}

// ─── Film ────────────────────────────────────────────────────────────────────


function Shell({ ov, dur, last, cutIn, cutOut, children }: { ov: number; dur: number; last: boolean; cutIn: boolean; cutOut: boolean; children: React.ReactNode }): React.ReactElement {
  const f = useCurrentFrame();
  const inX = ov && !cutIn ? interpolate(f, [0, ov], [100, 0], { easing: EASE_MOVE, ...CLAMP }) : 0;
  const outX = last || cutOut ? 0 : interpolate(f, [ov + dur - OVERLAP, ov + dur], [0, -24], { easing: EASE_MOVE, ...CLAMP });
  return <AbsoluteFill style={{ transform: `translateX(${inX + outX}%)` }}>{children}</AbsoluteFill>;
}

export function ShortFilm({ name, timing, scenes }: { name: string; timing: Timing; scenes: SceneDef[] }): React.ReactElement {
  const [handle] = React.useState(() => delayRender("fonts"));
  React.useEffect(() => {
    loadBrandFonts().then(() => continueRender(handle));
  }, [handle]);
  const w = windows(timing);
  const total = totalFrames(timing);
  const voEnd = Math.round(timing.voEnd * FPS);
  // Voice -15 LUFS; each bed is pre-cut to its drop and leveled to -18 LUFS (public/shorts/music/<name>.mp3).
  const music = (f: number) => interpolate(f, [0, 8, voEnd - 6, voEnd + 6, total - 30, total - 1], [0, 0.2, 0.2, 0.5, 0.5, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {w.map((win, i) => {
        const cutIn = i > 0 && !!scenes[i - 1].cut;
        const ov = i === 0 || cutIn ? 0 : OVERLAP;
        return (
          <Sequence key={i} from={win.from - ov} durationInFrames={win.dur + ov} name={`${i} ${win.line.text.slice(0, 24)}`}>
            <Shell ov={ov} dur={win.dur} last={i === w.length - 1} cutIn={cutIn} cutOut={!!scenes[i].cut}>
              <SceneCtx.Provider value={{ ov, from: win.from, line: win.line }}>{scenes[i].render(win.dur)}</SceneCtx.Provider>
            </Shell>
          </Sequence>
        );
      })}
      <Captions
        timing={timing}
        hidden={w.flatMap((win, i): [number, number][] => {
          if (i === w.length - 1) return [[win.from, win.from + win.dur]];
          if (!scenes[i].noCaptions) return [];
          const first = timing.captions.find((c) => c.start >= win.line.start - 0.01);
          return [[win.from, Math.round((first ? first.end : win.line.end) * FPS)]];
        })}
      />
      <Audio src={staticFile(`shorts/${name}/vo.mp3`)} />
      <Audio src={staticFile(`shorts/music/${name}.mp3`)} volume={music} />
    </AbsoluteFill>
  );
}
