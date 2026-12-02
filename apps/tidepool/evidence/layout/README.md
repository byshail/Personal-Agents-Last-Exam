# Tidepool Audio: layout comparison with Spotify, Apple Podcasts and Pocket Casts

Tidepool's pages are measured against the original pages in a real browser with `gui-layout-compare` (`skills/env/skills/gui-layout-compare/` on `main` at `a53babc`, unchanged at `4d815e7`). The scripts are used unmodified. The skill compares the structure each browser laid out (top bar, side rail, columns, content column, cards, list rows, picture share) and scores each page pair from 0 to 1.

The scores support layout review. They are a layout result, not App acceptance, and they add to the reference screenshots and ordered sequences of the GUI evidence index rather than replacing them.

**Result: incomplete until `library-podcasts` is added.**
- **The scored pairs:** 21 of the 22 requested pairs are scored. Their average is **0.55** against the pass mark of 0.50, and 15 of them reach 0.50.
- **The pending pair:** `library-podcasts`, Pocket Casts' Podcasts page, is pending re-capture. The saved grid has cover tiles below the skill's 150 px card minimum and almost no text, so the skill cannot score it ("the reference shows no content column, card grid or list"). It is to be saved again in Pocket Casts' list view. It stays in both lists meanwhile, so `layout_compare.py --json` reports `status: incomplete`, `complete: false`, `expected_pairs: 22`, `unscored_pages: ["library-podcasts"]`.
- **The report page:** open [report/index.html](report/index.html) from a checkout to see each pair side by side; GitHub shows HTML files as source. The page loads nothing from elsewhere.

**Before and after, against the same references in the same states:**

| Package | Average | Pairs ≥ 0.50 | Where |
| --- | ---: | ---: | --- |
| `f01de08`, pushed before this round | 0.33 | 5 | [before/layout-compare.txt](before/layout-compare.txt) |
| `5f55753` (pictures, full lists, address state, shared state, relative dates) | 0.33 | 5 | the first measurement of this round; it changed the content, not the frame the skill measures |
| **`85f7514`** | **0.55** | **15** | [layout-compare.txt](layout-compare.txt) |

**What `85f7514` changed in the layout:**
- the sidebar along the window's edge, a side rail, as on Spotify;
- Your Library as a grid of cards;
- search's All view with the top result beside four songs and a row of cards per kind;
- "More by" on the album page and the artist's songs on the artist page;
- History as a table, as Pocket Casts has it;
- Family plan, a member and Change plan on an account site outside the player, as Spotify's account pages are.

## Pairs and scores

**States.**
- **Tidepool's pages** are on the public Web Host, in the evaluation dataset, in Priya's account (the plan manager). Most are at the dataset clock, Tuesday 24 November 2026, 19:00 Pacific. The pairs marked *early* are in a second run at Friday 3 January 2025, 08:15 Pacific: the morning Priya opened her account, before any follow or notice, so her Notifications page and Up Next are empty, as the originals were.
- **The originals:**
  - Spotify's pages are signed out when public, and signed in (Spotify Free) when saved by the contributor.
  - Apple Podcasts' pages are public.
  - Pocket Casts' pages are signed in, saved by the contributor.

**Captions.** The original's URL is given for public pages. A saved signed-in page is named by its state, not its URL, because its address holds the account's private state. Every original was captured on 2026-12-02.

