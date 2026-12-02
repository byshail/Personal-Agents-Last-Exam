'use strict';
// Figures for the event pictures: musicians with their instruments, players in their kits and fans with scarves.
// A pose is a set of joints in a figure 1 unit tall, feet at the origin, y up; figure() scales it, mirrors it if asked
// and draws limbs as round-capped strokes, a torso, a head with a hairstyle and the instrument in the hands.
const {num, tag, poly, rect, circle, ellipse, path, group, d, shade} = require('./svg.cjs');

// Joints: head, neck, shoulder l/r, elbow l/r, hand l/r, hip, knee l/r, foot l/r ("l" is the figure's left, drawn on the
// viewer's right).
const P = (o) => o;
const POSES = {
  stand: P({head: [0, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.12, 0.64], er: [-0.12, 0.64], hl: [0.12, 0.5], hr: [-0.12, 0.5], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.06, 0], fr: [-0.06, 0]}),
  sing: P({head: [0.01, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.13, 0.7], er: [-0.17, 0.72], hl: [0.04, 0.85], hr: [-0.28, 0.82], hip: [0, 0.5], kl: [0.06, 0.26], kr: [-0.05, 0.26], fl: [0.1, 0], fr: [-0.07, 0]}),
  belt: P({head: [-0.02, 0.92], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.1, 0.68], er: [-0.2, 0.9], hl: [0.03, 0.86], hr: [-0.26, 1.04], hip: [0, 0.5], kl: [0.08, 0.27], kr: [-0.08, 0.25], fl: [0.13, 0], fr: [-0.1, 0]}),
  guitar: P({head: [0.02, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.16, 0.66], er: [-0.1, 0.62], hl: [0.24, 0.6], hr: [-0.02, 0.52], hip: [0, 0.5], kl: [0.07, 0.26], kr: [-0.06, 0.25], fl: [0.12, 0], fr: [-0.09, 0]}),
  rock: P({head: [0.05, 0.87], neck: [0.02, 0.8], sl: [0.11, 0.77], sr: [-0.07, 0.78], el: [0.18, 0.62], er: [-0.08, 0.6], hl: [0.26, 0.58], hr: [-0.01, 0.5], hip: [0, 0.48], kl: [0.15, 0.27], kr: [-0.12, 0.25], fl: [0.2, 0], fr: [-0.18, 0]}),
  keys: P({head: [0, 0.9], neck: [0, 0.82], sl: [0.09, 0.79], sr: [-0.09, 0.79], el: [0.14, 0.63], er: [-0.14, 0.63], hl: [0.1, 0.55], hr: [-0.1, 0.55], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.06, 0], fr: [-0.06, 0]}),
  violin: P({head: [0.02, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.17, 0.76], er: [-0.17, 0.7], hl: [0.25, 0.82], hr: [-0.06, 0.78], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.07, 0], fr: [-0.06, 0]}),
  seated: P({head: [0, 0.72], neck: [0, 0.64], sl: [0.09, 0.61], sr: [-0.09, 0.61], el: [0.15, 0.47], er: [-0.16, 0.46], hl: [0.1, 0.38], hr: [-0.2, 0.36], hip: [0, 0.32], kl: [0.14, 0.32], kr: [-0.14, 0.32], fl: [0.16, 0], fr: [-0.15, 0]}),
  drums: P({head: [0, 0.72], neck: [0, 0.64], sl: [0.09, 0.61], sr: [-0.09, 0.61], el: [0.2, 0.55], er: [-0.2, 0.6], hl: [0.28, 0.48], hr: [-0.26, 0.72], hip: [0, 0.32], kl: [0.14, 0.32], kr: [-0.14, 0.32], fl: [0.16, 0], fr: [-0.15, 0]}),
  conduct: P({head: [0, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.22, 0.9], er: [-0.2, 0.86], hl: [0.3, 1.02], hr: [-0.3, 0.98], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.06, 0], fr: [-0.06, 0]}),
  horn: P({head: [0.02, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.17, 0.74], er: [-0.02, 0.7], hl: [0.12, 0.86], hr: [0.05, 0.84], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.07, 0], fr: [-0.06, 0]}),
  hold: P({head: [0, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.14, 0.66], er: [-0.14, 0.66], hl: [0.06, 0.68], hr: [-0.06, 0.68], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.06, 0], fr: [-0.06, 0]}),
  dj: P({head: [0.03, 0.9], neck: [0, 0.82], sl: [0.09, 0.79], sr: [-0.09, 0.79], el: [0.2, 0.82], er: [-0.15, 0.62], hl: [0.1, 0.92], hr: [-0.1, 0.56], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.06, 0], fr: [-0.06, 0]}),
  // Players.
  kick: P({head: [-0.04, 0.9], neck: [-0.03, 0.82], sl: [0.07, 0.8], sr: [-0.12, 0.78], el: [0.2, 0.74], er: [-0.24, 0.7], hl: [0.32, 0.72], hr: [-0.32, 0.6], hip: [-0.02, 0.5], kl: [0.08, 0.3], kr: [-0.1, 0.27], fl: [0.28, 0.2], fr: [-0.08, 0]}),
  run: P({head: [0.06, 0.88], neck: [0.04, 0.8], sl: [0.12, 0.77], sr: [-0.04, 0.78], el: [0.2, 0.64], er: [-0.14, 0.7], hl: [0.16, 0.56], hr: [-0.2, 0.82], hip: [0, 0.48], kl: [0.16, 0.32], kr: [-0.1, 0.24], fl: [0.12, 0.08], fr: [-0.26, 0.12]}),
  header: P({head: [0.02, 1.02], neck: [0.01, 0.94], sl: [0.1, 0.91], sr: [-0.08, 0.91], el: [0.22, 0.98], er: [-0.2, 0.96], hl: [0.3, 1.06], hr: [-0.28, 1.02], hip: [0, 0.62], kl: [0.08, 0.42], kr: [-0.1, 0.4], fl: [0.04, 0.16], fr: [-0.16, 0.2]}),
  dive: P({head: [0.42, 0.62], neck: [0.34, 0.6], sl: [0.32, 0.66], sr: [0.34, 0.54], el: [0.5, 0.72], er: [0.52, 0.6], hl: [0.64, 0.78], hr: [0.66, 0.66], hip: [0.06, 0.48], kl: [-0.14, 0.5], kr: [-0.12, 0.4], fl: [-0.32, 0.54], fr: [-0.3, 0.38]}),
  cheer: P({head: [0, 0.91], neck: [0, 0.83], sl: [0.09, 0.8], sr: [-0.09, 0.8], el: [0.18, 0.95], er: [-0.18, 0.95], hl: [0.16, 1.1], hr: [-0.16, 1.1], hip: [0, 0.5], kl: [0.05, 0.26], kr: [-0.05, 0.26], fl: [0.06, 0], fr: [-0.06, 0]}),
};
const HAIR = ['short', 'long', 'bun', 'curly', 'bald', 'cap', 'bob', 'mohawk', 'beanie', 'ponytail'];

