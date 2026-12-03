#!/usr/bin/env python3
"""Measure Turnrow's layout pairs with the skill's own FACTS, load, shoot and shot_name (scripts/layout_facts.py).

    python3 measure.py ref OUT.json SHOTS_DIR MHTML_DIR
    python3 measure.py app OUT.json SHOTS_DIR ACCESS_URL [EMPTY_ACCESS_URL]     (SHOTS_DIR "-": no pictures)
    python3 measure.py before OUT.json SHOTS_DIR ACCESS_URL [EMPTY_ACCESS_URL]  (the pushed package 851a60d: see PAIRS)

ONLY=pair,pair measures only those pairs (for adding pairs to a run; the other pairs are left out of OUT.json).
PHONE=1 measures the phone pairs instead (PHONE_PAIRS) at 390x844, for the phone/ folder: StubHub's home page, event
page and one listing, saved by hand from the device toolbar of the contributor's Brave browser (Chromium; iPhone 12 Pro,
390x844), against Turnrow's Explore, event page and order summary at the same size.
EMPTY_ACCESS_URL is the link of a second Host on the same dataset at 2024-12-01 09:00 Pacific, before the account's
first record (its first tickets are imported on 10 January 2025; `examples/web.cjs --clock 2024-12-01T09:00:00-08:00`):
the pairs in EMPTY are measured there, because their originals are the empty pages of a new account.

Run from the repository root with Playwright 1.56 and installed Google Chrome: it imports the skill's scripts from
skills/env/skills/gui-layout-compare/scripts (or from LAYOUT_SCRIPTS) and measures at 1360x900, the viewport of the
GUI evidence. It writes the JSON shape of layout_facts.py: each pair's facts, or a measurement_error, and the path of
its picture relative to OUT.json.

ref: the StubHub and SeatGeek pages the contributor saved by hand as MHTML in their Brave browser (Chromium; its ad
blocking may have removed ad slots), signed out, except the pairs in EMPTY, saved signed in to new accounts with
nothing in them, and StubHub's four sell steps, saved signed in on a draft listing (MHTML_DIR, outside the repository; provenance in ../README.md). Facts name each file by its file
name only, never by the page's address. Before measuring, the script removes
what is not the page:
  - the Rakuten shopping extension of the contributor's browser, a <div style="all: initial"> with a shadow root,
    appended to <body> on every StubHub page;
  - StubHub's "Don't miss out!" promotion, opened over event-listings and event-section;
  - SeatGeek's "How many tickets?" dialog, which the event page opens on arrival, over price-alert-set, so that the
    page and its "Get notified if prices drop!" box show, as the capture intended;
  - StubHub's "Enter your phone number" dialog, open over sell-quantity when it was saved.
After measuring and before the picture, it blurs with one treatment (a CSS blur of BLUR_PX), on every reference page:
  - every third-party picture: each raster <img> or <video> at least MIN_PX on both sides (performer, team and event
    photos, seat-view and venue photos, listing photos, illustrations), and each raster CSS background picture of that
    size, through a blurred copy behind the element's content, so that text over a picture stays readable;
  - the contributor's own data: the home page's "Recently viewed" event (browsing history), its "Recommended for you"
    row, the filter bar with the location button, notices' "Popular events" titles, and the "Viewed" badges StubHub
    puts on listings the contributor opened; on the signed-in pages, the account's name, initials and email
    (StubHub's profile block above its side menu, with the avatar and name, and its contact row; SeatGeek's account
    button); on the sell steps, the draft listing's summary (seats and notes).
SVG logos and icons, the interface text and the listing titles stay sharp. Blurring changes the picture, not the facts.

app: Turnrow's pages on the public Web Host, opened through the access URL the Host prints, in the evaluation
dataset at its clock (Thursday 3 December 2026, 09:00 Pacific). States with no address of their own are reached by
clicking, as a user does: the quantity dialog, the first (cheapest) listing, the price breakdown, the price alert
form. The Sell page's "Find your event" dialog has addresses of its own (#/sell/find, #/sell/find/<words>). The sell
flow's states are reached by ticking the seats and typing a price (act). Lazy
pictures are loaded before the picture is taken.

before: the same, for the package pushed before this round (851a60d). It had no Sell page; a fan started selling
from My tickets, so the sell pairs are measured there (the last column of PAIRS).
"""
import asyncio, json, os, sys
sys.path.insert(0, os.environ.get("LAYOUT_SCRIPTS", "skills/env/skills/gui-layout-compare/scripts"))
from layout_facts import FACTS, CHALLENGE, load, shoot, shot_name, summary  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

