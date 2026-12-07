import React from "react";
import { interpolate } from "remotion";
import { AiChat02Icon, Alert02Icon, Cursor01Icon } from "@hugeicons/core-free-icons";
import { CLAMP, COOL_200, COOL_600, COOL_700, FONT_SANS, FONT_SERIF, NAVY, ORANGE, PAPER } from "../brand/motion";
import {
  Accent,
  COL,
  Icon,
  KineticLines,
  PG_700,
  Pill,
  SceneSting,
  ShortFilm,
  Stage,
  card,
  ease,
  rise,
  stamp,
  totalFrames,
  useF,
  useWordOf,
} from "./kit";
import type { SceneDef, Timing } from "./kit";
import timing from "./explained.timing.json";

/** Short 3 - "Every score, explained". Script: output/shorts/scripts.md. */

const T = timing as Timing;
export const EXPLAINED_FRAMES = totalFrames(T);

const CRITERIA = [
  { name: "Audience growth", score: 4, quote: "I grew our page from 3k to 18k in eight months.", why: "Real growth, with numbers." },
  { name: "Turning posts into sales", score: 3, quote: "Our campaign posts drove about 40 orders.", why: "One result. No repeat yet." },
  { name: "Brand voice", score: 4, quote: "I wrote every caption for two food brands.", why: "Clear ownership of the voice." },
];

function Head({ f, verdictAt, open = 0 }: { f: number; verdictAt: number; open?: number }): React.ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24, padding: "26px 32px", borderBottom: open ? `2px solid ${COOL_200}` : undefined }}>
      <div style={{ width: 64, height: 64, borderRadius: 32, background: COOL_200, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, fontWeight: 600, fontSize: 24, color: COOL_700 }}>AO</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 30, color: NAVY }}>Amaka Obi</div>
        <div style={{ fontFamily: FONT_SANS, fontSize: 22, color: COOL_600 }}>Social Media Manager</div>
      </div>
      <div style={stamp(f, verdictAt)}>
        <Pill style={{ fontSize: 24, gap: 10 }}>
          <Icon icon={AiChat02Icon} size={24} color={COOL_600} />
          Not a match
        </Pill>
      </div>
    </div>
  );
}

// ─── 0. Would you reject someone because AI said, not a match? ──────────────

function SceneReject({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const reject = useWordOf("reject");
  const not = useWordOf("not");
  const cx = interpolate(f, [reject, reject + 26], [300, 40], { ...CLAMP });
  const cy = interpolate(f, [reject, reject + 26], [220, 10], { ...CLAMP });
  return (
    <Stage dur={dur} ground="cool" gap={34}>
      <div style={{ ...rise(f, 2, 16, 26), ...card, width: COL, boxSizing: "border-box" }}>
        <Head f={f} verdictAt={not} />
      </div>
      <div style={{ ...rise(f, reject - 4), position: "relative" }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 28, padding: "18px 40px", borderRadius: 10, border: `2px solid ${NAVY}`, color: NAVY, background: PAPER }}>Reject</div>
        <div style={{ position: "absolute", left: 80 + cx, top: 30 + cy }}>
          <Icon icon={Cursor01Icon} size={44} color={NAVY} />
        </div>
      </div>
    </Stage>
  );
}

// ─── 1. Neither would we. ────────────────────────────────────────────────────

function SceneNeither({ dur }: { dur: number }): React.ReactElement {
  return <KineticLines dur={dur} lines={[{ at: 2, node: <>Neither would <Accent>we.</Accent></> }]} />;
}

// ─── 2. On Tezera, there's a reason behind every score. ─────────────────────

function Row({ c, f, at, quoteAt, whyAt, scoreAt, last }: { c: (typeof CRITERIA)[number]; f: number; at: number; quoteAt: number; whyAt: number; scoreAt: number; last: boolean }): React.ReactElement {
  return (
    <div style={{ ...rise(f, at, 12, 14), padding: "22px 32px", borderBottom: last ? undefined : `2px solid ${COOL_200}`, display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 26, color: NAVY }}>{c.name}</div>
        <div style={stamp(f, scoreAt)}>
          <Pill tone={c.score >= 4 ? "green" : "gray"} style={{ fontSize: 22, padding: "8px 16px" }}>{c.score} / 5</Pill>
        </div>
      </div>
      <div style={{ ...rise(f, quoteAt, 12, 10), fontFamily: FONT_SERIF, fontStyle: "italic", fontSize: 28, lineHeight: 1.3, color: COOL_700 }}>“{c.quote}”</div>
      <div style={{ ...rise(f, whyAt, 12, 10), fontFamily: FONT_SANS, fontSize: 22, color: PG_700 }}>{c.why}</div>
    </div>
  );
}

