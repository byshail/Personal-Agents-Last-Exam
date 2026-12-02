'use strict';
// One picture per show, as a StubHub event card shows the performer or the two teams. A game is drawn in one of five
// framings (the crests face to face, the ground at the game's hour, two players, the home end, the visitors' emblem),
// a concert in one of three (on stage, a press photo, an album cover of the act's motif), a play in one of two (the
// set on stage, a poster). Repeat fixtures and second dates of an act take the next framing, so no two cards for the
// same opponent or act look alike; colours, line-ups and motifs belong to the team or act (dev/art/emblems.cjs).
const {rng, tag, poly, rect, circle, ellipse, path, group, d, linear, radial, svg, mix, shade} = require('./svg.cjs');
const {crest, TEAMS, M, PERFORMERS, C} = require('./emblems.cjs');
const {figure, INSTRUMENTS, shirt, SKINS, HAIRS, HAIR} = require('./people.cjs');

const W = 600, H = 400, HOME = 'Port Ellery Saltjacks';
const hourOf = iso => Number(iso.slice(11, 13)), monthOf = iso => Number(iso.slice(5, 7));
const text = (x, y, size, colour, value, extra = {}) => tag('text', {x, y, 'font-family': 'Helvetica, Arial, sans-serif', 'font-weight': 800, 'font-size': size, fill: colour, 'text-anchor': 'middle', ...extra}, value);
// The sky at the show's hour: afternoon, golden hour or under lights.
function skyOf(iso) {
  const h = hourOf(iso), m = monthOf(iso), winter = [11, 12, 1, 2].includes(m);
  if (h < 16) return {top: winter ? '#8fb3cf' : '#5fa8dd', bottom: winter ? '#dfe7ec' : '#cfe8f6', night: false, word: 'afternoon'};
  if (h < 19) return {top: '#3b3f7a', bottom: '#f39a5b', night: false, word: 'evening'};
  return {top: '#070d1f', bottom: '#1e2c52', night: true, word: 'night'};
}
const grain = (id, colour, opacity) => tag('pattern', {id, width: 6, height: 6, patternUnits: 'userSpaceOnUse'}, circle(1, 1, 0.7, {fill: colour, opacity}), circle(4, 3.5, 0.6, {fill: colour, opacity: opacity * 0.7}));

