# Kitewatch #253 revision plan (Explore agent, 2026-12-05, at 6be0e10)
- Pictures: dev/build-pictures.cjs:16-63 + dev/pictures/*.cjs; app.js:404-425 loads /img/index.json, .svg hard-coded :415,:419,:423,:425,:1231; chapter fallback to thumbnail :416-419.
- Need real photos: 658 thumbnails (Commons by per-title object keyword, compose.cjs:17 KEYWORDS; gaming=free-game screenshots, animation=Blender open movies, space=NASA PD), 40 channels (avatar subject, replace 4 'face'), 48 people (no faces). JPEG 640x360 ~23 MB. Licences CC0/PD/CC BY/CC BY-SA only.
- Chapter frames 986 -> 0 files: option (b) CSS crop classes of the video photo (no inline styles).
- credits.json per file; "Picture credits" link; build fails on missing/disallowed/duplicate. Update assets.catalog.json:17-24, README 570,614-629,673, LICENSE carve-out.
- Data: covers 2025-01..2026-12 labelled; no real anchor (accepted R6, README:51).
- Low pairs: phone subscriptions 0.30 -> plain rows <80px + 48px phone top bar (0.84 what-if); phone watch 0.47 -> "More from <channel>" cards (0.98); desktop history 0.50 -> non-sticky/short Manage panel + first row ~40px (0.66).
- Warnings 14 (not 15): shared chrome comments, phone search; grid density home/channel -> 3 across; item style phone channel compact rows; genuine: notifications (recapture YouTube Home with bell open), desktop watch (vid-hb-0377 2 comments, no related column).
- Re-run only: tests/browser.cjs, chrome-sweep.cjs, capture/kitewatch.py all pairs + layout_compare both viewports; npm test/consistency/realism only if seed changes.