| Pair | Original page and state | Tidepool route and state | `f01de08` | `5f55753` | **`85f7514`** |
| --- | --- | --- | ---: | ---: | ---: |
| search-all | Spotify search, https://open.spotify.com/search/field%20recordings, All | `#/search/harbor`, All | 0.20 | 0.20 | **0.56** |
| search-podcasts | The same search, Podcasts & Shows, https://open.spotify.com/search/field%20recordings/podcastAndEpisodes | `#/search/harbor/podcasts` | 0.15 | 0.15 | **0.14** |
| playlist | Spotify playlist Today's Top Hits, https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M | `#/playlist/pl-family-car`, a collaborative playlist | 0.60 | 0.60 | **0.64** |
| album | That playlist's first song's album (a single), https://open.spotify.com/album/2FRSDXehsQLDy2rYnZ9Drq | `#/album/alb-marrow-2` | 0.20 | 0.20 | **0.20** |
| artist | That album's artist, https://open.spotify.com/artist/2LkkwxA19J8C52wPQl5bG6 | `#/artist/art-marrow` | 0.28 | 0.25 | **0.69** |
| track | That playlist's first song, https://open.spotify.com/track/1o9mAOmNm3wT2NdyGV1Ard | `#/track/tr-saltline-01` | 0.53 | 0.50 | **0.63** |
| show | Apple Podcasts show page, https://podcasts.apple.com/us/podcast/the-daily/id1200361736 | `#/show/show-fieldnotes`, a followed show | 0.39 | 0.36 | **0.55** |
| episode | Apple Podcasts episode page, https://podcasts.apple.com/us/podcast/topic-287-safe-travels-in-disney/id1503198324?i=1000737577929 | `#/episode/ep-fieldnotes-112`, an episode in progress | 0.29 | 0.30 | **0.51** |
| plan | Spotify Premium plans, https://www.spotify.com/us/premium/, scrolled through and back to the top | `#/plan`, Change plan | 0.13 | 0.13 | **0.28** |
| home | Spotify web player home, signed in: a new account's "Getting started" | `#/home` | 0.47 | 0.48 | **0.51** |
| saved-tracks | Spotify Liked Songs, 3 songs liked for the capture | `#/saved` | 0.67 | 0.67 | **0.73** |
| library | Spotify Your Library expanded, Playlists chip | `#/library/playlists` | 0.17 | 0.13 | **0.80** |
| playlist-new | Spotify's new empty playlist, "My Playlist #2", as "Create playlist" opens it | `#/playlist-new`, Create playlist | 0.47 | 0.47 | **0.54** |
| notifications | Spotify What's New: **empty for this account** ("We don't have any updates for you yet") | `#/notifications`, *early*: empty ("Nothing new yet") | 0.39 | 0.39 | **0.44** |
| family | Spotify Account overview: "Your plan: Spotify Free" | `#/family`, on the account site | 0.28 | 0.29 | **0.69** |
| plan-change | Spotify Manage your subscription: the Free plan card and Join Premium | `#/plan`, Change plan on the account site | 0.06 | 0.06 | **0.70** |
| library-podcasts | Pocket Casts Podcasts, 4 shows followed for the capture (**pending re-capture**) | `#/library/podcasts`, 4 followed shows | unscored | unscored | **unscored** |
| upnext-empty | Pocket Casts Up Next, nothing queued | `#/upnext`, *early*: empty | 0.14 | 0.15 | **0.27** |
| upnext | Pocket Casts Up Next, 3 episodes queued | `#/upnext`, 5 episodes | 0.46 | 0.46 | **0.74** |
| show-followed | Pocket Casts show page, 99% Invisible, followed | `#/show/show-harborhours`, followed | 0.50 | 0.53 | **0.84** |
| new-releases | Pocket Casts New Releases of the followed shows | `#/notifications/episodes`, New episodes | 0.53 | 0.53 | **0.84** |
| history | Pocket Casts History, one episode played | `#/history` | 0.07 | 0.07 | **0.30** |
| **Average (21 scored)** | | | **0.33** | **0.33** | **0.55** |

