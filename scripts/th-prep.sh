#!/usr/bin/env bash
# Talking-head prep, one command: vertical 1080x1920@30 copy in public/<name>/talk.mp4,
# word-level transcript via the Whisper already in the kinocut venv (models cached in
# ~/.cache/whisper, nothing to install), written to src/<name>/words.ts.
# Usage: scripts/th-prep.sh <video> <name> [model=small]
set -euo pipefail
VID="${1:?usage: th-prep.sh <video> <name> [model]}"; NAME="${2:?name}"; MODEL="${3:-small}"
cd "$(dirname "$0")/.."
WHISPER="$HOME/.local/share/kinocut/venv/bin/whisper"
mkdir -p "public/$NAME" "src/$NAME" "_local/$NAME"
WAV="_local/$NAME/audio16k.wav"
ffmpeg -v error -y -i "$VID" -ar 16000 -ac 1 -c:a pcm_s16le "$WAV"
# Transcode and transcribe in parallel. ffmpeg auto-applies phone rotation.
ffmpeg -v error -y -i "$VID" -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30" \
  -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k "public/$NAME/talk.mp4" &
"$WHISPER" "$WAV" --model "$MODEL" --language English --word_timestamps True \
  --output_format json --output_dir "_local/$NAME" --verbose False 2>/dev/null
wait
python3 -I - "_local/$NAME/audio16k.json" "src/$NAME/words.ts" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
w = [{"t": x["word"].strip(), "s": round(x["start"], 2), "e": round(x["end"], 2)} for s in d["segments"] for x in s["words"]]
open(sys.argv[2], "w").write("export const WORDS = " + json.dumps(w) + ";\n")
for s in d["segments"]: print(f"{s['start']:5.1f}-{s['end']:5.1f} {s['text'].strip()}")
print("\nWORDS: " + " ".join(f"{x['t']}@{x['s']}" for x in w))
PY
ffprobe -v error -show_entries format=duration -of csv=p=0 "public/$NAME/talk.mp4" | sed 's/^/duration: /'
echo "-> public/$NAME/talk.mp4, src/$NAME/words.ts (fix misheard names there)"
