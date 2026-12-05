# Revision plan for #253 (Kitewatch) and #255 (Tallyhorn), 2026-12-05

Branch `plans/revision-1205` on the fork. It holds plans only and no App code. Run the plans from the PR checkouts:
- `.worktrees/kitewatch` at `6be0e10` (branch for #253)
- `.worktrees/tallyhorn` at `d0afe30` (branch for #255)

`<S>` in the plans means the scratchpad of the original session. On another machine, use any local scratch folder instead.

## The review

Chenngzz reviewed both PRs on 2026-12-05 at 00:34Z. The full texts are in `review-253.md` and `review-255.md`.

1. **Drawn SVG pictures are not accepted.** They want real pictures with a source and licence, stored inside the App.
2. **Some layout pairs score low:**
   - #253: phone subscriptions 0.30, phone watch 0.47, desktop history 0.50
   - #255: fantasy-claims 0.36, fantasy-players 0.45
3. **The comparison tool flags pairs as "more alike a different reference page":** 15 of 21 on #253, and 9 of 13 on #255.

## Decisions made

- Real pictures will come to all 8 apps, starting with #253 and #255. Kinodex, Tidepool and Turnrow stay held, and they get real pictures before any resubmit.
- **Tallyhorn uses option P1 (club namesake photos):**
  - Each of the 12 clubs gets a Wikimedia Commons photo of what it is named after.
  - Players and people get initials and a jersey-number chip, with no faces.
  - There is a Picture credits page, backed by `CREDITS.json`.
- **Downloads are approved:**
  - Kitewatch: about 746 photos from Wikimedia Commons and NASA (public domain), resized to 640 px or less.
  - Tallyhorn: 12 to 24 Commons photos.
  - Allowed licences: CC0, public domain, CC BY and CC BY-SA. No NC or ND licences, no logos and no identifiable faces.
  - Raw downloads are never committed.
- **#255 reply:** build first, then explain on resubmit why logos and player photos can't be used.
- **Testing:** re-run only what the reviewer asked about and what changed. Run the full browser suite and the layout re-measure once, on the committed package.
- **User captures still needed, saved in Brave:**
  - ESPN Fantasy Recent Activity with at least 3 entries, for fantasy-claims.
  - YouTube Home with the notifications bell open, for notifications.

## Run order for each App

1. Pictures and credits.
2. Layout fixes.
3. Targeted tests and a browser smoke test.
4. Commit, with no Claude attribution.
5. Run `tests/browser.cjs` and the layout re-measure on the commit.
6. Regenerate the docs.
7. Independent audit.
8. Push, reply and `/submit-implementation`.

Work status when paused: no code changed. Both worktrees were clean at the commits above.
