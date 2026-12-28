#!/usr/bin/env bash
# Script -> finished story short, in one command.
#
# Usage: scripts/story/make.sh <name> [--silent] [--final] [--skip-vo] [--skip-shots] [--only s01,s02]
#
#   1. vo.py           voice (ElevenLabs) + timeline        (--silent: estimated timing, no audio)
#   2. render_shots.py Blender camera move per shot          (--final: full size + motion blur)
#   3. remotion        captions, keywords, overlays, whips, voice, sfx -> ~/Videos/story-<name>[-preview].mp4
#
# New voice = new timings = shots must re-render. To iterate on overlays/captions only, use --skip-vo --skip-shots.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
name="$1"; shift
vo=(); shots=(); skip_vo=0; skip_shots=0; final=0
while [ $# -gt 0 ]; do
  case "$1" in
    --silent) vo+=(--silent) ;;
    --final) shots+=(--final); final=1 ;;
    --skip-vo) skip_vo=1 ;;
    --skip-shots) skip_shots=1 ;;
    --only) shots+=(--only "$2"); shift ;;
    *) echo "unknown flag $1"; exit 2 ;;
  esac
  shift
done

[ "$skip_vo" = 1 ] || python3 scripts/story/vo.py "$name" "${vo[@]}"
[ "$skip_shots" = 1 ] || python3 scripts/story/render_shots.py "$name" "${shots[@]}"

out="$HOME/Videos/story-$name$([ "$final" = 1 ] || echo -preview).mp4"
mkdir -p "$HOME/Videos"
# Remotion copies public/ into a /tmp bundle each render; clear stale ones first (see README).
pgrep -f "remotion render" >/dev/null || rm -rf /tmp/remotion-* 2>/dev/null || true
npx remotion render src/story/index.ts StoryShort "$out" --props "{\"name\":\"$name\"}" \
  --codec h264 --crf 18 --concurrency 3 --timeout 180000 --log=error
echo "done: $out"
