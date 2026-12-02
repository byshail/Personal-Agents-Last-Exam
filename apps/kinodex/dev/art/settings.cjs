'use strict';
// Backdrops: the place a picture is set in. Each draws a full W x H frame and returns the horizon line, so motifs
// can stand on it. ids keeps gradient IDs unique inside one file.
const {rect, circle, ellipse, poly, path, line, linear, radial, mix, shade} = require('./svg.cjs');

// Palettes: sky top and bottom, ground, and the motif colours.
const P = {
  dusk: {sky: ['#2b2350', '#f0a35e'], ground: '#3a2a3a', ink: '#1b1424', mid: '#6a4a6a', dark: '#2a1c2a', accent: '#f26b4f', light: '#f6d7b0', glow: '#ffd27a', paper: '#fff4e2'},
  dawn: {sky: ['#a8c8e8', '#f8d8c0'], ground: '#7a8a5a', ink: '#2a2a32', mid: '#9aa86a', dark: '#4a5a3a', accent: '#e86a5a', light: '#fbf1e2', glow: '#fff0b0', paper: '#fffaf0'},
  noon: {sky: ['#4a9ad8', '#cfe8f8'], ground: '#6aa04a', ink: '#1f2a1f', mid: '#4a8a3a', dark: '#2a4a2a', accent: '#e8a23a', light: '#f8f4e8', glow: '#fff2a0', paper: '#ffffff'},
  night: {sky: ['#060a1e', '#1c2a50'], ground: '#0a0f1e', ink: '#03050c', mid: '#2a3a6a', dark: '#0c1224', accent: '#7aa2ff', light: '#c8d6ff', glow: '#ffe9a8', paper: '#eef2ff'},
  storm: {sky: ['#2a3038', '#5a6670'], ground: '#1c2a30', ink: '#0e1418', mid: '#4a5a62', dark: '#1a2228', accent: '#e8b04a', light: '#c8d2d8', glow: '#fff0b0', paper: '#eef2f4'},
  snow: {sky: ['#c8d8e8', '#eef4fa'], ground: '#f4f8fc', ink: '#2a3440', mid: '#8aa0b8', dark: '#4a5a6a', accent: '#c0392b', light: '#ffffff', glow: '#ffe2a0', paper: '#ffffff'},
  arctic: {sky: ['#0c2a40', '#3a7a9a'], ground: '#e8f2f8', ink: '#0a1a28', mid: '#6a9ab8', dark: '#1a3a50', accent: '#5ef2c8', light: '#f4fbff', glow: '#d8fff2', paper: '#ffffff'},
  desert: {sky: ['#e8a85a', '#f8e0b0'], ground: '#c8783a', ink: '#3a1e10', mid: '#a85a2a', dark: '#5a2e16', accent: '#2a6a8a', light: '#f8e8c8', glow: '#fff2c0', paper: '#fff8e8'},
  copper: {sky: ['#7a3a1a', '#e8904a'], ground: '#4a2412', ink: '#200e06', mid: '#a85a2a', dark: '#3a1a0a', accent: '#f2c25a', light: '#f8d8b0', glow: '#ffe8a8', paper: '#fff2e0'},
  meadow: {sky: ['#8ac8e8', '#e8f4f0'], ground: '#5a9a3a', ink: '#1a2a12', mid: '#7ab04a', dark: '#2e5a1e', accent: '#e8526a', light: '#fbf4e0', glow: '#fff4a0', paper: '#ffffff'},
  autumn: {sky: ['#d8a86a', '#f4e2c0'], ground: '#8a4a1e', ink: '#2a1408', mid: '#c8702a', dark: '#5a2a10', accent: '#a83a1e', light: '#f8e8d0', glow: '#ffd88a', paper: '#fff6e8'},
  ocean: {sky: ['#2a6a9a', '#a8d8f0'], ground: '#1a4a6a', ink: '#0a1a28', mid: '#3a8ab0', dark: '#12304a', accent: '#f2a03a', light: '#e8f6ff', glow: '#fff2b0', paper: '#ffffff'},
  sea: {sky: ['#7aa8c8', '#e0eef4'], ground: '#2a5a78', ink: '#14242e', mid: '#4a7a98', dark: '#1a3448', accent: '#d8423a', light: '#f4f8fa', glow: '#ffe8a0', paper: '#ffffff'},
  teal: {sky: ['#0a3a40', '#2a8a8a'], ground: '#06262a', ink: '#021416', mid: '#2a7a7a', dark: '#0a2a2e', accent: '#f28a3a', light: '#d8f4f0', glow: '#ffd8a0', paper: '#f4fffc'},
  neon: {sky: ['#14061e', '#4a1050'], ground: '#0a0612', ink: '#05020a', mid: '#6a2a8a', dark: '#1a0a24', accent: '#ff3a9a', light: '#7af2ff', glow: '#ff9af0', paper: '#fff0ff'},
  noir: {sky: ['#101010', '#3a3a3a'], ground: '#0a0a0a', ink: '#000000', mid: '#5a5a5a', dark: '#1a1a1a', accent: '#c8202a', light: '#d8d8d8', glow: '#f4f0e0', paper: '#f4f4f0'},
  sepia: {sky: ['#8a6a4a', '#e8d4b0'], ground: '#5a4028', ink: '#2a1a0e', mid: '#9a7a52', dark: '#4a321e', accent: '#a8402a', light: '#f4e6c8', glow: '#ffe8b0', paper: '#f8efd8'},
  forest: {sky: ['#3a5a4a', '#b8d0b0'], ground: '#1e3a22', ink: '#0a1a0e', mid: '#3a6a3e', dark: '#14301a', accent: '#e8c84a', light: '#e8f2e0', glow: '#fff0a8', paper: '#f8fff4'},
  moor: {sky: ['#7a7a8a', '#c8c4c8'], ground: '#5a4a5a', ink: '#1e1a22', mid: '#8a6a8a', dark: '#3a2e3a', accent: '#c8a03a', light: '#e8e2e8', glow: '#fff0c0', paper: '#f8f6f8'},
  candy: {sky: ['#f8b8d0', '#fff0d8'], ground: '#f2d08a', ink: '#3a1a2a', mid: '#f28ab0', dark: '#8a3a5a', accent: '#3ab0d8', light: '#fff8f0', glow: '#fff4a0', paper: '#ffffff'},
  sunny: {sky: ['#f8c84a', '#fff0b8'], ground: '#e8903a', ink: '#2a1a0a', mid: '#f2a83a', dark: '#8a4a1a', accent: '#2a6ad8', light: '#fffaf0', glow: '#ffffff', paper: '#ffffff'},
  mint: {sky: ['#a8e8d8', '#f0fff8'], ground: '#5ab89a', ink: '#12302a', mid: '#7ad0b0', dark: '#2a6a5a', accent: '#f26a5a', light: '#ffffff', glow: '#fff8b0', paper: '#ffffff'},
  plum: {sky: ['#3a1a3a', '#a85a8a'], ground: '#2a0e2a', ink: '#14061a', mid: '#7a3a6a', dark: '#2a0e24', accent: '#f2b84a', light: '#f8dcec', glow: '#ffe0a0', paper: '#fff4fa'},
  rust: {sky: ['#5a2a1e', '#c8684a'], ground: '#3a1a12', ink: '#1a0a06', mid: '#8a3a2a', dark: '#2a120c', accent: '#e8d05a', light: '#f4d8c8', glow: '#ffe8a0', paper: '#fff2ea'},
  steel: {sky: ['#3a4450', '#8a98a8'], ground: '#2a3038', ink: '#10141a', mid: '#5a6878', dark: '#1e242c', accent: '#e8603a', light: '#d8e0e8', glow: '#ffd890', paper: '#f4f6f8'},
  rose: {sky: ['#e8a0a8', '#fbe8e0'], ground: '#8aa86a', ink: '#3a1e24', mid: '#d87a8a', dark: '#6a2e3a', accent: '#b8203a', light: '#fff4f0', glow: '#fff0c0', paper: '#ffffff'},
  mars: {sky: ['#3a1408', '#c8603a'], ground: '#8a3a1a', ink: '#1a0804', mid: '#b8582a', dark: '#4a1a0a', accent: '#5ad8f2', light: '#f8d8c0', glow: '#bff4ff', paper: '#fff4ee'},
  space: {sky: ['#020208', '#0e1430'], ground: '#05060e', ink: '#000004', mid: '#3a4a8a', dark: '#0a0e1e', accent: '#f2a03a', light: '#c8d8ff', glow: '#ffffff', paper: '#ffffff'},
  ink: {sky: ['#f4f0e6', '#f4f0e6'], ground: '#e8e2d2', ink: '#1a1a1a', mid: '#6a6a6a', dark: '#2a2a2a', accent: '#c8202a', light: '#ffffff', glow: '#ffe8a0', paper: '#ffffff'},
  lagoon: {sky: ['#5ad0e0', '#e0fbff'], ground: '#e8d8a0', ink: '#0a2a30', mid: '#3ab0b8', dark: '#0a5a62', accent: '#f25a3a', light: '#ffffff', glow: '#fffac0', paper: '#ffffff'},
  hearth: {sky: ['#3a1e10', '#8a4a1e'], ground: '#2a160a', ink: '#120804', mid: '#6a3a1a', dark: '#24120a', accent: '#f2a23a', light: '#f8dcb8', glow: '#ffcf6a', paper: '#fff0dc'}
};