// ---------- games ----------
// A crowd: a tile of heads and shirts in the given colours, repeated over the band (the tile is drawn once per picture).
function crowdTile(id, r, colours, base) {
  const dots = [];
  for (let y = 3; y < 28; y += 6.5) for (let x = 2 + (y % 2) * 3; x < 39; x += 6) dots.push(circle(x + r.range(-1, 1), y + r.range(-1.2, 1.2), 2.1, {fill: r.pick(colours), opacity: 0.88}));
  return tag('pattern', {id, width: 39, height: 29, patternUnits: 'userSpaceOnUse'}, rect(0, 0, 39, 29, {fill: base}), dots);
}
const crowdBand = (y0, y1, id = 'crowd') => [rect(0, y0, W, y1 - y0, {fill: 'url(#' + id + ')'})];
function floodlights(xs, top, glow = true) {
  return xs.map(x => group({}, path(d('M', x, H, 'L', x, top + 14), {stroke: '#4a5560', 'stroke-width': 4}), rect(x - 18, top, 36, 16, {fill: '#fffbe6', rx: 2}),
    glow ? circle(x, top + 8, 60, {fill: 'url(#flood)'}) : ''));
}
const GAME_FRAMES = {
  matchup(show, away, r, sky) {
    const h = TEAMS[HOME].colours, a = TEAMS[away].colours;
    return {defs: [radial('flood', [[0, '#ffffff', 0.7], [1, '#ffffff', 0]]), linear('fade', [[0, '#000000', 0], [1, '#000000', 0.55]]), crowdTile('crowd', r, [...h, ...a], shade(h[0], -0.55))], body: [
      poly([[0, 0], [W * 0.56, 0], [W * 0.44, H], [0, H]], {fill: h[0]}), poly([[W * 0.56, 0], [W, 0], [W, H], [W * 0.44, H]], {fill: a[0]}),
      ...Array.from({length: 9}, (_, i) => poly([[W / 2, H * 0.48], [W / 2 + Math.cos(i * 0.7) * 700, H * 0.48 + Math.sin(i * 0.7) * 700], [W / 2 + Math.cos(i * 0.7 + 0.18) * 700, H * 0.48 + Math.sin(i * 0.7 + 0.18) * 700]], {fill: '#ffffff', opacity: 0.06})),
      poly([[W * 0.56 - 6, 0], [W * 0.56 + 6, 0], [W * 0.44 + 6, H], [W * 0.44 - 6, H]], {fill: h[1]}),
      ...crowdBand(H - 70, H), rect(0, H - 70, W, 70, {fill: 'url(#fade)'}),
      crest(HOME, 165, 175, 190), crest(away, 435, 175, 190),
      circle(W / 2, 188, 30, {fill: '#ffffff'}), text(W / 2, 199, 30, '#14232b', 'V'),
    ]};
  },
  ground(show, away, r, sky, k) {
    const h = TEAMS[HOME].colours, a = TEAMS[away].colours, cx = W / 2, flip = k % 2 === 1;
    const body = [rect(0, 0, W, H, {fill: 'url(#sky)'})];
    if (sky.night) for (let i = 0; i < 40; i++) body.push(circle(r.range(0, W), r.range(0, 120), r.range(0.5, 1.4), {fill: '#ffffff', opacity: r.range(0.3, 0.9)}));
    else for (let i = 0; i < 4; i++) {const x = r.range(40, 560), y = r.range(20, 110), w = r.range(50, 110); body.push(ellipse(x, y, w, w * 0.22, {fill: '#ffffff', opacity: sky.word === 'evening' ? 0.25 : 0.7}), ellipse(x + w * 0.3, y - w * 0.12, w * 0.5, w * 0.2, {fill: '#ffffff', opacity: sky.word === 'evening' ? 0.2 : 0.6}));}
    // The harbour behind the ground: cranes and the water line.
    for (const [x, hh, f] of [[60, 120, 1], [130, 140, -1], [480, 125, 1], [545, 110, -1]]) body.push(path(d('M', x, 210, 'L', x, 210 - hh, 'L', x + 70 * f, 210 - hh - 6, 'M', x, 210 - hh + 14, 'L', x + 50 * f, 210 - hh + 4), {stroke: sky.night ? '#2a3a5a' : '#6f8090', 'stroke-width': 5, fill: 'none'}));
    body.push(rect(0, 205, W, 20, {fill: sky.night ? '#13203a' : '#7fa6bf'}));
    // The bowl: roof, stands with the crowd, the pitch with its markings, floodlights.
    body.push(ellipse(cx, 300, 330, 120, {fill: '#c9ced2'}), ellipse(cx, 304, 312, 106, {fill: 'url(#crowd)'}));
    // The visitors' end, in their colours, on the left or right of the far stand.
    const t0 = flip ? Math.PI * 1.05 : Math.PI * 1.72, t1 = t0 + Math.PI * 0.23, arc = t => [cx + Math.cos(t) * 312, 304 + Math.sin(t) * 106];
    body.push(path(d('M', ...arc(t0), 'A', 312, 106, 0, 0, 1, ...arc(t1), 'L', cx + Math.cos(t1) * 230, 304 + Math.sin(t1) * 78, 'A', 230, 78, 0, 0, 0, cx + Math.cos(t0) * 230, 304 + Math.sin(t0) * 78, 'Z'), {fill: 'url(#away)'}));
    // The visitors' tifo held up in their end: their emblem on their colour.
    const tm = (t0 + t1) / 2, tx = cx + Math.cos(tm) * 272, ty = 304 + Math.sin(tm) * 92;
    body.push(rect(tx - 46, ty - 30, 92, 50, {fill: a[0], stroke: a[1], 'stroke-width': 3}), C[TEAMS[away].charge](tx, ty - 5, 44, a[2] || '#ffffff'));
    // The big screen over the far stand: both crests.
    const screen = [rect(cx - 5, 214, 10, 24, {fill: '#4a5560'}), rect(cx - 132, 112, 264, 104, {fill: '#111418', rx: 5}), rect(cx - 125, 119, 250, 90, {fill: '#1b2530'}),
      rect(cx - 125, 119, 125, 90, {fill: h[0], opacity: 0.55}), rect(cx, 119, 125, 90, {fill: a[0], opacity: 0.55}), crest(HOME, cx - 62, 164, 76), crest(away, cx + 62, 164, 76), circle(cx, 166, 14, {fill: '#ffffff'}), text(cx, 172, 15, '#14232b', 'V')];
    body.push(poly([[150, 318], [450, 318], [540, 400], [60, 400]], {fill: '#3f8f47'}));
    for (let i = 0; i < 8; i++) body.push(poly([[150 + i * 37.5, 318], [150 + (i + 1) * 37.5, 318], [60 + (i + 1) * 60, 400], [60 + i * 60, 400]], {fill: i % 2 ? '#4a9a52' : '#3f8f47'}));
    body.push(path(d('M', 150, 318, 'L', 450, 318, 'L', 540, 400, 'M', 60, 400, 'L', 150, 318, 'M', 300, 318, 'L', 300, 400), {stroke: '#f6f8f4', 'stroke-width': 2, fill: 'none'}), ellipse(300, 352, 44, 14, {fill: 'none', stroke: '#f6f8f4', 'stroke-width': 2}));
    body.push(...floodlights([40, 560], 70, sky.night || sky.word === 'evening'));
    return {defs: [linear('sky', [[0, sky.top], [1, sky.bottom]]), radial('flood', [[0, '#fff8dc', 0.9], [1, '#fff8dc', 0]]), crowdTile('crowd', r, h, shade(h[0], -0.35)), crowdTile('away', r, a, shade(a[0], -0.35))],
      body: [flip ? group({transform: 'translate(' + W + ' 0) scale(-1 1)'}, body) : body, screen]};
  },
  players(show, away, r, sky) {
    const h = TEAMS[HOME], a = TEAMS[away];
    const body = [rect(0, 0, W, H, {fill: 'url(#bg)'}), ...crowdBand(60, 230), rect(0, 60, W, 170, {fill: 'url(#blur)'}),
      rect(0, 230, W, 170, {fill: '#3c8a44'}), ...[0, 1, 2, 3].map(i => rect(0, 230 + i * 44, W, 22, {fill: '#46964d'})), rect(0, 228, W, 6, {fill: '#e8603c'}),
      circle(300, 140, 220, {fill: 'url(#spot)'})];
    const pose1 = r.pick(['kick', 'run', 'header']), pose2 = pose1 === 'header' ? 'header' : r.pick(['run', 'kick']);
    body.push(figure({pose: pose2, x: 380, y: 372, h: 250, skin: r.pick(SKINS), hair: r.pick(HAIRS), style: r.pick(['short', 'curly', 'bald', 'ponytail']), top: a.colours[0], bottom: a.colours[2] || '#ffffff', flip: true, kit: shirt(a.colours[0], a.colours[1], a.kit)}));
    body.push(figure({pose: pose1, x: 230, y: 380, h: 270, skin: r.pick(SKINS), hair: r.pick(HAIRS), style: r.pick(['short', 'curly', 'mohawk', 'bun']), top: h.colours[0], bottom: '#f4efe6', kit: shirt(h.colours[0], h.colours[1], h.kit), instrument: pose1 === 'kick' ? INSTRUMENTS.ball() : null}));
    if (pose1 !== 'kick') body.push(circle(310, pose1 === 'header' ? 96 : 330, 13, {fill: '#f8f8f4', stroke: '#222', 'stroke-width': 1.5}), circle(310, pose1 === 'header' ? 96 : 330, 5, {fill: '#222'}));
    body.push(crest(HOME, 48, 46, 58), crest(away, W - 48, 46, 58));
    return {defs: [linear('bg', [[0, sky.top], [1, sky.bottom]]), linear('blur', [[0, '#ffffff', 0.15], [1, '#000000', 0.35]]), radial('spot', [[0, '#ffffff', 0.25], [1, '#ffffff', 0]]), crowdTile('crowd', r, [...h.colours, ...a.colours], shade(h.colours[0], -0.55))], body};
  },
  fans(show, away, r, sky, k) {
    const h = TEAMS[HOME].colours, a = TEAMS[away].colours;
    const body = [rect(0, 0, W, H, {fill: 'url(#sky)'}), ...floodlights([90, 510], 40, true)];
    // The home end's banner above the fans: a crest flag, a striped tifo or a pair of flags, by fixture.
    const banner = k % 3;
    if (banner === 0) body.push(path(d('M', 140, 60, 'Q', 300, 30, 460, 60, 'L', 460, 190, 'Q', 300, 160, 140, 190, 'Z'), {fill: h[0]}), path(d('M', 140, 150, 'Q', 300, 120, 460, 150, 'L', 460, 170, 'Q', 300, 140, 140, 170, 'Z'), {fill: h[1]}), crest(HOME, 300, 105, 90));
    else if (banner === 1) body.push(...Array.from({length: 8}, (_, i) => rect(60 + i * 60, 50, 60, 140, {fill: i % 2 ? h[1] : h[0]})), rect(60, 50, 480, 140, {fill: 'none', stroke: h[2], 'stroke-width': 4}), crest(HOME, 300, 120, 110));
    else body.push(path(d('M', 110, 40, 'L', 110, 200), {stroke: '#ddd', 'stroke-width': 4}), path(d('M', 112, 44, 'Q', 190, 30, 260, 50, 'L', 260, 130, 'Q', 190, 110, 112, 124, 'Z'), {fill: h[0]}), crest(HOME, 186, 86, 64),
      path(d('M', 490, 40, 'L', 490, 200), {stroke: '#ddd', 'stroke-width': 4}), path(d('M', 488, 44, 'Q', 410, 30, 340, 50, 'L', 340, 130, 'Q', 410, 110, 488, 124, 'Z'), {fill: h[1]}), C.anchor(414, 86, 60, h[2]));
    // Three rows of fans, scarves held up; a few visitors in their colours at the end.
    [[240, 120, 0.9], [300, 135, 1], [372, 150, 1.1]].forEach(([y, hh, k], row) => {
      for (let x = -20 + row * 18; x < W + 40; x += 62 * k) {
        const visitor = (k % 2 ? x < 70 : x > W - 90) && row < 2, colours = visitor ? a : h;
        body.push(figure({pose: r() < 0.7 ? 'cheer' : 'stand', x: x + r.range(-8, 8), y: y + hh * 0.9, h: hh, skin: r.pick(SKINS), hair: r.pick(HAIRS), style: r.pick(HAIR), top: r.pick([colours[0], colours[1], '#2a2a2a', colours[0]]), bottom: '#2b2f38', flip: r() < 0.5, instrument: INSTRUMENTS.scarf([colours[0], colours[2] || '#ffffff', colours[1]])}));
      }
    });
    return {defs: [linear('sky', [[0, sky.top], [1, mix(sky.bottom, '#000000', 0.2)]]), radial('flood', [[0, '#fff8dc', 0.85], [1, '#fff8dc', 0]])], body};
  },
  visitors(show, away, r, sky) {
    const t = TEAMS[away], [main, accent, light] = t.colours;
    const body = [rect(0, 0, W, H, {fill: 'url(#bg)'}), rect(0, 0, W, H, {fill: 'url(#grain)'})];
    for (let i = 0; i < 6; i++) body.push(circle(300, 190, 90 + i * 42, {fill: 'none', stroke: light, 'stroke-width': 1.5, opacity: 0.18 - i * 0.02}));
    body.push(C[t.charge](300, 185, 300, light), rect(0, 330, W, 70, {fill: shade(main, -0.45)}));
    body.push(crest(HOME, 230, 358, 64), text(300, 368, 26, '#ffffff', 'V'), crest(away, 370, 358, 64));
    return {defs: [radial('bg', [[0, mix(main, '#ffffff', 0.2)], [1, shade(main, -0.5)]], {r: 0.75}), grain('grain', accent, 0.35)], body};
  },
};
const GAME_ORDER = ['matchup', 'ground', 'players', 'fans', 'visitors'];

