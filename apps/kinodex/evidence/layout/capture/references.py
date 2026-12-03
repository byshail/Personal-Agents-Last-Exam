#!/usr/bin/env python3
"""Measure the original pages (IMDb, JustWatch, Letterboxd) for Kinodex's layout comparison, with the skill's own FACTS,
load, shoot and shot_name (capture/skill.py), in installed Google Chrome at 1360x900, and write the facts in
layout_facts.py's JSON shape.

    python3 -B references.py OUT.json SHOTS_DIR --mhtml-dir DIR

Every reference is an MHTML file saved by hand in the contributor's Brave browser (Chromium) as "Webpage, Single File"
(Brave's ad blocking may have removed some ad slots before saving), named as in skill.PAIRS. The
files stay outside the repository; OUT.json names each page by its original URL, never by the file's local path. A pair
whose file is not in DIR yet is an expected pair still waiting for its capture: it stays in OUT.json as a failed
measurement ("pending capture"), so the comparison reports the run as incomplete until the page is added.

Before the facts are taken, ad slots are removed (an ad is not page structure): elements named as ads, ad-network frames,
IMDb's ad slots (the band under the top bar and the fixed bottom slot) and JustWatch's offers labelled "Promoted"; and a page that is a bot check, or
has one drawn over it, is kept as a failed measurement. After the facts, and only for the picture, one blur treatment
is applied (the rule for every published reference picture):
- every third-party picture: posters, stills, photos of people, avatars, service logos and any other image or
  picture-sized background (20 px); the site's own logo stays sharp;
- every person's name: cast and crew, the name a person is credited under ("as …"), people's pages, reviewers, list
  owners and members, and the same names and real people's surnames wherever they recur in the text (8 px, or 20 px
  for a name set 24 px or larger, which stays legible through 8 px); other people's review text, list descriptions
  and tags, IMDb list and video titles, and plot summaries in IMDb's search results (8 px);
- the account: the signed-in menu, avatar and member name, and the contributor's own profile bar (20 px); a signed-out
  page's "Sign in" and "Create account" stay readable.
Page structure, the site's interface text, and film and series titles stay readable, and so do IMDb's and
Letterboxd's logos (JustWatch's is a picture and is blurred with the others). The blur never changes the facts.
"""
import argparse
import asyncio
import json
import os
import re
import sys
sys.dont_write_bytecode = True   # no __pycache__/ in the package: it would change the package digest and hold a local path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from skill import FACTS, CHALLENGE, load, shoot, shot_name, summary, DESKTOP, SETTLE, PAIRS, PICTURES  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

# The skill's CHALLENGE catches a bot-check page; these also catch one drawn over the real page, and a refusal.
REFUSED = re.compile(r"verify you are human|security check|just a moment\.\.\.|403 forbidden|access denied", re.I)
SEEN = ("() => (document.title + ' ' + [...document.querySelectorAll('iframe')].map(f => f.src).join(' ') + ' '"
        " + (document.body ? document.body.innerText : '')).slice(0, 3000)")

# Ad slots: elements whose id or a class is an ad name, and frames served by ad networks.
UNADS = r"""() => {
  const AD = /^(ad|ads|advert|advertisement|adslot|ad-slot|ad-container|ad-wrapper|banner|banner-\d+|sponsored|google_ads.*|div-gpt-ad.*|pw-.*|nas-slot|inline20)$/i;
  const NET = /doubleclick|googlesyndication|adsystem|amazon-adsystem|pubmatic|playwire|adnxs|criteo|taboola|outbrain/i;
  const hit = new Set();
  for (const e of document.querySelectorAll('body *')) {
    const names = [e.id, ...(typeof e.className === 'string' ? e.className.split(/\s+/) : [])].filter(Boolean);
    if (names.some(n => AD.test(n)) || (e.tagName === 'IFRAME' && NET.test(e.src || '')) || e.tagName === 'INS') hit.add(e);
  }
  // IMDb's ad slots: the band under the top bar (inline20) and the fixed bottom one, each in a "nas-slot"
  document.querySelectorAll('.inline20-page-background, .nas-slot, [id$="_responsive_wrapper"]').forEach(e => hit.add(e));
  // JustWatch's ad banners ("Watch movies and shows for free"), each with its "Remove ads" button
  document.querySelectorAll('a.mrr-banner-link').forEach(a => hit.add(a.closest('.layout-container') || a));
  // JustWatch's paid offers: the box, or the single offer, labelled "Promoted"
  for (const e of document.querySelectorAll('body *'))
    if (!e.childElementCount && /^promoted$/i.test((e.textContent || '').trim())) { const box = e.closest('.offers, .offer-wrapper'); if (box) hit.add(box); }
  for (const e of hit) if (e.isConnected) e.remove();
  return hit.size;
}"""

