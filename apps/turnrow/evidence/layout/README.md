# Turnrow: layout comparison with StubHub and SeatGeek

Turnrow's pages are measured against the original pages in a real browser with `gui-layout-compare` (`skills/env/skills/gui-layout-compare/` on `main` at `a53babc`, unmodified). The skill compares the structure each browser laid out (top bar, side rail, columns, content column, cards, list rows, picture share) and scores each page pair from 0 to 1. The scores support layout review. They are a layout result, not App acceptance, and they add to the reference screenshots and ordered sequences of the GUI evidence index rather than replacing them.

**Result: pass, 0.67, complete.**
- **Pairs:** all 13 expected pairs are scored (`layout_compare.py --json`: `status: pass`, `complete: true`, `expected_pairs: 13`, `unscored_pages: []`).
- **Average:** **0.67** against the default pass mark of 0.50.
- **Below 0.50:** two pairs, `explore-category` and `notices`, each explained beside the pair below.

Open [report/index.html](report/index.html) from a checkout to see each pair side by side (GitHub shows HTML files as source). The page loads nothing from elsewhere.

**Before and after.** The package pushed before this round (`851a60d`) averages **0.60** against the same references in the same states ([before/layout-compare.txt](before/layout-compare.txt)). This round's GUI changed it in two steps, measured then on the first 12 pairs:
- **Pictures, Explore filters, order cards (`8c80492`), 0.62 (0.62 before):** Explore rose and search fell.
- **The Sell page and search top results (`f517578`), 0.70:** the three sell pairs rose from 0.31–0.44 to 0.65–0.72.

The `notices` pair was added last, on the committed package `0fa1c62`; Turnrow's Notices page is the same in `851a60d` and `0fa1c62` (0.37 both).

## Pairs and scores

The pair names are those of the GUI evidence's capture list. App pages are on the public Web Host, in the evaluation dataset at its clock (Thursday 3 December 2026, 09:00 Pacific), in Ines Varela's account. `SC` is `show-sable-coast-1212` (a concert at Wexley Pavilion) and `SJ` is `show-saltjacks-1219` (a game at Brannock Field).

| Pair | Reference page (signed out) and state | Turnrow page and state | `851a60d` | `8c80492` | **`0fa1c62`** |
| --- | --- | --- | ---: | ---: | ---: |
| explore-home | StubHub home, https://www.stubhub.com/, top of the page | `#/explore` | 0.68 | 0.82 | **0.81** |
| explore-category | StubHub Explore, https://www.stubhub.com/explore, category Concerts, location New York | `#/explore//concert`: Explore with the Concerts category | 0.40 | 0.47 | **0.46** |
| search-results | StubHub search, https://www.stubhub.com/search?q=knicks: 55 events | `#/explore/saltjacks`: the results for "saltjacks" | 0.79 | 0.56 | **0.55** |
| event-quantity | StubHub event page, https://www.stubhub.com/new-york-knicks-new-york-tickets-2-13-2027/event/161658870/, "How many tickets?" open | `#/show/SC` after clicking "2 tickets", the "How many tickets?" dialog open | 0.62 | 0.61 | **0.61** |
| event-listings | The same event, `?quantity=2`: the map and listing rows | `#/show/SC/2` | 0.67 | 0.66 | **0.67** |
| event-section | The same event, quantity 2, Section 119 picked on the map | `#/show/SC/2/104`, Section 104 picked | 0.72 | 0.72 | **0.72** |
| checkout-summary | StubHub checkout (checkout.stubhub.com; the session ID is withheld), reached by clicking the first listing: the order summary, nothing entered | `#/show/SC/2` after clicking the first (cheapest) listing: its order summary | 0.76 | 0.78 | **0.78** |
| price-breakdown | The same checkout with "Price Breakdown" open | The same page with "Price breakdown" open | 0.76 | 0.78 | **0.78** |
| sell-start | StubHub's "Sell your tickets" landing page, https://sell.stubhub.com/SellTickets | `#/sell`, the Sell page (`#/wallet` before `f517578`) | 0.43 | 0.43 | **0.72** |
| sell-event-search | The same page with its "Find Your Event" dialog and `knicks` typed | `#/sell/find/saltjacks`, the "Find your event" dialog with "saltjacks" (`#/wallet` before) | 0.44 | 0.44 | **0.72** |
| sell-events | The sell dialog's "New York Knicks Events" list, https://sell.stubhub.com/SellTickets/FindEvent/5662 | `#/sell/find`, the dialog listing the fan's upcoming events (`#/wallet` before) | 0.31 | 0.31 | **0.65** |
| price-alert-set | A SeatGeek event page, https://seatgeek.com/los-angeles-clippers-tickets/3-10-2027-inglewood-california-intuit-dome/nba/18495865, with its "Get notified if prices drop!" box | `#/show/SJ` after clicking "Set price alert", the alert form open | 0.85 | 0.86 | **0.86** |
| notices | StubHub home, https://www.stubhub.com/, with the Notifications panel open from the bell in its header (signed out: "Never miss a show") | `#/notices` | 0.37 | – | **0.37** |
| **Average** | | | 0.60 | 0.62 (12 pairs) | **0.67** |