// ---------- concerts ----------
// The act's line-up for this programme: roles from the title, faces from the performer, so one ensemble keeps its
// players across its programmes.
function lineUp(show) {
  const p = PERFORMERS[show.title], people = rng('people|' + show.performer);
  return p.band.map((role, i) => ({role, skin: people.pick(SKINS), hair: people.pick(HAIRS), style: people.pick(HAIR), top: people.pick([p.palette[1], shade(p.palette[0], 0.15), '#1c1c22', '#e9e2d6', p.palette[2]]), bottom: people.pick(['#1a1a22', '#2b2f38', '#3a2a22'])}));
}
const ROLE = {
  sing: m => ({pose: m.k % 2 ? 'belt' : 'sing', instrument: INSTRUMENTS.mic()}), guitar: m => ({pose: 'rock', instrument: INSTRUMENTS.guitar(m.accent)}), bass: m => ({pose: 'guitar', instrument: INSTRUMENTS.bass(m.accent2)}),
  drums: m => ({pose: 'drums', instrument: INSTRUMENTS.drums(m.accent)}), keys: m => ({pose: 'keys', instrument: INSTRUMENTS.keys()}), piano: m => ({pose: 'seated', instrument: INSTRUMENTS.piano()}),
  violin: () => ({pose: 'violin', instrument: INSTRUMENTS.violin()}), cello: () => ({pose: 'seated', instrument: INSTRUMENTS.cello()}), conduct: () => ({pose: 'conduct', instrument: INSTRUMENTS.baton()}),
  horn: () => ({pose: 'horn', instrument: INSTRUMENTS.trumpet()}), choir: () => ({pose: 'hold', instrument: INSTRUMENTS.folder()}), accordion: m => ({pose: 'hold', instrument: INSTRUMENTS.accordion(m.accent)}),
  banjo: () => ({pose: 'guitar', instrument: INSTRUMENTS.banjo()}), dj: () => ({pose: 'dj', instrument: INSTRUMENTS.decks()}),
};
function band(show, {x0, x1, y, h, lit}) {
  const p = PERFORMERS[show.title], members = lineUp(show), n = members.length;
  return members.map((m, i) => {
    const role = ROLE[m.role]({k: i, accent: p.palette[1], accent2: p.palette[2]}), x = n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1);
    const front = m.role === 'sing' ? 1.08 : m.role === 'drums' || m.role === 'piano' || m.role === 'cello' ? 0.92 : 1;
    return figure({...role, x, y: y + (front - 1) * 40, h: h * front, skin: m.skin, hair: m.hair, style: m.style, top: m.top, bottom: m.bottom, flip: i % 2 === 1 && m.role !== 'piano', lit});
  });
}
const CONCERT_FRAMES = {
  stage(show, venue, r) {
    const p = PERFORMERS[show.title], [bg, main, accent] = p.palette, hall = venue.venue_id === 'venue-orrin-hall';
    const body = [rect(0, 0, W, H, {fill: hall ? '#1a070b' : '#05050b'})];
    if (hall) body.push(rect(20, 20, 560, 300, {fill: 'url(#screen)'}), rect(0, 0, 70, H, {fill: 'url(#drape)'}), rect(530, 0, 70, H, {fill: 'url(#drape)'}), rect(0, 0, W, 40, {fill: 'url(#drape)'}));
    else body.push(rect(70, 30, 460, 250, {fill: 'url(#screen)', rx: 4}));
    body.push(M[p.motif](300, 150, 230, [bg, main, accent]));
    for (let i = 0; i < 6; i++) {const x = 60 + i * 96; body.push(poly([[x, 0], [x - 70 + i * 20, 300], [x + 10 + i * 20, 300]], {fill: i % 2 ? main : accent, opacity: 0.16}));}
    body.push(rect(0, 290, W, 26, {fill: '#15131c'}), rect(0, 290, W, 3, {fill: accent, opacity: 0.7}));
    body.push(...band(show, {x0: 140, x1: 460, y: 300, h: 165, lit: accent}));
    // The audience in front of the stage: heads and raised hands, phone lights.
    for (let i = 0; i < 26; i++) {
      const x = i * 24 + r.range(-6, 6), y = 372 + r.range(-8, 10);
      body.push(ellipse(x, y + 26, 20, 22, {fill: '#07070c'}), circle(x, y, 13, {fill: '#0b0b12'}));
      if (r() < 0.35) body.push(path(d('M', x + 8, y + 6, 'L', x + 16, y - 40), {stroke: '#0b0b12', 'stroke-width': 7, 'stroke-linecap': 'round'}), r() < 0.5 ? rect(x + 12, y - 54, 7, 11, {fill: '#eaf4ff', rx: 1}) : '');
    }
    return {defs: [linear('screen', [[0, mix(bg, main, 0.35)], [1, shade(bg, -0.3)]]), linear('drape', [[0, '#7a0f1c'], [0.5, '#b01e2e'], [1, '#5a0a14']], {x2: 1, y2: 0})], body};
  },
  press(show, venue, r) {
    const p = PERFORMERS[show.title], [bg, main, accent] = p.palette;
    const body = [rect(0, 0, W, H, {fill: 'url(#wall)'}), rect(0, 0, W, H, {fill: 'url(#grain)'})];
    for (let i = 0; i < 5; i++) body.push(group({opacity: 0.3}, M[p.motif](60 + i * 120, 80 + (i % 2) * 40, 110, [bg, main, accent])));
    body.push(rect(0, 330, W, 70, {fill: shade(bg, -0.35)}));
    const n = p.band.length, members = lineUp(show);
    members.forEach((m, i) => {
      const x = n === 1 ? 300 : 120 + 360 * i / (n - 1), pose = m.role === 'sing' ? 'stand' : m.role === 'drums' || m.role === 'piano' || m.role === 'cello' ? 'hold' : ROLE[m.role]({k: i, accent: main, accent2: accent}).pose;
      const role = ROLE[m.role]({k: i, accent: main, accent2: accent}), keep = ['guitar', 'bass', 'banjo', 'violin', 'accordion', 'horn'].includes(m.role);
      body.push(figure({pose, x, y: 385 - (i % 2) * 10, h: 290 - (i % 2) * 18, skin: m.skin, hair: m.hair, style: m.style, top: m.top, bottom: m.bottom, flip: i % 2 === 1, instrument: keep ? role.instrument : null}));
    });
    return {defs: [radial('wall', [[0, mix(main, bg, 0.35)], [1, shade(bg, -0.2)]], {cy: 0.35, r: 0.8}), grain('grain', '#000000', 0.18)], body};
  },
  cover(show, venue, r) {
    const p = PERFORMERS[show.title], [bg, main, accent] = p.palette;
    const body = [rect(0, 0, W, H, {fill: 'url(#bg)'})];
    for (let i = 0; i < 7; i++) body.push(circle(300, 200, 60 + i * 34, {fill: 'none', stroke: accent, 'stroke-width': 1.2, opacity: 0.22 - i * 0.025}));
    body.push(rect(0, 0, W, H, {fill: 'url(#grain)'}), M[p.motif](300, 196, 330, [bg, main, accent]));
    const small = band(show, {x0: 230, x1: 370, y: 392, h: 62});
    body.push(group({opacity: 0.9}, small));
    return {defs: [radial('bg', [[0, mix(bg, main, 0.3)], [1, shade(bg, -0.45)]], {r: 0.8}), grain('grain', accent, 0.22)], body};
  },
};
const CONCERT_ORDER = ['stage', 'press', 'cover'];

