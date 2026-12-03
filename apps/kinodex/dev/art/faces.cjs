'use strict';
// Portraits for people (IMDb-style headshots on a plain backdrop), avatars for review authors (a portrait or an
// emblem chosen from the handle, as members pick on Letterboxd) and the six streaming-service marks.
const {rng, rect, circle, ellipse, poly, path, line, place, radial, linear, svg, mix, shade, text, tag} = require('./svg.cjs');
const {M} = require('./motifs.cjs');

const SKIN = ['#f6dcc8', '#f1cfb4', '#e8bf9c', '#dcae86', '#c99470', '#b57d58', '#9a6644', '#7e5034', '#643c26', '#4a2c1c'];
const HAIR = ['#14100c', '#2a1c12', '#3e2a1a', '#5a3a22', '#7a4a26', '#a3542a', '#c88a4a', '#dcb478', '#e8d6a8', '#8a8a8a', '#c8c8c8', '#5a5048'];
const BACK = ['#d8d4cc', '#c8d0d8', '#d8ccc4', '#c4ccc0', '#d0c8d8', '#bcc4cc', '#e0d8c8', '#a8b0b8', '#cfc2b0', '#b8c8c4', '#d4c4c8', '#9aa4a8', '#e4e0d8', '#c0b8a8'];
const CLOTH = ['#1e2a3a', '#3a3a3a', '#6a2a2a', '#2a4a3a', '#8a6a3a', '#4a3a6a', '#2a5a7a', '#c8c0b0', '#7a7a7a', '#a83a2a', '#2a2a2a', '#5a6a3a', '#d8a83a', '#e8e4dc', '#3a6a8a', '#8a3a5a'];
// First names in the data that are usually women's names; used only to keep beards off them.
const WOMEN = new Set(('Aaliyah Ada Adaeze Adele Agnieszka Aiko Aisha Alba Alice Alma Ama Amina Anjali Antonia Anwen Asha Astrid Ayesha Beatriz Bettina Bianca Birgit Bronwen Camila Carmen Caroline Cecilia Chiara Chloe ' +
  'Clemence Colette Constance Dalia Deepa Dina Dorota Efua Eileen Eliza Elif Esi Esther Eun-ji Fatima Farah Folake Francesca Freya Gabriela Gemma Georgia Giulia Grainne Gulsen Gwen Hana Hannelore Helga Honor ' +
  'Ifeoma Ilona Imogen Ines Ingrid Ioana Jelena Johanna Josefina Juniper Karin Kasia Kate Keiko Kelly Keturah Laila Leila Leonie Lettie Liesel Linnea Lorna Lucia Mairead Manon Marcela Margit Mariana Marisol ' +
  'Marta Matilda Maura Meredith Mia Miriam Mona Nadia Naledi Naoko Natalia Nell Niamh Noor Nuala Octavia Odette Olivia Oona Orla Paloma Parisa Paulina Penelope Petra Philippa Pilar Precious Priyanka Rahel ' +
  'Raisa Rania Rebecca Rina Roisin Rosa Rosalind Sabine Sadia Saoirse Selin Seo-yeon Serena Shirin Sigrid Silvia Simone Siobhan Siri Solveig Svetlana Talia Tamar Thandiwe Thea Theodora Ulrike Uma Valentina ' +
  'Vanessa Veronika Vilja Viola Wanjiru Wilhelmina Xiomara Yasmin Yevgenia Yolanda Zainab Zara Zeynep Zofia Dana Mira Jules').split(' '));

