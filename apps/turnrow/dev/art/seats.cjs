'use strict';
// "View from your seat" pictures, one per venue section and row band (front, middle, back third of the section's rows).
// The seat is placed where the page's section map draws the section (gui/src/app.js, sectionMap): a ring around the
// pitch at Brannock Field, a fan facing the stage at Wexley Pavilion and the three levels of Orrin Hall. A pinhole
// camera at that seat looks at the pitch or the stage, so every section sees the venue from its own angle and height;
// the band changes the distance and what is in front of the seat (a wall, a rail, rows of other fans).
const {rng, num, tag, poly, rect, circle, ellipse, path, group, d, linear, radial, svg, mix, shade} = require('./svg.cjs');
const {camera} = require('./camera.cjs');

const W = 360, H = 240, BANDS = ['front', 'middle', 'back'];
const BAND_WORD = {front: 'front rows', middle: 'middle rows', back: 'back rows'};

// The section's angle on the map and its level index, exactly as sectionMap draws it.
function placeOnMap(venue, sectionId, stage) {
  const levels = [...new Set(venue.sections.map(s => s.level))], first = venue.sections.filter(s => s.level === levels[0]).length;
  const s = venue.sections.find(x => x.section_id === sectionId), li = levels.indexOf(s.level), list = venue.sections.filter(x => x.level === s.level), i = list.indexOf(s);
  const span = stage ? Math.PI * 0.84 : Math.PI * 2 * Math.min(1, list.length / first), start = stage ? Math.PI * 0.08 : Math.PI / 2 - span / 2;
  return {angle: start + span * (i + 0.5) / list.length, level: li, levels: levels.length, span, start};
}
const bandOf = (venue, sectionId, row) => {
  const rows = venue.rows.filter(r => r.section_id === sectionId).map(r => r.row), i = rows.indexOf(row);
  return BANDS[Math.min(2, Math.floor(3 * Math.max(0, i) / rows.length))];
};

// Polygon helpers on a camera: a clipped world polygon, and a world line as a stroked path.
const onScreen = p => !(p.every(q => q[0] < 0) || p.every(q => q[0] > W) || p.every(q => q[1] < 0) || p.every(q => q[1] > H));
const face = (cam, points, attrs) => {const p = cam.clip(points); return p && onScreen(p) ? poly(p, attrs) : '';};
function stroke(cam, points, attrs) {
  const out = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = cam.project(points[i]), b = cam.project(points[i + 1]);
    if (a && b) out.push('M' + num(a[0]) + ' ' + num(a[1]) + 'L' + num(b[0]) + ' ' + num(b[1]));
  }
  return out.length ? path(out.join(''), {fill: 'none', ...attrs}) : '';
}
const ring = (cx, cy, r, n = 36) => Array.from({length: n + 1}, (_, i) => [cx + Math.cos(i / n * Math.PI * 2) * r, cy + Math.sin(i / n * Math.PI * 2) * r, 0.02]);
// Crowd texture: seat colour with heads and shirts in a few colours, in screen space.
function crowdPattern(id, base, colours, r, scale = 1) {
  const w = 7 * scale, h = 6 * scale, dots = [[1.5, 1.6], [4.9, 1.2], [3.2, 4.2], [6.2, 4.6]].map(([x, y], i) => circle(x * scale, y * scale, 1.05 * scale, {fill: colours[(i + Math.floor(r() * 3)) % colours.length]}));
  return tag('pattern', {id, width: w, height: h, patternUnits: 'userSpaceOnUse'}, rect(0, 0, w, h, {fill: base}), dots);
}

