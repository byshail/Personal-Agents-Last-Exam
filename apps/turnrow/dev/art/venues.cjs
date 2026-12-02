'use strict';
// Each venue from outside, as an event page shows the venue: Wexley Pavilion's glass drum at dusk, Brannock Field on
// the harbour under its floodlights, Orrin Hall's columned front with its marquee.
const {rng, tag, poly, rect, circle, ellipse, path, group, d, linear, radial, svg, shade} = require('./svg.cjs');
const {figure, SKINS, HAIRS, HAIR} = require('./people.cjs');

const W = 640, H = 360;
const people = (r, y, n, x0 = 20, x1 = W - 20, h = 46) => Array.from({length: n}, () => figure({pose: r.pick(['stand', 'hold', 'run']), x: r.range(x0, x1), y: y + r.range(-4, 6), h: h + r.range(-6, 6),
  skin: r.pick(SKINS), hair: r.pick(HAIRS), style: r.pick(HAIR), top: r.pick(['#1f5f8b', '#e8603c', '#2b2f38', '#d9d4c7', '#6a4c93', '#2a9d8f']), bottom: r.pick(['#1a1a22', '#2b2f38', '#4a3b2e']), flip: r() < 0.5}));
const tree = (x, y, s, c) => group({}, rect(x - s * 0.06, y - s * 0.5, s * 0.12, s * 0.5, {fill: '#4a3426'}), circle(x, y - s * 0.7, s * 0.34, {fill: c}), circle(x - s * 0.2, y - s * 0.56, s * 0.24, {fill: shade(c, -0.1)}), circle(x + s * 0.22, y - s * 0.58, s * 0.26, {fill: shade(c, 0.08)}));
const label = (x, y, size, colour, value) => tag('text', {x, y, 'font-family': 'Helvetica, Arial, sans-serif', 'font-weight': 700, 'font-size': size, fill: colour, 'text-anchor': 'middle', 'letter-spacing': 3}, value);

