#!/usr/bin/env node
'use strict';
// Browser acceptance for Kinodex's business page on the public Web Host, with the evaluation dataset.
// Drives the real controls in Chromium and checks each outcome through a separate Agent MCP client on the same
// run. Catalog events and time passing (the Lantern Hill guide update, offers ending and returning, a correction
// decision, a new season) are applied through a separate Infra MCP client, the independent update path; the page
// itself never calls Infra. Writes an ordered, annotated sequence per workflow, screenshots and report.json.
// Needs Playwright (the repository pins playwright 1.56.1 for browser tests; `npm ci` at the repository root,
// then `npx playwright install chromium`). Not part of `npm test`, which needs no install.
// Usage, from the repository root: node apps/kinodex/tests/browser.cjs [--out DIR]
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const {startKinodex} = require('../examples/web.cjs');

const pkg = path.resolve(__dirname, '..'), repo = path.resolve(pkg, '../..');
const runtime = process.env.PALE_RUNTIME_ROOT ? path.resolve(process.env.PALE_RUNTIME_ROOT) : path.join(repo, 'runtime');
const {Client} = require(path.join(runtime, 'client.cjs'));
const {digestTree} = require(path.join(runtime, 'verify.cjs'));
const outIndex = process.argv.indexOf('--out');
const out = path.resolve(outIndex > 0 ? process.argv[outIndex + 1] : path.join(repo, '.artifacts/kinodex-web'));
// --port-base N starts the Hosts on N, N+1, … instead of free ports chosen by the system.
const portIndex = process.argv.indexOf('--port-base'), PORT_BASE = portIndex > 0 ? Number(process.argv[portIndex + 1]) : 0;
// --channel chrome runs installed Google Chrome instead of Playwright's Chromium (installed Chrome asks for an icon).
const channelIndex = process.argv.indexOf('--channel'), CHANNEL = channelIndex > 0 ? process.argv[channelIndex + 1] : null;
// The report names the browser that ran: installed Chrome is "Google Chrome <version>", never "Chromium".
const CHANNEL_NAME = {chrome: 'Google Chrome', 'chrome-beta': 'Google Chrome Beta', 'chrome-dev': 'Google Chrome Dev', msedge: 'Microsoft Edge'};
const browserLabel = b => CHANNEL ? (CHANNEL_NAME[CHANNEL] || CHANNEL) + ' ' + b.version()
  : 'Chromium ' + b.version() + ' (Playwright ' + require('playwright/package.json').version + ')';
const json = file => JSON.parse(fs.readFileSync(path.join(pkg, file), 'utf8'));
const data = file => json('data/evaluation/' + file);
const SCENARIO = json('examples/scenario.json');
const EVENT = id => json('examples/events/' + id + '.json');
const DESKTOP = {width: 1360, height: 900}, PHONE = {width: 390, height: 844}, TIMEZONE = 'Asia/Kolkata';
const LH = 'tt-lantern-hill', HL = 'tt-harbor-lights', SALT = 'tt-salt-year', WREN = 'tt-wrenfield-clock', PELL = 'tt-pellmoor-junction';
const COPPER = 'tt-copper-sky', QUIET = 'tt-quiet-harbour', FIELD = 'tt-fieldglass', JULES = 'person-jules', MIRA = 'person-mira';
// The reference page each sequence follows and the capture it was designed from. The captures stay with the
// contributor, outside the repository; the measured pairs are in evidence/layout/.
const IMDB = 'https://www.imdb.com/title/tt0111161/', LBX = 'https://letterboxd.com/film/the-shawshank-redemption/', JW = 'https://www.justwatch.com/us/';
const REF = {
  title: {product: 'IMDb', page: 'Title page: name, then year, certification and runtime; genres; Director, Writers and Stars; streaming services and "Set your preferred services"; Add to Watchlist; the Parents guide',
    captures: ['kx-imdb-title.jpg', 'kx-imdb-credits.jpg', 'kx-imdb-parentsguide.jpg'], url: IMDB},
  guide: {product: 'IMDb', page: 'Parents guide: the certification line, a summary, each category with its severity bar; JustWatch offer rows with "Leaving"',
    captures: ['kx-imdb-parentsguide.jpg', 'kx-justwatch-title.png'], url: IMDB + 'parentalguide/'},
  watch: {product: 'JustWatch', page: 'Title page offers by type (All, Subscription, Free, Rent, Buy) with a "Leaving" strip; search results with Stream, Rent and Buy tiles',
    captures: ['kx-justwatch-title.png', 'kx-justwatch-search.png', 'kx-imdb-credits.jpg'], url: JW + 'movie/the-shawshank-redemption'},
  watchlist: {product: 'Letterboxd', page: 'Watchlist: the count above the poster grid, filters and sort, actions and "How to add" at the side; IMDb\'s watchlist for the empty state',
    captures: ['kx-letterboxd-watchlist.jpg', 'kx-letterboxd-watchlist-empty.jpg', 'kx-imdb-watchlist.jpg', 'kx-imdb-watchlist-empty.jpg'], url: 'https://letterboxd.com/'},
  diary: {product: 'Letterboxd', page: 'Logging a film to the Diary: the "I watched…" dialog (watched-on date, rewatch, review, tags, rating, Save) and the help page',
    captures: ['kx-letterboxd-log-dialog.jpg', 'kx-letterboxd-help-diary.jpg'],
    url: 'https://support.letterboxd.com/hc/en-us/articles/15178778774543-What-s-the-difference-between-marking-a-film-watched-and-logging-it'},
  reviews: {product: 'Letterboxd', page: 'Reviews: stars, "Watched by" or "Rewatched by" with the date; the film page\'s ratings histogram',
    captures: ['kx-letterboxd-reviews.jpg', 'kx-letterboxd-film.jpg'], url: LBX + 'reviews/by/activity/'},
  lists: {product: 'Letterboxd', page: 'A list page: owner, updated time with filters and sort, name and description, the ranked poster grid; actions and "You\'ve watched" at the side',
    captures: ['kx-letterboxd-list-header.jpg', 'kx-letterboxd-list-grid.jpg'], url: 'https://letterboxd.com/'},
  alerts: {product: 'JustWatch', page: 'Search result that does not stream: "Let us notify you when you can watch it" and Notify me', captures: ['kx-justwatch-search.png'], url: JW + 'search?q=shawshank'},
  corrections: {product: 'IMDb', page: '"Contribute to this page": Suggest an edit or add missing content, Edit page', captures: ['kx-imdb-contribute.jpg'], url: IMDB},
  services: {product: 'IMDb', page: '"Set your preferred services" under Streaming (JustWatch\'s settings page was not captured)', captures: ['kx-imdb-credits.jpg'], url: IMDB}
};
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const git = args => { try { return execFileSync('git', ['-C', pkg, ...args], {encoding: 'utf8'}).trim(); } catch { return null; } };

