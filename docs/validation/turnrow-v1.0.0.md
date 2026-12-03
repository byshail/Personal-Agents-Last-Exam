# Turnrow 1.0.0: implementation and verification

Owner: @byshail. App `turnrow` 1.0.0 under `apps/turnrow/`; public runtime 1.6.0, Core API 1.2.0, no App dependencies.

- **Plan:** it implements the plan in [PR #254](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/254), `proposals/environment/turnrow.md` at `13b35ce679b6cf464438f7a377d9b7ee6826a720`.
- **Approval:** the assigned reviewer, Chenngzz, reviewed that plan on 2026-11-30 at 21:28:32Z ("Ready for scope approval") and approved it for implementation at 21:28:45Z ([`/approve-plan` for that commit](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/254#issuecomment-7292464387)). The review answers the proposal's three questions and accepts its reference alternative ([below](#approval-review-answers-and-the-web-page)). The proposal file is unchanged since that commit (blob `8e89122c761d8d2e7a22a6c05da2047e75cf90f6`).
- **Implementation review:** Chenngzz reviewed the first submission (`c13d793`, package `851a60d`) on 2026-12-02 and requested changes ([review](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/254#issuecomment-7337592121)). This round answers it point by point ([below](#implementation-review-of-2026-12-02)), and lists the GUI work it added after approval ([below](#added-after-approval)).
- **Policy revision:** this evidence follows `docs/gui-standard.md`, `docs/submission-evidence.md` and the review checklist (`docs/review/app-implementation-checklist.md`) at `main` `4d815e7`.
- **Commits:** the package is at commit `f69c715`.
  - The first submission's package, `851a60d`, was built in five commits: `36af645` (the package, frozen contracts and all seven workflows), `8ee5da8` (the evaluation dataset), `0a07cdf` (the business web page), `7dfb1b2` (authored names, varied system times and spread listings) and `851a60d` (the event page laid out as in the StubHub captures).
  - This round adds nine:
    - `17ad213`: a merge of `main` at `a53babc`, whose Web Host serves a page's same-origin files;
    - `f10addf`: original pictures, Explore filters, the event in one row, order cards, notice links to the record and the control checks;
    - `8c80492`: shared-state refresh, conflict reload, a loading state and Lyra-style file serving;
    - `f517578`: a Sell page with "Find your event", and top results in search;
    - `7a413be`: the layout comparison with StubHub and SeatGeek;
    - `34fe27d`: third-party pictures blurred in the layout references;
    - `8a12bbf`: unknown addresses show "Not found", the refused and empty cases are tested, and the browser-test flake is fixed;
    - `0fa1c62`: a tab icon, busy-Host retries, an honest status line, and further browser checks;
    - `f69c715`: the layout run completed with StubHub's Notifications panel (13 pairs).

  This report is added in the next commit, which changes only `docs/validation/`.

This document records implementation evidence; it claims no acceptance.

Checked on 2026-12-03 (UTC) on macOS 27.2.1 (Darwin arm64) with Node v22.23.2 and v18.20.8. All data is synthetic. The runs used temporary directories and local stdio MCP, with no network, credentials or model API. The browser acceptance used the loopback Web Host with headless Chromium 141.0.7390.37, and ran once more in headless Google Chrome 158.0.8127.107; the layout comparison used installed Google Chrome. Versions, the package hash and every count below are in [turnrow/index.json](turnrow/index.json), next to the raw reports.

**Automated outcome: passed.** Independent reproduction, official CI on the implementation commit and human review are still to come.

## Evidence

| Evidence | Result | What was exercised |
| :--- | :--- | :--- |
| App-only business tests, package alone | 49 passed, on both Node versions | A copy of `apps/turnrow/` with nothing beside it, run with only `PATH` and `LANG` set. The tests call the real business functions through an App-only harness that mirrors Core's handling: every input and result is checked against `tools.json`, the seed is re-validated after each call, and a read that changes data fails. They cover T01–T15 with their controls, the clock rule for every write and event, the time zone, the dataset (counts and checksum, consistency, the 28 realism rules, each also fired on a bad copy, and early clocks) and the pictures (a byte-identical rebuild) |
| Event example and generated files | Passed, on both | `examples/run.cjs` from the package alone. `dev/build-fixtures.cjs`, `dev/build-contracts.cjs`, `dev/build-dataset.cjs` and `dev/build-art.cjs`, run in that order in a copy, leave every file byte-identical: fixtures, Owen's task data, schemas, `tools.json`, the contribution files, the evaluation seed and the pictures |
| Public App verifier | 49 checks passed, on both ([node22](turnrow/public-runtime.node22.json), [node18](turnrow/public-runtime.node18.json)) | An isolated package copy, then real MCP: discovery without Infra tools, the published input and output of the 15 read tools, the Agent denied the Infra operations, history loading and rejection, a declared event with retry and conflict, reset, a separate run and a restarted process |
| CI job, reproduced | `turnrow: PASS`, on both | `node runtime/ci/verify-submissions.cjs . <out> a53babc…`, the command of the `public-runtime` job, with `main` at `a53babc` as the base; it selected `turnrow` only (`full: false`) |
| Real-MCP walkthrough | 83 checks passed, 83 calls traced, on both ([node22](turnrow/mcp-walkthrough.node22.json), [node18](turnrow/mcp-walkthrough.node18.json)) | The three example requests over MCP, each from its smoke fixture at its own clock; Owen's separate run; a clock walk; T15's Core contracts (the Agent denied every Infra operation, replays, `idempotency_conflict`, `stale_version`, one activity row per committed write or event); and the clock rule over MCP. Every call is joined to run, account, connection and request or event ID |
| Evaluation dataset over real MCP | 16 checks passed, on both ([node22](turnrow/dataset-demo.node22.json), [node18](turnrow/dataset-demo.node18.json)) | `examples/dataset-demo.cjs` loads `data/evaluation/seed.json` (1,924 records) in one `env.load_seed` request of 1,160,192 bytes, under the 2,097,152-byte MCP line limit of `runtime/core/mcp.cjs` (line 90). It queries the seed at 2025-06-15, at the dataset clock and at 2026-12-31; recomputes example 2 on the dataset; shows the clock rule over MCP; and loads a slice from 2026-01-01 (1,349 records) in its own run |
| Web page in a browser | 225 checks over 146 steps in 16 sequences, on both ([evidence index](turnrow/evidence/README.md), [report](turnrow/evidence/report.json)) | `tests/browser.cjs` starts the public Web Host on the evaluation dataset and drives the real controls in Chromium 141.0.7390.37 (Playwright 1.56.1), with the browser in Asia/Kolkata. It covers W1–W7 with examples 1–3, the Sell page, Owen's separate run, a stale page, a lost response, not-found and empty states, a read-only policy, a launcher restart and a phone-size pass, the refused and empty cases the page can reach (R1), and a busy Host. A separate Agent MCP client on the same run confirms every step, as proposal line 141 requires (202 MCP calls); events and time passing go through a separate Infra MCP client. Every page state (146) is scanned: no UTC or raw time, no time without PST or PDT, and none of 1,931 record IDs, seat codes or section codes. The checks of GUI standard part 4: 16 routes by direct visit and reload, Back and Forward, 385 visible controls on 14 pages used with 0 dead, 6 core interactions (write, visible result, reload, MCP readback), and no unexpected console error or failed request. Every page state is also scanned for "null", "undefined", "NaN" and "[object Object]" (0 found). The same suite passes in Google Chrome 158.0.8127.107 (`--channel chrome`), with no unexpected failed request or console error |
| Layout comparison | pass, complete: 13 of 13 pairs scored, average 0.67 ([README](../../apps/turnrow/evidence/layout/README.md), [report](../../apps/turnrow/evidence/layout/report/index.html)) | `gui-layout-compare` from `main` `a53babc`, unmodified, in a 1360×900 viewport on both sides (its pictures are full-page captures, up to 2,400 px tall): 13 StubHub and SeatGeek pages, saved signed out, against Turnrow's pages in the same states. The package pushed before this round (`851a60d`) averages 0.60 against the same references. Turnrow's side was measured on `0fa1c62`; on the package commit `f69c715` it was measured again and its facts are byte-identical (`cmp`). The scores support layout review; they are not App acceptance |
| Dataset coverage | 610 distinct dates in 24 of 24 months ([coverage.json](turnrow/coverage.json)) | `dev/coverage-report.cjs --json` over the delivered file; details below |
| Repository suite | 22/22 stages passed, on both ([node22](turnrow/reference-suite.node22.json), [node18](turnrow/reference-suite.node18.json)) | The unchanged public suite (`npm test`) with this package present |
| Independent base validator | Passed, 49 checks ([report](turnrow/base-runtime.json)) | An unmodified export of `main` at `a53babc328865678d04ca6d971ae7e4e0a3273ca` validated the candidate checkout with its own `runtime/ci/verify-submissions.cjs`; it selected `turnrow` only |
| `main` merged | Every check above ran on the merged tree | `main` at `a53babc` is merged into the branch (`17ad213`), without conflicts, because its Web Host serves the page's same-origin files, which the pictures need. The browser test above ran on this tree. `main` has since moved to `4d815e7`, which changes only files under `docs/` (0 files outside `docs/`) |
| Package identity | `2fa87c008f65ba3e4a1401b61d2fedd420eb6d0cbbaa31c9342901f71b063331` | The same package hash in the two verifier reports, the base validator report, the two walkthrough reports, the two dataset reports and the browser report; git tree `4a1ae59c72efdd89b10b9dbcf0abdede486ecbbd` |
| Human review | Pending | Realism of the shows, market, sales, purchases and household history, including the generated dataset; that venues, teams, performers and people are fictional |

## Reproduce

From the candidate checkout, with Node 18 or 22 and nothing to install:

```sh
cd apps/turnrow && npm test && npm run example && cd ../..
npm run app:verify -- --app apps/turnrow --output .artifacts/turnrow.json
node runtime/ci/verify-submissions.cjs . .artifacts/submissions a53babc328865678d04ca6d971ae7e4e0a3273ca
node apps/turnrow/examples/mcp-walkthrough.cjs > .artifacts/turnrow-walkthrough.json
node apps/turnrow/examples/dataset-demo.cjs > .artifacts/turnrow-dataset-demo.json
node apps/turnrow/dev/coverage-report.cjs
npm test
```

The browser acceptance needs the repository's pinned Playwright (`npm ci`, then `npx playwright install chromium`): `node apps/turnrow/tests/browser.cjs --out .artifacts/turnrow-web`. To use the page yourself, run `node apps/turnrow/examples/web.cjs` (or `--account owen` for Owen's run) and open the printed link. The layout result is reproduced from the committed facts with Python 3 alone:

```sh
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/turnrow/evidence/layout/reference.json apps/turnrow/evidence/layout/candidate.json --title "Turnrow and StubHub / SeatGeek" --no-report
```

Its output is byte-identical to `apps/turnrow/evidence/layout/layout-compare.txt`. The layout README gives the capture commands.

The package alone: copy `apps/turnrow/` to an empty directory and run `npm test` and `npm run example` there. To check the generated files, run `npm run build:fixtures`, `npm run build:contracts`, `npm run build:dataset` and `npm run build:art` in a copy, in that order, and compare it with the original. `build:art` writes the catalog's `turnrow.gui-artwork` extension, so the catalog matches only after it. The independent check, from a separate export of the base revision:

```sh
node runtime/ci/verify-submissions.cjs /path/to/candidate /path/to/reports a53babc328865678d04ca6d971ae7e4e0a3273ca
```

The base export was not modified and nothing in it came from the candidate.

## Implementation review of 2026-12-02

Chenngzz's review of `c13d793` ([comment](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/254#issuecomment-7337592121)) gave four Must fix and seven Should fix items. Each has a status.

| Item | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Must fix 1: run the layout comparison | Done | `apps/turnrow/evidence/layout/` holds `reference.json`, `candidate.json`, `layout-compare.txt`, `report/index.html`, a README and the capture scripts. All 13 pairs are scored, at 1360×900 on both sides: the event page in three states, the checkout summary, the price breakdown, Explore, search, the sell pages, SeatGeek's price alert and StubHub's Notifications panel. Two pairs are below 0.50 (`explore-category` 0.46, `notices` 0.37), each explained beside the pair | [layout README](../../apps/turnrow/evidence/layout/README.md): pass, complete, average 0.67 (0.60 before) |
| Must fix 2: original screenshots of Explore home and search results | Done | StubHub's home, Explore and search pages, saved signed out, are paired with Turnrow's Explore and search | [Evidence index](turnrow/evidence/README.md#reference-pages-beside-turnrow) |
| Must fix 3: seller-side references | Done | Help pages are no longer pairs; they stay only as labelled context. The signed-in seller and order pages are N/A in the evidence index and the layout README, each with its reason. StubHub's public sell steps before the login are captured and paired, and Turnrow gained a Sell page laid out like them | [N/A table](turnrow/evidence/README.md#pages-with-no-original-to-measure); sell pairs 0.72, 0.72, 0.65 |
| Must fix 4: real pictures | Done | 216 picture files of original artwork, drawn by `dev/build-art.cjs`: 66 event pictures, 147 seat views (the front, middle and back of 49 sections) and 3 venues. They are SVG files in `gui/public/img/`, served same-origin by the Web Host and shown with `<img>`: the event thumbnail in the event row and on cards and search rows, the seat view on each listing row and in the order summary, and the venue picture. The canvas section map stays as the interactive map | Browser checks on every picture shown (loaded, alt text, no ID; the seat view matches the row); `node dev/build-art.cjs --check` |
| Should fix 1: move `docs/validation/turnrow/` into the package | Not done | The Apps merged on `main` keep their validation evidence outside the package: `main` at `4d815e7` has no file under `apps/*/evidence/`, and its validation reports are in `docs/validation/`. The reports record the hash of the package they checked, so moving them into the package would change what that hash certifies. The layout output is in `apps/turnrow/evidence/layout/`, as the GUI standard asks | `git ls-tree -r 4d815e7 --name-only \| grep -E '^apps/[^/]+/evidence/'` prints nothing |
| Should fix 2: event title, time and venue in one row at the top | Done | The event sits in one row right under the tabs (picture, title, local date and time, venue, status, actions), so the map and listings start near the top. Turnrow keeps its brand bar and tabs, which its seller pages need | Pairs `event-quantity`, `event-listings`, `event-section` |
| Should fix 3: Explore filters | Done | Category chips, city and month, all in the address (`#/explore/<words>/<category>/<city>/<YYYY-MM>`), so a reload or a link keeps them | Browser W1 step 6; P4 direct visits |
| Should fix 4: order cards instead of `label: value` rows | Done | My listings, Sales, Purchases, Claims and Price alerts show each record as an order card: the show's picture, the show, seats and dates, the status and amount on the right, then banners and actions | Browser W2, W3, W5, W6, W7 screenshots |
| Should fix 5: "Open" goes to the record | Done | A notice's link opens the record it is about (`#/sales/<sale>`, `#/purchases/<purchase>`, `#/claims/<claim>`, `#/alerts/<alert>`, `#/listings/<listing>`), outlined and scrolled into view | Browser W3A step 3; P4 direct visits |
| Should fix 6: show a notice or paginate when the total exceeds what is returned | Done | Explore shows 24 at a time and Notices 100, each with "Showing N of M" and "Show more", and they read on until they hold the total. A chosen section is asked of Turnrow on its own, and a list cut at 200 says "Showing the 200 cheapest of N listings" | Browser P4 (fixed limits in `gui/src/`) |
| Should fix 7: say which command loads the evaluation dataset | Done | The README's "Web page" says that `runtime/web/server.cjs --app turnrow` gives the smoke fixture and that `examples/web.cjs` loads the evaluation dataset | `apps/turnrow/README.md`, "Web page" |

The review's "not run or not verified" points are now covered by the browser test:
- the write flows, clicked one by one in the browser;
- the transfer (`sales.deliver`, W3), the cancelled sale (`sales.cancel`, W3) and the refund (`purchases.refund`, W7), after the Infra events that make them possible;
- Owen's run and the read-only `scenario` run;
- Back and Forward, and a direct visit to every route.

## Added after approval

The approved plan (proposal at `13b35ce`, approved on 2026-11-30) had a web page with no picture files, and help pages instead of the signed-in seller screens. The implementation review of 2026-12-02 ([comment](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/254#issuecomment-7337592121)) asked for the GUI standard, now on `main` as `docs/gui-standard.md` (`4d815e7`). Against that approval baseline, this round adds:

- **Pictures:** 216 SVG files of original artwork in `gui/public/img/` (3,093,413 bytes), drawn by `dev/build-art.cjs` and rebuilt byte-identically. The catalog's `turnrow.gui-artwork` extension names them, and the page declares `root` and `public` in `contribution/gui.json` so that the Host serves them as `/img/...`.
- **Pages:**
  - the event in one row at the top of the event page;
  - Explore filters by category, city and month, and search with an "In these results" row;
  - a Sell page (`#/sell`) with "Find your event";
  - order cards for listings, sales, purchases, claims and alerts;
  - notice links that open the record;
  - "Showing N of M" with "Show more".
- **Shared state, as in Lyra:** a re-read every 3 s while idle and on focus. A conflict is shown, then the current state is reloaded, and a page switch shows a loading state.
- **Browser checks of GUI standard part 4:** every route by direct visit, reload, Back and Forward; every visible control used; no unexpected errors or failed requests; no silent limits; core interactions read back over MCP.
- **The layout comparison:** `apps/turnrow/evidence/layout/` (3,532,917 bytes), with its capture scripts; third-party pictures and the contributor's own data blurred in the references.
- **Robustness asked by the GUI standard's checks:** unknown addresses show "Not found"; a read meeting a busy Host (Core's lock answer, or the Host's 6 s timeout) is sent again twice, then the page shows "This page could not load" with Retry; a failed background check is reported on the status line and never replaces an error shown there.
- **Further browser checks:** the refused and empty cases the page can reach (sequence R1), every failure provoked on purpose listed with its message and recovery, the busy-Host cases (one read answered once with the lock answer; one answered every time with the timeout answer, then Retry), a scan for empty values, and a run in installed Google Chrome.
- **A tab icon:** `gui/public/favicon.svg`, original artwork.
- **The `main` merge** (`a53babc`) for the Host's same-origin files.

The package grew from 3,067,849 to 9,910,158 bytes: the pictures and the layout evidence are most of the difference.

## Approval review: answers and the web page

| Point raised | Answer in the review | How it is built | Evidence |
| --- | --- | --- | --- |
| Late delivery: accepted with a fee before the show starts, or the sale cancelled at `deliver_by` | Accept it before the show starts and deduct a 20% late fee | **A sale delivered after `deliver_by` is accepted until the show starts, as `delivered_late`, and 20% of the subtotal comes off its payout (`late_fee_rate_bp: 2000`). With no delivery by the start, the sale reads `failed` and carries the 40% penalty (`seller_penalty_rate_bp: 4000`), dated at the start.** The README states both final values | T05 ("delivery on Friday is delivered_late with a $40.80 late fee and a $142.80 payout; with no delivery the sale reads failed at the start") |
| `match_lowest`: all active listings in the section, or only those that can sell the same quantity | Compare all active listings in the same section, excluding the seller's own; make the price visible to the Agent | **Every other active listing in the same section, excluding the seller's own, whatever quantity it can sell. The price in effect is the larger of `floor_cents` and the smaller of the listing price and $1.00 below the cheapest such listing.** `turnrow.listings.get` returns `price_in_effect_cents` and names the floor and the listing matched; `listings.search` and `my_listings.list` do too, and the tool descriptions state the rule | T04 (both tests) |
| Secondary domain | Keep Shopping & groceries | Shopping & groceries | `app.json` |
| Line 121: public help pages instead of the signed-in seller delivery, payout and claim pages | Acceptable; the evidence index must say which pages come from alternative sources and why | The implementation review then asked that help pages not be used as pairs. The [evidence index](turnrow/evidence/README.md) records the signed-in pages as N/A with their reasons, and keeps the help pages only as labelled context | `turnrow/evidence/reference-provenance.txt` |
| Suggestions: data before the first session, fully synthetic data | Load the full window; mark the data fully synthetic | The seed covers 2025-01-01 to 2026-12-31 and loads at any clock (the clock cut). `dataset.json` and the coverage report mark it fully synthetic | Dataset demo; [coverage.json](turnrow/coverage.json) |

**The web page.** The approved plan includes it (proposal lines 47, 103, 109–121 and 141): a business web page on the public Web Host that uses only the 27 Agent tools, each workflow laid out like the StubHub or SeatGeek page it follows, "the same information in the same places, read the way a fan using those sites reads it". A track reviewer has since also recorded on #217 that "A GUI or website is required of every Environment in this track" ([comment](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/217#issuecomment-7264763096)). The page is in `gui/`, and its evidence is in [turnrow/evidence/README.md](turnrow/evidence/README.md) ([below](#web-page)).

## Workflow evidence

Each row: starting state → action → observed result, then a control that must leave state unchanged. "T" numbers are the proposal's acceptance tests, implemented as business tests of that name in `apps/turnrow/tests/business.test.cjs`. The walkthrough checks are labelled in the reports above. Browser sequences are in the [evidence index](turnrow/evidence/README.md). The smoke fixtures hold Ines Varela's account at each example's own clock; the evaluation dataset's clock is Thursday 3 December 2026, 09:00 Pacific.

| Workflow | Starting state → action → observed result | Failure or control | Where |
| :--- | :--- | :--- | :--- |
| W1 shows and rules | `shows.get` for *Sable Coast* → the 1.20 cap, the 24-hour cutoff and `mobile_transfer` only; *The Glass Orchard* → `price_cap_ratio: null` | An unknown show is `not_found` | T01; walkthrough; browser W1, S3 |
| W2 listings (example 1) | F9–F10 at $102.00, `all_together`, expiring Thursday 18:30 → `active`; past `expires_at` it reads `expired` with no activity row. A `match_lowest` listing at $102.00 with a $96.50 floor reads $96.50 after a market listing at $95.00 appears in Section 104 | `above_price_cap` ($103.00), `invalid_split`, `delivery_method_not_allowed`, `no_payout_method` (Owen), `ticket_unavailable`, `invalid_floor`, `invalid_deadline` and `invalid_state` leave state unchanged | T02–T04 and controls; walkthrough; browser W2S, W2, E1, O1 |
| W3 sales, delivery and payouts (example 1) | The example `sale.create` matches the Agent's listing by show alone; delivery on Wednesday → `delivered`, a $183.60 payout `pending` that reads `paid` after 15 December 23:00 and writes no notice. Delivery on Friday is `delivered_late` with a $40.80 late fee; no delivery reads `failed` at the start. `sales.cancel` charges the 40% penalty | `split_not_allowed`, `target_not_found` after the expiry, `ambiguous_target` without seats, `recipient_mismatch`; a failed event changes nothing | T05–T07 and controls; walkthrough; browser W3 |
| W4 buying (example 2) | Two seats from `lst-sj-124b` → $148.36 with `deliver_by` 15 December 12:00; a later `purchase.deliver` adds two `held` tickets and one notice | `max_total_cents: 14000` is `price_above_max` and charges nothing; `split_not_allowed`; `own_listing`; `purchase.deliver` with no match or two matches fails | T08, T08–T09 controls; walkthrough; dataset demo; browser E2 |
| W5 guarantee claims (example 3) | A `not_delivered` claim on 3 December asking for replacement, then the example decision → `replaced` claim and purchase, two Row C tickets, one notice. In a separate run a `refund` decision adds a $204.36 refund row | `too_early`, `claim_exists`, `claim_window_closed`, `not_eligible` and a decision with no open claim leave state unchanged | T10, T11 controls; walkthrough; browser W5, E2, W7 |
| W6 price alerts | An alert for two adjacent seats at or under $70.00 stays active; the Row M pair at $58.00 ($67.46 all-in) triggers it once with one notice | An alert a listing already satisfies is `already_true` and stores nothing; `duplicate_alert`; updating a triggered alert is `invalid_state` | T12, T13 controls; walkthrough; browser W6 |
| W7 show changes | Cancelling the Saltjacks game refunds the $148.36 purchase, closes its open claim and the active alert, and writes one notice. Postponing *Sable Coast* pauses the F7–F8 listing and holds the F9–F10 payout; rescheduling to 26 December reactivates it and moves `pays_on`. After a reschedule, `purchases.refund` returns the all-in total within the refund window | Outside the window a refund is `not_eligible`; `invalid_change` for an earlier reschedule or after the start | T14 (three tests); walkthrough; browser W7 |
| Owen's separate run | Owen Pratt's account in Harlow Bend, with no payout method, loads in its own run with its own binding | A listing is `no_payout_method` | T02 controls; walkthrough; browser O1 |
| Events and Core contracts | The five example events apply in time order, each adding one activity row; a repeated `request_id` returns the stored receipt marked `duplicate`, so a retried purchase charges once | Changed input: `idempotency_conflict`. An old version: `stale_version`. A failed event stores nothing and can be retried. The Agent calling an Infra operation: `permission_denied` | T15 (three tests); walkthrough; verifier; browser W2 (lost response, stale page) |

## The clock rule

The proposal says that a record dated after the clock does not exist yet, and that time passing writes nothing. Turnrow keeps a run at an earlier clock consistent without showing the Agent anything made later:

- **The clock cut.** Every read rewinds the seed to the clock (`catalog.visible`): later records are absent from lists, searches and counts and `not_found` by ID, later edits, sales, deliveries, payouts, refunds, decisions, triggers, removals and show changes are not applied, and stored statuses are recomputed from what remains.
- **Writes and events replace the seeded future they touch.** A write or event at the clock replaces the seeded future of the records it touches and of every account record connected to them: a listing with its tickets and sales; a ticket with the listings and sales that hold it and its purchase; a purchase with its tickets and claims; and, for `show.change`, every account record for the show. Business tests cover every write and event; the dataset demo shows over MCP that two seeds differing only in one later listing and its sale give identical `tools/call` results and identical stored data around an Agent write.
- **Strict rules.** A write cuts a connected show's later changes, since their effects are stored on the account's records; and a new ID is made unique against the records that exist at the clock, so it never depends on a later one. Both are in the README ("State and time").

## Evaluation dataset and clock cutoff

The proposal plans the dataset (`data/evaluation/`, covering 2025-01-01 through 2026-12-31) together with its generator, coverage report and demo. All are delivered. `seed.json` holds Ines Varela's account and the market around it (1,924 records, 1,750,342 bytes; sha256 in `dataset.json` and [coverage.json](turnrow/coverage.json)), with its binding, policies, clock and `dataset.json`. The dataset clock is 2026-12-03 09:00 Pacific. The account's records end there; market listings, their price changes and removals continue to 2026-12-19 and appear as the run clock reaches them. Every smoke-fixture record of the three example requests is included verbatim. The dataset is unchanged in this round.

**Coverage**, counted by `dev/coverage-report.cjs` in America/Los_Angeles on each record's own date field:

| Source | Date field | Records | Distinct dates | Earliest | Latest |
| --- | --- | ---: | ---: | --- | --- |
| Shows announced | `announced_at` | 66 | 23 | 2025-01-06 | 2026-11-02 |
| Show changes | `changes[].at` | 4 | 4 | 2025-04-22 | 2026-03-20 |
| Market listings | `created_at` | 1,517 | 463 | 2025-01-20 | 2026-12-19 |
| Market price changes | `price_history[].at` | 901 | 401 | 2025-01-28 | 2026-12-18 |
| Market removals | `removed_at` | 106 | 75 | 2025-02-14 | 2026-12-18 |
| Wallet tickets | `imported_at` | 152 | 35 | 2025-01-10 | 2026-11-06 |
| Own listings | `created_at` | 33 | 33 | 2025-02-01 | 2026-10-22 |
| Own listing edits | `price_history[].at` | 58 | 56 | 2025-02-08 | 2026-10-25 |
| Delistings | `delisted_at` | 2 | 2 | 2025-07-30 | 2025-09-27 |
| Sales | `sold_at` | 30 | 30 | 2025-02-11 | 2026-10-26 |
| Sale deliveries | `delivered_at` | 29 | 29 | 2025-02-12 | 2026-10-26 |
| Payouts paid | `payout.paid_at` | 29 | 28 | 2025-02-24 | 2026-11-03 |
| Purchases | `purchased_at` | 14 | 14 | 2025-03-23 | 2026-11-20 |
| Purchase deliveries | `delivered_at` | 12 | 12 | 2025-03-23 | 2026-11-04 |
| Refunds | `refunds[].at` | 2 | 2 | 2025-09-12 | 2026-03-20 |
| Claims filed | `filed_at` | 2 | 2 | 2025-09-11 | 2026-10-06 |
| Claims decided | `decided_at` | 2 | 2 | 2025-09-12 | 2026-10-08 |
| Alerts created | `created_at` | 26 | 26 | 2025-03-01 | 2026-11-18 |
| Alerts triggered | `triggered_at` | 17 | 16 | 2025-03-12 | 2026-11-26 |
| Alerts deleted | `deleted_at` | 3 | 3 | 2025-06-02 | 2026-06-27 |
| Ledger rows | `at` | 16 | 16 | 2025-03-23 | 2026-11-20 |
| Notices | `created_at` | 65 | 62 | 2025-02-11 | 2026-11-26 |
| **All sources, deduplicated** | | 3,086 | **610** | 2025-01-06 | 2026-12-19 |

- **Coverage by date:** every month of the window has records; the longest stretch with none is 12 days, after the last listing date (2026-12-20 to 2026-12-31). 594 of the 610 dates fall on or before the dataset clock.
- **Provenance:** every record is synthetic: 15 are copied from the hand-written fixtures and 3,071 were generated; none are real. The data is marked fully synthetic, as the review asked.

**Size against the proposal.** 66 shows (about 60), 42 Saltjacks home games (about 40), 722 row ranges (about 720), and 876 market listings for shows after the clock and 641 for earlier ones (about 900 and 600).

**Consistency and realism checks.** `tests/consistency.cjs` and `tests/realism.cjs` are written independently of the generator. The business tests run both on the delivered files and on deliberately bad copies; each of the 28 realism rules fires on its own mutation. The rules cover the season calendar and holidays, start times and theatre runs, lead times, the hours sellers and Ines act and a weekend skew, fixed clock times and constant delays, prices within the cap and their drift, money to the cent, rare late and failed deliveries, free text and its date, real-world names, authored names, times that vary to the second per source, no batches (at most 3% of a kind on one day, except two real-world releases: a season's tickets issued to season-seat holders, and the season schedule), the buyer and seller pools, and overlapping actions. The four claim and decision notes share no opening and no word 5-gram. Notices are system messages that follow fixed templates, as real platforms' do.

**Timings.** Core validates the seed after every call. The demo validates the full seed in process three times: 40, 24.9 and 18.4 ms on Node 22, and 71.3, 32.5 and 35.6 ms on Node 18. The demo times every MCP call against the runtime client's 6 s request timeout. On Node 22: 72 calls, median 181.3 ms, slowest 441.2 ms (`turnrow.listings.search`), none over 500 ms. On Node 18: 72 calls, median 263.3 ms, slowest 875.5 ms (`turnrow.sales.list`), 2 over 500 ms. These ran on a machine shared with other builds, with a load average of 6.01 before the collection and 13.12 after it (`uptime`); single calls vary with that load. Pooled over four earlier Node 18 runs (304 calls, load average near 8), the README records p50 161.9 ms, p95 260.2 ms and max 1,616.2 ms.

**Clock cutoff.** Every read and write goes through `catalog.visible(data, ctx.virtual_now)`. A record dated after the clock is absent from lists, counts and search, and is `not_found` by ID, including for writes. It appears when the clock reaches it, with nothing written. Moving the clock with `env.advance_time` or an event changes no stored record. The dataset demo checks this at three clocks, and the business tests check it on the smoke fixtures and the dataset at earlier clocks.

## Web page

The plan's web page is in `0a07cdf`, and `851a60d` laid the event page out as in the StubHub captures. This round reworked it to the GUI standard ([above](#added-after-approval)).

- **Page.** `gui/index.html` and its controller `gui/src/app.js`, declared in `contribution/gui.json` (`pale.web` version 1, with `root: gui` and `public: gui/public`) for the unmodified public Web Host of `main`. Its styles are one constructed stylesheet, since the Host's CSP refuses style attributes and style elements. The Host serves the page and its pictures and forwards only the Agent tools the run's policy allows. Each page follows the product a fan would use for that job, under Turnrow's own name, mark and colours:
  - Explore and search as on StubHub: picture cards by month under category chips, a city and a month, and search results as dated rows under "In these results";
  - the event page as on StubHub: the event in one row at the top, a section map with each section's lowest all-in price, "How many tickets?", listing rows with the view from the seats, section, row and seats, "2 tickets together" and the all-in price "incl. fees", and an order summary with a price breakdown;
  - the Sell page as StubHub's "Sell your tickets", with "Find your event" and the fan's upcoming events;
  - the sell steps, My listings, Sales, Payments, Purchases and Claims as order cards, built from the plan and the StubHub and SeatGeek help pages on fees, repricing, delivery deadlines, payouts, FanProtect and event changes, since StubHub's versions need a seller login;
  - Price alerts, set from the event page as on SeatGeek's event page.

  Every time is shown in the account's time zone from `turnrow.account.get` (America/Los_Angeles), with PST or PDT, whatever offset a record carries and whatever zone the browser uses. Records are named, never shown by ID: IDs inside stored notice and payment texts are replaced with what the reads call them.
- **Pictures.** 216 SVG files of original artwork in `gui/public/img/`, drawn by `dev/build-art.cjs` from the package's records: a picture of each show, the view from the front, middle and back rows of each of the 49 sections, and each venue from outside. Each has an alt text from its record.
- **Shared state and writes.** The page re-reads Turnrow every 3 seconds while idle and when the window regains focus, so a change made by the assistant, another window or an incoming event shows without a click. Each write sends the version read for the page and a request ID. A change made elsewhere is reported, not overwritten, and the page then reloads the current state; a retry after a lost response resends the same request and is applied once. Delist, Cancel sale, Refund, Withdraw claim and Delete alert ask to confirm. Turnrow's refusals are shown in plain words, in the dialog or form that caused them. Under the read-only `scenario` policy the write controls are hidden and the Host refuses write tools.
- **Judgement calls.**
  - No tool returns the run's clock. The page shows what the reads derive at the clock (`listing_open`, `started`, `ended`, `late`), never the browser's date.
  - A reschedule notice quotes the event's new time as the event wrote it; the page shows the time from the show's change record instead, in the account's zone.
  - Example 2 needs a "Soonest delivery" sort on the dataset, where 42 side-by-side pairs cost $75.00 or less each and only 124 B arrives before Ines's flight.
- **Launcher.** `examples/web.cjs` starts the Host with the evaluation dataset, loaded once through Infra's `env.load_seed`, for Ines's account or (`--account owen`) Owen's own account. Starting `runtime/web/server.cjs --app turnrow` directly gives the smoke fixture.
- **Evidence.** [`turnrow/evidence/README.md`](turnrow/evidence/README.md) follows `docs/submission-evidence.md` §1:
  - the implementation identifiers and an evidence index with each workflow's layout score;
  - the 12 original pages beside Turnrow's at the same state, at 1360×900 on both sides;
  - the N/A pages with their reasons and the alternative proposed;
  - an ordered sequence of action, expected and observed result for each step, with a screenshot;
  - the core interactions, the failures provoked on purpose with their message and recovery, and the control counts.

  The original pages were saved by the contributor on 2026-12-02 in their own Chrome, signed out, and are re-rendered by the committed capture script, which removes a browser extension's nodes and two pop-ups. It then blurs every third-party picture (performer, team, event, seat-view and listing photos, and illustrations) and the contributor's history, recommendations and area, keeping the interface text and listing titles readable. The saved pages stay on the contributor's machine. **Signed-in pages are N/A:** the contributor has no StubHub selling account, so StubHub's sell steps after the event choice, My tickets, My listings, sales, payments, orders and claims, and SeatGeek's tracking list, have no original to measure. The help pages of the first submission stay only as context.
- **Outcomes by layer.** GUI: 225 browser checks, on both Node versions. Layout: pass, complete, average 0.67 over 13 pairs. MCP: the verifier's 49 checks, the walkthrough's 83 and the dataset demo's 16. Business: 49 tests.

## Plan and implementation

Everything in the plan is implemented:
- 27 Agent operations (15 reads, 12 writes) and the five incoming events;
- the state and lifecycle rules for listings, sales, payouts, purchases, claims and alerts;
- the smoke fixtures for the three example requests, and Owen's task data for his separate run;
- evidence for the three example requests;
- the evaluation dataset with its generator, coverage report and demo;
- the business web page and its browser acceptance.

The README has the operation list, the rules, the event payloads and the data a Task can use for each workflow.

Where the implementation adds to the plan's wording:

- **The two settled rules** (late delivery, `match_lowest`) are as the review answered, [above](#approval-review-answers-and-the-web-page).
- **Choices the proposal leaves open**, each in the README's table: times follow America/Los_Angeles, so summer records are −07:00; a listing's tickets share one show, section and row (`ticket_unavailable` says why otherwise); a postponed show takes no new listings (`listing_closed`); fees are basis points rounded half up, and the cap per ticket is rounded down; own and market listings share one ID namespace; a refunded purchase's tickets become `void`.
- **The clock** follows the proposal, with the clock rule and its strict rules [above](#the-clock-rule).
- **Search** is case- and accent-insensitive, and each query word must match the start of a word. There is no ranking or stemming.
- **Writes** that change an existing object take it as `id` and the fields to change as `patch`, and every write returns a receipt naming the object.
- **The GUI work added after approval** is listed [above](#added-after-approval).

## Package boundary

The package imports only Node built-ins and its own files. `service.cjs` is the provided launcher; nothing under `src/` loads the runtime. `tests/schema-validator.cjs` is a byte-identical copy of the public `runtime/contracts/schema-validator.cjs`. The walkthrough, the dataset demo, the web launcher `examples/web.cjs` and the browser test `tests/browser.cjs` find the runtime in the checkout, or through `PALE_RUNTIME_ROOT`. Only `apps/turnrow/` and this report are added by the PR; the `main` merge brings `main`'s own files, and no registry or runtime file is changed beyond `main`. The package is 9,910,158 bytes in 340 tracked files, mostly the evaluation seed (1,750,342 bytes), the pictures (3,093,413 bytes) and the layout evidence (3,532,917 bytes). The web page runs on the unmodified public Web Host, `runtime/web/server.cjs`. Two files need tools that the runtime does not: `tests/browser.cjs` needs Playwright, the repository's pinned browser-test dependency, and `evidence/layout/capture/measure.py` needs Python Playwright 1.56 and Google Chrome. Neither is run by the package's own tests.

## Data and licence

`fixtures/` holds Ines Varela's account for the three example requests (`sell-pair.json`, `two-seats.json`, `never-arrived.json`), each at its own clock. `examples/task-data/` holds Owen Pratt's account for the separate run. `dev/build-fixtures.cjs` rebuilds both. `data/evaluation/` holds the 2025–2026 evaluation dataset described above, rebuilt by `dev/build-dataset.cjs` from hand-written outlines in `dev/dataset/` and a fixed random seed.

All venues, teams, performers, shows, people, buyers, sellers and texts are invented; nothing was crawled, copied or adapted from real listings, sales or orders. Provenance is in `contribution/dataset.json` and `data/evaluation/dataset.json`. The pictures in `gui/public/img/` are original artwork made for Turnrow by `dev/build-art.cjs` from the package's records; they are not photographs, and they show the dataset's invented teams, acts and venues.

The reference pages are StubHub and SeatGeek pages captured signed out, used only to compare layouts. Their pictures are in the layout folder, with the contributor's history and area blurred. The help pages under `turnrow/evidence/` are kept as context, and the evidence index says where each came from. Code and fixtures are under the repository's MIT License. The code, fixtures and this report were prepared with AI assistance (Claude); the author reviews them and is accountable for them.

Two reports were edited after they were written. In `turnrow/reference-suite.node*.json`, report paths inside stage commands were rewritten from a local temporary directory to `.artifacts/`. In `turnrow/evidence/report.json`, each screenshot name was changed from `.png` to `.jpg`: the browser test writes PNG files, which were converted to JPEG (quality 70, then optimised losslessly with `jpegtran`) to keep the evidence small. No other report was edited.

## Not claimed, and what remains

- No agent trials or model runs.
- The web page is local and single-account (the loopback Host binds one run); there is no reviewer console.
- No production deployment, payments, ticket transfers or external marketplaces.
- No layout pairs for StubHub's and SeatGeek's signed-in pages (no selling account; the captures were signed out), for StubHub's phone pages (StubHub refuses scripted browsers), or for a postponed event (none found). Each is N/A in the evidence index, with its reason and an alternative.
- The layout scores support layout review; they are not App acceptance.
- Remaining:
  - the maintainer's agreement on the GUI work added after approval, and on the N/A alternatives;
  - independent maintainer reproduction and acceptance;
  - official PR CI on the implementation commit (`public-runtime (18)`, `public-runtime (22)`, `base-runtime-compatibility`);
  - human review of realism, including the generated dataset, and of the invented venues, teams, performers and names.