# Scroll through the first 2400 px and back, so pictures that load on sight are in place for the picture.


async def scroll(page):
    """scroll through the first 2400 px and back, from the browser's side (a saved MHTML page runs no timers)"""
    for y in range(0, 2400, 400):
        await page.evaluate(f"scrollTo(0, {y})")
        await page.wait_for_timeout(150)
    await page.evaluate("scrollTo(0, 0)")

BLUR = r"""original => {
  const marks = {pictures: 0, names: 0, account: 0};
  const mark = (n, kind, px) => {
    if (!n || n.hasAttribute('data-kx-blur')) return;
    // a name set large (a person page's heading) stays legible through 8 px, so it gets a picture's 20 px
    if (px === '8' && parseFloat(getComputedStyle(n).fontSize) >= 24) px = '20';
    n.setAttribute('data-kx-blur', px); marks[kind]++;
  };
  const st = document.createElement('style');
  st.textContent = 'img, picture, video, canvas, svg image, iframe{filter: blur(20px) !important}'
    + ' .site-logo img, .logo img, #nav-logo img, a[class*="logo"] img, [class*="logo"] > img{filter: none !important}'
    + ' [data-kx-blur="20"]{filter: blur(20px) !important} [data-kx-blur="8"]{filter: blur(8px) !important} [data-kx-logo]{filter: none !important}';
  document.head.appendChild(st);
  marks.pictures += document.querySelectorAll('img, picture, video, canvas, svg image, iframe').length;
  // the site's own logo, at the left of the top bar, stays sharp
  for (const i of document.querySelectorAll('header img, nav img, [class*="navbar"] img, [class*="header"] img')) { const r = i.getBoundingClientRect(); if (r.top < 60 && r.left < 320) i.setAttribute('data-kx-logo', ''); }
  // background pictures (posters, stills and photos drawn as CSS backgrounds, a film's backdrop included): only blocks
  // with no text of their own, so a page or section background never blurs the interface drawn on it
  for (const e of document.querySelectorAll('body *')) {
    const bg = getComputedStyle(e).backgroundImage, r = e.getBoundingClientRect();
    if (bg && bg.includes('url(') && r.width * r.height > 900 && (e.innerText || '').trim().length < 3) mark(e, 'pictures', '20');
  }
  // the account: the signed-in menu and avatar, the profile bar of the contributor's own pages, and anything in the
  // top bar named for a user, account, profile or avatar
  document.querySelectorAll('li.nav-account, .profile-mini-person, .profile-header .avatar, #nav-right-bottom, #nav-right-top,'
    + ' [data-testid*="user" i], [class*="navbar__user"], label[for="navUserMenu"],'
    // JustWatch's account panel: the greeting with the account's name, its e-mail, and its current settings; and its
    // signed-in account button in the top bar
    + ' .user-info, .user-info__name, .user-info__details-email, .user-settings__current-settings, .navbar__button .logged-in').forEach(n => mark(n, 'account', '20'));
  for (const e of document.querySelectorAll('header *, nav *, #nav-bar *, [role=banner] *')) {
    const r = e.getBoundingClientRect(), id = (e.id || '') + ' ' + (typeof e.className === 'string' ? e.className : '') + ' ' + (e.getAttribute('aria-label') || '');
    // a signed-out page's "Sign in" and "Create account" are interface text, not an account
    if (r.top < 120 && /(user|account|profile|avatar|signed-?in|my-?jw)/i.test(id)
        && !/^(sign in|log in|create account|sign up|join)$/i.test((e.innerText || '').trim())) mark(e, 'account', '20');
  }
  // people: IMDb names and users, JustWatch people, Letterboxd members (a link to a single-segment member page, not one
  // of Letterboxd's own single-segment pages such as /link/, whose "Film" would otherwise be swept as a name)
  const RESERVED = /^\/(films?|lists?|members|journal|activity|settings|search|about|pro|apps|help|contact|gifts|api|year-in-review|video-store|reviews|legal|welcome|sign-in|create-account|news|tags?|actor|director|studio|crew|genre|services|countries|languages|decade|user|imdb|showcase|hq|link|patron|upgrade|import|export|privacy|terms|sign-out|logout)\/?$/i;
  let self = ''; try { self = new URL(original).pathname; } catch (e) { /* not a URL: no link is the page itself */ }
  for (const a of document.querySelectorAll('a[href]')) {
    let u; try { u = new URL(a.getAttribute('href'), original); } catch (e) { continue; }
    const p = u.pathname;
    // a person's own page (/name/nm…/), not its sub-pages (bio, awards, photos), IMDbPro's copy, or a person page's
    // links to itself (its section headings), which are interface text
    const real = /\/name\/nm\d+\/?$|\/person\//.test(p) && p !== self && !/^pro\./.test(u.hostname);
    if (real || /\/user\/ur\d+|\/(actor|director|writer)\//.test(p)
        || (/letterboxd\.com$/.test(u.hostname) && /^\/[A-Za-z0-9_]+\/?$/.test(p) && !RESERVED.test(p))) { mark(a, 'names', '8'); a.setAttribute('data-kx-person', real ? 'real' : ''); }
  }
  document.querySelectorAll('.displayname, .name.-primary').forEach(n => n.setAttribute('data-kx-person', ''));
  document.querySelectorAll('.attribution, .displayname, .owner, .person-summary, [class*="avatar"], .name.-primary, .film-detail .body-text, .review .body-text,'
    + ' .viewing-list .body-text, .activity-summary .body-text, .review-body,'
    + ' [data-testid="review-overflow"], [data-testid="review-author"], .ipc-list-card--border-speech').forEach(n => mark(n, 'names', '8'));
  // plot summaries in IMDb's search results, which can name a documentary's real subject
  if (/imdb\.com\/(search|find)\//.test(original)) document.querySelectorAll('[class*="plot" i]').forEach(n => mark(n, 'names', '8'));
  // values under a credit heading ("Director", "Cast", "Writers"…), and JustWatch's cast block
  for (const h of document.querySelectorAll('h2, h3, h4, dt, [class*="subheading"]'))
    if (/^(directors?|cast|writers?|creators?|stars?|producers?)$/i.test((h.textContent || '').trim()))
      for (let v = h.nextElementSibling; v; v = v.nextElementSibling) { mark(v, 'names', '8'); v.setAttribute('data-kx-person', 'real'); }
  document.querySelectorAll('.credits > :not(.detail-infos__subheading)').forEach(n => mark(n, 'names', '8'));
  // the name a person is credited under, after a role on IMDb ("Projectionist (as Joseph Pecoraro)"), which can differ
  // from the linked name: only the parenthesis is blurred, and the role stays readable
  if (/imdb\.com\//.test(original)) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), found = [];
    for (let t; (t = w.nextNode());) if (/\(as [^)]+\)/.test(t.textContent) && t.parentElement && !t.parentElement.closest('[data-kx-blur], script, style')) found.push(t);
    for (const t of found) {
      const m = /\(as [^)]+\)/.exec(t.textContent), part = t.splitText(m.index), s = document.createElement('span');
      part.splitText(m[0].length);
      t.parentNode.replaceChild(s, part);
      s.appendChild(part);
      s.style.display = 'inline-block';
      mark(s, 'names', '8');
    }
  }
  // a person's own page: the heading is the person's name
  if (/\/name\/nm\d+/.test(original)) document.querySelectorAll('h1, [data-testid="hero__pageTitle"]').forEach(n => { mark(n, 'names', '8'); n.setAttribute('data-kx-person', 'real'); });
  // titles that name people or hold other people's writing: IMDb lists, videos and galleries; Letterboxd list
  // descriptions and tags
  document.querySelectorAll('a[href*="/list/ls"], a[href*="/video/vi"], a[href*="/gallery/"], [data-testid="bio-content"], [data-testid="videos-slate-overlay-title"]').forEach(n => mark(n, 'names', '8'));
  if (/letterboxd\.com\/[^/]+\/lists?\//.test(original)) document.querySelectorAll('.body-text, .tags a, a[href*="/tag/"]').forEach(n => mark(n, 'names', '8'));
  // every other place a person's name appears: the names the page itself marks as people (links to people and
  // members, display names, a person page's heading), and their surnames, wherever they occur in the text
  const names = new Set();
  for (const n of document.querySelectorAll('[data-kx-person]')) {
    const t = (n.textContent || '').trim();
    if (t.length >= 4 && t.length <= 40 && /^[\p{L}][\p{L} .'\-]+$/u.test(t)) {
      names.add(t.toLowerCase());
      // a real person's surname too ("Robbins studied drama"); not a member's display name, which can be any words
      const last = t.split(/\s+/).pop();
      if (n.getAttribute('data-kx-person') === 'real' && t.includes(' ') && last.length >= 5) names.add(last.toLowerCase());
    }
  }
  if (names.size) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), hits = [];
    for (let t; (t = w.nextNode());) {
      const el = t.parentElement;
      if (!el || el.closest('[data-kx-blur], script, style')) continue;
      const low = t.textContent.toLowerCase();
      for (const name of names) if (low.includes(name) && new RegExp('(^|[^\\p{L}])' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'u').test(low)) { hits.push(el); break; }
    }
    for (const el of hits) mark(el, 'names', '8');
  }
  return marks;
}"""


