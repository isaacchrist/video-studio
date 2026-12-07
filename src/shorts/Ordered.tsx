import React from "react";
import { interpolate } from "remotion";
import { AiChat02Icon, Target02Icon } from "@hugeicons/core-free-icons";
import { CLAMP, COOL_200, COOL_600, COOL_700, FONT_SANS, FONT_SERIF, GREEN, NAVY, ORANGE, PAPER } from "../brand/motion";
import {
  Accent,
  COL,
  Eyebrow,
  Icon,
  KineticLines,
  Pill,
  SceneSting,
  ShortFilm,
  Stage,
  TypeLine,
  card,
  ease,
  rise,
  stamp,
  totalFrames,
  useF,
  useWordOf,
} from "./kit";
import type { SceneDef, Timing } from "./kit";
import timing from "./ordered.timing.json";

/** Short 1 - "What you ordered vs. what you got". Script: output/shorts/scripts.md. */

const T = timing as Timing;
export const ORDERED_FRAMES = totalFrames(T);

const PROMPT = "Write a job description for a social media manager.";
const BUZZ = ["Dynamic self-starter", "Fast-paced environment", "Excellent communication skills", "Proven track record", "Team player"];
const ANSWER = "Grow our Instagram from 2k to 10k engaged followers, and turn it into 50 orders a month.";

// ─── 0. You asked AI. It gave you one. ───────────────────────────────────────