// Hair drawn behind the head (long styles) and on top of it. Head centre (0, 0), half-width hw, half-height hh.
const HAIR_BACK = {
  long: (hw, hh, c) => path('M' + -hw * 1.15 + ' ' + -hh * 0.2 + ' Q' + -hw * 1.3 + ' ' + hh * 1.5 + ' ' + -hw * 0.9 + ' ' + hh * 2.1 + ' H' + hw * 0.9 + ' Q' + hw * 1.3 + ' ' + hh * 1.5 + ' ' + hw * 1.15 + ' ' + -hh * 0.2 + 'Z', c),
  bob: (hw, hh, c) => path('M' + -hw * 1.18 + ' ' + -hh * 0.3 + ' Q' + -hw * 1.3 + ' ' + hh * 0.8 + ' ' + -hw * 1.0 + ' ' + hh * 0.95 + ' H' + hw * 1.0 + ' Q' + hw * 1.3 + ' ' + hh * 0.8 + ' ' + hw * 1.18 + ' ' + -hh * 0.3 + 'Z', c),
  wavy: (hw, hh, c) => path('M' + -hw * 1.2 + ' ' + -hh * 0.2 + ' Q' + -hw * 1.6 + ' ' + hh * 0.6 + ' ' + -hw * 1.1 + ' ' + hh * 1.0 + ' Q' + -hw * 1.5 + ' ' + hh * 1.5 + ' ' + -hw * 1.0 + ' ' + hh * 1.8 + ' H' + hw * 1.0 + ' Q' + hw * 1.5 + ' ' + hh * 1.5 + ' ' + hw * 1.1 + ' ' + hh * 1.0 + ' Q' + hw * 1.6 + ' ' + hh * 0.6 + ' ' + hw * 1.2 + ' ' + -hh * 0.2 + 'Z', c),
  afro: (hw, hh, c) => circle(0, -hh * 0.15, hw * 1.55, c),
  bun: (hw, hh, c) => circle(0, -hh * 1.25, hw * 0.45, c),
  ponytail: (hw, hh, c) => ellipse(hw * 0.9, hh * 0.2, hw * 0.32, hh * 0.8, c, {transform: 'rotate(-15 ' + hw * 0.9 + ' ' + hh * 0.2 + ')'})
};
const HAIR_TOP = {
  crop: (hw, hh, c) => path('M' + -hw * 1.02 + ' ' + -hh * 0.15 + ' Q' + -hw * 1.05 + ' ' + -hh * 1.15 + ' 0 ' + -hh * 1.12 + ' Q' + hw * 1.05 + ' ' + -hh * 1.15 + ' ' + hw * 1.02 + ' ' + -hh * 0.15 + ' Q' + hw * 0.8 + ' ' + -hh * 0.75 + ' 0 ' + -hh * 0.72 + ' Q' + -hw * 0.8 + ' ' + -hh * 0.75 + ' ' + -hw * 1.02 + ' ' + -hh * 0.15 + 'Z', c),
  side: (hw, hh, c) => path('M' + -hw * 1.05 + ' ' + -hh * 0.1 + ' Q' + -hw * 1.1 + ' ' + -hh * 1.2 + ' ' + hw * 0.1 + ' ' + -hh * 1.15 + ' Q' + hw * 1.15 + ' ' + -hh * 1.05 + ' ' + hw * 1.05 + ' ' + -hh * 0.2 + ' Q' + hw * 0.6 + ' ' + -hh * 0.85 + ' ' + -hw * 0.3 + ' ' + -hh * 0.6 + ' Q' + -hw * 0.8 + ' ' + -hh * 0.5 + ' ' + -hw * 1.05 + ' ' + -hh * 0.1 + 'Z', c),
  buzz: (hw, hh, c) => path('M' + -hw * 0.98 + ' ' + -hh * 0.3 + ' Q' + -hw + ' ' + -hh * 1.06 + ' 0 ' + -hh * 1.04 + ' Q' + hw + ' ' + -hh * 1.06 + ' ' + hw * 0.98 + ' ' + -hh * 0.3 + ' Q' + hw * 0.7 + ' ' + -hh * 0.8 + ' 0 ' + -hh * 0.8 + ' Q' + -hw * 0.7 + ' ' + -hh * 0.8 + ' ' + -hw * 0.98 + ' ' + -hh * 0.3 + 'Z', c, {opacity: 0.85}),
  bald: (hw, hh, c) => path('M' + -hw * 1.02 + ' ' + -hh * 0.05 + ' Q' + -hw * 1.06 + ' ' + -hh * 0.5 + ' ' + -hw * 0.8 + ' ' + -hh * 0.45 + ' M' + hw * 1.02 + ' ' + -hh * 0.05 + ' Q' + hw * 1.06 + ' ' + -hh * 0.5 + ' ' + hw * 0.8 + ' ' + -hh * 0.45, 'none', {stroke: c, 'stroke-width': hw * 0.18}),
  curls: (hw, hh, c) => Array.from({length: 11}, (_, i) => { const a = Math.PI * (1.05 + i * 0.09); return circle(Math.cos(a) * hw * 0.95, -hh * 0.25 + Math.sin(a) * hh * 0.95, hw * 0.3, c); }).join(''),
  fringe: (hw, hh, c) => path('M' + -hw * 1.08 + ' ' + hh * 0.1 + ' Q' + -hw * 1.15 + ' ' + -hh * 1.2 + ' 0 ' + -hh * 1.15 + ' Q' + hw * 1.15 + ' ' + -hh * 1.2 + ' ' + hw * 1.08 + ' ' + hh * 0.1 + ' L' + hw * 0.85 + ' ' + -hh * 0.45 + ' H' + -hw * 0.85 + 'Z', c),
  parted: (hw, hh, c) => path('M' + -hw * 1.1 + ' ' + hh * 0.2 + ' Q' + -hw * 1.2 + ' ' + -hh * 1.15 + ' ' + -hw * 0.05 + ' ' + -hh * 1.1 + ' Q' + -hw * 0.4 + ' ' + -hh * 0.5 + ' ' + -hw * 0.95 + ' ' + -hh * 0.2 + 'Z M' + hw * 1.1 + ' ' + hh * 0.2 + ' Q' + hw * 1.2 + ' ' + -hh * 1.15 + ' ' + -hw * 0.05 + ' ' + -hh * 1.1 + ' Q' + hw * 0.5 + ' ' + -hh * 0.5 + ' ' + hw * 0.95 + ' ' + -hh * 0.2 + 'Z', c),
  quiff: (hw, hh, c) => path('M' + -hw * 1.0 + ' ' + -hh * 0.2 + ' Q' + -hw * 1.0 + ' ' + -hh * 1.0 + ' ' + -hw * 0.2 + ' ' + -hh * 1.35 + ' Q' + hw * 0.9 + ' ' + -hh * 1.5 + ' ' + hw * 1.0 + ' ' + -hh * 0.2 + ' Q' + hw * 0.7 + ' ' + -hh * 0.75 + ' 0 ' + -hh * 0.75 + ' Q' + -hw * 0.7 + ' ' + -hh * 0.75 + ' ' + -hw * 1.0 + ' ' + -hh * 0.2 + 'Z', c),
  wrap: (hw, hh, c) => path('M' + -hw * 1.25 + ' ' + hh * 0.9 + ' Q' + -hw * 1.35 + ' ' + -hh * 1.3 + ' 0 ' + -hh * 1.3 + ' Q' + hw * 1.35 + ' ' + -hh * 1.3 + ' ' + hw * 1.25 + ' ' + hh * 0.9 + ' Q' + hw * 0.95 + ' ' + -hh * 0.6 + ' 0 ' + -hh * 0.62 + ' Q' + -hw * 0.95 + ' ' + -hh * 0.6 + ' ' + -hw * 1.25 + ' ' + hh * 0.9 + 'Z', c)
};
const STYLES = {
  women: [['long', 'parted'], ['bob', 'fringe'], ['wavy', 'side'], ['afro', null], ['bun', 'crop'], ['long', 'fringe'], ['ponytail', 'crop'], [null, 'curls'], ['bob', 'parted'], ['wavy', 'parted'], [null, 'wrap'], [null, 'buzz'], [null, 'side']],
  men: [[null, 'crop'], [null, 'side'], [null, 'buzz'], [null, 'bald'], [null, 'curls'], ['afro', null], [null, 'quiff'], [null, 'parted'], ['bob', 'parted'], [null, 'fringe'], ['ponytail', 'side']],
  any: null
};

