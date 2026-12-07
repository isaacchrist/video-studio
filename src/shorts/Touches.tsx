import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import type { IconSvgElement } from "@hugeicons/react";
import {
  Calendar03Icon,
  CheckmarkCircle02Icon,
  FileSearchIcon,
  Folder01Icon,
  Mail01Icon,
  Megaphone01Icon,
  Note01Icon,
  PencilEdit02Icon,
  Task01Icon,
} from "@hugeicons/core-free-icons";
import { CLAMP, COOL_200, COOL_600, FONT_SANS, FONT_SERIF, GREEN, INK_ON_DARK, NAVY, NAVY_SOFT, ORANGE, PAPER } from "../brand/motion";
import {
  Accent,
  COL,
  Eyebrow,
  Headline,
  Icon,
  PG_200,
  PG_50,
  PG_700,
  SceneSting,
  ShortFilm,
  Stage,
  card,
  ease,
  rise,
  stamp,
  totalFrames,
  useF,
  useLayout,
  useWord,
  useWordOf,
} from "./kit";
import type { SceneDef, Timing } from "./kit";
import timing from "./touches.timing.json";

/** Short 5 - "Count the touches". Script: output/shorts/scripts.md. */

const T = timing as Timing;
export const TOUCHES_FRAMES = totalFrames(T);

/** `word`: index of the step's first word in the steps line. */
const STEPS: { label: string; icon: IconSvgElement; word: number }[] = [
  { label: "Write the job", icon: PencilEdit02Icon, word: 0 },
  { label: "Post it", icon: Megaphone01Icon, word: 3 },
  { label: "Read every CV", icon: FileSearchIcon, word: 5 },
  { label: "Send assessments", icon: Task01Icon, word: 8 },
  { label: "Chase replies", icon: Mail01Icon, word: 10 },
  { label: "Book interviews", icon: Calendar03Icon, word: 12 },
  { label: "Take notes", icon: Note01Icon, word: 14 },
  { label: "Compile everything", icon: Folder01Icon, word: 16 },
];

const NEVER = 1e6;
const pad = (n: number) => String(Math.max(0, Math.min(99, n))).padStart(2, "0");

function Counter({ value, label, tone = NAVY }: { value: string; label: string; tone?: string }): React.ReactElement {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div style={{ fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 132, lineHeight: 1, color: tone, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <Eyebrow>{label}</Eyebrow>
    </div>
  );
}

/** One picture for scenes 0-3: a headline slot, the counter, and the eight steps. */
function StepBoard({ dur, headline, count, label, shownAt, doneAt = [], shake = 0 }: { dur: number; headline?: React.ReactNode; count: string; label: string; shownAt: number[]; doneAt?: number[]; shake?: number }): React.ReactElement {
  const f = useF();
  return (
    <Stage dur={dur} ground="cool" gap={30}>
      <div style={{ height: 76, display: "flex", alignItems: "center" }}>{headline ? <Headline size={56}>{headline}</Headline> : null}</div>
      <Counter value={count} label={label} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, width: COL }}>
        {STEPS.map((s, i) => {
          const done = ease(f, doneAt[i] ?? NEVER, (doneAt[i] ?? NEVER) + 8);
          const jitter = shake * Math.sin((f + i * 7) * 0.9) * 1.6;
          return (
            <div
              key={s.label}
              style={{
                ...stamp(f, shownAt[i]),
                ...card,
                rotate: `${jitter}deg`,
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "18px 20px",
                background: done > 0.5 ? PG_50 : PAPER,
                borderColor: done > 0.5 ? PG_200 : COOL_200,
              }}
            >
              <Icon icon={done > 0.5 ? CheckmarkCircle02Icon : s.icon} size={30} color={done > 0.5 ? PG_700 : NAVY} />
              <div style={{ flex: 1, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 26, color: NAVY }}>{s.label}</div>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 18, color: done > 0.5 ? PG_700 : COOL_600 }}>{done > 0.5 ? "Tezera" : "You"}</div>
            </div>
          );
        })}
      </div>
    </Stage>
  );
}

// ─── 0. My brothers and sisters, come and count the steps in one hire. ───────

/** The illustration's figures stand on a flat edge at 64.5% of its height; the navy band starts there. */
const FIGURE_FOOT = 0.645;

