#!/usr/bin/env python3
"""Measure Tidepool's layout pairs with the skill's own FACTS, load, shoot and shot_name (scripts/layout_facts.py).

    python3 measure.py ref    OUT.json SHOTS_DIR MHTML_DIR
    python3 measure.py app    OUT.json SHOTS_DIR ACCESS_URL EARLY_ACCESS_URL
    python3 measure.py before OUT.json SHOTS_DIR ACCESS_URL EARLY_ACCESS_URL     (SHOTS_DIR "-": no pictures)

Run from the repository root with Playwright 1.56 and installed Google Chrome: it imports the skill's scripts from
skills/env/skills/gui-layout-compare/scripts (or from LAYOUT_SCRIPTS) and measures at 1360x900, the viewport of the GUI
evidence. It writes the JSON shape of layout_facts.py: each pair's facts, or a measurement_error, and the path of its
picture relative to OUT.json.

ref: the original pages. The public ones (Spotify signed out, Apple Podcasts) are loaded live; the signed-in ones
(Spotify, Pocket Casts) are the MHTML files saved by hand in the contributor's Brave browser (Chromium), in MHTML_DIR,
outside the repository. Before measuring, the script removes what is not the page, and prints what it removed:
  - an overlay the contributor's Brave browser added to every page it saved from Pocket Casts (an extension or Brave
    itself; the saved files do not say which): a
    body-level <div> with no attributes and no child elements, drawn through a shadow root (a pill at the bottom and a
    coloured edge);
  - Pocket Casts' cookie banner (form.a8c-cookie-banner), still open in the saved pages;
  - spotify.com's suggestion bar at the top, which proposes a country and language for the visitor's location.
The Spotify Premium page (plan) shows its sections as they scroll into view; before measuring, the script scrolls
through it to the plan cards and back to the top, as a visitor does, so its content is measured.
After measuring and before the picture, it blurs (blurring changes the picture, not the facts):
  - every third-party picture: album, playlist, podcast and episode art, artist photos and avatars (img, picture,
    video, canvas, svg images and CSS background images), through a stylesheet, so pictures that load later are
    blurred too; a larger picture more strongly (an eighth of its smaller side, 16 to 60 px);
  - the signed-in account: its account button and every text that holds the account's display name (the owner of its
    playlists, the subtitles in Your Library), which the script reads from the page's own account button at run time
    (it never names it);
  - the account's own items: the songs in Liked Songs and those Spotify recommends from its listening on a new playlist,
    the episodes in Pocket Casts' Up Next, History and New Releases and on the followed show (with its queue markers
    and progress), and Pocket Casts' player bar (the episode in progress);
  - long descriptions and show notes (a text of 160 characters or more), which name hosts, guests and credits.
Titles, headings, interface text and the names of shows, albums and performers in listings stay readable.

app: Tidepool's pages on the public Web Host, opened through the access URL the Host prints, in the evaluation dataset.
Most pairs are at the dataset clock (Tuesday 24 November 2026, 19:00 Pacific); the three empty pages are in a second run
at Friday 3 January 2025, 08:15 Pacific, the morning the account was opened, before any follow or notice (EARLY).
Lazy pictures are loaded before the picture is taken.

before: the same states, for the package pushed before this round (f01de08), without pictures.
"""
import asyncio, json, os, sys
sys.dont_write_bytecode = True  # importing the skill's scripts leaves no __pycache__ in the repository
sys.path.insert(0, os.environ.get("LAYOUT_SCRIPTS", "skills/env/skills/gui-layout-compare/scripts"))
from layout_facts import FACTS, CHALLENGE, load, shoot, shot_name, summary  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

VIEW = {"viewport": {"width": 1360, "height": 900}, "device_scale_factor": 1}
SETTLE = 1500
SPOTIFY = "https://open.spotify.com"
APPLE = "https://podcasts.apple.com/us/podcast"

