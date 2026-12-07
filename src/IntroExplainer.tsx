import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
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
import {
  CheckmarkBadge01Icon,
  CheckmarkCircle01Icon,
  FileSearchIcon,
  HandshakeIcon,
  Note01Icon,
  PencilEdit02Icon,
  SentIcon,
  StickyNote02Icon,
  Task01Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import { loadBrandFonts } from "./fonts";
import {
  CLAMP,
  COOL_200,
  COOL_50,
  COOL_600,
  COOL_700,
  COOL_PAGE,
  DEEP_BLUE,
  EASE_ENTER,
  EASE_MOVE,
  FONT_SANS,
  FONT_SERIF,
  GREEN,
  INK_ON_DARK,
  NAVY,
  NAVY_SOFT,
  ORANGE,
  PAPER,
  PILL_GRAY_BG,
  PILL_GRAY_BORDER,
  PILL_GRAY_TEXT,
  darkSurface,
  fadeOut,
  lightSurface,
  riseIn,
  stampIn,
} from "./brand/motion";
import { MatchSting, Waveform } from "./brand/primitives";
import { CAPTIONS } from "./intro-captions";

/**
 * IntroExplainer - the ~57s motion-design intro. Script:
 * output/intro-video/script.md. Voice: public/intro/vo.mp3 (Spitch), the master
 * track; scene windows come from its word timestamps (src/intro-vo-words.json).
 * Every scene animates in local frames; re-time a beat by editing SCENES.
 */

export const FPS = 30;

/**
 * Pace: VO take 3 (vo-fast.mp3, natural speed, +0.5s pause before "Tezera"). Scene code keeps the
 * frame numbers it was first timed with; each scene has its own `rate`
 * (= first-take window / this window), and useSceneFrame() runs at that rate,
 * so every beat fits its new window. Boundaries are the take-2 line starts
 * snapped to music B's beat grid (122 BPM, 0.492s; the drop lands on cut 1).
 */
const OVERLAP = 9; // push transition: the next scene slides in over the last 9 frames

const SCENES = [
  { id: "pile", dur: 96, rate: 1.219 },
  { id: "describe", dur: 103, rate: 1.689 },
  { id: "build", dur: 207, rate: 1.196 },
  { id: "salary", dur: 133, rate: 1.117 },
  { id: "publish", dur: 74, rate: 1.986 },
  { id: "evaluate", dur: 236, rate: 1.411 },
  { id: "interview", dur: 162, rate: 1.481 },
  { id: "close", dur: 295, rate: 1 },
] as const;

const RATE: Record<string, number> = Object.fromEntries(SCENES.map((x) => [x.id, x.rate]));

export const TOTAL_FRAMES = SCENES.reduce((a, s) => a + s.dur, 0);
const START: Record<string, number> = {};
SCENES.reduce((acc, s) => ((START[s.id] = acc), acc + s.dur), 0);

const COL = 900; // content column; fits both 16:9 and 1:1

/** Frames before this scene's window starts (its push-in lead). */
const OffsetCtx = React.createContext(0);
/** This scene's clock rate. */
const RateCtx = React.createContext(1);

/** Scene-local frame on the first-take clock (runs `rate`× real time). */
function useSceneFrame(): number {
  return (useCurrentFrame() - React.useContext(OffsetCtx)) * React.useContext(RateCtx);
}

/** Snappier house entrances: 35% shorter than the Motion Kit defaults. */
const rise = (f: number, start: number, dur = 13, dist = 22) => riseIn(f, start, Math.max(6, Math.round(dur * 0.65)), dist);
const stamp = (f: number, start: number) => stampIn(f, start, 7);

function TypeLineS({ text, start, cpf = 0.95, fontSize = 24 }: { text: string; start: number; cpf?: number; fontSize?: number }): React.ReactElement {
  const f = useSceneFrame();
  const chars = Math.max(0, Math.min(text.length, Math.floor((f - start) * cpf)));
  const caretOn = Math.floor(f / 11) % 2 === 0;
  return (
    <div style={{ fontFamily: FONT_SANS, fontWeight: 400, fontSize, lineHeight: 1.55, color: NAVY, minHeight: fontSize * 1.55 * 2 }}>
      {text.slice(0, chars)}
      <span style={{ display: "inline-block", width: 3, height: fontSize * 1.05, background: NAVY, verticalAlign: "-3px", marginLeft: 3, opacity: f >= start - 12 && caretOn ? 1 : 0 }} />
    </div>
  );
}

function SkeletonLineS({ start, width }: { start: number; width: string }): React.ReactElement {
  const f = useSceneFrame();
  const p = interpolate(f, [start, start + 10], [0, 1], { easing: EASE_ENTER, ...CLAMP });
  return <div style={{ height: 10, borderRadius: 5, background: COOL_200, marginTop: 16, width: `calc(${width} * ${p})` }} />;
}

// Product greens (frontend globals.css --green-*): the job page check + pills.
const PG_700 = "#177A50";
const PG_200 = "#CFE9DC";
const PG_50 = "#EAF6F0";

// ─── Shared bits ─────────────────────────────────────────────────────────────

type Ground = "white" | "cool" | "cool50" | "dark";

const GROUND_BG: Record<Ground, string> = {
  white: lightSurface(PAPER, "rgba(0, 166, 119, 0.06)"),
  cool: lightSurface(COOL_PAGE, "rgba(0, 166, 119, 0.05)"),
  cool50: lightSurface(COOL_50, "rgba(223, 89, 47, 0.06)"),
  dark: darkSurface(),
};

/** The one orange accent word in a headline (site hero accent text). */
const Accent = ({ children }: { children: React.ReactNode }) => <span style={{ color: ORANGE }}>{children}</span>;

function Headline({ children, enter = 4, dark }: { children: React.ReactNode; enter?: number; dark?: boolean }): React.ReactElement {
  const f = useSceneFrame();
  const { width, height } = useVideoConfig();
  return (
    <div
      style={{
        ...rise(f, enter, 15, 22),
        position: "relative",
        zIndex: 2,
        fontFamily: FONT_SERIF,
        fontWeight: 600,
        fontSize: 64,
        lineHeight: 1.1,
        letterSpacing: "-0.01em",
        color: dark ? INK_ON_DARK : NAVY,
        textAlign: "center",
        maxWidth: width > height ? undefined : 940,
        textWrap: "balance",
      }}
    >
      {children}
    </div>
  );
}

/** Ground + centered column (headline, then the visual). Leaves a band for captions. */
function Stage({ dur, ground, headline, children }: { dur: number; ground: Ground; headline?: React.ReactNode; children: React.ReactNode }): React.ReactElement {
  const real = useCurrentFrame() - React.useContext(OffsetCtx);
  const { width, height } = useVideoConfig();
  // Slow continuous push so no frame sits still.
  // 16:9 scales up; 9:16 narrows a little to clear the Reels/TikTok side icons.
  const base = width > height ? 1.1 : height / width > 1.5 ? 0.95 : 1;
  const zoom = base * interpolate(real, [0, dur], [1, 1.04], CLAMP);
  return (
    <AbsoluteFill style={{ background: GROUND_BG[ground] }}>
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 52,
          paddingBottom: 130,
          transform: `scale(${zoom})`,
        }}
      >
        {headline ? <Headline dark={ground === "dark"}>{headline}</Headline> : null}
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

const card: React.CSSProperties = {
  background: PAPER,
  border: `2px solid ${COOL_200}`,
  borderRadius: 16,
};

function Pill({ tone, children, style }: { tone: "green" | "gray"; children: React.ReactNode; style?: React.CSSProperties }): React.ReactElement {
  const g = tone === "green";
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
        color: g ? PG_700 : PILL_GRAY_TEXT,
        background: g ? PG_50 : PILL_GRAY_BG,
        border: `2px solid ${g ? PG_200 : PILL_GRAY_BORDER}`,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** A competency: the job page's green check + label. */
function CheckPill({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <Pill tone="green" style={{ fontSize: 24, padding: "12px 22px 12px 16px" }}>
      <HugeiconsIcon icon={CheckmarkCircle01Icon} size={26} color={PG_700} strokeWidth={1.8} />
      {children}
    </Pill>
  );
}

/** Square = clickable: navy button with a stroke icon, presses at `pressAt`. */
function Button({ label, icon, pressAt, big }: { label: string; icon: IconSvgElement; pressAt: number; big?: boolean }): React.ReactElement {
  const f = useSceneFrame();
  const press = interpolate(f, [pressAt, pressAt + 4, pressAt + 10], [1, 0.95, 1], CLAMP);
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        background: NAVY,
        color: INK_ON_DARK,
        borderRadius: 10,
        padding: big ? "26px 44px" : "18px 30px",
        fontFamily: FONT_SANS,
        fontWeight: 600,
        fontSize: big ? 36 : 26,
        transform: `scale(${press})`,
      }}
    >
      <HugeiconsIcon icon={icon} size={big ? 34 : 26} color={INK_ON_DARK} strokeWidth={1.8} />
      {label}
    </div>
  );
}

