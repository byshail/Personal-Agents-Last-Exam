# Kinodex layout comparison (gui-layout-compare)

The `gui-layout-compare` skill (`skills/env/skills/gui-layout-compare/`) measured Kinodex's pages and the matching pages of the products the approved proposal names. The products are IMDb (titles, credits, people, parents guide, episodes, the contribution form), JustWatch (where to watch) and Letterboxd (watchlist, logging, reviews, lists, activity). Each pair is scored from 0 to 1 by the structure the browser laid out. Scores support layout review; they are not App acceptance.

Open `report/index.html` from a checkout to see each pair side by side with its score and structure table. GitHub shows HTML files as source.

## Result

**Complete: all 21 expected pairs are measured and scored** (`complete: true`). The averages and the skill's status are in the table below. Four more Kinodex pages have no original page to compare against. They are N/A, each with its reason below, and are left out of both measurement lists. The Account page is shown beside JustWatch's account settings, which are a panel rather than a page, and is not scored (see "Shown, not scored").

| | Average over the 21 pairs | Average over the 20 Kinodex pages (the title page counted once) | Average over the 20 original pages (Letterboxd's New list page counted once) | Status (`layout_compare.py --json`) |
| --- | ---: | ---: | ---: | --- |
| Before: the pushed package `7808750` | 0.401 | 0.386 | 0.401 | `fail`, `complete: true`, 21 of 21 pairs scored |
| After: this package | 0.539 | 0.529 | 0.548 | `pass`, `complete: true`, 21 of 21 pairs scored |

Pass mark 0.50, ceiling 0.97, the skill's defaults. The skill computes its status over the pairs.

**Coverage:**
- **Original pages:** 20 distinct pages: 10 IMDb, 3 JustWatch and 7 Letterboxd. The `list-new` and `list-edit` pairs both measure Kinodex's list forms against Letterboxd's New list form, saved once. Counting that page once, at the mean of its two scores (0.245 and 0.460), the average over the 20 original pages is 0.548.
- **Kinodex routes:** 20. The `title` and `title-offers` pairs both measure Kinodex's title page, `#/title/tt-lantern-hill`, against IMDb's and JustWatch's title pages. Counting that page once, at the mean of its two scores (0.557 and 0.903), the average over the 20 Kinodex pages is 0.529.

Six pairs score below 0.50, `corrections` at 0.00. The note beside each in the table says why, from the facts that differ most in its structure table.

## Pairs

Original pages are named by their URL. Kinodex pages are named by their route on the Web Host. They were measured in Dana Marsh's account on the evaluation dataset at its clock (Tuesday Dec 1, 2026, 09:00 −08:00), except where a state says otherwise. Scores are given to two decimals, as `layout-compare.txt` prints them.

| Pair | Kinodex route and state | Original page and state | Before | After | Note |
| --- | --- | --- | ---: | ---: | --- |
| `browse` | `#/titles`: all 184 titles, A to Z, the first 25, no filter | IMDb advanced title search, movies and TV series, A to Z, `https://www.imdb.com/search/title/?title_type=feature,tv_series&sort=alpha,asc`, signed in | 0.44 | 0.78 | Kinodex sets its filters in a "Search filters" column at the left, as IMDb does: 2 columns on both sides, the widest 958 px against 848 px (89 %). IMDb's results carry a plot summary across each row, so its text runs 1,113 px wide; Kinodex's rows hold the title, year, certificate, type and genres beside the poster, and its text runs 510 px (Kinodex's title search returns no synopsis). The rows agree on cells (4 each) and on width (88 %); IMDb's, with the plot, are taller (169 px against 109 px). |
| `search` | `#/titles/night`: the 16 titles that match "night" (4 by name, 12 by synopsis) | IMDb search for "night" in titles, `https://www.imdb.com/find/?q=night&s=tt`, signed in | 0.49 | 0.75 | Both pages set the results beside a second column: Kinodex's filters at the left, IMDb's "More results" at the right (2 columns each; the widest 958 px against 856 px, 89 %). Kinodex's text therefore starts at its filters (81 px against 145 px). IMDb's result rows also hold the cast (5 cells against 3). Both sides search for the same word. |
| `title` | `#/title/tt-lantern-hill`: Lantern Hill (2025) | IMDb title page, `https://www.imdb.com/title/tt0111161/`, signed in | 0.54 | 0.56 | Two columns on both sides, with the same column and content widths (96–97 %). IMDb opens with a photo and video band, and its pictures cover 36 % of the page against Kinodex's 10 %. |
| `title-offers` | the same page as `title` | JustWatch title page, US, `https://www.justwatch.com/us/movie/the-shawshank-redemption`, signed out | 0.88 | 0.90 | Offers in a main column beside an "about" column on both sides, with 5 cells to an offer row. |
| `credits` | `#/title/tt-lantern-hill/credits`: the full cast and crew | IMDb full credits, `https://www.imdb.com/title/tt0111161/fullcredits/`, signed in | 0.36 | 0.61 | Kinodex's title sub-pages have IMDb's frame. A dark band under the header holds Back, the poster, the title, the page's name and the title's other pages, and the skill counts it with the header as the top bar (297 px against 270 px, 91 %). The page sits in an 820 px main column beside a side column about the title (2 columns on both sides, 96 %), and the credit rows agree (98 % on width, 84 % on height). IMDb's side column is a stack of 412 px sections ("More to explore" and editorial lists), which the skill counts as a card grid one across, and their pictures are most of IMDb's 7 % picture share. Kinodex's side column holds two cards, the title's About and its parents guide at a glance; with fewer than three, the skill finds no card grid. Kinodex's band poster is under 100 px wide, so it is not counted as a picture. |
| `person` | `#/person/pp-0019`: Eun-ji Blackwood | IMDb name page of one of the film's actors, `https://www.imdb.com/name/nm0000209/`, signed in | 0.53 | 0.54 | IMDb's name page opens with a photo and a video (27 % pictures) and has a side column. Kinodex's person page has known-for cards (96 % on card height) and the credits list, in one column. |
| `guide` | `#/title/tt-lantern-hill/guide`: version 1 of the parents guide | IMDb parents guide, `https://www.imdb.com/title/tt0111161/parentalguide/`, signed in | 0.36 | 0.66 | The same frame as `credits`. The text starts and runs as on IMDb (98 % and 99 %), and the category rows agree (93 % on width and height, 1 cell each). The card and picture facts differ as on `credits`; Kinodex's side column holds the title's About and its release dates by region. |
| `episodes` | `#/title/tt-harbor-lights/episodes/1`: Harbor Lights, season 1, 6 episodes, none watched | IMDb episode list of a series, season 1, `https://www.imdb.com/title/tt0903747/episodes/?season=1`, signed in | 0.26 | 0.52 | The same frame as `credits`. Each IMDb episode row holds a still, the title, the air date, the plot, the rating and "Watch options": 6 cells, 243 px tall. Kinodex keeps a synopsis hidden until the viewer has watched the episode (its spoiler-safe setting, on by default), and its rows hold the still, the title with the date, and a Log button: 2 cells, 119 px tall. IMDb also puts two top-rated episodes above the list, so its text starts at 160 px against Kinodex's 81 px. |
| `watch` | `#/watch/night/~mine:0,wl:0`: the 16 titles that match "night", with the "My services" and "My watchlist" filters off | JustWatch search for "night", US, `https://www.justwatch.com/us/search?q=night`, signed in (a new free account): All, no filter, 478 titles | 0.57 | 0.59 | Both sides search for "night", and the rows run as wide (1,230 px against 1,232 px, 100 %). JustWatch keeps a 160 px search header under its navigation (the results heading, All / Movies / TV Shows, the title count and Filters), which the skill counts with the navigation as a 216 px top bar; Kinodex's heading, search field and filter chips scroll with the page under its 101 px top bar. JustWatch's posters are about 200 px wide (14 % of the page) against Kinodex's about 110 px (4 %). JustWatch shows each offer as a service tile under Stream, Rent and Buy bars, up to 16 to a row; Kinodex groups them (6 cells) and adds a "Notify me" box under a title that is not on Dana's services, so its rows are taller (370 px against 298 px). The pushed package reads no filters from the address and opens with "My services" and "My watchlist" on, so its 0.57 measures a filtered list. |
| `alerts` | `#/alerts`: Dana's two alert rules at May 1, 2025 (one triggered, one active), in a run of the same dataset at that clock | JustWatch's Watchlist, the titles it notifies about, `https://www.justwatch.com/us/lists/my-lists`, signed in (a new free account): 2 titles added for the capture | 0.57 | 0.59 | JustWatch notifies about the titles on its Watchlist, so its Watchlist stands for Kinodex's Alerts page. Both pages have a top bar (93 %), and their text starts at about the same place (68 %). JustWatch shows its 2 titles as 2 cards side by side; Kinodex lists its 2 rules in groups, one card to a row, and its posters are too small for the skill to count as pictures. The skill finds no list rows and no card grid on either page, so those facts are not compared. |
| `watchlist` | `#/watchlist`: 14 titles, Dana's order | Letterboxd watchlist, `https://letterboxd.com/<member>/watchlist/`, signed in: 8 films added for the capture | 0.41 | 0.56 | Kinodex sets its Letterboxd pages in a centred column about 950 px wide, and the watchlist 5 posters to a row, as Letterboxd does. Kinodex's grid is taller (14 titles against 8), so its side column is measured as a column. |
| `log` | `#/log/tt-lantern-hill`: the Log a watch form, nothing typed | Letterboxd film page with the "I watched…" dialog open, `https://letterboxd.com/film/the-shawshank-redemption/`, signed in | 0.51 | 0.59 | Letterboxd's log is a dialog over the film page, whose columns, cast list and reviews are measured behind it. Kinodex's log is a page of its own, with the same fields in the same order. |
| `reviews` | `#/reviews`: all reviews, newest first | Letterboxd popular reviews this week, `https://letterboxd.com/reviews/popular/this/week/`, signed out | 0.51 | 0.59 | A list of reviews in a centred column on both sides, with the text starting at the same place (100 %). Letterboxd sets a "Popular reviewers" column beside it. |
| `lists` | `#/lists`: Dana's 6 lists | Letterboxd lists of one member (Letterboxd's own account), `https://letterboxd.com/official/lists/`, signed out | 0.43 | 0.49 | **Below 0.50.** Letterboxd sets its lists in a 670 px column beside a "List tags" column (2 columns). It leads each list row with a strip of five posters about 250 px wide, so most of its text starts at 471 px, after the strip; a row has 4 cells. Kinodex has no side column: its list rows run the whole 950 px column, with a stack of posters about 150 px wide and the text beside it, 2 cells to a row. |
| `list` | `#/list/ls-02`: "Family night with Mira", 6 titles | Letterboxd list page, `https://letterboxd.com/official/list/letterboxds-top-500-films/`, signed out | 0.23 | 0.56 | Kinodex's list page now has Letterboxd's frame: a main column beside a side column, with the same content start and width (98–100 %). Letterboxd opens the list under a backdrop across the page and shows its films as a poster grid (55 % pictures); Kinodex's 6 posters cover 13 %. |
| `edit` | `#/title/tt-lantern-hill/edit`: what to correct, nothing chosen | IMDb "Updating Information" for the film, `https://contribute.imdb.com/updates/edit?edit=legacy/title/tt0111161/`, signed in: nothing selected | 0.16 | 0.73 | Kinodex lays this page out as IMDb does: a centred form, one row per part of the title, each with its own control. |
| `edit-runtime` | `#/title/tt-lantern-hill/edit/runtime`: "Runtime of a version" chosen, its form open below the list of parts (Theatrical · 104 min), nothing typed | IMDb's Running Times form for the film, `https://contribute.imdb.com/updates/edit` (reached from the `edit` page with Running Times set to "Correct / Delete" and "Continue »"), signed in: "Keep: 142 minutes", nothing typed | 0.15 | 0.34 | **Below 0.50.** The form sits where IMDb's does: its text starts at the same place (100 %) and runs as wide (98 %). Kinodex keeps the list of the title's parts above the open form, and its 5 rows are the row facts. IMDb's form page shows the Running Times section alone, with no list. The skill finds no top bar on IMDb's contributor pages (as on `edit`), so Kinodex's top bar counts as a difference. |
| `corrections` | `#/corrections`: empty (a run of the same dataset at Jan 1, 2025, before any correction) | IMDb's contribution history, "Update History", `https://contribute.imdb.com/updates/history/`, signed in: "No previous updates found" | 0.00 | 0.00 | **Below 0.50: no fact is on both pages.** Both pages are empty, and both set their text in a centred column (Kinodex's starts at 200 px, IMDb's at 195 px). The skill finds no top bar on IMDb's contributor pages (as on `edit`), so Kinodex's 101 px top bar counts as a difference. The skill places a content column only when the main area has at least 12 pieces of text. IMDb's page has 6 pieces of its own: the heading, the link line (in two pieces), the form's heading and label, and the empty message. The skill counts 19 there, because with no top bar found, the header's 6 pieces count as main area, and IMDb's 7 footer links are not marked as a footer. Kinodex's empty page has 7 pieces below its top bar: the heading, one line of help, the two group headings and their empty messages. IMDb's history also has a "Load Previous Update" form that opens one update by its reference number; Kinodex lists every correction on this page and shows no reference numbers, so it has no such form. The pushed package's empty page scores 0.00 for the same reasons. |
| `list-new` | `#/list/new`: the new-list form, empty | Letterboxd's New list form, `https://letterboxd.com/list/new/`, signed in: empty | 0.49 | 0.24 | **Below 0.50, and lower than before.** Both forms are empty. The skill places a content column only when the main area has at least 12 pieces of text. Letterboxd's form has more labels and help text, while Kinodex's empty form has fewer than 12, so only the top bar is compared, as on `notices`. The pushed package's form ran across the whole page and had enough text for a content column (starting at 64 px against Letterboxd's 205 px). |
| `list-edit` | `#/list/ls-02/edit`: "Edit list" for "Family night with Mira" (Friends, its description, 6 titles), nothing changed | The same Letterboxd page as `list-new`, empty | 0.30 | 0.46 | **Below 0.50.** The states differ: Letterboxd's form is empty, while Kinodex's edit form holds the list's 6 titles, and those 6 rows (5 cells each) have nothing to match on Letterboxd's side. The two forms line up: the text starts at the same place (100 %) and runs as wide (96 %). |
| `notices` | `#/notices`: empty (a run of the same dataset at Jan 1, 2025, before any notice) | Letterboxd Activity → Incoming, `https://letterboxd.com/activity/incoming/`, signed in: empty (a new account) | 0.24 | 0.24 | **Below 0.50.** Both pages are empty. The skill places a content column only when the main area has at least 12 pieces of text. Letterboxd's profile bar under the top bar gives it that; Kinodex's empty page has 4 pieces of text below its top bar, by the skill's own count (the heading, one help line, and the empty box's title and line), so only the top bar is compared. Kinodex's populated notices page is not compared, because the account's incoming activity is empty. |

### The "more alike" lines

`layout_compare.py` adds "more alike the reference page X: check that this pair shows the same page" when Kinodex's page scores higher against another pair's original. Fourteen pairs carry the line. Each pair was checked: it shows the same kind of page as its original, in the states the table above gives. The lines come from originals that share a frame or a shape:

| Pair | More alike | Why the pair stands |
| --- | --- | --- |
| `title` | `title-offers` (0.90) | The same Kinodex page is measured in both pairs, and it is laid out closer to JustWatch's title page. |
| `person` | `title` (0.56) | IMDb's name and title pages share a frame: the photo and video band and the side column. |
| `browse`, `search` | `search` (0.79), `browse` (0.76) | IMDb's title search and its find page are both lists of results beside a second column; Kinodex's browse and search are one view. |
| `credits`, `guide`, `episodes` | `browse` (0.77 each) | IMDb's title search is a list of rows in a main column beside a second column, the shape Kinodex's sub-pages have. IMDb's sub-pages add a stack of editorial sections in their side column, which the skill counts as cards; Kinodex's side column holds the title's own facts in two cards. |
| `lists`, `list-edit` | `edit` (0.58, 0.64) | IMDb's edit form is one centred column of single-cell rows. |
| `edit-runtime` | `edit` (0.73) | Kinodex's runtime form keeps the list of parts that its `edit` page shows; IMDb's form page shows the one section alone. |
| `watchlist`, `list` | `log` (0.62, 0.57) | Letterboxd's pages share one frame: the 72 px top bar and a 670 px main column beside a side column. |
| `reviews` | `lists` (0.62) | Letterboxd's reviews and lists pages share that frame too. |
| `corrections` | `notices` (0.24) | Letterboxd's empty Incoming page has a top bar, as every Kinodex page has; the skill finds none on IMDb's history. Both pages of the pair are the history of what one member sent in, empty. |

### Shown, not scored

| Kinodex page | Original page | Why it is not scored | Pictures |
| --- | --- | --- | --- |
| Account `#/account` (the region and the services Dana pays for) | JustWatch's account settings, `https://www.justwatch.com/us/lists/my-lists` with the settings panel open, signed in (a new free account) | JustWatch's settings are a panel over My Lists, not a page of their own, so the layout skill would measure My Lists underneath. The two pages are shown side by side instead; the panel's greeting, e-mail and current settings are blurred. | [JustWatch](pictures/account-original.jpg), [Kinodex](pictures/account-kinodex.jpg) |

### N/A, with reasons and a proposed alternative

These pairs are left out of both measurement lists. Each is also listed in the GUI evidence index with its reason. Every other Kinodex address shows a paired or N/A page in another state: a filter, a page of results, a season or the viewer whose synopses stay hidden, a log for one episode, a correction form for another part of a title, or an earlier version of a parents guide.

| Kinodex page | Original page | Why there is no original screenshot | Proposed alternative, for the reviewer to agree |
| --- | --- | --- | --- |
| Diary `#/diary` | Letterboxd diary, `https://letterboxd.com/<member>/films/diary/` | Logging films to capture the diary would publish them on the contributor's public Letterboxd profile; the contributor decided not to. | Measure the diary of a public Letterboxd account signed out, with every name and picture blurred, if the reviewer accepts another member's public page. |
| Diary entry `#/entry/<id>` | The member's page for one logged film | Same reason as the diary. | As for the diary. |
| Diary entry edit `#/entry/<id>/edit` | Letterboxd "Edit diary entry" dialog | Same reason: it opens on an existing diary entry. Letterboxd's log dialog, which has the same fields, is measured as the `log` pair. | The `log` pair stands for both. |
| Watchlist order `#/watchlist/edit` | None: Letterboxd has no page that reorders a watchlist | Letterboxd's watchlist has no manual order. The saved watchlist page's sort menu has only sorts: Film Name, Film Popularity, Shuffle, Newest or Earliest First, Highest or Lowest First, Longest or Shortest First, and films related to ones you liked. Its side panel offers Make this list private, Import, Export and Clear watchlist. Kinodex's page moves titles up or down and saves the order once. | None on Letterboxd, whose watchlist has only sorts. The order is covered by the `watchlist` pair and by the browser test's W3 screenshots in the GUI evidence: `w3-01` (the poster grid in watchlist order), `w3-02` ("Edit order", then "Top" on two titles, nothing saved yet) and `w3-03` ("Save order": one save, watchlist version 2). |

## How it was measured

- **Skill scripts:** `layout_facts.py` (its `FACTS`, `CHALLENGE`, `load`, `shoot`, `shot_name`, `summary`) and `layout_compare.py`, from this repository, unmodified. `capture/skill.py` imports them from `skills/env/skills/gui-layout-compare/scripts/`. Facts version 9.
- **Browser:** installed Google Chrome 158.0.8127.107 through Playwright 1.56.0 for Python (Python 3.13), headless, `channel="chrome"`.
- **Viewport and settle time:** 1360×900, the GUI evidence's desktop viewport, at device scale 1. Settle time 1,200 ms, the skill's default.
- **References** (`capture/references.py`): every original page is measured from a page saved by hand in the contributor's Brave browser (Chromium) as "Webpage, Single File", because IMDb, JustWatch and Letterboxd refuse scripted access. Brave's ad blocking may have removed some ad slots before a page was saved; the script removes the ads that remain (below). On 2026-12-02, IMDb and JustWatch answered HTTP 403 and Letterboxd showed a Cloudflare check. A saved page is laid out again at 1360×900 when it is measured. For each page, the script:
  - loads the saved page;
  - scrolls through the first 2,400 px and back;
  - checks that the page is not a bot check or refusal, including one drawn over the page;
  - removes ads: elements whose id or class names an ad or banner, frames served by ad networks, IMDb's ad slots (the 250 px band under the top bar and the fixed bottom slot, `nas-slot`), JustWatch's ad banners, and JustWatch's paid offers labelled "Promoted";
  - measures the page, then blurs it and takes the picture.

  Elements at opacity 0.05 or less are excluded by the skill itself. No other part of any page is removed.
- **Kinodex** (`capture/kinodex.py`): the script starts the Web Host as the App README says, `node apps/kinodex/examples/web.cjs` (Dana Marsh, evaluation dataset), in a new run with its own state folder. It opens the access link once, then for each route it:
  - opens the route by its address;
  - waits until `#app[data-rendered]` is that route and the page is not busy;
  - scrolls through the first 2,400 px and back, so lazy pictures load;
  - measures the page.

  Three pairs are measured in runs of the same dataset at another clock, so that Kinodex is in the original's state (`capture/skill.py`, `PAIR_CLOCK`): `notices` and `corrections` at Jan 1, 2025, 09:00 −08:00, before any notice or correction exists, because both originals are empty; `alerts` at May 1, 2025, 09:00 −07:00, when Dana has exactly two alert rules, as JustWatch's Watchlist holds two titles. The Kinodex picture beside JustWatch's account panel is taken in the run at the dataset clock. Kinodex's pictures are its own artwork and are not blurred.
- **Before:** the same script measured the pushed package `7808750` (commit `1307769`) from a checkout of that commit, against the same references (`candidate-before.json`, `layout-compare-before.txt`).
- **After:** this package. The GUI evidence index and the validation report name the commit whose App files were measured. For the submitted commit, they confirm either that the App's files (everything in `apps/kinodex/` outside `evidence/`) are unchanged, or that Kinodex's side, measured again on that commit, gives byte-identical facts.
- **One run** (`capture/run.sh`), from the repository root:

  ```sh
  PY=<python with Playwright 1.56> MHTML_DIR=<saved pages> BEFORE_ROOT=<checkout of 1307769> \
    sh apps/kinodex/evidence/layout/capture/run.sh
  ```

  It runs these steps in order:
  1. `references.py`;
  2. `kinodex.py`, for this checkout and for the before checkout;
  3. `layout_compare.py reference.json candidate-before.json --title "Kinodex and IMDb, JustWatch and Letterboxd" --no-report > layout-compare-before.txt`;
  4. `layout_compare.py reference.json candidate.json --title "Kinodex and IMDb, JustWatch and Letterboxd" > layout-compare.txt`, which also writes `report/`;
  5. `capture/finish.py`.

  `run.sh` sets `PYTHONDONTWRITEBYTECODE`, and each capture script turns off Python's byte-code cache itself, so no `__pycache__/` lands in the package (it would change the package digest and hold a local path). To measure Kinodex's side alone, as the GUI evidence does on each package commit, run from `apps/kinodex/evidence/layout/`:

  ```sh
  python3 -B capture/kinodex.py <out.json> <shots folder> --root <repository root> --only reference.json
  ```

## The pictures: one blur treatment

After the facts are taken, and only for the picture, every reference page gets the same treatment (`capture/references.py`, `BLUR`):
- **Pictures, 20 px:** every third-party picture: posters, stills (a film's backdrop included), photos of people, avatars, service logos, and every image or background picture that has no text of its own.
- **Names and other people's writing, 8 px:**
  - every person's name: cast and crew, a person's own page heading, reviewers, list owners and members, and the values under a credit heading ("Director", "Cast");
  - the name a person is credited under ("Projectionist (as …)"), which can differ from the linked name; the role stays readable;
  - the same names wherever they recur in the text, and a real person's surname (a biography's "Robbins studied…");
  - other people's review text, list descriptions and tags, IMDb list and video titles, and plot summaries in IMDb's search results, which can name a documentary's real subject.

  A name set 24 px or larger (a person page's heading) stays legible through 8 px, so it gets 20 px.
- **The account, 20 px:** the signed-in menu, avatar and member name, the profile bar of the contributor's own pages, JustWatch's account panel (the greeting with the account's name, its e-mail and its current settings) and its signed-in account button. A signed-out page's "Sign in" and "Create account" are interface text and stay readable.

Page structure, the site's interface text, and film and series titles stay readable. So do IMDb's and Letterboxd's logos; JustWatch's is a picture and is blurred with the others. The blur changes the picture only: the facts were measured before it. Every published picture was checked whole and in close-ups.

## Files and reproduction

- `reference.json`, `candidate.json`: the facts of the original and Kinodex pages; `candidate-before.json`: the pushed package's facts (no pictures).
- `layout-compare.txt`, `layout-compare-before.txt`: the scores.
- `report/index.html` with `report/shots/`: the side-by-side page.

  `capture/finish.py` stores each picture once: the facts files' `shot` paths point at the report's copy. It then proves the run reproduces. On the committed facts files, `layout_compare.py` prints `layout-compare.txt` and `layout-compare-before.txt` byte for byte (with `--no-report`). Every `shot` resolves inside this folder, and the report loads nothing from elsewhere. No facts file, text file or report holds a local path or a saved file's name.
- **The saved pages are not committed.** They hold the original sites' whole pages, and some hold the contributor's account. The contributor keeps them outside the repository. They were saved by hand in the contributor's Brave browser (Chromium), as "Webpage, Single File"; Brave's ad blocking may have removed some ad slots before saving. Their capture record, from each file's `Date` header:

  | Saved (UTC) | Pages | Signed in |
  | --- | --- | --- |
  | 2026-12-02 08:48–09:05 | `edit` (IMDb); `watchlist`, `log`, `notices` (Letterboxd) | yes, to IMDb and to Letterboxd |
  | 2026-12-02 19:26–19:27 | `browse`, `title`, `credits`, `person`, `guide`, `episodes` (IMDb) | yes, to IMDb |
  | 2026-12-02 19:26–19:27 | `title-offers` (JustWatch); `reviews` (Letterboxd) | no |
  | 2026-12-02 19:47 | `lists`, `list` (Letterboxd) | no |
  | 2026-12-03 00:41–00:47 | `search` (IMDb, "night"), `edit-runtime` (IMDb); `list-new` and `list-edit` (one Letterboxd save) | yes, to IMDb and to Letterboxd |
  | 2026-12-03 08:32–08:34 | `corrections` (IMDb); `alerts` and the account picture (JustWatch) | yes, to IMDb and to a new free JustWatch account |
  | 2026-12-03 08:43 | `watch` (JustWatch, "night") | yes, to the same JustWatch account |

  States:
  - `watchlist`: 8 films added for the capture and removed afterwards;
  - `log`: the "I watched…" dialog open, nothing typed or saved. The saved file's address ends in `/review/`; the page's own `og:url` is the film page given above;
  - `notices`: Activity → Incoming, empty (a new account);
  - `edit`: IMDb's "Updating Information" from "Edit page", nothing selected or submitted;
  - `edit-runtime`: from the same page, "Running Times" set to "Correct / Delete" and "Continue »" pressed. The Running Times form opened ("Keep: 142 minutes"), and nothing was typed or pressed on it. Its address is `https://contribute.imdb.com/updates/edit`, reached by a form post;
  - `list-new` and `list-edit`: Letterboxd's New list form, empty, closed without saving;
  - `corrections`: IMDb's "Update History", reached from "Contribution History" in the contributor header: "No previous updates found";
  - `alerts`: JustWatch's My Lists → Watchlist with 2 titles added for the capture;
  - the account picture: the account settings panel open over My Lists, nothing pressed in it;
  - `watch`: JustWatch's search for "night", All, no filter set, 478 titles; the saved page holds the first results, as loaded;
  - every other page: as it opens at its URL.

  The URLs above name the contributor's member page as `<member>`.