function SceneOpen({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const { width, height, tall } = useLayout();
  const come = useWordOf("come");
  const lift = ease(f, come, come + 12, 0, 1, true);
  const bandH = tall ? 560 : 200;
  const imgW = width * (tall ? 1.6 : 1.4);
  const imgH = (imgW * 1024) / 1536;
  return (
    <AbsoluteFill>
      <StepBoard dur={dur} count="00" label="Your steps" shownAt={STEPS.map(() => NEVER)} />
      <AbsoluteFill style={{ transform: `translateY(${-100 * lift}%)`, background: INK_ON_DARK, overflow: "hidden" }}>
        <Img
          src={staticFile("shorts/touches/brothers-illustration.png")}
          style={{
            position: "absolute",
            width: imgW,
            height: imgH,
            left: (width - imgW) / 2,
            top: height - bandH - FIGURE_FOOT * imgH + 6, // +6: tuck the flat foot edge under the band
            transformOrigin: "50% 64.5%",
            transform: `scale(${interpolate(f, [0, come], [1, 1.05], CLAMP)})`,
          }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: bandH, background: NAVY, display: "flex", justifyContent: "center", paddingTop: 52 }}>
          <div style={{ ...rise(f, 2, 15, 18), fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 72, lineHeight: 1.1, color: INK_ON_DARK, textAlign: "center" }}>
            My brothers and <Accent>sisters,</Accent>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

// ─── 1. Write the job ... Compile everything. ────────────────────────────────

function SceneSteps({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const ats = STEPS.map((s) => useWord(s.word));
  return <StepBoard dur={dur} count={pad(ats.filter((a) => f >= a).length)} label="Your steps" shownAt={ats} />;
}

// ─── 2. That is the work before the decision. ────────────────────────────────

function SceneWork({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  return (
    <StepBoard
      dur={dur}
      headline={<>The work before <Accent>the decision.</Accent></>}
      count="08"
      label="Your steps"
      shownAt={STEPS.map(() => -40)}
      shake={interpolate(f, [0, 10, dur - 6, dur], [0, 1, 1, 0], CLAMP)}
    />
  );
}

// ─── 3. Tezera runs the processes between your decisions. ────────────────────

function SceneRuns({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const process = useWordOf("process");
  const doneAt = STEPS.map((_, i) => process + i * 5);
  return (
    <StepBoard
      dur={dur}
      headline={<>Tezera runs <Accent>the process.</Accent></>}
      count={pad(8 - doneAt.filter((a) => f >= a + 4).length)}
      label="Your steps"
      shownAt={STEPS.map(() => -40)}
      doneAt={doneAt}
    />
  );
}

// ─── 4. You approve the job. [Tezera runs the rest] You pick who to meet. ───

function Decision({ n, label, f, at }: { n: number; label: string; f: number; at: number }): React.ReactElement {
  return (
    <div style={{ ...rise(f, at, 14, 20), ...card, borderColor: ORANGE, display: "flex", alignItems: "center", gap: 18, padding: "22px 28px" }}>
      <div style={{ width: 40, height: 40, borderRadius: 20, background: ORANGE, color: PAPER, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 22 }}>{n}</div>
      <div style={{ flex: 1, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 32, color: NAVY }}>{label}</div>
      <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 20, color: ORANGE }}>You</div>
    </div>
  );
}

function Wire({ f, at }: { f: number; at: number }): React.ReactElement {
  return <div style={{ alignSelf: "center", width: 3, height: 26, background: COOL_200, transform: `scaleY(${ease(f, at, at + 8)})`, transformOrigin: "top" }} />;
}

function SceneGlue({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const approve = useWordOf("approve");
  const pick = useWordOf("pick");
  const band = approve + 8;
  const span = Math.max(16, pick - 2 - (band + 6));
  const tick = (i: number) => band + 6 + Math.round((i * span) / STEPS.length);
  return (
    <Stage dur={dur} ground="white" gap={0}>
      <div style={{ display: "flex", flexDirection: "column", width: COL * 0.86 }}>
        <Decision n={1} label="Approve the job" f={f} at={approve - 2} />
        <Wire f={f} at={band - 4} />
        <div style={{ ...rise(f, band, 14, 18), background: NAVY, borderRadius: 16, padding: "22px 26px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
            <div style={{ fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 34, color: INK_ON_DARK }}>Tezera</div>
            <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 18, letterSpacing: "0.12em", textTransform: "uppercase", color: NAVY_SOFT }}>runs the rest</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {STEPS.map((s, i) => {
              const done = f >= tick(i);
              return (
                <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, background: done ? "rgba(0, 166, 119, 0.16)" : "rgba(250, 246, 238, 0.06)" }}>
                  <Icon icon={done ? CheckmarkCircle02Icon : s.icon} size={22} color={done ? GREEN : NAVY_SOFT} />
                  <div style={{ fontFamily: FONT_SANS, fontWeight: 500, fontSize: 21, color: done ? INK_ON_DARK : NAVY_SOFT }}>{s.label}</div>
                </div>
              );
            })}
          </div>
        </div>
        <Wire f={f} at={pick - 8} />
        <Decision n={2} label="Pick who to meet" f={f} at={pick - 2} />
      </div>
    </Stage>
  );
}

const SCENES: SceneDef[] = [
  { render: (d) => <SceneOpen dur={d} />, cut: true, noCaptions: true },
  { render: (d) => <SceneSteps dur={d} />, cut: true },
  { render: (d) => <SceneWork dur={d} />, cut: true },
  { render: (d) => <SceneRuns dur={d} /> },
  { render: (d) => <SceneGlue dur={d} /> },
  { render: () => <SceneSting /> },
];

export function Touches(): React.ReactElement {
  return <ShortFilm name="touches" timing={T} scenes={SCENES} />;
}