const SETTINGS = {
  sea: (W, H, c, id, h = 0.62) => ({horizon: H * h, body: band(W, H, c, id, h) + rect(0, H * h, W, H * (1 - h), c.ground) + waves(W, H, h, c)}),
  harbour: (W, H, c, id, h = 0.64) => ({horizon: H * h, body: band(W, H, c, id, h) + rect(0, H * h, W, H * (1 - h), c.ground) + waves(W, H, h, c) + town(W, H * h, c, 0.22, true)}),
  hills: (W, H, c, id, h = 0.66) => ({horizon: H * h, body: band(W, H, c, id, h) + hills(W, H, h, c)}),
  mountains: (W, H, c, id, h = 0.7) => ({horizon: H * h, body: band(W, H, c, id, h) + ranges(W, H, h, c) + rect(0, H * h, W, H * (1 - h), c.ground)}),
  snowfield: (W, H, c, id, h = 0.68) => ({horizon: H * h, body: band(W, H, c, id, h) + ranges(W, H, h, {...c, mid: shade(c.mid, 0.3), dark: shade(c.dark, 0.4)}) + rect(0, H * h, W, H * (1 - h), c.ground) + flakes(W, H, 70)}),
  city: (W, H, c, id, h = 0.72) => ({horizon: H * h, body: band(W, H, c, id, h) + skyline(W, H * h, c) + rect(0, H * h, W, H * (1 - h), c.ground)}),
  street: (W, H, c, id, h = 0.6) => ({horizon: H * h, body: band(W, H, c, id, h) + skyline(W, H * h, c, 0.5) + poly([[W * 0.42, H * h], [W * 0.58, H * h], [W, H], [0, H]], c.dark) + poly([[0, H * h], [W * 0.42, H * h], [0, H]], c.ground) + poly([[W, H * h], [W * 0.58, H * h], [W, H]], c.ground) +
    Array.from({length: 5}, (_, i) => { const t = (i + 1) / 6, y = H * h + (H - H * h) * t * t; return rect(W / 2 - 2 - t * 4, y, 4 + t * 8, 6 + t * 14, c.light, {opacity: 0.6}); }).join('')}),
  desert: (W, H, c, id, h = 0.66) => ({horizon: H * h, body: band(W, H, c, id, h) + mesas(W, H, h, c) + rect(0, H * h, W, H * (1 - h), c.ground) + dunes(W, H, h, c)}),
  prairie: (W, H, c, id, h = 0.74) => ({horizon: H * h, body: band(W, H, c, id, h) + rect(0, H * h, W, H * (1 - h), c.ground) + Array.from({length: 8}, (_, i) => line(0, H * h + 8 + i * i * 2.4, W, H * h + 8 + i * i * 2.4, c.mid, 1, {opacity: 0.5})).join('')}),
  forest: (W, H, c, id, h = 0.7) => ({horizon: H * h, body: band(W, H, c, id, h) + treeline(W, H * h, c, 0.6) + treeline(W, H * h + 10, {...c, mid: c.dark}, 1) + rect(0, H * h + 8, W, H * (1 - h), c.ground)}),
  night: (W, H, c, id, h = 0.72) => ({horizon: H * h, body: band(W, H, c, id, h) + stars(W, H * h, 80) + hills(W, H, h, c)}),
  space: (W, H, c, id) => ({horizon: H * 0.8, body: rect(0, 0, W, H, c.sky[0]) + stars(W, H, 160) + circle(W * 0.78, H * 0.2, W * 0.16, c.mid, {opacity: 0.8}) + circle(W * 0.74, H * 0.18, W * 0.16, c.sky[0], {opacity: 0.55})}),
  mars: (W, H, c, id, h = 0.7) => ({horizon: H * h, body: band(W, H, c, id, h) + mesas(W, H, h, c) + rect(0, H * h, W, H * (1 - h), c.ground) + Array.from({length: 7}, (_, i) => ellipse(W * (0.1 + i * 0.14), H * (h + 0.06 + (i % 3) * 0.08), 10 + i * 3, 3 + i, c.dark, {opacity: 0.5})).join('')}),
  interior: (W, H, c, id, h = 0.74) => {
    const wx = W * 0.6, wy = H * 0.14, ww = W * 0.28, wh = H * 0.26, night = /^#0|^#1/.test(c.sky[0]);
    return {horizon: H * h, body: rect(0, 0, W, H * h, c.light) + Array.from({length: Math.ceil(W / 30)}, (_, i) => rect(i * 30, 0, 14, H * h, c.paper, {opacity: 0.35})).join('') +
      rect(wx, wy, ww, wh, 'url(#' + id + 's)') + (night ? circle(wx + ww * 0.7, wy + wh * 0.3, ww * 0.12, c.glow) + stars(ww, wh * 0.6, 12).replace(/cx="(\d+(?:\.\d+)?)" cy="(\d+(?:\.\d+)?)"/g, (m, x, y) => 'cx="' + (wx + Number(x)).toFixed(1) + '" cy="' + (wy + Number(y)).toFixed(1) + '"') : circle(wx + ww * 0.25, wy + wh * 0.3, ww * 0.1, c.glow, {opacity: 0.8})) +
      path('M' + wx + ' ' + (wy + wh) + ' Q' + (wx + ww * 0.4) + ' ' + (wy + wh * 0.62) + ' ' + (wx + ww) + ' ' + (wy + wh * 0.78) + ' V' + (wy + wh) + 'Z', c.mid) +
      rect(wx, wy, ww, wh, 'none', {stroke: c.dark, 'stroke-width': 6}) + line(wx + ww / 2, wy, wx + ww / 2, wy + wh, c.dark, 4) + line(wx, wy + wh / 2, wx + ww, wy + wh / 2, c.dark, 4) +
      path('M' + (wx - 14) + ' ' + (wy - 8) + ' Q' + (wx + 4) + ' ' + (wy + wh * 0.5) + ' ' + (wx - 6) + ' ' + (wy + wh + 14) + ' H' + (wx - 20) + ' V' + (wy - 8) + 'Z', c.accent, {opacity: 0.85}) +
      path('M' + (wx + ww + 14) + ' ' + (wy - 8) + ' Q' + (wx + ww - 4) + ' ' + (wy + wh * 0.5) + ' ' + (wx + ww + 6) + ' ' + (wy + wh + 14) + ' H' + (wx + ww + 20) + ' V' + (wy - 8) + 'Z', c.accent, {opacity: 0.85}) +
      rect(wx - 22, wy - 12, ww + 44, 5, c.dark) + rect(wx - 8, wy + wh, ww + 16, 6, c.dark) +
      rect(0, H * h, W, H * (1 - h), c.mid) + rect(0, H * h - 6, W, 6, c.dark)};
  },
  river: (W, H, c, id, h = 0.6) => ({horizon: H * h, body: band(W, H, c, id, h) + treeline(W, H * h, c, 0.35) + rect(0, H * h, W, H * (1 - h), c.ground) + path('M0 ' + H * (h + 0.06) + ' Q' + W * 0.5 + ' ' + H * (h + 0.02) + ' ' + W + ' ' + H * (h + 0.08) + ' V' + H + ' H0Z', c.mid) +
    Array.from({length: 6}, (_, i) => line(W * (0.1 + i * 0.13), H * (h + 0.14 + i * 0.04), W * (0.2 + i * 0.13), H * (h + 0.14 + i * 0.04), c.light, 1.5, {opacity: 0.5})).join('')}),
  frozen: (W, H, c, id, h = 0.56) => ({horizon: H * h, body: band(W, H, c, id, h) + treeline(W, H * h, c, 0.4) + rect(0, H * h, W, H * (1 - h), c.ground) +
    path('M' + W * 0.2 + ' ' + H * 0.7 + ' L' + W * 0.4 + ' ' + H * 0.76 + ' L' + W * 0.36 + ' ' + H * 0.86 + ' M' + W * 0.4 + ' ' + H * 0.76 + ' L' + W * 0.7 + ' ' + H * 0.72 + ' L' + W * 0.86 + ' ' + H * 0.82, 'none', {stroke: c.mid, 'stroke-width': 1.5})}),
  moor: (W, H, c, id, h = 0.6) => ({horizon: H * h, body: band(W, H, c, id, h) + hills(W, H, h, c) + rect(0, H * (h + 0.04), W, H * 0.12, c.light, {opacity: 0.25})}),
  underwater: (W, H, c, id) => ({horizon: H * 0.92, body: rect(0, 0, W, H, 'url(#' + id + 'w)') + Array.from({length: 5}, (_, i) => poly([[W * (0.1 + i * 0.2), 0], [W * (0.16 + i * 0.2), 0], [W * (0.3 + i * 0.2), H], [W * (0.2 + i * 0.2), H]], c.light, {opacity: 0.06})).join('') +
    Array.from({length: 18}, (_, i) => circle(W * ((i * 37 % 100) / 100), H * ((i * 61 % 100) / 100), 1.5 + (i % 3), c.light, {opacity: 0.3})).join(''), defs: linear(id + 'w', [[0, c.sky[1]], [1, c.ground]])}),
  canyon: (W, H, c, id, h = 0.78) => ({horizon: H * h, body: band(W, H, c, id, 0.5) + poly([[0, 0], [W * 0.34, 0], [W * 0.4, H * 0.3], [W * 0.3, H * 0.6], [W * 0.38, H], [0, H]], c.mid) + poly([[W, 0], [W * 0.66, 0], [W * 0.6, H * 0.36], [W * 0.7, H * 0.6], [W * 0.62, H], [W, H]], c.dark) + rect(0, H * h, W, H * (1 - h), c.ground, {opacity: 0.6})}),
  garden: (W, H, c, id, h = 0.62) => ({horizon: H * h, body: band(W, H, c, id, h) + rect(0, H * (h - 0.08), W, H * 0.08, c.dark) + Array.from({length: 10}, (_, i) => circle(W * i / 9, H * (h - 0.08), W * 0.06, c.dark)).join('') + rect(0, H * h, W, H * (1 - h), c.ground) +
    Array.from({length: 6}, (_, i) => rect(0, H * h + i * H * 0.06, W, H * 0.03, c.mid, {opacity: 0.4})).join('')}),
  stormsea: (W, H, c, id, h = 0.6) => ({horizon: H * h, body: band(W, H, c, id, h) + rect(0, H * h, W, H * (1 - h), c.ground) + Array.from({length: 6}, (_, i) => path('M0 ' + (H * h + i * 26) + ' Q' + W * 0.25 + ' ' + (H * h - 16 + i * 26) + ' ' + W * 0.5 + ' ' + (H * h + i * 26) + ' T' + W + ' ' + (H * h + i * 26), 'none', {stroke: c.light, 'stroke-width': 2, opacity: 0.4})).join('') +
    Array.from({length: 50}, (_, i) => { const x = (i * 53 % W), y = (i * 37 % (H * h)); return line(x, y, x - 6, y + 16, c.light, 1, {opacity: 0.35}); }).join('')}),
  farmland: (W, H, c, id, h = 0.5) => ({horizon: H * h, body: band(W, H, c, id, h) + Array.from({length: 6}, (_, i) => poly([[0, H * h + i * 40], [W, H * h + i * 34], [W, H * h + (i + 1) * 34], [0, H * h + (i + 1) * 40]], i % 2 ? c.ground : c.mid)).join('') + treeline(W, H * h, c, 0.25)}),
  rooftops: (W, H, c, id, h = 0.7) => ({horizon: H * h, body: band(W, H, c, id, h) + Array.from({length: 7}, (_, i) => { const x = i * W / 6 - W * 0.08, y = H * (h - 0.06 - (i % 3) * 0.04); return poly([[x, H], [x, y], [x + W * 0.09, y - H * 0.06], [x + W * 0.18, y], [x + W * 0.18, H]], i % 2 ? c.dark : c.mid) + rect(x + W * 0.12, y - H * 0.08, 8, H * 0.05, c.dark); }).join('')}),
  valley: (W, H, c, id, h = 0.6) => ({horizon: H * h, body: band(W, H, c, id, h) + poly([[0, H * 0.3], [W * 0.4, H * h], [0, H]], c.mid) + poly([[W, H * 0.36], [W * 0.6, H * h], [W, H]], c.dark) + poly([[W * 0.4, H * h], [W * 0.6, H * h], [W, H], [0, H]], c.ground)}),
  tunnel: (W, H, c, id) => ({horizon: H * 0.8, body: rect(0, 0, W, H, c.dark) + Array.from({length: 6}, (_, i) => { const s = 1 - i * 0.15; return path('M' + W * (0.5 - 0.48 * s) + ' ' + H + ' V' + H * (1 - 0.6 * s) + ' A' + W * 0.48 * s + ' ' + W * 0.48 * s + ' 0 0 1 ' + W * (0.5 + 0.48 * s) + ' ' + H * (1 - 0.6 * s) + ' V' + H, 'none', {stroke: c.mid, 'stroke-width': 3, opacity: 0.6}); }).join('') + circle(W / 2, H * 0.62, W * 0.05, c.glow, {opacity: 0.7})}),
  beach: (W, H, c, id, h = 0.56) => ({horizon: H * h, body: band(W, H, c, id, h) + rect(0, H * h, W, H * 0.12, c.mid) + path('M0 ' + H * (h + 0.1) + ' Q' + W * 0.3 + ' ' + H * (h + 0.14) + ' ' + W * 0.6 + ' ' + H * (h + 0.1) + ' T' + W + ' ' + H * (h + 0.12) + ' V' + H + ' H0Z', c.ground)}),
  plain: (W, H, c) => ({horizon: H * 0.8, body: rect(0, 0, W, H, c.sky[1])})
};