// ---------- theatre ----------
const THEATRE_FRAMES = {
  set(show, venue, r) {
    const p = PERFORMERS[show.title], [bg, main, accent] = p.palette;
    const body = [rect(0, 0, W, H, {fill: '#14070a'}), rect(70, 50, 460, 300, {fill: 'url(#set)'}), circle(300, 200, 170, {fill: 'url(#spot)'})];
    body.push(M[p.motif](300, 175, 200, [bg, main, accent]), rect(70, 300, 460, 50, {fill: '#5b3d26'}), ellipse(300, 318, 170, 26, {fill: '#fff2cc', opacity: 0.25}));
    const cast = rng('cast|' + show.title);
    body.push(figure({pose: 'stand', x: 200, y: 330, h: 140, skin: cast.pick(SKINS), hair: cast.pick(HAIRS), style: cast.pick(HAIR), top: shade(main, -0.3), bottom: '#2a1d18'}));
    body.push(figure({pose: cast.pick(['hold', 'conduct', 'sing']), x: 410, y: 334, h: 150, skin: cast.pick(SKINS), hair: cast.pick(HAIRS), style: cast.pick(HAIR), top: shade(accent, -0.35), bottom: '#1f1a26', flip: true}));
    body.push(rect(0, 0, 70, H, {fill: 'url(#drape)'}), rect(530, 0, 70, H, {fill: 'url(#drape)'}), path(d('M', 0, 0, 'L', W, 0, 'L', W, 58, 'Q', 450, 76, 300, 58, 'Q', 150, 76, 0, 58, 'Z'), {fill: 'url(#drape)'}));
    body.push(rect(62, 44, 476, 8, {fill: '#d6b25e'}), rect(0, 350, W, 50, {fill: '#0d0406'}));
    return {defs: [linear('set', [[0, shade(bg, -0.2)], [1, mix(bg, accent, 0.35)]]), radial('spot', [[0, '#fff2cc', 0.4], [1, '#fff2cc', 0]]), linear('drape', [[0, '#6a0c18'], [0.5, '#a51b2b'], [1, '#5a0a14']], {x2: 1, y2: 0})], body};
  },
  poster(show, venue, r) {
    const p = PERFORMERS[show.title], [bg, main, accent] = p.palette;
    const body = [rect(0, 0, W, H, {fill: 'url(#bg)'}), rect(0, 0, W, H, {fill: 'url(#grain)'}), M[p.motif](300, 190, 340, [bg, main, accent])];
    body.push(rect(14, 14, W - 28, H - 28, {fill: 'none', stroke: accent, 'stroke-width': 2, opacity: 0.7}), rect(22, 22, W - 44, H - 44, {fill: 'none', stroke: accent, 'stroke-width': 0.8, opacity: 0.5}));
    const cast = rng('cast|' + show.title + '|poster');
    for (const [x, f] of [[90, false], [510, true]]) body.push(group({opacity: 0.9}, figure({pose: cast.pick(['stand', 'hold']), x, y: 378, h: 120, skin: '#0b0b0d', hair: '#0b0b0d', style: cast.pick(HAIR), top: '#0b0b0d', bottom: '#0b0b0d', flip: f})));
    return {defs: [radial('bg', [[0, mix(bg, '#ffffff', 0.18)], [1, shade(bg, -0.4)]], {r: 0.8}), grain('grain', '#000000', 0.2)], body};
  },
};
const THEATRE_ORDER = ['set', 'poster'];

