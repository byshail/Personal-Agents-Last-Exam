'use strict';
// Posters (400 x 600), title stills (640 x 360) and episode stills (320 x 180). A title's scene comes from its row in
// titles.cjs: a setting, a palette, a layout, a type style and the motifs that show its story.
const {rng, rect, circle, ellipse, poly, path, line, group, place, linear, radial, svg, fit, text, mix, shade, tag} = require('./svg.cjs');
const {M} = require('./motifs.cjs');
const {P, SETTINGS, skyDefs} = require('./settings.cjs');

// 'setting palette layout type | motif@x,y,s[,f] ...' -> an object.
function parse(row) {
  const [head, items = ''] = row.split('|');
  const [setting, palette, layout, type] = head.trim().split(/\s+/);
  const motifs = items.trim().split(/\s+/).filter(Boolean).map(m => {
    const [name, at = '0,0,1'] = m.split('@'), [x, y, s, f] = at.split(',');
    if (!M[name]) throw Error('Unknown motif ' + name);
    return {name, x: Number(x), y: Number(y), s: Number(s), flip: f === 'f'};
  });
  if (!SETTINGS[setting]) throw Error('Unknown setting ' + setting);
  if (!P[palette]) throw Error('Unknown palette ' + palette);
  return {setting, palette, layout, type, motifs};
}

function drawMotifs(motifs, c, W, horizon, H, k = 1, dx = 0) {
  return motifs.map(m => place(M[m.name](c), W / 2 + (m.x + dx) * W / 2, horizon + m.y * H, m.s * k * W / 400, m.flip)).join('');
}
// A scene (setting + motifs) for a frame of W x H.
function scene(spec, W, H, id, {k = 1, palette, dx = 0, extra = ''} = {}) {
  const c = P[palette || spec.palette];
  const s = SETTINGS[spec.setting](W, H, c, id);
  return {c, defs: skyDefs(id, c) + (s.defs || ''), body: s.body + extra + drawMotifs(spec.motifs, c, W, s.horizon, H, k, dx)};
}