VIEW = {"viewport": {"width": 1360, "height": 900}, "device_scale_factor": 1}
SETTLE = 1500
SC, SJ = "show-sable-coast-1212", "show-saltjacks-1219"
SC_PAIR = 'input[name=ticket][value="104-F-9"], input[name=ticket][value="104-F-10"]'  # E1's pair

# Pair name -> (MHTML file, App route, App clicks[, route in 851a60d when it differs]). The names are the GUI
# evidence's. notices is StubHub's signed-out Notifications panel, opened from the bell over the home page.
PAIRS = [
    ("explore-home", "explore-home.mhtml", "#/explore", []),
    ("explore-category", "explore-category.mhtml", "#/explore//concert", []),
    ("search-results", "search-results.mhtml", "#/explore/saltjacks", []),
    ("event-quantity", "event-quantity.mhtml", "#/show/" + SC, ["[data-action=quantity]"]),
    ("event-listings", "event-listings.mhtml", "#/show/" + SC + "/2", []),
    ("event-section", "event-section.mhtml", "#/show/" + SC + "/2/104", []),
    ("checkout-summary", "checkout-summary.mhtml", "#/show/" + SC + "/2", [".tr-ticket"]),
    ("price-breakdown", "price-breakdown.mhtml", "#/show/" + SC + "/2", [".tr-ticket", "[data-action=price-breakdown]"]),
    ("sell-start", "sell-start.mhtml", "#/sell", [], "#/wallet"),
    ("sell-event-search", "sell-event-search.mhtml", "#/sell/find/saltjacks", [], "#/wallet"),
    ("sell-events", "sell-events.mhtml", "#/sell/find", [], "#/wallet"),
    # StubHub's sell steps after the event choice, saved by hand signed in to the user's new account on a draft listing
    # for 2 tickets (nothing was listed): four pages. Turnrow's sell flow is one page; it is measured in the matching
    # states for Sable Coast, as in E1: as loaded, with seats 9 and 10 ticked, and with $102.00 typed so that the
    # payout shows.
    ("sell-quantity", "stubhub-sell-quantity.mhtml", "#/sell/" + SC, []),
    ("sell-delivery", "stubhub-sell-delivery.mhtml", "#/sell/" + SC, [("check", SC_PAIR)]),
    ("sell-details", "stubhub-sell-details.mhtml", "#/sell/" + SC, [("check", SC_PAIR)]),
    ("sell-price", "stubhub-sell-price.mhtml", "#/sell/" + SC, [("check", SC_PAIR), ("fill", "input[name=price]", "102", "[data-payout]")]),
    ("price-alert-set", "price-alert-set.mhtml", "#/show/" + SJ, ["[data-action=set-alert]"]),
    ("notices", "notices.mhtml", "#/notices", []),
    # Signed in (the user's own new accounts, saved by hand): StubHub's My Hub with no orders, listings or sales, and
    # SeatGeek's tracker with nothing tracked. Turnrow's pages are measured in the same, empty state.
    ("my-tickets", "stubhub-my-hub-orders.mhtml", "#/wallet", []),
    ("price-alerts-list", "seatgeek-tracking.mhtml", "#/alerts", []),
    # The same StubHub account's seller pages, with nothing in them (saved by hand, signed in).
    ("my-listings", "stubhub-my-listings.mhtml", "#/listings", []),
    ("sales", "stubhub-sales.mhtml", "#/sales", []),
    ("payments", "stubhub-payments.mhtml", "#/payments", []),
]
EMPTY = {"my-tickets", "price-alerts-list", "my-listings", "sales", "payments"}

# The phone pairs (PHONE=1), at 390x844 like the GUI evidence's phone sequence. The name is the capture list's.
PHONE_PAIRS = [("m-explore-home", "stubhub-phone-home.mhtml", "#/explore", []),
               ("m-event-listings", "stubhub-phone-event.mhtml", "#/show/" + SC + "/2", []),
               # StubHub opens one listing in a sheet; Turnrow opens the listing's order summary above the listings.
               ("m-listing-detail", "stubhub-phone-listing.mhtml", "#/show/" + SC + "/2", [".tr-ticket"])]
