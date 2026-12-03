#!/usr/bin/env node
'use strict';
// Writes Tidepool's pictures: a cover for every album and show, a portrait for every artist and family member, and
// the two fixed covers Spotify also uses (saved tracks, an empty playlist). Each picture is drawn by hand for its record
// from the record's title and subject; nothing is downloaded or copied. Output: gui/public/img/<kind>/<id>.svg and
// gui/public/img/index.json, which the page reads to know which records have a picture. The few textures (stars, rain,
// lit windows) come from a fixed seed, so a re-run writes the same bytes.
// Usage, from the repository root: node apps/tidepool/dev/build-art.cjs [--check]
const fs = require('node:fs'), nodePath = require('node:path');
const out = nodePath.resolve(__dirname, '../gui/public/img');

// ---------- drawing helpers ----------
const n = v => String(Math.round(v * 10) / 10);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const attrs = o => Object.entries(o).filter(([, v]) => v != null && v !== false).map(([k, v]) => ' ' + k + '="' + (typeof v === 'number' ? n(v) : esc(v)) + '"').join('');
const rect = (x, y, w, h, fill, o = {}) => '<rect' + attrs({x, y, width: w, height: h, fill, ...o}) + '/>';
const circle = (cx, cy, r, fill, o = {}) => '<circle' + attrs({cx, cy, r, fill, ...o}) + '/>';
const ellipse = (cx, cy, rx, ry, fill, o = {}) => '<ellipse' + attrs({cx, cy, rx, ry, fill, ...o}) + '/>';
const path = (d, fill, o = {}) => '<path' + attrs({d, fill, ...o}) + '/>';
const line = (x1, y1, x2, y2, stroke, w = 1, o = {}) => '<line' + attrs({x1, y1, x2, y2, stroke, 'stroke-width': w, ...o}) + '/>';
const poly = (pts, fill, o = {}) => '<polygon' + attrs({points: pts.map(p => n(p[0]) + ',' + n(p[1])).join(' '), fill, ...o}) + '/>';
const g = (body, o = {}) => '<g' + attrs(o) + '>' + body + '</g>';
const SANS = 'Helvetica Neue, Arial, sans-serif', SERIF = 'Georgia, Times New Roman, serif', MONO = 'Courier New, monospace';
function text(x, y, s, {size = 20, weight = 400, family = SANS, fill = '#fff', anchor = 'start', ls, italic, o = {}} = {}) {
  return '<text' + attrs({x, y, 'font-family': family, 'font-size': size, 'font-weight': weight, fill, 'text-anchor': anchor,
    'letter-spacing': ls, 'font-style': italic ? 'italic' : null, ...o}) + '>' + esc(s) + '</text>';
}
const lin = (id, stops, x2 = 0, y2 = 1) => '<linearGradient' + attrs({id, x1: 0, y1: 0, x2, y2}) + '>' + stops.map(([o, c]) => '<stop' + attrs({offset: o, 'stop-color': c}) + '/>').join('') + '</linearGradient>';
const rad = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) => '<radialGradient' + attrs({id, cx, cy, r}) + '>' + stops.map(([o, c, a]) => '<stop' + attrs({offset: o, 'stop-color': c, 'stop-opacity': a}) + '/>').join('') + '</radialGradient>';
function rng(seed) {
  let t = seed >>> 0;
  return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, t | 1); r ^= r + Math.imul(r ^ r >>> 7, r | 61); return ((r ^ r >>> 14) >>> 0) / 4294967296; };
}
const SEED = 20261202;
function doc(size, title, defs, body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" role="img">'
    + '<title>' + esc(title) + '</title>' + (defs ? '<defs>' + defs + '</defs>' : '') + body + '</svg>\n';
}
const stars = (r, count, w, h, fill = '#fff') => Array.from({length: count}, () => circle(r() * w, r() * h, 0.4 + r() * 1.1, fill, {opacity: n(0.35 + r() * 0.6)})).join('');