// ---------- foreground: what is in front of the seat ----------
// The aisle sign of the section, as seat-view photos often catch it: a plate with the section's number or name.
function sign(label, colour, {x = 12, y = H - 58} = {}) {
  const long = label.length > 3, w = long ? 104 : 66;
  return group({}, rect(x + 2, y + 3, w, 42, {rx: 6, fill: '#000000', opacity: 0.35}), rect(x, y, w, 42, {rx: 6, fill: colour, stroke: '#ffffff', 'stroke-width': 2}),
    tag('text', {x: x + w / 2, y: y + 12, 'font-family': 'Helvetica, Arial, sans-serif', 'font-size': 8, 'font-weight': 700, 'letter-spacing': 1.5, fill: '#ffffff', 'text-anchor': 'middle'}, 'SECTION'),
    tag('text', {x: x + w / 2, y: y + 35, 'font-family': 'Helvetica, Arial, sans-serif', 'font-size': long ? 17 : 24, 'font-weight': 800, fill: '#ffffff', 'text-anchor': 'middle'}, label.toUpperCase()));
}
// Rows of seat backs and the heads of the fans sitting in them, nearest row last.
function seatRows(r, {rows, seat, crowd, top, lights = false}) {
  const out = [];
  for (let k = 0; k < rows; k++) {
    const depth = rows - k, y = top + k * 15 + k * k * 2.5, size = 9 + k * 3.2 + (rows - 1 - k) * -0.4, gap = size * 2.05, off = r.range(-gap, 0);
    for (let x = off; x < W + gap; x += gap) {
      if (r() < 0.12) continue;
      out.push(rect(x - size * 0.8, y, size * 1.6, size * 1.6, {rx: size * 0.35, fill: shade(seat, -0.08 * depth)}));
      if (r() < 0.72) {
        const hx = x + r.range(-2, 2), hy = y - size * 0.15, skin = r.pick(['#8d5a3b', '#c58c64', '#e2b48f', '#5b3a29', '#f0c9a8', '#a8714a']);
        out.push(ellipse(hx, hy + size * 1.25, size * 0.95, size * 0.75, {fill: shade(r.pick(crowd), -0.1 * depth)}));
        out.push(circle(hx, hy, size * 0.55, {fill: skin}));
        const hair = r();
        if (hair < 0.35) out.push(path(d('M', hx - size * 0.58, hy - size * 0.05, 'A', size * 0.58, size * 0.6, 0, 0, 1, hx + size * 0.58, hy - size * 0.05, 'Z'), {fill: r.pick(['#1d1a18', '#4a3426', '#a87b4f', '#2b2b2b'])}));
        else if (hair < 0.6) out.push(path(d('M', hx - size * 0.62, hy - size * 0.02, 'Q', hx, hy - size * 0.95, hx + size * 0.62, hy - size * 0.02, 'L', hx + size * 0.75, hy + size * 0.05, 'Z'), {fill: r.pick(crowd)}));
        if (lights && r() < 0.22) out.push(rect(hx + size * 0.3, hy - size * 0.9, size * 0.35, size * 0.55, {rx: 0.6, fill: '#eaf4ff', opacity: 0.9}));
      }
    }
  }
  return out;
}
const railing = (y, colour, glass = false) => [
  glass ? rect(0, y, W, H - y, {fill: '#9fc3cf', opacity: 0.28}) : rect(0, y, W, H - y, {fill: colour}),
  rect(0, y - 3, W, 5, {fill: shade(colour, 0.25)}), rect(0, y + 2, W, 1.5, {fill: shade(colour, -0.35), opacity: 0.6}),
];
function adBoards(y, colours) {
  const out = [], w = W / colours.length;
  colours.forEach((c, i) => {
    out.push(rect(i * w, y, w + 0.5, 15, {fill: c}));
    out.push(rect(i * w + w * 0.18, y + 5, w * 0.64, 2.2, {fill: '#ffffff', opacity: 0.85}), rect(i * w + w * 0.3, y + 9, w * 0.4, 1.6, {fill: '#ffffff', opacity: 0.55}));
  });
  return [...out, rect(0, y + 15, W, H - y - 15, {fill: '#2a3238'})];
}

