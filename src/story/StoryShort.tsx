/**
 * StoryShort: a Zack D. Films-style story short assembled from Blender shot clips.
 *
 * Inputs (made by scripts/story/*): public/story/<name>/timeline.json (words + shots),
 * shots/<id>.mp4 (one Blender camera move per shot) and shots/<id>.track.json (screen
 * positions of overlay points pinned to the 3D world), vo.mp3 (ElevenLabs).
 *
 * Look: a new picture on every shot, whip transitions with blur, 2-3 word white captions in
 * the lower third, a coloured keyword title on top, and overlays (arrows, labels, stamps,
 * puppet strings, rings, rewind) that follow the world as the camera moves.
 */
import React, { useState } from "react";
import {
  AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, continueRender, delayRender,
  interpolate, spring, staticFile, useCurrentFrame, Easing,
} from "remotion";
import { loadBrandFonts } from "../fonts";

export const FPS = 30;
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SANS = '"DM Sans", -apple-system, sans-serif';
const WHIP = 5; // frames of blur-whip at each side of a cut
const SFX = 0.35;

export type Word = { t: string; s: number; e: number };
type Pt = [number, number] | { world: number[] };
export type Overlay =
  | { type: "arrow"; at: number; from: Pt; to: Pt; until?: number }
  | { type: "label"; at: number; text: string; x: number; y: number; until?: number }
  | { type: "stamp"; at: number; text: string; x: number; y: number; color?: string; until?: number }
  | { type: "strings"; at: number; points: Pt[]; until?: number }
  | { type: "ring"; at: number; at_point: Pt; r?: number; until?: number }
  | { type: "rewind"; at: number; until?: number };
export type Shot = {
  id: string; text: string; scene: string; words: Word[];
  start: number; end: number; startFrame: number; endFrame: number; frames: number;
  keyword?: { text: string; color: string; emoji?: string }; // emoji: shown instead of the word, timed by text
  overlays?: Overlay[];
  // stills mode: each beat is one Blender still (shots/<id>_b<k>.png) shown from its word (or `at` s) to the next,
  // with a slow zoom (zoom: [from, to], about focus: [x%, y%]). clip: true keeps the rendered video instead.
  beats?: { word?: string; at?: number; zoom?: [number, number]; focus?: [number, number] }[];
  clip?: boolean;
  span?: [number, number]; // the clip covers only this part of the shot (fractions); its ends are held
};
export type Timeline = {
  name: string; title: string; fps: number; durationInFrames: number;
  audio: string | null; music: string | null; words: Word[]; shots: Shot[];
};
export type Tracks = Record<string, Record<string, [number, number][]>>;
export type StoryProps = { name: string; timeline?: Timeline; tracks?: Tracks };

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");

/* ── stills mode: beats cut on their words, each with a slow push ───────── */
function beatStarts(shot: Shot): number[] {
  const beats = shot.beats ?? [];
  let from = 0;
  return beats.map((b, k) => {
    if (k === 0) return 0;
    let t = b.at;
    if (t == null && b.word) {
      const key = clean(b.word);
      const hit = shot.words.find((w) => w.s - shot.start >= from && clean(w.t) === key);
      t = hit ? hit.s - shot.start : undefined;
    }
    const f = Math.round((t ?? (k * shot.frames) / beats.length / FPS) * FPS);
    from = f / FPS;
    return Math.min(Math.max(f, 1), shot.frames - 1);
  });
}

