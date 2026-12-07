#!/usr/bin/env bash
# Mux a rendered (silent) video together with a final audio track.
# Video is stream-copied; audio is encoded to AAC. No -shortest, so a held
# end card past the last word survives (audio just ends, video continues).
#
# Usage: scripts/mux.sh <video.mp4> <audio.wav> <out.mp4>
set -euo pipefail

ffmpeg -y -i "${1:?video}" -i "${2:?audio}" \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k "${3:?out}" -loglevel error

echo "→ ${3}"