function portrait(key, name, {w = 240, h = 300, round = false, style} = {}) {
  const r = rng('face', key), first = name.split(' ')[0];
  const woman = WOMEN.has(first), set = woman ? STYLES.women : r() < 0.85 ? STYLES.men : STYLES.women;
  const skin = r.pick(SKIN), age = r(), grey = age > 0.78;
  const hairColour = grey ? r.pick(['#8a8a8a', '#c8c8c8', '#a8a49c', '#e0ddd6']) : r.pick(HAIR.slice(0, 9));
  const [back, top] = r.pick(set), back2 = style === 'flat' ? r.pick(['#f2c14e', '#7ac7c4', '#f28b82', '#a7c7e7', '#c3b1e1', '#b5d99c', '#f7a072', '#9ad1d4']) : r.pick(BACK);
  const cloth = r.pick(CLOTH), cx = w / 2 + r.range(-6, 6), cy = h * 0.43 + r.range(-6, 8);
  const hw = w * r.range(0.2, 0.245), hh = hw * r.range(1.18, 1.38), jaw = r.range(0.7, 0.95);
  const ink = shade(skin, -0.55), lipC = mix(skin, '#a83a4a', 0.35);
  let s = '';
  const bg = radial('b', [[0, shade(back2, 0.25)], [1, shade(back2, -0.12)]], {cx: 0.5, cy: 0.35, r: 0.75});
  s += rect(0, 0, w, h, 'url(#b)');
  // Shoulders and clothes.
  const sw = w * r.range(0.36, 0.46), sy = cy + hh * 1.45;
  const neckline = r.int(5);
  s += path('M' + (w / 2 - sw - 30) + ' ' + h + ' Q' + (w / 2 - sw) + ' ' + (sy + 4) + ' ' + (w / 2 - sw * 0.35) + ' ' + sy + ' H' + (w / 2 + sw * 0.35) + ' Q' + (w / 2 + sw) + ' ' + (sy + 4) + ' ' + (w / 2 + sw + 30) + ' ' + h + 'Z', cloth);
  s += rect(cx - hw * 0.34, cy + hh * 0.6, hw * 0.68, hh * 0.95, shade(skin, -0.12));
  if (neckline === 0) s += path('M' + (cx - hw * 0.5) + ' ' + sy + ' Q' + cx + ' ' + (sy + hh * 0.5) + ' ' + (cx + hw * 0.5) + ' ' + sy + 'Z', shade(skin, -0.08));
  if (neckline === 1) s += poly([[cx - hw * 0.45, sy], [cx, sy + hh * 0.7], [cx + hw * 0.45, sy]], shade(skin, -0.08)) + poly([[cx - hw * 0.5, sy - 2], [cx - hw * 0.1, sy + hh * 0.55], [cx - hw * 0.65, sy + hh * 0.3]], '#f4f2ee') + poly([[cx + hw * 0.5, sy - 2], [cx + hw * 0.1, sy + hh * 0.55], [cx + hw * 0.65, sy + hh * 0.3]], '#f4f2ee');
  if (neckline === 2) s += rect(cx - hw * 0.45, sy - hh * 0.25, hw * 0.9, hh * 0.35, shade(cloth, 0.15), {rx: 6});
  if (neckline === 3) s += poly([[cx - hw * 0.3, sy], [cx, sy + hh * 0.9], [cx + hw * 0.3, sy]], '#f4f2ee') + poly([[cx - 5, sy + 4], [cx + 5, sy + 4], [cx + 3, sy + hh * 0.8], [cx - 3, sy + hh * 0.8]], r.pick(['#8a2a2a', '#2a3a6a', '#3a5a3a', '#6a5a2a'])) +
    path('M' + (cx - sw * 0.9) + ' ' + h + ' L' + (cx - hw * 0.35) + ' ' + sy + ' L' + (cx - hw * 0.15) + ' ' + (sy + hh * 0.9) + ' L' + (cx - sw * 0.2) + ' ' + h + 'Z M' + (cx + sw * 0.9) + ' ' + h + ' L' + (cx + hw * 0.35) + ' ' + sy + ' L' + (cx + hw * 0.15) + ' ' + (sy + hh * 0.9) + ' L' + (cx + sw * 0.2) + ' ' + h + 'Z', shade(cloth, -0.25));
  if (neckline === 4) s += path('M' + (cx - hw * 0.8) + ' ' + (sy + 6) + ' Q' + cx + ' ' + (sy + hh * 0.35) + ' ' + (cx + hw * 0.8) + ' ' + (sy + 6), 'none', {stroke: r.pick(['#c84a3a', '#e8c84a', '#4a8ac8', '#f4f2ee']), 'stroke-width': 9, 'stroke-linecap': 'round'});
  // Head.
  const g = '<g transform="translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') rotate(' + r.range(-4, 4).toFixed(1) + ')">';
  let head = '';
  if (back && HAIR_BACK[back]) head += HAIR_BACK[back](hw, hh, hairColour);
  head += ellipse(-hw * 0.98, hh * 0.05, hw * 0.16, hh * 0.2, shade(skin, -0.06)) + ellipse(hw * 0.98, hh * 0.05, hw * 0.16, hh * 0.2, shade(skin, -0.06));
  head += path('M' + -hw + ' ' + -hh * 0.2 + ' Q' + -hw + ' ' + -hh + ' 0 ' + -hh + ' Q' + hw + ' ' + -hh + ' ' + hw + ' ' + -hh * 0.2 + ' Q' + hw * 0.98 + ' ' + hh * 0.55 + ' ' + hw * jaw * 0.55 + ' ' + hh * 0.85 + ' Q0 ' + hh * 1.08 + ' ' + -hw * jaw * 0.55 + ' ' + hh * 0.85 + ' Q' + -hw * 0.98 + ' ' + hh * 0.55 + ' ' + -hw + ' ' + -hh * 0.2 + 'Z', skin);
  if (r() < 0.5) head += ellipse(-hw * 0.55, hh * 0.32, hw * 0.18, hh * 0.08, '#e88a7a', {opacity: 0.25}) + ellipse(hw * 0.55, hh * 0.32, hw * 0.18, hh * 0.08, '#e88a7a', {opacity: 0.25});
  // Eyes, brows, nose, mouth.
  const ey = -hh * r.range(0.02, 0.12), ex = hw * r.range(0.36, 0.46), er = hw * r.range(0.07, 0.1);
  const eyeC = r.pick(['#3a2a1a', '#2a3a4a', '#3a4a2a', '#1a1a1a', '#5a3a1a']);
  for (const sx of [-1, 1]) {
    head += ellipse(sx * ex, ey, er * 1.6, er * 1.05, '#fbfaf6') + circle(sx * ex + r.range(-0.5, 0.5), ey, er * 0.85, eyeC) + circle(sx * ex + er * 0.3, ey - er * 0.3, er * 0.25, '#ffffff');
    const tilt = r.range(-0.12, 0.08) * hh, bw = r.range(2.2, 4.5);
    head += path('M' + sx * (ex - er * 1.8) + ' ' + (ey - er * 2.4 - tilt * 0.3) + ' Q' + sx * ex + ' ' + (ey - er * 3.4) + ' ' + sx * (ex + er * 1.9) + ' ' + (ey - er * 2.2 + tilt), 'none', {stroke: grey ? '#9a948a' : shade(hairColour, -0.1), 'stroke-width': bw, 'stroke-linecap': 'round'});
    if (age > 0.6) head += path('M' + sx * (ex + er * 2) + ' ' + (ey + er * 0.4) + ' l' + sx * er * 0.9 + ' ' + er * 0.6, 'none', {stroke: ink, 'stroke-width': 0.8, opacity: 0.5});
  }
  const nose = r.int(4), ny = hh * r.range(0.3, 0.4);
  if (nose === 0) head += path('M' + hw * 0.02 + ' ' + (ey + er * 2) + ' Q' + hw * 0.14 + ' ' + ny + ' ' + hw * 0.0 + ' ' + (ny + 3), 'none', {stroke: ink, 'stroke-width': 1.6, opacity: 0.55});
  if (nose === 1) head += path('M' + -hw * 0.12 + ' ' + ny + ' Q0 ' + (ny + hw * 0.1) + ' ' + hw * 0.12 + ' ' + ny, 'none', {stroke: ink, 'stroke-width': 1.8, opacity: 0.55});
  if (nose === 2) head += ellipse(0, ny, hw * 0.12, hw * 0.07, shade(skin, -0.12));
  if (nose === 3) head += path('M' + -hw * 0.04 + ' ' + (ey + er * 1.5) + ' L' + -hw * 0.1 + ' ' + ny + ' Q0 ' + (ny + hw * 0.08) + ' ' + hw * 0.1 + ' ' + ny, 'none', {stroke: ink, 'stroke-width': 1.5, opacity: 0.5});
  const my = hh * r.range(0.56, 0.66), mw = hw * r.range(0.26, 0.4), mouth = r.int(4);
  if (mouth === 0) head += path('M' + -mw + ' ' + my + ' Q0 ' + (my + mw * 0.55) + ' ' + mw + ' ' + my, 'none', {stroke: lipC, 'stroke-width': 3, 'stroke-linecap': 'round'});
  if (mouth === 1) head += path('M' + -mw + ' ' + my + ' Q0 ' + (my + mw * 0.7) + ' ' + mw + ' ' + my + 'Z', '#fbfaf6', {stroke: lipC, 'stroke-width': 2.5});
  if (mouth === 2) head += line(-mw * 0.85, my + 1, mw * 0.85, my + 1, lipC, 3, {'stroke-linecap': 'round'});
  if (mouth === 3) head += path('M' + -mw + ' ' + (my + 2) + ' Q' + mw * 0.2 + ' ' + (my + mw * 0.3) + ' ' + mw + ' ' + (my - 3), 'none', {stroke: lipC, 'stroke-width': 3, 'stroke-linecap': 'round'});
  // Facial hair (not for women's names), glasses, earrings.
  if (!woman && r() < 0.32) {
    const kind = r.int(3), fc = grey ? '#9a948a' : hairColour;
    if (kind === 0) head += path('M' + -hw * 0.95 + ' ' + hh * 0.05 + ' Q' + -hw * 0.9 + ' ' + hh * 0.95 + ' 0 ' + hh * 1.08 + ' Q' + hw * 0.9 + ' ' + hh * 0.95 + ' ' + hw * 0.95 + ' ' + hh * 0.05 + ' Q' + hw * 0.7 + ' ' + hh * 0.5 + ' ' + mw + ' ' + (my - 4) + ' H' + -mw + ' Q' + -hw * 0.7 + ' ' + hh * 0.5 + ' ' + -hw * 0.95 + ' ' + hh * 0.05 + 'Z', fc, {opacity: 0.92});
    if (kind === 1) head += path('M' + -mw * 1.1 + ' ' + (my - 2) + ' Q0 ' + (my - 12) + ' ' + mw * 1.1 + ' ' + (my - 2) + ' Q0 ' + (my - 6) + ' ' + -mw * 1.1 + ' ' + (my - 2) + 'Z', fc);
    if (kind === 2) head += ellipse(0, my + mw * 0.75, mw * 0.55, mw * 0.5, fc) + path('M' + -mw * 1.1 + ' ' + (my - 2) + ' Q0 ' + (my - 10) + ' ' + mw * 1.1 + ' ' + (my - 2), 'none', {stroke: fc, 'stroke-width': 4});
  }
  if (top && HAIR_TOP[top]) head += HAIR_TOP[top](hw, hh, top === 'wrap' ? r.pick(['#2a4a6a', '#6a2a3a', '#2a5a4a', '#c8a03a', '#3a2a4a']) : hairColour);
  if (r() < 0.24) {
    const gc = r.pick(['#1a1a1a', '#6a3a1a', '#8a8a8a', '#a83a2a']), round = r() < 0.5;
    for (const sx of [-1, 1]) head += round ? circle(sx * ex, ey, er * 2.4, 'none', {stroke: gc, 'stroke-width': 2.5}) : rect(sx * ex - er * 2.4, ey - er * 1.8, er * 4.8, er * 3.6, 'none', {stroke: gc, 'stroke-width': 2.5, rx: 3});
    head += line(-ex + er * 2.4, ey, ex - er * 2.4, ey, gc, 2);
  }
  if (woman && r() < 0.35) head += circle(-hw * 1.0, hh * 0.3, 3, '#e8c25a') + circle(hw * 1.0, hh * 0.3, 3, '#e8c25a');
  s += g + head + '</g>';
  const label = round ? undefined : undefined;
  return svg(w, h, bg, round ? tag('clipPath', {id: 'r'}, circle(w / 2, h / 2, w / 2, '#000')).replace(/^/, '') + '<g clip-path="url(#r)">' + s + '</g>' : s, label);
}