**Where the columns come from.**
- The `851a60d` and `0fa1c62` columns are in this folder: `before/layout-compare.txt` and `layout-compare.txt`. Both were measured in one run on 2026-12-02, with the 13 references. On 2026-12-03 the capture script's wait after a click was fixed: it now waits until the page has rendered the new address (or opened its dialog), not just a fixed time. Measured again with it, Turnrow's facts are byte-identical, and `851a60d`'s `checkout-summary` is now measured with its order summary open, as the other pairs are (0.76; it had been measured before the summary appeared).
- The `8c80492` column comes from the measurement of that commit earlier on 2026-12-02, over the first 12 pairs. Its facts were replaced, so it is not in this folder.
- **Measuring the saved pages again moves some facts slightly.** Six of the 12 earlier references gave slightly different facts: picture shares within 1.1 points, and content widths within 8 px. That is render variance of the saved pages in the same Chrome. Their scores moved by 0.008 at most. Turnrow's facts for the 12 pairs were byte-identical to the earlier measurement.

**Clicking a listing goes straight to checkout.** StubHub has no separate listing page: clicking a listing opens the checkout with a price lock. So the capture list's `listing-detail` pair and its `checkout-summary` pair are one pair here, and `price-breakdown` is the same page with its dialog open.

**Coverage, and averages when pairs share a page.**
- **Reference pages:** the 13 pairs measure 8 distinct pages: the home page (2 states: as loaded, the Notifications panel open), Explore, search, the event page (3 states), the checkout (2 states), the sell landing page (2 states), the sell events list, and the SeatGeek event page.
- **Turnrow pages:** they measure 7 distinct pages: Explore, Explore with Concerts, search, the Sable Coast event page (5 states: quantity, listings, a section, the order summary, the price breakdown), the Sell page (3 states: as loaded, the dialog searching "saltjacks", the dialog listing all events), the Saltjacks event page and Notices.
- **Averages:** 0.67 over the 13 pairs; 0.66 averaging each reference page's pairs first; 0.64 averaging each Turnrow page's pairs first. For `851a60d` they are 0.60, 0.59 and 0.60.

## Where the pages differ

These are the worst rows of each structure table in [layout-compare.txt](layout-compare.txt). Turnrow keeps its own brand bar and tab row on every page: a 113 px top bar against StubHub's 28 to 168 px. Its seller pages (My tickets, My listings, Sales, Payments, Purchases, Claims, Price alerts and Notices) need those tabs.