async def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("out")
    ap.add_argument("shots")
    ap.add_argument("--mhtml-dir", required=True, help="the folder with the saved MHTML files (outside the repository)")
    ap.add_argument("--pictures", help="a folder for the originals shown beside a Kinodex page without a score (skill.PICTURES)")
    a = ap.parse_args()
    os.makedirs(a.shots, exist_ok=True)
    rel = os.path.relpath(a.shots, os.path.dirname(os.path.abspath(a.out)))
    got, pending = {}, []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome", headless=True)
        context = await browser.new_context(viewport=DESKTOP, device_scale_factor=1)
        for name, _route, url, mhtml in PAIRS:
            path = os.path.join(a.mhtml_dir, mhtml)
            if not os.path.exists(path):
                pending.append(name)
                got[name] = {"facts_version": 9, "url": url, "measurement_error":
                             "pending capture: the site refuses scripted access (HTTP 403 or a bot check); the saved page is not added yet"}
                print(f"{name}: pending capture", flush=True)
                continue
            page = await context.new_page()
            try:
                await asyncio.wait_for(one(page, name, url, path, mhtml, a, rel, got), timeout=300)
            except Exception as e:
                got[name] = {"facts_version": 9, "url": url, "measurement_error": f"{type(e).__name__} {e}"[:200]}
                print(f"{name}: not measured: {got[name]['measurement_error']}", flush=True)
            await page.close()
        if a.pictures:
            os.makedirs(a.pictures, exist_ok=True)
            for name, _route, url, mhtml in PICTURES:
                page = await context.new_page()
                await load(page, "file://" + os.path.abspath(os.path.join(a.mhtml_dir, mhtml)), SETTLE)
                if CHALLENGE.search(await page.evaluate(SEEN)) or REFUSED.search(await page.evaluate(SEEN)):
                    raise SystemExit(name + ": the saved page is a bot check or a refusal")
                marks = await page.evaluate(BLUR, url.split(" ")[0])
                await page.wait_for_timeout(400)
                await page.screenshot(path=os.path.join(a.pictures, name + "-original.jpg"), type="jpeg", quality=70)
                print(f"{name}: original photographed from {mhtml}, not scored; blurred {marks}", flush=True)
                await page.close()
        await browser.close()
    with open(a.out, "w") as fh:
        json.dump(got, fh, indent=1)
        fh.write("\n")
    if pending:
        print("pending capture (kept as failed pairs, so the run is incomplete until they are added): " + ", ".join(pending), flush=True)


async def one(page, name, url, path, mhtml, a, rel, got):
    """one reference page: load the saved file, reach the state, check it is the page, remove ads, measure, blur, shoot"""
    await load(page, "file://" + os.path.abspath(path), SETTLE)
    await scroll(page)
    await page.wait_for_timeout(SETTLE)
    seen = await page.evaluate(SEEN)
    if CHALLENGE.search(seen) or REFUSED.search(seen):
        raise RuntimeError("the page is a bot check or a refusal, not the page itself")
    ads = await page.evaluate(UNADS)
    got[name] = await page.evaluate(FACTS)
    got[name]["url"] = url   # the original page, never the MHTML's local path
    marks = await page.evaluate(BLUR, url.split(" ")[0].replace("<member>", "member"))
    await page.wait_for_timeout(400)
    await shoot(page, os.path.join(a.shots, shot_name(name)), got[name])
    got[name]["shot"] = os.path.join(rel, shot_name(name))
    print(f"{summary(name, got[name])}  from {mhtml}; removed {ads} ad slot(s); blurred {marks}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
