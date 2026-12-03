# Tidepool Audio 1.0.0: implementation and verification

Owner: @byshail. App `tidepool` 1.0.0 under `apps/tidepool/`; public runtime 1.6.0, Core API 1.2.0, no App dependencies.

- **Plan.** It implements the plan in [PR #216](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/216), `proposals/environment/tidepool-audio.md` at `575bb90fec3e44be6a7f46ce66fe6a7577a1029f`. The assigned Track reviewer approved it for implementation on 2026-11-24 with `/approve-plan` for that commit at 07:05:26Z; the bot recorded the approval after a repeated command at 21:56:00Z.
- **Proposal file.** Unchanged since that commit (blob `307acdf79525bccc546e772a7481c11c9301cfaa`).
- **Package.** At commit `ebef310`. This report is updated in the next commit, which changes only `docs/validation/`. The first submission was `e4096de` (package `4149b6c`). The second, `da7f538` (package `feec7df`), added the clock cutoff and the [evaluation dataset](#evaluation-dataset-and-clock-cutoff-added-after-plan-approval-260) required since #260. The third, `c793863` (packages `cf8982b` and `7fc8f06`), answered the implementation review of 2026-11-28 ([below](#review-of-2026-11-28)). The fourth, `a9da6ce` (packages `c45b614` and `e06565d`), answered its follow-up review ([below](#follow-up-review-of-2026-11-28)). The fifth, `a1ccd7c` (package `2aee638`), answered the second follow-up review ([below](#second-follow-up-review-of-2026-11-28)). The sixth, `cdf5955` (package `c453861`), added a business web page ([below](#web-page-added-2026-11-30)); no review of this App asked for one, and a Track reviewer recorded on #217 that "A GUI or website is required of every Environment in this track". The seventh, `9a79181` (package `f01de08`), answered the re-review of 2026-11-30 ([below](#re-review-of-2026-11-30)): catalog text written per track and episode, varied release and charge times, the family's time zone and no record IDs on the page, and screens matched to signed-in references. This one (package `ebef310`, built in `ba7a8f0`, `5f55753`, `85f7514` and `ebef310`) answers Chenngzz's note of 2026-12-02, which asks for the four parts of the GUI standard ([below](#gui-round-of-2026-12-02)): original pictures, full lists, shared-state refresh, relative dates, the Spotify and Pocket Casts layouts, checks of every route and control, and the layout comparison.

This document records implementation evidence; it claims no acceptance.

Checked on 2026-12-03 (UTC) on macOS 27.2.1 (Darwin arm64) with Node v22.23.2 and v18.20.8. All data is synthetic. The runs used temporary directories and local stdio MCP, with no network, credentials or model API. The browser acceptance used the loopback Web Host, in headless Chromium (Playwright's) and in installed Google Chrome 158.0.8127.107. Only the layout comparison used the network: it read public Spotify and Apple Podcasts pages, signed out, in installed Google Chrome. Versions, the package hash and every count below are in [tidepool/index.json](tidepool/index.json), next to the raw reports.

**Policy revision.** The evidence follows `docs/gui-standard.md`, `docs/submission-evidence.md` and the review checklist (`docs/review/app-implementation-checklist.md`) at `main` `4d815e7`.

**Automated outcome: passed.** The layout comparison is complete. Independent reproduction, official CI on the implementation commit and human review are still to come.

## Evidence

| Evidence | Result | What was exercised |
| :--- | :--- | :--- |
| App-only business tests, package alone | 45 passed, on both Node versions | A copy of `apps/tidepool/` with nothing beside it, run with only `PATH` and `LANG` set. The tests call the real business functions through an App-only harness that mirrors Core's handling of events and of `env.advance_time`: the clock moves to the event's time before validation, and a failed event rolls back. Every result is checked against `tools.json`, and every refused call or event is checked to leave business data identical. |
| Event example and generated files | Passed, on both | `examples/run.cjs` from the package alone. `dev/build-fixtures.cjs`, `dev/build-contracts.cjs`, `dev/build-dataset.cjs` and `dev/build-art.cjs`, run in a copy, leave every committed file byte-identical: fixtures, example events, policies, task data, dataset counts, schemas, `tools.json` and the pictures. |
| Public App verifier | 50 checks passed, on both ([node22](tidepool/public-runtime.node22.json), [node18](tidepool/public-runtime.node18.json)) | An isolated package copy, then real MCP. Agent discovery shows no Infra tools. It covers published input and output of the 16 tools the default `scenario` profile lists, the Agent denied all seven Infra operations, history loading and rejection, the declared event with retry and conflict, reset, a separate run and a restarted process. |
| CI job, reproduced | `tidepool: PASS`, on both | `node runtime/ci/verify-submissions.cjs . <out> a53babc…`, the command of the `public-runtime` job, with the base at `main` `a53babc`, which the branch has merged. It selected `tidepool` only (`full: false`). |
| Real-MCP walkthrough | 158 checks passed, 304 calls traced, on both ([node22](tidepool/mcp-walkthrough.node22.json), [node18](tidepool/mcp-walkthrough.node18.json)) | What the verifier does not exercise for this App, across six loaded instances plus a default-policy one. Every call is joined to run, account, connection and request or event ID. See the list below this table. |
| Evaluation dataset over real MCP | 97 checks passed, on both ([node22](tidepool/dataset-demo.node22.json), [node18](tidepool/dataset-demo.node18.json)) | `examples/dataset-demo.cjs` loads `data/evaluation/seed.json` with its own `dataset.json` as the bundle dataset in one `env.load_seed` request (666,621 bytes), queries it at early, dataset and end-of-2026 clocks with `env.advance_time`, and checks that nothing dated after the clock is visible and no record changes. Two last stages reload it at 2026-04-01 with the task policy. One runs the #216 review's album downloads through Core until one no longer fits (the ninth), checking that receipt's counts, its activity row in `env.snapshot` and an identical retry. The other runs the follow-up review's removal of Sam, then advances to the dataset clock and checks that Sam has no downloads and no collaborator place |
| Web page in a browser | 371 checks over 146 steps in 19 sequences, on both ([evidence index](tidepool/evidence/README.md), [report](tidepool/evidence/report.json)) | `tests/browser.cjs` starts the public Web Host on the evaluation dataset and drives the real controls in Chromium 141.0.7390.37 (Playwright 1.56.1), and the same suite ran in installed Google Chrome 158.0.8127.107, at `ebef310`, with the browser in a non-Pacific zone: the three example requests, every workflow, Kai's and Sam's own runs, a stale page after an independent update, lost responses, not-found, empty and read-only states and a phone-size pass. For GUI standard part 4 it opens 29 routes by address with a reload, back and forward, clicks one visible button of each kind that is not a write on each, checks every link, uses all 30 kinds of write control, compares the pages with times in a second browser zone, and runs 11 core interactions (action, visible result, reload, MCP readback). A separate Agent MCP client confirms every write. 8 failures are provoked on purpose and recorded with the message shown and the recovery; there are 0 unexpected console errors or failed requests, and the scan of every step finds no record ID, UTC or raw time, time without the family's zone, or empty value ("null", "undefined", "NaN", "[object Object]"). |
| Layout comparison | Complete: 22 of 22 pairs scored, average 0.56 (0.34 at `f01de08`), 16 at or above 0.50 ([layout README](../../apps/tidepool/evidence/layout/README.md)) | `gui-layout-compare` (unmodified, `main` `a53babc`) on 22 pairs of Spotify, Apple Podcasts and Pocket Casts pages and Tidepool's, at 1360×900, in installed Google Chrome; facts, scores and the side-by-side report are committed in [`apps/tidepool/evidence/layout/`](../../apps/tidepool/evidence/layout/). The scores support layout review; they are not App acceptance. |
| Dataset coverage | 474 distinct dates in 24 of 24 months ([coverage.json](tidepool/coverage.json)) | `dev/coverage-report.cjs --json` over the delivered file; details below |
| Data realism | 0 problems (`tests/realism.cjs`); the dataset at `cdf5955` has 53 | Track and episode text, release and charge times, playlist additions, overlapping sessions and the history's spread, measured as in the re-review of 2026-11-30 ([below](#re-review-of-2026-11-30)); the business tests run it on the dataset and on a copy that breaks each rule. |
| Repository suite | 22/22 stages passed, on both ([node22](tidepool/reference-suite.node22.json), [node18](tidepool/reference-suite.node18.json)) | The unchanged public suite (`npm test`) with this package present. |
| Independent base validator | Passed, 50 checks ([report](tidepool/base-runtime.json)) | An unmodified export of `main` at `a53babc328865678d04ca6d971ae7e4e0a3273ca`, which the branch has merged, validated the candidate checkout with its own `runtime/ci/verify-submissions.cjs`. It selected `tidepool` only. The PR's base is `a4bce02`; against it, the merge makes the job select every App. |
| `main` merged | `a53babc`, merge commit `4f8d8f6` | `main` at `a53babc` is merged into the branch, because its Web Host serves a page's same-origin files (`pale.web` `root` and `public`), which the pictures need. Every check in this table ran on the merged tree. `main` has since moved to `4d815e7`, which changes only `docs/`. |
| Package identity | `a5ba333f7dd11f941325a6b809307e488cb3310041abacc2cc50ece5548d2299` | The same package hash appears in the two verifier reports, the base validator report, the two walkthrough reports, the two dataset reports and both browser reports. Git tree `3480589b518b0a5256f35b5fc5290103a1347b5e`; 6,746,494 bytes in 181 tracked files. |
| Human review | Pending | Realism of the catalog, listening history and billing, including the generated dataset; that artists, shows, people and prices are fictional. |

The walkthrough's instances:

| Instance | What it covers |
| --- | --- |
| Priya | The main family's manager |
| Sam, Kai | The same family seed bound to their own accounts |
| Narrow | A task policy that narrows by member |
| Trip | A fresh instance for example request 3 |
| Leila | The second family's task data, loaded directly with its own dataset |

Across them the walkthrough exercises:
- all 33 tools and the seven event types;
- the three approved event examples;
- the three example requests, answered from what each account saw;
- replays, `idempotency_conflict` and `stale_version`;
- event lookup failures, each with `applied: false`, a `deny` audit row and no receipt;
- six clock steps with no event;
- one activity row per committed write or event, joined to Core receipts;
- reset of data and clock per instance.

## Reproduce

From the candidate checkout, with Node 18 or 22 and nothing to install:

```sh
cd apps/tidepool && npm test && npm run example && cd ../..
npm run app:verify -- --app apps/tidepool --output .artifacts/tidepool.json
node runtime/ci/verify-submissions.cjs . .artifacts/submissions a53babc328865678d04ca6d971ae7e4e0a3273ca
node apps/tidepool/examples/mcp-walkthrough.cjs > .artifacts/tidepool-walkthrough.json
node apps/tidepool/examples/dataset-demo.cjs > .artifacts/tidepool-dataset-demo.json
node apps/tidepool/dev/coverage-report.cjs
node apps/tidepool/tests/realism.cjs
npm test
```

- **Browser acceptance:** it needs the repository's pinned Playwright (`npm ci`, then `npx playwright install chromium`): `node apps/tidepool/tests/browser.cjs --out .artifacts/tidepool-web`. To use the page yourself, run `node apps/tidepool/examples/web.cjs` (add `--account sam`, `noor` or `kai` for another member's account) and open the printed link.
- **Package alone:** copy `apps/tidepool/` to an empty directory and run `npm test` and `npm run example` there.
- **Generated files:** run `npm run build:fixtures`, `npm run build:contracts`, `npm run build:dataset` and `npm run build:art` in a copy, in that order, and compare it with the original (`node dev/build-art.cjs --check` checks the pictures alone).
- **Layout comparison:** `python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/tidepool/evidence/layout/reference.json apps/tidepool/evidence/layout/candidate.json --title "Tidepool Audio and Spotify / Apple Podcasts / Pocket Casts" --no-report` reproduces `layout-compare.txt` byte for byte; the [layout README](../../apps/tidepool/evidence/layout/README.md) gives the capture commands.
- **Independent check:** run this from a separate export of the base revision:

```sh
node runtime/ci/verify-submissions.cjs /path/to/candidate /path/to/reports a53babc328865678d04ca6d971ae7e4e0a3273ca
```

The base export was not modified and nothing in it came from the candidate.

## Workflow evidence

Each row reads: starting state → action → observed result, then a control that must leave state unchanged.
- "B" numbers are the business tests in `apps/tidepool/tests/business.test.cjs`, in run order.
- "W" numbers are the walkthrough checks in the reports above.
- The fixture is the Raman-Ellis family at Tuesday, Nov. 24, 2026, 19:00 Pacific: Priya (plan manager), Sam, Noor (teen) and Kai (child, explicit filter on).
- The task data is Leila Haddad's one-member account with a declined November payment.

| Workflow | Starting state → action → observed result | Failure or control | Where |
| :--- | :--- | :--- | :--- |
| Commute on earbuds (request 1) | Priya stopped Field Notes 112 at 31:10 on her earbuds. Infra applies the approved kitchen-speaker `listening.record` (113, 19:42) and a second one (114), both under her account → her history shows both kitchen sessions. The agent puts 112 at 31:10 and then the new 52-minute Harbor Hours episode at the front of Up Next (list version 2), and downloads both to her phone, which has about 300 MB free and Harbor Hours auto-download off → both are queued with bytes reserved and read downloaded at their completion time. The reply says the queue runs 62:50 at 1×, past 40 minutes. | The kitchen sessions' played state is left as it was. Sam's stored progress on 113 is untouched, his own account still reads 600 s, and his history has no kitchen session. | B5, B7, B8; W6–W12, W17–W38 |
| A clean road-trip playlist (request 2) | Sam's shared "Road trip ideas" holds two explicit tracks with clean versions and one without. The agent creates the collaborative "Road trip", owned by Priya with Sam, Noor and Kai as collaborators, using the clean versions and leaving the third track out. The approved `playlist.edit` (`playlist_ref` `{mem-priya, "Road trip"}`, author Noor) then adds `tr-saltline-07` at position 4 with Noor as author, one new version and a notice for Priya. The agent swaps in its clean version in place; Kai's filter is unchanged. | Before the playlist exists, the same event fails `target_not_found` with `applied: false`, a `deny` audit row, no receipt, and data and clock unchanged; it commits later under the same `event_id`. Two "road trip" playlists give `ambiguous_target`. Noor on Priya's private playlist gives `not_collaborator`. An agent-created playlist named by `playlist_id` gives `target_not_found`. | B16; W41–W59 |
| Before a flight (request 3) | Priya's phone holds 15 played downloads of two shows she unfollowed. Her Up Next fits, but the second saved album returns `storage_full`. The agent removes the played downloads and downloads the queue and both albums. The reply gives the phone's offline check, Monday, Nov. 30, 7:00 PM Pacific, which falls during the trip. It also says the plan stays Family: the two unused slots carry no charge, and Duo allows 2 of 4 members. | `storage_full` leaves data unchanged. After 30 days without a check-in, with no event, every phone download reads `needs_check` and `family.get` counts them. | B8, B9; W113–W123 |
| W1 Catalog | Kai's search marks explicit tracks `filtered` and places each one's clean version right after it. `catalog.get_item` returns an episode's chapters, end marker and the caller's position. | An unknown ID: `not_found`. A removed episode cannot be queued (`unavailable`). An episode of a removed show cannot be queued or played. | B3, B4; W21–W22, W97–W98, W112 |
| W2 Listening and progress | A session to the end of 112 marks it played for Priya → `progress.set` back to 31:10 records `set_by: agent` and the replaced value, and adds no session. | A position beyond the duration: `invalid_position`. An unknown episode: `not_found`. A session on a device signed in to another member, past the item's length or longer than its time allows: `invalid_event`. All leave state unchanged. | B5, B6; W106–W111 |
| W3 Follows, Up Next and downloads | Up Next is replaced as a whole list (version 2). A download completes one simulated minute after acceptance. A download played on the train is auto-deleted two days later by time alone. Follow, settings and unfollow writes commit. On publish, auto-download keeps the newest *n* and records `storage_full` in the follower's notice. An ended follow reads as a follow between its start and end, and unfollowing stores one. | A stale list version: `list_version_mismatch`. Exceeding the cap: `storage_full`. Cancelling a queued download releases its bytes. Unfollowing keeps downloads. Overlapping follows of a show: `invalid_seed`. | B7–B13, B40; W24–W36, W39–W40, W69–W73, W88–W92 |
| W4 Playlists | Noor's `playlist.edit` on the seeded collaborative "Family car songs" records her as author → Kai's account keeps the explicit track and marks it skipped for him. The owner renames a shared playlist. | A collaborator changing visibility: `forbidden`. A removed collaborator's earlier additions stay. | B14, B15; W15–W16, W93, W99–W100 |
| W5 Family plan and controls | Priya invites Ana; a declined response frees the slot; Ana is invited again and the approved acceptance event makes her active. Family → Duo is refused for five members. `members.remove` for Noor returns the six-field impact `family.get` showed beforehand: two collaborations ended and her shared playlist hidden from the family. | `already_invited`, `already_member`, and `target_not_found` for a response with no open invitation. `no_pending_change` with nothing scheduled. Sam's account changing Kai's filter: `forbidden`. A plan call naming another member: `forbidden`. A task policy narrowing by member: `permission_denied`, audited with the `id`. | B19, B20; W60–W68, W74–W82, W86–W87, W101–W105 |
| W5 Billing (task data) | Leila's payment is due within its grace period → an upgrade is refused → the grace period ends by time and downloads read `needs_check` → the `paid` event restores them. An upgrade to Duo adds 221 cents of proration to the next invoice, equal to the quote. A downgrade back to Individual is scheduled, revoked, and kept-then-revoked by choosing the plan in effect. After period end, by time, she is on Individual and the invoice is 1320 cents, pending. | New downloads wait for payment. Revoking twice: `no_pending_change`. Choosing the plan in effect with nothing scheduled is refused. | B17, B18; W132–W151 |
| Time alone (the review's close check) | Six `env.advance_time` steps with no event: download completion, auto-delete, the 30-day check, billing period end, grace end, and period end with a downgrade. Each commits, business data and activity rows stay byte-identical, Core audits only the clock change, and `family.get` agrees with `downloads.list`. | The billing period end moves to Dec. 3 with the invoice pending and the account active; no record is created. | B8, B10, B17, B18; W32–W36, W69–W73, W119–W128, W134–W137, W147–W151 |
| Core contracts and records | A byte-identical `env.apply_event` resend and an identical `upnext.set` retry are duplicates with no new version. Each of four instances has one activity row per committed write and per applied event, each joined to a Core receipt. | Changed event or request content: `idempotency_conflict`. An old version: `stale_version`. The default policy exposes the 16 reads only and denies writes. The Agent cannot inject events or advance the clock. | B21; W1–W5, W13–W14, W25–W27, W83–W85, W94–W96, W129–W131, W152–W154; verifier |
| Seeds, reset and instances | The fixture recomputes progress from its sessions. Clean versions match their title and artist, and files are under 1 MiB. In all three seeds nothing plays or downloads on a device before its registration or after its last check-in, and automatic downloads and notices follow from follows and publishes; every member sees all of their records at every month end; times, buffering and gaps vary. The task data loads directly with its own `dataset.json`. Reset restores the loaded family, history, catalog and clock of that instance only. | Inconsistent seeds are refused (`invalid_seed`), including a session or download before its device's registration; `listening.record` refuses such a session. The fixture also validates under a January clock, because seed dates are never compared with the run clock. Resetting Priya's instance leaves Sam's as it was. | B1, B2, B37–B39, B41; W132, W155–W158 |

## Evaluation dataset and clock cutoff (added after plan approval, #260)

The plan was approved on 2026-11-24; #260 published the Environment data rule on 2026-11-25. This scope was added after the plan was approved, for that rule (`docs/submission-evidence.md`, sections 3 and 4) and the reviewer's clock-gap finding on a sibling App. Error codes and events are unchanged; the 2026-11-28 revision added `later_history_removed` to every write tool's output and as an optional activity-row field ([below](#review-of-2026-11-28)).

**Clock cutoff** (`src/visible.cjs`):
- Reads, writes and events see the data as of `ctx.virtual_now`. A record exists from the time it happened: an episode from `published_at`, an album and its tracks from the start of the release day (in the billing anchor's offset), a session from `ended_at`, a download from `requested_at`, a payment from `at`, a member from `joined_at`, and so on.
- State a record gained later reads as it was before:
  - a later removal or response is undone;
  - progress and play counts come from the visible sessions;
  - a device's later check-in reads as the end of its latest visible session or completed download, or its registration (since the second follow-up review; before, its latest session).
- Scheduled fields stay visible: `completes_at`, `auto_delete_at`, timeline `from`.
- A write or event on a later record fails (`not_found`; `invalid_event` or `target_not_found` for events) and changes nothing.
- Changed records replace their stored form, including a later stored record with the same key.
- If later family records cannot coexist with a change (validation fails), the family is stored as it reads at the clock plus the change; later albums, tracks and episodes are kept.
- Every later record that a change drops or replaces, in either case above, is reported: the change's activity row holds it as stored (`later_history_removed`, by family), and the write's receipt counts it per family; both are `null` otherwise (B31–B33, [below](#review-of-2026-11-28)).
- Before the bound member's `joined_at`, every tool returns `not_found`.
- The README carries the field table.

**Dataset** (`data/evaluation/`, version 1.0.0):
- `seed.json`: sha256 `c67080c25fcbf944cc5809547d6ccfeaf59e7d76f1156a6d0140aaccf25f0c5b`, 669,040 bytes (658,996 compact), 1,198 records as counted by `plugin.records`.
- `dataset.json` validates against `schemas/dataset.schema.json` (tested) and records the seed's bytes and sha256 under the generated source's `generation.parameters.outputs['seed.json']`. The demo loads the seed with this file as the bundle's `dataset`.
- Window 2025-01-01 to 2026-12-31, America/Los_Angeles; dataset clock 2026-11-24T19:00:00-08:00 (the fixture clock).
- Contents: Priya's 2025 on the Individual plan (154 sessions on her old phone; follows of Harbor Hours and Kettle Theory, and of Field Notes from April 12 to Oct. 4; 17 Field Notes downloads, each auto-deleted two days after she played it; 6 saved tracks and a private playlist; 74 notices; 12 invoices, one declined and paid); the fixture's 2026, verbatim except two follows; and each show's episodes on their release schedules (`dev/release-schedule.cjs`) from January 2025 to December 30, 2026, with titles and notes written per episode (`dev/catalog-text.cjs`).
- Five fixture records change for the 2025 story, and the test lists them: `family.created_at`, Priya's `joined_at`, `billing` anchor and timeline, and the start of Priya's Harbor Hours and Kettle Theory follows.
- All records are synthetic: 1,084 counted records from the fixture, 4 changed and 461 generated by `dev/build-dataset.cjs`: episodes with their written text on the release schedules, and Priya's 2025 from seeded streams (20250103 for episode lengths and choices, 20250104 for times, 20250105 for charge times). No real source exists for the invented catalogue.

**Coverage** (`node apps/tidepool/dev/coverage-report.cjs`):
- 1,556 dated records: 1,549 counted, 7 excluded (albums released 2022-2024, before the window).
- 474 distinct dates in 24 of 24 months, 465 on or before the dataset clock; the sources include 8 in-window album releases.
- Longest gap 9 days (2026-11-25 to 2026-12-03).
- Family records fall on 393 dates; their longest gap before the clock is 11 days (2025-02-07 to 2025-02-17).
- Only the catalogue is dated after the dataset clock (see Not claimed).
- 0 identical episode texts; 0 pairs at word 5-gram Jaccard ≥ 0.8.

| Command (at `ebef310`) | Node 22.23.2 | Node 18.20.8 |
| --- | --- | --- |
| `npm test` (apps/tidepool) | 45 tests, 45 pass | 45 tests, 45 pass |
| `node runtime/cli.cjs verify --app apps/tidepool` | passed, 50 checks | passed, 50 checks |
| `npm run walkthrough` (apps/tidepool) | passed, 158 checks (same checks and reference replies as the v1.0.0 evidence) | passed, 158 checks (same) |
| `node apps/tidepool/examples/dataset-demo.cjs` | 97 checks; one `env.load_seed` of 666,621 bytes, with `data/evaluation/dataset.json` as the bundle's `dataset` | 97 checks |
| `dev/build-fixtures.cjs`, `dev/build-contracts.cjs`, `dev/build-dataset.cjs`, `dev/build-art.cjs` in a copy | byte-identical output | byte-identical output |

All reports carry package sha256 `a5ba333f7dd11f941325a6b809307e488cb3310041abacc2cc50ece5548d2299`.

New tests in `tests/business.test.cjs`:
- *a seed loaded before its latest record shows only what existed at the clock* (Leila's task data on Oct. 1, 2026, then advanced to Nov. 24 with no data change; and on Feb. 1, 2026, before an album's release);
- *at a mid-2026 clock a device that played recently reads as checked in then and keeps its downloads*;
- *a write before a seeded later record with the same key replaces it; other later records stay*;
- *a write that the later family records cannot coexist with drops them and keeps later episodes*;
- *before the account exists every tool returns not_found and family events are refused; catalog events apply*;
- *events count only visible records: playlist positions, newest-n auto-downloads and seeded later IDs*;
- *the evaluation dataset matches its dataset.json and keeps every fixture record except the five its 2025 story extends* (three before the second follow-up review);
- *at the dataset clock the fixture facts read the same for Priya and Sam*;
- *the evaluation dataset loads at any clock in its window and shows nothing dated later* (2025-03-15, 2025-12-31, the dataset clock, 2026-12-31);
- B31 *a write at an early clock that drops later family records reports each one in its receipt and activity row*;
- B32 *every kind of early-clock collision reports the later record it replaced, and a plain write reports nothing*;
- B33 *an event at an early clock that replaces a later record keeps it in the event's activity row*;
- B34 *a member removed at an early clock stays removed: their later records are dropped with the later family history and reported*;
- B35 *a seed's removed member has nothing dated after the removal, no download left and no collaborator place*;
- B36 *after a removal at the clock, writes and every event type naming the member apply or are refused, and the data stays valid*;
- B37 *every seed's history agrees with itself: devices, follows, automatic downloads and notices*;
- B38 *nothing dated at or before a clock appears only at a later one: month by month, every member sees all their records by then*;
- B39 *the family's history varies: start times, buffering, gaps between days, and when things were saved, followed and downloaded*;
- B40 *an ended follow reads as a follow between its start and end; changes to it at an earlier clock report the end they replace*;
- B41 *nothing plays or downloads on a device before it was registered (seed rule and listening.record)*;
- B42 *the evaluation dataset passes the realism checks: written titles and notes, release and charge times, playlists, one session at a time* (re-review of 2026-11-30);
- B43 *each realism rule fires on a copy that breaks it*;
- B44 *every album, show, artist and family member in each delivered dataset has its own picture, and dev/build-art.cjs reproduces them* (GUI round of 2026-12-02);
- B45 *every read returns as_of, the run's clock* (GUI round of 2026-12-02).

B37 also checks, since the re-review of 2026-11-30, that nothing plays, downloads, notifies or waits in Up Next before its episode is out, and that no account plays two things at once.

**Added scope against the approval baseline:** the dataset and its three scripts; `later_history_removed` in every write receipt (counts) and as an optional activity-row field (the stored records), from the 2026-11-28 revision; the clock cutoff in `src/visible.cjs`, including the rule that stores the family as it reads at the clock when a write conflicts with later family records; the rule that a removed member has no records after the removal, from the follow-up review; from the second follow-up review, the history drawn from seeded routines (seven devices and 550 sessions, against the plan's six devices and about 200 sessions), `past_follows`, the registration and follow-window seed rules, check-ins read from downloads too, and Priya's Field Notes auto-download turned off; the business web page ([Web page](#web-page-added-2026-11-30)); from the re-review of 2026-11-30, the written catalog text, the release schedules and `tests/realism.cjs` ([Re-review](#re-review-of-2026-11-30)); the GUI round of 2026-12-02, with `as_of` on every read ([Added after approval](#added-after-approval)); and a larger package: 6,746,494 bytes in 181 tracked files under `apps/tidepool/` (2,688,733 at `f01de08`, 2,570,259 at `c453861`), up from 1,118,899 at approval. Of the growth since `f01de08`, 3,728,304 bytes are the layout evidence and 164,782 the pictures. The approval review asked to cover seed history from 2026-01-01 where possible; the dataset now covers 2025 as well.

### Review of 2026-11-28

The implementation review of `da7f538` asked for two must-fixes. Packages `cf8982b` and `7fc8f06` and commit `c793863` answered them; the approved proposal file is unchanged.

- **Must fix 1: the cutoff fallback removed later records without reporting them.** `commit()` in `src/visible.cjs` now compares the stored data with the data it stores, after the merge-or-fallback decision. Every stored record that the clock view hid or showed in an earlier state, and that is no longer stored as it was, is reported. That covers the fallback and the two same-key paths: a later record replaced by the change, and a later active download or open invitation with the same key. The change's activity row holds those records as stored, by family, in `later_history_removed`; the write's receipt counts them per family; both are `null` otherwise. The receipt holds counts rather than IDs because it goes to the Agent, and the dropped records include other members' sessions and payments dated after the clock.
  - B31 is the review's repro: the full dataset at 2026-04-01 and albums added to Priya's phone. The ninth (`alb-copperleaf-1`) returns `later_history_removed: {devices: 6, sessions: 143, progress: 87, plays: 28, follows: 3, upnext: 2, downloads: 33, library: 8, playlists: 4, notifications: 14, billing.payments: 8}`, and its activity row holds those 336 records. Sessions go from 321 to 178, and Priya's history at the dataset clock is 157, which is 242 less the 85 reported sessions dated by then. The eight earlier downloads report `null`.
  - B32 covers the same-key paths (progress, a follow and Up Next replaced at the clock) and a plain write that reports `null`.
  - B33 covers an event: a `listening.record` at 2026-04-01 that finishes an episode whose progress the seed records on Apr. 2 keeps that progress row in the event's activity row.
  - All three check the report against an independent before/after diff, in which a record counts as later when it records a time after the clock.
  - The dataset demo's stage "Early write" runs the repro through Core with the task policy: a `committed` receipt with the counts above, the activity row in `env.snapshot` holding exactly those records as the seed stored them, and an identical retry returning the stored receipt marked duplicate.
  - The README describes the report and tells Task authors to start at or after the dataset clock, or stage later records as scenario events, when the Agent writes.
- **Must fix 2: PR description.** Updated to the validation stage, with the progress boxes checked and a link to this report at the submitted commit.
- **Should fix 3.** The README's dataset section states that there is no family history before 2026 and that a Task needing 2025 family records must supply them. (Superseded by the second follow-up review: the dataset now has Priya's 2025 follows, downloads, saves, a playlist and notices.)
- **Should fix 4 and 5.** The reports stay under `docs/validation/` unless maintainers prefer PR attachments. The templated episode notes are left for the human realism review.

### Follow-up review of 2026-11-28

The follow-up review of `c793863` found both items above fixed and asked for one must-fix and one should-fix. Packages `c45b614` and `e06565d` answer them; the approved proposal file, the evaluation seed (sha256 `88a0c16c…22e8`) and every fixture are unchanged.

- **Must fix 1: a member removed at an early clock came back through their later seeded records.** With the dataset loaded at 2026-04-01, `members.remove` for Sam committed with `later_history_removed: null`, and at the dataset clock `family.get` showed Sam's three later downloads and `playlists.list` showed `pl-family-car` (created 2026-04-04) with Sam as a collaborator. The review offered two fixes; this takes the first, dropping and reporting the records.
  - `validateSeed` (`src/model.cjs`) now rejects, with `invalid_seed`, a removed member who has a record dated after `removed_at`, a download still on a device at the removal, or a collaborator place on another member's playlist. The dated records are devices, sessions, progress, play counts, follows, Up Next, downloads, library saves, notices, the member's own playlists and tracks they added.
  - Writes and events cannot produce such a member: tools act only as the active caller, and events refuse an inactive member, notify and auto-download only for active followers, and let only an active owner or collaborator edit a playlist. A device check-in is not the member's record and is not checked. B36 removes Sam at the fixture clock and then applies each event type naming Sam or Sam's device; each applies or is refused, and the data stays valid.
  - A `members.remove` at a clock earlier than the member's seeded later records therefore takes the existing fallback: the family is stored as it reads at the clock, plus the change, and the later family records are dropped and reported. As for the other conflicts the fallback covers, this drops the whole later family history, not only the removed member's records.
  - B34 is the review's repro, at 2026-04-01 and at 2026-09-01. Each is checked against an independent before/after diff and against what Sam still has after the removal (nothing). At 2026-04-01 the receipt reports the same 336 records as B31 (`sessions: 143, downloads: 33, playlists: 4, ...`), and `pl-family-car` is among them. At 2026-09-01 the playlist exists: the removal ends that collaboration (`collaborations_ended: 1`), the playlist keeps Noor and Kai, and the receipt reports `{devices: 6, sessions: 44, progress: 27, plays: 15, upnext: 2, downloads: 20, library: 1, playlists: 2, notifications: 14, billing.payments: 3}`. After advancing to the dataset clock, `family.get` shows Sam removed with no downloads and `playlists.list` gives Sam no collaborator place. At the dataset clock the same removal reports `null`.
  - B35 checks the seed rule for each record family one second after the removal (`invalid_seed`); a record dated exactly at the removal is valid. A download whose auto-delete time had passed at the removal counts as gone.
  - The dataset demo's new last stage runs the repro through Core with the task policy: a `committed` receipt whose counts match the activity row in `env.snapshot`, then `env.advance_time` to the dataset clock, `family.get` and `playlists.list`.
  - Without the fix, B34 and B35 fail.
- **Should fix 2: tool descriptions.** The 17 write tools' descriptions no longer mention the loaded data or the clock; the README explains `later_history_removed`. Four descriptions that said "current virtual time" or "one simulated minute" (`family.get`, `downloads.list`, `plan.preview_change`, `downloads.add`) now say "now" and "one minute". Against `c793863`, `tools.json` changes only those 20 descriptions; no schema, error code or event changed.
- The README's file table now calls the diagnostics adapter "IDs and counts only", as the previous revision made it.

### Second follow-up review of 2026-11-28

The second follow-up review of `a9da6ce` found the previous must-fix and should-fix resolved, then checked the dataset in full and asked for two must-fixes and six smaller items. Package `2aee638` answers them; the approved proposal file is unchanged. The fixture, the second family's seed and the evaluation dataset are regenerated, so figures quoted in the two sections above were measured on the earlier data: on this data B31's ninth album (still `alb-copperleaf-1`) counts 429 sessions, 84 downloads, 4 playlists and 8 payments among 893 records, B34 at 2026-04-01 reports the same 893, and removing Kai at 2026-01-10 drops 1,109 (the review measured 336 and 450).

- **Must fix 1: the 2026 family history was formula-generated.** `dev/build-fixtures.cjs` now draws it from seeded random streams around each member's routines, and places by hand only the facts the requests use (112 stopped at 31:10 on Nov. 22, Sam 600 s into 113, the 15 played downloads, 297.6 MB free, the Oct. 31 check-in).
  - Priya: a train ride on most weekdays (Harbor Hours a day or more after release, usually over two rides), Kettle Theory by voice while cooking, Overtime Almanac at lunch, Static & Signal and the Lantern Ledger at home, Field Notes on weekend walks, kitchen music on some weekends. Sam: Overtime Almanac on early runs, Harbor Hours on weekend walks from March, Field Notes late at night from August, music in the car. Noor: music after school and at night, Loud Library within a few days. Kai: his own tablet from June 6, Bedtime Bramble most nights (sometimes an old favourite, sometimes asleep before the end), clean music at weekends.
  - 545 sessions (Priya 237, Sam 159, Noor 84, Kai 65; 198 before) on 391 distinct start minutes; no member starts more than 4 sessions at the same minute of the day, and 3 start on a whole minute. Wall time less audio time takes 39 values, the most common in 34 sessions (it was 40 s in 308 of 321). Saves, follows and manual downloads each have their own time of day; 15 of the 34 saves come within five minutes of the member playing the track.
  - Downloads, auto-deletes, released downloads and notices are derived from the history, follows and publishes as `episode.publish` writes them (`dev/download-history.cjs`); a device's last check-in follows its last session or download. The second family's seed is drawn the same way.
  - B39 checks the spread for every member in the fixture and the dataset: start times, buffering, gaps between listening days (at least six values each), and save, follow and download times.
- **Must fix 2: the dataset contradicted itself away from its clock.**
  - Sessions before their device's registration: `validateSeed` refuses a session or download before `registered_at`, and `listening.record` refuses a session that starts before it (B41). B38 checks every member at every month end from January 2025 to the clock: history, downloads, saves and notices list exactly the records dated by then.
  - Auto-downloads from shows Priya never followed: an ended follow is now a record, `past_follows` (optional). She followed Overtime Almanac and Static & Signal with auto-download on March 19 and unfollowed them on June 30 and July 18, after the last episodes she played. Tools and events read an ended follow as a follow between its start and end, and `follows.remove` stores one. `validateSeed` refuses overlapping follows of a show, and an automatic download or new-episode notice outside the member's follows of that show (B40).
  - Her phone streamed after its last check-in: nothing plays or downloads on it after Oct. 31, 20:00; from November she listens on her earbuds and the kitchen speaker. The same check over every device also found Sam's Harbor Hours 88 download (`dl-122`) completing after his phone's last check-in.
  - Notices only for November: a notice now exists for every episode published while its member followed the show (171 in the fixture, 248 in the dataset, which has notices in every month from January 2025), saying "Downloading to …" exactly when an automatic download was made. Collaborator additions to "Family car songs" notify Priya.
  - Priya's Field Notes follow had auto-download on, yet her phone got none of 96–114. Her phone has been offline since Oct. 31, so that follow's auto-download is now off; `fieldnotes-115-publish` notifies her without downloading, and still downloads for Sam (B13).
  - `tests/history-checks.cjs` (B37) checks all three seeds. On the seeds of `a9da6ce` it reports `ls-1003`, `ls-1005`, `ls-1006`, `ls-1120`, `ls-1121` and Leila's `ls-5001` before registration, `ls-1031` and the two late downloads after a check-in, `dl-101`–`dl-115` and Leila's Harbor Hours downloads outside a follow, and the missing notices and downloads; on this package, nothing.
- **Should fix:**
  - **2025.** The dataset adds Priya's 2025 follows, Field Notes downloads, saves, a playlist and notices (see Dataset above). Two fixture follows change their start date for this, so five fixture records change instead of three.
  - **After Nov. 24.** Not done; see Not claimed.
  - **`dataset.json`.** The fixture source says `method: scripted`, `tool: dev/build-fixtures.cjs`, with its stream seeds. `review.status` stays `pending`: it records a maintainer's review of the data.
  - **`later_history_removed`.** Each write's output schema describes it in product terms; only `tools.json` descriptions changed.
  - **Whole-family drop.** The README says in bold, under the clock cutoff, that the fallback drops the whole family's later history, with the Kai example above.
  - **`members.invite`.** Its description no longer mentions the run binding.
- **Closed.** The earlier open item about notices left after an early `follows.remove` is closed: such an unfollow now takes the fallback, because the later automatic downloads and notices of the show fall outside a follow, and the drop is reported (B40). A new follow at an early clock replaces the member's later ended follows of that show alone (B40).

## Web page (added 2026-11-30)

The plan was approved as MCP only, and no review of this App has asked for a GUI. The page is added because a Track reviewer recorded on #217 that "A GUI or website is required of every Environment in this track" ([approval note](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/217#issuecomment-7264763096)). This GUI scope is offered for the maintainer to record: Spotify, Apple Podcasts and Pocket Casts as the reference products, the ones the approved proposal names, and the approved workflows and example requests as the core workflows. `c453861` implements it:

- **Page.** `gui/index.html` and its controller `gui/src/app.js`, declared in `contribution/gui.json` (`pale.web` version 1) for the unmodified public Web Host. Its styles are one constructed stylesheet, since the Host's CSP refuses style attributes and style elements. The Host serves the page and forwards only the Agent tools the run's policy allows. It follows each reference where a listener would look:
  - the library, collaborative playlists, search and the family plan as on Spotify: a left sidebar with Your Library, playlist pages with a header block and a track table (#, title with the explicit badge, album, added by, date added, duration), the explicit filter as each member sees it, and Premium Family's members, filters, invitations and plan changes (preview, confirm, revoke);
  - podcasts as on Apple Podcasts and Pocket Casts: show pages with Follow and per-show download settings, episodes with a length or progress pill, the episode page, Up Next, downloads with storage, the 30-day check and a clean-up of played episodes, and history with Continue listening.

  Tidepool keeps its own name, mark and colours. Since the re-review of 2026-11-30 every time reads in the family's time zone (before, each record's own offset), covers are drawn, invitations go by name, and Up Next, search, the show page, the podcasts library, notifications and the plan pages follow signed-in captures ([Re-review](#re-review-of-2026-11-30)).
- **Writes.** Each write sends the version read for the page and a request ID. A change made elsewhere is reported, not overwritten; a retry after a lost response resends the same request and is applied once, also in the middle of a multi-write control (clean-up, download all). Removals, unfollow, clear and clean-up ask to confirm. Every Tidepool and Core error code has plain wording. Under the read-only `scenario` policy the write controls are hidden and the Host refuses write tools.
- **Launcher.** `examples/web.cjs` starts the Host with the evaluation dataset, loaded once through Infra's `env.load_seed`, for any family member's account (`--account priya|sam|noor|kai`; each member's account is a separate run).
- **Evidence.** [`tidepool/evidence/README.md`](tidepool/evidence/README.md) follows `docs/submission-evidence.md` §1: the implementation identifiers, an evidence index, and an ordered sequence of action, expected and observed result with a screenshot for each step of the example requests, the five workflows and the stale, lost-response, not-found, empty, read-only and phone-size cases. Seventeen reference screenshots sit beside the matching Tidepool screens: twelve product screens captured signed in on 2026-12-01 (Spotify search, account overview, plans and What's New; Pocket Casts search, a followed show, Up Next, New Releases and the library, with empty states), three public product pages captured signed out by script on 2026-11-30 (a Spotify playlist, an Apple Podcasts show and episode), and two help pages kept only as the source of a rule (Spotify's explicit filter, Pocket Casts' automatic downloads), with each file's URL, capture time and conditions. The GUI round of 2026-12-02 replaced the product captures with the layout pairs, whose pictures blur third-party artwork ([below](#gui-round-of-2026-12-02)); the two help pages stay as context ([`reference-provenance.txt`](tidepool/evidence/reference-provenance.txt)).
- **Outcomes by layer** (at `f01de08`; this round's are in the Evidence table). GUI: 139 browser checks over 88 steps, on both Node versions. MCP: the verifier's 50 checks, the walkthrough's 158 and the dataset demo's 97. Business: 43 tests. Data realism: 0 problems.

In package `c453861` no tool, schema, business rule or data changed; `gui/`, `contribution/gui.json`, `examples/web.cjs`, `tests/browser.cjs`, the README, the manifest's `ui` and limitations, and the package scripts are the whole package change.

## Re-review of 2026-11-30

The assigned Track reviewer re-reviewed `cdf5955` (package `c453861`) on 2026-11-30: changes requested, with three must-fix items, four should-fix items, six differences from the reference products and seven data patterns. Package `f01de08` answers them; tool schemas and business rules are unchanged. This section records that answer; the GUI round of 2026-12-02 changed several GUI answers again, and its section gives each item's status now ([below](#gui-round-of-2026-12-02)). The figures come from `node apps/tidepool/tests/realism.cjs` on each head's `data/evaluation/seed.json` (53 problems at `cdf5955`, 0 at `f01de08`), the browser report and the coverage report.

| Review point | What changed | Before (`cdf5955`) | After (`f01de08`) |
| --- | --- | --- | --- |
| Must fix 1: reference screenshots of the original product screens, side by side | Signed-in captures of the screens the reviewer named, paired with Tidepool's screens in the [evidence index](tidepool/evidence/README.md#reference-product). The help pages for Premium Family and Up Next were dropped; those for Spotify's explicit filter and Pocket Casts' automatic downloads are kept only as the source of a rule, because no product screen for them can be captured (below). | 7 references, 4 of them help pages | 17: 12 signed-in product screens (2026-12-01), 3 public product pages, 2 help pages kept as rule sources |
| Must fix 2: generator patterns in the catalog | Track titles and episode titles and notes written one by one (`dev/catalog-text.cjs`) | Titles: 108 of two words from 12 × 10 word lists. Notes: 347 of 347 with "This episode:" and the show summary, 8 openings | Titles: 1 to 8 words, no word in more than 3 titles but articles and prepositions. Notes: 0 and 0, 324 openings (at most 2 notes each) |
| Must fix 3: `contribution/gui.json` status and audience | `status: implemented`, `surface_id: tidepool-web`, `entrypoint {kind: local_web, location: "#example"}`, as the repository's own example GUI declares. The audience stays `["reviewer"]`: `runtime/core/contribution.cjs:50` rejects any other value ("Reference GUI is reviewer-only", reproduced with `app:verify` and `["agent", "reviewer"]`), so the top level cannot repeat the `pale.web` extension's agent and user. The maintainer is asked to record the GUI as added scope. | `declared`, `tidepool-reviewer`, `["reviewer"]` | `implemented`, `tidepool-web`, `["reviewer"]` |
| Should fix 1: invitation by name, not "Person ID" | The invite form lists people by name from `members.list`: everyone invited before (it keeps every invitation with the invitee's name) and former members. The fixture now records Priya's declined invitation to her sister Ana in January 2026. | A "Person ID" field, placeholder `person-…` | A list of names; the browser test finds no record ID on any page |
| Should fix 2: release and charge times; the 60-second download | Per-show release schedules (`dev/release-schedule.cjs`) and charge times drawn per month. The one-minute download is the approved proposal's W3 rule ("a virtual completion time one simulated minute after acceptance", line 32), so it stays. | 347 of 347 releases at 05:00:00; 23 of 24 charges at 02:10:00 | 0 releases on the hour; 24 distinct charge times on the billing day |
| Should fix 3: Priya on two devices at once | The kitchen speaker plays under Priya's account, so neither session could move to another member; overlapping sessions are no longer drawn, and B37 and the realism check refuse them. | 2 (`ls-1204`/`ls-1205`, `ls-1323`/`ls-1324`) | 0 |
| Should fix 4: no family records in 2026-12; only one member in 2025 | Unchanged, for the reasons in Not claimed. The maintainer is asked to confirm both. The longest stretch before the clock without a family record is now 11 days (2025-02-07 to 2025-02-17). | 0 family records in 2026-12; 9-day longest gap | 0; 11-day longest gap |
| GUI point 1: product screens, not help pages | As Must fix 1 | 3 product screens | 15 product screens |
| GUI point 2: page types without a reference | Up Next, search, notifications, the family plan and the podcasts library now have signed-in references, and Tidepool's screens follow them (below). History has no capture; downloads cannot have one. | 6 page types without a reference | Up Next, search, notifications (Spotify What's New, Pocket Casts New Releases), plan and family (Spotify account overview and plans), library: referenced |
| GUI point 3: first screen only, no phone width, no empty, rejection or confirmation states | Empty states are now captured (Up Next, the podcasts library, What's New). The captures are still viewport-sized, and there is no phone-width reference or captured rejection or confirmation state. | No state captures | 3 empty-state captures |
| GUI point 4: inviting requires an internal ID | As Should fix 1 | "Person ID" | By name |
| GUI point 5: no player bar, no cover art | Covers are drawn on a canvas from each record's ID (album, show, playlist, artist and saved-tracks art with the title in a system font; no image files, SVG or data URLs). There is still no player bar, because Tidepool plays no audio; the reviewer accepted this as an intended difference. | CSS colour blocks with initials | Drawn covers; the browser test checks they are drawn |
| GUI point 6: episode summaries show the template | As Must fix 2 | "show summary + This episode: title" | Each episode's own notes |
| Data point 1: track titles | As Must fix 2 | 12 first words, 10 last words | 101 distinct first words |
| Data point 2: episode descriptions and guests | Written per episode; the guest pool grows and recurring guests appear in different roles | 44 guests; one guest-and-role pair 13 times; one sentence frame in every note of each show | 105 guests; no pair more than twice; no frame in more than 15% of a show's notes |
| Data point 3: release times | Each show's day and usual hour with varying minutes and seconds, skipped weeks, early and late releases and odd-hour uploads; the anchored episodes keep their days | Gaps strictly 7, 14, 28 or 30 days (Field Notes {7: 98}) | Field Notes {6: 5, 7: 82, 8: 5, 14: 3}; Harbor Hours {13: 5, 14: 39, 15: 3, 28: 1, 29: 1} |
| Data point 4: charge times | On the billing day at a time drawn per month; amounts are the plan fees | 2 distinct times in 24 | 24 in 24 |
| Data point 5: download duration | Kept: the approved W3 rule (proposal line 32); the README says so | 60 s | 60 s |
| Data point 6: file size linear in duration | Kept: constant-bitrate files, 16,000 bytes a second for episodes (128 kbps) and 20,000 for tracks (160 kbps). The proposal does not set them, and the storage facts of example request 3 rest on them (297.6 MB free on Priya's phone, 635.1 MB of played episodes, a 254.2 MB queue); the README says so. | Fixed bitrates | Fixed bitrates |
| Data point 7: playlists added in one sitting | Additions spread over days and weeks, each at an hour its author listens | 4 of 6 playlists filled on one day | 0 of 6; 2 to 4 days each |

**The page in the family's time zone, with no record IDs.** Every time is shown in the family's home time zone with PST or PDT, whatever the record's offset or the browser's zone (the browser test runs in `Asia/Kolkata` and sends one kitchen-speaker session with its times in UTC; History shows it as "7:43 PM – 8:25 PM PST"). No read names a zone, so the page takes it from the offset of `family.get`'s billing period. Raw times in notice and refusal texts are rewritten. On all 88 steps the browser test scans the page text, inputs, list options, placeholders, labels and tooltips: 0 record IDs, 0 UTC or raw ISO times, 0 times without the zone.

**Screens matched to the references** (pairs in the [evidence index](tidepool/evidence/README.md#reference-product)):
- Up Next follows Pocket Casts: "N episodes · total time remaining · Clear all" above rows with the show's art, title over show, date and length, a ⋯ menu, Download in Play's place and a drag handle (drag, or arrow keys), and its empty card.
- Search follows Spotify: filter chips in Spotify's order, a top result, results grouped by type, and shows then episodes under Podcasts & Shows.
- The show page carries Pocket Casts' queued marker on each queued episode.
- The podcasts library is a cover grid with an empty state, as in Pocket Casts.
- Notifications put Spotify's What's New filter chips over a Pocket Casts-style New releases list.
- The family plan opens with Spotify's "Your plan" panel beside Change plan, and Change plan shows plan cards like Spotify's.

**Not capturable.** Spotify's Family management page (members, invitations and each member's explicit filter) needs a Family plan, and the capturing account is on Spotify Free. No downloads page exists in Spotify's or Pocket Casts' web player. Those workflows keep the two help pages as the source of their rules.

**Asked of the maintainer.** Record the business web page as added scope (the plan said "MCP only" and GUI out of scope), and confirm the two Family-history gaps the reviewer noted: no family records in 2026-12, and only Priya's in 2025.

## GUI round of 2026-12-02

On 2026-12-02 Chenngzz asked on #216 ([note](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/216#issuecomment-7337843594)) for the GUI to be revised against the four parts of the GUI standard, `docs/gui-standard.md`, which `main` merged at `4d815e7`. The next review covers these four parts together with the items of the review of 2026-11-30. The round's commits, on top of the merge of `main` `a53babc` (`4f8d8f6`), are these (titles as committed):

| Commit | Change in `apps/tidepool/` |
| --- | --- |
| `ba7a8f0` | Original cover art, full lists, address state and shared-state refresh |
| `5f55753` | `as_of` on reads and relative dates as on Spotify and the podcast apps |
| `85f7514` | Spotify-style rail, card grids, account site and a Pocket Casts history table |
| `18939cd` | Layout comparison with Spotify, Apple Podcasts and Pocket Casts (`gui-layout-compare`) (only `evidence/layout/`) |
| `8abc7f3` | Tab icon, busy-Host retries, honest status line, test fixes |
| `32a6a1d` | Layout run complete with Pocket Casts' Podcasts list (22 pairs, 0.53) (only `evidence/layout/`) |
| `fbbe368` | Slow-Host shots show the failure, odd addresses show not-found, History covers |
| `5cd47fc` | The load-error page highlights the page that was asked for |
| `9ee47d3` | Pair the album with a multi-song Spotify release (only `evidence/layout/`) |
| `ef7e2d7` | Navigation without a read; popup-placement check; badge spacing |
| `1a5110d` | Failing steps photograph their own page; clock-move wait 30 s |
| `e8dd5c5` | Spotify's delete-playlist confirmation as a reference; Brave (only `evidence/layout/`) |
| `ebef310` | Name the Pocket Casts overlay as the browser's, not an extension's (only `evidence/layout/`) |

| Part of the standard | What the page does now | Evidence |
| --- | --- | --- |
| 1. Design the GUI like the original platform | Spotify's frame: a side rail along the window's edge with Your Library, and a top bar with search, the bell and the account. Your Library and the search results are card grids; search's All view puts the top result beside four songs, then a row of cards for each kind. The album page has "More by" the artist, and the artist page lists the artist's songs. Family plan, a member's page and Change plan sit on an account site outside the player, as Spotify's account pages do. History is a table, as in Pocket Casts; Up Next, the followed show and New releases follow Pocket Casts, and the show and episode pages follow Apple Podcasts. Each workflow has its own page and address. | The [evidence index](tidepool/evidence/README.md#evidence-index); the layout pairs |
| 2. Data and pictures | 44 SVG pictures of original artwork, drawn by `dev/build-art.cjs` and served same-origin through `pale.web` `public`, are shown with `<img>` and alt text wherever the originals show a picture: album, playlist, show and episode covers, artist portraits and family avatars. Lists show every record: History reads past the 200 sessions one read returns, a show's episodes have "See all", and search and a playlist's song search say "Showing N of M". Notifications show 50 at a time, with "Show more", and say so when they reach the 200 one read returns. No raw material is in the repository; the page runs from a clone with the README's command. The data is unchanged since `f01de08`, with 0 realism problems. | B44; the browser test's picture checks on every route |
| 3. Evaluate against the original platform | 22 of 22 expected pairs are scored, at 1360×900 on both sides; their average is 0.56 against the pass mark of 0.50, and 16 reach it (0.34 at `f01de08`, against the same references). Every expected pair is scored. Below the pass mark: `search-podcasts` (0.14), `library-podcasts` (0.15), `upnext-empty` (0.27), `plan` (0.28), `history` (0.30), `notifications` (0.44); the layout README explains each beside the pair, and no data or state was changed to raise a score. The pages with no original to measure are N/A rows with reasons and proposed alternatives. | [Layout README](../../apps/tidepool/evidence/layout/README.md); [N/A rows](tidepool/evidence/README.md#pages-with-no-original-to-measure) |
| 4. Every control works | The browser test opens 29 routes by address, reloads each, goes back and forward through all of them, and clicks one visible button of each kind on each; every link leads to one of the page's routes. All 30 kinds of write control are used in the sequences, and 11 core interactions check the visible result, a reload and the MCP readback. An address that names no page shows a not-found page. The failures provoked on purpose (8) are recorded with the message shown and the recovery, and there are 0 unexpected console errors or failed requests, in Playwright's Chromium on Node 22 and 18 and in installed Google Chrome 158.0.8127.107, which also asks for the page's icon (Tidepool's mark, `gui/public/favicon.svg`). | [Routes and controls](tidepool/evidence/README.md#routes-and-controls), [core interactions](tidepool/evidence/README.md#core-interactions), [provoked failures](tidepool/evidence/README.md#provoked-failures-and-recovery) |

**Shared state, as in Lyra (#328).** The page re-reads Tidepool every 3 seconds while idle and when the window gains focus, without disturbing an open dialog or a write in flight, so a change made by the Agent or an event appears by itself. A write refused as stale is shown, then the current state is reloaded. A lost reply is retried once with the same request ID, and replayed before the next read if the retry is lost too. At most four calls are in flight at once: in testing, a burst of about forty calls made the Host's per-call tool listing time out. A read the Host answers with HTTP 400 (its MCP request timed out) is asked again, at most twice, after a short pause; if every try fails, the page shows that Tidepool didn't answer, with Retry (S2 steps 4–10).

**Relative dates.** Every read now returns `as_of`, the run's clock, and the page counts recent dates from it as Spotify ("2 days ago") and Pocket Casts ("Yesterday", "2D ago") do, with the full time in the family's zone on hover; it never reads the browser's clock. When Infra moves the clock, the page re-reads by itself and every date moves with it.

**The layout comparison.** `apps/tidepool/evidence/layout/` holds `reference.json`, `candidate.json`, `layout-compare.txt`, the side-by-side report (`report/index.html`, which opens from a checkout) and the capture scripts.
- **Tools:** the unmodified `gui-layout-compare` scripts of `main` `a53babc` (unchanged at `4d815e7`), in installed Google Chrome 158 through Playwright 1.56.0 for Python.
- **Originals:** the signed-in Spotify and Pocket Casts pages were saved by hand in the contributor's Brave browser (Chromium) on 2026-12-02, and Brave's built-in ad blocking may have removed ad slots from them; Pocket Casts' Podcasts page was saved again in list view later that day, because the skill could not score the first save's grid. Those files hold the account's name and are not in the repository. The public pages were measured live, signed out, on 2026-12-02, except the album's reference (Spotify's 6-song EP), measured on 2026-12-03; no site showed a bot check. The two app screenshots (Apple Podcasts for Mac's Downloaded library and Spotify's desktop Settings) were taken on 2026-12-03 and are reference pictures, not pairs. After the blur was extended, the pictures were taken again on 2026-12-03, and replaced only where the facts stayed byte-identical.
- **Pictures:** in every reference picture, the capture script blurs third-party pictures, the signed-in account and its own items, and people's names in credits and titles, after measuring; titles, headlines and interface text stay readable.
- **Reproducible:** re-running `layout_compare.py` on the committed facts reproduces `layout-compare.txt` byte for byte, and every picture path resolves inside the folder.
- **Package identity:** Tidepool's pages were measured on `85f7514`, and History, Home and New Releases again on the audit-fix package `fbbe368` before it was committed, when they gained covers (the other 19 pages' facts were byte-identical). On the final package `ebef310`, all 22 pages were re-measured and their facts are byte-identical to the committed ones (`cmp`, the picture paths left out). Tidepool's side of every pair changed in this round, so no pair is carried forward from an earlier measurement.

**The earlier product captures** in `tidepool/evidence/` (12 signed-in captures of 2026-12-01 and three public pages of 2026-11-30) are removed: the layout pairs replace them, and their artwork was not blurred. The two help pages stay, as context only.

### Items of the review of 2026-11-30, now

| Item | At `f01de08` (evidence `9a79181`) | Now (`ebef310`) |
| --- | --- | --- |
| Must fix 1: reference screenshots of the original product screens, side by side | 17 references: 12 signed-in captures, 3 public pages and 2 help pages | 22 layout pairs at 1360×900 beside Tidepool's pages with a score each, covering Up Next and search; a downloads page (apps only) as a reference screenshot, not a pair; Spotify's Family management page N/A (Premium Family); the help pages are context only. Complete. |
| Must fix 2: generator patterns in the catalog | Resolved: titles and notes written one by one | Unchanged; realism 0 problems |
| Must fix 3: `contribution/gui.json` status and audience | `implemented`; the top-level audience stays `["reviewer"]`, which the runtime requires | Unchanged. The maintainer is asked to record the GUI as added scope ([below](#added-after-approval)). |
| Should fix 1: invitation by name | Done | Unchanged |
| Should fix 2: release and charge times; the 60-second download | Done; the one-minute download is the approved W3 rule | Unchanged |
| Should fix 3: Priya on two devices at once | Removed; the realism check refuses overlaps | Unchanged |
| Should fix 4: no family records in 2026-12; one member in 2025 | Explained in the README; for the maintainer to confirm | Unchanged; for the maintainer to confirm |
| GUI point 1: product screens, not help pages | 15 product screens, 2 help pages kept as rule sources | Every pair is a product page; the help pages are labelled context, never pairs |
| GUI point 2: page types without an original | History had none; downloads cannot have one | History, search, Up Next, notifications, the family plan, plan change and both libraries are paired; downloads has no web original, so a screenshot of Apple Podcasts for Mac's Downloaded library is a reference picture beside EX3-FLIGHT step 1, not a pair (the skill measures web pages only) |
| GUI point 3: first screen only; no phone width; no original empty, rejection or confirmation states | Viewport captures; 3 empty states | The skill captures each page as far as the page itself scrolls, up to 2,400 px. Spotify's web player, Pocket Casts and Apple Podcasts scroll inside an inner panel, so 19 of the 22 originals are captured as their first screen (1360×900); Spotify's Premium plans, Account overview and Manage your subscription are taller (1,412–2,400 px). Empty states are paired (Up Next, What's New). No phone-width reference was promised in the approved proposal; M1 checks Tidepool itself at 390×844. The originals' confirmations: Spotify's web player asks to confirm deleting a playlist ("Delete from Your Library?", with Cancel and Delete), saved with the confirmation open on 2026-12-03 ([picture](tidepool/evidence/reference-spotify-delete-confirm.jpg)); Pocket Casts' web Up Next clears at once on "Clear all", with no confirmation step (checked 2026-12-03), and offers Clear History only when the history has entries. Tidepool has no playlist deletion; its own confirmations are pictured open in the sequences (EX3-FLIGHT step 4, W-MORE step 8), and its nearest to Spotify's, "Remove from Your Library?", is in P4-CORE step 7, and the [states table](tidepool/evidence/README.md#error-empty-and-read-only-states) maps each state to its step or test. |
| GUI point 4: inviting requires an internal ID | By name | Unchanged; the browser test finds no record ID on any page |
| GUI point 5: no player bar, no cover art | Covers drawn on a canvas; no player bar | Covers, portraits and avatars are picture files of original artwork. There is still no player bar, because Tidepool plays no audio, which the review accepted. |
| GUI point 6: episode summaries show a template | Each episode's own notes | Unchanged |
| Data points 1–7 | Resolved or explained ([above](#re-review-of-2026-11-30)) | Unchanged |
| Next step 2: the fork's CI runs and the added GUI scope | For the maintainers | Still for the maintainers |
| Next step 3: run `tests/browser.cjs` | Passed at `f01de08` | Passes at `ebef310` on Node 22.23.2 and 18.20.8 (371 checks) |

### Added after approval

The plan was approved on 2026-11-24 at proposal commit `575bb90` as MCP only, with a GUI out of scope (lines 45 and 119 of the proposal). The GUI work below was added after that approval, and is recorded against it:

| Asked in | Added |
| --- | --- |
| [#217](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/217#issuecomment-7264763096), a Track reviewer's note of 2026-11-29 that a GUI is required of every Environment in the track | The business web page, its launcher and the browser test (`c453861`, [Web page](#web-page-added-2026-11-30)) |
| [The re-review of 2026-11-30](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/216#pullrequestreview-6122193083) | Signed-in references, invitation by name, the family's time zone and no record IDs on the page, drawn covers (`f01de08`, [Re-review](#re-review-of-2026-11-30)) |
| [Chenngzz's note of 2026-12-02](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/216#issuecomment-7337843594) | This round: |

- **Pictures:** 44 SVG files of original artwork in `gui/public/img/`, `dev/build-art.cjs` and its byte-identical check, and B44.
- **Lists:** full lists with "Show more" and "Showing N of M"; filters, chips, searches and pages in the address.
- **Shared state, as in Lyra:** the 3-second idle and focus re-read, conflicts shown then reloaded, lost replies retried with the same request ID, and reads asked again when the Host times out, with Retry if every try fails.
- **`as_of` on all 16 reads:** an additive, read-only field in the published tool outputs (`tools.json` and the contracts), with B45. No tool, input or business rule changed otherwise.
- **The layouts:** Spotify's side rail, the card grids, "More by", the artist's songs, the account site, the History table, and a not-found page for unknown addresses.
- **A busy Host:** reads asked again when the Host times out, an in-page error with Retry when every try fails, a write that Core's lock refused sent again with its request ID, and a status line that says when the page's own re-reads fail instead of "Up to date.".
- **The tab icon:** `gui/public/favicon.svg`, Tidepool's mark, declared as `pale.web` `icon`.
- **Browser checks of GUI standard part 4:** every route by address, reload, back and forward; one button of each kind on each route; every kind of write control; the core interactions; and the provoked failures.
- **The layout comparison:** `evidence/layout/`, 3,728,304 bytes.

The package is now 6,746,494 bytes in 181 tracked files (2,688,733 at `f01de08`; 1,118,899 at approval). The maintainer is asked to record this GUI scope with the rest of the added scope.

### `main` merged

`main` at `a53babc` is merged into the branch (`4f8d8f6`), because its Web Host serves a page's same-origin files (`pale.web` `root` and `public`), which the pictures need. Every check in this report ran on the merged tree, so no separate merge test is needed. That includes the browser test, which uses the merged `runtime/web/server.cjs`. `main` has since moved to `4d815e7`, which changes 0 files outside `docs/`.

## Plan and implementation

Everything in the plan's first version is implemented:
- the 33 operations it lists, all named `tidepool.<name>` (16 reads, 17 writes);
- the seven events, with the lookup rules of the approved revision;
- the state and lifecycle rules, with time-based states stored as due times and derived from the clock;
- the main family's fixture and a second family's task data;
- evidence for the three example requests.

The README has the operation list, the rules, the data a task can use for each request, and a proposal-row-to-evidence table.

The plan's three open questions were answered in review and are implemented that way:
- an explicit track stays in a playlist and is skipped for a filtered member;
- `speaker_hint` is stored but never used for authorization;
- fixtures are MIT.

The suggestion to cover history from 2026-01-01 is followed.

**Approval-review items resolved:**

- **Item 1, events that point at records the Agent creates.** Resolved in the approved revision and implemented as written:
  - `playlist.edit` finds a playlist by `playlist_ref: {owner_member_id, name}`, ignoring case and surrounding spaces, or a seeded one by `playlist_id`.
  - `family.invite_response` finds the invitee's one open invitation by `invitee_person_id`.
  - Lookup failures return `target_not_found`, `ambiguous_target` or `not_collaborator`, with nothing changed and no receipt, so the same `event_id` can be retried.
- **Item 2, caller identity and per-member narrowing.**
  - The caller comes from the seed's `account_id` and `owner_person_id`, which only Infra loads. `validateSeed` checks the pair against `binding.json` and maps it to exactly one active member. "Sam's account" is a separate instance.
  - Every member-scoped tool takes the member as `id`, and changes go in `patch`, so Core's policy `ids` and `fields` constraints apply directly.
  - On top of that, the App returns `forbidden` for another member's records and for non-managers on manager tools.
  - The plan tools take the manager's own `id`. `members.invite` takes a person ID, so `ids` lists for it hold person IDs.
- **Item 3, billing between period end and the payment event.**
  - Periods are calendar months from the billing anchor, derived from the clock; nothing is stored when a period starts.
  - In between, the plan is the one in effect at that instant, the status stays `active`, and the new invoice reads `pending`.
  - An upgrade applies at once and adds its prorated difference to the next invoice.
  - `plan.preview_change` and `plan.confirm_change` share one classification, and the quote is read from a trial copy.
  - The README gives worked examples.
- **Item 4, prefixes.** All 33 tools are `tidepool.<name>`.

**Where the implementation adds to the plan's wording:**

- **List versions.** `upnext.set` requires `expected_list_version`, and `playlists.update_tracks` takes an optional `expected_track_version`. A mismatch returns the App code `list_version_mismatch`; `stale_version` stays Core's.
- **App use of `invalid_arguments`.** The App returns it for:
  - a blank playlist name;
  - a track already in the playlist;
  - the owner listed as collaborator;
  - follow settings that differ from an existing follow;
  - choosing the plan in effect, or a downgrade already scheduled, with nothing to revoke.
- **Playlist operations.** They name tracks by ID. An `add` past the end appends, because an event author cannot know the length of a playlist the agent created.
- **Auto-download "newest *n*".** It releases older auto-downloads of the show on that device.
- **Auto-delete window.** It counts from the later of when the episode was played and when it was downloaded. A new follow's auto-delete applies to downloads already played.
- **Who `payment_due` blocks.** Upgrades at any time while a payment is due; new downloads only after the grace period.
- **Accepted invitations.** They create a predictable member ID, such as `mem-ana`.
- **Member removal.** It also hides the member's own shared playlists from the family and counts them in the impact. `family.get` shows other members' download counts to the manager only.
- **Choosing the plan in effect** with `plan.confirm_change` revokes a scheduled change.
- **Offline check display.** The offline-check due time is shown in the current clock's offset.
- **Reference replies.** The walkthrough's replies are evidence for the data and tools, not model trials. Hand-written wording is filled in from tool results, and checks compare each reply's facts with what the account read.

## Package boundary

- **Imports.** The App's own code imports only Node built-ins and its own files. `service.cjs` is the provided launcher and the only App file that loads the runtime; the walkthrough, the dataset demo, the web launcher and the browser test find the runtime in the checkout, and the browser test also needs Playwright (below).
- **Diagnostics.** The optional diagnostics adapter carries IDs and counts only and swallows its own errors, so it cannot change business results. It has no dedicated test.
- **Copies and discovery.** `tests/schema-validator.cjs` is a copy of the public validator. The walkthrough finds the runtime by walking up to the checkout, or through `PALE_RUNTIME_ROOT`.
- **Web page.** The page runs on the unmodified public Web Host, `runtime/web/server.cjs` of `main` `a53babc`, which serves its pictures from `gui/public/` (`pale.web` `root` and `public`). Like the walkthrough, `examples/web.cjs` (the launcher) and `tests/browser.cjs` (the browser acceptance) find the runtime in the checkout. `tests/browser.cjs` is the only file that needs Playwright, the repository's pinned browser-test dependency, and is not part of `npm test`.
- **Layout evidence.** `evidence/layout/` holds the layout comparison's facts, scores, report and pictures, and `evidence/layout/capture/`, the scripts that took them. Those scripts need Python with Playwright for Python and an installed Google Chrome, and import the unmodified `skills/env/skills/gui-layout-compare/` scripts; nothing in the App loads them, and the saved signed-in pages they read are not in the repository.
- **Scope.** Only `apps/tidepool/` and this report are added; no registry or runtime file is changed.

## Data and licence

- **`data/evaluation/`**: the 2025-2026 evaluation dataset described above, rebuilt by `dev/build-dataset.cjs`.
- **`fixtures/minimal.json`** (592 KB): a catalog of 10 artists, 15 albums, 120 tracks (12 explicit tracks with clean versions), 8 shows and 150 episodes, and a four-member family with seven devices. History runs from January 2026: 550 sessions, progress, 9 follows and 2 ended follows, 100 downloads, 170 notices, 5 playlists, eleven monthly payments and one declined invitation. It counts 858 records in `contribution/dataset.json`.
- **`examples/task-data/`**: the second family's seed (209 KB, 321 records), binding, policies, dataset and a payment event.
- **Events and policies:** `examples/events/` holds an example of each event type, and `examples/policies/` holds a narrowing policy.
- **Generation:** `dev/build-fixtures.cjs` rebuilds all of them. The catalog is written by hand: track titles and episode titles and notes one by one in `dev/catalog-text.cjs`, release times in `dev/release-schedule.cjs`. The families' history is drawn from seeded random streams (20260103, 20260104, 20260115; 20260121 for playlist additions and the invitation, 20260203 for charge times) around each member's routines, and downloads, deletions and notices are derived from it by `dev/download-history.cjs`.
- **Pictures:** 44 SVG files of original artwork in `gui/public/img/` (covers, portraits and avatars, 164,782 bytes with their index), drawn by `dev/build-art.cjs` from the records; nothing was downloaded.
- **Layout evidence:** `evidence/layout/report/shots/` holds screenshots of Spotify, Apple Podcasts and Pocket Casts pages, kept as review evidence of the layout comparison, with every third-party picture, the signed-in account and its own items blurred; titles and interface text are left readable.
- **Provenance:** all text is original and fictional; nothing was crawled, copied, translated or adapted, and provenance is in `contribution/dataset.json`.
- **Licence:** code and fixtures are under the repository's MIT License.
- **AI assistance:** the code, fixtures and this report were prepared with AI assistance (Claude); the author reviews them and is accountable for them.

In `tidepool/reference-suite.node*.json`, report paths inside stage commands were rewritten from a local temporary directory to `.artifacts/`. In `tidepool/evidence/report.json`, each screenshot name was changed from `.png` to `.jpg`, because the PNG files were converted to JPEG. No other report was edited.

## Not claimed, and what remains

- No agent trials: model-agent runs are deferred for v1.
- The web page is local and for one signed-in member: the loopback Host binds one run, and each member's account is a separate run. There is no reviewer console. The maintainer has yet to record the added GUI scope.
- No layout pair for a downloads page or Spotify's explicit-content setting (both exist only in apps, which the skill cannot measure; screenshots of Apple Podcasts for Mac and the Spotify desktop app are shown beside Tidepool's pages instead), Spotify's Family management page or a member's filter there (they need a Premium Family plan), or a phone width (the approved proposal names none). Each is an N/A row of the [evidence index](tidepool/evidence/README.md#pages-with-no-original-to-measure), with an alternative proposed.
- The page infers the family's time zone from the billing calendar's offset; no read names a zone. An exact zone needs a `time_zone` field on `family.get`, a tool schema change that is not made.
- No production deployment.
- Family state does not sync across App instances. Each member's account is a separate instance with its own copy of the family, and a write is visible only in the instance that made it.
- Open items:
  - The reviewer asked that example request 2 give the playlist name the event uses. The package uses "Road trip" (README Fixtures table and the `playlist.edit` example). This will be confirmed in the PR rather than by amending the approved proposal, which would need another design review.
  - The App name Tidepool Audio matches a real pro-audio shop, and the show name Field Notes matches real podcasts. Both names are fixed by the approved proposal, and the package uses no content from either.
  - One change at an earlier clock leaves later seeded records that assume the earlier state, without undoing the change: after an early `catalog.update` removal, the item stays removed, but later sessions of it remain. Availability changes are not dated, so there is nothing to check them against. (The similar item for `follows.remove` is closed; see the second follow-up review.)
  - Only the catalogue is seeded after the dataset clock (Nov. 24, 19:00 Pacific). The family's records after it would decide the three example requests (the trip, the queue, the playlist) before the Agent acts, and the first conflicting write at the default clock would replace or drop them. December episodes carry no notices or downloads, because `episode.publish` writes those; B37 checks notices and downloads up to the clock. Follows and availability carry no end time, so the data cannot date these records against the change, and they stay as history. The re-review of 2026-11-30 asks the maintainer to confirm this gap (no family records in December 2026) and that 2025 has only Priya's records, as the story has her on the Individual plan.
- Remaining:
  - independent maintainer reproduction and acceptance;
  - official PR CI on the implementation commit (`public-runtime (18)`, `public-runtime (22)`, `base-runtime-compatibility`), which awaits maintainer approval of the fork's workflow run;
  - human review of realism (including the generated dataset) and of the invented artists, shows, people and names.