| Pair | Score | Worst rows (Turnrow / reference, agreement) | Explanation |
| --- | ---: | --- | --- |
| notices | 0.37 | cards none / 5 × 242, 0%; picture share none / 25%, 0%; cells per row 3 / none, 0%; list row height 110 / 354, 31%; content starts at 110 / 73, 66% | StubHub's signed-out Notifications is a small dropdown panel over its home page, with one message ("Never miss a show"). The skill measures the page under it: the home page's row of picture cards. Turnrow's Notices is a page of its own, a list of notice rows with links to the records, as the plan's Notices page asks; no other page shows a fan's notices. The list rows agree in width (1182 / 1200, 98%). |
| explore-category | 0.46 | list rows 1150 × 284 / none, 0%; top bar 113 / 28, 25%; picture share 16% / 37%, 42%; content width 653 / 1123, 58%; cards across 3 / 5, 60% | StubHub's Explore shows a full grid of New York concerts. At the dataset's clock Turnrow has three upcoming concerts, in two cities: three cards, the same width (224 / 230 px, 97%), under the same category chips. With the city filter set as well (`#/explore//concert/Port%20Ellery`) there are two cards, too few for the skill to see a card grid. So the pair uses the category alone, and the gap is the dataset's, not the layout's. The month headings and the folded past-events list count as Turnrow's list rows. |
| search-results | 0.55 | cards none / 3 × 395, 0%; top bar 113 / 28, 25%; cells per row 4 / 5, 80% | Turnrow's search shows the teams, artists and venues of the events found ("In these results", 3 across) above the event rows, as StubHub shows performers. The cards are 76 px tall, under the skill's 80 px minimum for a card, so they count as no card grid. The event rows agree with StubHub's at 96–98% for width and height. Before this round Turnrow's search was a card grid, which matched the performer cards rather than the rows (0.79). |
| event-quantity | 0.61 | top bar 113 / none, 0%; content starts at 105 / 570, 18%; picture share 8% / 19%, 41% | StubHub's event page has no separate bar: the event row is its header. The saved page's seat map did not render from the file (the map is drawn live), so the page's text starts in the listing column. Turnrow's seat map is a canvas, which counts toward the picture share; StubHub's listing pictures are bigger. |
| sell-events | 0.65 | picture share 10% / 44%, 23%; list row width 1184 / 552, 47%; card height 145 / 236, 61% | Both show the sell page with an event list over it. StubHub's hero picture covers more of the page, and its event list sits in a narrower dialog than Turnrow's page list of the same events, which the skill takes as the larger list. |
| event-listings, event-section | 0.67, 0.72 | picture share 8–12% / 53%, 14–23%; cells per row 2 / 3–4; top bar 113 / none | StubHub's empty map area counts as a picture in the saved page, and StubHub's listing pictures are 150 × 100 px against Turnrow's 96 × 64 px seat views. |
| sell-start, sell-event-search | 0.72 | picture share 10% / 44%, 23%; list row height 94 / 385, 24%; card height 145 / 236, 61%; top bar 113 / 74, 65% | The same Sell page on both sides: a hero, three cards and an event list. StubHub's hero picture is larger, and its largest list is its 385 px page sections; Turnrow's is its 94 px event rows. |
| checkout-summary, price-breakdown | 0.78 | list row height 121 / 40, 33%; cells per row 2 / 1, 50%; picture share 11% / 21%, 51% | StubHub's checkout is its own page with a large seat picture. Turnrow's order summary opens above the listings of the event page, with the view from the seats 210 px tall. So Turnrow's largest list is still the listing rows. |
| explore-home, price-alert-set | 0.81, 0.86 | cells per row 6 / 3 (explore-home); cells per row 2 / 7 (price-alert-set) | Close. |

**"More alike another reference page."** The comparison flags several pairs whose candidate resembles another reference more than its own. The four StubHub event and checkout references and the SeatGeek event page share one structure: a two-column event page with listing rows. The search page and the sell lists are lists of dated event rows. The pictures in the report show that every pair has the same page in the same state.

## How the references were taken

On 2026-12-02 between 07:14 and 07:24 UTC, the contributor saved 12 reference pages in their own Chrome as "Webpage, Single File" (MHTML), signed out of StubHub and SeatGeek. At 19:33 UTC they saved the 13th, StubHub's home page with the Notifications panel open. The window was 1360 px wide. SeatGeek's event page was saved after passing SeatGeek's robot check by hand.

- **Not published:** the MHTML files stay on the contributor's machine, outside the repository. They hold whole pages.
- **Facts only:** `reference.json` names each file by its file name only.
- **Re-rendering:** the skill measures each file at 1360×900, the viewport of the GUI evidence. No page shows a bot check.

**What the capture script removes or blurs** ([capture/measure.py](capture/measure.py)). Before measuring, it removes what is not the page:
- **The Rakuten shopping extension** of the contributor's browser. It appends a `<div style="all: initial">` with a shadow root to every StubHub page, and on the home page it adds a 1,382 px block.
- **StubHub's "Don't miss out!" promotion,** open over `event-listings` and `event-section` when they were saved.
- **SeatGeek's "How many tickets?" dialog,** which the event page opens on arrival. Removing it uncovers the page and its "Get notified if prices drop!" box, as the capture intended.