// ---------- posters ----------
const W = 400, H = 600;
function billing(info, color, y, style = 'sans') {
  const top = info.cast.slice(0, 2).map(x => x.toUpperCase()).join('   ');
  return (top ? text(top, W / 2, y, {size: 11, style, fill: color, spacing: 2}) : '') +
    (info.director ? text((info.kind === 'series' ? 'CREATED BY ' : 'DIRECTED BY ') + info.director.toUpperCase(), W / 2, y + 16, {size: 9, style, fill: color, spacing: 1.5, opacity: 0.85}) : '');
}
// A title wrapped to fit; y is its top, or its foot when bottom is set.
function titleBlock(name, x, y, width, style, fill, {max = 60, lines = 3, anchor = 'middle', caps = false, spacing, italic, weight, bottom = false} = {}) {
  const t = caps ? name.toUpperCase() : name, f = fit(t, width, style, {max, maxLines: lines, caps: caps || style === 'heavy'});
  const height = f.lines.length * f.size * 1.05, top = bottom ? y - height : y;
  return {height, top, svg: f.lines.map((l, i) => text(l, x, top + f.size * (i + 0.85) * 1.05, {size: f.size, style, fill, anchor, spacing, italic, weight})).join('')};
}
const grain = id => tag('filter', {id: id + 'g', x: 0, y: 0, width: 1, height: 1}, tag('feTurbulence', {type: 'fractalNoise', baseFrequency: 0.8, numOctaves: 2, seed: 7}) + tag('feColorMatrix', {values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.09 0'}));

const LAYOUTS = {
  // Full-bleed scene, title at the foot over a dark fade.
  scene(spec, info, id) {
    const sc = scene(spec, W, H, id);
    const fade = linear(id + 'f', [[0, '#000', 0], [1, '#000', 0.78]]);
    const t = titleBlock(info.name, W / 2, 540, 350, spec.type, sc.c.paper, {max: 50, caps: spec.type !== 'script', bottom: true});
    return {defs: sc.defs + fade, body: sc.body + rect(0, 360, W, 240, 'url(#' + id + 'f)') + t.svg + billing(info, sc.c.light, 560)};
  },
  // Big sky, title at the top.
  sky(spec, info, id) {
    const sc = scene(spec, W, H, id);
    const fade = linear(id + 'f', [[0, '#000', 0.45], [1, '#000', 0]]);
    const t = titleBlock(info.name, W / 2, 34, 350, spec.type, sc.c.paper, {max: 56, caps: spec.type === 'heavy' || spec.type === 'condensed'});
    return {defs: sc.defs + fade, body: sc.body + rect(0, 0, W, 200, 'url(#' + id + 'f)') + t.svg + billing(info, sc.c.paper, 572)};
  },
  // One large object on a plain field: the minimalist one-sheet.
  object(spec, info, id) {
    const c = P[spec.palette];
    const t = titleBlock(info.name, W / 2, 40, 340, spec.type, c.ink, {max: 58, caps: true, spacing: 1});
    const ground = rect(0, 430, W, 170, mix(c.sky[1], c.ink, 0.08));
    return {defs: grain(id), body: rect(0, 0, W, H, c.sky[1]) + ground + drawMotifs(spec.motifs, c, W, 430, H) + rect(0, 0, W, H, '#000', {filter: 'url(#' + id + 'g)'}) + t.svg + billing(info, c.ink, 560)};
  },
  // A picture inside a frame on paper: the period look.
  framed(spec, info, id) {
    const c = P[spec.palette], inner = scene(spec, 336, 330, id);
    const t = titleBlock(info.name, W / 2, 438, 340, spec.type, c.ink, {max: 46, caps: true, spacing: 2});
    return {defs: inner.defs + tag('clipPath', {id: id + 'c'}, rect(0, 0, 336, 330, '#000')),
      body: rect(0, 0, W, H, c.paper) + rect(14, 14, W - 28, H - 28, 'none', {stroke: c.ink, 'stroke-width': 2}) + text(info.year + '', W / 2, 54, {size: 12, style: 'serif', fill: c.ink, spacing: 6}) +
        '<g transform="translate(32 80)"><g clip-path="url(#' + id + 'c)">' + inner.body + '</g></g>' + rect(32, 80, 336, 330, 'none', {stroke: c.ink, 'stroke-width': 3}) + t.svg + billing(info, c.ink, 556, 'serif')};
  },
  // The scene inside a sun or moon disc.
  ring(spec, info, id) {
    const c = P[spec.palette], inner = scene(spec, 320, 320, id);
    const t = titleBlock(info.name, W / 2, 420, 340, spec.type, c.paper, {max: 50, caps: true, spacing: 2});
    return {defs: inner.defs + tag('clipPath', {id: id + 'c'}, circle(160, 160, 150, '#000')),
      body: rect(0, 0, W, H, c.ink) + circle(W / 2, 236, 164, c.accent, {opacity: 0.35}) + '<g transform="translate(40 76)"><g clip-path="url(#' + id + 'c)">' + inner.body + '</g></g>' + t.svg + billing(info, c.light, 560)};
  },
  // A head in profile, filled with the story.
  profile(spec, info, id) {
    const c = P[spec.palette], inner = scene(spec, W, 470, id);
    const head = 'M150 470 C150 420 120 400 118 360 C100 350 96 330 106 318 C96 304 100 290 112 282 C104 262 110 244 128 236 C120 170 170 96 250 96 C330 96 372 170 360 250 C352 330 300 360 300 400 C300 430 320 450 340 470Z';
    const t = titleBlock(info.name, W / 2, 552, 350, spec.type, c.ink, {max: 40, caps: true, spacing: 1, lines: 2, bottom: true});
    return {defs: inner.defs + tag('clipPath', {id: id + 'c'}, path(head, '#000')),
      body: rect(0, 0, W, H, c.paper) + '<g clip-path="url(#' + id + 'c)">' + inner.body + '</g>' + path(head, 'none', {stroke: c.ink, 'stroke-width': 2}) + t.svg + billing(info, c.ink, 572)};
  },
  // The title as the picture: big stacked words, the motif small.
  type(spec, info, id) {
    const c = P[spec.palette], words = info.name.toUpperCase().split(/\s+/);
    let y = 40, out = '';
    const k = spec.type === 'heavy' ? 0.84 : spec.type === 'condensed' ? 0.56 : 0.72, rows = words.length;
    for (const w of words) {
      const size = Math.min(rows > 3 ? 84 : 110, Math.floor(340 / Math.max(3, w.length) / k));
      out += text(w, 30, y + size * 0.82, {size, style: spec.type, fill: c.ink, anchor: 'start', weight: 900});
      y += size * 0.92;
    }
    const base = Math.max(y + 40, 400);
    return {defs: '', body: rect(0, 0, W, H, c.sky[1]) + rect(0, base, W, H - base, c.accent) + out + drawMotifs(spec.motifs, c, W, base + 10, H, 0.9) + billing(info, c.paper, 566)};
  },
  // Retro diagonal stripes.
  stripes(spec, info, id) {
    const c = P[spec.palette], cols = [c.accent, c.glow, c.mid, c.light];
    const stripes = cols.map((col, i) => poly([[-40 + i * 36, H], [80 + i * 36, H], [W + 80, 120 + i * 36], [W - 40, 120 + i * 36 - 120]], col, {opacity: 0.9})).join('');
    const t = titleBlock(info.name, W / 2, 36, 350, spec.type, c.ink, {max: 58, caps: true});
    return {defs: '', body: rect(0, 0, W, H, c.paper) + stripes + drawMotifs(spec.motifs, c, W, 470, H) + t.svg + billing(info, c.ink, 566)};
  },
  // One motif repeated, one of them different.
  pattern(spec, info, id) {
    const c = P[spec.palette], m = spec.motifs[0], odd = 7;
    let cells = '';
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
      const i = r * 4 + k, col = i === odd ? {...c, ink: c.accent, light: c.accent, mid: c.accent, paper: c.accent} : c;
      cells += place(M[m.name](col), 60 + k * 93, 150 + r * 104, 0.62, (r + k) % 2 === 1);
    }
    const t = titleBlock(info.name, W / 2, 540, 350, spec.type, c.ink, {max: 42, caps: true, spacing: 1, lines: 2, bottom: true});
    return {defs: '', body: rect(0, 0, W, H, c.sky[1]) + cells + rect(0, Math.min(448, t.top - 16), W, H, c.paper) + t.svg + billing(info, c.ink, 566)};
  },
  // A room with a window: domestic stories.
  window(spec, info, id) {
    const sc = scene({...spec, setting: 'interior', motifs: spec.motifs.map(m => ({...m, s: m.s * 1.3}))}, W, H, id);
    const t = titleBlock(info.name, 30, 30, 240, spec.type, sc.c.ink, {max: 44, anchor: 'start', caps: spec.type !== 'script'});
    return {defs: sc.defs, body: sc.body + t.svg + billing(info, sc.c.paper, 566)};
  },
  // Two halves: two people, two places.
  split(spec, info, id) {
    const a = scene({...spec, motifs: spec.motifs.slice(0, 1)}, W, H, id + 'a'), c = P[spec.palette];
    const right = drawMotifs(spec.motifs.slice(1), c, W, 430, H);
    const t = titleBlock(info.name, W / 2, 250, 340, spec.type, c.paper, {max: 46, caps: true, spacing: 2});
    return {defs: a.defs + tag('clipPath', {id: id + 'c'}, poly([[0, 0], [W * 0.62, 0], [W * 0.38, H], [0, H]], '#000')),
      body: rect(0, 0, W, H, c.accent) + right + '<g clip-path="url(#' + id + 'c)">' + a.body + '</g>' + rect(0, 236, W, t.height + 30, c.ink, {opacity: 0.82}) + t.svg + billing(info, c.ink, 566)};
  },
  // A documentary: a photo-like scene under a white title band.
  doc(spec, info, id) {
    const sc = scene(spec, W, H, id);
    const t = titleBlock(info.name, W / 2, 34, 350, 'sans', '#111111', {max: 44, caps: true, spacing: 2, lines: 2});
    return {defs: sc.defs, body: sc.body + rect(0, 0, W, Math.max(118, t.height + 64), '#f6f4ee') + t.svg + text(info.kind === 'series' ? 'A DOCUMENTARY SERIES' : 'A DOCUMENTARY', W / 2, Math.max(118, t.height + 64) - 14, {size: 10, style: 'sans', fill: '#555', spacing: 3}) +
      rect(0, 540, W, 60, '#000', {opacity: 0.55}) + billing(info, '#f6f4ee', 566)};
  }
};

function poster(spec, info) {
  const id = 'p';
  const layout = LAYOUTS[spec.layout];
  if (!layout) throw Error('Unknown layout ' + spec.layout + ' for ' + info.name);
  const out = layout(spec, info, id);
  return svg(W, H, out.defs, out.body);
}

// ---------- stills ----------
// A title's still is a wide shot of the same world at another time of day, with its people in it.
const LATER = {dawn: 'noon', noon: 'dusk', dusk: 'night', night: 'dawn', storm: 'sea', snow: 'arctic', arctic: 'snow', desert: 'copper', copper: 'desert', meadow: 'autumn', autumn: 'dusk', ocean: 'sea', sea: 'storm',
  teal: 'ocean', neon: 'night', noir: 'steel', sepia: 'autumn', forest: 'moor', moor: 'forest', candy: 'sunny', sunny: 'candy', mint: 'meadow', plum: 'dusk', rust: 'copper', steel: 'storm', rose: 'meadow',
  mars: 'copper', space: 'night', ink: 'sepia', lagoon: 'ocean', hearth: 'dusk'};
const PEOPLE = ['figure', 'figureCoat', 'figureDress', 'couple', 'child', 'crowd'];
function still(spec, key) {
  const r = rng('still', key), w = 640, h = 360;
  const setting = spec.layout === 'window' ? 'interior' : spec.setting === 'plain' ? 'hills' : spec.setting;
  const people = spec.motifs.some(m => PEOPLE.includes(m.name) || /runner|swimmer|climber|diver|dancer|boxer|musician/.test(m.name)) ? [] :
    [{name: r.pick(PEOPLE), x: r.range(-0.7, 0.7), y: 0.02, s: r.range(0.55, 0.8), flip: r() < 0.5}];
  const motifs = spec.motifs.map(m => ({...m, x: Math.max(-0.85, Math.min(0.85, m.x * 1.2 + r.range(-0.15, 0.15))), y: m.y * 0.55, s: m.s * 0.62})).concat(people);
  const sc = scene({...spec, setting, motifs}, w, h, 's', {palette: LATER[spec.palette] || spec.palette});
  const vignette = radial('sv', [[0.6, '#000', 0], [1, '#000', 0.45]], {r: 0.75});
  return svg(w, h, sc.defs + vignette, sc.body + rect(0, 0, w, h, 'url(#sv)'));
}

// Episode stills: the series' world, with the episode's own subject in front. A shot is a framing, a time of day and
// a lead subject; build-art.cjs gives every episode of a season a different shot.
const TIMES = ['dawn', 'noon', 'dusk', 'night', 'storm', 'sea', 'autumn', 'snow'];
const FRAMES = ['close', 'wide', 'two', 'interior', 'night'];
const PEOPLE_MOTIFS = new Set(['figure', 'figureCoat', 'figureDress', 'child', 'runner', 'swimmer', 'climber', 'diver', 'dancer', 'boxer', 'couple', 'crowd', 'musician']);
function episodeStill(spec, ep, shot) {
  const r = rng('episode', ep.episode_id), w = 320, h = 180, flip = r() < 0.5;
  const setting = shot.frame === 'interior' || spec.setting === 'plain' && shot.frame !== 'wide' ? 'interior' : spec.setting === 'plain' ? r.pick(['street', 'city']) : spec.setting;
  const palette = shot.frame === 'night' ? 'night' : shot.palette;
  const side = flip ? -1 : 1, person = r.pick(['figure', 'figureCoat', 'figureDress', 'child']);
  const back = spec.motifs.find(m => !PEOPLE_MOTIFS.has(m.name) && m.name !== shot.lead);
  const jx = r.range(-0.1, 0.1), js = r.range(0.92, 1.08);  // each episode's own camera position
  const lead = (s, x, y = 0.04) => ({name: shot.lead, x: x + jx, y, s: s * js, flip});
  const parts = {
    close: [lead(1.55, 0.3 * side, 0.1), {name: person, x: -0.62 * side, y: 0.06, s: 0.75, flip: !flip}],
    wide: [...(back ? [{...back, x: -0.5 * side, y: back.y * 0.3, s: Math.min(back.s * 0.45, 1)}] : []), lead(0.85, 0.35 * side), {name: person, x: 0.05, y: 0.08, s: 0.55, flip}, {name: 'figure', x: 0.15, y: 0.08, s: 0.5, flip: !flip}],
    two: [...r.pick([[['couple', 0]], [['figureCoat', -0.08], ['figureDress', 0.08]], [['figure', -0.08], ['child', 0.06]], [['crowd', 0]]]).map(([name, dx]) => ({name, x: -0.35 * side + dx, y: 0.08, s: name === 'crowd' ? 0.6 : 0.95, flip})), lead(1.05, 0.45 * side, 0.06)],
    interior: [lead(1.2, -0.35 * side, 0.02), {name: person, x: 0.45 * side, y: 0.02, s: 0.95, flip: !flip}],
    night: [{name: 'stars', x: 0, y: -0.05, s: 3.2}, lead(1.25, 0.2 * side, 0.06), {name: person, x: -0.55 * side, y: 0.06, s: 0.7, flip}]
  }[shot.frame];
  const sc = scene({...spec, setting, motifs: parts}, w, h, 'e', {palette});
  return svg(w, h, sc.defs, sc.body + rect(0, 0, w, h, 'none', {stroke: '#000', 'stroke-opacity': 0.25, 'stroke-width': 2}));
}

module.exports = {parse, poster, still, episodeStill, LAYOUTS, TIMES, FRAMES, PEOPLE_MOTIFS};