// Emblems for handles that name a thing; everyone else gets a portrait.
const EMBLEMS = [[/popcorn/, 'popcorn'], [/owl/, 'owl'], [/clapper/, 'clapper'], [/wideshot|dollyzoom/, 'cinecamera'], [/saltwater|tidal/, 'wave'], [/harbour/, 'sailboat'], [/pilotlight|slowburn/, 'flames'],
  [/frame|secondreel|oldmovie/, 'filmreel'], [/wren/, 'bird'], [/halfstar|twopointfive/, 'star'], [/quietcar/, 'steamtrain'], [/rainyday/, 'umbrella'], [/rewind|vhs/, 'tapedeck'], [/kat_/, 'cat'],
  [/dvdshelf|filmfolder/, 'books'], [/idlewild/, 'birds'], [/orchard/, 'fruitTree'], [/voiceover/, 'microphone'], [/matinee/, 'ticket'], [/tallgrass/, 'wheat'], [/monster/, 'eyes'], [/noir/, 'crescent'], [/zoetrope/, 'clock']];
const EMBLEM_BG = ['#1e2a3a', '#f2c14e', '#7ac7c4', '#3a2a4a', '#f28b82', '#2a4a3a', '#a7c7e7', '#c84a3a', '#e8e0cc', '#4a3a2a'];
// salt: a later draw for a handle whose first draw repeats another author's avatar (build-art keeps each one distinct)
function avatar(handle, salt = 0) {
  const hit = EMBLEMS.find(([re]) => re.test(handle)), r = rng('avatar', salt ? handle + '~' + salt : handle);
  if (!hit) return portrait('avatar:' + handle, handle, {w: 160, h: 160, round: false, style: 'flat'});
  const bg = r.pick(EMBLEM_BG), dark = ['#1e2a3a', '#3a2a4a', '#2a4a3a', '#4a3a2a', '#c84a3a'].includes(bg);
  const c = {ink: dark ? '#f4efe4' : '#1a1a1a', mid: dark ? '#c8c0b0' : '#5a5a5a', dark: dark ? '#e8e0d0' : '#2a2a2a', accent: r.pick(['#f26b4f', '#2e8fcf', '#f2c230', '#5ab88a']), light: dark ? '#ffffff' : '#7a7a7a', glow: '#ffd27a', paper: dark ? '#f8f4ea' : '#ffffff'};
  return svg(160, 160, '', rect(0, 0, 160, 160, bg) + circle(80, 80, 66, shade(bg, dark ? 0.08 : -0.06)) + place(M[hit[1]](c), 80, 128, 0.95, r() < 0.5));
}

