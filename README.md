# video-studio

Shoot on your phone. Let Claude edit.

This repo is an experiment with one idea: **a founder with a phone and something to say should be able to get a polished, high-end short video without opening an editor.** You record yourself talking. Claude watches the transcript, understands the argument, and builds the edit: word-by-word captions, motion graphics, b-roll, sound and cuts. All of it is written as code, so every frame can be changed by asking.

## The idea

Most video editing is translation. Someone says "AI won't take your job, it's just another tool", and an editor spends hours turning that sentence into pictures. Claude is good at exactly that kind of translation, from meaning to visuals, and with [Remotion](https://www.remotion.dev) a video is just React code. So the edit becomes a conversation:

- "Blur me out while the b-roll plays, but keep my voice."
- "The iceberg is going too fast. Show all of it, then blow it apart and trace me as the iceberg."
- "Start on the line 'AI will take your job' and make that the cover."

Each of those was a real note on a real video made here, and each was a few minutes of work for Claude rather than an afternoon in a timeline.

What makes the videos look good is not the tooling. It is taste, written down. The skills in `skills/` hold the rules learned from every round of feedback: hold each beat about 1.5 s so it can be read, use real content in mockups and not lorem ipsum, point "you" moments at the speaker, let big moments burst out of the voice, keep sound effects quiet. Every video teaches the next one.

## What a video goes through

1. **Prep.** `scripts/th-prep.sh <clip> <name>` makes a 1080×1920, 30 fps copy and a word-level transcript with Whisper.
2. **Brief.** Claude splits the talk into its parts and picks one visual metaphor that carries the whole piece (mosaic tiles for "unique piece", an iceberg for "what's under the tool").
3. **Build.** Claude writes the scenes in `src/<name>/`: captions for every spoken word, b-roll pinned to word timestamps, zooms, a cover title, sound on transitions.
4. **Check.** Claude renders stills at key frames and looks at them before rendering the full video.
5. **Render, then patch.** The first render is full. After that, `scripts/splice.sh` re-renders only the seconds that changed and stitches them in, so a small note costs minutes, not a full render.

## What's here

| Path | What it is |
| --- | --- |
| `skills/talking-head-video/` | The playbook for vertical talking-head shorts: pipeline, hard rules, taste notes |
| `skills/demo-video/` | The playbook for square product demos from a screen recording plus voiceover |
| `src/talking-head/kit.tsx` | Shared kit: captions, blur b-roll, zoom, cards, palette |
| `src/ai/` | A finished example: "AI is a tool", 83 s, 10 b-roll scenes |
| `scripts/` | Prep, transcription, splice re-render, audio mix, contact sheets |
| `sources.txt`, `scripts/source.sh` | Read other codebases through git (below) |

## Reading other codebases

Videos often need real screens, colours or copy from a product. The studio does not live inside any product repo. Instead it keeps read-only clones:

```bash
scripts/source.sh list                              # registered codebases
scripts/source.sh add myapp https://github.com/me/myapp.git main
scripts/source.sh myapp                             # clone or refresh sources/myapp
```

Each clone belongs to the studio, so refreshing it never touches anyone's working copy.

## Setup

- Node 22 (`nvm use`), then `npm install`
- ffmpeg and ffprobe on your PATH
- Whisper (`pip install openai-whisper`). `th-prep.sh` looks for it in `~/.local/share/kinocut/venv`; change `WHISPER` in the script to point at yours.
- [Claude Code](https://claude.com/claude-code), with the skills linked in:
  `ln -s "$PWD/skills/talking-head-video" ~/.claude/skills/`
- Fonts: DM Sans is included. Recoleta is a paid font and is not in this repo. Put your own `Recoleta-Medium.woff2` and `Recoleta-SemiBold.woff2` in `public/fonts/`, or change `SERIF` in `kit.tsx`.

Then open Claude Code in this folder and say "edit this video" with a path to your clip.

## Rendering tips

- Render with `--concurrency 3 --timeout 180000`. Higher concurrency makes font loading time out.
- Remotion copies `public/` into every bundle. If `/tmp` is RAM-backed, clear `/tmp/remotion-*` between renders.

## Media

Footage, voice, sound effects and renders are never committed. They stay on disk in `public/` and `_local/`. The repo holds only code, the skills and free fonts.