// ---------- people and figures ----------
// A head-and-shoulders portrait: skin, hair style, clothing, and small details (glasses, earrings, beard, cap, headphones).
function bust(cx, cy, s, p) {
  const out = [];
  const skin = p.skin, hair = p.hair, shirt = p.shirt;
  // shoulders and neck
  out.push(path('M' + n(cx - 46 * s) + ' ' + n(cy + 78 * s) + ' Q' + n(cx - 44 * s) + ' ' + n(cy + 34 * s) + ' ' + n(cx) + ' ' + n(cy + 32 * s) + ' Q' + n(cx + 44 * s) + ' ' + n(cy + 34 * s) + ' ' + n(cx + 46 * s) + ' ' + n(cy + 78 * s) + ' Z', shirt));
  if (p.collar) out.push(path('M' + n(cx - 9 * s) + ' ' + n(cy + 33 * s) + ' L' + n(cx) + ' ' + n(cy + 46 * s) + ' L' + n(cx + 9 * s) + ' ' + n(cy + 33 * s) + ' Z', p.collar));
  out.push(rect(cx - 7 * s, cy + 14 * s, 14 * s, 22 * s, skin, {rx: 5 * s}));
  // hair behind the head
  if (p.style === 'long') out.push(path('M' + n(cx - 25 * s) + ' ' + n(cy - 4 * s) + ' Q' + n(cx - 30 * s) + ' ' + n(cy + 40 * s) + ' ' + n(cx - 20 * s) + ' ' + n(cy + 48 * s) + ' L' + n(cx + 20 * s) + ' ' + n(cy + 48 * s) + ' Q' + n(cx + 30 * s) + ' ' + n(cy + 40 * s) + ' ' + n(cx + 25 * s) + ' ' + n(cy - 4 * s) + ' Z', hair));
  if (p.style === 'wavy') out.push(path('M' + n(cx - 26 * s) + ' ' + n(cy - 6 * s) + ' q-8 ' + n(14 * s) + ' 0 ' + n(24 * s) + ' q-6 ' + n(10 * s) + ' ' + n(4 * s) + ' ' + n(20 * s) + ' L' + n(cx + 22 * s) + ' ' + n(cy + 38 * s) + ' q' + n(10 * s) + ' ' + n(-10 * s) + ' ' + n(4 * s) + ' ' + n(-20 * s) + ' q8 ' + n(-10 * s) + ' 0 ' + n(-24 * s) + ' Z', hair));
  if (p.style === 'curly') for (let i = 0; i < 9; i++) { const a = Math.PI * (0.95 + i * 0.14); out.push(circle(cx + Math.cos(a) * 24 * s, cy - 4 * s + Math.sin(a) * 22 * s, 10 * s, hair)); }
  if (p.style === 'headscarf') out.push(path('M' + n(cx - 27 * s) + ' ' + n(cy) + ' Q' + n(cx - 28 * s) + ' ' + n(cy - 34 * s) + ' ' + n(cx) + ' ' + n(cy - 33 * s) + ' Q' + n(cx + 28 * s) + ' ' + n(cy - 34 * s) + ' ' + n(cx + 27 * s) + ' ' + n(cy) + ' Q' + n(cx + 30 * s) + ' ' + n(cy + 34 * s) + ' ' + n(cx + 14 * s) + ' ' + n(cy + 40 * s) + ' L' + n(cx - 14 * s) + ' ' + n(cy + 40 * s) + ' Q' + n(cx - 30 * s) + ' ' + n(cy + 34 * s) + ' ' + n(cx - 27 * s) + ' ' + n(cy) + ' Z', hair));
  // head and ears
  out.push(ellipse(cx - 21 * s, cy + 2 * s, 4 * s, 6 * s, skin), ellipse(cx + 21 * s, cy + 2 * s, 4 * s, 6 * s, skin));
  out.push(ellipse(cx, cy, 21 * s, 25 * s, skin));
  if (p.earrings) out.push(circle(cx - 21 * s, cy + 10 * s, 2.2 * s, p.earrings), circle(cx + 21 * s, cy + 10 * s, 2.2 * s, p.earrings));
  // hair on top
  const top = {
    long: 'M' + n(cx - 22 * s) + ' ' + n(cy - 2 * s) + ' Q' + n(cx - 20 * s) + ' ' + n(cy - 30 * s) + ' ' + n(cx + 2 * s) + ' ' + n(cy - 27 * s) + ' Q' + n(cx + 24 * s) + ' ' + n(cy - 26 * s) + ' ' + n(cx + 22 * s) + ' ' + n(cy - 2 * s) + ' Q' + n(cx + 10 * s) + ' ' + n(cy - 18 * s) + ' ' + n(cx - 4 * s) + ' ' + n(cy - 16 * s) + ' Q' + n(cx - 16 * s) + ' ' + n(cy - 12 * s) + ' ' + n(cx - 22 * s) + ' ' + n(cy - 2 * s) + ' Z',
    wavy: 'M' + n(cx - 23 * s) + ' ' + n(cy) + ' Q' + n(cx - 24 * s) + ' ' + n(cy - 30 * s) + ' ' + n(cx) + ' ' + n(cy - 28 * s) + ' Q' + n(cx + 24 * s) + ' ' + n(cy - 30 * s) + ' ' + n(cx + 23 * s) + ' ' + n(cy) + ' Q' + n(cx + 14 * s) + ' ' + n(cy - 12 * s) + ' ' + n(cx + 6 * s) + ' ' + n(cy - 16 * s) + ' Q' + n(cx - 8 * s) + ' ' + n(cy - 8 * s) + ' ' + n(cx - 23 * s) + ' ' + n(cy) + ' Z',
    short: 'M' + n(cx - 21 * s) + ' ' + n(cy - 6 * s) + ' Q' + n(cx - 22 * s) + ' ' + n(cy - 29 * s) + ' ' + n(cx) + ' ' + n(cy - 28 * s) + ' Q' + n(cx + 22 * s) + ' ' + n(cy - 29 * s) + ' ' + n(cx + 21 * s) + ' ' + n(cy - 6 * s) + ' Q' + n(cx + 16 * s) + ' ' + n(cy - 18 * s) + ' ' + n(cx) + ' ' + n(cy - 18 * s) + ' Q' + n(cx - 16 * s) + ' ' + n(cy - 18 * s) + ' ' + n(cx - 21 * s) + ' ' + n(cy - 6 * s) + ' Z',
    bob: 'M' + n(cx - 25 * s) + ' ' + n(cy + 16 * s) + ' Q' + n(cx - 30 * s) + ' ' + n(cy - 30 * s) + ' ' + n(cx) + ' ' + n(cy - 29 * s) + ' Q' + n(cx + 30 * s) + ' ' + n(cy - 30 * s) + ' ' + n(cx + 25 * s) + ' ' + n(cy + 16 * s) + ' L' + n(cx + 19 * s) + ' ' + n(cy + 16 * s) + ' Q' + n(cx + 20 * s) + ' ' + n(cy - 10 * s) + ' ' + n(cx - 6 * s) + ' ' + n(cy - 14 * s) + ' Q' + n(cx - 18 * s) + ' ' + n(cy - 6 * s) + ' ' + n(cx - 19 * s) + ' ' + n(cy + 16 * s) + ' Z',
    buzz: 'M' + n(cx - 20 * s) + ' ' + n(cy - 8 * s) + ' Q' + n(cx - 19 * s) + ' ' + n(cy - 27 * s) + ' ' + n(cx) + ' ' + n(cy - 26 * s) + ' Q' + n(cx + 19 * s) + ' ' + n(cy - 27 * s) + ' ' + n(cx + 20 * s) + ' ' + n(cy - 8 * s) + ' Q' + n(cx) + ' ' + n(cy - 20 * s) + ' ' + n(cx - 20 * s) + ' ' + n(cy - 8 * s) + ' Z'
  }[p.style];
  if (top) out.push(path(top, hair));
  if (p.style === 'curly') for (let i = 0; i < 6; i++) out.push(circle(cx - 15 * s + i * 6 * s, cy - 22 * s + (i % 2) * 3 * s, 7 * s, hair));
  if (p.style === 'headscarf') out.push(path('M' + n(cx - 20 * s) + ' ' + n(cy - 10 * s) + ' Q' + n(cx) + ' ' + n(cy - 26 * s) + ' ' + n(cx + 20 * s) + ' ' + n(cy - 10 * s) + ' Q' + n(cx) + ' ' + n(cy - 20 * s) + ' ' + n(cx - 20 * s) + ' ' + n(cy - 10 * s) + ' Z', p.scarfEdge || '#0003'));
  if (p.cap) out.push(path('M' + n(cx - 22 * s) + ' ' + n(cy - 8 * s) + ' Q' + n(cx - 22 * s) + ' ' + n(cy - 32 * s) + ' ' + n(cx) + ' ' + n(cy - 32 * s) + ' Q' + n(cx + 22 * s) + ' ' + n(cy - 32 * s) + ' ' + n(cx + 22 * s) + ' ' + n(cy - 8 * s) + ' Z', p.cap),
    path('M' + n(cx - 6 * s) + ' ' + n(cy - 10 * s) + ' Q' + n(cx + 24 * s) + ' ' + n(cy - 16 * s) + ' ' + n(cx + 36 * s) + ' ' + n(cy - 6 * s) + ' L' + n(cx + 20 * s) + ' ' + n(cy - 6 * s) + ' Z', p.cap, {opacity: 0.85}));
  // face
  const eye = p.eye || '#2a1b14';
  out.push(ellipse(cx - 8 * s, cy + 1 * s, 2.3 * s, 2.7 * s, eye), ellipse(cx + 8 * s, cy + 1 * s, 2.3 * s, 2.7 * s, eye));
  out.push(path('M' + n(cx - 12 * s) + ' ' + n(cy - 5 * s) + ' q' + n(4 * s) + ' ' + n(-3 * s) + ' ' + n(8 * s) + ' 0', 'none', {stroke: p.brow || hair, 'stroke-width': n(1.8 * s), 'stroke-linecap': 'round'}),
    path('M' + n(cx + 4 * s) + ' ' + n(cy - 5 * s) + ' q' + n(4 * s) + ' ' + n(-3 * s) + ' ' + n(8 * s) + ' 0', 'none', {stroke: p.brow || hair, 'stroke-width': n(1.8 * s), 'stroke-linecap': 'round'}));
  out.push(path('M' + n(cx) + ' ' + n(cy + 2 * s) + ' q' + n(-2 * s) + ' ' + n(6 * s) + ' ' + n(1 * s) + ' ' + n(7 * s), 'none', {stroke: '#0003', 'stroke-width': n(1.4 * s), 'stroke-linecap': 'round'}));
  if (p.beard) out.push(path('M' + n(cx - 19 * s) + ' ' + n(cy + 4 * s) + ' Q' + n(cx - 18 * s) + ' ' + n(cy + 28 * s) + ' ' + n(cx) + ' ' + n(cy + 28 * s) + ' Q' + n(cx + 18 * s) + ' ' + n(cy + 28 * s) + ' ' + n(cx + 19 * s) + ' ' + n(cy + 4 * s) + ' Q' + n(cx + 12 * s) + ' ' + n(cy + 14 * s) + ' ' + n(cx) + ' ' + n(cy + 12 * s) + ' Q' + n(cx - 12 * s) + ' ' + n(cy + 14 * s) + ' ' + n(cx - 19 * s) + ' ' + n(cy + 4 * s) + ' Z', p.beard));
  if (p.mustache) out.push(path('M' + n(cx - 8 * s) + ' ' + n(cy + 12 * s) + ' Q' + n(cx) + ' ' + n(cy + 7 * s) + ' ' + n(cx + 8 * s) + ' ' + n(cy + 12 * s) + ' Q' + n(cx) + ' ' + n(cy + 10 * s) + ' ' + n(cx - 8 * s) + ' ' + n(cy + 12 * s) + ' Z', p.mustache));
  out.push(path('M' + n(cx - 6 * s) + ' ' + n(cy + 14 * s) + ' Q' + n(cx) + ' ' + n(cy + (p.grin ? 21 : 18) * s) + ' ' + n(cx + 6 * s) + ' ' + n(cy + 14 * s), p.grin ? '#fff' : 'none', {stroke: p.lip || '#7a3b32', 'stroke-width': n(1.6 * s), 'stroke-linecap': 'round'}));
  if (p.cheeks) out.push(circle(cx - 12 * s, cy + 9 * s, 3.5 * s, p.cheeks, {opacity: 0.45}), circle(cx + 12 * s, cy + 9 * s, 3.5 * s, p.cheeks, {opacity: 0.45}));
  if (p.glasses) out.push(g(circle(cx - 8 * s, cy + 1 * s, 6 * s, 'none') + circle(cx + 8 * s, cy + 1 * s, 6 * s, 'none') + line(cx - 2 * s, cy + 1 * s, cx + 2 * s, cy + 1 * s, p.glasses, 1.6 * s), {stroke: p.glasses, 'stroke-width': n(1.6 * s)}));
  if (p.headphones) out.push(path('M' + n(cx - 24 * s) + ' ' + n(cy + 2 * s) + ' Q' + n(cx - 26 * s) + ' ' + n(cy - 36 * s) + ' ' + n(cx) + ' ' + n(cy - 36 * s) + ' Q' + n(cx + 26 * s) + ' ' + n(cy - 36 * s) + ' ' + n(cx + 24 * s) + ' ' + n(cy + 2 * s), 'none', {stroke: p.headphones, 'stroke-width': n(4 * s)}),
    rect(cx - 29 * s, cy - 6 * s, 9 * s, 16 * s, p.headphones, {rx: 3 * s}), rect(cx + 20 * s, cy - 6 * s, 9 * s, 16 * s, p.headphones, {rx: 3 * s}));
  return out.join('');
}
// A small standing figure for band pictures: head, hair, body, legs, and an optional instrument.
function figure(x, y, s, p) {
  const o = [];
  o.push(rect(x - 7 * s, y + 40 * s, 6 * s, 30 * s, p.legs || '#22252b', {rx: 2 * s}), rect(x + 1 * s, y + 40 * s, 6 * s, 30 * s, p.legs || '#22252b', {rx: 2 * s}));
  o.push(path('M' + n(x - 12 * s) + ' ' + n(y + 44 * s) + ' L' + n(x - 10 * s) + ' ' + n(y + 14 * s) + ' Q' + n(x) + ' ' + n(y + 9 * s) + ' ' + n(x + 10 * s) + ' ' + n(y + 14 * s) + ' L' + n(x + 12 * s) + ' ' + n(y + 44 * s) + ' Z', p.shirt));
  o.push(circle(x, y, 8 * s, p.skin));
  if (p.hair) o.push(path('M' + n(x - 8.5 * s) + ' ' + n(y + (p.longHair ? 9 : 0) * s) + ' Q' + n(x - 9 * s) + ' ' + n(y - 11 * s) + ' ' + n(x) + ' ' + n(y - 10 * s) + ' Q' + n(x + 9 * s) + ' ' + n(y - 11 * s) + ' ' + n(x + 8.5 * s) + ' ' + n(y + (p.longHair ? 9 : 0) * s) + ' Q' + n(x + 6 * s) + ' ' + n(y - 4 * s) + ' ' + n(x) + ' ' + n(y - 5 * s) + ' Q' + n(x - 6 * s) + ' ' + n(y - 4 * s) + ' ' + n(x - 8.5 * s) + ' ' + n(y + (p.longHair ? 9 : 0) * s) + ' Z', p.hair));
  if (p.hat) o.push(ellipse(x, y - 6 * s, 14 * s, 3 * s, p.hat), path('M' + n(x - 7 * s) + ' ' + n(y - 6 * s) + ' Q' + n(x - 7 * s) + ' ' + n(y - 17 * s) + ' ' + n(x) + ' ' + n(y - 16 * s) + ' Q' + n(x + 7 * s) + ' ' + n(y - 17 * s) + ' ' + n(x + 7 * s) + ' ' + n(y - 6 * s) + ' Z', p.hat));
  if (p.cap) o.push(path('M' + n(x - 8.5 * s) + ' ' + n(y - 2 * s) + ' Q' + n(x - 8 * s) + ' ' + n(y - 12 * s) + ' ' + n(x) + ' ' + n(y - 12 * s) + ' Q' + n(x + 8 * s) + ' ' + n(y - 12 * s) + ' ' + n(x + 8.5 * s) + ' ' + n(y - 2 * s) + ' Z', p.cap), rect(x - 2 * s, y - 4 * s, 13 * s, 3 * s, p.cap, {rx: 1.5 * s}));
  if (p.guitar) o.push(g(ellipse(x + 4 * s, y + 34 * s, 8 * s, 7 * s, p.guitar) + ellipse(x - 2 * s, y + 28 * s, 6 * s, 5.5 * s, p.guitar) + circle(x + 2 * s, y + 31 * s, 2 * s, '#0007')
    + rect(x - 6 * s, y + 14 * s, 3 * s, 16 * s, '#3b2a1e', {transform: 'rotate(-42 ' + n(x - 4 * s) + ' ' + n(y + 22 * s) + ')'})));
  if (p.fiddle) o.push(g(ellipse(x - 9 * s, y + 13 * s, 5 * s, 7 * s, p.fiddle, {transform: 'rotate(-30 ' + n(x - 9 * s) + ' ' + n(y + 13 * s) + ')'}) + line(x - 14 * s, y + 26 * s, x + 12 * s, y + 6 * s, '#d9c6a3', 1.2 * s)));
  if (p.mic) o.push(line(x + 14 * s, y + 70 * s, x + 14 * s, y + 6 * s, '#9aa0a6', 1.6 * s), ellipse(x + 13 * s, y + 4 * s, 2.6 * s, 3.4 * s, '#c8ccd0'));
  return o.join('');
}