function GenericDoc({ shown, strikeAt }: { shown: number; strikeAt?: number[] }): React.ReactElement {
  const f = useF();
  return (
    <div style={{ ...card, width: COL, padding: "34px 40px", display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 40, color: NAVY }}>Social Media Manager</div>
      <div style={{ height: 10, width: "88%", borderRadius: 5, background: COOL_200 }} />
      <div style={{ height: 10, width: "64%", borderRadius: 5, background: COOL_200 }} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 6 }}>
        {BUZZ.map((b, i) => {
          const at = shown + i * 5;
          const s = strikeAt ? ease(f, strikeAt[i], strikeAt[i] + 8) : 0;
          return (
            <div key={b} style={{ ...stamp(f, at), position: "relative" }}>
              <Pill style={{ opacity: 1 - s * 0.45 }}>{b}</Pill>
              <div style={{ position: "absolute", left: 14, top: "50%", height: 4, borderRadius: 2, background: ORANGE, width: `calc((100% - 28px) * ${s})` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SceneAsked({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const gave = useWordOf("gave");
  return (
    <Stage dur={dur} ground="cool" gap={34}>
      <div style={{ ...rise(f, 2), ...card, width: COL, padding: "22px 28px", display: "flex", gap: 18, alignItems: "flex-start" }}>
        <Icon icon={AiChat02Icon} size={34} color={COOL_600} />
        <TypeLine text={PROMPT} start={6} cpf={1.6} fontSize={30} />
      </div>
      <div style={{ ...rise(f, gave - 4, 16, 30) }}>
        <GenericDoc shown={gave + 2} />
      </div>
    </Stage>
  );
}

// ─── 1. It sounds professional. It says nothing. ─────────────────────────────

function SceneNothing({ dur }: { dur: number }): React.ReactElement {
  const nothing = useWordOf("nothing");
  const need = useWordOf("need");
  const step = Math.max(4, Math.floor((need - nothing) / BUZZ.length));
  const f = useF();
  return (
    <Stage dur={dur} ground="cool" gap={40} headline={<>Sounds right. Says <Accent>nothing.</Accent></>}>
      <GenericDoc shown={-40} strikeAt={BUZZ.map((_, i) => nothing + i * step)} />
      <div style={{ ...rise(f, need, 14, 16), fontFamily: FONT_SANS, fontWeight: 500, fontSize: 28, color: COOL_700 }}>What do you actually need?</div>
    </Stage>
  );
}

// ─── 2. Nobody hires to fill a role. You hire for an outcome. ────────────────

function SceneOutcome({ dur }: { dur: number }): React.ReactElement {
  return (
    <KineticLines
      dur={dur}
      lines={[
        { at: 2, node: "Nobody hires to fill a role." },
        { at: useWordOf("everyone") - 2, node: <>Everyone hires for an <Accent>outcome.</Accent></> },
      ]}
    />
  );
}

// ─── 3. So Tezera starts there. What must this person deliver? ───────────────

function Question({ qAt, typeAt, f }: { qAt: number; typeAt: number; f: number }): React.ReactElement {
  return (
    <div style={{ ...card, width: COL, padding: "36px 40px", display: "flex", flexDirection: "column", gap: 22 }}>
      <Eyebrow>Tezera asks</Eyebrow>
      <div style={{ ...rise(f, qAt, 14, 18), fontFamily: FONT_SERIF, fontWeight: 600, fontSize: 52, lineHeight: 1.1, color: NAVY }}>
        What must this person <Accent>deliver?</Accent>
      </div>
      <div style={{ borderTop: `2px solid ${COOL_200}`, paddingTop: 22 }}>
        <TypeLine text={ANSWER} start={typeAt} cpf={1.5} fontSize={30} />
      </div>
    </div>
  );
}

function SceneAsk({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const what = useWordOf("what");
  return (
    <Stage dur={dur} ground="white">
      <div style={rise(f, 2, 16, 30)}>
        <Question qAt={what - 3} typeAt={what + 14} f={f} />
      </div>
    </Stage>
  );
}

// ─── 4. Then every applicant is measured against that unique outcome. ───────

function OutcomeBar({ f, at }: { f: number; at: number }): React.ReactElement {
  return (
    <div style={{ ...rise(f, at), display: "flex", alignItems: "center", gap: 16, background: NAVY, color: PAPER, borderRadius: 14, padding: "18px 26px", width: COL, boxSizing: "border-box" }}>
      <Icon icon={Target02Icon} size={32} color={ORANGE} />
      <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 26, lineHeight: 1.3 }}>10k engaged followers · 50 orders a month</div>
    </div>
  );
}


const APPLICANTS = [
  { name: "Amaka Obi", fit: 0.88 },
  { name: "Tunde Bello", fit: 0.71 },
  { name: "Zainab Yusuf", fit: 0.46 },
  { name: "Chidi Okeke", fit: 0.32 },
];

function SceneMeasure({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const measured = useWordOf("measured");
  const template = useWordOf("template");
  return (
    <Stage dur={dur} ground="cool" gap={22}>
      <OutcomeBar f={f} at={0} />
      <div style={{ ...rise(f, 4, 14, 26), ...card, width: COL, boxSizing: "border-box" }}>
        {APPLICANTS.map((a, i) => {
          const p = ease(f, measured + i * 4, measured + i * 4 + 18);
          const strong = a.fit >= 0.7;
          return (
            <div key={a.name} style={{ display: "flex", alignItems: "center", gap: 24, padding: "20px 30px", borderTop: i ? `2px solid ${COOL_200}` : undefined }}>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 28, color: NAVY, width: 230 }}>{a.name}</div>
              <div style={{ flex: 1, height: 12, borderRadius: 6, background: COOL_200, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${a.fit * p * 100}%`, background: strong ? GREEN : "#B9B6C7", borderRadius: 6 }} />
              </div>
              <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 26, color: strong ? "#177A50" : COOL_600, width: 70, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                {Math.round(a.fit * p * 100)}%
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ ...stamp(f, template - 2), position: "relative" }}>
        <Pill style={{ fontSize: 24 }}>Generic template</Pill>
        <div style={{ position: "absolute", left: 14, right: 14, top: "50%", height: 4, borderRadius: 2, background: ORANGE, transform: `scaleX(${interpolate(f, [template + 6, template + 14], [0, 1], CLAMP)})`, transformOrigin: "left" }} />
      </div>
    </Stage>
  );
}

const SCENES: SceneDef[] = [
  { render: (d) => <SceneAsked dur={d} /> },
  { render: (d) => <SceneNothing dur={d} /> },
  { render: (d) => <SceneOutcome dur={d} /> },
  { render: (d) => <SceneAsk dur={d} /> },
  { render: (d) => <SceneMeasure dur={d} /> },
  { render: () => <SceneSting /> },
];

export function Ordered(): React.ReactElement {
  return <ShortFilm name="ordered" timing={T} scenes={SCENES} />;
}