// ─── Tool marks (ported from the marketing ProblemToolMarks) ─────────────────

function GmailMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 24 18" fill="none">
      <rect x="0.5" y="0.5" width="23" height="17" rx="2.5" fill="#FFFFFF" stroke="rgba(13, 12, 35, 0.12)" />
      <path d="M3 4 L12 11 L21 4" stroke="#EA4335" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 4 V14" stroke="#4285F4" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M21 4 V14" stroke="#34A853" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
function FormsMark({ size }: { size: number }) {
  return (
    <svg width={size * 0.78} height={size} viewBox="0 0 18 24" fill="none">
      <path d="M2 0 H11 L18 7 V21.5 A2.5 2.5 0 0 1 15.5 24 H2 A2 2 0 0 1 0 22 V2 A2 2 0 0 1 2 0 Z" fill="#7248B9" />
      <path d="M11 0 L18 7 H11 Z" fill="#B08CE8" />
      <circle cx="4.6" cy="12" r="1.2" fill="#FFFFFF" />
      <rect x="7.4" y="11.1" width="6.6" height="1.8" rx="0.9" fill="#FFFFFF" />
      <circle cx="4.6" cy="17" r="1.2" fill="#FFFFFF" />
      <rect x="7.4" y="16.1" width="6.6" height="1.8" rx="0.9" fill="#FFFFFF" />
    </svg>
  );
}
function ExcelMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#1D6F42" />
      <path d="M8.5 7.5 L15.5 16.5 M15.5 7.5 L8.5 16.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
function CalendarMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2.5" width="20" height="19" rx="2.5" fill="#FFFFFF" stroke="rgba(13, 12, 35, 0.12)" />
      <path d="M2 8 H22 V5 A2.5 2.5 0 0 0 19.5 2.5 H4.5 A2.5 2.5 0 0 0 2 5 Z" fill="#4285F4" />
      <rect x="8" y="11.2" width="3" height="7" rx="0.8" fill="#4285F4" />
      <rect x="13" y="11.2" width="3" height="7" rx="0.8" fill="#4285F4" />
    </svg>
  );
}

// ─── 1. The Gathering (marketing problem interlude, on the dark band) ────────

const GHOST_TEXT = "rgba(250, 246, 238, 0.62)";
const GHOST_ICON = "rgba(250, 246, 238, 0.42)";
const GHOST_BORDER = "rgba(250, 246, 238, 0.2)";
const GHOST_BG = "rgba(250, 246, 238, 0.05)";

type Scrap = { mark?: "gmail" | "forms" | "excel" | "calendar"; icon?: IconSvgElement; text: string; left: number; top: number; rot: number };

const SCRAPS: Scrap[] = [
  { mark: "gmail", text: "Fwd: Fwd: AE CV attached. Whose CV is this?", left: 0.02, top: 0.02, rot: -7 },
  { mark: "forms", text: "Sales applications: Google Form, 458 responses", left: 0.37, top: 0.0, rot: 3 },
  { mark: "excel", text: "sales_candidates_final_v3.xlsx, last opened 3 weeks ago", left: 0.71, top: 0.06, rot: 7 },
  { icon: StickyNote02Icon, text: "Sales interview w/ Amara, Wed 2pm. No notes taken.", left: 0.33, top: 0.38, rot: -2 },
  { icon: Note01Icon, text: "Forgot to send Tunde the sales exercise. 9 days now.", left: 0.03, top: 0.47, rot: -4 },
  { mark: "calendar", text: "Scheduling one sales interview. 5 emails and counting.", left: 0.67, top: 0.44, rot: -6 },
  { text: "That strong account executive from March. Name? Email? Gone.", left: 0.36, top: 0.78, rot: -3 },
  { icon: Note01Icon, text: "Sales interview notes in my green book somewhere", left: 0.71, top: 0.8, rot: 6 },
];

function ScenePile({ dur }: { dur: number }): React.ReactElement {
  const f = useSceneFrame();
  const { width, height } = useVideoConfig();
  const wide = width > height;
  const W = wide ? 1300 : 920;
  const H = 560;
  const sw = wide ? 300 : 250;
  const gather = interpolate(f, [86, 110], [0, 1], { easing: EASE_MOVE, ...CLAMP });
  return (
    <Stage dur={dur} ground="dark" headline={<>Hiring is a lot of <Accent>work.</Accent></>}>
      <div style={{ position: "relative", width: W, height: H }}>
        {SCRAPS.map((s, i) => {
          const enter = 4 + i * 3;
          const x = (s.left / 0.71) * (W - sw);
          const y = (s.top / 0.8) * (H - 140);
          const toX = (W / 2 - sw / 2 - x) * gather;
          const toY = (H / 2 - 60 - y) * gather;
          const inS = rise(f, enter, 12, 26);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: sw,
                boxSizing: "border-box",
                padding: "16px 20px",
                borderRadius: 10,
                border: `2px dashed ${GHOST_BORDER}`,
                background: GHOST_BG,
                color: GHOST_TEXT,
                fontFamily: FONT_SANS,
                fontSize: wide ? 21 : 19,
                lineHeight: 1.35,
                overflowWrap: "anywhere",
                opacity: (inS.opacity as number) * (1 - gather),
                transform: `${inS.transform} translate(${toX}px, ${toY}px) rotate(${s.rot * (1 - gather)}deg) scale(${1 - 0.45 * gather})`,
              }}
            >
              <div style={{ marginBottom: 8, color: GHOST_ICON, height: 24, display: "flex", alignItems: "center" }}>
                {s.mark === "gmail" ? <GmailMark size={24} /> : null}
                {s.mark === "forms" ? <FormsMark size={24} /> : null}
                {s.mark === "excel" ? <ExcelMark size={24} /> : null}
                {s.mark === "calendar" ? <CalendarMark size={24} /> : null}
                {s.icon ? <HugeiconsIcon icon={s.icon} size={22} color={GHOST_ICON} /> : null}
              </div>
              {s.text}
            </div>
          );
        })}
      </div>
    </Stage>
  );
}

// ─── 2. Describe the person ──────────────────────────────────────────────────

const BRIEF = "A customer success lead who can calm an angry client in two messages.";

function SceneDescribe({ dur }: { dur: number }): React.ReactElement {
  const f = useSceneFrame();
  return (
    <Stage dur={dur} ground="white" headline={<>Describe the <Accent>person</Accent> you need.</>}>
      <div style={{ ...rise(f, 8, 15, 26), ...card, width: COL, padding: "34px 40px 30px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 20, letterSpacing: "0.14em", textTransform: "uppercase", color: COOL_600, marginBottom: 14 }}>
          Who are you looking for?
        </div>
        <TypeLineS text={BRIEF} start={44} cpf={0.8} fontSize={36} />
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22, ...stamp(f, 128) }}>
          <Button label="Draft for me" icon={PencilEdit02Icon} pressAt={150} />
        </div>
      </div>
    </Stage>
  );
}

// ─── 3. Ideal hire + pipeline stages ─────────────────────────────────────────

