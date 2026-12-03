# Kinodex web page

`index.html` and `src/app.js` are Kinodex's business page for the public Web Host (`runtime/web/server.cjs`). The controller owns the views, action labels, forms and record presentation. It imports only `el` from the shared `runtime/web/client.js`.

Each page follows the product a viewer would use for that job, with Kinodex's own name, mark and colours:
- **Browse, the title page, full cast & crew, people, the parents guide, episodes and "Suggest an edit" (IMDb):** Browse and search with the filters in a "Search filters" column beside the results; the name with year, certification and runtime in one line and the ratings at the top right; genres, Director, Writers and Stars; a Streaming column with "Set your preferred services" and the watchlist and log buttons; Top cast, a guide summary, versions and release dates; the full cast, the guide and the episodes in IMDb's sub-page frame, a dark band with Back to the title and its other pages above the page and a side column about the title; the guide with its certification line, a severity bar per category and a separate Spoilers section; "Contribute to this page", the correction form and the person's corrections.
- **Where to watch (JustWatch):** on the title page, offer rows filtered by All, Subscription, Free, Rent and Buy, with a "Leaving" strip; a search with Stream, Free, Rent and Buy tiles per result and **Notify me** for titles not on the person's services; the services settings; alerts.
- **Diary, Log a watch, reviews, the watchlist and lists (Letterboxd):** entries grouped by month, the log form, reviews with "Watched by" or "Rewatched by" and a "contains spoilers" gate, a ratings histogram, a poster grid and ranked lists with an editor.
- **Reference pages:** the layout comparison in [`../evidence/layout/`](../evidence/layout/README.md) measures each page against its original at 1360×900, and its report shows the two side by side, with third-party pictures and people's names blurred. The earlier captures the pages were designed from (`kx-imdb-title.jpg`, `kx-imdb-credits.jpg`, `kx-imdb-parentsguide.jpg`, `kx-imdb-contribute.jpg`, `kx-justwatch-title.png`, `kx-justwatch-search.png`, `kx-letterboxd-film.jpg`, `kx-letterboxd-reviews.jpg` and `kx-letterboxd-help-diary.jpg`) stay with the contributor, outside the repository. Each sequence in `tests/browser.cjs` names the captures it follows.
- **Notices and the account:** Kinodex's own pages for these.

Its CSS is a constructed stylesheet (`document.adoptedStyleSheets`) layered over the shared `/shared/style.css`. The Host's content policy refuses `style` attributes and `<style>` elements, and the page uses neither. Pictures are SVG files in `public/img/` (posters, title and episode stills, headshots, review avatars, service marks), written by `../dev/build-art.cjs` and served by the Host from `pale.web` `root`; they use presentation attributes only, because the same policy applies to them. The page reads `img/index.json` once and asks only for pictures that exist. The tab icon is `favicon.svg`, Kinodex's own mark, declared as `icon` in the `pale.web` extension; the Host serves it at `/favicon.svg`. Times are shown in the account's time zone when `kinodex.account.get` reports it, otherwise in each record's own offset; Kinodex IDs never appear in the page's text. `src/view.js` remains the compatible reviewer renderer.

Every record comes from Kinodex's Agent tools through the Host; the page never calls Infra and keeps no records between renders. Spoiler text (guide items, other people's reviews, later episode synopses) is read only after the person asks for it. The person's own reviews come with their diary entries, and one marked as containing spoilers is not shown until they ask.

**Routes.** Navigation uses hash routes, because the Host refuses query strings. A route may end with a `~key:value,…` segment that holds the view's filters, sort, page and row count, so a reload or a link opens the same view:
- `#/titles/<words>`
- `#/title/<id>`, `#/title/<id>/credits`, `#/title/<id>/guide/<version>`, `#/title/<id>/episodes/<season>/<person>` and `#/title/<id>/edit/<field>`
- `#/person/<id>`
- `#/watch/<words>`
- `#/watchlist` and `#/watchlist/edit`
- `#/diary/<year>`, `#/entry/<id>`, `#/entry/<id>/edit` and `#/log/<title>/<episode>`
- `#/reviews/<all|mine|public>`
- `#/lists`, `#/list/<id>`, `#/list/<id>/edit` and `#/list/new`
- `#/alerts`, `#/alerts/<id>`, `#/corrections`, `#/corrections/<id>` (the page opens on that record), `#/notices` and `#/account`

**Render signals.** `#app[data-renders]` counts completed renders and `aria-busy` marks work in progress, so a browser test can tell when a navigation or write has finished. A refused write does not re-render: `#status[data-code]` carries Kinodex's code.

Start it with `node apps/kinodex/examples/web.cjs` from the repository root; see the App README's [Web page](../README.md#web-page) section and `tests/browser.cjs`.