function BeatStills({ shot, name }: { shot: Shot; name: string }) {
  const frame = useCurrentFrame();
  const beats = shot.beats ?? [];
  const starts = beatStarts(shot);
  let k = 0;
  for (let i = 0; i < starts.length; i++) if (frame >= starts[i]) k = i;
  const b = beats[k];
  const end = k + 1 < starts.length ? starts[k + 1] : shot.frames;
  const p = interpolate(frame, [starts[k], end], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const [z0, z1] = b.zoom ?? [1.0, 1.08];
  const [fx, fy] = b.focus ?? [50, 45];
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile(`story/${name}/shots/${shot.id}_b${k}.png`)}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z0 + (z1 - z0) * p})`, transformOrigin: `${fx}% ${fy}%` }} />
    </AbsoluteFill>
  );
}

function SpanVideo({ shot, name }: { shot: Shot; name: string }) {
  const frame = useCurrentFrame();
  const src = staticFile(`story/${name}/shots/${shot.id}.mp4`);
  const style: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };
  if (!shot.span) return <OffthreadVideo src={src} muted style={style} />;
  const f0 = Math.round(shot.span[0] * (shot.frames - 1)), f1 = Math.round(shot.span[1] * (shot.frames - 1));
  const len = f1 - f0 + 1;
  // before the action: its first frame with a slow push; after: its last frame, still pushing
  const push = 1 + 0.06 * (frame / shot.frames);
  const held = (at: number) => (
    <AbsoluteFill style={{ transform: `scale(${push})` }}>
      <Freeze frame={at}><OffthreadVideo src={src} muted style={style} /></Freeze>
    </AbsoluteFill>
  );
  if (frame < f0) return held(0);
  if (frame > f1) return held(len - 1);
  return (
    <AbsoluteFill style={{ transform: `scale(${push})` }}>
      <Sequence from={f0} layout="none"><OffthreadVideo src={src} muted style={style} /></Sequence>
    </AbsoluteFill>
  );
}

/* ── shots with whip transitions ──────────────────────────────────────── */
function ShotClip({ shot, name, first, last }: { shot: Shot; name: string; first: boolean; last: boolean }) {
  const frame = useCurrentFrame(); // local to the shot's Sequence
  const inP = first ? 1 : interpolate(frame, [0, WHIP], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const outP = last ? 0 : interpolate(frame, [shot.frames - WHIP, shot.frames], [0, 1], { ...CL, easing: Easing.in(Easing.cubic) });
  // slide + zoom + blur; the zoom always covers the slide, so no black edge shows
  const x = (1 - inP) * 10 - outP * 10;
  const blur = (1 - inP) * 24 + outP * 24;
  return (
    <AbsoluteFill style={{ transform: `translateX(${x}%) scale(${1 + 0.25 * (1 - inP) + 0.25 * outP})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
      {shot.beats && !shot.clip ? <BeatStills shot={shot} name={name} /> : <SpanVideo shot={shot} name={name} />}
    </AbsoluteFill>
  );
}

/* ── captions: 2-3 word phrases, white, lower third ───────────────────── */
type Group = { words: Word[]; start: number; end: number };
function phrases(words: Word[]): Group[] {
  const out: Group[] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    if (!next || cur.length >= 3 || /[.,?!;:]$/.test(w.t) || next.s - w.e > 0.3) {
      out.push({ words: cur, start: cur[0].s, end: w.e });
      cur = [];
    }
  });
  return out;
}
function Captions({ words }: { words: Word[] }) {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const [gs] = useState(() => phrases(words));
  const gi = gs.findIndex((g, i) => t >= g.start - 0.04 && t < (gs[i + 1]?.start ?? 1e9) - 0.04);
  if (gi < 0 || t > gs[gi].end + 0.6) return null;
  const g = gs[gi];
  const pop = spring({ frame: frame - Math.round((g.start - 0.04) * FPS), fps: FPS, config: { damping: 15, stiffness: 260, mass: 0.5 } });
  const text = g.words.map((w) => w.t).join(" ").replace(/[,;:]$/, "");
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1430, display: "flex", justifyContent: "center" }}>
      <div style={{
        fontFamily: SANS, fontWeight: 600, fontSize: 76, lineHeight: 1.08, color: "#FFFFFF", textAlign: "center",
        WebkitTextStroke: "10px rgba(0,0,0,0.85)", paintOrder: "stroke fill",
        textShadow: "0 6px 18px rgba(0,0,0,0.45)", transform: `scale(${0.82 + 0.18 * pop})`,
      }}>{text}</div>
    </div>
  );
}

