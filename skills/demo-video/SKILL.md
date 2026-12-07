---
name: demo-video
argument-hint: [what process/feature to demo - e.g. "how assessments work"]
description: Produce a polished, brand-matched 1:1 square demo video of a Tezera process from a screen recording + the user's voiceover. Use when the user says "demo video", "make a demo", "record a demo of <feature>", "show how <X> works as a video", or wants to repeat the demo-video pipeline. The user records the screen and the voice; this skill scopes coverage, writes the script, then cuts, syncs, animates, scores, and renders the final cut.
---

# Demo Video

Turn a screen recording + the user's voiceover into a finished, on-brand Tezera
demo - a **1:1 square (1080×1080)** cut built for Twitter/X and mobile feeds. The
user drives the app and records their own voice; **you** do everything else: scope
what to capture, write the script, cut the footage, sync it to the voice, add the
bookend cards / timer / animations, mix music, and render.

## Remotion code: the official Remotion skills are the source of truth

For **how to write Remotion itself** - composition structure, `<Sequence>`/`<Series>`,
`spring`/`interpolate` animation, `useCurrentFrame`/`useVideoConfig`, fonts, audio &
video, captions, and rendering - **load the `remotion-best-practices` skill first** and
follow it. It's the hub that links the rest of the official bundle
(`remotion-create`, `remotion-markup`, `remotion-interactivity`, `remotion-render`,
`remotion-captions`, `remotion-saas`, `mediabunny`), all installed globally. Consult it
before scaffolding a composition (Phase 5), extending a toolkit component, or debugging a
render - don't reason about Remotion mechanics from memory.

**Division of labor:** the Remotion skills own *correct Remotion*; this skill owns the
*Tezera demo* on top of it - the brand bookends, the `FootageFrameSquare` crop/zoom
engine, the VO-as-master beat mapping, the 1:1 / 30fps conventions, and the ephemeral
per-demo workflow. On Remotion mechanics, the Remotion skills win; where they'd dilute
the brand or the pipeline below, this skill wins.

## `~/video-studio` is a reusable TOOLKIT, not a per-demo project

It holds only the parts that carry across **every** demo. Drive them; don't rebuild them:

- **Components** (`src/components/`): `FootageFrameSquare` (the crop/zoom/transition
  engine), `HookCardSquare` (open), `EndCardSquare` (close), `Timer` (live elapsed
  overlay), `TezeraLogo`.
- **Scripts** (`scripts/`): `transcribe`, `clean-vo`, `mix-audio`, `mux`,
  `contact-sheet`, `cut-segment`.
- **Brand/config**: `src/brand.ts`, `src/fonts.ts` + `public/fonts/`, `package.json`,
  `remotion.config.ts`, `tsconfig.json`, `src/index.ts`, `.gitignore`.

Each demo is **ephemeral**. You scaffold `src/scenes.ts` (the timeline) + a
`src/<Demo>.tsx` composition, register it in `src/Root.tsx`, render, deliver - then
keep only the final mp4 and tear the rest down (Phase 7). The full templates for
the two scaffolded files are in **Scaffolding**, below - so no old demo needs to be
kept around as an example.

## Operating principles
- **Real UI copy only.** Every on-screen word in a card/caption must be captured
  verbatim from the app or be brand copy. Never invent product claims.
- **Honesty over hype.** A timer or claim ("under 6 minutes") must reflect the
  *real* recorded session - map the timer to true elapsed time.
