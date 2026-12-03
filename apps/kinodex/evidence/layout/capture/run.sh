#!/bin/sh
# The whole layout run for Kinodex, from the repository root:
#
#   PY=/path/to/python MHTML_DIR=/path/to/saved/mhtml BEFORE_ROOT=/path/to/checkout-of-1307769 \
#     sh apps/kinodex/evidence/layout/capture/run.sh
#
# PY: Python 3.9+ with Playwright 1.56 (the skill's CI pin) and Google Chrome installed.
# MHTML_DIR: the saved reference pages (outside the repository; see the README).
# BEFORE_ROOT: a checkout of the pushed head 1307769 (package 7808750), for the "before" scores; optional.
# Ports 4690-4692 (after) and 4695-4697 (before): one Host per clock.
set -eu
# No __pycache__/ in the package: it would change the package digest and hold a local path.
export PYTHONDONTWRITEBYTECODE=1
PY=${PY:-python3}
: "${MHTML_DIR:?set MHTML_DIR to the folder with the saved reference pages}"
ROOT=$(cd "$(dirname "$0")/../../../../.." && pwd)
L="$ROOT/apps/kinodex/evidence/layout"
C="$ROOT/skills/env/skills/gui-layout-compare/scripts/layout_compare.py"
TITLE="Kinodex and IMDb, JustWatch and Letterboxd"
cd "$L"
rm -rf shots report pictures
"$PY" capture/references.py reference.json shots/ref --mhtml-dir "$MHTML_DIR" --pictures pictures
"$PY" capture/kinodex.py candidate.json shots/app --root "$ROOT" --port 4690 --only reference.json --pictures pictures
if [ -n "${BEFORE_ROOT:-}" ]; then
  "$PY" capture/kinodex.py candidate-before.json shots/before --root "$BEFORE_ROOT" --port 4695 --only reference.json
  "$PY" "$C" reference.json candidate-before.json --title "$TITLE" --no-report > layout-compare-before.txt
fi
"$PY" "$C" reference.json candidate.json --title "$TITLE" > layout-compare.txt
"$PY" capture/finish.py .
"$PY" "$C" reference.json candidate.json --title "$TITLE" --no-report --json | "$PY" -c 'import json,sys; r=json.load(sys.stdin); print("average", r["average"], "status", r["status"], "complete", r["complete"], "pairs", r["expected_pairs"])'
