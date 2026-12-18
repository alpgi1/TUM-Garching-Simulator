#!/usr/bin/env bash
# From a checkout with the camera negatives. See README.md for first-time capture.
set -euo pipefail
cd "$(dirname "$0")/.."
export CUT="${CUT:-/workspace/trailer4}"
export WORK="${WORK:-/workspace/ontime}"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=2
name=Garching-Alternative-Transport
case "${1:-review}" in
  review)
    python trailer/foley.py
    python trailer/picture.py --replace
    python trailer/sound.py
    python trailer/export.py --preview "$CUT/$name-Preview.mp4"
    python trailer/qc.py "$CUT/$name-Preview.mp4"
    ;;
  proof)
    python trailer/export.py "$CUT/$name-Proof.mp4"
    python trailer/qc.py "$CUT/$name-Proof.mp4"
    ;;
  release)
    : "${GAME_URL:?Set the confirmed public HTTPS address and run review first}"
    python trailer/export.py --release "$CUT/$name.mp4"
    python trailer/qc.py "$CUT/$name.mp4"
    ;;
  *) echo 'Usage: bash trailer/render.sh [review|proof|release]' >&2; exit 2 ;;
esac
