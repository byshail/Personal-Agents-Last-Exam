'use strict';
// Small helpers shared by the artwork modules: a seeded random source, colour mixing, number formatting and SVG
// elements. Every picture is plain SVG with presentation attributes only (no <style>, no style=), because the Host's
// Content-Security-Policy applies to the SVG files too.

// xorshift32 seeded from a string, so a record's picture depends only on its ID and the fixed seed.
function rng(...keys) {
  let h = 2166136261 >>> 0;
  for (const c of keys.join('|') + '|kinodex-art-20261202') { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  if (!h) h = 1;
  const next = () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
  next.int = n => Math.floor(next() * n);
  next.pick = xs => xs[Math.floor(next() * xs.length)];
  next.range = (a, b) => a + next() * (b - a);
  return next;
}

// One decimal is enough at these sizes and keeps the files small.
const n = v => { const r = Math.round(v * 10) / 10; return Object.is(r, -0) ? '0' : String(r); };
const pts = list => list.map(([x, y]) => n(x) + ',' + n(y)).join(' ');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const hex = c => { const v = parseInt(c.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const shade = (c, t) => t < 0 ? mix(c, '#000000', -t) : mix(c, '#ffffff', t);

// Attributes in a fixed order; numbers are rounded.
function attrs(a) {
  return Object.entries(a).filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ' ' + k + '="' + (typeof v === 'number' ? n(v) : esc(v)) + '"').join('');
}
const tag = (name, a = {}, body) => body === undefined ? '<' + name + attrs(a) + '/>' : '<' + name + attrs(a) + '>' + body + '</' + name + '>';
const rect = (x, y, w, h, fill, extra = {}) => tag('rect', {x, y, width: w, height: h, fill, ...extra});
const circle = (cx, cy, r, fill, extra = {}) => tag('circle', {cx, cy, r, fill, ...extra});
const ellipse = (cx, cy, rx, ry, fill, extra = {}) => tag('ellipse', {cx, cy, rx, ry, fill, ...extra});
const poly = (list, fill, extra = {}) => tag('polygon', {points: pts(list), fill, ...extra});
const line = (x1, y1, x2, y2, stroke, w = 1, extra = {}) => tag('line', {x1, y1, x2, y2, stroke, 'stroke-width': w, ...extra});
const path = (d, fill, extra = {}) => tag('path', {d, fill, ...extra});
const group = (body, a = {}) => tag('g', a, body);
// A motif drawn in a local 100-unit box, placed at (x, y) and scaled by s; flip mirrors it.
const place = (body, x, y, s, flip = false, rot = 0) =>
  '<g transform="translate(' + n(x) + ' ' + n(y) + ')' + (rot ? ' rotate(' + n(rot) + ')' : '') + ' scale(' + n(flip ? -s : s) + ' ' + n(s) + ')">' + body + '</g>';

function linear(id, stops, {x1 = 0, y1 = 0, x2 = 0, y2 = 1} = {}) {
  return tag('linearGradient', {id, x1, y1, x2, y2}, stops.map(([o, c, op]) => tag('stop', {offset: o, 'stop-color': c, 'stop-opacity': op})).join(''));
}
function radial(id, stops, {cx = 0.5, cy = 0.5, r = 0.5} = {}) {
  return tag('radialGradient', {id, cx, cy, r}, stops.map(([o, c, op]) => tag('stop', {offset: o, 'stop-color': c, 'stop-opacity': op})).join(''));
}
const svg = (w, h, defs, body, label) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>' +
  (defs ? '<defs>' + defs + '</defs>' : '') + body + '</svg>\n';

// Text: a rough width model for wrapping a title into lines that fit a box.
const WIDTH = {serif: 0.56, sans: 0.6, heavy: 0.68, condensed: 0.44, mono: 0.62, round: 0.6, script: 0.5, slab: 0.62};
function wrap(text, size, maxWidth, style, caps = false) {
  const words = String(text).split(/\s+/), lines = [], k = (WIDTH[style] || 0.6) * (caps ? 1.22 : 1);
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (cur && next.length * size * k > maxWidth) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}
// The largest size (up to max) at which the text fits in at most maxLines lines.
function fit(text, maxWidth, style, {max = 64, min = 14, maxLines = 3, caps = false} = {}) {
  const k = (WIDTH[style] || 0.6) * (caps ? 1.22 : 1);
  for (let size = max; size >= min; size -= 2) {
    const lines = wrap(text, size, maxWidth, style, caps);
    if (lines.length <= maxLines && lines.every(l => l.length * size * k <= maxWidth)) return {size, lines};
  }
  return {size: min, lines: wrap(text, min, maxWidth, style, caps)};
}
const FONTS = {
  serif: "Georgia, 'Times New Roman', serif", sans: "'Helvetica Neue', Arial, sans-serif", heavy: "'Arial Black', 'Helvetica Neue', Arial, sans-serif",
  condensed: "'Arial Narrow', 'Helvetica Neue Condensed', Impact, sans-serif", mono: "'Courier New', Courier, monospace",
  round: "'Trebuchet MS', 'Verdana', sans-serif", script: "'Brush Script MT', 'Snell Roundhand', cursive", slab: "Rockwell, 'Courier New', serif"
};
function text(str, x, y, {size = 16, style = 'sans', fill = '#fff', anchor = 'middle', weight, spacing, italic, opacity} = {}) {
  return tag('text', {x, y, 'font-family': FONTS[style], 'font-size': size, 'font-weight': weight || (style === 'heavy' ? 900 : undefined), 'font-style': italic ? 'italic' : undefined,
    'letter-spacing': spacing, 'text-anchor': anchor, fill, opacity}, esc(str));
}

module.exports = {rng, n, pts, esc, mix, shade, hex, tag, rect, circle, ellipse, poly, line, path, group, place, linear, radial, svg, wrap, fit, text, FONTS};