// ---------- Brannock Field: a pitch inside a ring of stands, a terrace on one side, the harbour beyond ----------
const HOME = {seat: '#1f5f8b', shirts: ['#1f5f8b', '#e8603c', '#f4efe6', '#16324a', '#d9d4c7']};
function field(venue, sectionId, band) {
  const place = placeOnMap(venue, sectionId, false), terrace = place.level > 0, b = BANDS.indexOf(band), r = rng('seat|' + venue.venue_id + '|' + sectionId + '|' + band);
  // The seat sits on the stand's slope (lower ring 60 -> 82 m rising 0.6 -> 13 m; terrace 85 -> 108 m rising 17 -> 36 m), eyes 1.2 m up.
  const f = [0.12, 0.45, 0.8][b], A = terrace ? 85 + 23 * f : 60 + 22 * f, B = A - 18, z = (terrace ? 17 + 19 * f : 0.6 + 12.4 * f) + 1.2, a = place.angle;
  const cam = camera([Math.cos(a) * A, Math.sin(a) * B, z], [Math.cos(a) * 4, Math.sin(a) * 3, -6], {fov: terrace ? 58 : 66, width: W, height: H});
  const horizon = cam.horizon();
  const defs = [linear('sky', [[0, '#7fb2d9'], [0.75, '#cfe3ef'], [1, '#f3e7cf']]), linear('grass', [[0, '#3f8a45'], [1, '#2f7a3a']]),
    crowdPattern('crowd', '#173f5f', HOME.shirts, r), crowdPattern('crowd2', '#22303a', ['#e8603c', '#f4efe6', '#7fa7c4', '#c9b27c'], r, 0.8),
    radial('flood', [[0, '#ffffff', 0.95], [0.4, '#fff6d8', 0.5], [1, '#fff6d8', 0]])];
  // Sky above the horizon; below it, anything not drawn over is the stand around the seat.
  const out = [rect(0, 0, W, H, {fill: 'url(#sky)'}), rect(0, Math.max(0, Math.min(H, horizon)), W, H, {fill: 'url(#crowd)'})];
  // The harbour beyond the north stand: cranes and a hull, seen above the roof when the seat faces north.
  for (const [x, h, flip] of [[-120, 62, 1], [-60, 74, -1], [10, 58, 1], [90, 70, -1]]) {
    const yb = -280, col = '#5f7686';
    out.push(face(cam, [[x - 2, yb, 0], [x + 2, yb, 0], [x + 2, yb, h], [x - 2, yb, h]], {fill: col}));
    out.push(face(cam, [[x - 6 * flip, yb, h], [x + 40 * flip, yb, h + 4], [x + 40 * flip, yb, h + 7], [x - 6 * flip, yb, h + 3]], {fill: col}));
  }
  out.push(face(cam, [[-220, -300, 0], [220, -300, 0], [220, -300, 14], [-220, -300, 14]], {fill: '#7c8c96'}));
  // Pitch surround, mowing stripes, then the markings.
  out.push(face(cam, [[-62, -42, 0], [62, -42, 0], [62, 42, 0], [-62, 42, 0]], {fill: '#2d6b35'}));
  for (let i = 0; i < 12; i++) {
    const x0 = -52.5 + i * 105 / 12;
    out.push(face(cam, [[x0, -34, 0.01], [x0 + 105 / 12, -34, 0.01], [x0 + 105 / 12, 34, 0.01], [x0, 34, 0.01]], {fill: i % 2 ? '#3c8a44' : '#46964d'}));
  }
  const white = {stroke: '#f6f8f4', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.92};
  out.push(stroke(cam, [[-52.5, -34, 0.02], [52.5, -34, 0.02], [52.5, 34, 0.02], [-52.5, 34, 0.02], [-52.5, -34, 0.02]], white));
  out.push(stroke(cam, [[0, -34, 0.02], [0, 34, 0.02]], white), stroke(cam, ring(0, 0, 9.15), white));
  for (const s of [-1, 1]) {
    out.push(stroke(cam, [[52.5 * s, -20.15, 0.02], [36 * s, -20.15, 0.02], [36 * s, 20.15, 0.02], [52.5 * s, 20.15, 0.02]], white));
    out.push(stroke(cam, [[52.5 * s, -9.15, 0.02], [47 * s, -9.15, 0.02], [47 * s, 9.15, 0.02], [52.5 * s, 9.15, 0.02]], white));
    out.push(stroke(cam, [[52.5 * s, -3.66, 0.02], [52.5 * s, -3.66, 2.44], [52.5 * s, 3.66, 2.44], [52.5 * s, 3.66, 0.02]], {...white, 'stroke-width': 1.8}));
  }
  // Stands: the lower ring all round, the terrace tier on the south side, a roof over both. Far segments first.
  const segs = [], N = 40, tStart = place.start, tEnd = place.start + place.span;
  const near = t => Math.abs(Math.atan2(Math.sin(t - a), Math.cos(t - a))) < 0.5;
  const inTerrace = t => {const x = ((t - tStart) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); return x <= tEnd - tStart;};
  const ell = (t, ax, by, zz) => [Math.cos(t) * ax, Math.sin(t) * by, zz];
  for (let i = 0; i < N; i++) {
    const t0 = i / N * Math.PI * 2, t1 = (i + 1) / N * Math.PI * 2, tm = (t0 + t1) / 2, upper = inTerrace(tm);
    // The seat's own stretch of its tier (and the roof over it) is behind or around the camera: left out.
    const own = near(tm), parts = [];
    if (!(own && !terrace)) {
      parts.push([[ell(t0, 60, 42, 0.6), ell(t1, 60, 42, 0.6), ell(t1, 82, 64, 13), ell(t0, 82, 64, 13)], 'url(#crowd)']);
      parts.push([[ell(t0, 82, 64, 13), ell(t1, 82, 64, 13), ell(t1, 83, 65, 16), ell(t0, 83, 65, 16)], '#d9dde0']);
    }
    if (own) {/* nothing above the seat's own stretch */}
    else if (upper) {
      parts.push([[ell(t0, 85, 67, 17), ell(t1, 85, 67, 17), ell(t1, 108, 90, 36), ell(t0, 108, 90, 36)], 'url(#crowd2)']);
      parts.push([[ell(t0, 108, 90, 36), ell(t1, 108, 90, 36), ell(t1, 96, 78, 43), ell(t0, 96, 78, 43)], '#9aa4ab']);
    } else parts.push([[ell(t0, 83, 65, 16), ell(t1, 83, 65, 16), ell(t1, 78, 60, 22), ell(t0, 78, 60, 22)], '#aab3b9']);
    const depth = cam.depth(ell(tm, 80, 62, 10));
    segs.push({depth, parts, shade: Math.min(0.45, Math.max(0, (Math.cos(tm - a) + 0.2) * 0.3))});
  }
  segs.sort((x, y) => y.depth - x.depth);
  for (const s of segs) s.parts.forEach(([pts, fill], k) => {
    const p = cam.clip(pts);
    if (!p || !onScreen(p)) return;
    out.push(poly(p, {fill}));
    if (fill.startsWith('url') && s.shade > 0.04) out.push(poly(p, {fill: '#0b1720', opacity: s.shade.toFixed(2)}));
  });
  // Floodlight masts at the four corners.
  for (const [x, y] of [[-74, -56], [74, -56], [-74, 56], [74, 56]]) {
    out.push(stroke(cam, [[x, y, 0], [x, y, 58]], {stroke: '#6b747a', 'stroke-width': 2}));
    const top = cam.project([x, y, 60]);
    if (top) out.push(circle(top[0], top[1], 16 * Math.min(2, 60 / Math.max(30, top[2])), {fill: 'url(#flood)'}), rect(top[0] - 5, top[1] - 3, 10, 6, {fill: '#fffbe9', rx: 1}));
  }
  // What is in front of the seat.
  if (terrace) {
    if (band === 'front') out.push(...railing(H - 34, '#5c6a73', true), rect(0, H - 37, W, 4, {fill: '#c7ced2'}));
    else out.push(...seatRows(r, {rows: band === 'middle' ? 1 : 3, seat: HOME.seat, crowd: HOME.shirts, top: H - (band === 'middle' ? 26 : 52)}));
  } else if (band === 'front') out.push(...adBoards(H - 30, ['#e8603c', '#1f5f8b', '#f1a208', '#0d5c63', '#e8603c', '#1f5f8b']));
  else out.push(...seatRows(r, {rows: band === 'middle' ? 2 : 3, seat: HOME.seat, crowd: HOME.shirts, top: H - (band === 'middle' ? 38 : 56)}));
  out.push(sign(sectionId, terrace ? '#e8603c' : '#1f5f8b'));
  return {defs, body: out, horizon};
}