// ---------- albums ----------
const ALBUMS = {
  'alb-saltline-1': ['Harbor Lights Out', 'Saltline Arcade', () => {
    const r = rng(SEED + 1);
    const d = lin('sky', [[0, '#04101f'], [0.7, '#123a5c'], [1, '#1b4f6e']]);
    let b = rect(0, 0, 300, 300, 'url(#sky)') + stars(r, 60, 300, 150);
    b += path('M232 90 L250 90 L256 200 L226 200 Z', '#e9e4d8') + rect(228, 108, 26, 10, '#b3262d') + rect(229, 138, 25, 10, '#b3262d') + rect(230, 168, 25, 10, '#b3262d');
    b += rect(234, 78, 14, 12, '#2a2f36') + path('M232 78 L241 68 L250 78 Z', '#b3262d');
    b += poly([[241, 84], [20, 40], [20, 64]], '#ffffff', {opacity: 0.06}) + line(36, 40, 70, 74, '#ff5a4f', 4, {'stroke-linecap': 'round'}) + line(70, 40, 36, 74, '#ff5a4f', 4, {'stroke-linecap': 'round'});
    b += rect(0, 200, 300, 100, '#0a2236') + rect(0, 196, 300, 8, '#33404b');
    for (let i = 0; i < 14; i++) b += line(10 + r() * 280, 214 + i * 6, 10 + r() * 280 + 20 + r() * 30, 214 + i * 6, '#5d8fb3', 1.2, {opacity: 0.5});
    b += path('M40 196 L52 170 L58 170 L58 160 L62 160 L62 170 L96 170 L104 196 Z', '#0b1724') + line(60, 160, 60, 120, '#0b1724', 2);
    b += path('M120 196 L126 182 L170 182 L176 196 Z', '#0b1724') + rect(140, 172, 14, 10, '#0b1724');
    b += text(18, 34, 'SALTLINE ARCADE', {size: 17, weight: 800, ls: 2, fill: '#f2ede3'}) + text(18, 280, 'HARBOR LIGHTS OUT', {size: 22, weight: 900, ls: 0.5, fill: '#ff5a4f'});
    return [d, b];
  }],
  'alb-saltline-2': ['Low Ceiling Weather', 'Saltline Arcade', () => {
    const r = rng(SEED + 2);
    const d = lin('sky', [[0, '#6d7479'], [1, '#b9bec0']]);
    let b = rect(0, 0, 300, 300, 'url(#sky)');
    for (let i = 0; i < 9; i++) b += ellipse(r() * 300, 30 + r() * 70, 60 + r() * 50, 18 + r() * 14, i % 2 ? '#5b6166' : '#868d91', {opacity: 0.9});
    b += rect(0, 205, 300, 95, '#4a4f53');
    for (let i = 0; i < 6; i++) b += rect(14 + i * 48, 236, 34, 18, '#3a3e41', {rx: 3}) + line(14 + i * 48, 268, 48 + i * 48, 268, '#f2f2ee', 2);
    for (const x of [60, 200]) b += rect(x, 120, 4, 86, '#2b2f32') + rect(x - 10, 116, 24, 6, '#2b2f32') + ellipse(x + 2, 124, 9, 3, '#f7e7a1', {opacity: 0.8});
    for (let i = 0; i < 7; i++) { const x = 40 + r() * 220, y = 110 + r() * 60, w = 6 + r() * 6; b += path('M' + n(x - w) + ' ' + n(y) + ' Q' + n(x - w / 2) + ' ' + n(y - 4) + ' ' + n(x) + ' ' + n(y) + ' Q' + n(x + w / 2) + ' ' + n(y - 4) + ' ' + n(x + w) + ' ' + n(y), 'none', {stroke: '#26292b', 'stroke-width': 1.8}); }
    b += text(20, 292, 'Saltline Arcade — Low Ceiling Weather', {size: 13, weight: 600, fill: '#f4f4f0'});
    return [d, b];
  }],
  'alb-marrow-1': ['Kitchen Window Songs', 'Marrow & Finch', () => {
    const d = lin('dawn', [[0, '#ffc98a'], [1, '#ffe9c7']]);
    let b = rect(0, 0, 300, 300, '#efe3cf') + rect(0, 0, 300, 300, '#d9c4a3', {opacity: 0.25});
    b += rect(60, 40, 180, 150, 'url(#dawn)') + circle(185, 150, 34, '#ff9f5a', {opacity: 0.85}) + path('M60 170 Q120 140 170 160 T240 150 L240 190 L60 190 Z', '#8fae7c');
    b += g(rect(60, 40, 180, 150, 'none') + line(150, 40, 150, 190, '#fff', 0) + rect(146, 40, 8, 150, '#fbf6ee') + rect(60, 111, 180, 8, '#fbf6ee'), {stroke: '#fbf6ee', 'stroke-width': 10});
    b += rect(48, 190, 204, 14, '#b98a5e');
    b += path('M84 190 L80 166 L108 166 L104 190 Z', '#c4673f') + path('M94 166 q-14 -26 -4 -40 q6 18 4 40 M94 166 q6 -30 20 -36 q-4 20 -20 36 M94 166 q-20 -10 -24 -24 q16 4 24 24', '#5f8a4e');
    b += path('M182 190 Q180 160 206 158 Q232 160 230 190 Z', '#3d6b73') + rect(200, 150, 12, 8, '#2c4f55') + path('M230 172 q16 -2 14 -16', 'none', {stroke: '#3d6b73', 'stroke-width': 5}) + path('M196 146 q-6 -12 2 -20 q8 -8 0 -18 M210 144 q-6 -10 2 -18', 'none', {stroke: '#fff', 'stroke-width': 3, opacity: 0.7, 'stroke-linecap': 'round'});
    b += text(150, 246, 'Kitchen Window Songs', {size: 24, family: SERIF, italic: true, fill: '#5a3b26', anchor: 'middle'}) + text(150, 274, 'MARROW & FINCH', {size: 13, ls: 4, fill: '#8a6143', anchor: 'middle', weight: 700});
    return [d, b];
  }],
  'alb-marrow-2': ['The River Keeps the Score', 'Marrow & Finch', () => {
    const r = rng(SEED + 4);
    let b = rect(0, 0, 300, 300, '#a9c08a');
    for (let i = 0; i < 6; i++) b += path('M0 ' + (i * 54) + ' L300 ' + (i * 54 + 30) + ' L300 ' + (i * 54 + 54) + ' L0 ' + (i * 54 + 26) + ' Z', i % 2 ? '#98b27a' : '#b7cd98');
    b += path('M-10 40 C80 40 60 120 140 120 S220 60 250 140 S180 260 310 280', 'none', {stroke: '#2f7f8f', 'stroke-width': 26, 'stroke-linecap': 'round'}) + path('M-10 40 C80 40 60 120 140 120 S220 60 250 140 S180 260 310 280', 'none', {stroke: '#7fc4cf', 'stroke-width': 4, opacity: 0.7});
    for (let i = 0; i < 5; i++) { const x = 30 + i * 14; b += line(x, 196, x, 226, '#4b3523', 3, {'stroke-linecap': 'round'}); }
    b += line(24, 222, 96, 200, '#4b3523', 3, {'stroke-linecap': 'round'});
    for (let i = 0; i < 3; i++) { const x = 190 + i * 14; b += line(x, 36, x, 66, '#4b3523', 3, {'stroke-linecap': 'round'}); }
    for (let i = 0; i < 12; i++) b += circle(r() * 300, r() * 300, 3 + r() * 4, '#557a3c', {opacity: 0.6});
    b += rect(0, 248, 300, 52, '#f6f1e4', {opacity: 0.92}) + text(150, 272, 'The River Keeps the Score', {size: 19, family: SERIF, fill: '#244a52', anchor: 'middle'}) + text(150, 291, 'Marrow & Finch', {size: 12, family: SERIF, italic: true, fill: '#4b6b5a', anchor: 'middle'});
    return ['', b];
  }],
  'alb-halcyon-1': ['Night Bus Atlas', 'Halcyon Tramline', () => {
    const r = rng(SEED + 5);
    let b = rect(0, 0, 300, 300, '#07080f');
    const routes = [['#ff3d7f', 'M20 60 H120 L170 110 H280'], ['#25d0ff', 'M40 20 V90 L90 140 H250 V200'], ['#ffd23d', 'M10 170 H100 L150 120 V40 H230'], ['#7cff6b', 'M60 230 L120 170 H200 L260 110']];
    for (const [c, dd] of routes) b += path(dd, 'none', {stroke: c, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: 0.9});
    for (const [x, y] of [[120, 60], [170, 110], [90, 140], [150, 120], [200, 170], [250, 140], [100, 170], [40, 90]]) b += circle(x, y, 6, '#07080f', {stroke: '#fff', 'stroke-width': 3});
    b += rect(30, 232, 240, 46, '#1a1f3a', {rx: 8}) + rect(30, 268, 240, 10, '#11142a');
    for (let i = 0; i < 9; i++) b += rect(40 + i * 25, 240, 19, 16, r() > 0.25 ? '#ffe9a8' : '#2b3157', {rx: 2});
    b += circle(70, 280, 9, '#000') + circle(230, 280, 9, '#000') + rect(250, 240, 14, 12, '#ff9a3d', {rx: 2});
    b += text(284, 214, 'NIGHT BUS ATLAS', {size: 15, family: MONO, weight: 700, fill: '#cfd6ff', anchor: 'end', ls: 2}) + text(284, 226, 'HALCYON TRAMLINE', {size: 9, family: MONO, fill: '#7f86b5', anchor: 'end', ls: 1});
    return ['', b];
  }],
  'alb-juno-1': ['Paper Boats in March', 'Juno Halvorsen-Pike', () => {
    const r = rng(SEED + 6);
    const d = lin('wet', [[0, '#b9d3e0'], [1, '#7fa2b5']]);
    let b = rect(0, 0, 300, 300, 'url(#wet)');
    b += ellipse(150, 205, 140, 50, '#6c90a3', {opacity: 0.7}) + ellipse(150, 205, 110, 36, '#8db3c4', {opacity: 0.6});
    for (let i = 0; i < 70; i++) { const x = r() * 300, y = r() * 300; b += line(x, y, x - 4, y + 12, '#ffffff', 1, {opacity: 0.45}); }
    const boat = (x, y, s, c) => poly([[x - 26 * s, y], [x + 26 * s, y], [x + 16 * s, y + 12 * s], [x - 16 * s, y + 12 * s]], c) + poly([[x - 12 * s, y], [x, y - 26 * s], [x + 12 * s, y]], c, {opacity: 0.85}) + ellipse(x, y + 16 * s, 30 * s, 4 * s, '#ffffff', {opacity: 0.25});
    b += boat(100, 190, 1.2, '#fdf8ee') + boat(196, 214, 0.9, '#f5e4b8') + boat(222, 172, 0.6, '#fdf8ee');
    b += text(20, 52, 'Paper Boats', {size: 30, family: SERIF, italic: true, fill: '#1f3a4a'}) + text(22, 78, 'in March', {size: 22, family: SERIF, italic: true, fill: '#1f3a4a'}) + text(20, 284, 'JUNO HALVORSEN-PIKE', {size: 11, ls: 3, fill: '#16303d', weight: 700});
    return [d, b];
  }],
  'alb-juno-2': ['Small Hours, Big Rooms', 'Juno Halvorsen-Pike', () => {
    let b = rect(0, 0, 300, 300, '#251b3d') + poly([[0, 300], [300, 300], [230, 210], [70, 210]], '#3a2d57');
    for (let i = 1; i < 6; i++) b += line(150 + (i - 3) * 60, 300, 150 + (i - 3) * 30, 210, '#2c2147', 2);
    b += rect(70, 30, 160, 180, '#2f2450') + rect(120, 50, 60, 120, '#9fb4ff', {opacity: 0.35}) + rect(148, 50, 4, 120, '#2f2450') + rect(120, 108, 60, 4, '#2f2450');
    b += poly([[120, 170], [180, 170], [214, 290], [96, 290]], '#9fb4ff', {opacity: 0.12});
    b += rect(194, 168, 34, 42, '#120c20') + rect(190, 162, 42, 8, '#1d1430') + rect(198, 176, 26, 6, '#e8e4f5');
    b += circle(100, 80, 15, '#e8e4f5') + line(100, 80, 100, 70, '#251b3d', 2) + line(100, 80, 108, 84, '#251b3d', 2);
    b += text(150, 248, 'SMALL HOURS,', {size: 22, weight: 300, ls: 4, fill: '#e8e4f5', anchor: 'middle'}) + text(150, 274, 'BIG ROOMS', {size: 22, weight: 700, ls: 4, fill: '#e8e4f5', anchor: 'middle'});
    return ['', b];
  }],
  'alb-kestrel-1': ['Mile Marker Hymns', 'Kestrel Junction', () => {
    const d = lin('dusk', [[0, '#2c3e7a'], [0.55, '#f08a5d'], [1, '#f9c77e']]);
    let b = rect(0, 0, 300, 300, 'url(#dusk)') + circle(150, 168, 30, '#ffe3a3', {opacity: 0.9});
    b += rect(0, 170, 300, 130, '#5b4a3a') + poly([[132, 170], [168, 170], [270, 300], [30, 300]], '#2e2a2a') + poly([[148, 170], [152, 170], [160, 300], [140, 300]], '#f3d36b');
    for (let i = 0; i < 5; i++) { const x = 30 + i * 16, h = 90 - i * 14; b += line(x, 170 - h * 0.2, x, 300 - i * 24, '#21160f', 3); b += line(x - 8, 172 - h * 0.2 - i, x + 8, 172 - h * 0.2 - i, '#21160f', 2); }
    b += path('M30 150 Q100 140 110 166', 'none', {stroke: '#21160f', 'stroke-width': 1});
    b += rect(222, 196, 36, 44, '#1d6b3a', {rx: 4, stroke: '#fff', 'stroke-width': 2}) + text(240, 214, 'MILE', {size: 8, weight: 700, anchor: 'middle'}) + text(240, 234, '42', {size: 18, weight: 800, anchor: 'middle'}) + rect(238, 240, 4, 40, '#8b8f93');
    b += text(150, 46, 'KESTREL JUNCTION', {size: 15, family: SERIF, weight: 700, ls: 3, fill: '#fff4dc', anchor: 'middle'}) + text(150, 80, 'Mile Marker Hymns', {size: 27, family: SERIF, weight: 700, fill: '#fff', anchor: 'middle'});
    return [d, b];
  }],
  'alb-copperleaf-1': ['Basement Weather Report', 'The Copperleaf Static', () => {
    let b = rect(0, 0, 300, 300, '#6e3b2a');
    for (let y = 0; y < 220; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < 300; x += 32) b += rect(x + 1, y + 1, 30, 14, '#7f4632', {rx: 1});
    b += rect(0, 220, 300, 80, '#3b3a36') + rect(0, 220, 300, 4, '#252421');
    b += rect(60, 110, 150, 120, '#2a2724', {rx: 10}) + rect(74, 122, 104, 86, '#5fa3d4', {rx: 14}) + path('M86 182 Q100 150 130 158 Q140 140 160 152 Q176 152 170 182 Z', '#ffffff', {opacity: 0.9}) + poly([[128, 180], [120, 198], [128, 196], [122, 212], [138, 192], [130, 194], [136, 180]], '#ffd23d');
    b += circle(194, 140, 6, '#8b8680') + circle(194, 162, 6, '#8b8680') + line(110, 110, 90, 80, '#8b8680', 3) + line(150, 110, 172, 78, '#8b8680', 3);
    b += rect(220, 160, 60, 70, '#1b1b1b', {rx: 4}) + circle(250, 198, 20, '#333', {stroke: '#555', 'stroke-width': 3}) + rect(226, 166, 48, 8, '#d0a25a');
    b += text(20, 40, 'THE COPPERLEAF STATIC', {size: 13, family: MONO, weight: 700, fill: '#ffe1c2', ls: 1}) + text(20, 270, 'basement weather report', {size: 19, family: MONO, fill: '#f6e7d2'});
    return ['', b];
  }],
  'alb-copperleaf-2': ['Fuse Box Lullabies', 'The Copperleaf Static', () => {
    let b = rect(0, 0, 300, 300, '#2f4a3f') + rect(56, 30, 188, 240, '#9aa59f', {rx: 6}) + rect(66, 40, 168, 220, '#7d8a83', {rx: 4});
    for (let row = 0; row < 6; row++) for (let col = 0; col < 2; col++) {
      const x = 84 + col * 76, y = 56 + row * 32, tripped = row === 3 && col === 1;
      b += rect(x, y, 56, 22, '#2b302d', {rx: 3}) + rect(tripped ? x + 32 : x + 6, y + 4, 18, 14, tripped ? '#ff8a3d' : '#e6e9e4', {rx: 2});
      if (tripped) b += circle(x + 41, y + 11, 16, '#ff8a3d', {opacity: 0.25});
    }
    b += path('M196 238 a18 18 0 1 1 -2 -30 a14 14 0 1 0 2 30 Z', '#f7e8a6');
    b += text(150, 22, 'FUSE BOX LULLABIES', {size: 14, family: MONO, weight: 700, fill: '#f7e8a6', anchor: 'middle', ls: 2}) + text(150, 292, 'the copperleaf static', {size: 12, family: MONO, fill: '#c8d4cc', anchor: 'middle'});
    return ['', b];
  }],
  'alb-mbali-1': ['Platform Nine Blues', 'Mbali Okonjo-Strand', () => {
    const r = rng(SEED + 11);
    const d = lin('blue', [[0, '#0f2a4a'], [1, '#2d5b8c']]) + rad('lamp', [[0, '#fff3c4', 1], [1, '#fff3c4', 0]]);
    let b = rect(0, 0, 300, 300, 'url(#blue)');
    b += rect(0, 0, 300, 24, '#0a1c33');
    for (let i = 0; i < 6; i++) b += line(i * 60, 24, i * 60 + 30, 60, '#0a1c33', 5);
    b += rect(0, 210, 300, 90, '#1b3554') + rect(0, 206, 300, 6, '#e9d36b');
    b += path('M150 100 Q200 100 210 150 L210 206 L90 206 L90 150 Q100 100 150 100 Z', '#24292f') + rect(110, 130, 80, 30, '#9ec3e6', {rx: 6}) + circle(150, 186, 26, 'url(#lamp)') + circle(150, 186, 9, '#fff6d8');
    for (let i = 0; i < 10; i++) b += circle(140 + r() * 30, 92 - r() * 60, 10 + r() * 16, '#d8e2ec', {opacity: 0.12 + r() * 0.18});
    b += rect(26, 60, 58, 50, '#f2f2ee', {rx: 4}) + text(55, 100, '9', {size: 40, weight: 800, fill: '#0f2a4a', anchor: 'middle'}) + rect(53, 110, 4, 96, '#8a96a3');
    b += path('M236 226 q4 -28 20 -36 M246 214 l-8 -6 M250 206 l-8 -6 M254 198 l-8 -6', 'none', {stroke: '#b9a0e6', 'stroke-width': 3, 'stroke-linecap': 'round'});
    b += text(150, 252, 'PLATFORM NINE BLUES', {size: 20, weight: 800, fill: '#fff', anchor: 'middle', ls: 1}) + text(150, 276, 'Mbali Okonjo-Strand', {size: 14, family: SERIF, italic: true, fill: '#cfe0f2', anchor: 'middle'});
    return [d, b];
  }],
  'alb-lowtide-1': ['Maps of Quiet Coasts', 'Lowtide Cartography', () => {
    const r = rng(SEED + 12);
    let b = rect(0, 0, 300, 300, '#efe6cf');
    b += path('M0 0 H170 C150 60 200 90 170 140 C140 190 190 230 160 300 H0 Z', '#d7e4dd');
    for (let i = 1; i < 6; i++) b += path('M' + (170 - i * 14) + ' 0 C' + (150 - i * 14) + ' 60 ' + (200 - i * 14) + ' 90 ' + (170 - i * 14) + ' 140 C' + (140 - i * 14) + ' 190 ' + (190 - i * 14) + ' 230 ' + (160 - i * 14) + ' 300', 'none', {stroke: '#7ea39a', 'stroke-width': 1, opacity: 0.8});
    b += ellipse(232, 92, 26, 16, '#c9b98f', {stroke: '#7a6a4a', 'stroke-width': 1}) + ellipse(232, 92, 16, 9, 'none', {stroke: '#7a6a4a', 'stroke-width': 0.8});
    for (let i = 0; i < 14; i++) b += text(20 + r() * 120, 30 + r() * 250, String(2 + Math.floor(r() * 38)), {size: 8, family: SERIF, italic: true, fill: '#4a6a66'});
    b += g(circle(236, 220, 30, 'none', {stroke: '#7a6a4a', 'stroke-width': 1}) + poly([[236, 186], [242, 220], [236, 254], [230, 220]], '#7a6a4a') + poly([[202, 220], [236, 214], [270, 220], [236, 226]], '#a3936f') + text(236, 182, 'N', {size: 10, family: SERIF, fill: '#7a6a4a', anchor: 'middle'}));
    b += line(190, 150, 214, 168, '#7a6a4a', 0.8, {'stroke-dasharray': '3 3'});
    b += text(286, 40, 'MAPS OF', {size: 12, family: SERIF, ls: 4, fill: '#5a4a30', anchor: 'end'}) + text(286, 60, 'QUIET COASTS', {size: 16, family: SERIF, ls: 3, fill: '#5a4a30', anchor: 'end'}) + text(286, 284, 'Lowtide Cartography', {size: 11, family: SERIF, italic: true, fill: '#5a4a30', anchor: 'end'});
    return ['', b];
  }],
  'alb-gutterglow-1': ['Corner Store Prophets', 'Gutterglow Kids', () => {
    const d = rad('neon', [[0, '#5dff9e', 0.55], [1, '#5dff9e', 0]]);
    let b = rect(0, 0, 300, 300, '#14141c') + rect(20, 70, 260, 230, '#2b2a33');
    for (let i = 0; i < 10; i++) b += path('M' + (20 + i * 26) + ' 70 h26 v26 q-13 10 -26 0 Z', i % 2 ? '#e8e2d5' : '#d4372c');
    b += rect(40, 120, 130, 110, '#cfe8d9', {opacity: 0.25}) + rect(40, 120, 130, 110, 'none', {stroke: '#11111a', 'stroke-width': 6});
    b += circle(105, 200, 70, 'url(#neon)') + rect(66, 140, 78, 30, 'none', {rx: 14, stroke: '#5dff9e', 'stroke-width': 4}) + text(105, 162, 'OPEN', {size: 18, weight: 800, fill: '#5dff9e', anchor: 'middle', ls: 2});
    b += path('M130 230 q-6 -18 4 -26 l4 -10 l5 8 l6 0 l5 -8 l3 10 q8 10 2 26 Z', '#0d0d12');
    b += rect(190, 140, 70, 160, '#1b1b22') + circle(250, 220, 3, '#c9c9c9');
    b += text(150, 36, 'CORNER STORE', {size: 24, weight: 900, fill: '#ffde59', anchor: 'middle', ls: 1, o: {transform: 'rotate(-3 150 36)'}}) + text(150, 60, 'PROPHETS', {size: 20, weight: 900, fill: '#fff', anchor: 'middle', ls: 6, o: {transform: 'rotate(-3 150 60)'}});
    b += text(276, 290, 'GUTTERGLOW KIDS', {size: 10, weight: 700, fill: '#5dff9e', anchor: 'end', ls: 2});
    return [d, b];
  }],
  'alb-gutterglow-2': ['Streetlight Homework', 'Gutterglow Kids', () => {
    const r = rng(SEED + 14);
    let b = rect(0, 0, 300, 300, '#1c2433') + poly([[150, 52], [70, 300], [250, 300]], '#ffd77a', {opacity: 0.18});
    b += rect(146, 40, 8, 260, '#3c4659') + path('M150 44 Q150 26 176 26 L190 26', 'none', {stroke: '#3c4659', 'stroke-width': 6}) + ellipse(190, 30, 16, 7, '#ffe6a8');
    b += rect(0, 236, 300, 64, '#5a5f6b') + rect(0, 236, 300, 8, '#787e8b') + rect(0, 262, 300, 6, '#787e8b');
    b += poly([[96, 232], [150, 222], [204, 232], [150, 242]], '#fdfcf6') + line(150, 222, 150, 242, '#c9c4b5', 1.5);
    for (let i = 0; i < 4; i++) b += line(106 + i * 2, 230 - i * 2, 144, 224 - i * 2, '#8aa0c2', 0.8) + line(156, 224 - i * 2, 196 - i * 2, 230 - i * 2, '#8aa0c2', 0.8);
    b += line(210, 238, 244, 226, '#f2c14e', 4, {'stroke-linecap': 'round'});
    for (let i = 0; i < 5; i++) { const x = 30 + r() * 240, y = 70 + r() * 130; b += poly([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => [x + Math.cos(-Math.PI / 2 + k * Math.PI / 5) * (k % 2 ? 4 : 9), y + Math.sin(-Math.PI / 2 + k * Math.PI / 5) * (k % 2 ? 4 : 9)]), '#ffd23d'); }
    b += text(20, 36, 'streetlight', {size: 26, family: SERIF, italic: true, fill: '#fdfcf6'}) + text(20, 62, 'homework', {size: 26, family: SERIF, italic: true, fill: '#fdfcf6'}) + text(280, 290, 'GUTTERGLOW KIDS', {size: 10, weight: 700, fill: '#ffd77a', anchor: 'end', ls: 2});
    return ['', b];
  }],
  'alb-tamsin-1': ['Overpass Summer', 'Tamsin Vey & the Overpass', () => {
    const r = rng(SEED + 15);
    const d = lin('hot', [[0, '#ff6fb5'], [0.6, '#ffb36b'], [1, '#ffe27a']]);
    let b = rect(0, 0, 300, 300, 'url(#hot)') + circle(220, 90, 40, '#fff4b8');
    for (let i = 0; i < 4; i++) { const x = 40 + r() * 120, y = 40 + r() * 60; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; b += line(x, y, x + Math.cos(a) * 18, y + Math.sin(a) * 18, ['#fff', '#6ff', '#ff3d7f', '#7d5cff'][i], 2, {'stroke-linecap': 'round'}); } }
    b += path('M0 170 Q150 120 300 170 L300 190 Q150 140 0 190 Z', '#c9c2b8') + rect(40, 180, 18, 120, '#b3aca2') + rect(242, 180, 18, 120, '#b3aca2') + path('M0 190 Q150 140 300 190', 'none', {stroke: '#8f887e', 'stroke-width': 3});
    b += text(120, 168, 'T+O 4EVER', {size: 11, weight: 800, fill: '#ff3d7f', o: {transform: 'rotate(-8 120 168)'}});
    b += rect(110, 236, 90, 40, '#ffffff', {rx: 8}) + rect(110, 236, 90, 12, '#6ad0ff', {rx: 6}) + circle(130, 280, 8, '#333') + circle(184, 280, 8, '#333') + path('M206 250 l12 -8 l0 20 Z', '#ff3d7f');
    b += circle(64, 282, 12, 'none', {stroke: '#333', 'stroke-width': 3}) + circle(96, 282, 12, 'none', {stroke: '#333', 'stroke-width': 3}) + path('M64 282 L78 264 L96 282 M78 264 L72 256', 'none', {stroke: '#333', 'stroke-width': 3});
    b += text(150, 228, 'OVERPASS SUMMER', {size: 26, weight: 900, fill: '#fff', anchor: 'middle', ls: 1, o: {stroke: '#ff3d7f', 'stroke-width': 1}}) + text(20, 28, 'Tamsin Vey & the Overpass', {size: 12, weight: 700, fill: '#5b1840'});
    return [d, b];
  }]
};

