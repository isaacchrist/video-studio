---
name: talking-head-video
description: Edit a vertical talking-head clip of Obose (a founder update, intro or explainer) into a short with kinetic captions, chapter transitions, and Remotion b-roll made from real Tezera screens. Use when Obose gives a phone video and asks for transcript captions, text overlays, b-roll, transitions, or "edit this video". Not for screen-recording demos; that is demo-video.
---

# Talking-head video

The first run took ~2 hours. Most of that was waste. The budget is **~30 min wall time**, and most of it is the render. Spend tokens on the creative scenes, not on setup.

## Hard rules (each one cost real time once)

- **Never install a transcriber.** `scripts/th-prep.sh` uses the Whisper already in `~/.local/share/kinocut/venv`, with models cached in `~/.cache/whisper`. No whisper.cpp, no faster-whisper, no Groq.
- **The studio is its own repo, `~/video-studio`.** Never work inside `~/easyhire` for a video and never `git pull` there. To read app code, run `scripts/source.sh tezera`; it refreshes a separate read-only clone in `sources/tezera/`.
- **Don't explore the repo for screens.** The real screens are already in `public/tour/`, listed with their sizes and contents in `TOUR` in `src/talking-head/kit.tsx`. Only if a scene needs a screen that isn't there, check `sources/tezera/frontend/src/components/tour/steps.ts` for a newer `TOUR_ASSET_VERSION`.
- **Fresh copy every video.** Headlines, chips, chapter titles and taglines must not repeat earlier videos or parrot the transcript. Captions are the only verbatim text.
- Keep tool output small: `tail` logs, never dump `--help` or stack traces.

## Pipeline

1. **Prep** (~4 min, one command, from `~/video-studio/`):
   `scripts/th-prep.sh <video.mp4> <name>`
   It writes `public/<name>/talk.mp4` (1080×1920, 30 fps) and `src/<name>/words.ts`, and prints the sentences plus `word@sec`. Fix misheard names in `words.ts`; Whisper wrote "Obose Yuki", which should be Iyoke.
