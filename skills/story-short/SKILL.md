---
name: story-short
description: Make a Zack D. Films-style 3D story short (vertical, 30-90 s, one story, narrated, 3D scenes with a moving camera, captions, keyword titles and overlays) from an idea or script. Use when the user asks for a "Zack D style" video, a 3D story short, an animated Bible/history/science story, or wants to iterate on one made here (src/story/<name>/). Not for talking-head edits or screen demos.
---

# Story short (Zack D. Films style)

Pipeline: **script (story.json) -> ElevenLabs voice + timeline -> Blender renders one camera move per shot -> Remotion adds captions, keyword titles, overlays, whip cuts, voice and sound.**
Everything lives in `~/video-studio`. Study notes on the style: `~/zack-d-films-brief/BRIEF.md`.

## 1. Write the story (most of the quality is here)

- Length: 1:30 is the ceiling (user rule); under is fine. ~110-290 words at ~3.3 words/s. A devotional is retold in our own words, never read out. One question set in the first line, answered by the last.
- Beats: cold open on a physical action (a pronoun, no intro) -> say why it's strange -> "You see..." backstory -> stakes rise -> "But..." turn -> one-line payoff that echoes the opening image, then stop. No outro or call to action.
- "You" puts the viewer inside (explainers, thought experiments, "If you're God..."). True stories use he/she.
- Plain words, joiners that pace (but, so, then, until, which means). Specific numbers, said once.
- Write every line as something that can be shown. One shot per line, 2-4 s each, so ~12-18 shots.
- Long chained stories (creation -> cross) are fine if every link is "So you... But..." toward the one question.
- Fresh wording each video. Never copy another creator's script.

## 2. story.json (`src/story/<name>/story.json`)

```json
{ "title": "...", "voice": { "voice_id": "...", "model_id": "eleven_multilingual_v2", "stability": 0.45, "similarity_boost": 0.8, "style": 0.15, "speed": 1.0 },
  "render": { "scale": 0.5, "samples": 8, "motion_blur": false }, "music": null,
  "shots": [ { "id": "s01", "text": "<the narration line>", "scene": "garden",
      "camera": { "from": { "pos": [x,y,z], "look": [x,y,z] }, "to": { "pos": [...], "look": [...] }, "lens": 35, "fstop": 2.8, "ease": "ease|linear" },
      "keyword": { "text": "LOVE", "color": "#FF4FB4" },
      "overlays": [ { "type": "arrow", "at": 0.4, "from": [250, 1350], "to": { "world": [1.7, 0.75, 2.9] } } ] } ] }
```

- Shot timing comes from the voice: never set durations by hand.
- **Camera**: Z up, metres. Every shot moves (push-in, orbit, rise, track); Zack never holds still. Close-ups: lens 45-60 at 0.7-1.2 m from the subject. Wides: lens 24-32. Vertical frame: keep the subject within ~0.4 m of the look point horizontally, or it falls off the edge.
- **Keyword**: a coloured word on top, popped when its first word is spoken. Use on ~1 in 3 shots, for the idea words.
- **Overlays** (`at` and `until` are seconds into the shot). A point is `[x, y]` in 1080x1920 pixels, or `{"world": [x,y,z]}`. World points are tracked through the camera move by Blender, so arrows stay on their target.
  - `arrow` (from, to), `label` (text, x, y), `stamp` (text, x, y, color: PAID/BOOKED style), `strings` (points: puppet strings from the top of the frame), `ring` (at_point, r), `rewind` (flashback icon).
- Captions are automatic (2-3 word phrases, lower third). Don't add caption text to overlays.

## 3. Reuse first: sets, people and actions that already exist

Most of a new video should be story.json only. Build a new set only when no set below fits.

**Sets** (`scripts/story/scenes/<set>.py`, photoreal: Poly Haven scans, HDRI skies, MPFB people). Coordinates are in each file's header comment.
| Set | What it is | People in it |
|---|---|---|
| garden_real | Eden: lawn, olive and lemon trees, forbidden tree with "Fruit", clay mound, "ClayLump" | God, Man (clay to flesh), Adam |
| eden_gate | stone arch, dirt in front, lush garden behind | God, Adam |
| court | checkered marble, columns, judge's bench, scales, gavel, dock | God (judge), Adam, Death (hooded) |
| desert | sand, boulders, stone altar with logs, fire, two lambs | Adam, God (in the sky) |
| village | Nazareth street, mud-brick houses, workbench with hand plane | God, villagers |
| golgotha | three crosses, carried cross | God, Crucified, Adam, villagers |
| tomb | rock tomb at dusk, round stone that rolls | God |
| city | today: brick street with real windows, church with steeple and cross, gate of light, fog | Man (modern), God |
Helpers: `setbase.py` (begin, plane, finish), `setbits.py` (tex_mat, box, cylinder, arch, wood_cross, tablet, scales, gavel, fire, house, lamb), `setkit.py` (Poly Haven instances, scatter, skies).

**People**: `humankit.CAST` (god = Jesus look throughout, adam, modern, death, villager, man). Same faces and clothes in every video.

