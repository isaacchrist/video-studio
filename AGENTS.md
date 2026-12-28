# video-studio - Agent Instructions (Codex-facing)

This is a standalone repo, separate from the Tezera app. Other codebases are read through
`scripts/source.sh <name>` (read-only clones in `sources/`, registered in `sources.txt`).

This directory is a **reusable Remotion toolkit** for producing brand-matched Tezera
demo/launch videos from screen recordings + the founder's voiceover. This file is the
Codex-facing brief. The full, authoritative pipeline is the Claude Code skill at
`skills/demo-video/SKILL.md` (and `skills/talking-head-video/SKILL.md`) - read it before any non-trivial change.

## Your lane vs. what you cannot do

- **Codex owns toolkit maintenance:** refactoring/fixing the shared components in
  `src/components/`, the shell scripts in `scripts/`, `src/brand.ts`, `src/fonts.ts`,
  config, and dependency hygiene. Also: running the mechanical CLI steps below when a
  human/orchestrator hands you exact parameters (transcode, cut, render, mux).
- **You do NOT own per-demo production.** Mapping the voiceover to the right footage
  moment, reading contact-sheet frames to verify sync, and judging whether motion/brand
  "feels right" are **visual/editorial** tasks. This runtime is Bash-only, so you can
  *generate* a contact sheet or a render but you cannot *see* it. Never claim a render
  is correct that you have not had a sighted agent/human verify. The per-demo
  `src/scenes.ts` + `src/<Demo>.tsx` are scaffolded fresh each time by the orchestrator,
  not by you.

## Preflight (every session)

- **Node 22** is required (Remotion breaks on older Node). The repo pins `22.22.2`
  (`.nvmrc`); nvm default is set to it. If a command errors on Node version, run
  `source ~/.nvm/nvm.sh && nvm use` in `~/video-studio/` first. Node 16 has been removed.
- **ffmpeg / ffprobe** must be on PATH (`/opt/homebrew/bin`).
- **`GROQ_API_KEY`** lives in `~/video-studio/.env` (gitignored) and is required for
  `scripts/transcribe.sh`. Never print, echo, or commit its value.

## Toolkit map (drive these; don't rebuild them)

- `src/components/` - `FootageFrameSquare` (crop/zoom/transition engine),
  `HookCardSquare` (open), `EndCardSquare` (close), `Timer` (elapsed overlay),
  `TezeraLogo`.
- `scripts/` - `transcribe.sh`, `clean-vo.sh`, `mix-audio.sh`, `mux.sh`,
  `contact-sheet.sh`, `cut-segment.sh`, plus:
  - `render-chunked.sh`: fast, resumable render (GPU + CPU workers, cached chunks); use it for anything over a minute.
  - `voice-clone.py`: the founder's cloned voice, local (skill `cloned-voice`).
  - `make-pad.py`: a soft background music pad composed in code (no licence needed).
- `src/brand.ts` - Editorial palette (bg white `#FFFFFF` (no cream), ink `#0D0C23`, accent `#DF592F`,
  dark CTA `#0D0C23`), Recoleta headlines + DM Sans UI. Flat, no shadows.
- `src/Root.tsx` - registers the active `<Composition>`. Reverts to an empty stub
  between demos.

## Mechanical CLI steps

```bash
# transcribe VO (needs GROQ_API_KEY)
scripts/transcribe.sh <audio.m4a> [out.json]
# clean/normalize VO to -16 LUFS
scripts/clean-vo.sh <in> <out.wav> [trim_s]
# find/excise a bad stretch (CFR re-encode)
scripts/contact-sheet.sh <video> [spf] [cols] [out]
scripts/cut-segment.sh <in> <out> <start_s> <end_s> [fps]
# render a registered composition (short) / long renders: chunked, GPU, resumable
npx remotion render <CompId> out/<demo>-silent.mp4 --codec h264
scripts/render-chunked.sh <entry.ts> <CompId> out/<name>.mp4 [audio.wav]
# mix ducked bed + mux back onto the silent render
scripts/mix-audio.sh <vo.wav> <music> out/audio.wav <total_s> [music_db]
scripts/mux.sh out/<demo>-silent.mp4 out/audio.wav out/<demo>.mp4
```

## Hard rules

- **Never commit media.** `public/<demo>.mp4`, `out/`, `_local/`, and raw recordings are
  gitignored and stay that way. Commit only toolkit code.
- **Real UI copy only** in cards/captions, verbatim from the app or brand copy. Never
  invent product claims. Any timer/claim must reflect the true recorded session.
- **Voice is the master track**, timed to word-level timestamps (not Whisper's coarse
  segments). Re-time footage to the voice, never the reverse.
- **Formats:** 30fps. Square feed cut = 1080×1080; the landscape founder-intro cut =
  1920×1080 (16:9). Match the format the orchestrator specifies in `src/Root.tsx`.
- **Punctuation:** Never use em dashes (Unicode U+2014). Use a comma, colon, period,
  parentheses, or an ASCII hyphen as context requires.
- Pre-launch: no backward-compat shims. Change directly.