// ---------- Wexley Pavilion: an arena with the stage at the north end and a fan of seats facing it ----------
function arena(venue, sectionId, band) {
  const place = placeOnMap(venue, sectionId, true), upper = place.level > 0, b = BANDS.indexOf(band), r = rng('seat|' + venue.venue_id + '|' + sectionId + '|' + band);
  const a = place.angle, R = upper ? 50 + b * 5 : 22 + b * 6, z = upper ? 15 + b * 3.2 : 3.5 + b * 2.4;
  const cam = camera([Math.cos(a) * R * 0.95, Math.sin(a) * R + 6, z], [Math.cos(a) * 2, -2, 4.5], {fov: upper ? 44 : 60, width: W, height: H});
  const defs = [linear('dark', [[0, '#04040a'], [1, '#141026']]), linear('led', [[0, '#ff4fa3'], [0.5, '#7b3cff'], [1, '#1e2a78']]),
    linear('beam', [[0, '#fff3c4', 0.55], [1, '#fff3c4', 0]]), linear('beam2', [[0, '#9fd8ff', 0.5], [1, '#9fd8ff', 0]]),
    crowdPattern('floor', '#0d0b16', ['#2a2438', '#3a3048', '#1d1a29', '#5a4a6a'], r, 0.9), crowdPattern('tier', '#191626', ['#3b3450', '#2b2638', '#4c4262', '#d8d2ff'], r, 0.8)];
  const out = [rect(0, 0, W, H, {fill: 'url(#dark)'})];
  // Roof truss lines.
  for (let x = -60; x <= 60; x += 20) out.push(stroke(cam, [[x, -20, 34], [x, 70, 34]], {stroke: '#2c2a3c', 'stroke-width': 1}));
  // Seating bowl around the floor, cut at the stage end; an LED ribbon between the tiers.
  const segs = [], N = 60;
  for (let i = 0; i < N; i++) {
    const t0 = -Math.PI * 0.08 + i / N * Math.PI * 1.16, t1 = -Math.PI * 0.08 + (i + 1) / N * Math.PI * 1.16, tm = (t0 + t1) / 2;
    const e = (t, ax, by, zz) => [Math.cos(t) * ax, Math.sin(t) * by + 16, zz];
    segs.push({depth: cam.depth(e(tm, 50, 44, 8)), parts: [
      [[e(t0, 34, 30, 0.5), e(t1, 34, 30, 0.5), e(t1, 48, 44, 11), e(t0, 48, 44, 11)], 'url(#tier)'],
      [[e(t0, 48, 44, 11), e(t1, 48, 44, 11), e(t1, 49, 45, 12.6), e(t0, 49, 45, 12.6)], i % 6 < 3 ? '#ff4fa3' : '#4fd2ff'],
      [[e(t0, 50, 46, 14), e(t1, 50, 46, 14), e(t1, 66, 62, 27), e(t0, 66, 62, 27)], 'url(#tier)'],
    ]});
  }
  segs.sort((x, y) => y.depth - x.depth);
  // Floor with the standing crowd, then the stage, its LED wall, screens, truss and beams.
  out.push(face(cam, [[-30, 0, 0], [30, 0, 0], [30, 48, 0], [-30, 48, 0]], {fill: 'url(#floor)'}));
  for (const s of segs) for (const [pts, fill] of s.parts) out.push(face(cam, pts, {fill}));
  out.push(face(cam, [[-16, -10, 1.8], [16, -10, 1.8], [16, -10, 13], [-16, -10, 13]], {fill: 'url(#led)'}));
  for (let k = 0; k < 7; k++) out.push(stroke(cam, [[-16, -9.9, 2.5 + k * 1.5], [16, -9.9, 2.5 + k * 1.5]], {stroke: '#ffffff', 'stroke-width': 0.4, opacity: 0.25}));
  out.push(face(cam, [[-14, -10, 1.8], [14, -10, 1.8], [14, 0, 1.8], [-14, 0, 1.8]], {fill: '#3a3446'}));
  out.push(face(cam, [[-14, 0, 0], [14, 0, 0], [14, 0, 1.8], [-14, 0, 1.8]], {fill: '#121018'}));
  for (const s of [-1, 1]) out.push(face(cam, [[s * 20, -3, 6], [s * 25, -1, 6], [s * 25, -1, 13], [s * 20, -3, 13]], {fill: '#2a2f4a'}),
    face(cam, [[s * 20.4, -2.9, 6.5], [s * 24.6, -1.1, 6.5], [s * 24.6, -1.1, 12.5], [s * 20.4, -2.9, 12.5]], {fill: '#6d4fc2'}));
  // Performers on the stage: three lit figures.
  for (const [x, h] of [[-5, 1.8], [0, 1.9], [5.5, 1.75]]) {
    const p = cam.project([x, -4, 1.8 + h]), q = cam.project([x, -4, 1.8]);
    if (p && q) {const hgt = q[1] - p[1]; out.push(ellipse(q[0], q[1] - hgt * 0.45, hgt * 0.16, hgt * 0.45, {fill: '#0a0910'}), circle(p[0], p[1] + hgt * 0.08, hgt * 0.12, {fill: '#0a0910'}));}
  }
  out.push(stroke(cam, [[-18, -6, 15], [18, -6, 15]], {stroke: '#8a8798', 'stroke-width': 2.2}));
  [[-14, '#beam'], [-7, '#beam2'], [0, '#beam'], [7, '#beam2'], [14, '#beam']].forEach(([x, g], k) => {
    const top = cam.project([x, -6, 15]), f1 = cam.project([x - 4 + k, 6 + k * 3, 0]), f2 = cam.project([x + 3 + k, 8 + k * 3, 0]);
    if (top && f1 && f2) out.push(poly([[top[0], top[1]], [f1[0], f1[1]], [f2[0], f2[1]]], {fill: 'url(' + g + ')', opacity: 0.55}));
  });
  if (upper && band === 'front') out.push(...railing(H - 30, '#2b2638'), rect(0, H - 34, W, 3, {fill: '#ff4fa3', opacity: 0.85}));
  else if (band === 'front') out.push(rect(0, H - 20, W, 20, {fill: '#111018'}), rect(0, H - 22, W, 3, {fill: '#4fd2ff', opacity: 0.8}));
  else out.push(...seatRows(r, {rows: band === 'middle' ? 2 : 3, seat: '#2b2638', crowd: ['#3a3048', '#5a4a6a', '#2a2438', '#7a6a8a'], top: H - (band === 'middle' ? 38 : 56), lights: true}));
  out.push(sign(sectionId, upper ? '#7b3cff' : '#d0336f'));
  return {defs, body: out};
}

