# Turnrow: layout comparison with StubHub and SeatGeek

Turnrow's pages are measured against the original pages in a real browser with `gui-layout-compare` (`skills/env/skills/gui-layout-compare/` on `main` at `a53babc`, unmodified). The skill compares the structure each browser laid out (top bar, side rail, columns, content column, cards, list rows, picture share) and scores each page pair from 0 to 1. The scores support layout review. They are a layout result, not App acceptance, and they add to the reference screenshots and ordered sequences of the GUI evidence index rather than replacing them.

**Result: pass, 0.57, complete** (the skill's status and its per-pair average).
- **Pairs:** all 22 expected pairs are scored (`layout_compare.py --json`: `status: pass`, `complete: true`, `expected_pairs: 22`, `unscored_pages: []`).
- **Average:** **0.57** per pair against the default pass mark of 0.50. Averaged by page first it is lower: 0.54 by reference page (17 pages) and 0.51 by Turnrow page (13). Over the first 13 pairs, the public pages, it is 0.67.
- **Below 0.50:** eight pairs, each explained beside the pair below: the five pages of new, empty accounts (`my-tickets` 0.23, `price-alerts-list` 0.31, `my-listings` 0.35, `sales` 0.34 and `payments` 0.42), `sell-price` (0.42: StubHub's price step, with its three suggested prices, against Turnrow's one-page sell flow), `notices` (0.39) and `explore-category` (0.46).

**Phone, a separate result: pass, 0.61, complete** (3 of 3 pairs, in [phone/](phone/); not in the averages above). See [Phone pairs](#phone-pairs-390844).

Open [report/index.html](report/index.html) from a checkout to see each pair side by side (GitHub shows HTML files as source). The page loads nothing from elsewhere.

**Before and after.** The package pushed before this round (`851a60d`) averages **0.48** against the same 22 references in the same states, which the skill reports as fail, and 0.60 over the first 13 pairs ([before/layout-compare.txt](before/layout-compare.txt)). This round's GUI changed it in two steps, measured then on the first 12 pairs:
- **Pictures, Explore filters, order cards (`8c80492`), 0.62 (0.62 before):** Explore rose and search fell.
- **The Sell page and search top results (`f517578`), 0.70:** the three sell pairs rose from 0.31–0.44 to 0.65–0.72.

The `notices` pair was added on the committed package `0fa1c62`; Turnrow's Notices page was the same in `851a60d` and `0fa1c62` (0.37 both); with this round's side menu on the account pages it scores 0.39. The two empty-account pairs were added next, on the GUI committed in `5488f10`; Turnrow's empty My tickets and Price alerts scored 0.08 and 0.11 there, as in `851a60d`. The four sell pairs and the three empty seller pairs were added after them, on this package's GUI; `851a60d` had the same sell flow (`#/sell/<show>`), which scores 0.66, 0.60, 0.51 and 0.41, and the same empty seller pages (0.12 each). This round's side menu on the account pages then lifted the five empty-account pairs to 0.23, 0.31, 0.35, 0.34 and 0.42: their facts were measured again with it.

## Pairs and scores

The pair names are those of the GUI evidence's capture list. The reference pages were saved signed out, except nine saved signed in: the five pages of new accounts with nothing in them (`my-tickets`, `price-alerts-list`, `my-listings`, `sales`, `payments`), and StubHub's four sell steps, on a draft listing from which nothing was listed (`sell-quantity`, `sell-delivery`, `sell-details`, `sell-price`). A sell step's address carries the draft listing's ID in its query, so only its path is given. App pages are on the public Web Host, in the evaluation dataset at its clock (Thursday 3 December 2026, 09:00 Pacific), in Ines Varela's account. The five empty-account pairs are measured on a second Host with the same dataset at 1 December 2024, 09:00 Pacific, before the account's first record (its first tickets are imported on 10 January 2025), so that Turnrow's pages are empty too. `SC` is `show-sable-coast-1212` (a concert at Wexley Pavilion, where Ines holds 4 tickets in Section 104, Row F) and `SJ` is `show-saltjacks-1219` (a game at Brannock Field).

| Pair | Reference page and state | Turnrow page and state | `851a60d` | `8c80492` | **Now** |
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
| sell-quantity | StubHub's sell flow, step 1, sell.stubhub.com `/Secure/Pipeline/Sell/TicketDetails/Quantity` (signed in, a draft listing for 2 tickets): how many tickets and how to sell them | `#/sell/SC`: Turnrow's sell flow, as loaded | 0.66 | – | **0.67** |
| sell-delivery | Step 2, `/Secure/Pipeline/Sell/TicketDetails/DeliveryDetails`: the ticket type and where the tickets are | The same, seats 9 and 10 ticked (as in E1) | 0.60 | – | **0.59** |
| sell-details | Step 3, `/Secure/Pipeline/Sell/TicketDetails/SeatDetails`: section, row and seats, and the seats' features | The same, seats 9 and 10 ticked | 0.51 | – | **0.51** |
| sell-price | Step 4, `/Secure/Pipeline/Sell/PriceDetails`: the price, three suggested prices and the payout | The same, with $102.00 typed: the payout after the fee | 0.41 | – | **0.42** |
| price-alert-set | A SeatGeek event page, https://seatgeek.com/los-angeles-clippers-tickets/3-10-2027-inglewood-california-intuit-dome/nba/18495865, with its "Get notified if prices drop!" box | `#/show/SJ` after clicking "Set price alert", the alert form open | 0.85 | 0.86 | **0.86** |
| notices | StubHub home, https://www.stubhub.com/, with the Notifications panel open from the bell in its header (signed out: "Never miss a show") | `#/notices` | 0.37 | – | **0.39** |
| my-tickets | StubHub's profile page, https://my.stubhub.com/profile, signed in to a new account: Orders, Listings, Sales and Payments, all empty | `#/wallet`, My tickets with no tickets (the empty account) | 0.08 | – | **0.23** |
| my-listings | StubHub's Listings page, https://my.stubhub.com/listings, signed in to the same new StubHub account: "You don't have any listings", under a banner asking for a payout method | `#/listings`, My listings with no listing (the empty account) | 0.12 | – | **0.35** |
| sales | StubHub's Sales page, https://my.stubhub.com/sales, the same account: "You don't have any sales" | `#/sales`, Sales with no sale (the empty account) | 0.12 | – | **0.34** |
| payments | StubHub's Payments page, https://my.stubhub.com/payments, the same account: "You don't have any payments" | `#/payments`, Payments with no payout or charge (the empty account) | 0.12 | – | **0.42** |
| price-alerts-list | SeatGeek's Tracker, https://seatgeek.com/account/tracker, signed in to a new account: no tracked events, performers or venues | `#/alerts`, Price alerts with no alert (the empty account) | 0.11 | – | **0.31** |
| **Average** | | | 0.48 (0.60 over the first 13) | 0.62 (12 pairs) | **0.57** (0.67 over the first 13) |

**Where the columns come from.**
- The `851a60d` and **Now** columns are in this folder: `before/layout-compare.txt` and `layout-compare.txt`. The first 13 pairs were measured in one run on 2026-12-02, with Turnrow at `0fa1c62`. On 2026-12-03 the capture script's wait after a click was fixed: it now waits until the page has rendered the new address (or opened its dialog), not just a fixed time. Measured again with it, Turnrow's facts are byte-identical, and `851a60d`'s `checkout-summary` is now measured with its order summary open, as the other pairs are (0.76; it had been measured before the summary appeared). The two empty-account pairs were added later on 2026-12-03, with Turnrow's GUI as committed in `5488f10`: only they were measured (`ONLY=my-tickets,price-alerts-list`), and their facts were added to the three facts files; the other 13 pairs' facts and pictures are unchanged. The four sell pairs and the three empty seller pairs were added the same way after them (`ONLY=sell-quantity,sell-delivery,sell-details,sell-price,my-listings,sales,payments`), with Turnrow's GUI as in this package; the facts files keep the order of the script's list. After the account pages gained their side menu, Turnrow's side of the six account-page pairs (`notices` and the five empty-account pairs) was measured again; the other 16 were measured again too and are unchanged.
- The `8c80492` column comes from the measurement of that commit earlier on 2026-12-02, over the first 12 pairs. Its facts were replaced, so it is not in this folder.
- **Measuring the saved pages again moves some facts slightly.** Six of the 12 earlier references gave slightly different facts: picture shares within 1.1 points, and content widths within 8 px. That is render variance of the saved pages in the same Chrome. Their scores moved by 0.008 at most. Turnrow's facts for the 12 pairs were byte-identical to the earlier measurement.

**Clicking a listing goes straight to checkout.** StubHub has no separate listing page: clicking a listing opens the checkout with a price lock. So the capture list's `listing-detail` pair and its `checkout-summary` pair are one pair here, and `price-breakdown` is the same page with its dialog open.

**Coverage, and averages when pairs share a page.**
- **Reference pages:** the 22 pairs measure 17 distinct pages: the home page (2 states: as loaded, the Notifications panel open), Explore, search, the event page (3 states), the checkout (2 states), the sell landing page (2 states), the sell events list, the four sell steps, the SeatGeek event page, StubHub's profile, Listings, Sales and Payments pages, and SeatGeek's Tracker.
- **Turnrow pages:** they measure 13 distinct pages: Explore, Explore with Concerts, search, the Sable Coast event page (5 states: quantity, listings, a section, the order summary, the price breakdown), the Sell page (3 states: as loaded, the dialog searching "saltjacks", the dialog listing all events), the sell flow for Sable Coast (4 states), the Saltjacks event page, Notices, My tickets, Price alerts, My listings, Sales and Payments.
- **Averages:** 0.57 over the 22 pairs; 0.54 averaging each reference page's pairs first; 0.51 averaging each Turnrow page's pairs first. For `851a60d` they are 0.48, 0.44 and 0.43 (its three sell-start pairs and `my-tickets` are all My tickets, so it has 12 distinct pages).

## Where the pages differ

These are the worst rows of each structure table in [layout-compare.txt](layout-compare.txt). Turnrow keeps its own brand bar and tab row on every page at desktop size: a 113 px top bar against StubHub's 28 to 168 px. At 600 px and below it is one 53 px row ([Phone pairs](#phone-pairs-390844)). Its seller pages (My tickets, My listings, Sales, Payments, Purchases, Claims, Price alerts and Notices) need those tabs.

| Pair | Score | Worst rows (Turnrow / reference, agreement) | Explanation |
| --- | ---: | --- | --- |
| my-tickets | 0.23 | cards none / 4 × 300, 0%; list rows none / 1016 × 179, 0%; content starts at 28 / 72, 56%; content width 822 / 1108, 74%; top bar 113 / 82, 73% | Both pages are empty, as for a new account, and both have a side menu of the account's pages under the account's name. StubHub's profile page also keeps a box for each of Orders, Listings and Sales, each saying there is none yet, and a Payments box; the skill counts the boxes as list rows, and the four columns of the page's footer as cards. Turnrow's empty My tickets is a heading, a count line and one box saying "No upcoming tickets", with a link to Explore: no repeated blocks. The content column now agrees in part: the skill places it from the text below the top bar, which on these short pages starts with the status line ("Up to date.", at 28 px) and the side menu. My tickets with tickets is in the GUI evidence sequences (W5 step 5, O1 step 1). |
| my-listings, sales, payments | 0.35, 0.34, 0.42 | cards none / 4 × 300, 0%; content starts at 28 / 72, 56% (74 / 72, 98% on Payments); content width 802, 795 and 849 / 1108 to 1131, 70–77%; top bar 113 / 82, 73% | As `my-tickets`: both sides now have the account's side menu, and the content column agrees in part. StubHub's empty Listings, Sales and Payments pages also keep a banner asking for a payout method and the page footer, whose four columns the skill counts as cards; Turnrow's empty pages are a heading, a count line and one box saying there is nothing yet. The pages with records are in the GUI evidence sequences (W2, W3 and W3A). |
| price-alerts-list | 0.31 | list rows none / 1320 × 265, 0%; content starts at 28 / 80, 48%; content width 803 / 1200, 67%; top bar 113 / 72, 64% | SeatGeek's Tracker keeps its three sections when empty (Tracked Events, Tracked Performers with a "Connect to Spotify" box, Tracked Venues), full-width blocks one under another, which the skill counts as list rows; it has no side menu. Turnrow's empty Price alerts is its side menu, a heading, a count line and one box saying "No price alerts". Price alerts with alerts is in the GUI evidence sequences (W6 steps 3–6). |
| notices | 0.39 | cards none / 5 × 242, 0%; picture share none / 25%, 0%; cells per row 3 / none, 0%; list row height 131 / 354, 37%; top bar 113 / 168, 67% | StubHub's signed-out Notifications is a small dropdown panel over its home page, with one message ("Never miss a show"). The skill measures the page under it: the home page's row of picture cards. Turnrow's Notices is a page of its own, with the account's side menu, and a list of notice rows with links to the records, as the plan's Notices page asks; no other page shows a fan's notices. The content column agrees (starts at 74 / 73, 99%; width 1198 / 1082, 90%), and the list rows nearly in width (1030 / 1200, 86%). |
| explore-category | 0.46 | list rows 1150 × 284 / none, 0%; top bar 113 / 28, 25%; picture share 16% / 37%, 42%; content width 653 / 1123, 58%; cards across 3 / 5, 60% | StubHub's Explore shows a full grid of New York concerts. At the dataset's clock Turnrow has three upcoming concerts, in two cities: three cards, the same width (224 / 230 px, 97%), under the same category chips. With the city filter set as well (`#/explore//concert/Port%20Ellery`) there are two cards, too few for the skill to see a card grid. So the pair uses the category alone, and the gap is the dataset's, not the layout's. The month headings and the folded past-events list count as Turnrow's list rows. |
| search-results | 0.55 | cards none / 3 × 395, 0%; top bar 113 / 28, 25%; cells per row 4 / 5, 80% | Turnrow's search shows the teams, artists and venues of the events found ("In these results", 3 across) above the event rows, as StubHub shows performers. The cards are 76 px tall, under the skill's 80 px minimum for a card, so they count as no card grid. The event rows agree with StubHub's at 96–98% for width and height. Before this round Turnrow's search was a card grid, which matched the performer cards rather than the rows (0.79). |
| event-quantity | 0.61 | top bar 113 / none, 0%; content starts at 105 / 570, 18%; picture share 8% / 19%, 41% | StubHub's event page has no separate bar: the event row is its header. The saved page's seat map did not render from the file (the map is drawn live), so the page's text starts in the listing column. Turnrow's seat map is a canvas, which counts toward the picture share; StubHub's listing pictures are bigger. |
| sell-price | 0.42 | cards none / 1 × 375, 0%; list row height 322 / 56, 17%; content width 486 / 996, 49%; top bar 113 / 58, 51% | StubHub's price step sets three suggested prices (Sell sooner, Balanced, Higher payout) as cards, one above another, beside the price field, so its text runs across two columns. Turnrow's sell flow is one page with one price field and its payout under it, and no suggested prices; its five sections (which tickets, split, delivery, price, end date) are the skill's list rows, 322 px tall against StubHub's 56 px rows, and as wide (1184 / 1200 px, 99%). |
| sell-quantity, sell-delivery, sell-details | 0.67, 0.59, 0.51 | top bar 113 / 58, 51%; cells per row 2 / 4 or 1, 50%; content width 504 / 1069 and 1012, 47–50% (delivery and details); list row height 322 / 56, 17% (details) | StubHub shows each step as its own page under a 58 px bar; Turnrow shows the steps as sections of one page under its 113 px bar and tabs, measured in the matching states, so its facts are the same for the three. The sections agree in width with StubHub's (1184 / 1200 px, 99%) and, on the quantity and delivery steps, in height (322 / 259 px, 80%). StubHub's delivery and seat-details steps run their text across the page; Turnrow's runs in a 504 px column. |
| sell-events | 0.65 | picture share 10% / 44%, 23%; list row width 1184 / 552, 47%; card height 145 / 236, 61% | Both show the sell page with an event list over it. StubHub's hero picture covers more of the page, and its event list sits in a narrower dialog than Turnrow's page list of the same events, which the skill takes as the larger list. |
| event-listings, event-section | 0.67, 0.72 | picture share 8–12% / 53%, 14–23%; cells per row 2 / 3–4; top bar 113 / none | StubHub's empty map area counts as a picture in the saved page, and StubHub's listing pictures are 150 × 100 px against Turnrow's 96 × 64 px seat views. |
| sell-start, sell-event-search | 0.72 | picture share 10% / 44%, 23%; list row height 94 / 385, 24%; card height 145 / 236, 61%; top bar 113 / 74, 65% | The same Sell page on both sides: a hero, three cards and an event list. StubHub's hero picture is larger, and its largest list is its 385 px page sections; Turnrow's is its 94 px event rows. |
| checkout-summary, price-breakdown | 0.78 | list row height 121 / 40, 33%; cells per row 2 / 1, 50%; picture share 11% / 21%, 51% | StubHub's checkout is its own page with a large seat picture. Turnrow's order summary opens above the listings of the event page, with the view from the seats 210 px tall. So Turnrow's largest list is still the listing rows. |
| explore-home, price-alert-set | 0.81, 0.86 | cells per row 6 / 3 (explore-home); cells per row 2 / 7 (price-alert-set) | Close. |

**"More alike another reference page."** The comparison flags several pairs whose candidate resembles another reference more than its own. The four StubHub event and checkout references and the SeatGeek event page share one structure: a two-column event page with listing rows. The search page and the sell lists are lists of dated event rows. Turnrow's Notices and search pages are lists of full-width rows, as SeatGeek's Tracker is, so they score higher against the Tracker (0.78 and 0.68) than against their own references; Turnrow's sell flow, a column of full-width sections, scores 0.78 against the Tracker; Turnrow's empty account pages, which share the side menu, are most alike StubHub's empty Payments page (0.34 to 0.35). The pictures in the report show that every pair has the same page in the same state.

## Phone pairs (390×844)

The phone pairs are measured on their own, at 390×844 on both sides (the viewport of the GUI evidence's phone sequence, M1), into [phone/](phone/): [phone/layout-compare.txt](phone/layout-compare.txt) and [phone/report/index.html](phone/report/index.html). Turnrow is on a Host of its own (run `phone-strip`), started as for the first 13 pairs, at the dataset clock. **Result: pass, 0.61, complete** (3 of 3 pairs, against the pass mark of 0.50).

| Pair | Reference page and state | Turnrow page and state | Score |
| --- | --- | --- | ---: |
| m-explore-home | StubHub home, https://www.stubhub.com/, saved by hand at 390×844 from the device toolbar of the contributor's Brave browser (Chromium; iPhone 12 Pro) | `#/explore` | **0.68** |
| m-event-listings | StubHub's event page, https://www.stubhub.com/new-york-knicks-new-york-tickets-2-13-2027/event/161658870/?quantity=2 (its tracking parameters left out): the event row, the map area and the listings in a sheet over it | `#/show/SC/2`: the event, the map, the section strip and the listings | **0.30** |
| m-listing-detail | The same page with one listing opened in a sheet (Section 120, Row 15, 2 tickets) | `#/show/SC/2` after clicking the first (cheapest) listing: its order summary above the listings | **0.85** |

- **What changed on Turnrow's phone pages this round:** the top bar is one 53 px row (a menu button with Sell, every section and Refresh; the logo; the search box; an account button), where it was 213 px; on the event page each listing shows its seat view at 100×100, where it was 64×44, and the section chips are one strip that scrolls sideways, where they were a list of 19 rows. The top bar agrees with StubHub's 80 px bar on the event pages (66%). StubHub's home page counts its search box and banner into a 202 px top bar (26%), so `m-explore-home` fell from 0.79 to 0.68 with the change; `m-event-listings` rose from 0.22 to 0.30 and `m-listing-detail` from 0.36 to 0.85.
- **`m-event-listings` (0.30):** StubHub shows the listings in a sheet fixed over the seat map. The saved map area is empty (the map is drawn live) and counts as a picture with the listing photos (24% / 58%, 41%); the skill finds no list rows or cards in the sheet. Turnrow's phone event page is one column: the event card, the map, the section strip and the listings, whose rows (366 × 157 px) the skill counts as a one-across card grid, against none on StubHub's side. The page's text starts further left (29 / 128 px, 23%), as the event card, the strip and the headings start at the margin. A sheet fixed over the map is not copied.
- **`m-listing-detail` (0.85):** StubHub opens the listing in a sheet that leads with a large seat-view photo; the skill counts the sheet as one card (358 × 179 px). Turnrow opens the listing's order summary (price, fees, total, delivery date and a maximum total) above the listings, and the skill counts the listing rows below it as a one-across card grid (366 × 157 px). So the card rows agree (98% and 88%), though they match StubHub's open sheet with Turnrow's listing rows, not the same element; where the content starts and how wide it runs agree too (29 / 16 px, 87%; 334 / 362 px, 92%). The picture share is lower (26% / 59%, 44%).
- **`m-explore-home` (0.68):** where the content starts (12 / 16 px, 96%) and how wide it runs (342 / 327 px, 96%) agree, and the card height (258 / 290 px, 89%). The cards differ: 2 / 1 across and 178 / 358 px wide (50% each); picture share 34% / 18% (54%). The saved page's content ends at about 1,240 px: the location and date filters, "Recently viewed", "Popular events", the category chips and a "Connect Spotify" box. Below that, its later rows are loading placeholders, because they load live and were not in the saved file. The skill measures the first 2,400 px, and its card grid on StubHub's side is those placeholder blocks, one across and 358 px wide.

## How the references were taken

On 2026-12-02 between 07:14 and 07:24 UTC, the contributor saved 12 reference pages by hand in their Brave browser (Chromium) as "Webpage, Single File" (MHTML), signed out of StubHub and SeatGeek. Every original page here was saved in that browser: each saved file's MHTML header reads "Saved by Blink", the page engine of Chromium browsers, including the SeatGeek pages (the SeatGeek account itself was signed up for in Safari). Brave blocks ads by default, so ad slots the sites would show may be missing from the saved pages. At 19:33 UTC they saved the 13th, StubHub's home page with the Notifications panel open. On 2026-12-03 at 05:52 UTC they saved two more, signed in to their own new StubHub and SeatGeek accounts, which hold nothing: StubHub's profile page and SeatGeek's Tracker. The window was 1360 px wide. SeatGeek's event page was saved after passing SeatGeek's robot check by hand. At 07:12 UTC on 2026-12-03 they saved StubHub's home page from the browser's device toolbar at iPhone 12 Pro size (390×844), for `m-explore-home`. Between 08:10 and 08:12 UTC they went through StubHub's sell flow, signed in to the same new StubHub account, for 2 tickets to a public event, and saved its four steps up to the price; nothing was listed, and no payout details were entered. Between 09:26 and 09:28 UTC they saved, from the device toolbar, StubHub's event page with 2 tickets and the same page with one listing opened, for the phone pairs, and, signed in to the same account, its empty Listings, Sales and Payments pages. An earlier phone save of the event page was a Safari web archive, which Chrome renders blank; it was replaced by this Brave save.

- **Not published:** the MHTML files stay on the contributor's machine, outside the repository. They hold whole pages.
- **Facts only:** `reference.json` names each file by its file name only.
- **Re-rendering:** the skill measures each file at 1360×900, the viewport of the GUI evidence. No page shows a bot check.

**What the capture script removes or blurs** ([capture/measure.py](capture/measure.py)). Before measuring, it removes what is not the page:
- **The Rakuten shopping extension** of the contributor's browser. It appends a `<div style="all: initial">` with a shadow root to every StubHub page, and on the home page it adds a 1,382 px block.
- **StubHub's "Don't miss out!" promotion,** open over `event-listings` and `event-section` when they were saved.
- **SeatGeek's "How many tickets?" dialog,** which the event page opens on arrival. Removing it uncovers the page and its "Get notified if prices drop!" box, as the capture intended.
- **StubHub's "Enter your phone number" dialog,** open over `sell-quantity` when it was saved. It asks for the account holder's phone number and is not the page.

After measuring, and only in the picture, it blurs with one treatment everywhere: a CSS blur of 16 px (`BLUR_PX`).
- **Every third-party picture, on every reference page:**
  - each raster `<img>` or `<video>` at least 24 px on both sides (`MIN_PX`), and each raster CSS background picture of that size;
  - this covers the performer, team and event photos, the seat-view and venue photos, SeatGeek's listing photos and StubHub's illustrations;
  - a background picture is blurred through a copy behind the element's content, so that text over it stays sharp.
- **The contributor's own data:**
  - the home page's "Recently viewed" event (browsing history) and "Recommended for you" row, on the three home-page pairs (`explore-home`, `notices`, `m-explore-home`);
  - its filter bar with the location button, on the three home-page pairs;
  - the "Popular events" titles on `notices` and `m-explore-home`;
  - the "Viewed" badges StubHub puts on listings the contributor opened (`event-quantity`, `event-listings`, `m-event-listings`, `m-listing-detail`);
  - on the signed-in pages, the account's name, initials and email: on StubHub's profile, Listings, Sales and Payments pages the block above the side menu (the avatar, a circle with the initials, and the name), and on the profile page the Contact Info row (name and email); on SeatGeek's Tracker the account button (first name);
  - on the sell steps, the draft listing's summary beside the event: the quantity, delivery, section, row and seats, splits and notes (`sell-delivery`, `sell-details`, `sell-price`).

The `notices` picture was taken again on 2026-12-03 to blur its "Popular events" titles. It comes from a later render of the same saved file, in which the page sits 7 px further right; its facts and score are those measured on 2026-12-02.

What stays readable: SVG logos and icons, the pages' interface text, and the names of teams, events and venues as they appear in the listings. The measuring log gives each page's count, from none on the five empty-account pages (their logos, badges and icons are SVG), 1 on each sell step (the event's photo) and 2 on the checkout, to 41 on the event page (33 on `notices`); the phone pages blur 13, 10 and 11. The sell steps show no account name, email or phone number. Every reference picture was checked whole and in zoomed crops.

The blurring changes the pictures, not the facts: `reference.json`, `layout-compare.txt` and `before/layout-compare.txt` are byte-identical with and without it. Turnrow's own pictures are original artwork and are not blurred.

**Three limits of the saved pages.**
- **The seat map:** StubHub's event pages draw their map live, so it does not render from the file (the map area is empty in the pictures).
- **The search page's performer cards:** StubHub's search page renders its performer cards out of place from the saved file: empty boxes sit above them, and the pictures are offset from their text. The measured cards are 3 × 395 px, as the live page lays them out.
- **The price-alert box sits below the saved page's first screen.** SeatGeek's "Get notified if prices drop!" box is in the saved page and counted in the facts, at about 927 px from the top. The picture shows the page as measured: the page does not scroll, so the picture is its first screen (900 px), and the box is not in it.

## N/A pairs

These rows of the GUI evidence index have no original page to measure, so they are left out of both measurement lists.

| Capture-list row | Status | Reason |
| --- | --- | --- |
| claims | N/A | StubHub's account menu has no claims page (it lists Profile, Orders, Listings, Sales, Season Ticket Wallet, Payments, Settings and StubHub Wallet), and the contributor's new StubHub account has no claim. |
| event-changed | N/A | StubHub's search and Explore don't surface postponed or rescheduled events; a search for "postponed" on 2026-12-02 found no event. Turnrow's event-change states are shown in the GUI evidence sequences (W7). |

## How the measurement was run

- **Skill:** `skills/env/skills/gui-layout-compare/scripts/` at `a53babc` (`layout_facts.py`'s `FACTS`, `load`, `shoot` and `shot_name`; `layout_compare.py`; `layout_report.py`), unmodified, with facts version 9.
- **Browser:** Google Chrome 158.0.8127.107, headless, through Playwright 1.56.0 for Python (`channel="chrome"`). Viewport 1360×900, device scale factor 1, settle time 1500 ms after the skill's `load`. Lazy pictures are made eager before Turnrow's pictures are taken.
- **App:** for the first 13 pairs (`notices` since measured again with this package's GUI, above), Turnrow's GUI at the committed package `0fa1c62`, on the Web Host (`runtime/web/server.cjs`, `main` `a53babc`). Re-checked on the final package; see the evidence index. The Host was started with `node apps/turnrow/examples/web.cjs --port 4556 --run layout-after`: a synthetic run of the evaluation dataset in Ines Varela's account, at the dataset clock.
- **Empty-account pairs:** on a Host started with `node apps/turnrow/examples/web.cjs --port 4556 --run pairs-empty --clock 2024-12-01T09:00:00-08:00`: the same account before its first record. All five, and `notices` on the main Host, were measured last with this package's GUI, after the side menu was added (ports 4590 and 4592, runs `side-main` and `side-empty`); `my-tickets` and `price-alerts-list` were first measured with the GUI committed in `5488f10`. The script opens this Host in a second browser context, because the two Hosts share 127.0.0.1 and cookies ignore the port.
- **Phone:** `PHONE=1` measures the phone pairs at 390×844, device scale factor 1, into `phone/`, with Turnrow on a Host of its own started as for the first 13 pairs (port 4586, run `phone-strip`), on this package's GUI. There is no before measurement for them.
- **Sell pairs:** Turnrow's GUI as in this package, on a Host at the dataset clock started as for the first 13 pairs (port 4576, run `r17-main`).
- **Before:** the pushed package `851a60d` (`git archive 851a60d apps/turnrow`), started the same way on the same runtime (`PALE_RUNTIME_ROOT`; port 4557, runs `layout-before` and `pairs-before`; ports 4580 and 4582, runs `r17-before` and `r17-before-empty`), in the same states. It had no Sell page, so its three sell-start pairs are measured on My tickets (`#/wallet`), where its fans started selling; its sell flow (`#/sell/SC`) is measured as Turnrow's is.
- **Pictures:**
  - saved by the skill as JPEG at quality 70, then optimised losslessly with `jpegtran` ([capture/slim.sh](capture/slim.sh));
  - then stored once: the report keeps its own copy of every picture, so [capture/finish.py](capture/finish.py) points each facts file's `shot` at that copy in `report/shots/` and removes the capture folders (`shots-ref/`, `shots-app/`). Only `shot` changes; the measured facts and the scores stay as they are.

From the repository root (`MHTML_DIR` is the folder of saved pages; `ACCESS` is the link the Host prints, and `EMPTY_ACCESS` the link of the Host started with `--clock 2024-12-01T09:00:00-08:00`):

```sh
python3 apps/turnrow/evidence/layout/capture/measure.py ref apps/turnrow/evidence/layout/reference.json apps/turnrow/evidence/layout/shots-ref "$MHTML_DIR"
python3 apps/turnrow/evidence/layout/capture/measure.py app apps/turnrow/evidence/layout/candidate.json apps/turnrow/evidence/layout/shots-app "$ACCESS" "$EMPTY_ACCESS"
python3 apps/turnrow/evidence/layout/capture/measure.py before apps/turnrow/evidence/layout/before/candidate.json - "$ACCESS_OF_851a60d" "$EMPTY_ACCESS_OF_851a60d"
sh apps/turnrow/evidence/layout/capture/slim.sh apps/turnrow/evidence/layout/shots-ref/*.jpg apps/turnrow/evidence/layout/shots-app/*.jpg
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/turnrow/evidence/layout/reference.json apps/turnrow/evidence/layout/candidate.json --title "Turnrow and StubHub / SeatGeek" > apps/turnrow/evidence/layout/layout-compare.txt
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/turnrow/evidence/layout/reference.json apps/turnrow/evidence/layout/before/candidate.json --title "Turnrow and StubHub / SeatGeek (before: package 851a60d)" --no-report > apps/turnrow/evidence/layout/before/layout-compare.txt
python3 apps/turnrow/evidence/layout/capture/finish.py apps/turnrow/evidence/layout
```

The phone pairs, the same way into `phone/`:

```sh
PHONE=1 python3 apps/turnrow/evidence/layout/capture/measure.py ref apps/turnrow/evidence/layout/phone/reference.json apps/turnrow/evidence/layout/phone/shots-ref "$MHTML_DIR"
PHONE=1 python3 apps/turnrow/evidence/layout/capture/measure.py app apps/turnrow/evidence/layout/phone/candidate.json apps/turnrow/evidence/layout/phone/shots-app "$ACCESS"
sh apps/turnrow/evidence/layout/capture/slim.sh apps/turnrow/evidence/layout/phone/shots-ref/*.jpg apps/turnrow/evidence/layout/phone/shots-app/*.jpg
python3 skills/env/skills/gui-layout-compare/scripts/layout_compare.py apps/turnrow/evidence/layout/phone/reference.json apps/turnrow/evidence/layout/phone/candidate.json --title "Turnrow and StubHub at 390×844" > apps/turnrow/evidence/layout/phone/layout-compare.txt
python3 apps/turnrow/evidence/layout/capture/finish.py apps/turnrow/evidence/layout/phone
```

**Reproducing the result.**
- Running the two `layout_compare.py` commands again on the committed facts files, with `--no-report`, reproduces `layout-compare.txt` and `before/layout-compare.txt` byte for byte. This was checked in a fresh clone of the branch. The text does not depend on the pictures; a run that should also write a report page needs `--report` with another folder, because the pictures now live in `report/`.
- Every `shot` path in `reference.json` and `candidate.json` resolves inside this folder, in `report/shots/`; in `phone/`, inside `phone/report/shots/`.
- `report/index.html` shows all 44 pictures and `phone/report/index.html` all 6 of its own; neither loads anything from elsewhere. The phone comparison, run again with `--no-report`, reproduces `phone/layout-compare.txt` byte for byte.
- The before facts were measured without pictures.
- **Size:** the folder is 5.2 MB in 64 files, with the phone pairs and the blurred reference pictures, each picture kept once. Before the pictures were stored once it was 6.7 MB in 57 files (each picture was kept twice), and before the lossless optimisation it was 7.3 MB.

## Files

| File | What it is |
| --- | --- |
| `reference.json` | The facts of the 22 reference pages; each `shot` is the picture in `report/shots/` |
| `candidate.json` | The facts of Turnrow's 22 pages; each `shot` is the picture in `report/shots/` |
| `layout-compare.txt` | The scores and structure tables |
| `report/index.html`, `report/shots/` | The side-by-side report page and the 44 pictures |
| `before/candidate.json`, `before/layout-compare.txt` | The pushed package `851a60d`, measured the same way |
| `capture/measure.py` | Reaches each state, removes what is not the page, measures with the skill's own functions, and then blurs third-party pictures and the contributor's data in the pictures |
| `capture/slim.sh` | The lossless picture optimisation |
| `capture/finish.py` | Stores each picture once (points `shot` at the report's copy, removes the capture folders) |
| `phone/reference.json`, `phone/candidate.json`, `phone/layout-compare.txt`, `phone/report/` | The 3 phone pairs at 390×844, measured the same way, with their report page and 6 pictures |
