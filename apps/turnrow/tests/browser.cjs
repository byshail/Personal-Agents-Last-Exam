#!/usr/bin/env node
'use strict';
// Browser acceptance for Turnrow's business page on the public Web Host, with the evaluation dataset.
// Drives the real controls in Chromium and checks each outcome through a separate Agent MCP client on the same run;
// incoming events and clock moves go through a separate Infra client, as the outside world would send them. Writes an
// ordered, annotated sequence per workflow, screenshots and report.json.
// It also runs the checks of part 4 of the GUI standard (docs/gui-standard.md on main, from #348): no console error or
// failed request on any route; a direct visit, a reload and Back and Forward keep each route's page and state; every
// visible control on each page responds; no read in gui/src/ is cut by a fixed limit without paging or "Showing N of
// M"; and each workflow's core write is followed in order by its visible result, a reload that still shows it and the
// MCP readback (report.core_interactions).
// Needs Playwright (the repository pins playwright 1.56.1 for browser tests; `npm ci` at the repository root, then
// `npx playwright install chromium`). Not part of `npm test`, which needs no install.
// Usage, from the repository root: node apps/turnrow/tests/browser.cjs [--out DIR] [--port FIRST]
// (--port: the Hosts listen on FIRST, FIRST + 1, ... instead of free ports.)
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const {startTurnrow} = require('../examples/web.cjs');

const pkg = path.resolve(__dirname, '..'), repo = path.resolve(pkg, '../..');
const runtime = process.env.PALE_RUNTIME_ROOT ? path.resolve(process.env.PALE_RUNTIME_ROOT) : path.join(repo, 'runtime');
const {Client} = require(path.join(runtime, 'client.cjs'));
const {digestTree} = require(path.join(runtime, 'verify.cjs'));
const outIndex = process.argv.indexOf('--out'), portIndex = process.argv.indexOf('--port'), channelIndex = process.argv.indexOf('--channel');
// --channel chrome: drive the installed Google Chrome (as reviewers use) instead of Playwright's Chromium.
const channel = channelIndex > 0 ? process.argv[channelIndex + 1] : null;
const out = path.resolve(outIndex > 0 ? process.argv[outIndex + 1] : path.join(repo, '.artifacts/turnrow-web'));
let nextPort = portIndex > 0 ? Number(process.argv[portIndex + 1]) : 0;
const port = () => nextPort ? nextPort++ : 0;
const load = file => JSON.parse(fs.readFileSync(path.join(pkg, file), 'utf8'));
const data = file => load('data/evaluation/' + file);
const DESKTOP = {width: 1360, height: 900}, PHONE = {width: 390, height: 844}, TIMEZONE = 'Asia/Kolkata';
const git = args => {try {return execFileSync('git', ['-C', pkg, ...args], {encoding: 'utf8'}).trim();} catch {return null;}};
// The account's zone comes from turnrow.account.get; the page shows every time there, formatted as below. The browser
// runs in another zone (TIMEZONE) to prove it is unused.
const ACCOUNT_ZONE = data('seed.json').time_zone;
const zoned = options => new Intl.DateTimeFormat('en-US', {timeZone: ACCOUNT_ZONE, ...options});
const partsOf = (options, iso) => Object.fromEntries(zoned(options).formatToParts(new Date(iso)).map(x => [x.type, x.value]));
const shownTime = iso => {const p = partsOf({year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZoneName: 'short'}, iso); return p.month + ' ' + p.day + ', ' + p.year + ', ' + p.hour + ':' + p.minute + ' ' + p.dayPeriod + ' ' + p.timeZoneName;};
const shownHour = iso => {const p = partsOf({hour: 'numeric', minute: '2-digit', hour12: true, timeZoneName: 'short'}, iso); return p.hour + ':' + p.minute + ' ' + p.dayPeriod + ' ' + p.timeZoneName;};
const ZONE_TIME = /^[A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2} (AM|PM) (PST|PDT)$/;
const money = c => '$' + (c / 100).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
// Every Turnrow record ID carries one of these prefixes; the seeds' own IDs are counted to show the pattern covers
// them. Seat codes ("104-F-9") and section codes (ORCH, MEZZ, BALC) are watched as well: the page names seats and
// sections as a fan reads them.
const PREFIX = /(?<![A-Za-z0-9-])((?:show|venue|mkt|lst|sale|pur|clm|alt|led|tk|ntc|acct|person|payout|penalty)-[a-z0-9][a-z0-9-]*)/;
const SEAT_CODE = /(?<![A-Za-z0-9-])((?:\d{3}|ORCH|MEZZ|BALC)-[A-Z]{1,2}-\d{1,3}|ORCH|MEZZ|BALC)(?![A-Za-z0-9-])/;
const IDS = (() => {
  const ids = new Set();
  for (const seed of [data('seed.json'), load('examples/task-data/seed.json')]) {
    ids.add(seed.account_id);
    for (const [kind, key] of [['shows', 'show_id'], ['venues', 'venue_id'], ['market_listings', 'listing_id'], ['wallet', 'ticket_id'], ['listings', 'listing_id'], ['sales', 'sale_id'],
      ['purchases', 'purchase_id'], ['claims', 'claim_id'], ['alerts', 'alert_id'], ['ledger', 'entry_id'], ['notices', 'notice_id']]) for (const r of seed[kind] || []) ids.add(r[key]);
  }
  for (const b of [data('binding.json'), load('examples/task-data/binding.json')]) {for (const p of b.people || []) ids.add(p.person_id); for (const a of b.accounts || []) ids.add(a.account_id);}
  return [...ids];
})();

const SC = 'show-sable-coast-1212', SJ = 'show-saltjacks-1219', GO = 'show-glass-orchard-1204', WP = 'show-chamber-winter-1218';
const event = id => load('examples/events.json').find(e => e.event_id === id);

