/*
 * build.js — the tuck box for all 88 cards.
 *
 *   node build.js
 *
 * writes to out/
 *   tuck-box.pdf        the art alone, 19 x 13 in, placed exactly where the
 *                       PrinterStudio template (Bridge29_5mm) has the box
 *   tuck-box-proof.pdf  the same with the template's cuts and folds drawn over it
 *
 * Units are points on the template's page. template.json holds its bleed
 * outline and its cut and fold lines, read from the template PDF.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromePath } = require('../chrome');
const { emblem, crown } = require('../fools-court-card-source/art');
const template = require('./template.json');

const PAGE = [1368, 936];
const L = [408.1, 490.5], F = [490.5, 658.2], R = [658.2, 741.8], B = [741.8, 909.5]; // left, front, right, back
const Y0 = 340.3, Y1 = 596.5, TOP = [256, 339.2], BASE = [597.2, 679.7], BLEED = 10;
const X0 = 397, XW = 566;
const OX = '#4a1524', CREAM = '#fbf5e9', GOLD = '#b8924a';
const INK = { S: '#1e2530', H: '#7c241e', D: '#684d0e', C: '#492851' };
const PAPER = { S: '#d4d9df', C: '#e3d6e6', H: '#b9675d' };
const mid = ([a, b]) => (a + b) / 2;
const file = (...p) => 'file://' + path.join(__dirname, ...p);

const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const frame = (x, y, w, h, c, sw) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
const across = (y, c, sw) => `<path d="M${X0} ${y}H${X0 + XW}" stroke="${c}" stroke-width="${sw}"/>`;
const text = (s, x, y, size, fill, face) => `<text x="${x}" y="${y}" font-family="${face || 'Unc'}" font-size="${size}" ` +
  `text-anchor="middle" fill="${fill}"${face ? ' font-style="italic"' : ''}>${s.replace(/'/g, '’')}</text>`;

/** One kind's engraving, filling the walls from x for w. Mirrored past an outside edge to give the cut its bleed. */
let ids = 0;
function wall(plate, x, w, { above, below, fit = 'xMidYMin' } = {}) {
  const h = Y1 - Y0, id = 'w' + ids++;
  const picture = `<svg x="${x}" y="${Y0}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image href="${file('plates', plate + '.jpg')}" ` +
    `width="${w}" height="${h}" preserveAspectRatio="${fit} slice"/></svg>`;
  const spill = (at, from, [a, b]) => `<clipPath id="${id}${from}"><rect x="${a}" y="${from}" width="${b - a}" height="${BLEED}"/></clipPath>` +
    `<g clip-path="url(#${id}${from})"><g transform="translate(0 ${2 * at}) scale(1 -1)">${picture}</g></g>`;
  return picture + (above ? spill(Y0, Y0 - BLEED, above) : '') + (below ? spill(Y1, Y1, below) : '');
}
const divide = (x, a = Y0, b = Y1) => `<path d="M${x} ${a}V${b}" stroke="${OX}" stroke-width="2"/><path d="M${x} ${a}V${b}" stroke="${GOLD}" stroke-width=".6"/>`;
const plaque = (x, y, w, h) => rect(x, y, w, h, CREAM) + frame(x, y, w, h, OX, 2) + frame(x + 3.6, y + 3.6, w - 7.2, h - 7.2, GOLD, 0.8);
const seal = (kind, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}" stroke="${INK[kind]}" stroke-width="1.4"/>` +
  `<circle cx="${x}" cy="${y}" r="${r - 2.6}" fill="none" stroke="${INK[kind]}" stroke-width=".5" opacity=".6"/>` + emblem(kind, x, y, r * 1.15, INK[kind], 1);
const four = (cx, y, gap, size) => [...'CDHS'].map((k, i) => emblem(k, cx + (i - 1.5) * gap, y, size, INK[k], 1)).join('');
const lid = (p, [a, b]) => frame(p[0] + 9, a + 10, p[1] - p[0] - 18, b - a - 20, OX, 1.6) + frame(p[0] + 12, a + 13, p[1] - p[0] - 24, b - a - 26, GOLD, 0.7);

