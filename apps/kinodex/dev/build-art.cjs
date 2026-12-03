#!/usr/bin/env node
'use strict';
// Writes Kinodex's pictures into gui/public/img/: a poster and a still for every title, a still for every episode
// (including the episodes the example events add), a headshot for every person, an avatar for every review author
// and household member, and the six service marks, plus img/index.json, which lists them so the page only asks for
// pictures that exist. All artwork is original, drawn by these scripts for Kinodex; nothing is downloaded or copied.
// Output is byte-identical on every run (fixed seed). `--check` compares instead of writing and exits 1 on a change.
//   node apps/kinodex/dev/build-art.cjs [--check]
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const {rng} = require('./art/svg.cjs');
const {parse, poster, still, episodeStill, TIMES, FRAMES, PEOPLE_MOTIFS} = require('./art/posters.cjs');
const {portrait, avatar, serviceMark} = require('./art/faces.cjs');
const TABLE = require('./art/titles.cjs');

const pkg = path.join(__dirname, '..'), out = path.join(pkg, 'gui/public/img');
const read = f => JSON.parse(fs.readFileSync(path.join(pkg, f), 'utf8'));
const seeds = ['data/evaluation/seed.json', 'examples/task-data/seed.json', 'fixtures/minimal.json'].map(read);
const bindings = ['data/evaluation/binding.json', 'examples/task-data/binding.json', 'fixtures/binding.json'].map(read);
const events = fs.readdirSync(path.join(pkg, 'examples/events')).sort().map(f => read('examples/events/' + f));

// Every record that can be shown, across the delivered dataset, Ines's task data, the fixture and the events.
const titles = new Map(), people = new Map(), episodes = new Map(), authors = new Set(), services = new Set();
for (const s of seeds) {
  for (const t of s.titles) titles.set(t.title_id, t);
  for (const p of s.people) people.set(p.person_id, p.name);
  for (const e of s.episodes) episodes.set(e.episode_id, e);
  for (const r of s.public_reviews) authors.add(r.author);
  for (const v of s.services) services.add(v.service_id);
}
for (const b of bindings) for (const p of b.people) people.set(p.person_id, p.name);
for (const e of events) for (const season of e.payload?.add_seasons || []) for (const ep of season.episodes) episodes.set(ep.episode_id, {...ep, title_id: e.payload.title_id, season_number: season.season_number});
const credits = seeds[0].credits;

// The words in an episode's name that name something we can draw. Only the name: the page always shows it, while a
// synopsis can be hidden as a spoiler, so a still never shows what a hidden synopsis would tell.
const SUBJECTS = [[/lighthouse|keeper/, 'lighthouse'], [/ferry/, 'ferry'], [/fishing boat|trawler|boat|captain/, 'trawler'], [/lifeboat|mayday|crew|rescue/, 'lifeboat'], [/fog|storm|rain|raindrop|flood|weather/, 'rain'],
  [/letter|logbook|register|message|note|anonymous/, 'letters'], [/comet/, 'comet'], [/moon/, 'moon'], [/star|sky|night/, 'stars'], [/observatory|telescope/, 'telescope'], [/shed|house|home|cottage/, 'cottage'],
  [/garden|flower|meadow/, 'wildflowers'], [/picnic|fete|fair|tent|camp/, 'tent'], [/dog/, 'dog'], [/cat\b/, 'cat'], [/bee/, 'bee'], [/pier/, 'pier'], [/holiday|suitcase|leaves|left the country/, 'suitcase'], [/run\b|race|runner/, 'runner'],
  [/polar bear|bear/, 'bear'], [/walrus|seal/, 'seal'], [/narwhal|whale|fish/, 'fish'], [/seabird|bird|gull|cliff/, 'birds'], [/phone|call|caller/, 'telephone'], [/song|sing|voice|choir/, 'microphone'], [/record|radio|request/, 'radio'],
  [/piano/, 'piano'], [/trombone|band|brass/, 'horn'], [/coffee/, 'coffee'], [/cattle|herd|cow|dairy/, 'cow'], [/horse/, 'horse'], [/well\b|poison/, 'well'], [/bullet|sheriff|lawman|robber|badlands/, 'badge'],
  [/train/, 'steamtrain'], [/van\b/, 'van'], [/wedding|chapel|church|bell tower|monastery|vicar|confession/, 'chapel'], [/hospital|ward|ambulance|patient|surgery/, 'hospital'], [/baby|newborn/, 'crib'],
  [/fire|bonfire|flare|burned/, 'flames'], [/suspension|span/, 'suspension'], [/bridge|iron|rivet/, 'bridge'], [/vote|ballot/, 'envelope'], [/sleeper|engine|engineer|vault|seed/, 'colonyship'], [/pump|irrigation/, 'well'],
  [/cellar/, 'crypt'], [/play\b|stage|recital/, 'stage'], [/scarecrow|harvest|field|crop/, 'wheat'], [/snow|winter|cold/, 'snowfall'], [/sponsor|garage|hairpin|qualifying|driver/, 'racecar'], [/mechanic|scrapyard|ladder|repair|fix/, 'tools'],
  [/quarry|mountain|hill/, 'mountain'], [/judge|hearing|inquiry|evidence|trial|court|acquittal|witness|findings/, 'gavel'], [/toad|dragonfly|spectacles|snail|shell/, 'mouse'], [/leaf|raft/, 'sailboat'],
  [/exam|school|college|book|italian|class/, 'books'], [/map|search|missing|trace/, 'map'], [/debt|will\b|estate|heir|money|fund|cheque|sale/, 'will'], [/sun|summer|dawn|light/, 'sun'], [/kite|wind/, 'kite'],
  [/tea\b|diet|lunch|supper|dinner|food|cake|bakery|bread/, 'kettle'], [/market|shop|stall/, 'shopfront'], [/pub|bar\b|toast/, 'pint'], [/hotel|flat|tenant|landlord/, 'flats'], [/key|lock|stash|hid/, 'key'],
  [/clock|time|hour|century/, 'clock'], [/van|car\b|hit-and-run|lorry/, 'car'], [/wine|vine|grape|vineyard/, 'grapes'], [/mouse|mice/, 'mouse'], [/ice|floe|frozen/, 'bear']];
