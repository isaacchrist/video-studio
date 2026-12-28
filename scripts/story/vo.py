#!/usr/bin/env python3
"""Voice + timeline for a story short.

Usage: scripts/story/vo.py <name> [--silent]

Reads src/story/<name>/story.json and writes:
  public/story/<name>/vo.mp3         narration (ElevenLabs), or none with --silent
  public/story/<name>/timeline.json  words + per-shot start/end, read by Blender and Remotion

ElevenLabs: set ELEVENLABS_API_KEY in ~/video-studio/.env. The whole script is sent in one
request (better flow than per-line), with character timestamps, which are turned into words.
--silent: no audio, timings estimated at 2.8 words/s. For checking shots and overlays only.
The key is never printed.
"""
import base64, json, os, re, sys, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FPS = 30
TAIL = 0.8          # seconds held after the last word
LEAD = 0.15         # silence before the first word
WPS = 2.8           # silent-mode speaking rate (Zack D. Films averages 2.5-3.0)


def load_key():
    key = os.environ.get("ELEVENLABS_API_KEY")
    env = ROOT / ".env"
    if not key and env.exists():
        for line in env.read_text().splitlines():
            if line.startswith("ELEVENLABS_API_KEY="):
                key = line.split("=", 1)[1].strip().strip('"').strip("'")
    return key


def words_from_alignment(al, offset=0.0):
    """ElevenLabs character alignment -> [{t, s, e}] words."""
    words, cur, start, end = [], "", None, None
    for ch, s, e in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if ch.isspace():
            if cur:
                words.append({"t": cur, "s": round(start + offset, 3), "e": round(end + offset, 3)})
            cur, start = "", None
            continue
        if start is None:
            start = s
        cur += ch
        end = e
    if cur:
        words.append({"t": cur, "s": round(start + offset, 3), "e": round(end + offset, 3)})
    return words


def elevenlabs(text, voice, key, out_mp3):
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice['voice_id']}/with-timestamps?output_format=mp3_44100_128"
    body = {
        "text": text,
        "model_id": voice.get("model_id", "eleven_multilingual_v2"),
        "voice_settings": {k: voice[k] for k in ("stability", "similarity_boost", "style", "speed") if k in voice},
    }
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
                                 headers={"xi-api-key": key, "Content-Type": "application/json", "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            data = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs error {e.code}: {e.read().decode()[:400]}")
    out_mp3.write_bytes(base64.b64decode(data["audio_base64"]))
    al = data.get("normalized_alignment") or data["alignment"]
    return words_from_alignment(al)


def silent_words(text):
    words, t = [], LEAD
    for w in text.split():
        dur = max(0.18, len(w) / 14 / (WPS / 2.8))
        words.append({"t": w, "s": round(t, 3), "e": round(t + dur, 3)})
        t += dur + (0.28 if re.search(r"[.,?!;:]$", w) else 0.04)
    return words


def main():
    name = sys.argv[1]
    silent = "--silent" in sys.argv
    story = json.loads((ROOT / "src/story" / name / "story.json").read_text())
    out = ROOT / "public/story" / name
    out.mkdir(parents=True, exist_ok=True)
    shots = story["shots"]
    text = " ".join(s["text"].strip() for s in shots)

    mp3 = out / "vo.mp3"
    if silent:
        words = silent_words(text)
        if mp3.exists():
            mp3.unlink()
    else:
        key = load_key()
        if not key:
            sys.exit("No ELEVENLABS_API_KEY in env or ~/video-studio/.env. Add it, or run with --silent.")
        words = elevenlabs(text, story["voice"], key, mp3)

    # Map words to shots by counting the script's own words: TTS speaks the same text.
    expected = [len(s["text"].split()) for s in shots]
    if sum(expected) != len(words):
        print(f"warning: script has {sum(expected)} words, voice returned {len(words)}; shot cuts may drift", file=sys.stderr)
    timeline, i = [], 0
    for s, n in zip(shots, expected):
        ws = words[i:i + n] or words[-1:]
        timeline.append({**s, "words": ws, "s": ws[0]["s"], "e": ws[-1]["e"]})
        i += n
    # Cut each shot slightly before its first word, so the picture leads the voice.
    for k, sh in enumerate(timeline):
        sh["start"] = 0.0 if k == 0 else round(max(sh["s"] - 0.12, timeline[k - 1]["s"] + 0.3), 3)
    for k, sh in enumerate(timeline):
        sh["end"] = timeline[k + 1]["start"] if k + 1 < len(timeline) else round(sh["e"] + TAIL, 3)
        sh["startFrame"] = round(sh["start"] * FPS)
        sh["endFrame"] = round(sh["end"] * FPS)
        sh["frames"] = sh["endFrame"] - sh["startFrame"]

    doc = {
        "name": name, "title": story.get("title", name), "fps": FPS,
        "durationInFrames": timeline[-1]["endFrame"],
        "audio": f"story/{name}/vo.mp3" if mp3.exists() else None,
        "music": story.get("music"),
        "words": words, "shots": timeline,
    }
    (out / "timeline.json").write_text(json.dumps(doc, indent=1))
    print(f"{name}: {len(words)} words, {len(timeline)} shots, {doc['durationInFrames'] / FPS:.1f} s"
          f"{' (silent estimate)' if silent else ''}")
    for sh in timeline:
        print(f"  {sh['id']}  {sh['start']:6.2f}-{sh['end']:6.2f}s  {sh['text']}")


if __name__ == "__main__":
    main()