function SceneOpens({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const opens = useWordOf("reason");
  const h = ease(f, opens, opens + 16, 0, 1, true);
  return (
    <Stage dur={dur} ground="cool" gap={34} headline={<>A reason behind <Accent>every score.</Accent></>}>
      <div style={{ ...card, width: COL, boxSizing: "border-box", overflow: "hidden" }}>
        <Head f={f} verdictAt={-40} open={h} />
        <div style={{ height: 260 * h, overflow: "hidden", padding: h ? "8px 32px" : 0, display: "flex", flexDirection: "column", gap: 18, justifyContent: "center" }}>
          {[0.82, 0.6, 0.72].map((w, i) => (
            <div key={i} style={{ height: 12, width: `${w * 100}%`, borderRadius: 6, background: COOL_200, opacity: ease(f, opens + 6 + i * 4, opens + 14 + i * 4) }} />
          ))}
        </div>
      </div>
    </Stage>
  );
}

// ─── 3. Each criterion: their own words, and why. ────────────────────────────

function SceneCriteria({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const crit = useWordOf("shows");
  const words = useWordOf("own");
  const why = useWordOf("why");
  return (
    <Stage dur={dur} ground="cool">
      <div style={{ ...card, width: COL, boxSizing: "border-box", overflow: "hidden" }}>
        {CRITERIA.map((c, i) => (
          <Row key={c.name} c={c} f={f} at={crit - 4 + i * 4} quoteAt={words + i * 5} whyAt={why + i * 5} scoreAt={why + 10 + i * 5} last={i === CRITERIA.length - 1} />
        ))}
      </div>
    </Stage>
  );
}

// ─── 4. Missed a deal-breaker? You see exactly which one. ────────────────────

function SceneDealBreaker({ dur }: { dur: number }): React.ReactElement {
  const f = useF();
  const missed = useWordOf("missed");
  const exactly = useWordOf("exactly");
  return (
    <Stage dur={dur} ground="cool" gap={30}>
      <div style={{ ...card, width: COL, boxSizing: "border-box", overflow: "hidden" }}>
        {CRITERIA.slice(0, 2).map((c, i) => (
          <Row key={c.name} c={c} f={f} at={-40} quoteAt={-40} whyAt={-40} scoreAt={-40} last={false} />
        ))}
        <div style={{ ...rise(f, missed, 14, 20), padding: "24px 32px", display: "flex", alignItems: "center", gap: 16, background: interpolate(f, [exactly, exactly + 8], [0, 1], CLAMP) > 0.5 ? "#FCEEE8" : PAPER }}>
          <Icon icon={Alert02Icon} size={30} color={ORANGE} />
          <div style={{ flex: 1, fontFamily: FONT_SANS, fontWeight: 600, fontSize: 26, color: NAVY }}>Can work from our Lagos office</div>
          <div style={stamp(f, exactly)}>
            <Pill tone="orange" style={{ fontSize: 22, padding: "8px 16px" }}>Deal-breaker missed</Pill>
          </div>
        </div>
      </div>
    </Stage>
  );
}

// ─── 6. You read the reason. You make the call. ──────────────────────────────

function SceneCall({ dur }: { dur: number }): React.ReactElement {
  return (
    <KineticLines
      dur={dur}
      lines={[
        { at: 2, node: "You read the reason." },
        { at: useWordOf("you", 3) - 2, node: <>You make <Accent>the call.</Accent></> },
      ]}
    />
  );
}

const SCENES: SceneDef[] = [
  { render: (d) => <SceneReject dur={d} /> },
  { render: (d) => <SceneNeither dur={d} /> },
  { render: (d) => <SceneOpens dur={d} />, cut: true },
  { render: (d) => <SceneCriteria dur={d} />, cut: true },
  { render: (d) => <SceneDealBreaker dur={d} /> },
  { render: (d) => <SceneCall dur={d} /> },
  { render: () => <SceneSting /> },
];

export function Explained(): React.ReactElement {
  return <ShortFilm name="explained" timing={T} scenes={SCENES} />;
}