// ---------- artists: band and portrait pictures, shown round ----------
const SKIN = ['#f1c7a5', '#e0a57c', '#c68642', '#8d5524', '#5c3a21', '#f6d3b8', '#b5835a', '#a0623a'];
const ARTISTS = {
  'art-saltline': ['Saltline Arcade', () => {
    let b = rect(0, 0, 300, 300, '#1d2b36') + rect(0, 180, 300, 120, '#3a4652');
    for (let y = 186; y < 300; y += 14) for (let x = (y / 14) % 2 ? 0 : 20; x < 300; x += 40) b += rect(x, y, 38, 12, '#45525e', {rx: 1});
    b += figure(70, 120, 2, {skin: SKIN[0], hair: '#2b1d12', shirt: '#b3262d', guitar: '#e2c290'}) + figure(125, 110, 2.1, {skin: SKIN[2], hair: '#111', shirt: '#22303c', mic: true}) + figure(180, 118, 2, {skin: SKIN[5], hair: '#c98b4a', longHair: true, shirt: '#3d6b73', guitar: '#2b2b2b'}) + figure(232, 124, 1.9, {skin: SKIN[1], hair: '#3a2a1a', shirt: '#e9e4d8', cap: '#22303c'});
    return ['', b];
  }],
  'art-marrow': ['Marrow & Finch', () => {
    const d = lin('field', [[0, '#f4d9a6'], [1, '#c89f62']]);
    let b = rect(0, 0, 300, 300, 'url(#field)') + path('M0 210 Q150 180 300 210 L300 300 L0 300 Z', '#8a9a5b');
    for (let i = 0; i < 18; i++) b += line(i * 18, 300, i * 18 + 6, 220, '#6f7d45', 2);
    b += figure(110, 110, 2.3, {skin: SKIN[6], hair: '#6b4226', longHair: true, shirt: '#7a3b2e', legs: '#3b3a4a', guitar: '#c08a50'}) + figure(190, 112, 2.3, {skin: SKIN[0], hair: '#d8c08a', shirt: '#2f4f4f', legs: '#5a4a3a', hat: '#4a3a2a', fiddle: '#8b4a2b'});
    return [d, b];
  }],
  'art-halcyon': ['Halcyon Tramline', () => {
    let b = rect(0, 0, 300, 300, '#0b0d1c');
    for (let i = 0; i < 7; i++) b += line(0, 60 + i * 30, 300, 40 + i * 30, ['#ff3d7f', '#25d0ff', '#ffd23d', '#7cff6b'][i % 4], 2, {opacity: 0.35});
    b += rect(30, 40, 240, 180, 'none', {stroke: '#2d3359', 'stroke-width': 10, rx: 14});
    b += bust(150, 150, 2.1, {skin: SKIN[4], hair: '#121212', style: 'buzz', shirt: '#2d3359', headphones: '#c8ccd0', brow: '#121212'});
    b += path('M90 230 Q150 210 210 230 L230 300 L70 300 Z', '#2d3359') + rect(120, 250, 60, 6, '#25d0ff', {rx: 3});
    return ['', b];
  }],
  'art-juno': ['Juno Halvorsen-Pike', () => {
    const d = rad('spot', [[0, '#fff1d6', 0.9], [1, '#3a2a3a', 0]], 0.45, 0.35, 0.6);
    let b = rect(0, 0, 300, 300, '#2a1f2d') + rect(0, 0, 300, 300, 'url(#spot)');
    b += bust(130, 120, 2.4, {skin: SKIN[5], hair: '#e3c07a', style: 'long', shirt: '#6b2d4a', earrings: '#f2d27a', lip: '#a3474a'});
    b += rect(0, 236, 300, 64, '#111') + rect(0, 236, 300, 10, '#f5f3ef');
    for (let i = 0; i < 15; i++) b += rect(8 + i * 20, 236, 10, 6, i % 7 === 2 || i % 7 === 6 ? '#f5f3ef' : '#111');
    return [d, b];
  }],
  'art-kestrel': ['Kestrel Junction', () => {
    const d = lin('sun', [[0, '#f6a35c'], [1, '#fbe0a0']]);
    let b = rect(0, 0, 300, 300, 'url(#sun)') + rect(0, 200, 300, 100, '#9c7a52');
    b += rect(40, 196, 220, 40, '#7b1e1e', {rx: 4}) + rect(40, 230, 220, 10, '#4a1212') + circle(80, 244, 14, '#222') + circle(220, 244, 14, '#222');
    b += figure(90, 120, 2, {skin: SKIN[1], hair: '#5a3a1a', shirt: '#c7d9e8', hat: '#8a5a2b', guitar: '#d9a066'}) + figure(150, 116, 2, {skin: SKIN[3], hair: '#1a1a1a', shirt: '#b6462e', hat: '#e7dcc4'}) + figure(210, 122, 2, {skin: SKIN[0], hair: '#b8742e', longHair: true, shirt: '#2f5d3a', hat: '#3a2a1a'});
    return [d, b];
  }],
  'art-copperleaf': ['The Copperleaf Static', () => {
    let b = rect(0, 0, 300, 300, '#d9d4c7');
    for (let i = 0; i < 8; i++) b += rect(20, 20 + i * 22, 260, 18, '#bfb8a8');
    b += rect(20, 196, 260, 104, '#2c2b29') + circle(232, 236, 26, '#3b3b3b', {stroke: '#999', 'stroke-width': 4}) + ellipse(232, 214, 30, 6, '#c0b060');
    b += figure(80, 118, 2.1, {skin: SKIN[2], hair: '#1b1b1b', shirt: '#2e6b5a', guitar: '#b5462e'}) + figure(150, 112, 2.1, {skin: SKIN[0], hair: '#d0602a', longHair: true, shirt: '#1d1d1d', mic: true}) + figure(222, 132, 1.8, {skin: SKIN[6], hair: '#3a2a1a', shirt: '#e2b23a'});
    return ['', b];
  }],
  'art-mbali': ['Mbali Okonjo-Strand', () => {
    const d = rad('warm', [[0, '#ffc777', 1], [1, '#8a3a1a', 1]], 0.5, 0.4, 0.7);
    let b = rect(0, 0, 300, 300, 'url(#warm)');
    b += bust(150, 130, 2.5, {skin: SKIN[4], hair: '#e8a33d', style: 'headscarf', scarfEdge: '#b5462e', shirt: '#4a1f3a', earrings: '#ffd36b', lip: '#6a2a2a', brow: '#1a0f0a'});
    b += rect(206, 150, 8, 150, '#2a2a2a') + rect(196, 120, 28, 40, '#c9c9c9', {rx: 12}) + line(200, 130, 220, 130, '#999', 2) + line(200, 140, 220, 140, '#999', 2) + line(200, 150, 220, 150, '#999', 2);
    return [d, b];
  }],
  'art-lowtide': ['Lowtide Cartography', () => {
    const d = lin('sea', [[0, '#a9c6cf'], [0.5, '#d9e6e3'], [1, '#2f5f6b']]);
    let b = rect(0, 0, 300, 300, 'url(#sea)') + rect(0, 150, 300, 150, '#3e6e78');
    for (let i = 0; i < 8; i++) b += line(0, 160 + i * 16, 300, 160 + i * 16, '#9cc2c8', 1, {opacity: 0.4});
    b += rect(60, 200, 180, 12, '#5a4632') + rect(76, 212, 8, 88, '#5a4632') + rect(216, 212, 8, 88, '#5a4632');
    b += poly([[90, 196], [150, 186], [200, 196], [140, 204]], '#efe6cf') + line(110, 194, 170, 192, '#7ea39a', 1);
    b += path('M128 200 L120 140 Q150 120 180 140 L172 200 Z', '#2c3e45') + circle(150, 116, 18, '#2a2420') + path('M134 112 Q150 92 166 112', '#2a2420');
    return [d, b];
  }],
  'art-gutterglow': ['Gutterglow Kids', () => {
    let b = rect(0, 0, 300, 300, '#24203a');
    const tags = [['#ff3d7f', 'M20 60 q40 -40 80 0 t80 0'], ['#5dff9e', 'M120 40 q30 30 60 0 t60 10'], ['#ffd23d', 'M30 110 l40 -30 l20 30 l40 -30']];
    for (const [c, dd] of tags) b += path(dd, 'none', {stroke: c, 'stroke-width': 8, 'stroke-linecap': 'round', opacity: 0.7});
    b += poly([[150, 0], [60, 300], [240, 300]], '#ffe6a8', {opacity: 0.12});
    const xs = [50, 100, 150, 200, 250];
    xs.forEach((x, i) => { b += figure(x, 140 + (i % 2) * 8, 1.8, {skin: SKIN[[3, 1, 4, 7, 2][i]], hair: '#111', shirt: ['#ff3d7f', '#2f80ed', '#f2c14e', '#5dff9e', '#ffffff'][i], cap: i % 2 ? '#111' : null, legs: '#1e2a44'}); });
    return ['', b];
  }],
  'art-tamsin': ['Tamsin Vey & the Overpass', () => {
    const r = rng(SEED + 30);
    let b = rect(0, 0, 300, 300, '#ff7ab8');
    for (let i = 0; i < 40; i++) b += rect(r() * 300, r() * 300, 5, 9, ['#fff', '#ffe27a', '#6ad0ff', '#7d5cff'][i % 4], {transform: 'rotate(' + Math.floor(r() * 180) + ' 150 150)', opacity: 0.8});
    b += ellipse(210, 240, 46, 14, '#c9c2b8') + rect(176, 200, 68, 40, '#3a3a3a', {rx: 20}) + circle(210, 222, 18, '#f4f4f4') + line(232, 190, 250, 168, '#ddd', 3) + line(188, 190, 170, 168, '#ddd', 3);
    b += figure(210, 150, 1.5, {skin: SKIN[3], hair: '#111', shirt: '#7d5cff'});
    b += bust(110, 140, 2.0, {skin: SKIN[0], hair: '#ff3d7f', style: 'bob', shirt: '#ffe27a', earrings: '#fff', lip: '#c2185b', cheeks: '#ff7ab8'});
    return ['', b];
  }]
};

