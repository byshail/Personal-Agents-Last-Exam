# Tidepool Audio web page

`index.html` and `src/app.js` are Tidepool's business page for the public Web Host (`runtime/web/server.cjs`). The controller owns the views, action labels, forms and record presentation. It imports only `el` from the shared `runtime/web/client.js`.

Each page follows the product a listener would use for that job, with Tidepool's own name, mark and colours:
- **Library, playlists and search:** the left sidebar along the window's edge with Home, Search and Your Library; Your Library's full page as a grid of cards; playlist pages with a header block and the track table (#, title with the explicit badge, album, added by, date added, duration) and a row menu; search with the top result beside four songs and a row of cards for each other kind under All; the album page with "More by" the artist, and the artist page with its songs above the discography (Spotify).
- **Family plan, a member and Change plan:** outside the player, as Spotify's account pages: a bar across the top and one centred column, with the plans one under another (Spotify's account site).
- **Podcasts:** the show page with Follow, its settings and the episode list; the episode page with progress, Resume from, chapters and notes; Up Next; Downloads with storage, the offline check and Clean up; History as a table of sessions (Apple Podcasts and Pocket Casts); Continue listening on Home.
- **Notifications and the account menu:** Tidepool's own pages for these.

Its CSS is a constructed stylesheet (`document.adoptedStyleSheets`) layered over the shared `/shared/style.css`; progress and storage bars set their width through the element's `style` property. The Host's content policy refuses `style` attributes and `<style>` elements, and the page uses neither. `src/view.js` remains the compatible reviewer renderer.

Every record comes from Tidepool's Agent tools through the Host; the page never calls Infra and keeps no records between renders.

**Times, IDs and covers.**
- Every time is shown in the family's home zone with its abbreviation ("Nov 22, 2026, 8:01 AM PST"). No read names a zone, so the page takes it from the offset of `family.get`'s billing period, which starts at midnight in the home zone's standard offset. Raw times and dates inside Tidepool's notice and refusal texts are rewritten the same way.
- Relative dates count from Tidepool's clock, the `as_of` every read returns, never from the browser's: Date added as on Spotify ("3 hours ago", "2 days ago", "3 weeks ago", then the date) and episode ages as on Pocket Casts and Apple Podcasts ("Today", "Yesterday", "2D ago", then the date), with the full time on hover. The 3-second check also re-reads when `as_of` moves.
- No record ID reaches the page's text, labels, placeholders, inputs or tooltips; a refusal whose wording names one is shown in the page's own words. The invite form lists people by name (`members.list`).
- **Pictures** are image files in `public/img/`, served by the Host from `pale.web.root` (`gui/public`) and shown as `<img>` with alt text from the record:
  - a cover for every album and show;
  - a portrait for every artist and family member;
  - a playlist cover made, as in Spotify, from its first song's album cover, or from four album covers once its songs come from four albums.

  `dev/build-art.cjs` draws each one by hand for its record and writes `public/img/index.json`, which lists them and gives each song's cover (its album's, from the delivered datasets' shared catalog), so a playlist's cover needs no call per song. The page reads the index once, so it never asks for a file that does not exist; a record without a picture shows a plain note, and a person without a portrait shows their initials.

- **The icon** is `public/favicon.svg`, Tidepool's mark (the same three circles as the page's top bar). `pale.web` `icon` names it, the Host serves it at `/favicon.svg`, and `index.html` links it, so a browser that asks for an icon gets one rather than a 404.

**Routes.** Navigation uses hash routes, because the Host refuses query strings:
- `#/home`
- `#/search/<words>/<type>`
- `#/library/<playlists|albums|podcasts>` and `#/saved`
- `#/playlist/<id>`, `#/playlist/<id>/find/<words>`, `#/playlist/<id>/settings` and `#/playlist-new`
- `#/album/<id>`, `#/artist/<id>`, `#/artist/<id>/songs` and `#/track/<id>`
- `#/show/<id>`, `#/show/<id>/all` and `#/episode/<id>`
- `#/upnext` and `#/downloads/<followed>`
- `#/history/<device or all>/<episode, track or all>/<count>`
- `#/notifications/<all|episodes|playlists|billing>/<count>`
- `#/family`, `#/member/<id>`, `#/plan` and `#/plan/<individual|duo|family>`

An address that names no page (including words every script object has, such as `#/constructor`, and a broken %-escape such as `#/search/%`) shows a not-found message with a way back to Home, and no navigation item is highlighted. A record that does not exist (an unknown ID, an ID Tidepool refuses such as `#/album/__proto__`, or a History filter for a device the account does not have) shows its not-found message in its own section. Filters, "See all", "Show more" and the playlist's song search are part of the address, so reload, back, forward and a copied link return the same page in the same state.

**Shared state.** Every 3 seconds while idle, and on window focus, the page compares Tidepool's version with the one it rendered and re-reads the page if they differ; it waits during writes, renders, open dialogs and unsaved input. After a `stale_version` or `list_version_mismatch` refusal it keeps the message and reloads the current state.

**Render signals.** `#app[data-renders]` counts completed renders (those the visitor or a write started; the page's own re-reads are counted in `data-updates`, and its checks in `data-checks`) and `aria-busy` marks work in progress, including a write in flight, so a browser test can tell when a navigation or write has finished. A refused write does not re-render: `#status[data-code]` carries Tidepool's code.

Start it with `node apps/tidepool/examples/web.cjs` from the repository root; see the App README's [Web page](../README.md#web-page) section and `tests/browser.cjs`.
