#!/bin/sh
# Lossless size optimisation of the measured pictures (the skill saves them as JPEG, quality 70): jpegtran keeps every
# pixel and drops metadata. Deterministic, so the report built from them is the same on a re-run.
#   sh apps/tidepool/evidence/layout/capture/slim.sh apps/tidepool/evidence/layout/shots-ref/*.jpg apps/tidepool/evidence/layout/shots-app/*.jpg
set -e
for f in "$@"; do jpegtran -copy none -optimize -progressive -outfile "$f.slim" "$f" && mv "$f.slim" "$f"; done
