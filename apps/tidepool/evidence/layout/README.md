# Tidepool Audio: layout comparison with Spotify, Apple Podcasts and Pocket Casts

Tidepool's pages are measured against the original pages in a real browser with `gui-layout-compare` (`skills/env/skills/gui-layout-compare/` on `main` at `a53babc`, unchanged at `4d815e7`). The scripts are used unmodified. The skill compares the structure each browser laid out (top bar, side rail, columns, content column, cards, list rows, picture share) and scores each page pair from 0 to 1.

The scores support layout review. They are a layout result, not App acceptance, and they add to the reference screenshots and ordered sequences of the GUI evidence index rather than replacing them.

**Result: complete, and above the pass mark.**
- **The pairs:** all 22 requested pairs are scored. `layout_compare.py --json` reports `status: pass`, `complete: true`, `expected_pairs: 22`, `unscored_pages: []`.
- **The scores:** the average is **0.56** against the pass mark of 0.50, and 16 of the 22 pairs reach 0.50.
- **The report page:** open [report/index.html](report/index.html) from a checkout to see each pair side by side; GitHub shows HTML files as source. The page loads nothing from elsewhere.

**Before and after, against the same references in the same states:**

| Package | Average | Pairs ≥ 0.50 | Where |
| --- | ---: | ---: | --- |
| `f01de08`, pushed before this round | 0.34 | 6 | [before/layout-compare.txt](before/layout-compare.txt) |
| `5f55753` (pictures, full lists, address state, shared state, relative dates) | 0.34 | 6 | the first measurement of this round; it changed the content, not the frame the skill measures |
| `85f7514` | 0.56 | 16 | the measurement before the audit fixes: History 0.30, Home 0.51, New Releases 0.84 |
| **The final package** (covers on History rows and new-episode notices) | **0.56** | **16** | [layout-compare.txt](layout-compare.txt) |

**What `85f7514` changed in the layout:**
- the sidebar along the window's edge, a side rail, as on Spotify;
- Your Library as a grid of cards;
- search's All view with the top result beside four songs and a row of cards per kind;
- "More by" on the album page and the artist's songs on the artist page;
- History as a table, as Pocket Casts has it;
- Family plan, a member and Change plan on an account site outside the player, as Spotify's account pages are.

**What the final package changed.** The audit of this round found that History showed no pictures where Pocket Casts' history shows one per row. On the final package each History row and each new-episode notice shows its show's or album's cover, so the three pages that list them were measured again: History, Home (its "New for you" notices) and New Releases. The other 19 pages' facts came out byte-identical and are kept. New Releases moves from 0.84 to 0.79, because its rows now hold a picture and one text cell where they held two text cells; History and Home keep their scores.

**The album pair (2026-12-03).** The audit of this round found the album pair in different states: Spotify's reference was a single (1 song) and Tidepool's album has 7 songs. Tidepool has no single, so the reference is now the same artist's release nearest in size, the 6-song EP "Broken Memories" (the artist has no 7-song release). Only that reference was measured again; the other 21 references and all 22 of Tidepool's pages kept their facts (checked with `cmp`). The album pair moves from 0.20 to 0.79, and every package's average in the table above is against the new reference.

**On later packages.** Tidepool's pages were measured on `85f7514`, and History, Home and New Releases again on the final package. They were re-checked on the final package after it was committed; the GUI evidence index (`docs/validation/tidepool/evidence/README.md`) names that package and gives the comparison.

## Pairs and scores

**States.**
- **Tidepool's pages** are on the public Web Host, in the evaluation dataset, in Priya's account (the plan manager). Most are at the dataset clock, Tuesday 24 November 2026, 19:00 Pacific. The pairs marked *early* are in a second run at Friday 3 January 2025, 08:15 Pacific: the morning Priya opened her account, before any follow or notice, so her Notifications page and Up Next are empty, as the originals were.
- **The originals:**
  - Spotify's pages are signed out when public, and signed in (Spotify Free) when saved by the contributor.
  - Apple Podcasts' pages are public.
  - Pocket Casts' pages are signed in, saved by the contributor.