/* ── keyword title: pops when its word is spoken ──────────────────────── */
function Keyword({ shot }: { shot: Shot }) {
  const frame = useCurrentFrame(); // shot-local
  if (!shot.keyword) return null;
  const k = shot.keyword;
  const firstKey = clean(k.text.split(" ")[0]);
  const hit = shot.words.find((w) => clean(w.t) === firstKey);
  const at = Math.max(0, Math.round(((hit?.s ?? shot.start + 0.2) - shot.start) * FPS));
  const p = spring({ frame: frame - at, fps: FPS, config: { damping: 11, stiffness: 220, mass: 0.7 } });
  if (frame < at) return null;
  if (k.emoji) {
    const beat = 1 + 0.07 * Math.max(0, Math.sin(((frame - at) / FPS) * Math.PI * 2.4));
    return (
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{
          fontFamily: "'Noto Color Emoji', sans-serif", fontSize: 230, lineHeight: 1,
          filter: "drop-shadow(0 10px 24px rgba(0,0,0,0.35))", transform: `scale(${p * beat}) rotate(${(1 - p) * -10}deg)`,
        }}>{k.emoji}</div>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", top: 190, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{
        fontFamily: SANS, fontWeight: 600, fontSize: 132, letterSpacing: 2, color: k.color,
        WebkitTextStroke: "12px #FFFFFF", paintOrder: "stroke fill",
        textShadow: "0 10px 28px rgba(0,0,0,0.35)", transform: `scale(${p}) rotate(${(1 - p) * -8}deg)`,
      }}>{k.text}</div>
    </div>
  );
}

/* ── overlays ─────────────────────────────────────────────────────────── */
function point(p: Pt, key: string, track: Record<string, [number, number][]> | undefined, frame: number): [number, number] | null {
  if (Array.isArray(p)) return p;
  const arr = track?.[key];
  if (!arr || !arr.length) return null;
  return arr[Math.min(arr.length - 1, Math.max(0, frame))];
}
const draw = (frame: number, at: number, dur = 9) => interpolate(frame, [at, at + dur], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });

function Overlays({ shot, track }: { shot: Shot; track?: Record<string, [number, number][]> }) {
  const frame = useCurrentFrame(); // shot-local
  return (
    <AbsoluteFill>
      {(shot.overlays ?? []).map((ov, i) => {
        const at = Math.round(ov.at * FPS);
        const until = ov.until != null ? Math.round(ov.until * FPS) : shot.frames;
        if (frame < at || frame > until) return null;
        const p = draw(frame, at);
        if (ov.type === "arrow") {
          const a = point(ov.from, `o${i}.from`, track, frame), b = point(ov.to, `o${i}.to`, track, frame);
          if (!a || !b) return null;
          const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * 0.25, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * 0.25;
          const ang = Math.atan2(b[1] - my, b[0] - mx);
          const d = `M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}`;
          const head = (s: number) => `M${b[0] - 46 * Math.cos(ang - 0.5 * s)},${b[1] - 46 * Math.sin(ang - 0.5 * s)} L${b[0]},${b[1]}`;
          return (
            <svg key={i} width={1080} height={1920} style={{ position: "absolute" }}>
              {[["#111", 22], ["#FFFFFF", 12]].map(([c, w]) => (
                <g key={c as string} stroke={c as string} strokeWidth={w as number} fill="none" strokeLinecap="round">
                  <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
                  {p > 0.95 && <><path d={head(1)} /><path d={head(-1)} /></>}
                </g>
              ))}
            </svg>
          );
        }
        if (ov.type === "strings") {
          return (
            <svg key={i} width={1080} height={1920} style={{ position: "absolute" }}>
              {ov.points.map((pt, j) => {
                const q = point(pt, `o${i}.p${j}`, track, frame);
                if (!q) return null;
                const pj = draw(frame, at + j * 3, 12);
                return (
                  <g key={j}>
                    <line x1={q[0]} y1={-10} x2={q[0]} y2={-10 + (q[1] + 10) * pj} stroke="rgba(255,255,255,0.92)" strokeWidth={4} />
                    {pj > 0.98 && <circle cx={q[0]} cy={q[1]} r={9} fill="#FFFFFF" stroke="#111" strokeWidth={3} />}
                  </g>
                );
              })}
            </svg>
          );
        }
        if (ov.type === "ring") {
          const q = point(ov.at_point, `o${i}.at_point`, track, frame);
          if (!q) return null;
          const r = (ov.r ?? 110) * (0.6 + 0.4 * p);
          return (
            <svg key={i} width={1080} height={1920} style={{ position: "absolute" }}>
              <circle cx={q[0]} cy={q[1]} r={r} fill="none" stroke="#111" strokeWidth={16} opacity={p} />
              <circle cx={q[0]} cy={q[1]} r={r} fill="none" stroke="#FFE14D" strokeWidth={9} opacity={p} />
            </svg>
          );
        }
        if (ov.type === "label") {
          const s = spring({ frame: frame - at, fps: FPS, config: { damping: 13, stiffness: 240, mass: 0.6 } });
          return (
            <div key={i} style={{ position: "absolute", left: ov.x, top: ov.y, transform: `translate(-50%,-50%) scale(${s})` }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 54, color: "#111", background: "#FFFFFF", borderRadius: 18, padding: "10px 28px", whiteSpace: "nowrap", boxShadow: "0 8px 24px rgba(0,0,0,0.3)" }}>{ov.text}</div>
            </div>
          );
        }
        if (ov.type === "stamp") {
          const s = interpolate(frame, [at, at + 6], [2.2, 1], { ...CL, easing: Easing.in(Easing.cubic) });
          const c = ov.color ?? "#E0262B";
          return (
            <div key={i} style={{ position: "absolute", left: ov.x, top: ov.y, transform: `translate(-50%,-50%) rotate(-12deg) scale(${s})`, opacity: Math.min(1, (frame - at) / 3) }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 110, color: c, border: `10px solid ${c}`, borderRadius: 16, padding: "0 30px", letterSpacing: 6 }}>{ov.text}</div>
            </div>
          );
        }
        if (ov.type === "rewind") {
          return (
            <div key={i} style={{ position: "absolute", left: 540, top: 960, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * p})`, opacity: p * 0.9 }}>
              <svg width={220} height={220} viewBox="0 0 220 220">
                <circle cx={110} cy={110} r={100} fill="rgba(0,0,0,0.35)" />
                <path d="M110 60 L55 110 L110 160 Z M170 60 L115 110 L170 160 Z" fill="#FFFFFF" />
              </svg>
            </div>
          );
        }
        return null;
      })}
    </AbsoluteFill>
  );
}

/* ── composition ──────────────────────────────────────────────────────── */
export function StoryShort({ name, timeline, tracks }: StoryProps): React.ReactElement {
  const [handle] = useState(() => delayRender("fonts"));
  React.useEffect(() => { loadBrandFonts().then(() => continueRender(handle)); }, [handle]);
  if (!timeline) return <AbsoluteFill style={{ background: "#000" }} />;
  const shots = timeline.shots;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shots.map((sh, k) => (
        <Sequence key={sh.id} from={sh.startFrame} durationInFrames={sh.frames} name={sh.id}>
          <ShotClip shot={sh} name={name} first={k === 0} last={k === shots.length - 1} />
          <Overlays shot={sh} track={tracks?.[sh.id]} />
          <Keyword shot={sh} />
        </Sequence>
      ))}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.28) 100%)" }} />
      <Captions words={timeline.words} />
      {timeline.audio && <Audio src={staticFile(timeline.audio)} />}
      {timeline.music && <Audio src={staticFile(timeline.music)} volume={0.12} loop />}
      {shots.slice(1).map((sh) => (
        <Sequence key={`w${sh.id}`} from={Math.max(0, sh.startFrame - 4)} durationInFrames={20} layout="none">
          <Audio src={staticFile("ai/whoosh.wav")} volume={0.3 * SFX} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
