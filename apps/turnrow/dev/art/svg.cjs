'use strict';
// Small helpers for the artwork generator: a seeded random source, fixed-precision numbers and SVG element builders.
// Every number goes through num(), so the files are byte-identical on any Node version.

// FNV-1a of a string, then mulberry32: the same key always draws the same sequence.
function hash(text) {let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h;}
function rng(key) {
  let a = hash(key) >>> 0;
  const next = () => {a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;};
  return Object.assign(next, {
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: list => list[Math.floor(next() * list.length)],
  });
}
// One decimal at most, no trailing zeros, no "-0".
const num = x => {const r = Math.round(x * 10) / 10; return Object.is(r, -0) ? '0' : String(r);};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// An element: tag(name, {attr: value}, ...children). Numbers are formatted with num(); null and false attributes drop.
function tag(name, attrs = {}, ...children) {
  const a = Object.entries(attrs).filter(([, v]) => v !== null && v !== undefined && v !== false)
    .map(([k, v]) => ' ' + k + '="' + (typeof v === 'number' ? num(v) : esc(v)) + '"').join('');
  const body = children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false && c !== '').join('');
  return body ? '<' + name + a + '>' + body + '</' + name + '>' : '<' + name + a + '/>';
}
const pts = list => list.map(([x, y]) => num(x) + ',' + num(y)).join(' ');
const poly = (list, attrs = {}) => tag('polygon', {points: pts(list), ...attrs});
const line = (list, attrs = {}) => tag('polyline', {points: pts(list), fill: 'none', ...attrs});
const rect = (x, y, width, height, attrs = {}) => tag('rect', {x, y, width, height, ...attrs});
const circle = (cx, cy, r, attrs = {}) => tag('circle', {cx, cy, r, ...attrs});
const ellipse = (cx, cy, rx, ry, attrs = {}) => tag('ellipse', {cx, cy, rx, ry, ...attrs});
const path = (d, attrs = {}) => tag('path', {d, ...attrs});
const group = (attrs, ...children) => tag('g', attrs, ...children);
// A path from commands with numbers: d('M', x, y, 'Q', cx, cy, x, y, 'Z').
const d = (...parts) => parts.map(p => typeof p === 'number' ? num(p) : p).join(' ');
// Gradients: linear(id, [[offset, colour, opacity?], ...], {x1, y1, x2, y2}); radial(id, stops, {cx, cy, r}).
const stops = list => list.map(([o, c, op]) => tag('stop', {offset: o, 'stop-color': c, 'stop-opacity': op === undefined ? null : op}));
const linear = (id, list, {x1 = 0, y1 = 0, x2 = 0, y2 = 1} = {}) => tag('linearGradient', {id, x1, y1, x2, y2}, stops(list));
const radial = (id, list, {cx = 0.5, cy = 0.5, r = 0.5} = {}) => tag('radialGradient', {id, cx, cy, r}, stops(list));
// The document: a fixed viewBox, a <title> for the alt text and the defs, then the drawing.
function svg(width, height, title, defs, ...body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img">'
    + tag('title', {}, esc(title)) + (defs.length ? tag('defs', {}, defs) : '') + body.flat(Infinity).filter(Boolean).join('') + '</svg>\n';
}
// Colour helpers: mix two #rrggbb colours, and lighten or darken one.
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => {const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t));};
const shade = (c, t) => t >= 0 ? mix(c, '#ffffff', t) : mix(c, '#000000', -t);

module.exports = {hash, rng, num, esc, tag, pts, poly, line, rect, circle, ellipse, path, group, d, linear, radial, svg, mix, shade};
