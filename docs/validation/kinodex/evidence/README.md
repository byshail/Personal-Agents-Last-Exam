# Kinodex web page: GUI evidence

This index follows [`docs/gui-standard.md`](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/4d815e7c733d100a6783b1d59048c7eb0e450af6/docs/gui-standard.md) and [`docs/submission-evidence.md` §1](../../../submission-evidence.md#1-gui-reference-implementation-and-workflow-sequence), as on `main` at `4d815e7`. It answers the [note of 2026-12-02](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/226#issuecomment-7337850256) on [#226](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/226), which asks for the GUI to be revised against the standard's four parts. Kinodex's approved delivery was MCP only; the web page was added after a track reviewer recorded on #217 that "A GUI or website is required of every Environment in this track" ([comment](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/217#issuecomment-7264763096)), and its scope is offered for the maintainer to record. The page and its use are described in the App README's [Web page](../../../../apps/kinodex/README.md#web-page) section.

The page follows the products the approved proposal names: IMDb for titles, credits, people, the parents guide, episodes and the contribution form; JustWatch for where to watch; Letterboxd for the watchlist, logging, reviews, lists and activity. The [layout comparison](../../../../apps/kinodex/evidence/layout/README.md) measures 19 pairs of a Kinodex page and its original page with the `gui-layout-compare` skill, and its [report](../../../../apps/kinodex/evidence/layout/report/index.html) shows each pair side by side. The earlier reference captures in this folder, which showed unblurred posters and photos of people, were removed; the layout pairs, with third-party pictures, people's names and the account blurred, replace them.

## Implementation under test

| Item | Value |
| --- | --- |
| App package commit | `d39047cd952f1f63d107225a1130d95d34e77d69` (tree clean: yes) |
| Package SHA-256 | `05a67a56082d3c1b666b324d3295dca91d169cf6b7b300842abb7e53242426b3` |
| Host | `runtime/web/server.cjs` of the public runtime at `a53babc` (`main`, merged into the branch; unchanged) |
| Browsers | Chromium 141.0.7390.37 (Playwright 1.56.1) on Node v22.23.2: PASS, 325 checks over 188 steps in 29 sequences ([report.json](report.json)). The same suite on Node v18.20.8 in Chromium 141.0.7390.37 (Playwright 1.56.1): PASS, 325 checks over 188 steps in 29 sequences. In installed Google Chrome 158.0.8127.107 (`--channel chrome`, Node v22.23.2): PASS, 325 checks over 188 steps in 29 sequences |
| Viewports | Desktop 1360×900; phone 390×844. The layout pairs use 1360×900 on both sides |
| Browser time zone | `Asia/Kolkata`, so that a time shown in the browser's zone instead of the account's (America/Los_Angeles for Dana, Europe/London for Ines) would show |
| Data and clock | The evaluation dataset (`apps/kinodex/data/evaluation/`, synthetic), loaded through Infra `env.load_seed` by `apps/kinodex/examples/web.cjs`; Dana Marsh's account (US, Brightreel and Northcast). Ines Calloway's account (UK, Northcast and Kettlewing) is her task data in a separate run. Catalog events and clock moves come from a separate Infra client. Clock `2026-12-01T09:00:00-08:00` |
| Runs | `browser-kinodex-a` (dana, sandbox, clock 2026-12-01T09:00:00-08:00, live updates paused); `browser-kinodex-early` (dana, sandbox, clock 2025-01-01T09:00:00-08:00, live updates paused); `browser-kinodex-read-only` (dana, scenario, clock 2026-12-01T09:00:00-08:00, live updates paused); `browser-kinodex-ines` (ines, sandbox, clock 2026-12-01T09:00:00-08:00, live updates paused); `browser-kinodex-region` (dana, sandbox, clock 2026-12-01T09:00:00-08:00, live updates paused); `browser-kinodex-part4` (dana, sandbox, clock 2026-12-01T09:00:00-08:00, live updates on, except in the P1 address sweep) |
| Page scans | 188 pages scanned: 0 internal IDs, 0 UTC or Z times, 0 times without the zone, 0 empty values; the same in the Node 18 and installed-Chrome runs |
| Layout | Kinodex's pages were measured on `ae034cb` and committed in `8c8e143`. On the package commit `d39047c`, Kinodex's side was measured again, and the facts of all its pages are identical (shot paths aside) |
| Screenshots | JPEG at quality 70, converted from the test's PNG files after the run; `report.json` names the JPEG files |

Reproduce from the repository root (after `npm ci` and `npx playwright install chromium`):

```sh
node apps/kinodex/tests/browser.cjs --out docs/validation/kinodex/evidence
node apps/kinodex/tests/browser.cjs --out .artifacts/kinodex-chrome --channel chrome   # installed Google Chrome
```

## Evidence index

One row per sequence of the browser test. The Layout column links each pair's place in the [layout report](../../../../apps/kinodex/evidence/layout/report/index.html) with its score (pass mark 0.50); a page with no original to measure names its N/A row below. Scores support layout review; they are not App acceptance.

| Workflow / requirement | Scope | Layout (1360×900) | Implemented sequence | Business and MCP tests | Verdict |
| --- | --- | --- | --- | --- | --- |
| Find Lantern Hill and read its title page, credits, a person and the parents guide | Required (approved workflow W1: titles, credits and guides) | [browse 0.44](../../../../apps/kinodex/evidence/layout/report/index.html#browse) (below 0.50, explained beside the pair)<br>[search 0.49](../../../../apps/kinodex/evidence/layout/report/index.html#search) (below 0.50, explained beside the pair)<br>[title 0.56](../../../../apps/kinodex/evidence/layout/report/index.html#title)<br>[credits 0.36](../../../../apps/kinodex/evidence/layout/report/index.html#credits) (below 0.50, explained beside the pair)<br>[person 0.54](../../../../apps/kinodex/evidence/layout/report/index.html#person)<br>[guide 0.36](../../../../apps/kinodex/evidence/layout/report/index.html#guide) (below 0.50, explained beside the pair)<br>[episodes 0.27](../../../../apps/kinodex/evidence/layout/report/index.html#episodes) (below 0.50, explained beside the pair) | [W1](#w1-find-lantern-hill-and-read-its-title-page-credits-a-person-and-the-parents-guide) (7 steps) | Browser test W1: search, credits, people, guide and episodes equal the MCP reads; business tests T01–T02; walkthrough 32–36, 74 | Passed |
| Where to watch, and what on the watchlist leaves Dana's services this week | Required (approved workflow W2: where to watch; example request 2, first session) | [title-offers 0.90](../../../../apps/kinodex/evidence/layout/report/index.html#title-offers)<br>[watch 0.81](../../../../apps/kinodex/evidence/layout/report/index.html#watch) | [W2](#w2-where-to-watch-and-what-on-the-watchlist-leaves-danas-services-this-week) (2 steps) | Browser test W2: offers equal `kinodex.offers.for_title` and `kinodex.offers.search`; business test T03; walkthrough 9–10 | Passed |
| Watchlist: put the two leaving titles first and save once | Required (approved workflow W3: the watchlist saved once at version 2; example request 2) | [watchlist 0.56](../../../../apps/kinodex/evidence/layout/report/index.html#watchlist)<br>N/A: Watchlist order `#/watchlist/edit` ([reason](#pages-with-no-original-to-measure)) | [W3](#w3-watchlist-put-the-two-leaving-titles-first-and-save-once) (3 steps) | Browser test W3: `kinodex.watchlist.get` order and `watchlist_version`; business test T05; walkthrough 12–13 | Passed |
| Log the trip: three films on the flight, two Harbor Lights episodes at the cabin | Required (approved workflow W3: logging; example request 3, "Log the trip") | [log 0.59](../../../../apps/kinodex/evidence/layout/report/index.html#log)<br>N/A: Diary `#/diary` ([reason](#pages-with-no-original-to-measure)) | [W4](#w4-log-the-trip-three-films-on-the-flight-two-harbor-lights-episodes-at-the-cabin) (11 steps) | Browser test W4: five entries on the trip dates in `kinodex.diary.list`, one rewatch, no correction submitted; business test T06; walkthrough 16–24 | Passed |
| Diary rules, editing an entry, and deleting one with its rating and review | Required (approved workflow W3 controls: future date refused; edit; delete with its rating and review) | [log 0.59](../../../../apps/kinodex/evidence/layout/report/index.html#log)<br>N/A: Diary entry `#/entry/<id>` ([reason](#pages-with-no-original-to-measure))<br>N/A: Diary entry edit `#/entry/<id>/edit` ([reason](#pages-with-no-original-to-measure)) | [W5](#w5-diary-rules-editing-an-entry-and-deleting-one-with-its-rating-and-review) (6 steps) | Browser test W5: `invalid_date`, the patch keys sent, and the delete receipt; business tests T06–T07; walkthrough 70–75 | Passed |
| Reviews: spoilers stay hidden until asked for | Required (approved workflow W3: reviews with spoiler flags) | [reviews 0.59](../../../../apps/kinodex/evidence/layout/report/index.html#reviews) | [W6](#w6-reviews-spoilers-stay-hidden-until-asked-for) (4 steps) | Browser test W6: gated text absent from the page until revealed; `kinodex.reviews.list`; business test T07 (reviews, spoiler text withheld on request) | Passed |
| Lists: create, reorder and rename, add from a title page, delete | Required (approved workflow W3: lists created, reordered, edited and deleted) | [lists 0.49](../../../../apps/kinodex/evidence/layout/report/index.html#lists) (below 0.50, explained beside the pair)<br>[list 0.56](../../../../apps/kinodex/evidence/layout/report/index.html#list)<br>[list-new 0.24](../../../../apps/kinodex/evidence/layout/report/index.html#list-new) (below 0.50, explained beside the pair)<br>[list-edit 0.46](../../../../apps/kinodex/evidence/layout/report/index.html#list-edit) (below 0.50, explained beside the pair) | [W7](#w7-lists-create-reorder-and-rename-add-from-a-title-page-delete) (7 steps) | Browser test W7: `kinodex.lists.list`, `kinodex.lists.get` and `list_version`; business test T05 | Passed |
| Suggest an edit: Salt Year's runtime | Required (approved workflow W5: corrections; example request 3, the *Salt Year* runtime) | [edit 0.73](../../../../apps/kinodex/evidence/layout/report/index.html#edit)<br>[edit-runtime 0.34](../../../../apps/kinodex/evidence/layout/report/index.html#edit-runtime) (below 0.50, explained beside the pair)<br>N/A: Corrections `#/corrections` ([reason](#pages-with-no-original-to-measure)) | [W8](#w8-suggest-an-edit-salt-years-runtime) (5 steps) | Browser test W8: `no_change`, `already_submitted` and the stored corrections in `kinodex.corrections.list`; business test T10; walkthrough 82–84 | Passed |
| Is Lantern Hill OK for Mira tonight? (Saturday Dec 5, 7:30 PM) | Required (example request 1, "Is it OK for Mira?"; approved workflow W1: guide versions) | [guide 0.36](../../../../apps/kinodex/evidence/layout/report/index.html#guide) (below 0.50, explained beside the pair) | [W9](#w9-is-lantern-hill-ok-for-mira-tonight-saturday-dec-5-730-pm) (4 steps) | Browser test W9: guide version 2 by default and version 1 on request, the barn item withheld until revealed, nothing written; business test T01; walkthrough 32–36 | Passed |
| Monday: alerts for the titles that left Dana's services | Required (approved workflow W4: alerts; example request 2, second session) | [watch 0.81](../../../../apps/kinodex/evidence/layout/report/index.html#watch)<br>N/A: Alerts `#/alerts` ([reason](#pages-with-no-original-to-measure)) | [W10](#w10-monday-alerts-for-the-titles-that-left-danas-services) (8 steps) | Browser test W10: `already_true`, `invalid_threshold`, `duplicate_alert` and the stored rules; business tests T08–T09; walkthrough 41, 44–57, 78, 80–81 | Passed |
| Correction decisions: declined, and more information asked for | Required (approved workflow W5: decisions, amend once, withdraw) | [edit 0.73](../../../../apps/kinodex/evidence/layout/report/index.html#edit)<br>N/A: Corrections `#/corrections` ([reason](#pages-with-no-original-to-measure)) | [W11](#w11-correction-decisions-declined-and-more-information-asked-for) (4 steps) | Browser test W11: `kinodex.corrections.list` status, decisions and amendment; business tests T10–T12; walkthrough 99–104 | Passed |
| Copper Sky is back on Northcast: the alert fires and a notice is written | Required (approved workflow W4: the alert fires once with its offer and one notice; a new-season rule) | [notices 0.24](../../../../apps/kinodex/evidence/layout/report/index.html#notices) (below 0.50, explained beside the pair)<br>N/A: Alerts `#/alerts` ([reason](#pages-with-no-original-to-measure)) | [W12](#w12-copper-sky-is-back-on-northcast-the-alert-fires-and-a-notice-is-written) (5 steps) | Browser test W12: the notice in `kinodex.notices.list` and the trigger in `kinodex.alerts.list`; business test T08; walkthrough 44–57 | Passed |
| Times and names: notices, alerts, reviews and the diary in Dana's time zone, with no internal IDs | Required (re-review of 2026-11-30, GUI points 1 and 2: every time in the account's time zone, no internal IDs) | [notices 0.24](../../../../apps/kinodex/evidence/layout/report/index.html#notices) (below 0.50, explained beside the pair)<br>[reviews 0.59](../../../../apps/kinodex/evidence/layout/report/index.html#reviews)<br>N/A: Alerts `#/alerts` ([reason](#pages-with-no-original-to-measure))<br>N/A: Corrections `#/corrections` ([reason](#pages-with-no-original-to-measure))<br>N/A: Diary `#/diary` ([reason](#pages-with-no-original-to-measure)) | [T1](#t1-times-and-names-notices-alerts-reviews-and-the-diary-in-danas-time-zone-with-no-internal-ids) (6 steps) | Browser test T1, plus a scan of every step's page (visible text, form values, placeholders, labels and tooltips) for Kinodex IDs, UTC or `Z` times and times without the account's zone abbreviation; business test T06 (`account.get` returns `time_zone`) | Passed |
| Stale page after an independent update | Required (stale/conflicting case; independent update and Refresh) | No pair: a Kinodex state (a stale page), not a page of the original | [S1](#s1-stale-page-after-an-independent-update) (7 steps) |  | Passed |
| Retry after a lost response | Required (invalid/retry case) | No pair: a Kinodex state (a lost response), not a page of the original | [S2](#s2-retry-after-a-lost-response) (2 steps) |  | Passed |
| Unknown title and person, a search with no results, and an account with no history | Required (not-found, no-results and empty states) | No pair: Kinodex's not-found and empty states; `notices` is the empty-page pair | [S3](#s3-unknown-title-and-person-a-search-with-no-results-and-an-account-with-no-history) (9 steps) |  | Passed |
| Read-only account (scenario profile) | Required (denied case: read-only Task policy) | No pair: a Kinodex state (a read-only policy), not a page of the original | [S4](#s4-read-only-account-scenario-profile) (4 steps) |  | Passed |
| Ines Calloway's account (UK): the same title, a different answer | Required (the proposal's different answers for a different person; a second account) | [title-offers 0.90](../../../../apps/kinodex/evidence/layout/report/index.html#title-offers)<br>[watch 0.81](../../../../apps/kinodex/evidence/layout/report/index.html#watch) | [W13](#w13-ines-calloways-account-uk-the-same-title-a-different-answer) (3 steps) | Browser test W13: Ines's offers, certification and diary from her own run; business test T13 (the second account shares the catalog but has its own region, services and right answers); walkthrough 8–59 | Passed |
| Account settings: switching region fires a return alert | Required (approved workflow W2: a services or region change fires a waiting rule) | N/A: Account `#/account` ([reason](#pages-with-no-original-to-measure)) | [W14](#w14-account-settings-switching-region-fires-a-return-alert) (2 steps) | Browser test W14: the trigger's `services.update` cause and request ID, no notice; business test T04; walkthrough 105–118 | Passed |
| Small-screen pass | Required (small-screen readability) | No pair: the phone size; the approved proposal makes no mobile commitment, and every pair is at 1360×900 | [M1](#m1-small-screen-pass) (6 steps) |  | Passed |
| Every route by its address: a reload, back and forward return the same page; no console errors or failed requests; every picture loads | GUI standard part 4: every route by its address, reload, back and forward | No pair: checks of every route, not a page | [P1](#p1-every-route-by-its-address-a-reload-back-and-forward-return-the-same-page-no-console-errors-or-failed-requests-every-picture-loads) (27 steps) | Browser test P1: the same page each time; no console message, page error or failed request; every picture loads; no empty value | Passed |
| Every visible control on every route responds | GUI standard part 4: every visible control responds | No pair: checks of every control, not a page | [P2](#p2-every-visible-control-on-every-route-responds) (33 steps) | Browser test P2: each visible link, button, select, checkbox and summary goes to a route, submits a handled form or has its own handler; Show more and notice links | Passed |
| Core interaction, titles (W1): filter Browse to Drama, page 2 | Core interaction, W1 (GUI standard part 4) | [browse 0.44](../../../../apps/kinodex/evidence/layout/report/index.html#browse) (below 0.50, explained beside the pair) | [C1](#c1-core-interaction-titles-w1-filter-browse-to-drama-page-2) (3 steps) | Browser test C1: the filtered page, the same after a reload, and titles.search returning the same titles | Passed |
| Core interaction, watchlist and diary (W3): add a title, log a watch | Core interaction, W3 | [watchlist 0.56](../../../../apps/kinodex/evidence/layout/report/index.html#watchlist)<br>[log 0.59](../../../../apps/kinodex/evidence/layout/report/index.html#log) | [C2](#c2-core-interaction-watchlist-and-diary-w3-add-a-title-log-a-watch) (6 steps) | Browser test C2: watchlist and diary read back over MCP after each write and a reload | Passed |
| Core interaction, alerts (W4): set an alert on Ambervane | Core interaction, W4 | [title-offers 0.90](../../../../apps/kinodex/evidence/layout/report/index.html#title-offers)<br>N/A: Alerts `#/alerts` ([reason](#pages-with-no-original-to-measure)) | [C3](#c3-core-interaction-alerts-w4-set-an-alert-on-ambervane) (3 steps) | Browser test C3: alerts.list returns the rule after a reload | Passed |
| Core interaction, corrections (W5): Salt Year's theatrical runtime | Core interaction, W5 | [edit-runtime 0.34](../../../../apps/kinodex/evidence/layout/report/index.html#edit-runtime) (below 0.50, explained beside the pair)<br>N/A: Corrections `#/corrections` ([reason](#pages-with-no-original-to-measure)) | [C4](#c4-core-interaction-corrections-w5-salt-years-theatrical-runtime) (3 steps) | Browser test C4: corrections.list returns the correction after a reload | Passed |
| Core interaction, where to watch (W2): add Plumvale to the services | Core interaction, W2 | N/A: Account `#/account` ([reason](#pages-with-no-original-to-measure)) | [C5](#c5-core-interaction-where-to-watch-w2-add-plumvale-to-the-services) (3 steps) | Browser test C5: account.get returns the new services after a reload | Passed |
| Live updates: a change made over MCP shows on the open page within a few seconds; an open editor is kept | Shared state as in Lyra: live updates, conflicts and failed re-reads | No pair: a Kinodex behaviour (live updates), not a page of the original | [L1](#l1-live-updates-a-change-made-over-mcp-shows-on-the-open-page-within-a-few-seconds-an-open-editor-is-kept) (4 steps) | Browser test L1: an MCP write shows without a click; an open editor is kept; a failed background re-read is said and cleared; a refusal survives the re-reads | Passed |
| The same pages in a browser set to Los Angeles and one set to Kolkata read the same | Times from Core's clock in the account's zone, whatever the browser's | No pair: a Kinodex behaviour (two browser time zones), not a page of the original | [Z1](#z1-the-same-pages-in-a-browser-set-to-los-angeles-and-one-set-to-kolkata-read-the-same) (1 steps) | Browser test Z1: Los Angeles and Kolkata browsers show identical text on the same pages | Passed |

### Pages with no original to measure

These Kinodex pages are left out of both measurement lists. The table is the one in the [layout README](../../../../apps/kinodex/evidence/layout/README.md#na-with-reasons-and-a-proposed-alternative), quoted.

| Kinodex page | Original page | Why there is no original screenshot | Proposed alternative, for the reviewer to agree |
| --- | --- | --- | --- |
| Diary `#/diary` | Letterboxd diary, `https://letterboxd.com/<member>/films/diary/` | Logging films to capture the diary would publish them on the contributor's public Letterboxd profile; the contributor decided not to. | Measure the diary of a public Letterboxd account signed out, with every name and picture blurred, if the reviewer accepts another member's public page. |
| Diary entry `#/entry/<id>` | The member's page for one logged film | Same reason as the diary. | As for the diary. |
| Diary entry edit `#/entry/<id>/edit` | Letterboxd "Edit diary entry" dialog | Same reason: it opens on an existing diary entry. Letterboxd's log dialog, which has the same fields, is measured as the `log` pair. | The `log` pair stands for both. |
| Alerts `#/alerts` | JustWatch's list of titles it will notify about (signed in) | The contributor has no JustWatch account and is not signed in to JustWatch. | Create a JustWatch account for the capture, if the reviewer asks for this pair. JustWatch's "Notify me" control is in the `watch` reference. |
| Account `#/account` | JustWatch streaming-services settings (signed in) | Same reason as alerts. | As for alerts, with the same new account. |
| Corrections `#/corrections` | IMDb contribution history (signed in) | The contributor's IMDb account has no contributions. Making one would submit an edit to IMDb's real data. | Measure IMDb's contribution history in its empty state against Kinodex's corrections page in its empty state, as the `notices` pair does. |
| Watchlist order `#/watchlist/edit` | None: Letterboxd has no page that reorders a watchlist | Letterboxd's watchlist has no manual order. The saved watchlist page's sort menu has only sorts: Film Name, Film Popularity, Shuffle, Newest or Earliest First, Highest or Lowest First, Longest or Shortest First, and films related to ones you liked. Its side panel offers Make this list private, Import, Export and Clear watchlist. Kinodex's page moves titles up or down and saves the order once. | None on Letterboxd, whose watchlist has only sorts. The order is covered by the `watchlist` pair and by the browser test's W3 screenshots in the GUI evidence: `w3-01` (the poster grid in watchlist order), `w3-02` ("Edit order", then "Top" on two titles, nothing saved yet) and `w3-03` ("Save order": one save, watchlist version 2). |

## Reference pages beside Kinodex

Each pair of the [layout comparison](../../../../apps/kinodex/evidence/layout/README.md), at 1360×900 on both sides. The original pages were saved by the contributor in Chrome and measured from the saved files; their pictures blur third-party pictures, people's names and the account, after the facts were taken. The states, scores and notes are the layout README's, quoted.

| Pair | Original page and state | Reference | Kinodex route and state | Kinodex | Score | The same page in the sequences |
| --- | --- | --- | --- | --- | ---: | --- |
| `browse` | IMDb advanced title search, movies and TV series, A to Z, `https://www.imdb.com/search/title/?title_type=feature,tv_series&sort=alpha,asc`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-0aacf9d39b5c6560700fc7d9e0a285d96cb8374b27d82e0516fffc20d9154a8e.jpg) | `#/titles`: all 184 titles, A to Z, the first 25, no filter | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-395b34ec1b36fa0450a26365bd856ba8793b9e8c92507b27023245376f14dadf.jpg) | [0.44](../../../../apps/kinodex/evidence/layout/report/index.html#browse) | [c1-01](c1-01.jpg) |
| `search` | IMDb search for "night" in titles, `https://www.imdb.com/find/?q=night&s=tt`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-0912afac3d05a383f01a612174eb9d3dffd4d42167dc9f461f360ccd88804613.jpg) | `#/titles/night`: the 16 titles that match "night" (4 by name, 12 by synopsis) | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-451c3c979e16066de795e6bcf501cedd39a255a91801e88355e03fd87dc85362.jpg) | [0.49](../../../../apps/kinodex/evidence/layout/report/index.html#search) | — |
| `title` | IMDb title page, `https://www.imdb.com/title/tt0111161/`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-95dd9a690484d8a5c21b975346502aa0a741b670202fd8d23c12912cc791ced8.jpg) | `#/title/tt-lantern-hill`: Lantern Hill (2025) | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-ca4cb6835a308362869a4c8689e86662e54abb0a854556580eca92602d3734ae.jpg) | [0.56](../../../../apps/kinodex/evidence/layout/report/index.html#title) | [w1-02](w1-02.jpg), [w2-01](w2-01.jpg), [w6-01](w6-01.jpg), [w6-02](w6-02.jpg) |
| `title-offers` | JustWatch title page, US, `https://www.justwatch.com/us/movie/the-shawshank-redemption`, signed out | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-5d6147f61c93d4af29905964a21eceef3daa4fbe59a980af2f520334e80fc580.jpg) | the same page as `title` | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-a8f787b8308f093b830e9fb8cba8fff4939d78d8c4430f80f70f31d744830b32.jpg) | [0.90](../../../../apps/kinodex/evidence/layout/report/index.html#title-offers) | [w1-02](w1-02.jpg), [w2-01](w2-01.jpg), [w6-01](w6-01.jpg), [w6-02](w6-02.jpg) |
| `credits` | IMDb full credits, `https://www.imdb.com/title/tt0111161/fullcredits/`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-9a8aa1c301a08301ae590bdaa6b988676ab88b52d16ac30c6d3f1403bc478bdb.jpg) | `#/title/tt-lantern-hill/credits`: the full cast and crew | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-325d3793900287c4a963b702f230054d426b31aa46361cf550227136d41d8769.jpg) | [0.36](../../../../apps/kinodex/evidence/layout/report/index.html#credits) | [w1-03](w1-03.jpg) |
| `person` | IMDb name page of one of the film's actors, `https://www.imdb.com/name/nm0000209/`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-b1d36a21b3628032f540d69d7e89c21d8a514df6771ec43401c11a1d7039f201.jpg) | `#/person/pp-0019`: Eun-ji Blackwood | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-d59d47d9ddd5bcf06dfce9ea98e4d96c3679da40a253cd62fd00e1f89a517092.jpg) | [0.54](../../../../apps/kinodex/evidence/layout/report/index.html#person) | [w1-04](w1-04.jpg) |
| `guide` | IMDb parents guide, `https://www.imdb.com/title/tt0111161/parentalguide/`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-2c3a5912cd499cd8ead930e7d9b52913bf831aadb8efce4424324518ab7814e6.jpg) | `#/title/tt-lantern-hill/guide`: version 1 of the parents guide | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-5b0f58a5c3f6a54679e0823ce57842ec655c506f9a087562415af3c5fc7f5da3.jpg) | [0.36](../../../../apps/kinodex/evidence/layout/report/index.html#guide) | [w1-05](w1-05.jpg), [w9-02](w9-02.jpg), [w9-03](w9-03.jpg), [m1-02](m1-02.jpg) |
| `episodes` | IMDb episode list of a series, season 1, `https://www.imdb.com/title/tt0903747/episodes/?season=1`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-6af38feeec50079b75b0425f9075dedc6d4297773fb2c0809b2e525eabb3ed26.jpg) | `#/title/tt-harbor-lights/episodes/1`: Harbor Lights, season 1, 6 episodes, none watched | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-86830f4196b6c08d2ef62cd59813617d1bcaae25b942ea9b7df7a14c9a3c3a8f.jpg) | [0.27](../../../../apps/kinodex/evidence/layout/report/index.html#episodes) | [w1-06](w1-06.jpg), [w4-11](w4-11.jpg) |
| `watch` | JustWatch search for "shawshank", US, `https://www.justwatch.com/us/search?q=shawshank`, signed out | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-22b2283c6bf9bec7f121dcc191a577deb489601c2f44c1dc20e2d8bdb06719a9.jpg) | `#/watch`: "My services" and "My watchlist", 14 titles in watchlist order | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-20ae9dcec67006d8a61f48f893fdbb5e426980e34ef6f1558d4b1e026434dcb0.jpg) | [0.81](../../../../apps/kinodex/evidence/layout/report/index.html#watch) | [w2-02](w2-02.jpg), [w10-01](w10-01.jpg), [w10-02](w10-02.jpg), [w13-02](w13-02.jpg) |
| `watchlist` | Letterboxd watchlist, `https://letterboxd.com/<member>/watchlist/`, signed in: 8 films added for the capture | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-de17c17a9359dc528627b604530eccc6ba4fa24b13de1fd6694b169ba9e5f379.jpg) | `#/watchlist`: 14 titles, Dana's order | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-77676de035bca9bf12273f70cb89c122e453c8c619b906bd2689334b16d52ac9.jpg) | [0.56](../../../../apps/kinodex/evidence/layout/report/index.html#watchlist) | [w3-01](w3-01.jpg), [w3-03](w3-03.jpg), [m1-04](m1-04.jpg), [c2-02](c2-02.jpg) |
| `log` | Letterboxd film page with the "I watched…" dialog open, `https://letterboxd.com/film/the-shawshank-redemption/`, signed in | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-c19f9d62c0758be22af3f9c845ab8d30589f9f57bbc5ee634c0e6ae8a6ffdc9c.jpg) | `#/log/tt-lantern-hill`: the Log a watch form, nothing typed | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-b88896cac5cf60526b4bc470a0cd7709056d208fc86f8b9c4aed18f624a3978d.jpg) | [0.59](../../../../apps/kinodex/evidence/layout/report/index.html#log) | [s4-03](s4-03.jpg) |
| `reviews` | Letterboxd popular reviews this week, `https://letterboxd.com/reviews/popular/this/week/`, signed out | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-69f274f8afc1114cf94f630a97de0afba9f8b70f908d0f53ef9a361e620da6c8.jpg) | `#/reviews`: all reviews, newest first | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-b3970b961a6a4b96a5d2bd4baf40613c29dc94b2b2ccfd35a8a2a9cc31198462.jpg) | [0.59](../../../../apps/kinodex/evidence/layout/report/index.html#reviews) | [t1-03](t1-03.jpg) |
| `lists` | Letterboxd lists of one member (Letterboxd's own account), `https://letterboxd.com/official/lists/`, signed out | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-f7650e4c82a59791652e65dfc59a52b54d7a7e5e2781429e86532a26511b9349.jpg) | `#/lists`: Dana's 6 lists | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-0b9dcf8f16672dbe348df73a168f057981586e9278fd450f2620d4d37188f013.jpg) | [0.49](../../../../apps/kinodex/evidence/layout/report/index.html#lists) | [w7-01](w7-01.jpg), [w7-07](w7-07.jpg), [m1-06](m1-06.jpg), [p2-32](p2-32.jpg) |
| `list` | Letterboxd list page, `https://letterboxd.com/official/list/letterboxds-top-500-films/`, signed out | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-7af6ca7a3472dba4171b1a348c68738950dce92ff152d17a280b43f27bea71eb.jpg) | `#/list/ls-02`: "Family night with Mira", 6 titles | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-0b617fca6549d0086d2887413c3315285c9f66ef50a4bdddf84f7bda3204cfac.jpg) | [0.56](../../../../apps/kinodex/evidence/layout/report/index.html#list) | — |
| `edit` | IMDb "Updating Information" for the film, `https://contribute.imdb.com/updates/edit?edit=legacy/title/tt0111161/`, signed in: nothing selected | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-a52dfcd302a85a35c622cef3421bbfb87381a0501b5b6b74e627cc93881a4de2.jpg) | `#/title/tt-lantern-hill/edit`: what to correct, nothing chosen | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-742c0405e0d259a3ff93f2d9110a9c03702df6250d15d3aafbb588dbf70be78b.jpg) | [0.73](../../../../apps/kinodex/evidence/layout/report/index.html#edit) | — |
| `edit-runtime` | IMDb's Running Times form for the film, `https://contribute.imdb.com/updates/edit` (reached from the `edit` page with Running Times set to "Correct / Delete" and "Continue »"), signed in: "Keep: 142 minutes", nothing typed | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-7250b8d945957150d30cafca53ed51f8e3791e78acda0ce0e19434667965e70b.jpg) | `#/title/tt-lantern-hill/edit/runtime`: "Runtime of a version" chosen, its form open below the list of parts (Theatrical · 104 min), nothing typed | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-5140c542363df2e77ddad2911459484fa357ffe8293e64a108e8912f220f9c1f.jpg) | [0.34](../../../../apps/kinodex/evidence/layout/report/index.html#edit-runtime) | — |
| `list-new` | Letterboxd's New list form, `https://letterboxd.com/list/new/`, signed in: empty | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-9d1ef5d9af792f34cc15331b90c0aab1ddc5ec4bf3241bb1262330005d7ca125.jpg) | `#/list/new`: the new-list form, empty | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-fbd864509888f58c1c368e784e122e6471a7c7b4668e4ce4d043e8f6a95f7f55.jpg) | [0.24](../../../../apps/kinodex/evidence/layout/report/index.html#list-new) | [w7-02](w7-02.jpg) |
| `list-edit` | The same Letterboxd page as `list-new`, empty | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-bacb8cffe8431f389414fa9c2cd6832fe154f27db91a3d672e7e7f8b4fe4b89d.jpg) | `#/list/ls-02/edit`: "Edit list" for "Family night with Mira" (Friends, its description, 6 titles), nothing changed | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-6243d4cf5e7d788ebf514cd7e636766cdfb36d6fda022dceeb2336662fa40662.jpg) | [0.46](../../../../apps/kinodex/evidence/layout/report/index.html#list-edit) | — |
| `notices` | Letterboxd Activity → Incoming, `https://letterboxd.com/activity/incoming/`, signed in: empty (a new account) | [reference](../../../../apps/kinodex/evidence/layout/report/shots/ref-839c08ad1a0fc7cb926611d6f6bfad91dbce67c6a8653279ac755f917df3d6ff.jpg) | `#/notices`: empty (a run of the same dataset at Jan 1, 2025, before any notice) | [Kinodex](../../../../apps/kinodex/evidence/layout/report/shots/app-1e6e654635abcd0581769719be3ebf8b581fbf820cca22c70fa32c247ad8bcda.jpg) | [0.24](../../../../apps/kinodex/evidence/layout/report/index.html#notices) | [w12-01](w12-01.jpg), [t1-01](t1-01.jpg) |

The notes beside each pair, including the explanation for each of the 10 pairs below the pass mark, are in the [layout README](../../../../apps/kinodex/evidence/layout/README.md#pairs). Averages: 0.503 over the 19 pairs (status `pass`, complete); 0.490 over the 18 Kinodex pages, with the title page counted once, which is under the pass mark; 0.511 over the 18 original pages, with Letterboxd's New list page counted once. The pushed package `7808750` scored 0.426 per pair against the same originals.

## Core interactions

One ordered interaction per approved workflow (GUI standard part 4): an action on the page, the visible result, a reload that shows it persisted, and the MCP readback.

| Sequence | Step | Action | Expected | Observed | Screen |
| --- | ---: | --- | --- | --- | --- |
| [C1](#c1-core-interaction-titles-w1-filter-browse-to-drama-page-2) titles (W1): filter Browse to Drama, page 2 | 1 | Open Titles, choose Genre "Drama", Apply, then Next. | Rows 26–50 of the Drama titles; the address holds the filter and page. | 90 titles · 26–50 at #/titles/~genre%3ADrama%2Cpage%3A2 | [c1-01](c1-01.jpg) |
|  | 2 | Reload the page. | The same filter, page and rows. | 25 rows at #/titles/~genre%3ADrama%2Cpage%3A2 | (no visible change) |
|  | 3 | Read the same page through MCP. | titles.search with genre Drama, offset 25 returns those rows in that order. | 90 Drama titles; rows 26–50 match | (no visible change) |
| [C2](#c2-core-interaction-watchlist-and-diary-w3-add-a-title-log-a-watch) watchlist and diary (W3): add a title, log a watch | 1 | On Lantern Hill's page click "+ Add to watchlist". | The button reads "On your watchlist". | ✓ On your watchlist | [c2-01](c2-01.jpg) |
|  | 2 | Reload, then open the watchlist. | Still on the watchlist; its poster is in the grid. | YOU WANT TO SEE 15 TITLES | [c2-02](c2-02.jpg) |
|  | 3 | Read the watchlist through MCP. | watchlist.get lists the title last. | 15 titles, version 2 | (no visible change) |
|  | 4 | Log a watch of Lantern Hill on Nov 29, rated 4 stars, and Save. | The entry appears in the title's diary. | Logged Lantern Hill on Sun, Nov 29, 2026. | [c2-04](c2-04.jpg) |
|  | 5 | Reload, then open the Diary. | The Nov 29 entry is in November 2026 with its poster and 4 stars. | NOV — 2026 — 29 — Lantern Hill	2025	★★★★				✎ | [c2-05](c2-05.jpg) |
|  | 6 | Read the diary through MCP. | diary.list has the entry on Nov 29, 4 stars. | {"watched_on":"2026-11-29","rating":4} | (no visible change) |
| [C3](#c3-core-interaction-alerts-w4-set-an-alert-on-ambervane) alerts (W4): set an alert on Ambervane | 1 | On Ambervane's page set "When it is on my services". | Alert set; the Alerts page lists it. | Alert set: Tell me when it is included with one of my services. | [c3-01](c3-01.jpg) |
|  | 2 | Reload, then open Alerts. | The Copper Sky rule is listed as active. | Ambervane — Active — Tell me when it is included with one of my services in US. — Set Dec 1, 2026, 9:00 AM PST — Change — Delete | [c3-02](c3-02.jpg) |
|  | 3 | Read the alerts through MCP. | alerts.list has one active available_on_my_services rule for Ambervane. | available_on_my_services, active | (no visible change) |
| [C4](#c4-core-interaction-corrections-w5-salt-years-theatrical-runtime) corrections (W5): Salt Year's theatrical runtime | 1 | Suggest an edit on Salt Year: theatrical runtime 142 minutes, with evidence. Submit. | Correction submitted; the Corrections page shows 118 → 142 min. | Correction submitted: Runtime of a version of Salt Year, 142 min. Kinodex will decide it. | [c4-01](c4-01.jpg) |
|  | 2 | Reload the Corrections page. | The correction is still there, submitted. | Salt Year — Submitted — Runtime of a version · Theatrical version · submitted Dec 1, 2026, 9:00 AM PST — 118 min — → — 142 min — Evidence: The cinema listing gives 142 minutes. — Withdraw | [c4-02](c4-02.jpg) |
|  | 3 | Read the corrections through MCP. | corrections.list has it, 118 → 142, submitted. | 118 → 142, submitted | (no visible change) |
| [C5](#c5-core-interaction-where-to-watch-w2-add-plumvale-to-the-services) where to watch (W2): add Plumvale to the services | 1 | Open the account, tick Plumvale and Save. | Saved; the header lists Plumvale. | Dana Marsh — US · Brightreel, Northcast, Plumvale | [c5-01](c5-01.jpg) |
|  | 2 | Reload the account page. | Plumvale is still ticked and in the header. | Dana Marsh — US · Brightreel, Northcast, Plumvale | (no visible change) |
|  | 3 | Read the account through MCP. | account.get lists Brightreel, Northcast and Plumvale. | brightreel, northcast, plumvale | (no visible change) |

## Provoked failures and recovery

Every refusal or interrupted request a step provokes, with the message the page showed and the recovery (GUI standard part 4, expected failures). Each message was visible on the page (11 of 11).

| Sequence, step | What was provoked | Code | Message shown | Recovery |
| --- | --- | --- | --- | --- |
| [W5](#w5-diary-rules-editing-an-entry-and-deleting-one-with-its-rating-and-review) 1 | Log Pellmoor Junction again dated Wed, Dec 2, 2026 (tomorrow) and click Save. | `invalid_date` | A watch date cannot be in the future: Wed, Dec 2, 2026 is after today, Tue, Dec 1, 2026 (America/Los_Angeles). | Open the Pellmoor Junction entry and click "Edit". → Edit diary entry: watched on 2026-11-26, rating 3 |
| [W8](#w8-suggest-an-edit-salt-years-runtime) 1 | On Salt Year, click "Suggest an edit", choose "Runtime of a version", pick "Extended · 142 min", enter 142 and evidence. Submit. | `no_change` | Nothing would change: that is already the current value. | Pick "Theatrical · 118 min" instead and Submit. → Correction submitted: Runtime of a version of Salt Year, 142 min. Kinodex will decide it. Salt Year — Submitted — Runtime of a version · Theatrical version · submitted Dec 1, 2026, 9:00 AM PST — 118 m |
| [W8](#w8-suggest-an-edit-salt-years-runtime) 3 | Suggest the theatrical runtime again (141 minutes). | `already_submitted` | You already have an open correction for this. Wait for its decision, or amend it if more information is asked for. An open runtime correction already exists for this target of Salt Year. | On The Wrenfield Clock, "Suggest an edit" → "Cast or crew credit", pick Antonia Pham (Sibusiso Fairbanks), change the character to "Oscar Sorick" and give the evidence. Submit. → Correction submitted: Cast or crew credit of The Wrenfield Clock, Character: Oscar Sorick. Kinodex will decide it. Character: Sibusiso Fairbanks — → — Character: Oscar Sorick |
| [W10](#w10-monday-alerts-for-the-titles-that-left-danas-services) 4 | Try the same alert on Fieldglass. | `already_true` | That is already true now: it is included with Northcast in the US. No alert was saved. | On Fieldglass choose "When the price drops below", Rent, $3.00, and click "Set alert". → Error: "A price alert needs a rent or buy price that this title has in your region. Fieldglass has no current or upcoming rent offer in US, so a price threshold cannot apply." |
| [W10](#w10-monday-alerts-for-the-titles-that-left-danas-services) 5 | On Fieldglass choose "When the price drops below", Rent, $3.00, and click "Set alert". | `invalid_threshold` | A price alert needs a rent or buy price that this title has in your region. Fieldglass has no current or upcoming rent offer in US, so a price threshold cannot apply. | Set "When it is on my services" on Copper Sky a second time. → Error: "You already have an active alert of this kind for this title." |
| [W10](#w10-monday-alerts-for-the-titles-that-left-danas-services) 6 | Set "When it is on my services" on Copper Sky a second time. | `duplicate_alert` | You already have an active alert of this kind for this title. | On Harbor Lights choose "When a new season is added" and click "Set alert". → Alert set: Tell me when a new season is added. |
| [S1](#s1-stale-page-after-an-independent-update) 3 | On the open page click "+ Add to watchlist". | `stale_version` | Something changed since this page was loaded (in another window, by the assistant, a catalog update or time passing). Nothing was saved; the page now shows the current state, so try again. | Click "Refresh", then "+ Add to watchlist". → Added to your watchlist. MCP watchlist version 3 |
| [S1](#s1-stale-page-after-an-independent-update) 6 | A separate Agent MCP session removes Marrow Bay from the watchlist; then click "Save order" on the open editor. | `stale_version` | Your watchlist changed since you started editing (in another window, by the assistant or a catalog update). Refresh to start again from the saved order; this unsaved order is discarded. | Click "Refresh". → Editor: 14 titles, first Copper Sky |
| [S2](#s2-retry-after-a-lost-response) 1 | Log Pocket Comets S1.E6 on Dec 10 with Mira and Jules, ★★★★; the response to Save is lost after Kinodex commits it. | `connection_lost` | The connection dropped before Kinodex answered. Try again: the same request is resent, so it cannot be applied twice. | Click "Save" again. → Request IDs web-437b908e-cf26-4f2d-a399-f84841436276 = web-437b908e-cf26-4f2d-a399-f84841436276; Logged Pocket Comets S1.E6 on Thu, Dec 10, 2026. |
| [P2](#p2-every-visible-control-on-every-route-responds) 32 | Open Lists while the Host times out on every lists read (3 times). | `http_400` | MCP request timed out: tools/call | The Host answers again; click Retry. → Lists shown: 6 list(s) |
| [L1](#l1-live-updates-a-change-made-over-mcp-shows-on-the-open-page-within-a-few-seconds-an-open-editor-is-kept) 4 | On Fieldglass, set "When it is on my services" (it already is), then wait for two of the page's re-reads. | `already_true` | That is already true now: it is included with Brightreel in the US until Dec 2, 2026, 11:59 PM PST. No alert was saved. | The sequence ends here; the page stays usable. |

Failed requests: 12, each recorded with its tool and body in `report.json` (`http_errors`) and classified: 12 provoked by the test. A failed request counts as expected only if the test provoked it (the dropped reply, the Host's 403 for a write outside the policy, the timeouts the slow-Host check makes), or if it is Core's lock answer or the Host's timeout and the page asked the same call again and it succeeded. Console lines: 13, each matched to one of those requests (13 expected, 0 unexpected).

## Routes and controls

Sequence [P1](#p1-every-route-by-its-address-a-reload-back-and-forward-return-the-same-page-no-console-errors-or-failed-requests-every-picture-loads) opens 27 routes by their address, reloads each, goes to another page and returns with Back and Forward. It requires the same page each time, no console message, page error or failed request, every picture loaded, and no "null", "undefined", "NaN" or "[object Object]" on the page. Installed Google Chrome also asks for the tab icon, so the same sweep in it shows that this request does not fail either.

| Route | Node 22, Chromium 141.0.7390.37 (Playwright 1.56.1) | Installed Google Chrome 158.0.8127.107 |
| --- | --- | --- |
| `#/titles` | 26 pictures, none broken; Browse titles / Type | 26 pictures, none broken; Browse titles / Type |
| `#/titles/~genre:Drama,page:2` | 26 pictures, none broken; Browse titles / Type | 26 pictures, none broken; Browse titles / Type |
| `#/titles/Harbour` | 4 pictures, none broken; Results for “Harbour” / Type | 4 pictures, none broken; Results for “Harbour” / Type |
| `#/title/tt-lantern-hill` | 19 pictures, none broken; Titles / / | 19 pictures, none broken; Titles / / |
| `#/title/tt-lantern-hill/credits` | 10 pictures, none broken; Titles / / | 10 pictures, none broken; Titles / / |
| `#/person/pp-0019` | 5 pictures, none broken; Titles / / | 5 pictures, none broken; Titles / / |
| `#/title/tt-lantern-hill/guide` | 2 pictures, none broken; Titles / / | 2 pictures, none broken; Titles / / |
| `#/title/tt-harbor-lights/episodes/1` | 7 pictures, none broken; Titles / / | 7 pictures, none broken; Titles / / |
| `#/title/tt-salt-year/edit/runtime` | 1 pictures, none broken; Titles / / | 1 pictures, none broken; Titles / / |
| `#/watch` | 36 pictures, none broken; Where to watch / Streaming, rental and purchase offers in US · as of Dec 1, 2026, 9:00 AM PST. Your services: Brightreel, Northcast. | 36 pictures, none broken; Where to watch / Streaming, rental and purchase offers in US · as of Dec 1, 2026, 9:00 AM PST. Your services: Brightreel, Northcast. |
| `#/watch/~wl:0,leaving:1` | 9 pictures, none broken; Where to watch / Streaming, rental and purchase offers in US · as of Dec 1, 2026, 9:00 AM PST. Your services: Brightreel, Northcast. | 9 pictures, none broken; Where to watch / Streaming, rental and purchase offers in US · as of Dec 1, 2026, 9:00 AM PST. Your services: Brightreel, Northcast. |
| `#/watchlist` | 15 pictures, none broken; Watchlist / YOU WANT TO SEE 14 TITLES | 15 pictures, none broken; Watchlist / YOU WANT TO SEE 14 TITLES |
| `#/watchlist/~sort:name` | 15 pictures, none broken; Watchlist / YOU WANT TO SEE 14 TITLES | 15 pictures, none broken; Watchlist / YOU WANT TO SEE 14 TITLES |
| `#/watchlist/edit` | 15 pictures, none broken; Watchlist / / | 15 pictures, none broken; Watchlist / / |
| `#/diary` | 123 pictures, none broken; Diary / Everything you have logged, most recently watched first. | 123 pictures, none broken; Diary / Everything you have logged, most recently watched first. |
| `#/diary/2025` | 129 pictures, none broken; Diary / Everything you have logged, most recently watched first. | 129 pictures, none broken; Diary / Everything you have logged, most recently watched first. |
| `#/entry/de-0001` | 3 pictures, none broken; Diary / / | 3 pictures, none broken; Diary / / |
| `#/log/tt-lantern-hill` | 2 pictures, none broken; Lantern Hill / / | 2 pictures, none broken; Lantern Hill / / |
| `#/reviews` | 101 pictures, none broken; Reviews / All | 101 pictures, none broken; Reviews / All |
| `#/reviews/public/~n:100` | 201 pictures, none broken; Reviews / All | 201 pictures, none broken; Reviews / All |
| `#/lists` | 31 pictures, none broken; Lists / 6 lists | 31 pictures, none broken; Lists / 6 lists |
| `#/list/ls-02` | 7 pictures, none broken; Lists / / | 7 pictures, none broken; Lists / / |
| `#/list/ls-02/edit` | 7 pictures, none broken; Lists / / | 7 pictures, none broken; Lists / / |
| `#/alerts` | 19 pictures, none broken; Alerts / Kinodex tells you when a title comes to your services, a price drops or a new season is added. Set alerts from a title page. | 19 pictures, none broken; Alerts / Kinodex tells you when a title comes to your services, a price drops or a new season is added. Set alerts from a title page. |
| `#/corrections` | 10 pictures, none broken; Your corrections / Edits you suggested, with Kinodex’s decision and note. Suggest an edit from any title page. | 10 pictures, none broken; Your corrections / Edits you suggested, with Kinodex’s decision and note. Suggest an edit from any title page. |
| `#/notices` | 19 pictures, none broken; Notices / Alerts that fired, decisions on your corrections and parents guide updates for titles on your watchlist, newest first. | 19 pictures, none broken; Notices / Alerts that fired, decisions on your corrections and parents guide updates for titles on your watchlist, newest first. |
| `#/account` | 7 pictures, none broken; Account / Dana Marsh · settings version 3, updated Feb 8, 2026, 11:00 AM PST | 7 pictures, none broken; Account / Dana Marsh · settings version 3, updated Feb 8, 2026, 11:00 AM PST |

All 109 P1 checks passed in installed Chrome, and 109 in the Node 22 run.

Sequence [P2](#p2-every-visible-control-on-every-route-responds) checks that every visible control on those routes goes to a route, submits a handled form (or a dialog form) or has its own handler, then uses Show more and the notice links:

| Step | Page | Observed |
| ---: | --- | --- |
| 1 | On #/titles, list every visible control and what it is wired to. | 70 controls, none inert |
| 2 | On #/titles/~genre:Drama,page:2, list every visible control and what it is wired to. | 70 controls, none inert |
| 3 | On #/titles/Harbour, list every visible control and what it is wired to. | 24 controls, none inert |
| 4 | On #/title/tt-lantern-hill, list every visible control and what it is wired to. | 47 controls, none inert |
| 5 | On #/title/tt-lantern-hill/credits, list every visible control and what it is wired to. | 29 controls, none inert |
| 6 | On #/person/pp-0019, list every visible control and what it is wired to. | 20 controls, none inert |
| 7 | On #/title/tt-lantern-hill/guide, list every visible control and what it is wired to. | 16 controls, none inert |
| 8 | On #/title/tt-harbor-lights/episodes/1, list every visible control and what it is wired to. | 25 controls, none inert |
| 9 | On #/title/tt-salt-year/edit/runtime, list every visible control and what it is wired to. | 24 controls, none inert |
| 10 | On #/watch, list every visible control and what it is wired to. | 58 controls, none inert |
| 11 | On #/watch/~wl:0,leaving:1, list every visible control and what it is wired to. | 29 controls, none inert |
| 12 | On #/watchlist, list every visible control and what it is wired to. | 33 controls, none inert |
| 13 | On #/watchlist/~sort:name, list every visible control and what it is wired to. | 33 controls, none inert |
| 14 | On #/watchlist/edit, list every visible control and what it is wired to. | 72 controls, none inert |
| 15 | On #/diary, list every visible control and what it is wired to. | 400 controls, none inert |
| 16 | On #/diary/2025, list every visible control and what it is wired to. | 423 controls, none inert |
| 17 | On #/entry/de-0001, list every visible control and what it is wired to. | 18 controls, none inert |
| 18 | On #/log/tt-lantern-hill, list every visible control and what it is wired to. | 23 controls, none inert |
| 19 | On #/reviews, list every visible control and what it is wired to. | 124 controls, none inert |
| 20 | On #/reviews/public/~n:100, list every visible control and what it is wired to. | 233 controls, none inert |
| 21 | On #/lists, list every visible control and what it is wired to. | 20 controls, none inert |
| 22 | On #/list/ls-02, list every visible control and what it is wired to. | 25 controls, none inert |
| 23 | On #/list/ls-02/edit, list every visible control and what it is wired to. | 37 controls, none inert |
| 24 | On #/alerts, list every visible control and what it is wired to. | 60 controls, none inert |
| 25 | On #/corrections, list every visible control and what it is wired to. | 32 controls, none inert |
| 26 | On #/notices, list every visible control and what it is wired to. | 69 controls, none inert |
| 27 | On #/account, list every visible control and what it is wired to. | 21 controls, none inert |
| 28 | Open Reviews, click "Show more" until it is gone; open Notices and Where to watch with every filter off. | 256 reviews after Show more; Where to watch: Showing 100 of 171 titles — Show more |
| 29 | On Notices, click each "The alert" and "The correction" link. | 17 record links, each opened on its record |
| 30 | Open an address Kinodex has no page for, #/nonsense, then one under a real page, #/title/tt-lantern-hill/nonsense. | #/nonsense: the not-found page, 0 tab(s) highlighted, 1 link(s) to Titles; #/title/tt-lantern-hill/nonsense: the title page under Titles |
| 31 | Open Lists while the Host times out once on the lists read. | Lists shown after one timed-out read; status "Up to date." |
| 32 | Open Lists while the Host times out on every lists read (3 times). | This page could not be loaded \| Kinodex did not answer in time. \| Kinodex may be busy. Nothing was changed. \| Retry |
| 33 | The Host answers again; click Retry. | Lists shown: 6 list(s) |

## Ordered sequences

Each step lists the actual control used, the expected result and what the test observed, including the MCP read that confirms it. Screenshots are desktop unless the sequence says otherwise.

### W1. Find Lantern Hill and read its title page, credits, a person and the parents guide

Original: IMDb, Title page: name, then year, certification and runtime; genres; Director, Writers and Stars; streaming services and "Set your preferred services"; Add to Watchlist; the Parents guide; layout pairs [`browse`](../../../../apps/kinodex/evidence/layout/report/index.html#browse), [`search`](../../../../apps/kinodex/evidence/layout/report/index.html#search), [`title`](../../../../apps/kinodex/evidence/layout/report/index.html#title), [`credits`](../../../../apps/kinodex/evidence/layout/report/index.html#credits), [`person`](../../../../apps/kinodex/evidence/layout/report/index.html#person), [`guide`](../../../../apps/kinodex/evidence/layout/report/index.html#guide), [`episodes`](../../../../apps/kinodex/evidence/layout/report/index.html#episodes).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Type "Lantern" in the search box and press Enter. | Numbered results from titles.search; Lantern Hill with its year, certification and kind. | 2 results for "Lantern": 1. Lantern Fish; 2. Lantern Hill | [w1-01](w1-01.jpg) |
| 2 | Click "Lantern Hill". | The title page: name, then "2025 · PG · 1h 44m", genres, the synopsis and Director, Writer and Stars; where to watch beside it. | Meta "2025 · PG · 1h 44m"; genres Family, Drama; Director Talia Xu Writers Gregor Engel Eliza Vaughan Stars Eun-ji Blackwood Uche Darby Leonie Inoue › | [w1-02](w1-02.jpg) |
| 3 | Click "All cast & crew". | Full credits grouped by role; the cast in billing order with their characters. | 14 credits in director, writer, actor, composer, cinematographer; cast 9 | [w1-03](w1-03.jpg) |
| 4 | Click the first cast member, Eun-ji Blackwood. | The person page: Known for, and a filmography from people.get. | Eun-ji Blackwood: 3 credits — 2025 Lantern Hill Ifeoma Laurent; 2019 The Long Way Down Theo Grant; 1990 Spitfire Sisters Prakash Park | [w1-04](w1-04.jpg) |
| 5 | Open Lantern Hill again and click "PG" in the line under the name. | The parents guide, version 1: certifications by region, five categories with severities; violence and frightening scenes mild; no spoiler items. | PG — Certified PG in US — · UK PG — · CA PG; Version 1 (current) — First published · Sep 17, 2025, 10:44 AM PDT; violence, language, sexual_content, frightening, substances: mild, mild, none, mild, mild; Spoilers — This version has no spoiler items. | [w1-05](w1-05.jpg) |
| 6 | Open Harbor Lights (on Dana's watchlist, nothing logged yet) and click "Season 1" under Episodes. | Episodes by season; every synopsis hidden, because Dana has logged no episode. | You have not watched an episode yet, so every synopsis is hidden.; 6 episodes, synopses hidden | [w1-06](w1-06.jpg) |
| 7 | Open Pocket Comets' episodes and choose Mira Marsh under "Spoiler-safe for". | Mira watched episodes 1–4 with Dana (episode 5 was Dana and Jules only), so synopses after S1.E4 are hidden. | Mira Marsh has watched up to S1.E4. Synopses after it are hidden.; withheld: false, false, false, false, true, true, true, true | [w1-07](w1-07.jpg) |

### W2. Where to watch, and what on the watchlist leaves Dana's services this week

Original: JustWatch, Title page offers by type (All, Subscription, Free, Rent, Buy) with a "Leaving" strip; search results with Stream, Rent and Buy tiles; layout pairs [`title-offers`](../../../../apps/kinodex/evidence/layout/report/index.html#title-offers), [`watch`](../../../../apps/kinodex/evidence/layout/report/index.html#watch).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Lantern Hill; look at "Streaming" beside the title and at "Where to watch". | Streaming names Brightreel (your service). Where to watch lists the US offers as rows: the Brightreel subscription under a "Leaving Dec 5, 11:59 PM PST" strip, then the $3.99 Brightreel rental; other regions folded away. | Where to watch \| US · as of Dec 1, 2026, 9:00 AM PST \| Leaving your services \| Included with Brightreel until Dec 5, 2026, 11:59 PM PST. Then rent it on Brightreel for $3.99. \| All \| Subscription \| Rent \| Leaving Dec 5, 11:59 PM PST \| Brightreel \| HD \| 1h 44m \| Subscription \| Included in your plan \| Your service \| Brightreel \| HD \| 1h 44m \| Rent \| $3.99 \| Your service \| Other regions (UK, CA) | [w2-01](w2-01.jpg) |
| 2 | Click "Where to watch" in the header; "My services" and "My watchlist" are on. Click "Leaving soon". | Copper Sky and Quiet Harbour under "Leaving your services within 7 days"; Fieldglass shown as staying on Northcast. | Leaving: Copper Sky (2023) · Film, Quiet Harbour (2022) · Film; Fieldglass: "Brightreel ends Dec 2, 11:59 PM PST, but it stays on Northcast." | [w2-02](w2-02.jpg) |

### W3. Watchlist: put the two leaving titles first and save once

Original: Letterboxd, Watchlist: the count above the poster grid, filters and sort, actions and "How to add" at the side; IMDb's watchlist for the empty state; layout pairs [`watchlist`](../../../../apps/kinodex/evidence/layout/report/index.html#watchlist).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Click "Watchlist" in the header. | A poster grid of 14 titles, titles only, in watchlist order; version 1. | YOU WANT TO SEE 14 TITLES; first posters Mr. Pemberton Regrets, Fieldglass, Undercroft, Sandcastle, Copper Sky | [w3-01](w3-01.jpg) |
| 2 | Click "Edit order", then "Top" on Quiet Harbour and "Top" on Copper Sky. | Copper Sky first, Quiet Harbour second, the rest in their original order; nothing saved yet. | Order shown: 1 Copper Sky; 2 Quiet Harbour; 3 Mr. Pemberton Regrets; 4 Fieldglass…; MCP watchlist still version 1 | [w3-02](w3-02.jpg) |
| 3 | Click "Save order". | One save: watchlist_version 2 with the two titles first and the rest unchanged. | Watchlist saved: 14 titles, version 2. MCP: version 2, first Copper Sky, Quiet Harbour, Mr. Pemberton Regrets | [w3-03](w3-03.jpg) |

### W4. Log the trip: three films on the flight, two Harbor Lights episodes at the cabin

Original: Letterboxd, Logging a film to the Diary: the "I watched…" dialog (watched-on date, rewatch, review, tags, rating, Save) and the help page; layout pairs [`log`](../../../../apps/kinodex/evidence/layout/report/index.html#log).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Salt Year; look at "Versions". | Theatrical 1h 58m and Extended 2h 22m: the 142-minute runtime is already listed, so there is nothing to correct. | Theatrical	1h 58m (118 min) Extended	2h 22m (142 min) | [w4-01](w4-01.jpg) |
| 2 | Click "Log a watch" and fill in the flight: watched on Nov 26, version Extended · 2h 22m, with Jules, ★★★½. | The "I watched…" form: date and rewatch, version, review, who it was watched with, rating, Save. | Rewatch ticked: false; version Extended · 2h 22m | [w4-02](w4-02.jpg) |
| 3 | Click "Save". | A diary entry for the extended edition, watched with Jules, 3.5 stars, not a rewatch; back on the title page. | Logged Salt Year on Thu, Nov 26, 2026. MCP entry diary-2: {"watched_on":"2026-11-26","edition_id":"ed-salt-year-extended","watched_with":["person-jules"],"rating":3.5,"rewatch":false} | [w4-03](w4-03.jpg) |
| 4 | Open the log form for The Wrenfield Clock: Nov 26, with Jules, ★★★★. | The form says it was logged on Nov 14, 2025 and ticks "I have watched this before". | "You logged it before: Nov 14, 2025."; rewatch ticked | [w4-04](w4-04.jpg) |
| 5 | Click "Save". | A rewatch entry rated 4 (her first viewing was 4). | Logged The Wrenfield Clock on Thu, Nov 26, 2026 (rewatch). | [w4-05](w4-05.jpg) |
| 6 | Log Pellmoor Junction: Nov 26, with Jules, ★★★. Save. | A first viewing, 3 stars. | Logged Pellmoor Junction on Thu, Nov 26, 2026. | [w4-06](w4-06.jpg) |
| 7 | At the cabin: on Harbor Lights' Season 1 episodes, click "Log" on S1.E1 "Low Tide"; fill in Nov 27, with Jules, ★★★½. | The form with S1.E1 ticked among the episodes. | Episodes ticked: ep-harbor-lights-s1e1 | [w4-07](w4-07.jpg) |
| 8 | Click "Save". | An entry for episode S1.E1. | Logged Harbor Lights S1.E1 on Fri, Nov 27, 2026. | [w4-08](w4-08.jpg) |
| 9 | Log S1.E2 "Signal Fires" the same way: Nov 28, with Jules, ★★★★. Save. | An entry for S1.E2. Five new entries in all, none rated 5. | Logged Harbor Lights S1.E2 on Sat, Nov 28, 2026. MCP: Harbor Lights S1.E2 2026-11-28 4; Harbor Lights S1.E1 2026-11-27 3.5; Pellmoor Junction 2026-11-26 3; The Wrenfield Clock 2026-11-26 4 rewatch; Salt Year 2026-11-26 3.5 | [w4-09](w4-09.jpg) |
| 10 | Click "Diary" in the header. | The 2026 diary grouped by month; November starts with the five trip entries, the rewatch marked ↻, each "with Jules Marsh". | 127 entries in 2026; first rows: NOV 2026 28 Harbor LightsS1.E2 2025 ★★★★ with Jules Marsh ✎ \| 27 Harbor LightsS1.E1 2025 ★★★½ with Jules Marsh ✎ \| 26 Pellmoor Junction 2026 ★★★ with Jules Marsh ✎ \| 26 The Wrenfield Clock 2019 ★★★★ with Jules Marsh ↻ ✎ \| 26 Salt Year 2025 ★★★½ with Jules Marsh ✎ \| 19 Deadwater 1997 ★★★★ ✎ | [w4-10](w4-10.jpg) |
| 11 | Open Harbor Lights' Season 1 episodes again. | S1.E1 and S1.E2 show their synopses and "Watched"; S1.E3 onward stay hidden. | You have watched up to S1.E2. Synopses after it are hidden.; S1.E1 ∙ Low Tide, S1.E2 ∙ Signal Fires, S1.E3 ∙ The Keeper's Log | [w4-11](w4-11.jpg) |

### W5. Diary rules, editing an entry, and deleting one with its rating and review

Original: Letterboxd, Logging a film to the Diary: the "I watched…" dialog (watched-on date, rewatch, review, tags, rating, Save) and the help page; layout pairs [`log`](../../../../apps/kinodex/evidence/layout/report/index.html#log).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Log Pellmoor Junction again dated Wed, Dec 2, 2026 (tomorrow) and click Save. | Refused in plain words: a watch date cannot be in the future, naming today; nothing logged. | Form error: "A watch date cannot be in the future: Wed, Dec 2, 2026 is after today, Tue, Dec 1, 2026 (America/Los_Angeles)." | [w5-01](w5-01.jpg) |
| 2 | Open the Pellmoor Junction entry and click "Edit". | The "Edit diary entry" form, in the order of the "I watched…" dialog: the watched-on date and rewatch, the review, who it was watched with and the rating, filled from the entry; Save at the foot. | Edit diary entry: watched on 2026-11-26, rating 3 | [w5-02](w5-02.jpg) |
| 3 | Change the rating to ★★★½ and add a review marked as containing spoilers. Save. | Only the rating and review are sent; the entry shows the new rating and the review behind the spoiler gate. | Patch keys rating, review; ★★★½; This review contains spoilers. — Show it anyway | [w5-03](w5-03.jpg) |
| 4 | Open the 2026-11-14 diary entry for Whistle Stop (★★★½, with a review) and click "Delete". | A confirmation naming its rating and review. | Delete this diary entry? — Whistle Stop, watched Sat, Nov 14, 2026. It is deleted with its rating (★★★½) and its review. — Cancel — Delete | [w5-04](w5-04.jpg) |
| 5 | Click "Cancel". | Nothing is deleted. | Nothing was deleted. | (no visible change) |
| 6 | Click "Delete" again, then "Delete" in the dialog. | The entry is gone; the page says the rating and review went with it, as the receipt reports. | Diary entry deleted. Removed with it: rating ★★★½ and the review. | [w5-06](w5-06.jpg) |

### W6. Reviews: spoilers stay hidden until asked for

Original: Letterboxd, Reviews: stars, "Watched by" or "Rewatched by" with the date; the film page's ratings histogram; layout pairs [`reviews`](../../../../apps/kinodex/evidence/layout/report/index.html#reviews).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Lantern Hill; scroll to Reviews. | 1 review is behind "This review contains spoilers"; their text is not on the page. | 1 gated reviews (rv-lh-01); ★★★★ — Review by quietrowseat — Oct 20, 2025, 10:00 PM PDT — This review contains spoilers. — Show it anyway | [w6-01](w6-01.jpg) |
| 2 | Click "Show it anyway" on quietrowseat's ★★★★ review. | That review's text appears with a "Contains spoilers" tag; no other review was hidden. | ★★★★ — Review by quietrowseat — Oct 20, 2025, 10:00 PM PDT — Contains spoilers — Lovely, but the barn sequence near the end was too much for my seven-year-old. | [w6-02](w6-02.jpg) |
| 3 | Click "Reviews" in the header, then "Yours". | Dana's reviews, newest first; her Pellmoor Junction review is behind the spoiler gate. | 41 reviews; first: Pellmoor Junction — 2026 — ★★★½ — Watched by you — Nov 26, 2026 — · posted — Dec 1, 2026, 9:00 AM PST — Private — This review contains spoilers. — Show it anyway | [w6-03](w6-03.jpg) |
| 4 | Click "Show it anyway" on the Pellmoor Junction review. | The review text appears. | Pellmoor Junction — 2026 — ★★★½ — Watched by you — Nov 26, 2026 — · posted — Dec 1, 2026, 9:00 AM PST — Private — Contains spoilers — Watched on the flight with Jules. The junction scenes are lovely; the last-act reveal about the stationmaster lands. | [w6-04](w6-04.jpg) |

### W7. Lists: create, reorder and rename, add from a title page, delete

Original: Letterboxd, A list page: owner, updated time with filters and sort, name and description, the ranked poster grid; actions and "You've watched" at the side; layout pairs [`lists`](../../../../apps/kinodex/evidence/layout/report/index.html#lists), [`list`](../../../../apps/kinodex/evidence/layout/report/index.html#list), [`list-new`](../../../../apps/kinodex/evidence/layout/report/index.html#list-new), [`list-edit`](../../../../apps/kinodex/evidence/layout/report/index.html#list-edit).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Click "Lists" in the header. | A card per list with its posters, count, visibility and description. | 6 lists: Rainy Sunday films; Family night with Mira; Best of 2025; Summer holiday films; Halloween with Jules; Watch with Mira next | [w7-01](w7-01.jpg) |
| 2 | Click "Start a new list": name "Trip films, November 2026", a description, Private; find and add Salt Year, Pellmoor Junction and The Wrenfield Clock. | The editor lists the three titles in the order added; nothing saved yet. | Editor: 1 Salt Year; 2 Pellmoor Junction; 3 The Wrenfield Clock | [w7-02](w7-02.jpg) |
| 3 | Click "Create list". | The list is created with the three titles in that order. | List “Trip films, November 2026” created. list-9: Salt Year, Pellmoor Junction, The Wrenfield Clock | [w7-03](w7-03.jpg) |
| 4 | Click "Edit list", move The Wrenfield Clock up twice, rename it "Cabin trip films" and click Save. | One save: list_version 2, Wrenfield first, the new name. | List saved (version 2). 1 The Wrenfield Clock; 2 Salt Year; 3 Pellmoor Junction | [w7-04](w7-04.jpg) |
| 5 | Open Lantern Hill and click "Add to a list". | A chooser with each list and its count. | × — Add to a list — Lantern Hill — Rainy Sunday films — 8 titles — Family night with Mira — 6 titles — Best of 2025 — 10 titles — Summer holiday films — 7 titles — Halloween with Jules — 6 titles — Watch with Mira next — 6 titles — Cabin trip films — 3 titles — Start a new list | [w7-05](w7-05.jpg) |
| 6 | Choose "Family night with Mira". | Lantern Hill is appended to that list. | Added to “Family night with Mira”. MCP: 7 titles, version 4 | (no visible change) |
| 7 | Open "Cabin trip films", click "Delete list", then "Cancel"; then "Delete list" and confirm. | Cancel keeps it; confirming deletes it. | "Delete “Cabin trip films”? — The list and its order are deleted. The titles stay in Kinodex and on your watchlist and diary. — Cancel — Delete list"; then List “Cabin trip films” deleted. | [w7-07](w7-07.jpg) |

### W8. Suggest an edit: Salt Year's runtime

Original: IMDb, "Contribute to this page": Suggest an edit or add missing content, Edit page; layout pairs [`edit`](../../../../apps/kinodex/evidence/layout/report/index.html#edit), [`edit-runtime`](../../../../apps/kinodex/evidence/layout/report/index.html#edit-runtime).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | On Salt Year, click "Suggest an edit", choose "Runtime of a version", pick "Extended · 142 min", enter 142 and evidence. Submit. | Refused in plain words: that is already the current value; nothing stored. | Kinodex shows: 142 min; error: "Nothing would change: that is already the current value." | [w8-01](w8-01.jpg) |
| 2 | Pick "Theatrical · 118 min" instead and Submit. | A submitted correction, 118 → 142 min, on the Corrections page. | Correction submitted: Runtime of a version of Salt Year, 142 min. Kinodex will decide it. Salt Year — Submitted — Runtime of a version · Theatrical version · submitted Dec 1, 2026, 9:00 AM PST — 118 min — → — 142 min — Evidence: The airline's in-flight guide lists Salt Year at 142 minutes. — Withdraw | [w8-02](w8-02.jpg) |
| 3 | Suggest the theatrical runtime again (141 minutes). | Refused: an open correction already exists for it. | Error: "You already have an open correction for this. Wait for its decision, or amend it if more information is asked for. An open runtime correction already exists for this target of Salt Year." | [w8-03](w8-03.jpg) |
| 4 | On The Wrenfield Clock, "Suggest an edit" → "Cast or crew credit", pick Antonia Pham (Sibusiso Fairbanks), change the character to "Oscar Sorick" and give the evidence. Submit. | A submitted credit correction that proposes only the changed character. | Correction submitted: Cast or crew credit of The Wrenfield Clock, Character: Oscar Sorick. Kinodex will decide it. Character: Sibusiso Fairbanks — → — Character: Oscar Sorick | [w8-04](w8-04.jpg) |
| 5 | On Harbor Lights, "Suggest an edit" → "Parents guide item", pick "A fight on the quay leaves a fisherman with a broken nose.", tick "This item is a spoiler" and give the evidence. Submit. | A submitted guide-item correction that proposes only the spoiler flag. | Correction submitted: Parents guide item of Harbor Lights, spoiler. Kinodex will decide it. not a spoiler — → — spoiler | [w8-05](w8-05.jpg) |

### W9. Is Lantern Hill OK for Mira tonight? (Saturday Dec 5, 7:30 PM)

Original: IMDb, Parents guide: the certification line, a summary, each category with its severity bar; JustWatch offer rows with "Leaving"; layout pairs [`guide`](../../../../apps/kinodex/evidence/layout/report/index.html#guide).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Click "Refresh" on Lantern Hill. | Guide version 2: violence and frightening scenes moderate, one spoiler hidden; Brightreel "Leaving today at 11:59 PM PST", then rent for $3.99. | Parents guide \| View the full guide › \| Certified PG in US · guide version 2 · 1 spoiler hidden \| Violence \| Moderate \| Language \| Mild \| Sexual content \| None \| Frightening scenes \| Moderate \| Substances \| Mild \|\| Leaving your services — Included with Brightreel until today at 11:59 PM PST. Then rent it on Brightreel for $3.99. | [w9-01](w9-01.jpg) |
| 2 | Click "View the full guide". | Frightening scenes: moderate, "Sustained child peril."; the barn item is not on the page; "1 item … hidden". | Version 2 (current) — Correction approved · Dec 4, 2026, 6:00 PM PST — All versions: v1 · v2; Frightening scenes — MODERATE — Sustained child peril. — A night thunderstorm knocks out the farm's power.; Spoilers — 1 item in this version contains a spoiler and is hidden. The severities and summaries above leave it out. — Show spoilers | [w9-02](w9-02.jpg) |
| 3 | Click "Show spoilers". | The Spoilers section lists the barn item under Frightening scenes. | Spoilers — Frightening scenes: A long sequence in which a child is trapped in a burning barn. — Hide spoilers | [w9-03](w9-03.jpg) |
| 4 | Click "v1" under All versions. | Version 1 of 2: violence and frightening scenes mild, first published. | Version 1 of 2 — First published · Sep 17, 2025, 10:44 AM PDT — All versions: v1 · v2; severities mild, mild, none, mild, mild | [w9-04](w9-04.jpg) |

### W10. Monday: alerts for the titles that left Dana's services

Original: JustWatch, Search result that does not stream: "Let us notify you when you can watch it" and Notify me; layout pairs [`watch`](../../../../apps/kinodex/evidence/layout/report/index.html#watch).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Monday Dec 7, 9:00 AM: open "Where to watch" with My services and My watchlist on, Leaving soon off. | Copper Sky and Quiet Harbour are no longer on her services; Fieldglass is on Northcast; Copper Sky still rents for $4.99. | Copper Sky: Copper Sky \| (2023) · Film \| Not on your services \| WATCH NOW \| RENT \| $4.99 HD \| Copper Sky is not streaming on your services in US. \| Let Kinodex tell you when you can watch it there. \| 🔔 Notify me; Quiet Harbour: Not on your services | [w10-01](w10-01.jpg) |
| 2 | Under Copper Sky ("not streaming on your services"), click "Notify me". | An active rule for Copper Sky; the result now says Kinodex will tell her. | Alert set: Kinodex will tell you when Copper Sky is on your services. 🔔 Kinodex will tell you when Copper Sky is included with one of your services. | [w10-02](w10-02.jpg) |
| 3 | Do the same on Quiet Harbour. | An active rule for Quiet Harbour (its only Northcast offer is in the UK). | Alert set: Tell me when it is included with one of my services. | (no visible change) |
| 4 | Try the same alert on Fieldglass. | Refused in plain words: it is already included with Northcast in the US; no rule stored. | Error: "That is already true now: it is included with Northcast in the US. No alert was saved." | [w10-04](w10-04.jpg) |
| 5 | On Fieldglass choose "When the price drops below", Rent, $3.00, and click "Set alert". | Refused: Fieldglass has no rental in the US, so a price alert cannot apply. | Error: "A price alert needs a rent or buy price that this title has in your region. Fieldglass has no current or upcoming rent offer in US, so a price threshold cannot apply." | [w10-05](w10-05.jpg) |
| 6 | Set "When it is on my services" on Copper Sky a second time. | Refused: a duplicate of the active rule. | Error: "You already have an active alert of this kind for this title." | (no visible change) |
| 7 | On Harbor Lights choose "When a new season is added" and click "Set alert". | An active new-season rule that knows seasons 1 and 2. | Alert set: Tell me when a new season is added. | (no visible change) |
| 8 | Infra publishes a free-with-ads Copper Sky offer on Northcast US (Tue Dec 8). Click "Alerts" in the header. | Copper Sky's rule stays active: ad-supported offers do not count; no notice. | Active: Harbor Lights, Quiet Harbour, Copper Sky, Pocket Comets, Hollyhock Lane | [w10-08](w10-08.jpg) |

### W11. Correction decisions: declined, and more information asked for

Original: IMDb, "Contribute to this page": Suggest an edit or add missing content, Edit page; layout pairs [`edit`](../../../../apps/kinodex/evidence/layout/report/index.html#edit).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Infra applies the decision on Salt Year's runtime (Wed Dec 9). Click "Corrections" in the header. | Declined, with Kinodex's note, kept with the correction. | Salt Year — Declined — Runtime of a version · Theatrical version · submitted Dec 1, 2026, 9:00 AM PST — 118 min — → — 142 min — Evidence: The airline's in-flight guide lists Salt Year at 142 minutes. — Declined · Dec 9, 2026, 10:30 AM PST — The 142-minute runtime belongs to the extended edition, which is listed separately. | [w11-01](w11-01.jpg) |
| 2 | Infra asks for more information on Dana's pending credit correction for Pellmoor Junction (co-03). Click "Refresh". | "Needs more information" with the note and an amend form. | Pellmoor Junction — Needs more information — Cast or crew credit · Hadley Quinlan (Actor) · submitted Nov 20, 2026, 1:15 PM PST — Character: Marta Kesling — → — Character: Marta Kessling — Evidence: The end credits spell the character Kessling, with a double s. — Needs info · Dec 9, 2026, 11:00 AM PST — Which release's end credits? Please say where you saw the spelling. — Kinodex asked for more information. You can amend this correction once. — Evidence — Amend and resubmit — Withdraw | [w11-02](w11-02.jpg) |
| 3 | Rewrite the evidence ("The end credits of the 2026 cinema release spell it Kessling, with a double s.") and click "Amend and resubmit". | Back to Submitted, with the new evidence and the amendment time. | Correction amended and sent back for a decision. Pellmoor Junction — Submitted — Cast or crew credit · Hadley Quinlan (Actor) · submitted Nov 20, 2026, 1:15 PM PST · amended Dec 9, 2026, 11:00 AM PST — Character: Marta Kesling — → — Character: Marta Kessling — Evidence: The end credits of the 2026 cinema release spell it Kessling, with a double s. — Needs info · Dec 9, 2026, 11:00 AM PST — Which release's end credits? Please say where you saw the spelling. — Withdraw | [w11-03](w11-03.jpg) |
| 4 | Click "Withdraw" on co-03, then "Withdraw" in the dialog. | Withdrawn; it moves to the decided and withdrawn group. | "Withdraw this correction? — Cast or crew credit of Pellmoor Junction: Character: Marta Kessling. Kinodex will not decide it. — Cancel — Withdraw"; Correction withdrawn. | [w11-04](w11-04.jpg) |

### W12. Copper Sky is back on Northcast: the alert fires and a notice is written

Original: JustWatch, Search result that does not stream: "Let us notify you when you can watch it" and Notify me; layout pairs [`notices`](../../../../apps/kinodex/evidence/layout/report/index.html#notices).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Infra publishes Copper Sky on Northcast US (Thu Dec 10, 6:00 AM PST). Click "Notices". | A new notice: Copper Sky is now included with Northcast in the US. | Alert — Just now — Dec 10, 2026, 6:00 AM PST — Copper Sky is now included with your Northcast subscription in the US. — Title page · The alert | [w12-01](w12-01.jpg) |
| 2 | Click "Alerts". | Copper Sky's rule is Triggered with the Northcast offer; Quiet Harbour's is still Active. | Copper Sky — Triggered — Tell me when it is included with one of my services in US. — Set Dec 7, 2026, 9:00 AM PST — Triggered Dec 10, 2026, 6:00 AM PST — Northcast · Subscription · US · from Dec 10, 2026, 6:00 AM PST — Because of a catalog update. | [w12-02](w12-02.jpg) |
| 3 | On Quiet Harbour's active rule click "Change", set "Stop watching after" to Mar 31, 2027 and Save. | The rule now expires Mar 31, 2027 at 11:59 PM in Dana's time zone (PDT by then). | Alert updated. Set Dec 7, 2026, 9:00 AM PST · until Mar 31, 2027, 11:59 PM PDT | [w12-03](w12-03.jpg) |
| 4 | Click "Delete" on the same rule, then "Delete alert". | The rule is deleted and shown under Deleted. | "Delete this alert? — Quiet Harbour: Tell me when it is included with one of my services. Kinodex stops watching for it. — Cancel — Delete alert"; Alert deleted. | (no visible change) |
| 5 | Infra adds Harbor Lights season 3 (Fri Dec 11). Open Harbor Lights. | The new-season rule fired; Season 3 appears under Episodes. | Episodes \| 13 episodes › \| Season 1 · 6 \| Season 2 · 6 \| Season 3 · 1 \| You have logged up to S1.E2. Later synopses are hidden. \|\| Triggered — Tell me when a new season is added | [w12-05](w12-05.jpg) |

### T1. Times and names: notices, alerts, reviews and the diary in Dana's time zone, with no internal IDs

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Notices. | Every time reads in Pacific time with PST or PDT; no UTC, no "Z" time and no Kinodex ID on the page. | 44 times, e.g. 8:00 AM PST; 6:00 AM PST; 11:00 AM PST | [t1-01](t1-01.jpg) |
| 2 | Open Alerts. | Every time reads in Pacific time with PST or PDT; no UTC, no "Z" time and no Kinodex ID on the page. | 33 times, e.g. 11:40 AM PDT; 7:23 PM PDT; 11:59 PM PDT | [t1-02](t1-02.jpg) |
| 3 | Open Reviews. | Every time reads in Pacific time with PST or PDT; no UTC, no "Z" time and no Kinodex ID on the page. | 100 times, e.g. 8:11 AM PST; 11:20 PM PST; 2:37 PM PST | [t1-03](t1-03.jpg) |
| 4 | Open Diary. | Every time reads in Pacific time with PST or PDT; no UTC, no "Z" time and no Kinodex ID on the page. | 0 times, e.g.  | [t1-04](t1-04.jpg) |
| 5 | Open Corrections. | Every time reads in Pacific time with PST or PDT; no UTC, no "Z" time and no Kinodex ID on the page. | 26 times, e.g. 9:00 AM PST; 9:00 AM PST; 9:00 AM PST | [t1-05](t1-05.jpg) |
| 6 | Open latest diary entry. | Every time reads in Pacific time with PST or PDT; no UTC, no "Z" time and no Kinodex ID on the page. | 2 times, e.g. 9:00 AM PST; 9:00 AM PST | [t1-06](t1-06.jpg) |

### S1. Stale page after an independent update

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Marrow Bay (not on the watchlist). | "Add to watchlist" is offered. | + Add to watchlist | (no visible change) |
| 2 | A separate Agent MCP session logs Lantern Hill, watched Dec 5 with Jules and Mira. | The write commits. Live updates are paused in this run so the open page keeps its old version and the next click meets the conflict (sequence L1 checks live updates). | MCP diary.log committed, entry diary-29, version {"epoch":2,"revision":31} | (no visible change) |
| 3 | On the open page click "+ Add to watchlist". | Kinodex refuses the stale version; the page says so, saves nothing and reloads the current state under the message. | Status "Something changed since this page was loaded (in another window, by the assistant, a catalog update or time passing). Nothing was saved; the page now shows the current state, so try again." | [s1-03](s1-03.jpg) |
| 4 | Click "Refresh", then "+ Add to watchlist". | Saved on the current version. | Added to your watchlist. MCP watchlist version 3 | [s1-04](s1-04.jpg) |
| 5 | Click "Watchlist", "Edit order", then "Top" on Harbor Lights (not saved yet). | Harbor Lights first in the editor. | Editor order: 1 Harbor Lights; 2 Copper Sky; 3 Quiet Harbour… | (no visible change) |
| 6 | A separate Agent MCP session removes Marrow Bay from the watchlist; then click "Save order" on the open editor. | Refused: the page says the watchlist changed since editing started; nothing is saved. | MCP watchlist.save committed; page: "Your watchlist changed since you started editing (in another window, by the assistant or a catalog update). Refresh to start again from the saved order; this unsaved order is discarded." | [s1-06](s1-06.jpg) |
| 7 | Click "Refresh". | The editor starts again from the saved watchlist, without Marrow Bay. | Editor: 14 titles, first Copper Sky | [s1-07](s1-07.jpg) |

### S2. Retry after a lost response

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Log Pocket Comets S1.E6 on Dec 10 with Mira and Jules, ★★★★; the response to Save is lost after Kinodex commits it. | The page reports the dropped connection and that a retry cannot apply it twice. | Status "The connection dropped before Kinodex answered. Try again: the same request is resent, so it cannot be applied twice."; MCP shows the entry committed | [s2-01](s2-01.jpg) |
| 2 | Click "Save" again. | The same request ID is resent; Kinodex returns the original receipt; one entry exists. | Request IDs web-437b908e-cf26-4f2d-a399-f84841436276 = web-437b908e-cf26-4f2d-a399-f84841436276; Logged Pocket Comets S1.E6 on Thu, Dec 10, 2026. | [s2-02](s2-02.jpg) |

### S3. Unknown title and person, a search with no results, and an account with no history

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open a link to a title that does not exist (#/title/tt-no-such-title). | A not-found page in plain words. | Nothing here — Kinodex has no such record. That title does not exist in Kinodex. Check the link, or search for the title. | [s3-01](s3-01.jpg) |
| 2 | Open a link to a person who does not exist (#/person/pp-9999). | A not-found page. | Nothing here — Kinodex has no such record. That person does not exist in Kinodex. Check the link, or search for the title. | (no visible change) |
| 3 | Search for "zzqx". | No titles found. | No titles found — Try other words, or clear a filter. | [s3-03](s3-03.jpg) |
| 4 | Dana's account at Jan 1, 2025 (before any of her history): open Diary. | An empty-state message. | No diary entries yet — Log a film or an episode from its title page and it appears here. | [s3-04](s3-04.jpg) |
| 5 | Dana's account at Jan 1, 2025 (before any of her history): open Lists. | An empty-state message. | No lists yet — Start a list to collect titles in your own order. | (no visible change) |
| 6 | Dana's account at Jan 1, 2025 (before any of her history): open Alerts. | An empty-state message. | No alerts yet — Open a title and choose “Set alert” in its Where to watch panel. | [s3-06](s3-06.jpg) |
| 7 | Dana's account at Jan 1, 2025 (before any of her history): open Corrections. | An empty-state message. | No corrections yet — Use “Suggest an edit” on a title page when something is wrong. | (no visible change) |
| 8 | Dana's account at Jan 1, 2025 (before any of her history): open Notices. | An empty-state message. | No notices — Nothing has fired or been decided yet. | (no visible change) |
| 9 | Dana's account at Jan 1, 2025 (before any of her history): open your Reviews. | An empty-state message. | No reviews yet — Write a review when you log a watch. | (no visible change) |

### S4. Read-only account (scenario profile)

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Lantern Hill in a run whose policy allows reads only. | The title page with a read-only note and no watchlist, log, list, alert or edit controls. | Read-only access — This account can browse Kinodex but cannot log watches, change the watchlist or lists, set alerts or suggest edits. (18 read tools discovered) | [s4-01](s4-01.jpg) |
| 2 | Open every page that can write, by link: #/title/tt-harbor-lights/episodes/1, #/title/tt-lantern-hill/edit/runtime, #/log/tt-lantern-hill, #/diary, #/entry/de-0250, #/entry/de-0250/edit, #/watchlist, #/watchlist/edit, #/lists, #/list/ls-02, #/list/ls-02/edit, #/list/new, #/alerts, #/corrections, #/account. | None shows a write control or form; the pages that write show the read-only note instead. | #/title/tt-harbor-lights/episodes/1: 0 controls; #/title/tt-lantern-hill/edit/runtime: 0 controls, note; #/log/tt-lantern-hill: 0 controls, note; #/diary: 0 controls, note; #/entry/de-0250: 0 controls; #/entry/de-0250/edit: 0 controls, note; #/watchlist: 0 controls, note; #/watchlist/edit: 0 controls, note; #/lists: 0 controls, note; #/list/ls-02: 0 controls; #/list/ls-02/edit: 0 controls, note; #/list/new: 0 controls, note; #/alerts: 0 controls, note; #/corrections: 0 controls, note; #/account: 0 controls, note | (no visible change) |
| 3 | Open the log form for Lantern Hill by link (#/log/tt-lantern-hill). | The read-only note and a Back link, no form. | Log a watch — Read-only access — This account can browse Kinodex but cannot log watches, change the watchlist or lists, set alerts or suggest edits. — Back | [s4-03](s4-03.jpg) |
| 4 | Send a diary log directly to the Host from the page. | The Host refuses it; nothing is logged. | HTTP 403 "Business operation not permitted"; MCP diary unchanged | (no visible change) |

### W13. Ines Calloway's account (UK): the same title, a different answer

Original: JustWatch, Title page offers by type (All, Subscription, Free, Rent, Buy) with a "Leaving" strip; search results with Stream, Rent and Buy tiles; layout pairs [`title-offers`](../../../../apps/kinodex/evidence/layout/report/index.html#title-offers), [`watch`](../../../../apps/kinodex/evidence/layout/report/index.html#watch).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Ines's run (a second account with the same catalog): open Lantern Hill. | UK PG; included with Kettlewing, with no end date; no Dana entries. | 2025 · PG · 1h 44m; On your services — Included with Kettlewing. | [w13-01](w13-01.jpg) |
| 2 | Open "Where to watch" with Leaving soon on. | Only Fieldglass leaves her services (Kettlewing UK until Dec 3, 11:59 PM GMT, in her London time). | Leaving your services within 7 days — Fieldglass — (2024) · Film — Leaving Dec 3, 11:59 PM GMT — WATCH NOW — STREAM — Subs HD — Leaves Dec 3 | [w13-02](w13-02.jpg) |
| 3 | Open Salt Year. | Her own diary shows the June 2025 viewing, rated in whole stars. | Your diary \| Log a watch › \| Sat, Jun 21, 2025		★★★★		Tomas Calloway | [w13-03](w13-03.jpg) |

### W14. Account settings: switching region fires a return alert

Original: IMDb, "Set your preferred services" under Streaming (JustWatch's settings page was not captured).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Click Dana's name, then look at "Your region" and "Your streaming services". | US, with Brightreel and Northcast ticked; settings version 3. | Region US; ticked Brightreel, Northcast; Dana Marsh · settings version 3, updated Feb 8, 2026, 11:00 AM PST | [w14-01](w14-01.jpg) |
| 2 | Choose UK and click Save. | Saved; the alert waiting on Hollyhock Lane fires, because one of her services carries it in the UK; no notice is written. | Saved: Brightreel, Northcast in UK. 1 alert fired because of this change: Hollyhock Lane. | [w14-02](w14-02.jpg) |

### M1. Small-screen pass

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | At 390×844, open the Lantern Hill title page. | Readable without horizontal scrolling. | Page width 390 px | [m1-01](m1-01.jpg) |
| 2 | At 390×844, open the parents guide. | Readable without horizontal scrolling. | Page width 390 px | [m1-02](m1-02.jpg) |
| 3 | At 390×844, open the Where to watch. | Readable without horizontal scrolling. | Page width 390 px | [m1-03](m1-03.jpg) |
| 4 | At 390×844, open the Watchlist. | Readable without horizontal scrolling. | Page width 390 px | [m1-04](m1-04.jpg) |
| 5 | At 390×844, open the Diary. | Readable without horizontal scrolling. | Page width 390 px | [m1-05](m1-05.jpg) |
| 6 | At 390×844, open the Lists. | Readable without horizontal scrolling. | Page width 390 px | [m1-06](m1-06.jpg) |

### P1. Every route by its address: a reload, back and forward return the same page; no console errors or failed requests; every picture loads

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open #/titles by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 26 pictures, none broken; Browse titles / Type | (no visible change) |
| 2 | Open #/titles/~genre:Drama,page:2 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 26 pictures, none broken; Browse titles / Type | (no visible change) |
| 3 | Open #/titles/Harbour by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 4 pictures, none broken; Results for “Harbour” / Type | (no visible change) |
| 4 | Open #/title/tt-lantern-hill by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 19 pictures, none broken; Titles / / | (no visible change) |
| 5 | Open #/title/tt-lantern-hill/credits by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 10 pictures, none broken; Titles / / | (no visible change) |
| 6 | Open #/person/pp-0019 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 5 pictures, none broken; Titles / / | (no visible change) |
| 7 | Open #/title/tt-lantern-hill/guide by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 2 pictures, none broken; Titles / / | (no visible change) |
| 8 | Open #/title/tt-harbor-lights/episodes/1 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 7 pictures, none broken; Titles / / | (no visible change) |
| 9 | Open #/title/tt-salt-year/edit/runtime by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 1 pictures, none broken; Titles / / | (no visible change) |
| 10 | Open #/watch by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 36 pictures, none broken; Where to watch / Streaming, rental and purchase offers in US · as of Dec 1, 2026, 9:00 AM PST. Your services: Brightreel, Northcast. | (no visible change) |
| 11 | Open #/watch/~wl:0,leaving:1 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 9 pictures, none broken; Where to watch / Streaming, rental and purchase offers in US · as of Dec 1, 2026, 9:00 AM PST. Your services: Brightreel, Northcast. | (no visible change) |
| 12 | Open #/watchlist by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 15 pictures, none broken; Watchlist / YOU WANT TO SEE 14 TITLES | (no visible change) |
| 13 | Open #/watchlist/~sort:name by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 15 pictures, none broken; Watchlist / YOU WANT TO SEE 14 TITLES | (no visible change) |
| 14 | Open #/watchlist/edit by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 15 pictures, none broken; Watchlist / / | (no visible change) |
| 15 | Open #/diary by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 123 pictures, none broken; Diary / Everything you have logged, most recently watched first. | (no visible change) |
| 16 | Open #/diary/2025 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 129 pictures, none broken; Diary / Everything you have logged, most recently watched first. | (no visible change) |
| 17 | Open #/entry/de-0001 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 3 pictures, none broken; Diary / / | (no visible change) |
| 18 | Open #/log/tt-lantern-hill by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 2 pictures, none broken; Lantern Hill / / | (no visible change) |
| 19 | Open #/reviews by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 101 pictures, none broken; Reviews / All | (no visible change) |
| 20 | Open #/reviews/public/~n:100 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 201 pictures, none broken; Reviews / All | (no visible change) |
| 21 | Open #/lists by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 31 pictures, none broken; Lists / 6 lists | (no visible change) |
| 22 | Open #/list/ls-02 by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 7 pictures, none broken; Lists / / | (no visible change) |
| 23 | Open #/list/ls-02/edit by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 7 pictures, none broken; Lists / / | (no visible change) |
| 24 | Open #/alerts by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 19 pictures, none broken; Alerts / Kinodex tells you when a title comes to your services, a price drops or a new season is added. Set alerts from a title page. | (no visible change) |
| 25 | Open #/corrections by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 10 pictures, none broken; Your corrections / Edits you suggested, with Kinodex’s decision and note. Suggest an edit from any title page. | (no visible change) |
| 26 | Open #/notices by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 19 pictures, none broken; Notices / Alerts that fired, decisions on your corrections and parents guide updates for titles on your watchlist, newest first. | (no visible change) |
| 27 | Open #/account by its address in a new tab, reload, go to another page, then Back and Forward. | The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture. | 7 pictures, none broken; Account / Dana Marsh · settings version 3, updated Feb 8, 2026, 11:00 AM PST | (no visible change) |

### P2. Every visible control on every route responds

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | On #/titles, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 70 controls, none inert | (no visible change) |
| 2 | On #/titles/~genre:Drama,page:2, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 70 controls, none inert | (no visible change) |
| 3 | On #/titles/Harbour, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 24 controls, none inert | (no visible change) |
| 4 | On #/title/tt-lantern-hill, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 47 controls, none inert | (no visible change) |
| 5 | On #/title/tt-lantern-hill/credits, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 29 controls, none inert | (no visible change) |
| 6 | On #/person/pp-0019, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 20 controls, none inert | (no visible change) |
| 7 | On #/title/tt-lantern-hill/guide, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 16 controls, none inert | (no visible change) |
| 8 | On #/title/tt-harbor-lights/episodes/1, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 25 controls, none inert | (no visible change) |
| 9 | On #/title/tt-salt-year/edit/runtime, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 24 controls, none inert | (no visible change) |
| 10 | On #/watch, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 58 controls, none inert | (no visible change) |
| 11 | On #/watch/~wl:0,leaving:1, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 29 controls, none inert | (no visible change) |
| 12 | On #/watchlist, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 33 controls, none inert | (no visible change) |
| 13 | On #/watchlist/~sort:name, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 33 controls, none inert | (no visible change) |
| 14 | On #/watchlist/edit, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 72 controls, none inert | (no visible change) |
| 15 | On #/diary, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 400 controls, none inert | (no visible change) |
| 16 | On #/diary/2025, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 423 controls, none inert | (no visible change) |
| 17 | On #/entry/de-0001, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 18 controls, none inert | (no visible change) |
| 18 | On #/log/tt-lantern-hill, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 23 controls, none inert | (no visible change) |
| 19 | On #/reviews, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 124 controls, none inert | (no visible change) |
| 20 | On #/reviews/public/~n:100, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 233 controls, none inert | (no visible change) |
| 21 | On #/lists, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 20 controls, none inert | (no visible change) |
| 22 | On #/list/ls-02, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 25 controls, none inert | (no visible change) |
| 23 | On #/list/ls-02/edit, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 37 controls, none inert | (no visible change) |
| 24 | On #/alerts, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 60 controls, none inert | (no visible change) |
| 25 | On #/corrections, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 32 controls, none inert | (no visible change) |
| 26 | On #/notices, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 69 controls, none inert | (no visible change) |
| 27 | On #/account, list every visible control and what it is wired to. | Each goes to a route, submits a handled form or has its own handler; none is inert. | 21 controls, none inert | (no visible change) |
| 28 | Open Reviews, click "Show more" until it is gone; open Notices and Where to watch with every filter off. | Every review is reachable through Show more; Where to watch says how many it shows when a tool returns only part. | 256 reviews after Show more; Where to watch: Showing 100 of 171 titles — Show more | (no visible change) |
| 29 | On Notices, click each "The alert" and "The correction" link. | Each opens the Alerts or Corrections page on that record, outlined. | 17 record links, each opened on its record | (no visible change) |
| 30 | Open an address Kinodex has no page for, #/nonsense, then one under a real page, #/title/tt-lantern-hill/nonsense. | The first shows the not-found page with no tab highlighted and a way back; the second shows the title page under Titles. | #/nonsense: the not-found page, 0 tab(s) highlighted, 1 link(s) to Titles; #/title/tt-lantern-hill/nonsense: the title page under Titles | (no visible change) |
| 31 | Open Lists while the Host times out once on the lists read. | The page asks again and shows the lists; no error is shown. | Lists shown after one timed-out read; status "Up to date." | (no visible change) |
| 32 | Open Lists while the Host times out on every lists read (3 times). | The page shows "This page could not be loaded", "Kinodex did not answer in time" and Retry in place of the page, under the Lists tab. | This page could not be loaded \| Kinodex did not answer in time. \| Kinodex may be busy. Nothing was changed. \| Retry | [p2-32](p2-32.jpg) |
| 33 | The Host answers again; click Retry. | The Lists page shows. | Lists shown: 6 list(s) | [p2-33](p2-33.jpg) |

### C1. Core interaction, titles (W1): filter Browse to Drama, page 2

Original: IMDb, Title page: name, then year, certification and runtime; genres; Director, Writers and Stars; streaming services and "Set your preferred services"; Add to Watchlist; the Parents guide; layout pairs [`browse`](../../../../apps/kinodex/evidence/layout/report/index.html#browse).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Titles, choose Genre "Drama", Apply, then Next. | Rows 26–50 of the Drama titles; the address holds the filter and page. | 90 titles · 26–50 at #/titles/~genre%3ADrama%2Cpage%3A2 | [c1-01](c1-01.jpg) |
| 2 | Reload the page. | The same filter, page and rows. | 25 rows at #/titles/~genre%3ADrama%2Cpage%3A2 | (no visible change) |
| 3 | Read the same page through MCP. | titles.search with genre Drama, offset 25 returns those rows in that order. | 90 Drama titles; rows 26–50 match | (no visible change) |

### C2. Core interaction, watchlist and diary (W3): add a title, log a watch

Original: Letterboxd, Watchlist: the count above the poster grid, filters and sort, actions and "How to add" at the side; IMDb's watchlist for the empty state; layout pairs [`watchlist`](../../../../apps/kinodex/evidence/layout/report/index.html#watchlist), [`log`](../../../../apps/kinodex/evidence/layout/report/index.html#log).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | On Lantern Hill's page click "+ Add to watchlist". | The button reads "On your watchlist". | ✓ On your watchlist | [c2-01](c2-01.jpg) |
| 2 | Reload, then open the watchlist. | Still on the watchlist; its poster is in the grid. | YOU WANT TO SEE 15 TITLES | [c2-02](c2-02.jpg) |
| 3 | Read the watchlist through MCP. | watchlist.get lists the title last. | 15 titles, version 2 | (no visible change) |
| 4 | Log a watch of Lantern Hill on Nov 29, rated 4 stars, and Save. | The entry appears in the title's diary. | Logged Lantern Hill on Sun, Nov 29, 2026. | [c2-04](c2-04.jpg) |
| 5 | Reload, then open the Diary. | The Nov 29 entry is in November 2026 with its poster and 4 stars. | NOV — 2026 — 29 — Lantern Hill	2025	★★★★				✎ | [c2-05](c2-05.jpg) |
| 6 | Read the diary through MCP. | diary.list has the entry on Nov 29, 4 stars. | {"watched_on":"2026-11-29","rating":4} | (no visible change) |

### C3. Core interaction, alerts (W4): set an alert on Ambervane

Original: JustWatch, Search result that does not stream: "Let us notify you when you can watch it" and Notify me; layout pairs [`title-offers`](../../../../apps/kinodex/evidence/layout/report/index.html#title-offers).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | On Ambervane's page set "When it is on my services". | Alert set; the Alerts page lists it. | Alert set: Tell me when it is included with one of my services. | [c3-01](c3-01.jpg) |
| 2 | Reload, then open Alerts. | The Copper Sky rule is listed as active. | Ambervane — Active — Tell me when it is included with one of my services in US. — Set Dec 1, 2026, 9:00 AM PST — Change — Delete | [c3-02](c3-02.jpg) |
| 3 | Read the alerts through MCP. | alerts.list has one active available_on_my_services rule for Ambervane. | available_on_my_services, active | (no visible change) |

### C4. Core interaction, corrections (W5): Salt Year's theatrical runtime

Original: IMDb, "Contribute to this page": Suggest an edit or add missing content, Edit page; layout pairs [`edit-runtime`](../../../../apps/kinodex/evidence/layout/report/index.html#edit-runtime).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Suggest an edit on Salt Year: theatrical runtime 142 minutes, with evidence. Submit. | Correction submitted; the Corrections page shows 118 → 142 min. | Correction submitted: Runtime of a version of Salt Year, 142 min. Kinodex will decide it. | [c4-01](c4-01.jpg) |
| 2 | Reload the Corrections page. | The correction is still there, submitted. | Salt Year — Submitted — Runtime of a version · Theatrical version · submitted Dec 1, 2026, 9:00 AM PST — 118 min — → — 142 min — Evidence: The cinema listing gives 142 minutes. — Withdraw | [c4-02](c4-02.jpg) |
| 3 | Read the corrections through MCP. | corrections.list has it, 118 → 142, submitted. | 118 → 142, submitted | (no visible change) |

### C5. Core interaction, where to watch (W2): add Plumvale to the services

Original: IMDb, "Set your preferred services" under Streaming (JustWatch's settings page was not captured).

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open the account, tick Plumvale and Save. | Saved; the header lists Plumvale. | Dana Marsh — US · Brightreel, Northcast, Plumvale | [c5-01](c5-01.jpg) |
| 2 | Reload the account page. | Plumvale is still ticked and in the header. | Dana Marsh — US · Brightreel, Northcast, Plumvale | (no visible change) |
| 3 | Read the account through MCP. | account.get lists Brightreel, Northcast and Plumvale. | brightreel, northcast, plumvale | (no visible change) |

### L1. Live updates: a change made over MCP shows on the open page within a few seconds; an open editor is kept

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open Lantern Hill. A separate Agent MCP session logs it, watched Nov 28. Wait; do not click. | Within a few seconds the page re-reads Kinodex: the diary count goes up and the page says it was updated. | 2 reviews · 1 diary entry → 2 reviews · 2 diary entries; status "Updated with a change made elsewhere." | [l1-01](l1-01.jpg) |
| 2 | Open the watchlist editor (Edit order). The MCP session logs another watch. Wait. | The editor stays as it is; the page says Kinodex changed and to Refresh. | Status "Kinodex changed since this page opened. Refresh to see the change." | [l1-02](l1-02.jpg) |
| 3 | With Watchlist open, make every account read time out (the Host answers 400 "MCP request timed out"); wait for the page's own re-read, then let the Host answer again. | While the reads fail, the status line says Kinodex did not answer and the page keeps the watchlist; never "Up to date.". When the Host answers again, the next re-read clears the message. | During: "Kinodex did not answer just now. This page shows what was last read; it will try again." (7 account reads timed out); after: the message is cleared | [l1-03](l1-03.jpg) |
| 4 | On Fieldglass, set "When it is on my services" (it already is), then wait for two of the page's re-reads. | The refusal stays on the status line; the idle message never replaces it. | Status after 7 s: "That is already true now: it is included with Brightreel in the US until Dec 2, 2026, 11:59 PM PST. No alert was saved." | (no visible change) |

### Z1. The same pages in a browser set to Los Angeles and one set to Kolkata read the same

| Step | Action | Expected | Observed | Screen |
| ---: | --- | --- | --- | --- |
| 1 | Open the notices, alerts, corrections, reviews, the diary, a diary entry and Lantern Hill in both browsers. | Every page reads the same, word for word. | Browser zones Asia/Calcutta, America/Los_Angeles; pages that differ: none | [z1-01](z1-01.jpg) |

## Intentional differences from the originals

- **Pictures are Kinodex's own.** Posters, stills, headshots, avatars and service marks are original artwork drawn for Kinodex's synthetic catalog (SVG files from `dev/build-art.cjs`), not the originals' photographs or artwork. No logo or branding of IMDb, JustWatch or Letterboxd is copied.
- **Ratings.** IMDb's star rating and Letterboxd's histogram are computed from Kinodex's synthetic public reviews, with the person's own latest rating beside them. There are no user counts, critics or Metascore.
- **Parents guide votes.** Kinodex stores one severity per category, so the severity bar has no vote count and there is no "Add an item"; a correction is suggested through Suggest an edit.
- **Nothing plays.** JustWatch's Watch Now buttons and IMDb's trailer and videos have no counterpart: Kinodex records offers and plays nothing. The title page's Photos shows the title's one still. "Free" means free with ads; there is no Disc tab.
- **Episodes.** IMDb shows every episode's plot; Kinodex hides a synopsis until the viewer has watched the episode (its spoiler-safe setting, on by default), so its episode rows hold the still, the title with the date and a Log button.
- **Leaving dates.** JustWatch says "Leaving tomorrow"; Kinodex gives the exact end in the account's time zone ("Leaving Dec 5, 11:59 PM PST", "Leaving today at 11:59 PM PST"; GMT for Ines).
- **Notify me** sets Kinodex's "on my services" alert for the account's region, the rule the approved workflow W4 defines.
- **No likes or tags.** Kinodex diary entries have no liked field or tags, so the log form has neither: who it was watched with stands where Letterboxd has tags, and the diary shows it where Letterboxd has the heart. Reviews have no like or comment counts.
- **Watchlist and list side actions.** Letterboxd's side panels offer privacy, import, export, clear, like, clone, stats and share; Kinodex has no such operations, so its side panels offer what it has: Edit order and Where to watch them, Edit list and Delete list, and "You've watched N of M" from the diary. Genre filters are left out because watchlist and list items carry no genres.
- **Account.** IMDb's "Set your preferred services" opens Kinodex's own region and services page; JustWatch's settings page has no capture (N/A above: no JustWatch account).
- **Spoilers.** Guide items, other people's spoiler reviews and later episode synopses are read only after the person asks.
- **Confirmations.** Remove, Delete and Withdraw ask first, with Cancel.
- **One account per run.** The loopback Host binds one run and one account; there is no sign-in, and Ines is a second run.
- **Watchlist order.** Letterboxd's watchlist has only sorts. Kinodex's watchlist keeps the person's own order, with Edit order (W3), so `#/watchlist/edit` has no original page (N/A above).

## Results by layer

| Layer | Command | Result at `d39047c` |
| --- | --- | --- |
| GUI (browser acceptance) | `node apps/kinodex/tests/browser.cjs` | PASS, 325 checks over 188 steps in 29 sequences, on Node 22.23.2 (Chromium) and 18.20.8 (Chromium), and in installed Google Chrome |
| Layout | `layout_compare.py` on [the committed facts](../../../../apps/kinodex/evidence/layout/) | pass, complete: 19 of 19 pairs scored; 0.503 per pair, 0.490 per Kinodex page, 0.511 per original page; 7 Kinodex pages N/A |
| MCP | `npm run app:verify -- --app apps/kinodex`; `node apps/kinodex/examples/mcp-walkthrough.cjs`; `node apps/kinodex/examples/dataset-demo.cjs` | Verifier 52 checks; walkthrough 119 checks; dataset demo 36 checks; Node 22.23.2 and 18.20.8 |
| Business (App only) | `cd apps/kinodex && npm test` | 48/48, Node 22.23.2 and 18.20.8 |

Screenshots do not replace the MCP or business tests; all three run separately. The layout scores support layout review; they are not App acceptance.