// The picture for a show. `all` is every show, for the show's place among the same fixture or act.
function eventArt(show, venue, all) {
  const r = rng('event|' + show.show_id);
  const same = all.filter(s => s.title === show.title).map(s => s.show_id), k = same.indexOf(show.show_id);
  if (show.kind === 'sports') {
    const away = show.title.split(' v ')[1], oi = Object.keys(TEAMS).indexOf(away), frame = GAME_ORDER[(k + oi) % GAME_ORDER.length], sky = skyOf(show.starts_at);
    const {defs, body} = GAME_FRAMES[frame](show, away, r, sky, k);
    return {frame, svg: svg(W, H, show.title + ' (' + {matchup: 'the two crests', ground: 'Brannock Field in the ' + sky.word, players: 'two players', fans: 'the home end', visitors: 'the visitors\' emblem'}[frame] + ')', defs, body)};
  }
  if (show.kind === 'theatre') {
    const frame = THEATRE_ORDER[k % 2], {defs, body} = THEATRE_FRAMES[frame](show, venue, r);
    return {frame, svg: svg(W, H, show.title + (frame === 'set' ? ' (the set on stage)' : ' (poster)'), defs, body)};
  }
  const base = Object.keys(PERFORMERS).indexOf(show.title), frame = CONCERT_ORDER[(base + k) % 3], {defs, body} = CONCERT_FRAMES[frame](show, venue, r);
  return {frame, svg: svg(W, H, (show.performer === show.title ? show.title : show.performer + ': ' + show.title) + ({stage: ' on stage', press: ' (press photo)', cover: ' (album cover)'}[frame]), defs, body)};
}
module.exports = {eventArt};
