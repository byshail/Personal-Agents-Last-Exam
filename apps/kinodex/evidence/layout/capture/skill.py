"""The gui-layout-compare scripts of this repository, unmodified (skills/env/skills/gui-layout-compare/scripts), found
from this folder. The capture scripts use the skill's own FACTS, CHALLENGE, load, shoot, shot_name and summary, so
every page and state is measured exactly as layout_facts.py measures a page."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
# capture -> layout -> evidence -> kinodex -> apps -> the repository root
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SCRIPTS = os.path.join(ROOT, "skills", "env", "skills", "gui-layout-compare", "scripts")
sys.path.insert(0, SCRIPTS)

from layout_facts import FACTS, CHALLENGE, load, shoot, shot_name, summary  # noqa: E402,F401

DESKTOP = {"width": 1360, "height": 900}   # the GUI evidence's desktop viewport
SETTLE = 1200                              # the skill's default settle time, in ms

# The pairs: (name, Kinodex route, the original page's URL, the MHTML file the reference is measured from).
# Every reference is measured from an MHTML saved by hand in the contributor's Brave browser (Chromium) as "Webpage,
# Single File": IMDb, JustWatch and Letterboxd refuse scripted, signed-out access (HTTP 403 or a Cloudflare check), and a
# saved page measures the same each run.
# <member> stands for the contributor's Letterboxd member name, which is not published.
PAIRS = [
    ("browse", "#/titles", "https://www.imdb.com/search/title/?title_type=feature,tv_series&sort=alpha,asc", "browse.mhtml"),
    ("search", "#/titles/night", "https://www.imdb.com/find/?q=night&s=tt", "search-night.mhtml"),
    ("title", "#/title/tt-lantern-hill", "https://www.imdb.com/title/tt0111161/", "title.mhtml"),
    ("title-offers", "#/title/tt-lantern-hill", "https://www.justwatch.com/us/movie/the-shawshank-redemption", "title-offers.mhtml"),
    ("credits", "#/title/tt-lantern-hill/credits", "https://www.imdb.com/title/tt0111161/fullcredits/", "credits.mhtml"),
    ("person", "#/person/pp-0019", "https://www.imdb.com/name/nm0000209/", "person.mhtml"),
    ("guide", "#/title/tt-lantern-hill/guide", "https://www.imdb.com/title/tt0111161/parentalguide/", "guide.mhtml"),
    ("episodes", "#/title/tt-harbor-lights/episodes/1", "https://www.imdb.com/title/tt0903747/episodes/?season=1", "episodes.mhtml"),
    # both sides search for "night": JustWatch signed in with no filter, Kinodex with its "My services" and "My
    # watchlist" filters off
    ("watch", "#/watch/night/~mine:0,wl:0", "https://www.justwatch.com/us/search?q=night", "justwatch-search-night.mhtml"),
    # JustWatch notifies about the titles on its Watchlist; Kinodex's alert rules are its counterpart
    ("alerts", "#/alerts", "https://www.justwatch.com/us/lists/my-lists (My Lists, Watchlist: 2 titles)", "justwatch-watchlist.mhtml"),
    ("watchlist", "#/watchlist", "https://letterboxd.com/<member>/watchlist/", "watchlist.mhtml"),
    ("log", "#/log/tt-lantern-hill", "https://letterboxd.com/film/the-shawshank-redemption/ (the I watched… dialog open)", "log.mhtml"),
    ("reviews", "#/reviews", "https://letterboxd.com/reviews/popular/this/week/", "reviews.mhtml"),
    ("lists", "#/lists", "https://letterboxd.com/official/lists/", "lists.mhtml"),
    ("list", "#/list/ls-02", "https://letterboxd.com/official/list/letterboxds-top-500-films/", "list.mhtml"),
    ("edit", "#/title/tt-lantern-hill/edit", "https://contribute.imdb.com/updates/edit?edit=legacy/title/tt0111161/", "edit.mhtml"),
    ("edit-runtime", "#/title/tt-lantern-hill/edit/runtime", "https://contribute.imdb.com/updates/edit (the Running Times form, reached with “Correct / Delete” and “Continue »”)", "edit-runtime.mhtml"),
    ("corrections", "#/corrections", "https://contribute.imdb.com/updates/history/", "imdb-contribution-history.mhtml"),
    # Letterboxd's New list form, saved once and empty, is the original of both Kinodex list forms
    ("list-new", "#/list/new", "https://letterboxd.com/list/new/", "list-new.mhtml"),
    ("list-edit", "#/list/ls-02/edit", "https://letterboxd.com/list/new/", "list-new.mhtml"),
    ("notices", "#/notices", "https://letterboxd.com/activity/incoming/", "notices.mhtml"),
]
# Pairs measured in a run of the same dataset at another clock, so that Kinodex is in the original's state:
# - notices and corrections: both originals are empty (a new Letterboxd account; an IMDb account with no
#   contributions), and Kinodex is empty before any of Dana's history;
# - alerts: JustWatch's Watchlist holds 2 titles, and Dana has exactly two alert rules on May 1, 2025.
PAIR_CLOCK = {"notices": "2025-01-01T09:00:00-08:00", "corrections": "2025-01-01T09:00:00-08:00", "alerts": "2025-05-01T09:00:00-07:00"}

# Pages shown side by side but not scored: JustWatch's account settings are a panel over My Lists, not a page, so the
# skill would measure My Lists underneath. Both pictures are kept in ../pictures/, the original blurred.
PICTURES = [("account", "#/account", "https://www.justwatch.com/us/lists/my-lists (the account settings panel open)", "justwatch-account.mhtml")]
