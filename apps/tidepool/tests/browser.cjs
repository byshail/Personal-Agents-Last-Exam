#!/usr/bin/env node
'use strict';
// Browser acceptance for Tidepool Audio's business page on the public Web Host, with the evaluation dataset.
// Drives the real controls in Chromium and checks each outcome through a separate Agent MCP client on the same
// run. Listening on other devices, collaborators' edits, invitation answers and time passing are applied through a
// separate Infra MCP client, the independent update path; the page itself never calls Infra. Writes an ordered,
// annotated sequence per workflow, screenshots and report.json.
// Needs Playwright (the repository pins playwright 1.56.1 for browser tests; `npm ci` at the repository root,
// then `npx playwright install chromium`). Not part of `npm test`, which needs no install.
// Usage, from the repository root: node apps/tidepool/tests/browser.cjs [--out DIR] [--port-base PORT] [--channel chrome]
// --port-base puts each Host on PORT, PORT+1, … in turn (the test starts 9); by default each takes a free port.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const {startTidepool} = require('../examples/web.cjs');

const pkg = path.resolve(__dirname, '..'), repo = path.resolve(pkg, '../..');
const runtime = process.env.PALE_RUNTIME_ROOT ? path.resolve(process.env.PALE_RUNTIME_ROOT) : path.join(repo, 'runtime');
const {Client} = require(path.join(runtime, 'client.cjs'));
const {digestTree} = require(path.join(runtime, 'verify.cjs'));
const outIndex = process.argv.indexOf('--out');
const out = path.resolve(outIndex > 0 ? process.argv[outIndex + 1] : path.join(repo, '.artifacts/tidepool-web'));
const portIndex = process.argv.indexOf('--port-base');
// --channel chrome runs installed Google Chrome instead of Playwright's Chromium (installed Chrome asks for the page's icon).
const channelIndex = process.argv.indexOf('--channel'), CHANNEL = channelIndex > 0 ? process.argv[channelIndex + 1] : null;
let nextPort = portIndex > 0 ? Number(process.argv[portIndex + 1]) : 0;
const data = file => JSON.parse(fs.readFileSync(path.join(pkg, 'data/evaluation', file), 'utf8'));
const event = file => JSON.parse(fs.readFileSync(path.join(pkg, 'examples', file), 'utf8'));
const DESKTOP = {width: 1360, height: 900}, PHONE = {width: 390, height: 844}, TIMEZONE = 'Asia/Kolkata';
const PRIYA = 'mem-priya', PHONE_ID = 'dev-priya-phone';
// Tidepool's record IDs, written independently of the page: none may reach anything a person can read.
const RECORD_ID = /\b(?:ep|tr|alb|art|show|pl|mem|person|dev|dl|ls|inv|invite|notice|fam|tidepool|web)-[a-z0-9][a-z0-9-]*\b/g;
// UTC, a Z-suffixed time or a raw ISO date-time; and a time of day without the family's zone after it.
const RAW_TIME = /\bUTC\b|\bGMT\b|\b\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?Z\b|\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/g;
// A check's text names what it found only when it found something: " (found: a, b)", never an empty "()".
const foundList = (xs, sep = ', ') => xs.length ? ' (found: ' + xs.join(sep) + ')' : '';
const EMPTY_VALUE = /\b(?:null|undefined|NaN)\b|\[object Object\]|,[ \t]+\./g;
const BARE_TIME = /\b\d{1,2}:\d{2} (?:AM|PM)\b(?! (?:PST|PDT)\b)(?! – \d{1,2}:\d{2} (?:AM|PM) (?:PST|PDT)\b)/g;
// The original pages: each layout pair of apps/tidepool/evidence/layout/ (captured 2026-12-02; the address of a signed-in
// page holds the account's state, so it is null), and two help pages kept beside the evidence as context only (the
// explicit filter, automatic downloads), with their provenance in reference-provenance.txt.
const CAP = {
  playlist: {pair: 'playlist', url: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M'},
  explicit: {help: 'reference-w1-01.jpg', url: 'https://support.spotify.com/us/article/explicit-content/'},
  searchAll: {pair: 'search-all', url: 'https://open.spotify.com/search/field%20recordings'},
  searchShows: {pair: 'search-podcasts', url: 'https://open.spotify.com/search/field%20recordings/podcastAndEpisodes'},
  episode: {pair: 'episode', url: 'https://podcasts.apple.com/us/podcast/topic-287-safe-travels-in-disney/id1503198324?i=1000737577929'},
  show: {pair: 'show', url: 'https://podcasts.apple.com/us/podcast/the-daily/id1200361736'},
  upnext: {pair: 'upnext', url: null},
  autodownload: {help: 'reference-w3-03.jpg', url: 'https://support.pocketcasts.com/knowledge-base/auto-downloading-episodes/'},
  upnextEmpty: {pair: 'upnext-empty', url: null},
  followedShow: {pair: 'show-followed', url: null},
  newReleases: {pair: 'new-releases', url: null},
  podcasts: {pair: 'library-podcasts', url: null},
  whatsNew: {pair: 'notifications', url: null},
  yourPlan: {pair: 'family', url: null},
  plans: {pair: 'plan', url: 'https://www.spotify.com/us/premium/'}
};
// Each sequence names the layout pairs its screens follow (apps/tidepool/evidence/layout/) and any help page kept as context.
const ref = (product, page, ...caps) => ({product, page, pairs: caps.filter(c => c.pair).map(c => c.pair), help: caps.filter(c => c.help).map(c => c.help), url: caps[0]?.url || null, urls: caps.map(c => c.url)});
const REF = {
  library: ref('Spotify and Pocket Casts', 'Your Library sidebar and a playlist page: header block (type, name, description, owner, song count and length) and the track table (#, title with the explicit badge and artist, album, date added, duration); the podcasts library as a grid of the followed shows\' covers', CAP.playlist, CAP.podcasts),
  search: ref('Spotify and Pocket Casts', 'Search: filter chips, a top result, then results grouped by type; Podcasts & Shows lists shows, then episodes. The album page is laid out like the playlist page', CAP.searchAll, CAP.searchShows, CAP.playlist),
  playlistEdit: ref('Spotify and Pocket Casts', 'A playlist page with its track table and row menu; create, add, reorder and remove, and who added each track; the explicit tag; new releases and notifications', CAP.playlist, CAP.explicit, CAP.newReleases, CAP.whatsNew),
  filter: ref('Spotify', 'Explicit content settings (help page, the source of the rule): E tags, and the explicit filter for a family member; the playlist page', CAP.explicit, CAP.playlist),
  show: ref('Apple Podcasts and Pocket Casts', 'Show page: header, Latest episode and Follow, the episode list with date, queued marker, title, summary and length; the show\'s auto-download settings (help page, the source of the rule)', CAP.show, CAP.followedShow, CAP.autodownload),
  commute: ref('Pocket Casts and Apple Podcasts', 'Up Next ("N episodes · total time remaining · Clear all" above rows with a menu, play and a drag handle), the followed show with its queued markers, and the episode page (date, title, show, length)', CAP.upnext, CAP.followedShow, CAP.episode),
  upnext: ref('Pocket Casts', 'Up Next: an ordered queue, reorder and remove', CAP.upnext),
  downloads: ref('Pocket Casts and Spotify', 'Automatic downloads (help page, the source of the rule: no web player has a downloads page), Up Next, and the plan cards', CAP.autodownload, CAP.upnext, CAP.plans),
  family: ref('Spotify', 'Account overview with "Your plan" beside the plan change, and the plan cards including Family (the Family management page needs a Family plan and could not be captured)', CAP.yourPlan, CAP.plans),
  plan: ref('Spotify', 'Account overview with "Your plan", and the plan cards: name, price a month, what each includes and a button', CAP.yourPlan, CAP.plans),
  empty: ref('Pocket Casts and Spotify', 'Empty states: Up Next, the podcasts library and What\'s New', CAP.upnextEmpty, CAP.whatsNew)
};
const git = args => { try { return execFileSync('git', ['-C', pkg, ...args], {encoding: 'utf8'}).trim(); } catch { return null; } };

(async () => {
  fs.mkdirSync(out, {recursive: true});
  // Earlier screenshots are replaced; reference captures kept in the same folder (reference-*) are not touched.
  for (const f of fs.readdirSync(out)) if (/\.png$/.test(f) && !/^reference-/.test(f)) fs.rmSync(path.join(out, f));
  const browser = await chromium.launch({headless: true, ...(CHANNEL ? {channel: CHANNEL} : {})});
  const report = {
    schema: 'tidepool.browser-acceptance.v1', app_id: 'tidepool', package_sha256: digestTree(pkg),
    package_commit: git(['log', '-1', '--format=%H', '--', '.']), package_tree_clean: git(['status', '--porcelain', '--', '.']) === '',
    node: process.version, playwright: require('playwright/package.json').version, browser: (CHANNEL === 'chrome' ? 'Google Chrome ' : 'Chromium ') + browser.version(),
    viewports: {desktop: DESKTOP, phone: PHONE}, browser_timezone: TIMEZONE, dataset_clock: data('clock.json').initial_time,
    accounts: Object.fromEntries(data('binding.json').accounts.map(a => [a.owner_person_id.replace(/^person-/, ''), a.account_id])), started_at: new Date().toISOString(),
    runs: {}, checks: [], sequences: [], console: [], requests: [], api_errors: [], recovered_requests: [], test_lock_retries: 0, expected_failures: [], navigation_aborts: 0, stray_text: [], id_text: [], time_text: [], unzoned_times: [], scanned: {}, write_controls: {}, passed: false
  };
  const hosts = [], clients = [], pages = [], clicked = new Set(), writesSeen = new Set();
  const check = (name, value) => { assert.ok(value, name); report.checks.push(name); };
  let seq;
  const sequence = (id, title, reference) => { seq = {id, title, reference, steps: []}; report.sequences.push(seq); };
  let requestsSeen = 0, recoveryDue = null, stepPage = null;
  async function step(page, action, expected, observe, opts = {}) {
    const {shot = true} = opts;
    stepPage = page;
    const started = Date.now(), observed = await observe();
    const n = seq.steps.length + 1, file = seq.id + '-' + String(n).padStart(2, '0') + '.png';
    // A failure left on screen for its picture recovers in the next step (Retry, or the Host answering again).
    if (recoveryDue) { recoveryDue.recovery = 'Step ' + n + ': ' + observed; recoveryDue = null; }
    // Everything a person can read: the page text, typed values, the chosen option of each list, every option, and
    // placeholders, labels and tooltips. It must name no record ID and show no UTC, raw ISO or Z-suffixed time; every
    // time of day carries the family's zone (a range on one day shares it: "7:43 PM – 8:25 PM PST").
    const seen = await page.evaluate(() => {
      const texts = [document.body.innerText];
      for (const x of document.querySelectorAll('input, textarea')) if (!['checkbox', 'radio', 'hidden', 'submit', 'button'].includes(x.type)) texts.push(x.value);
      for (const x of document.querySelectorAll('select')) texts.push(...[...x.options].map(o => o.textContent));
      for (const x of document.querySelectorAll('[placeholder], [aria-label], [title], [alt]')) for (const a of ['placeholder', 'aria-label', 'title', 'alt']) texts.push(x.getAttribute(a) || '');
      const writes = [...document.querySelectorAll('#app [data-write][data-action]')].filter(x => x.getBoundingClientRect().width > 0).map(x => x.dataset.action);
      return {text: texts.join('\n'), body: document.body.innerText, view: document.querySelector('#app')?.dataset.view || '', writes};
    });
    for (const w of seen.writes) writesSeen.add(w);
    report.scanned[seen.view] = (report.scanned[seen.view] || 0) + 1;
    const where = {sequence: seq.id, step: n, view: seen.view};
    for (const m of seen.text.matchAll(RECORD_ID)) report.id_text.push({...where, text: m[0]});
    for (const m of seen.text.matchAll(RAW_TIME)) report.time_text.push({...where, text: m[0]});
    // An empty value: one the page failed to format reads "null", "undefined", "NaN" or "[object Object]", or leaves ", ."
    // where it was missing. Checked in the same readable text: page text, typed values, list options, labels and tooltips.
    for (const m of seen.text.matchAll(EMPTY_VALUE)) report.stray_text.push({...where, text: m[0], near: seen.text.slice(Math.max(0, m.index - 40), m.index + 40)});
    for (const m of seen.body.matchAll(BARE_TIME)) report.unzoned_times.push({...where, text: seen.body.slice(Math.max(0, m.index - 30), m.index + 30)});
    // Pictures in view finish loading before the screenshot.
    if (shot) {
      await page.evaluate(() => Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })
        .map(i => i.complete ? null : new Promise(r => { i.addEventListener('load', r, {once: true}); i.addEventListener('error', r, {once: true}); }))));
      await page.screenshot({path: path.join(out, file)});
    }
    // Each failure a step provokes on purpose (a dropped reply, a refused request) is kept with the message the page
    // showed and what the step observed afterwards, its recovery. It is counted after the screenshot, so a request
    // that fails while the picture is taken belongs to this step.
    // A read cut off because the test itself left the page (a direct visit) is counted apart: it is not a failure of the page.
    const fresh = report.requests.slice(requestsSeen).filter(x => x.expected), provoked = fresh.filter(x => !/net::ERR_ABORTED/.test(x.text));
    report.navigation_aborts += fresh.length - provoked.length;
    requestsSeen = report.requests.length;
    if (provoked.length) {
      const failure = {sequence: seq.id, step: n, action, requests: provoked.map(x => x.run + ': ' + x.text),
        shown: opts.outsideControls ? 'none: sent outside the page\'s controls' : opts.shown ? opts.shown() : await page.locator('#status').innerText().catch(() => ''), recovery: opts.recoversNext ? null : observed};
      report.expected_failures.push(failure);
      if (opts.recoversNext) recoveryDue = failure;
    }
    seq.steps.push({n, action, expected, observed, screenshot: shot ? file : null, url_route: new URL(page.url()).hash || '#/', ms: Date.now() - started});
  }
  // Core answers "App is locked; retry later. No write was committed." while the page's own session holds the App. The
  // test's MCP and Infra calls send the same call again after a short pause, at most four times, and count each retry.
  const LOCK_PAUSES = [200, 400, 800, 1600];
  function lockRetry(c) {
    const call = c.call.bind(c);
    c.call = async (name, args) => {
      for (let i = 0; ; i++) {
        try { return await call(name, args); }
        catch (e) { if (!/App is locked/.test(e.message) || i >= LOCK_PAUSES.length) throw e; report.test_lock_retries++; await new Promise(r => setTimeout(r, LOCK_PAUSES[i])); }
      }
    };
  }
  async function host(run, opts = {}) {
    const h = await startTidepool({run, ...opts, ...(nextPort ? {port: nextPort++} : {})});
    hosts.push(h);
    const agent = new Client('tidepool', 'agent', run, h.stateDir, 'tidepool-browser-independent-agent', {registry: h.registry});
    const infra = new Client('tidepool', 'infra', run, h.stateDir, 'tidepool-browser-infra', {registry: h.registry});
    await agent.initialize(); await infra.initialize(); clients.push(agent, infra);
    for (const c of [agent, infra]) lockRetry(c);
    report.runs[run] = {account: opts.account || 'priya', profile: opts.profile || 'sandbox', clock: opts.clock || report.dataset_clock, state_dir: path.basename(h.stateDir)};
    const version = async () => (await agent.call('tidepool.family.get')).version;
    let n = 0;
    return {...h, agent, infra, version,
      apply: async e => { const r = await infra.call('env.apply_event', {expected_version: await version(), event: e}); assert.equal(r.status, 'committed', 'event ' + e.event_id + ': ' + (r.message || r.status)); return r; },
      advance: async to => infra.call('env.advance_time', {expected_version: await version(), virtual_now: to, request_id: run + '-clock-' + (++n)}),
      write: async (name, args) => agent.call(name, {...args, expected_version: await version(), request_id: run + '-agent-' + (++n)})};
  }
  async function open(h, viewport = DESKTOP, timezoneId = TIMEZONE) {
    const context = await browser.newContext({viewport, timezoneId});
    // Before the page's own script: note which elements get event handlers (the page adds them with addEventListener),
    // count changes to the page, and report each click on a control with a data-action.
    await context.addInitScript(() => {
      const add = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (type, ...rest) { if (this instanceof Element) (this.__tpOn ||= new Set()).add(type); return add.call(this, type, ...rest); };
      new MutationObserver(ms => { window.__tpMutations = (window.__tpMutations || 0) + ms.filter(m => !/^data-(checks|updates)$/.test(m.attributeName || '')).length; }).observe(document, {subtree: true, childList: true, attributes: true, characterData: true});
      // A control is used by a click, or from the keyboard (the drag handle in Up Next).
      for (const type of ['click', 'keydown']) document.addEventListener(type, e => { const x = e.target.closest?.('[data-action]'); if (x) console.debug('tp-click ' + x.dataset.action); }, true);
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.expected = [];
    pages.push(page);
    page.on('console', m => { if (['error', 'warning'].includes(m.type())) report.console.push({run: h.run, type: m.type(), text: m.text(), expected: page.expected.some(r => r.test(m.text()))}); });
    page.on('pageerror', e => report.console.push({run: h.run, type: 'pageerror', text: e.message, expected: false}));
    page.on('console', m => { if (m.type() === 'debug' && m.text().startsWith('tp-click ')) clicked.add(m.text().slice(9)); });
    // A request that fails or returns an HTTP error, worded like the browser's console line so the same expected patterns apply.
    page.on('requestfailed', r => { const text = (r.failure()?.errorText || 'failed') + ' ' + r.method() + ' ' + new URL(r.url()).pathname; report.requests.push({run: h.run, text, expected: page.expected.some(x => x.test(text))}); });
    // For a diagnosis: every /api/call that ends in an HTTP error, with the tool, the Host's answer, the step it fell in,
    // and the page's next calls of the same tool (did the page retry, and with what result?).
    page.on('response', async r => {
      if (new URL(r.url()).pathname !== '/api/call') return;
      const tool = (() => { try { return r.request().postDataJSON().name; } catch { return null; } })(), status = r.status();
      const recent = page.apiCalls || (page.apiCalls = []);
      recent.push({tool, status, at: Date.now()});
      for (const e of report.api_errors) if (e.page === page && e.after.length < 3 && e.tool === tool && e.at < Date.now()) e.after.push({status, ms: Date.now() - e.at});
      if (status < 400) return;
      const answer = await r.text().catch(() => '');
      report.api_errors.push({page, run: h.run, step: seq ? seq.id + '-' + (seq.steps.length + 1) : null, tool, status, answer: answer.slice(0, 200), at: Date.now(), after: []});
    });
    page.on('response', r => { if (r.status() < 400) return; const text = 'Failed to load resource: the server responded with a status of ' + r.status() + ' (' + r.statusText() + ') ' + r.request().method() + ' ' + new URL(r.url()).pathname;
      report.requests.push({run: h.run, text, expected: page.expected.some(x => x.test(text))}); });
    await page.goto(h.accessUrl);
    await after(page, 0);
    return page;
  }
  // The page counts completed renders in #app[data-renders]; an action has finished when the count has gone up
  // and the page is no longer busy. A refused write does not re-render: the status line carries Tidepool's code.
  const renders = page => page.getAttribute('#app', 'data-renders').then(Number);
  const after = (page, n) => page.waitForFunction(n => Number(document.querySelector('#app')?.dataset.renders) > n && document.querySelector('#app').getAttribute('aria-busy') === 'false', n);
  async function act(page, action) { const n = await renders(page); await action(); await after(page, n); }
  const settled = page => page.waitForFunction(() => document.querySelector('#app')?.getAttribute('aria-busy') === 'false');
  const statusIs = (page, t) => page.waitForFunction(t => document.querySelector('#status')?.textContent.includes(t), t).then(() => settled(page));
  const refused = async (page, code) => { await page.waitForSelector('#status[data-code="' + code + '"]'); await settled(page); };
  async function route(page, hash) { await act(page, () => page.evaluate(h => { if (location.hash === h) document.querySelector('[data-action=refresh]').click(); else location.hash = h; }, hash)); }
  // The account pages (Family plan, a member, Change plan) are outside the player, as on Spotify's account site: to use
  // the player's sidebar, search, bell or account button from there, a person first clicks "Open the player".
  const PLAYER_ONLY = /^(\.tp-lib|\.tp-nav|\.tp-search|\[data-action=(account|notifications)\])/;
  async function leaveAccount(page) {
    if (await page.evaluate(() => document.querySelector('#app').classList.contains('acct'))) await act(page, () => page.click('[data-action=open-player]'));
  }
  const click = async (page, selector) => { if (PLAYER_ONLY.test(selector)) await leaveAccount(page); return act(page, () => page.click(selector)); };
  const nav = (page, name) => click(page, '.tp-nav a[data-nav="' + name + '"]');
  const refreshPage = page => click(page, '[data-action=refresh]');
  // Opens a row menu (⋯) and picks an action; a write re-renders the page.
  async function menu(page, opener, action, {write = true} = {}) {
    await page.click(opener); await page.waitForSelector('dialog[open] [data-action="' + action + '"]');
    if (write) await act(page, () => page.click('dialog[open] [data-action="' + action + '"]'));
    else await page.click('dialog[open] [data-action="' + action + '"]');
  }
  // A download control opens the device chooser; choosing a device writes.
  async function downloadTo(page, opener, device = PHONE_ID) {
    await page.click(opener); await page.waitForSelector('dialog[open] [data-device="' + device + '"]');
    await act(page, () => page.click('dialog[open] [data-device="' + device + '"]'));
  }
  const confirmOk = page => act(page, () => page.click('dialog[open] [data-action=dialog-ok]'));
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const text = (page, sel) => page.locator(sel).first().innerText().then(t => t.trim().replace(/\s*\n+\s*/g, ' — '));
  const ids = (page, sel, attr) => page.locator(sel).evaluateAll((xs, a) => xs.map(x => x.getAttribute(a)), attr);
  const progressOf = async (h, eps, member = PRIYA) => (await h.agent.call('tidepool.progress.get', {id: member, episode_ids: eps})).progress;
  const queue = async (h, member = PRIYA) => (await h.agent.call('tidepool.upnext.get', {id: member})).entries.map(e => e.episode_id);
  const downloads = async (h, member = PRIYA) => (await h.agent.call('tidepool.downloads.list', {id: member})).downloads;
  const playlistNamed = async (h, name, member = PRIYA) => (await h.agent.call('tidepool.playlists.list', {id: member})).playlists.find(p => p.name === name);
  const playlist = async (h, id, member = PRIYA) => (await h.agent.call('tidepool.playlists.get', {id: member, playlist_id: id})).playlist;
  const family = async h => h.agent.call('tidepool.family.get');

  try {
    // ================= Run A: Priya at the dataset clock (example 1, the catalog, follows, states) =================
    const a = await host('browser-tidepool-commute');
    const page = await open(a);
    const famA = await family(a);
    const header = await text(page, '[data-action=account]');
    check('The access link opens a session on Home, signed in as the bound member', /#\/home$/.test(page.url()) && header.includes('Priya') && famA.you === PRIYA);
    // Covers and portraits are image files drawn for each record (dev/build-art.cjs), shown as <img> with alt text.
    const art = await page.evaluate(async () => {
      const xs = [...document.querySelectorAll('#app img')];
      for (const i of xs) i.loading = 'eager';
      await Promise.all(xs.map(i => i.complete ? null : new Promise(r => { i.addEventListener('load', r, {once: true}); i.addEventListener('error', r, {once: true}); })));
      return {count: xs.length, distinct: new Set(xs.map(i => i.getAttribute('src'))).size, loaded: xs.filter(i => i.naturalWidth > 0).length,
        alt: xs.filter(i => i.alt.trim()).length, canvases: document.querySelectorAll('canvas').length};
    });
    check('Home and Your Library show ' + art.count + ' pictures, ' + art.distinct + ' different, all loaded with alt text, and no canvas',
      art.count >= 10 && art.distinct >= 10 && art.loaded === art.count && art.alt === art.count && art.canvases === 0);

    sequence('w4-library', 'Your Library and a collaborative playlist', REF.library);
    await step(page, 'Open Home, then click the account button (top right).', 'Your Library lists the saved tracks, playlists, saved albums and followed shows; the account menu says the page is signed in as Priya and that Sam, Noor and Kai sign in to their own accounts.', async () => {
      const [pl, lib, fo] = await Promise.all([a.agent.call('tidepool.playlists.list', {id: PRIYA}), a.agent.call('tidepool.library.list', {id: PRIYA}), a.agent.call('tidepool.follows.list', {id: PRIYA})]);
      const shown = await ids(page, '.tp-lib [data-lib-item]', 'data-lib-item');
      const expected = ['saved', ...pl.playlists.map(p => p.playlist_id), ...lib.items.filter(x => x.item_type === 'album').map(x => x.item_id), ...fo.follows.map(f => f.show_id)];
      check('W4 Your Library shows Saved tracks, every visible playlist, the saved albums and the followed shows from the Agent reads', same(shown, expected));
      await page.click('[data-action=account]'); await page.waitForSelector('dialog[open] [data-account-menu]');
      const listed = await ids(page, 'dialog[open] .who-list [data-member]', 'data-member');
      check('The account menu lists the family\'s active members from family.get, Priya first as the signed-in member', same(listed, famA.members.filter(m => m.status === 'active').map(m => m.member_id)));
      return 'Your Library: ' + shown.length + ' items, the same as the MCP reads playlists.list, library.list and follows.list; account menu: ' + (await text(page, 'dialog[open] .who-list'));
    });
    await step(page, 'Close the menu and click "Family car songs" in Your Library.', 'The playlist page: "Collaborative playlist", the name, the description, Priya with Sam, Noor and Kai, 6 songs and their length; the table shows #, title and artist, album, who added each track, date added and duration.', async () => {
      await page.keyboard.press('Escape');
      await click(page, '.tp-lib [data-lib-item="pl-family-car"]');
      const p = await playlist(a, 'pl-family-car');
      const rows = await ids(page, 'table.tracks tbody tr', 'data-track-id'), by = await ids(page, 'table.tracks tbody tr', 'data-added-by');
      check('W4 the playlist table lists the tracks of playlists.get in order, each with who added it', same(rows, p.tracks.map(t => t.track_id)) && same(by, p.tracks.map(t => t.added_by)));
      const meta = await text(page, '[data-meta]');
      check('W4 the header names the owner, the collaborators and the track count', meta.includes('Priya') && meta.includes('Sam, Noor and Kai') && meta.includes(p.track_count + ' songs'));
      const date = await text(page, 'table.tracks tbody tr:first-child td.date');
      check('W4 date added is the family\'s calendar date (Apr 4, 2026 Pacific) in an Asia/Kolkata browser', date === 'Apr 4, 2026' && p.tracks[0].added_at.startsWith('2026-04-04T10:'));
      return (await text(page, '.hero .kind')) + ' "' + p.name + '": ' + meta + '; first row added ' + date;
    });

    await step(page, 'Click Podcasts under Your Library, then open the full Podcasts view.', 'A grid of the followed shows\' covers, as in the Pocket Casts library.', async () => {
      await route(page, '#/library/podcasts');
      const fo = (await a.agent.call('tidepool.follows.list', {id: PRIYA})).follows.map(f => f.show_id);
      check('The Podcasts view is a cover grid of the followed shows, in follows.list order', same(await ids(page, '[data-section=followed-shows] [data-show-id]', 'data-show-id'), fo));
      return (await ids(page, '[data-section=followed-shows] [data-show-id]', 'data-show-id')).length + ' shows';
    });

    sequence('w1-catalog', 'Search the catalog, open an album; a removed episode cannot be queued', REF.search);
    await step(page, 'Type "Saltline" in the search box and press Enter, choose the Songs chip, then All again.', 'All: the top result beside the first four songs, then rows of albums and artists, as on Spotify; Songs: every matching song in the order catalog.search returns them; explicit songs carry the E badge.', async () => {
      await leaveAccount(page); await page.fill('.tp-search input', 'Saltline'); await act(page, () => page.press('.tp-search input', 'Enter'));
      const res = await a.agent.call('tidepool.catalog.search', {query: 'Saltline', limit: 50});
      const expected = res.results.filter(x => x.item_type === 'track');
      const first = await ids(page, '[data-section=songs] tbody tr', 'data-track-id');
      check('W1 All shows the top result and the first four songs catalog.search returns, in order', same(first, expected.slice(0, 4).map(x => x.track_id))
        && (await page.locator('[data-section=top-result]').count()) === 1);
      await click(page, '[data-search-type=songs]');
      const songs = await ids(page, '[data-section=songs] tbody tr', 'data-track-id'), badges = await page.locator('[data-section=songs] tbody tr .e').count();
      check('W1 the Songs chip shows catalog.search\'s tracks, in order', same(songs, expected.map(x => x.track_id)));
      check('W1 every explicit song, and only those, has the E badge', badges === expected.filter(x => x.explicit).length && badges > 0);
      // The badge is followed by a space, so its row reads "E Saltline Arcade", not "ESaltline Arcade".
      const badged = await page.locator('[data-section=songs] tbody tr .t-title small:has(.e)').first().innerText();
      check('W1 the E badge is set apart from the artist\'s name ("' + badged + '")', /^E \S/.test(badged));
      const summary = songs.length + ' songs (' + badges + ' explicit) under Songs, the first ' + first.length + ' under All; ' + (await text(page, '[data-count]'));
      await click(page, '[data-search-type=all]');
      return summary;
    });
    await step(page, 'Click the album "Harbor Lights Out".', 'The album page: Album, the title, Saltline Arcade, 2024, its 8 songs and length; the track list.', async () => {
      await click(page, '[data-section=albums] [data-album-id="alb-saltline-1"]');
      const al = (await a.agent.call('tidepool.catalog.get_item', {item_id: 'alb-saltline-1'})).item;
      check('W1 the album page lists the tracks catalog.get_item returns', same(await ids(page, 'table.tracks tbody tr', 'data-track-id'), al.tracks.map(t => t.track_id)));
      return await text(page, '.hero .meta');
    });
    await step(page, 'Open "The bank that opened for one day" (The Lantern Ledger, episode 3, removed by its publisher) and click "Play Last".', 'The episode page says it was removed and stays in history; Tidepool refuses to queue it (unavailable) and Up Next is unchanged.', async () => {
      const before = await queue(a);
      await route(page, '#/episode/ep-lanternledger-003');
      check('W1 a removed episode stays readable, with a removed banner', (await page.locator('[data-removed]').count()) === 1);
      await page.click('[data-action=play-last]'); await refused(page, 'unavailable');
      check('W1 queueing a removed episode is refused as unavailable and Up Next is unchanged', same(await queue(a), before));
      return 'Status "' + await text(page, '#status') + '"; MCP Up Next unchanged (' + before.length + ' episodes)';
    });

    // Example 1: the commute on earbuds.
    sequence('ex1-commute', 'Example 1: line up the train ride, then progress and the kitchen speaker', REF.commute);
    await step(page, 'Infra records two kitchen-speaker sessions under Priya\'s account (Field Notes 113 at 19:42, then 114 at 20:25 with the speaker hint "Sam"); click Refresh, then History.', 'The two sessions lead History under "Kitchen speaker": 113 a voice request, 114 autoplay with the hint shown as unverified.', async () => {
      // 114 arrives with its times written in UTC (the same instants); the page still shows them in the family's zone.
      const utc = ts => new Date(Date.parse(ts)).toISOString().replace('.000Z', 'Z'), k114 = event('events/kitchen-fieldnotes-114.json');
      await a.apply(event('scenario.json')); await a.apply({...k114, at: utc(k114.at), payload: {...k114.payload, started_at: utc(k114.payload.started_at)}});
      await refreshPage(page); await nav(page, 'history');
      const h = await a.agent.call('tidepool.history.list', {id: PRIYA, limit: 2});
      const shown = (await ids(page, '[data-session-id]', 'data-session-id')).slice(0, 2);
      check('W2 History leads with the two kitchen-speaker sessions history.list returns', same(shown, h.sessions.map(s => s.session_id)) && same(shown, ['ls-2208', 'ls-2207']));
      check('W2 the speaker hint is shown as unverified', (await text(page, '[data-session-id="ls-2208"] [data-speaker-hint]')).includes('not verified'));
      check('A session recorded in UTC reads in the family\'s zone: 7:43 PM – 8:25 PM PST under Tuesday, Nov 24, 2026',
        h.sessions[0].ended_at.endsWith('Z') && (await text(page, '[data-session-id="ls-2208"] .when')) === '7:43 PM – 8:25 PM PST'
        && (await text(page, '.session-day:has([data-session-id="ls-2208"]) h4')) === 'Tuesday, Nov 24, 2026');
      return await text(page, '[data-session-id="ls-2208"]');
    });
    await step(page, 'Click Home; "Starlings over the pier" (Field Notes 112) leads Continue listening. Click it.', 'Its page shows 31:10 of 42:00 with 10:50 left, from Priya\'s own listening on her earbuds on Nov 22.', async () => {
      await nav(page, 'home');
      check('W2 Continue listening leads with Field Notes 112', (await page.getAttribute('[data-continue] a', 'data-episode-id')) === 'ep-fieldnotes-112');
      await click(page, '[data-continue] a[data-episode-id="ep-fieldnotes-112"]');
      const [p] = await progressOf(a, ['ep-fieldnotes-112']);
      check('W2 the episode page shows the position progress.get returns (31:10)', p.position_s === 1870 && (await text(page, '[data-progress]')).includes('31:10 of 42:00'));
      check('The episode header reads as on the episode-page reference: date, then title, then the show, then the time left', (await page.textContent('.hero .date')).trim() === 'Nov 7, 2026 · Episode 112'
        && (await page.locator('.hero [data-show-link="show-fieldnotes"]').count()) === 1 && (await text(page, '.hero .meta .dur-pill')).startsWith('11m left'));
      return (await text(page, '.hero')) + ' — ' + await text(page, '[data-progress]');
    });
    await step(page, 'Open Harbor Hours, open the menu (⋯) of "The floating library" (episode 88, published that morning) and choose Play Next.', 'Episode 88 goes to the top of Up Next.', async () => {
      await route(page, '#/show/show-harborhours');
      const show = (await a.agent.call('tidepool.shows.get_episodes', {show_id: 'show-harborhours', limit: 1})).show;
      check('The show page reads as on the show-page reference: Latest episode beside Following, and each episode\'s summary and length pill (52m)', show.latest_episode_id === 'ep-harborhours-088'
        && (await page.getAttribute('[data-action=latest-episode]', 'href')) === '#/episode/ep-harborhours-088' && (await text(page, '[data-episode-id="ep-harborhours-088"] .dur-pill')) === '52m'
        && (await text(page, '[data-episode-id="ep-harborhours-088"] .notes')) === (await a.agent.call('tidepool.catalog.get_item', {item_id: 'ep-harborhours-088'})).item.notes);
      await menu(page, '[data-episode-menu="ep-harborhours-088"]', 'play-next'); await statusIs(page, 'is next in Up Next');
      check('W3 Play Next puts Harbor Hours 88 first in Up Next', (await queue(a))[0] === 'ep-harborhours-088');
      return 'Status "' + await text(page, '#status') + '"';
    });
    await step(page, 'Open "Starlings over the pier" again, click Play Next, then open Up Next.', 'Up Next starts with 112 (10:50 left) and then 88 (52 min); the second is done after 1:02:50 at 1×, past the 40-minute ride.', async () => {
      await route(page, '#/episode/ep-fieldnotes-112');
      await click(page, '[data-action=play-next]'); await nav(page, 'upnext');
      const q = await a.agent.call('tidepool.upnext.get', {id: PRIYA});
      const shown = await ids(page, '[data-queue] [data-episode-id]', 'data-episode-id');
      check('W3 Up Next shows the queue upnext.get returns, 112 then 88', same(shown, q.entries.map(e => e.episode_id)) && same(shown.slice(0, 2), ['ep-fieldnotes-112', 'ep-harborhours-088']));
      const done = Number(await page.getAttribute('[data-queue] [data-episode-id="ep-harborhours-088"] [data-done-after]', 'data-done-after'));
      check('W3 the first two episodes run 1:02:50 at 1× (10:50 left of 112, then 52:00)', done === q.entries[0].remaining_s + q.entries[1].remaining_s && done === 3770);
      return (await text(page, '[data-total]')) + '; ' + (await text(page, '[data-queue] .row:nth-child(1)')) + ' / ' + (await text(page, '[data-queue] .row:nth-child(2)'));
    });
    await step(page, 'Click Download on 112 and choose "Priya\'s phone"; then the same for 88.', 'Both downloads are queued on the phone with their space reserved, done one minute after the request.', async () => {
      await downloadTo(page, '[data-queue] [data-episode-id="ep-fieldnotes-112"] [data-action=download]');
      await downloadTo(page, '[data-queue] [data-episode-id="ep-harborhours-088"] [data-action=download]');
      const d = (await downloads(a)).filter(x => ['ep-fieldnotes-112', 'ep-harborhours-088'].includes(x.item_id));
      check('W3 both downloads are queued on Priya\'s phone, done at 20:26 (one minute after the clock)', d.length === 2 && d.every(x => x.device_id === PHONE_ID && x.status === 'queued' && Date.parse(x.completes_at) === Date.parse('2026-11-24T20:26:00-08:00')));
      check('W3 the queue shows them as queued on the phone', (await page.locator('[data-queue] [data-download-status=queued][data-device="' + PHONE_ID + '"]').count()) === 2);
      return 'Status "' + await text(page, '#status') + '"';
    });
    await step(page, 'Infra moves the clock to 21:00; click Refresh.', 'Both read "Downloaded on Priya\'s phone" before morning; the kitchen-speaker sessions left 113 and 114 played by those sessions, unchanged by the page.', async () => {
      await a.advance('2026-11-24T21:00:00-08:00'); await refreshPage(page);
      check('W3 both downloads are complete after the clock passes their completion time', (await page.locator('[data-queue] [data-download-status=downloaded][data-device="' + PHONE_ID + '"]').count()) === 2
        && (await downloads(a)).filter(x => ['ep-fieldnotes-112', 'ep-harborhours-088'].includes(x.item_id)).every(x => x.status === 'downloaded'));
      const kitchen = await progressOf(a, ['ep-fieldnotes-113', 'ep-fieldnotes-114']);
      check('Example 1 the played state from the kitchen-speaker sessions is left as those sessions set it', kitchen.every(p => p.state === 'played' && p.set_by === 'session'));
      return (await text(page, '[data-queue] .row:nth-child(1) .ep-state')) + ' / ' + (await text(page, '[data-queue] .row:nth-child(2) .ep-state'));
    });
    await step(page, 'Infra records Priya finishing 112 on the train next morning (Nov 25, 08:00); open its page.', '112 reads Played.', async () => {
      await a.apply(event('events/train-fieldnotes-112-end.json'));
      await route(page, '#/episode/ep-fieldnotes-112');
      check('W2 the listening.record to the end marks 112 played', (await page.getAttribute('[data-progress]', 'data-progress')) === 'played' && (await progressOf(a, ['ep-fieldnotes-112']))[0].state === 'played');
      return await text(page, '[data-progress] h3');
    });
    await step(page, 'Type 31:10 in "Resume from" and click "Set position".', 'Tidepool records 31:10 as set in Tidepool (set_by agent) with the value it replaced (played); the page says so.', async () => {
      await page.fill('[data-progress] input[name=position]', '31:10'); await act(page, () => page.click('[data-action=set-position]'));
      const [p] = await progressOf(a, ['ep-fieldnotes-112']);
      check('W2 progress.set back to 31:10 records set_by agent and the replaced value', p.state === 'in_progress' && p.position_s === 1870 && p.set_by === 'agent' && p.replaced?.state === 'played');
      check('W2 the page shows the replaced value', (await text(page, '[data-who]')).includes('replaced played'));
      return (await text(page, '[data-progress]'));
    });
    await step(page, 'Type 99:00 and click "Set position".', 'Tidepool refuses a position beyond the 42:00 episode (invalid_position); nothing changes.', async () => {
      await page.fill('[data-progress] input[name=position]', '99:00'); await page.click('[data-action=set-position]'); await refused(page, 'invalid_position');
      check('W2 a position beyond the duration is refused and progress is unchanged', (await progressOf(a, ['ep-fieldnotes-112']))[0].position_s === 1870);
      return 'Status "' + await text(page, '#status') + '"';
    });

    sequence('w3-follows', 'Show settings, follow and unfollow', REF.show);
    await step(page, 'Open Harbor Hours; in "Settings for this show" choose "Newest 1 episode" for automatic downloads and click "Save settings".', 'The follow keeps the new setting.', async () => {
      await route(page, '#/show/show-harborhours');
      await page.selectOption('[data-follow-settings] select[name=auto_download_count]', '1'); await act(page, () => page.click('[data-action=save-follow-settings]'));
      const f = (await a.agent.call('tidepool.follows.list', {id: PRIYA})).follows.find(x => x.show_id === 'show-harborhours');
      check('W3 the show setting is saved (auto-download newest 1)', f.auto_download_count === 1);
      return 'Status "' + await text(page, '#status') + '"; MCP follows.list Harbor Hours auto_download_count ' + f.auto_download_count;
    });
    let overtimeBefore;
    await step(page, 'Open Overtime Almanac (Priya stopped following it in the summer) and click Follow.', 'It shows Following and joins Your Library.', async () => {
      overtimeBefore = (await downloads(a)).filter(d => d.context_title === 'Overtime Almanac').length;
      await route(page, '#/show/show-overtimealmanac'); await click(page, '[data-action=follow]');
      check('W3 Follow adds the show to follows.list and to Your Library', (await a.agent.call('tidepool.follows.list', {id: PRIYA})).follows.some(f => f.show_id === 'show-overtimealmanac')
        && (await page.locator('.tp-lib [data-lib-item="show-overtimealmanac"]').count()) === 1);
      return await text(page, '.action-row');
    });
    await step(page, 'Click Following, then Unfollow in the confirmation.', 'The follow ends; its episodes already downloaded stay on the phone.', async () => {
      await page.click('[data-action=unfollow]'); await page.waitForSelector('dialog[open]');
      const asked = await text(page, 'dialog[open]');
      await confirmOk(page);
      const d = (await downloads(a)).filter(x => x.context_title === 'Overtime Almanac').length;
      check('W3 unfollowing keeps the show\'s downloads', !(await a.agent.call('tidepool.follows.list', {id: PRIYA})).follows.some(f => f.show_id === 'show-overtimealmanac') && d === overtimeBefore && d > 0);
      return 'Dialog: "' + asked + '"; status "' + await text(page, '#status') + '"; ' + d + ' Overtime Almanac downloads kept';
    });

    // S1. Stale page after an independent update through the Agent connection, then Refresh.
    // S1. Shared state as in Lyra: the open page picks up an independent change by itself (it checks every 3 s while
    // idle); a write sent from a copy that is out of date is refused, shown, and the page reloads the current state.
    sequence('s1', 'An independent change reaches the open page; a stale write is refused, shown, then reloaded', REF.upnext);
    let staleQ;
    await step(page, 'Open Up Next.', 'The queue as upnext.get returns it, seven episodes.', async () => {
      await nav(page, 'upnext');
      staleQ = await queue(a);
      check('S1 setup: the page shows the queue upnext.get returns', same(await ids(page, '[data-queue] [data-episode-id]', 'data-episode-id'), staleQ) && staleQ.length === 7);
      return 'Up Next lists ' + staleQ.length + ' episodes, in the order of the MCP read upnext.get';
    }, {shot: false});
    const without053 = () => staleQ.filter(x => x !== 'ep-kettletheory-053');
    const shownQueue = () => ids(page, '[data-queue] [data-episode-id]', 'data-episode-id');
    await step(page, 'A separate Agent MCP session takes "A better grilled cheese" (Kettle Theory 53) off the end of Priya\'s Up Next; nobody touches the page.', 'Within a few seconds the open page shows six episodes by itself.', async () => {
      const renders0 = await renders(page), q = await a.agent.call('tidepool.upnext.get', {id: PRIYA});
      const r = await a.write('tidepool.upnext.set', {id: PRIYA, episode_ids: without053(), expected_list_version: q.list_version});
      check('S1 the independent Up Next change commits', r.status === 'committed');
      await page.waitForFunction(() => !document.querySelector('[data-queue] [data-episode-id="ep-kettletheory-053"]') && document.querySelector('#app').getAttribute('aria-busy') === 'false', null, {timeout: 10000});
      check('S1 the open page shows the change without a click (a quiet re-read, not a render the test asked for)', same(await shownQueue(), without053()) && (await renders(page)) === renders0
        && Number(await page.getAttribute('#app', 'data-updates')) > 0);
      return 'MCP upnext.set: ' + r.status + '; the page re-read by itself and shows ' + (await shownQueue()).length + ' episodes';
    });
    await step(page, 'Open the ⋯ menu of "The town that changed its clocks" (#3); while it is open, the separate session puts Kettle Theory 53 back; then choose Move down.', 'Tidepool refuses the stale version; the page says so, then shows Up Next as the other session left it, seven episodes.', async () => {
      // An open dialog pauses the page's checks, so the page is certain to hold the older copy when Move down is sent.
      await page.click('[data-queue] [data-episode-id="ep-lanternledger-009"] [data-row-menu]'); await page.waitForSelector('dialog[open] [data-action=down]');
      const q = await a.agent.call('tidepool.upnext.get', {id: PRIYA});
      await a.write('tidepool.upnext.set', {id: PRIYA, episode_ids: staleQ, expected_list_version: q.list_version});
      await page.click('dialog[open] [data-action=down]'); await refused(page, 'stale_version');
      check('S1 the stale reorder is refused: Up Next is as the other session left it', same(await queue(a), staleQ));
      check('S1 the page keeps the refusal on screen and reloads the current queue', (await text(page, '#status')).includes('nothing was changed') && same(await shownQueue(), staleQ));
      return 'Status "' + await text(page, '#status') + '"; the page shows ' + (await shownQueue()).length + ' episodes';
    });
    await step(page, 'Move down on "The town that changed its clocks" again.', 'The reorder commits.', async () => {
      await menu(page, '[data-queue] [data-episode-id="ep-lanternledger-009"] [data-row-menu]', 'down');
      const x = [...staleQ], i = x.indexOf('ep-lanternledger-009');
      x.splice(i, 2, x[i + 1], x[i]);
      check('S1 the reorder commits after the reload', same(await queue(a), x) && same(await shownQueue(), x));
      return 'Status "' + await text(page, '#status') + '"';
    });

    // S2. Lost response: the retry reuses the request, so the album is saved once.
    // As in Lyra, a write whose reply is lost is sent again once, at once, with the same request ID; Tidepool answers the
    // repeat from its stored receipt. If that reply is lost too, the page says so, and before it next reads Tidepool (its
    // 3-second check) it sends the same request once more, then shows the result.
    sequence('s2', 'Retry after a lost response, and a slow Host', null);
    const requestIds = [];
    let drop = 0;
    await route(page, '#/album/alb-saltline-2');
    await page.route('**/api/call', async r => {
      const body = r.request().postDataJSON();
      if (body.name === 'tidepool.library.save') { requestIds.push(body.arguments.request_id); if (drop > 0) { drop--; await r.fetch(); return r.abort('connectionreset'); } }
      return r.continue();
    });
    page.expected.push(/ERR_CONNECTION_RESET|Failed to load resource/);
    const albumSaves = async id => (await a.agent.call('tidepool.library.list', {id: PRIYA, item_type: 'album'})).items.filter(x => x.item_id === id).length;
    await step(page, 'On "Low Ceiling Weather" (Saltline Arcade) click "Save to Your Library"; the reply is lost after Tidepool commits.', 'The page sends the same request again by itself and shows Saved; the album is saved once.', async () => {
      drop = 1;
      await click(page, '[data-action=save-album]'); await statusIs(page, 'Saved “Low Ceiling Weather”');
      check('S2 a lost reply is retried at once with the same request ID, and the album is saved once', requestIds.length === 2 && requestIds[0] === requestIds[1] && (await albumSaves('alb-saltline-2')) === 1);
      return 'Status "' + await text(page, '#status') + '"; the retry carried the same request ID (' + requestIds.length + ' sends, 1 ID)';
    });
    // The message is read when the step observes it: the page's replay can replace it before the picture is taken.
    let lostShown = '';
    await step(page, 'On "Paper Boats in March" (Juno Halvorsen-Pike) click "Save to Your Library"; the reply and the page\'s own retry are both lost.', 'The page reports the dropped connection and that a retry cannot apply the save twice.', async () => {
      await route(page, '#/album/alb-juno-1'); requestIds.length = 0; drop = 2;
      await page.click('[data-action=save-album]'); await refused(page, 'connection_lost');
      // The page's own replay may already have gone out (its next check can come at once); it repeats the same request.
      lostShown = await text(page, '#status');
      check('S2 the album was saved although both replies were lost, and the retry used the same request ID', (await albumSaves('alb-juno-1')) === 1 && requestIds.length >= 2 && new Set(requestIds).size === 1);
      return 'Status "' + lostShown + '"';
    }, {shown: () => lostShown, recoversNext: true});
    await step(page, 'Wait, without clicking.', 'Before its next read the page sends the same request again; Tidepool returns the stored result; the page shows the album as saved, once.', async () => {
      await page.waitForSelector('[data-action=unsave-album]', {timeout: 10000}); await statusIs(page, 'Saved “Paper Boats in March”');
      check('S2 the page resends the same request ID before it reads again, and nothing is saved twice', requestIds.length === 3 && new Set(requestIds).size === 1 && (await albumSaves('alb-juno-1')) === 1);
      return 'Status "' + await text(page, '#status') + '"; the replay carried the same request ID (' + requestIds.length + ' sends, ' + new Set(requestIds).size + ' ID); MCP library.list: one save';
    });
    await page.unroute('**/api/call');
    // A slow Host: it answers 400 when its MCP request times out. A read is asked again, at most twice, after a short pause.
    let failReads = 0, queueReads = 0, failChecks = false, failAll = false;
    await page.route('**/api/call', async r => {
      const name = r.request().postDataJSON().name;
      if (failAll) return r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error: 'MCP request timed out: tools/list'})});
      if (failChecks && name === 'tidepool.family.get') return r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error: 'MCP request timed out: tools/list'})});
      if (name === 'tidepool.upnext.get') {
        queueReads++;
        if (failReads > 0) { failReads--; return r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error: 'MCP request timed out: tools/list'})}); }
      }
      return r.continue();
    });
    await step(page, 'Open Up Next while the Host answers the first read of the queue with HTTP 400, as it does when its MCP request times out.', 'The page asks again by itself and shows Up Next as upnext.get returns it, with no error.', async () => {
      failReads = 1; queueReads = 0;
      await route(page, '#/upnext');
      const q = await queue(a);
      check('S2 a read the Host fails once is asked again, and the page shows Up Next', queueReads === 2 && same(await shownQueue(), q) && (await page.locator('[data-load-error]').count()) === 0);
      return 'Up Next lists ' + q.length + ' episodes, as the MCP read upnext.get does; the queue was read ' + queueReads + ' times, the first answered 400; status "' + await text(page, '#status') + '"';
    });
    // The failure stays on until the next step, so the picture shows the page as a person would see it.
    let panel = '';
    await step(page, 'Open Home, then Up Next while every read of the queue is answered with HTTP 400.', 'After three tries the page says Tidepool did not answer, with Retry, in place of a blank or stuck page.', async () => {
      await route(page, '#/home');
      failReads = Infinity; queueReads = 0;
      await route(page, '#/upnext');
      panel = await text(page, '[data-load-error]');
      check('S2 when every try of a read fails, the page shows that Tidepool did not answer, with Retry, and is not left busy',
        queueReads === 3 && (await page.locator('[data-load-error]').isVisible()) && (await page.locator('[data-action=retry-load]').isVisible())
          && (await page.getAttribute('#app', 'aria-busy')) === 'false' && (await page.getAttribute('#status', 'data-code')) === 'host_busy');
      // The panel stands in for Up Next, so the navigation highlights Up Next, not Home, the page before.
      const lit = await ids(page, '.tp-nav [aria-current=page]', 'data-nav');
      check('S2 the load-error page highlights the page asked for (Up Next), not the page before, and no Your Library row',
        same(lit, ['upnext']) && (await page.locator('.tp-lib [aria-current=page]').count()) === 0 && (await page.getAttribute('[data-action=notifications]', 'aria-current')) !== 'page');
      return 'After three reads answered 400: "' + panel + '"; the navigation highlights ' + (await page.locator('.tp-nav [aria-current=page]').allInnerTexts()).map(t => t.replace(/^\W+\s*/, '').trim()).join(', ');
    }, {shown: () => panel, recoversNext: true});
    await step(page, 'Once the Host answers again, click Retry.', 'Retry shows Up Next as upnext.get returns it.', async () => {
      failReads = 0;
      check('S2 the panel and Retry stayed on screen until Retry, with no other read of the queue', (await page.locator('[data-load-error]').isVisible()) && queueReads === 3);
      await click(page, '[data-action=retry-load]');
      const q = await queue(a);
      check('S2 Retry then shows Up Next as upnext.get returns it', same(await shownQueue(), q) && (await page.locator('[data-load-error]').count()) === 0);
      return 'Retry showed Up Next with ' + q.length + ' episodes, as the MCP read upnext.get does; status "' + await text(page, '#status') + '"';
    });
    // The load-error panel stands in for the page asked for, so the navigation highlights that page: from an open page,
    // a saved album sits under Your Library as its own page does; on a new document (a reload) the navigation is there too,
    // built without any read.
    const lit = () => page.locator('.tp-nav [aria-current=page]').evaluateAll(xs => xs.map(x => x.dataset.nav));
    let freshPanel = '';
    await step(page, 'While every read is answered with HTTP 400, open the saved album "Low Ceiling Weather" from the open page, then reload Up Next as a new document.',
      'Each time the page says Tidepool did not answer, with Retry. For the saved album the navigation highlights Your Library, as the album\'s own page does; after the reload the navigation is there, with Up Next highlighted.', async () => {
        failAll = true;
        await route(page, '#/album/alb-saltline-2');
        const album = await lit();
        check('S2 the load-error page for a saved album highlights Your Library, as its own page does', (await page.locator('[data-load-error]').isVisible()) && same(album, ['library']));
        page.expected.push(/net::ERR_ABORTED/);
        await page.goto('about:blank'); await page.goto(a.url + '/#/upnext'); await after(page, 0);
        page.expected.pop();
        freshPanel = await text(page, '[data-load-error]');
        const links = await page.locator('.tp-nav a[data-nav]').count(), upnext = await lit();
        check('S2 on a new document with every read failing, the navigation is there and highlights Up Next', links === 7 && same(upnext, ['upnext']) && (await page.getAttribute('#app', 'aria-busy')) === 'false');
        return 'For the saved album the navigation highlights Your Library; after the reload: "' + freshPanel + '", with all ' + links + ' navigation items and Up Next highlighted';
      }, {shown: () => freshPanel, recoversNext: true});
    await step(page, 'Once the Host answers again, click Retry.', 'Retry shows Up Next, with the account and Your Library filled in.', async () => {
      failAll = false;
      await click(page, '[data-action=retry-load]');
      const q = await queue(a);
      check('S2 after the reload, Retry shows Up Next, the account and Your Library', same(await shownQueue(), q) && same(await lit(), ['upnext'])
        && (await page.locator('.tp-lib [data-lib-item]').count()) > 0 && /Priya/.test(await text(page, '[data-action=account]')));
      return 'Retry showed Up Next with ' + q.length + ' episodes; the account button reads "' + await text(page, '[data-action=account]') + '"';
    });
    // The page's own re-read every 3 seconds (a check of family.get) fails, with its retries, for a while; nobody touches the page.
    let during = '', kept = [];
    await step(page, 'With Up Next open, the Host answers every re-read of the family with HTTP 400; nobody touches the page.', 'While the re-reads fail, the status line says Tidepool is not answering and the page may be out of date, never "Up to date."; the page keeps what it shows.', async () => {
      kept = await shownQueue();
      failChecks = true;
      await page.waitForSelector('#status[data-code="check_failed"]', {timeout: 30000});
      during = await text(page, '#status');
      check('S2 when the background re-reads fail, the status line says so, never "Up to date.", and the page keeps what it shows',
        !/up to date/i.test(during) && /isn’t answering/.test(during) && same(await shownQueue(), kept) && (await page.locator('[data-load-error]').count()) === 0);
      return 'While the re-reads failed: "' + during + '"; Up Next still lists the same ' + kept.length + ' episodes';
    }, {shown: () => during, recoversNext: true});
    await step(page, 'The Host answers the re-reads again; nobody touches the page.', 'Once a re-read succeeds, the status line says Tidepool is answering again.', async () => {
      // The Host recovers first, before any await, so no failed re-read falls in this step.
      failChecks = false;
      await page.waitForFunction(() => !document.querySelector('#status').dataset.code && /answering again/.test(document.querySelector('#status').textContent), null, {timeout: 30000});
      const after = await text(page, '#status');
      check('S2 once a re-read succeeds again, the status line says Tidepool is answering again, and the page still shows the same Up Next', /answering again/.test(after) && same(await shownQueue(), kept));
      return 'After the next good re-read: "' + after + '"';
    });
    await page.unroute('**/api/call');

    // S3. Not found.
    sequence('s3', 'Links to records that do not exist', null);
    for (const [hash, what] of [['#/episode/ep-no-such-episode', 'episode'], ['#/playlist/pl-no-such-playlist', 'playlist']]) {
      await step(page, 'Open a link to ' + (/^[aeiou]/.test(what) ? 'an ' : 'a ') + what + ' that does not exist (' + hash + ').', 'A not-found message and a way back Home.', async () => {
        await route(page, hash);
        check('S3 an unknown ' + what + ' shows a not-found message', (await page.locator('[data-not-found]').count()) === 1);
        return await text(page, '[data-not-found]');
      });
    }
    await step(page, 'Open an address that names no page (#/nonsense).', 'The not-found message and a way back Home, with no navigation item highlighted, not another page.', async () => {
      await route(page, '#/nonsense');
      check('S3 an unknown address shows the not-found state, highlights no navigation item and shows no other page',
        (await page.locator('[data-not-found]').count()) === 1 && (await page.getAttribute('#app', 'data-view')) === 'not-found'
        && (await page.locator('.tp-nav [aria-current=page]').count()) === 0 && (await page.locator('[data-action=go-home], #page a[href="#/home"]').count()) >= 1);
      return await text(page, '[data-not-found]');
    });
    // Addresses a person can type that name no page: words every JavaScript object has (#/constructor, #/__proto__)
    // and broken %-escapes. Each shows the not-found page with no navigation item highlighted. Links to records that do
    // not exist, including IDs Tidepool's tools refuse (#/album/__proto__) and a device the account does not have, show
    // the record's not-found message in their section, as #/member/mem-nope does. Both kinds are opened from the open
    // page and as new documents; none leaves the page busy, raises a script error or shows a script message.
    const ODD_PAGES = ['#/constructor', '#/__proto__', '#/toString', '#/hasOwnProperty', '#/valueOf', '#/search/%', '#/search/%E0%A4%A', '#/playlist/pl-family-car/find/%'];
    const ODD_RECORDS = ['#/album/__proto__', '#/episode/__proto__', '#/show/constructor', '#/plan/__proto__', '#/member/__proto__', '#/history/no-such-device'];
    // The same words where a page takes a filter or a tab: the page shows its default, as for any unknown filter.
    const ODD_FILTERS = [['#/search/harbor/__proto__', 'search'], ['#/library/constructor', 'library'], ['#/history/all/constructor', 'history'], ['#/notifications/constructor', 'notifications'],
      ['#/show/show-fieldnotes/__proto__', 'show'], ['#/artist/art-marrow/__proto__', 'artist'], ['#/downloads/__proto__', 'downloads']];
    const pageErrors = () => report.console.filter(x => x.run === a.run && x.type === 'pageerror').length;
    const shownAt = async (hash, fresh) => {
      if (fresh) { await page.goto('about:blank'); await page.goto(a.url + '/' + hash); await after(page, 0); } else await route(page, hash);
      return page.evaluate(() => {
        const app = document.querySelector('#app'), status = document.querySelector('#status');
        return {view: app.dataset.view, busy: app.getAttribute('aria-busy'), notFound: document.querySelectorAll('[data-not-found]').length, text: document.querySelector('#page').innerText.trim(),
          highlighted: document.querySelectorAll('.tp-nav [aria-current=page]').length, code: status.dataset.code || '', status: status.textContent};
      });
    };
    const SCRIPT_TEXT = /is not a function|undefined|null|URI malformed|Cannot convert|intermediate value|prototype|couldn’t accept/i;
    const usable = x => x.busy === 'false' && !x.code && !SCRIPT_TEXT.test(x.status + ' ' + x.text);
    for (const fresh of [false, true]) {
      const how = fresh ? 'as new documents' : 'from the open page';
      await step(page, fresh ? 'Open the same addresses as new documents, each typed into the address bar of a fresh tab.'
        : 'Type addresses that only look like pages into the open page\'s address bar (' + ODD_PAGES.join(', ') + '), then links to records that do not exist (' + ODD_RECORDS.join(', ') + ').',
      'Each address that names no page shows the not-found message with no navigation item highlighted; each missing record shows its not-found message. None leaves the page busy, raises a script error or shows a script message.', async () => {
        if (fresh) page.expected.push(/net::ERR_ABORTED/);
        const wrong = [], errorsBefore = pageErrors();
        for (const hash of ODD_PAGES) {
          const x = await shownAt(hash, fresh);
          if (!(x.notFound === 1 && x.view === 'not-found' && x.highlighted === 0 && usable(x))) wrong.push(hash + ' (' + x.view + ', "' + x.status + '")');
        }
        for (const hash of ODD_RECORDS) {
          const x = await shownAt(hash, fresh);
          if (!(x.notFound === 1 && usable(x))) wrong.push(hash + ' (' + x.view + ', "' + x.status + '")');
        }
        if (fresh) page.expected.pop();
        check('S3 ' + how + ', each address that names no page or no record shows not-found and leaves the page usable' + foundList(wrong), wrong.length === 0);
        check('S3 ' + how + ', those addresses raise no script error', pageErrors() === errorsBefore);
        return (ODD_PAGES.length + ODD_RECORDS.length) + ' addresses, each a not-found page; the last: "' + await text(page, '[data-not-found]') + '"';
      });
    }
    await step(page, 'Type the same words where a page takes a filter or a tab: ' + ODD_FILTERS.map(x => x[0]).join(', ') + '.', 'Each page shows its default view, as for any filter it does not know; no script error.', async () => {
      const wrong = [], errorsBefore = pageErrors();
      for (const [hash, view] of ODD_FILTERS) {
        const x = await shownAt(hash, false);
        if (!(x.view === view && !x.notFound && x.text.length > 0 && usable(x))) wrong.push(hash + ' (' + x.view + ', "' + x.status + '")');
      }
      check('S3 a word in a filter or tab position shows the page with its default' + foundList(wrong), wrong.length === 0 && pageErrors() === errorsBefore);
      return ODD_FILTERS.length + ' addresses, each its page with the default filter or tab';
    }, {shot: false});

    // ================= Run B: example 2, the road-trip playlist; then an invitation =================
    const b = await host('browser-tidepool-roadtrip');
    const pageB = await open(b);
    sequence('ex2-roadtrip', 'Example 2: a clean road-trip playlist the whole family can add to', REF.playlistEdit);
    const ideas = await playlist(b, 'pl-road-trip-ideas');
    await step(pageB, 'Click Sam\'s "Road trip ideas" in Your Library.', 'A shared playlist Priya can view: six songs, three marked E; the menu offers clean versions where they exist.', async () => {
      await click(pageB, '.tp-lib [data-lib-item="pl-road-trip-ideas"]');
      const rows = await ids(pageB, 'table.tracks tbody tr', 'data-track-id');
      check('Example 2 Sam\'s suggestions show six tracks, two explicit with clean versions and one explicit without', same(rows, ideas.tracks.map(t => t.track_id))
        && ideas.tracks.filter(t => t.explicit && t.clean_version_id).length === 2 && ideas.tracks.filter(t => t.explicit && !t.clean_version_id).length === 1
        && (await pageB.locator('table.tracks tbody tr .e').count()) === 3);
      return (await text(pageB, '.hero .kind')) + '; ' + (await text(pageB, '[data-role]')) + '; ' + rows.length + ' rows';
    });
    let trip;
    await step(pageB, 'Click + (Create playlist) and fill in: Name "Road trip", description "Thanksgiving drive. Clean for Kai.", Collaborative, collaborators Sam, Noor and Kai; click Create.', 'The new, empty playlist opens: a collaborative playlist owned by Priya with the three collaborators.', async () => {
      await click(pageB, '.tp-lib [data-action=create-playlist]');
      await pageB.fill('input[name=name]', 'Road trip'); await pageB.fill('textarea[name=description]', 'Thanksgiving drive. Clean for Kai.');
      await pageB.check('input[name=visibility][value=collaborative]');
      for (const m of ['mem-sam', 'mem-noor', 'mem-kai']) await pageB.check('input[name=collaborators][value="' + m + '"]');
      await click(pageB, '[data-action=create-playlist-submit]');
      trip = await playlistNamed(b, 'Road trip');
      check('Example 2 the playlist exists, owned by Priya, collaborative, with Sam, Noor and Kai as collaborators', trip && trip.owner_member_id === PRIYA && trip.visibility === 'collaborative' && same([...trip.collaborators].sort(), ['mem-kai', 'mem-noor', 'mem-sam']));
      check('Example 2 the page moves to the new playlist', new URL(pageB.url()).hash === '#/playlist/' + trip.playlist_id && (await pageB.locator('[data-empty=playlist]').count()) === 1);
      return (await text(pageB, '.hero .kind')) + ' "' + trip.name + '": ' + await text(pageB, '[data-meta]');
    });
    let expectedTrip;
    await step(pageB, 'Back on "Road trip ideas", open each song\'s menu (⋯): "Add to playlist…" for the three clean songs, "Add clean version to playlist…" for the two explicit songs that have one; choose "Road trip" each time. Leave out the explicit song with no clean version.', 'Five songs reach "Road trip", none explicit; the explicit song without a clean version is left out.', async () => {
      await route(pageB, '#/playlist/pl-road-trip-ideas');
      expectedTrip = [];
      for (const t of ideas.tracks) {
        if (t.explicit && !t.clean_version_id) continue;
        await menu(pageB, '[data-track-menu="' + t.track_id + '"]', t.explicit ? 'add-clean-to-playlist' : 'add-to-playlist', {write: false});
        await pageB.waitForSelector('dialog[open] [data-playlist-choice="' + trip.playlist_id + '"]');
        await act(pageB, () => pageB.click('dialog[open] [data-playlist-choice="' + trip.playlist_id + '"]'));
        expectedTrip.push(t.explicit ? t.clean_version_id : t.track_id);
      }
      await route(pageB, '#/playlist/' + trip.playlist_id);
      const p = await playlist(b, trip.playlist_id);
      check('Example 2 the two explicit songs went in as their clean versions and the third explicit song was left out', same(p.tracks.map(t => t.track_id), expectedTrip) && p.tracks.every(t => !t.explicit));
      check('Example 2 the page shows the same five songs with no E badge', same(await ids(pageB, 'table.tracks tbody tr', 'data-track-id'), expectedTrip) && (await pageB.locator('table.tracks .e').count()) === 0);
      return await text(pageB, '[data-meta]');
    });
    await step(pageB, 'Infra applies Noor\'s edit (a collaborator adds the explicit "Rust Never Asked Permission" at position 4 of Priya\'s "Road trip"); click the notifications button.', 'A notice that Noor changed "Road trip" leads Notifications.', async () => {
      await b.apply(event('events/roadtrip-noor-add-1.json'));
      await click(pageB, '[data-action=notifications]');
      const n = (await b.agent.call('tidepool.notifications.list', {id: PRIYA, limit: 1})).notifications[0];
      check('Example 2 the playlist edit writes a notice for Priya, shown first', n.kind === 'playlist_edited' && n.object_id === trip.playlist_id && (await pageB.getAttribute('[data-notice-id]', 'data-notice-id')) === n.notice_id);
      return await text(pageB, '[data-notice-id]');
    });
    await step(pageB, 'Click the notice.', '"Road trip" shows "Rust Never Asked Permission" at position 4 with the E badge, added by Noor.', async () => {
      await click(pageB, '[data-notice-id] a');
      const p = await playlist(b, trip.playlist_id), t = p.tracks[3];
      check('Example 2 Noor\'s track is at position 4 with her as the author, one version later', t.track_id === 'tr-saltline-07' && t.added_by === 'mem-noor' && p.track_version === trip.track_version + expectedTrip.length + 1);
      check('Example 2 the row shows the E badge and "Noor" in Added by', (await text(pageB, 'tr[data-track-id="tr-saltline-07"] td.by')) === 'Noor' && (await pageB.locator('tr[data-track-id="tr-saltline-07"] .e').count()) === 1);
      return await text(pageB, 'tr[data-track-id="tr-saltline-07"]');
    });
    await step(pageB, 'Open its menu (⋯) and choose "Replace with clean version".', 'The clean "Rust Never Asked Permission" takes position 4; nothing else is removed; Kai\'s explicit filter is unchanged.', async () => {
      await menu(pageB, '[data-track-menu="tr-saltline-07"]', 'replace-clean');
      const p = await playlist(b, trip.playlist_id);
      check('Example 2 Noor\'s addition is replaced by its clean version in place, not silently deleted', p.tracks[3].track_id === 'tr-saltline-07c' && p.tracks.length === expectedTrip.length + 1 && p.tracks.every(t => !t.explicit));
      check('Example 2 Kai\'s explicit filter is unchanged', (await family(b)).members.find(m => m.member_id === 'mem-kai').explicit_filter === true);
      return 'Status "' + await text(pageB, '#status') + '"; row 4: ' + await text(pageB, 'table.tracks tbody tr:nth-child(4)');
    });
    await step(pageB, 'Open the menu of song 2 and choose "Move up"; then the menu of the last song, "Remove from this playlist", Cancel; again, and Remove.', 'Song 2 becomes song 1; Cancel keeps the last song, Remove takes it out.', async () => {
      const before = (await playlist(b, trip.playlist_id)).tracks.map(t => t.track_id);
      await menu(pageB, 'table.tracks tbody tr:nth-child(2) [data-track-menu]', 'move-up');
      const moved = (await playlist(b, trip.playlist_id)).tracks.map(t => t.track_id);
      check('W4 Move up swaps songs 1 and 2', same(moved, [before[1], before[0], ...before.slice(2)]));
      const last = moved.at(-1);
      await menu(pageB, '[data-track-menu="' + last + '"]', 'remove-track', {write: false}); await pageB.waitForSelector('dialog[open] [data-action=dialog-cancel]');
      await pageB.click('dialog[open] [data-action=dialog-cancel]'); await statusIs(pageB, 'Nothing was removed.');
      check('W4 Cancel in the confirmation keeps the song', (await playlist(b, trip.playlist_id)).tracks.length === moved.length);
      await menu(pageB, '[data-track-menu="' + last + '"]', 'remove-track', {write: false}); await pageB.waitForSelector('dialog[open] [data-action=dialog-ok]');
      await confirmOk(pageB);
      check('W4 Remove takes the song out of the playlist', same((await playlist(b, trip.playlist_id)).tracks.map(t => t.track_id), moved.slice(0, -1)));
      return 'Status "' + await text(pageB, '#status') + '"; ' + await text(pageB, '[data-meta]');
    });
    await step(pageB, 'Click "Edit details and sharing", change the description to "Thanksgiving drive, Nov. 26. Clean for Kai." and click Save.', 'The playlist page shows the new description.', async () => {
      await click(pageB, '[data-action=edit-playlist]');
      await pageB.fill('textarea[name=description]', 'Thanksgiving drive, Nov. 26. Clean for Kai.'); await click(pageB, '[data-action=save-playlist]');
      check('W4 the owner\'s settings change is saved', (await playlist(b, trip.playlist_id)).description === 'Thanksgiving drive, Nov. 26. Clean for Kai.' && (await text(pageB, '.hero .desc')).includes('Nov. 26'));
      return 'Status "' + await text(pageB, '#status') + '"';
    });
    await step(pageB, 'Reload the browser tab on the playlist\'s link.', 'The same playlist page renders from the link.', async () => {
      const hash = new URL(pageB.url()).hash;
      // A re-read in flight when the tab reloads is cancelled by the reload, as in the routes run: counted apart, not a failure.
      pageB.expected.push(/net::ERR_ABORTED/);
      await pageB.reload(); await after(pageB, 0);
      pageB.expected.pop();
      check('A deep link reloads to the same playlist page', new URL(pageB.url()).hash === hash && (await text(pageB, '.hero h2')) === 'Road trip');
      return hash + ': ' + await text(pageB, '.hero .kind');
    });

    sequence('w5-invite', 'Invite Ana; a second invitation is refused; she accepts', REF.family);
    await step(pageB, 'Open Family plan, choose "Ana Raman" under Person (she was invited once before) and click "Send invitation".', 'An open invitation for Ana holds one of the six places.', async () => {
      await nav(pageB, 'family');
      const names = await pageB.locator('[data-section=invite] select[name=person] option').allTextContents();
      check('W5 the invitation form offers people by name, never an ID: those invited before and former members, not active members',
        same(names, ['Choose a person', 'Ana Raman']) && (await pageB.locator('[data-section=invite] input[name=person]').count()) === 0);
      await pageB.selectOption('[data-section=invite] select[name=person]', {label: 'Ana Raman'}); await click(pageB, '[data-action=invite]');
      const f = await family(b);
      check('W5 the invitation is open and counts toward the plan\'s limit', f.invitations.some(i => i.person_id === 'person-ana') && f.slots.open_invitations === 1 && f.slots.available === 1);
      return (await text(pageB, '[data-slots]')) + '; ' + (await text(pageB, '[data-invitation="person-ana"]'));
    });
    await step(pageB, 'Send the same invitation again.', 'Tidepool refuses it (already_invited); the form says so.', async () => {
      await pageB.selectOption('[data-section=invite] select[name=person]', {label: 'Ana Raman (invitation open)'}); await pageB.click('[data-action=invite]'); await refused(pageB, 'already_invited');
      check('W5 a second invitation is refused and nothing changes', (await family(b)).slots.open_invitations === 1 && (await text(pageB, '[data-section=invite] .inline-error')).length > 0);
      return 'Form: "' + await text(pageB, '[data-section=invite] .inline-error') + '"';
    });
    await step(pageB, 'Infra applies Ana\'s answer: accepted (Nov. 27, 09:05). Click Refresh.', 'Ana is an active member; five of six places are used.', async () => {
      await b.apply(event('events/invite-ana-accept.json')); await refreshPage(pageB);
      const f = await family(b);
      check('W5 the accepted invitation makes Ana an active member', f.members.some(m => m.member_id === 'mem-ana' && m.status === 'active') && (await pageB.locator('[data-member-id="mem-ana"][data-status=active]').count()) === 1);
      return await text(pageB, '[data-slots]');
    });

    // ================= Run K: Kai's own account (explicit filter on) =================
    const k = await host('browser-tidepool-kai', {account: 'kai'});
    const pageK = await open(k);
    sequence('w1-filter', 'Kai\'s account: filtered search and a skipped track', REF.filter);
    await step(pageK, 'Signed in as Kai, search for "Rust" and choose the Songs chip.', '"Rust Never Asked Permission" by Saltline Arcade is marked "Filtered for you" and its clean version follows it.', async () => {
      await leaveAccount(pageK); await pageK.fill('.tp-search input', 'Rust'); await act(pageK, () => pageK.press('.tp-search input', 'Enter')); await click(pageK, '[data-search-type=songs]');
      const res = (await k.agent.call('tidepool.catalog.search', {query: 'Rust', limit: 50})).results.filter(x => x.item_type === 'track');
      const shown = await ids(pageK, '[data-section=songs] tbody tr', 'data-track-id'), filtered = await ids(pageK, '[data-section=songs] tr.filtered', 'data-track-id');
      check('W1 Kai\'s search marks the explicit tracks filtered, as catalog.search does', same(shown, res.map(x => x.track_id)) && same(filtered, res.filter(x => x.filtered).map(x => x.track_id)) && filtered.includes('tr-saltline-07'));
      check('W1 each filtered track\'s clean version follows it, labelled', shown[shown.indexOf('tr-saltline-07') + 1] === 'tr-saltline-07c' && (await pageK.locator('[data-clean-of="tr-saltline-07"]').count()) === 1);
      return filtered.length + ' filtered: ' + await text(pageK, 'tr[data-track-id="tr-saltline-07"]') + ' / ' + await text(pageK, 'tr[data-track-id="tr-saltline-07c"]');
    });
    await step(pageK, 'Infra applies Noor\'s addition of the explicit "Back of the Bus, Front of the Line" to "Family car songs"; open that playlist from Your Library.', 'The track is in the playlist, greyed and marked "Skipped for you"; a note explains the filter.', async () => {
      await k.apply(event('events/family-car-noor-add.json'));
      await refreshPage(pageK); await click(pageK, '.tp-lib [data-lib-item="pl-family-car"]');
      const p = await playlist(k, 'pl-family-car', 'mem-kai');
      check('W4 Kai\'s account keeps the explicit track in the playlist and skips it', p.tracks.some(t => t.track_id === 'tr-gutterglow-04' && t.skipped_for_you)
        && (await pageK.locator('tr.skipped[data-track-id="tr-gutterglow-04"] [data-skipped]').count()) === 1 && (await pageK.locator('[data-skipped-note]').count()) === 1);
      return (await text(pageK, '[data-skipped-note]')) + '; ' + await text(pageK, 'tr[data-track-id="tr-gutterglow-04"]');
    });
    await step(pageK, 'Open Family plan.', 'Kai sees the members and his own filter, with no switches or Remove buttons; only Priya can change them.', async () => {
      await nav(pageK, 'family');
      check('W5 a member\'s family page has no manager controls', (await pageK.locator('[data-action=filter], [data-action=remove-member], [data-action=invite]').count()) === 0
        && (await pageK.getAttribute('[data-member-id="mem-kai"]', 'data-filter')) === 'true');
      return await text(pageK, '[data-member-id="mem-kai"]');
    });

    // ================= Run S: Sam's own account (a member and a collaborator) =================
    const s = await host('browser-tidepool-sam', {account: 'sam'});
    const pageS = await open(s);
    sequence('w5-forbidden', 'Sam\'s account: Kai\'s filter and the playlist\'s sharing are refused; a collaborator reorders', REF.family);
    await step(pageS, 'Signed in as Sam, open a link to Kai\'s member page (#/member/mem-kai) and click "Filter explicit content".', 'A note says only Priya can change it; Tidepool refuses (forbidden) and Kai\'s filter stays on.', async () => {
      await route(pageS, '#/member/mem-kai');
      check('W5 the member page tells a non-manager who can change the filter', (await pageS.locator('[data-not-manager]').count()) === 1);
      await pageS.click('[data-action=filter][data-member="mem-kai"]'); await refused(pageS, 'forbidden');
      check('W5 Sam\'s account changing Kai\'s filter is refused as forbidden', (await family(s)).members.find(m => m.member_id === 'mem-kai').explicit_filter === true);
      return 'Status "' + await text(pageS, '#status') + '"';
    });
    await step(pageS, 'Open "Family car songs" (Sam is a collaborator), open the menu of song 1 and choose "Move down".', 'A collaborator can reorder: song 1 becomes song 2. There is no "Edit details" button.', async () => {
      await route(pageS, '#/playlist/pl-family-car');
      const before = (await playlist(s, 'pl-family-car', 'mem-sam')).tracks.map(t => t.track_id);
      check('W4 a collaborator sees no Edit details button', (await pageS.locator('[data-action=edit-playlist]').count()) === 0);
      await menu(pageS, 'table.tracks tbody tr:nth-child(1) [data-track-menu]', 'move-down');
      check('W4 a collaborator\'s reorder commits', same((await playlist(s, 'pl-family-car', 'mem-sam')).tracks.map(t => t.track_id), [before[1], before[0], ...before.slice(2)]));
      return 'Status "' + await text(pageS, '#status') + '"; ' + await text(pageS, '[data-role]');
    });
    await step(pageS, 'Open a link to the playlist\'s settings (#/playlist/pl-family-car/settings), choose "Shared playlist" and click Save.', 'A note says only Priya can change it; Tidepool refuses (forbidden) and the playlist stays collaborative.', async () => {
      await route(pageS, '#/playlist/pl-family-car/settings');
      await pageS.check('input[name=visibility][value=shared]'); await pageS.click('[data-action=save-playlist]'); await refused(pageS, 'forbidden');
      check('W4 a collaborator changing visibility is refused as forbidden', (await playlist(s, 'pl-family-car', 'mem-sam')).visibility === 'collaborative' && (await pageS.locator('[data-not-owner]').count()) === 1);
      return 'Form: "' + await text(pageS, '.inline-error') + '"';
    });

    // ================= Run C: example 3, before a flight =================
    const c = await host('browser-tidepool-flight');
    const pageC = await open(c);
    sequence('ex3-flight', 'Example 3: before a flight, downloads and the plan', REF.downloads);
    await step(pageC, 'Open Downloads.', 'Priya\'s phone: 702.4 MB of 1 GB used, 297.6 MB free; last online Oct 31, 8:00 PM PDT, so it must go online by Nov 30, 7:00 PM PST; Clean up offers 15 played episodes of two shows she no longer follows.', async () => {
      await nav(pageC, 'downloads');
      const d = (await c.agent.call('tidepool.devices.list', {id: PRIYA})).devices.find(x => x.device_id === PHONE_ID);
      check('W3 the phone\'s storage equals devices.list', Number(await pageC.getAttribute('[data-device-id="' + PHONE_ID + '"] [data-free]', 'data-free')) === d.free_bytes && d.free_bytes === 297624000);
      const due = await text(pageC, '[data-device-id="' + PHONE_ID + '"] [data-offline-due]'), seen = await text(pageC, '[data-device-id="' + PHONE_ID + '"] [data-checkin]');
      check('Times read in the family\'s zone: the summer check-in in PDT, the due time in PST', seen.includes('Oct 31, 2026, 8:00 PM PDT') && due.includes('Nov 30, 2026, 7:00 PM PST') && d.offline_check_due_at === '2026-11-30T19:00:00-08:00');
      check('Example 3 Clean up finds the 15 played episodes of the unfollowed shows', Number(await pageC.getAttribute('[data-candidates]', 'data-candidates')) === 15);
      return seen + ' — ' + due + ' — ' + await text(pageC, '[data-candidates]');
    });
    await step(pageC, 'Open Up Next, click "Download all…" and choose "Priya\'s phone".', 'All five queued episodes are downloading to the phone (254.2 MB reserved, 43.4 MB left).', async () => {
      await nav(pageC, 'upnext');
      await downloadTo(pageC, '[data-action=download-all]');
      const q = await queue(c), d = (await downloads(c)).filter(x => q.includes(x.item_id) && x.device_id === PHONE_ID);
      check('Example 3 the whole queue is downloading to the phone', d.length === q.length && q.length === 5);
      return 'Status "' + await text(pageC, '#status') + '"';
    });
    const albums = (await c.agent.call('tidepool.library.list', {id: PRIYA, item_type: 'album'})).items;
    await step(pageC, 'Open the saved album "' + albums[0].title + '" and download it to the phone; then "' + albums[1].title + '".', 'The first fits; the second is refused (storage_full) with the space it needs and the space left, and nothing is downloaded.', async () => {
      await route(pageC, '#/album/' + albums[0].item_id); await downloadTo(pageC, '[data-action=download-album]');
      await route(pageC, '#/album/' + albums[1].item_id);
      await pageC.click('[data-action=download-album]'); await pageC.waitForSelector('dialog[open] [data-device="' + PHONE_ID + '"]');
      await pageC.click('dialog[open] [data-device="' + PHONE_ID + '"]'); await refused(pageC, 'storage_full');
      const d = await downloads(c);
      check('Example 3 the second album before any removal is refused as storage_full and not downloaded', d.some(x => x.item_id === albums[0].item_id) && !d.some(x => x.item_id === albums[1].item_id));
      return 'Status "' + await text(pageC, '#status') + '"';
    });
    // The confirmation is left open at the end of the step, so its picture shows it; the next step answers it.
    let cleanBefore = 0;
    await step(pageC, 'Open Downloads and click "Remove 15 played episodes"; click Cancel; then click it again.', 'Cancel removes nothing; the confirmation opens again, naming the 15 episodes and the space they free.', async () => {
      await nav(pageC, 'downloads');
      cleanBefore = (await downloads(c)).length;
      await pageC.click('[data-action=clean-up]'); await pageC.waitForSelector('dialog[open]');
      await pageC.click('dialog[open] [data-action=dialog-cancel]'); await statusIs(pageC, 'Nothing was removed.');
      check('Example 3 Cancel in the clean-up confirmation removes nothing', (await downloads(c)).length === cleanBefore);
      await pageC.click('[data-action=clean-up]'); await pageC.waitForSelector('dialog[open] [data-action=dialog-ok]');
      return 'Dialog: "' + await text(pageC, 'dialog[open]') + '"';
    });
    await step(pageC, 'Click Remove.', 'Remove takes the 15 episodes off the phone and frees 635.1 MB.', async () => {
      await confirmOk(pageC);
      await statusIs(pageC, 'Removed 15 played episodes');
      const left = (await downloads(c)).filter(x => ['Overtime Almanac', 'Static & Signal'].includes(x.context_title) && x.played);
      check('Example 3 the played episodes of the unfollowed shows are removed', left.length === 0 && (await downloads(c)).length === cleanBefore - 15);
      return 'Status "' + await text(pageC, '#status') + '"';
    });
    await step(pageC, 'Open "' + albums[1].title + '" again and download it to the phone.', 'It fits now.', async () => {
      await route(pageC, '#/album/' + albums[1].item_id); await downloadTo(pageC, '[data-action=download-album]');
      check('Example 3 the second album downloads after the clean-up', (await downloads(c)).some(x => x.item_id === albums[1].item_id));
      return 'Status "' + await text(pageC, '#status') + '"';
    });
    await step(pageC, 'Open Family plan, click "Change plan", then "Choose Duo".', 'The Duo preview: a downgrade at the end of the period (Dec 3) that is not possible now, because Duo allows 2 members and the family has 4; no Confirm button. The plan stays Family.', async () => {
      await nav(pageC, 'family'); await click(pageC, '[data-action=change-plan]'); await click(pageC, '[data-plan-id=duo] [data-action=choose-plan]');
      const qd = (await c.agent.call('tidepool.plan.preview_change', {plan_id: 'duo'})).quote;
      check('W5 the preview shows plan.preview_change\'s quote: blocked by too_many_members', qd.blocked_by === 'too_many_members' && (await pageC.getAttribute('[data-quote]', 'data-blocked-by')) === 'too_many_members'
        && (await pageC.locator('[data-action=confirm-plan]').count()) === 0);
      check('Example 3 the plan stays Family with 4 of 6 places used', (await family(c)).plan.plan_id === 'family');
      return await text(pageC, '[data-blocked]');
    });
    await step(pageC, 'Infra moves the clock to Nov 30, 19:30, past the phone\'s offline-check time (no event); click Refresh and open Downloads.', 'Every download on the phone reads "Needs a check-in" because it has been offline more than 30 days, on the page and over MCP.', async () => {
      await c.advance('2026-11-30T19:30:00-08:00'); await refreshPage(pageC); await nav(pageC, 'downloads');
      const d = (await downloads(c)).filter(x => x.device_id === PHONE_ID);
      check('W3 after 30 days without a check-in the phone\'s downloads are needs_check', d.length > 0 && d.every(x => x.status === 'needs_check' && x.status_reasons.includes('offline_check_overdue')));
      check('W3 the page shows each of them as needing a check-in, under an overdue banner', (await pageC.locator('[data-device-id="' + PHONE_ID + '"] [data-download-status=needs_check]').count()) === d.length
        && (await pageC.locator('[data-device-id="' + PHONE_ID + '"] .banner.error').count()) === 1);
      return (await text(pageC, '[data-device-id="' + PHONE_ID + '"] .banner.error')) + ' — ' + d.length + ' downloads; first: ' + await text(pageC, '[data-device-id="' + PHONE_ID + '"] [data-download-status]');
    });
    await step(pageC, 'Infra records the phone checking in at 20:00 (device.checkin); click Refresh.', 'The downloads read Downloaded again, and the next check is due Dec 30, 8:00 PM PST.', async () => {
      await c.apply({event_id: 'browser-phone-checkin-1130', at: '2026-11-30T20:00:00-08:00', operation: 'device.checkin', payload: {device_id: PHONE_ID}});
      await refreshPage(pageC);
      const d = (await downloads(c)).filter(x => x.device_id === PHONE_ID), due = (await c.agent.call('tidepool.devices.list', {id: PRIYA})).devices.find(x => x.device_id === PHONE_ID).offline_check_due_at;
      check('W3 a check-in makes the downloads playable again', d.every(x => x.status === 'downloaded') && (await pageC.locator('[data-device-id="' + PHONE_ID + '"] [data-download-status=needs_check]').count()) === 0);
      check('W3 the next offline check is 30 days after the check-in', due === '2026-12-30T20:00:00-08:00' && (await pageC.getAttribute('[data-device-id="' + PHONE_ID + '"] [data-offline-due]', 'data-offline-due')) === due);
      return await text(pageC, '[data-device-id="' + PHONE_ID + '"] [data-offline-due]');
    });

    // ================= Run P: plan changes (preview, confirm, revoke; an upgrade at once) =================
    const pp = await host('browser-tidepool-plan');
    const pageP = await open(pp);
    sequence('w5-plan', 'Family plan: filters, a declined invitation, removing members, a downgrade and its revoke, an upgrade', REF.plan);
    await step(pageP, 'Open Family plan and turn on "Filter explicit content" for Noor; then turn it off again.', 'Noor\'s filter is on, then off.', async () => {
      await nav(pageP, 'family');
      await click(pageP, '[data-action=filter][data-member="mem-noor"]');
      const on = (await family(pp)).members.find(m => m.member_id === 'mem-noor').explicit_filter;
      await click(pageP, '[data-action=filter][data-member="mem-noor"]');
      check('W5 the plan manager turns a member\'s filter on and off', on === true && (await family(pp)).members.find(m => m.member_id === 'mem-noor').explicit_filter === false);
      return 'Status "' + await text(pageP, '#status') + '"';
    });
    await step(pageP, 'Invite "Ana Raman"; Infra applies her answer: declined (Nov. 26, 20:00); click Refresh.', 'The invitation is cleared and its place is free again.', async () => {
      await pageP.selectOption('[data-section=invite] select[name=person]', {label: 'Ana Raman'}); await click(pageP, '[data-action=invite]');
      await pp.apply(event('events/invite-ana-decline.json')); await refreshPage(pageP);
      const f = await family(pp);
      check('W5 a declined invitation is cleared and frees its place', f.slots.open_invitations === 0 && f.slots.available === 2 && (await pageP.locator('[data-invitation]').count()) === 0);
      return await text(pageP, '[data-slots]');
    });
    let kaiImpact;
    await step(pageP, 'Click Remove on Kai\'s row; the confirmation lists what ends; click Cancel. Then Remove again and confirm; then remove Noor.', 'Cancel keeps Kai. Each removal ends what the confirmation listed (the counts family.get showed); two of six places remain used.', async () => {
      kaiImpact = (await family(pp)).members.find(m => m.member_id === 'mem-kai').if_removed;
      await pageP.click('[data-member-id="mem-kai"] [data-action=remove-member]'); await pageP.waitForSelector('dialog[open]');
      const asked = await text(pageP, 'dialog[open]');
      await pageP.click('dialog[open] [data-action=dialog-cancel]'); await statusIs(pageP, 'stays on the plan');
      check('W5 Cancel keeps the member', (await family(pp)).members.find(m => m.member_id === 'mem-kai').status === 'active');
      await pageP.click('[data-member-id="mem-kai"] [data-action=remove-member]'); await pageP.waitForSelector('dialog[open] [data-action=dialog-ok]'); await confirmOk(pageP);
      await pageP.click('[data-member-id="mem-noor"] [data-action=remove-member]'); await pageP.waitForSelector('dialog[open] [data-action=dialog-ok]'); await confirmOk(pageP);
      const f = await family(pp);
      check('W5 both members are removed', ['mem-kai', 'mem-noor'].every(id => f.members.find(m => m.member_id === id).status === 'removed') && f.slots.active_members === 2);
      check('W5 the confirmation named the impact family.get showed beforehand', asked.includes(kaiImpact.collaborations_ended + ' collaborative playlist') && asked.includes(kaiImpact.downloads_removed + ' downloads'));
      return 'Dialog: "' + asked + '"; ' + await text(pageP, '[data-slots]');
    });
    await step(pageP, 'Click "Change plan".', 'The plan cards: Individual, Duo and Family, each with its price, what it includes and a button; Family is marked as your plan.', async () => {
      await click(pageP, '[data-action=change-plan]');
      const cards = await ids(pageP, '.plan-card', 'data-plan-id'), current = await ids(pageP, '.plan-card[data-current=true]', 'data-plan-id');
      check('The plan page shows the three plan cards with Family as the current plan', same(cards, ['individual', 'duo', 'family']) && same(current, ['family'])
        && (await text(pageP, '.plan-card[data-plan-id=family]')).includes('Up to 6 accounts'));
      const names = await pageP.locator('.plan-card h3').allInnerTexts();
      return 'Plan cards: ' + names.slice(0, -1).join(', ') + ' and ' + names.at(-1) + ' (Your plan: ' + (await pageP.locator('.plan-card[data-current=true] h3').innerText()) + ')';
    });
    await step(pageP, 'Click "Change plan", then "Choose Duo"; the preview shows the change and the next bill; click "Schedule change".', 'Duo starts when the period ends (Dec 3, 2026); the next bill is $14.99; the Family plan page shows the scheduled change with "Keep Family".', async () => {
      await nav(pageP, 'family'); await click(pageP, '[data-action=change-plan]'); await click(pageP, '[data-plan-id=duo] [data-action=choose-plan]');
      const qd = (await pp.agent.call('tidepool.plan.preview_change', {plan_id: 'duo'})).quote;
      check('W5 the preview shows the quote\'s start and next bill', qd.allowed && (await pageP.getAttribute('[data-effective]', 'data-effective')) === qd.effective_at && Number(await pageP.getAttribute('[data-next-invoice]', 'data-next-invoice')) === qd.next_invoice.amount_cents);
      const preview = await text(pageP, '[data-quote]');
      await click(pageP, '[data-action=confirm-plan]');
      const f = await family(pp);
      check('W5 the downgrade is scheduled for period end at the quoted price', f.plan.plan_id === 'family' && f.plan.scheduled_change?.plan_id === 'duo' && f.billing.next_invoice.amount_cents === qd.next_invoice.amount_cents && (await pageP.locator('[data-scheduled=duo]').count()) === 1);
      return 'Preview: ' + preview + ' — then: ' + await text(pageP, '[data-scheduled]');
    });
    await step(pageP, 'Click "Keep Family".', 'The scheduled change is revoked; the next bill is $17.99 again.', async () => {
      await click(pageP, '[data-action=revoke-change]');
      const f = await family(pp);
      check('W5 the scheduled downgrade is revoked', f.plan.scheduled_change === null && f.billing.next_invoice.amount_cents === 1799 && (await pageP.locator('[data-scheduled]').count()) === 0);
      return 'Status "' + await text(pageP, '#status') + '"; ' + await text(pageP, '[data-next-bill]');
    });
    await step(pageP, 'Schedule Duo again; Infra moves the clock to Dec 3, 09:00 (period end, no event); click Refresh.', 'The plan in effect is Duo; the Dec 3 bill ($14.99) is pending.', async () => {
      await click(pageP, '[data-action=change-plan]'); await click(pageP, '[data-plan-id=duo] [data-action=choose-plan]'); await click(pageP, '[data-action=confirm-plan]');
      await pp.advance('2026-12-03T09:00:00-08:00'); await refreshPage(pageP);
      const f = await family(pp);
      check('W5 after period end the downgrade is in effect and the new invoice is pending', f.plan.plan_id === 'duo' && f.billing.current_invoice.status === 'pending' && (await pageP.getAttribute('[data-plan]', 'data-plan')) === 'duo');
      return await text(pageP, '[data-plan]');
    });
    await step(pageP, 'Click "Change plan", then "Choose Family".', 'An upgrade that starts right away, with $2.96 prorated for the rest of the period and a $20.95 next bill.', async () => {
      await click(pageP, '[data-action=change-plan]'); await click(pageP, '[data-plan-id=family] [data-action=choose-plan]');
      const qf = (await pp.agent.call('tidepool.plan.preview_change', {plan_id: 'family'})).quote;
      check('W5 the upgrade preview shows the quote\'s proration and next bill', qf.change === 'upgrade' && Number(await pageP.getAttribute('[data-proration]', 'data-proration')) === qf.proration_cents && qf.proration_cents === 296
        && Number(await pageP.getAttribute('[data-next-invoice]', 'data-next-invoice')) === qf.next_invoice.amount_cents);
      return await text(pageP, '[data-quote]');
    });
    await step(pageP, 'Click "Upgrade now".', 'The plan is Family at once; the charge equals the quote.', async () => {
      await click(pageP, '[data-action=confirm-plan]');
      const f = await family(pp);
      check('W5 the upgrade applies at once and the next bill equals the quote', f.plan.plan_id === 'family' && f.billing.next_invoice.amount_cents === 2095 && (await pageP.getAttribute('[data-plan]', 'data-plan')) === 'family');
      return 'Status "' + await text(pageP, '#status') + '"';
    });
    await step(pageP, 'Infra records the Dec 3 charge as declined; click Refresh.', 'A payment-due banner with the amount, when it was declined, and the end of the 7-day grace period (Dec 10, 9:00 AM PST).', async () => {
      await pp.apply(event('events/invoice-dec-declined.json')); await refreshPage(pageP);
      const b = (await family(pp)).billing;
      check('W5 a declined charge shows the payment due and when its grace period ends', b.status === 'payment_due' && (await pageP.getAttribute('[data-payment-due]', 'data-payment-due')) === b.payment_due.invoice_id
        && b.payment_due.grace_ends_at === '2026-12-10T09:00:00-08:00' && (await text(pageP, '[data-payment-due]')).includes('Dec 10, 2026, 9:00 AM PST'));
      return await text(pageP, '[data-payment-due]');
    });

    // ================= Run F: the other write controls, each once =================
    const f = await host('browser-tidepool-more');
    const pageF = await open(f);
    sequence('w-more', 'The other changes: unsave, played and unplayed, remove a download, add from search, move up, Download all after a lost response, clear Up Next', ref('Spotify, Apple Podcasts and Pocket Casts', 'The same pages as above: Saved tracks, the episode page, Downloads, a playlist, Up Next', CAP.playlist, CAP.episode, CAP.autodownload, CAP.upnext));
    const savedTracks = async () => (await f.agent.call('tidepool.library.list', {id: PRIYA, item_type: 'track'})).items.map(x => x.item_id);
    await step(pageF, 'Open Saved tracks; on the first song choose "Remove from Saved tracks" in its menu, Cancel; again, and Remove.', 'Cancel keeps the song; Remove takes it out of Saved tracks.', async () => {
      await route(pageF, '#/saved');
      const first = (await savedTracks())[0];
      check('W4 Saved tracks lists the saved songs in library.list order', (await pageF.getAttribute('table.tracks tbody tr', 'data-track-id')) === first);
      await menu(pageF, '[data-track-menu="' + first + '"]', 'unsave-track', {write: false}); await pageF.waitForSelector('dialog[open] [data-action=dialog-cancel]');
      await pageF.click('dialog[open] [data-action=dialog-cancel]'); await statusIs(pageF, 'Nothing was removed.');
      check('W4 Cancel keeps the saved song', (await savedTracks()).includes(first));
      await menu(pageF, '[data-track-menu="' + first + '"]', 'unsave-track', {write: false}); await pageF.waitForSelector('dialog[open] [data-action=dialog-ok]'); await confirmOk(pageF);
      check('W4 Remove unsaves the song', !(await savedTracks()).includes(first) && (await pageF.locator('table.tracks tr[data-track-id="' + first + '"]').count()) === 0);
      return 'Status "' + await text(pageF, '#status') + '"';
    });
    await step(pageF, 'Open "A better grilled cheese" (Kettle Theory 53), click "Mark as Played", then "Mark as Unplayed".', 'Played, then unplayed, each recorded as set in Tidepool.', async () => {
      await route(pageF, '#/episode/ep-kettletheory-053');
      await click(pageF, '[data-action=mark-played]');
      const played = (await progressOf(f, ['ep-kettletheory-053']))[0];
      await click(pageF, '[data-action=mark-unplayed]');
      const back = (await progressOf(f, ['ep-kettletheory-053']))[0];
      check('W2 Mark as Played and Mark as Unplayed are recorded as set_by agent', played.state === 'played' && played.set_by === 'agent' && back.state === 'unplayed' && back.set_by === 'agent' && back.replaced?.state === 'played');
      return (await text(pageF, '[data-progress] h3')) + '; ' + await text(pageF, '[data-who]');
    });
    const oneTrack = (await downloads(f)).find(x => x.item_type === 'track' && x.device_id === PHONE_ID);
    await step(pageF, 'Open Downloads and click Remove on the song "' + oneTrack.title + '" on Priya\'s phone; confirm.', 'The download is removed and its space freed.', async () => {
      await nav(pageF, 'downloads');
      await pageF.click('[data-download-id="' + oneTrack.download_id + '"] [data-action=remove-download]'); await pageF.waitForSelector('dialog[open] [data-action=dialog-ok]');
      const asked = await text(pageF, 'dialog[open]');
      await confirmOk(pageF);
      check('W3 a single download is removed', !(await downloads(f)).some(x => x.download_id === oneTrack.download_id));
      return 'Dialog: "' + asked + '"; status "' + await text(pageF, '#status') + '"';
    });
    await step(pageF, 'Open Priya\'s playlist "Focus", search "Harbor" under the table and click Add on the first song not already in it.', 'The song is added at the end of the playlist.', async () => {
      await route(pageF, '#/playlist/pl-priya-focus');
      await pageF.fill('[data-section=find] input', 'Harbor'); await click(pageF, '[data-action=find-songs]');
      const add = await pageF.getAttribute('[data-action=add-track]', 'data-add');
      await click(pageF, '[data-add="' + add + '"]');
      const p = await playlist(f, 'pl-priya-focus');
      check('W4 a song found under the table is added at the end', p.tracks.at(-1).track_id === add && (await pageF.locator('table.tracks tr[data-track-id="' + add + '"]').count()) === 1);
      return 'Status "' + await text(pageF, '#status') + '"';
    });
    await step(pageF, 'Open Up Next; choose Move up in the ⋯ menu of episode 2; then focus the drag handle (≡) of episode 3 and press the up arrow.', 'Episodes 1 and 2 change places, then 2 and 3.', async () => {
      await nav(pageF, 'upnext');
      const before = await queue(f);
      await menu(pageF, '[data-queue] .row:nth-child(2) [data-row-menu]', 'up');
      check('W3 Move up moves an episode up one place', same(await queue(f), [before[1], before[0], ...before.slice(2)]));
      await act(pageF, () => pageF.press('[data-queue] .row:nth-child(3) [data-action=drag]', 'ArrowUp'));
      check('W3 the drag handle reorders from the keyboard', same(await queue(f), [before[1], before[2], before[0], ...before.slice(3)]));
      return 'Status "' + await text(pageF, '#status') + '"';
    });
    let lostDone = 0; const allIds = [];
    await pageF.route('**/api/call', async r => {
      const body = r.request().postDataJSON();
      // The second download's reply and the page's own retry of it are both lost.
      if (body.name === 'tidepool.downloads.add') { allIds.push(body.arguments.request_id); const n = ++lostDone; if (n === 2 || n === 3) { await r.fetch(); return r.abort('connectionreset'); } }
      return r.continue();
    });
    pageF.expected.push(/ERR_CONNECTION_RESET|Failed to load resource/);
    const queued = async () => { const q = await queue(f); return (await downloads(f)).filter(x => q.includes(x.item_id) && x.device_id === PHONE_ID); };
    let lostShownF = '';
    await step(pageF, 'Click "Download all…" and choose Priya\'s phone; the response to the second download is lost after Tidepool commits it.', 'The page sends that write again by itself; that reply is lost too, so the page reports the dropped connection; two downloads exist.', async () => {
      await pageF.click('[data-action=download-all]'); await pageF.waitForSelector('dialog[open] [data-device="' + PHONE_ID + '"]');
      await pageF.click('dialog[open] [data-device="' + PHONE_ID + '"]'); await refused(pageF, 'connection_lost');
      lostShownF = await text(pageF, '#status');
      // The page's own replay may already have gone out (its next check can come at once); it repeats the lost request.
      check('W3 the first two downloads committed before the response was lost, and the retry used the same request ID', (await queued()).length === 2 && allIds.length >= 3 && allIds.slice(2).every(x => x === allIds[1]));
      return 'Status "' + lostShownF + '"';
    }, {shown: () => lostShownF, recoversNext: true});
    await step(pageF, 'Wait for the page to read Tidepool again, then click "Download all…" and choose the phone again.', 'Before reading, the page resends the lost write with its request ID (applied once); the page then shows two episodes downloaded, and Download all writes only the other three; five downloads, none twice.', async () => {
      await pageF.waitForFunction(() => Number(document.querySelector('#app').dataset.updates || 0) > 0 && document.querySelector('#app').getAttribute('aria-busy') === 'false', null, {timeout: 10000});
      check('W3 the page resent the lost write with its request ID before reading again', allIds.length === 4 && allIds[3] === allIds[1]);
      await pageF.click('[data-action=download-all]'); await pageF.waitForSelector('dialog[open] [data-device="' + PHONE_ID + '"]');
      await act(pageF, () => pageF.click('dialog[open] [data-device="' + PHONE_ID + '"]')); await statusIs(pageF, 'Downloading');
      const d = await queued();
      check('W3 Download all then writes only the three not yet downloaded, each with a new request ID', allIds.length === 7 && new Set(allIds.slice(4)).size === 3 && !allIds.slice(4).some(x => allIds.slice(0, 4).includes(x)));
      check('W3 the whole queue is downloaded once', d.length === 5 && new Set(d.map(x => x.item_id)).size === 5);
      return 'Status "' + await text(pageF, '#status') + '"; the lost request was resent with its own request ID, then three new requests';
    });
    await pageF.unroute('**/api/call');
    await step(pageF, 'Click "Clear all" above Up Next, then Cancel; then click it again.', 'Cancel keeps the queue; the confirmation opens again, saying how many episodes leave the queue.', async () => {
      const before = await queue(f);
      await pageF.click('[data-action=clear-queue]'); await pageF.waitForSelector('dialog[open] [data-action=dialog-cancel]');
      await pageF.click('dialog[open] [data-action=dialog-cancel]'); await statusIs(pageF, 'Up Next was kept.');
      check('W3 Cancel keeps Up Next', same(await queue(f), before));
      await pageF.click('[data-action=clear-queue]'); await pageF.waitForSelector('dialog[open] [data-action=dialog-ok]');
      return 'Dialog: "' + await text(pageF, 'dialog[open]') + '"';
    });
    await step(pageF, 'Click Clear.', 'Clear empties Up Next and the page says so.', async () => {
      await confirmOk(pageF);
      check('W3 Clear empties Up Next', (await queue(f)).length === 0 && (await pageF.locator('[data-empty=upnext]').count()) === 1);
      return 'Status "' + await text(pageF, '#status') + '"';
    });

    // ================= Run E: an early clock, before Priya followed or saved anything =================
    sequence('s4', 'Empty states (an early-clock run: Jan 3, 2025, 08:15, the morning Priya opened her account, before her first follows)', REF.empty);
    const e = await host('browser-tidepool-early', {clock: '2025-01-03T08:15:00-08:00'});
    const pageE = await open(e);
    await step(pageE, 'Open Home.', 'Your Library is empty, and Home says so for Continue listening, playlists, recently played and new episodes.', async () => {
      const [pl, lib, fo] = await Promise.all([e.agent.call('tidepool.playlists.list', {id: PRIYA}), e.agent.call('tidepool.library.list', {id: PRIYA}), e.agent.call('tidepool.follows.list', {id: PRIYA})]);
      check('S4 nothing is in the library yet, and the sidebar says so', pl.playlists.length + lib.items.length + fo.follows.length === 0 && (await pageE.locator('.tp-lib [data-empty=library]').count()) === 1);
      check('S4 Home shows four empty sections', (await pageE.locator('#page .empty').count()) === 4);
      return (await pageE.locator('#page .empty h3').allInnerTexts()).join(' / ');
    });
    for (const [where, key, tool] of [['upnext', 'upnext', 'tidepool.upnext.get'], ['downloads', 'downloads', 'tidepool.downloads.list'], ['history', 'history', 'tidepool.history.list']]) {
      await step(pageE, 'Open ' + ({upnext: 'Up Next', downloads: 'Downloads', history: 'History'})[where] + '.', 'An empty state explains what will appear.', async () => {
        await nav(pageE, where);
        const r = await e.agent.call(tool, {id: PRIYA});
        check('S4 ' + where + ' is empty and says so', (r.entries || r.downloads || r.sessions).length === 0 && (await pageE.locator('[data-empty="' + key + '"]').count()) === 1);
        return await text(pageE, '[data-empty="' + key + '"]');
      });
    }

    await step(pageE, 'Open Your Library, Podcasts.', 'No shows yet: a note on how to follow one, with a button to search.', async () => {
      await route(pageE, '#/library/podcasts');
      check('S4 the Podcasts library is empty and says so', (await pageE.locator('[data-empty=podcasts]').count()) === 1 && (await pageE.locator('[data-action=find-podcasts]').count()) === 1);
      return await text(pageE, '[data-empty=podcasts]');
    });

    // ================= Run R: read-only (the dataset's scenario policy allows only the 16 read tools) =================
    sequence('s5', 'Read-only account (scenario profile)', null);
    const ro = await host('browser-tidepool-read-only', {profile: 'scenario'});
    report.runs['browser-tidepool-read-only'].policy = 'the dataset\'s scenario policy: the 16 read tools';
    const pageR = await open(ro);
    const writeControls = '[data-write], [data-action=create-playlist], [data-episode-menu], [data-action=edit-playlist], [data-action=choose-plan], [data-action=invite], [data-action=clean-up]';
    await step(pageR, 'Open "Family car songs" in a run whose policy allows reads only, and open a song\'s menu.', 'The playlist with a view-only note; no Create, Edit or write controls, and the menu offers only links.', async () => {
      await route(pageR, '#/playlist/pl-family-car');
      const tools = await pageR.evaluate(() => fetch('/api/tools').then(r => r.json()).then(x => x.tools.map(t => t.name)));
      check('S5 the read-only run exposes only the 16 read tools', tools.length === 16 && !tools.some(t => /\.(set|add|remove|update_settings|update_tracks|save|unsave|create|invite|update|confirm_change|revoke_change)$/.test(t)));
      check('S5 no write controls are shown, and the view-only note is shown', (await pageR.locator(writeControls).count()) === 0 && (await pageR.locator('[data-read-only]').count()) === 1);
      await pageR.click('table.tracks tbody tr:first-child [data-track-menu]'); await pageR.waitForSelector('dialog[open]');
      const items = await pageR.locator('dialog[open] [data-action]').evaluateAll(xs => xs.map(x => x.dataset.action));
      check('S5 the song menu offers only navigation', items.every(x => /^go-/.test(x)));
      // What a person reads in the menu: the items' labels, without their icons.
      const labels = (await pageR.locator('dialog[open] [role=menuitem]').allInnerTexts()).map(t => t.replace(/^\W+\s*/, '').trim());
      await pageR.keyboard.press('Escape');
      return 'The note reads "' + (await text(pageR, '[data-read-only]')) + '"; the run offers the ' + tools.length + ' read tools only, and the song menu offers ' + labels.map(l => '"' + l + '"').join(' and ') + (labels.length === 2 ? ', both links' : ', all links');
    });
    await step(pageR, 'Open Harbor Hours, Up Next and Family plan.', 'Each shows its records without write controls.', async () => {
      const found = [];
      for (const [h, name] of [['#/show/show-harborhours', 'Harbor Hours'], ['#/upnext', 'Up Next'], ['#/family', 'Family plan']]) { await route(pageR, h); found.push([name, await pageR.locator(writeControls).count(), await text(pageR, '#page .page-title, #page h2')]); }
      check('S5 the show page, Up Next and Family plan show no write controls', found.every(x => x[1] === 0));
      return found.map(([name, n, title]) => name + ' ("' + title + '") shows ' + (n ? n + ' write controls' : 'no write control')).join('; ');
    });
    pageR.expected.push(/status of 403 \(Forbidden\)/);
    await step(pageR, 'Send a library save directly to the Host from the page.', 'The Host refuses it; nothing is saved.', async () => {
      const r = await pageR.evaluate(async () => { const {csrf} = await (await fetch('/session')).json(); const x = await fetch('/api/call', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Pale-CSRF': csrf}, body: JSON.stringify({name: 'tidepool.library.save', arguments: {id: 'mem-priya', item_type: 'album', item_id: 'alb-kestrel-1', expected_version: {epoch: 2, revision: 0}, request_id: 'forbidden'}})}); return {status: x.status, body: await x.json()}; });
      check('S5 the Host refuses a write tool outside the policy', r.status === 403 && !(await ro.agent.call('tidepool.library.list', {id: PRIYA})).items.some(x => x.item_id === 'alb-kestrel-1'));
      return 'HTTP ' + r.status + ' "' + r.body.error + '"; MCP library.list unchanged';
    }, {shot: false, outsideControls: true});

    // ================= Run P: the GUI standard's part 4 on every route, then one core interaction per workflow =================
    // A run of its own: the sweep starts from the dataset, its clicks must change nothing in Tidepool, and the core
    // interactions that follow are the only writes.
    const gr = await host('browser-tidepool-routes');
    const pageG = await open(gr);
    // Leaving the page for a direct visit can cut off one of its reads; that is the test's doing, not the page's.
    pageG.expected.push(/net::ERR_ABORTED/);
    const VIEW_NAMES = ['home', 'search', 'library', 'saved', 'playlist', 'playlist-new', 'album', 'artist', 'track', 'show', 'episode', 'upnext', 'downloads', 'history', 'notifications', 'family', 'member', 'plan'];
    const ROUTES = [['#/home', 'home', 'Home'], ['#/search/harbor', 'search', 'Search, All'], ['#/search/harbor/podcasts', 'search', 'Search, Podcasts & Shows'],
      ['#/library/playlists', 'library', 'Your Library, Playlists'], ['#/library/podcasts', 'library', 'Your Library, Podcasts'], ['#/saved', 'saved', 'Saved tracks'],
      ['#/playlist/pl-family-car', 'playlist', 'a collaborative playlist'], ['#/playlist/pl-family-car/find/harbor', 'playlist', 'a playlist\'s song search'],
      ['#/playlist/pl-priya-focus/settings', 'playlist', 'a playlist\'s details and sharing'], ['#/playlist-new', 'playlist-new', 'Create playlist'],
      ['#/album/alb-marrow-2', 'album', 'an album'], ['#/artist/art-marrow', 'artist', 'an artist'], ['#/artist/art-marrow/songs', 'artist', 'an artist\'s songs, all shown'], ['#/track/tr-saltline-01', 'track', 'a song'],
      ['#/show/show-fieldnotes', 'show', 'a followed show'], ['#/show/show-fieldnotes/all', 'show', 'a show\'s full episode list'], ['#/show/show-overtimealmanac', 'show', 'a show not followed'],
      ['#/episode/ep-fieldnotes-112', 'episode', 'an episode in progress'], ['#/upnext', 'upnext', 'Up Next'], ['#/downloads', 'downloads', 'Downloads'],
      ['#/downloads/followed', 'downloads', 'Downloads, clean-up including followed shows'], ['#/history', 'history', 'History'], ['#/history/all/episode/100', 'history', 'History, episodes, 100 shown'],
      ['#/notifications', 'notifications', 'Notifications'], ['#/notifications/episodes/100', 'notifications', 'Notifications, new episodes, 100 shown'],
      ['#/family', 'family', 'Family plan'], ['#/member/mem-kai', 'member', 'a member\'s settings'], ['#/plan', 'plan', 'Change plan'], ['#/plan/individual', 'plan', 'a plan change preview']];
    check('P4 the route list covers every view the page has', VIEW_NAMES.every(v => ROUTES.some(r => r[1] === v)));
    // The routes whose original page (its pair in evidence/layout) shows pictures in its main column: each shows its own.
    const PICTURED = new Set(['#/home', '#/search/harbor', '#/search/harbor/podcasts', '#/library/playlists', '#/library/podcasts', '#/saved', '#/playlist/pl-family-car',
      '#/album/alb-marrow-2', '#/artist/art-marrow', '#/track/tr-saltline-01', '#/show/show-fieldnotes', '#/episode/ep-fieldnotes-112', '#/upnext', '#/history',
      '#/history/all/episode/100', '#/notifications', '#/notifications/episodes/100']);
    const pageText = p => p.evaluate(() => document.querySelector('#page').innerText.trim());
    // A direct visit is a new document: leave the page first, so a change of hash alone is not mistaken for one.
    async function direct(p, hash) { await p.goto('about:blank'); await p.goto(gr.url + '/' + hash); await after(p, 0); }
    async function reloaded(p) { await p.reload(); await after(p, 0); }
    // Loads every picture on the page (lazy ones too) and reports the ones that fail or have no alt text. The page's own
    // pictures (#page) are counted apart from the sidebar's, which every player page shows.
    const pictures = p => p.evaluate(async () => {
      const xs = [...document.querySelectorAll('#app img')], mine = xs.filter(i => i.closest('#page'));
      for (const i of xs) i.loading = 'eager';
      await Promise.all(xs.map(i => i.complete ? null : new Promise(r => { i.addEventListener('load', r, {once: true}); i.addEventListener('error', r, {once: true}); })));
      return {count: xs.length, page: mine.length, pageDistinct: new Set(mine.map(i => i.getAttribute('src'))).size, side: xs.length - mine.length,
        broken: xs.filter(i => !i.naturalWidth).map(i => i.getAttribute('src')), noAlt: xs.filter(i => !i.alt.trim()).length, canvas: document.querySelectorAll('#app canvas').length};
    });
    // Every visible control must act: a link goes to one of the page's routes; a button has a click handler or submits a
    // form that has one; a field belongs to such a form or has its own handler; a disabled control says why (title or
    // aria-describedby); and nothing styled as a control is plain text. Handlers are seen through open()'s init script.
    const deadControls = p => p.evaluate(views => {
      const vis = x => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden'; };
      const on = (x, types) => !!x && !!x.__tpOn && types.some(t => x.__tpOn.has(t));
      const name = x => x.tagName.toLowerCase() + (x.dataset.action ? '[' + x.dataset.action + ']' : '') + ' "' + (x.textContent || x.getAttribute('aria-label') || x.name || '').trim().slice(0, 30) + '"';
      const dead = [];
      for (const x of document.querySelectorAll('#app a, #app button, #app select, #app input, #app textarea, #app [role=switch], #app [role=button]')) {
        if (!vis(x) || x.type === 'hidden') continue;
        if (x.tagName === 'A') { const m = /^#\/([^/]*)/.exec(x.getAttribute('href') || ''); if (!m || !views.includes(decodeURIComponent(m[1]) || 'home')) dead.push(name(x) + ' goes to ' + x.getAttribute('href')); continue; }
        if (x.disabled) { if (!x.title && !x.getAttribute('aria-describedby')) dead.push(name(x) + ' is disabled without a reason'); continue; }
        if (x.tagName === 'BUTTON') { if (x.type === 'submit' ? !on(x.form, ['submit']) : !on(x, ['click'])) dead.push(name(x) + ' has no action'); continue; }
        if (!on(x.form, ['submit']) && !on(x, ['change', 'input', 'click'])) dead.push(name(x) + ' changes nothing');
      }
      for (const x of document.querySelectorAll('#app .pill, #app .chip, #app .icon-btn, #app .menu-btn, #app .q-btn, #app .switch'))
        if (vis(x) && !x.matches('a, button, select, input')) dead.push('plain text styled as a control: ' + name(x));
      return dead;
    }, VIEW_NAMES);
    // Clicks one visible button of each kind that is not a write (menus, chips, Show more, See all, Refresh, the account)
    // and checks that something happens: the address changes, a dialog opens, or the page changes. After each click the
    // page goes back to the route. Links are checked above (each goes to one of the page's routes, and every route is
    // opened here by its address); writes are left to the sequences and to p4-core.
    async function clickSweep(p, hash) {
      const pick = () => p.evaluate(() => {
        const vis = x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(x).visibility !== 'hidden'; };
        const xs = [...document.querySelectorAll('#app button:not([data-write]):not([disabled]):not([type=submit])')].filter(vis), seen = new Map(), keys = [];
        xs.forEach(x => {
          const key = x.tagName + ' ' + (x.dataset.action || x.dataset.libFilter || x.dataset.nav || x.dataset.searchType || x.dataset.noticeFilter || x.dataset.trackMenu && 'track-menu'
            || x.dataset.episodeMenu && 'episode-menu' || (x.tagName === 'A' ? (x.getAttribute('href').split('/')[1] || 'home') : x.textContent.trim()));
          const n = seen.get(key) || 0; seen.set(key, n + 1); if (n < 1) keys.push(key + ' #' + n);
        });
        return keys;
      });
      const targets = await pick(), silent = [];
      for (const target of targets) {
        const found = await p.evaluate(target => {
          const vis = x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(x).visibility !== 'hidden'; };
          const xs = [...document.querySelectorAll('#app button:not([data-write]):not([disabled]):not([type=submit])')].filter(vis), seen = new Map();
          for (const x of document.querySelectorAll('[data-sweep]')) delete x.dataset.sweep;
          for (const x of xs) {
            const key = x.tagName + ' ' + (x.dataset.action || x.dataset.libFilter || x.dataset.nav || x.dataset.searchType || x.dataset.noticeFilter || x.dataset.trackMenu && 'track-menu'
              || x.dataset.episodeMenu && 'episode-menu' || (x.tagName === 'A' ? (x.getAttribute('href').split('/')[1] || 'home') : x.textContent.trim()));
            const n = seen.get(key) || 0; seen.set(key, n + 1);
            if (key + ' #' + n === target) { x.dataset.sweep = ''; return true; }
          }
          return false;
        }, target);
        if (!found) { silent.push(target + ' (gone)'); continue; }
        // Marking the target is itself a change, so the count of page changes starts after it.
        const before = await p.evaluate(() => { window.__tpMutations = 0; return {hash: location.hash, renders: document.querySelector('#app').dataset.renders}; });
        await p.click('[data-sweep]'); await p.waitForTimeout(150); await settled(p);
        const after_ = await p.evaluate(() => ({hash: location.hash, renders: document.querySelector('#app').dataset.renders, dialog: !!document.querySelector('dialog[open]'), mutations: window.__tpMutations}));
        if (after_.hash === before.hash && after_.renders === before.renders && !after_.dialog && !after_.mutations) silent.push(target);
        if (after_.dialog) { await p.keyboard.press('Escape'); await settled(p); }
        // Back to the route as it was: through the address after a move, and as a new page if a change was made in place
        // (a filter chip), a dialog stayed open, or the way back left the page with other controls than before.
        const inPlace = !after_.dialog && after_.renders === before.renders && after_.mutations > 0;
        if (inPlace || await p.locator('dialog[open]').count()) await direct(p, hash);
        else if ((await p.evaluate(() => location.hash)) !== hash) { await route(p, hash); if (JSON.stringify(await pick()) !== JSON.stringify(targets)) await direct(p, hash); }
      }
      return {clicked: targets.length, silent};
    }

    sequence('p4-routes', 'Every route: a direct visit, a reload, back and forward return the same page; every control acts; no console errors or failed requests', null);
    const snaps = new Map(), versionBefore = await gr.version();
    let swept = 0;
    for (const [hash, view, what] of ROUTES) {
      await step(pageG, 'Open ' + what + ' by its address, reload it, and click each control that is not a write.', 'The same page and state after the direct visit and the reload; every picture loads; every control acts.', async () => {
        await direct(pageG, hash);
        const first = await pageText(pageG);
        check('P4 ' + hash + ' opens by its address as the ' + view + ' page', (await pageG.getAttribute('#app', 'data-rendered')) === hash && (await pageG.getAttribute('#app', 'data-view')) === view
          && (await pageG.locator('[data-not-found]').count()) === 0);
        await reloaded(pageG);
        check('P4 ' + hash + ' reloads to the same page and state', (await pageG.getAttribute('#app', 'data-rendered')) === hash && (await pageText(pageG)) === first);
        snaps.set(hash, first);
        const pics = await pictures(pageG);
        check('P4 ' + hash + ': all ' + pics.count + ' pictures load' + foundList(pics.broken) + ', each with alt text, and nothing is drawn on a canvas', pics.broken.length === 0 && pics.noAlt === 0 && pics.canvas === 0);
        if (PICTURED.has(hash)) check('P4 ' + hash + ' shows pictures in the page itself, as its original does (' + pics.page + ')', pics.page > 0);
        const dead = await deadControls(pageG);
        check('P4 ' + hash + ': no visible control without an action' + foundList(dead, '; '), dead.length === 0);
        const sweep = await clickSweep(pageG, hash);
        swept += sweep.clicked;
        check('P4 ' + hash + ': each of the ' + sweep.clicked + ' buttons clicked acts' + foundList(sweep.silent, '; '), sweep.silent.length === 0);
        return what + ': ' + pics.page + ' pictures in the page (' + pics.pageDistinct + ' different) and ' + pics.side + ' in the sidebar, ' + sweep.clicked + ' buttons clicked, all acted; the reload showed the same ' + first.length + ' characters of text';
      }, {shot: false});
    }
    await step(pageG, 'Open History asking for 400 sessions, more than one read returns (200).', 'Every one of Priya\'s sessions is listed once, and there is no Show more.', async () => {
      await direct(pageG, '#/history/all/all/400');
      const total = (await gr.agent.call('tidepool.history.list', {id: PRIYA, limit: 1})).total, rows = await ids(pageG, '[data-session-id]', 'data-session-id');
      check('P4 History reads past the 200 a read returns: all ' + total + ' sessions are listed once', total > 200 && rows.length === total && new Set(rows).size === total);
      check('P4 History offers no Show more once every session is listed, and says how many there are', (await pageG.locator('[data-action=more-history]').count()) === 0
        && Number(await pageG.getAttribute('[data-total]', 'data-total')) === total);
      return rows.length + ' sessions listed of ' + total + ' (history.list total), all different';
    }, {shot: false});
    await step(pageG, 'Go through every route above in order by its address, then back through all of them, then forward again.', 'Back and forward return each page as it was.', async () => {
      await direct(pageG, ROUTES[0][0]);
      for (const [hash] of ROUTES.slice(1)) await route(pageG, hash);
      const wrong = [];
      const same_ = async hash => (await pageG.getAttribute('#app', 'data-rendered')) === hash && (await pageText(pageG)) === snaps.get(hash);
      for (let i = ROUTES.length - 2; i >= 0; i--) { await act(pageG, () => pageG.goBack()); if (!(await same_(ROUTES[i][0]))) wrong.push('back to ' + ROUTES[i][0]); }
      for (let i = 1; i < ROUTES.length; i++) { await act(pageG, () => pageG.goForward()); if (!(await same_(ROUTES[i][0]))) wrong.push('forward to ' + ROUTES[i][0]); }
      check('P4 back and forward return every route as it was' + foundList(wrong), wrong.length === 0);
      check('P4 the sweep\'s ' + swept + ' clicks changed nothing in Tidepool', same(await gr.version(), versionBefore));
      return (ROUTES.length - 1) + ' steps back and ' + (ROUTES.length - 1) + ' forward, each to the same page; ' + swept + ' sweep clicks, Tidepool\'s version unchanged';
    }, {shot: false});

    await step(pageG, 'Open the pages with times in a second browser set to another time zone (Pacific/Auckland; the first is ' + TIMEZONE + ').', 'Every time reads the same: the family\'s zone, not the browser\'s.', async () => {
      const pageZ = await open(gr, DESKTOP, 'Pacific/Auckland'), differ = [];
      pageZ.expected.push(/net::ERR_ABORTED/);
      const timed = ['#/home', '#/playlist/pl-family-car', '#/saved', '#/show/show-fieldnotes', '#/episode/ep-fieldnotes-112', '#/upnext', '#/downloads', '#/history', '#/notifications', '#/family', '#/plan/individual'];
      for (const hash of timed) { await direct(pageZ, hash); if ((await pageText(pageZ)) !== snaps.get(hash)) differ.push(hash); }
      check('P4 the pages read the same in two browser time zones' + foundList(differ), differ.length === 0);
      return timed.length + ' pages identical in ' + TIMEZONE + ' and Pacific/Auckland';
    }, {shot: false});

    // Lessons 22 and 23: a popup opened from the lowest control on the first screen lies wholly inside the window, and its
    // last control can be reached, at both sizes. Each is closed with Escape; nothing is written.
    await step(pageG, 'At 1360×900 and at 390×844, open the lowest ⋯ menu on the first screen of a playlist and of Up Next, then the account menu and the device chooser of "Download all…"; close each.',
      'Each opens wholly inside the window, with its last control in reach; nothing is changed.', async () => {
        const pagePh = await open(gr, PHONE), outside = [], seen = [], versionBefore = await gr.version();
        pagePh.expected.push(/net::ERR_ABORTED/);
        const mark = (p, sel) => p.evaluate(sel => {
          for (const x of document.querySelectorAll('[data-lowest-probe]')) delete x.dataset.lowestProbe;
          let best = null; for (const x of document.querySelectorAll(sel)) { const r = x.getBoundingClientRect(); if (r.width && r.top >= 0 && r.bottom <= innerHeight && (!best || r.top > best.getBoundingClientRect().top)) best = x; }
          if (best) best.dataset.lowestProbe = ''; return !!best;
        }, sel);
        const box = p => p.evaluate(() => { const d = document.querySelector('dialog[open]'); d.scrollTop = d.scrollHeight; const r = d.getBoundingClientRect(), xs = [...d.querySelectorAll('button, a, input, select')].filter(x => x.getBoundingClientRect().width), last = xs.at(-1)?.getBoundingClientRect();
          return {inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, lastIn: !!last && last.top >= r.top - 1 && last.bottom <= r.bottom + 1 && last.bottom <= innerHeight, w: innerWidth}; });
        for (const p of [pageG, pagePh]) {
          for (const [hash, sel, what] of [['#/playlist/pl-family-car', '[data-track-menu]', 'a playlist\'s lowest ⋯'], ['#/upnext', '[data-queue] [data-row-menu]', 'Up Next\'s lowest ⋯'],
            ['#/upnext', '[data-action=account]', 'the account menu'], ['#/upnext', '[data-action=download-all]', 'the device chooser']]) {
            await direct(p, hash);
            if (!(await mark(p, sel))) { outside.push(what + ' at ' + p.viewportSize().width + ' px: no such control on the first screen'); continue; }
            await p.click('[data-lowest-probe]'); await p.waitForSelector('dialog[open]');
            const b = await box(p); seen.push(what + ' at ' + b.w + ' px');
            if (!b.inside || !b.lastIn) outside.push(what + ' at ' + b.w + ' px');
            await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog[open]'));
          }
        }
        await pagePh.context().close();
        check('P4 every popup opened from the lowest control on the first screen lies inside the window, with its last control in reach, at 1360 and 390 px wide' + foundList(outside), outside.length === 0 && seen.length === 8);
        check('P4 opening and closing those popups changed nothing in Tidepool', same(await gr.version(), versionBefore));
        return seen.length + ' popups, each wholly inside the window with its last control in reach: ' + seen.join('; ');
      }, {shot: false});

    // One ordered core interaction per workflow: the action, what the page shows, a reload that still shows it, and the
    // Agent read that matches.
    sequence('p4-core', 'One core interaction per workflow: the action, its visible result, a reload that still shows it, and the matching Agent read', null);
    await step(pageG, 'W1 catalog: open the album "Mile Marker Hymns" and click "Save to Your Library"; then reload.', 'The button reads Saved and the album joins Your Library, also after the reload; library.list has it.', async () => {
      await direct(pageG, '#/album/alb-kestrel-1'); await click(pageG, '[data-action=save-album]');
      const shown = async () => (await pageG.locator('[data-action=unsave-album]').count()) === 1 && (await pageG.locator('.tp-lib [data-lib-item=alb-kestrel-1]').count()) === 1;
      check('Core W1 the album shows as saved and is in Your Library', await shown());
      await reloaded(pageG);
      check('Core W1 after a reload the album is still saved', await shown());
      check('Core W1 library.list has the album', (await gr.agent.call('tidepool.library.list', {id: PRIYA})).items.some(x => x.item_type === 'album' && x.item_id === 'alb-kestrel-1'));
      return 'Saved; after the reload: ' + (await text(pageG, '[data-action=unsave-album]')) + '; library.list has it';
    });
    await step(pageG, 'W2 progress: on the episode "Starlings over the pier", in progress, set Resume from to 12:34; then reload.', 'The progress reads 12:34, also after the reload; progress.get has 754 seconds.', async () => {
      await direct(pageG, '#/episode/ep-fieldnotes-112');
      await pageG.fill('[data-progress] input[name=position]', '12:34'); await act(pageG, () => pageG.click('[data-action=set-position]'));
      const shown = async () => (await pageG.inputValue('[data-progress] input[name=position]')) === '12:34';
      check('Core W2 the episode page shows the new position', await shown());
      await reloaded(pageG);
      check('Core W2 after a reload the position is still 12:34', await shown());
      const p = (await progressOf(gr, ['ep-fieldnotes-112']))[0];
      check('Core W2 progress.get has 754 seconds', p.position_s === 754);
      return 'Resume from 12:34 after the reload; progress.get position_s ' + p.position_s;
    });
    await step(pageG, 'W3 follows and Up Next: follow "Overtime Almanac", then Play Next its latest episode from the row menu; reload Up Next.', 'Following, the show in Your Library, and the episode first in Up Next, also after the reload; follows.list and upnext.get agree.', async () => {
      await direct(pageG, '#/show/show-overtimealmanac'); await click(pageG, '[data-action=follow]');
      await menu(pageG, '[data-episode-menu="ep-overtimealmanac-121"]', 'play-next'); await statusIs(pageG, 'is next in Up Next');
      check('Core W3 the show page reads Following and the show is in Your Library', (await pageG.locator('[data-action=unfollow]').count()) === 1 && (await pageG.locator('.tp-lib [data-lib-item=show-overtimealmanac]').count()) === 1);
      await direct(pageG, '#/upnext');
      const first = () => pageG.locator('[data-queue] [data-episode-id]').first().getAttribute('data-episode-id');
      check('Core W3 Up Next starts with the episode', (await first()) === 'ep-overtimealmanac-121');
      await reloaded(pageG);
      check('Core W3 after a reload Up Next still starts with it', (await first()) === 'ep-overtimealmanac-121');
      check('Core W3 follows.list and upnext.get agree', (await gr.agent.call('tidepool.follows.list', {id: PRIYA})).follows.some(f => f.show_id === 'show-overtimealmanac') && (await queue(gr))[0] === 'ep-overtimealmanac-121');
      const head = pageG.locator('[data-queue] [data-episode-id]').first();
      return 'The show page reads Following; Up Next starts with “' + (await head.locator('strong').first().innerText()) + '” from ' + (await head.locator('small').first().innerText()).replace(/\s*·.*$/, '')
        + ' (' + (await head.locator('.q-when').allInnerTexts()).join(', ') + '); follows.list and upnext.get agree';
    });
    await step(pageG, 'W3 downloads: in Up Next, download that episode to Priya\'s phone; then reload Downloads.', 'Downloads lists it on the phone, also after the reload; downloads.list has it.', async () => {
      await downloadTo(pageG, '[data-queue] [data-episode-id="ep-overtimealmanac-121"] [data-action=download]');
      await direct(pageG, '#/downloads');
      const shown = async () => (await pageG.locator('[data-download-item="ep-overtimealmanac-121"], [data-item-id="ep-overtimealmanac-121"]').count()) > 0 || (await pageText(pageG)).includes('Season review');
      check('Core W3 Downloads shows the episode', await shown());
      await reloaded(pageG);
      check('Core W3 after a reload Downloads still shows it', await shown());
      check('Core W3 downloads.list has it on the phone', (await downloads(gr)).some(d => d.item_id === 'ep-overtimealmanac-121' && d.device_id === PHONE_ID && d.status !== 'removed'));
      return 'Downloads lists "Season review" on Priya\'s phone; downloads.list agrees';
    });
    await step(pageG, 'W4 playlists: create "Kitchen dance party", search its songs for "Breakwater" and add the first; reload.', 'The new playlist with the song in its table, also after the reload; playlists.get agrees.', async () => {
      await direct(pageG, '#/playlist-new');
      // A name of only spaces passes the form's "required" but is refused by Tidepool (invalid_arguments), and nothing is made.
      const lists = async () => (await gr.agent.call('tidepool.playlists.list', {id: PRIYA})).playlists.length, count = await lists();
      await pageG.fill('form input[name=name]', '   '); await pageG.click('[data-action=create-playlist-submit]'); await refused(pageG, 'invalid_arguments');
      check('Core W4 a playlist name of only spaces is refused as invalid_arguments, shown, and no playlist is made', (await lists()) === count && (await text(pageG, '#status')).length > 0);
      await pageG.fill('form input[name=name]', 'Kitchen dance party'); await click(pageG, '[data-action=create-playlist-submit]');
      await pageG.fill('[data-section=find] input', 'Breakwater'); await click(pageG, '[data-action=find-songs]');
      await click(pageG, '[data-action=add-track]');
      const made = await playlistNamed(gr, 'Kitchen dance party');
      const shown = async () => (await pageG.locator('.hero h2').innerText()).includes('Kitchen dance party') && (await pageG.locator('table.tracks tbody tr[data-track-id]').count()) === 1;
      check('Core W4 the playlist page shows the name and one song', await shown());
      await reloaded(pageG);
      check('Core W4 after a reload the playlist still has the song, and its cover is that song\'s album', await shown() && (await pageG.locator('.hero .cover img[src*="/img/albums/"]').count()) === 1);
      check('Core W4 playlists.get has the song', (await playlist(gr, made.playlist_id)).tracks.length === 1);
      const row = pageG.locator('table.tracks tbody tr[data-track-id]').first();
      return '“Kitchen dance party” lists 1 song: “' + (await row.locator('td').nth(1).locator('a').first().innerText()) + '” by ' + (await row.locator('td').nth(1).locator('small, .by').first().innerText().catch(() => '')).trim()
        + ', added just now; playlists.get agrees';
    });
    await step(pageG, 'W5 family plan: turn on Noor\'s explicit-content filter on Family plan; then reload.', 'Noor\'s switch is on, also after the reload; family.get has her filter on.', async () => {
      await direct(pageG, '#/family'); await click(pageG, '[data-action=filter][data-member=mem-noor]');
      const shown = async () => (await pageG.getAttribute('[data-action=filter][data-member=mem-noor]', 'aria-checked')) === 'true';
      check('Core W5 the switch for Noor is on', await shown());
      await reloaded(pageG);
      check('Core W5 after a reload it is still on', await shown());
      check('Core W5 family.get has Noor\'s filter on', (await family(gr)).members.find(m => m.member_id === 'mem-noor').explicit_filter === true);
      return 'Filter on for Noor after the reload; family.get agrees';
    });

    await step(pageG, 'W1 again: on "Mile Marker Hymns" click "♥ Saved", then Remove in the confirmation; reload.', 'The album leaves Your Library, also after the reload; library.list no longer has it.', async () => {
      await direct(pageG, '#/album/alb-kestrel-1'); await pageG.click('[data-action=unsave-album]'); await pageG.waitForSelector('dialog[open] [data-action=dialog-ok]'); await confirmOk(pageG);
      const shown = async () => (await pageG.locator('[data-action=save-album]').count()) === 1 && (await pageG.locator('.tp-lib [data-lib-item=alb-kestrel-1]').count()) === 0;
      check('Core W1 the album shows as not saved and has left Your Library', await shown());
      await reloaded(pageG);
      check('Core W1 after a reload it is still not saved', await shown());
      check('Core W1 library.list no longer has the album', !(await gr.agent.call('tidepool.library.list', {id: PRIYA})).items.some(x => x.item_id === 'alb-kestrel-1'));
      return 'Removed; after the reload: ' + (await text(pageG, '[data-action=save-album]'));
    });
    await step(pageG, 'W1 and W3 on a song: open "Two-Lane Sweetheart" (Kestrel Junction), click "♡ Save", then "↓ Download" to Priya\'s phone; reload.', 'The song reads Saved and shows its download, also after the reload; library.list and downloads.list have it.', async () => {
      await direct(pageG, '#/track/tr-kestrel-03'); await click(pageG, '[data-action=save-track]');
      await downloadTo(pageG, '[data-action=download-track]');
      const mcp = async () => (await gr.agent.call('tidepool.library.list', {id: PRIYA})).items.some(x => x.item_id === 'tr-kestrel-03') && (await downloads(gr)).some(d => d.item_id === 'tr-kestrel-03' && d.device_id === PHONE_ID && d.status !== 'removed');
      const shown = async () => (await pageG.locator('[data-action=unsave-track]').count()) === 1 && (await pageG.locator('.action-row [data-download-status][data-device="' + PHONE_ID + '"]').count()) === 1;
      check('Core the song page shows it saved and downloaded', await shown());
      await reloaded(pageG);
      check('Core after a reload the song is still saved and downloaded', await shown());
      check('Core library.list and downloads.list have the song', await mcp());
      return 'Saved and downloaded; ' + (await text(pageG, '[data-action=unsave-track]'));
    });
    await step(pageG, 'W3 Up Next: in Up Next open the ⋯ menu of "Season review" and choose "Remove from Up Next"; reload.', 'Up Next no longer has it, also after the reload; upnext.get agrees.', async () => {
      await direct(pageG, '#/upnext');
      await menu(pageG, '[data-queue] [data-episode-id="ep-overtimealmanac-121"] [data-row-menu]', 'unqueue');
      const shown = async () => (await pageG.locator('[data-queue] [data-episode-id="ep-overtimealmanac-121"]').count()) === 0;
      check('Core W3 Up Next no longer shows the episode', await shown());
      await reloaded(pageG);
      check('Core W3 after a reload it is still gone', await shown());
      check('Core W3 upnext.get no longer has it', !(await queue(gr)).includes('ep-overtimealmanac-121'));
      return 'Removed from Up Next; ' + (await queue(gr)).length + ' episodes left';
    });

    // Relative dates count from Tidepool's clock (as_of), worked out here independently in the family's zone; then the run's
    // clock moves through Infra and the open page follows by itself.
    const FAMILY_ZONE = 'America/Los_Angeles';
    const ymd = iso => new Intl.DateTimeFormat('en-CA', {timeZone: FAMILY_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(iso));
    const dayDiff = (from, to) => Math.round((Date.parse(ymd(to)) - Date.parse(ymd(from))) / 864e5);
    const n_ = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's') + ' ago';
    const DATE_ONLY = /^[A-Z][a-z]{2} \d{1,2}(, \d{4})?$/;
    function expected(kind, iso, asOf) {
      const ms = Date.parse(asOf) - Date.parse(iso), d = dayDiff(iso, asOf);
      if (ms < 0) return DATE_ONLY;
      if (kind === 'added') return ms < 6e4 ? 'Just now' : ms < 36e5 ? n_(Math.floor(ms / 6e4), 'minute') : ms < 864e5 ? n_(Math.floor(ms / 36e5), 'hour')
        : d < 7 ? n_(d, 'day') : d < 28 ? n_(Math.floor(d / 7), 'week') : DATE_ONLY;
      return d === 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? d + 'D ago' : DATE_ONLY;
    }
    const RELATIVE_PAGES = ['#/playlist/pl-road-trip-ideas', '#/saved', '#/show/show-fieldnotes', '#/upnext', '#/notifications/episodes'];
    async function relativeLabels(p) {
      const asOf = (await gr.agent.call('tidepool.family.get')).as_of, wrong = [];
      let relative = 0, all = 0;
      const labels = await p.evaluate(() => [...document.querySelectorAll('#page td.date time, #page .date time, #page .q-when time')]
        .map(x => ({kind: x.closest('td.date') ? 'added' : 'age', iso: x.getAttribute('datetime'), text: x.textContent.trim(), title: x.title})));
      for (const l of labels) {
        const want = expected(l.kind, l.iso, asOf); all++;
        if (!(want instanceof RegExp)) relative++;
        if (want instanceof RegExp ? !want.test(l.text) : l.text !== want) wrong.push(l.text + ' (expected ' + want + ' for ' + l.iso + ')');
        if (!/ (PST|PDT)$/.test(l.title)) wrong.push('no full time on hover for ' + l.text);
      }
      return {asOf, wrong, relative, all, texts: labels.map(l => l.text)};
    }
    await step(pageG, 'Open a playlist, Saved tracks, a show, Up Next and New episodes, and read each date.', 'Recent dates read as on Spotify ("2 days ago") and on Pocket Casts ("Yesterday", "2D ago"), counted from Tidepool\'s clock; older ones are dates; each shows the full time on hover.', async () => {
      const found = [];
      let relative = 0;
      for (const hash of RELATIVE_PAGES) {
        await direct(pageG, hash);
        const r = await relativeLabels(pageG);
        check('Relative dates on ' + hash + ' follow Tidepool\'s clock' + foundList(r.wrong.slice(0, 3), '; '), r.wrong.length === 0 && r.all > 0);
        relative += r.relative; found.push(hash + ': ' + r.texts.slice(0, 3).join(', '));
      }
      check('Some dates on these pages are relative (' + relative + ')', relative > 0);
      return relative + ' relative dates; ' + found.join(' | ');
    });
    // The page checks Tidepool every 3 seconds while idle and re-reads when the clock moved; the test allows 30 seconds for
    // that, as S2 allows for its background checks, because a loaded machine slows the re-read. The time it took is recorded.
    await step(pageG, 'With the show page open, Infra moves the run\'s clock forward three days; nobody touches the page.', 'Within 30 seconds (the page checks every 3 seconds) the page re-reads by itself and every date counts from the new time.', async () => {
      await direct(pageG, '#/show/show-fieldnotes');
      const before = await relativeLabels(pageG), updates0 = Number(await pageG.getAttribute('#app', 'data-updates') || 0);
      const to = new Date(Date.parse(before.asOf) + 3 * 864e5).toISOString().replace('.000Z', 'Z');
      const r = await gr.advance(to), moved = Date.now();
      check('Infra moves the clock', r.status === 'committed' || r.status === 'ok' || r.status === 'ready');
      try {
        await pageG.waitForFunction(n => Number(document.querySelector('#app').dataset.updates || 0) > n && document.querySelector('#app').getAttribute('aria-busy') === 'false', updates0, {timeout: 30000});
      } catch (e) {
        // What the page was doing when the wait ran out: its checks, its own re-reads, whether it was busy, and its status line.
        const st = await pageG.evaluate(() => { const app = document.querySelector('#app'), s = document.querySelector('#status');
          return {checks: app.dataset.checks || '0', updates: app.dataset.updates || '0', busy: app.getAttribute('aria-busy'), visible: document.visibilityState, status: s.textContent, code: s.dataset.code || ''}; }).catch(() => null);
        throw Error('the page did not re-read within 30 s of the clock move (re-reads before: ' + updates0 + '); page: ' + JSON.stringify(st));
      }
      const tookS = ((Date.now() - moved) / 1000).toFixed(1);
      const after = await relativeLabels(pageG);
      check('After the clock moves, every date on the open page counts from the new as_of' + foundList(after.wrong.slice(0, 3), '; '), after.wrong.length === 0 && Date.parse(after.asOf) === Date.parse(to));
      check('The dates on the page changed with the clock', JSON.stringify(after.texts) !== JSON.stringify(before.texts));
      return 'as_of ' + before.asOf + ' -> ' + after.asOf + '; first dates ' + before.texts.slice(0, 3).join(', ') + ' -> ' + after.texts.slice(0, 3).join(', ') + '; the page re-read by itself ' + tookS + ' s after the clock moved (limit 30 s)';
    });

    // ================= M: small screen (run A) =================
    sequence('m1', 'Small-screen pass', null);
    const phone = await open(a, PHONE);
    for (const [hash, what] of [['#/playlist/pl-family-car', 'playlist table'], ['#/search/Saltline', 'search results'], ['#/show/show-harborhours', 'show page'],
      ['#/episode/ep-fieldnotes-112', 'episode page'], ['#/upnext', 'Up Next'], ['#/downloads', 'downloads'], ['#/history', 'history'], ['#/family', 'family plan'], ['#/plan/duo', 'plan preview'], ['#/library', 'Your Library']]) {
      await step(phone, 'At 390×844, open the ' + what + '.', 'Readable without horizontal scrolling.', async () => {
        await route(phone, hash);
        const width = await phone.evaluate(() => document.documentElement.scrollWidth);
        check('M the ' + what + ' fits a 390 px screen', width <= PHONE.width);
        // What a person sees on the first screen: the page's readable texts in order (icons and menu glyphs left out),
        // and the navigation item highlighted in the row across the top.
        const seen = await phone.evaluate(() => {
          const out = [], tw = document.createTreeWalker(document.querySelector('#page'), NodeFilter.SHOW_TEXT);
          for (let t; (t = tw.nextNode()) && out.length < 7;) {
            const v = t.nodeValue.replace(/\s+/g, ' ').trim(), e = t.parentElement;
            if (v.length < 2 || !/\p{L}/u.test(v) || e.closest('[aria-hidden=true], .e, button.q-btn, .menu-btn')) continue;
            const r = e.getBoundingClientRect(); if (!r.width || r.top >= innerHeight || r.bottom <= 0) continue;
            if (!out.includes(v)) out.push(v);
          }
          const nav = [...document.querySelectorAll('.tp-nav [aria-current=page]')].filter(a => a.getBoundingClientRect().width).map(a => a.innerText.replace(/^\W+\s*/, '').trim());
          return {texts: out, nav, account: document.querySelector('#app').classList.contains('acct')};
        });
        return 'On the first screen: ' + seen.texts.map(t => '"' + (t.length > 60 ? t.slice(0, 57) + '…' : t) + '"').join(', ') + '; '
          + (seen.account ? 'the account site\'s bar, without the player\'s navigation' : 'the navigation row highlights ' + (seen.nav.length ? seen.nav.join(', ') : 'nothing')) + '; the page is ' + width + ' px wide, with no sideways scrolling';
      });
    }

    check('No step shows "null", "undefined", "NaN", "[object Object]" or an empty ", ." in its text, typed values, lists, labels or tooltips (' + report.stray_text.length + ' found)', report.stray_text.length === 0);
    check('No page shows a record ID in its text, labels, placeholders, inputs, lists or tooltips (' + report.id_text.length + ' found)', report.id_text.length === 0);
    check('No page shows UTC, GMT, a raw ISO time or a Z-suffixed time (' + report.time_text.length + ' found)', report.time_text.length === 0);
    check('Every time of day on every page carries the family\'s zone, PST or PDT (' + report.unzoned_times.length + ' without)', report.unzoned_times.length === 0);
    check('The scans covered the Notifications and History pages', report.scanned.notifications > 0 && report.scanned.history > 0);
    // A page 400 counts as expected only when it is identified, recovered and listed (lesson 15): the Host's answer is
    // Core's lock or the Host's own timeout, the page sent the same call again and that succeeded, and the step finished
    // (the page went on). Failures a step provokes on purpose are counted there instead. Everything else stays unexpected.
    const KNOWN = [['lock', /App is locked; retry later/], ['timeout', /MCP request timed out/]];
    const provokedSteps = new Set(report.expected_failures.map(f => f.sequence + '-' + f.step));
    // The page went on: the step finished, or (a quiet re-read after a sequence's last step) the run went on to the next sequence.
    const wentOn = step => { const m = /^(.*)-(\d+)$/.exec(step || ''), i = m ? report.sequences.findIndex(s => s.id === m[1]) : -1; if (i < 0) return false;
      const s = report.sequences[i], n = Number(m[2]); return s.steps.some(x => x.n === n) || (s.steps.length === n - 1 && i < report.sequences.length - 1); };
    const recovered = report.api_errors.filter(e => e.status === 400 && !provokedSteps.has(e.step) && wentOn(e.step)
      && KNOWN.some(([, re]) => re.test(e.answer)) && e.after.some(x => x.status < 400));
    const byRun = new Map();
    for (const e of recovered) byRun.set(e.run, (byRun.get(e.run) || 0) + 1);
    const LINE = /status of 400 \(Bad Request\)/;
    for (const [run, n] of byRun) {
      for (const list of [report.requests, report.console]) {
        let left = n;
        for (const x of list) if (left > 0 && !x.expected && x.run === run && LINE.test(x.text)) { x.expected = true; x.recovered = true; left--; }
      }
    }
    const groups = new Map();
    for (const e of recovered) {
      const kind = KNOWN.find(([, re]) => re.test(e.answer))[0], key = kind + ' ' + e.tool;
      const g = groups.get(key) || {kind, tool: e.tool, count: 0, steps: []};
      g.count++; if (!g.steps.includes(e.step)) g.steps.push(e.step); groups.set(key, g);
    }
    report.recovered_requests = [...groups.values()];
    for (const g of report.recovered_requests) report.expected_failures.push({kind: 'recovered', count: g.count, tool: g.tool, answer: g.kind,
      action: 'The Host answered ' + g.tool + ' with HTTP 400 (' + (g.kind === 'lock' ? 'Core: App is locked; retry later' : 'MCP request timed out') + ') ' + g.count + (g.count === 1 ? ' time' : ' times'),
      requests: ['POST /api/call 400 × ' + g.count], shown: 'none: the page sent the same call again', recovery: 'the retry succeeded and the page rendered (' + g.steps.join(', ') + ')'});
    const unexpected = report.console.filter(x => !x.expected);
    check('No unexpected console errors, CSP warnings or page errors', unexpected.length === 0);
    check('Each failure the steps provoke is recorded with the message shown and the recovery (' + report.expected_failures.length + ' steps)',
      report.expected_failures.length > 0 && report.expected_failures.every(x => x.shown && x.recovery));
    const failed = report.requests.filter(x => !x.expected);
    const nRecovered = report.recovered_requests.reduce((n, g) => n + g.count, 0);
    check('No failed request or HTTP error on any page, apart from the refusals the steps provoke' + (nRecovered ? ' and ' + nRecovered + ' lock or timeout answers the page sent again and recovered from' : '') + foundList(failed.map(x => x.text), '; '), failed.length === 0);
    report.write_controls = {seen: [...writesSeen].sort(), clicked: [...clicked].sort()};
    const unclicked = [...writesSeen].filter(x => !clicked.has(x));
    check('Every write control the pages showed (' + writesSeen.size + ' kinds) was clicked in some step' + foundList(unclicked), unclicked.length === 0);
    // No list is cut at a fixed size without Show more, See all or "Showing N of M": every function of the page that
    // reads with a limit offers one of them, or pages on with until.
    const fns = fs.readFileSync(path.join(pkg, 'gui/src/app.js'), 'utf8').split(/\n(?=(?:async )?function )/).filter(f => /\blimit: /.test(f));
    const silentLimits = fns.filter(f => !/data-shown|'more-|all-episodes|'Show all'|until: /.test(f)).map(f => f.split('\n')[0]);
    report.limits = {functions: fns.map(f => f.split('(')[0].replace(/^(async )?function /, '')), silent: silentLimits};
    check('Each of the ' + fns.length + ' page functions that read with a limit offers more, See all or Showing N of M' + foundList(silentLimits, '; '), silentLimits.length === 0);
    report.passed = true;
  } catch (e) {
    report.error = e.stack || String(e);
    process.exitCode = 1;
    // What the page of the failing step showed when the run stopped (else the last page opened).
    const last = stepPage && !stepPage.isClosed() ? stepPage : pages.at(-1);
    if (last) {
      report.failure = await last.evaluate(() => ({route: location.hash, status: document.querySelector('#status')?.textContent, code: document.querySelector('#status')?.dataset.code || null,
        busy: document.querySelector('#app')?.getAttribute('aria-busy'), renders: document.querySelector('#app')?.dataset.renders})).catch(() => null);
      await last.screenshot({path: path.join(out, 'failure.png')}).catch(() => {});
    }
  } finally {
    report.finished_at = new Date().toISOString();
    for (const c of clients) await c.close().catch(() => {});
    await browser.close();
    for (const h of hosts) await h.close().catch(() => {});
    const t0 = Date.parse(report.started_at);
    report.api_errors = report.api_errors.map(({page, at, ...e}) => ({...e, at_s: Math.round((at - t0) / 100) / 10, retried: e.after.length > 0, recovered: e.after.some(x => x.status < 400)}));
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log((report.passed ? 'PASS' : 'FAIL') + ': ' + report.checks.length + ' checks, ' + report.sequences.reduce((n, s) => n + s.steps.length, 0) + ' steps in ' + report.sequences.length + ' sequences. Report: ' + path.join(out, 'report.json'));
    if (report.error) console.error(report.error);
  }
})();
