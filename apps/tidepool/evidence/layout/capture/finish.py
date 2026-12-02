#!/usr/bin/env python3
"""Store each picture once. layout_compare.py writes the report page with its own copy of every picture
(report/shots/<side>-<hash>.jpg), except for a pair it could not score, whose pictures this script copies there under
the same name. After it has run, this points the `shot` of reference.json and candidate.json in DIR at
the report's copy and removes the capture folders (DIR/shots-ref, DIR/shots-app), which would otherwise hold a second
copy of the same files. Only `shot` changes: the measured facts, and so layout-compare.txt, stay as they are.
before/candidate.json was measured without pictures and is left alone.

    python3 finish.py DIR          # DIR holds reference.json, candidate.json, report/, shots-ref/ and shots-app/

A later run of layout_compare.py on these facts should write its report elsewhere (--report DIR2) or not at all
(--no-report): its text output does not depend on the pictures.
"""
import hashlib
import json
import os
import shutil
import sys


def main(d):
    moved = 0
    for name, side in (("reference.json", "ref"), ("candidate.json", "app")):
        path = os.path.join(d, name)
        facts = json.load(open(path))
        for page, f in facts.items():
            if not f.get("shot"):
                continue
            # The name layout_report.py gives its copy: shots/<side>-sha256(page + NUL + shot)<ext>, in report/.
            key = hashlib.sha256((page + "\0" + f["shot"]).encode("utf-8")).hexdigest()
            copy = os.path.join("report", "shots", f"{side}-{key}{os.path.splitext(f['shot'])[1][:10]}")
            if not os.path.exists(os.path.join(d, copy)):
                # The report copies no picture for a pair it could not score; keep that one under the same name.
                source = os.path.join(d, f["shot"])
                if not os.path.exists(source):
                    raise SystemExit(f"{name} {page}: the report has no copy {copy}; run layout_compare.py first")
                os.makedirs(os.path.join(d, "report", "shots"), exist_ok=True)
                shutil.copyfile(source, os.path.join(d, copy))
            f["shot"] = copy
            moved += 1
        with open(path, "w") as fh:
            json.dump(facts, fh, indent=1)
            fh.write("\n")
    for folder in ("shots-ref", "shots-app"):
        shutil.rmtree(os.path.join(d, folder), ignore_errors=True)
    print(f"{moved} pictures now stored once, in {os.path.join(d, 'report', 'shots')}")


if __name__ == "__main__":
    main(sys.argv[1])