**Captions.** The original's URL is given for public pages. A saved signed-in page is named by its state, not its URL, because its address holds the account's private state. When each original was captured is under [How the references were taken](#how-the-references-were-taken).

| Pair | Original page and state | Tidepool route and state | `f01de08` | `5f55753` | **Final** |
| --- | --- | --- | ---: | ---: | ---: |
| search-all | Spotify search, https://open.spotify.com/search/field%20recordings, All | `#/search/harbor`, All | 0.20 | 0.20 | **0.56** |
| search-podcasts | The same search, Podcasts & Shows, 5 shows and more, https://open.spotify.com/search/field%20recordings/podcastAndEpisodes | `#/search/harbor/podcasts`, 1 show (**a different state**, below) | 0.15 | 0.15 | **0.14** |
| playlist | Spotify playlist Today's Top Hits, https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M | `#/playlist/pl-family-car`, a collaborative playlist | 0.60 | 0.60 | **0.64** |
| album | The same artist's 6-song EP "Broken Memories", the release nearest to Tidepool's 7 songs, https://open.spotify.com/album/7Exl3hREAY4tg3m06nkbys | `#/album/alb-marrow-2`, 7 songs | 0.71 | 0.71 | **0.79** |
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
| library-podcasts | Pocket Casts Podcasts in list view, 4 shows followed for the capture | `#/library/podcasts`, 4 followed shows | 0.04 | 0.05 | **0.15** |
| upnext-empty | Pocket Casts Up Next, nothing queued | `#/upnext`, *early*: empty | 0.14 | 0.15 | **0.27** |
| upnext | Pocket Casts Up Next, 3 episodes queued | `#/upnext`, 5 episodes | 0.46 | 0.46 | **0.74** |
| show-followed | Pocket Casts show page, 99% Invisible, followed | `#/show/show-harborhours`, followed | 0.50 | 0.53 | **0.84** |
| new-releases | Pocket Casts New Releases of the followed shows | `#/notifications/episodes`, New episodes | 0.53 | 0.53 | **0.79** |
| history | Pocket Casts History, one episode played | `#/history`, 50 of 391 sessions (**a different state**, below) | 0.07 | 0.07 | **0.30** |
| **Average (22 scored)** | | | **0.34** | **0.34** | **0.56** |

The `f01de08` and `5f55753` columns are those packages' facts compared with the same 22 references, `library-podcasts` included. Before that pair was added, the same two packages averaged 0.33 over 21 pairs, with the earlier album reference, a single. **Final** is `85f7514`'s facts with History, Home and New Releases measured on the final package.

**Same state.** Each pair compares the two pages in the same state, except two, marked above, whose states differ. The album pair is in the nearest state the originals offer: 6 songs against 7.
- **search-podcasts:** one of Tidepool's 8 shows matches "harbor", and Spotify's catalogue has five or more shows matching "field recordings".
- **history:** the Pocket Casts account had one played episode when it was saved, and Priya's history has 391 sessions.

**Notes on the pairs.**
- **Artist and song:** these are those of the first row of the playlist pair ("Babydoll"), as the capture list asks. They were read from that page on 2026-12-02.
- **Album:** that row's album is a single, so the pair uses the same artist's 6-song EP "Broken Memories", the release nearest to Tidepool's 7-song album. The artist's page lists singles, two 6-song EPs and a 14-song album; it was read on 2026-12-03.
- **Premium plans (`plan`):** the page shows its sections as they scroll into view. The capture script scrolls through it and back to the top before measuring; unscrolled, the skill finds only the hero. Its first 2400 px, which the skill measures, hold the hero and the introduction. The plan cards come further down the page, so they are not in this pair's facts.
- **Create playlist (`playlist-new`):** Spotify creates the playlist at once and opens it, empty, named "My Playlist #N". Tidepool asks for the name and sharing first, on Create playlist. Each is the page that "Create playlist" opens.
- **Two pairs share `#/plan`:** `plan` and `plan-change`. Tidepool has one Change plan page, where Spotify has a marketing page (Premium plans) and an account page (Manage your subscription).
- **Up Next on Pocket Casts** is a panel over the page. The skill measures the whole page under it, and its list facts are the panel's queued rows (1020 px wide, 3 cells).
- **Pocket Casts' Podcasts page (`library-podcasts`)** has a grid and a list view. The first save, a grid, had cover tiles below the skill's 150 px card minimum, so the skill could not score it; the page was saved again in list view, and that save is the reference.
- **"More alike the reference page …":** `layout_compare.py` adds this note to most pairs.
  - **What it says:** the Tidepool page is more like another original page, now most often a Pocket Casts or Apple Podcasts page, than its own.
  - **Why:** the skill finds a side rail on Tidepool's player pages and on Pocket Casts' and Apple's pages, but none on Spotify's web player, whose sidebar stops short of the window's edge.
  - **The states are right:** each pair's two pictures in the report show the intended pages and states.
- **Spotify's signed-out "Preview of Spotify" bar,** at the bottom of its public pages, is Spotify's own interface for a visitor and is kept.

## Where the pages differ

These explain the pairs below 0.50, from the structure tables in [layout-compare.txt](layout-compare.txt). Two of them compare pages in different states (search-podcasts and history; see "Same state" above); the others differ in content or view. None is a layout Tidepool lacks.

- **search-podcasts (0.14), a different state:** one of Tidepool's 8 shows matches "harbor", Harbor Hours. Spotify finds five shows for its search, a card grid. Tidepool's single show card and its episode list are laid out as Spotify lays out the same kind of results.
- **library-podcasts (0.15):** the reference is Pocket Casts' list view, one 1040 × 72 px row per show. Tidepool's Podcasts page is a cover grid, as in Pocket Casts' grid view, with four 154 × 211 px cards across. The list view was saved because the skill cannot score the grid's small tiles.
- **upnext-empty (0.27):** Pocket Casts' empty Up Next is a small box over the page, with too little text for a content column; Tidepool's empty Up Next is the page itself with its note.
- **plan (0.28):** Spotify's Premium plans is a marketing page, a hero and text. Tidepool has no marketing page; its Change plan is the account page that `plan-change` (0.70) compares with Spotify's own account page.
- **history (0.30), a different state:**
  - **The Pocket Casts save has one played episode**, so there is no list, and its content column starts off the page.
  - **Tidepool's table lists 50 sessions** in the same columns: the show's or album's cover, title and show, device, when it played, how far.
- **notifications (0.44):** both pages are empty. The skill finds Tidepool's side rail but none on Spotify's web player, so that fact agrees 0% on this and every other Spotify player pair.

## N/A rows

| Capture-list row | Status | Reason |
| --- | --- | --- |
| downloads | N/A as a pair | A downloads page exists only in the apps, not on Spotify's or Pocket Casts' web player, and the skill measures web pages only. A screenshot of Apple Podcasts for Mac's Downloaded library, empty because nothing was downloaded for it, is a reference picture beside EX3-FLIGHT step 1 in the GUI evidence index, blurred by [capture/refpics.py](capture/refpics.py). Pocket Casts' help article on automatic downloads is context only. |
| member-filter | N/A as a pair | On the Spotify Free account the explicit-content setting is in the desktop app's Settings, not in the web settings the skill measures. A screenshot of the desktop app's Settings (Explicit content, "Allow explicit content", left as it was) is a reference picture beside W5-PLAN step 1 in the GUI evidence index, blurred by [capture/refpics.py](capture/refpics.py). The filter itself is shown in the GUI evidence's sequences (Kai's filtered search, a member's filter switch). |
| family-manage, member-filter-family | N/A | Spotify's Family management page and a member's filter there need a Premium Family plan; the contributor's account is on Spotify Free. Account overview (`family`) is measured instead, as the account's plan page. |
| library-empty | Left out (optional row) | Pocket Casts' empty Podcasts page was saved, but the skill cannot score it (no content column, card grid or list). Tidepool's empty Podcasts page is in the GUI evidence (S4). |
| 390×844 references | Not promised | The approved proposal names no phone-width reference. |

## How the references were taken

- **Signed-in pages:** saved by hand in the contributor's Brave browser (Chromium), with "Save as, Webpage, Single File". Brave's built-in ad blocking may have removed ad slots from these pages:
  - **Spotify**, signed in on a Spotify Free account, on 2026-12-02 between 08:48 and 09:23 UTC: home, saved-tracks, library, playlist-new, notifications, family, plan-change;
  - **Pocket Casts**, signed in, on 2026-12-02 between 08:48 and 09:23 UTC: upnext-empty, upnext, show-followed, new-releases, history;
  - **Pocket Casts' Podcasts page** (`library-podcasts`), saved again in list view on 2026-12-02 between 19:26 and 19:33 UTC; the first save, a grid, is not used.

  **Changes made for the capture were undone afterwards:**
  - the shows followed and the songs liked for it;
  - the queued episodes;
  - the new playlist;
  - the History row;
  - Pocket Casts' view, set back to the grid.

  **Where the files are:** the MHTML files hold the account's name. They are kept outside the repository and are not published or quoted. Each pair's file name is in `reference.json`.
- **Public pages:** measured live, signed out, by the capture script on 2026-12-02 at 12:59 UTC (URLs above), except the album, whose reference (the EP) was measured on 2026-12-03 at 17:53 UTC; `reference.json` holds those facts. No site showed a bot check or queue.
- **The pictures, taken again with the final blur:** every original was measured again by the capture script on 2026-12-03 between 00:21 and 00:24 UTC, after the blur below was extended. A picture was replaced only where the new facts were byte-identical to the committed ones.
  - **The saved pages:** all 13 give the same facts. Their pictures came out byte-identical, except `show-followed`, which now blurs the host credit.
  - **The public pages:** 8 of the 9 gave byte-identical facts.
    - `search-all` and `search-podcasts` now blur the publisher credits, a playlist owner's name, and a person's name inside a show title. `search-all`'s live results had also moved on (a different top result), with the same layout. After the last two rules were added, these two pictures were taken once more, at 00:54 UTC, again with byte-identical facts.
    - On `playlist`, `artist`, `track` and `plan`, the live content had moved on with the same layout, so those pictures show the pages as they were then, at 00:21–00:24 UTC.
    - `album` (then the single) and `episode` came out byte-identical. The album's reference was later replaced by the EP, measured and pictured together on 2026-12-03 at 17:53 UTC.
  - **The Apple Podcasts show page (`show`):** its facts had changed, so it keeps the picture taken with its facts on 2026-12-02.
- **Removed before measuring** ([capture/measure.py](capture/measure.py), printed per pair as it runs):
  - an overlay the contributor's Brave browser added to the saved pages, from an extension or from Brave itself (the saved files do not say which): an empty body-level `<div>` drawing through a shadow root, a pill at the bottom and a coloured edge;
  - Pocket Casts' cookie banner, still open in the saved pages;
  - the OneTrust cookie layer of Spotify's live pages;
  - spotify.com's bar suggesting a country and language for the visitor's location.
- **Blurred after measuring** (pictures only; the facts and scores are as measured):
  - **Pictures:** every third-party picture (album, playlist, podcast and episode art, artist photos, avatars, CSS background pictures), the larger ones more strongly (an eighth of the smaller side, 16–60 px).
  - **The signed-in account:** its account button and every text holding its display name, and Pocket Casts' profile button. The script reads the name from the page's own account button at run time and never contains it.
  - **The account's own items:**
    - the liked songs, and the songs Spotify recommends from the account's listening on the new playlist;
    - the shows the account follows, on Pocket Casts' Podcasts list;
    - the episodes on the account's Pocket Casts pages (Up Next, History, New Releases, the followed show), where they carry the queue markers and progress;
    - Pocket Casts' player bar, which shows the episode in progress.
  - **People's names:**
    - the host on Pocket Casts' show page;
    - the publisher under each card of Spotify's search results, and the owner of a playlist there;
    - a person's name inside a show title ("… by <name>"), where only the name is blurred.
  - **Long texts:** descriptions and show notes of 160 characters or more, which name hosts, guests and credits.
  - **Kept readable:** titles (apart from a person's name in them), headings, news headlines, the originals' interface text, and the names of shows, albums, brands, bands and performers in listings.

  Tidepool's own pictures are original artwork and are not blurred.

## How the measurement was run

- **Skill:** `skills/env/skills/gui-layout-compare/scripts/` at `a53babc`, unmodified, with facts version 9. The capture script imports its `FACTS`, `CHALLENGE`, `load`, `shoot` and `shot_name`, and uses `layout_compare.py` and `layout_report.py`.
- **Browser:** Google Chrome 158.0.8127.107, headless, through Playwright 1.56.0 for Python (`channel="chrome"`). Viewport 1360×900, device scale factor 1, settle time 1500 ms after the skill's `load`. Lazy pictures are loaded before Tidepool's pictures are taken.
- **App:** Tidepool's GUI at commit `85f7514`, on the Web Host (`runtime/web/server.cjs`, `main` `a53babc`). Started with:
  - `node apps/tidepool/examples/web.cjs --port 4745 --run layout-after`;
  - `… --port 4746 --run layout-after-early --clock 2025-01-03T08:15:00-08:00`.

  Both are synthetic runs of the evaluation dataset in Priya's account. History, Home and New Releases were measured again on the final package the same way (runs `layout-batch` and `layout-batch-early`, the same ports) on 2026-12-03.
- **Before:** the facts of the pushed package `f01de08`, measured on 2026-12-02 at 12:59 UTC in the same states and on the same runtime: `git archive f01de08 apps/tidepool`, ports 4747 and 4748, runs `layout-before` and `layout-before-early`, without pictures.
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

**Run in steps.**
- **`85f7514`:** only the second command was run again.
- **`library-podcasts`:** the first command was run alone, with `LAYOUT_ONLY=library-podcasts`.
- **The album (2026-12-03):** the first command was run alone, with `LAYOUT_ONLY=album`, after `measure.py` named the EP.
- **The final package:** the second command was run again; the 3 pages whose facts changed (History, Home, New Releases) were merged with their pictures, and the other 19 kept their committed facts and pictures (their new facts were byte-identical).

In both cases the pictures were first put back under their capture names (`shots-ref/<name>`, `shots-app/<name>`: the names the report was built from). Then the comparisons and `finish.py` ran as above.

**Reproducing the result.**
- **The scores:** running the two `layout_compare.py` commands again on the committed facts files with `--no-report` reproduces `layout-compare.txt` and `before/layout-compare.txt` byte for byte. The text does not depend on the pictures. A run that should also write a report page needs `--report` with another folder, because the pictures now live in `report/`.
- **The pictures:** every `shot` path in `reference.json` and `candidate.json` resolves inside this folder, in `report/shots/`. `report/index.html` shows the 44 pictures of the 22 pairs and loads nothing from elsewhere.
- **Size:** 3.7 MB in 55 files, of which the 44 pictures in `report/shots/` are 3.5 MB.

## Coverage, and averages when pairs share a page

- **Original pages:** the 22 pairs measure 20 distinct original pages, all of them scored. Spotify search appears in 2 states (All, Podcasts & Shows), and Pocket Casts' Up Next in 2 (empty and 3 queued).
- **Tidepool:** they measure 16 of Tidepool's 18 routes, in 21 distinct states. `downloads` and `member` are N/A (above). Shared routes:
  - `#/plan` in 2 pairs;
  - `#/search`, `#/library`, `#/show`, `#/upnext` and `#/notifications` in 2 states each.
- **Averages now, over the 22 pairs:**
  - 0.56 over the pairs;
  - 0.57 averaging each original page's pairs first;
  - 0.57 averaging each Tidepool route's pairs first.

  For `f01de08` the three are 0.34, 0.35 and 0.37.

## Files

| File | What it is |
| --- | --- |
| `reference.json` | The facts of the 22 original pages; each `shot` is the picture in `report/shots/` |
| `candidate.json` | The facts of Tidepool's 22 pages: 19 at `85f7514` and History, Home and New Releases on the final package; each `shot` is the picture in `report/shots/` |
| `layout-compare.txt` | The scores and structure tables |
| `report/index.html`, `report/shots/` | The side-by-side report page and the 44 pictures |
| `before/candidate.json`, `before/layout-compare.txt` | The pushed package `f01de08`, measured the same way |
| `capture/measure.py` | Reaches each state, removes what is not the page, blurs, and measures with the skill's own functions |
| `capture/slim.sh` | The lossless picture optimisation |
| `capture/finish.py` | Stores each picture once (points `shot` at the report's copy, removes the capture folders) |
| `capture/refpics.py` | Makes the reference pictures that are not pairs, for the GUI evidence index: Spotify's delete-playlist confirmation (a saved page, cleaned and blurred as `measure.py` does), and Apple Podcasts for Mac's Downloaded library and Spotify's desktop Settings (screenshots, blurred in fixed rectangles) |
