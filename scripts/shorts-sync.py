#!/usr/bin/env python3
"""Shorts VO sync: speed the VO, transcribe word timestamps, anchor each script line.

Usage: scripts/shorts-sync.py <name> <vo audio> [speed=1.0]
  Spitch takes: speed 1.15 (generated at normal speed). Scratch `say` takes: 1.0.
Normalizes the voice to -15 LUFS (TTS takes arrive near -32). Writes public/shorts/<name>/vo.mp3 and src/shorts/<name>.timing.json, all times on the
FINAL (sped) clock. Line texts come from src/shorts/scripts.json.
Needs GROQ_API_KEY in the env or video-studio/.env.
"""
import json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
name, src = sys.argv[1], sys.argv[2]
speed = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
lines = json.load(open(f"{ROOT}/src/shorts/scripts.json"))[name]

key = os.environ.get("GROQ_API_KEY")
if not key and os.path.exists(f"{ROOT}/.env"):
    for line in open(f"{ROOT}/.env"):
        if line.startswith("GROQ_API_KEY="):
            key = line.split("=", 1)[1].strip().strip('"')
if not key:
    sys.exit("GROQ_API_KEY missing")

pub = f"{ROOT}/public/shorts/{name}"
os.makedirs(pub, exist_ok=True)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af", f"atempo={speed},loudnorm=I=-15:TP=-1.5:LRA=9", "-ar", "48000", "-b:a", "192k", f"{pub}/vo.mp3"], check=True)

wav = tempfile.mktemp(suffix=".wav")
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{pub}/vo.mp3", "-ar", "16000", "-ac", "1", wav], check=True)
raw = tempfile.mktemp(suffix=".json")
subprocess.run(["curl", "-s", "https://api.groq.com/openai/v1/audio/transcriptions", "-H", f"Authorization: Bearer {key}",
                "-F", f"file=@{wav}", "-F", "model=whisper-large-v3", "-F", "response_format=verbose_json", "-F", "language=en",
                "-F", "temperature=0",
                "-F", "timestamp_granularities[]=word", "-o", raw], check=True)
os.remove(wav)
d = json.load(open(raw))
os.remove(raw)
if "error" in d:
    sys.exit(d["error"])

ALIAS = {"tezzera": "tezera", "tessera": "tezera", "terzera": "tezera", "terzerrah": "tezera", "dealbreaker": "deal"}
norm = lambda s: (lambda x: ALIAS.get(x, x))(re.sub(r"[^a-z0-9]", "", s.lower()))
heard = [(w["word"].strip(), w["start"], w["end"]) for w in d["words"]]
for i in range(len(heard) - 1):  # whisper sometimes inverts adjacent starts
    if heard[i + 1][1] < heard[i][1]:
        heard[i + 1] = (heard[i + 1][0], heard[i][2], heard[i + 1][2])

# Align: each script word takes the time of the next heard word that matches it; misses
# interpolate between neighbours. Captions always show the SCRIPT spelling.
script = [(li, w) for li, l in enumerate(lines) for w in l.split()]
times = [None] * len(script)
h = 0
for k, (_, w) in enumerate(script):
    for j in range(h, min(h + 4, len(heard))):
        if norm(heard[j][0]) == norm(w):
            times[k] = (heard[j][1], heard[j][2]); h = j + 1
            break
known = [k for k, t in enumerate(times) if t]
if not known:
    sys.exit("no words aligned")
for k in range(len(times)):
    if times[k]:
        continue
    a = max([x for x in known if x < k], default=None)
    b = min([x for x in known if x > k], default=None)
    if a is None:
        times[k] = (max(0, times[b][0] - 0.3 * (b - k)),) * 2
    elif b is None:
        times[k] = (times[a][1] + 0.3 * (k - a),) * 2
    else:
        t = times[a][1] + (times[b][0] - times[a][1]) * (k - a) / (b - a)
        times[k] = (t, t)

for k in range(len(times) - 1):  # a word ends no later than the next one starts
    if times[k][1] > times[k + 1][0]:
        times[k] = (times[k][0], max(times[k][0], times[k + 1][0]))

out_lines = []
for li, text in enumerate(lines):
    ws = [(w, *times[k]) for k, (l, w) in enumerate(script) if l == li]
    out_lines.append({"text": text, "start": round(ws[0][1], 3), "end": round(ws[-1][2], 3),
                      "words": [{"t": w, "s": round(s, 3), "e": round(e, 3)} for w, s, e in ws]})

# Caption groups: break on sentence ends and commas, max 6 words.
caps = []
for l in out_lines:
    cur = []
    for i, w in enumerate(l["words"]):
        cur.append(w)
        if w["t"][-1] in ".,:?" and (len(cur) >= 2 or w["t"][-1] in ".?") or len(cur) >= 6:
            caps.append(cur); cur = []
    if cur:
        caps.append(cur)
groups = [{"words": [{"t": w["t"], "s": w["s"]} for w in g], "start": g[0]["s"], "end": g[-1]["e"]} for g in caps]
for i in range(len(groups) - 1):
    groups[i]["end"] = round(min(groups[i + 1]["start"], groups[i]["end"] + 0.6), 3)
groups[-1]["end"] = round(groups[-1]["end"] + 0.8, 3)

dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{pub}/vo.mp3"],
                           capture_output=True, text=True, check=True).stdout)
json.dump({"voEnd": round(dur, 3), "lines": out_lines, "captions": groups}, open(f"{ROOT}/src/shorts/{name}.timing.json", "w"), indent=1)

print(d["text"].strip(), "\n")
print(f"aligned {len(known)}/{len(script)} words; vo {dur:.2f}s")
for i, l in enumerate(out_lines):
    print(f"  {i} {l['start']:6.2f}-{l['end']:6.2f}  {l['text']}")