const f = mid(F), k = mid(B);
const art =
  // Flaps first: each takes the colour of the wall it folds from, split halfway across the gaps.
  rect(X0, 279, 488.8 - X0, 62, PAPER.C) + rect(659.9, 279, 91.5, 62, PAPER.S) + rect(480, 215, 190, 64, CREAM) + rect(488.8, 278, 171.1, 63, CREAM) +
  rect(X0, Y1 - 1, 101.5, 70, PAPER.C) + rect(498.5, Y1 + 7, 162, 63, PAPER.S) + rect(659.9, Y1 - 1, 80.2, 70, PAPER.S) +
  rect(740.1, Y1 - 1, 180, 126, CREAM) + rect(730, 657, 12, 65, CREAM) + rect(B[1], Y0 - 10, 60, Y1 - Y0 + 18, PAPER.H) +
  // Fools and Assassins fold round the front corners; Merchants and Lovers share the back.
  wall('fools', X0, f - X0, { below: [488.8, f] }) + wall('assassins', f, B[0] - f, { below: [f, 659.9] }) +
  wall('merchants', B[0], k - B[0], { above: [750, k] }) + wall('lovers', k, B[1] - k + 4, { above: [k, B[1] + 4] }) +
  divide(f, Y0, Y1 + BLEED) + divide(B[0]) + divide(k, Y0 - BLEED) +
  across(Y0 + 7, OX, 1.6) + across(Y0 + 9.6, GOLD, 0.6) + across(Y1 - 7, OX, 1.6) + across(Y1 - 9.6, GOLD, 0.6) +
  // Front
  plaque(507, 476, 134.7, 97) + crown(f, 476, 34, OX, 1) +
  text('The', f, 506, 13, OX) + text("Fool's", f, 533, 33, OX) + text('Court', f, 562, 33, OX) +
  // Sides
  seal('C', mid(L), 556, 17) + seal('S', mid(R), 556, 17) +
  // Back
  plaque(B[0] + 10.5, 511, B[1] - B[0] - 21, 69) +
  text('A trick-taking game of promises', k, 526.5, 8.7, OX, 'Lora') + text('for three to six players', k, 537.5, 8.7, OX, 'Lora') +
  `<path d="M${k - 34} 544.4H${k + 34}" stroke="${GOLD}" stroke-width=".7"/>` +
  text('Designed and created by', k, 555, 7.6, OX, 'Lora') + text('Ian McClennan', k, 569.5, 13, OX) +
  // Top and base
  lid(F, TOP) + text("The Fool's Court", f, 294, 14.6, OX) + four(f, 315, 24, 13) + lid(B, BASE) + four(k, mid(BASE), 30, 20);

const page = (lines) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>The Fool’s Court: tuck box</title><style>
@font-face { font-family:Unc; src:url(${file('..', 'rulebook', 'assets', 'UncialAntiqua-Regular.ttf')}); }
@font-face { font-family:Lora; font-weight:400 700; font-style:italic; src:url(${file('..', 'rulebook', 'assets', 'Lora-Italic-Variable.ttf')}); }
@page { size:${PAGE[0]}pt ${PAGE[1]}pt; margin:0; } html, body { margin:0; -webkit-print-color-adjust:exact; } svg { display:block; }</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE[0]}pt" height="${PAGE[1] - 0.5}pt" viewBox="0 0 ${PAGE[0]} ${PAGE[1] - 0.5}">
<clipPath id="bleed"><path d="${template.bleed}"/></clipPath><g clip-path="url(#bleed)">${art}</g>
${lines ? template.lines.map((d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".6"/><path d="${d}" fill="none" stroke="#e0282e" stroke-width=".5"/>`).join('') : ''}
</svg></body></html>`;

const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
for (const [name, lines] of [['tuck-box', false], ['tuck-box-proof', true]]) {
  const html = path.join(OUT, name + '.html');
  fs.writeFileSync(html, page(lines));
  execFileSync(chromePath(), ['--headless', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--virtual-time-budget=6000', '--no-pdf-header-footer',
    '--print-to-pdf=' + path.join(OUT, name + '.pdf'), 'file://' + html], { stdio: ['ignore', 'pipe', 'ignore'] });
  console.log('out/' + name + '.pdf');
}