// ---------- Orrin Hall: a proscenium theatre with an orchestra floor, a mezzanine and a balcony ----------
function hall(venue, sectionId, band) {
  const b = BANDS.indexOf(band), r = rng('seat|' + venue.venue_id + '|' + sectionId + '|' + band);
  const level = {ORCH: 0, MEZZ: 1, BALC: 2}[sectionId] ?? 0, xOff = [-2.6, 1.8, -0.9][b];
  const eye = [[xOff, 7 + b * 6, 1.3 + b * 0.75], [xOff, 21 + b * 2.6, 7.4 + b * 1.1], [xOff, 29 + b * 2.8, 12.2 + b * 1.4]][level];
  const cam = camera(eye, [0, -3, level ? 1.5 : 3.2], {fov: 58, width: W, height: H});
  const defs = [linear('wall', [[0, '#2a0d12'], [1, '#3d1219']]), linear('drape', [[0, '#7a0f1c'], [0.5, '#b01e2e'], [1, '#6a0c18']], {x2: 1, y2: 0}),
    linear('set', [[0, '#1b2b55'], [1, '#6a87b8']]), radial('spot', [[0, '#fff2cc', 0.85], [1, '#fff2cc', 0]]), linear('gold', [[0, '#e3c16f'], [1, '#9c7a2e']])];
  const out = [rect(0, 0, W, H, {fill: '#14070a'})];
  out.push(face(cam, [[-16, 0, 0], [16, 0, 0], [16, 0, 15], [-16, 0, 15]], {fill: 'url(#wall)'}));
  // The stage behind the proscenium: back wall with a painted night sky and moon, floor, two lit actors and a door.
  out.push(face(cam, [[-7, -9, 1], [7, -9, 1], [7, -9, 8], [-7, -9, 8]], {fill: 'url(#set)'}));
  const moon = cam.project([3.6, -8.9, 6.2]);
  if (moon) out.push(circle(moon[0], moon[1], 900 / cam.depth([3.6, -8.9, 6.2]) * 0.06, {fill: '#f4efd8'}));
  out.push(face(cam, [[-7, -9, 1], [7, -9, 1], [7, 0, 1], [-7, 0, 1]], {fill: '#6b4a2e'}));
  out.push(face(cam, [[-5.5, -8.95, 1], [-3.8, -8.95, 1], [-3.8, -8.95, 4.4], [-5.5, -8.95, 4.4]], {fill: '#3a2a1c'}));
  const pool = cam.project([0.5, -4, 1.02]);
  if (pool) out.push(ellipse(pool[0], pool[1], 700 / pool[2] * 0.6, 700 / pool[2] * 0.18, {fill: 'url(#spot)'}));
  for (const [x, h, c] of [[-1.2, 1.75, '#2c1f3a'], [1.6, 1.65, '#5a1e1e']]) {
    const p = cam.project([x, -4, 1 + h]), q = cam.project([x, -4, 1]);
    if (p && q) {const hh = q[1] - p[1]; out.push(path(d('M', q[0] - hh * 0.16, q[1], 'L', q[0] - hh * 0.1, q[1] - hh * 0.75, 'L', q[0] + hh * 0.1, q[1] - hh * 0.75, 'L', q[0] + hh * 0.16, q[1], 'Z'), {fill: c}), circle(p[0], p[1] + hh * 0.1, hh * 0.1, {fill: '#e7c3a0'}));}
  }
  // Proscenium frame, valance and side drapes; the pit rail; boxes on the side walls.
  out.push(face(cam, [[-7.6, 0.05, 0], [-6.6, 0.05, 0], [-6.6, 0.05, 8.4], [-7.6, 0.05, 8.4]], {fill: 'url(#gold)'}), face(cam, [[6.6, 0.05, 0], [7.6, 0.05, 0], [7.6, 0.05, 8.4], [6.6, 0.05, 8.4]], {fill: 'url(#gold)'}));
  out.push(face(cam, [[-7.6, 0.05, 8.4], [7.6, 0.05, 8.4], [7.6, 0.05, 9.4], [-7.6, 0.05, 9.4]], {fill: 'url(#gold)'}));
  out.push(face(cam, [[-6.6, 0.1, 7.2], [6.6, 0.1, 7.2], [6.6, 0.1, 8.4], [-6.6, 0.1, 8.4]], {fill: 'url(#drape)'}));
  for (const s of [-1, 1]) out.push(face(cam, [[s * 6.6, 0.1, 0], [s * 5.4, 0.1, 0], [s * 5.7, 0.1, 8.4], [s * 6.6, 0.1, 8.4]], {fill: 'url(#drape)'}));
  out.push(face(cam, [[-7, 1.6, 0], [7, 1.6, 0], [7, 1.6, 1.1], [-7, 1.6, 1.1]], {fill: '#1c0a0d'}), stroke(cam, [[-7, 1.6, 1.1], [7, 1.6, 1.1]], {stroke: '#d6b25e', 'stroke-width': 1.4}));
  for (const s of [-1, 1]) {
    out.push(face(cam, [[s * 15.9, 0, 0], [s * 15.9, 40, 0], [s * 15.9, 40, 15], [s * 15.9, 0, 15]], {fill: '#250b10'}));
    for (const y of [4, 10, 16]) for (const zz of [5, 9.5]) {
      out.push(face(cam, [[s * 15.8, y, zz], [s * 15.8, y + 4.4, zz], [s * 15.8, y + 4.4, zz + 2.6], [s * 15.8, y, zz + 2.6]], {fill: '#120507'}));
      out.push(stroke(cam, [[s * 15.7, y, zz], [s * 15.7, y + 4.4, zz]], {stroke: '#d6b25e', 'stroke-width': 1.2}));
    }
  }
  // Rows of the orchestra floor between the pit and the seat (raked), each with its seated audience.
  const rowsUntil = level ? 26 : eye[1] - 2.2;
  for (let y = 2.6; y <= rowsUntil; y += 0.95) {
    const zr = (y - 2.6) * 0.09, row = face(cam, [[-11, y, zr], [11, y, zr], [11, y, zr + 0.75], [-11, y, zr + 0.75]], {fill: '#8e1424'});
    out.push(row);
    const far = cam.depth([0, y, zr]) > 14;
    for (let x = -10.5; x <= 10.5; x += far ? 0.9 : 0.55) {
      if (r() < (far ? 0.45 : 0.25)) continue;
      const p = cam.project([x + r.range(-0.08, 0.08), y + 0.2, zr + 1.05]);
      if (p && p[0] > -10 && p[0] < W + 10) out.push(circle(p[0], p[1], Math.min(8, Math.max(0.7, 0.2 * cam.focal / p[2])), {fill: r.pick(['#1b1210', '#3a2a22', '#5b4436', '#2a1d18', '#7b5a44'])}));
    }
  }
  if (level) out.push(...railing(H - (band === 'front' ? 46 : 30), '#3d1219'), rect(0, H - (band === 'front' ? 49 : 33), W, 4, {fill: 'url(#gold)'}));
  if (band !== 'front' || level === 0) {
    const n = band === 'back' ? 3 : band === 'middle' ? 2 : 0;
    if (n) out.push(...seatRows(r, {rows: n, seat: '#8e1424', crowd: ['#2b2230', '#4a3b2e', '#1f2b3a', '#5c2a2a'], top: H - (n === 3 ? 56 : 38)}));
  }
  out.push(sign(venue.sections.find(x => x.section_id === sectionId).name, '#7a5a1e'));
  return {defs, body: out};
}

// The picture for one section and band of a venue, and its alt text (names as the page shows them).
function seatView(venue, sectionId, band) {
  const kind = venue.venue_id === 'venue-brannock-field' ? field : venue.venue_id === 'venue-wexley-pavilion' ? arena : hall;
  const s = venue.sections.find(x => x.section_id === sectionId);
  const {defs, body} = kind(venue, sectionId, band);
  const title = 'View from the ' + BAND_WORD[band] + ' of ' + s.name + ' at ' + venue.name;
  return {title, svg: svg(W, H, title, defs, body)};
}
module.exports = {seatView, bandOf, BANDS, placeOnMap};