After measuring, and only in the picture, it blurs with one treatment everywhere: a CSS blur of 16 px (`BLUR_PX`).
- **Every third-party picture, on every reference page:**
  - each raster `<img>` or `<video>` at least 24 px on both sides (`MIN_PX`), and each raster CSS background picture of that size;
  - this covers the performer, team and event photos, the seat-view and venue photos, SeatGeek's listing photos and StubHub's illustrations;
  - a background picture is blurred through a copy behind the element's content, so that text over it stays sharp.
- **The contributor's own data:**
  - the home page's "Recently viewed" event (browsing history) and "Recommended for you" row, on both home-page pairs (`explore-home`, `notices`);
  - its filter bar with the location button, on both home-page pairs;
  - the "Popular events" titles on `notices`;
  - the "Viewed" badges StubHub puts on listings the contributor opened (`event-quantity`, `event-listings`).

The `notices` picture was taken again on 2026-12-03 to blur its "Popular events" titles. It comes from a later render of the same saved file, in which the page sits 7 px further right; its facts and score are those measured on 2026-12-02.

What stays readable: SVG logos and icons, the pages' interface text, and the names of teams, events and venues as they appear in the listings. The measuring log gives each page's count, from 2 pictures on the checkout to 41 on the event page (33 on `notices`). Every reference picture was checked whole and in zoomed crops.

The blurring changes the pictures, not the facts: `reference.json`, `layout-compare.txt` and `before/layout-compare.txt` are byte-identical with and without it. Turnrow's own pictures are original artwork and are not blurred.

**Three limits of the saved pages.**
- **The seat map:** StubHub's event pages draw their map live, so it does not render from the file (the map area is empty in the pictures).
- **The search page's performer cards:** StubHub's search page renders its performer cards out of place from the saved file: empty boxes sit above them, and the pictures are offset from their text. The measured cards are 3 × 395 px, as the live page lays them out.
- **The price-alert box is measured just below the fold.** SeatGeek's "Get notified if prices drop!" box is in the saved page, visible and counted in the facts. At 1360×900 it sits just below the window (at about 927 px), because it was pinned to the bottom of the contributor's shorter window. The picture shows the first window only, as the page does not scroll, so the box is not in it. A taller save was not possible on the contributor's display.

## N/A pairs

These rows of the GUI evidence index have no original page to measure, so they are left out of both measurement lists.

| Capture-list row | Status | Reason |
| --- | --- | --- |
| sell-quantity, sell-details, sell-price | N/A | StubHub asks for a seller login (`sell.stubhub.com/secure/Pipeline/Sell/Authenticate/Login`) as soon as an event is chosen in the sell flow, and the contributor has no StubHub selling account. |
| my-tickets, my-listings, sales, payments, claims | N/A | StubHub's signed-in pages. The contributor has no StubHub selling account, and the captures were taken signed out. |
| price-alerts-list | N/A | SeatGeek's signed-in tracking list. SeatGeek was used signed out. |
| event-changed | N/A | StubHub's search and Explore don't surface postponed or rescheduled events; a search for "postponed" on 2026-12-02 found no event. Turnrow's event-change states are shown in the GUI evidence sequences (W7). |
| m-explore-home, m-event-listings (390×844) | N/A | StubHub answers a scripted Chrome with HTTP 403 (checked on 2026-12-02), so the phone pages could not be taken by script. The saved desktop pages, rendered at 390×844 in Chrome, reflow only partly: the header and navigation keep their desktop form and spill to 636 and 768 px wide. That is the desktop page squeezed, not StubHub's phone layout. |

## How the measurement was run