- **The voice is the master track**, timed to **word-level** timestamps (not
  Whisper's coarse segments - see Phase 4). Re-time footage to the VO, never the reverse.
- **Map before you render** (Phase 2.5) - the single biggest time-saver.
- **Slow recording, fast edit.** User goes slow; you speed-ramp dead air. Never slow footage down.
- **Match the landing page** - Editorial brand (see Brand).
- Pre-launch: no backward-compat shims. Refactoring the toolkit components/scripts
  is Codex's lane; the per-demo `scenes.ts` + composition you scaffold fresh each time.

## The pipeline

### Phase 0 - Scope ("what we'll cover")
Produce a **scene brief** (inline, or a scratch `.md` you delete in Phase 7). Use
`AskUserQuestion` for the few real choices: the concrete example (role/candidate),
must-hit moments, length (~45–60s). Then write: a **scene list** (Hook → footage
beats → End) with the hero moment; a **shot list** (what to capture, in order, with
"pause N s here"); the ~100-word **VO draft** mapped to scenes. Confirm before they record.

### Phase 1 - Recording handoff
Give the user a recording brief: hide dev chrome (Dev hygiene), the 5 golden rules
(go slow; pause on anything new; park the mouse while AI thinks; scroll slow/steady;
keep going through small fluffs). They screen-record to Desktop and tell you the
filename; they voice-record separately - soft room, close mic, 3s of room tone first.

### Phase 2 - Footage prep
1. `ffprobe` the raw. Cut fumbles/404s: `scripts/contact-sheet.sh` to find bounds,
   then `scripts/cut-segment.sh <raw> <clean> <start> <end>`.
2. Remux to `public/`: `ffmpeg -i clean.mov -c copy public/<demo>.mp4`. **Record the
   source pixel dimensions** (e.g. 3024×1654 - high-DPI; a full-height square crop
   downscales to 1080 and stays crisp).

### Phase 2.5 - MAP (⭐ the gate that kills re-renders)
Before building ANY composition, make two artifacts and reconcile them:
1. **Footage map** - source-time → what's on screen, *including layout changes*
   (a two-column panel popping in; a stepper advancing step→step; chat auto-scroll).
   Sample with `ffmpeg -vf "select='eq(n\,N)+...',tile=AxB"` contact sheets and READ
   them. For long takes, delegate frame-classification to a general-purpose sub-agent
   with the beat list + visual descriptors; verify the hero beats yourself.
2. **Word-level VO timestamps** (after Phase 4) - see Phase 4.
Then write a **beat table**: VO phrase → the word's timestamp → the source window
where that content is *actually visible* → the crop viewport. Validate it on a
contact sheet **before the first full render**. Skipping this is what makes visuals
lag the voice and forces 6–8 re-renders.

### Phase 3 - Script (timed)
Write the VO in the user's voice/tone (ask/keep what they liked - casual vs polished).
Cut filler, smooth connective tissue. Include recording tips (soft room, close mic,
line-by-line, 3s room tone at the start).

### Phase 4 - Voice
1. `scripts/transcribe.sh <vo.m4a>` → text + segment timestamps (rough).
2. ⚠️ **Get WORD-level timestamps from the FINAL/cleaned audio and time beats to
   those.** Segments are coarse and can start 3–6s before the key word (a segment
   "here's your ideal hire the exact person…" labelled 35.8s when "ideal hire" is
   really said at 40.0s) → timing to segments makes every visual fire early. Use:
   `curl https://api.groq.com/openai/v1/audio/transcriptions -H "Authorization: Bearer $GROQ_API_KEY" -F file=@audio.wav -F model=whisper-large-v3 -F response_format=verbose_json -F "timestamp_granularities[]=word"`
3. `scripts/clean-vo.sh <vo.m4a> _local/voice-overs/vo-clean.wav [trim_s]` → −16 LUFS.
   (Cleaning can't fix room reverb - if it sounds hollow, have them re-record close-mic'd.)

### Phase 5 - Scaffold + stitch + score
> Writing or debugging Remotion here? Load **`remotion-best-practices`** first (see the
> source-of-truth note near the top) - it's the authority on `<Sequence>`,
> `spring`/`interpolate`, fonts, and rendering. This skill's scaffolding below is the
> Tezera-specific layer on top of it.
1. Scaffold `src/scenes.ts` + `src/<Demo>.tsx` (see **Scaffolding**) and register in `src/Root.tsx`.
2. Set each beat's source window + viewport **from the MAP**: square crop to the
   active column; a full-frame viewport letterboxes onto white for "establishing"
   zoom-out/in; use `keyframes` for multi-stage moves (left → full → right). Start a
   beat AFTER any layout reflow settles (e.g. the two-column pop-in) to avoid a glitch.
3. `npx remotion render <Demo> out/<demo>-silent.mp4 --codec h264`. **Verify stills
   before trusting** (`ffmpeg -vf "select='eq(n\,N)+...',tile=AxB" -frames:v 1 sheet.png`).
4. Mix: `scripts/mix-audio.sh <vo-clean.wav> <music.mp3> out/audio.wav <video_secs>`
   then `scripts/mux.sh out/<demo>-silent.mp4 out/audio.wav out/<demo>.mp4`. Open it.

### Phase 6 - Deliver + iterate
Open the final, summarize what's in it, ask targeted feedback (music level, any beat
drifting off the voice, pacing). Re-render on notes. Music must be royalty-free (user
supplies, or recommend Uppbeat / YouTube Audio Library / Pixabay).

### Phase 7 - Clean up (closing step, not optional)
Keep only **the final mp4** + the **toolkit**. Delete: the demo's `scenes.ts` +
composition + its `Root` registration (revert Root to the empty stub), the footage
`public/<demo>.mp4` once you're sure you're done, and all intermediates (silent
renders, mixed wavs, transcripts, scratch `.md`s). Move irreplaceable source media
(raw recordings, music) into gitignored `_local/`. **Never commit media** - only the
toolkit code + this skill. Then drop the 3 dead fonts if a fresh demo doesn't use
them (Instrument Serif, Recoleta Regular/Bold are unused by the standard cards).