const COMPETENCIES = ["Calm under pressure", "Clear written replies", "Owns the follow-up", "Knows the product"];
const STEPS: { label: string; icon: IconSvgElement }[] = [
  { label: "Screening", icon: FileSearchIcon },
  { label: "Assessment", icon: Task01Icon },
  { label: "Interview", icon: UserMultipleIcon },
  { label: "Offer", icon: HandshakeIcon },
];

/* ── PaintReveal: sketch lines scribble in, then brush strokes paint the colour ── */

const rand = (i: number): number => {
  const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};

const ART_W = 1086;
const ART_H = 1448;

/** A loose zigzag scribble over the artwork box, top to bottom (seeded jitter). */
function scribble(rows: number, seed: number): { d: string; len: number } {
  const pts: [number, number][] = [];
  for (let i = 0; i <= rows; i++) {
    const y = (i / rows) * (ART_H + 80) - 40 + (rand(seed + i) - 0.5) * 60;
    const x = i % 2 === 0 ? -80 + rand(seed + i * 3) * 60 : ART_W + 80 - rand(seed + i * 7) * 60;
    pts.push([x, y]);
  }
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { d: "M" + pts.map((q) => `${q[0].toFixed(0)} ${q[1].toFixed(0)}`).join(" L"), len };
}

const SKETCH_PATH = scribble(14, 11);
const PAINT_PATH = scribble(9, 37);

function strokeMask(path: { d: string; len: number }, width: number, p: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ART_W} ${ART_H}" preserveAspectRatio="none"><path d="${path.d}" fill="none" stroke="white" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${path.len}" stroke-dashoffset="${path.len * (1 - p)}"/></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

function PaintReveal({ start, width }: { start: number; width: number }): React.ReactElement {
  const f = useSceneFrame();
  const sketchP = interpolate(f, [start, start + 26], [0, 1], { easing: EASE_MOVE, ...CLAMP });
  const paintP = interpolate(f, [start + 20, start + 62], [0, 1], { easing: EASE_MOVE, ...CLAMP });
  const sketchFade = interpolate(f, [start + 50, start + 70], [1, 0], CLAMP);
  const layer = (src: string, mask: string | null, opacity = 1): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "contain",
    objectPosition: "50% 100%",
    opacity,
    ...(mask ? { WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" } : {}),
  });
  return (
    <div style={{ position: "relative", width, height: "100%" }}>
      {sketchFade > 0 ? <Img src={staticFile("intro/ideal-hire-sketch.png")} style={layer("", sketchP < 1 ? strokeMask(SKETCH_PATH, 150, sketchP) : null, sketchFade)} /> : null}
      <Img src={staticFile("intro/ideal-hire-paint.png")} style={layer("", paintP < 1 ? strokeMask(PAINT_PATH, 300, paintP) : null)} />
    </div>
  );
}

const PG_500 = "#1F8A5F"; // --green-500: the competency row outline

/** A competency row from the ideal-hire profile: badge tile + label, green outline. */
function CompetencyRow({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, height: 56, padding: "0 16px 0 8px", borderRadius: 999, border: `2px solid ${PG_500}`, background: PAPER, boxSizing: "border-box" }}>
      <div style={{ width: 40, height: 40, borderRadius: 10, background: PG_50, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <HugeiconsIcon icon={CheckmarkBadge01Icon} size={24} color={PG_700} strokeWidth={1.8} />
      </div>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 500, fontSize: 20, color: NAVY, whiteSpace: "nowrap" }}>{children}</div>
    </div>
  );
}