// ---------- shows: podcast covers with the show's name ----------
const SHOWS = {
  'show-fieldnotes': ['Field Notes', 'Wren Hollow Audio', () => {
    let b = rect(0, 0, 300, 300, '#e9e4cf') + rect(0, 190, 300, 110, '#7a8a4a');
    for (let i = 0; i < 26; i++) { const x = i * 12 + 4; b += path('M' + x + ' 300 Q' + (x + 4) + ' ' + (210 - (i % 5) * 12) + ' ' + (x + 10) + ' ' + (160 - (i % 4) * 14), 'none', {stroke: i % 3 ? '#5c6b34' : '#8a7a3a', 'stroke-width': 3}); if (i % 4 === 1) b += ellipse(x + 10, 160 - (i % 4) * 14, 3, 10, '#6b4a2a'); }
    b += rect(110, 170, 120, 10, '#3a3a3a', {rx: 5, transform: 'rotate(-20 170 175)'}) + ellipse(206, 150, 34, 22, '#b8a57a', {transform: 'rotate(-20 206 150)'});
    for (let i = 0; i < 18; i++) b += line(180 + i * 3, 132 + (i % 3), 182 + i * 3, 124 + (i % 4), '#8a7650', 1.2);
    b += path('M200 66 q10 -16 26 -10 q8 -12 20 -2 l-12 6 q-10 14 -34 6 Z', '#3a3020') + circle(228, 58, 2, '#fff');
    b += text(24, 58, 'FIELD', {size: 46, weight: 900, fill: '#2e3a1a', ls: 2}) + text(24, 100, 'NOTES', {size: 46, weight: 900, fill: '#2e3a1a', ls: 2}) + text(276, 290, 'WREN HOLLOW AUDIO', {size: 10, weight: 700, fill: '#f3efdc', anchor: 'end', ls: 2});
    return ['', b];
  }],
  'show-harborhours': ['Harbor Hours', 'Pierlight Media', () => {
    let b = rect(0, 0, 300, 300, '#0e2a44') + rect(0, 210, 300, 90, '#0a1f33');
    b += rect(30, 70, 60, 140, '#1c3d5c') + circle(60, 100, 22, '#f3e9d2') + line(60, 100, 60, 86, '#0e2a44', 3) + line(60, 100, 72, 106, '#0e2a44', 3) + path('M26 70 L60 44 L94 70 Z', '#1c3d5c');
    b += path('M130 210 L146 176 L250 176 L262 210 Z', '#e86a33') + rect(170, 150, 50, 26, '#f3e9d2') + rect(196, 126, 12, 24, '#232323') + rect(176, 156, 10, 10, '#0e2a44') + rect(192, 156, 10, 10, '#0e2a44');
    b += path('M130 200 Q118 200 116 188', 'none', {stroke: '#222', 'stroke-width': 6});
    for (let i = 0; i < 8; i++) b += line(20 + i * 36, 230 + (i % 3) * 14, 46 + i * 36, 230 + (i % 3) * 14, '#3f6f99', 2);
    b += text(150, 40, 'HARBOR HOURS', {size: 30, weight: 900, fill: '#f3e9d2', anchor: 'middle', ls: 2}) + text(150, 286, 'PIERLIGHT MEDIA', {size: 10, weight: 700, fill: '#e86a33', anchor: 'middle', ls: 3});
    return ['', b];
  }],
  'show-kettletheory': ['Kettle Theory', 'Small Batch Studios', () => {
    let b = rect(0, 0, 300, 300, '#c8352b');
    b += path('M90 250 Q84 160 150 156 Q216 160 210 250 Z', '#f4ece0') + rect(80, 246, 140, 14, '#e2d6c2', {rx: 7}) + rect(138, 140, 24, 18, '#2b2b2b', {rx: 4}) + path('M210 196 q34 -6 36 -40', 'none', {stroke: '#f4ece0', 'stroke-width': 10, 'stroke-linecap': 'round'}) + path('M110 170 Q150 120 190 170', 'none', {stroke: '#2b2b2b', 'stroke-width': 8});
    b += g(circle(232, 120, 8, 'none') + circle(258, 96, 8, 'none') + circle(226, 74, 8, 'none') + line(238, 114, 252, 102, '#fff', 2) + line(254, 90, 232, 78, '#fff', 2), {stroke: '#fff', 'stroke-width': 2});
    b += text(258, 100, 'O', {size: 9, weight: 700, fill: '#fff', anchor: 'middle'}) + text(232, 124, 'H', {size: 9, weight: 700, fill: '#fff', anchor: 'middle'}) + text(226, 78, 'H', {size: 9, weight: 700, fill: '#fff', anchor: 'middle'});
    b += text(24, 56, 'Kettle', {size: 44, family: SERIF, weight: 700, fill: '#fff4e6'}) + text(24, 100, 'Theory', {size: 44, family: SERIF, weight: 700, fill: '#fff4e6'}) + text(276, 290, 'SMALL BATCH STUDIOS', {size: 9, weight: 700, fill: '#ffd9c7', anchor: 'end', ls: 2});
    return ['', b];
  }],
  'show-overtimealmanac': ['Overtime Almanac', 'Long Ball Audio', () => {
    let b = rect(0, 0, 300, 300, '#1f4d2e') + rect(20, 120, 260, 150, '#f3ead3', {rx: 6}) + line(150, 120, 150, 270, '#c9bc99', 2);
    for (let i = 0; i < 6; i++) b += line(36, 150 + i * 18, 136, 150 + i * 18, '#b8ab88', 1.5) + line(164, 150 + i * 18, 264, 150 + i * 18, '#b8ab88', 1.5);
    b += circle(214, 176, 30, '#fbfbf7', {stroke: '#d84a3a', 'stroke-width': 0}) + path('M192 156 Q206 176 192 196 M236 156 Q222 176 236 196', 'none', {stroke: '#d84a3a', 'stroke-width': 2, 'stroke-dasharray': '3 2'});
    b += rect(60, 54, 180, 50, '#111', {rx: 4}) + text(110, 92, '03', {size: 30, family: MONO, weight: 700, fill: '#ffcc33', anchor: 'middle'}) + text(190, 92, '11', {size: 30, family: MONO, weight: 700, fill: '#ffcc33', anchor: 'middle'}) + text(150, 70, 'OT', {size: 9, weight: 700, fill: '#ddd', anchor: 'middle'});
    b += text(150, 36, 'OVERTIME ALMANAC', {size: 22, weight: 900, fill: '#f3ead3', anchor: 'middle', ls: 1}) + text(150, 292, 'LONG BALL AUDIO', {size: 10, weight: 700, fill: '#f3ead3', anchor: 'middle', ls: 3});
    return ['', b];
  }],
  'show-staticsignal': ['Static & Signal', 'Relay Point Podcasts', () => {
    const r = rng(SEED + 44);
    let b = rect(0, 0, 300, 300, '#0c1418');
    for (let i = 0; i < 160; i++) b += rect(Math.floor(r() * 60) * 5, Math.floor(r() * 60) * 5, 5, 5, '#2bd9c5', {opacity: n(r() * 0.25)});
    b += poly([[150, 90], [120, 260], [180, 260]], 'none', {stroke: '#d9e6e8', 'stroke-width': 4}) + line(132, 200, 168, 200, '#d9e6e8', 3) + line(126, 236, 174, 236, '#d9e6e8', 3) + line(140, 150, 160, 150, '#d9e6e8', 3) + circle(150, 86, 7, '#ff5a4f');
    for (let i = 1; i < 4; i++) b += path('M' + (150 - i * 24) + ' ' + (86 - i * 10) + ' Q150 ' + (86 - i * 34) + ' ' + (150 + i * 24) + ' ' + (86 - i * 10), 'none', {stroke: '#2bd9c5', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: n(1 - i * 0.2)});
    b += text(150, 288, 'STATIC & SIGNAL', {size: 26, weight: 900, fill: '#e8f6f4', anchor: 'middle', ls: 1});
    return ['', b];
  }],
  'show-lanternledger': ['The Lantern Ledger', 'Fogbound Audio', () => {
    const d = rad('glow', [[0, '#ffcf6b', 0.8], [1, '#ffcf6b', 0]]);
    let b = rect(0, 0, 300, 300, '#1d1611') + circle(96, 140, 110, 'url(#glow)');
    b += rect(76, 110, 40, 64, '#ffdf8f', {rx: 6, opacity: 0.9}) + rect(70, 100, 52, 12, '#3a2a1a', {rx: 3}) + rect(70, 172, 52, 12, '#3a2a1a', {rx: 3}) + path('M82 100 Q96 70 110 100', 'none', {stroke: '#3a2a1a', 'stroke-width': 4}) + line(76, 112, 76, 172, '#3a2a1a', 3) + line(116, 112, 116, 172, '#3a2a1a', 3) + ellipse(96, 150, 5, 10, '#fff4c4');
    b += poly([[130, 190], [214, 172], [290, 196], [206, 218]], '#e6d7b4') + line(206, 196, 214, 172, '#b9a77f', 0) + poly([[130, 190], [206, 218], [206, 224], [130, 196]], '#9c8a64');
    for (let i = 0; i < 5; i++) b += line(146 + i * 3, 192 - i * 4, 196 + i * 3, 182 - i * 4, '#6a5838', 1) + line(220 + i * 3, 192 - i * 4 + 6, 270 + i * 3, 200 - i * 4, '#6a5838', 1);
    b += circle(236, 222, 10, '#8b1e1e');
    b += text(150, 48, 'THE LANTERN', {size: 26, family: SERIF, weight: 700, fill: '#f3e2b8', anchor: 'middle', ls: 3}) + text(150, 80, 'LEDGER', {size: 26, family: SERIF, weight: 700, fill: '#f3e2b8', anchor: 'middle', ls: 8}) + text(150, 284, 'FOGBOUND AUDIO', {size: 10, family: SERIF, fill: '#b9a77f', anchor: 'middle', ls: 3});
    return [d, b];
  }],
  'show-bedtimebramble': ['Bedtime Bramble', 'Little Owl Audio', () => {
    const r = rng(SEED + 47);
    let b = rect(0, 0, 300, 300, '#26305e') + stars(r, 40, 300, 160, '#fdf6c9') + path('M244 60 a26 26 0 1 1 -20 -40 a20 20 0 1 0 20 40 Z', '#fdf6c9');
    b += path('M0 220 Q80 190 150 214 T300 206 L300 300 L0 300 Z', '#3b6b4a');
    b += rect(200, 170, 50, 40, '#e9d3b0') + poly([[194, 172], [225, 146], [256, 172]], '#a0433a') + rect(218, 186, 12, 24, '#6b4226') + rect(206, 180, 8, 8, '#ffe28a');
    b += ellipse(90, 226, 30, 18, '#7a5a3a') + path('M64 220 l-6 -8 l8 2 l-2 -9 l7 5 l1 -9 l6 7 l3 -8 l4 8 l5 -6 l1 8 l7 -4 l-2 8', '#5a3f26') + circle(118, 226, 3, '#1a1a1a') + circle(108, 220, 2, '#fff');
    b += ellipse(150, 236, 26, 14, '#3a3a3a') + ellipse(172, 228, 12, 9, '#f1f1f1') + path('M164 222 l14 4 l-14 4 Z', '#3a3a3a');
    for (let i = 0; i < 9; i++) b += circle(20 + i * 30 + (i % 2) * 8, 268 + (i % 3) * 6, 4, '#5a1f4a');
    b += text(150, 120, 'Bedtime', {size: 40, family: SERIF, italic: true, fill: '#fdf6c9', anchor: 'middle'}) + text(150, 158, 'Bramble', {size: 40, family: SERIF, italic: true, fill: '#fdf6c9', anchor: 'middle'}) + text(150, 292, 'LITTLE OWL AUDIO', {size: 9, weight: 700, fill: '#e3f0d8', anchor: 'middle', ls: 3});
    return ['', b];
  }],
  'show-loudlibrary': ['Loud Library', 'Hallpass Radio', () => {
    let b = rect(0, 0, 300, 300, '#ffd23d');
    const cols = ['#111', '#e2322b', '#2f80ed', '#111', '#ffffff', '#2fbf71', '#e2322b', '#111'];
    for (let i = 0; i < 8; i++) b += rect(40 + i * 18, 150 - (i % 3) * 14, 16, 110 + (i % 3) * 14, cols[i], {rx: 2});
    b += rect(30, 260, 240, 10, '#111');
    b += path('M210 170 L250 150 L250 230 L210 210 Z', '#111') + rect(196, 176, 16, 28, '#111', {rx: 3});
    for (let i = 1; i < 4; i++) b += path('M' + (256 + i * 8) + ' ' + (160 - i * 6) + ' Q' + (270 + i * 10) + ' 190 ' + (256 + i * 8) + ' ' + (220 + i * 6), 'none', {stroke: '#111', 'stroke-width': 4, 'stroke-linecap': 'round'});
    b += text(150, 62, 'LOUD', {size: 56, weight: 900, fill: '#111', anchor: 'middle', ls: 4}) + text(150, 110, 'LIBRARY', {size: 40, weight: 900, fill: '#111', anchor: 'middle', ls: 3}) + text(150, 290, 'HALLPASS RADIO', {size: 9, weight: 700, fill: '#111', anchor: 'middle', ls: 3});
    return ['', b];
  }]
};

