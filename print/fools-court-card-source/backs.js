/*
 * backs.js — the two woven card backs. The lower half of each is the upper half
 * rotated, so a turned card looks the same, except for the title across the
 * agents' back, which reads one way up as it did on the second edition.
 */
const { text, emblem, fleuron, r } = require('./art');
const { doc, sheet, W, H, CX, CY } = require('./cards');
const { seal } = require('./text-cards');

const SIDE = 84, COLS = 7, PITCH = (W - 2 * SIDE) / COLS;
const FONT = "'Lora', 'TeX Gyre Pagella', serif";

function ground(edge, middle) {
  return `<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${edge}"/>` +
    `<stop offset=".5" stop-color="${middle}"/><stop offset="1" stop-color="${edge}"/></linearGradient>`;
}

/** Half a panel of diamonds from `top` down to `foot`, a mark at each centre. */
function weave(top, foot, rows, rise, line, mark) {
  let lines = '', marks = '';
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < COLS; i++) {
      const x = SIDE + (i + 0.5) * PITCH, y = top + (j + 0.5) * rise;
      lines += `M${r(x)} ${r(y - rise / 2)} L${r(x + PITCH / 2)} ${r(y)} L${r(x)} ${r(y + rise / 2)} L${r(x - PITCH / 2)} ${r(y)} Z `;
      if (j < rows) marks += mark(i, j, x, y);
    }
  }
  return `<svg x="0" y="${r(top)}" width="${W}" height="${r(foot - top)}" viewBox="0 ${r(top)} ${W} ${r(foot - top)}">` +
    `<path d="${lines}" fill="none" stroke="${line}" stroke-width="1.7"/></svg>` + marks;
}

const frame = (top, line) => `<rect x="${SIDE}" y="${top}" width="${W - 2 * SIDE}" height="${r(H - 2 * top)}" fill="none" stroke="${line}" stroke-width="1.7"/>`;
const bothWays = (half) => half + `<g transform="rotate(180 ${CX} ${CY})">${half}</g>`;
/** Letter-spaced and truly centred: the space after the last letter is taken back. */
const title = (words, y, size, spacing, fill) => text(words, CX + spacing / 2, y, { font: FONT, size, fill, spacing, weight: 600 });

function deckBack(opt) {
  const gold = '#cda349', line = '#7d5a2c', band = 97, rows = 4;
  const foot = CY - band / 2, rise = (foot - SIDE) / (rows + 0.5);
  const half = weave(SIDE, foot, rows, rise, line, (i, j, x, y) => emblem('CDHS'[(i + j) % 4], x, y, 50, gold, 1)) +
    `<line x1="${SIDE}" y1="${foot}" x2="${W - SIDE}" y2="${foot}" stroke="${gold}" stroke-width="2.6"/>`;
  return doc(sheet('url(#ground)', 0) + bothWays(half) + frame(SIDE, line) +
    title('THE FOOL’S COURT', CY + 11, 33, 9, gold), { ...opt, defs: ground('#3f1120', '#1b0810') });
}

function whisperBack(opt) {
  const gold = '#d6b663', line = '#6f6652', top = 134, rows = 5;
  const half = weave(top, CY, rows, (CY - top) / rows, line, (i, j, x, y) =>
    ((i + j) % 2 ? fleuron(x, y, 26, '#a58a45', 1) : seal(x, y, 53, gold, 1))) +
    title('A WORD FROM THE COURT', 98, 28.5, 6.6, gold);
  return doc(sheet('url(#ground)', 0) + bothWays(half) + frame(top, line), { ...opt, defs: ground('#1f2a60', '#111739') });
}

module.exports = { deckBack, whisperBack };