## Scaffolding (the two per-demo files)

### `src/scenes.ts` - the timeline
```ts
import type { Viewport, Keyframe } from "./components/FootageFrameSquare";

export const SRC = "<demo>.mp4";          // in public/
export const SRC_W = 3024, SRC_H = 1654;  // source pixel dims (from Phase 2)
export const FPS = 30;
export const SESSION_START_SEC = 1.0;     // source time that maps to timer 0:00
export const TIMER_FREEZE_SEC = 354;      // real time-to-finish (timer freezes here); omit Timer if no claim

export const TITLE = { durationInFrames: 210, headline: "Your whole hiring setup.", accentLine: "In under six minutes." };
export const END   = { durationInFrames: 90,  headline: "Hire the right fit.",      accentLine: "Effortlessly." };

// Named viewports (normalized source rects; object-fit contain)
export const FULL: Viewport = { x: 0, y: 0, w: 1, h: 1 };               // whole screen, letterboxes on white
export const LEFT_PANEL: Viewport  = { x: 0,    y: 0, w: 0.55, h: 1 };  // left ~55% (two-column chat)
export const RIGHT_PANEL: Viewport = { x: 0.46, y: 0, w: 0.54, h: 1 };  // right ~54% (preview panel)
const clampSpan = (v: number, s: number) => Math.max(0, Math.min(1 - s, v));
/** centered square crop on (fx,fy); cropH = fraction of source height (smaller = tighter) */
export function sq(fx: number, fy: number, cropH: number): Viewport {
  const w = (cropH * SRC_H) / SRC_W;
  return { x: clampSpan(fx - w / 2, w), y: clampSpan(fy - cropH / 2, cropH), w, h: cropH };
}

export interface Clip {
  id: string; fromSec: number; toSec: number; durationInFrames: number;
  from: Viewport; to?: Viewport; transitionDelay?: number; keyframes?: Keyframe[];
}

// Beats: composition time == VO time. Pin each beat's START to the WORD timestamp,
// and its source window to where that content is actually visible (the MAP).
export const CLIPS: Clip[] = [
  // single CENTERED card (before any two-column split)
  { id: "describe",   fromSec: 12, toSec: 52,  durationInFrames: 195, from: sq(0.5, 0.5, 0.96) },
  // two-column → hold the LEFT panel
  { id: "build",      fromSec: 238, toSec: 256, durationInFrames: 270, from: LEFT_PANEL },
  // MOVE on the word: hold left → pull back to full → push into the right panel
  { id: "job-ad",     fromSec: 256, toSec: 270, durationInFrames: 165, from: LEFT_PANEL,
    keyframes: [{ vp: LEFT_PANEL, at: 0 }, { vp: FULL, at: 14 }, { vp: FULL, at: 24 }, { vp: RIGHT_PANEL, at: 50 }] },
  // stay on the right panel; source starts as the stepper advances so the change is visible
  { id: "ideal-hire", fromSec: 295, toSec: 307, durationInFrames: 195, from: RIGHT_PANEL },
  // pull OUT to the whole page at the end
  { id: "public",     fromSec: 366, toSec: 372, durationInFrames: 60,  from: sq(0.5, 0.4, 0.82), to: FULL, transitionDelay: 8 },
];

export function playbackRate(c: Clip) { return (c.toSec - c.fromSec) / (c.durationInFrames / FPS); }
export const TITLE_FROM = 0, CLIPS_FROM = TITLE.durationInFrames;
export const OFFSETS: number[] = (() => { const o: number[] = []; let a = CLIPS_FROM; for (const c of CLIPS) { o.push(a); a += c.durationInFrames; } return o; })();
export const END_FROM = CLIPS_FROM + CLIPS.reduce((s, c) => s + c.durationInFrames, 0);
export const TOTAL_FRAMES = END_FROM + END.durationInFrames;
```