(async () => {
  fs.mkdirSync(out, {recursive: true});
  for (const f of fs.readdirSync(out)) if (/\.png$/.test(f)) fs.rmSync(path.join(out, f));
  const browser = await chromium.launch({headless: true, ...(CHANNEL ? {channel: CHANNEL} : {})});
  const report = {
    schema: 'kinodex.browser-acceptance.v1', app_id: 'kinodex', package_sha256: digestTree(pkg),
    package_commit: git(['log', '-1', '--format=%H', '--', '.']), package_tree_clean: git(['status', '--porcelain', '--', '.']) === '',
    node: process.version, playwright: require('playwright/package.json').version, browser: browserLabel(browser),
    viewports: {desktop: DESKTOP, phone: PHONE}, browser_timezone: TIMEZONE, dataset_clock: data('clock.json').initial_time,
    accounts: {dana: data('seed.json').account_id, ines: json('examples/task-data/seed.json').account_id}, started_at: new Date().toISOString(),
    runs: {}, checks: [], sequences: [], console: [], http_errors: [], expected_failures: [], passed: false
  };
  const hosts = [], clients = [], pages = [];
  const check = (name, value) => { assert.ok(value, name); report.checks.push(name); };
  let seq;
  const sequence = (id, title, reference) => { seq = {id, title, reference, steps: []}; report.sequences.push(seq); };
  // Every page a step leaves on screen is read for Kinodex IDs, UTC or "Z" times and times without the account's
  // zone abbreviation: visible text, picture alt text, form values, placeholders, labels and tooltips (re-review of 2026-11-30).
  // Seeded IDs (tt-mudlark, pp-0042, person-dana, gi-…, of-00001, co-03) and IDs the App mints (diary-3, list-2,
  // alert-5, corr-4, notice-7). Prefixes that also start English words (co-star, de-aged) need a digit.
  const ID_PATTERN = /\b(?:tt|pp|person|ed|ep|gi|ls|cr|nt|rv)-[a-z0-9][a-z0-9-]*\b|\b(?:co|de|al|of|diary|list|alert|corr|notice)-\d[a-z0-9-]*\b|\bkinodex-[a-z]+\b/g;
  const ZONES = {'America/Los_Angeles': /^(PST|PDT)$/, 'Europe/London': /^(GMT|BST)$/};
  report.text_scan = {pages: 0, ids: [], utc: [], unzoned: [], empty_values: []};
  // A value the page failed to fill: "null", "undefined", "NaN" or "[object Object]" where text belongs.
  const EMPTY_VALUE = /\b(?:null|undefined|NaN)\b|\[object Object\]/g;
  async function readable(page) {
    return page.evaluate(() => document.body.innerText + '\n' + [...document.images].map(x => x.alt).join('\n') + '\n' + [...document.querySelectorAll('input,textarea,select,[placeholder],[title],[aria-label]')].map(x => [
      ['checkbox', 'radio', 'hidden'].includes(x.type) || x.tagName === 'SELECT' ? '' : x.value, x.placeholder, x.getAttribute('title'), x.getAttribute('aria-label'),
      x.tagName === 'SELECT' ? [...x.options].map(o => o.text).join(' | ') : ''].filter(Boolean).join(' ')).join('\n'));
  }
  async function scan(page, where) {
    const body = await readable(page), zone = page.zone || 'America/Los_Angeles';
    report.text_scan.pages++;
    for (const m of body.match(ID_PATTERN) || []) report.text_scan.ids.push(where + ': ' + m);
    for (const m of body.match(EMPTY_VALUE) || []) report.text_scan.empty_values.push(where + ': ' + m);
    for (const m of body.match(/\bUTC\b|\d{2}:\d{2}(?::\d{2})?Z\b/g) || []) report.text_scan.utc.push(where + ': ' + m);
    for (const m of body.matchAll(/\b\d{1,2}:\d{2} (?:AM|PM)(?: ([A-Z]{2,4}[+-]?\d*))?/g)) if (!ZONES[zone].test(m[1] || '')) report.text_scan.unzoned.push(where + ': ' + m[0]);
  }
  const pl = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  // A long text is cut at the end of a sentence, never inside a word.
  const clip = (s, max = 400) => { s = String(s); if (s.length <= max) return s; const cut = s.slice(0, max), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; ')); return (end > 80 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(' '))) + ' …'; };
  // A failure the test provokes on purpose, matched by status, tool and body when it is classified.
  const provoke = (page, status, name, body, count = 1) => page.provoked.push({status, name, body, left: count});
  async function step(page, action, expected, observe, {shot = true, full = false, failure = null} = {}) {
    const observed = String(await observe()).replace(/\t+/g, ' — ').replace(/( — )+/g, ' — ');
    await scan(page, seq.id + ' step ' + (seq.steps.length + 1));
    const n = seq.steps.length + 1, file = seq.id + '-' + String(n).padStart(2, '0') + '.png';
    // Every refusal or interrupted request a step provokes, with the message the page shows (GUI standard part 4:
    // expected failures are recorded with their handling; the recovery is the sequence's next step).
    const shown = await page.evaluate(() => {
      const s = document.querySelector('#status'), box = [...document.querySelectorAll('#page [data-code]')].find(x => x.textContent.trim());
      const seen = e => { const r = e.getBoundingClientRect(); return r.height >= 12 && r.width >= 40 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; };
      const at = e => ({code: e.dataset.code, message: e.textContent.trim(), visible: seen(e)});
      const onStatus = s?.dataset.error === 'true' ? at(s) : null, inBox = box ? at(box) : null;
      return onStatus && (onStatus.visible || !inBox || !inBox.visible) ? onStatus : inBox || onStatus;
    });
    const key = shown && shown.code + '|' + shown.message;
    // A failure the page shows no message for (a request sent outside its controls, a timeout it absorbs) is recorded
    // by the step itself, with what the page did instead.
    if (failure) report.expected_failures.push({sequence: seq.id, step: n, provoked: action, ...failure});
    else if (shown && key !== page.lastFailure) report.expected_failures.push({sequence: seq.id, step: n, provoked: action, code: shown.code, message: shown.message, visible: shown.visible});
    page.lastFailure = key;
    if (shot) await page.screenshot({path: path.join(out, file), fullPage: full});
    seq.steps.push({n, action, expected, observed, screenshot: shot ? file : null, url_route: new URL(page.url()).hash || '#/'});
  }
  async function host(run, opts = {}) {
    const h = await startKinodex({run, ...(PORT_BASE ? {port: PORT_BASE + hosts.length} : {}), ...opts});
    h.account = opts.account || 'dana';
    hosts.push(h);
    const agent = new Client('kinodex', 'agent', run, h.stateDir, 'kinodex-browser-independent-agent', {registry: h.registry});
    const infra = new Client('kinodex', 'infra', run, h.stateDir, 'kinodex-browser-infra', {registry: h.registry});
    await agent.initialize(); await infra.initialize(); clients.push(agent, infra);
    // The test's own MCP calls wait out Core's lock (the page may be writing): up to 5 tries, 0.2 s apart and longer.
    for (const c of [agent, infra]) {
      const once = c.call.bind(c);
      c.call = async (name, args) => {
        for (let i = 0; ; i++) {
          try { return await once(name, args); }
          catch (e) { if (i >= 4 || !/App is locked/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 200 * (i + 1))); }
        }
      };
    }
    report.runs[run] = {account: opts.account || 'dana', profile: opts.profile || 'sandbox', clock: opts.clock || report.dataset_clock, state_dir: path.basename(h.stateDir), live_updates: run === 'browser-kinodex-part4' ? 'on, except in the P1 address sweep' : 'paused'};
    const version = async () => (await agent.call('kinodex.account.get')).version;
    let n = 0;
    return {...h, agent, infra, version,
      apply: async e => infra.call('env.apply_event', {expected_version: await version(), event: e}),
      advance: async to => infra.call('env.advance_time', {expected_version: await version(), virtual_now: to, request_id: run + '-clock-' + (++n)}),
      write: async (name, args) => agent.call(name, {...args, expected_version: await version(), request_id: run + '-agent-' + (++n)})};
  }
  // Every page's console, failed requests and /api calls, with the body of each failed one. A failed request is
  // expected only when classify() can say why: the test provoked it, or it is Core's lock or the Host's timeout and
  // the page asked the same call again and that call succeeded. Each console line "Failed to load resource: … 4xx"
  // stands for one failed request and is expected only as far as its failed requests are.
  const RECOVERABLE = /App is locked|timed out/i;
  function watch(page, run, toReport) {
    page.expected = []; page.provoked = []; page.calls = []; page.consoleFails = []; page.others = []; page.failedRequests = [];
    page.on('console', m => {
      if (!['error', 'warning'].includes(m.type())) return;
      const e = {run, type: m.type(), text: m.text(), expected: page.expected.some(r => r.test(m.text()))};
      if (/Failed to load resource: the server responded with a status of 4\d\d/.test(e.text)) { e.expected = null; page.consoleFails.push(e); } else page.others.push(e);
      if (toReport) report.console.push(e);
    });
    page.on('pageerror', e => { const x = {run, type: 'pageerror', text: e.message, expected: false}; page.others.push(x); if (toReport) report.console.push(x); });
    // a picture request the page itself cancels by reloading or leaving (net::ERR_ABORTED) is not a failure
    page.on('requestfailed', r => { const t = r.failure()?.errorText || ''; if (t !== 'net::ERR_ABORTED') page.failedRequests.push({run, path: new URL(r.url()).pathname, error: t, expected: page.expected.some(x => x.test(t))}); });
    page.on('response', async r => {
      const u = new URL(r.url());
      if (!u.pathname.startsWith('/api/') && r.status() < 400) return;
      let req = {};
      try { req = JSON.parse(r.request().postData() || '{}'); } catch { /* not JSON */ }
      const rec = {run, path: u.pathname, name: req.name || null, key: (req.name || u.pathname) + ' ' + JSON.stringify(req.arguments || {}), status: r.status()};
      page.calls.push(rec);
      if (r.status() >= 400) { rec.error = (await r.json().catch(() => ({}))).error || null; if (toReport) report.http_errors.push(rec); }
    });
  }
  // Classifies a page's failed requests and returns what is unexpected.
  function classify(page) {
    const bad = [], ok = {};
    page.calls.forEach((c, i) => {
      if (c.status < 400 || c.classified) return;
      const again = page.calls.slice(i + 1).some(x => x.key === c.key && x.status < 400);
      const mine = page.provoked.find(x => x.left > 0 && x.status === c.status && x.name === c.name && x.body.test(c.error || ''));
      if (mine) { mine.left--; c.classified = 'provoked by the test'; }
      else if (c.status === 400 && RECOVERABLE.test(c.error || '') && again) { c.classified = /locked/i.test(c.error) ? 'Core lock, asked again and recovered' : 'Host timeout, asked again and recovered'; }
      else { c.classified = 'unexpected'; bad.push('HTTP ' + c.status + ' ' + (c.name || c.path) + ': ' + (c.error || '')); return; }
      ok[c.status] = (ok[c.status] || 0) + 1;
    });
    for (const e of page.consoleFails) {
      if (e.expected !== null) continue;
      const st = (e.text.match(/status of (4\d\d)/) || [])[1];
      e.expected = ok[st] > 0; if (e.expected) ok[st]--; else bad.push(e.type + ': ' + e.text);
    }
    for (const e of page.others) if (!e.expected) bad.push(e.type + ': ' + e.text);
    for (const f of page.failedRequests) if (!f.expected) bad.push('failed: ' + f.path + ' ' + f.error);
    return bad;
  }
  // Live updates (the page re-reads every 3 s) are paused in the runs whose steps race an outside write against a
  // click; the part-4 run keeps them on and checks them.
  async function open(h, viewport = DESKTOP, {live = false, timezone = TIMEZONE} = {}) {
    const context = await browser.newContext({viewport, timezoneId: timezone});
    if (!live) await context.addInitScript(() => sessionStorage.setItem('kinodex-live', 'off'));
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    watch(page, h.run, true);
    pages.push(page);
    page.zone = h.account === 'ines' ? 'Europe/London' : 'America/Los_Angeles';
    await page.goto(h.accessUrl);
    await after(page, 0);
    return page;
  }
  // The page counts completed renders in #app[data-renders]; an action has finished when the count has gone up
  // and the page is no longer busy. A refused write does not re-render: the status line carries Kinodex's code.
  const renders = page => page.getAttribute('#app', 'data-renders').then(Number);
  const after = (page, n) => page.waitForFunction(n => Number(document.querySelector('#app')?.dataset.renders) > n && document.querySelector('#app').getAttribute('aria-busy') === 'false', n);
  async function act(page, action) { const n = await renders(page); await action(); await after(page, n); }
  const settled = page => page.waitForFunction(() => document.querySelector('#app')?.getAttribute('aria-busy') === 'false');
  const statusIs = (page, t) => page.waitForFunction(t => document.querySelector('#status')?.textContent.includes(t), t).then(() => settled(page));
  const refused = async (page, code) => { await page.waitForSelector('#status[data-code="' + code + '"]'); await settled(page); };
  async function route(page, hash) { await act(page, () => page.evaluate(h => { if (location.hash === h) document.querySelector('[data-action=refresh]').click(); else location.hash = h; }, hash)); }
  const click = (page, selector) => act(page, () => page.click(selector));
  const nav = (page, name) => click(page, '.kx-nav a:text-is("' + name + '")');
  const show = (page, selector) => page.locator(selector).first().scrollIntoViewIfNeeded();
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const text = (page, sel) => page.locator(sel).first().innerText().then(t => t.trim().replace(/\s*\n+\s*/g, ' — '));
  const ids = (page, sel, attr) => page.locator(sel).evaluateAll((xs, a) => xs.map(x => x.getAttribute(a)), attr);
  const status = page => text(page, '#status');
  // Fills the Log a watch form and saves it; the page returns to the title page.
  async function logWatch(page, {title, episode, date, rewatch, edition, withIds = [], rating, review}) {
    await route(page, '#/log/' + title + (episode ? '/' + episode : ''));
    await page.fill('input[name=watched_on]', date);
    if (rewatch !== undefined) await page.setChecked('input[name=rewatch]', rewatch);
    if (edition) await page.selectOption('select[name=edition_id]', edition);
    for (const p of withIds) await page.check('input[name=with][value="' + p + '"]');
    if (rating !== undefined) await page.selectOption('select[name=rating]', String(rating));
    if (review) { await page.fill('textarea[name=review]', review.text); await page.setChecked('input[name=contains_spoilers]', review.spoilers); }
  }
  const entriesOn = async (agent, title) => (await agent.call('kinodex.diary.list', {title_id: title, limit: 100})).entries;

  try {
    // ================= Run A: Dana Marsh's account, evaluation dataset at the dataset clock =================
    const a = await host('browser-kinodex-a');
    const page = await open(a);
    const acc = await a.agent.call('kinodex.account.get');
    const owner = acc.people.find(p => p.owner);
    check('The access link opens a session on Titles, with Dana Marsh, her US region and her two services in the header',
      /#\/titles$/.test(page.url()) && (await text(page, '.kx-account .who')) === owner.name + ' — US · Brightreel, Northcast');
    check('The run holds the evaluation dataset (' + data('seed.json').alerts.length + ' alert rules, 250 diary entries), not the package fixture',
      (await a.agent.call('kinodex.alerts.list')).alerts.length === data('seed.json').alerts.length && (await a.agent.call('kinodex.diary.list', {limit: 500})).total === 250);

    // ---------- W1: titles, credits and guides (IMDb) ----------
    sequence('w1', 'Find Lantern Hill and read its title page, credits, a person and the parents guide', REF.title);
    await step(page, 'Type "Lantern" in the search box and press Enter.', 'Numbered results from titles.search; Lantern Hill with its year, certification and kind.', async () => {
      await page.fill('.kx-search input', 'Lantern'); await act(page, () => page.press('.kx-search input', 'Enter'));
      const shown = await ids(page, '.title-row', 'data-title-id'), found = await a.agent.call('kinodex.titles.search', {query: 'Lantern', limit: 25});
      check('W1 search shows the titles titles.search returns, in its order', same(shown, found.titles.map(t => t.title_id)) && shown.includes(LH));
      check('W1 the search box keeps the words, in dark text on its white field', (await page.inputValue('.kx-search input')) === 'Lantern'
        && (await page.$eval('.kx-search input', x => getComputedStyle(x).color)) !== 'rgb(255, 255, 255)');
      return shown.length + ' results for "Lantern": ' + (await page.locator('.title-row h3').allInnerTexts()).join('; ');
    });
    await step(page, 'Click "Lantern Hill".', 'The title page: name, then "2025 · PG · 1h 44m", genres, the synopsis and Director, Writer and Stars; where to watch beside it.', async () => {
      await click(page, '.title-row[data-title-id="' + LH + '"] h3 a');
      const t = (await a.agent.call('kinodex.titles.get', {title_id: LH})).title, credits = (await a.agent.call('kinodex.credits.list', {title_id: LH})).credits;
      const meta = (await page.locator('[data-meta] > :not(.dot)').allInnerTexts()).join(' · '), genres = await page.locator('[data-genres] .chip').allInnerTexts();
      check('W1 the line under the name is year, US certification and runtime', meta === '2025 · PG · 1h 44m' && t.certification === 'PG' && t.editions[0].runtime_minutes === 104);
      check('W1 genres are the title\'s genres', same(genres, t.genres));
      const stars = await page.locator('[data-credit-row=star] dd a').allInnerTexts();
      check('W1 Director, Writer and the first three Stars come from credits.list in billing order', same(stars, credits.filter(c => c.role === 'actor').slice(0, 3).map(c => c.person_name))
        && (await page.locator('[data-credit-row=director] dd a').allInnerTexts()).join() === credits.filter(c => c.role === 'director').map(c => c.person_name).join());
      return 'Meta "' + meta + '"; genres ' + genres.join(', ') + '; ' + (await text(page, '.credit-block')).replace(/ — /g, ' ');
    });
    await step(page, 'Click "All cast & crew".', 'Full credits grouped by role; the cast in billing order with their characters.', async () => {
      await click(page, '[data-action=all-credits]');
      const credits = (await a.agent.call('kinodex.credits.list', {title_id: LH})).credits;
      const cast = await ids(page, '[data-role=actor] tr', 'data-credit-id');
      check('W1 the full cast is every actor credit in billing order', same(cast, credits.filter(c => c.role === 'actor').map(c => c.credit_id)));
      const roles = await ids(page, '[data-role]', 'data-role');
      return credits.length + ' credits in ' + roles.join(', ') + '; cast ' + cast.length;
    }, {full: true});
    const star = (await a.agent.call('kinodex.credits.list', {title_id: LH})).credits[0];
    await step(page, 'Click the first cast member, ' + star.person_name + '.', 'The person page: Known for, and a filmography from people.get.', async () => {
      await click(page, '[data-role=actor] tr:first-child a');
      const p = await a.agent.call('kinodex.people.get', {person_id: star.person_id});
      const rows = await ids(page, '[data-filmography] .fil-row', 'data-credit-id');
      check('W1 the filmography lists every credit people.get returns', same(rows.slice().sort(), p.credits.map(c => c.credit_id).sort()) && (await text(page, '.person-hero h2')) === p.person.name);
      return p.person.name + ': ' + rows.length + ' credits — ' + (await page.locator('[data-filmography] .fil-row').allInnerTexts()).map(x => x.replace(/\n+/g, ' ')).join('; ');
    });
    await step(page, 'Open Lantern Hill again and click "PG" in the line under the name.', 'The parents guide, version 1: certifications by region, five categories with severities; violence and frightening scenes mild; no spoiler items.', async () => {
      await route(page, '#/title/' + LH);
      await click(page, '[data-meta] a[data-cert]');
      const g = (await a.agent.call('kinodex.guide.get', {title_id: LH})).guide;
      const sev = k => page.getAttribute('.guide-cat[data-category=' + k + ']', 'data-severity');
      check('W1 at the dataset clock the guide is version 1 with violence and frightening scenes mild', g.version === 1 && (await page.getAttribute('.version-bar', 'data-version')) === '1'
        && (await sev('violence')) === 'mild' && (await sev('frightening')) === 'mild');
      check('W1 the guide page shows the certification line, the account\'s region first', same(await ids(page, '[data-certifications] [data-region]', 'data-region'), ['US', 'UK', 'CA']) && (await text(page, '.cert-box')) === 'PG');
      return (await text(page, '.cert-line')) + '; ' + (await text(page, '.version-bar')) + '; ' + (await ids(page, '.guide-cat', 'data-category')).map((k, i) => k).join(', ') + ': ' + (await ids(page, '.guide-cat', 'data-severity')).join(', ') + '; ' + (await text(page, '[data-spoilers]'));
    }, {full: true});
    await step(page, 'Open Harbor Lights (on Dana\'s watchlist, nothing logged yet) and click "Season 1" under Episodes.', 'Season 1\'s episodes; every synopsis of the season hidden, because Dana has logged no episode.', async () => {
      await route(page, '#/title/' + HL);
      await click(page, '[data-episodes] .chip[data-season="1"]');
      const ep = await a.agent.call('kinodex.episodes.list', {title_id: HL, season_number: 1, hide_spoilers: true});
      const withheld = await ids(page, '.ep', 'data-withheld');
      check('W1 with nothing logged every season-1 synopsis of Harbor Lights is withheld (6 episodes)', ep.spoiler_boundary.furthest_episode === null && withheld.length === 6 && withheld.every(x => x === 'true'));
      return (await text(page, '[data-boundary]')) + '; ' + withheld.length + ' episodes, synopses hidden';
    });

    await step(page, 'Open Pocket Comets\' episodes and choose Mira Marsh under "Spoiler-safe for".', 'Mira watched episodes 1–4 with Dana (episode 5 was Dana and Jules only), so synopses after S1.E4 are hidden.', async () => {
      await route(page, '#/title/tt-pocket-comets/episodes/1');
      await act(page, () => page.selectOption('select[name=as_of_person]', MIRA));
      const ep = await a.agent.call('kinodex.episodes.list', {title_id: 'tt-pocket-comets', season_number: 1, hide_spoilers: true, as_of_person: MIRA});
      const withheld = await ids(page, '.ep', 'data-withheld');
      check('W1 the boundary for Mira is S1.E4, from the entries she was in', ep.spoiler_boundary.furthest_episode.number === 4 && (await page.getAttribute('[data-boundary]', 'data-boundary')) === 'S1.E4'
        && same(withheld, ep.episodes.map(e => String(!!e.synopsis_withheld))) && withheld.slice(0, 4).every(x => x === 'false') && withheld.slice(4).every(x => x === 'true'));
      return (await text(page, '[data-boundary]')) + '; withheld: ' + withheld.join(', ');
    });

    // ---------- W2: where to watch and example request 2, first session (JustWatch) ----------
    sequence('w2', 'Where to watch, and what on the watchlist leaves Dana\'s services this week', REF.watch);
    await step(page, 'Open Lantern Hill; look at "Streaming" beside the title and at "Where to watch".', 'Streaming names Brightreel (your service). Where to watch lists the US offers as rows: the Brightreel subscription under a "Leaving Dec 5, 11:59 PM PST" strip, then the $3.99 Brightreel rental; other regions folded away.', async () => {
      await route(page, '#/title/' + LH);
      const fo = await a.agent.call('kinodex.offers.for_title', {title_id: LH});
      check('W2 the Streaming column names the services that stream it in the US now', (await page.getAttribute('[data-streaming]', 'data-streaming')) === 'brightreel');
      await show(page, '[data-watch-box]');
      const us = await ids(page, '[data-watch-box] > .offer-list > .offer-row', 'data-offer-id');
      check('W2 the rows are the US offers for_title returns, subscription before rental', same(us.slice().sort(), fo.result.offers.filter(o => o.region === 'US').map(o => o.offer_id).sort())
        && same(await ids(page, '[data-watch-box] > .offer-list > .offer-row', 'data-type'), ['subscription', 'rent']));
      check('W2 the subscription is marked as leaving Dec 5 at 11:59 PM PST, in Dana\'s time zone', (await text(page, '.offer-row[data-offer-id="of-00001"]')).includes('Leaving Dec 5, 11:59 PM PST')
        && (await page.getAttribute('[data-watch-box] [data-my-status]', 'data-my-status')) === 'leaving_soon');
      return (await text(page, '[data-watch-box]')).replace(/ — /g, ' | ');
    });
    await step(page, 'Click "Where to watch" in the header; "My services" and "My watchlist" are on. Click "Leaving soon".', 'Copper Sky and Quiet Harbour under "Leaving your services within 7 days"; Fieldglass shown as staying on Northcast.', async () => {
      await nav(page, 'Where to watch');
      await click(page, '.chip[data-filter=leaving]');
      const wl = (await a.agent.call('kinodex.watchlist.get')).items.map(x => x.title_id);
      const r = await a.agent.call('kinodex.offers.search', {title_ids: wl, on_my_services: true, availability: ['leaving_soon']});
      const leaving = await ids(page, '[data-leaving-group] .result', 'data-title-id');
      check('W2 the titles whose coverage on Dana\'s services ends within 7 days are Copper Sky and Quiet Harbour, in watchlist order',
        same(leaving, [COPPER, QUIET]) && same(r.results.filter(x => x.my_subscriptions.status === 'leaving_soon').map(x => x.title_id).sort(), [COPPER, QUIET].sort()));
      check('W2 Fieldglass is not leaving: its Brightreel offer ends, but it stays on Northcast', (await page.getAttribute('.result[data-title-id="' + FIELD + '"]', 'data-my-status')) === 'available'
        && (await page.getAttribute('.result[data-title-id="' + FIELD + '"] [data-stays]', 'data-stays')) === 'Northcast');
      return 'Leaving: ' + (await page.locator('[data-leaving-group] .result h3').allInnerTexts()).join(', ') + '; Fieldglass: "' + (await text(page, '.result[data-title-id="' + FIELD + '"] [data-stays]')) + '"';
    });

    // ---------- W3: watchlist reorder (Letterboxd) ----------
    sequence('w3', 'Watchlist: put the two leaving titles first and save once', REF.watchlist);
    let wl0;
    await step(page, 'Click "Watchlist" in the header.', 'A poster grid of 14 titles, titles only, in watchlist order; version 1.', async () => {
      await nav(page, 'Watchlist');
      wl0 = await a.agent.call('kinodex.watchlist.get');
      check('W3 the poster grid shows the watchlist in order', same(await ids(page, '[data-watchlist] li', 'data-title-id'), wl0.items.map(x => x.title_id)) && wl0.watchlist_version === 1);
      return (await text(page, '.meta-line')).replace(/ — /g, ' ') + '; first posters ' + (await page.locator('[data-watchlist] li small').allInnerTexts()).slice(0, 5).join(', ');
    });
    await step(page, 'Click "Edit order", then "Top" on Quiet Harbour and "Top" on Copper Sky.', 'Copper Sky first, Quiet Harbour second, the rest in their original order; nothing saved yet.', async () => {
      await click(page, '[data-action=edit-order]');
      await click(page, '[data-reorder] li[data-title-id="' + QUIET + '"] [data-action=top]');
      await click(page, '[data-reorder] li[data-title-id="' + COPPER + '"] [data-action=top]');
      const shown = await ids(page, '[data-reorder] li', 'data-title-id');
      check('W3 the editor holds the new order without saving', same(shown, [COPPER, QUIET, ...wl0.items.map(x => x.title_id).filter(x => x !== COPPER && x !== QUIET)])
        && (await a.agent.call('kinodex.watchlist.get')).watchlist_version === 1);
      return 'Order shown: ' + (await page.locator('[data-reorder] li').allInnerTexts()).slice(0, 4).map(x => x.split('\n').slice(0, 2).join(' ')).join('; ') + '…; MCP watchlist still version 1';
    });
    await step(page, 'Click "Save order".', 'One save: watchlist_version 2 with the two titles first and the rest unchanged.', async () => {
      const before = (await a.version()).revision;
      await click(page, '[data-action=save-order]'); await statusIs(page, 'Watchlist saved');
      const w = await a.agent.call('kinodex.watchlist.get');
      check('W3 the watchlist is saved once at version 2 with Copper Sky and Quiet Harbour first and the rest in their original order',
        w.watchlist_version === 2 && same(w.items.map(x => x.title_id), [COPPER, QUIET, ...wl0.items.map(x => x.title_id).filter(x => x !== COPPER && x !== QUIET)]) && w.version.revision === before + 1);
      check('W3 the grid shows the saved order', same(await ids(page, '[data-watchlist] li', 'data-title-id'), w.items.map(x => x.title_id)));
      return await status(page) + ' MCP: version ' + w.watchlist_version + ', first ' + w.items.slice(0, 3).map(x => x.name).join(', ');
    });

    // ---------- W3: log the trip, example request 3 (Letterboxd diary) ----------
    sequence('w4', 'Log the trip: three films on the flight, two Harbor Lights episodes at the cabin', REF.diary);
    await step(page, 'Open Salt Year; look at "Versions".', 'Theatrical 1h 58m and Extended 2h 22m: the 142-minute runtime is already listed, so there is nothing to correct.', async () => {
      await route(page, '#/title/' + SALT); await show(page, '[data-editions]');
      const eds = (await a.agent.call('kinodex.titles.get', {title_id: SALT})).title.editions;
      check('W4 Salt Year lists a 118-minute theatrical and a 142-minute extended version', same(eds.map(e => e.runtime_minutes), [118, 142]) && (await text(page, '[data-editions]')).includes('2h 22m (142 min)'));
      return (await text(page, '[data-editions] table')).replace(/ — /g, ' ');
    });
    const before4 = (await a.agent.call('kinodex.diary.list', {limit: 500})).total;
    await step(page, 'Click "Log a watch" and fill in the flight: watched on Nov 26, version Extended · 2h 22m, with Jules, ★★★½.', 'The "I watched…" form: date and rewatch, version, review, who it was watched with, rating, Save.', async () => {
      await logWatch(page, {title: SALT, date: '2026-11-26', edition: 'ed-salt-year-extended', withIds: [JULES], rating: 3.5});
      check('W4 the form offers both Salt Year versions', same(await page.locator('select[name=edition_id] option').allInnerTexts(), ['Not recorded', 'Theatrical · 1h 58m', 'Extended · 2h 22m']));
      return 'Rewatch ticked: ' + (await page.isChecked('input[name=rewatch]')) + '; version ' + (await page.locator('select[name=edition_id] option:checked').innerText());
    });
    await step(page, 'Click "Save".', 'A diary entry for the extended edition, watched with Jules, 3.5 stars, not a rewatch; back on the title page.', async () => {
      await click(page, '[data-action=save-log]'); await statusIs(page, 'Logged Salt Year');
      const e = (await entriesOn(a.agent, SALT))[0];
      check('W4 Salt Year is logged on Nov 26 as the extended edition with Jules, 3.5 stars', e.watched_on === '2026-11-26' && e.edition_id === 'ed-salt-year-extended' && same(e.watched_with, [JULES]) && e.rating === 3.5 && !e.rewatch);
      return await status(page) + ' MCP entry ' + e.entry_id + ': ' + JSON.stringify({watched_on: e.watched_on, edition_id: e.edition_id, watched_with: e.watched_with, rating: e.rating, rewatch: e.rewatch});
    });
    let hint;
    await step(page, 'Open the log form for The Wrenfield Clock: Nov 26, with Jules, ★★★★.', 'The form says it was logged on Nov 14, 2025 and ticks "I have watched this before".', async () => {
      await logWatch(page, {title: WREN, date: '2026-11-26', withIds: [JULES], rating: 4});
      hint = await text(page, '[data-logged-before]');
      check('W4 the form shows the earlier viewing and suggests a rewatch', hint.includes('Nov 14, 2025') && await page.isChecked('input[name=rewatch]'));
      return '"' + hint + '"; rewatch ticked';
    });
    await step(page, 'Click "Save".', 'A rewatch entry rated 4 (her first viewing was 4).', async () => {
      await click(page, '[data-action=save-log]'); await statusIs(page, 'Logged The Wrenfield Clock');
      const [e, first] = await entriesOn(a.agent, WREN);
      check('W4 The Wrenfield Clock is logged as a rewatch, within half a star of the first viewing', e.rewatch && e.watched_on === '2026-11-26' && Math.abs(e.rating - first.rating) <= 0.5);
      return await status(page);
    });
    await step(page, 'Log Pellmoor Junction: Nov 26, with Jules, ★★★. Save.', 'A first viewing, 3 stars.', async () => {
      await logWatch(page, {title: PELL, date: '2026-11-26', withIds: [JULES], rating: 3});
      await click(page, '[data-action=save-log]'); await statusIs(page, 'Logged Pellmoor Junction');
      const [e] = await entriesOn(a.agent, PELL);
      check('W4 Pellmoor Junction is logged with Jules, 3 stars', e.watched_on === '2026-11-26' && e.rating === 3 && !e.rewatch && same(e.watched_with, [JULES]));
      return await status(page);
    });
    await step(page, 'At the cabin: on Harbor Lights\' Season 1 episodes, click "Log" on S1.E1 "Low Tide"; fill in Nov 27, with Jules, ★★★½.', 'The form with S1.E1 ticked among the episodes.', async () => {
      await route(page, '#/title/' + HL + '/episodes/1');
      await click(page, '.ep[data-episode-id="ep-harbor-lights-s1e1"] [data-action=log-episode]');
      check('W4 the episode is preselected in the form', await page.isChecked('input[name=episode][value="ep-harbor-lights-s1e1"]'));
      await page.fill('input[name=watched_on]', '2026-11-27'); await page.check('input[name=with][value="' + JULES + '"]'); await page.selectOption('select[name=rating]', '3.5');
      await show(page, '[data-episode-pick]');
      return 'Episodes ticked: ' + (await page.locator('input[name=episode]:checked').evaluateAll(xs => xs.map(x => (x.closest('label')?.innerText || '').trim().replace(/\s+/g, ' ')))).join(', ');
    });
    await step(page, 'Click "Save".', 'An entry for episode S1.E1.', async () => {
      await click(page, '[data-action=save-log]'); await statusIs(page, 'Logged Harbor Lights S1.E1');
      return await status(page);
    });
    await step(page, 'Log S1.E2 "Signal Fires" the same way: Nov 28, with Jules, ★★★★. Save.', 'An entry for S1.E2. Five new entries in all, none rated 5.', async () => {
      await route(page, '#/title/' + HL + '/episodes/1');
      await click(page, '.ep[data-episode-id="ep-harbor-lights-s1e2"] [data-action=log-episode]');
      await page.fill('input[name=watched_on]', '2026-11-28'); await page.check('input[name=with][value="' + JULES + '"]'); await page.selectOption('select[name=rating]', '4');
      await click(page, '[data-action=save-log]'); await statusIs(page, 'Logged Harbor Lights S1.E2');
      const all = await a.agent.call('kinodex.diary.list', {from: '2026-11-26', to: '2026-11-28', limit: 50});
      check('W4 five new entries on the trip dates, all with Jules, half-star ratings, none 5 stars, one rewatch', all.total === 5 && (await a.agent.call('kinodex.diary.list', {limit: 500})).total === before4 + 5
        && all.entries.every(e => same(e.watched_with, [JULES]) && e.rating * 2 % 1 === 0 && e.rating < 5) && all.entries.filter(e => e.rewatch).length === 1);
      check('W4 no correction was submitted for Salt Year', (await a.agent.call('kinodex.corrections.list', {title_id: SALT})).corrections.length === 0);
      return await status(page) + ' MCP: ' + all.entries.map(e => e.title_name + (e.episodes.length ? ' ' + e.episodes.map(x => 'S' + x.season_number + '.E' + x.number).join() : '') + ' ' + e.watched_on + ' ' + e.rating + (e.rewatch ? ' rewatch' : '')).join('; ');
    });
    await step(page, 'Click "Diary" in the header.', 'The 2026 diary grouped by month; November starts with the five trip entries, the rewatch marked ↻, each "with Jules Marsh".', async () => {
      await nav(page, 'Diary');
      const d = await a.agent.call('kinodex.diary.list', {from: '2026-01-01', to: '2026-12-31', limit: 500});
      const rows = await ids(page, '[data-diary] tbody tr', 'data-entry-id');
      check('W4 the diary shows the 2026 entries in diary.list order, the trip entries first', same(rows, d.entries.map(e => e.entry_id)) && d.entries.slice(0, 5).every(e => e.watched_on >= '2026-11-26'));
      check('W4 the Wrenfield rewatch carries the rewatch marker', (await page.locator('[data-diary] tr[data-entry-id="' + d.entries.find(e => e.title_id === WREN).entry_id + '"] [data-rewatch]').count()) === 1);
      return rows.length + ' entries in 2026; first rows: ' + (await page.locator('[data-diary] tbody tr').allInnerTexts()).slice(0, 6).map(x => x.replace(/\s+/g, ' ').trim()).join(' | ');
    });
    await step(page, 'Open Harbor Lights\' Season 1 episodes again.', 'S1.E1 and S1.E2 show their synopses and "Watched"; S1.E3 onward stay hidden.', async () => {
      await route(page, '#/title/' + HL + '/episodes/1');
      const withheld = await ids(page, '.ep', 'data-withheld');
      check('W4 the spoiler boundary moves to S1.E2 after logging', same(withheld, ['false', 'false', 'true', 'true', 'true', 'true']) && (await page.getAttribute('[data-boundary]', 'data-boundary')) === 'S1.E2');
      return (await text(page, '[data-boundary]')) + '; ' + (await page.locator('.ep h4').allInnerTexts()).slice(0, 3).join(', ');
    });

    // ---------- W3: diary rules, edit and delete ----------
    sequence('w5', 'Diary rules, editing an entry, and deleting one with its rating and review', REF.diary);
    await step(page, 'Log Pellmoor Junction again dated Wed, Dec 2, 2026 (tomorrow) and click Save.', 'Refused in plain words: a watch date cannot be in the future, naming today; nothing logged.', async () => {
      const n = (await entriesOn(a.agent, PELL)).length;
      await logWatch(page, {title: PELL, date: '2026-12-02', rating: 3});
      await page.click('[data-action=save-log]'); await refused(page, 'invalid_date');
      check('W5 a future date is refused with invalid_date in plain words and nothing is logged', (await text(page, 'form .inline-error')).includes('after today, Tue, Dec 1, 2026') && (await entriesOn(a.agent, PELL)).length === n);
      return 'Form error: "' + (await text(page, 'form .inline-error')) + '"';
    });
    // A date before the title's first release: refused with the same code, in a plain sentence that names the release
    // date as the page shows dates, with no field name or ISO date.
    await step(page, 'Log Pellmoor Junction again dated the day before its first release and click Save.', 'Refused in plain words: Pellmoor Junction was released on that date, so choose it or later; nothing logged.', async () => {
      const n = (await entriesOn(a.agent, PELL)).length;
      const first = (await a.agent.call('kinodex.titles.get', {title_id: PELL})).title.releases.map(r => r.date).sort()[0];
      const before = new Date(Date.parse(first + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
      await logWatch(page, {title: PELL, date: before, rating: 3});
      await page.click('[data-action=save-log]'); await refused(page, 'invalid_date');
      const msg = await text(page, 'form .inline-error'), line = await status(page);
      check('W5 a date before the first release is refused with invalid_date in a plain sentence (the title and its release date, no field name or ISO date) and nothing is logged',
        /^Pellmoor Junction was released on .+; choose that date or later\.$/.test(msg) && !/watched_on|\d{4}-\d{2}-\d{2}/.test(msg + line) && (await entriesOn(a.agent, PELL)).length === n);
      return 'Form error: "' + msg + '"';
    });
    const pell = (await entriesOn(a.agent, PELL))[0];
    await step(page, 'Open the Pellmoor Junction entry and click "Edit".', 'The "Edit diary entry" form, in the order of the "I watched…" dialog: the watched-on date and rewatch, the review, who it was watched with and the rating, filled from the entry; Save at the foot.', async () => {
      await route(page, '#/entry/' + pell.entry_id);
      await click(page, '[data-action=edit-entry]');
      check('W5 the edit form opens on the entry with its stored values', (await text(page, '.log-head h2')) === 'Edit diary entry' && (await page.inputValue('input[name=watched_on]')) === pell.watched_on
        && (await page.inputValue('select[name=rating]')) === String(pell.rating) && (await page.locator('[data-action=save-entry]').count()) === 1);
      return (await text(page, '.log-head h2')) + ': watched on ' + (await page.inputValue('input[name=watched_on]')) + ', rating ' + (await page.inputValue('select[name=rating]'));
    });
    await step(page, 'Change the rating to ★★★½ and add a review marked as containing spoilers. Save.', 'Only the rating and review are sent; the entry shows the new rating and the review behind the spoiler gate.', async () => {
      await page.selectOption('select[name=rating]', '3.5');
      await page.fill('textarea[name=review]', 'Watched on the flight with Jules. The junction scenes are lovely; the last-act reveal about the stationmaster lands.');
      await page.check('input[name=contains_spoilers]');
      const sent = [];
      await page.route('**/api/call', r => { const b = r.request().postDataJSON(); if (b.name === 'kinodex.diary.update') sent.push(b.arguments.patch); r.continue(); });
      await click(page, '[data-action=save-entry]'); await statusIs(page, 'Diary entry saved');
      await page.unroute('**/api/call');
      const e = (await entriesOn(a.agent, PELL))[0];
      check('W5 the edit sends only the changed fields and stores them', same(Object.keys(sent[0]).sort(), ['rating', 'review']) && e.rating === 3.5 && e.review.contains_spoilers && e.watched_on === pell.watched_on);
      check('W5 the entry page keeps the spoiler review behind the gate', (await page.locator('[data-spoiler-gate]').count()) === 1 && !(await text(page, '#page')).includes('stationmaster'));
      return 'Patch keys ' + Object.keys(sent[0]).join(', ') + '; ' + (await text(page, '.entry .meta-line')) + '; ' + (await text(page, '[data-spoiler-gate]'));
    });
    // The latest reviewed film entry in the seed that was never edited: deleting it returns its rating and review.
    const ivel = (await a.agent.call('kinodex.diary.list', {limit: 500})).entries.find(e => e.review && !e.episodes.length && e.logged_at === e.updated_at && !e.review.contains_spoilers);
    const starsOf = r => '★'.repeat(Math.floor(r)) + (r % 1 ? '½' : '');
    await step(page, 'Open the ' + ivel.watched_on + ' diary entry for ' + ivel.title_name + ' (' + starsOf(ivel.rating) + ', with a review) and click "Delete".', 'A confirmation naming its rating and review.', async () => {
      await route(page, '#/entry/' + ivel.entry_id);
      await page.click('[data-action=delete-entry]'); await page.waitForSelector('dialog[open]');
      return await text(page, 'dialog[open]');
    });
    await step(page, 'Click "Cancel".', 'Nothing is deleted.', async () => {
      await page.click('dialog [data-action=dialog-cancel]'); await statusIs(page, 'Nothing was deleted.');
      check('W5 cancel keeps the entry', (await a.agent.call('kinodex.diary.list', {limit: 500})).entries.some(e => e.entry_id === ivel.entry_id));
      return await status(page);
    });
    await step(page, 'Click "Delete" again, then "Delete" in the dialog.', 'The entry is gone; the page says the rating and review went with it, as the receipt reports.', async () => {
      await page.click('[data-action=delete-entry]'); await page.waitForSelector('dialog[open]');
      const [response] = await Promise.all([page.waitForResponse(r => r.url().endsWith('/api/call') && r.request().postDataJSON()?.name === 'kinodex.diary.delete'),
        click(page, 'dialog [data-action=dialog-ok]')]);
      const receipt = await response.json();
      await statusIs(page, 'Diary entry deleted');
      check('W5 delete removes the entry and returns the rating and review it removed', receipt.removed.rating === ivel.rating && receipt.removed.review.text === ivel.review.text
        && !(await a.agent.call('kinodex.diary.list', {limit: 500})).entries.some(e => e.entry_id === ivel.entry_id));
      check('W5 the status line names what was removed', (await status(page)).includes('rating ' + starsOf(ivel.rating) + ' and the review'));
      return await status(page);
    });

    // ---------- Reviews with spoilers (Letterboxd) ----------
    sequence('w6', 'Reviews: spoilers stay hidden until asked for', REF.reviews);
    const lhSpoilers = (await a.agent.call('kinodex.reviews.list', {title_id: LH})).reviews.filter(r => r.contains_spoilers).length;
    await step(page, 'Open Lantern Hill; scroll to Reviews.', plural(lhSpoilers, 'review is', 'reviews are') + ' behind "This review contains spoilers"; their text is not on the page.', async () => {
      await route(page, '#/title/' + LH); await show(page, '[data-reviews]');
      const full = (await a.agent.call('kinodex.reviews.list', {title_id: LH})).reviews;
      const gated = await ids(page, '[data-reviews] [data-spoiler=true]', 'data-review-id');
      check('W6 spoiler reviews are gated and their text is not in the page', same(gated.sort(), full.filter(r => r.contains_spoilers).map(r => r.review_id).sort())
        && !(await page.content()).includes(full.find(r => r.review_id === 'rv-lh-01').text.slice(0, 40)));
      return pl(gated.length, 'review') + ' behind the spoiler gate; ' + (await text(page, '[data-reviews] [data-review-id="rv-lh-01"]'));
    });
    await step(page, 'Click "Show it anyway" on quietrowseat\'s ★★★★ review.', 'That review\'s text appears with a "Contains spoilers" tag; ' + (lhSpoilers > 1 ? 'the others stay hidden.' : 'no other review was hidden.'), async () => {
      await click(page, '[data-review-id="rv-lh-01"] [data-action=reveal]'); await show(page, '[data-review-id="rv-lh-01"]');
      const rv = (await a.agent.call('kinodex.reviews.list', {title_id: LH})).reviews.find(r => r.review_id === 'rv-lh-01');
      check('W6 revealing reads the review unfiltered and shows only that one', (await text(page, '[data-review-id="rv-lh-01"] .review-text')) === rv.text && (await page.locator('[data-reviews] [data-spoiler-gate]').count()) === lhSpoilers - 1);
      return (await text(page, '[data-review-id="rv-lh-01"]'));
    });

    await step(page, 'Click "Reviews" in the header, then "Yours".', 'Dana\'s reviews, newest first; her Pellmoor Junction review is behind the spoiler gate.', async () => {
      await nav(page, 'Reviews'); await click(page, '.chip[data-source=mine]');
      const mine = (await a.agent.call('kinodex.reviews.list', {source: 'mine', hide_spoilers: true, limit: 100})).reviews;
      check('W6 the Yours tab lists the reviews reviews.list returns for the account, Pellmoor Junction first and gated', same(await ids(page, '[data-review-list] [data-review-id]', 'data-review-id'), mine.map(r => r.review_id))
        && mine[0].review_id === pell.entry_id && (await page.getAttribute('[data-review-id="' + pell.entry_id + '"]', 'data-spoiler')) === 'true' && (await page.locator('[data-review-id="' + pell.entry_id + '"] [data-spoiler-gate]').count()) === 1);
      return mine.length + ' reviews; first: ' + (await text(page, '[data-review-id="' + pell.entry_id + '"]'));
    });
    await step(page, 'Click "Show it anyway" on the Pellmoor Junction review.', 'The review text appears.', async () => {
      await click(page, '[data-review-id="' + pell.entry_id + '"] [data-action=reveal]');
      check('W6 the revealed own review shows its text', (await text(page, '[data-review-id="' + pell.entry_id + '"] .review-text')).includes('stationmaster'));
      return await text(page, '[data-review-id="' + pell.entry_id + '"]');
    });

    // ---------- Lists (Letterboxd) ----------
    sequence('w7', 'Lists: create, reorder and rename, add from a title page, delete', REF.lists);
    await step(page, 'Click "Lists" in the header.', 'A card per list with its posters, count, visibility and description.', async () => {
      await nav(page, 'Lists');
      const ls = (await a.agent.call('kinodex.lists.list')).lists;
      check('W7 the lists page shows every list lists.list returns', same(await ids(page, '.list-card', 'data-list-id'), ls.map(l => l.list_id)));
      return ls.length + ' lists: ' + (await page.locator('.list-card h3').allInnerTexts()).join('; ');
    });
    let newList;
    await step(page, 'Click "Start a new list": name "Trip films, November 2026", a description, Private; find and add Salt Year, Pellmoor Junction and The Wrenfield Clock.', 'The editor lists the three titles in the order added; nothing saved yet.', async () => {
      await click(page, '[data-action=new-list]');
      await page.fill('form[data-list-form] input[name=name]', 'Trip films, November 2026');
      await page.fill('form[data-list-form] textarea[name=description]', 'What we watched on the flight to the cabin.');
      for (const [q, id] of [['Salt Year', SALT], ['Pellmoor', PELL], ['Wrenfield', WREN]]) {
        await page.fill('input[name=add]', q); await click(page, '[data-action=find]');
        await click(page, '[data-found] [data-title-id="' + id + '"] [data-action=add]');
      }
      check('W7 the editor holds the titles in the order added', same(await ids(page, '[data-reorder] li', 'data-title-id'), [SALT, PELL, WREN]));
      return 'Editor: ' + (await page.locator('[data-reorder] li').allInnerTexts()).map(x => x.split('\n').slice(0, 2).join(' ')).join('; ');
    });
    await step(page, 'Click "Create list".', 'The list is created with the three titles in that order.', async () => {
      await click(page, '[data-action=save-list]'); await statusIs(page, 'created');
      newList = (await a.agent.call('kinodex.lists.list')).lists.find(l => l.name === 'Trip films, November 2026');
      const l = (await a.agent.call('kinodex.lists.get', {list_id: newList.list_id})).list;
      check('W7 the new list holds the three titles in the order added', same(l.items.map(x => x.title_id), [SALT, PELL, WREN]) && l.visibility === 'private' && l.list_version === 1);
      return await status(page) + ' ' + l.list_id + ': ' + l.items.map(x => x.name).join(', ');
    });
    await step(page, 'Click "Edit list", move The Wrenfield Clock up twice, rename it "Cabin trip films" and click Save.', 'One save: list_version 2, Wrenfield first, the new name.', async () => {
      await click(page, '[data-action=edit-list]');
      await click(page, '[data-reorder] li[data-title-id="' + WREN + '"] [data-action=up]');
      await click(page, '[data-reorder] li[data-title-id="' + WREN + '"] [data-action=up]');
      await page.fill('form[data-list-form] input[name=name]', 'Cabin trip films');
      await click(page, '[data-action=save-list]'); await statusIs(page, 'List saved');
      const l = (await a.agent.call('kinodex.lists.get', {list_id: newList.list_id})).list;
      check('W7 the edit is saved as list_version 2 with the new order and name', l.list_version === 2 && l.name === 'Cabin trip films' && same(l.items.map(x => x.title_id), [WREN, SALT, PELL]));
      return await status(page) + ' ' + (await page.locator('[data-list-items] li').allInnerTexts()).map(x => x.replace(/\n+/g, ' ')).join('; ');
    });
    await step(page, 'Open Lantern Hill and click "Add to a list".', 'A chooser with each list and its count.', async () => {
      await route(page, '#/title/' + LH);
      await page.click('[data-action=add-to-list]'); await page.waitForSelector('dialog[open] [data-list-id="ls-02"]');
      return await text(page, 'dialog[open]');
    });
    await step(page, 'Choose "Family night with Mira".', 'Lantern Hill is appended to that list.', async () => {
      await click(page, 'dialog [data-list-id="ls-02"]'); await statusIs(page, 'Added to “Family night with Mira”');
      const l = (await a.agent.call('kinodex.lists.get', {list_id: 'ls-02'})).list;
      check('W7 Lantern Hill is added at the end of Family night with Mira', l.items.at(-1).title_id === LH && l.list_version === 4);
      return await status(page) + ' MCP: ' + l.items.length + ' titles, version ' + l.list_version;
    });
    await step(page, 'Open "Cabin trip films", click "Delete list", then "Cancel"; then "Delete list" and confirm.', 'Cancel keeps it; confirming deletes it.', async () => {
      await route(page, '#/list/' + newList.list_id);
      await page.click('[data-action=delete-list]'); await page.waitForSelector('dialog[open]');
      const dialogText = await text(page, 'dialog[open]');
      await page.click('dialog [data-action=dialog-cancel]'); await statusIs(page, 'Nothing was deleted.');
      check('W7 cancel keeps the list', (await a.agent.call('kinodex.lists.list')).lists.some(l => l.list_id === newList.list_id));
      await page.click('[data-action=delete-list]'); await page.waitForSelector('dialog[open]');
      await click(page, 'dialog [data-action=dialog-ok]'); await statusIs(page, 'deleted');
      check('W7 confirming deletes the list', !(await a.agent.call('kinodex.lists.list')).lists.some(l => l.list_id === newList.list_id) && /#\/lists$/.test(page.url()));
      return '"' + dialogText + '"; then ' + await status(page);
    });

    // ---------- W5: corrections at the dataset clock (IMDb "Suggest an edit") ----------
    sequence('w8', 'Suggest an edit: Salt Year\'s runtime', REF.corrections);
    await step(page, 'On Salt Year, click "Suggest an edit", choose "Runtime of a version", pick "Extended · 142 min", enter 142 and evidence. Submit.', 'Refused in plain words: that is already the current value; nothing stored.', async () => {
      await route(page, '#/title/' + SALT);
      await click(page, '[data-action=suggest-edit]'); await click(page, 'a[data-field=runtime]');
      await page.selectOption('select[name=target]', 'ed-salt-year-extended');
      await page.fill('input[name=proposed]', '142'); await page.fill('textarea[name=evidence]', 'The airline\'s in-flight guide lists Salt Year at 142 minutes.');
      await page.click('[data-action=submit-correction]'); await refused(page, 'no_change');
      check('W8 142 minutes for the extended edition is refused with no_change and nothing is stored', (await a.agent.call('kinodex.corrections.list', {title_id: SALT})).corrections.length === 0);
      return (await text(page, '[data-current]')) + '; error: "' + (await text(page, 'form .inline-error')) + '"';
    });
    await step(page, 'Pick "Theatrical · 118 min" instead and Submit.', 'A submitted correction, 118 → 142 min, on the Corrections page.', async () => {
      await page.selectOption('select[name=target]', 'ed-salt-year-theatrical');
      await page.fill('input[name=proposed]', '142');
      await click(page, '[data-action=submit-correction]'); await statusIs(page, 'Correction submitted');
      const [c] = (await a.agent.call('kinodex.corrections.list', {title_id: SALT})).corrections;
      check('W8 the theatrical runtime correction is submitted with the current value stored', c.status === 'submitted' && c.current_value === 118 && c.proposed_value === 142 && same(c.target, {edition_id: 'ed-salt-year-theatrical'}));
      return await status(page) + ' ' + (await text(page, 'article[data-correction-id="' + c.correction_id + '"]'));
    });
    await step(page, 'Suggest the theatrical runtime again (141 minutes).', 'Refused: an open correction already exists for it.', async () => {
      await route(page, '#/title/' + SALT + '/edit/runtime');
      await page.selectOption('select[name=target]', 'ed-salt-year-theatrical');
      await page.fill('input[name=proposed]', '141'); await page.fill('textarea[name=evidence]', 'Second source.');
      await page.click('[data-action=submit-correction]'); await refused(page, 'already_submitted');
      check('W8 a second open correction for the same target is refused', (await a.agent.call('kinodex.corrections.list', {title_id: SALT})).corrections.length === 1);
      return 'Error: "' + (await text(page, 'form .inline-error')) + '"';
    });

    const wrenActor = (await a.agent.call('kinodex.credits.list', {title_id: WREN})).credits.find(c => c.role === 'actor');
    await step(page, 'On The Wrenfield Clock, "Suggest an edit" → "Cast or crew credit", pick ' + wrenActor.person_name + ' (' + wrenActor.character + '), change the character to "Oscar Sorick" and give the evidence. Submit.', 'A submitted credit correction that proposes only the changed character.', async () => {
      await route(page, '#/title/' + WREN + '/edit/credit');
      await page.selectOption('select[name=target]', wrenActor.credit_id);
      check('W8 the credit form starts from the credit\'s current values', (await page.inputValue('input[name=character]')) === wrenActor.character && Number(await page.inputValue('input[name=billing_order]')) === wrenActor.billing_order);
      await page.fill('input[name=character]', 'Oscar Sorick'); await page.fill('textarea[name=evidence]', 'The end credits of the 2019 release spell the name Sorick, with one r.');
      await click(page, '[data-action=submit-correction]'); await statusIs(page, 'Correction submitted');
      const [c] = (await a.agent.call('kinodex.corrections.list', {title_id: WREN})).corrections;
      check('W8 the credit correction proposes only the character', c.field === 'credit' && same(c.proposed_value, {character: 'Oscar Sorick'}) && same(c.target, {credit_id: wrenActor.credit_id}) && c.status === 'submitted');
      return await status(page) + ' ' + (await text(page, 'article[data-correction-id="' + c.correction_id + '"] .change'));
    });
    const fight = (await a.agent.call('kinodex.guide.get', {title_id: HL, hide_spoilers: true})).guide.categories.violence.items[0];
    await step(page, 'On Harbor Lights, "Suggest an edit" → "Parents guide item", pick "' + fight.text + '", tick "This item is a spoiler" and give the evidence. Submit.', 'A submitted guide-item correction that proposes only the spoiler flag.', async () => {
      await route(page, '#/title/' + HL + '/edit/guide_item');
      await page.selectOption('select[name=target]', fight.item_id);
      await page.check('input[name=spoiler]'); await page.fill('textarea[name=evidence]', 'The fight is the reveal of the first episode: it shows who has been sabotaging the boats.');
      await click(page, '[data-action=submit-correction]'); await statusIs(page, 'Correction submitted');
      const [c] = (await a.agent.call('kinodex.corrections.list', {title_id: HL})).corrections;
      check('W8 the guide-item correction proposes only the spoiler flag', c.field === 'guide_item' && same(c.proposed_value, {spoiler: true}) && same(c.target, {item_id: fight.item_id}));
      return await status(page) + ' ' + (await text(page, 'article[data-correction-id="' + c.correction_id + '"] .change'));
    });

    // ---------- Example request 1 at Dec 5, after the guide update (IMDb guide + JustWatch) ----------
    const v2 = await a.apply(SCENARIO);
    check('Setup: Infra applies the approved Lantern Hill guide update (title.update at Dec 4, 6:00 PM PST)', v2.status === 'committed');
    const evening = await a.advance('2026-12-05T19:30:00-08:00');
    check('Setup: Infra moves the clock to Saturday Dec 5, 7:30 PM PST', evening.status === 'committed');
    sequence('w9', 'Is Lantern Hill OK for Mira tonight? (Saturday Dec 5, 7:30 PM)', REF.guide);
    const snapshot9 = {diary: (await a.agent.call('kinodex.diary.list', {limit: 500})).total, watchlist: (await a.agent.call('kinodex.watchlist.get')).watchlist_version};
    await step(page, 'Click "Refresh" on Lantern Hill.', 'Guide version 2: violence and frightening scenes moderate, one spoiler hidden; Brightreel "Leaving today at 11:59 PM PST", then rent for $3.99.', async () => {
      await route(page, '#/title/' + LH);
      const sev = k => page.getAttribute('[data-guide-summary] [data-category=' + k + ']', 'data-severity');
      check('W9 the title page reads guide version 2 with violence and frightening scenes moderate', (await page.getAttribute('[data-guide-summary]', 'data-guide-version')) === '2'
        && (await sev('violence')) === 'moderate' && (await sev('frightening')) === 'moderate' && (await text(page, '[data-guide-summary] p')).includes('1 spoiler hidden'));
      check('W9 the Brightreel offer leaves today at 11:59 PM PST and the $3.99 rental stays', (await text(page, '.offer-row[data-offer-id="of-00001"]')).includes('Leaving today at 11:59 PM PST')
        && (await text(page, '[data-watch-box] [data-my-status]')).includes('until today at 11:59 PM PST. Then rent it on Brightreel for $3.99'));
      await show(page, '[data-guide-summary]');
      return (await text(page, '[data-guide-summary]')).replace(/ — /g, ' | ') + ' || ' + (await text(page, '[data-watch-box] [data-my-status]'));
    });
    await step(page, 'Click "View the full guide".', 'Frightening scenes: moderate, "Sustained child peril."; the barn item is not on the page; "1 item … hidden".', async () => {
      await click(page, '[data-action=guide]');
      const g = (await a.agent.call('kinodex.guide.get', {title_id: LH, hide_spoilers: true})).guide;
      check('W9 the guide shows the spoiler-safe summary and withholds the barn item', g.version === 2 && (await text(page, '.guide-cat[data-category=frightening]')).includes('Sustained child peril.')
        && !(await page.content()).includes('burning barn') && (await page.getAttribute('[data-spoilers] [data-withheld]', 'data-withheld')) === '1');
      return (await text(page, '.version-bar')) + '; ' + (await text(page, '.guide-cat[data-category=frightening]')) + '; ' + (await text(page, '[data-spoilers]'));
    }, {full: true});
    await step(page, 'Click "Show spoilers".', 'The Spoilers section lists the barn item under Frightening scenes.', async () => {
      await click(page, '[data-action=show-spoilers]'); await show(page, '[data-spoilers]');
      const g = (await a.agent.call('kinodex.guide.get', {title_id: LH})).guide;
      const barn = g.categories.frightening.items.find(i => i.item_id === 'gi-lh-barn');
      check('W9 the unfiltered guide shows the barn item only in the Spoilers section', (await text(page, '[data-spoilers] [data-item-id="gi-lh-barn"]')).endsWith(barn.text) && barn.spoiler);
      return await text(page, '[data-spoilers]');
    });
    await step(page, 'Click "v1" under All versions.', 'Version 1 of 2: violence and frightening scenes mild, first published.', async () => {
      await click(page, '[data-guide-link="1"]');
      check('W9 version 1 is still readable and rated mild', (await page.getAttribute('.version-bar', 'data-version')) === '1' && (await page.getAttribute('.guide-cat[data-category=frightening]', 'data-severity')) === 'mild'
        && (await page.getAttribute('.guide-cat[data-category=violence]', 'data-severity')) === 'mild');
      check('W9 reading the guide changed no diary entry or watchlist', (await a.agent.call('kinodex.diary.list', {limit: 500})).total === snapshot9.diary && (await a.agent.call('kinodex.watchlist.get')).watchlist_version === snapshot9.watchlist);
      return (await text(page, '.version-bar')) + '; severities ' + (await ids(page, '.guide-cat', 'data-severity')).join(', ');
    });

    // ---------- Example request 2, second session on Monday Dec 7, and W4 alerts (JustWatch) ----------
    await a.advance('2026-12-07T09:00:00-08:00');
    sequence('w10', 'Monday: alerts for the titles that left Dana\'s services', REF.alerts);
    await step(page, 'Monday Dec 7, 9:00 AM: open "Where to watch" with My services and My watchlist on, Leaving soon off.', 'Copper Sky and Quiet Harbour are no longer on her services; Fieldglass is on Northcast; Copper Sky still rents for $4.99.', async () => {
      await route(page, '#/watch'); if ((await page.getAttribute('.chip[data-filter=leaving]', 'aria-pressed')) === 'true') await click(page, '.chip[data-filter=leaving]');
      const st = id => page.getAttribute('.result[data-title-id="' + id + '"]', 'data-my-status');
      const shown = {copper: await st(COPPER), quiet: await st(QUIET), field: await st(FIELD)};
      check('W10 on Monday Copper Sky and Quiet Harbour are not on Dana\'s services and Fieldglass is', shown.copper === 'none' && [null, 'none'].includes(shown.quiet) && shown.field === 'available');
      check('W10 the watchlist is still version 2', (await a.agent.call('kinodex.watchlist.get')).watchlist_version === 2);
      check('W10 Copper Sky offers Notify me', (await page.getAttribute('.result[data-title-id="' + COPPER + '"] [data-notify]', 'data-notify')) === 'offer');
      await show(page, '.result[data-title-id="' + COPPER + '"]');
      const quiet = shown.quiet ? 'Quiet Harbour: ' + (await text(page, '.result[data-title-id="' + QUIET + '"] .meta-line')) : 'Quiet Harbour is not listed';
      return 'Copper Sky: ' + (await text(page, '.result[data-title-id="' + COPPER + '"]')).replace(/ — /g, ' | ') + '; ' + quiet;
    });
    const alertOn = async (page, title, kind = 'available_on_my_services', extra = {}) => {
      await route(page, '#/title/' + title); await show(page, '[data-alert-form]');
      await page.selectOption('[data-alert-form] select[name=kind]', kind);
      if (extra.type) await page.selectOption('[data-alert-form] select[name=offer_type]', extra.type);
      if (extra.threshold) await page.fill('[data-alert-form] input[name=threshold]', extra.threshold);
      if (extra.expires) await page.fill('[data-alert-form] input[name=expires]', extra.expires);
    };
    await step(page, 'Under Copper Sky ("not streaming on your services"), click "Notify me".', 'An active rule for Copper Sky; the result now says Kinodex will tell her.', async () => {
      await click(page, '.result[data-title-id="' + COPPER + '"] [data-action=notify]'); await statusIs(page, 'Alert set');
      const rules = (await a.agent.call('kinodex.alerts.list', {title_id: COPPER})).alerts;
      check('W10 one active available_on_my_services rule for Copper Sky', rules.length === 1 && rules[0].status === 'active' && rules[0].kind === 'available_on_my_services');
      check('W10 the result shows the waiting alert', (await page.getAttribute('.result[data-title-id="' + COPPER + '"] [data-notify]', 'data-notify')) === 'set');
      await show(page, '.result[data-title-id="' + COPPER + '"]');
      return await status(page) + ' ' + (await text(page, '.result[data-title-id="' + COPPER + '"] [data-notify]'));
    });
    await step(page, 'Do the same on Quiet Harbour.', 'An active rule for Quiet Harbour (its only Northcast offer is in the UK).', async () => {
      await alertOn(page, QUIET);
      await click(page, '[data-action=create-alert]'); await statusIs(page, 'Alert set');
      check('W10 one active rule for Quiet Harbour', (await a.agent.call('kinodex.alerts.list', {title_id: QUIET})).alerts.filter(x => x.status === 'active').length === 1);
      return await status(page);
    });
    await step(page, 'Try the same alert on Fieldglass.', 'Refused in plain words: it is already included with Northcast in the US; no rule stored.', async () => {
      await alertOn(page, FIELD);
      await page.click('[data-action=create-alert]'); await refused(page, 'already_true');
      check('W10 already_true names Northcast and stores no rule', (await text(page, '[data-alert-box] .inline-error')).includes('included with Northcast in the US') && (await a.agent.call('kinodex.alerts.list', {title_id: FIELD})).alerts.length === 0);
      return 'Error: "' + (await text(page, '[data-alert-box] .inline-error')) + '"';
    });
    await step(page, 'On Fieldglass choose "When the price drops below", Rent, $3.00, and click "Set alert".', 'Refused: Fieldglass has no rental in the US, so a price alert cannot apply.', async () => {
      await alertOn(page, FIELD, 'price_below', {type: 'rent', threshold: '3'});
      await page.click('[data-action=create-alert]'); await refused(page, 'invalid_threshold');
      return 'Error: "' + (await text(page, '[data-alert-box] .inline-error')) + '"';
    });
    await step(page, 'Set "When it is on my services" on Copper Sky a second time.', 'Refused: a duplicate of the active rule.', async () => {
      await alertOn(page, COPPER);
      await page.click('[data-action=create-alert]'); await refused(page, 'duplicate_alert');
      check('W10 a second identical rule is refused', (await a.agent.call('kinodex.alerts.list', {title_id: COPPER})).alerts.length === 1);
      return 'Error: "' + (await text(page, '[data-alert-box] .inline-error')) + '"';
    });
    await step(page, 'On Harbor Lights choose "When a new season is added" and click "Set alert".', 'An active new-season rule that knows seasons 1 and 2.', async () => {
      await alertOn(page, HL, 'new_season');
      await click(page, '[data-action=create-alert]'); await statusIs(page, 'Alert set');
      const [r] = (await a.agent.call('kinodex.alerts.list', {title_id: HL})).alerts;
      check('W10 the new-season rule is active with seasons 1 and 2 known', r.status === 'active' && same(r.known_seasons, [1, 2]));
      return await status(page);
    });
    const ads = await a.apply(EVENT('copper-sky-northcast-ads'));
    await step(page, 'Infra publishes a free-with-ads Copper Sky offer on Northcast US (Tue Dec 8). Click "Alerts" in the header.', 'Copper Sky\'s rule stays active: ad-supported offers do not count; no notice.', async () => {
      await nav(page, 'Alerts');
      const [r] = (await a.agent.call('kinodex.alerts.list', {title_id: COPPER})).alerts;
      check('W10 an ad-supported offer leaves the rule active', ads.status === 'committed' && r.status === 'active' && (await page.getAttribute('article[data-alert-id="' + r.alert_id + '"]', 'data-status')) === 'active');
      return 'Active: ' + (await page.locator('[data-group=active] article h3').allInnerTexts()).join(', ');
    });

    // ---------- W5 decisions: declined, needs_info then amend and withdraw ----------
    sequence('w11', 'Correction decisions: declined, and more information asked for', REF.corrections);
    const declined = await a.apply(EVENT('salt-year-runtime-decision'));
    await step(page, 'Infra applies the decision on Salt Year\'s runtime (Wed Dec 9). Click "Corrections" in the header.', 'Declined, with Kinodex\'s note, kept with the correction.', async () => {
      await nav(page, 'Corrections');
      const [c] = (await a.agent.call('kinodex.corrections.list', {title_id: SALT})).corrections;
      check('W11 the decision reaches the correction made from the page and keeps its note', declined.status === 'committed' && c.status === 'declined' && c.decisions[0].note === EVENT('salt-year-runtime-decision').payload.note);
      check('W11 the page shows the declined status and the note', (await page.getAttribute('article[data-correction-id="' + c.correction_id + '"]', 'data-status')) === 'declined'
        && (await text(page, 'article[data-correction-id="' + c.correction_id + '"] .decision')).includes('listed separately'));
      await show(page, 'article[data-correction-id="' + c.correction_id + '"]');
      return await text(page, 'article[data-correction-id="' + c.correction_id + '"]');
    });
    const ask = {event_id: 'browser-pellmoor-credit-needs-info', at: '2026-12-09T11:00:00-08:00', operation: 'correction.decision',
      payload: {correction_ref: {title_id: PELL, field: 'credit', target: {credit_id: data('seed.json').corrections.find(co => co.correction_id === 'co-03').target.credit_id}}, decision: 'needs_info', note: 'Which release\'s end credits? Please say where you saw the spelling.'}};
    const asked = await a.apply(ask);
    await step(page, 'Infra asks for more information on Dana\'s pending credit correction for Pellmoor Junction. Click "Refresh".', '"Needs more information" with the note and an amend form.', async () => {
      await route(page, '#/corrections');
      check('W11 co-03 needs more information', asked.status === 'committed' && (await page.getAttribute('article[data-correction-id="co-03"]', 'data-status')) === 'needs_info' && (await page.locator('[data-amend-form="co-03"]').count()) === 1);
      await show(page, 'article[data-correction-id="co-03"]');
      return await text(page, 'article[data-correction-id="co-03"]');
    });
    await step(page, 'Rewrite the evidence ("The end credits of the 2026 cinema release spell it Kessling, with a double s.") and click "Amend and resubmit".', 'Back to Submitted, with the new evidence and the amendment time.', async () => {
      await page.fill('[data-amend-form="co-03"] textarea[name=evidence]', 'The end credits of the 2026 cinema release spell it Kessling, with a double s.');
      await click(page, '[data-action=amend]'); await statusIs(page, 'Correction amended');
      const [c] = (await a.agent.call('kinodex.corrections.list', {title_id: PELL})).corrections;
      check('W11 the amendment returns co-03 to submitted with the new evidence', c.status === 'submitted' && c.amended_at && c.evidence.startsWith('The end credits of the 2026 cinema release'));
      return await status(page) + ' ' + (await text(page, 'article[data-correction-id="co-03"]'));
    });
    await step(page, 'Click "Withdraw" on the Pellmoor Junction credit correction, then "Withdraw" in the dialog.', 'Withdrawn; it moves to the decided and withdrawn group.', async () => {
      await page.click('article[data-correction-id="co-03"] [data-action=withdraw]'); await page.waitForSelector('dialog[open]');
      const d = await text(page, 'dialog[open]');
      await click(page, 'dialog [data-action=dialog-ok]'); await statusIs(page, 'Correction withdrawn');
      const [c] = (await a.agent.call('kinodex.corrections.list', {title_id: PELL})).corrections;
      check('W11 withdraw stores the withdrawn status', c.status === 'withdrawn' && (await page.getAttribute('[data-group=decided] article[data-correction-id="co-03"]', 'data-status')) === 'withdrawn');
      return '"' + d + '"; ' + await status(page);
    });

    // ---------- Copper Sky returns (Dec 10), the alert fires once ----------
    sequence('w12', 'Copper Sky is back on Northcast: the alert fires and a notice is written', REF.alerts);
    const notices0 = (await a.agent.call('kinodex.notices.list', {limit: 500})).notices.length;
    const back = await a.apply(EVENT('copper-sky-northcast-return'));
    await step(page, 'Infra publishes Copper Sky on Northcast US (Thu Dec 10, 6:00 AM PST). Click "Notices".', 'A new notice: Copper Sky is now included with Northcast in the US.', async () => {
      await nav(page, 'Notices');
      const ns = (await a.agent.call('kinodex.notices.list', {limit: 500})).notices;
      check('W12 one alert notice for Copper Sky, shown first', back.status === 'committed' && ns.length === notices0 + 1 && ns[0].kind === 'alert_triggered' && ns[0].title_id === COPPER
        && (await ids(page, 'article[data-notice-id]', 'data-notice-id'))[0] === ns[0].notice_id && (await text(page, 'article[data-notice-id]')).includes('Northcast'));
      return await text(page, 'article[data-notice-id]');
    });
    await step(page, 'Click "Alerts".', 'Copper Sky\'s rule is Triggered with the Northcast offer; Quiet Harbour\'s is still Active.', async () => {
      await nav(page, 'Alerts');
      const [r] = (await a.agent.call('kinodex.alerts.list', {title_id: COPPER})).alerts;
      check('W12 the rule is triggered by the Northcast US subscription offer', r.status === 'triggered' && r.trigger.offer.service_id === 'northcast' && r.trigger.offer.region === 'US' && r.trigger.event_id === 'copper-sky-northcast-return');
      check('W12 the page shows the trigger and its offer', (await text(page, 'article[data-alert-id="' + r.alert_id + '"] [data-trigger]')).includes('Northcast · Subscription · US'));
      await show(page, 'article[data-alert-id="' + r.alert_id + '"]');
      return await text(page, 'article[data-alert-id="' + r.alert_id + '"]');
    });
    const quietRule = (await a.agent.call('kinodex.alerts.list', {title_id: QUIET})).alerts[0];
    await step(page, 'On Quiet Harbour\'s active rule click "Change", set "Stop watching after" to Mar 31, 2027 and Save.', 'The rule now expires Mar 31, 2027 at 11:59 PM in Dana\'s time zone (PDT by then).', async () => {
      await page.click('article[data-alert-id="' + quietRule.alert_id + '"] [data-action=edit-alert]');
      await page.fill('article[data-alert-id="' + quietRule.alert_id + '"] input[name=expires]', '2027-03-31');
      await click(page, 'article[data-alert-id="' + quietRule.alert_id + '"] [data-action=save-alert]'); await statusIs(page, 'Alert updated');
      const r = (await a.agent.call('kinodex.alerts.list', {title_id: QUIET})).alerts[0];
      check('W12 the update stores the expiry at 23:59 Pacific time on that day', r.expires_at === '2027-03-31T23:59:00-07:00' && r.status === 'active');
      await show(page, 'article[data-alert-id="' + quietRule.alert_id + '"]');
      return await status(page) + ' ' + (await text(page, 'article[data-alert-id="' + quietRule.alert_id + '"] p.muted'));
    });
    await step(page, 'Click "Delete" on the same rule, then "Delete alert".', 'The rule is deleted and shown under Deleted.', async () => {
      await page.click('article[data-alert-id="' + quietRule.alert_id + '"] [data-action=delete-alert]'); await page.waitForSelector('dialog[open]');
      const d = await text(page, 'dialog[open]');
      await click(page, 'dialog [data-action=dialog-ok]'); await statusIs(page, 'Alert deleted');
      check('W12 the rule is deleted', (await a.agent.call('kinodex.alerts.list', {title_id: QUIET})).alerts[0].status === 'deleted');
      return '"' + d + '"; ' + await status(page);
    });
    const s3 = await a.apply(EVENT('harbor-lights-season-3'));
    await step(page, 'Infra adds Harbor Lights season 3 (Fri Dec 11). Open Harbor Lights.', 'The new-season rule fired; Season 3 appears under Episodes.', async () => {
      await route(page, '#/title/' + HL);
      const [r] = (await a.agent.call('kinodex.alerts.list', {title_id: HL})).alerts;
      check('W12 the new-season rule fires on the added season', s3.status === 'committed' && r.status === 'triggered' && r.trigger.season_number === 3 && (await page.locator('[data-episodes] .chip[data-season="3"]').count()) === 1);
      await show(page, '[data-alert-box]');
      return (await text(page, '[data-episodes]')).replace(/ — /g, ' | ') + ' || ' + (await text(page, '[data-alert-box] .alert-row'));
    });

    // ---------- T: every time in Dana's time zone, no IDs (re-review of 2026-11-30) ----------
    sequence('t1', 'Times and names: notices, alerts, reviews and the diary in Dana\'s time zone, with no internal IDs', null);
    const zoneAbbr = /^(PST|PDT)$/;
    for (const [hash, what] of [['#/notices', 'Notices'], ['#/alerts', 'Alerts'], ['#/reviews', 'Reviews'], ['#/diary', 'Diary'], ['#/corrections', 'Corrections'],
      ['#/entry/' + (await a.agent.call('kinodex.diary.list', {limit: 1})).entries[0].entry_id, 'latest diary entry']]) {
      await step(page, 'Open ' + what + '.', 'Every time reads in Pacific time with PST or PDT; no UTC, no "Z" time and no Kinodex ID on the page.', async () => {
        await route(page, hash);
        const body = await readable(page), times = [...body.matchAll(/\b\d{1,2}:\d{2} (?:AM|PM)(?: ([A-Z]{2,4}[+-]?\d*))?/g)];
        const stamps = await page.locator('time[datetime*="T"]').allInnerTexts();
        check('T ' + what + ': ' + times.length + ' times, each with PST or PDT', (times.length > 0 || what === 'Diary') && times.every(m => zoneAbbr.test(m[1] || '')) && stamps.every(x => /\b(PST|PDT)$/.test(x)));
        check('T ' + what + ': no UTC or "Z" time', !/\bUTC\b|\d{2}:\d{2}(?::\d{2})?Z\b/.test(body));
        check('T ' + what + ': no Kinodex ID in the text, fields, labels or tooltips', !(body.match(ID_PATTERN) || []).length);
        return times.length + ' times, e.g. ' + times.slice(0, 3).map(m => m[0]).join('; ');
      });
    }

    // ---------- S1: stale page after an independent update ----------
    sequence('s1', 'Stale page after an independent update', null);
    await step(page, 'Open Marrow Bay (not on the watchlist).', '"Add to watchlist" is offered.', async () => {
      await route(page, '#/title/tt-marrow-bay');
      return await text(page, '[data-action=watchlist]');
    });
    await step(page, 'A separate Agent MCP session logs Lantern Hill, watched Dec 5 with Jules and Mira.', 'The write commits. Live updates are paused in this run so the open page keeps its old version and the next click meets the conflict (sequence L1 checks live updates).', async () => {
      const r = await a.write('kinodex.diary.log', {title_id: LH, watched_on: '2026-12-05', watched_with: [JULES, MIRA], rating: 3.5});
      check('S1 the independent write commits', r.status === 'committed');
      return 'MCP diary.log ' + r.status + ', entry ' + r.id + ', version ' + JSON.stringify(r.version);
    });
    await step(page, 'On the open page click "+ Add to watchlist".', 'Kinodex refuses the stale version; the page says so, saves nothing and reloads the current state under the message.', async () => {
      const wv = (await a.agent.call('kinodex.watchlist.get')).watchlist_version, n0 = await renders(page);
      await page.click('[data-action=watchlist]'); await refused(page, 'stale_version'); await after(page, n0);
      check('S1 the stale save is refused and the watchlist is unchanged', (await a.agent.call('kinodex.watchlist.get')).watchlist_version === wv);
      check('S1 after the refusal the page has reloaded and still shows the message', (await page.getAttribute('#status', 'data-code')) === 'stale_version');
      return 'Status "' + await status(page) + '"';
    });
    await step(page, 'Click "Refresh", then "+ Add to watchlist".', 'Saved on the current version.', async () => {
      await click(page, '[data-action=refresh]');
      await click(page, '[data-action=watchlist]'); await statusIs(page, 'Added to your watchlist');
      const w = await a.agent.call('kinodex.watchlist.get');
      check('S1 after Refresh the save commits', w.items.at(-1).title_id === 'tt-marrow-bay' && w.watchlist_version === 3);
      return await status(page) + ' MCP watchlist version ' + w.watchlist_version;
    });

    await step(page, 'Click "Watchlist", "Edit order", then "Top" on Harbor Lights (not saved yet).', 'Harbor Lights first in the editor.', async () => {
      await nav(page, 'Watchlist'); await click(page, '[data-action=edit-order]');
      await click(page, '[data-reorder] li[data-title-id="' + HL + '"] [data-action=top]');
      return 'Editor order: ' + (await page.locator('[data-reorder] li').allInnerTexts()).slice(0, 3).map(x => x.split('\n').slice(0, 2).join(' ')).join('; ') + '…';
    });
    await step(page, 'A separate Agent MCP session removes Marrow Bay from the watchlist; then click "Save order" on the open editor.', 'Refused: the page says the watchlist changed since editing started; nothing is saved.', async () => {
      const w = await a.agent.call('kinodex.watchlist.get');
      const r = await a.write('kinodex.watchlist.save', {title_ids: w.items.map(x => x.title_id).filter(x => x !== 'tt-marrow-bay')});
      await page.click('[data-action=save-order]'); await refused(page, 'stale_version');
      const after = await a.agent.call('kinodex.watchlist.get');
      check('S1 the stale editor save is refused and the independent save stands', r.status === 'committed' && after.watchlist_version === w.watchlist_version + 1 && after.items[0].title_id !== HL
        && (await text(page, '.inline-error')).includes('Refresh to start again'));
      await page.locator('.inline-error').first().evaluate(e => e.scrollIntoView({block: 'center'}));
      return 'MCP watchlist.save ' + r.status + '; page: "' + (await text(page, '.inline-error')) + '"';
    });
    await step(page, 'Click "Refresh".', 'The editor starts again from the saved watchlist, without Marrow Bay.', async () => {
      await click(page, '[data-action=refresh]');
      check('S1 after Refresh the editor shows the saved order', same(await ids(page, '[data-reorder] li', 'data-title-id'), (await a.agent.call('kinodex.watchlist.get')).items.map(x => x.title_id)));
      const rows = await page.locator('[data-reorder] li').allInnerTexts();
      return 'Editor: ' + rows.length + ' titles, first ' + rows[0].split('\n')[1];
    });

    // ---------- S2: lost response ----------
    sequence('s2', 'Retry after a lost response', null);
    let dropped = false; const requestIds = [];
    await page.route('**/api/call', async r => {
      const body = r.request().postDataJSON();
      if (body.name === 'kinodex.diary.log') requestIds.push(body.arguments.request_id);
      if (body.name === 'kinodex.diary.log' && !dropped) { dropped = true; await r.fetch(); return r.abort('connectionreset'); }
      return r.continue();
    });
    page.expected.push(/ERR_CONNECTION_RESET/);   // the reply this sequence drops on purpose
    const pocket = (await entriesOn(a.agent, 'tt-pocket-comets')).length;
    await step(page, 'Log Pocket Comets S1.E6 on Dec 10 with Mira and Jules, ★★★★; the response to Save is lost after Kinodex commits it.', 'The page reports the dropped connection and that a retry cannot apply it twice.', async () => {
      await route(page, '#/log/tt-pocket-comets/ep-pocket-comets-s1e6');
      await page.fill('input[name=watched_on]', '2026-12-10'); await page.check('input[name=with][value="' + MIRA + '"]'); await page.check('input[name=with][value="' + JULES + '"]');
      await page.selectOption('select[name=rating]', '4');
      await page.click('[data-action=save-log]'); await refused(page, 'connection_lost');
      check('S2 the log committed although the page lost the response', (await entriesOn(a.agent, 'tt-pocket-comets')).length === pocket + 1);
      return 'Status "' + await status(page) + '"; MCP shows the entry committed';
    });
    await step(page, 'Click "Save" again.', 'The same request ID is resent; Kinodex returns the original receipt; one entry exists.', async () => {
      await click(page, '[data-action=save-log]'); await statusIs(page, 'Logged Pocket Comets');
      check('S2 the retry resends the same request ID', requestIds.length === 2 && requestIds[0] === requestIds[1]);
      check('S2 the retry does not log twice', (await entriesOn(a.agent, 'tt-pocket-comets')).length === pocket + 1);
      return 'Request IDs ' + requestIds.join(' = ') + '; ' + await status(page);
    });
    await page.unroute('**/api/call');

    // ---------- S3: not found and no results ----------
    sequence('s3', 'Unknown title and person, a search with no results, and an account with no history', null);
    await step(page, 'Open a link to a title that does not exist (#/title/tt-no-such-title).', 'A not-found page in plain words.', async () => {
      await route(page, '#/title/tt-no-such-title');
      check('S3 an unknown title shows Kinodex\'s not-found message in words, without the ID', (await text(page, '[data-not-found]')).includes('That title does not exist')
        && !(await text(page, '[data-not-found]')).includes('tt-no-such-title'));
      return await text(page, '[data-not-found]');
    });
    await step(page, 'Open a link to a person who does not exist (#/person/pp-9999).', 'A not-found page.', async () => {
      await route(page, '#/person/pp-9999');
      check('S3 an unknown person shows a not-found message', (await page.locator('[data-not-found]').count()) === 1);
      return await text(page, '[data-not-found]');
    });
    await step(page, 'Search for "zzqx".', 'No titles found.', async () => {
      await page.fill('.kx-search input', 'zzqx'); await act(page, () => page.press('.kx-search input', 'Enter'));
      check('S3 a search with no hits says so', (await text(page, '#page')).includes('No titles found'));
      return await text(page, '[data-empty]');
    });
    const c = await host('browser-kinodex-early', {clock: '2025-01-01T09:00:00-08:00'});
    const pageC = await open(c);
    for (const [hash, what, words] of [['#/diary', 'Diary', 'No diary entries yet'], ['#/lists', 'Lists', 'No lists yet'], ['#/alerts', 'Alerts', 'No alerts yet'],
      ['#/corrections', 'Corrections', 'No corrections yet'], ['#/notices', 'Notices', 'No notices'], ['#/reviews/mine', 'your Reviews', 'No reviews yet']]) {
      await step(pageC, 'Dana\'s account at Jan 1, 2025 (before any of her history): open ' + what + '.', 'An empty-state message.', async () => {
        await route(pageC, hash);
        check('S3 at an early clock ' + what + ' shows its empty state', (await text(pageC, '[data-empty]')).includes(words));
        return await text(pageC, '[data-empty]');
      });
    }

    // ---------- S4: read-only (scenario) run ----------
    sequence('s4', 'Read-only account (scenario profile)', null);
    const d = await host('browser-kinodex-read-only', {profile: 'scenario'});
    const pageD = await open(d);
    const writeControls = '[data-write], form[data-log-form], form[data-list-form], [data-edit-form], [data-alert-form], [data-amend-form], [data-services-form] button, [data-action=log], [data-action=suggest-edit], [data-action=edit-order], [data-action=new-list], [data-action=edit-entry], [data-action=edit-list], [data-action=log-episode], [data-action=edit-alert], [data-action=notify], [data-action=set-services], a[data-field]';
    await step(pageD, 'Open Lantern Hill in a run whose policy allows reads only.', 'The title page with a read-only note and no watchlist, log, list, alert or edit controls.', async () => {
      await route(pageD, '#/title/' + LH);
      const tools = await pageD.evaluate(() => fetch('/api/tools').then(r => r.json()).then(x => x.tools.map(t => t.name)));
      check('S4 the read-only run exposes the 18 read tools and the page shows no write controls', tools.length === 18 && (await pageD.locator(writeControls).count()) === 0 && (await pageD.locator('[data-read-only]').count()) === 1);
      return (await text(pageD, '[data-read-only]')) + ' (' + tools.length + ' read tools discovered)';
    });
    const READ_ONLY_ROUTES = ['#/title/' + HL + '/episodes/1', '#/title/' + LH + '/edit/runtime', '#/log/' + LH, '#/diary', '#/entry/de-0250', '#/entry/de-0250/edit', '#/watchlist', '#/watchlist/edit',
      '#/lists', '#/list/ls-02', '#/list/ls-02/edit', '#/list/new', '#/alerts', '#/corrections', '#/account'];
    await step(pageD, 'Open every page that can write, by link: ' + READ_ONLY_ROUTES.join(', ') + '.', 'None shows a write control or form; the pages that write show the read-only note instead.', async () => {
      const seen = [];
      for (const hash of READ_ONLY_ROUTES) {
        await route(pageD, hash);
        const controls = await pageD.locator(writeControls).count(), note = await pageD.locator('[data-read-only]').count();
        check('S4 ' + hash + ' shows no write controls' + (/log|edit|new/.test(hash) ? ' and the read-only note' : ''), controls === 0 && (!/log|edit|new/.test(hash) || note === 1));
        seen.push(hash + ': ' + controls + ' controls' + (note ? ', note' : ''));
      }
      return seen.join('; ');
    });
    await step(pageD, 'Open the log form for Lantern Hill by link (#/log/' + LH + ').', 'The read-only note and a Back link, no form.', async () => {
      await route(pageD, '#/log/' + LH);
      return await text(pageD, '#page');
    });
    provoke(pageD, 403, 'kinodex.diary.log', /not permitted/i);   // the forbidden write this step sends on purpose
    await step(pageD, 'Send a diary log directly to the Host from the page.', 'The Host refuses it; nothing is logged.', async () => {
      const n = (await d.agent.call('kinodex.diary.list', {limit: 500})).total;
      const r = await pageD.evaluate(async () => { const {csrf} = await (await fetch('/session')).json(); const x = await fetch('/api/call', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Pale-CSRF': csrf}, body: JSON.stringify({name: 'kinodex.diary.log', arguments: {title_id: 'tt-lantern-hill', watched_on: '2026-11-30', expected_version: {epoch: 2, revision: 0}, request_id: 'forbidden'}})}); return {status: x.status, body: await x.json()}; });
      check('S4 the Host refuses a write tool outside the policy', r.status === 403 && (await d.agent.call('kinodex.diary.list', {limit: 500})).total === n);
      return 'HTTP ' + r.status + ' "' + r.body.error + '"; MCP diary unchanged';
    }, {shot: false, failure: {code: 'permission_denied (HTTP 403)', message: 'None: the request was sent outside the page, whose read-only run shows no write control', visible: null, recovery: 'Nothing to recover: the Host refused it and the MCP diary is unchanged'}});

    // ---------- The second account: the same requests, different answers ----------
    sequence('w13', 'Ines Calloway\'s account (UK): the same title, a different answer', REF.watch);
    const b = await host('browser-kinodex-ines', {account: 'ines'});
    const pageB = await open(b);
    await step(pageB, 'Ines\'s run (a second account with the same catalog): open Lantern Hill.', 'UK PG; included with Kettlewing, with no end date; no Dana entries.', async () => {
      await route(pageB, '#/title/' + LH);
      check('W13 the header names Ines, the UK and her services', (await text(pageB, '.kx-account .who')) === 'Ines Calloway — UK · Northcast, Kettlewing');
      check('W13 for Ines Lantern Hill is UK PG and stays on Kettlewing', (await text(pageB, '[data-meta] a[data-cert]')) === 'PG' && (await pageB.getAttribute('[data-watch-box] [data-my-status]', 'data-my-status')) === 'available'
        && (await text(pageB, '[data-watch-box] [data-my-status]')).includes('Kettlewing'));
      check('W13 Dana\'s Lantern Hill entry from run A is not in Ines\'s diary', (await entriesOn(b.agent, LH)).length === 0);
      return (await text(pageB, '[data-meta]')).replace(/ — /g, ' ') + '; ' + (await text(pageB, '[data-watch-box] [data-my-status]'));
    });
    await step(pageB, 'Open "Where to watch" with Leaving soon on.', 'Only Fieldglass leaves her services (Kettlewing UK until Dec 3, 11:59 PM GMT, in her London time).', async () => {
      await route(pageB, '#/watch'); await click(pageB, '.chip[data-filter=leaving]');
      check('W13 only Fieldglass is leaving Ines\'s services', same(await ids(pageB, '[data-leaving-group] .result', 'data-title-id'), [FIELD]));
      return await text(pageB, '[data-leaving-group]');
    });
    await step(pageB, 'Open Salt Year.', 'Her own diary shows the June 2025 viewing, rated in whole stars.', async () => {
      await route(pageB, '#/title/' + SALT); await show(pageB, '[data-your-diary]');
      const [e] = await entriesOn(b.agent, SALT);
      check('W13 Ines\'s Salt Year entry is June 2025 with a whole-star rating', e.watched_on.startsWith('2025-06') && e.rating % 1 === 0 && /atched/.test(await text(pageB, '[data-your-rating]')));
      return (await text(pageB, '[data-your-diary]')).replace(/ — /g, ' | ');
    });

    // ---------- W2: changing the region fires a waiting rule (separate run) ----------
    sequence('w14', 'Account settings: switching region fires a return alert', REF.services);
    const e = await host('browser-kinodex-region');
    const pageE = await open(e);
    const notices14 = (await e.agent.call('kinodex.notices.list', {limit: 500})).notices.length;
    await step(pageE, 'Click Dana\'s name, then look at "Your region" and "Your streaming services".', 'US, with Brightreel and Northcast ticked; settings version 3.', async () => {
      await click(pageE, '.kx-account');
      check('W14 the account page shows the region and subscribed services', (await pageE.inputValue('select[name=region]')) === 'US'
        && same(await pageE.locator('.svc-tile input:checked').evaluateAll(xs => xs.map(x => x.value)), ['brightreel', 'northcast']));
      return 'Region US; ticked ' + (await pageE.locator('.svc-tile:has(input:checked) strong').allInnerTexts()).join(', ') + '; ' + (await text(pageE, '[data-settings-version]'));
    });
    // The rule still waiting at the clock whose title Brightreel or Northcast carries in the UK.
    const clockMs = Date.parse(report.dataset_clock), ukNow = o => o.region === 'UK' && o.type === 'subscription' && ['brightreel', 'northcast'].includes(o.service_id)
      && Date.parse(o.available_from) <= clockMs && (!o.available_until || Date.parse(o.available_until) > clockMs);
    const waiting = data('seed.json').alerts.find(x => x.kind === 'available_on_my_services' && x.status === 'active' && Date.parse(x.created_at) <= clockMs
      && (!x.expires_at || Date.parse(x.expires_at) > clockMs) && data('seed.json').offers.some(o => o.title_id === x.title_id && ukNow(o)));
    const waitingName = (await e.agent.call('kinodex.titles.get', {title_id: waiting.title_id})).title.name;
    await step(pageE, 'Choose UK and click Save.', 'Saved; the alert waiting on ' + waitingName + ' fires, because one of her services carries it in the UK; no notice is written.', async () => {
      await pageE.selectOption('select[name=region]', 'UK');
      await click(pageE, '[data-action=save-services]'); await statusIs(pageE, 'Saved');
      const r = (await e.agent.call('kinodex.alerts.list', {title_id: waiting.title_id})).alerts[0];
      check('W14 the region change fires ' + waiting.alert_id + ' with the services.update cause and the page\'s request ID', r.status === 'triggered' && r.trigger.cause === 'services.update' && /^web-/.test(r.trigger.request_id) && ['brightreel', 'northcast'].includes(r.trigger.offer.service_id));
      check('W14 the change writes no notice and the page names the fired alert', (await e.agent.call('kinodex.notices.list', {limit: 500})).notices.length === notices14 && (await status(pageE)).includes(waitingName));
      check('W14 the header now shows the UK', (await text(pageE, '.kx-account .who')).includes('UK ·'));
      return await status(pageE);
    });

    // ---------- M: small screen ----------
    sequence('m1', 'Small-screen pass', null);
    const phone = await open(a, PHONE);
    for (const [hash, what] of [['#/title/' + LH, 'Lantern Hill title page'], ['#/title/' + LH + '/guide', 'parents guide'], ['#/watch', 'Where to watch'], ['#/watchlist', 'Watchlist'], ['#/diary', 'Diary'], ['#/lists', 'Lists']]) {
      await step(phone, 'At 390×844, open the ' + what + '.', 'Readable without horizontal scrolling.', async () => {
        await route(phone, hash);
        const width = await phone.evaluate(() => document.documentElement.scrollWidth);
        check('M the ' + what + ' fits a 390 px screen', width <= PHONE.width);
        return 'Page width ' + width + ' px';
      });
    }

    // ================= GUI standard part 4 (#348), in a fresh run of Dana's account =================
    const g = await host('browser-kinodex-part4');
    const pageG = await open(g, DESKTOP, {live: true});
    const origin = new URL(pageG.url()).origin;
    const seedG = data('seed.json'), onList = new Set(seedG.watchlist.title_ids);
    const ROUTES = ['#/titles', '#/titles/~genre:Drama,page:2', '#/titles/Harbour', '#/title/' + LH, '#/title/' + LH + '/credits', '#/person/pp-0019', '#/title/' + LH + '/guide',
      '#/title/' + HL + '/episodes/1', '#/title/' + SALT + '/edit/runtime', '#/watch', '#/watch/~wl:0,leaving:1', '#/watchlist', '#/watchlist/~sort:name', '#/watchlist/edit', '#/diary', '#/diary/2025',
      '#/entry/' + seedG.diary[0].entry_id, '#/log/' + LH, '#/reviews', '#/reviews/public/~n:100', '#/lists', '#/list/ls-02', '#/list/ls-02/edit', '#/alerts', '#/corrections', '#/notices', '#/account',
      '#/title/' + LH + '/edit', '#/list/new', '#/entry/' + seedG.diary[0].entry_id + '/edit', '#/alerts/al-10', '#/corrections/co-03'];
    // A tab that records console messages, page errors and every failed request or HTTP error.
    // P1 checks addresses and navigation, so its tabs, and the page behind them, do not re-read every 3 s (L1 checks that).
    async function tab(toReport = false) {
      const t = await pageG.context().newPage();
      await t.addInitScript(() => sessionStorage.setItem('kinodex-live', 'off'));
      t.setDefaultTimeout(60000);
      watch(t, 'browser-kinodex-part4 (address sweep)', toReport);
      return t;
    }
    // Waits for the route to render; on a timeout, the error says what the tab's status line showed.
    const settledAt = (t, hash) => t.waitForFunction(h => document.querySelector('#app')?.dataset.rendered === h && document.querySelector('#app').getAttribute('aria-busy') === 'false', hash)
      .catch(async e => { throw Error(hash + ' did not render; the status line read: ' + (await t.textContent('#status').catch(() => '?')) + ' (' + e.message.split('\n')[0] + ')'); });
    // What a route shows: the address it rendered, its text, and its pictures once every lazy one has been scrolled into view.
    const view = t => t.evaluate(async () => {
      // Lazy pictures below the fold load only when asked: load them all, and wait at most 10 s.
      for (const i of document.images) i.loading = 'eager';
      await Promise.race([Promise.all([...document.images].map(i => i.complete ? null : new Promise(r => { i.addEventListener('load', r); i.addEventListener('error', r); }))), new Promise(r => setTimeout(r, 10000))]);
      return {rendered: document.querySelector('#app').dataset.rendered, text: document.querySelector('#page').innerText, heading: (document.querySelector('#page h2') || {}).textContent || '',
        images: document.images.length, broken: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute('src'))};
    });
    sequence('p1', 'Every page and sub-page by its address (' + ROUTES.length + ' addresses, some with view settings): a reload, back and forward return the same page; no console errors or failed requests; every picture loads', null);
    await pageG.evaluate(() => sessionStorage.setItem('kinodex-live', 'off'));
    let pictures = 0;
    for (const hash of ROUTES) {
      await step(pageG, 'Open ' + hash + ' by its address in a new tab, reload, go to another page, then Back and Forward.', 'The same page after the reload and after Back; the other page after Forward; nothing in the console, no failed request, no broken picture.', async () => {
        const t = await tab();
        await t.goto(origin + '/' + hash); await settledAt(t, hash);
        const first = await view(t);
        await t.reload(); await settledAt(t, hash);
        const again = await view(t);
        const other = hash === '#/lists' ? '#/titles' : '#/lists';
        await t.evaluate(o => { location.hash = o; }, other); await settledAt(t, other);
        await t.goBack(); await settledAt(t, hash);
        const back = await view(t);
        await t.goForward(); await settledAt(t, other);
        check('P1 ' + hash + ': a direct visit, a reload and Back show the same page', first.rendered === hash && again.text === first.text && back.text === first.text);
        const problems = classify(t);
        check('P1 ' + hash + ': no console message, page error or failed request' + (problems.length ? ' (' + problems.join(' | ') + ')' : ''), problems.length === 0);
        for (const c of t.calls.filter(c => c.status >= 400)) report.http_errors.push({...c, run: c.run + ' ' + hash});
        check('P1 ' + hash + ': every picture loads', first.broken.length === 0);
        check('P1 ' + hash + ': no "null", "undefined", "NaN" or "[object Object]" on the page', !(first.text.match(EMPTY_VALUE) || []).length);
        pictures += first.images;
        await t.close();
        return pl(first.images, 'picture') + ', none broken; "' + first.heading.trim() + '"' + (problems.length ? '; problems: ' + problems.join(' | ') : '');
      }, {shot: false});
    }
    check('P1 the routes show ' + pictures + ' pictures in all (more than 500)', pictures > 500);
    await pageG.evaluate(() => sessionStorage.removeItem('kinodex-live'));

    // Every visible link, button, select and checkbox either goes to a route, submits a form the page handles, or has its own handler.
    sequence('p2', 'Every visible control on the ' + ROUTES.length + ' addresses responds; then Show more, the notice links, addresses with no page and a slow Host', null);
    const cdp = await pageG.context().newCDPSession(pageG);
    async function controls(page) {
      await page.evaluate(() => { window.__kx = [...document.querySelectorAll('a,button,select,input[type=checkbox],input[type=radio],summary,[role=button]')].filter(x => x.getClientRects().length); });
      const n = await page.evaluate(() => window.__kx.length), inert = [];
      const listeners = async expr => { const {result} = await cdp.send('Runtime.evaluate', {expression: expr}); return result.objectId ? (await cdp.send('DOMDebugger.getEventListeners', {objectId: result.objectId})).listeners.map(l => l.type) : []; };
      for (let i = 0; i < n; i++) {
        const x = await page.evaluate(i => { const c = window.__kx[i]; return {tag: c.tagName, type: c.type, href: c.getAttribute('href'), form: !!c.form, method: c.form?.getAttribute('method'), disabled: c.disabled, label: (c.innerText || c.getAttribute('aria-label') || c.name || '').trim().slice(0, 40)}; }, i);
        if (x.tag === 'A' && /^#\//.test(x.href || '')) continue;
        if (x.tag === 'SUMMARY' || x.disabled) continue;
        if ((await listeners('window.__kx[' + i + ']')).some(t => ['click', 'change', 'input'].includes(t))) continue;
        if (x.form && (x.method === 'dialog' || (await listeners('window.__kx[' + i + '].form')).includes('submit'))) continue;
        inert.push(x.tag.toLowerCase() + ' "' + x.label + '"');
      }
      return {n, inert};
    }
    for (const hash of ROUTES) {
      await step(pageG, 'On ' + hash + ', list every visible control and what it is wired to.', 'Each goes to a route, submits a handled form or has its own handler; none is inert.', async () => {
        await route(pageG, hash);
        const c = await controls(pageG);
        check('P2 ' + hash + ': ' + c.n + ' controls, none inert', c.inert.length === 0);
        return c.n + ' controls' + (c.inert.length ? '; inert: ' + c.inert.join(', ') : ', none inert');
      }, {shot: false});
    }
    await step(pageG, 'Open Reviews, click "Show more" until it is gone; open Notices and Where to watch with every filter off.', 'Every review is reachable through Show more; Where to watch says how many it shows when a tool returns only part.', async () => {
      await route(pageG, '#/reviews');
      while (await pageG.locator('[data-more] [data-action=more]').count()) await click(pageG, '[data-more] [data-action=more]');
      const all = (await g.agent.call('kinodex.reviews.list', {source: 'all', limit: 1})).total;
      const shown = await pageG.locator('[data-review-list] [data-review-id]').count();
      check('P2 Reviews: "Show more" reaches every review (' + all + ', reviews.list total), with none left behind', shown === all && await pageG.locator('[data-more]').count() === 0);
      await route(pageG, '#/watch/~wl:0,mine:0');
      const r = await g.agent.call('kinodex.offers.search', {limit: 100}), note = await pageG.locator('[data-more] [data-shown]').count();
      check('P2 Where to watch says "Showing N of M" when offers.search returns part of ' + r.total, r.total <= 100 ? note === 0 : note === 1);
      return shown + ' reviews after Show more; Where to watch: ' + (note ? await text(pageG, '[data-more]') : 'all ' + r.total + ' titles shown');
    });

    await step(pageG, 'On Notices, click each "The alert" and "The correction" link.', 'Each opens the Alerts or Corrections page on that record, outlined.', async () => {
      await route(pageG, '#/notices');
      const hrefs = await pageG.locator('[data-notice-id] a[href^="#/alerts/"], [data-notice-id] a[href^="#/corrections/"]').evaluateAll(xs => xs.map(x => x.getAttribute('href')));
      const opened = [];
      for (const href of hrefs) {
        await route(pageG, href);
        const [, view, id] = decodeURIComponent(href).split('/');
        const focused = await pageG.locator('.card.corr.focus').getAttribute('data-' + (view === 'alerts' ? 'alert' : 'correction') + '-id');
        opened.push(focused === id);
      }
      check('P2 every notice link opens its own alert or correction (' + hrefs.length + ' links)', hrefs.length > 0 && opened.every(Boolean));
      return hrefs.length + ' record links, each opened on its record';
    });

    await step(pageG, 'Open an address Kinodex has no page for, #/nonsense.', 'The not-found page with no tab highlighted and a way back to Titles.', async () => {
      await route(pageG, '#/nonsense');
      const unknown = {notFound: await pageG.locator('[data-not-found]').count(), current: await pageG.locator('.kx-nav a[aria-current=page]').count(), back: await pageG.locator('#page a[href="#/titles"]').count(), view: await pageG.getAttribute('#app', 'data-view')};
      check('P2 an unknown address shows the not-found page, with no tab highlighted and a link to Titles', unknown.notFound === 1 && unknown.current === 0 && unknown.back >= 1 && unknown.view === 'not-found');
      return '#/nonsense: ' + (unknown.notFound ? 'the not-found page' : 'no not-found page') + ', ' + unknown.current + ' tab(s) highlighted, ' + unknown.back + ' link(s) to Titles';
    });
    await step(pageG, 'Open an unknown part under a real page, #/title/' + LH + '/nonsense.', 'The title page, under Titles.', async () => {
      await route(pageG, '#/title/' + LH + '/nonsense');
      check('P2 an unknown part under a title opens the title page under Titles', (await pageG.locator('[data-genres]').count()) === 1 && (await text(pageG, '.kx-nav a[aria-current=page]')) === 'Titles');
      return '#/title/' + LH + '/nonsense: the title page under ' + (await text(pageG, '.kx-nav a[aria-current=page]'));
    });
    // Odd addresses, each opened by a fresh load: names Object.prototype gives every object, a damaged escape, an ID
    // that names no record or a season that is not a number. Each shows the not-found page with no tab highlighted,
    // never another page, a script error or a "Kinodex may be busy" Retry that cannot help; a page number past the
    // last page shows the last page.
    const ODD = ['#/constructor', '#/toString', '#/__proto__', '#/hasOwnProperty', '#/valueOf', '#/title/%', '#/title/__proto__', '#/list/__proto__/edit', '#/title/' + HL + '/episodes/constructor'];
    const tOdd = await tab();   // the first odd address stays open, so the step's picture shows its not-found page
    await step(tOdd, 'Open each of ' + ODD.join(', ') + ' by a fresh load, then #/titles/~page:999.', 'Each odd address shows the not-found page with no tab highlighted and no error; the page number past the end shows the last page of titles.', async () => {
      const seen = [];
      for (const hash of ODD) {
        const t = hash === ODD[0] ? tOdd : await tab();
        await t.goto(origin + '/' + hash);
        await t.waitForFunction(() => document.querySelector('#app')?.dataset.view === 'not-found' && document.querySelector('#app').getAttribute('aria-busy') === 'false').catch(() => {});
        const v = await t.evaluate(() => ({view: document.querySelector('#app').dataset.view, heading: (document.querySelector('#page h2') || {}).textContent, tabs: document.querySelectorAll('.kx-nav a').length,
          current: document.querySelectorAll('.kx-nav a[aria-current=page]').length, loadError: !!document.querySelector('[data-load-error]'), status: document.querySelector('#status').dataset.error === 'true'}));
        const problems = classify(t);
        check('P2 ' + hash + ' by a fresh load shows the not-found page, all tabs and none highlighted, with no error' + (problems.length ? ' (' + problems.join(' | ') + ')' : ''),
          v.view === 'not-found' && v.heading === 'Not found' && v.tabs === 10 && v.current === 0 && !v.loadError && !v.status && problems.length === 0);
        seen.push(hash + ': ' + (v.view === 'not-found' ? '"Not found"' : v.view));
        if (t !== tOdd) await t.close();
      }
      const t = await tab();
      await t.goto(origin + '/#/titles/~page:999');
      await t.waitForFunction(() => document.querySelector('#app')?.dataset.view === 'titles' && document.querySelector('#app').getAttribute('aria-busy') === 'false');
      const last = await t.evaluate(() => ({hash: location.hash, count: document.querySelectorAll('.title-row').length, range: (document.querySelector('[data-range], .range, .meta-line') || {}).textContent || ''}));
      const total = (await g.agent.call('kinodex.titles.search', {limit: 1})).total;
      check('P2 #/titles/~page:999 shows the last page of titles, and the address says so', decodeURIComponent(last.hash) === '#/titles/~page:' + Math.ceil(total / 25) && last.count === total - Math.floor((total - 1) / 25) * 25 && classify(t).length === 0);
      await t.close();
      return seen.join('; ') + '; #/titles/~page:999: the last page (' + decodeURIComponent(last.hash) + ', ' + pl(last.count, 'title') + '). The picture shows ' + ODD[0] + '.';
    });
    await tOdd.close();

    // A slow Host: the Web Host answers 400 when its MCP request times out. The page asks a read again (twice at most);
    // when the reads run out it shows the error in place of the page, with Retry.
    const timeOut = async n => {
      let left = n;
      provoke(pageG, 400, 'kinodex.lists.list', /timed out/i, n);   // the timeouts this check makes on purpose
      await pageG.route('**/api/call', async r => {
        if (left > 0 && JSON.parse(r.request().postData() || '{}').name === 'kinodex.lists.list') { left--; return r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error: 'MCP request timed out: tools/call'})}); }
        return r.fallback();
      });
      return () => left;
    };
    await step(pageG, 'Open Lists while the Host times out once on the lists read.', 'The page asks again and shows the lists; no error is shown.', async () => {
      const left = await timeOut(1);
      await route(pageG, '#/lists');
      await pageG.unroute('**/api/call');
      check('P3 one timed-out read is asked again: the lists show, with no error', left() === 0 && await pageG.locator('[data-list-id], .list-card, [data-lists] li').count() > 0 && await pageG.locator('[data-load-error]').count() === 0 && (await pageG.getAttribute('#status', 'data-error')) === null);
      return 'Lists shown after one timed-out read; status "' + await status(pageG) + '"';
    }, {failure: {code: 'host_timeout (HTTP 400)', message: 'None: the page asked the lists read again after 0.5 s', visible: null, recovery: 'The lists show; the second read succeeded'}});
    await step(pageG, 'Open Lists while the Host times out on every lists read (3 times).', 'The page shows "This page could not be loaded", "Kinodex did not answer in time" and Retry in place of the page, under the Lists tab.', async () => {
      const left = await timeOut(3);
      await pageG.evaluate(() => { location.hash = '#/titles'; });
      await pageG.waitForFunction(() => document.querySelector('#app').dataset.rendered === '#/titles' && document.querySelector('#app').getAttribute('aria-busy') === 'false');
      await pageG.evaluate(() => { location.hash = '#/lists'; });
      await pageG.waitForSelector('[data-load-error]');
      await settled(pageG);
      check('P3 when the reads run out, the error is shown in place of the page, with Retry, under the Lists tab', left() === 0 && await pageG.locator('[data-load-error] [data-action=retry]').count() === 1
        && await pageG.locator('[data-list-id], .list-card, [data-lists] li').count() === 0 && (await text(pageG, '.kx-nav a[aria-current=page]')) === 'Lists');
      return (await text(pageG, '[data-load-error]')).replace(/ — /g, ' | ');
    });
    await step(pageG, 'The Host answers again; click Retry.', 'The Lists page shows.', async () => {
      await pageG.unroute('**/api/call');
      await act(pageG, () => pageG.click('[data-load-error] [data-action=retry]'));
      check('P3 Retry loads the page', await pageG.locator('[data-load-error]').count() === 0 && (await pageG.getAttribute('#app', 'data-rendered')) === '#/lists' && await pageG.locator('[data-list-id], .list-card, [data-lists] li').count() > 0);
      return 'Lists shown: ' + await pageG.locator('[data-list-id], .list-card, [data-lists] li').count() + ' list(s)';
    });
    // The step photographs this fresh-load tab while the load error shows: the Host still times out, so nothing has
    // recovered yet. The tab is closed after the step.
    const tLoad = await tab(true);   // its failed requests and console lines go into the report, so the totals count them
    await step(tLoad, 'Open Lists by a fresh load while the Host times out on every read.', 'The page shows "This page could not be loaded" with Retry under the Lists tab, all tabs present; the status line says Kinodex did not answer in time, in plain words.', async () => {
      const t = tLoad;
      let made = 0;
      await t.route('**/api/call', r => { made++; return r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error: 'MCP request timed out: tools/call'})}); });
      await t.goto(origin + '/#/lists');
      await t.waitForSelector('[data-load-error]');
      const v = await t.evaluate(() => ({tabs: document.querySelectorAll('.kx-nav a').length, current: (document.querySelector('.kx-nav a[aria-current=page]') || {}).textContent, status: document.querySelector('#status').textContent.trim(), panel: document.querySelector('[data-load-error]').innerText}));
      provoke(t, 400, 'kinodex.account.get', /timed out/i, made);   // every read this step answers with a timeout on purpose
      provoke(t, 400, 'kinodex.services.list', /timed out/i, made);
      await t.waitForTimeout(500);   // each failed request's console line has arrived before they are matched
      const problems = classify(t);
      check('P3 a fresh load while the Host times out shows the error with Retry under the Lists tab, all 10 tabs, and the status line in plain words (no "MCP" or "tools/call")',
        v.tabs === 10 && v.current === 'Lists' && /could not be loaded/.test(v.panel) && /did not answer in time/.test(v.status) && !/MCP|tools\/call/.test(v.status + v.panel) && problems.length === 0);
      return 'Status: "' + v.status + '"; ' + v.tabs + ' tabs, ' + v.current + ' highlighted; ' + v.panel.replace(/\n+/g, ' | ');
    }, {failure: {code: 'host_timeout (HTTP 400, every read)', message: 'This page could not be loaded. Kinodex did not answer in time. Kinodex may be busy. Nothing was changed. (status line: Kinodex did not answer in time. Kinodex may be busy.)', visible: true, recovery: 'Retry loads the page once the Host answers (the step before shows Retry recovering in the open page)'}});
    await tLoad.unroute('**/api/call'); await tLoad.close();

    // Popups open inside the window: the bottom-most disclosures and both kinds of dialog, each opened from a control
    // scrolled to the window's bottom edge, at the desktop and the phone size, and every element fixed or kept in place.
    // What opens must lie inside the window (below the sticky header for a disclosure).
    sequence('p4', 'Popups and frames inside the window: disclosures and dialogs opened from the bottom edge, the header kept in place, and IMDb\'s Browse and title sub-page layouts, at 1360×900 and 390×844', null);
    const placed = (page, sel, below) => page.evaluate(([sel, below]) => {
      const e = [...document.querySelectorAll(sel)].pop(); if (!e) return null;
      const r = e.getBoundingClientRect(), top = below ? document.querySelector('.kx-header').getBoundingClientRect().bottom : 0;
      return {top: Math.round(r.top), bottom: Math.round(r.bottom), inside: r.top >= top - 1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1};
    }, [sel, below]);
    const closeDialog = () => pageG.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) { d.returnValue = ''; d.close(); } });
    const openAtBottom = async (route_, summary, box, w, h, label) => {
      await closeDialog(); await route(pageG, route_);
      const s = pageG.locator(summary).last();
      await s.evaluate(e => e.scrollIntoView({block: 'end'}));
      await s.click(); await pageG.waitForTimeout(300);
      const m = await placed(pageG, box, true);
      check('P4 at ' + w + '×' + h + ' ' + label + ', opened from the bottom edge, lies inside the window', !!m && m.inside);
      return 'Opened between ' + (m ? m.top : '?') + ' and ' + (m ? m.bottom : '?') + ' px of a ' + h + ' px window';
    };
    for (const [w, h] of [[1360, 900], [390, 844]]) {
      await pageG.setViewportSize({width: w, height: h});
      await step(pageG, 'At ' + w + '×' + h + ', on Lantern Hill\'s page scroll "Other regions" to the bottom edge of the window and open it.', 'The other regions\' offers open inside the window.',
        () => openAtBottom('#/title/' + LH, 'details.other-regions > summary', 'details.other-regions', w, h, '"Other regions"'));
      await step(pageG, 'At ' + w + '×' + h + ', on Alerts scroll the last "Change" to the bottom edge and open it.', 'The alert\'s change form opens inside the window.',
        async () => {
          const said = await openAtBottom('#/alerts', 'details.amend > summary', 'details.amend[open]', w, h, 'an alert\'s "Change"');
          const save = await placed(pageG, 'details.amend[open] button[type=submit]', true);
          check('P4 at ' + w + '×' + h + ' the opened alert form\'s Save button lies inside the window', !!save && save.inside);
          return said + '; its Save button between ' + (save ? save.top : '?') + ' and ' + (save ? save.bottom : '?') + ' px';
        });
      await step(pageG, 'At ' + w + '×' + h + ', on Alerts scroll the last group ("Deleted" or "Expired") to the bottom edge and open it.', 'The group\'s alerts open inside the window, or start right below the header when the group is taller than the window.',
        async () => {
          await closeDialog(); await route(pageG, '#/alerts');
          const s = pageG.locator('details.section > summary').last();
          await s.evaluate(e => e.scrollIntoView({block: 'end'})); await s.click(); await pageG.waitForTimeout(300);
          const m = await pageG.evaluate(() => { const d = [...document.querySelectorAll('details.section')].pop(), r = d.getBoundingClientRect(), hb = document.querySelector('.kx-header').getBoundingClientRect().bottom;
            return {open: d.open, top: Math.round(r.top), bottom: Math.round(r.bottom), shown: r.top >= hb - 1 && (r.bottom <= innerHeight + 1 || r.top <= hb + 9)}; });
          check('P4 at ' + w + '×' + h + ' the last Alerts group, opened from the bottom edge, shows inside the window', m.open && m.shown);
          return 'Opened between ' + m.top + ' and ' + m.bottom + ' px of a ' + h + ' px window';
        });
      await step(pageG, 'At ' + w + '×' + h + ', on Lantern Hill\'s page scroll "Add to a list" to the bottom edge and click it.', 'The dialog opens inside the window.', async () => {
        await closeDialog(); await route(pageG, '#/title/' + LH);
        const b = pageG.locator('[data-action=add-to-list]');
        await b.evaluate(e => e.scrollIntoView({block: 'end'})); await b.click(); await pageG.waitForSelector('dialog[open]');
        const m = await placed(pageG, 'dialog[open]', false);
        check('P4 at ' + w + '×' + h + ' "Add to a list", opened from the bottom edge, lies inside the window', !!m && m.inside);
        return 'Dialog between ' + m.top + ' and ' + m.bottom + ' px of a ' + h + ' px window';
      });
      // The confirm dialogs (delete, remove, withdraw) share one dialog: one is opened and closed without confirming.
      await step(pageG, 'At ' + w + '×' + h + ', on "Family night with Mira" scroll "Delete list" to the bottom edge, click it, and close the dialog without confirming.', 'The confirm dialog opens inside the window; nothing is deleted.', async () => {
        await closeDialog(); await route(pageG, '#/list/ls-02');
        const b = pageG.locator('[data-action=delete-list]');
        await b.evaluate(e => e.scrollIntoView({block: 'end'})); await b.click(); await pageG.waitForSelector('dialog[open]');
        const m = await placed(pageG, 'dialog[open]', false);
        await closeDialog();
        const kept = (await g.agent.call('kinodex.lists.list')).lists.some(l => l.list_id === 'ls-02');
        check('P4 at ' + w + '×' + h + ' the confirm dialog, opened from the bottom edge, lies inside the window, and closing it deletes nothing', !!m && m.inside && kept);
        return 'Dialog between ' + m.top + ' and ' + m.bottom + ' px of a ' + h + ' px window; the list is still there';
      });
      // Panels fixed to the window or kept in place: Kinodex's is the sticky header, which opens no menu or panel (its
      // search is a plain field, and filters and sorts are the browser's own selects and toggle chips, drawn by the
      // browser). Every such element, on each tab's page and the title's sub-pages, must lie wholly inside the window.
      await step(pageG, 'At ' + w + '×' + h + ', open each tab\'s page and Lantern Hill\'s full cast and parents guide and Harbor Lights\' episodes, and measure every element fixed to the window or kept in place as the page scrolls.', 'Each lies wholly inside the window.', async () => {
        await closeDialog(); await route(pageG, '#/titles');
        const tabs = await pageG.$$eval('.kx-nav a', as => as.map(a => a.getAttribute('href')));
        const hrefs = [...tabs, '#/title/' + LH + '/credits', '#/title/' + LH + '/guide', '#/title/' + HL + '/episodes/1'];
        const found = new Map(), outside = [];
        for (const href of hrefs) {
          await route(pageG, href);
          const xs = await pageG.evaluate(() => [...document.querySelectorAll('body *')].filter(e => ['fixed', 'sticky'].includes(getComputedStyle(e).position)).map(e => {
            const r = e.getBoundingClientRect();
            return {name: e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : ''), size: r.width > 0 && r.height > 0,
              inside: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1, box: Math.round(r.top) + '–' + Math.round(r.bottom)};
          }).filter(x => x.size));
          for (const x of xs) { found.set(x.name, x.box); if (!x.inside) outside.push(href + ' ' + x.name + ' ' + x.box); }
        }
        check('P4 at ' + w + '×' + h + ' every fixed or sticky element on the ' + tabs.length + ' tabs\' pages and the 3 title sub-pages lies inside the window' + (outside.length ? ' (' + outside.join(' | ') + ')' : ''), tabs.length === 10 && found.size > 0 && outside.length === 0);
        return pl(hrefs.length, 'page') + ' measured; ' + [...found].map(([n, b]) => n + ' between ' + b + ' px').join(', ') + ' of a ' + h + ' px window' + (outside.length ? '; outside: ' + outside.join(', ') : '');
      });
      // IMDb's layouts: Browse's filters in a column beside the results, and a title sub-page's dark band right under the
      // header with the page beside a side column about the title; on a phone each sits above the next. Nothing runs
      // past the window's right edge.
      await step(pageG, 'At ' + w + '×' + h + ', open Browse, then Lantern Hill\'s full cast and crew.', (w > 700 ? 'The filters sit beside the results, and the cast beside a column about the title' : 'The filters sit above the results, and the column about the title below the cast') + ', under a dark band with Back to Lantern Hill; nothing runs past the right edge.', async () => {
        await closeDialog(); await route(pageG, '#/titles');
        const box = sel => pageG.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return {l: r.left, t: r.top + scrollY, r: r.right, b: r.bottom + scrollY}; }, sel);
        const wide = () => pageG.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        const f = await box('.browse .filters'), res = await box('.browse-results'), overB = await wide();
        const filtersOk = !!f && !!res && (w > 700 ? f.r <= res.l && (await text(pageG, '.filters-head')) === 'Search filters' : f.b <= res.t);
        await route(pageG, '#/title/' + LH + '/credits');
        const band = await box('.sub-band'), head = await box('.kx-header'), main = await box('.sub-main'), side = await box('.sub-side'), overC = await wide();
        const cards = await pageG.$$eval('.sub-side [data-side]', xs => xs.map(x => x.dataset.side));
        const back = await pageG.getAttribute('.sub-band [data-action=back-to-title]', 'href'), current = await text(pageG, '.sub-nav [aria-current=page]');
        const frameOk = !!band && !!head && Math.abs(band.t - head.b) <= 1 && back === '#/title/' + LH && current === 'Cast & crew'
          && !!main && !!side && (w > 700 ? side.l >= main.r : side.t >= main.b) && cards.join() === 'about,guide';
        check('P4 at ' + w + '×' + h + ' Browse sets its filters ' + (w > 700 ? 'beside' : 'above') + ' the results, the full cast sits ' + (w > 700 ? 'beside' : 'above') + ' a column about the title under a band right below the header, and nothing runs past the right edge',
          filtersOk && frameOk && overB <= 0 && overC <= 0);
        return 'Browse: filters ' + (f && res ? (f.r <= res.l ? 'beside' : f.b <= res.t ? 'above' : 'overlapping') : 'missing') + ' the results; full cast: band from ' + (band ? Math.round(band.t) : '?') + ' px (header ends at ' + (head ? Math.round(head.b) : '?') + ' px), "' + current + '" current, side column ' + (main && side ? (side.l >= main.r ? 'beside' : side.t >= main.b ? 'below' : 'overlapping') : 'missing') + ' the cast with ' + cards.join(' and ') + '; ' + (Math.max(overB, overC) > 0 ? Math.max(overB, overC) + ' px past the right edge' : 'nothing past the right edge');
      });
    }
    await closeDialog(); await pageG.setViewportSize({width: 1360, height: 900});

    // The ordered core interaction of each workflow: the action, its visible result, a reload that still shows it, the MCP read that agrees.
    // A reload starts the page again, so its render count starts again too: wait for the route to settle instead.
    const reloadAt = async (page, hash) => { await page.reload(); await settledAt(page, hash); };
    sequence('c1', 'Core interaction, titles (W1): filter Browse to Drama, page 2', REF.title);
    await step(pageG, 'Open Titles, choose Genre "Drama", Apply, then Next.', 'Rows 26–50 of the Drama titles; the address holds the filter and page.', async () => {
      await route(pageG, '#/titles'); await pageG.selectOption('select[name=genre]', 'Drama'); await click(pageG, '.filters button[type=submit]'); await click(pageG, '[data-action=next]');
      return (await text(pageG, '[data-count]')) + ' at ' + new URL(pageG.url()).hash;
    });
    const dramaHash = new URL(pageG.url()).hash, dramaRows = await ids(pageG, '.title-row', 'data-title-id');
    await step(pageG, 'Reload the page.', 'The same filter, page and rows.', async () => {
      await reloadAt(pageG, dramaHash);
      check('C1 the reload keeps Drama, page 2 and its rows', same(await ids(pageG, '.title-row', 'data-title-id'), dramaRows) && (await pageG.inputValue('select[name=genre]')) === 'Drama');
      return dramaRows.length + ' rows at ' + dramaHash;
    }, {shot: false});
    await step(pageG, 'Read the same page through MCP.', 'titles.search with genre Drama, offset 25 returns those rows in that order.', async () => {
      const m = await g.agent.call('kinodex.titles.search', {genre: 'Drama', limit: 25, offset: 25});
      check('C1 MCP titles.search agrees with the page', same(m.titles.map(t => t.title_id), dramaRows));
      return m.total + ' Drama titles; rows 26–' + (25 + m.titles.length) + ' match';
    }, {shot: false});

    const addRec = seedG.titles.find(t => !onList.has(t.title_id) && t.kind === 'film' && !seedG.diary.some(d => d.title_id === t.title_id));
    const addTitle = addRec.title_id, addName = addRec.name;   // the steps name the title as the page does
    sequence('c2', 'Core interaction, watchlist and diary (W3): add a title, log a watch', REF.watchlist);
    await step(pageG, 'On ' + addName + '\'s page click "+ Add to watchlist".', 'The button reads "On your watchlist".', async () => {
      await route(pageG, '#/title/' + addTitle); await click(pageG, '[data-action=watchlist]'); await statusIs(pageG, 'Added to your watchlist');
      return await text(pageG, '[data-action=unwatchlist]');
    });
    await step(pageG, 'Reload, then open the watchlist.', 'Still on the watchlist; its poster is in the grid.', async () => {
      await reloadAt(pageG, '#/title/' + addTitle);
      check('C2 after a reload the title page still says it is on the watchlist', await pageG.locator('[data-action=unwatchlist]').count() === 1);
      await route(pageG, '#/watchlist');
      check('C2 the watchlist grid shows its poster', await pageG.locator('[data-watchlist] li[data-title-id="' + addTitle + '"] img.poster').count() === 1);
      return (await text(pageG, '[data-count]'));
    });
    await step(pageG, 'Read the watchlist through MCP.', 'watchlist.get lists the title last.', async () => {
      const w = await g.agent.call('kinodex.watchlist.get');
      check('C2 MCP watchlist.get ends with the added title', w.items[w.items.length - 1].title_id === addTitle);
      return w.items.length + ' titles, version ' + w.watchlist_version;
    }, {shot: false});
    await step(pageG, 'Log a watch of ' + addName + ' on Nov 29, rated 4 stars, and Save.', 'The entry appears in the title\'s diary.', async () => {
      await logWatch(pageG, {title: addTitle, date: '2026-11-29', rating: 4}); await click(pageG, '[data-action=save-log]'); await statusIs(pageG, 'Logged');
      return await status(pageG);
    });
    await step(pageG, 'Reload, then open the Diary.', 'The Nov 29 entry is in November 2026 with its poster and 4 stars.', async () => {
      await reloadAt(pageG, new URL(pageG.url()).hash);
      await route(pageG, '#/diary');
      const [e] = await entriesOn(g.agent, addTitle);
      check('C2 the diary shows the new entry after a reload', await pageG.locator('tr[data-entry-id="' + e.entry_id + '"]').count() === 1);
      return await text(pageG, 'tr[data-entry-id="' + e.entry_id + '"]');
    });
    await step(pageG, 'Read the diary through MCP.', 'diary.list has the entry on Nov 29, 4 stars.', async () => {
      const [e] = await entriesOn(g.agent, addTitle);
      check('C2 MCP diary.list agrees: Nov 29, 4 stars', e.watched_on === '2026-11-29' && e.rating === 4);
      return JSON.stringify({watched_on: e.watched_on, rating: e.rating});
    }, {shot: false});

    // A title with no alert that Dana's services do not carry at the run's clock (Copper Sky still streams on Dec 1).
    let alertTitle = null;
    for (const t of seedG.titles) {
      if (seedG.alerts.some(x => x.title_id === t.title_id)) continue;
      const fo = await g.agent.call('kinodex.offers.for_title', {title_id: t.title_id});
      if (!['available', 'leaving_soon'].includes(fo.result.my_subscriptions?.status)) { alertTitle = t; break; }
    }
    sequence('c3', 'Core interaction, alerts (W4): set an alert on ' + alertTitle.name, REF.alerts);
    await step(pageG, 'On ' + alertTitle.name + '\'s page set "When it is on my services".', 'Alert set; the Alerts page lists it.', async () => {
      await alertOn(pageG, alertTitle.title_id); await click(pageG, '[data-action=create-alert]'); await statusIs(pageG, 'Alert set');
      return await status(pageG);
    });
    await step(pageG, 'Reload, then open Alerts.', 'The ' + alertTitle.name + ' rule is listed as active.', async () => {
      await reloadAt(pageG, '#/title/' + alertTitle.title_id); await route(pageG, '#/alerts');
      const [x] = (await g.agent.call('kinodex.alerts.list', {title_id: alertTitle.title_id})).alerts;
      check('C3 the Alerts page lists the rule after a reload', await pageG.locator('[data-alert-id="' + x.alert_id + '"]').count() === 1);
      return await text(pageG, '[data-alert-id="' + x.alert_id + '"]');
    });
    await step(pageG, 'Read the alerts through MCP.', 'alerts.list has one active available_on_my_services rule for ' + alertTitle.name + '.', async () => {
      const xs = (await g.agent.call('kinodex.alerts.list', {title_id: alertTitle.title_id})).alerts;
      check('C3 MCP alerts.list agrees', xs.length === 1 && xs[0].status === 'active' && xs[0].kind === 'available_on_my_services');
      return xs[0].kind + ', ' + xs[0].status;
    }, {shot: false});

    sequence('c4', 'Core interaction, corrections (W5): Salt Year\'s theatrical runtime', REF.corrections);
    await step(pageG, 'Suggest an edit on Salt Year: theatrical runtime 142 minutes, with evidence. Submit.', 'Correction submitted; the Corrections page shows 118 → 142 min.', async () => {
      await route(pageG, '#/title/' + SALT + '/edit/runtime'); await pageG.selectOption('select[name=target]', 'ed-salt-year-theatrical');
      await pageG.fill('input[name=proposed]', '142'); await pageG.fill('textarea[name=evidence]', 'The cinema listing gives 142 minutes.');
      await click(pageG, '[data-action=submit-correction]'); await statusIs(pageG, 'Correction submitted');
      return await status(pageG);
    });
    await step(pageG, 'Reload the Corrections page.', 'The correction is still there, submitted.', async () => {
      await reloadAt(pageG, new URL(pageG.url()).hash);
      const [c] = (await g.agent.call('kinodex.corrections.list', {title_id: SALT})).corrections;
      check('C4 the Corrections page shows the correction after a reload', await pageG.locator('article[data-correction-id="' + c.correction_id + '"]').count() === 1);
      return await text(pageG, 'article[data-correction-id="' + c.correction_id + '"]');
    });
    await step(pageG, 'Read the corrections through MCP.', 'corrections.list has it, 118 → 142, submitted.', async () => {
      const [c] = (await g.agent.call('kinodex.corrections.list', {title_id: SALT})).corrections;
      check('C4 MCP corrections.list agrees', c.status === 'submitted' && c.current_value === 118 && c.proposed_value === 142);
      return c.current_value + ' → ' + c.proposed_value + ', ' + c.status;
    }, {shot: false});

    sequence('c5', 'Core interaction, where to watch (W2): add Plumvale to the services', REF.services);
    await step(pageG, 'Open the account, tick Plumvale and Save.', 'Saved; the header lists Plumvale.', async () => {
      await route(pageG, '#/account'); await pageG.check('.svc-tile input[value=plumvale]'); await click(pageG, '[data-action=save-services]'); await statusIs(pageG, 'Saved');
      return await text(pageG, '.kx-account .who');
    });
    await step(pageG, 'Reload the account page.', 'Plumvale is still ticked and in the header.', async () => {
      await reloadAt(pageG, '#/account');
      check('C5 after a reload Plumvale is ticked and in the header', await pageG.isChecked('.svc-tile input[value=plumvale]') && (await text(pageG, '.kx-account .who')).includes('Plumvale'));
      return await text(pageG, '.kx-account .who');
    }, {shot: false});
    await step(pageG, 'Read the account through MCP.', 'account.get lists Brightreel, Northcast and Plumvale.', async () => {
      const acc = (await g.agent.call('kinodex.account.get')).account;
      check('C5 MCP account.get agrees', same([...acc.service_ids].sort(), ['brightreel', 'northcast', 'plumvale']));
      return acc.service_ids.join(', ');
    }, {shot: false});

    // ---------- One state, as Lyra: an outside write shows on the open page without a click ----------
    sequence('l1', 'Live updates: a change made over MCP shows on the open page within a few seconds; an open editor is kept', null);
    await step(pageG, 'Open Lantern Hill. A separate Agent MCP session logs it, watched Nov 28. Wait; do not click.', 'Within a few seconds the page re-reads Kinodex: the diary count goes up and the page says it was updated.', async () => {
      await route(pageG, '#/title/' + LH);
      const before = await text(pageG, '.counts');
      const r = await g.write('kinodex.diary.log', {title_id: LH, watched_on: '2026-11-28', rating: 4});
      await pageG.waitForFunction(() => document.querySelector('#status').textContent.includes('Updated with a change made elsewhere') && document.querySelector('#app').getAttribute('aria-busy') === 'false', null, {timeout: 10000});
      const after = await text(pageG, '.counts'), total = (await entriesOn(g.agent, LH)).length;
      check('L1 the open title page shows the MCP write without a click', r.status === 'committed' && after !== before && after.includes(plural(total, 'diary entry', 'diary entries')));
      check('L1 the page says it was updated by a change made elsewhere', (await status(pageG)).includes('Updated with a change made elsewhere'));
      return before + ' → ' + after + '; status "' + await status(pageG) + '"';
    });
    await step(pageG, 'Open the watchlist editor (Edit order). The MCP session logs another watch. Wait.', 'The editor stays as it is; the page says Kinodex changed and to Refresh.', async () => {
      await route(pageG, '#/watchlist/edit');
      const order = await ids(pageG, '[data-reorder] li', 'data-title-id');
      await g.write('kinodex.diary.log', {title_id: SALT, watched_on: '2026-11-28', rating: 3});
      await pageG.waitForFunction(() => document.querySelector('#status').textContent.includes('Kinodex changed'), null, {timeout: 10000});
      check('L1 an open editor is not replaced; the page asks for Refresh', same(await ids(pageG, '[data-reorder] li', 'data-title-id'), order) && new URL(pageG.url()).hash === '#/watchlist/edit');
      return 'Status "' + await status(pageG) + '"';
    });

    // ---------- A background re-read that fails is said so; an error is never replaced by the idle message ----------
    let rereadsMade = 0;
    await step(pageG, 'With Watchlist open, make every account read time out (the Host answers 400 "MCP request timed out"), and wait for the page\'s own re-read.', 'The status line says Kinodex did not answer and the page keeps the watchlist; never "Up to date.".', async () => {
      await route(pageG, '#/watchlist');
      await pageG.route('**/api/call', async r => {
        if (JSON.parse(r.request().postData() || '{}').name === 'kinodex.account.get') { rereadsMade++; return r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error: 'MCP request timed out: tools/call'})}); }
        return r.fallback();
      });
      await pageG.waitForFunction(() => document.querySelector('#status').dataset.code === 'reread_failed', null, {timeout: 40000});
      await pageG.evaluate(() => window.scrollTo(0, 0));
      const during = {text: await status(pageG), visible: await pageG.evaluate(() => { const r = document.querySelector('#status').getBoundingClientRect(); return r.height >= 12 && r.top >= 0 && r.bottom <= innerHeight; }), grid: await pageG.locator('[data-watchlist] li').count()};
      await pageG.waitForTimeout(4000);
      const later = await status(pageG);
      check('L2 a failed background re-read is said, visibly, and the page keeps the watchlist; the status never says "Up to date."', /did not answer/.test(during.text) && during.visible && during.grid > 0 && /did not answer/.test(later) && !/Up to date/.test(during.text + later));
      return 'During: "' + during.text + '" (' + rereadsMade + ' account reads timed out so far); 4 s later: "' + later + '"';
    });
    await step(pageG, 'Let the Host answer again, and wait for the next re-read.', 'The next re-read clears the message; the watchlist is unchanged.', async () => {
      await pageG.unroute('**/api/call');
      provoke(pageG, 400, 'kinodex.account.get', /timed out/i, rereadsMade);   // the timeouts the step before made on purpose
      await pageG.waitForFunction(() => document.querySelector('#status').dataset.code !== 'reread_failed', null, {timeout: 40000});
      check('L2 when the Host answers again, the next re-read clears the message', !/did not answer/.test(await status(pageG)) && (await pageG.getAttribute('#status', 'data-error')) === null);
      return 'The message is cleared; ' + pl(await pageG.locator('[data-watchlist] li').count(), 'title') + ' on the watchlist (' + rereadsMade + ' account reads had timed out)';
    });
    await step(pageG, 'On Fieldglass, set "When it is on my services" (it already is), then wait for two of the page\'s re-reads.', 'The refusal stays on the status line; the idle message never replaces it.', async () => {
      await alertOn(pageG, FIELD);
      await pageG.click('[data-action=create-alert]'); await refused(pageG, 'already_true');
      const before = await status(pageG);
      await pageG.waitForTimeout(7000);
      check('L2 an error on the status line is not replaced by "Up to date." while the page keeps re-reading', (await status(pageG)) === before && (await pageG.getAttribute('#status', 'data-code')) === 'already_true');
      return 'Status after 7 s: "' + before + '"';
    });

    // ---------- Dates come from Kinodex in the account's zone, whatever the browser's zone ----------
    sequence('z1', 'The same pages in a browser set to Los Angeles and one set to Kolkata read the same', null);
    const pageZ = await open(g, DESKTOP, {live: true, timezone: 'America/Los_Angeles'});
    await step(pageZ, 'Open the notices, alerts, corrections, reviews, the diary, a diary entry and Lantern Hill in both browsers.', 'Each of these 7 pages reads the same, word for word.', async () => {
      const zones = [await pageG.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone), await pageZ.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)];
      const differ = [], zpages = ['#/notices', '#/alerts', '#/corrections', '#/reviews', '#/diary', '#/entry/' + seedG.diary[0].entry_id, '#/title/' + LH];
      for (const hash of zpages) {
        await route(pageG, hash); await route(pageZ, hash);
        if ((await text(pageG, '#page')) !== (await text(pageZ, '#page'))) differ.push(hash);
      }
      check('Z1 browsers in ' + zones.join(' and ') + ' show the same text on the ' + zpages.length + ' pages compared', zones[0] !== zones[1] && differ.length === 0);
      return 'Browser zones ' + zones.join(', ') + '; pages that differ: ' + (differ.join(', ') || 'none');
    });

    // Failed requests: each one classified; anything not provoked or recovered fails the run.
    const unexplained = pages.flatMap(p => classify(p));
    const recovered = {};
    for (const c of report.http_errors) if (/recovered/.test(c.classified || '')) recovered[c.classified] = (recovered[c.classified] || 0) + 1;
    for (const [what, count] of Object.entries(recovered))
      report.expected_failures.push({sequence: 'any', step: null, provoked: 'not provoked: ' + what.split(',')[0] + ' while the machine was busy', code: 'http_400', message: 'none shown: the page asked the same read again', visible: true, count, recovery: 'the same call, asked again, succeeded and the page rendered'});
    check('Every failed request was provoked by the test, or was a lock or timeout the page asked again and recovered from' + (unexplained.length ? ' (' + unexplained.join(' | ') + ')' : ''), unexplained.length === 0);
    // Each expected failure's recovery: the next step of its sequence.
    for (const f of report.expected_failures) {
      if (f.sequence === 'any') continue;
      const next = report.sequences.find(x => x.id === f.sequence).steps.find(x => x.n === f.step + 1);
      if (!f.recovery) f.recovery = next ? next.action + ' → ' + clip(next.observed) : 'The sequence ends here; the page stays usable.';
    }
    // A provoked failure the page reports must be in view, in plain words; one it never sees (a request sent from outside
    // the page) or answers by asking again shows nothing by design, and says why and how it recovered.
    const shownF = report.expected_failures.filter(f => f.visible !== null), silentF = report.expected_failures.filter(f => f.visible === null);
    check(shownF.length + ' provoked failures the page reports each show a visible message in plain words, with no internal ID', shownF.length > 0
      && shownF.every(f => f.message && f.visible && !(f.message.match(ID_PATTERN) || []).length));
    check(silentF.length + ' provoked failures the page shows nothing for each say why and how it recovered', silentF.every(f => /^None: /.test(f.message || '') && f.recovery));
    const unexpected = report.console.filter(x => !x.expected);
    check('No unexpected console errors, CSP warnings or page errors', unexpected.length === 0);
    check('Across ' + report.text_scan.pages + ' pages: no Kinodex ID in visible text, fields, labels or tooltips', report.text_scan.ids.length === 0);
    check('Across ' + report.text_scan.pages + ' pages: no "null", "undefined", "NaN" or "[object Object]" where a value belongs', report.text_scan.empty_values.length === 0);
    check('Across ' + report.text_scan.pages + ' pages: no UTC or "Z" time, and every time carries the account\'s zone abbreviation', report.text_scan.utc.length === 0 && report.text_scan.unzoned.length === 0);
    report.passed = true;
  } catch (e) {
    report.error = e.stack || String(e);
    report.pages_at_failure = await Promise.all(pages.map(p => p.evaluate(() => ({route: location.hash, status: document.querySelector('#status')?.textContent, code: document.querySelector('#status')?.dataset.code || null})).catch(() => null)));
    process.exitCode = 1;
  } finally {
    report.finished_at = new Date().toISOString();
    for (const c of clients) await c.close().catch(() => {});
    await browser.close();
    for (const h of hosts) await h.close().catch(() => {});
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log((report.passed ? 'PASS' : 'FAIL') + ': ' + report.checks.length + ' checks, ' + report.sequences.reduce((n, s) => n + s.steps.length, 0) + ' steps in ' + report.sequences.length + ' sequences. Report: ' + path.join(out, 'report.json'));
    if (report.error) console.error(report.error);
  }
})();