**Notes on the pairs.**
- **Album, artist and song:** these are those of the first row of the playlist pair ("Babydoll"), as the capture list asks. They were read from that page on 2026-12-02.
- **Premium plans (`plan`):** the page shows its sections as they scroll into view. The capture script scrolls through it and back to the top before measuring; unscrolled, the skill finds only the hero. Its first 2400 px, which the skill measures, hold the hero and the introduction. The plan cards come further down the page, so they are not in this pair's facts.
- **Create playlist (`playlist-new`):** Spotify creates the playlist at once and opens it, empty, named "My Playlist #N". Tidepool asks for the name and sharing first, on Create playlist. Each is the page that "Create playlist" opens.
- **Two pairs share `#/plan`:** `plan` and `plan-change`. Tidepool has one Change plan page, where Spotify has a marketing page (Premium plans) and an account page (Manage your subscription).
- **Up Next on Pocket Casts** is a panel over the page. The skill measures the whole page under it, and its list facts are the panel's queued rows (1020 px wide, 3 cells).
- **"More alike the reference page …":** `layout_compare.py` adds this note to most pairs.
  - **What it says:** the Tidepool page is more like another original page, now most often a Pocket Casts or Apple Podcasts page, than its own.
  - **Why:** the skill finds a side rail on Tidepool's player pages and on Pocket Casts' and Apple's pages, but none on Spotify's web player, whose sidebar stops short of the window's edge.
  - **The states are right:** each pair's two pictures in the report show the intended pages and states.
- **Spotify's signed-out "Preview of Spotify" bar,** at the bottom of its public pages, is Spotify's own interface for a visitor and is kept.
- **The references are carried forward unchanged:**
  - **What is the same:** the reference pages, facts and pictures are those of the first measurement of this round (`5f55753`). The 22 reference pictures are byte-identical, and the `f01de08` comparison text is unchanged.
  - **What is new:** only Tidepool's side was measured again, at `85f7514`.

## Where the pages differ

These explain the pairs below 0.50, from the structure tables in [layout-compare.txt](layout-compare.txt). In each case the difference is the content or the state, not the layout. Changing Tidepool's data or the chosen states to raise a score would only tune for the metric, so none was changed.

- **album (0.20):**
  - **Spotify's reference is a single:** one song, so no list of rows, then a row of five "More by" cards.
  - **Tidepool's album has seven songs**, a list of rows, and its "More by Marrow & Finch" row holds the one other album the artist has, not a grid.
- **search-podcasts (0.14):** one of Tidepool's 8 shows matches "harbor", Harbor Hours. Spotify finds five shows for its search, a card grid. Tidepool's single show card and its episode list are laid out as Spotify lays out the same kind of results.
- **history (0.30):**
  - **The Pocket Casts save has one played episode**, so there is no list, and its content column starts off the page.
  - **Tidepool's table lists 50 sessions** in the same columns: title and show, device, when it played, how far.
- **upnext-empty (0.27):** Pocket Casts' empty Up Next is a small box over the page, with too little text for a content column; Tidepool's empty Up Next is the page itself with its note.
- **plan (0.28):** Spotify's Premium plans is a marketing page, a hero and text. Tidepool has no marketing page; its Change plan is the account page that `plan-change` (0.70) compares with Spotify's own account page.
- **notifications (0.44):** both pages are empty. The skill finds Tidepool's side rail but none on Spotify's web player, so that fact agrees 0% on this and every other Spotify player pair.

## Pending and N/A rows

| Capture-list row | Status | Reason |
| --- | --- | --- |
| library-podcasts | **Pending re-capture: the run is incomplete until it is added** | The saved Podcasts grid has tiles below the skill's 150 px card minimum, so the skill cannot score it. It is to be saved again in Pocket Casts' list view, with shows followed for the capture. Until then it is in both lists, unscored. |
| downloads | N/A | Neither Spotify's nor Pocket Casts' web player has a downloads page; downloads exist only in their phone and desktop apps. Pocket Casts' help article on automatic downloads is context only, not a pair. |
| member-filter | N/A | The Spotify Free account's web settings have no explicit-content toggle. Proposed alternative for the reviewer: the explicit filter is shown in the GUI evidence's sequences (Kai's filtered search, a member's filter switch) without a pair. |
| family-manage, member-filter-family | N/A | Spotify's Family management page and a member's filter there need a Premium Family plan; the contributor's account is on Spotify Free. Account overview (`family`) is measured instead, as the account's plan page. |
| library-empty | Left out (optional row) | Pocket Casts' empty Podcasts page was saved, but the skill cannot score it (no content column, card grid or list). Tidepool's empty Podcasts page is in the GUI evidence (S4). |
| 390×844 references | Not promised | The approved proposal names no phone-width reference. |

## How the references were taken

