#!/usr/bin/env python3
"""Store each picture once, then prove the layout run is consistent.

    python3 -B finish.py DIR          # DIR holds reference.json, candidate.json, candidate-before.json, the
                                   # layout-compare*.txt files, report/ and shots/

1. Dedupe. layout_compare.py writes the report page with its own copy of every picture (report/shots/<side>-<hash>.jpg).
   This points the `shot` of reference.json and candidate.json at the report's copy and removes DIR/shots, which would
   otherwise be a second copy of the same files. A page whose pair the report does not show (its other side is a
   failed or pending capture) keeps its facts without a picture. candidate-before.json (the earlier package, scored for comparison)
   keeps its facts and loses its `shot`, as its pictures are not published. Only `shot` changes, never a measured fact.
2. Proof, which fails loudly:
   - layout_compare.py run again on the committed facts files prints layout-compare.txt and layout-compare-before.txt
     byte for byte (with --no-report, so the report page is left as it is);
   - every `shot` in the facts files resolves to a file inside DIR;
   - every picture the report page shows exists, and the page loads nothing from another origin;
   - no facts file, text file or the report holds a local path or an MHTML file name.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
sys.dont_write_bytecode = True   # no __pycache__/ in the package: it would change the package digest and hold a local path

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from skill import SCRIPTS, PICTURES  # noqa: E402

TITLE = "Kinodex and IMDb, JustWatch and Letterboxd"
# A local file-system path (a home, temporary or volume folder), a file URL, or a saved page's name.
LOCAL = re.compile(r"/(?:Users|home|private|var|tmp|Volumes)/|file://|\.mhtml|layout-mhtml|privaterelay|[\w.+-]+@[\w-]+\.[a-z]{2,}")


def dedupe(d):
    moved = dropped = 0
    for name, side in (("reference.json", "ref"), ("candidate.json", "app")):
        path = os.path.join(d, name)
        facts = json.load(open(path))
        for page, f in facts.items():
            if not f.get("shot") or f["shot"].startswith("report/"):
                continue
            # the name layout_report.py gives its copy: shots/<side>-sha256(page + NUL + shot)<ext>
            key = hashlib.sha256((page + "\0" + f["shot"]).encode("utf-8")).hexdigest()
            copy = os.path.join("report", "shots", f"{side}-{key}{os.path.splitext(f['shot'])[1][:10]}")
            if not os.path.exists(os.path.join(d, copy)):
                # the report shows a pair's pictures only when both sides were measured; a Kinodex page whose
                # reference is still pending keeps its facts, and its picture comes with the re-run that adds the page
                f.pop("shot")
                dropped += 1
                continue
            f["shot"] = copy
            moved += 1
        with open(path, "w") as fh:
            json.dump(facts, fh, indent=1)
            fh.write("\n")
    before = os.path.join(d, "candidate-before.json")
    if os.path.exists(before):
        facts = json.load(open(before))
        for f in facts.values():
            f.pop("shot", None)
        with open(before, "w") as fh:
            json.dump(facts, fh, indent=1)
            fh.write("\n")
    shutil.rmtree(os.path.join(d, "shots"), ignore_errors=True)
    print(f"dedupe: {moved} pictures now stored once, in {os.path.join('report', 'shots')}; {dropped} picture(s) of pages"
          " whose pair is not scored yet not kept")


def proof(d):
    compare = os.path.join(SCRIPTS, "layout_compare.py")
    for cand, txt in (("candidate.json", "layout-compare.txt"), ("candidate-before.json", "layout-compare-before.txt")):
        if not os.path.exists(os.path.join(d, cand)):
            continue
        again = subprocess.run([sys.executable, compare, "reference.json", cand, "--title", TITLE, "--no-report"],
                               cwd=d, capture_output=True, check=True).stdout
        if again != open(os.path.join(d, txt), "rb").read():
            raise SystemExit(f"proof: layout_compare.py on {cand} no longer prints {txt}")
        print(f"proof: layout_compare.py reference.json {cand} reproduces {txt} byte for byte")
    for name in ("reference.json", "candidate.json"):
        for page, f in json.load(open(os.path.join(d, name))).items():
            if "shot" in f:
                p = os.path.abspath(os.path.join(d, f["shot"]))
                if not p.startswith(os.path.abspath(d) + os.sep) or not os.path.isfile(p):
                    raise SystemExit(f"proof: {name} {page}: shot {f['shot']} is not a file in the layout folder")
    html = open(os.path.join(d, "report", "index.html"), encoding="utf-8").read()
    for src in re.findall(r'src="([^"]+)"', html):
        if re.match(r"[a-z]+:", src) and not src.startswith("data:"):
            raise SystemExit(f"proof: the report loads {src} from elsewhere")
        if not src.startswith("data:") and not os.path.isfile(os.path.join(d, "report", src)):
            raise SystemExit(f"proof: the report shows a missing picture {src}")
    if re.search(r'<link[^>]+href="https?:|url\(https?:|@import', html):
        raise SystemExit("proof: the report loads a style from elsewhere")
    for name in sorted(os.listdir(d)) + [os.path.join("report", "index.html")]:
        p = os.path.join(d, name)
        if os.path.isfile(p) and name.endswith((".json", ".txt", ".html")) and LOCAL.search(open(p, encoding="utf-8").read()):
            raise SystemExit(f"proof: {name} holds a local path or an MHTML file name")
    for name, *_ in PICTURES:
        for side in ("original", "kinodex"):
            if not os.path.isfile(os.path.join(d, "pictures", name + "-" + side + ".jpg")):
                raise SystemExit(f"proof: pictures/{name}-{side}.jpg is missing")
    print("proof: every shot resolves in the folder; the report's pictures exist and nothing loads from elsewhere;"
          " no local path or MHTML name in the facts, the text or the report")


if __name__ == "__main__":
    dedupe(sys.argv[1])
    proof(sys.argv[1])
