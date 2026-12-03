# Kinodex layout comparison (gui-layout-compare)

The `gui-layout-compare` skill (`skills/env/skills/gui-layout-compare/`) measured Kinodex's pages and the matching pages of the products the approved proposal names. The products are IMDb (titles, credits, people, parents guide, episodes, the contribution form), JustWatch (where to watch) and Letterboxd (watchlist, logging, reviews, lists, activity). Each pair is scored from 0 to 1 by the structure the browser laid out. Scores support layout review; they are not App acceptance.

Open `report/index.html` from a checkout to see each pair side by side with its score and structure table. GitHub shows HTML files as source.

## Result

**Complete: all 19 expected pairs are measured and scored** (`complete: true`). Seven more Kinodex pages have no original page to compare against. They are N/A, each with its reason below, and are left out of both measurement lists.

| | Average over the 19 pairs | Average over the 18 Kinodex pages (the title page counted once) | Average over the 18 original pages (Letterboxd's New list page counted once) | Status (`layout_compare.py --json`) |
| --- | ---: | ---: | ---: | --- |
| Before: the pushed package `7808750` | 0.426 | 0.410 | 0.427 | `fail`, `complete: true`, 19 of 19 pairs scored |
| After: this package | **0.503** | 0.490 | 0.511 | `pass`, `complete: true`, 19 of 19 pairs scored |

Pass mark 0.50, ceiling 0.97, the skill's defaults. The skill computes its status over the pairs.

**Coverage:**
- **Original pages:** 18 distinct pages: 9 IMDb, 2 JustWatch and 7 Letterboxd. The `list-new` and `list-edit` pairs both measure Kinodex's list forms against Letterboxd's New list form, saved once. Counting that page once, at the mean of its two scores (0.245 and 0.460), the average over the 18 original pages is 0.511.
- **Kinodex routes:** 18. The `title` and `title-offers` pairs both measure Kinodex's title page, `#/title/tt-lantern-hill`, against IMDb's and JustWatch's title pages. Counting that page once, at the mean of its two scores (0.557 and 0.903), the average over the 18 Kinodex pages is **0.490, under the 0.50 pass mark**.

Ten pairs score below 0.50. The note beside each in the table says why, from the facts that differ most in its structure table.

## Pairs

Original pages are named by their URL. Kinodex pages are named by their route on the Web Host. They were measured in Dana Marsh's account on the evaluation dataset at its clock (Tuesday Dec 1, 2026, 09:00 −08:00), except where a state says otherwise. Scores are given to two decimals, as `layout-compare.txt` prints them.

| Pair | Kinodex route and state | Original page and state | Before | After | Note |
| --- | --- | --- | ---: | ---: | --- |
| `browse` | `#/titles`: all 184 titles, A to Z, the first 25, no filter | IMDb advanced title search, movies and TV series, A to Z, `https://www.imdb.com/search/title/?title_type=feature,tv_series&sort=alpha,asc`, signed in | 0.44 | 0.44 | **Below 0.50.** IMDb sets its results beside a "Search filters" column (2 columns), and each result carries a plot summary across the row. IMDb's text therefore starts at 57 px and runs 1,113 px wide. Kinodex puts its filters above one list, and each row holds the title, year, rating and genres beside the poster. Its text starts after the poster (151 px) and runs 194 px wide. The rows agree: 4 cells each, and 64–69 % on size. |
| `search` | `#/titles/night`: the 16 titles that match "night" (4 by name, 12 by synopsis) | IMDb search for "night" in titles, `https://www.imdb.com/find/?q=night&s=tt`, signed in | 0.49 | 0.49 | **Below 0.50.** IMDb sets its results beside a "More results" column (2 columns, 856 px), and its text runs 1,002 px wide, across both. Kinodex has one column, and each row holds the title, year, rating and genres beside the poster, so its text runs 189 px wide. The text starts at the same place (96 %), and the rows agree on height (86 %). Both sides search for the same word. |
| `title` | `#/title/tt-lantern-hill`: Lantern Hill (2025) | IMDb title page, `https://www.imdb.com/title/tt0111161/`, signed in | 0.54 | 0.56 | Two columns on both sides, with the same column and content widths (96–97 %). IMDb opens with a photo and video band, and its pictures cover 36 % of the page against Kinodex's 10 %. |
| `title-offers` | the same page as `title` | JustWatch title page, US, `https://www.justwatch.com/us/movie/the-shawshank-redemption`, signed out | 0.88 | 0.90 | Offers in a main column beside an "about" column on both sides, with 5 cells to an offer row. |
| `credits` | `#/title/tt-lantern-hill/credits`: the full cast and crew | IMDb full credits, `https://www.imdb.com/title/tt0111161/fullcredits/`, signed in | 0.36 | 0.36 | **Below 0.50.** IMDb's title sub-pages (credits, parents guide, episodes) share one frame. A 270 px band holds the Back link, the poster, the title and the page's name. The page then sits in an 856 px main column beside IMDb's "More to explore" column. That column's 412 px sections are the card facts, and its two pictures are most of the picture share (7 % of the page). Kinodex's sub-pages sit under its 101 px top bar with a breadcrumb, in one column across the page. The credit rows agree: 84 % on height, and 96 % on content width. |
| `person` | `#/person/pp-0019`: Eun-ji Blackwood | IMDb name page of one of the film's actors, `https://www.imdb.com/name/nm0000209/`, signed in | 0.53 | 0.54 | IMDb's name page opens with a photo and a video (27 % pictures) and has a side column. Kinodex's person page has known-for cards (96 % on card height) and the credits list, in one column. |
| `guide` | `#/title/tt-lantern-hill/guide`: version 1 of the parents guide | IMDb parents guide, `https://www.imdb.com/title/tt0111161/parentalguide/`, signed in | 0.36 | 0.36 | **Below 0.50.** The same IMDb sub-page frame as `credits`: the 270 px band, and the side column with its card and pictures. The category rows agree: 93 % on height, 1 cell each. Kinodex's guide gives each category one short line, so its text runs 406 px wide; IMDb's runs 1,092 px, across both of its columns. |
| `episodes` | `#/title/tt-harbor-lights/episodes/1`: Harbor Lights, season 1, 6 episodes, none watched | IMDb episode list of a series, season 1, `https://www.imdb.com/title/tt0903747/episodes/?season=1`, signed in | 0.26 | 0.27 | **Below 0.50.** The same IMDb sub-page frame as `credits`. IMDb also puts two top-rated episodes above the list. Each IMDb episode row holds a still, the title, the air date, the plot, the rating and "Watch options": 6 cells, 243 px tall. Kinodex keeps a synopsis hidden until the viewer has watched the episode (its spoiler-safe setting, on by default). Its rows hold the still, the title with the date, and a Log button: 2 cells, 119 px tall. |
| `watch` | `#/watch`: "My services" and "My watchlist", 14 titles in watchlist order | JustWatch search for "shawshank", US, `https://www.justwatch.com/us/search?q=shawshank`, signed out | 0.81 | 0.81 | A list of title rows across the page on both sides, each with a poster and its offers (100 % on row width, 99 % on row height). The states differ: Kinodex's page, as it opens, lists Dana's watchlist titles with their offers on her services, while JustWatch lists the results of a search. |
| `watchlist` | `#/watchlist`: 14 titles, Dana's order | Letterboxd watchlist, `https://letterboxd.com/<member>/watchlist/`, signed in: 8 films added for the capture | 0.41 | 0.56 | Kinodex sets its Letterboxd pages in a centred column about 950 px wide, and the watchlist 5 posters to a row, as Letterboxd does. Kinodex's grid is taller (14 titles against 8), so its side column is measured as a column. |
| `log` | `#/log/tt-lantern-hill`: the Log a watch form, nothing typed | Letterboxd film page with the "I watched…" dialog open, `https://letterboxd.com/film/the-shawshank-redemption/`, signed in | 0.51 | 0.59 | Letterboxd's log is a dialog over the film page, whose columns, cast list and reviews are measured behind it. Kinodex's log is a page of its own, with the same fields in the same order. |
| `reviews` | `#/reviews`: all reviews, newest first | Letterboxd popular reviews this week, `https://letterboxd.com/reviews/popular/this/week/`, signed out | 0.51 | 0.59 | A list of reviews in a centred column on both sides, with the text starting at the same place (100 %). Letterboxd sets a "Popular reviewers" column beside it. |
| `lists` | `#/lists`: Dana's 6 lists | Letterboxd lists of one member (Letterboxd's own account), `https://letterboxd.com/official/lists/`, signed out | 0.43 | 0.49 | **Below 0.50.** Letterboxd sets its lists in a 670 px column beside a "List tags" column (2 columns). It leads each list row with a strip of five posters about 250 px wide, so most of its text starts at 471 px, after the strip; a row has 4 cells. Kinodex has no side column: its list rows run the whole 950 px column, with a stack of posters about 150 px wide and the text beside it, 2 cells to a row. |
| `list` | `#/list/ls-02`: "Family night with Mira", 6 titles | Letterboxd list page, `https://letterboxd.com/official/list/letterboxds-top-500-films/`, signed out | 0.23 | 0.56 | Kinodex's list page now has Letterboxd's frame: a main column beside a side column, with the same content start and width (98–100 %). Letterboxd opens the list under a backdrop across the page and shows its films as a poster grid (55 % pictures); Kinodex's 6 posters cover 13 %. |
| `edit` | `#/title/tt-lantern-hill/edit`: what to correct, nothing chosen | IMDb "Updating Information" for the film, `https://contribute.imdb.com/updates/edit?edit=legacy/title/tt0111161/`, signed in: nothing selected | 0.16 | 0.73 | Kinodex lays this page out as IMDb does: a centred form, one row per part of the title, each with its own control. |
| `edit-runtime` | `#/title/tt-lantern-hill/edit/runtime`: "Runtime of a version" chosen, its form open below the list of parts (Theatrical · 104 min), nothing typed | IMDb's Running Times form for the film, `https://contribute.imdb.com/updates/edit` (reached from the `edit` page with Running Times set to "Correct / Delete" and "Continue »"), signed in: "Keep: 142 minutes", nothing typed | 0.15 | 0.34 | **Below 0.50.** The form sits where IMDb's does: its text starts at the same place (100 %) and runs as wide (98 %). Kinodex keeps the list of the title's parts above the open form, and its 5 rows are the row facts. IMDb's form page shows the Running Times section alone, with no list. The skill finds no top bar on IMDb's contributor pages (as on `edit`), so Kinodex's top bar counts as a difference. |
| `list-new` | `#/list/new`: the new-list form, empty | Letterboxd's New list form, `https://letterboxd.com/list/new/`, signed in: empty | 0.49 | 0.24 | **Below 0.50, and lower than before.** Both forms are empty. The skill places a content column only when the main area has at least 12 pieces of text. Letterboxd's form has more labels and help text, while Kinodex's empty form has fewer than 12, so only the top bar is compared, as on `notices`. The pushed package's form ran across the whole page and had enough text for a content column (starting at 64 px against Letterboxd's 205 px). |
| `list-edit` | `#/list/ls-02/edit`: "Edit list" for "Family night with Mira" (Friends, its description, 6 titles), nothing changed | The same Letterboxd page as `list-new`, empty | 0.30 | 0.46 | **Below 0.50.** The states differ: Letterboxd's form is empty, while Kinodex's edit form holds the list's 6 titles, and those 6 rows (5 cells each) have nothing to match on Letterboxd's side. The two forms line up: the text starts at the same place (100 %) and runs as wide (96 %). |
| `notices` | `#/notices`: empty (a run of the same dataset at Jan 1, 2025, before any notice) | Letterboxd Activity → Incoming, `https://letterboxd.com/activity/incoming/`, signed in: empty (a new account) | 0.24 | 0.24 | **Below 0.50.** Both pages are empty. The skill places a content column only when the main area has at least 12 pieces of text. Letterboxd's profile bar under the top bar gives it that; Kinodex's empty page has 8, so only the top bar is compared. Kinodex's populated notices page is not compared, because the account's incoming activity is empty. |

### The "more alike" lines

`layout_compare.py` adds "more alike the reference page X: check that this pair shows the same page" when Kinodex's page scores higher against another pair's original. Fourteen pairs carry the line. Each pair was checked: it shows the same kind of page as its original, in the states the table above gives. The lines come from originals that share a frame or a shape:

| Pair | More alike | Why the pair stands |
| --- | --- | --- |
| `title` | `title-offers` (0.90) | The same Kinodex page is measured in both pairs, and it is laid out closer to JustWatch's title page. |
| `person` | `title` (0.56) | IMDb's name and title pages share a frame: the photo and video band and the side column. |
| `browse`, `credits`, `log`, `reviews`, `search`, `list-edit` | `watch` (0.60, 0.57, 0.70, 0.68, 0.56, 0.64) | JustWatch's search is a plain list of wide rows under a top bar, the shape most Kinodex pages have. |
| `episodes` | `browse` (0.56) | IMDb's title search is a list of rows with a picture at the left, as Kinodex's episode rows are. |
| `guide`, `lists` | `edit` (0.51, 0.58) | IMDb's edit form is one centred column of single-cell rows. |
| `watchlist`, `list` | `log` (0.62, 0.57) | Letterboxd's pages share one frame: the 72 px top bar and a 670 px main column beside a side column. |
| `edit-runtime` | `edit` (0.73) | Kinodex's runtime form keeps the list of parts that its `edit` page shows; IMDb's form page shows the one section alone. |

### N/A, with reasons and a proposed alternative

These pairs are left out of both measurement lists. Each is also listed in the GUI evidence index with its reason. Every other Kinodex address shows a paired or N/A page in another state: a filter, a page of results, a season or the viewer whose synopses stay hidden, a log for one episode, a correction form for another part of a title, or an earlier version of a parents guide.

| Kinodex page | Original page | Why there is no original screenshot | Proposed alternative, for the reviewer to agree |
| --- | --- | --- | --- |
| Diary `#/diary` | Letterboxd diary, `https://letterboxd.com/<member>/films/diary/` | Logging films to capture the diary would publish them on the contributor's public Letterboxd profile; the contributor decided not to. | Measure the diary of a public Letterboxd account signed out, with every name and picture blurred, if the reviewer accepts another member's public page. |
| Diary entry `#/entry/<id>` | The member's page for one logged film | Same reason as the diary. | As for the diary. |
| Diary entry edit `#/entry/<id>/edit` | Letterboxd "Edit diary entry" dialog | Same reason: it opens on an existing diary entry. Letterboxd's log dialog, which has the same fields, is measured as the `log` pair. | The `log` pair stands for both. |
| Alerts `#/alerts` | JustWatch's list of titles it will notify about (signed in) | The contributor has no JustWatch account and is not signed in to JustWatch. | Create a JustWatch account for the capture, if the reviewer asks for this pair. JustWatch's "Notify me" control is in the `watch` reference. |
| Account `#/account` | JustWatch streaming-services settings (signed in) | Same reason as alerts. | As for alerts, with the same new account. |
| Corrections `#/corrections` | IMDb contribution history (signed in) | The contributor's IMDb account has no contributions. Making one would submit an edit to IMDb's real data. | Measure IMDb's contribution history in its empty state against Kinodex's corrections page in its empty state, as the `notices` pair does. |
| Watchlist order `#/watchlist/edit` | None: Letterboxd has no page that reorders a watchlist | Letterboxd's watchlist has no manual order. The saved watchlist page's sort menu has only sorts: Film Name, Film Popularity, Shuffle, Newest or Earliest First, Highest or Lowest First, Longest or Shortest First, and films related to ones you liked. Its side panel offers Make this list private, Import, Export and Clear watchlist. Kinodex's page moves titles up or down and saves the order once. | None on Letterboxd, whose watchlist has only sorts. The order is covered by the `watchlist` pair and by the browser test's W3 screenshots in the GUI evidence: `w3-01` (the poster grid in watchlist order), `w3-02` ("Edit order", then "Top" on two titles, nothing saved yet) and `w3-03` ("Save order": one save, watchlist version 2). |

## How it was measured

- **Skill scripts:** `layout_facts.py` (its `FACTS`, `CHALLENGE`, `load`, `shoot`, `shot_name`, `summary`) and `layout_compare.py`, from this repository, unmodified. `capture/skill.py` imports them from `skills/env/skills/gui-layout-compare/scripts/`. Facts version 9.
- **Browser:** installed Google Chrome 158.0.8127.107 through Playwright 1.56.0 for Python (Python 3.13), headless, `channel="chrome"`.
- **Viewport and settle time:** 1360×900, the GUI evidence's desktop viewport, at device scale 1. Settle time 1,200 ms, the skill's default.
- **References** (`capture/references.py`): every original page is measured from a page the contributor saved in Chrome ("Webpage, Single File"), because IMDb, JustWatch and Letterboxd refuse scripted access. On 2026-12-02, IMDb and JustWatch answered HTTP 403 and Letterboxd showed a Cloudflare check. A saved page is laid out again at 1360×900 when it is measured. For each page, the script:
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

  The `notices` pair is measured in a second run of the same dataset at Jan 1, 2025, 09:00 −08:00, before any notice exists, because the original is empty. Kinodex's pictures are its own artwork and are not blurred.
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

## The pictures: one blur treatment

After the facts are taken, and only for the picture, every reference page gets the same treatment (`capture/references.py`, `BLUR`):
- **Pictures, 20 px:** every third-party picture: posters, stills (a film's backdrop included), photos of people, avatars, service logos, and every image or background picture that has no text of its own.
- **Names and other people's writing, 8 px:**
  - every person's name: cast and crew, a person's own page heading, reviewers, list owners and members, and the values under a credit heading ("Director", "Cast");
  - the name a person is credited under ("Projectionist (as …)"), which can differ from the linked name; the role stays readable;
  - the same names wherever they recur in the text, and a real person's surname (a biography's "Robbins studied…");
  - other people's review text, list descriptions and tags, IMDb list and video titles, and plot summaries in IMDb's search results, which can name a documentary's real subject.

  A name set 24 px or larger (a person page's heading) stays legible through 8 px, so it gets 20 px.
- **The account, 20 px:** the signed-in menu, avatar and member name, and the profile bar of the contributor's own pages. A signed-out page's "Sign in" and "Create account" are interface text and stay readable.

Page structure, the site's interface text, and film and series titles stay readable. So do IMDb's and Letterboxd's logos; JustWatch's is a picture and is blurred with the others. The blur changes the picture only: the facts were measured before it. Every published picture was checked whole and in close-ups.

## Files and reproduction

- `reference.json`, `candidate.json`: the facts of the original and Kinodex pages; `candidate-before.json`: the pushed package's facts (no pictures).
- `layout-compare.txt`, `layout-compare-before.txt`: the scores.
- `report/index.html` with `report/shots/`: the side-by-side page.

  `capture/finish.py` stores each picture once: the facts files' `shot` paths point at the report's copy. It then proves the run reproduces. On the committed facts files, `layout_compare.py` prints `layout-compare.txt` and `layout-compare-before.txt` byte for byte (with `--no-report`). Every `shot` resolves inside this folder, and the report loads nothing from elsewhere. No facts file, text file or report holds a local path or a saved file's name.
- **The saved pages are not committed.** They hold the original sites' whole pages, and some hold the contributor's account. The contributor keeps them outside the repository. They were saved by the contributor in their own Chrome, as "Webpage, Single File". Their capture record, from each file's `Date` header:

  | Saved (UTC) | Pages | Signed in |
  | --- | --- | --- |
  | 2026-12-02 08:48–09:05 | `edit` (IMDb); `watchlist`, `log`, `notices` (Letterboxd) | yes, to IMDb and to Letterboxd |
  | 2026-12-02 19:26–19:27 | `browse`, `title`, `credits`, `person`, `guide`, `episodes` (IMDb) | yes, to IMDb |
  | 2026-12-02 19:26–19:27 | `title-offers`, `watch` (JustWatch); `reviews` (Letterboxd) | no |
  | 2026-12-02 19:47 | `lists`, `list` (Letterboxd) | no |
  | 2026-12-03 00:41–00:47 | `search` (IMDb, "night"), `edit-runtime` (IMDb); `list-new` and `list-edit` (one Letterboxd save) | yes, to IMDb and to Letterboxd |

  States:
  - `watchlist`: 8 films added for the capture and removed afterwards;
  - `log`: the "I watched…" dialog open, nothing typed or saved. The saved file's address ends in `/review/`; the page's own `og:url` is the film page given above;
  - `notices`: Activity → Incoming, empty (a new account);
  - `edit`: IMDb's "Updating Information" from "Edit page", nothing selected or submitted;
  - `edit-runtime`: from the same page, "Running Times" set to "Correct / Delete" and "Continue »" pressed. The Running Times form opened ("Keep: 142 minutes"), and nothing was typed or pressed on it. Its address is `https://contribute.imdb.com/updates/edit`, reached by a form post;
  - `list-new` and `list-edit`: Letterboxd's New list form, empty, closed without saving;
  - every other page: as it opens at its URL.

  The URLs above name the contributor's member page as `<member>`.
