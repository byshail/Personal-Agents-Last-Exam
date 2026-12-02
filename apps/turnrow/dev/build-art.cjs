'use strict';
// Maintainer script (not run by the verifier; tests/business.test.cjs runs it with --check). Writes the web page's
// pictures, original artwork made for Turnrow, as SVG files under gui/public/img/ (served by the Web Host from the
// page's public folder, gui/public, as /img/...):
// - events/<show>.svg: one picture per show, as a StubHub event card shows the performer or the teams (dev/art/events.cjs);
// - seats/<venue>/<section>-<band>.svg: the view from the front, middle and back rows of every section (dev/art/seats.cjs);
// - venues/<venue>.svg: each venue from outside (dev/art/venues.cjs).
// Every show and venue of the package's seeds (the evaluation dataset, Owen's task data and the fixtures) has its
// pictures. The drawing is deterministic (seeded by the record; no host clock or randomness), so it rebuilds
// byte-identically. The files are not catalogued one by one (the runtime profile allows 64 assets, 1 MiB in all, and
// no SVG); contribution/assets.catalog.json carries a turnrow.gui-artwork extension naming the generator, the folder,
// the file count and bytes instead, which this script writes. --check compares the files and that extension with a
// fresh build and changes nothing.
// Usage, from the package directory: node dev/build-art.cjs [--check] [--out DIR]
const fs = require('node:fs'), path = require('node:path');
const {seatView, BANDS} = require('./art/seats.cjs');
const {eventArt} = require('./art/events.cjs');
const {venueArt} = require('./art/venues.cjs');

const pkg = path.resolve(__dirname, '..');
const args = process.argv.slice(2), check = args.includes('--check'), outAt = args.indexOf('--out');
const out = outAt >= 0 ? path.resolve(args[outAt + 1]) : path.join(pkg, 'gui/public/img');
const SEEDS = ['data/evaluation/seed.json', 'examples/task-data/seed.json', ...fs.readdirSync(path.join(pkg, 'fixtures')).map(f => 'fixtures/' + f)];

function build() {
  const shows = new Map(), venues = new Map();
  for (const file of SEEDS) {
    const seed = JSON.parse(fs.readFileSync(path.join(pkg, file), 'utf8'));
    for (const v of seed.venues || []) if (!venues.has(v.venue_id)) venues.set(v.venue_id, v);
    for (const s of seed.shows || []) if (!shows.has(s.show_id)) shows.set(s.show_id, s);
  }
  const files = new Map();
  const allShows = [...shows.values()].sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.show_id.localeCompare(b.show_id));
  for (const s of allShows) files.set('events/' + s.show_id + '.svg', eventArt(s, venues.get(s.venue_id), allShows).svg);
  for (const v of [...venues.values()].sort((a, b) => a.venue_id.localeCompare(b.venue_id))) {
    files.set('venues/' + v.venue_id + '.svg', venueArt(v).svg);
    for (const s of v.sections) for (const band of BANDS) files.set('seats/' + v.venue_id + '/' + s.section_id + '-' + band + '.svg', seatView(v, s.section_id, band).svg);
  }
  return files;
}

const files = build();
// The catalog's note on the pictures (only for the package's own folder).
const catalogFile = path.join(pkg, 'contribution/assets.catalog.json');
function catalogWith(text) {
  const catalog = JSON.parse(text), bytes = [...files.values()].reduce((n, t) => n + Buffer.byteLength(t), 0);
  const note = {namespace: 'turnrow.gui-artwork', version: '1', required: false, data: {
    description: 'Pictures of the web page: one per show, the view from the front, middle and back rows of each section, and each venue. Original artwork made for Turnrow by its contributor, under the App licence; not photographs.',
    generator: 'dev/build-art.cjs', folder: 'gui/public/img', media_type: 'image/svg+xml', files: files.size, bytes,
    served_by: 'runtime/web/server.cjs from the page public folder gui/public, as /img/... (contribution/gui.json pale.web public)',
    not_listed_as_assets: 'The local runtime profile allows 64 assets of 1 MiB in all and no SVG media type, and catalog assets belong to the run state bundle, not the page.'}};
  catalog.extensions = [...catalog.extensions.filter(e => e.namespace !== note.namespace), note];
  return JSON.stringify(catalog, null, 2) + '\n';
}
// The SVG files under a folder, as relative paths with forward slashes (a plain walk: Node 18 before 18.17 has no
// recursive readdir).
const existing = (dir, rel = '') => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory()
  ? existing(path.join(dir, e.name), rel + e.name + '/') : e.name.endsWith('.svg') ? [rel + e.name] : []);
if (check) {
  const have = new Set(existing(out)), problems = [];
  for (const [name, text] of files) if (!have.has(name)) problems.push('missing ' + name); else if (fs.readFileSync(path.join(out, name), 'utf8') !== text) problems.push('differs ' + name);
  for (const name of have) if (!files.has(name)) problems.push('extra ' + name);
  const catalog = fs.readFileSync(catalogFile, 'utf8');
  if (outAt < 0 && catalogWith(catalog) !== catalog) problems.push('contribution/assets.catalog.json: the turnrow.gui-artwork extension is out of date');
  if (problems.length) {console.error(problems.slice(0, 20).join('\n') + (problems.length > 20 ? '\n…' : '')); process.exitCode = 1;}
  else console.log('gui/public/img matches a fresh build: ' + files.size + ' files');
} else {
  for (const name of existing(out)) if (!files.has(name)) fs.rmSync(path.join(out, name));
  let bytes = 0;
  for (const [name, text] of files) {fs.mkdirSync(path.dirname(path.join(out, name)), {recursive: true}); fs.writeFileSync(path.join(out, name), text); bytes += Buffer.byteLength(text);}
  if (outAt < 0) fs.writeFileSync(catalogFile, catalogWith(fs.readFileSync(catalogFile, 'utf8')));
  console.log('wrote ' + files.size + ' pictures, ' + bytes + ' bytes, to ' + path.relative(pkg, out).split(path.sep).join('/'));
}