**Actions** (`posekit.py`, per shot as `"motion": [...]`; full spec list at the top of the file):
place, pose, arms (presets: welcome, shape, down), attach (prop follows a bone), halo, walk, move (objects or rigs, with rotation), reach (hand to a point, object or someone's bone, with path for strikes), hold (prop in hand), shake (no), nod (yes), mould (palms smoothing a figure's shoulders), puppet (marionette with real strings), fleshy (clay to skin).
Also per shot: `"hide": [names]`, `"step": 3` for slow shots (default 2).

**Lessons (keep applying)**:
- Every action must match the line: if the line says he moulds, hands touch; if it says puppet, strings and jerky arms.
- Touch means a palm resting on a body (shoulder, upper arm), never a hand hovering over a face.
- Props only while the story needs them (the clay mound only while he is clay).
- Keep the camera's view clear: no boulders or pillars between the camera and the subject; check first and last stills.
- One heavy Blender job at a time (two at once ran out of memory).
- Emoji only where it says more than the word (the heart for "love"): `"keyword": {"text": "LOVE", "emoji": "\u2764\ufe0f", ...}`.

## 3b. New sets


A scene is a Blender set with no camera, saved to `public/story/_scenes/<scene>.blend`. Two ways to make one:

1. **Builder script** `scripts/story/scenes/<scene>.py`, using the helpers in `setkit.py` (materials, sky, sun, colour grade, lathe, tubes). `garden.py` is the example. It rebuilds automatically when the script or its assets change.
2. **Live with the Blender MCP** (tools `mcp__blender__*`, server `mcp-for-blender`, telemetry off). The user opens Blender and clicks Connect in the MCP sidebar panel. Build interactively with viewport screenshots. Use **Poly Haven** (free CC0 trees, rocks, HDRI skies, textures) and Poly Pizza for real assets instead of primitives. Then save to `public/story/_scenes/<scene>.blend`. With no builder script the saved .blend is used as is.

**Models**:
- Props and stylized objects: **forma** (`~/tools/forma/forma`, free, local, ~1 s). Put `scripts/story/assets/<scene>.forma` next to the builder; render_shots.py builds it to `public/story/_assets/<scene>.glb` and the builder imports it. Figures face -Y by default.
- **People are the weak point.** Primitive figures (forma or Blender) read as mannequins. For anything people will see, use real character models: MPFB (MakeHuman for Blender, free), Mixamo animations, or AI image-to-3D through the Blender MCP (Hyper3D Rodin, Hunyuan3D, Tripo, Meshy; these need keys and cost credits, so ask first).
- Keep a consistent world colour (Zack's is cyan/teal) and the same character models across a series.

## 4. Commands (from `~/video-studio`)

```bash
scripts/story/make.sh <name> --silent              # first pass: estimated timing, no voice, preview shots
scripts/story/make.sh <name>                       # ElevenLabs voice, preview shots (540x960, ~2.5 s/frame)
scripts/story/make.sh <name> --final               # full 1080x1920 + motion blur (~10 s/frame: run in background)
scripts/story/make.sh <name> --skip-vo --skip-shots   # overlays/captions/keywords only: ~1-2 min
scripts/story/render_shots.py <name> --only s03,s04   # re-render changed shots (camera edits), then the line above
python3 scripts/story/vo.py <name>                 # voice + timeline only
```

- `ELEVENLABS_API_KEY` goes in `~/video-studio/.env` (gitignored). Never print it. A full 45 s script is ~700 characters of credit per take.
- Output: `~/Videos/story-<name>-preview.mp4` or `story-<name>.mp4`.
- A new voice take changes every shot's length, so the shots must re-render. Lock the voice before a final render.
- Render settings: 540p (scaled to 1080x1920), 8 samples, every 2nd frame drawn (every 3rd on slow shots). The user judged 540p good enough.
- Render time on this laptop (Iris Xe): 10-20 s per drawn frame, fixed cost (samples and shadows barely matter). A 90 s video ≈ 1,200 drawn frames ≈ 4-6 h: run it in the background or overnight.
- **Hybrid (default, user's choice 2026-12-17):** real Blender motion only where the action is the point (moulding, plucking, puppet, walking, gavel, stone rolling, nod/shake): `"clip": true`, and `"span": [u0, u1]` to render only the action window (Remotion holds its ends). Everything else is 1-4 stills per shot: `"beats": [{"word": "...", "u": 0.5, "camera": {pos, look, lens}, "zoom": [1, 1.1], "focus": [50, 40]}]`, rendered with `render_shots.py <name> --beats`; Remotion cuts on the word and pushes in. Plan beats from the reference's frames, one per visible change.
- Memory: the garden set needs ~5 GB; never run two renders (or another project's Remotion) at once. Renders resume: frames already on disk are skipped, so a stopped run loses nothing.
- Workflow: stills of every shot (`render_shots.py <name> --stills --only ...`) -> fix -> ~7 s preview for approval -> full render.

## 5. Check before showing

- After shots render: a contact strip per shot (`ffmpeg ... select=eq(n\,0)+eq(n\,mid)+eq(n\,last)`). Look for subjects cut off by the vertical frame, cameras inside objects, and empty sky.
- After the Remotion render: `scripts/contact-sheet.sh` at 1 frame/s. Check captions don't cover faces, keywords don't clip at the edges, and overlays land on their targets.
- Never claim a render looks right without looking at frames.