### `src/<Demo>.tsx` - the composition
```tsx
import React, { useEffect } from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { loadBrandFonts } from "./fonts";
import * as S from "./scenes";
import { HookCardSquare } from "./components/HookCardSquare";
import { EndCardSquare } from "./components/EndCardSquare";
import { FootageFrameSquare } from "./components/FootageFrameSquare";
import { Timer } from "./components/Timer";

export function Demo(): React.ReactElement {
  useEffect(() => { void loadBrandFonts(); }, []);
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFFFFF", fontFamily: '"DM Sans", sans-serif' }}>
      <Sequence from={S.TITLE_FROM} durationInFrames={S.TITLE.durationInFrames} name="Hook">
        <HookCardSquare headline={S.TITLE.headline} accentLine={S.TITLE.accentLine} />
      </Sequence>
      {S.CLIPS.map((clip, i) => {
        const rate = S.playbackRate(clip);
        return (
          <Sequence key={clip.id} from={S.OFFSETS[i]} durationInFrames={clip.durationInFrames} name={clip.id}>
            <AbsoluteFill>
              <FootageFrameSquare src={S.SRC} trimStart={clip.fromSec} playbackRate={rate}
                srcW={S.SRC_W} srcH={S.SRC_H} from={clip.from} to={clip.to}
                transitionDelay={clip.transitionDelay} keyframes={clip.keyframes} />
              <Timer fromSec={clip.fromSec} playbackRate={rate} sessionStart={S.SESSION_START_SEC}
                freezeSec={S.TIMER_FREEZE_SEC} entrance={i === 0} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      <Sequence from={S.END_FROM} durationInFrames={S.END.durationInFrames} name="End">
        <EndCardSquare headline={S.END.headline} accentWord={S.END.accentLine} />
      </Sequence>
    </AbsoluteFill>
  );
}
```

### `src/Root.tsx` - register the demo (revert to the empty stub in Phase 7)
```tsx
import React from "react";
import { Composition } from "remotion";
import { Demo } from "./Demo";
import { TOTAL_FRAMES } from "./scenes";
import { VIDEO_FPS } from "./brand";
export function Root(): React.ReactElement {
  return <Composition id="Demo" component={Demo} durationInFrames={TOTAL_FRAMES} fps={VIDEO_FPS} width={1080} height={1080} />;
}
```

## Component APIs
- **`FootageFrameSquare`** `{ src, trimStart, playbackRate, srcW, srcH, from: Viewport, to?: Viewport, transitionDelay?, keyframes?: {vp,at}[] }`.
  `Viewport = {x,y,w,h}` normalized source rect, object-fit *contain* (square rect fills; wider/taller rect letterboxes on white). `keyframes` springs through stages by local frame `at`; else `from`→`to` springs after `transitionDelay`.
- **`HookCardSquare`** `{ headline, accentLine }` · **`EndCardSquare`** `{ headline, accentWord }` - Editorial bookends.
- **`Timer`** `{ fromSec, playbackRate, sessionStart, freezeSec, entrance }` - maps shown footage time → real elapsed, freezes (orange) at `freezeSec`.
- **`TezeraLogo`** `{ size, variant: "mono", color }`.

## Brand (bookends match the landing hero)
- **Recoleta** for headlines + the "tezera" wordmark (SemiBold); **DM Sans** for UI/eyebrow/caption.
- **Editorial palette** (`src/brand.ts`): bg white `#FFFFFF` (no cream; grounds follow palettes.ts: white, cool `#F6F6F7`/`#FAFAFB`, dark band `#0F2240`), ink `#0D0C23`, accent orange `#DF592F`, dark CTA `#0D0C23`. Headline black with the accent line/word in orange.
- **Logo**: `TezeraLogo variant="mono" color={EDITORIAL_INK}`. **Flat** - no drop shadows.

## Helper scripts (`~/video-studio/scripts/`)
- `transcribe.sh <audio> [out.json]` - Groq STT (segments). Needs `GROQ_API_KEY`.
- `clean-vo.sh <in> <out.wav> [trim_s]` - voice cleanup → −16 LUFS.
- `contact-sheet.sh <video> [spf] [cols] [out]` - tiled frames for the footage map.
- `cut-segment.sh <in> <out> <start_s> <end_s> [fps]` - excise a bad stretch, CFR re-encode.
- `mix-audio.sh <vo.wav> <music> <out.wav> <total_s> [music_db]` - ducked bed → −14 LUFS.
  ⚠️ pads-but-doesn't-trim the VO: a VO longer than `total_s` makes the mix run long - trim first or cap the mux (`-t <secs>`).
- `mux.sh <video> <audio> <out>` - stream-copy video + AAC audio.

`GROQ_API_KEY`: copy `.env.example` → `.env` in `~/video-studio` (gitignored), paste a key. Never commit it.

## Dev hygiene (for clean footage)
These edits are in the Tezera app repo (`~/easyhire`), not the studio. Before recording, hide dev chrome and **restore it after** (temporary, need a dev-server restart):
- `frontend/src/providers/QueryProvider.tsx` - gate the React Query devtools off.
- `frontend/next.config.ts` - `devIndicators: false`.

## Conventions
30 fps · 1080×1080 · ~45–60s · word-level beat timing · `out/` + `_local/` + `public/<demo>.mp4` gitignored (never committed).

<instructions>$ARGUMENTS</instructions>