# Pair name -> (reference: a live URL or a saved file, Tidepool route, run). The names are the capture list's.
# The artist and song are those of the first row of the Spotify playlist pair ("Babydoll"), as the capture list asks;
# they were read from that page on 2026-12-02. That row's album is a single (1 song), so the album pair uses the same
# artist's release nearest to Tidepool's 7-song album: the 6-song EP "Broken Memories". The artist has no 7-song release
# (singles, two 6-song EPs and a 14-song album, read from the artist page on 2026-12-03).
# Pocket Casts' empty Podcasts page (library-empty.mhtml) was saved too, but the skill cannot score it: it has no content
# column, card grid or list. It was an optional row, so it is in neither list (see ../README.md).
# library-podcasts (Pocket Casts' Podcasts page with shows followed) was saved again in Pocket Casts' list view: in the
# first save, a grid, the tiles were below the skill's card minimum, so the skill could not score it.
PAIRS = [
    ("search-all", SPOTIFY + "/search/field%20recordings", "#/search/harbor", "main"),
    ("search-podcasts", SPOTIFY + "/search/field%20recordings/podcastAndEpisodes", "#/search/harbor/podcasts", "main"),
    ("playlist", SPOTIFY + "/playlist/37i9dQZF1DXcBWIGoYBM5M", "#/playlist/pl-family-car", "main"),
    ("album", SPOTIFY + "/album/7Exl3hREAY4tg3m06nkbys", "#/album/alb-marrow-2", "main"),
    ("artist", SPOTIFY + "/artist/2LkkwxA19J8C52wPQl5bG6", "#/artist/art-marrow", "main"),
    ("track", SPOTIFY + "/track/1o9mAOmNm3wT2NdyGV1Ard", "#/track/tr-saltline-01", "main"),
    ("show", APPLE + "/the-daily/id1200361736", "#/show/show-fieldnotes", "main"),
    ("episode", APPLE + "/topic-287-safe-travels-in-disney/id1503198324?i=1000737577929", "#/episode/ep-fieldnotes-112", "main"),
    ("plan", "https://www.spotify.com/us/premium/", "#/plan", "main"),
    ("home", "home.mhtml", "#/home", "main"),
    ("saved-tracks", "saved-tracks.mhtml", "#/saved", "main"),
    ("library", "library.mhtml", "#/library/playlists", "main"),
    ("playlist-new", "playlist-new.mhtml", "#/playlist-new", "main"),
    ("notifications", "notifications.mhtml", "#/notifications", "early"),
    ("family", "family.mhtml", "#/family", "main"),
    ("plan-change", "plan-change.mhtml", "#/plan", "main"),
    ("library-podcasts", "library-podcasts.mhtml", "#/library/podcasts", "main"),  # list view (above)
    ("upnext-empty", "upnext-empty.mhtml", "#/upnext", "early"),
    ("upnext", "upnext.mhtml", "#/upnext", "main"),
    ("show-followed", "show-followed.mhtml", "#/show/show-harborhours", "main"),
    ("new-releases", "new-releases.mhtml", "#/notifications/episodes", "main"),
    ("history", "history.mhtml", "#/history", "main"),
]

# Removes what is not the page; returns what it removed.
CLEAN = r"""() => {
  const removed = [];
  // The overlay the contributor's Brave browser added to the saved pages (an extension or Brave itself; the files do not say
  // which): a body-level <div> with no attributes and no child elements (it draws through a shadow root).
  for (const d of [...document.body.children]) if (d.tagName === 'DIV' && !d.attributes.length && !d.childElementCount) {d.remove(); removed.push('browser overlay');}
  for (const sel of ['form.a8c-cookie-banner', '#onetrust-consent-sdk', '#onetrust-banner-sdk']) for (const e of document.querySelectorAll(sel)) {e.remove(); removed.push('cookie banner');}
  // spotify.com's location suggestion: a full-width bar at the very top whose link reads "<country> (<language>)".
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode());) if (/^\s*[^()\n]{2,40} \((English|Español|Français|Deutsch|Português|Italiano)\)\s*$/.test(t.nodeValue)) {
    let bar = null;
    for (let n = t.parentElement; n && n !== document.body; n = n.parentElement) { const r = n.getBoundingClientRect(); if (r.top <= 1 && r.width >= innerWidth * 0.9 && r.height < 90) bar = n; }
    if (bar) {bar.remove(); removed.push('location suggestion bar'); break;}
  }
  document.documentElement.style.overflow = ''; document.body.style.overflow = '';
  return removed;
}"""