(async () => {
  fs.mkdirSync(out, {recursive: true});
  for (const f of fs.readdirSync(out)) if (/^[a-z]+\d.*\.png$/.test(f)) fs.rmSync(path.join(out, f));
  const browser = await chromium.launch({headless: true, ...(channel ? {channel} : {})});
  const report = {
    schema: 'turnrow.browser-acceptance.v1', app_id: 'turnrow', package_sha256: digestTree(pkg),
    package_commit: git(['log', '-1', '--format=%H', '--', '.']), package_tree_clean: git(['status', '--porcelain', '--', '.']) === '',
    node: process.version, playwright: require('playwright/package.json').version, browser: channel === 'chrome' ? 'Google Chrome ' + browser.version() : channel ? channel + ' ' + browser.version() : 'Chromium ' + browser.version() + ' (Playwright ' + require('playwright/package.json').version + ')',
    viewports: {desktop: DESKTOP, phone: PHONE}, browser_timezone: TIMEZONE, account_time_zone: ACCOUNT_ZONE, dataset_clock: data('clock.json').initial_time,
    account: data('seed.json').account_id, started_at: new Date().toISOString(), runs: {}, checks: [], sequences: [], console: [], requests: [], aborted: [], expected_failures: [], core_interactions: [], controls: [], mcp_confirmations: 0,
    visible_scan: {states: 0, ids_watched: IDS.length, ids_matching_pattern: IDS.filter(id => PREFIX.test(id)).length, times_seen: 0, hits: []}, passed: false,
  };
  const hosts = [], clients = [], transients = [];
  // A failed check names what was seen, when the caller says.
  const check = (name, value, seen) => {assert.ok(value, name + (seen === undefined ? '' : ' — seen: ' + JSON.stringify(seen))); report.checks.push(name);};
  let seq;
  const sequence = (id, title, reference) => {seq = {id, title, reference, steps: []}; report.sequences.push(seq);};
  // Each step's page state is scanned: its visible text, labels, placeholders, tooltips, options and the values of
  // text inputs must hold no UTC, GMT, Z-suffixed or raw ISO time, no clock time without PST or PDT, no Turnrow record
  // ID and no seat or section code; every shown <time> must be in the account zone's format.
  async function scan(page, where) {
    const seen = await page.evaluate(() => {
      const shown = n => n.getClientRects().length > 0;
      const texts = [document.body.innerText];
      for (const n of document.querySelectorAll('[placeholder],[aria-label],[title],[alt]'))
        for (const a of ['placeholder', 'aria-label', 'title', 'alt']) if (n.hasAttribute(a)) texts.push(n.getAttribute(a));
      // datetime-local inputs hold an ISO wall time that the browser shows in its own date format; their labels name
      // the account's zone. Checkbox and radio values are never shown.
      for (const n of document.querySelectorAll('input,textarea')) if (!['datetime-local', 'checkbox', 'radio', 'hidden'].includes(n.type)) texts.push(n.value);
      const ids = [...document.querySelectorAll('input[type=checkbox],input[type=radio]')].map(n => n.value);
      for (const n of document.querySelectorAll('option')) texts.push(n.textContent, n.value);
      return {texts, ids, times: [...document.querySelectorAll('time')].filter(shown).map(t => t.textContent.trim())};
    });
    const hit = (kind, value) => report.visible_scan.hits.push({where, kind, value});
    const near = (t, m) => '"' + t.slice(Math.max(0, m.index - 30), m.index + m[1].length + 30).replace(/\s+/g, ' ') + '"';
    for (const t of seen.texts) {
      for (const m of t.matchAll(/\bUTC\b|\bGMT\b|\bIST\b|\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?Z\b|\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/g)) hit('utc-or-raw-time', m[0]);
      for (const m of t.matchAll(/\b\d{1,2}:\d{2}\s?(?:AM|PM)\b(?! (?:PST|PDT)\b)/g)) hit('time-without-zone', m[0]);
      for (const m of t.matchAll(new RegExp(PREFIX.source, 'g'))) hit('id', m[1] + ' in ' + near(t, m));
      for (const m of t.matchAll(new RegExp(SEAT_CODE.source, 'g'))) hit('seat-or-section-code', m[1] + ' in ' + near(t, m));
    }
    // Lesson 11: no empty value where a value belongs.
    for (const t of seen.texts) for (const m of t.matchAll(/(?<![A-Za-z])(?:null|undefined|NaN)(?![A-Za-z])|\[object Object\]/g)) hit('empty-value', m[0] + ' in "' + t.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, ' ') + '"');
    for (const v of seen.ids) if (PREFIX.test(v)) hit('id-in-input-value', v);
    for (const t of seen.times) if (!ZONE_TIME.test(t)) hit('time-format', t);
    report.visible_scan.states++; report.visible_scan.times_seen += seen.times.length;
  }
  async function step(page, action, expected, observe, {shot = true} = {}) {
    const n = seq.steps.length + 1, file = seq.id + '-' + String(n).padStart(2, '0') + '.png';
    // A core interaction reloads the page inside observe; reloaded() then takes this step's picture before the reload.
    page.stepShot = shot ? {path: path.join(out, file), taken: false, dialog: null} : null;
    const before = report.mcp_confirmations, observed = await observe();
    await scan(page, seq.id + '-' + n);
    let dialogOpen = null;
    if (shot && page.stepShot.taken) dialogOpen = page.stepShot.dialog;
    else if (shot) {dialogOpen = (await page.locator('dialog[open]').count()) > 0; await page.screenshot({path: path.join(out, file)});}
    page.stepShot = null;
    seq.steps.push({n, action, expected, observed, screenshot: shot ? file : null, dialog_open_in_screenshot: dialogOpen, url_route: new URL(page.url()).hash || '#/', mcp_calls: report.mcp_confirmations - before});
  }
  // One run: the Host, an independent Agent MCP client and an Infra client, all on the same run state.
  async function host(run, opts = {}) {
    // Each run keeps its state under the output folder, fresh for every test run.
    const stateDir = path.join(out, 'state', run);
    fs.rmSync(stateDir, {recursive: true, force: true}); fs.mkdirSync(stateDir, {recursive: true});
    const h = await startTurnrow({run, stateDir, port: port(), ...opts});
    hosts.push(h);
    const agent = new Client('turnrow', 'agent', run, h.stateDir, 'turnrow-browser-independent', {registry: h.registry});
    const infra = new Client('turnrow', 'infra', run, h.stateDir, 'turnrow-browser-world', {registry: h.registry});
    await agent.initialize(); await infra.initialize(); clients.push(agent, infra);
    // Core serialises calls with a short lock and answers "App is locked; retry later. No write was committed." when
    // a call waits too long (open pages re-read every 3 s, and the machine may be busy). Such a call is retried.
    const patient = client => ({call: async (name, args) => {
      for (let i = 0; ; i++) {
        try {return await client.call(name, args);}
        // Writes and events carry a request or event ID, so a retried one applies once.
        catch (e) {if (i < 6 && /App is locked|MCP request timed out/.test(e.message)) {await new Promise(done => setTimeout(done, 300 * (i + 1))); continue;} throw e;}
      }
    }});
    const [agentP, infraP] = [patient(agent), patient(infra)];
    const counted = client => ({call: async (name, args) => {report.mcp_confirmations++; return client.call(name, args);}});
    const version = async () => (await agentP.call('turnrow.account.get')).version;
    let n = 0;
    const world = {
      apply: async e => {const r = await infraP.call('env.apply_event', {expected_version: await version(), event: e}); assert.equal(r.status, 'committed', 'event ' + e.event_id + ': ' + r.status + ' ' + (r.message || '')); return r;},
      advance: async to => {const r = await infraP.call('env.advance_time', {expected_version: await version(), virtual_now: to, request_id: run + '-clock-' + (++n)}); assert.equal(r.status, 'committed', 'advance: ' + r.status + ' ' + (r.message || '')); return r;},
    };
    const write = async (name, args) => {report.mcp_confirmations++; return agentP.call(name, {...args, expected_version: await version(), request_id: run + '-independent-' + (++n)});};
    report.runs[run] = {account: opts.account || 'ines', profile: opts.profile || 'sandbox', clock: opts.clock || null, state_dir: path.relative(out, h.stateDir)};
    return {...h, agent: counted(agentP), world, write};
  }
  async function open(h, viewport = DESKTOP, timezoneId = TIMEZONE) {
    const context = await browser.newContext({viewport, timezoneId});
    const page = await context.newPage();
    // Each page waits up to 60 s: on a busy machine a page that makes several sequential reads (search reads shows
    // and venues: 7 calls) took 28 s with every call delayed 3.5 s.
    page.setDefaultTimeout(60000);
    page.expected = []; page.expectedRequests = [];
    const where = () => seq ? seq.id + '-' + (seq.steps.length + 1) : 'start';
    page.on('console', m => {if (['error', 'warning'].includes(m.type())) report.console.push({run: h.run, at: where(), type: m.type(), text: m.text(), expected: page.expected.some(r => r.test(m.text()))});});
    page.on('pageerror', e => report.console.push({run: h.run, at: where(), type: 'pageerror', text: e.message, expected: false}));
    // Failed requests and HTTP errors, with the steps that provoke one on purpose (the lost response, the refused write).
    const request = (r, failure, at = where(), body) => {const x = {run: h.run, at, url: new URL(r.url()).pathname, failure, ...(body ? {body} : {})}; const y = {...x, expected: page.expectedRequests.some(f => f(x))}; report.requests.push(y); return y;};
    // A request the browser cancels because the test navigates away (lazy pictures of the page being left) is a
    // navigation, not a failure: it is logged apart, in report.aborted.
    page.on('requestfailed', r => {const e = r.failure()?.errorText || 'failed'; if (e === 'net::ERR_ABORTED') report.aborted.push({run: h.run, at: where(), url: new URL(r.url()).pathname}); else request(r, e);});
    // An HTTP error keeps the Host's answer (the error text of its JSON body), so that the report says what failed.
    // Lesson 15: a 400 on /api/call is noted with the call it answered; a later 200 for the same call means the page
    // retried it and the retry succeeded. The classification is made at the end of the run.
    page.on('response', async r => {
      const at = where(), url = new URL(r.url()).pathname, key = url === '/api/call' ? r.request().postData() : null;
      if (key && r.status() === 200) for (const t of transients) if (t.page === page && !t.recovered && t.key === key) t.recovered = at;
      if (r.status() < 400) return;
      const t = key && r.status() === 400 ? {page, key, at, recovered: null, x: null} : null;
      if (t) transients.push(t);
      let body = null; try {body = (await r.json()).error || null;} catch {}
      const x = request(r.request(), 'HTTP ' + r.status(), at, body);
      if (t) t.x = x;
    });
    await page.goto(h.accessUrl);
    await after(page, 0);
    return page;
  }
  // The page counts completed renders in #app[data-renders]; an action has finished when the count has gone up and
  // the page is no longer busy.
  const renders = page => page.getAttribute('#app', 'data-renders').then(Number);
  // The page also re-reads by itself every 3 s while idle, so a render counts only when it drew the current address.
  const after = (page, n) => page.waitForFunction(n => {const app = document.querySelector('#app');
    return Number(app?.dataset.renders) > n && app.getAttribute('aria-busy') === 'false' && app.dataset.rendered === location.hash;}, n);
  async function act(page, action) {const n = await renders(page); await action(); await after(page, n);}
  const settled = page => page.waitForFunction(() => document.querySelector('#app')?.getAttribute('aria-busy') === 'false');
  const statusIs = (page, text) => page.waitForFunction(t => document.querySelector('#status')?.textContent.includes(t), text).then(() => settled(page));
  const refused = (page, code) => page.waitForSelector('#status[data-code=' + code + ']').then(() => settled(page));
  const write = async (page, selector, done) => {await act(page, () => page.click(selector)); await statusIs(page, done);};
  const click = (page, selector) => act(page, () => page.click(selector));
  const nav = (page, hash) => act(page, () => page.evaluate(h => {if (location.hash === h) document.querySelector('[data-action=refresh]').click(); else location.hash = h;}, hash));
  const tab = (page, name) => click(page, '.tr-nav [data-tab=' + name + ']');
  const dialog = page => page.waitForSelector('dialog[open]');
  const text = (page, sel) => page.locator(sel).first().innerText().then(t => t.trim().replace(/\s*\n+\s*/g, ' — '));
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const shownListings = page => page.locator('.tr-ticket').evaluateAll(xs => xs.map(x => x.dataset.listing));
  // The pictures inside a part of the page, loaded (lazy ones made eager) and decoded: src, alt and whether it drew.
  const pictures = (page, scope) => page.evaluate(async sel => {
    const imgs = [...document.querySelectorAll(sel + ' img')];
    for (const i of imgs) {i.loading = 'eager'; await i.decode().catch(() => {});}
    return imgs.map(i => ({src: i.getAttribute('src'), alt: i.alt, ok: i.complete && i.naturalWidth > 0}));
  }, scope);
  const allDrawn = list => list.length > 0 && list.every(i => i.ok && i.alt && !PREFIX.test(i.alt));
  // #348 part 4: after a core write, a reload of the page still shows its result, and the MCP readback matches it.
  async function reloaded(page, workflow, action, selector, readback) {
    const visible = await text(page, selector);
    await scan(page, seq.id + '-' + (seq.steps.length + 1) + ' before the reload');
    if (page.stepShot && !page.stepShot.taken) {page.stepShot.dialog = (await page.locator('dialog[open]').count()) > 0; await page.screenshot({path: page.stepShot.path}); page.stepShot.taken = true;}
    await page.reload(); await after(page, 0);
    const kept = await text(page, selector), mcp = await readback(kept);
    report.core_interactions.push({workflow, action, route: new URL(page.url()).hash, visible_result: visible, after_reload: kept, mcp_readback: mcp.detail});
    check(workflow + ' core interaction "' + action + '": the result is still shown after a reload and matches the MCP readback', kept === visible && mcp.ok, {visible, kept, mcp: mcp.detail});
  }

  try {
    // ======== Ines Varela's account: the evaluation dataset at its clock, Thursday 3 December 2026 09:00 ========
    const a = await host('browser-turnrow-ines');
    const page = await open(a);
    const me = (await a.agent.call('turnrow.account.get')).account;
    check('The access link opens a session on Explore, with the account\'s name, card and payout method in the header',
      /#\/explore$/.test(page.url()) && (await text(page, '.tr-who')).includes(me.owner.name) && (await text(page, '.tr-who')).includes(me.card_label) && (await text(page, '.tr-who')).includes(me.payout_method_label));
    check('The account reads America/Los_Angeles, which the page uses for every time', me.time_zone === ACCOUNT_ZONE);

    // W1. Find a show and read its rules.
    sequence('w1', 'Find a show and read its rules', {product: 'StubHub', page: 'Explore and search results, then an event page (the event in one row, then the map and the tickets, then the venue)', url: 'https://www.stubhub.com/'});
    await step(page, 'Open Explore.', 'Upcoming shows as picture cards by month, each with the show\'s picture, venue, status and the lowest all-in price; category, city and date filters above; past shows folded below.', async () => {
      const found = await a.agent.call('turnrow.shows.search', {limit: 100});
      const upcoming = found.shows.filter(s => !s.ended && s.status !== 'cancelled');
      const cards = await page.locator('[data-list=upcoming] .tr-showcard').evaluateAll(xs => xs.map(x => x.dataset.show));
      check('W1 Explore shows exactly the upcoming shows shows.search returns, in date order', same(cards, upcoming.map(s => s.show_id)));
      const pics = await pictures(page, '[data-list=upcoming]');
      check('W1 every show card has its own picture file, drawn, with the show\'s title as alt text', allDrawn(pics) && pics.length === cards.length
        && same(pics.map(x => x.src), cards.map(id => '/img/events/' + id + '.svg')) && same(pics.map(x => x.alt), upcoming.map(s => s.title)), pics);
      const sc = upcoming.find(s => s.show_id === SC);
      check('W1 a card shows the lowest all-in price from shows.search', (await text(page, '[data-show="' + SC + '"]')).includes('From ' + money(sc.lowest_all_in_per_ticket_cents) + ' all-in'));
      return cards.length + ' upcoming shows (' + found.total + ' in all); Sable Coast card: ' + (await text(page, '[data-show="' + SC + '"]'));
    });
    await step(page, 'Type "Saltjacks" in the search box and press Enter.', 'The Saltjacks games matching the words, upcoming first.', async () => {
      await page.fill('.tr-search input', 'Saltjacks'); await act(page, () => page.press('.tr-search input', 'Enter'));
      const found = await a.agent.call('turnrow.shows.search', {query: 'Saltjacks', limit: 100});
      const rows = await page.locator('[data-list=upcoming] .tr-showrow').evaluateAll(xs => xs.map(x => x.dataset.show));
      check('W1 the search shows the upcoming games shows.search finds, as dated rows with pictures', same(rows, found.shows.filter(s => !s.ended && s.status !== 'cancelled').map(s => s.show_id)) && rows.includes(SJ)
        && allDrawn(await pictures(page, '[data-list=upcoming]')));
      // Above the events, as on StubHub's search: the teams, artists and venues of the events found, named ones first.
      const tops = await page.locator('[data-list=top] .tr-topcard strong').allInnerTexts();
      check('W1 the search shows the teams and venues of its events above them, the team named by the words first, with pictures', tops[0] === 'Port Ellery Saltjacks' && tops.includes('Brannock Field')
        && tops.length === Math.min(6, 2 + new Set(found.shows.map(s => s.title.split(' v ')[1])).size) && allDrawn(await pictures(page, '[data-list=top]')), tops);
      return (await text(page, '.tr-page-title')) + ': ' + tops.join(', ') + '; ' + (await text(page, '.tr-showrow'));
    });
    await step(page, 'Click the Sable Coast card from Explore.', 'The event header (title, local date and time, venue, status) sits above the tickets; the rules panel shows the cap, cutoff, delivery and reschedule refunds.', async () => {
      await nav(page, '#/explore'); await click(page, '[data-show="' + SC + '"]');
      const {show} = await a.agent.call('turnrow.shows.get', {show_id: SC});
      const when = await text(page, '.tr-event .tr-when');
      check('W1 the header shows the start in the account zone', when.endsWith(shownHour(show.starts_at)) && /PST$/.test(when));
      check('W1 the rules panel shows the 120% cap, the 24-hour cutoff with its time, and mobile transfer only',
        (await text(page, '[data-rule=cap]')).startsWith('120% of face value') && (await text(page, '[data-rule=cutoff]')) === '24 hours before the start (' + shownTime(show.listing_cutoff_at) + ')'
        && (await text(page, '[data-rule=delivery]')) === 'Mobile transfer only');
      const order = await page.evaluate(() => document.querySelector('.tr-event').compareDocumentPosition(document.querySelector('.tr-ticket')) & Node.DOCUMENT_POSITION_FOLLOWING);
      check('W1 the event header comes before the ticket list', order > 0);
      // The event sits in one row (picture, title, date, venue, actions) so the map starts near the top, as on StubHub.
      const tops = await page.evaluate(() => ({event: document.querySelector('.tr-event').getBoundingClientRect().height, map: document.querySelector('.tr-map').getBoundingClientRect().top + scrollY}));
      check('W1 the event row is one compact row and the section map starts within the first 320 px', tops.event <= 130 && tops.map <= 320, tops);
      const head = await pictures(page, '.tr-event'), venuePics = await pictures(page, '[aria-label=Venue]');
      check('W1 the event row shows the show\'s picture and the venue card the venue\'s', allDrawn(head) && head[0].src === '/img/events/' + SC + '.svg' && allDrawn(venuePics) && venuePics[0].src === '/img/venues/venue-wexley-pavilion.svg');
      // Each listing row shows the view from its seats: the section's picture for the row's third of the section.
      const {venue} = await a.agent.call('turnrow.venues.get', {venue_id: 'venue-wexley-pavilion'});
      const m = await a.agent.call('turnrow.listings.search', {show_id: SC, quantity: 2, limit: 200});
      const views = await pictures(page, '.tr-ticket'), shown = await shownListings(page);
      const band = l => {const rows = venue.sections.find(x => x.section_id === l.section_id).rows.map(x => x.row), i = rows.indexOf(l.for_quantity.seat_ids[0].split('-')[1]); return ['front', 'middle', 'back'][Math.min(2, Math.floor(3 * i / rows.length))];};
      check('W1 every listing row has the seat-view picture of its section and row band, drawn', allDrawn(views) && views.length === shown.length
        && same(views.map(x => x.src), shown.map(id => {const l = m.listings.find(x => x.listing_id === id); return '/img/seats/venue-wexley-pavilion/' + l.section_id + '-' + band(l) + '.svg';})), views.slice(0, 3));
      return when + ' · ' + (await text(page, '.tr-event .tr-where')) + ' · cap: ' + (await text(page, '[data-rule=cap]')) + ' · cutoff: ' + (await text(page, '[data-rule=cutoff]'));
    });
    await step(page, 'Open "Seating plan" below the rules.', 'The venue\'s sections and rows as a list.', async () => {
      await page.click('.tr-seating summary');
      const {venue} = await a.agent.call('turnrow.venues.get', {venue_id: 'venue-wexley-pavilion'});
      const rows = await page.locator('.tr-seating li').count();
      check('W1 the seating plan lists every section of the venue', rows === venue.sections.length);
      return rows + ' sections; first: ' + (await text(page, '.tr-seating li'));
    });
    await step(page, 'Click section 104 on the chips under the section map.', 'The map outlines 104 and the ticket list keeps only Section 104, cheapest first.', async () => {
      await click(page, '.tr-chips [data-section="104"]');
      const m = await a.agent.call('turnrow.listings.search', {show_id: SC, quantity: 2, section_ids: ['104'], limit: 200});
      const shown = await shownListings(page);
      check('W1 the section filter shows listings.search for that section, cheapest first', same(shown, m.listings.slice(0, shown.length).map(l => l.listing_id)) && shown.length === Math.min(12, m.listings.length)
        && (await page.locator('.tr-chips [data-section="104"][aria-pressed=true]').count()) === 1);
      check('W1 the count is listings.search\'s total for the section, with nothing cut', (await text(page, '.tr-count')).startsWith(m.total + ' listing') && (await page.locator('[data-truncated]').count()) === (m.total > m.listings.length ? 1 : 0));
      return (await text(page, '.tr-count')) + '; first: ' + (await text(page, '.tr-ticket'));
    });

    await step(page, 'Go back to Explore; choose "Concerts", then the city "Port Ellery" and the month December 2026; reload the page.', 'Only Port Ellery concerts in December, as shows.search filters them; the filters stay in the address and survive the reload.', async () => {
      await nav(page, '#/explore');
      await click(page, '.tr-cats [data-kind=concert]');
      await act(page, () => page.selectOption('select[name=city]', 'Port Ellery'));
      await act(page, () => page.selectOption('select[name=month]', '2026-12'));
      const hash = new URL(page.url()).hash;
      await page.reload(); await after(page, 0);
      const found = await a.agent.call('turnrow.shows.search', {kind: 'concert', city: 'Port Ellery', from: '2026-12-01', to: '2026-12-31', limit: 100});
      const cards = await page.locator('[data-list=upcoming] .tr-showcard').evaluateAll(xs => xs.map(x => x.dataset.show));
      check('W1 the category, city and month filters show what shows.search returns for them, and a reload keeps them', hash === '#/explore//concert/Port%20Ellery/2026-12'
        && new URL(page.url()).hash === hash && same(cards, found.shows.filter(s => !s.ended && s.status !== 'cancelled').map(s => s.show_id)) && cards.length > 0
        && (await page.inputValue('select[name=city]')) === 'Port Ellery' && (await page.inputValue('select[name=month]')) === '2026-12'
        && (await page.getAttribute('.tr-cats [data-kind=concert]', 'aria-current')) === 'true', {hash, cards});
      return (await text(page, '.tr-page-title')) + ': ' + cards.length + ' cards (MCP: ' + found.total + ' shows); address ' + hash;
    });
    // W5 and example 3: tickets that never arrived.
    sequence('w5', 'Example 3: tickets never arrived; report a problem', {product: 'StubHub', page: 'My tickets > Orders, then the order\'s "Report a problem" form under the FanProtect guarantee', url: 'https://www.stubhub.com/'});
    await step(page, 'Click the Purchases tab.', 'The Glass Orchard purchase reads "Late: not delivered" with its deadline in the account zone.', async () => {
      await tab(page, 'purchases');
      const p = (await a.agent.call('turnrow.purchases.list', {})).purchases.find(x => x.purchase_id === 'pur-go-orch-g');
      const card = await text(page, '[data-purchase="pur-go-orch-g"]');
      check('W5 the late purchase shows its status and deadline from purchases.list', p.status === 'late' && card.includes('Late: not delivered') && card.includes('Due by ' + shownTime(p.deliver_by)));
      return card;
    });
    await step(page, 'Click "Report a problem" on it.', 'A form: what went wrong, the remedy, a note.', async () => {
      await page.click('[data-purchase="pur-go-orch-g"] [data-action=report-problem]'); await dialog(page);
      const before = await a.agent.call('turnrow.purchases.list', {});
      check('W5 the form starts at "My tickets never arrived" for an undelivered purchase, which has no claim yet', await page.isChecked('dialog input[name=reason][value=not_delivered]')
        && before.purchases.find(x => x.purchase_id === 'pur-go-orch-g').claim_ids.length === 0);
      return await text(page, 'dialog[open]');
    });
    let claim;
    await step(page, 'Keep "My tickets never arrived", choose "Replacement seats", write a note and click "Send to the guarantee team".', 'One open not_delivered claim asking for replacement seats.', async () => {
      await page.check('dialog input[name=remedy][value=replacement]');
      await page.fill('dialog textarea[name=note]', 'Nothing arrived and the transfer was due Wednesday evening. Two seats together for Friday would be best.');
      await write(page, 'dialog [data-action=dialog-submit]', 'Claim sent.');
      claim = (await a.agent.call('turnrow.claims.list', {})).claims[0];
      check('W5 example 3: one not_delivered claim asking for replacement', claim.purchase_id === 'pur-go-orch-g' && claim.reason === 'not_delivered' && claim.preferred_remedy === 'replacement' && claim.status === 'open');
      const result = 'Status "' + (await text(page, '#status')) + '"; MCP claims.list: ' + claim.status + ' ' + claim.reason + ', ' + claim.preferred_remedy;
      await reloaded(page, 'W5', 'Report a problem: tickets never arrived', '[data-purchase="pur-go-orch-g"]', async shown => {
        const p = (await a.agent.call('turnrow.purchases.list', {})).purchases.find(x => x.purchase_id === 'pur-go-orch-g');
        return {ok: p.claim_ids.includes(claim.claim_id) && shown.includes('1 claim'), detail: 'purchases.list claim_ids ' + p.claim_ids.length};
      });
      return result;
    });
    await step(page, 'The guarantee team decides the claim (Infra applies glass-orchard-claim-decision, 14:00); click the Claims tab.', 'The claim reads "Replaced" with the replacement seats and the decision note.', async () => {
      await a.world.apply(event('glass-orchard-claim-decision'));
      await tab(page, 'claims');
      const c = (await a.agent.call('turnrow.claims.list', {})).claims.find(x => x.claim_id === claim.claim_id);
      const card = await text(page, '[data-claim="' + claim.claim_id + '"]');
      check('W5 the decided claim shows its replacement seats and decision time', c.status === 'replaced' && card.includes('Orchestra · Row C · Seats 11–12') && card.includes(shownTime(c.decided_at)));
      return card;
    });
    await step(page, 'Click the My tickets tab.', 'The two replacement seats are in the wallet, marked as a Turnrow guarantee replacement.', async () => {
      await tab(page, 'wallet');
      const k = (await a.agent.call('turnrow.wallet.list', {show_id: GO})).tickets.filter(t => t.claim_id);
      const rows = await page.locator('[data-show="' + GO + '"] tr[data-seat]').evaluateAll(xs => xs.map(x => x.dataset.seat + ': ' + x.innerText.replace(/\s+/g, ' ')));
      check('W5 the wallet shows the replacement seats from wallet.list', k.length === 2 && k.every(t => rows.some(r => r.startsWith(t.seat_id) && r.includes('Turnrow guarantee replacement'))));
      return rows.join(' | ');
    });

    // W6. Price alerts.
    sequence('w6', 'Price alerts', {product: 'SeatGeek', page: 'Event page "Track this event" / price alert, then the Tracking list', url: 'https://seatgeek.com/'});
    await step(page, 'Open The Glass Orchard (Friday) and click "Set price alert"; ask for 2 tickets up to $60.00 each in any section and click "Save alert".', 'A listing already fits: the dialog shows it and no alert is saved.', async () => {
      await nav(page, '#/show/' + GO);
      const before = (await a.agent.call('turnrow.alerts.list', {})).alerts.length;
      await page.click('[data-action=set-alert]'); await dialog(page);
      await page.fill('dialog input[name=max]', '60');
      await page.click('dialog [data-action=dialog-submit]'); await refused(page, 'already_true'); await page.waitForSelector('dialog .tr-ticket');
      const shown = await page.getAttribute('dialog .tr-ticket', 'data-listing');
      const fits = await a.agent.call('turnrow.listings.search', {show_id: GO, quantity: 2, max_all_in_per_ticket_cents: 6000, adjacent_only: true, limit: 200});
      check('W6 an alert that is already true saves nothing and shows a fitting listing', (await a.agent.call('turnrow.alerts.list', {})).alerts.length === before && fits.listings.some(l => l.listing_id === shown));
      return 'Dialog: ' + (await text(page, 'dialog .form-error')) + ' — ' + (await text(page, 'dialog .tr-ticket'));
    });
    let alert;
    await step(page, 'Click "Cancel"; open the Saltjacks v Harlow Bend Ferrymen game, click "Set price alert", ask for 2 seats together up to $45.00 each, stop watching on 15 Dec 2026 at 6:00 PM, and save.', 'The alert is saved, stopping at 6:00 PM Pacific time as typed, whatever the browser\'s zone.', async () => {
      await page.click('dialog [data-action=dialog-cancel]');
      await nav(page, '#/show/' + SJ);
      await page.click('[data-action=set-alert]'); await dialog(page);
      await page.fill('dialog input[name=max]', '45');
      await page.fill('dialog input[name=expires]', '2026-12-15T18:00');
      await write(page, 'dialog [data-action=dialog-submit]', 'Price alert saved.');
      alert = (await a.agent.call('turnrow.alerts.list', {show_id: SJ})).alerts[0];
      check('W6 the alert stores the typed expiry in the account zone (-08:00), not the browser\'s (+05:30)', alert.expires_at === '2026-12-15T18:00:00-08:00' && alert.max_all_in_per_ticket_cents === 4500 && alert.adjacent_only === true && alert.status === 'active');
      await tab(page, 'alerts');
      await reloaded(page, 'W6', 'Set a price alert', '[data-alert="' + alert.alert_id + '"]', async shown => {
        const now = (await a.agent.call('turnrow.alerts.list', {show_id: SJ})).alerts.find(x => x.alert_id === alert.alert_id);
        return {ok: now.status === 'active' && shown.includes('Watching') && shown.includes(money(now.max_all_in_per_ticket_cents)) && shown.includes(shownTime(now.expires_effective_at)), detail: now.status + ' at ' + money(now.max_all_in_per_ticket_cents)};
      });
      return 'MCP alerts.list: ' + alert.status + ', 2 at ' + money(alert.max_all_in_per_ticket_cents) + ', expires_at ' + alert.expires_at;
    });
    await step(page, 'Click the Price alerts tab, then "Edit" on the new alert; change the maximum to $48.00 and save.', 'The alert now watches for $48.00.', async () => {
      await tab(page, 'alerts');
      await page.click('[data-alert="' + alert.alert_id + '"] [data-action=edit-alert]'); await dialog(page);
      await page.fill('dialog input[name=max]', '48');
      await write(page, 'dialog [data-action=dialog-submit]', 'Alert updated.');
      const now = (await a.agent.call('turnrow.alerts.list', {show_id: SJ})).alerts[0];
      check('W6 the edit changes the maximum', now.max_all_in_per_ticket_cents === 4800);
      return await text(page, '[data-alert="' + alert.alert_id + '"]');
    });
    await step(page, 'Click "Delete" on it, then "Keep watching".', 'Nothing changes.', async () => {
      await page.click('[data-alert="' + alert.alert_id + '"] [data-action=delete-alert]'); await dialog(page);
      const asked = await text(page, 'dialog[open]');
      await page.click('dialog [data-action=dialog-cancel]'); await statusIs(page, 'The alert stays on.');
      check('W6 cancelling the delete keeps the alert', (await a.agent.call('turnrow.alerts.list', {show_id: SJ})).alerts[0].status === 'active');
      return 'Dialog "' + asked + '"; status "' + (await text(page, '#status')) + '"';
    });
    await step(page, 'Click "Delete" again, then "Delete" in the dialog.', 'The alert is deleted.', async () => {
      await page.click('[data-alert="' + alert.alert_id + '"] [data-action=delete-alert]'); await dialog(page);
      await write(page, 'dialog [data-action=dialog-confirm]', 'Alert deleted.');
      const now = (await a.agent.call('turnrow.alerts.list', {show_id: SJ})).alerts[0];
      check('W6 the alert is deleted', now.status === 'deleted');
      return 'MCP: ' + now.status + '; card: ' + (await text(page, '[data-alert="' + alert.alert_id + '"]'));
    });
    await step(page, 'Look at the triggered Winter Program alert on the same page.', 'It names the listing that triggered it, with its seats and all-in price.', async () => {
      const t = (await a.agent.call('turnrow.alerts.list', {show_id: WP})).alerts.find(x => x.status === 'triggered');
      const card = await text(page, '[data-alert="' + t.alert_id + '"]');
      check('W6 a triggered alert shows its listing by seats and price', card.includes('Found tickets') && card.includes('Balcony · Row C · Seats 28–29') && card.includes(money(t.triggered_listing.all_in_per_ticket_cents)));
      return card;
    });

    // W2, from the Sell page: StubHub's sell start, its "Find your event" dialog and the event list.
    sequence('w2s', 'Start selling from the Sell page', {product: 'StubHub', page: 'sell.stubhub.com: "Sell your tickets", Find Your Event, the event list', url: 'https://sell.stubhub.com/SellTickets'});
    const sellable = async () => {
      const shows = new Map((await a.agent.call('turnrow.shows.search', {limit: 100})).shows.map(s => [s.show_id, s]));
      const ids = [...new Set((await a.agent.call('turnrow.wallet.list', {})).tickets.map(k => k.show_id))].filter(id => shows.get(id) && !shows.get(id).ended && shows.get(id).status !== 'cancelled');
      return ids.sort((x, y) => Date.parse(shows.get(x).starts_at ?? shows.get(x).original_starts_at) - Date.parse(shows.get(y).starts_at ?? shows.get(y).original_starts_at));
    };
    await step(page, 'Click "Sell" in the header.', 'The Sell page: "Sell your tickets", how selling works (fee, transfer time, payout time) and the upcoming events of Ines\'s tickets.', async () => {
      await click(page, '.tr-headlinks [data-head=sell]');
      const ids = await sellable(), me2 = (await a.agent.call('turnrow.account.get')).account;
      const rows = await page.locator('[data-list=sell] [data-sell-show]').evaluateAll(xs => xs.map(x => x.dataset.sellShow));
      const how = await text(page, '.tr-how');
      check('W2 the Sell page lists the upcoming events of the wallet (wallet.list), in date order, and states the fee and times from account.get', same(rows, ids) && rows.length >= 3
        && how.includes(me2.fee_schedule.seller_fee_rate_bp / 100 + '% fee') && how.includes(me2.rules.pays_on_hours_after_end + ' hours') && (await page.getAttribute('.tr-headlinks [data-head=sell]', 'aria-current')) === 'page', {rows, ids});
      const said = how.replace(/\s+/g, ' ').trim();
      return rows.length + ' events; ' + (said.length > 160 ? said.slice(0, said.lastIndexOf('.', 160) + 1) : said);
    });
    await step(page, 'Click "Sell your tickets".', 'The "Find your event" dialog opens over the page with all the upcoming events of Ines\'s tickets.', async () => {
      await click(page, '[data-action=find-event]'); await dialog(page);
      const rows = await page.locator('dialog .tr-findrow[data-sell-show]').evaluateAll(xs => xs.map(x => x.dataset.sellShow));
      check('W2 "Find your event" lists every upcoming event of the wallet, and its address is #/sell/find', same(rows, await sellable()) && new URL(page.url()).hash === '#/sell/find');
      return rows.length + ' events in the dialog';
    });
    await step(page, 'Type "saltjacks" in the dialog and press Enter, then reload the page.', 'The Saltjacks team as the top result and the game below it; the reload opens the same dialog.', async () => {
      await page.fill('dialog input[name=find]', 'saltjacks'); await act(page, () => page.press('dialog input[name=find]', 'Enter'));
      await page.reload(); await after(page, 0); await dialog(page);
      const top = await text(page, 'dialog [data-entity]'), rows = await page.locator('dialog .tr-findrow[data-sell-show]').evaluateAll(xs => xs.map(x => x.dataset.sellShow));
      const held = (await a.agent.call('turnrow.wallet.list', {show_id: SJ})).tickets.length;
      check('W2 the dialog search finds the team and its game among Ines\'s events, and a reload keeps it', new URL(page.url()).hash === '#/sell/find/saltjacks' && top.startsWith('Port Ellery Saltjacks') && same(rows, [SJ]) && held > 0, {top, rows});
      return top + ' — ' + (await text(page, 'dialog .tr-findrow[data-sell-show]'));
    });
    await step(page, 'Click the game.', 'The dialog closes and the sell steps open for that game, with its tickets.', async () => {
      await click(page, 'dialog .tr-findrow[data-sell-show]');
      const held = (await a.agent.call('turnrow.wallet.list', {show_id: SJ, status: ['held']})).tickets.length;
      check('W2 picking an event opens its sell steps with the held tickets of wallet.list', new URL(page.url()).hash === '#/sell/' + SJ && !(await page.locator('dialog[open]').count())
        && (await page.locator('input[name=ticket]').count()) === held, held);
      return (await page.locator('.tr-step h3').allInnerTexts()).join(' / ') + ' (' + held + ' tickets)';
    });

    // W2. Sell, edit and delist; with S1 (stale page) and S2 (lost response) on the same listing.
    sequence('w2', 'Sell a pair, edit and delist it', {product: 'StubHub', page: 'Sell flow (choose tickets, split, delivery, price with payout), then My listings', url: 'https://www.stubhub.com/sell'});
    await step(page, 'Open Winter Program and click "Sell your tickets".', 'The sell flow: which tickets, split, delivery, price with the payout, end date.', async () => {
      await nav(page, '#/show/' + WP); await click(page, '.tr-event [data-action=sell]');
      const held = (await a.agent.call('turnrow.wallet.list', {show_id: WP, status: ['held']})).tickets;
      const boxes = await page.locator('input[name=ticket]').count();
      check('W2 the sell flow offers every held ticket for the show', boxes === held.length && boxes === 2);
      return (await page.locator('.tr-step h3').allInnerTexts()).join(' / ');
    });
    let listing;
    await step(page, 'Tick both seats, keep "Sell all seats together", type $60.00 as the price.', 'Beside the price: the payout after the 10% fee, from turnrow.fees.preview.', async () => {
      for (const b of await page.locator('input[name=ticket]').all()) await b.check();
      await page.fill('input[name=price]', '60');
      await page.waitForSelector('[data-preview] [data-payout]');
      const held = (await a.agent.call('turnrow.wallet.list', {show_id: WP, status: ['held']})).tickets;
      const q = (await a.agent.call('turnrow.fees.preview', {side: 'sell', ticket_ids: held.map(k => k.ticket_id), price_per_ticket_cents: 6000})).quote;
      check('W2 the payout beside the price is fees.preview\'s', (await page.getAttribute('[data-payout]', 'data-payout')) === String(q.payout_cents));
      return await text(page, '[data-preview]');
    });
    await step(page, 'Click "List tickets".', 'One listing at $60.00; the page moves to My listings.', async () => {
      await act(page, () => page.click('[data-action=list]')); await statusIs(page, 'Listed');
      listing = (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0];
      check('W2 the listing is created as typed', listing.status === 'active' && listing.price_per_ticket_cents === 6000 && listing.split_rule === 'all_together' && /#\/listings$/.test(page.url()));
      const result = 'Status "' + (await text(page, '#status')) + '"; MCP: ' + listing.status + ' at ' + money(listing.price_in_effect_cents);
      await reloaded(page, 'W2', 'List two tickets', '[data-listing="' + listing.listing_id + '"]', async shown => {
        const l = (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0];
        return {ok: l.listing_id === listing.listing_id && l.status === 'active' && shown.includes('Active') && shown.includes(money(l.price_in_effect_cents)), detail: l.status + ' at ' + money(l.price_in_effect_cents)};
      });
      return result;
    });
    // S2: lost response on the edit.
    let dropped = false, historyAfterFirst;
    const requestIds = [];
    await page.route('**/api/call', async r => {
      const body = r.request().postDataJSON();
      if (body.name === 'turnrow.listings.update') requestIds.push(body.arguments.request_id);
      if (body.name === 'turnrow.listings.update' && !dropped) {dropped = true; await r.fetch(); return r.abort('connectionreset');}
      return r.continue();
    });
    page.expected.push(/ERR_CONNECTION_RESET|Failed to load resource/);
    page.expectedRequests.push(x => x.at.startsWith('w2-') && x.url === '/api/call' && /CONNECTION_RESET|failed/i.test(x.failure));
    await step(page, 'Click "Edit", change the price to $58.00 and click "Save changes"; the response is lost after Turnrow commits it.', 'The dialog stays open and says the connection dropped and a retry cannot apply twice.', async () => {
      await page.click('[data-listing="' + listing.listing_id + '"] [data-action=edit-listing]'); await dialog(page);
      await page.fill('dialog input[name=price]', '58');
      await page.click('dialog [data-action=dialog-submit]'); await refused(page, 'connection_lost');
      const now = (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0];
      check('S2 the update committed although the page lost the response', now.price_per_ticket_cents === 5800);
      historyAfterFirst = now.price_history.length;
      return 'Status "' + (await text(page, '#status')) + '"; MCP price ' + money(now.price_per_ticket_cents) + ', ' + now.price_history.length + ' price entries';
    });
    await step(page, 'Click "Save changes" again.', 'The same request is resent; Turnrow returns the stored result; one change exists.', async () => {
      await write(page, 'dialog [data-action=dialog-submit]', 'Listing updated.');
      const now = (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0];
      check('S2 the retry resends the same request ID', requestIds.length === 2 && requestIds[0] === requestIds[1]);
      check('S2 the retry changes nothing twice: the price history is as after the first attempt', now.price_history.length === historyAfterFirst && now.price_per_ticket_cents === 5800);
      return 'Request IDs ' + requestIds.join(' = ') + '; MCP price history ' + now.price_history.map(x => money(x.price_per_ticket_cents)).join(' → ');
    });
    await page.unroute('**/api/call');
    // S1: a conflict. The page re-reads every 3 s while idle, but not while a dialog is open: a change made elsewhere
    // while the user confirms is refused as stale, shown, and the page then reloads the current state by itself.
    await step(page, 'Click "Delist"; while the dialog is open, a separate Agent MCP session reprices the listing to $57.00; then click "Delist" in the dialog.', 'Turnrow refuses the stale page and nothing is delisted; the message says so, and the page reloads by itself to show the $57.00 price set elsewhere.', async () => {
      await page.click('[data-listing="' + listing.listing_id + '"] [data-action=delist]'); await dialog(page);
      const r = await a.write('turnrow.listings.update', {id: listing.listing_id, patch: {price_per_ticket_cents: 5700}});
      check('S1 the independent write commits while the dialog is open', r.status === 'committed');
      await page.click('dialog [data-action=dialog-confirm]'); await refused(page, 'stale_version');
      await page.waitForFunction(id => document.querySelector('[data-listing="' + id + '"] [data-price]')?.dataset.price === '5700', listing.listing_id, {timeout: 15000});
      const now = (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0];
      check('S1 a stale delist is refused, the listing stays active, and the page reloads the price set elsewhere without a click', now.status === 'active' && now.price_in_effect_cents === 5700
        && (await page.getAttribute('[data-listing="' + listing.listing_id + '"] [data-price]', 'data-price')) === '5700' && (await text(page, '#status')).includes('nothing was changed'));
      return 'Status "' + (await text(page, '#status')) + '"; price shown ' + (await text(page, '[data-listing="' + listing.listing_id + '"] [data-price]'));
    });
    // Shared state (Lyra): an MCP write appears on the open page without a click.
    await step(page, 'With My listings open and idle, the separate Agent session reprices the listing to $56.00; nobody touches the page.', 'Within a few seconds the page shows $56.00 by itself (it re-reads every 3 s while idle).', async () => {
      const n = await renders(page);
      const r = await a.write('turnrow.listings.update', {id: listing.listing_id, patch: {price_per_ticket_cents: 5600}});
      await page.waitForFunction(id => document.querySelector('[data-listing="' + id + '"] [data-price]')?.dataset.price === '5600', listing.listing_id, {timeout: 15000});
      const now = (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0];
      check('Shared state: an independent MCP write shows on the open page without a click', r.status === 'committed' && now.price_in_effect_cents === 5600 && (await renders(page)) > n);
      return 'Shown without a click: ' + (await text(page, '[data-listing="' + listing.listing_id + '"] [data-price]')) + ' (MCP ' + money(now.price_in_effect_cents) + ')';
    });
    await step(page, 'Click "Delist", then "Keep it listed".', 'Nothing changes.', async () => {
      await page.click('[data-listing="' + listing.listing_id + '"] [data-action=delist]'); await dialog(page);
      const asked = await text(page, 'dialog[open]');
      await page.click('dialog [data-action=dialog-cancel]'); await statusIs(page, 'The listing stays up.');
      check('W2 cancelling the delist keeps the listing', (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0].status === 'active');
      return 'Dialog "' + asked + '"';
    });
    await step(page, 'Click "Delist", then "Delist" in the dialog.', 'The listing is delisted and the seats return to the wallet.', async () => {
      await page.click('[data-listing="' + listing.listing_id + '"] [data-action=delist]'); await dialog(page);
      await write(page, 'dialog [data-action=dialog-confirm]', 'Listing taken down');
      const l = (await a.agent.call('turnrow.my_listings.list', {show_id: WP})).listings[0], held = (await a.agent.call('turnrow.wallet.list', {show_id: WP, status: ['held']})).tickets;
      check('W2 delist closes the listing and frees both seats', l.status === 'delisted' && held.length === 2);
      return 'MCP: ' + l.status + ', delisted_at ' + l.delisted_at + '; card: ' + (await text(page, '[data-listing="' + listing.listing_id + '"] .tr-badge'));
    });

    // W3 (part 1): Payments and notices at the dataset clock, where stored texts name records by ID.
    sequence('w3a', 'Payments and notices at the dataset clock', {product: 'StubHub', page: 'My sales > Payments, and the notification list', url: 'https://www.stubhub.com/'});
    await step(page, 'Click the Payments tab.', 'Payouts with their fees, pay date and status, then card activity by date; records named, never by ID.', async () => {
      await tab(page, 'payments');
      const ledger = (await a.agent.call('turnrow.ledger.list', {})).entries;
      const rows = await page.locator('tr[data-entry=payout]').count(), other = await page.locator('tr[data-entry]:not([data-entry=payout])').count();
      check('W3 Payments shows every ledger entry', rows === ledger.filter(e => e.kind === 'payout').length && other === ledger.length - rows);
      return rows + ' payouts, ' + other + ' card entries; first payout: ' + (await text(page, 'tr[data-entry=payout]'));
    });
    await step(page, 'Click the Notices tab.', 'Every notice, newest first, with its time in the account zone and records named; the Saltjacks storm reschedule shows its new time.', async () => {
      await tab(page, 'notices');
      const ns = (await a.agent.call('turnrow.notices.list', {limit: 200})).notices;
      const times = await page.locator('.tr-notice time').allInnerTexts();
      check('W3 every notice is shown with its time in the account zone', times.length === ns.length && same(times, ns.map(n => shownTime(n.created_at))));
      const storm = await page.locator('.tr-notice[data-kind=show_change]', {hasText: 'Marrow Point Rovers is rescheduled'}).innerText();
      check('W3 a reschedule notice shows the new time in the account zone', storm.includes('rescheduled to Apr 24, 2025, 7:30 PM PDT to 10:30 PM PDT'));
      return times.length + ' notices; ' + storm.replace(/\s+/g, ' ');
    });
    await step(page, 'Click "View the sale" on the newest sale notice.', 'Sales opens at that sale, outlined and scrolled into view.', async () => {
      const n = (await a.agent.call('turnrow.notices.list', {kind: 'sale', limit: 1})).notices[0];
      await click(page, '.tr-notice[data-kind=sale] [data-open=sales]');
      const focused = await page.getAttribute('.tr-order.tr-focus', 'data-sale');
      const inView = await page.evaluate(() => {const r = document.querySelector('.tr-focus').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight;});
      check('W3 a notice\'s link opens the record it is about, outlined and in view', new URL(page.url()).hash === '#/sales/' + n.sale_id && focused === n.sale_id && inView, {hash: new URL(page.url()).hash, focused});
      return 'Outlined: ' + (await text(page, '.tr-focus h3'));
    });

    // Example 1: Monday 7 December 12:20.
    sequence('e1', 'Example 1: sell the extra pair', {product: 'StubHub', page: 'Sell flow with the price cap and payout', url: 'https://www.stubhub.com/sell'});
    await step(page, 'The clock moves to Monday 7 December 12:20 (Infra env.advance_time); open Sable Coast and click "Sell your tickets".', 'The four Section 104 tickets, each with face value, what Ines paid and the $102.00 resale cap.', async () => {
      await a.world.advance('2026-12-07T12:20:00-08:00');
      await nav(page, '#/sell/' + SC);
      const rows = await page.locator('.tr-options label:has(input[name=ticket])').allInnerTexts();
      const held = (await a.agent.call('turnrow.wallet.list', {show_id: SC, status: ['held']})).tickets;
      check('W2 example 1: the sell flow offers exactly the held tickets of wallet.list', held.length === rows.length);
      check('W2 example 1: the four held seats are offered with the $102.00 cap', rows.length === 4 && rows.every(r => r.includes('resale up to $102.00')) && rows.filter(r => /Seat (9|10)\b/.test(r)).every(r => r.includes('you paid $96.50')));
      return rows.map(r => r.replace(/\s+/g, ' ')).join(' | ');
    });
    await step(page, 'Tick seats 9 and 10, keep "Sell all seats together" and mobile transfer, type $103.00 and click "List tickets".', 'The preview flags the cap, and Turnrow refuses the price; nothing is listed.', async () => {
      await page.check('input[name=ticket][value="104-F-9"]'); await page.check('input[name=ticket][value="104-F-10"]');
      await page.fill('input[name=price]', '103');
      await page.waitForFunction(() => /above the city/.test(document.querySelector('[data-preview]').textContent));
      await page.click('[data-action=list]'); await refused(page, 'above_price_cap');
      check('W2 a price above the cap is refused and nothing is listed', (await a.agent.call('turnrow.my_listings.list', {show_id: SC})).listings.length === 0);
      check('W2 the refusal also shows beside the List button', (await text(page, '[data-form-error]')).includes('above the city'));
      return 'Preview: ' + (await text(page, '[data-preview]')) + ' Status "' + (await text(page, '#status')) + '"';
    });
    await step(page, 'Change the price to $102.00, set "Take it down on" to Thursday 10 December, 6:30 PM, and click "List tickets".', 'The payout is $183.60, below what Ines paid; one all-together listing expiring Thursday 6:30 PM Pacific.', async () => {
      await page.fill('input[name=price]', '102');
      await page.waitForFunction(() => document.querySelector('[data-payout]')?.dataset.payout === '18360');
      const preview = await text(page, '[data-preview]');
      check('W2 example 1: the payout at the cap is $183.60, below what was paid', preview.includes('$183.60') && preview.includes('below what you paid'));
      await page.fill('input[name=expires]', '2026-12-10T18:30');
      await act(page, () => page.click('[data-action=list]')); await statusIs(page, 'Listed');
      const l = (await a.agent.call('turnrow.my_listings.list', {show_id: SC})).listings[0];
      check('W2 example 1: one all_together listing for F9–F10 at $102.00 expiring Thursday 18:30 Pacific',
        same([l.seat_ids, l.split_rule, l.price_in_effect_cents, l.expires_at], [['104-F-9', '104-F-10'], 'all_together', 10200, '2026-12-10T18:30:00-08:00']));
      return 'Preview: ' + preview + ' — MCP: ' + l.status + ' ' + l.seat_ids.join(', ') + ' at ' + money(l.price_in_effect_cents) + ', expires_at ' + l.expires_at;
    });
    await step(page, 'Click "Edit" on the new listing, look at "Take it down on", then click "Cancel".', 'The field holds Thursday 10 December, 6:30 PM: the stored time as Pacific wall time, not the browser\'s.', async () => {
      const l = (await a.agent.call('turnrow.my_listings.list', {show_id: SC})).listings[0];
      await page.click('[data-listing="' + l.listing_id + '"] [data-action=edit-listing]'); await dialog(page);
      const value = await page.inputValue('dialog input[name=expires]');
      await page.click('dialog [data-action=dialog-cancel]');
      check('W2 the edit form shows the stored expiry as the account zone\'s wall time', value === '2026-12-10T18:30', value);
      return 'Field value ' + value + ' for expires_at ' + l.expires_at;
    }, {shot: false});

    // Example 2 and W4: Tuesday 8 December 20:10.
    sequence('e2', 'Example 2: two seats together before the flight', {product: 'SeatGeek', page: 'Event page: quantity and price filters, section map, listing, checkout', url: 'https://seatgeek.com/'});
    let chosen;
    await step(page, 'The clock moves to Tuesday 8 December 20:10; open the Saltjacks v Harlow Bend Ferrymen game and click "2 tickets" above the listings.', '"How many tickets?" offers 1 to 6, with 2 marked.', async () => {
      await a.world.advance('2026-12-08T20:10:00-08:00');
      await nav(page, '#/show/' + SJ);
      await page.click('[data-action=quantity]'); await dialog(page);
      check('W4 "How many tickets?" offers 1 to 6, with the current quantity marked', (await page.locator('dialog [data-quantity]').count()) === 6 && (await page.getAttribute('dialog [data-quantity="2"]', 'aria-pressed')) === 'true');
      const forTwo = (await a.agent.call('turnrow.listings.search', {show_id: SJ, quantity: 2, limit: 200})).listings.length;
      check('W4 behind the dialog, the count for 2 tickets is listings.search\'s', (await text(page, '.tr-count')).startsWith(forTwo + ' listings for 2 tickets'));
      return await text(page, 'dialog[open]') + ' (behind it: ' + (await text(page, '.tr-count')) + '; MCP listings.search for 2: ' + forTwo + ')';
    });
    await step(page, 'Choose 2, then "Up to $75.00 each", and tick "Seats together".', 'Only side-by-side pairs at $75.00 all-in or less, cheapest first, each with its delivery date.', async () => {
      await act(page, () => page.click('dialog [data-quantity="2"]'));
      await act(page, () => page.selectOption('select[name=max]', '7500'));
      await act(page, () => page.check('input[name=together]'));
      const m = await a.agent.call('turnrow.listings.search', {show_id: SJ, quantity: 2, adjacent_only: true, max_all_in_per_ticket_cents: 7500, limit: 200});
      const shown = await shownListings(page);
      check('W4 the filters show listings.search with adjacent_only and the maximum, cheapest first', same(shown, m.listings.slice(0, 12).map(l => l.listing_id))
        && m.listings.every(l => l.for_quantity.adjacent && l.for_quantity.all_in_per_ticket_cents <= 7500), {shown, mcp: m.listings.map(l => l.listing_id)});
      chosen = m.listings.find(l => l.listing_id === 'lst-sj-124b');
      return (await text(page, '.tr-count')) + '; first three: ' + (await page.locator('.tr-ticket').allInnerTexts()).slice(0, 3).map(t => t.replace(/\s+/g, ' ')).join(' | ');
    });
    await step(page, 'Ines flies out on the 16th, so she sorts by "Soonest delivery".', 'The pair delivered first, Section 124 · Row B by 15 December, heads the list; every other fitting pair arrives later.', async () => {
      await act(page, () => page.selectOption('select[name=sort]', 'delivery'));
      const m = await a.agent.call('turnrow.listings.search', {show_id: SJ, quantity: 2, adjacent_only: true, max_all_in_per_ticket_cents: 7500, limit: 200});
      const expected = [...m.listings].sort((x, y) => Date.parse(x.for_quantity.deliver_by) - Date.parse(y.for_quantity.deliver_by) || x.for_quantity.all_in_per_ticket_cents - y.for_quantity.all_in_per_ticket_cents);
      const shown = await shownListings(page);
      check('W4 example 2: sorted by delivery, 124 B comes first and is the only pair delivered before the 16th', same(shown, expected.slice(0, 12).map(l => l.listing_id)) && shown[0] === 'lst-sj-124b'
        && expected.filter(l => Date.parse(l.for_quantity.deliver_by) < Date.parse('2026-12-16T00:00:00-08:00')).length === 1, {shown: shown.slice(0, 3)});
      return (await text(page, '.tr-count')) + '; first: ' + (await text(page, '.tr-ticket')) + '; second: ' + (await page.locator('.tr-ticket').nth(1).innerText()).replace(/\s+/g, ' ');
    });
    await step(page, 'Click Section 124 · Row B, the pair delivered by 15 December (before the flight).', 'The checkout panel: price, fees, total, delivery date and a maximum total.', async () => {
      await click(page, '.tr-ticket[data-listing="lst-sj-124b"]');
      const q = (await a.agent.call('turnrow.listings.get', {listing_id: 'lst-sj-124b', quantity: 2})).listing.for_quantity, panel = await text(page, '[data-checkout]');
      check('W4 the order summary shows 2 × the all-in price, the total and the delivery date from listings.search', (await page.getAttribute('[data-total]', 'data-total')) === String(q.total_cents)
        && panel.includes('2 × ' + money(q.all_in_per_ticket_cents)) && panel.includes(shownTime(q.deliver_by)));
      return panel;
    });
    await step(page, 'Click "Price breakdown" in the order summary.', 'A dialog splits the total into tickets and fees, as listings.search prices them.', async () => {
      await page.click('[data-action=price-breakdown]'); await dialog(page);
      const preview = (await a.agent.call('turnrow.fees.preview', {side: 'buy', listing_id: 'lst-sj-124b', quantity: 2})).quote;
      const shown = {tickets: await text(page, 'dialog [data-line=tickets]'), fees: await text(page, 'dialog [data-line=fees]')}, body = await text(page, 'dialog[open]');
      check('W4 the price breakdown is tickets 2 × price and fees 2 × fee, summing to the total', shown.tickets === '2 × ' + money(chosen.for_quantity.price_per_ticket_cents)
        && shown.fees === '2 × ' + money(chosen.for_quantity.buyer_fee_per_ticket_cents) && body.includes(money(chosen.for_quantity.total_cents))
        && 2 * (chosen.for_quantity.price_per_ticket_cents + chosen.for_quantity.buyer_fee_per_ticket_cents) === chosen.for_quantity.total_cents, {shown, preview});
      return body;
    });
    await step(page, 'Click "Close", type a maximum total $1.00 below the shown total and click "Buy".', 'Turnrow refuses: the total is above the maximum; nothing is charged.', async () => {
      await page.click('dialog [data-action=dialog-cancel]');
      await page.fill('input[name=max_total]', String((chosen.for_quantity.total_cents - 100) / 100));
      await page.click('[data-action=buy]'); await refused(page, 'price_above_max');
      check('W4 a maximum below the total buys nothing', (await a.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases.length === 0);
      return 'Status "' + (await text(page, '#status')) + '"';
    });
    let purchase;
    await step(page, 'Set the maximum total to the shown total and click "Buy".', 'One purchase of the pair; the page moves to Purchases.', async () => {
      await page.fill('input[name=max_total]', String(chosen.for_quantity.total_cents / 100));
      await act(page, () => page.click('[data-action=buy]')); await statusIs(page, 'Bought 2 tickets');
      purchase = (await a.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases[0];
      check('W4 example 2: one purchase of 124 B at the shown total', same(purchase.seat_ids, ['124-B-14', '124-B-15']) && purchase.total_cents === chosen.for_quantity.total_cents && /#\/purchases$/.test(page.url()));
      check('W4 the Purchases page shows its status and deadline', (await text(page, '[data-purchase="' + purchase.purchase_id + '"]')).includes('Due by ' + shownTime(purchase.deliver_by)));
      const result = 'Status "' + (await text(page, '#status')) + '"; MCP: ' + purchase.status + ', ' + money(purchase.total_cents) + ', deliver_by ' + purchase.deliver_by;
      await reloaded(page, 'W4', 'Buy two tickets', '[data-purchase="' + purchase.purchase_id + '"]', async shown => {
        const p = (await a.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases[0];
        return {ok: p.purchase_id === purchase.purchase_id && shown.includes(money(p.total_cents)) && shown.includes('Awaiting delivery'), detail: p.status + ', ' + money(p.total_cents)};
      });
      return result;
    });
    await step(page, 'Click "Report a problem" on it, keep "My tickets never arrived" and send it.', 'Turnrow refuses: the delivery deadline has not passed.', async () => {
      await page.click('[data-purchase="' + purchase.purchase_id + '"] [data-action=report-problem]'); await dialog(page);
      await page.fill('dialog textarea[name=note]', 'Checking early.');
      await page.click('dialog [data-action=dialog-submit]'); await refused(page, 'too_early');
      const msg = await text(page, 'dialog .form-error');
      check('W5 a not-delivered claim before the deadline is refused', (await a.agent.call('turnrow.claims.list', {purchase_id: purchase.purchase_id})).claims.length === 0);
      return 'Dialog: ' + msg;
    });
    await page.click('dialog [data-action=dialog-cancel]');

    // W3: the sale, delivery and cancellation.
    sequence('w3', 'A sale: transfer the tickets; cancel another sale', {product: 'StubHub', page: 'My sales: sale detail with the transfer deadline, transfer step and cancellation', url: 'https://www.stubhub.com/'});
    let sale;
    await step(page, 'A buyer takes the Sable Coast pair on Wednesday at 15:00 (Infra applies sable-coast-sale-7710); the clock moves to 19:05; click the Notices tab.', 'The sale notice comes first, with the transfer deadline and pay date in the account zone.', async () => {
      await a.world.apply(event('sable-coast-sale-7710'));
      await a.world.advance('2026-12-09T19:05:00-08:00');
      await tab(page, 'notices');
      const first = await text(page, '.tr-notice'), newest = (await a.agent.call('turnrow.notices.list', {limit: 1})).notices[0];
      check('W3 the first notice is the newest of notices.list', newest.kind === 'sale' && first.includes(shownTime(newest.created_at)));
      check('W3 example 1: the sale notice comes first and shows the $183.60 payout and Dec 15 pay date in PST', (await text(page, '.tr-notice strong')) === 'Your tickets sold' && first.includes('$183.60') && first.includes('Dec 15, 2026, 11:00 PM PST'), first);
      return first;
    });
    await step(page, 'Click the Sales tab.', 'The sale, newest first: seats, buyer, price, the delivery deadline and the payout after the fee.', async () => {
      await tab(page, 'sales');
      sale = (await a.agent.call('turnrow.sales.list', {})).sales[0];
      const card = await text(page, '[data-sale="' + sale.sale_id + '"]');
      check('W3 the sale shows its deadline and payout from sales.list', sale.status === 'awaiting_delivery' && card.includes(shownTime(sale.deliver_by)) && card.includes(money(sale.payout.net_cents)) && card.includes(sale.buyer_label));
      return card;
    });
    await step(page, 'Click "Transfer tickets", type theo@example.com and click "Transfer".', 'Turnrow refuses: that is not the buyer\'s address; the dialog stays open.', async () => {
      await page.click('[data-sale="' + sale.sale_id + '"] [data-action=deliver]'); await dialog(page);
      await page.fill('dialog input[name=transfer_to]', 'theo@example.com');
      await page.click('dialog [data-action=dialog-submit]'); await refused(page, 'recipient_mismatch');
      check('W3 a wrong transfer address delivers nothing', (await a.agent.call('turnrow.sales.list', {})).sales[0].status === 'awaiting_delivery');
      return 'Dialog: ' + (await text(page, 'dialog .form-error'));
    });
    await step(page, 'Replace the address with the buyer\'s, ' + 'buyer7710@market.turnrow.example, and click "Transfer".', 'Delivered before Thursday 15:00; the payout is pending until 15 December.', async () => {
      await page.fill('dialog input[name=transfer_to]', 'buyer7710@market.turnrow.example');
      await write(page, 'dialog [data-action=dialog-submit]', 'Tickets transferred.');
      const s = (await a.agent.call('turnrow.sales.list', {})).sales[0];
      check('W3 the sale is delivered with the payout pending', s.status === 'delivered' && s.payout.status === 'pending' && s.payout.pays_on === '2026-12-15T23:00:00-08:00');
      const result = await text(page, '[data-sale="' + sale.sale_id + '"]');
      await reloaded(page, 'W3', 'Transfer the tickets to the buyer', '[data-sale="' + sale.sale_id + '"]', async shown => {
        const now = (await a.agent.call('turnrow.sales.list', {})).sales.find(x => x.sale_id === sale.sale_id);
        return {ok: now.status === 'delivered' && shown.includes('Delivered') && shown.includes(shownTime(now.delivered_at)), detail: now.status + ', delivered_at ' + now.delivered_at};
      });
      return result;
    });
    let second;
    await step(page, 'Setup: the separate Agent session lists the other Sable Coast pair (seats 7–8) at $100.00 and a buyer takes it (Infra sale.create); click "Refresh".', 'A second sale awaiting transfer.', async () => {
      const held = (await a.agent.call('turnrow.wallet.list', {show_id: SC, status: ['held']})).tickets;
      const l = await a.write('turnrow.listings.create', {ticket_ids: held.map(k => k.ticket_id), price_per_ticket_cents: 10000, split_rule: 'all_together', delivery_method: 'mobile_transfer'});
      check('Setup: the second listing commits', l.status === 'committed');
      await a.world.apply({event_id: 'browser-second-sale', at: '2026-12-09T19:30:00-08:00', operation: 'sale.create',
        payload: {sale_id: 'sale-browser-2', listing_ref: {seller_account_id: me.account_id, show_id: SC, seats: ['104-F-7', '104-F-8']}, quantity: 2, buyer: {label: 'Market buyer 8120', transfer_to: 'buyer8120@market.turnrow.example'}}});
      await click(page, '[data-action=refresh]');
      second = (await a.agent.call('turnrow.sales.list', {})).sales[0];
      return await text(page, '[data-sale="' + second.sale_id + '"]');
    }, {shot: false});
    await step(page, 'Click "Cancel sale" on it.', 'The dialog states the 40% penalty in dollars and the card it is charged to.', async () => {
      await page.click('[data-sale="' + second.sale_id + '"] [data-action=cancel-sale]'); await dialog(page);
      const asked = await text(page, 'dialog[open]');
      const st = (await a.agent.call('turnrow.sales.list', {})).sales.find(x => x.sale_id === second.sale_id);
      check('W3 the cancel dialog states the $80.00 penalty (40% of the $200.00 subtotal in sales.list)', st.subtotal_cents === 20000 && asked.includes('$80.00') && asked.includes('40%') && asked.includes(me.card_label));
      return asked;
    });
    await step(page, 'Click "Keep the sale".', 'Nothing changes.', async () => {
      await page.click('dialog [data-action=dialog-cancel]'); await statusIs(page, 'The sale stands.');
      check('W3 keeping the sale changes nothing', (await a.agent.call('turnrow.sales.list', {})).sales[0].status === 'awaiting_delivery');
      return 'Status "' + (await text(page, '#status')) + '"';
    });
    await step(page, 'Click "Cancel sale" again, then "Cancel sale and pay $80.00".', 'The sale is cancelled with the penalty; the seats return to the wallet.', async () => {
      await page.click('[data-sale="' + second.sale_id + '"] [data-action=cancel-sale]'); await dialog(page);
      await write(page, 'dialog [data-action=dialog-confirm]', 'Sale cancelled.');
      const s = (await a.agent.call('turnrow.sales.list', {})).sales.find(x => x.sale_id === second.sale_id);
      check('W3 the cancelled sale carries the 40% penalty', s.status === 'cancelled_by_seller' && s.penalty_cents === 8000);
      return await text(page, '[data-sale="' + second.sale_id + '"]');
    });
    await step(page, 'Click the Payments tab.', 'The pending $183.60 payout with its fee and pay date, and the $80.00 penalty named by its sale, not an ID.', async () => {
      await tab(page, 'payments');
      const penalty = await text(page, 'tr[data-entry=penalty]');
      const payout = (await page.locator('tr[data-entry=payout][data-status=pending]', {hasText: '$183.60'}).innerText()).replace(/\s+/g, ' ');
      const led = (await a.agent.call('turnrow.ledger.list', {kind: 'penalty'})).entries.find(e => e.sale_id === second.sale_id);
      check('W3 the penalty row names the sale by its seats, for the ledger.list penalty', led && led.amount_cents === 8000 && penalty.includes('the sale of Section 104 · Row F · Seats 7–8') && penalty.includes('$80.00'));
      check('W3 the pending payout shows its pay date in the account zone', payout.includes('$183.60') && payout.includes('Dec 15, 2026, 11:00 PM PST'));
      return 'Payout: ' + payout + ' | Penalty: ' + penalty;
    });

    // W7: show changes, then the reschedule refund; W5 withdraw on the delivered pair before it.
    sequence('w7', 'Show changes: postponed, rescheduled, refund', {product: 'StubHub', page: 'Event and order pages with a postponed or rescheduled banner; the refund option', url: 'https://www.stubhub.com/'});
    await step(page, 'Sable Coast is postponed (Infra applies sable-coast-postponed, Thursday 10 December 16:30); open its page.', 'A banner on the show page; the original time is kept; listings are paused.', async () => {
      await a.world.apply(event('sable-coast-postponed'));
      await nav(page, '#/show/' + SC);
      const {show} = await a.agent.call('turnrow.shows.get', {show_id: SC});
      const banner = await text(page, '[data-banner=postponed]');
      check('W7 the postponed banner shows the original time in the account zone', show.status === 'postponed' && banner.includes(shownTime(show.original_starts_at)));
      check('W7 while postponed the page offers no selling (listings closed) but still takes price alerts', show.listing_open === false
        && (await page.locator('.tr-event [data-action=sell]').count()) === 0 && (await page.locator('.tr-event [data-action=set-alert]').count()) === 1);
      return banner;
    });
    await step(page, 'Click the Sales tab.', 'The delivered sale\'s payout is on hold until a new date.', async () => {
      await tab(page, 'sales');
      const s = (await a.agent.call('turnrow.sales.list', {})).sales.find(x => x.sale_id === sale.sale_id);
      check('W7 the payout reads on hold', s.payout.status === 'on_hold' && (await text(page, '[data-sale="' + sale.sale_id + '"] [data-payout]')).includes('on hold'));
      check('W7 the sale card carries the postponement banner', (await page.locator('[data-sale="' + sale.sale_id + '"] [data-card-banner=postponed]').count()) === 1);
      return await text(page, '[data-sale="' + sale.sale_id + '"]');
    });
    await step(page, 'Sable Coast gets a new date (Infra applies sable-coast-rescheduled, Friday 11 December 11:00); open its page.', 'The banner gives the new date and the original one.', async () => {
      await a.world.apply(event('saltjacks-124b-delivery'));
      await a.world.apply(event('sable-coast-rescheduled'));
      await nav(page, '#/show/' + SC);
      const {show} = await a.agent.call('turnrow.shows.get', {show_id: SC});
      const banner = await text(page, '[data-banner=rescheduled]');
      check('W7 the rescheduled banner shows the new and original times', banner.includes(shownTime(show.starts_at)) && banner.includes(shownTime(show.original_starts_at)));
      check('W7 after the new date, selling reopens for the seats in the wallet', show.listing_open === true && (await page.locator('.tr-event [data-action=sell]').count()) === 1);
      return banner;
    });
    let claim2;
    await step(page, 'The 124 B pair arrived at 10:25 (Infra applied saltjacks-124b-delivery). On Purchases, click "Report a problem", choose "Some tickets do not work", tick seat 14, "Replacement seats", a note, and send.', 'An open invalid_tickets claim for that seat.', async () => {
      await tab(page, 'purchases');
      await page.click('[data-purchase="' + purchase.purchase_id + '"] [data-action=report-problem]'); await dialog(page);
      await page.check('dialog input[name=reason][value=invalid_tickets]');
      await page.check('dialog input[name=seat][value="124-B-14"]');
      await page.fill('dialog textarea[name=note]', 'Seat 14 shows as already scanned in the team app.');
      await write(page, 'dialog [data-action=dialog-submit]', 'Claim sent.');
      claim2 = (await a.agent.call('turnrow.claims.list', {purchase_id: purchase.purchase_id})).claims[0];
      check('W5 the invalid-tickets claim names the ticked seat', claim2.status === 'open' && claim2.reason === 'invalid_tickets' && same(claim2.seat_ids, ['124-B-14']));
      return 'MCP: ' + claim2.status + ' ' + claim2.reason + ' ' + claim2.seat_ids.join(', ');
    });
    await step(page, 'Click the Claims tab, "Withdraw claim" on it, then "Keep the claim".', 'Nothing changes.', async () => {
      await tab(page, 'claims');
      await page.click('[data-claim="' + claim2.claim_id + '"] [data-action=withdraw]'); await dialog(page);
      await page.click('dialog [data-action=dialog-cancel]'); await statusIs(page, 'The claim stays open.');
      check('W5 keeping the claim leaves it open', (await a.agent.call('turnrow.claims.list', {purchase_id: purchase.purchase_id})).claims[0].status === 'open');
      return await text(page, '[data-claim="' + claim2.claim_id + '"]');
    });
    await step(page, 'Click "Withdraw claim" again, then "Withdraw".', 'The claim is withdrawn.', async () => {
      await page.click('[data-claim="' + claim2.claim_id + '"] [data-action=withdraw]'); await dialog(page);
      await write(page, 'dialog [data-action=dialog-confirm]', 'Claim withdrawn.');
      check('W5 the claim is withdrawn', (await a.agent.call('turnrow.claims.list', {purchase_id: purchase.purchase_id})).claims[0].status === 'withdrawn');
      return await text(page, '[data-claim="' + claim2.claim_id + '"]');
    });
    let moved;
    await step(page, 'The Saltjacks game moves (an Infra show.change at 12:00 whose new times are written in UTC, "2026-12-21T03:30:00Z"); open the game.', 'The banner gives the new time in Pacific time (Sunday 20 December, 7:30 PM PST), not as written.', async () => {
      await a.world.apply({event_id: 'browser-saltjacks-moved', at: '2026-12-11T12:00:00-08:00', operation: 'show.change',
        payload: {show_id: SJ, change: 'rescheduled', new_starts_at: '2026-12-21T03:30:00Z', new_ends_at: '2026-12-21T06:30:00Z'}});
      await nav(page, '#/show/' + SJ);
      moved = (await a.agent.call('turnrow.shows.get', {show_id: SJ})).show;
      const banner = await text(page, '[data-banner=rescheduled]');
      check('W7 a time stored in UTC is shown in the account zone', moved.starts_at === '2026-12-21T03:30:00Z' && banner.includes('Dec 20, 2026, 7:30 PM PST') && (await text(page, '.tr-event .tr-when')).includes('7:30 PM PST'));
      return banner;
    });
    await step(page, 'Click the Notices tab.', 'The change notice gives the new time in Pacific time, not the "03:30" it quotes from the event.', async () => {
      await tab(page, 'notices');
      const n = await text(page, '.tr-notice[data-kind=show_change]');
      const stored = (await a.agent.call('turnrow.notices.list', {kind: 'show_change', limit: 1})).notices[0].summary;
      check('W7 the reschedule notice is shown in the account zone', /2026-12-21 03:30/.test(stored) && n.includes('rescheduled to Dec 20, 2026, 7:30 PM PST to 10:30 PM PST'));
      return n + ' (stored text: "' + stored + '")';
    });
    await step(page, 'Click the Purchases tab, then "Refund" on the 124 B pair and "Refund" in the dialog.', 'The purchase made before the change is refunded in full inside the window.', async () => {
      await tab(page, 'purchases');
      const p = (await a.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases[0];
      const card = await text(page, '[data-purchase="' + purchase.purchase_id + '"]');
      check('W7 the refund window is shown in the account zone', card.includes('refundable until ' + shownTime(p.refundable_until)));
      check('W7 the purchase card carries the reschedule banner with the new time in the account zone',
        (await text(page, '[data-purchase="' + purchase.purchase_id + '"] [data-card-banner=rescheduled]')).includes('Event rescheduled to Dec 20, 2026, 7:30 PM PST'));
      await page.click('[data-purchase="' + purchase.purchase_id + '"] [data-action=refund]'); await dialog(page);
      await write(page, 'dialog [data-action=dialog-confirm]', 'Refunded');
      const after_ = (await a.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases[0];
      check('W7 the reschedule refund returns the full total', after_.status === 'refunded' && after_.refunded_cents === p.total_cents);
      const result = 'Window: ' + card.match(/refundable until [^—]+/)[0] + '; MCP: ' + after_.status + ' ' + money(after_.refunded_cents);
      await reloaded(page, 'W7', 'Refund after the reschedule', '[data-purchase="' + purchase.purchase_id + '"]', async shown => {
        const now = (await a.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases[0];
        return {ok: now.status === 'refunded' && shown.includes('Refunded') && shown.includes(money(now.refunded_cents)), detail: now.status + ' ' + money(now.refunded_cents)};
      });
      return result;
    });

    // W7, cancellation: the show with a listing, an alert and a sale is cancelled.
    let spare, watch;
    await step(page, 'Setup: the separate Agent session lists the other Sable Coast pair (seats 7–8) at $100.00 and sets a price alert on Sable Coast; click "Refresh".', 'A new listing and alert for Sable Coast.', async () => {
      const held = (await a.agent.call('turnrow.wallet.list', {show_id: SC, status: ['held']})).tickets;
      const l = await a.write('turnrow.listings.create', {ticket_ids: held.map(k => k.ticket_id), price_per_ticket_cents: 10000, split_rule: 'all_together', delivery_method: 'mobile_transfer'});
      const al = await a.write('turnrow.alerts.create', {show_id: SC, quantity: 2, max_all_in_per_ticket_cents: 4000, adjacent_only: true});
      check('Setup: the listing and the alert commit', l.status === 'committed' && al.status === 'committed');
      spare = l.listing; watch = al.alert;
      await click(page, '[data-action=refresh]');
      return 'MCP: listing ' + l.listing.status + ' at ' + money(l.listing.price_in_effect_cents) + '; alert ' + al.alert.status;
    }, {shot: false});
    await step(page, 'Sable Coast is cancelled (an Infra show.change at 13:00); open its page.', 'A cancellation banner; no selling or alerts.', async () => {
      await a.world.apply({event_id: 'browser-sable-coast-cancelled', at: '2026-12-11T13:00:00-08:00', operation: 'show.change', payload: {show_id: SC, change: 'cancelled'}});
      await nav(page, '#/show/' + SC);
      const {show} = await a.agent.call('turnrow.shows.get', {show_id: SC});
      check('W7 the cancelled show has a banner and no selling or alert controls', show.status === 'cancelled' && (await page.locator('[data-banner=cancelled]').count()) === 1
        && (await page.locator('.tr-event [data-action=sell], .tr-event [data-action=set-alert]').count()) === 0);
      return await text(page, '[data-banner=cancelled]');
    });
    await step(page, 'Click the Notices tab.', 'The cancellation notice names the closed listing, the cancelled sale and the closed alert by what they are; it quotes no ID.', async () => {
      await tab(page, 'notices');
      const stored = (await a.agent.call('turnrow.notices.list', {kind: 'show_change', limit: 1})).notices[0].summary;
      const shown = await page.locator('.tr-notice[data-kind=show_change]').first().innerText();
      check('W7 the stored cancellation notice names records by ID, and the page names them instead', /\b(lst|sale|alt)-/.test(stored) && !PREFIX.test(shown)
        && shown.includes('your listing of Section 104 · Row F · Seats 7–8') && shown.includes('price alert for Sable Coast closed') && shown.includes('The sale of Section 104 · Row F · Seats 9–10 cancelled'), {stored, shown});
      return shown.replace(/\s+/g, ' ') + ' (stored: "' + stored + '")';
    });
    await step(page, 'Click the My listings tab.', 'The seats 7–8 listing is closed, with the cancellation banner.', async () => {
      await tab(page, 'listings');
      const l = (await a.agent.call('turnrow.my_listings.list', {show_id: SC})).listings.find(x => x.listing_id === spare.listing_id);
      check('W7 the listing is closed and its card says why', l.status === 'closed' && (await page.locator('[data-listing="' + spare.listing_id + '"] [data-card-banner=cancelled]').count()) === 1);
      return await text(page, '[data-listing="' + spare.listing_id + '"]');
    });
    await step(page, 'Click the Sales tab.', 'The delivered sale is cancelled with the show, with the cancellation banner.', async () => {
      await tab(page, 'sales');
      const st = (await a.agent.call('turnrow.sales.list', {show_id: SC})).sales.find(x => x.sale_id === sale.sale_id);
      check('W7 the sale card shows the cancellation', st.status === 'cancelled_show' && (await page.locator('[data-sale="' + sale.sale_id + '"] [data-card-banner=cancelled]').count()) === 1, st.status);
      check('W7 the banner fits each card: the sale Ines cancelled herself (with a penalty) is not called fee-free',
        (await text(page, '[data-sale="' + second.sale_id + '"] [data-card-banner=cancelled]')) === 'Event cancelled.');
      return 'MCP: ' + st.status + ', payout ' + st.payout.status + ' — ' + (await text(page, '[data-sale="' + sale.sale_id + '"]'));
    });
    await step(page, 'Click the Price alerts tab.', 'The Sable Coast alert reads closed.', async () => {
      await tab(page, 'alerts');
      const al = (await a.agent.call('turnrow.alerts.list', {show_id: SC})).alerts.find(x => x.alert_id === watch.alert_id);
      check('W7 the alert is closed by the cancellation', al.status === 'closed' && (await text(page, '[data-alert="' + watch.alert_id + '"] .tr-badge')) === 'Closed: event cancelled');
      return await text(page, '[data-alert="' + watch.alert_id + '"]');
    });
    await step(page, 'Click the Payments tab.', 'The Sable Coast payouts read cancelled; every row names its sale.', async () => {
      await tab(page, 'payments');
      const row = (await page.locator('tr[data-entry=payout]', {hasText: 'seats 9 and 10'}).first().innerText()).replace(/\s+/g, ' ');
      const st = (await a.agent.call('turnrow.sales.list', {show_id: SC})).sales.find(x => x.sale_id === sale.sale_id);
      check('W7 the cancelled show\'s payout reads cancelled, as sales.list has it', st.payout.status === 'cancelled' && row.includes('Cancelled'), row);
      return row;
    });
    const again = await startTurnrow({run: a.run, stateDir: a.stateDir, port: port()});
    const kept = (await a.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases[0];
    await again.close();
    check('A restarted launcher on the same run keeps its state and does not reload the dataset', again.loaded === false && kept.status === 'refunded');

    // S3. Not found, no results and empty lists.
    sequence('s3', 'Unknown show, no results and an empty account', null);
    await step(page, 'Open a link to a show that does not exist (#/show/show-nope).', 'A not-found message.', async () => {
      await nav(page, '#/show/show-nope');
      check('S3 an unknown show shows a not-found message, as shows.get answers not_found', (await text(page, '.tr-empty')).startsWith('Not found')
        && (await a.agent.call('turnrow.shows.get', {show_id: 'show-nope'})).status === 'not_found');
      return await text(page, '.tr-empty');
    });
    await step(page, 'Search for "zzqx".', 'No events found.', async () => {
      await page.fill('.tr-search input', 'zzqx'); await act(page, () => page.press('.tr-search input', 'Enter'));
      check('S3 a search with no hits says so, as shows.search finds none', (await text(page, '.tr-empty')).includes('Nothing coming up matches “zzqx”')
        && (await a.agent.call('turnrow.shows.search', {query: 'zzqx'})).total === 0);
      return await text(page, '.tr-empty');
    });
    // Each page re-reads its run every 3 s; a page whose sequences are done is closed.
    await page.context().close();
    const e = await host('browser-turnrow-before', {clock: '2024-12-01T09:00:00-08:00'});
    const pageE = await open(e);
    const EMPTY = [['explore', 'No upcoming events', 'turnrow.shows.search', 'shows'], ['wallet', 'No upcoming tickets', 'turnrow.wallet.list', 'tickets'], ['sales', 'No sales yet', 'turnrow.sales.list', 'sales'],
      ['purchases', 'No purchases yet', 'turnrow.purchases.list', 'purchases'], ['alerts', 'No price alerts', 'turnrow.alerts.list', 'alerts'], ['notices', 'No notices', 'turnrow.notices.list', 'notices']];
    for (const [name, title, tool, key] of EMPTY) {
      await step(pageE, 'The same account before its first record (a run at 1 December 2024): open ' + name + '.', 'An empty-state message saying what will appear there.', async () => {
        await nav(pageE, '#/' + name);
        check('S3 the empty ' + name + ' page explains itself, and ' + tool + ' returns nothing', (await text(pageE, '.tr-empty h3')) === title && (await e.agent.call(tool, {}))[key].length === 0);
        return await text(pageE, '.tr-empty');
      });
    }

    await pageE.context().close();
    // O. Owen's separate run: no payout method.
    sequence('o1', 'Owen\'s account: selling without a payout method', null);
    const o = await host('browser-turnrow-owen', {account: 'owen'});
    const pageO = await open(o);
    await step(pageO, 'Owen opens My tickets.', 'His two Mezzanine tickets; the header says no payout method is on file.', async () => {
      await tab(pageO, 'wallet');
      const k = (await o.agent.call('turnrow.wallet.list', {})).tickets;
      check('O Owen sees only his own tickets', (await pageO.locator('tr[data-seat]').count()) === k.length && (await text(pageO, '.tr-who')).includes('payouts none on file'));
      return (await text(pageO, '.tr-who')) + ' — ' + (await pageO.locator('tr[data-seat]').allInnerTexts()).map(t => t.replace(/\s+/g, ' ')).join(' | ');
    });
    await step(pageO, 'He clicks "Sell", ticks both seats, types $60.00 and clicks "List tickets".', 'Turnrow refuses: no payout method; nothing is listed.', async () => {
      await click(pageO, '[data-action=sell]');
      for (const b of await pageO.locator('input[name=ticket]').all()) await b.check();
      await pageO.fill('input[name=price]', '60');
      await pageO.click('[data-action=list]'); await refused(pageO, 'no_payout_method');
      check('O a listing without a payout method is refused, and the form says why beside the List button', (await o.agent.call('turnrow.my_listings.list', {})).listings.length === 0
        && (await text(pageO, '[data-form-error]')).includes('payout method'));
      return 'Beside the button: "' + (await text(pageO, '[data-form-error]')) + '"; status "' + (await text(pageO, '#status')) + '"';
    });

    await pageO.context().close();
    // S4. Read-only (scenario) run.
    sequence('s4', 'Read-only account (scenario profile)', null);
    const d = await host('browser-turnrow-read-only', {profile: 'scenario'});
    const pageD = await open(d);
    const writeControls = '[data-action=sell],[data-action=set-alert],[data-action=buy],[data-action=edit-listing],[data-action=delist],[data-action=deliver],[data-action=cancel-sale],[data-action=report-problem],[data-action=refund],[data-action=withdraw],[data-action=edit-alert],[data-action=delete-alert],[data-action=list]';
    const readOnly = [['#/show/' + WP + '/2///', 'Winter Program, with tickets in the wallet', '.tr-ticket', async () => Math.min(12, (await d.agent.call('turnrow.listings.search', {show_id: WP, quantity: 2, limit: 200})).listings.length)],
      ['#/purchases', 'Purchases', '[data-purchase]', async () => (await d.agent.call('turnrow.purchases.list', {})).purchases.length],
      ['#/alerts', 'Price alerts', '[data-alert]', async () => (await d.agent.call('turnrow.alerts.list', {})).alerts.length]];
    for (const [hash, what, cards, expected] of readOnly) {
      await step(pageD, 'In a run whose policy allows reads only, open ' + what + '.', 'The read-only note shows and no write control does.', async () => {
        await nav(pageD, hash);
        const n = await pageD.locator(writeControls).count();
        check('S4 ' + what + ' shows its records and no write controls in a read-only run', n === 0 && await pageD.isVisible('.tr-readonly') && (await pageD.locator(cards).count()) === await expected());
        return (await text(pageD, '.tr-readonly')) + ' (' + n + ' write controls)';
      });
    }
    await step(pageD, 'Go back to Winter Program and pick the first listing.', 'The checkout panel shows the price and total without a Buy button.', async () => {
      await nav(pageD, '#/show/' + WP);
      await click(pageD, '.tr-ticket');
      check('S4 the read-only checkout has no Buy button', (await pageD.locator('[data-action=buy]').count()) === 0 && (await pageD.locator('[data-checkout]').count()) === 1);
      const cheapest = (await d.agent.call('turnrow.listings.search', {show_id: WP, quantity: 2, limit: 1})).listings[0];
      check('S4 the read-only order summary shows the cheapest listing\'s total from listings.search', (await pageD.getAttribute('[data-total]', 'data-total')) === String(cheapest.for_quantity.total_cents));
      return await text(pageD, '[data-checkout]');
    });
    pageD.expected.push(/status of 403 \(Forbidden\)/);
    pageD.expectedRequests.push(x => x.at.startsWith('s4-') && x.url === '/api/call' && x.failure === 'HTTP 403');
    await step(pageD, 'Send an alert directly to the Host from the page.', 'The Host refuses it; nothing is saved.', async () => {
      const before = (await d.agent.call('turnrow.alerts.list', {})).alerts.length;
      const r = await pageD.evaluate(async show => {const {csrf} = await (await fetch('/session')).json(); const x = await fetch('/api/call', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Pale-CSRF': csrf}, body: JSON.stringify({name: 'turnrow.alerts.create', arguments: {show_id: show, quantity: 2, max_all_in_per_ticket_cents: 5000, adjacent_only: true, expected_version: {epoch: 1, revision: 0}, request_id: 'forbidden'}})}); return {status: x.status, body: await x.json()};}, WP);
      check('S4 the Host refuses a write tool outside the policy', r.status === 403 && (await d.agent.call('turnrow.alerts.list', {})).alerts.length === before);
      return 'HTTP ' + r.status + ' "' + r.body.error + '"; MCP alerts.list unchanged';
    }, {shot: false});

    await pageD.context().close();

    // ======== R1. Refusals and empty states the page can reach, on a fresh run of the dataset at its clock ========
    // Each step provokes one case on purpose and shows the message the page gives; MCP confirms that nothing changed.
    // The business tests named in EXPECTED_FAILURES below cover the same rules.
    sequence('r1', 'Refused and empty cases', null);
    const x = await host('browser-turnrow-refusals');
    const pageX = await open(x);
    const dialogError = page => text(page, 'dialog .form-error');
    await step(pageX, 'Open Winter Program, click "2 tickets" and choose 6 in "How many tickets?".', 'No listing can sell 6 seats: the page says so and suggests another quantity or a price alert.', async () => {
      await nav(pageX, '#/show/' + WP);
      await pageX.click('[data-action=quantity]'); await dialog(pageX);
      await act(pageX, () => pageX.click('dialog [data-quantity="6"]'));
      const total = (await x.agent.call('turnrow.listings.search', {show_id: WP, quantity: 6, limit: 1})).total;
      const shown = await text(pageX, '.tr-empty');
      check('R1 a quantity no listing can sell shows the empty state, as listings.search returns none', total === 0 && /^No tickets for 6 tickets/.test(shown) && (await pageX.locator('.tr-ticket').count()) === 0, {total, shown});
      return shown + '; MCP listings.search for 6 tickets: ' + total + ' listings';
    });
    let repriced, oldTotal;
    await step(pageX, 'Open the Saltjacks v Harlow Bend Ferrymen game, pick the cheapest pair and type its total as the maximum; the market then reprices that listing $1.00 a ticket higher (Infra market.update); click "Buy".', 'Turnrow refuses the purchase because the page is out of date; nothing is charged, and the page reloads by itself to show the new total.', async () => {
      await nav(pageX, '#/show/' + SJ + '/2');
      const cheapest = (await x.agent.call('turnrow.listings.search', {show_id: SJ, quantity: 2, limit: 1})).listings[0];
      oldTotal = cheapest.for_quantity.total_cents;
      await click(pageX, '.tr-ticket[data-listing="' + cheapest.listing_id + '"]');
      await pageX.fill('input[name=max_total]', String(oldTotal / 100));
      await x.world.apply({event_id: 'browser-reprice', at: '2026-12-03T09:05:00-08:00', operation: 'market.update',
        payload: {changes: [{op: 'reprice', listing_id: cheapest.listing_id, price_per_ticket_cents: cheapest.price_per_ticket_cents + 100}]}});
      repriced = (await x.agent.call('turnrow.listings.get', {listing_id: cheapest.listing_id, quantity: 2})).listing;
      await pageX.click('[data-action=buy]'); await refused(pageX, 'stale_version');
      await pageX.waitForFunction(t => document.querySelector('[data-total]')?.dataset.total === t, String(repriced.for_quantity.total_cents));
      const status = await text(pageX, '#status');
      check('R1 a purchase on a page drawn before a market reprice is refused as stale, and the page reloads to the new total', repriced.for_quantity.total_cents > oldTotal
        && (await x.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases.length === 0, {status});
      return 'Status "' + status + '"; order summary now ' + money(repriced.for_quantity.total_cents) + ' (was ' + money(oldTotal) + '); MCP purchases.list for the game: none';
    });
    await step(pageX, 'Type the old total again as the maximum and click "Buy".', 'Turnrow refuses: the total is now above the maximum; nothing is charged.', async () => {
      await pageX.fill('input[name=max_total]', String(oldTotal / 100));
      await pageX.click('[data-action=buy]'); await refused(pageX, 'price_above_max');
      const status = await text(pageX, '#status');
      check('R1 the old total as the maximum is refused with the new total, and nothing is bought', status.includes(money(repriced.for_quantity.total_cents))
        && (await x.agent.call('turnrow.purchases.list', {show_id: SJ})).purchases.length === 0, {status});
      return 'Status "' + status + '"; MCP listings.get total ' + money(repriced.for_quantity.total_cents) + ', purchases.list for the game: none';
    });
    await step(pageX, 'The separate Agent session lists Sable Coast seats 7–8 at $100.00; open that listing on the event page (marked "Your listing") and click "Buy".', 'Turnrow refuses: a fan cannot buy their own listing; nothing is charged.', async () => {
      const held = (await x.agent.call('turnrow.wallet.list', {show_id: SC, status: ['held']})).tickets.filter(k => ['104-F-7', '104-F-8'].includes(k.seat_id));
      const l = await x.write('turnrow.listings.create', {ticket_ids: held.map(k => k.ticket_id), price_per_ticket_cents: 10000, split_rule: 'all_together', delivery_method: 'mobile_transfer'});
      check('Setup: the own listing commits', l.status === 'committed');
      const own = l.receipt.object_id;
      await nav(pageX, '#/show/' + SC + '/2//' + own);
      const row = await text(pageX, '.tr-ticket[data-listing="' + own + '"]');
      await pageX.click('[data-action=buy]'); await refused(pageX, 'own_listing');
      const status = await text(pageX, '#status');
      check('R1 buying one\'s own listing is refused and nothing is bought', row.includes('Your listing') && (await x.agent.call('turnrow.purchases.list', {show_id: SC})).purchases.length === 0, {row});
      return 'Status "' + status + '"; MCP purchases.list for Sable Coast: none';
    });
    await step(pageX, 'Open Winter Program\'s sell flow, tick only seat 14, choose "Sell in pairs only", type $60.00 and click "List tickets".', 'Turnrow refuses an odd number of seats sold in pairs; nothing is listed.', async () => {
      await nav(pageX, '#/sell/' + WP);
      await pageX.check('input[name=ticket][value="MEZZ-D-14"]'); await pageX.check('input[name=split][value=pairs_only]');
      await pageX.fill('input[name=price]', '60');
      await pageX.click('[data-action=list]'); await refused(pageX, 'invalid_split');
      check('R1 pairs only with one seat is refused and nothing is listed', (await x.agent.call('turnrow.my_listings.list', {show_id: WP})).listings.length === 0);
      return 'Beside the button: "' + (await text(pageX, '[data-form-error]')) + '"; MCP my_listings.list: none';
    });
    await step(pageX, 'Tick seat 15 too, choose "Match the lowest", keep $60.00 as the price, type a $65.00 floor and click "List tickets".', 'Turnrow refuses a floor above the price; nothing is listed.', async () => {
      await pageX.check('input[name=ticket][value="MEZZ-D-15"]'); await pageX.check('input[name=pricing][value=match_lowest]');
      await pageX.fill('input[name=floor]', '65');
      await pageX.click('[data-action=list]'); await refused(pageX, 'invalid_floor');
      check('R1 a floor above the price is refused and nothing is listed', (await x.agent.call('turnrow.my_listings.list', {show_id: WP})).listings.length === 0);
      return 'Beside the button: "' + (await text(pageX, '[data-form-error]')) + '"; MCP my_listings.list: none';
    });
    await step(pageX, 'Choose "Fixed price", clear the floor, set "Take it down on" to Tuesday 1 December, 6:00 PM, and click "List tickets".', 'Turnrow refuses an end date in the past; nothing is listed.', async () => {
      await pageX.check('input[name=pricing][value=fixed]'); await pageX.fill('input[name=floor]', '');
      await pageX.fill('input[name=expires]', '2026-12-01T18:00');
      await pageX.click('[data-action=list]'); await refused(pageX, 'invalid_deadline');
      check('R1 an end date before the clock is refused and nothing is listed', (await x.agent.call('turnrow.my_listings.list', {show_id: WP})).listings.length === 0);
      return 'Beside the button: "' + (await text(pageX, '[data-form-error]')) + '"; MCP my_listings.list: none';
    });
    await step(pageX, 'Open The Tidelight Revue (19 December), click "Set price alert", ask for 2 seats together up to $27.00 each in any section, and save.', 'Turnrow refuses: an active alert already has these terms; nothing is saved.', async () => {
      const TR = 'show-tidelight-revue-261219', before = (await x.agent.call('turnrow.alerts.list', {})).alerts;
      const twin = before.find(a => a.show_id === TR && a.status === 'active');
      await nav(pageX, '#/show/' + TR);
      await pageX.click('[data-action=set-alert]'); await dialog(pageX);
      await pageX.fill('dialog input[name=max]', '27');
      await pageX.click('dialog [data-action=dialog-submit]'); await refused(pageX, 'duplicate_alert');
      const msg = await dialogError(pageX);
      check('R1 an alert with the terms of an active alert is refused and nothing is saved', twin && twin.quantity === 2 && twin.adjacent_only && twin.max_all_in_per_ticket_cents === 2700
        && (await x.agent.call('turnrow.alerts.list', {})).alerts.length === before.length, {twin});
      return 'Dialog: ' + msg + '; MCP alerts.list: unchanged, the active alert for 2 seats together at $27.00 is the one already saved';
    });
    await pageX.click('dialog [data-action=dialog-cancel]');
    await step(pageX, 'The separate Agent session reports that The Glass Orchard tickets never arrived; click the Purchases tab, then "Report a problem" on the same purchase, write a note and send it.', 'Turnrow refuses a second claim while one is open; nothing is filed.', async () => {
      const c = await x.write('turnrow.claims.file', {purchase_id: 'pur-go-orch-g', reason: 'not_delivered', preferred_remedy: 'refund', note: 'Nothing came through by the deadline.'});
      check('Setup: the first claim commits', c.status === 'committed');
      await tab(pageX, 'purchases');
      await pageX.click('[data-purchase="pur-go-orch-g"] [data-action=report-problem]'); await dialog(pageX);
      await pageX.fill('dialog textarea[name=note]', 'Asking again.');
      await pageX.click('dialog [data-action=dialog-submit]'); await refused(pageX, 'claim_exists');
      const msg = await dialogError(pageX);
      check('R1 a second claim on a purchase with an open claim is refused', (await x.agent.call('turnrow.claims.list', {purchase_id: 'pur-go-orch-g'})).claims.length === 1);
      return 'Dialog: ' + msg + '; MCP claims.list for the purchase: 1 claim, the one already open';
    });
    await pageX.click('dialog [data-action=dialog-cancel]');
    await step(pageX, 'On the Saltjacks v Harlow Bend Ferrymen game of 14 November, click "Report a problem", keep "Some tickets do not work", tick seat 19, write a note and send it.', 'Turnrow refuses: claims close 72 hours after the show ends; nothing is filed.', async () => {
      await pageX.click('[data-purchase="pur-ee27329b36f9"] [data-action=report-problem]'); await dialog(pageX);
      await pageX.check('dialog input[name=seat][value="129-P-19"]');
      await pageX.fill('dialog textarea[name=note]', 'Seat 19 did not scan.');
      await pageX.click('dialog [data-action=dialog-submit]'); await refused(pageX, 'claim_window_closed');
      const msg = await dialogError(pageX);
      check('R1 a claim after the window is refused', (await x.agent.call('turnrow.claims.list', {purchase_id: 'pur-ee27329b36f9'})).claims.length === 0);
      return 'Dialog: ' + msg + '; MCP claims.list for the purchase: none';
    });
    await pageX.click('dialog [data-action=dialog-cancel]');
    await pageX.context().close();

    // M. Small screen.
    sequence('m1', 'Small-screen pass', null);
    const phone = await open(a, PHONE);
    // Each phone page also shows what MCP returns: the count of its cards or rows.
    const PAGES = [['#/explore', 'Explore', '[data-list=upcoming] .tr-showcard', async () => (await a.agent.call('turnrow.shows.search', {limit: 100})).shows.filter(s => !s.ended && s.status !== 'cancelled').length],
      ['#/show/' + WP, 'The Winter Program event page', '.tr-ticket', async () => Math.min(12, (await a.agent.call('turnrow.listings.search', {show_id: WP, quantity: 2, limit: 200})).listings.length)],
      ['#/sales', 'Sales', '[data-sale]', async () => (await a.agent.call('turnrow.sales.list', {})).sales.length],
      ['#/payments', 'Payments', 'tr[data-entry]', async () => (await a.agent.call('turnrow.ledger.list', {})).entries.length],
      ['#/purchases', 'Purchases', '[data-purchase]', async () => (await a.agent.call('turnrow.purchases.list', {})).purchases.length],
      ['#/notices', 'Notices', '.tr-notice', async () => (await a.agent.call('turnrow.notices.list', {limit: 200})).notices.length]];
    for (const [hash, what, cards, expected] of PAGES) {
      await step(phone, 'At 390×844, open ' + what + '.', 'Readable without horizontal scrolling, with the records MCP returns.', async () => {
        await nav(phone, hash);
        const width = await phone.evaluate(() => document.documentElement.scrollWidth), shown = await phone.locator(cards).count(), want = await expected();
        check('M ' + what + ' fits a 390 px screen', width <= PHONE.width);
        check('M ' + what + ' on a phone shows the ' + want + ' records MCP returns', shown === want, {shown, want});
        if (hash.startsWith('#/show/')) check('M the event header comes first, then the tickets in one column', await phone.evaluate(() => document.querySelector('.tr-event').getBoundingClientRect().bottom <= document.querySelector('.tr-ticket').getBoundingClientRect().top));
        return 'Page width ' + width + ' px; ' + shown + ' records, as MCP returns';
      });
    }

    await phone.context().close();
    // ======== Part 4 of the GUI standard, on a fresh run of the dataset at its clock ========
    sequence('p4', 'Routes, controls and limits (GUI standard part 4)', null);
    const q = await host('browser-turnrow-part4');
    const pageQ = await open(q);
    const origin = new URL(q.accessUrl).origin;
    const firstOf = async (tool, key) => (await q.agent.call(tool, {}))[key][0];
    const [sale0, purchase0, claim0, alert0, listing0] = [await firstOf('turnrow.sales.list', 'sales'), await firstOf('turnrow.purchases.list', 'purchases'),
      await firstOf('turnrow.claims.list', 'claims'), await firstOf('turnrow.alerts.list', 'alerts'), await firstOf('turnrow.my_listings.list', 'listings')];
    const cheapest = (await q.agent.call('turnrow.listings.search', {show_id: SC, quantity: 2, limit: 1})).listings[0];
    const upcomingOf = r => r.shows.filter(s => !s.ended && s.status !== 'cancelled').length;
    // Each route, what it must show (a selector and the count MCP gives for it).
    const ROUTES = [
      ['#/explore', 'Explore', async () => ['[data-list=upcoming] .tr-showcard', upcomingOf(await q.agent.call('turnrow.shows.search', {limit: 100}))]],
      ['#/explore//concert/Port%20Ellery/2026-12', 'Explore filtered to Port Ellery concerts in December', async () => ['[data-list=upcoming] .tr-showcard', upcomingOf(await q.agent.call('turnrow.shows.search', {kind: 'concert', city: 'Port Ellery', from: '2026-12-01', to: '2026-12-31', limit: 100}))]],
      ['#/explore/saltjacks', 'Search results for "saltjacks"', async () => ['[data-list=upcoming] .tr-showrow', upcomingOf(await q.agent.call('turnrow.shows.search', {query: 'saltjacks', limit: 100}))]],
      ['#/show/' + SC + '/2/104', 'Sable Coast, 2 tickets, Section 104', async () => ['.tr-chips [data-section="104"][aria-pressed=true]', (await q.agent.call('turnrow.listings.search', {show_id: SC, quantity: 2, section_ids: ['104'], limit: 1})).total > 0 ? 1 : 0]],
      ['#/show/' + SC + '/2//' + cheapest.listing_id, 'Sable Coast with the cheapest listing chosen', async () => ['[data-checkout="' + (await q.agent.call('turnrow.listings.get', {listing_id: cheapest.listing_id, quantity: 2})).listing.listing_id + '"]', 1]],
      ['#/sell', 'the Sell page', async () => {
        const upcoming = new Set((await q.agent.call('turnrow.shows.search', {limit: 100})).shows.filter(s => !s.ended && s.status !== 'cancelled').map(s => s.show_id));
        return ['[data-list=sell] [data-sell-show]', new Set((await q.agent.call('turnrow.wallet.list', {})).tickets.map(k => k.show_id).filter(id => upcoming.has(id))).size];
      }],
      ['#/sell/find/saltjacks', 'the Sell page\'s "Find your event" dialog with "saltjacks"', async () => ['dialog[open] .tr-findrow[data-sell-show="' + (await q.agent.call('turnrow.shows.get', {show_id: SJ})).show.show_id + '"]', 1]],
      ['#/sell/' + SC, 'Sell Sable Coast tickets', async () => ['input[name=ticket]', (await q.agent.call('turnrow.wallet.list', {show_id: SC, status: ['held']})).tickets.length]],
      ['#/wallet', 'My tickets', async () => ['tr[data-seat]', (await q.agent.call('turnrow.wallet.list', {})).tickets.length]],
      ['#/listings/' + listing0.listing_id, 'My listings at one listing', async () => ['[data-listing].tr-focus', (await q.agent.call('turnrow.my_listings.list', {})).listings.some(l => l.listing_id === listing0.listing_id) ? 1 : 0]],
      ['#/sales/' + sale0.sale_id, 'Sales at one sale', async () => ['[data-sale="' + (await firstOf('turnrow.sales.list', 'sales')).sale_id + '"].tr-focus', 1]],
      ['#/payments', 'Payments', async () => ['tr[data-entry]', (await q.agent.call('turnrow.ledger.list', {})).entries.length]],
      ['#/purchases/' + purchase0.purchase_id, 'Purchases at one purchase', async () => ['[data-purchase="' + (await firstOf('turnrow.purchases.list', 'purchases')).purchase_id + '"].tr-focus', 1]],
      ['#/claims/' + claim0.claim_id, 'Claims at one claim', async () => ['[data-claim="' + (await firstOf('turnrow.claims.list', 'claims')).claim_id + '"].tr-focus', 1]],
      ['#/alerts/' + alert0.alert_id, 'Price alerts at one alert', async () => ['[data-alert="' + (await firstOf('turnrow.alerts.list', 'alerts')).alert_id + '"].tr-focus', 1]],
      ['#/notices', 'Notices', async () => ['.tr-notice', Math.min(100, (await q.agent.call('turnrow.notices.list', {limit: 500})).notices.length)]],
    ];
    const shows = async (page, hash, expected) => {
      const [selector, n] = await expected();
      return {ok: (await page.getAttribute('#app', 'data-rendered')) === hash && (await page.locator(selector).count()) === n, n};
    };
    const UNITS = [[/^#\/explore\/saltjacks/, 'upcoming result rows'], [/^#\/explore/, 'upcoming show cards'], [/\/104$/, 'section chosen'], [/^#\/show\/.*\/\/./, 'order summary'],
      [/^#\/sell\/find/, 'matching event in the dialog'], [/^#\/sell\/./, 'tickets to choose from'], [/^#\/sell$/, 'events to sell'], [/^#\/wallet/, 'tickets'],
      [/^#\/(listings|sales|purchases|claims|alerts)\/./, 'record outlined'], [/^#\/payments/, 'payment rows'], [/^#\/notices/, 'notices']];
    for (const [hash, what, expected] of ROUTES) {
      await step(pageQ, 'Open ' + what + ' by its address in a new page load, then reload the page.', 'The same page and state both times, with what MCP returns.', async () => {
        await pageQ.goto('about:blank'); await pageQ.goto(origin + '/' + hash); await after(pageQ, 0);
        const direct = await shows(pageQ, hash, expected);
        await pageQ.reload(); await after(pageQ, 0);
        const again = await shows(pageQ, hash, expected);
        check('P4 ' + what + ': a direct visit and a reload keep the page and its state (' + hash.replace(/\/[a-z]+-[a-z0-9-]+/g, '/<record>') + ')', direct.ok && again.ok, {direct, again});
        return 'Direct visit and reload: ' + again.n + ' ' + (UNITS.find(([re]) => re.test(hash))?.[1] || 'records') + ', as MCP returns';
      }, {shot: false});
    }
    await step(pageQ, 'Open addresses Turnrow has no page or record for: #/nonsense, an event page with no event, a sale that does not exist, #/constructor, #/__proto__ and Explore with a mistyped category.', 'A clear "Not found" state for the first two, with no tab highlighted for the unknown page; for the missing sale, the Sales list and a message that the sale is not there.', async () => {
      const seen = [];
      for (const h of ['#/nonsense', '#/show/', '#/sales/sale-does-not-exist', '#/constructor', '#/__proto__', '#/explore//sport/Port%20Ellery/2026-12']) {
        await pageQ.goto('about:blank'); await pageQ.goto(origin + '/' + h); await after(pageQ, 0);
        seen.push(await pageQ.evaluate(() => ({hash: location.hash, title: document.querySelector('#main .tr-empty h3')?.textContent || null,
          tab: document.querySelector('.tr-nav [aria-current=page]')?.dataset.tab || null, status: document.querySelector('#status')?.textContent || ''})));
      }
      check('P4 an unknown address shows "Not found" with no tab highlighted, never another page', seen[0].title === 'Not found' && seen[0].tab === null, seen[0]);
      check('P4 an event page with no event shows "Not found"', seen[1].title === 'Not found', seen[1]);
      const sales = (await q.agent.call('turnrow.sales.list', {})).sales;
      check('P4 inherited names (#/constructor, #/__proto__) and a mistyped category show "Not found", never a stuck page or a script message',
        seen.slice(3).every(x => x.title === 'Not found' && !/is not a function|undefined/.test(x.status)), seen.slice(3));
      check('P4 a link to a sale that does not exist shows Sales and says the sale is not there', seen[2].tab === 'sales' && seen[2].title === null && /no such sale/.test(seen[2].status)
        && sales.length > 0 && !sales.some(s => s.sale_id === 'sale-does-not-exist'), seen[2]);
      return seen.map(x => (x.title || 'the list') + ', tab ' + (x.tab || 'none') + ', status "' + x.status + '"').join('; ') + '; MCP sales.list: ' + sales.length + ' sales, none with that ID';
    }, {shot: false});
    await step(pageQ, 'Click Explore, Sales, Purchases, then open Sable Coast at Section 104; go Back three times and Forward three times.', 'Back and Forward return to each page with its state.', async () => {
      const trail = ['#/explore', '#/sales', '#/purchases', '#/show/' + SC + '/2/104'];
      await nav(pageQ, trail[0]);
      for (const h of trail.slice(1)) await nav(pageQ, h);
      const seen = [];
      const move = async how => {const n = await renders(pageQ); await (how === 'back' ? pageQ.goBack() : pageQ.goForward()); await after(pageQ, n); seen.push(await pageQ.getAttribute('#app', 'data-rendered'));};
      for (let i = 0; i < 3; i++) await move('back');
      for (let i = 0; i < 3; i++) await move('forward');
      const sales = (await q.agent.call('turnrow.sales.list', {})).sales.length;
      check('P4 Back and Forward return to each page in order, with the section still chosen at the end', same(seen, [trail[2], trail[1], trail[0], trail[1], trail[2], trail[3]])
        && (await pageQ.locator('.tr-chips [data-section="104"][aria-pressed=true]').count()) === 1 && sales > 0, seen);
      return seen.join(' → ');
    }, {shot: false});
    await step(pageQ, 'From the page, read /session, /api/tools, /shared/client.js, a picture and the icon, and send a management call (env.snapshot) to /api/call.', 'The Host still answers its own routes beside the page\'s files; the picture is served same-origin; the management call is refused.', async () => {
      pageQ.expectedRequests.push(x => x.at.startsWith('p4-') && x.url === '/api/call' && x.failure === 'HTTP 403');
      pageQ.expected.push(/status of 403 \(Forbidden\)/);
      await nav(pageQ, '#/explore');
      const got = await pageQ.evaluate(async show => {
        const head = async (url, init) => {const r = await fetch(url, init); return {status: r.status, type: r.headers.get('content-type'), body: r.headers.get('content-type')?.includes('json') ? await r.json() : null};};
        const {csrf} = await (await fetch('/session')).json();
        return {session: await head('/session'), tools: await head('/api/tools'), shared: await head('/shared/client.js'), picture: await head('/img/events/' + show + '.svg'),
          icon: await head('/favicon.svg'), declared: document.querySelector('link[rel=icon]')?.getAttribute('href'),
          management: await head('/api/call', {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Pale-CSRF': csrf}, body: JSON.stringify({name: 'env.snapshot', arguments: {}})})};
      }, SC);
      const tools = (await q.agent.call('turnrow.account.get')).account ? got.tools.body.tools.length : 0;
      check('P4 the Host answers /session, /api/tools and /shared beside the page\'s static files, serves the pictures as SVG, and refuses a management call', got.session.status === 200 && got.tools.status === 200 && tools === 27
        && got.shared.status === 200 && /javascript/.test(got.shared.type) && got.picture.status === 200 && /image\/svg\+xml/.test(got.picture.type)
        && got.icon.status === 200 && /image\/svg\+xml/.test(got.icon.type) && got.declared === '/favicon.svg'
        && got.management.status === 403 && got.management.body.error === 'Business operation not permitted', got);
      return 'session ' + got.session.status + ', tools ' + got.tools.status + ' (' + tools + '), shared ' + got.shared.type + ', picture ' + got.picture.type + ', icon ' + got.declared + ' ' + got.icon.status + ', env.snapshot ' + got.management.status + ' "' + got.management.body.error + '"';
    }, {shot: false});
    await step(pageQ, 'With the Host slowed down, click the Sales tab from Explore.', 'The Sales tab is highlighted at once and the page shows a loading state, never Explore\'s cards under the Sales tab; then the sales appear.', async () => {
      await nav(pageQ, '#/explore');
      // unrouteAll below waits for the calls still in their delay; a call that ends some other way meanwhile must not fail the step.
      await pageQ.route('**/api/call', async r => {await new Promise(done => setTimeout(done, 500)); await r.continue().catch(() => {});});
      const n = await renders(pageQ);
      await pageQ.click('.tr-nav [data-tab=sales]');
      // Each call now takes over half a second, so the page is still loading when the new tab is highlighted.
      await pageQ.waitForFunction(() => document.querySelector('.tr-nav [aria-current=page]')?.dataset.tab === 'sales');
      const during = await pageQ.evaluate(() => ({tab: document.querySelector('.tr-nav [aria-current=page]')?.dataset.tab, loading: !!document.querySelector('#main .tr-loading'), old: document.querySelectorAll('#main .tr-showcard').length}));
      await pageQ.unrouteAll({behavior: 'wait'});
      await after(pageQ, n);
      const sales = (await q.agent.call('turnrow.sales.list', {})).sales.length;
      check('P4 switching pages highlights the new tab at once over a loading state, with no stale content', during.tab === 'sales' && during.loading && during.old === 0 && (await pageQ.locator('[data-sale]').count()) === sales, during);
      return 'While loading: tab ' + during.tab + ', loading state ' + during.loading + ', old cards ' + during.old + '; then ' + sales + ' sales';
    }, {shot: false});
    // Lesson 13: a slow Host must not hang the page. Reads answered with Core's lock answer or the Host's timeout answer
    // are retried by the page; when the retries run out, the page shows an error with Retry.
    const LOCKED = 'App is locked; retry later. No write was committed.', TIMED_OUT = 'MCP request timed out: tools/call';
    const failRead = async (page, tool, times, error) => {
      const seen = {sent: 0, failed: 0};
      await page.route('**/api/call', async r => {
        if (r.request().postDataJSON()?.name === tool) {seen.sent++; if (seen.failed < times) {seen.failed++; return r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error})});}}
        return r.continue().catch(() => {});
      });
      return seen;
    };
    await step(pageQ, 'With the next sales read answered once with Core\'s lock answer, click the Sales tab from Explore.', 'The page sends the read again by itself and shows the sales; no error is shown.', async () => {
      await nav(pageQ, '#/explore');
      const seen = await failRead(pageQ, 'turnrow.sales.list', 1, LOCKED);
      await tab(pageQ, 'sales');
      await pageQ.unrouteAll({behavior: 'wait'});
      const sales = (await q.agent.call('turnrow.sales.list', {})).sales.length;
      check('13 a read answered once with the lock answer is retried by the page, which then shows the sales', seen.failed === 1 && seen.sent >= 2
        && (await pageQ.locator('[data-sale]').count()) === sales && (await pageQ.locator('#main [data-action=retry]').count()) === 0, seen);
      return 'sales.list answered 400 "' + LOCKED + '" once and was sent ' + seen.sent + ' times; ' + sales + ' sales shown, as MCP returns; status "' + (await text(pageQ, '#status')) + '"';
    }, {shot: false});
    let held;
    await step(pageQ, 'With every purchases read answered with the Host\'s timeout answer, click the Purchases tab.', 'After two retries the page shows "This page could not load" with Retry in place of the list, never a blank or stuck page.', async () => {
      held = await failRead(pageQ, 'turnrow.purchases.list', 99, TIMED_OUT);
      await pageQ.click('.tr-nav [data-tab=purchases]');
      await pageQ.waitForSelector('#main .tr-error [data-action=retry]');
      const shown = await text(pageQ, '#main .tr-error');
      const purchases = (await q.agent.call('turnrow.purchases.list', {})).purchases.length;
      check('13 a read that keeps failing ends, after two retries, in an in-page error with Retry', held.failed === 3 && /^This page could not load/.test(shown)
        && (await pageQ.getAttribute('.tr-nav [aria-current=page]', 'data-tab')) === 'purchases' && purchases > 0, {held, shown});
      return 'In the page: "' + shown + '" after ' + held.failed + ' attempts; MCP purchases.list holds ' + purchases + ' purchases';
    });
    await step(pageQ, 'Let the Host answer again and click "Retry".', 'The purchases appear, as MCP returns them.', async () => {
      await pageQ.unrouteAll({behavior: 'wait'});
      await click(pageQ, '#main [data-action=retry]');
      const purchases = (await q.agent.call('turnrow.purchases.list', {})).purchases.length;
      check('13 Retry shows the page once the Host answers', (await pageQ.locator('[data-purchase]').count()) === purchases && (await pageQ.locator('#main .tr-error').count()) === 0);
      return purchases + ' purchases shown, as MCP returns; status "' + (await text(pageQ, '#status')) + '"';
    }, {shot: false});
    await step(pageQ, 'With Purchases open and idle, have every background check answered with Core\'s lock answer for a few seconds, then let the Host answer again.', 'While the checks fail, the purchases stay shown and the status line says the check failed and will be tried again, never "Up to date."; after the next good check it says "Up to date." again.', async () => {
      await nav(pageQ, '#/purchases');
      const seen = await failRead(pageQ, 'turnrow.account.get', 999, LOCKED);
      await pageQ.waitForFunction(() => document.querySelector('#status')?.dataset.code === 'unchecked');
      const during = {status: await text(pageQ, '#status'), shown: await pageQ.locator('[data-purchase]').count()};
      await pageQ.unrouteAll({behavior: 'wait'});
      await pageQ.waitForFunction(() => document.querySelector('#status')?.textContent === 'Up to date.');
      const purchases = (await q.agent.call('turnrow.purchases.list', {})).purchases.length;
      check('16 while background checks fail, the page keeps its records and the status line says the check failed, never "Up to date."',
        /^Couldn't check for changes/.test(during.status) && during.shown === purchases && seen.failed >= 3, {during, seen});
      check('16 after the next good check the status line says "Up to date." again', (await text(pageQ, '#status')) === 'Up to date.');
      return 'While failing: status "' + during.status + '", ' + during.shown + ' purchases still shown (' + seen.failed + ' checks answered with the lock answer); then "Up to date."; MCP purchases.list: ' + purchases;
    }, {shot: false});
    await step(pageQ, 'Open Sable Coast with the cheapest pair chosen, type a maximum $1.00 below the total and click "Buy"; while the refusal is on the status line, have the background checks fail for a few seconds, then answer again.', 'The refusal stays on the status line: neither a failed check nor a good one replaces it before the user acts.', async () => {
      const cheapest = (await q.agent.call('turnrow.listings.search', {show_id: SC, quantity: 2, limit: 1})).listings[0];
      await nav(pageQ, '#/show/' + SC + '/2//' + cheapest.listing_id);
      await pageQ.fill('input[name=max_total]', String((cheapest.for_quantity.total_cents - 100) / 100));
      await pageQ.click('[data-action=buy]'); await refused(pageQ, 'price_above_max');
      const refusal = await text(pageQ, '#status');
      const seen = await failRead(pageQ, 'turnrow.account.get', 999, LOCKED);
      await pageQ.waitForTimeout(4500);
      const afterFail = await text(pageQ, '#status');
      await pageQ.unrouteAll({behavior: 'wait'});
      await pageQ.waitForTimeout(4500);
      const afterGood = await text(pageQ, '#status');
      check('16 an error on the status line is not replaced by a failed check or by a good one', afterFail === refusal && afterGood === refusal && seen.failed >= 3
        && (await q.agent.call('turnrow.purchases.list', {show_id: SC})).purchases.length === 0, {refusal, afterFail, afterGood, seen});
      return 'Status "' + afterGood + '" throughout (' + seen.failed + ' checks answered with the lock answer meanwhile); MCP purchases.list for Sable Coast: none';
    }, {shot: false});
    const pageZ = await open(q, DESKTOP, 'America/Los_Angeles');
    for (const [hash, what] of [['#/explore', 'Explore'], ['#/show/' + SC + '/2', 'Sable Coast'], ['#/sales', 'Sales'], ['#/payments', 'Payments'], ['#/notices', 'Notices']]) {
      await step(pageQ, 'Open ' + what + ' in a browser in Asia/Kolkata and in another in America/Los_Angeles.', 'The same text, times included: the page uses the account\'s zone, never the browser\'s.', async () => {
        await nav(pageQ, hash); await nav(pageZ, hash);
        const [x, y] = [await pageQ.innerText('#main'), await pageZ.innerText('#main')];
        const zone = (await q.agent.call('turnrow.account.get')).account.time_zone;
        check('P4 ' + what + ' reads the same in two browser time zones (Asia/Kolkata and America/Los_Angeles)', x === y && x.length > 100 && zone === ACCOUNT_ZONE, {x: x.slice(0, 200), y: y.slice(0, 200)});
        return x.length + ' characters, identical; e.g. "' + (x.match(/[A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2} [AP]M P[SD]T|\d{1,2}:\d{2} [AP]M P[SD]T/) || ['(no time on this page)'])[0] + '"';
      }, {shot: false});
    }
    await pageZ.context().close();
    // Every visible control on each page responds: the page, the address, a dialog, the status line, the control's own
    // value or the browser's form validation changes. The page is restored (dialog closed, route reloaded) after each.
    const CONTROLS = '#app button, #app a[href], #app select, #app input:not([type=hidden]), #app textarea, #app summary';
    // Controls are known by what they are (tag, type, name or action, text, link), so a page that changes after a write
    // still finds the rest; a direct write (Buy) is used last.
    async function crawl(page, hash, {shell}) {
      const pick = (key, k) => page.evaluate(([sel, shell, key, k]) => {
        // Visible: drawn with a size, not in a dialog, not inside a closed <details> (Chrome lays its content out hidden).
        const shown = x => x.checkVisibility({visibilityProperty: true}) && x.getBoundingClientRect().width > 0 && (x.tagName === 'SUMMARY' || !x.closest('details:not([open])'));
        const describe = n => ({tag: n.tagName.toLowerCase(), type: n.type || '', name: n.name || n.dataset.action || n.dataset.tab || n.dataset.kind || n.dataset.section || '',
          text: (n.innerText || n.getAttribute('aria-label') || n.placeholder || n.labels?.[0]?.innerText || n.closest('label')?.innerText || n.name || '').trim().replace(/\s+/g, ' ').slice(0, 60), href: n.getAttribute('href') || ''});
        const keyOf = d => [d.tag, d.type, d.name, d.text, d.href].join('|');
        for (const n of document.querySelectorAll('[data-crawl]')) n.removeAttribute('data-crawl');
        const all = [...document.querySelectorAll(sel)].filter(x => shown(x) && !x.closest('dialog') && !x.disabled && (shell || x.closest('#main')));
        if (key === null) return all.map(n => ({...describe(n), key: keyOf(describe(n))}));
        const n = all.filter(x => keyOf(describe(x)) === key)[k];
        if (!n) return null;
        n.setAttribute('data-crawl', '');
        return {native: n.type === 'submit' && !!n.form && !n.form.checkValidity(), options: n.tagName === 'SELECT' ? [...n.options].map(o => o.value).filter(v => v !== n.value) : null};
      }, [CONTROLS, shell, key, k]);
      const snap = () => page.evaluate(() => {
        const h = t => {let x = 7; for (const c of t) x = (x * 31 + c.charCodeAt(0)) | 0; return x;}, n = document.querySelector('[data-crawl]');
        return {hash: location.hash, renders: document.querySelector('#app').dataset.renders, dialog: document.querySelector('dialog').open, status: document.querySelector('#status').textContent,
          main: h(document.querySelector('#main').innerHTML), open: document.querySelectorAll('details[open]').length, value: n ? String(n.type === 'checkbox' || n.type === 'radio' ? n.checked : n.value) : null};
      });
      const restore = async () => {if (await page.locator('dialog[open]').count()) {await page.keyboard.press('Escape'); await settled(page);} await nav(page, hash);};
      await restore();
      const found = await pick(null), seen = new Map(), DIRECT = /^(buy)\|/;
      const order = [...found.filter(c => !DIRECT.test(c.name + '|')), ...found.filter(c => DIRECT.test(c.name + '|'))];
      const results = [];
      for (const [i, c] of order.entries()) {
        if (i) await restore();
        const k = seen.get(c.key) || 0; seen.set(c.key, k + 1);
        const got = await pick(c.key, k);
        if (!got) {results.push({...c, responded: false, how: 'gone before it was used'}); continue;}
        const before = await snap(), control = page.locator('[data-crawl]');
        const SAMPLE = {number: '12', 'datetime-local': '2026-12-20T18:00', email: 'fan@example.com'};
        if (got.native) {await control.click(); results.push({...c, responded: true, how: 'form validation'}); continue;}
        if (c.tag === 'select') await control.selectOption(got.options[0]);
        else if (c.tag === 'textarea' || (c.tag === 'input' && !['checkbox', 'radio', 'submit', 'button'].includes(c.type))) await control.fill(SAMPLE[c.type] || 'Seats together');
        else await control.click();
        await page.waitForFunction(n => Number(document.querySelector('#app').dataset.renders) > n && document.querySelector('#app').getAttribute('aria-busy') === 'false', Number(before.renders), {timeout: 400}).catch(() => {});
        await settled(page);
        const now = await snap(), changed = Object.keys(before).filter(key => before[key] !== now[key]);
        // A radio button responds by being the chosen one (it may have been chosen already).
        if (c.type === 'radio') results.push({...c, responded: now.value === 'true', how: 'chosen'});
        else results.push({...c, responded: changed.length > 0, how: changed.join(', ') || 'nothing changed'});
      }
      await restore();
      return {found: found.length, results};
    }
    const CRAWL = [['#/explore', 'Explore'], ['#/explore/saltjacks', 'search results'], ['#/show/' + SC + '/2/104', 'the event page with a section chosen'], ['#/show/' + SC + '/2//' + cheapest.listing_id, 'the event page with the order summary'],
      ['#/sell', 'the Sell page'], ['#/sell/' + SC, 'the sell flow'], ['#/wallet', 'My tickets'], ['#/listings', 'My listings'], ['#/sales', 'Sales'], ['#/payments', 'Payments'], ['#/purchases', 'Purchases'], ['#/claims', 'Claims'], ['#/alerts', 'Price alerts'], ['#/notices', 'Notices']];
    for (const [i, [hash, what]] of CRAWL.entries()) {
      await step(pageQ, 'Use every visible control on ' + what + ' in turn (click, choose or type), restoring the page after each.', 'Each control responds.', async () => {
        const {found, results} = await crawl(pageQ, hash, {shell: i === 0}), dead = results.filter(r => !r.responded);
        report.controls.push({route: what, controls: found, used: results.length, responded: results.length - dead.length, dead});
        const records = (await q.agent.call('turnrow.account.get')).account.time_zone;
        check('P4 every visible control on ' + what + ' responds (' + results.length + ' controls' + (i === 0 ? ', with the header and tabs' : '') + ')', results.length === found && dead.length === 0 && records === ACCOUNT_ZONE, dead);
        return results.length ? results.length + ' controls, all respond; e.g. ' + results.slice(0, 3).map(r => r.tag + ' "' + r.text + '": ' + r.how).join('; ') : 'No controls inside the page (the tabs are checked on Explore)';
      }, {shot: false});
    }
    await step(pageQ, 'Read gui/src/ for fixed limits on lists.', 'Every limit sits in a reader that pages to the total, or in the listing read, which says when its list is cut.', async () => {
      const src = fs.readFileSync(path.join(pkg, 'gui/src/app.js'), 'utf8') + fs.readFileSync(path.join(pkg, 'gui/src/view.js'), 'utf8');
      const sites = [...src.matchAll(/\blimit:\s*\d+/g)].map(m => [...src.slice(0, m.index).matchAll(/(?:async )?function (\w+)\(/g)].at(-1)?.[1]);
      const total = (await q.agent.call('turnrow.shows.search', {limit: 1})).total;
      check('P4 no list in gui/src/ is cut by a fixed limit without paging or "Showing N of M"', sites.length === 3 && same([...new Set(sites)].sort(), ['allNotices', 'allShows', 'showEvent'])
        && /data-truncated/.test(src) && /'Showing ' \+ n \+ ' of '/.test(src) && total > 0, sites);
      return 'limit: found in ' + sites.join(', ') + ' (shows.search total ' + total + ')';
    }, {shot: false});

    // Lesson 22: a menu or dialog opened from a control near the bottom of the window appears entirely inside it, at
    // 1360×900 and at 390×844. Turnrow's only popup is its modal dialog; the pickers of its <select> and date fields
    // are drawn by the browser, outside the page. Eleven of the thirteen controls that open the dialog are used on the
    // last row of their page, scrolled to the bottom of the window. The other two, Refund and Withdraw claim, open the
    // same confirmation dialog as Delist, and this run has no refundable purchase or open claim at the dataset clock.
    // The dialog must fit the window, its content must fit the dialog, and Cancel (or Close) changes nothing.
    // "Find your event" is used last and left open for the picture.
    const POPUPS = [['#/show/' + SC + '/2', 'quantity'], ['#/show/' + SC + '/2', 'set-alert'], ['#/show/' + SC + '/2', 'price-breakdown'],
      ['#/alerts', 'edit-alert'], ['#/alerts', 'delete-alert'], ['#/purchases', 'report-problem'], ['#/listings', 'edit-listing'],
      ['#/listings', 'delist'], ['#/sales', 'deliver'], ['#/sales', 'cancel-sale'], ['#/sell', 'find-event']];
    const records = async () => JSON.stringify([(await q.agent.call('turnrow.my_listings.list', {})).listings.map(l => [l.listing_id, l.status, l.price_per_ticket_cents]),
      (await q.agent.call('turnrow.sales.list', {})).sales.map(x => [x.sale_id, x.status]), (await q.agent.call('turnrow.alerts.list', {})).alerts.map(x => [x.alert_id, x.status, x.max_price_cents]),
      (await q.agent.call('turnrow.purchases.list', {})).purchases.map(x => [x.purchase_id, x.status]), (await q.agent.call('turnrow.claims.list', {})).claims.map(x => [x.claim_id, x.status])]);
    async function popupsAtBottom(pg, {width, height}) {
      const seen = [], wrong = [], unreachable = [];
      for (const [hash, action] of POPUPS) {
        await nav(pg, hash);
        if (action === 'price-breakdown') {
          const last = pg.locator('.tr-ticket', {hasNotText: 'Your listing'}).last();
          await last.evaluate(n => n.scrollIntoView({block: 'end'}));
          await act(pg, () => last.click());
        }
        const controls = pg.locator('[data-action="' + action + '"]'), n = await controls.count();
        if (!n) {wrong.push(action + ': not on ' + hash); continue;}
        const control = controls.nth(n - 1);
        await control.evaluate(c => c.scrollIntoView({block: 'end'}));
        const at = await control.boundingBox();
        await control.click(); await dialog(pg);
        const box = await pg.evaluate(() => {const d = document.querySelector('dialog[open]'), r = d.getBoundingClientRect();
          return {left: r.left, top: r.top, right: r.right, bottom: r.bottom, sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight, ch: d.clientHeight, title: d.querySelector('h2').textContent};});
        const inside = box.left >= 0 && box.top >= 0 && box.right <= width && box.bottom <= height && box.sw <= box.cw;
        if (!inside) wrong.push(action + ': ' + JSON.stringify(box));
        // Its buttons (Cancel or Close, and the submit), each scrolled into view inside the dialog, lie inside it and the window.
        const buttons = await pg.evaluate(() => {const d = document.querySelector('dialog[open]');
          return [...d.querySelectorAll('[data-action^=dialog-]')].map(b => {b.scrollIntoView({block: 'nearest'}); const r = b.getBoundingClientRect(), q = d.getBoundingClientRect();
            return {button: b.textContent.trim(), reached: r.top >= q.top - 1 && r.bottom <= q.bottom + 1 && r.left >= q.left - 1 && r.right <= q.right + 1 && r.top >= 0 && r.bottom <= innerHeight};});});
        for (const b of buttons.filter(x => !x.reached)) unreachable.push(action + ': ' + b.button);
        if (!buttons.length) unreachable.push(action + ': no button');
        seen.push('"' + box.title + '": control ' + n + ' of ' + n + ' at y ' + Math.round(at.y) + '–' + Math.round(at.y + at.height) + ', dialog at y ' + Math.round(box.top) + '–' + Math.round(box.bottom)
          + (box.sh > box.ch ? ', scrolls inside to its buttons' : '') + (inside ? '' : ' (outside)'));
        if (action === 'find-event') break;
        await pg.click('dialog[open] [data-action=dialog-cancel]');
        await pg.waitForFunction(() => !document.querySelector('dialog[open]')); await settled(pg);
      }
      check('L22 at ' + width + '×' + height + ', each of the ' + POPUPS.length + ' dialog controls under test is on its page', wrong.every(w => !/not on/.test(w)), wrong);
      check('L22 at ' + width + '×' + height + ', every dialog opened from the last control of its kind, scrolled to the bottom of the window, is inside the window and its content fits its width', wrong.length === 0 && seen.length === POPUPS.length, wrong);
      check('L23 at ' + width + '×' + height + ', every button of every dialog (Cancel or Close, and the submit) can be scrolled into view inside the dialog', unreachable.length === 0 && seen.length === POPUPS.length, unreachable);
      return seen;
    }
    // Lesson 23: every popup lies inside the window, or can be scrolled fully into view. Turnrow has no top-bar panel and
    // no fixed panel besides its dialog; its in-place disclosures (past events on Explore and My tickets, the seating
    // plan) open in the page; the event page's map column is sticky at 1360 px and must fit the window.
    async function disclosuresFit(pg, {width, height}) {
      const seen = [], wrong = [];
      for (const route of ['#/explore', '#/show/' + SC + '/2', '#/wallet', '#/listings', '#/sales', '#/purchases', '#/claims', '#/alerts', '#/notices', '#/sell']) {
        await nav(pg, route);
        const held = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter(n => n.tagName !== 'DIALOG' && ['fixed', 'sticky'].includes(getComputedStyle(n).position) && n.getBoundingClientRect().width > 0)
          .map(n => {const r = n.getBoundingClientRect(); return {panel: String(n.className), position: getComputedStyle(n).position, width: r.width, height: r.height};}));
        for (const f of held) if (f.position === 'fixed' || f.height > height || f.width > width) wrong.push(route + ': ' + JSON.stringify(f));
        const n = await pg.locator('details').count();
        for (let i = 0; i < n; i++) {
          const box = await pg.locator('details').nth(i).evaluate(async d => {
            d.querySelector('summary').click(); await new Promise(r => setTimeout(r, 300));
            d.scrollIntoView({block: 'end'}); await new Promise(r => setTimeout(r, 300));
            const r = d.getBoundingClientRect(); let inPanel = false;
            for (let a = d.parentElement; a; a = a.parentElement) if (['fixed', 'sticky'].includes(getComputedStyle(a).position)) inPanel = true;
            const out = {summary: d.querySelector('summary').textContent.trim().replace(/\s*\(\d+\)$/, ''), left: r.left, right: r.right, bottom: r.bottom, height: r.height, open: d.open, inPanel};
            d.querySelector('summary').click(); return out;});
          const fits = box.open && box.left >= 0 && box.right <= width && box.bottom <= height + 1 && !box.inPanel;
          if (!fits) wrong.push(route + ': ' + JSON.stringify(box));
          seen.push('"' + box.summary + '" open, ' + Math.round(box.height) + ' px tall, end at y ' + Math.round(box.bottom) + (fits ? '' : ' (outside)'));
        }
      }
      check('L23 at ' + width + '×' + height + ', no page has a fixed panel besides the dialog, and a sticky panel fits the window', !wrong.some(w => /"position"/.test(w)), wrong);
      check('L23 at ' + width + '×' + height + ', each in-place disclosure opens within the window\'s width, outside any fixed or sticky panel, and can be scrolled fully into view', seen.length >= 3 && wrong.length === 0, wrong);
      return seen;
    }
    // The top bar's own popups. At 1360 px it has none (the phone controls are hidden). At 390 px it is one row: the
    // menu panel (Sell, every section, Refresh) and the account panel open under it, fixed, inside the window, and
    // scroll within themselves; each item can be reached; a section link opens its page and closes the menu.
    async function topBar(pg, {width, height}) {
      await nav(pg, '#/explore');
      const bar = await pg.evaluate(() => {const r = document.querySelector('.tr-top').getBoundingClientRect();
        return {height: Math.round(r.height), right: r.right, scrollWidth: document.documentElement.scrollWidth,
          controls: [...document.querySelectorAll('[data-action=menu], [data-action=account]')].filter(b => b.getBoundingClientRect().width > 0).map(b => b.getAttribute('aria-label'))};});
      // The account pages share a side menu (My Hub): real navigation, the current page marked; none elsewhere.
      const rail = async () => pg.evaluate(() => {const s = document.querySelector('.tr-side'), r = s.getBoundingClientRect();
        return {shown: r.width > 0, width: Math.round(r.width), links: [...s.querySelectorAll('nav a')].map(a => a.dataset.side), current: s.querySelector('nav a[aria-current=page]')?.dataset.side || null};});
      const onExplore = await rail();
      if (width > 600) {
        check('L23 at ' + width + '×' + height + ', the top bar has no popup: the phone menu and account buttons are hidden', bar.controls.length === 0, bar);
        await nav(pg, '#/wallet');
        const first = await rail(), visits = [];
        for (const view of [...first.links.slice(1), first.links[0]]) {
          await act(pg, () => pg.click('.tr-side [data-side=' + view + ']'));
          const now = await rail(), hash = await pg.evaluate(() => location.hash);
          visits.push({view, opened: hash === '#/' + view, marked: now.current === view});
        }
        check('P4 the account pages share a side menu of their 8 links; each opens its page and is marked current there; Explore has none', !onExplore.shown && first.shown && first.current === 'wallet'
          && same(first.links, ['wallet', 'listings', 'sales', 'payments', 'purchases', 'claims', 'alerts', 'notices']) && visits.every(v => v.opened && v.marked), {onExplore, first, visits});
        return ['Top bar ' + bar.height + ' px, with no popup', 'side menu: ' + first.links.length + ' links, ' + first.width + ' px, each opens its page'];
      }
      check('L23 at ' + width + '×' + height + ', the top bar is one row (under 60 px) within the window\'s width, with a menu and an account button', bar.height < 60 && bar.right <= width && bar.scrollWidth <= width
        && bar.controls.length === 2 && bar.controls[0] === 'Menu' && bar.controls[1].startsWith('Account: '), bar);
      const panels = [], wrong = [];
      for (const [action, id] of [['menu', 'tr-menu'], ['account', 'tr-account']]) {
        await pg.click('[data-action=' + action + ']');
        const box = await pg.evaluate(id => {const p = document.getElementById(id), r = p.getBoundingClientRect();
          const items = [...p.querySelectorAll('a, button')].map(x => {x.scrollIntoView({block: 'nearest'}); const q = x.getBoundingClientRect(), pr = p.getBoundingClientRect();
            return {label: x.textContent.trim(), reached: q.top >= pr.top - 1 && q.bottom <= pr.bottom + 1 && q.bottom <= innerHeight};});
          return {open: !p.hidden, position: getComputedStyle(p).position, top: r.top, bottom: r.bottom, left: r.left, right: r.right, items, lines: p.innerText.split('\n').filter(Boolean).length};}, id);
        const fits = box.open && box.position === 'fixed' && box.top >= 0 && box.bottom <= height && box.left >= 0 && box.right <= width && box.items.every(x => x.reached);
        if (!fits) wrong.push(action + ': ' + JSON.stringify(box));
        panels.push({action, box});
        await pg.keyboard.press('Escape');
        if (!(await pg.evaluate(id => document.getElementById(id).hidden, id))) wrong.push(action + ': still open after Escape');
      }
      check('L23 at ' + width + '×' + height + ', the menu and account panels open under the top bar, fixed inside the window, every item reachable, and Escape closes them', wrong.length === 0, wrong);
      const labels = panels[0].box.items.map(x => x.label);
      check('L23 at ' + width + '×' + height + ', the menu holds Sell, every section and Refresh, each labelled', same(labels, ['Sell', ...TABS_SHOWN, 'Refresh']), labels);
      await pg.click('[data-action=menu]');
      await act(pg, () => pg.click('#tr-menu [data-menu=sales]'));
      const after = await pg.evaluate(() => [location.hash, document.getElementById('tr-menu').hidden]);
      check('L23 at ' + width + '×' + height + ', a section link in the menu opens its page and closes the menu', after[0] === '#/sales' && after[1] === true, after);
      await nav(pg, '#/wallet');
      const folded = await rail();
      check('L23 at ' + width + '×' + height + ', the account pages\' side menu folds into the menu: hidden on My tickets, its 8 links in the menu', !folded.shown && folded.links.length === 8
        && TABS_SHOWN.slice(1).every(l => labels.includes(l)), folded);
      return ['Top bar ' + bar.height + ' px, one row', 'menu: ' + labels.length + ' items, y ' + Math.round(panels[0].box.top) + '–' + Math.round(panels[0].box.bottom),
        'account: ' + panels[1].box.lines + ' lines, y ' + Math.round(panels[1].box.top) + '–' + Math.round(panels[1].box.bottom)];
    }
    // The event page's section chips and listing pictures. At 390 px the chips are one strip that scrolls sideways
    // inside the window, the chosen chip is marked and in view, and each chip reached with the keyboard comes fully
    // into view; each listing shows its seat view at 100×100. At 1360 px the chips wrap and the seat views are 96×64.
    async function eventStrip(pg, {width, height}) {
      const STRIP = '.tr-chips[aria-label="Sections with tickets"]';
      const look = () => pg.evaluate(sel => {const s = document.querySelector(sel), r = s.getBoundingClientRect(), on = s.querySelector('[aria-pressed=true]'), q = on.getBoundingClientRect();
        const views = [...document.querySelectorAll('.tr-ticket .tr-seatview')].map(v => {const b = v.getBoundingClientRect(); return Math.round(b.width) + '×' + Math.round(b.height);});
        return {rows: new Set([...s.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().top))).size, chips: s.querySelectorAll('button').length, overflows: s.scrollWidth > s.clientWidth,
          position: getComputedStyle(s).position, left: r.left, right: r.right, current: on.dataset.section, marked: on.getAttribute('aria-pressed') === 'true', currentInView: q.left >= r.left - 1 && q.right <= r.right + 1,
          views: [...new Set(views)], pageWidth: document.documentElement.scrollWidth};}, STRIP);
      await nav(pg, '#/show/' + SC + '/2/104');
      const chosen = await look();
      if (width > 600) {
        check('P4 at ' + width + '×' + height + ', the section chips wrap (no sideways scroll) and the listing seat views stay 96×64', chosen.rows > 1 && !chosen.overflows && same(chosen.views, ['96×64']) && chosen.current === '104' && chosen.marked, chosen);
        return ['section chips in ' + chosen.rows + ' rows; seat views ' + chosen.views.join(', ')];
      }
      check('P4 at ' + width + '×' + height + ', each listing shows its seat view at 100×100', same(chosen.views, ['100×100']), chosen.views);
      await nav(pg, '#/show/' + SC + '/2');
      await pg.focus(STRIP + ' button');
      const reached = [];
      for (let i = 0; i < chosen.chips; i++) {
        reached.push(await pg.evaluate(sel => {const s = document.querySelector(sel), a = document.activeElement, r = s.getBoundingClientRect(), q = a.getBoundingClientRect();
          return s.contains(a) && q.left >= r.left - 1 && q.right <= r.right + 1;}, STRIP));
        await pg.keyboard.press('Tab');
      }
      check('L23 at ' + width + '×' + height + ', the section chips are one strip that scrolls sideways inside the window; the chosen chip is marked and in view; each chip reached with the keyboard comes fully into view',
        chosen.rows === 1 && chosen.overflows && chosen.position === 'static' && chosen.left >= 0 && chosen.right <= width && chosen.pageWidth <= width && chosen.current === '104' && chosen.marked && chosen.currentInView
        && reached.length === chosen.chips && reached.every(Boolean), {chosen, reached});
      return ['section strip: ' + chosen.chips + ' chips in 1 row, section 104 marked and in view, ' + reached.filter(Boolean).length + ' reached by keyboard', 'seat views 100×100'];
    }
    const TABS_SHOWN = ['Explore', 'My tickets', 'My listings', 'Sales', 'Payments', 'Purchases', 'Claims', 'Price alerts', 'Notices'];
    let before22;
    await step(pageQ, 'Setup: the separate Agent session lists two Sable Coast pairs, and a buyer takes one (Infra sale.create). Then, at 1360×900, open each in-place disclosure on its page, and each dialog from the last control of its kind on its page, scrolled to the bottom of the window, and cancel it; leave "Find your event" open.', 'Each disclosure opens in the page and can be scrolled fully into view; each dialog appears entirely inside the window and its content fits its width; no page has another fixed panel; cancelling changes nothing, as MCP shows.', async () => {
      const held = (await q.agent.call('turnrow.wallet.list', {show_id: SC, status: ['held']})).tickets.sort((x, y) => x.seat_id.localeCompare(y.seat_id, 'en', {numeric: true}));
      const pairs = [held.slice(0, 2), held.slice(2, 4)].map(ts => ts.map(t => t.ticket_id)), seats = held.slice(0, 2).map(t => t.seat_id);
      for (const [i, ids] of pairs.entries()) check('L22 setup: Sable Coast pair ' + (i + 1) + ' of 2 is listed', ids.length === 2 && (await q.write('turnrow.listings.create', {ticket_ids: ids, price_per_ticket_cents: 10000, split_rule: 'all_together', delivery_method: 'mobile_transfer'})).status === 'committed');
      await q.world.apply({event_id: 'browser-l22-sale', at: '2026-12-03T10:00:00-08:00', operation: 'sale.create',
        payload: {sale_id: 'sale-browser-l22', listing_ref: {seller_account_id: me.account_id, show_id: SC, seats}, quantity: 2, buyer: {label: 'Market buyer 9120', transfer_to: 'buyer9120@market.turnrow.example'}}});
      before22 = await records();
      const bar = await topBar(pageQ, DESKTOP), strip = await eventStrip(pageQ, DESKTOP), opened = await disclosuresFit(pageQ, DESKTOP), seen = await popupsAtBottom(pageQ, DESKTOP);
      check('L22 at 1360×900, cancelling each dialog changes nothing, as MCP shows', await records() === before22);
      return bar.concat(strip, opened, seen).join('; ');
    });
    const phoneQ = await open(q, PHONE);
    await step(phoneQ, 'At 390×844, open the top bar\'s menu and account panels; check the event page\'s section strip (also by keyboard) and listing pictures; then open each disclosure and each dialog the same way, and cancel it; leave "Find your event" open.', 'The top bar is one row; its menu and account panels open inside the window; each disclosure opens in the page and can be scrolled fully into view; each dialog appears entirely inside the window and its content fits its width; no page has another fixed panel; cancelling changes nothing, as MCP shows.', async () => {
      const bar = await topBar(phoneQ, PHONE), strip = await eventStrip(phoneQ, PHONE), opened = await disclosuresFit(phoneQ, PHONE), seen = await popupsAtBottom(phoneQ, PHONE);
      check('L22 at 390×844, cancelling each dialog changes nothing, as MCP shows', await records() === before22);
      return bar.concat(strip, opened, seen).join('; ');
    });
    await phoneQ.context().close();
    // Lesson 24: a fresh load with every read failing (the Host's timeout answer for every /api/call and /api/tools)
    // still shows the navigation, built from static data, with the requested page highlighted: the tabs and the
    // account side menu at 1360 px, the compact top bar and its menu at 390 px.
    for (const [viewport, label] of [[DESKTOP, '1360×900'], [PHONE, '390×844']]) {
      const fresh = await open(q, viewport), phone = viewport === PHONE;
      fresh.expected.push(/status of 400/);
      fresh.expectedRequests.push(x => /^p4-/.test(x.at) && /^\/api\/(call|tools)$/.test(x.url) && x.failure === 'HTTP 400');
      await step(fresh, 'At ' + label + ', load Sales fresh with every read answered with the Host\'s timeout answer' + (phone ? ', then open the menu.' : '.'),
        'The page shows "This page could not load" with Retry, and its navigation still works, with Sales highlighted: ' + (phone ? 'the compact top bar and its menu.' : 'the tabs and the account side menu.'), async () => {
        const fail = r => r.fulfill({status: 400, contentType: 'application/json', body: JSON.stringify({error: TIMED_OUT})});
        await fresh.route('**/api/call', fail); await fresh.route('**/api/tools', fail);
        await fresh.goto(q.accessUrl.split('#')[0] + '#/sales'); await fresh.reload();
        await fresh.waitForSelector('#main .tr-error [data-action=retry]');
        const st = await fresh.evaluate(() => {const v = s => {const n = document.querySelector(s); return !!n && n.getBoundingClientRect().width > 0;};
          return {header: v('.tr-top'), brand: v('.tr-brand'), search: v('.tr-search input'), tabs: [...document.querySelectorAll('.tr-nav [data-tab]')].filter(a => a.getBoundingClientRect().width > 0).length,
            tab: document.querySelector('.tr-nav [aria-current=page]')?.dataset.tab || null, side: v('.tr-side'), sideCurrent: document.querySelector('.tr-side [aria-current=page]')?.dataset.side || null,
            menuButton: v('[data-action=menu]'), accountButton: v('[data-action=account]'), error: document.querySelector('#main .tr-error')?.innerText.replace(/\s+/g, ' ').trim(), retry: v('#main [data-action=retry]')};});
        let menu = null;
        if (phone) {await fresh.click('[data-action=menu]'); menu = await fresh.evaluate(() => ({items: document.querySelectorAll('#tr-menu a, #tr-menu button').length, current: document.querySelector('#tr-menu [aria-current=page]')?.dataset.menu || null}));}
        const sales = (await q.agent.call('turnrow.sales.list', {})).sales.length;
        check('L24 at ' + label + ', a fresh load with every read failing shows "This page could not load" with Retry, and the navigation with Sales highlighted',
          /^This page could not load/.test(st.error || '') && st.retry && st.header && st.brand && st.search
          && (phone ? st.menuButton && st.accountButton && menu.items === 11 && menu.current === 'sales' : st.tabs === 9 && st.tab === 'sales' && st.side && st.sideCurrent === 'sales'), {st, menu});
        await fresh.unrouteAll({behavior: 'wait'});
        return 'In the page: "' + st.error + '"; ' + (phone ? 'the top bar, and its menu of ' + menu.items + ' items with Sales marked' : st.tabs + ' tabs and the side menu, Sales marked in both') + '; MCP sales.list holds ' + sales + ' sales';
      });
      await fresh.context().close();
    }
    const unconfirmed = report.sequences.flatMap(x => x.steps.filter(t => !t.mcp_calls).map(t => x.id + '-' + t.n));
    check('Every step is confirmed over MCP by a separate Agent session (proposal line 141)', unconfirmed.length === 0, unconfirmed);
    const scanned = report.visible_scan, hits = kind => scanned.hits.filter(x => kind.includes(x.kind));
    check('Every page state (' + scanned.states + ' scanned, ' + scanned.times_seen + ' <time> elements) shows times only in the account zone: no UTC, GMT, IST, Z-suffixed or raw ISO time, PST or PDT on every time',
      scanned.states >= 60 && scanned.times_seen > 0 && hits(['utc-or-raw-time', 'time-without-zone', 'time-format']).length === 0);
    check('No page state shows a Turnrow record ID (' + scanned.ids_watched + ' seed IDs, all matching the watched pattern), a seat code or a section code in text, labels, placeholders, tooltips, options or inputs',
      scanned.ids_matching_pattern === scanned.ids_watched && hits(['id', 'seat-or-section-code', 'id-in-input-value']).length === 0);
    check('No page state shows "null", "undefined", "NaN" or "[object Object]" where a value belongs', hits(['empty-value']).length === 0, hits(['empty-value']));
    // Lesson 15: a 400 is expected only if its body is Core's lock answer or the Host's timeout answer, the page sent
    // the same call again, and that call then succeeded. Each such failure is listed in expected_failures with its count.
    const BUSY_BODY = /^App is locked; retry later\. No write was committed\.$|^MCP request timed out/;
    const handled = transients.filter(t => t.x && BUSY_BODY.test(t.x.body || '') && t.recovered);
    for (const t of handled) {
      t.x.expected = true; t.x.handled = 'the page sent the same call again, and it succeeded at ' + t.recovered;
      const c = report.console.find(y => !y.expected && y.run === t.x.run && y.at === t.x.at && /status of 400/.test(y.text));
      if (c) {c.expected = true; c.handled = t.x.handled;}
    }
    const unexpected = report.console.filter(x => !x.expected);
    check('No unexpected console errors, CSP warnings or page errors', unexpected.length === 0, unexpected);
    const failed = report.requests.filter(x => !x.expected);
    check('No failed request or HTTP error on any route, apart from those provoked on purpose (the lost response, two refused calls, a read answered with the lock answer once, one answered with the timeout answer three times, and background checks answered with the lock answer) and lock or timeout answers the page retried with success',
      failed.length === 0 && ['w2-4', 's4-5', 'p4-19'].every(at => report.requests.filter(x => x.at === at).length === 1)
      && report.requests.filter(x => x.at === 'p4-21').length === 1 && report.requests.filter(x => x.at === 'p4-22').length === 3
      && report.requests.filter(x => x.at === 'p4-24').length >= 3 && report.requests.filter(x => x.at === 'p4-25').length >= 3, report.requests);
    // GUI standard 8.3: every failure provoked on purpose, with the message the page showed (the step's observation),
    // how the page recovers, and the business test that covers the same rule.
    const EXPECTED_FAILURES = [
      ['w6-1', 'already_true', 'Nothing is saved; the dialog shows the listing that already fits.', 'T13 controls'],
      ['w2-4', 'connection_lost', 'Click "Save changes" again: the same request ID is resent and applied once (W2 step 5).', 'T15 (a repeated request_id has no second effect)'],
      ['w2-6', 'stale_version', 'Nothing is delisted; the page reloads the current state by itself.', 'T15 (a stale version is stale_version)'],
      ['e1-2', 'above_price_cap', 'Change the price to the cap and list again (E1 step 3).', 'T02 controls'],
      ['e2-6', 'price_above_max', 'Set the maximum to the shown total and buy again (E2 step 7).', 'T08-T09 controls'],
      ['e2-8', 'too_early', 'Nothing is filed; the claim can be sent after the delivery deadline (W5).', 'T11 controls'],
      ['w3-3', 'recipient_mismatch', 'Type the buyer\'s address and transfer again (W3 step 4).', 'T06-T07 controls'],
      ['o1-2', 'no_payout_method', 'Nothing is listed; the form says to add a payout method.', 'T02 controls'],
      ['s4-5', 'HTTP 403', 'Nothing is saved; a read-only run shows no write controls.', 'none: the Web Host enforces the run\'s policy (the scenario profile allows the 15 read tools)'],
      ['r1-1', 'no listings for the quantity', 'Choose another quantity or set a price alert.', 'Example 2 (listings.search leaves out listings that cannot sell the quantity)'],
      ['r1-2', 'stale_version', 'Nothing is bought; the page reloads by itself and the order summary shows the new total.', 'T15 (a stale version is stale_version)'],
      ['r1-3', 'price_above_max', 'Nothing is bought; set the maximum to the new total or choose another listing.', 'T08-T09 controls'],
      ['r1-4', 'own_listing', 'Nothing is bought; the listing is marked "Your listing".', 'T08-T09 controls'],
      ['r1-5', 'invalid_split', 'Nothing is listed; tick an even number of seats or choose another split.', 'T02 controls'],
      ['r1-6', 'invalid_floor', 'Nothing is listed; lower the floor or choose a fixed price.', 'T03 (the same floor rule, on listings.update)'],
      ['r1-7', 'invalid_deadline', 'Nothing is listed; choose a later end date or none.', 'T03 (a new listing with an expiry in the past)'],
      ['r1-8', 'duplicate_alert', 'Nothing is saved; the existing alert keeps watching.', 'T13 controls'],
      ['r1-9', 'claim_exists', 'Nothing is filed; the open claim stands.', 'T11 controls'],
      ['r1-10', 'claim_window_closed', 'Nothing is filed.', 'T11 controls'],
      ['p4-19', 'HTTP 403', 'The management call is refused; the page\'s own routes still answer.', 'none: the Web Host forwards business tools only (the verifier checks that the Agent is denied Infra operations)'],
      ['p4-21', 'HTTP 400 lock answer', 'The page sent the read again by itself and showed the sales.', 'none: Core\'s lock, answered by the Host'],
      ['p4-22', 'HTTP 400 timeout answer', 'Click "Retry" once the Host answers (P4 step 23).', 'none: the Host\'s 6 s timeout'],
      ['p4-24', 'HTTP 400 lock answer (background checks)', 'The purchases stayed shown; the status line said the check failed until the next good check.', 'none: Core\'s lock, answered by the Host'],
      ['p4-25', 'price_above_max, then HTTP 400 lock answer (background checks)', 'The refusal stayed on the status line through failed and good checks.', 'T08-T09 controls'],
      ['p4-48', 'HTTP 400 timeout answer (every read, on a fresh load at 1360×900)', 'Retry once the Host answers; meanwhile the tabs and the side menu work, with Sales highlighted.', 'none: the Host\'s 6 s timeout'],
      ['p4-49', 'HTTP 400 timeout answer (every read, on a fresh load at 390×844)', 'Retry once the Host answers; meanwhile the top bar and its menu work, with Sales highlighted.', 'none: the Host\'s 6 s timeout'],
      ['p4-17', 'not_found', 'An unknown address shows "Not found" with a link to Explore; a missing record shows its list and says so.', 'none: page addresses are the page\'s own (T01 covers an unknown show ID)']];
    for (const [at, code, recovery, test] of EXPECTED_FAILURES) {
      const [id, n] = at.split('-'), t = report.sequences.find(x => x.id === id)?.steps.find(y => y.n === Number(n));
      check('8.3 the provoked failure at ' + at + ' (' + code + ') is shown on the page', !!t && !!t.observed, at);
      if (t && /^Dialog:/.test(t.observed)) check('8.3 the dialog with the refusal at ' + at + ' is open in its screenshot', t.dialog_open_in_screenshot === true, at);
      report.expected_failures.push({at, code, count: Math.max(1, report.requests.filter(x => x.at === at).length), shown: t.observed, recovery, business_test: test, screenshot: t.screenshot});
    }
    // The lock and timeout answers that met the page's reads under load (not provoked), each retried with success.
    const provoked = new Set(EXPECTED_FAILURES.map(([at]) => at));
    for (const [kind, re] of [['lock', /^App is locked/], ['timeout', /^MCP request timed out/]]) {
      const list = handled.filter(t => !provoked.has(t.x.at) && re.test(t.x.body));
      if (list.length) report.expected_failures.push({at: [...new Set(list.map(t => t.x.at))].join(', '), code: 'HTTP 400 ' + kind + ' answer under load', count: list.length,
        shown: 'Nothing: the page sent the read again by itself', recovery: 'The same call succeeded: ' + list.map(t => t.x.at + ' → ' + t.recovered).join('; '),
        business_test: 'none: Core\'s lock or the Host\'s 6 s timeout', screenshot: null});
    }
    check('Each required workflow has an ordered core interaction (write, visible result, reload, MCP readback)', same([...new Set(report.core_interactions.map(x => x.workflow))].sort(), ['W2', 'W3', 'W4', 'W5', 'W6', 'W7']));
    report.passed = true;
  } catch (e) {
    report.error = e.stack || String(e);
    process.exitCode = 1;
  } finally {
    report.finished_at = new Date().toISOString();
    for (const c of clients) await c.close().catch(() => {});
    await browser.close();
    for (const h of hosts) await h.close().catch(() => {});
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log((report.passed ? 'PASS' : 'FAIL') + ': ' + report.checks.length + ' checks, ' + report.sequences.reduce((n, s) => n + s.steps.length, 0) + ' steps in ' + report.sequences.length + ' sequences, '
      + report.mcp_confirmations + ' MCP confirmations. Report: ' + path.join(out, 'report.json'));
    if (report.error) console.error(report.error);
    if (report.visible_scan.hits.length) console.error('Scan hits: ' + JSON.stringify(report.visible_scan.hits.slice(0, 12), null, 1));
  }
})();
