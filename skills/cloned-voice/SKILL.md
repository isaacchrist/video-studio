---
name: cloned-voice
description: Record narration in the founder's own cloned voice, locally and free (OmniVoice on this laptop's GPU), then speed it up, trim it and check it. Use when a video here needs narration in "my voice" or the founder's voice, when re-recording or rewording a narrated line, or when changing a narration's pace. Not for ElevenLabs voices (story-short uses those).
---

# Cloned voice narration (local, OmniVoice)

The voice never leaves the laptop. No cloud voice services for private material.

## Record

1. Write the lines as JSON: `[{"text": "..."}, ...]`. Keep each to 45 words or fewer, split at sentences, and put any extra fields you need (for example `"beat": 3`) alongside.
   Write the text the way it should be said: "two thousand three hundred watts", not "2,300 W".
2. Run the shared script:
   ```bash
   systemd-inhibit --what=sleep:idle --who=voice --why=narration \
     python3 ~/video-studio/scripts/voice-clone.py lines.json public/<project>/voice
   ```
   - It writes `lines/<hash>.wav` plus a `manifest.json`, in order.
   - The hash covers the text, the speed and the reference, so after an edit only changed lines are re-recorded.
   - Safe to stop and re-run.
   - `systemd-inhibit` matters: a laptop sleep once killed a run for 3 hours.
3. Settings:
   - `SPEED=1.4`: recorded pace.
   - `STEPS=16`: diffusion steps. 16 sounded the same as 32 and is twice as fast.
   - `VOICE=founder`: picks `public/voices/<name>/ref.wav` plus `ref.txt`.

Speed on this laptop is about 2 to 2.5 minutes per 45-word line on the GPU, or roughly 2 hours for 12 minutes of narration. Record as soon as a script exists, never at the end.

To go faster, add a CPU worker alongside the GPU one. It takes lines from the end, and locks stop the two from clashing:
```bash
cd ~/.config/VoiceStudio/runtime/project && ENGINE=cpu HF_HUB_OFFLINE=1 \
  .venv/bin/python ~/video-studio/scripts/voice-clone.py lines.json <out>
```
It is about 4 times slower per line than the GPU and takes most of the processor, so don't run it during a render.

## Pace and pauses (seconds, not hours)

Don't re-record to change speed. Stretch the recorded lines with pitch kept, and trim the silence at both ends of each line:
```bash
T="silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04"
ffmpeg -i line.wav -af "$T,areverse,$T,areverse,atempo=$(python3 -c 'print(1.65/1.4)')" out.wav
```
1.65x works well for long explainers. Gaps of 0.18 s between lines and 0.45 s between sections read as continuous speech. The 0.35 s and 0.9 s gaps used before sounded like the voice stopping.

## Check

- Run kinocut's Whisper (`~/.local/share/kinocut/venv/bin/whisper x.wav --model base.en`) on a 30 to 45 s stretch and compare it with the script.
  - A word Whisper mangles may be one the clone pronounces oddly ("pure sine wave" came back as "pure sign weaving"). Tell the user to listen there.
- For captions, align the script's words to Whisper's word times, never Whisper's text (difflib SequenceMatcher on normalised words; interpolate the words Whisper skipped). Whisper misspells names such as NEPA.
- Clean-up for the final mix: `highpass=f=80,afftdn=nr=12:nf=-30,acompressor=threshold=-18dB:ratio=2.5`.
  - Apply one fixed gain to reach -16 LUFS. Don't use `loudnorm` on the whole mix: it lifts quiet music-only parts.

## The engine (already installed)

- **GPU:** `~/tools/omnivoice.cpp/build-vulkan/omnivoice-tts`, Vulkan on the Intel Iris Xe. It sets pace through `--duration` (words / WPS, where WPS is 2.4 at 1.4x).
  - Models: the Q8_0 GGUFs under `~/.cache/huggingface/hub/models--Serveurperso--OmniVoice-GGUF/`.
  - `OMNIVOICE_STEPS` is a local patch in `src/omnivoice.cpp`.
  - Rebuild: `cmake -B build-vulkan -DGGML_VULKAN=ON -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_FLAGS="-I$HOME/tools/spirv-headers/include" && cmake --build build-vulkan -j8`. It needs glslc.
- **CPU:** PyTorch OmniVoice in Voice Studio's venv (`~/.config/VoiceStudio/runtime/project/.venv`).
- **New voice:** record about 10 s of clean speech to `public/voices/<name>/ref.wav`, and put its exact words in `ref.txt`.

When a voice job is finished, check that nothing is still running (`pgrep -fa "voice-clone|omnivoice"`). A forgotten worker once used 1.5 cores for 8 hours and slowed every render that day.