- **Skill:** `skills/env/skills/gui-layout-compare/scripts/` at `a53babc` (`layout_facts.py`'s `FACTS`, `load`, `shoot` and `shot_name`; `layout_compare.py`; `layout_report.py`), unmodified, with facts version 9.
- **Browser:** Google Chrome 158.0.8127.107, headless, through Playwright 1.56.0 for Python (`channel="chrome"`). Viewport 1360×900, device scale factor 1, settle time 1500 ms after the skill's `load`. Lazy pictures are made eager before Turnrow's pictures are taken.
- **App:** Turnrow's GUI at the committed package `0fa1c62`, on the Web Host (`runtime/web/server.cjs`, `main` `a53babc`). Re-checked on the final package; see the evidence index. The Host was started with `node apps/turnrow/examples/web.cjs --port 4556 --run layout-after`: a synthetic run of the evaluation dataset in Ines Varela's account, at the dataset clock.
- **Before:** the pushed package `851a60d` (`git archive 851a60d apps/turnrow`), started the same way on the same runtime (`PALE_RUNTIME_ROOT`, port 4557, run `layout-before`), in the same states. It had no Sell page, so its sell pairs are measured on My tickets (`#/wallet`), where its fans started selling.
- **Pictures:**
  - saved by the skill as JPEG at quality 70, then optimised losslessly with `jpegtran` ([capture/slim.sh](capture/slim.sh));
  - then stored once: the report keeps its own copy of every picture, so [capture/finish.py](capture/finish.py) points each facts file's `shot` at that copy in `report/shots/` and removes the capture folders (`shots-ref/`, `shots-app/`). Only `shot` changes; the measured facts and the scores stay as they are.

From the repository root (`MHTML_DIR` is the folder of saved pages; `ACCESS` is the link the Host prints):

```sh
python3 apps/turnrow/evidence/layout/capture/measure.py ref apps/turnrow/evidence/layout/reference.json apps/turnrow/evidence/layout/shots-ref "$MHTML_DIR"
python3 apps/turnrow/evidence/layout/capture/measure.py app apps/turnrow/evidence/layout/candidate.json apps/turnrow/evidence/layout/shots-app "$ACCESS"
python3 apps/turnrow/evidence/layout/capture/measure.py before apps/turnrow/evidence/layout/before/candidate.json - "$ACCESS_OF_851a60d"
sh apps/turnrow/evidence/layout/capture/slim.sh apps/turnrow/evidence/layout/shots-ref/*.jpg apps/turnrow/evidence/layout/shots-app/*.jpg
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/turnrow/evidence/layout/reference.json apps/turnrow/evidence/layout/candidate.json --title "Turnrow and StubHub / SeatGeek" > apps/turnrow/evidence/layout/layout-compare.txt
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/turnrow/evidence/layout/reference.json apps/turnrow/evidence/layout/before/candidate.json --title "Turnrow and StubHub / SeatGeek (before: package 851a60d)" --no-report > apps/turnrow/evidence/layout/before/layout-compare.txt
python3 apps/turnrow/evidence/layout/capture/finish.py apps/turnrow/evidence/layout
```

**Reproducing the result.**
- Running the two `layout_compare.py` commands again on the committed facts files, with `--no-report`, reproduces `layout-compare.txt` and `before/layout-compare.txt` byte for byte. This was checked in a fresh clone of the branch. The text does not depend on the pictures; a run that should also write a report page needs `--report` with another folder, because the pictures now live in `report/`.
- Every `shot` path in `reference.json` and `candidate.json` resolves inside this folder, in `report/shots/`.
- `report/index.html` shows all 26 pictures and loads nothing from elsewhere.
- The before facts were measured without pictures.
- **Size:** the folder is 3.5 MB in 36 files, with the blurred reference pictures. Before this step it was 6.7 MB in 57 files (each picture was kept twice), and before the lossless optimisation it was 7.3 MB.

## Files

| File | What it is |
| --- | --- |
| `reference.json` | The facts of the 13 reference pages; each `shot` is the picture in `report/shots/` |
| `candidate.json` | The facts of Turnrow's 13 pages; each `shot` is the picture in `report/shots/` |
| `layout-compare.txt` | The scores and structure tables |
| `report/index.html`, `report/shots/` | The side-by-side report page and the 26 pictures |
| `before/candidate.json`, `before/layout-compare.txt` | The pushed package `851a60d`, measured the same way |
| `capture/measure.py` | Reaches each state, removes what is not the page, measures with the skill's own functions, and then blurs third-party pictures and the contributor's data in the pictures |
| `capture/slim.sh` | The lossless picture optimisation |
| `capture/finish.py` | Stores each picture once (points `shot` at the report's copy, removes the capture folders) |
