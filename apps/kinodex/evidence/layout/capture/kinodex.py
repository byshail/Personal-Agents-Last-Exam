#!/usr/bin/env python3
"""Measure Kinodex's pages for the layout comparison, with the skill's own FACTS, load, shoot and shot_name
(capture/skill.py), in installed Google Chrome at 1360x900, and write the facts in layout_facts.py's JSON shape.

    python3 -B kinodex.py OUT.json SHOTS_DIR --root REPO [--port 4660] [--only reference.json]

It starts the Web Host as the App README says, `node apps/kinodex/examples/web.cjs`, from REPO (this checkout, or a
checkout of an earlier package for the "before" scores): Dana Marsh's account on the evaluation dataset, at the dataset
clock (Tuesday Dec 1, 2026, 09:00 -08:00), in a new run with its own state folder. It opens the access link the Host
prints once, then each route of skill.PAIRS by its address in that session, waits for the page to finish rendering
(#app[data-rendered] is the route and the page is not busy), scrolls through the first 2400 px so lazy pictures load,
and measures. A pair in skill.PAIR_CLOCK is measured in a run at that clock. With --only, only the names
present in that reference file are measured, so both lists hold the same pairs. Kinodex's pictures are its own
artwork and are not blurred. The Hosts are stopped at the end.
"""
import argparse
import asyncio
import json
import os
import subprocess
import sys
sys.dont_write_bytecode = True   # no __pycache__/ in the package: it would change the package digest and hold a local path
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from skill import FACTS, load, shoot, shot_name, summary, DESKTOP, SETTLE, PAIRS, PAIR_CLOCK, PICTURES  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402



async def scroll(page):
    """scroll through the first 2400 px and back, from the browser's side (a saved MHTML page runs no timers)"""
    for y in range(0, 2400, 400):
        await page.evaluate(f"scrollTo(0, {y})")
        await page.wait_for_timeout(150)
    await page.evaluate("scrollTo(0, 0)")
READY = ("h => document.querySelector('#app') && document.querySelector('#app').dataset.rendered === h"
         " && document.querySelector('#app').getAttribute('aria-busy') === 'false'")


def start_host(root, port, run, clock=None):
    state = tempfile.mkdtemp(prefix="kinodex-layout-")
    cmd = ["node", "apps/kinodex/examples/web.cjs", "--run", run, "--state-dir", state, "--port", str(port)]
    if clock:
        cmd += ["--clock", clock]
    proc = subprocess.Popen(cmd, cwd=root, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    for line in proc.stdout:
        if line.startswith("Open "):
            return proc, line.split(" ", 1)[1].strip()
    raise RuntimeError("the Host did not print its access link")


async def measure_run(browser, access, jobs, shots, rel, got):
    context = await browser.new_context(viewport=DESKTOP, device_scale_factor=1)
    first = await context.new_page()
    await load(first, access, SETTLE)
    await first.wait_for_function(READY, arg="#/titles", timeout=120000)
    await first.close()
    origin = access.split("#")[0].rstrip("/")
    for name, route in jobs:
        page = await context.new_page()
        try:
            await load(page, origin + "/" + route, SETTLE)
            await page.wait_for_function(READY, arg=route, timeout=120000)
            await scroll(page)
            await page.wait_for_timeout(SETTLE)
            got[name] = await page.evaluate(FACTS)
            got[name]["url"] = "http://127.0.0.1/" + route   # the route; the run's port and access token are not kept
            await shoot(page, os.path.join(shots, shot_name(name)), got[name])
            got[name]["shot"] = os.path.join(rel, shot_name(name))
            print(f"{summary(name, got[name])}", flush=True)
        except Exception as e:
            got[name] = {"facts_version": 9, "url": "http://127.0.0.1/" + route, "measurement_error": f"{type(e).__name__} {e}"[:200]}
            print(f"{name}: not measured: {got[name]['measurement_error']}", flush=True)
        await page.close()
    await context.close()


async def picture_run(browser, access, folder):
    """the Kinodex page beside each original in skill.PICTURES: rendered, scrolled and photographed, not measured"""
    os.makedirs(folder, exist_ok=True)
    context = await browser.new_context(viewport=DESKTOP, device_scale_factor=1)
    first = await context.new_page()
    await load(first, access, SETTLE)
    await first.wait_for_function(READY, arg="#/titles", timeout=120000)
    origin = access.split("#")[0].rstrip("/")
    for name, route, _url, _mhtml in PICTURES:
        await load(first, origin + "/" + route, SETTLE)
        await first.wait_for_function(READY, arg=route, timeout=120000)
        await first.screenshot(path=os.path.join(folder, name + "-kinodex.jpg"), type="jpeg", quality=70)
        print(f"{name}: Kinodex page {route} photographed, not scored", flush=True)
    await context.close()


async def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("out")
    ap.add_argument("shots")
    ap.add_argument("--root", required=True, help="the repository checkout whose Kinodex package is measured")
    ap.add_argument("--port", type=int, default=4660, help="the Host's port; a second run uses the next one")
    ap.add_argument("--only", help="a reference facts file: measure only the pairs it holds")
    ap.add_argument("--pictures", help="a folder for the pages shown beside an original without a score (skill.PICTURES)")
    a = ap.parse_args()
    os.makedirs(a.shots, exist_ok=True)
    rel = os.path.relpath(a.shots, os.path.dirname(os.path.abspath(a.out)))
    names = set(json.load(open(a.only))) if a.only else None
    jobs = [(n, r) for n, r, _u, _m in PAIRS if names is None or n in names]
    runs = [(None, [j for j in jobs if j[0] not in PAIR_CLOCK])]
    for clock in sorted(set(PAIR_CLOCK.values())):
        runs.append((clock, [j for j in jobs if PAIR_CLOCK.get(j[0]) == clock]))
    got = {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome", headless=True)
        for i, (clock, todo) in enumerate(runs):
            if not todo:
                continue
            proc, access = start_host(os.path.abspath(a.root), a.port + i, "layout-" + str(os.getpid()) + "-" + str(i), clock)
            try:
                print(f"run {i}: {'the dataset clock' if not clock else clock}, {len(todo)} page(s)", flush=True)
                await measure_run(browser, access, todo, a.shots, rel, got)
                if a.pictures and clock is None:
                    await picture_run(browser, access, a.pictures)
            finally:
                proc.terminate()
                proc.wait(timeout=20)
        await browser.close()
    ordered = {n: got[n] for n, _r in jobs if n in got}
    with open(a.out, "w") as fh:
        json.dump(ordered, fh, indent=1)
        fh.write("\n")


if __name__ == "__main__":
    asyncio.run(main())