// ---------- family members and people who can be invited: portraits ----------
const PEOPLE = {
  priya: ['Priya', {bg: '#2c6e74', skin: SKIN[2], hair: '#1a1210', style: 'long', shirt: '#f2c879', earrings: '#ffd36b', lip: '#8a3a3a'}],
  sam: ['Sam', {bg: '#e98a4f', skin: SKIN[0], hair: '#5a3a20', style: 'short', shirt: '#2b4a6b', collar: '#e9e4d8', beard: '#5a3a20', glasses: '#222'}],
  noor: ['Noor', {bg: '#6b4fa0', skin: SKIN[6], hair: '#3a2a4a', style: 'headscarf', scarfEdge: '#2a1f3a', shirt: '#2fbf71', headphones: '#f2f2f2', brow: '#1a120e'}],
  kai: ['Kai', {bg: '#f2c14e', skin: SKIN[1], hair: '#111', style: 'buzz', shirt: '#e2322b', cap: '#2f80ed', grin: true, cheeks: '#e07a5f'}],
  ana: ['Ana', {bg: '#5f8a4e', skin: SKIN[5], hair: '#e3c07a', style: 'bob', shirt: '#7a3b69', lip: '#b5465a'}],
  leila: ['Leila', {bg: '#d97ca0', skin: SKIN[7], hair: '#2a1a12', style: 'wavy', shirt: '#1f3a5f', glasses: '#5a2a2a', earrings: '#e8e8e8'}],
  rafael: ['Rafael', {bg: '#3b6fb6', skin: SKIN[3], hair: '#0f0f0f', style: 'curly', shirt: '#e9e4d8', mustache: '#0f0f0f'}],
  jules: ['Jules', {bg: '#c9a227', skin: SKIN[4], hair: '#151515', style: 'buzz', shirt: '#7a1f2b', collar: '#f2ede3', earrings: '#e8e8e8', grin: true}],
  omar: ['Omar', {bg: '#4f7a8a', skin: SKIN[6], hair: '#2a2a2a', style: 'short', shirt: '#d9c08a', beard: '#2a2a2a', mustache: '#2a2a2a', glasses: '#8a6a3a'}]
};