PHONE_VIEW = {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 1}

# Removes the elements that are not the page; returns what it removed.
CLEAN = r"""name => {
  const removed = [];
  // The Rakuten extension's host: a body-level <div style="all: initial"> with a shadow root.
  for (const d of [...document.body.children]) if (d.shadowRoot && /all:\s*initial/.test(d.getAttribute('style') || '')) {d.remove(); removed.push('rakuten');}
  // The fixed, window-covering layer that holds a text: a promotion or a dialog over the page.
  const layer = text => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) if (t.nodeValue.trim() === text) {
      let top = null;
      for (let n = t.parentElement; n && n !== document.body; n = n.parentElement) {
        const s = getComputedStyle(n), r = n.getBoundingClientRect();
        if ((s.position === 'fixed' || s.position === 'absolute') && r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9) top = n;
      }
      return top;
    }
    return null;
  };
  const drop = {'event-listings': "Don’t miss out!", 'event-section': "Don’t miss out!", 'price-alert-set': 'How many tickets?', 'sell-quantity': 'Enter your phone number'}[name];
  if (drop) {const l = layer(drop); if (l) {l.remove(); removed.push(drop);} else removed.push('NOT FOUND: ' + drop);}
  document.documentElement.style.overflow = ''; document.body.style.overflow = '';
  return removed;
}"""

# Blurs every third-party picture and the contributor's own data in the picture (after measuring); returns counts.
BLUR_PX, MIN_PX = 16, 24
BLUR = r"""([name, px, min]) => {
  const blur = 'blur(' + px + 'px)', out = {pictures: 0, backgrounds: 0, own: []};
  const big = r => r.width >= min && r.height >= min;
  const raster = u => !!u && !/^data:image\/svg/i.test(u) && !/\.svg([?#]|$)/i.test(u);
  // Raster pictures and videos.
  for (const el of document.querySelectorAll('img, video')) {
    const src = el.tagName === 'IMG' ? (el.currentSrc || el.src) : (el.poster || el.currentSrc || 'video');
    if (big(el.getBoundingClientRect()) && raster(src)) {el.style.filter = blur; out.pictures++;}
  }
  // Raster CSS background pictures: a blurred copy goes behind the element's content, and the element's own background
  // is removed, so that text drawn over the picture stays sharp.
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el), urls = [...s.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m => m[1]);
    if (!urls.some(raster) || !big(el.getBoundingClientRect())) continue;
    const copy = document.createElement('div');
    copy.style.cssText = 'position:absolute;inset:0;z-index:-1;pointer-events:none;clip-path:inset(0 round ' + s.borderRadius + ')';
    for (const k of ['backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat', 'backgroundOrigin', 'backgroundClip']) copy.style[k] = s[k];
    copy.style.filter = blur;
    if (s.position === 'static') el.style.position = 'relative';
    el.style.isolation = 'isolate'; el.style.backgroundImage = 'none';
    el.prepend(copy); out.backgrounds++;
  }
  const texts = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode());) texts.push(t);
  // "Viewed" badges: the listings the contributor opened.
  for (const t of texts.filter(t => /^\s*Viewed\s*$/.test(t.nodeValue))) {t.parentElement.style.filter = blur; out.own.push('viewed badge');}
  const shown = n => n.getBoundingClientRect().width > 0;
  if (['my-tickets', 'my-listings', 'sales', 'payments'].includes(name)) {
    // The account holder's contact row (name, phone, email): the row, as wide as the card, that holds the email.
    for (const t of texts.filter(t => /\S+@\S+/.test(t.nodeValue) && shown(t.parentElement))) {
      let n = t.parentElement; while (n.parentElement && n.getBoundingClientRect().width < 900) n = n.parentElement;
      n.style.filter = blur; out.own.push('contact row');
    }
    // The profile block above the side menu (initials and name): every part of the side rail above its first link.
    const first = texts.find(t => /^\s*Profile\s*$/.test(t.nodeValue) && shown(t.parentElement) && t.parentElement.getBoundingClientRect().x < 200);
    if (first) {
      let rail = first.parentElement; while (rail.parentElement && rail.getBoundingClientRect().height < 400) rail = rail.parentElement;
      const top = first.parentElement.getBoundingClientRect().y;
      for (const n of rail.querySelectorAll('*')) {const r = n.getBoundingClientRect(); if (r.width && r.bottom <= top && !n.querySelector('*')) {n.style.filter = blur; out.own.push('profile block');}}
    }
  }
  if (['sell-delivery', 'sell-details', 'sell-price'].includes(name)) {
    // The draft listing's own data: the summary column beside the event (quantity, delivery, section, row and seats,
    // splits, notes), found by its "No splits" line.
    for (const t of texts.filter(t => /No splits/.test(t.nodeValue) && shown(t.parentElement))) {
      let n = t.parentElement; while (n.parentElement && n.parentElement.getBoundingClientRect().width < 450) n = n.parentElement;
      n.style.filter = blur; out.own.push('listing summary');
    }
  }
  if (name === 'price-alerts-list') {
    // The account button at the right of the top bar, which shows the account holder's first name.
    for (const n of document.querySelectorAll('button')) {const r = n.getBoundingClientRect(); if (r.width && r.y < 70 && r.x > innerWidth * 0.75) {n.style.filter = blur; out.own.push('account button');}}
  }
  // The home page (explore-home, notices, whose panel opens over it, and the phone page m-explore-home) shows the
  // contributor's browsing and area.
  if (name === 'explore-home' || name === 'notices' || name === 'm-explore-home') {
    // "Recently viewed" and "Recommended for you": a heading with its row of cards (the smallest ancestor that also holds a picture).
    // notices and the phone page, saved in the contributor's area, also blur their "Popular events" titles.
    const rows = [/^\s*Recently viewed\s*$/i, /^\s*Recommended for you\s*$/i, ...(name === 'notices' || name === 'm-explore-home' ? [/^\s*Popular events\s*$/i] : [])];
    for (const heading of rows) {
      const rv = texts.find(t => heading.test(t.nodeValue));
      if (rv) {let n = rv.parentElement; while (n.parentElement && !n.querySelector('img')) n = n.parentElement; n.style.filter = blur; out.own.push(rv.nodeValue.trim().toLowerCase());}
    }
    // The contributor's area: the location button of the filter bar under "Popular events". The bar is found by its
    // "All dates" control, so this file never names the place; the whole bar is blurred.
    for (const t of texts.filter(t => /^\s*All dates\s*$/.test(t.nodeValue))) {
      let n = t.parentElement; while (n.parentElement && n.parentElement.getBoundingClientRect().height < 60) n = n.parentElement;
      n.style.filter = blur; out.own.push('location filter bar');
    }
  }
  return out;
}"""