2. **Brief** (think, don't write files): split the talk into its parts (Obose usually names them), then pick **one visual metaphor** that comes from what he says and carries the transitions and b-roll. Last time, "Tezera means unique piece" became mosaic tiles. Plan 8 to 12 b-roll windows, each pinned to a word timestamp. Mix the modes:
   - `split`: a white card over the torso, so the face stays visible. Use it for real screens (`ScreenCard`, `PannedShot` with overlays, `Phone`).
   - `full`: a full-bleed scene for an idea or a number (map, counter, word origin, metaphor animation).
   - Leave a few seconds of plain face between windows, with punch-in zooms at sentence breaks.
3. **Write** `src/<name>/index.ts`, `Root.tsx` and `<Name>.tsx`. Copy only the index/Root pattern and the `ThConfig` block from `src/founder/`, then write new scenes. `src/founder/FounderIntro.tsx` holds past scenes (dictionary, mosaic, tile-snap, Africa dot map with counter, phones fan, scan-and-highlight list, stamp, three tiles locking). Read one only when a new scene genuinely reuses its mechanics, and change its copy.
   - Kit API (`src/talking-head/kit.tsx`, 340 lines; read its exports, not the whole file):
     - `Shell` takes a `ThConfig` and draws the footage, captions, part chip, opener tiles, chapter cards, name tag and end card.
     - `At` places a scene by seconds.
     - `Full` and `SplitCard` wrap a scene.
     - `ScreenCard`, `PannedShot`, `Phone`, `TOUR` show real screens.
     - `Sticker`, `Headline`, `pill`, `ramp` and `f` are small helpers.
     - `Tiles` is the transition.
   - `scenes` in the config must list every b-roll window. It moves the captions out of the card's way.
   - **Several clips:** prep each one with `th-prep.sh`, then join the kept ranges into one `public/<name>/talk.mp4` with an ffmpeg `trim`/`concat` (40 ms audio fades at the joins). Remap `words.ts` with each range's offset. A cutaway clip (a friend, a place) gets its own file: speed it with `setpts=PTS/1.5`, remove its audio with `-an`, and place it as a full scene. The `ai` video (`src/ai/AiTool.tsx`) is the example.
   - **Generic b-roll** (not Tezera screens): `src/ai/AiTool.tsx` has `Blur` (blurs the speaker while his voice carries on), `Win` (a dark app window), `Cursor` (with clicks), `Icon`, `Pop`, and the sounds `public/ai/{zap,click,whoosh}.wav`. Obose wants a sound on every transition.
4. **Check** (~2 min): `/tmp` is a RAM tmpfs. Every Remotion bundle copies all of `public/` into it (~370 MB each), so run `du -sch /tmp/remotion-*` first and delete the old ones when no render is running. Leftover bundles were the real cause of the "fonts" and "Failed to fetch ... disk space is low" timeouts. Free memory too. Earlier the Android emulator plus Spotify filled swap and every render timed out; Obose is fine with closing memory hogs. If `stills.mjs` hangs on `delayRender "fonts"`, bundle once (`npx remotion bundle`), then run `npx remotion still <bundle> <Id> out.jpeg --frame=N --scale=0.35`, four at a time.
   Otherwise: `node scripts/stills.mjs src/<name>/index.ts <CompId> <scratch-dir> <12-16 key secs>`, then read `sheet.jpg`. Look for:
   - Screen zoom kept at 1.2 or less. More cuts off the left edge, which holds names and titles.
   - Cards that don't cover the face.
   - Captions that stay clear of stickers.
   - Text that isn't clipped.
5. **Render** (~10 to 25 min, background): `npx remotion render src/<name>/index.ts <CompId> ~/Videos/<name>.mp4 --codec h264 --crf 18 --concurrency 3 --timeout 180000 --log=error` (6 tabs starve font loading here and fail at frame 1). The clip's own audio carries through, and no mux is needed. Check `ffprobe` and `volumedetect`, plus a 3-second contact sheet.
6. **Small edits:** don't re-render the whole video. Run `scripts/splice.sh src/<name>/index.ts <CompId> <last.mp4> <from_s> <to_s> <new.mp4>` with the changed scene's `<At>` range. It re-renders only those frames (about 1 min for 5 s) and stitches them in with one re-encode (about 1 min). Use a full render only when timing moves for the whole video (a new cut or clip).

## Obose's taste (from his notes)

- **Chapter cards:** 3 to 4 s each (`dur`), never ~1 s, which was too fast to see. Use few of them: one at the opening and one at the biggest turn, not one per part.
- **No progress bars** at the top. They make it look like a status video.
- **Word and idea cards:** large type, held at least 2 s, with no background clutter. Join scenes with a match cut (`exit="none"` and then `enter="none"`, the same object in the same place) rather than a wipe.
- **Read time:** an explainer scene (iceberg, map, list) needs about 1.5 s per beat: pan, then hold with big labels (55 px or more), then the next beat. He said 1 s pans were "too fast to see".
- **Real content in mockups:** a design shown being made must be a real thing (a "Lagos Jazz Night" gig poster with a date and venue), not filler words.
- **"You" moments point at the speaker:** lift the blur, trace a ring around his head with a label, then blur again. Don't just set the word "you" inside the graphic.
- **Sliders and markers** land in the centre of their target circle, not beside it.
- **Big moments burst out of him:** e.g. his voice turns into objects, collapses to a point, then a big bang into the next clip. This beats a cut to a black screen.
- **Sound effects:** keep them quiet, around 35% (`SFX` in `AiTool.tsx`). He likes the zap (warp) and whoosh. He cut the sparkle chime too: no pop or click sounds on stickers and tags. The short noise "click" sounds like a hi-hat, so use it only inside a music or beat scene. Before trying new effects, play them for him with `paplay` and let him pick.
- **Ending:** call back the Tezera meaning (one unique piece): a mosaic with one gold "you" tile, then the end card "Find your unique piece."
- **Opening and close (AI video, 2026-12-06):** open on a cover title: the hook line as a big caption on frame 0, so it works as the thumbnail (`opener: false`, `captionsFrom`). No tile wipe, no name tag, and no tezera end card (`total = endAt`). Ask before adding them back on a non-product video.

## Brand (from `context/marketing-design.md`)

- **Colours:** the app palette, not the old orange. `LIGHT` and `DARK` in `kit.tsx` mirror `sources/tezera/frontend/src/app/app/tap.css` `--t-*`. Action blue (`#0B1F52` light, `#2A4BA8` dark) is the accent. Green means good, red bad, and gold (`DARK.great`) only for the "you / unique" moment. Ink `#0D0C23` for text. Re-check tap.css when the app changes.
- **Type:** Recoleta for headlines, DM Sans for everything else.
- **Avoid:** purple gradients, "effortless", "seamless", and em dashes.
- **Honesty:** the tour screens are the Zellora demo hire, an Associate Account Manager. Label cards generically ("Every applicant, scored") when the narration talks about a different role.

## Deliver

Give the path, a table of time, line and visual, and the things to check (name spellings, any screen or narration mismatch). Leave `src/<name>/` in place (gitignored) and delete `_local/<name>/` scratch only when Obose is done.