# Blurs third-party pictures, the account and its own items in the picture (after measuring); returns what it blurred.
BLUR = r"""() => {
  const out = [], hit = (e, what) => { if (e && !e.dataset.tpBlur) { e.dataset.tpBlur = '1'; e.style.setProperty('filter', 'blur(12px)', 'important'); out.push(what); } };
  const css = document.createElement('style');
  css.textContent = 'img, picture, video, canvas, svg image { filter: blur(16px) !important; }';
  document.head.appendChild(css);
  out.push('pictures (stylesheet)');
  // A larger picture gets a stronger blur: an eighth of its smaller side, 16 to 60 px.
  const strength = e => { const r = e.getBoundingClientRect(); return Math.max(16, Math.min(60, Math.round(Math.min(r.width, r.height) / 8))) + 'px'; };
  let big = 0, bg = 0;
  for (const e of document.querySelectorAll('img, picture, video, canvas')) { const s = strength(e); if (s !== '16px') { e.style.setProperty('filter', 'blur(' + s + ')', 'important'); big++; } }
  for (const e of document.querySelectorAll('body *')) if (/url\(/.test(getComputedStyle(e).backgroundImage)) { e.style.setProperty('filter', 'blur(' + strength(e) + ')', 'important'); bg++; }
  if (big) out.push(big + ' large pictures');
  if (bg) out.push(bg + ' background pictures');
  // The signed-in account: Spotify's account button (its label is the display name) and Pocket Casts' profile button.
  const btn = document.querySelector('[data-testid=user-widget-link]'), name = btn ? (btn.getAttribute('aria-label') || '').trim() : '';
  hit(btn, 'account button'); hit(document.querySelector('[data-testid=profile-menu-button]'), 'profile button');
  if (name.length > 2) {
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n = 0;
    for (let t; (t = tw.nextNode());) if (t.nodeValue.includes(name)) { hit(t.parentElement, 'account name'); n++; }
    if (!n) out.push('account name: no text');
  }
  // The account's own items.
  // Liked Songs' songs, and the songs Spotify recommends from the account's listening on a new playlist.
  for (const r of document.querySelectorAll('[data-testid=tracklist-row]')) if (/(saved-tracks|playlist-new)\.mhtml$/.test(location.href)) hit(r, 'liked or recommended song');
  // Pocket Casts' episode rows on the account's pages, and on a followed show, where they carry its queue and progress.
  for (const r of document.querySelectorAll('[class*="_episodeInfo_"]')) if (/(upnext|upnext-empty|history|new-releases|show-followed|library-podcasts)\.mhtml$/.test(location.href)) hit(r, 'queued, played or followed episode');
  // Pocket Casts' Podcasts list: the shows the account follows (each row's title and date).
  for (const r of document.querySelectorAll('[class*="_rowLink_"]')) if (/library-podcasts\.mhtml$/.test(location.href)) hit(r, 'followed show');
  // People's names in credits: the host on a Pocket Casts show page, and the publisher under each card on Spotify's search.
  for (const e of document.querySelectorAll('[class*="_podcastAuthorSection_"]')) hit(e, 'host credit');
  for (const e of document.querySelectorAll('[data-encore-id=cardSubtitle]')) if (/open\.spotify\.com\/search\//.test(location.href)) hit(e, 'publisher or artist credit');
  // A Spotify user's name (a playlist's owner) on the search results, and a person's name inside a title ("… by <Name>"):
  // only the name is blurred, so the rest of the title stays readable.
  if (/open\.spotify\.com\/search\//.test(location.href)) {
    for (const a of document.querySelectorAll('a[href*="/user/"]')) hit(a, 'playlist owner');
    const NAME = /^(.*\bby\s+)(\p{Lu}[\p{L}'’.-]*(?:\s+\p{Lu}[\p{L}'’.-]*){0,3})(.*)$/u;
    for (const el of document.querySelectorAll('[data-encore-id=cardTitle], [data-encore-id=listRowTitle], [data-testid=top-result-card] [data-encore-id=text]')) {
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; for (let t; (t = tw.nextNode());) nodes.push(t);
      for (const t of nodes) { const m = NAME.exec(t.nodeValue); if (!m) continue;
        const s = document.createElement('span'); s.textContent = m[2]; s.style.display = 'inline-block';
        t.replaceWith(document.createTextNode(m[1]), s, document.createTextNode(m[3])); hit(s, 'name in a title'); }
    }
  }
  for (const c of document.querySelectorAll('.controls-center')) { let n = c; while (n.parentElement && n.parentElement !== document.body && n.parentElement.getBoundingClientRect().width < innerWidth * 0.98) n = n.parentElement; hit(n.parentElement || n, 'player bar'); }
  // Long descriptions and show notes: a text of 160 characters or more of its own.
  for (const e of document.querySelectorAll('body p, body span, body div, body li, body article')) {
    const own = [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.nodeValue).join('').trim();
    if (own.length >= 160 && !e.closest('[data-tp-blur]')) hit(e, 'long text');
  }
  const count = {}; for (const x of out) count[x] = (count[x] || 0) + 1;
  return Object.entries(count).map(([k, v]) => v > 1 ? v + ' x ' + k : k);
}"""