// ---------- fixed covers ----------
const UI = {
  saved: ['Saved tracks', () => {
    const d = lin('liked', [[0, '#3b2a8f'], [1, '#2c9aa0']], 1, 1);
    return [d, rect(0, 0, 300, 300, 'url(#liked)') + path('M150 214 C80 168 70 120 104 100 C126 88 144 100 150 116 C156 100 174 88 196 100 C230 120 220 168 150 214 Z', '#fff')];
  }],
  playlist: ['Empty playlist', () => ['', rect(0, 0, 300, 300, '#2f3a40') + path('M130 92 L200 78 L200 186', 'none', {stroke: '#8fa1a8', 'stroke-width': 10, 'stroke-linejoin': 'round'}) + line(130, 92, 130, 200, '#8fa1a8', 10)
    + ellipse(114, 204, 20, 15, '#8fa1a8') + ellipse(184, 190, 20, 15, '#8fa1a8')]]
};

// ---------- write ----------
// Each song's cover is its album's, and each episode's is its show's: the delivered datasets share one catalog, read
// here (with the example events that publish an episode) so the page needs no call per song or episode.
function songCovers() {
  const root = nodePath.resolve(__dirname, '..'), tracks = {}, episodes = {}, titles = {};
  const read = f => JSON.parse(fs.readFileSync(nodePath.join(root, f), 'utf8'));
  for (const f of ['data/evaluation/seed.json', 'fixtures/minimal.json', 'examples/task-data/seed.json']) {
    const seed = read(f);
    for (const t of seed.tracks) if (ALBUMS[t.album_id]) tracks[t.track_id] = t.album_id;
    for (const e of seed.episodes) if (SHOWS[e.show_id]) episodes[e.episode_id] = e.show_id;
  }
  for (const f of fs.readdirSync(nodePath.join(root, 'examples/events')).sort()) {
    const ev = read('examples/events/' + f);
    if (ev.operation === 'episode.publish' && SHOWS[ev.payload.show_id]) episodes[ev.payload.episode_id] = ev.payload.show_id;
  }
  for (const [id, [title]] of [...Object.entries(ALBUMS), ...Object.entries(SHOWS)]) titles[id] = title;
  const sorted = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  return {tracks: sorted(tracks), episodes: sorted(episodes), titles};
}
function build() {
  const files = new Map(), index = {albums: [], artists: [], shows: [], people: [], ui: []};
  for (const [id, [title, by, draw]] of Object.entries(ALBUMS)) { const [defs, body] = draw(); files.set('albums/' + id + '.svg', doc(300, title + ' by ' + by, defs, body)); index.albums.push(id); }
  for (const [id, [name, draw]] of Object.entries(ARTISTS)) { const [defs, body] = draw(); files.set('artists/' + id + '.svg', doc(300, name, defs, body)); index.artists.push(id); }
  for (const [id, [title, by, draw]] of Object.entries(SHOWS)) { const [defs, body] = draw(); files.set('shows/' + id + '.svg', doc(300, title + ' from ' + by, defs, body)); index.shows.push(id); }
  for (const [id, [name, p]] of Object.entries(PEOPLE)) files.set('people/' + id + '.svg', doc(128, name, '', rect(0, 0, 128, 128, p.bg) + bust(64, 58, 1.18, p)));
  for (const [id, [title, draw]] of Object.entries(UI)) { const [defs, body] = draw(); files.set('ui/' + id + '.svg', doc(300, title, defs, body)); index.ui.push(id); }
  index.people = Object.keys(PEOPLE);
  Object.assign(index, songCovers());
  files.set('index.json', JSON.stringify(index, null, 1) + '\n');
  return files;
}
if (require.main === module) {
  const files = build(), check = process.argv.includes('--check');
  const existing = fs.existsSync(out) ? fs.readdirSync(out, {recursive: true}).filter(f => fs.statSync(nodePath.join(out, f)).isFile()).map(f => f.split(nodePath.sep).join('/')) : [];
  const stale = existing.filter(f => !files.has(f));
  if (check) {
    const differ = [...files].filter(([f, body]) => !fs.existsSync(nodePath.join(out, f)) || fs.readFileSync(nodePath.join(out, f), 'utf8') !== body).map(([f]) => f);
    if (differ.length || stale.length) { console.error('Pictures differ from dev/build-art.cjs: ' + [...differ, ...stale.map(f => f + ' (not generated)')].join(', ')); process.exit(1); }
    console.log('gui/public/img matches dev/build-art.cjs: ' + files.size + ' files.');
  } else {
    for (const f of stale) fs.rmSync(nodePath.join(out, f));
    for (const [f, body] of files) { fs.mkdirSync(nodePath.dirname(nodePath.join(out, f)), {recursive: true}); fs.writeFileSync(nodePath.join(out, f), body); }
    const bytes = [...files.values()].reduce((s, b) => s + Buffer.byteLength(b), 0);
    console.log('Wrote ' + files.size + ' files to gui/public/img (' + bytes + ' bytes).');
  }
}
module.exports = {build};