- **Signed-in pages:** saved by the contributor in their own Chrome on 2026-12-02 between 08:48 and 09:23 UTC ("Save as, Webpage, Single File"):
  - **Spotify**, signed in on a Spotify Free account: home, saved-tracks, library, playlist-new, notifications, family, plan-change;
  - **Pocket Casts**, signed in: library-podcasts, upnext-empty, upnext, show-followed, new-releases, history.

  **Changes made for the capture were undone afterwards:**
  - the shows followed and the songs liked for it;
  - the queued episodes;
  - the new playlist;
  - the History row.

  **Where the files are:** the MHTML files hold the account's name. They are kept outside the repository and are not published or quoted. Each pair's file name is in `reference.json`.
- **Public pages:** measured live, signed out, by the capture script on 2026-12-02 at 12:59 UTC (URLs above). No site showed a bot check or queue.
- **Removed before measuring** ([capture/measure.py](capture/measure.py), printed per pair as it runs):
  - a browser extension's overlay on the saved pages (an empty body-level `<div>` drawing through a shadow root: a pill at the bottom and a coloured edge);
  - Pocket Casts' cookie banner, still open in the saved pages;
  - the OneTrust cookie layer of Spotify's live pages;
  - spotify.com's bar suggesting a country and language for the visitor's location.
- **Blurred after measuring** (pictures only; the facts and scores are as measured):
  - **Pictures:** every third-party picture (album, playlist, podcast and episode art, artist photos, avatars, CSS background pictures), the larger ones more strongly (an eighth of the smaller side, 16–60 px).
  - **The signed-in account:** its account button and every text holding its display name. The script reads the name from the page's own account button at run time and never contains it.
  - **The account's own items:**
    - the liked songs, and the songs Spotify recommends from the account's listening on the new playlist;
    - the episodes in Up Next, History and New Releases, and on the followed show, where they carry the queue markers and progress;
    - Pocket Casts' player bar, which shows the episode in progress.
  - **Long texts:** descriptions and show notes of 160 characters or more, which name hosts, guests and credits.
  - **Kept readable:** titles, headings, the originals' interface text, and the names of shows, albums and performers in listings.

  Tidepool's own pictures are original artwork and are not blurred.

## How the measurement was run

- **Skill:** `skills/env/skills/gui-layout-compare/scripts/` at `a53babc`, unmodified, with facts version 9. The capture script imports its `FACTS`, `CHALLENGE`, `load`, `shoot` and `shot_name`, and uses `layout_compare.py` and `layout_report.py`.
- **Browser:** Google Chrome 158.0.8127.107, headless, through Playwright 1.56.0 for Python (`channel="chrome"`). Viewport 1360×900, device scale factor 1, settle time 1500 ms after the skill's `load`. Lazy pictures are loaded before Tidepool's pictures are taken.
- **App:** Tidepool's GUI at commit `85f7514`, on the Web Host (`runtime/web/server.cjs`, `main` `a53babc`). Started with:
  - `node apps/tidepool/examples/web.cjs --port 4745 --run layout-after`;
  - `… --port 4746 --run layout-after-early --clock 2025-01-03T08:15:00-08:00`.

  Both are synthetic runs of the evaluation dataset in Priya's account.
- **References and before:** the reference facts and pictures, and the facts of the pushed package `f01de08`, are those of this round's first measurement (2026-12-02, 12:59 UTC), in the same states and on the same runtime. For `f01de08` that was `git archive f01de08 apps/tidepool`, ports 4747 and 4748, runs `layout-before` and `layout-before-early`, without pictures.
- **Pictures:**
  - saved by the skill as JPEG at quality 70, then optimised losslessly with `jpegtran` ([capture/slim.sh](capture/slim.sh));
  - then stored once: [capture/finish.py](capture/finish.py) points each facts file's `shot` at the report's copy in `report/shots/` and removes the capture folders. Only `shot` changes.

From the repository root (`MHTML_DIR` is the folder of saved pages; `ACCESS` and `EARLY` are the links the two Hosts print; `ACCESS_BEFORE` and `EARLY_BEFORE` those of `f01de08`):