# Scrolls through a page and back to the top, so sections that appear as they come into view are shown.
SCROLL = "async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 200)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 1000)); }"
PREP = {"plan": SCROLL}

EAGER = "() => Promise.all([...document.images].map(i => {i.loading = 'eager'; return i.decode().catch(() => {});}))"


async def tidepool_idle(page):
    await page.wait_for_function("() => { const a = document.querySelector('#app'); return a && a.getAttribute('aria-busy') === 'false' && Number(a.dataset.renders) > 0; }", timeout=60000)
    await page.wait_for_timeout(SETTLE)


async def measure_one(page):
    got = await page.evaluate(FACTS)
    seen = await page.evaluate("() => (document.title + ' ' + (document.body ? document.body.innerText : '')).slice(0, 2000)")
    if CHALLENGE.search(seen):
        return {"facts_version": 9, "url": got["url"], "measurement_error": "the page is a bot check or queue, not the page itself"}
    return got


async def main(side, out, shots, source, early=None):
    pictures = shots != "-"
    if pictures:
        os.makedirs(shots, exist_ok=True)
        rel = os.path.relpath(shots, os.path.dirname(os.path.abspath(out)))
    got = {}
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome", headless=True)
        ctx = await browser.new_context(**VIEW)
        page = await ctx.new_page()
        if side in ("app", "before"):
            bases = {}
            for run, access in (("main", source), ("early", early)):
                await load(page, access, SETTLE)  # the access URL opens the session, as --first does
                await tidepool_idle(page)
                bases[run] = access.split("#")[0]
        only = [x for x in os.environ.get("LAYOUT_ONLY", "").split(",") if x]  # to measure some pairs again in a trial run
        for name, ref, route, run in PAIRS:
            if only and name not in only:
                continue
            note = ""
            try:
                if side == "ref":
                    url = ref if ref.startswith("http") else "file://" + os.path.join(os.path.abspath(source), ref)
                    await page.goto("about:blank")
                    await load(page, url, SETTLE)
                    note = "removed " + ", ".join(await page.evaluate(CLEAN) or ["nothing"])
                    if name in PREP:
                        await page.evaluate(PREP[name])
                        note += "; scrolled through"
                    await page.wait_for_timeout(300)
                else:
                    url = bases[run] + route
                    await page.goto("about:blank")
                    await load(page, url, SETTLE)
                    await tidepool_idle(page)
                    note = run + " run"
                facts = await measure_one(page)
                # A saved page is named by its file name only (no local path in the published facts).
                if side == "ref":
                    facts["url"] = ref
                if "measurement_error" not in facts and pictures:
                    if side == "ref":
                        note += "; blurred " + ", ".join(await page.evaluate(BLUR))
                    await page.evaluate(EAGER)
                    await page.wait_for_timeout(500)
                    await shoot(page, os.path.join(shots, shot_name(name)), facts)
                    facts["shot"] = os.path.join(rel, shot_name(name))
                got[name] = facts
                title = (await page.title()).strip()[:60]
                line = (summary(name, facts) if "measurement_error" not in facts else name + ": not measured: " + facts["measurement_error"]) + f'  title "{title}"  ({note})'
            except Exception as e:
                got[name] = {"facts_version": 9, "url": ref if side == "ref" else route, "measurement_error": f"{type(e).__name__} {e}"[:200]}
                line = f"{name}: not measured: {got[name]['measurement_error']}"
            print(line, flush=True)
        await browser.close()
    with open(out, "w") as fh:
        json.dump(got, fh, indent=1)


if __name__ == "__main__":
    if not (sys.argv[1:2] == ["ref"] and len(sys.argv) == 5 or sys.argv[1:2] in (["app"], ["before"]) and len(sys.argv) == 6):
        sys.exit(__doc__)
    asyncio.run(main(*sys.argv[1:]))