const VENUES = {
  'venue-wexley-pavilion': r => ({
    defs: [linear('sky', [[0, '#20264f'], [0.6, '#b0567a'], [1, '#f3a65f']]), linear('glass', [[0, '#9fd8ff', 0.9], [1, '#2a3f7a', 0.9]]), radial('glow', [[0, '#ffe9b0', 0.8], [1, '#ffe9b0', 0]])],
    body: [rect(0, 0, W, H, {fill: 'url(#sky)'}),
      ...Array.from({length: 7}, (_, i) => rect(i * 96 - 10, 170 - (i * 37 % 60), 70, 110 + (i * 37 % 60), {fill: '#2a2c48', opacity: 0.6})),
      ellipse(320, 140, 250, 46, {fill: '#d8dde6'}), rect(70, 140, 500, 120, {fill: 'url(#glass)'}), ellipse(320, 260, 250, 30, {fill: '#1c2240'}),
      ...Array.from({length: 13}, (_, i) => rect(86 + i * 37, 146, 3, 112, {fill: '#e8eef6', opacity: 0.7})), rect(70, 196, 500, 3, {fill: '#e8eef6', opacity: 0.6}),
      ...Array.from({length: 24}, () => circle(r.range(90, 550), r.range(150, 250), r.range(2, 5), {fill: '#ffe9b0', opacity: r.range(0.4, 0.9)})),
      rect(230, 222, 180, 44, {fill: '#14182e'}), rect(210, 214, 220, 10, {fill: '#e8603c'}), label(320, 208, 15, '#ffffff', 'WEXLEY PAVILION'),
      circle(320, 244, 90, {fill: 'url(#glow)'}), rect(0, 280, W, 80, {fill: '#3a3e52'}), rect(0, 280, W, 4, {fill: '#5a5f78'}),
      tree(40, 300, 90, '#2f5a3a'), tree(600, 300, 100, '#2f5a3a'), ...people(r, 335, 14)],
  }),
  'venue-brannock-field': r => ({
    defs: [linear('sky', [[0, '#0a1430'], [1, '#2b4677']]), radial('flood', [[0, '#fff8dc', 0.9], [1, '#fff8dc', 0]]), linear('sea', [[0, '#1a2f55'], [1, '#0b1630']])],
    body: [rect(0, 0, W, H, {fill: 'url(#sky)'}), ...Array.from({length: 30}, () => circle(r.range(0, W), r.range(0, 90), r.range(0.5, 1.3), {fill: '#ffffff', opacity: r.range(0.3, 0.8)})),
      rect(0, 250, W, 110, {fill: 'url(#sea)'}), ...Array.from({length: 18}, () => rect(r.range(0, W), r.range(262, 350), r.range(20, 60), 1.5, {fill: '#ffd98a', opacity: 0.35})),
      path(d('M', 60, 250, 'L', 60, 150, 'L', 150, 142, 'M', 60, 165, 'L', 120, 158), {stroke: '#33476b', 'stroke-width': 6, fill: 'none'}),
      ellipse(330, 215, 250, 70, {fill: '#c9ced2'}), path(d('M', 80, 215, 'L', 90, 250, 'Q', 330, 300, 570, 250, 'L', 580, 215, 'Z'), {fill: '#8e979e'}),
      ellipse(330, 208, 232, 58, {fill: '#1f5f8b'}), ellipse(330, 206, 170, 36, {fill: '#3f8f47'}), path(d('M', 330, 172, 'L', 330, 240), {stroke: '#ffffff', 'stroke-width': 1.5, opacity: 0.8}),
      ...[110, 220, 440, 550].map(x => group({}, path(d('M', x, 245, 'L', x, 90), {stroke: '#7a838a', 'stroke-width': 5}), rect(x - 22, 78, 44, 16, {fill: '#fffbe6', rx: 2}), circle(x, 86, 70, {fill: 'url(#flood)'}))),
      rect(250, 236, 160, 22, {fill: '#14232b'}), label(330, 252, 13, '#f4efe6', 'BRANNOCK FIELD'),
      rect(0, 298, W, 62, {fill: '#2b3140'}), path(d('M', 0, 300, 'L', W, 300), {stroke: '#3a4a6a', 'stroke-width': 4}), ...people(r, 345, 10, 20, W - 20, 40)],
  }),
  'venue-orrin-hall': r => ({
    defs: [linear('sky', [[0, '#3b4f7a'], [1, '#c99a74']]), linear('stone', [[0, '#e9dfcc'], [1, '#c8b897']]), radial('lamp', [[0, '#ffe9b0', 0.9], [1, '#ffe9b0', 0]])],
    body: [rect(0, 0, W, H, {fill: 'url(#sky)'}), rect(0, 150, 70, 160, {fill: '#6b5a4e'}), rect(570, 130, 70, 180, {fill: '#5e4f45'}),
      poly([[110, 110], [320, 40], [530, 110]], {fill: 'url(#stone)'}), poly([[140, 104], [320, 54], [500, 104]], {fill: '#d8cbb0'}), rect(110, 108, 420, 16, {fill: '#d8cbb0'}),
      rect(120, 124, 400, 150, {fill: 'url(#stone)'}), ...[150, 215, 280, 345, 410, 475].map(x => group({}, rect(x, 132, 22, 134, {fill: '#f3ecdc'}), rect(x - 4, 128, 30, 8, {fill: '#d8cbb0'}), rect(x - 4, 262, 30, 8, {fill: '#d8cbb0'}))),
      ...[183, 248, 313, 378, 443].map(x => group({}, rect(x, 190, 24, 76, {fill: '#3a2a22'}), path(d('M', x, 190, 'A', 12, 12, 0, 0, 1, x + 24, 190), {fill: '#3a2a22'}), rect(x + 3, 196, 18, 60, {fill: '#ffd98a', opacity: 0.55}))),
      rect(200, 150, 240, 34, {fill: '#7a0f1c'}), label(320, 173, 16, '#f6e3a1', 'ORRIN HALL'),
      ...Array.from({length: 22}, (_, i) => circle(206 + i * 10.5, 154, 2, {fill: '#ffe9b0'})), ...Array.from({length: 22}, (_, i) => circle(206 + i * 10.5, 180, 2, {fill: '#ffe9b0'})),
      ...[0, 1, 2].map(i => rect(100 - i * 12, 274 + i * 9, 440 + i * 24, 9, {fill: shade('#c8b897', -0.08 * i)})),
      rect(0, 301, W, 59, {fill: '#4c4743'}), ...[40, 600].map(x => group({}, rect(x - 2, 230, 4, 72, {fill: '#1c1c1c'}), circle(x, 226, 8, {fill: '#ffe9b0'}), circle(x, 226, 40, {fill: 'url(#lamp)'}))),
      ...people(r, 340, 9, 60, W - 60, 44)],
  }),
};
function venueArt(venue) {
  const {defs, body} = VENUES[venue.venue_id](rng('venue|' + venue.venue_id));
  return {svg: svg(W, H, venue.name + ' from outside', defs, body)};
}
module.exports = {venueArt};