```sh
python3 apps/tidepool/evidence/layout/capture/measure.py ref apps/tidepool/evidence/layout/reference.json apps/tidepool/evidence/layout/shots-ref "$MHTML_DIR"
python3 apps/tidepool/evidence/layout/capture/measure.py app apps/tidepool/evidence/layout/candidate.json apps/tidepool/evidence/layout/shots-app "$ACCESS" "$EARLY"
python3 apps/tidepool/evidence/layout/capture/measure.py before apps/tidepool/evidence/layout/before/candidate.json - "$ACCESS_BEFORE" "$EARLY_BEFORE"
sh apps/tidepool/evidence/layout/capture/slim.sh apps/tidepool/evidence/layout/shots-ref/*.jpg apps/tidepool/evidence/layout/shots-app/*.jpg
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/tidepool/evidence/layout/reference.json apps/tidepool/evidence/layout/candidate.json --title "Tidepool Audio and Spotify / Apple Podcasts / Pocket Casts" > apps/tidepool/evidence/layout/layout-compare.txt
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/tidepool/evidence/layout/reference.json apps/tidepool/evidence/layout/before/candidate.json --title "Tidepool Audio and Spotify / Apple Podcasts / Pocket Casts (before: package f01de08)" --no-report > apps/tidepool/evidence/layout/before/layout-compare.txt
python3 apps/tidepool/evidence/layout/capture/finish.py apps/tidepool/evidence/layout
```

For `85f7514` only the second command was run again. The reference pictures were put back under their capture names (`shots-ref/<name>`, the names the report was built from) and slimmed no further. The comparisons and `finish.py` then ran as above.

**Reproducing the result.**
- **The scores:** running the two `layout_compare.py` commands again on the committed facts files with `--no-report` reproduces `layout-compare.txt` and `before/layout-compare.txt` byte for byte. The text does not depend on the pictures. A run that should also write a report page needs `--report` with another folder, because the pictures now live in `report/`.
- **The pictures:** every `shot` path in `reference.json` and `candidate.json` resolves inside this folder, in `report/shots/`. `report/index.html` shows the 42 pictures of the 21 scored pairs and loads nothing from elsewhere. The two pictures of the pending pair are kept in `report/shots/` too; the report shows that pair as unscored.
- **Size:** 3.6 MB in 54 files, of which the 44 pictures in `report/shots/` are 3.4 MB.

## Coverage, and averages when pairs share a page

- **Original pages:** the 22 pairs measure 20 distinct original pages (19 scored). Spotify search appears in 2 states (All, Podcasts & Shows), and Pocket Casts' Up Next in 2 (empty and 3 queued).
- **Tidepool:** they measure 16 of Tidepool's 18 routes, in 21 distinct states. `downloads` and `member` are N/A (above). Shared routes:
  - `#/plan` in 2 pairs;
  - `#/search`, `#/library`, `#/show`, `#/upnext` and `#/notifications` in 2 states each.
- **Averages at `85f7514`, over the 21 scored pairs:**
  - 0.55 over the pairs;
  - 0.57 averaging each original page's pairs first;
  - 0.56 averaging each Tidepool route's pairs first.

  For `f01de08` the three are 0.33, 0.34 and 0.34.

## Files

| File | What it is |
| --- | --- |
| `reference.json` | The facts of the 22 original pages; each `shot` is the picture in `report/shots/` |
| `candidate.json` | The facts of Tidepool's 22 pages at `85f7514`; each `shot` is the picture in `report/shots/` |
| `layout-compare.txt` | The scores and structure tables |
| `report/index.html`, `report/shots/` | The side-by-side report page and the 44 pictures |
| `before/candidate.json`, `before/layout-compare.txt` | The pushed package `f01de08`, measured the same way |
| `capture/measure.py` | Reaches each state, removes what is not the page, blurs, and measures with the skill's own functions |
| `capture/slim.sh` | The lossless picture optimisation |
| `capture/finish.py` | Stores each picture once (points `shot` at the report's copy, removes the capture folders) |