// A figure: pose name, x and y of the feet on the picture, height in pixels, colours, hairstyle, instrument.
function figure({pose, x, y, h, skin = '#c58c64', hair = '#2b1d14', top = '#22303a', bottom = '#1a1a22', style = 'short', flip = false, instrument = null, kit = null, lit = null}) {
  const J = POSES[pose], s = flip ? -1 : 1, at = k => [x + J[k][0] * h * s, y - J[k][1] * h];
  const limb = (pts, w, colour) => path('M' + pts.map(p => num(p[0]) + ' ' + num(p[1])).join('L'), {fill: 'none', stroke: colour, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'});
  const out = [];
  const head = at('head'), r = h * 0.062;
  // Legs, torso, arms (the far arm first), then the head, the hair and the instrument.
  out.push(limb([at('hip'), at('kr'), at('fr')], h * 0.085, shade(bottom, -0.15)), limb([at('hip'), at('kl'), at('fl')], h * 0.085, bottom));
  out.push(limb([at('fr'), [at('fr')[0] - h * 0.04 * s, at('fr')[1]]], h * 0.05, '#111'), limb([at('fl'), [at('fl')[0] + h * 0.04 * s, at('fl')[1]]], h * 0.05, '#111'));
  const [sl, sr, hp] = [at('sl'), at('sr'), at('hip')];
  out.push(poly([[sr[0] - h * 0.02 * s, sr[1]], [sl[0] + h * 0.02 * s, sl[1]], [hp[0] + h * 0.075 * s, hp[1] + h * 0.02], [hp[0] - h * 0.075 * s, hp[1] + h * 0.02]], {fill: top}));
  if (kit) out.push(...kit(sl, sr, hp, h, s));
  out.push(limb([at('sr'), at('er'), at('hr')], h * 0.055, shade(top, -0.18)), circle(...at('hr'), h * 0.03, {fill: skin}));
  if (instrument) out.push(instrument(at, h, s));
  out.push(limb([at('sl'), at('el'), at('hl')], h * 0.055, top), circle(...at('hl'), h * 0.03, {fill: skin}));
  out.push(limb([at('neck'), [head[0], head[1] + r * 0.5]], h * 0.04, skin), circle(head[0], head[1], r, {fill: skin}));
  out.push(hairOf(style, head, r, hair, s));
  if (lit) out.push(path(d('M', head[0] + r * 0.2 * s, head[1] - r, 'A', r, r, 0, 0, s > 0 ? 1 : 0, head[0] + r * s, head[1] + r * 0.2), {fill: 'none', stroke: lit, 'stroke-width': h * 0.012, opacity: 0.8}));
  return group({}, out);
}
function hairOf(style, [hx, hy], r, colour, s) {
  const cap = (k = 1.05) => path(d('M', hx - r * k, hy, 'A', r * k, r * k, 0, 0, 1, hx + r * k, hy, 'Z'), {fill: colour});
  switch (style) {
    case 'bald': return '';
    case 'short': return cap();
    case 'long': return group({}, cap(1.1), rect(hx - r * 1.1, hy - r * 0.1, r * 0.55, r * 2.1, {fill: colour, rx: r * 0.2}), rect(hx + r * 0.55, hy - r * 0.1, r * 0.55, r * 2.1, {fill: colour, rx: r * 0.2}));
    case 'bun': return group({}, cap(), circle(hx - r * 0.2 * s, hy - r * 1.15, r * 0.48, {fill: colour}));
    case 'curly': return group({}, ...[-0.8, -0.3, 0.3, 0.8, -0.55, 0.55, 0].map((k, i) => circle(hx + k * r, hy - r * (i < 4 ? 0.65 : 1.0) + (i === 6 ? -r * 0.15 : 0), r * 0.5, {fill: colour})));
    case 'cap': return group({}, cap(), rect(hx - r * (s > 0 ? 0.2 : 1.6), hy - r * 0.35, r * 1.8, r * 0.3, {fill: colour, rx: r * 0.15}));
    case 'bob': return group({}, cap(1.12), rect(hx - r * 1.12, hy - r * 0.1, r * 2.24, r * 1.05, {fill: colour, rx: r * 0.35}), circle(hx, hy + r * 0.25, r * 0.78, {fill: 'none'}));
    case 'mohawk': return rect(hx - r * 0.2, hy - r * 1.55, r * 0.4, r * 0.9, {fill: colour, rx: r * 0.18});
    case 'beanie': return group({}, cap(1.12), rect(hx - r * 1.12, hy - r * 0.25, r * 2.24, r * 0.3, {fill: shade(colour, -0.2)}), circle(hx, hy - r * 1.15, r * 0.25, {fill: colour}));
    case 'ponytail': return group({}, cap(), path(d('M', hx - r * 0.9 * s, hy - r * 0.4, 'Q', hx - r * 2 * s, hy + r * 0.2, hx - r * 1.3 * s, hy + r * 1.4), {fill: 'none', stroke: colour, 'stroke-width': r * 0.55, 'stroke-linecap': 'round'}));
    default: return cap();
  }
}

// Instruments, drawn from the figure's joints (at) and height (h); s is the mirror sign.
const wood = '#8a4b22', brass = '#d7a740';
const INSTRUMENTS = {
  mic: colour => (at, h, s) => {const [x, y] = at('hl'); return group({}, rect(x - h * 0.012, y - h * 0.045, h * 0.024, h * 0.07, {fill: '#333', rx: h * 0.01}), circle(x, y - h * 0.05, h * 0.022, {fill: colour || '#888'}));},
  standMic: () => (at, h, s) => {const [hx, hy] = at('head'), x = hx + h * 0.13 * s, fy = at('fl')[1]; return group({}, path(d('M', x, fy, 'L', x, hy + h * 0.05, 'L', hx + h * 0.07 * s, hy + h * 0.02), {fill: 'none', stroke: '#555', 'stroke-width': h * 0.012}), circle(hx + h * 0.065 * s, hy + h * 0.015, h * 0.02, {fill: '#999'}), path(d('M', x - h * 0.08, fy, 'L', x, fy - h * 0.04, 'L', x + h * 0.08, fy), {fill: 'none', stroke: '#555', 'stroke-width': h * 0.01}));},
  guitar: colour => (at, h, s) => {
    const [bx, by] = at('hr'), [nx, ny] = at('hl'), cx = bx + h * 0.01 * s, cy = by + h * 0.04;
    return group({}, path(d('M', cx, cy, 'L', nx + h * 0.06 * s, ny - h * 0.04), {stroke: '#3a2a1c', 'stroke-width': h * 0.025, 'stroke-linecap': 'round'}),
      ellipse(cx - h * 0.02 * s, cy + h * 0.03, h * 0.085, h * 0.07, {fill: colour}), ellipse(cx + h * 0.045 * s, cy - h * 0.01, h * 0.06, h * 0.052, {fill: colour}), circle(cx + h * 0.01 * s, cy + h * 0.01, h * 0.018, {fill: '#1b120c'}));
  },
  bass: colour => (at, h, s) => {
    const [bx, by] = at('hr'), [nx, ny] = at('hl'), cx = bx, cy = by + h * 0.05;
    return group({}, path(d('M', cx, cy, 'L', nx + h * 0.12 * s, ny - h * 0.07), {stroke: '#2a2018', 'stroke-width': h * 0.022, 'stroke-linecap': 'round'}),
      path(d('M', cx - h * 0.08 * s, cy + h * 0.08, 'Q', cx - h * 0.1 * s, cy - h * 0.06, cx + h * 0.04 * s, cy - h * 0.05, 'Q', cx + h * 0.1 * s, cy + h * 0.02, cx + h * 0.02 * s, cy + h * 0.1, 'Z'), {fill: colour}));
  },
  banjo: () => (at, h, s) => {
    const [bx, by] = at('hr'), [nx, ny] = at('hl'), cx = bx, cy = by + h * 0.035;
    return group({}, path(d('M', cx, cy, 'L', nx + h * 0.08 * s, ny - h * 0.05), {stroke: '#5a3a22', 'stroke-width': h * 0.02, 'stroke-linecap': 'round'}),
      circle(cx, cy, h * 0.075, {fill: '#efe6d2', stroke: '#b9a27a', 'stroke-width': h * 0.012}));
  },
  violin: () => (at, h, s) => {
    const [vx, vy] = at('hl'), [bx, by] = at('hr'), [hx, hy] = at('head'), cx = (vx + hx) / 2, cy = (vy + hy) / 2 + h * 0.02;
    return group({}, ellipse(cx, cy, h * 0.065, h * 0.035, {fill: wood, transform: 'rotate(' + num(-20 * s) + ' ' + num(cx) + ' ' + num(cy) + ')'}),
      path(d('M', cx, cy, 'L', vx + h * 0.03 * s, vy - h * 0.01), {stroke: '#2a1a10', 'stroke-width': h * 0.012}),
      path(d('M', bx - h * 0.05 * s, by + h * 0.07, 'L', bx + h * 0.2 * s, by - h * 0.06), {stroke: '#d9cfae', 'stroke-width': h * 0.006}));
  },
  cello: () => (at, h, s) => {
    const [kx, ky] = at('kl'), [kx2] = at('kr'), cx = (kx + kx2) / 2, cy = ky - h * 0.04, [bx, by] = at('hr');
    return group({}, path(d('M', cx, cy - h * 0.42, 'L', cx, cy + h * 0.28), {stroke: '#2a1a10', 'stroke-width': h * 0.014}),
      path(d('M', cx - h * 0.1, cy + h * 0.16, 'Q', cx - h * 0.13, cy, cx - h * 0.07, cy - h * 0.06, 'Q', cx - h * 0.1, cy - h * 0.18, cx, cy - h * 0.2, 'Q', cx + h * 0.1, cy - h * 0.18, cx + h * 0.07, cy - h * 0.06, 'Q', cx + h * 0.13, cy, cx + h * 0.1, cy + h * 0.16, 'Z'), {fill: wood}),
      path(d('M', bx - h * 0.12 * s, by - h * 0.02, 'L', bx + h * 0.16 * s, by + h * 0.04), {stroke: '#d9cfae', 'stroke-width': h * 0.007}));
  },
  accordion: colour => (at, h, s) => {
    const [ax, ay] = at('hl'), [bx, by] = at('hr'), x0 = Math.min(ax, bx), w = Math.abs(ax - bx), y = Math.min(ay, by) - h * 0.06;
    return group({}, rect(x0, y, w, h * 0.16, {fill: colour}), ...[0.2, 0.4, 0.6, 0.8].map(k => rect(x0 + w * k - h * 0.004, y, h * 0.008, h * 0.16, {fill: '#00000055'})), rect(x0 - h * 0.02, y, h * 0.03, h * 0.16, {fill: '#f2efe6'}));
  },
  keys: colour => (at, h, s) => {
    const [x, y] = at('hl'), [x2] = at('hr'), cx = (x + x2) / 2, top = y + h * 0.01;
    return group({}, rect(cx - h * 0.3, top, h * 0.6, h * 0.06, {fill: colour || '#1c1c22', rx: h * 0.01}), rect(cx - h * 0.28, top + h * 0.008, h * 0.56, h * 0.022, {fill: '#f4f4f0'}),
      path(d('M', cx - h * 0.22, top + h * 0.06, 'L', cx - h * 0.26, top + h * 0.5, 'M', cx + h * 0.22, top + h * 0.06, 'L', cx + h * 0.26, top + h * 0.5), {stroke: '#333', 'stroke-width': h * 0.015}));
  },
  piano: () => (at, h, s) => {
    const [x, y] = at('hl'), top = y - h * 0.02;
    return group({}, path(d('M', x - h * 0.05 * s, top - h * 0.02, 'L', x + h * 0.62 * s, top - h * 0.02, 'Q', x + h * 0.66 * s, top - h * 0.3, x + h * 0.25 * s, top - h * 0.32, 'L', x - h * 0.05 * s, top - h * 0.12, 'Z'), {fill: '#0e0e12'}),
      rect(Math.min(x - h * 0.05 * s, x + h * 0.62 * s), top - h * 0.02, h * 0.67, h * 0.05, {fill: '#15151a'}), rect(Math.min(x, x + h * 0.3 * s), top - h * 0.015, h * 0.3, h * 0.015, {fill: '#efefe8'}),
      path(d('M', x + h * 0.02 * s, top + h * 0.03, 'L', x + h * 0.02 * s, top + h * 0.38, 'M', x + h * 0.55 * s, top + h * 0.03, 'L', x + h * 0.55 * s, top + h * 0.38), {stroke: '#0e0e12', 'stroke-width': h * 0.025}));
  },
  drums: colour => (at, h, s) => {
    const [fx, fy] = at('fl'), [fx2] = at('fr'), cx = (fx + fx2) / 2;
    return group({},
      ellipse(cx, fy - h * 0.16, h * 0.16, h * 0.16, {fill: colour || '#b33a3a', stroke: '#ddd', 'stroke-width': h * 0.012}), circle(cx, fy - h * 0.16, h * 0.08, {fill: '#f4efe6', opacity: 0.9}),
      ellipse(cx + h * 0.24 * s, fy - h * 0.3, h * 0.08, h * 0.03, {fill: '#ddd'}), rect(cx + h * 0.17 * s - h * 0.07, fy - h * 0.3, h * 0.14, h * 0.08, {fill: colour || '#b33a3a'}),
      path(d('M', cx - h * 0.3 * s, fy, 'L', cx - h * 0.3 * s, fy - h * 0.55), {stroke: '#999', 'stroke-width': h * 0.01}), ellipse(cx - h * 0.3 * s, fy - h * 0.55, h * 0.12, h * 0.02, {fill: brass}),
      path(d('M', cx + h * 0.36 * s, fy, 'L', cx + h * 0.36 * s, fy - h * 0.5), {stroke: '#999', 'stroke-width': h * 0.01}), ellipse(cx + h * 0.36 * s, fy - h * 0.5, h * 0.1, h * 0.018, {fill: brass}));
  },
  trumpet: () => (at, h, s) => {
    const [x, y] = at('hl'), [hx, hy] = at('head');
    return group({}, path(d('M', hx + h * 0.04 * s, hy + h * 0.01, 'L', x + h * 0.18 * s, y - h * 0.02), {stroke: brass, 'stroke-width': h * 0.018}),
      path(d('M', x + h * 0.16 * s, y - h * 0.05, 'L', x + h * 0.26 * s, y - h * 0.085, 'L', x + h * 0.26 * s, y + h * 0.045, 'L', x + h * 0.16 * s, y + h * 0.01, 'Z'), {fill: brass}));
  },
  baton: () => (at, h, s) => {const [x, y] = at('hl'); return path(d('M', x, y, 'L', x + h * 0.12 * s, y + h * 0.08), {stroke: '#f4f4f0', 'stroke-width': h * 0.008});},
  folder: () => (at, h, s) => {const [x, y] = at('hl'), [x2] = at('hr'); return rect(Math.min(x, x2) - h * 0.02, y - h * 0.07, Math.abs(x - x2) + h * 0.04, h * 0.09, {fill: '#1b1b1f'});},
  decks: () => (at, h, s) => {
    const [x, y] = at('hr'), top = y + h * 0.02;
    return group({}, rect(x - h * 0.35, top, h * 0.75, h * 0.08, {fill: '#202028', rx: h * 0.01}), circle(x - h * 0.18, top + h * 0.02, h * 0.06, {fill: '#0b0b0e', stroke: '#4fd2ff', 'stroke-width': h * 0.006}),
      circle(x + h * 0.2, top + h * 0.02, h * 0.06, {fill: '#0b0b0e', stroke: '#ff4fa3', 'stroke-width': h * 0.006}), rect(x - h * 0.33, top + h * 0.08, h * 0.71, h * 0.42, {fill: '#15151c'}));
  },
  headphones: () => (at, h, s) => {const [hx, hy] = at('head'); return path(d('M', hx - h * 0.065, hy, 'A', h * 0.068, h * 0.07, 0, 0, 1, hx + h * 0.065, hy), {fill: 'none', stroke: '#111', 'stroke-width': h * 0.014});},
  scarf: colours => (at, h, s) => {
    const [a, b] = [at('hl'), at('hr')], n = 7, out = [];
    for (let i = 0; i < n; i++) {const t0 = i / n, t1 = (i + 1) / n, sag = k => Math.sin(k * Math.PI) * h * 0.05; out.push(poly([[a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - sag(t0)], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - sag(t1)], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - sag(t1) + h * 0.05], [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - sag(t0) + h * 0.05]], {fill: colours[i % colours.length]}));}
    return group({}, out);
  },
  ball: () => (at, h, s) => {const [x, y] = at('fl'); return group({}, circle(x + h * 0.07 * s, y - h * 0.03, h * 0.045, {fill: '#f8f8f4', stroke: '#222', 'stroke-width': h * 0.006}), circle(x + h * 0.07 * s, y - h * 0.03, h * 0.016, {fill: '#222'}));},
};
// A football kit: shirt colour with a stripe or a sash, shorts and socks are given as top/bottom.
const shirt = (colour, trim, style) => (sl, sr, hp, h, s) => {
  if (style === 'sash') return [poly([[sl[0], sl[1]], [sl[0] - h * 0.05 * s, sl[1]], [hp[0] - h * 0.07 * s, hp[1] + h * 0.02], [hp[0] - h * 0.02 * s, hp[1] + h * 0.02]], {fill: trim})];
  if (style === 'stripes') return [-0.04, 0.02].map(k => rect(hp[0] + k * h - h * 0.012, Math.min(sl[1], sr[1]), h * 0.024, hp[1] - Math.min(sl[1], sr[1]) + h * 0.02, {fill: trim}));
  if (style === 'hoops') return [0.12, 0.2].map(k => rect(sr[0] - h * 0.02 * s, sl[1] + k * h, sl[0] - sr[0] + h * 0.04 * s, h * 0.035, {fill: trim}));
  return [rect(sr[0] - h * 0.02, sl[1] - h * 0.005, Math.abs(sl[0] - sr[0]) + h * 0.04, h * 0.03, {fill: trim})];
};
const SKINS = ['#8d5a3b', '#c58c64', '#e2b48f', '#5b3a29', '#f0c9a8', '#a8714a', '#6e4630', '#d9a27c'];
const HAIRS = ['#1d1a18', '#4a3426', '#a87b4f', '#2b2b2b', '#c9a15a', '#7a3b1e', '#d8d0c4', '#101010'];
module.exports = {figure, POSES, HAIR, INSTRUMENTS, shirt, SKINS, HAIRS};
