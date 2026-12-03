#!/usr/bin/env python3
"""Make the reference pictures that are not layout pairs: an original page or app screen shown beside Tidepool's in the
evidence index, but not scored, because the skill measures web pages only or Tidepool has no such page.

    python3 refpics.py OUT_DIR MHTML_DIR

Run from the repository root with Playwright 1.56 and installed Google Chrome, as measure.py. It writes one PNG per
picture to OUT_DIR (reference-<name>.png); the evidence regeneration converts them to JPEG.

- A saved page (MHTML_DIR/<file>.mhtml) is loaded and cleaned as measure.py loads a reference page, blurred with its
  BLUR, and taken at 1360x900, the viewport of the GUI evidence.
- An app screenshot (MHTML_DIR/app/<file>.png) is shown at 1360 px wide and blurred in fixed rectangles listed per file
  below (fractions of the picture's width and height), with the same blur as measure.py's pictures. Each rectangle was
  chosen by eye on the contributor's screenshot: the account's name and avatar, the account's own items and every
  third-party picture. Interface text stays readable. A crop, also in fractions, keeps only the app's window when the
  screenshot caught the edge of another one.
"""
import asyncio, base64, os, sys
# Importing measure (and the skill's layout_facts through it) must not leave __pycache__ in the package.
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from measure import BLUR, CLEAN, SETTLE, VIEW, load, async_playwright  # noqa: E402

# name -> source under MHTML_DIR, what it shows, and for a screenshot the blurred rectangles and the part kept, each
# (left, top, width, height) as fractions of the picture.
PICTURES = {
    "spotify-delete-confirm": {"src": "spotify-delete-confirm.mhtml", "what": "Spotify's web player on the Free account: deleting a playlist asks to confirm (\"Delete from Your Library?\", Cancel and Delete), saved with the confirmation open"},
    "app-podcasts-downloaded": {"src": "app/podcasts-mac-downloaded.png", "what": "Apple Podcasts for Mac, Library, Downloaded, with nothing downloaded",
                                # the account's avatar and name (bottom of the sidebar); the strip below the window is cut off
                                "blur": [(0.0, 0.905, 0.215, 0.075)], "keep": (0.0, 0.0, 1.0, 0.984)},
    "app-spotify-explicit": {"src": "app/spotify-desktop-explicit.png", "what": "Spotify's desktop app for macOS, Settings, Explicit content (Allow explicit content), on a Spotify Free account",
                             # the account's avatar initial (top right)
                             "blur": [(0.952, 0.0, 0.048, 0.075)]},
}

SHOW = """([src, rects]) => new Promise(done => {
  document.body.style.margin = '0'; document.body.style.background = '#000';
  const box = document.createElement('div'); box.style.cssText = 'position:relative;width:1360px';
  const img = document.createElement('img'); img.style.cssText = 'display:block;width:1360px;height:auto';
  box.appendChild(img); document.body.appendChild(box);
  img.onload = () => {
    for (const [x, y, w, h] of rects) {
      const r = document.createElement('div');
      r.style.cssText = `position:absolute;left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)`;
      box.appendChild(r);
    }
    done({width: img.naturalWidth, height: img.naturalHeight, shown: box.getBoundingClientRect().height});
  };
  img.src = src;
})"""


async def main(out, sources):
    os.makedirs(out, exist_ok=True)
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome", headless=True)
        for name, pic in PICTURES.items():
            src, what = pic["src"], pic["what"]
            path = os.path.join(os.path.abspath(sources), src)
            dest = os.path.join(out, "reference-" + name + ".png")
            if src.endswith(".mhtml"):
                page = await (await browser.new_context(**VIEW)).new_page()
                await load(page, "file://" + path, SETTLE)
                removed = await page.evaluate(CLEAN) or ["nothing"]
                await page.wait_for_timeout(300)
                blurred = await page.evaluate(BLUR)
                await page.wait_for_timeout(500)
                await page.screenshot(path=dest)
                note = "removed " + ", ".join(removed) + "; blurred " + ", ".join(blurred)
            else:
                data = "data:image/png;base64," + base64.b64encode(open(path, "rb").read()).decode()
                page = await (await browser.new_context(viewport={"width": 1360, "height": 900}, device_scale_factor=1)).new_page()
                rects, (kx, ky, kw, kh) = pic["blur"], pic.get("keep", (0.0, 0.0, 1.0, 1.0))
                size = await page.evaluate(SHOW, [data, rects])
                await page.set_viewport_size({"width": 1360, "height": max(1, round(size["shown"]))})
                await page.wait_for_timeout(300)
                clip = {"x": kx * 1360, "y": ky * size["shown"], "width": kw * 1360, "height": round(kh * size["shown"])}
                await page.screenshot(path=dest, clip=clip)
                note = f"{size['width']}x{size['height']} shown at 1360 wide; {len(rects)} rectangles blurred; kept {kw:.0%} x {kh:.1%}"
            await page.context.close()
            print(f"{name}: {what} ({note})", flush=True)
        await browser.close()


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    asyncio.run(main(*sys.argv[1:]))