function subjects(ep) {
  const words = ep.name.toLowerCase(), found = [];
  for (const [re, m] of SUBJECTS) if (re.test(words) && !found.includes(m)) found.push(m);
  return found.slice(0, 2);
}

// The billing on a poster: the director (or creator) and the two top-billed cast members.
function billing(t) {
  const own = credits.filter(c => c.title_id === t.title_id), name = id => people.get(id) || '';
  return {name: t.name, year: t.year, kind: t.kind, director: name(own.find(c => c.role === 'director')?.person_id),
    cast: own.filter(c => c.role === 'actor').sort((a, b) => (a.billing_order || 99) - (b.billing_order || 99)).slice(0, 2).map(c => name(c.person_id))};
}
const slug = id => id.replace(/^tt-/, '');
const handleFile = h => h.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

const files = new Map(); // relative path -> content
const index = {posters: [], stills: [], episodes: [], people: [], avatars: [], services: []};
for (const t of [...titles.values()].sort((a, b) => a.title_id.localeCompare(b.title_id))) {
  const row = TABLE[slug(t.title_id)];
  if (!row) throw Error('No artwork row for ' + t.title_id);
  const spec = parse(row);
  files.set('posters/' + t.title_id + '.svg', poster(spec, billing(t)));
  files.set('stills/' + t.title_id + '.svg', still(spec, t.title_id));
  index.posters.push(t.title_id); index.stills.push(t.title_id);
}
// Each episode of a series gets its own shot: no two share framing, time of day and lead subject. The lead is what the
// episode's name names, else the next object of the series' world or of the places it happens in.
const INDOOR = ['telephone', 'coffee', 'books', 'letters', 'clock', 'kettle', 'radio', 'teacup', 'typewriter', 'suitcase', 'lantern', 'painting', 'envelope', 'tapedeck', 'pan', 'cat'];
const OUTDOOR = ['birds', 'tree', 'car', 'cottage', 'umbrella', 'bird', 'van', 'tent', 'kite', 'flower', 'bridge', 'dog', 'lantern', 'pines', 'sun', 'moon'];
const seasons = new Map(), usedBySeries = new Map();
for (const e of episodes.values()) { const k = e.title_id + '|' + e.season_number; if (!seasons.has(k)) seasons.set(k, []); seasons.get(k).push(e); }
for (const [key, eps] of [...seasons.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const spec = parse(TABLE[slug(eps[0].title_id)]);
  if (!usedBySeries.has(eps[0].title_id)) usedBySeries.set(eps[0].title_id, new Set());
  const used = usedBySeries.get(eps[0].title_id);  // shots are never repeated within a series, across its seasons
  // Each season has its own order of framings and its own start in the day, so episode N of one season does not
  // look like episode N of another.
  const sr = rng('series', key), frames = [...FRAMES].sort((x, y) => rng('frame', key, x)() - rng('frame', key, y)());
  const t0 = sr.int(TIMES.length), p0 = sr.int(97);
  const world = spec.motifs.map(m => m.name).filter(n => !PEOPLE_MOTIFS.has(n));
  const indoor = [...new Set([...world.filter(n => INDOOR.includes(n)), ...INDOOR])], outdoor = [...new Set([...world, ...OUTDOOR])];
  eps.sort((a, b) => a.number - b.number).forEach((e, i) => {
    const named = subjects(e);
    for (let k = 0; ; k++) {
      if (k > 400) throw Error('No distinct shot left for ' + e.episode_id);
      const frame = frames[(i + k) % frames.length], pool = frame === 'interior' || spec.setting === 'plain' && frame !== 'wide' ? indoor : outdoor;
      const lead = k < named.length ? named[k] : pool[(p0 + i * 7 + k) % pool.length];
      const shot = {lead, frame, palette: TIMES[(t0 + i * 3 + Math.floor(k / FRAMES.length)) % TIMES.length]};
      const sig = shot.lead + '|' + shot.frame + '|' + (shot.frame === 'night' ? 'night' : shot.palette), lead2 = shot.lead + '|' + shot.frame;
      if (used.has(sig) || used.has(lead2)) continue;
      used.add(sig); used.add(lead2);
      files.set('episodes/' + e.episode_id + '.svg', episodeStill(spec, e, shot));
      break;
    }
    index.episodes.push(e.episode_id);
  });
}
index.episodes.sort();
for (const [id, name] of [...people.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  files.set('people/' + id + '.svg', portrait(id, name));
  index.people.push(id);
}
// Every author has an avatar of their own: a draw that repeats an earlier author's is drawn again with a salt.
const drawn = new Set();
for (const h of [...authors].sort()) {
  let a = avatar(h);
  for (let salt = 1; drawn.has(a); salt++) a = avatar(h, salt);
  drawn.add(a); files.set('avatars/' + handleFile(h) + '.svg', a); index.avatars.push(h);
}
for (const id of [...services].sort()) { const mark = serviceMark(id); if (mark) { files.set('services/' + id + '.svg', mark); index.services.push(id); } }
for (const id of Object.keys(TABLE)) if (!titles.has('tt-' + id)) throw Error('Artwork row without a title: ' + id);
files.set('index.json', JSON.stringify(index) + '\n');

// Write or check.
const check = process.argv.includes('--check');
const existing = new Set();
(function walk(dir) { if (!fs.existsSync(dir)) return; for (const e of fs.readdirSync(dir, {withFileTypes: true})) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else existing.add(path.relative(out, p).split(path.sep).join('/')); } })(out);
let changed = 0, bytes = 0;
const hash = crypto.createHash('sha256');
for (const [rel, content] of [...files.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const file = path.join(out, rel), buf = Buffer.from(content);
  bytes += buf.length; hash.update(rel + '\0'); hash.update(buf);
  existing.delete(rel);
  if (fs.existsSync(file) && fs.readFileSync(file).equals(buf)) continue;
  changed++;
  if (!check) { fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, buf); }
}
for (const rel of existing) { changed++; if (!check) fs.rmSync(path.join(out, rel)); }
const summary = {files: files.size, bytes, sha256: hash.digest('hex'), posters: index.posters.length, stills: index.stills.length, episodes: index.episodes.length, people: index.people.length, avatars: index.avatars.length, services: index.services.length};
// The asset catalog names the pictures without an entry per file (see the README's Limitations).
const catalogFile = path.join(pkg, 'contribution/assets.catalog.json'), catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
catalog.extensions = [...catalog.extensions.filter(e => e.namespace !== 'kinodex.artwork'), {namespace: 'kinodex.artwork', version: '1', required: false, data: {
  folder: 'gui/public/img', generator: 'dev/build-art.cjs', index: 'gui/public/img/index.json', format: 'image/svg+xml',
  provenance: 'Original artwork drawn by the contributor for Kinodex by the generator, under the App licence (MIT). Nothing is downloaded or copied.', ...summary}}];
const catalogText = JSON.stringify(catalog, null, 2) + '\n';
if (fs.readFileSync(catalogFile, 'utf8') !== catalogText) { changed++; if (!check) fs.writeFileSync(catalogFile, catalogText); }
console.log(JSON.stringify({...summary, changed, mode: check ? 'check' : 'write'}));
if (check && changed) process.exitCode = 1;
module.exports = {summary};