// The six streaming services.
const SERVICES = {
  brightreel: () => rect(0, 0, 96, 96, '#b3202e', {rx: 20}) + circle(48, 48, 28, 'none', {stroke: '#fff', 'stroke-width': 6}) + Array.from({length: 5}, (_, i) => { const a = i * 2 * Math.PI / 5 - Math.PI / 2; return circle(48 + Math.cos(a) * 15, 48 + Math.sin(a) * 15, 5, '#fff'); }).join('') + poly([[44, 41], [55, 48], [44, 55]], '#b3202e'),
  northcast: () => rect(0, 0, 96, 96, '#14284a', {rx: 20}) + path('M28 66 V30 L68 66 V30', 'none', {stroke: '#ffffff', 'stroke-width': 8, 'stroke-linejoin': 'round'}) + path('M18 76 Q33 68 48 76 T78 76', 'none', {stroke: '#5ab6f0', 'stroke-width': 4}),
  plumvale: () => rect(0, 0, 96, 96, '#f4eefa', {rx: 20}) + ellipse(48, 56, 24, 26, '#6a2a8a') + ellipse(41, 48, 6, 9, '#9a5aba') + path('M48 30 Q50 20 56 16', 'none', {stroke: '#3a5a2a', 'stroke-width': 3}) + path('M52 24 Q66 16 70 26 Q60 30 52 24Z', '#5a9a3a'),
  kettlewing: () => rect(0, 0, 96, 96, '#0f6a6a', {rx: 20}) + path('M24 70 Q20 44 48 42 Q74 44 70 70Z', '#f4efe4') + path('M70 56 Q80 52 82 40', 'none', {stroke: '#f4efe4', 'stroke-width': 5}) + path('M40 40 Q48 30 56 40', 'none', {stroke: '#f4efe4', 'stroke-width': 4}) +
    path('M22 52 Q6 40 10 28 Q18 38 28 40 Q14 30 18 18 Q26 32 34 42Z', '#f2c230'),
  tinlark: () => rect(0, 0, 96, 96, '#f08a2a', {rx: 20}) + path('M22 40 H74 L70 76 H26Z', '#ffffff') + path('M36 40 Q36 26 48 26 Q60 26 60 40', 'none', {stroke: '#ffffff', 'stroke-width': 4}) + path('M34 62 Q44 50 58 54 L66 50 L60 58 Q50 70 34 62Z', '#f08a2a') + circle(57, 55, 1.6, '#fff'),
  openfern: () => rect(0, 0, 96, 96, '#e8f4e0', {rx: 20}) + path('M48 82 Q46 50 54 18', 'none', {stroke: '#2e7a3a', 'stroke-width': 3.5}) +
    Array.from({length: 7}, (_, i) => { const y = 72 - i * 8, x = 47.5 + i * 0.9, l = 22 - i * 2.4; return path('M' + x + ' ' + y + ' Q' + (x - l * 0.6) + ' ' + (y - 8) + ' ' + (x - l) + ' ' + (y - 4) + ' Q' + (x - l * 0.5) + ' ' + (y + 1) + ' ' + x + ' ' + y + 'Z', '#4aa04a') + path('M' + x + ' ' + y + ' Q' + (x + l * 0.6) + ' ' + (y - 8) + ' ' + (x + l) + ' ' + (y - 4) + ' Q' + (x + l * 0.5) + ' ' + (y + 1) + ' ' + x + ' ' + y + 'Z', '#4aa04a'); }).join('')
};
const serviceMark = id => SERVICES[id] ? svg(96, 96, '', SERVICES[id]()) : null;

module.exports = {portrait, avatar, serviceMark, SERVICES};