function band(W, H, c, id, h) { return rect(0, 0, W, H * h + 2, 'url(#' + id + 's)'); }
function skyDefs(id, c) { return linear(id + 's', [[0, c.sky[0]], [1, c.sky[1]]]); }
function waves(W, H, h, c) {
  return Array.from({length: 7}, (_, i) => { const y = H * h + 10 + i * i * 4.5, w = W * (0.1 + i * 0.03); return line(W * ((i * 37 % 70) / 100), y, W * ((i * 37 % 70) / 100) + w, y, c.light, 1.5, {opacity: 0.45}); }).join('');
}
function hills(W, H, h, c) {
  return path('M0 ' + H * (h - 0.05) + ' Q' + W * 0.25 + ' ' + H * (h - 0.14) + ' ' + W * 0.55 + ' ' + H * (h - 0.04) + ' T' + W + ' ' + H * (h - 0.08) + ' V' + H + ' H0Z', c.mid) +
    path('M0 ' + H * (h + 0.04) + ' Q' + W * 0.35 + ' ' + H * (h - 0.06) + ' ' + W * 0.7 + ' ' + H * (h + 0.02) + ' T' + W + ' ' + H * (h + 0.0) + ' V' + H + ' H0Z', c.ground);
}
function ranges(W, H, h, c) {
  return poly([[0, H * h], [W * 0.18, H * (h - 0.22)], [W * 0.3, H * (h - 0.12)], [W * 0.52, H * (h - 0.32)], [W * 0.7, H * (h - 0.14)], [W * 0.86, H * (h - 0.26)], [W, H * (h - 0.1)], [W, H * h]], c.mid) +
    poly([[W * 0.44, H * (h - 0.25)], [W * 0.52, H * (h - 0.32)], [W * 0.6, H * (h - 0.25)], [W * 0.54, H * (h - 0.27)], [W * 0.5, H * (h - 0.24)]], c.paper) +
    poly([[0, H * h], [W * 0.12, H * (h - 0.1)], [W * 0.36, H * (h - 0.04)], [W * 0.66, H * (h - 0.16)], [W, H * (h - 0.02)], [W, H * h]], c.dark);
}
function mesas(W, H, h, c) {
  return poly([[0, H * h], [W * 0.06, H * (h - 0.1)], [W * 0.28, H * (h - 0.1)], [W * 0.32, H * h]], c.mid) + poly([[W * 0.6, H * h], [W * 0.66, H * (h - 0.16)], [W * 0.82, H * (h - 0.16)], [W * 0.9, H * h]], c.mid);
}
function dunes(W, H, h, c) {
  return path('M0 ' + H * (h + 0.12) + ' Q' + W * 0.3 + ' ' + H * (h + 0.04) + ' ' + W * 0.6 + ' ' + H * (h + 0.14) + ' T' + W + ' ' + H * (h + 0.1) + ' V' + H + ' H0Z', c.mid, {opacity: 0.6});
}
function town(W, y, c, scale, lit) {
  let s = '';
  for (let i = 0; i < 9; i++) {
    const w = W * 0.07, x = W * 0.02 + i * W * 0.11, h = W * (0.08 + (i * 37 % 5) * 0.012);
    s += rect(x, y - h, w, h, i % 2 ? c.dark : c.mid) + poly([[x - 2, y - h], [x + w / 2, y - h - w * 0.5], [x + w + 2, y - h]], c.dark);
    if (lit && i % 3 === 1) s += rect(x + w * 0.3, y - h * 0.6, w * 0.3, h * 0.25, c.glow);
  }
  return s;
}
function skyline(W, y, c, k = 1) {
  let s = '';
  for (let i = 0; i < 12; i++) {
    const w = W * 0.09, x = i * W * 0.085 - W * 0.02, h = W * k * (0.16 + ((i * 53) % 9) * 0.035);
    s += rect(x, y - h, w, h, i % 2 ? c.dark : c.mid);
    for (let r = 0; r < Math.floor(h / 14); r++) for (let k2 = 0; k2 < 2; k2++) if ((i + r + k2) % 3 === 0) s += rect(x + 5 + k2 * w * 0.45, y - h + 6 + r * 14, w * 0.2, 6, c.glow, {opacity: 0.85});
  }
  return s;
}
function treeline(W, y, c, k) {
  let s = '';
  for (let i = 0; i < 18; i++) { const x = i * W / 16 - 10, h = W * k * (0.14 + (i * 31 % 7) * 0.02); s += poly([[x - h * 0.3, y], [x, y - h], [x + h * 0.3, y]], c.mid); }
  return s;
}
function stars(W, H, count) {
  let s = '';
  for (let i = 0; i < count; i++) s += circle((i * 7919) % W, (i * 104729) % Math.floor(H), 0.6 + (i % 4) * 0.35, '#ffffff', {opacity: 0.4 + (i % 5) * 0.12});
  return s;
}
function flakes(W, H, count) {
  let s = '';
  for (let i = 0; i < count; i++) s += circle((i * 7919) % W, (i * 6151) % H, 1 + (i % 3) * 0.7, '#ffffff', {opacity: 0.7});
  return s;
}

module.exports = {P, SETTINGS, skyDefs};