EAGER = "() => Promise.all([...document.images].map(i => {i.loading = 'eager'; return i.decode().catch(() => {});}))"


async def turnrow_idle(page):
    await page.wait_for_function("() => { const a = document.querySelector('#app'); return a && a.getAttribute('aria-busy') === 'false' && Number(a.dataset.renders) > 0; }", timeout=60000)
    await page.wait_for_timeout(SETTLE)


async def act(page, step):
    # A step is a selector to click (click_and_settle), ("check", selector): tick every matching box, or
    # ("fill", selector, value, shown): type the value and wait until `shown` is on the page (the payout the page
    # previews after a price). Neither changes the address, so each waits for the page to be idle again.
    if isinstance(step, str):
        return await click_and_settle(page, step)
    kind, selector, *rest = step
    if kind == "check":
        for box in await page.query_selector_all(selector):
            await box.check()
    elif kind == "fill":
        await page.fill(selector, rest[0])
        await page.wait_for_selector(rest[1], timeout=60000)
    await page.wait_for_function("() => document.querySelector('#app').getAttribute('aria-busy') === 'false'", timeout=60000)
    await page.wait_for_timeout(SETTLE)


def said(step):
    return step if isinstance(step, str) else step[0] + " " + step[1] + ("=" + step[2] if step[0] == "fill" else "")


async def click_and_settle(page, selector):
    # A click either opens a dialog or moves to another address. In the second case the page is measured only once
    # it has rendered that address: right after the click it may still read as idle from the render before.
    before = await page.evaluate("() => Number(document.querySelector('#app').dataset.renders)")
    await page.click(selector)
    await page.wait_for_function("n => { const a = document.querySelector('#app'); return !!document.querySelector('dialog[open]') || (Number(a.dataset.renders) > n && a.getAttribute('aria-busy') === 'false' && a.dataset.rendered === location.hash); }", arg=before, timeout=60000)
    await page.wait_for_timeout(SETTLE)