function SceneBuild({ dur }: { dur: number }): React.ReactElement {
  const f = useSceneFrame();
  const stepW = 204;
  const stepH = 140;
  const gapW = (COL - stepW * STEPS.length) / (STEPS.length - 1);
  return (
    <Stage dur={dur} ground="cool" headline={<>Your <Accent>ideal hire</Accent>, defined.</>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 26, width: COL }}>
        <div style={{ ...rise(f, 8, 15, 26), ...card, display: "flex", overflow: "hidden", height: 372 }}>
          <div style={{ width: 270, flexShrink: 0, padding: "14px 0 0 8px", boxSizing: "border-box" }}>
            <PaintReveal start={10} width={262} />
          </div>
          <div style={{ flex: 1, minWidth: 0, padding: "26px 28px 28px", display: "flex", flexDirection: "column" }}>
            <div style={{ ...rise(f, 20, 14, 18), fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 64, lineHeight: 1, color: NAVY, letterSpacing: "-0.01em" }}>Ngozi</div>
            <div style={{ ...rise(f, 30, 14, 14), fontFamily: FONT_SANS, fontWeight: 400, fontSize: 21, lineHeight: 1.4, color: COOL_700, marginTop: 12 }}>
              A calm customer success lead who turns an angry client around in two messages, then owns the follow-up.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: "auto" }}>
              {COMPETENCIES.map((c, i) => (
                <div key={c} style={stamp(f, 72 + i * 7)}>
                  <CompetencyRow>{c}</CompetencyRow>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div style={{ position: "relative", height: stepH }}>
          {STEPS.map((step, i) => {
            const enter = 168 + i * 10;
            const left = i * (stepW + gapW);
            const line = interpolate(f, [enter + 6, enter + 18], [0, 1], { easing: EASE_MOVE, ...CLAMP });
            return (
              <React.Fragment key={step.label}>
                {i < STEPS.length - 1 ? (
                  <div style={{ position: "absolute", top: stepH / 2 - 1.5, left: left + stepW + 6, width: (gapW - 12) * line, height: 3, borderRadius: 2, background: GREEN }} />
                ) : null}
                <div
                  style={{
                    ...stamp(f, enter),
                    ...card,
                    position: "absolute",
                    left,
                    top: 0,
                    width: stepW,
                    height: stepH,
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ position: "absolute", top: 12, left: 16, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 17, color: COOL_600, fontVariantNumeric: "tabular-nums" }}>{i + 1}</div>
                  <HugeiconsIcon icon={step.icon} size={58} color={NAVY} strokeWidth={1.5} />
                  <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 21, color: NAVY }}>{step.label}</div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </Stage>
  );
}

// ─── 4. Salary vs market ─────────────────────────────────────────────────────

function SceneSalary({ dur }: { dur: number }): React.ReactElement {
  const f = useSceneFrame();
  const track = COL - 80;
  const mkt = { a: 0.22, b: 0.74 };
  const slide = interpolate(f, [62, 104], [0.62, 0], { easing: EASE_ENTER, ...CLAMP });
  const you = { a: 0.4 + slide, b: 0.62 + slide };
  const label = (t: string, at: number, color: string) => (
    <div style={{ position: "absolute", left: track * at, transform: "translateX(-50%)", fontFamily: FONT_SANS, fontWeight: 500, fontSize: 22, color, fontVariantNumeric: "tabular-nums" }}>{t}</div>
  );
  return (
    <Stage dur={dur} ground="cool50" headline={<>Salary, checked against the <Accent>market.</Accent></>}>
      <div style={{ ...rise(f, 8, 15, 26), ...card, width: COL, padding: "40px 40px 46px", boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 20, letterSpacing: "0.14em", textTransform: "uppercase", color: COOL_600, marginBottom: 46 }}>
          Monthly · Lagos
        </div>
        <div style={{ position: "relative", width: track, height: 30, opacity: interpolate(f, [30, 44], [0, 1], CLAMP) }}>
          {label("Market", (mkt.a + mkt.b) / 2, PG_700)}
        </div>
        <div style={{ position: "relative", width: track, height: 22, borderRadius: 11, background: PILL_GRAY_BG, marginTop: 8 }}>
          <div style={{ position: "absolute", left: track * mkt.a, width: track * (mkt.b - mkt.a), top: 0, bottom: 0, borderRadius: 11, background: PG_50, border: `2px solid ${GREEN}`, boxSizing: "border-box", opacity: interpolate(f, [30, 44], [0, 1], CLAMP) }} />
          <div style={{ position: "absolute", left: track * you.a, width: track * (you.b - you.a), top: 5, bottom: 5, borderRadius: 6, background: NAVY, opacity: interpolate(f, [60, 68], [0, 1], CLAMP) }} />
        </div>
        <div style={{ position: "relative", width: track, height: 30, marginTop: 14, opacity: interpolate(f, [30, 44], [0, 1], CLAMP) }}>
          {label("₦300k", mkt.a, COOL_600)}
          {label("₦700k", mkt.b, COOL_600)}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 30 }}>
          <div style={{ ...rise(f, 70, 12, 12), fontFamily: FONT_SANS, fontWeight: 600, fontSize: 30, color: NAVY, fontVariantNumeric: "tabular-nums" }}>
            Your offer ₦420k – ₦540k
          </div>
          <div style={stamp(f, 112)}>
            <CheckPill>Within market</CheckPill>
          </div>
        </div>
      </div>
    </Stage>
  );
}

// ─── 5. Posted everywhere: the real boards ───────────────────────────────────

const LOGO = 112;

function LinkedInLogo() {
  return (
    <div style={{ width: LOGO, height: LOGO, borderRadius: 24, background: "#0A66C2", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={58} height={58} viewBox="0 0 448 448" fill="#FFFFFF">
        <path d="M100.28 448H7.4V148.9h92.88V448ZM53.79 108.1C24.09 108.1 0 83.5 0 53.8a53.79 53.79 0 0 1 107.58 0c0 29.7-24.1 54.3-53.79 54.3ZM447.9 448h-92.68V302.4c0-34.7-.7-79.2-48.29-79.2-48.29 0-55.69 37.7-55.69 76.7V448h-92.78V148.9h89.08v40.8h1.3c12.4-23.5 42.69-48.3 87.88-48.3 94 0 111.28 61.9 111.28 142.3V448Z" />
      </svg>
    </div>
  );
}
function IndeedLogo() {
  return (
    <div style={{ width: LOGO, height: LOGO, borderRadius: 24, background: PAPER, border: `2px solid ${COOL_200}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={64} height={64} viewBox="0 0 24 24" fill="#003A9B">
        <path d="M11.566 21.5633v-8.762c.2553.0231.5009.0346.758.0346 1.2225 0 2.3739-.3206 3.3506-.8928v9.6182c0 .8219-.1957 1.4287-.5757 1.8338-.378.4033-.8808.6049-1.491.6049-.6007 0-1.0766-.2016-1.468-.6183-.3781-.4032-.5739-1.01-.5739-1.8184zM11.589.5659c2.5447-.8929 5.4424-.8449 7.6186.987.405.3687.8673.8334 1.0515 1.3806.2207.6913-.7695-.073-.9057-.167-.71-.4532-1.4182-.8334-2.2127-1.0946C12.8614.3873 8.8122 2.709 6.2945 6.315c-1.0516 1.5939-1.7367 3.2721-2.299 5.1174-.0614.2017-.1094.4647-.2207.6413-.1113.2036-.048-.5453-.048-.5702.0845-.7623.2438-1.4997.4414-2.237C5.3292 5.3375 7.897 2.0655 11.5891.5658zm4.9281 7.0587c0 1.6686-1.353 3.0224-3.0205 3.0224-1.6677 0-3.0186-1.3538-3.0186-3.0224 0-1.6687 1.351-3.0224 3.0186-3.0224 1.6676 0 3.0205 1.3518 3.0205 3.0224Z" />
      </svg>
    </div>
  );
}
function GoogleLogo() {
  return (
    <div style={{ width: LOGO, height: LOGO, borderRadius: 24, background: PAPER, border: `2px solid ${COOL_200}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={58} height={58} viewBox="0 0 48 48">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
    </div>
  );
}
function MyJobMagLogo() {
  return <Img src={staticFile("intro/logos/myjobmag-icon.png")} style={{ width: LOGO, height: LOGO, borderRadius: 24, display: "block" }} />;
}
function XLogo() {
  return (
    <div style={{ width: LOGO, height: LOGO, borderRadius: 24, background: "#000000", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={54} height={54} viewBox="2.5 2.5 15 15" fill="#FFFFFF">
        <path d="M11.51 8.8 17.2 2.5h-1.35L10.92 7.94 6.94 2.5H2.5l5.97 8.26L2.5 17.5h1.35l5.22-5.77 4.17 5.77h4.44L11.51 8.8Zm-1.85 2.04-.6-.83L4.4 3.47h2.07l3.88 5.28.6.83 5.05 6.86h-2.07L9.66 10.84Z" />
      </svg>
    </div>
  );
}

const CHANNELS: { name: string; logo: React.ReactElement }[] = [
  { name: "LinkedIn", logo: <LinkedInLogo /> },
  { name: "Indeed", logo: <IndeedLogo /> },
  { name: "Google Jobs", logo: <GoogleLogo /> },
  { name: "MyJobMag", logo: <MyJobMagLogo /> },
  { name: "X", logo: <XLogo /> },
];

function ScenePublish({ dur }: { dur: number }): React.ReactElement {
  const f = useSceneFrame();
  const W = COL;
  const H = 600;
  const RX = 340;
  const RY = 200;
  const angle = (i: number) => -Math.PI / 2 + (i / CHANNELS.length) * Math.PI * 2;
  const prog = (i: number) => interpolate(f, [56 + i * 4, 72 + i * 4], [0, 1], { easing: EASE_ENTER, ...CLAMP });
  const cy = H / 2 + 10;
  return (
    <Stage dur={dur} ground="white" headline={<>Posted <Accent>everywhere</Accent> people look.</>}>
      <div style={{ position: "relative", width: W, height: H }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {CHANNELS.map((c, i) => {
            const p = prog(i);
            return (
              <line key={c.name} x1={W / 2} y1={cy} x2={W / 2 + Math.cos(angle(i)) * RX * p} y2={cy + Math.sin(angle(i)) * RY * p} stroke={GREEN} strokeOpacity={0.5} strokeWidth={2.5} strokeDasharray="2 8" strokeLinecap="round" />
            );
          })}
        </svg>
        {CHANNELS.map((c, i) => {
          const p = prog(i);
          return (
            <div
              key={c.name}
              style={{
                position: "absolute",
                left: W / 2,
                top: cy,
                opacity: interpolate(p, [0, 0.35], [0, 1], CLAMP),
                transform: `translate(-50%, -50%) translate(${Math.cos(angle(i)) * RX * p}px, ${Math.sin(angle(i)) * RY * p}px) scale(${0.6 + 0.4 * p})`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
              }}
            >
              {c.logo}
              <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 21, color: NAVY, whiteSpace: "nowrap" }}>{c.name}</div>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: W / 2, top: cy, transform: "translate(-50%, -50%)" }}>
          <div style={stamp(f, 10)}>
            <Button label="Publish" icon={SentIcon} pressAt={52} big />
          </div>
        </div>
      </div>
    </Stage>
  );
}

// ─── 6. Every applicant, evaluated ───────────────────────────────────────────

const APPLICANTS = [
  { name: "Amaka Obi", score: 92 },
  { name: "Tunde Bello", score: 64 },
  { name: "Zainab Yusuf", score: 88 },
  { name: "Chidi Okeke", score: 51 },
  { name: "Ife Adeyemi", score: 81 },
  { name: "Musa Garba", score: 58 },
];
const ROW = 80;

function SceneEvaluate({ dur }: { dur: number }): React.ReactElement {
  const f = useSceneFrame();
  const order = [...APPLICANTS].map((a, i) => ({ ...a, i })).sort((x, y) => y.score - x.score);
  const sortP = interpolate(f, [272, 302], [0, 1], { easing: EASE_MOVE, ...CLAMP });
  return (
    <Stage dur={dur} ground="cool" headline={<>Every applicant, <Accent>evaluated.</Accent></>}>
      <div style={{ ...rise(f, 4, 15, 26), ...card, width: COL, boxSizing: "border-box", padding: "8px 0" }}>
        <div style={{ display: "flex", padding: "14px 36px", fontFamily: FONT_SANS, fontWeight: 600, fontSize: 18, letterSpacing: "0.12em", textTransform: "uppercase", color: COOL_600, borderBottom: `2px solid ${COOL_200}` }}>
          <div style={{ flex: 1 }}>Applicant</div>
          <div style={{ width: 150, textAlign: "center" }}>Match</div>
          <div style={{ width: 200, textAlign: "right" }}>Stage</div>
        </div>
        <div style={{ position: "relative", height: ROW * APPLICANTS.length }}>
          {APPLICANTS.map((a, i) => {
            const enter = 6 + i * 7;
            const scored = 134 + i * 6;
            const strong = a.score >= 75;
            const target = order.findIndex((o) => o.i === i);
            const y = interpolate(sortP, [0, 1], [i * ROW, target * ROW]);
            const dim = strong ? 1 : interpolate(f, [272, 302], [1, 0.4], CLAMP);
            const stage = !strong || f < 224 ? "Applied" : f < 296 ? "Assessment" : "Interview";
            const stageAt = stage === "Assessment" ? 224 : stage === "Interview" ? 296 : enter;
            return (
              <div
                key={a.name}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 0,
                  height: ROW,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 36px",
                  boxSizing: "border-box",
                  borderTop: i === 0 ? "none" : `1px solid ${COOL_200}`,
                  transform: `translateY(${y}px)`,
                  opacity: dim,
                }}
              >
                <div style={{ ...rise(f, enter, 12, 16), flex: 1, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 28, color: NAVY }}>{a.name}</div>
                <div style={{ width: 150, display: "flex", justifyContent: "center" }}>
                  {f < scored ? (
                    <div style={{ width: 70, height: 14, borderRadius: 7, background: PILL_GRAY_BG, border: `1px solid ${PILL_GRAY_BORDER}`, opacity: f >= enter + 6 ? 0.55 + 0.45 * Math.sin(f * 0.35 + i) : 0 }} />
                  ) : (
                    <div style={stamp(f, scored)}>
                      <Pill tone={strong ? "green" : "gray"} style={{ fontWeight: 600, fontSize: 24 }}>{a.score}</Pill>
                    </div>
                  )}
                </div>
                <div style={{ width: 200, display: "flex", justifyContent: "flex-end" }}>
                  <div key={stage} style={stamp(f, stageAt)}>
                    <Pill tone="gray">{stage}</Pill>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
}

// ─── 7. You interview, Tezera takes notes ────────────────────────────────────

function Tile({ name, dark, talking }: { name: string; dark: boolean; talking: boolean }): React.ReactElement {
  return (
    <div
      style={{
        width: 438,
        height: 220,
        borderRadius: 16,
        background: dark ? DEEP_BLUE : PAPER,
        border: dark ? "none" : `2px solid ${COOL_200}`,
        boxSizing: "border-box",
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ opacity: talking ? 1 : 0.25 }}>
        <Waveform scale={0.6} color={dark ? INK_ON_DARK : NAVY} />
      </div>
      <div style={{ position: "absolute", left: 22, bottom: 18, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 22, color: dark ? NAVY_SOFT : COOL_600 }}>{name}</div>
    </div>
  );
}

function SceneInterview({ dur }: { dur: number }): React.ReactElement {
  const f = useSceneFrame();
  const youTalk = f < 70 || (f >= 140 && f < 190);
  return (
    <Stage dur={dur} ground="cool50" headline={<>You interview. Tezera takes the <Accent>notes.</Accent></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, width: COL }}>
        <div style={{ ...rise(f, 6, 15, 26), display: "flex", gap: 24 }}>
          <Tile name="You" dark talking={youTalk} />
          <Tile name="Amaka Obi" dark={false} talking={!youTalk} />
        </div>
        <div style={{ ...rise(f, 36, 15, 26), ...card, padding: "24px 34px 28px", minHeight: 240, boxSizing: "border-box" }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 20, letterSpacing: "0.14em", textTransform: "uppercase", color: COOL_600, marginBottom: 6 }}>
            Notes
          </div>
          <TypeLineS text="Calmed the angry client in one reply, then owned the follow-up." start={52} cpf={1.2} fontSize={28} />
          <SkeletonLineS start={112} width="86%" />
          <SkeletonLineS start={122} width="64%" />
          <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
            <div style={stamp(f, 150)}>
              <CheckPill>Calm under pressure</CheckPill>
            </div>
            <div style={stamp(f, 162)}>
              <CheckPill>Owns the follow-up</CheckPill>
            </div>
          </div>
        </div>
      </div>
    </Stage>
  );
}

// ─── 8. Describe. Run. Decide. + sting ───────────────────────────────────────

const STING_REAL = 132; // real frames into the close: the logo on VO "Tezera," (38.10s), after the pause
const STING_SKIP = 51; // enter the sting at its merge so the tagline lands on "hire" (38.95s)

function SceneClose(): React.ReactElement {
  const lead = React.useContext(OffsetCtx);
  const real = useCurrentFrame() - lead;
  const lines: React.ReactNode[] = ["Describe the hire.", "We run the process.", <>You make <Accent>the call.</Accent></>];
  const enters = [0, 45, 84]; // real frames: VO 33.63 · 35.20 · 36.54
  return (
    <AbsoluteFill style={{ background: real < STING_REAL ? darkSurface() : PAPER }}>
      <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, opacity: fadeOut(real, STING_REAL - 9) }}>
        {lines.map((w, i) => (
          <div key={i} style={{ ...rise(real, enters[i], 15, 24), fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 84, lineHeight: 1.1, color: INK_ON_DARK, textAlign: "center" }}>
            {w}
          </div>
        ))}
      </AbsoluteFill>
      {real >= STING_REAL ? (
        <Sequence from={STING_REAL + lead - STING_SKIP}>
          <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <MatchSting tile={150} tagline />
            <DomainLine />
          </AbsoluteFill>
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
}

function DomainLine(): React.ReactElement {
  const f = useCurrentFrame();
  return (
    <div style={{ ...rise(f, 96, 14, 14), marginTop: 34, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 30, letterSpacing: "0.02em", color: COOL_600 }}>
      tezera.ai
    </div>
  );
}

// ─── Captions (word-timed; off on the close, where the words are on screen) ──

const CAPTION_CUTOFF = 33.62; // the close shows its own lines

function Captions(): React.ReactElement | null {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = f / FPS;
  if (t >= CAPTION_CUTOFF) return null;
  const g = CAPTIONS.find((c) => t >= c.start && t < c.end);
  if (!g) return null;
  const local = (t - g.start) * FPS;
  const op = interpolate(local, [0, 3], [0, 1], CLAMP);
  return (
    // 9:16: lift captions above the Reels/TikTok caption + button zone (bottom ~20%).
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: width > height ? 64 : height / width > 1.5 ? 420 : 56 }}>
      <div
        style={{
          opacity: op,
          background: NAVY,
          borderRadius: 12,
          padding: "14px 26px",
          maxWidth: "86%",
          textAlign: "center",
          fontFamily: FONT_SANS,
          fontWeight: 600,
          fontSize: width > height ? 36 : 34,
          lineHeight: 1.3,
        }}
      >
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

// ─── Audio ───────────────────────────────────────────────────────────────────

const VO_END = Math.round(40.9 * FPS);
const MUSIC_FROM = Math.round(12.582 * FPS); // Tech House Vibes: drop beat 15.782s lands on cut 1 (3.20s)

function Soundtrack(): React.ReactElement {
  const musicVolume = (f: number) =>
    interpolate(
      f,
      [0, 8, VO_END - 6, VO_END + 6, TOTAL_FRAMES - 30, TOTAL_FRAMES - 1],
      [0, 0.065, 0.065, 0.18, 0.18, 0],
      CLAMP,
    );
  return (
    <>
      <Audio src={staticFile("intro/vo-fast.mp3")} />
      <Audio src={staticFile("intro/music-b.mp3")} startFrom={MUSIC_FROM} volume={musicVolume} />
      <Sequence from={START.describe + Math.round(150 / RATE.describe)} durationInFrames={20}>
        <Audio src={staticFile("intro/click.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={START.publish + Math.round(52 / RATE.publish)} durationInFrames={20}>
        <Audio src={staticFile("intro/click.wav")} volume={0.45} />
      </Sequence>
    </>
  );
}

// ─── Film ────────────────────────────────────────────────────────────────────

const RENDER: Record<(typeof SCENES)[number]["id"], (dur: number) => React.ReactElement> = {
  pile: (d) => <ScenePile dur={d} />,
  describe: (d) => <SceneDescribe dur={d} />,
  build: (d) => <SceneBuild dur={d} />,
  salary: (d) => <SceneSalary dur={d} />,
  publish: (d) => <ScenePublish dur={d} />,
  evaluate: (d) => <SceneEvaluate dur={d} />,
  interview: (d) => <SceneInterview dur={d} />,
  close: () => <SceneClose />,
};

/** Push transition: slide in from the right; drift left as the next scene covers it. */
function Shell({ ov, dur, rate, last, children }: { ov: number; dur: number; rate: number; last: boolean; children: React.ReactNode }): React.ReactElement {
  const f = useCurrentFrame();
  const inX = ov ? interpolate(f, [0, ov], [100, 0], { easing: EASE_MOVE, ...CLAMP }) : 0;
  const outX = last ? 0 : interpolate(f, [ov + dur - OVERLAP, ov + dur], [0, -24], { easing: EASE_MOVE, ...CLAMP });
  return (
    <AbsoluteFill style={{ transform: `translateX(${inX + outX}%)` }}>
      <OffsetCtx.Provider value={ov}>
        <RateCtx.Provider value={rate}>{children}</RateCtx.Provider>
      </OffsetCtx.Provider>
    </AbsoluteFill>
  );
}

export function IntroExplainer(): React.ReactElement {
  const [handle] = React.useState(() => delayRender("fonts"));
  React.useEffect(() => {
    loadBrandFonts().then(() => continueRender(handle));
  }, [handle]);

  return (
    <AbsoluteFill style={{ background: PAPER }}>
      {SCENES.map((s, i) => {
        const ov = i === 0 ? 0 : OVERLAP;
        return (
          <Sequence key={s.id} from={START[s.id] - ov} durationInFrames={s.dur + ov} name={s.id}>
            <Shell ov={ov} dur={s.dur} rate={s.rate} last={i === SCENES.length - 1}>
              {RENDER[s.id](s.dur)}
            </Shell>
          </Sequence>
        );
      })}
      <Captions />
      <Soundtrack />
    </AbsoluteFill>
  );
}
