#!/usr/bin/env bash
# Transcribe an audio file via Groq whisper-large-v3 (verbose JSON, with segment
# timestamps) and print the text + segments. Segments drive beat re-syncing.
#
# Usage: scripts/transcribe.sh <audio-file> [out.json]
# Needs GROQ_API_KEY (env, or a gitignored video-studio/.env).
set -euo pipefail

AUDIO="${1:?usage: transcribe.sh <audio> [out.json]}"
OUT="${2:-${AUDIO%.*}-transcript.json}"

# Pull the key from a local .env if not already in the environment.
if [ -z "${GROQ_API_KEY:-}" ] && [ -f "$(dirname "$0")/../.env" ]; then
  set -a; . "$(dirname "$0")/../.env"; set +a
fi
: "${GROQ_API_KEY:?Set GROQ_API_KEY (env or video-studio/.env)}"

TMP="$(mktemp -t voXXXXXX).wav"
trap 'rm -f "$TMP"' EXIT
ffmpeg -y -i "$AUDIO" -ar 16000 -ac 1 -c:a pcm_s16le "$TMP" -loglevel error

curl -s https://api.groq.com/openai/v1/audio/transcriptions \
  -H "Authorization: Bearer ${GROQ_API_KEY}" \
  -F "file=@${TMP}" -F "model=whisper-large-v3" \
  -F "response_format=verbose_json" -F "language=en" -F "temperature=0" \
  -o "$OUT"

python3 - "$OUT" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
if "error" in d:
    print("API ERROR:", d["error"]); raise SystemExit(1)
print("TEXT:\n" + d.get("text", "").strip() + "\n")
print("SEGMENTS (start–end : text):")
for s in d.get("segments", []):
    print(f"{s['start']:6.1f}-{s['end']:6.1f}  {s['text'].strip()}")
PY
echo "→ $OUT"