async def measure_one(page):
    got = await page.evaluate(FACTS)
    seen = await page.evaluate("() => (document.title + ' ' + (document.body ? document.body.innerText : '')).slice(0, 2000)")
    if CHALLENGE.search(seen):
        return {"facts_version": 9, "url": got["url"], "measurement_error": "the page is a bot check or queue, not the page itself"}
    return got


async def main(side, out, shots, source, empty=None):
    phone = os.environ.get("PHONE") == "1"
    view = PHONE_VIEW if phone else VIEW
    pictures = shots != "-"
    if pictures:
        os.makedirs(shots, exist_ok=True)
        rel = os.path.relpath(shots, os.path.dirname(os.path.abspath(out)))
    got, log = {}, []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel="chrome", headless=True)
        ctx = await browser.new_context(**view)
        page = await ctx.new_page()
        only = set(filter(None, os.environ.get("ONLY", "").split(",")))
        pairs = [x for x in (PHONE_PAIRS if phone else PAIRS) if not only or x[0] in only]
        if side in ("app", "before"):
            await load(page, source, SETTLE)  # the access URL opens the session, as --first does
            await turnrow_idle(page)
            base = source.split("#")[0]
            if any(x[0] in EMPTY for x in pairs):
                if not empty:
                    sys.exit("the pairs " + ", ".join(sorted(EMPTY)) + " need EMPTY_ACCESS_URL")
                # A second browser context: the two Hosts share 127.0.0.1, and cookies ignore the port.
                ectx = await browser.new_context(**view)
                epage = await ectx.new_page()
                await load(epage, empty, SETTLE)
                await turnrow_idle(epage)
                ebase = empty.split("#")[0]
        main_page = page
        for name, mhtml, route, clicks, *old in pairs:
            page = epage if side != "ref" and name in EMPTY else main_page
            if side == "before" and old:
                route = old[0]
            note = ""
            try:
                if side == "ref":
                    url = "file://" + os.path.join(os.path.abspath(source), mhtml)
                    await load(page, url, SETTLE)
                    note = "removed " + ", ".join(await page.evaluate(CLEAN, name) or ["nothing"])
                    await page.wait_for_timeout(300)
                else:
                    url = (ebase if name in EMPTY else base) + route
                    await page.goto("about:blank")
                    await load(page, url, SETTLE)
                    await turnrow_idle(page)
                    for sel in clicks:
                        await act(page, sel)
                    note = "did " + " then ".join(map(said, clicks)) if clicks else "as loaded"
                facts = await measure_one(page)
                # A file:// page is named by its file name only (no local path in the published facts).
                if side == "ref":
                    facts["url"] = mhtml
                if "measurement_error" not in facts and pictures:
                    if side == "ref":
                        b = await page.evaluate(BLUR, [name, BLUR_PX, MIN_PX])
                        note += f"; blurred {b['pictures']} pictures, {b['backgrounds']} background pictures" + "".join(", " + x for x in b["own"])
                    else:
                        await page.evaluate(EAGER)
                        await page.wait_for_timeout(500)
                    await shoot(page, os.path.join(shots, shot_name(name)), facts)
                    facts["shot"] = os.path.join(rel, shot_name(name))
                got[name] = facts
                title = (await page.title()).strip()[:60]
                line = (summary(name, facts) if "measurement_error" not in facts else name + ": not measured: " + facts["measurement_error"]) + f'  title "{title}"  ({note})'
            except Exception as e:
                got[name] = {"facts_version": 9, "url": mhtml if side == "ref" else route, "measurement_error": f"{type(e).__name__} {e}"[:200]}
                line = f"{name}: not measured: {got[name]['measurement_error']}"
            print(line, flush=True)
            log.append(line)
        await browser.close()
    with open(out, "w") as fh:
        json.dump(got, fh, indent=1)


if __name__ == "__main__":
    if len(sys.argv) not in (5, 6) or sys.argv[1] not in ("ref", "app", "before"):
        sys.exit(__doc__)
    asyncio.run(main(*sys.argv[1:]))
