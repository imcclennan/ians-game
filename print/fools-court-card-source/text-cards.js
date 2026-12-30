/*
 * text-cards.js — the cards whose content is mostly words: the twenty-two
 * Whisper faces and the two sides of the quick reference card. These are laid
 * out in HTML so the browser does the line breaking, over an SVG ornament layer.
 */
const A = require('./art');
const { EMBLEM, emblem, crown, fleuron, r } = A;
const C = require('./cards');
const WM = require('./watermark');
const { W, H, CX, doc, sheet } = C;

// What an errand promises, the favour table and its worked examples are all
// taken from the game itself. Every one of these numbers has been wrong on a
// printed card at least once.
require('../../js/cards.js');
require('../../js/rules.js');
const { Cards: GameCards, Rules } = globalThis;

/** A favour figure with a real minus sign in front of it. */
const fav = (n) => (n < 0 ? '&minus;' + Math.abs(n) : '+' + n);
// 300 DPI page: 3" x 5" = 900 x 1500 px, 1/8" bleed, 1/8" safe zone inside trim.
const PXW = 900, PXH = 1500;
const SX = 825 / W, SY = 1425 / H, OX = 37.5, OY = 37.5;
const X = (u) => r(OX + u * SX);
const Y = (v) => r(OY + v * SY);
const S = (u) => r(u * SX);   // scale a design length to px (horizontal)

const CREAM = '#f4f0e6';
const INDIGO = '#1a2050';
const GOLD_D = '#977524';
const OX_BLOOD = '#4a1524';
const GOLD_H = '#8d6a2a';
const BURDEN_INK = '#4a1524';
const BURDEN_ACCENT = '#8a3346';

/** An inline emblem for use inside HTML. */
function inlineEmblem(suit, px, fill) {
  return `<svg class="em" viewBox="0 0 100 100" width="${px}" height="${px}" fill="${fill}" ` +
    `stroke="${fill}" stroke-width="0" stroke-linecap="round" stroke-linejoin="round">${EMBLEM[suit]}</svg>`;
}

function star(x, y, rad, fill, op) {
  return `<path d="M${r(x)} ${r(y - rad * 2.7)} L${r(x + rad * 0.6)} ${r(y - rad * 0.6)} L${r(x + rad * 2.7)} ${r(y)} ` +
    `L${r(x + rad * 0.6)} ${r(y + rad * 0.6)} L${r(x)} ${r(y + rad * 2.7)} L${r(x - rad * 0.6)} ${r(y + rad * 0.6)} ` +
    `L${r(x - rad * 2.7)} ${r(y)} L${r(x - rad * 0.6)} ${r(y - rad * 0.6)} Z" fill="${fill}" opacity="${op}"/>`;
}

/** Crescent moon, opening to the left. */
function crescent(cx, cy, rad, fill) {
  return `<path d="M${r(cx + rad * 0.35)} ${r(cy - rad)} A ${r(rad)} ${r(rad)} 0 1 0 ${r(cx + rad * 0.35)} ${r(cy + rad)} ` +
    `A ${r(rad * 0.78)} ${r(rad * 0.92)} 0 1 1 ${r(cx + rad * 0.35)} ${r(cy - rad)} Z" fill="${fill}"/>`;
}

// ----------------------------------------------------------- whisper face ---
// The court's seal: a coronet in a beaded ring. Ported from js/whispercard.js
// so the printed card and the on-screen card carry the same mark.
function seal(cx, cy, size, fill, opacity) {
  let beads = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    beads += `<circle cx="${r(50 + 44 * Math.cos(a))}" cy="${r(50 + 44 * Math.sin(a))}" r="1.7"/>`;
  }
  const inner =
    `<circle cx="50" cy="50" r="37" fill="none" stroke="${fill}" stroke-width="1.6"/>` + beads +
    `<path d="M31 62 L31 39 L40 47 L50 33 L60 47 L69 39 L69 62 Z"/>` +
    `<rect x="31" y="65" width="38" height="4.5" rx="2"/>` +
    `<circle cx="31" cy="36" r="3.4"/><circle cx="50" cy="30" r="3.4"/>` +
    `<circle cx="69" cy="36" r="3.4"/>`;
  return wrapMark(inner, cx, cy, size, fill, opacity);
}

/** The same coronet, snapped: the court's word gone wrong. */
function brokenSeal(cx, cy, size, fill, opacity) {
  let beads = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x = 50 + 44 * Math.cos(a), y = 50 + 44 * Math.sin(a);
    if (Math.abs(x - 50) < 7) continue;   // the crack runs down the middle
    beads += `<circle cx="${r(x)}" cy="${r(y)}" r="1.7"/>`;
  }
  const inner =
    `<path d="M46 13 A37 37 0 0 0 46 87" fill="none" stroke="${fill}" stroke-width="1.6"/>` +
    `<path d="M54 13 A37 37 0 0 1 54 87" fill="none" stroke="${fill}" stroke-width="1.6"/>` + beads +
    `<path d="M31 62 L31 39 L40 47 L46 38 L46 62 Z"/>` +
    `<path d="M69 62 L69 39 L60 47 L54 38 L54 62 Z"/>` +
    `<rect x="31" y="65" width="15" height="4.5" rx="2"/>` +
    `<rect x="54" y="65" width="15" height="4.5" rx="2"/>` +
    `<circle cx="31" cy="36" r="3.4"/><circle cx="69" cy="36" r="3.4"/>` +
    `<path d="M50 8 L50 92" stroke="${fill}" stroke-width="1.4" stroke-dasharray="5 4" fill="none"/>`;
  return wrapMark(inner, cx, cy, size, fill, opacity);
}

function wrapMark(inner, cx, cy, size, fill, opacity) {
  const k = size / 100;
  return `<g transform="translate(${r(cx - size / 2)},${r(cy - size / 2)}) scale(${r(k, 5)})" ` +
    `fill="${fill}"${opacity != null ? ` opacity="${opacity}"` : ''}>${inner}</g>`;
}

/**
 * A whisper's ornament layer. Ordinary words are indigo under a whole seal;
 * burdens are oxblood under a broken one, so the table can tell at a glance
 * that the monarch has not done you a favour. The BACK is identical for both.
 */
function whisperArt(burden) {
  const line = burden ? BURDEN_INK : INDIGO;
  const accent = burden ? BURDEN_ACCENT : GOLD_D;
  const washId = burden ? 'wf-wash-b' : 'wf-wash';
  let s = sheet(CREAM, 0);
  // The monarch, watching. Cream under indigo for a word, under oxblood for a
  // burden — the two plates differ only in tone, and the back of both is the
  // same, so face down they still cannot be told apart.
  s += WM.plate(burden ? 'burden' : 'whisper', 0);
  s += `<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="url(#${washId})"/>`;
  s += `<rect x="50" y="50" width="${W - 100}" height="${H - 100}" fill="none" stroke="${line}" ` +
    `stroke-width="${burden ? 6 : 4}" opacity="${burden ? 0.9 : 0.75}"/>`;
  s += `<rect x="66" y="66" width="${W - 132}" height="${H - 132}" fill="none" stroke="${line}" ` +
    `stroke-width="1.2" opacity="0.42"/>`;
  for (const [x, y] of [[94, 94], [W - 94, 94], [94, H - 94], [W - 94, H - 94]]) {
    s += star(x, y, 6, accent, 0.85);
  }
  // the seal at the head of the card
  s += burden ? brokenSeal(CX, 142, 96, line, 0.95) : seal(CX, 142, 96, line, 0.95);
  s += `<line x1="120" y1="212" x2="${W - 120}" y2="212" stroke="${line}" stroke-width="1.6" opacity="0.42"/>`;
  // a large, very faint seal behind the text so the lower half is not bare
  s += (burden ? brokenSeal : seal)(CX, 700, 470, line, 0.05);
  // foot
  s += `<line x1="120" y1="1000" x2="${W - 120}" y2="1000" stroke="${line}" stroke-width="1.6" opacity="0.42"/>`;
  s += crown(CX, 1083, 58, line, 0.9);
  const defs =
    `<linearGradient id="wf-wash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${INDIGO}" stop-opacity="0.10"/>
      <stop offset="34%" stop-color="${INDIGO}" stop-opacity="0.02"/>
      <stop offset="66%" stop-color="${INDIGO}" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="${INDIGO}" stop-opacity="0.10"/></linearGradient>
     <linearGradient id="wf-wash-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${BURDEN_INK}" stop-opacity="0.14"/>
      <stop offset="34%" stop-color="${BURDEN_INK}" stop-opacity="0.03"/>
      <stop offset="66%" stop-color="${BURDEN_INK}" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="${BURDEN_INK}" stop-opacity="0.14"/></linearGradient>`;
  return doc(s, { print: true, defs });
}

function page(bodyHtml, extraCss) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: ${PXW}px ${PXH}px; margin: 0; }
  html, body { margin:0; padding:0; }
  body { width:${PXW}px; height:${PXH}px; overflow:hidden; }
  .card { position:relative; width:${PXW}px; height:${PXH}px; }
  .art { position:absolute; inset:0; }
  .art svg { display:block; width:${PXW}px; height:${PXH}px; }
  .t { position:absolute; }
  .em { vertical-align:-0.14em; }
  ${extraCss || ''}
  </style></head><body><div class="card">${bodyHtml}</div></body></html>`;
}

/** One Whisper. */
function whisperFace(w) {
  const burden = !!w.burden;
  const line = burden ? BURDEN_INK : INDIGO;
  const accent = burden ? BURDEN_ACCENT : GOLD_D;
  const flavInk = burden ? '#5d3540' : '#3a3f66';

  // Long names and long rules step down a size so every card keeps the same
  // margins and the block stays optically centred.
  const nameSize = w.name.length > 17 ? 58 : 68;
  const ruleSize = w.line.length > 92 ? 33 : (w.line.length > 60 ? 35 : 39);
  const flavSize = w.detail.length > 170 ? 26 : 29;

  const css = `
  .wf { font-family:'Lora', 'TeX Gyre Pagella', serif; color:${line}; text-align:center;
        text-wrap:balance; }
  .stack { left:${X(74)}px; top:${Y(232)}px; width:${S(552)}px; height:${S(770)}px;
           display:flex; flex-direction:column; align-items:center; justify-content:center;
           gap:${S(38)}px; }
  .name  { font-size:${S(nameSize)}px; line-height:1.1; font-weight:600; }
  .rule  { width:${S(512)}px; font-size:${S(ruleSize)}px; line-height:1.4; }
  .flav  { width:${S(496)}px; font-size:${S(flavSize)}px; line-height:1.5; font-style:italic;
           color:${flavInk}; }
  /* Who the word came from, set as a sign-off under the fiction. Nested inside
     .flav rather than added to .stack so it does not take a full stack gap. */
  .sign  { display:block; margin-top:${S(16)}px; font-size:${S(21)}px; font-style:italic;
           color:${flavInk}; opacity:.85; }
  .div   { display:flex; align-items:center; justify-content:center; gap:${S(14)}px;
           width:${S(380)}px; }
  .div i { display:block; height:${S(1.6)}px; background:${accent}; flex:1; opacity:.9; }`;

  const divider = `<div class="div"><i></i>` +
    `<svg width="${S(20)}" height="${S(20)}" viewBox="0 0 40 40">${star(20, 20, 6.4, accent, 1)}</svg>` +
    `<i></i></div>`;

  const body =
    `<div class="art">${whisperArt(burden)}</div>` +
    `<div class="t wf stack">` +
    `<div class="name">${esc(w.name)}</div>` +
    `<div class="rule">${esc(w.line)}</div>` +
    divider +
    `<div class="flav">&ldquo;${esc(w.detail)}&rdquo;` +
      `<div class="sign">&mdash; ${esc(w.signed)}</div>` +
    `</div>` +
    `</div>`;
  return page(body, css);
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = { whisperFace, whisperArt, seal, brokenSeal, page, X, Y, S, PXW, PXH, inlineEmblem, star, crescent, esc, CREAM, INDIGO, GOLD_D, OX_BLOOD, GOLD_H };

// ------------------------------------------------------ quick reference ----
// One card a player, two sides. Main text is about 10.5pt: this is the card
// people read at arm's length across a table, so it carries less and says it
// larger. Everything not here is in the rulebook.
const { INK, envelope } = C;
const COUNTS = Object.keys(Rules.SETUPS).map(Number);

function refArt() {
  let s = sheet('#f4ecdb', 0);
  s += `<rect x="-60" y="-60" width="${W + 120}" height="${H + 120}" fill="url(#rf-wash)"/>`;
  s += `<rect x="50" y="50" width="${W - 100}" height="${H - 100}" fill="none" stroke="${OX_BLOOD}" stroke-width="4.5" opacity="0.85"/>`;
  s += `<rect x="64" y="64" width="${W - 128}" height="${H - 128}" fill="none" stroke="${OX_BLOOD}" stroke-width="1.2" opacity="0.45"/>`;
  for (const [x, y] of [[92, 92], [W - 92, 92], [92, H - 92], [W - 92, H - 92]]) {
    s += fleuron(x, y, 30, GOLD_H, 0.9);
  }
  const defs = `<linearGradient id="rf-wash" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#4a1524" stop-opacity="0.09"/>
      <stop offset="30%" stop-color="#4a1524" stop-opacity="0.015"/>
      <stop offset="70%" stop-color="#4a1524" stop-opacity="0.015"/>
      <stop offset="100%" stop-color="#4a1524" stop-opacity="0.09"/></linearGradient>`;
  return doc(s, { print: true, defs });
}

const RULE = 'rgba(74,21,36,.2)';
const REF_CSS = `
  .rf { font-family:'Lora','TeX Gyre Pagella',serif; color:${OX_BLOOD}; }
  .sheetbox { left:${X(84)}px; top:${Y(86)}px; width:${S(532)}px; height:${S(1030)}px;
              display:flex; flex-direction:column; }
  .head { text-align:center; }
  .kicker { font-size:${S(20)}px; letter-spacing:${S(4.4)}px; text-transform:uppercase; color:${GOLD_H}; font-weight:600; }
  .big { font-size:${S(52)}px; line-height:1.1; font-weight:600; letter-spacing:${S(1)}px; }
  h3 { margin:${S(24)}px 0 ${S(14)}px; font-size:${S(25)}px; letter-spacing:${S(2.6)}px;
       text-transform:uppercase; color:${GOLD_H}; font-weight:600; text-align:center;
       display:flex; align-items:center; gap:${S(12)}px; }
  h3 i { display:block; height:${S(1.2)}px; background:${GOLD_H}; flex:1; opacity:.7; }
  ul { margin:0; padding:0; list-style:none; }
  li { font-size:${S(37)}px; line-height:1.24; margin-bottom:${S(15)}px; display:flex; gap:${S(14)}px; }
  li:last-child { margin-bottom:0; }
  .dot { color:${GOLD_H}; }
  .note { font-size:${S(28)}px; line-height:1.28; font-style:italic; opacity:.95; margin-top:${S(8)}px; }
  .ev { display:grid; grid-template-columns:repeat(4,1fr); gap:${S(6)}px; }
  .ev div { display:flex; flex-direction:column; align-items:center; gap:${S(8)}px; font-size:${S(28)}px; font-weight:600; }
  .tight h3 { margin:${S(18)}px 0 ${S(8)}px; }
  .fr { border-bottom:${S(1.2)}px solid ${RULE}; padding:${S(8.5)}px 0; display:flex; align-items:center; gap:${S(14)}px; }
  .fr:last-of-type { border:0; }
  .fr .k { flex:1; font-size:${S(35)}px; font-weight:600; line-height:1.1; }
  .fr small { display:block; font-weight:400; font-size:${S(27)}px; line-height:1.2; }
  .fr .v { font-size:${S(32)}px; font-weight:700; text-align:right; line-height:1.1; }
  table { border-collapse:collapse; width:100%; table-layout:fixed; }
  td, th { font-size:${S(33)}px; padding:${S(4.5)}px 0; text-align:center; font-weight:700; white-space:nowrap;
           border-bottom:${S(1.2)}px solid ${RULE}; }
  th { color:${GOLD_H}; font-size:${S(35)}px; }
  td:first-child, th:first-child { text-align:left; font-weight:400; font-size:${S(31)}px; width:43%; }
  th:first-child { font-style:italic; font-size:${S(28)}px; }
  tr:last-child td { border-bottom:0; }
  td .em { vertical-align:middle; margin-right:${S(10)}px; }`;

const h3 = (t) => `<h3><i></i>${esc(t)}<i></i></h3>`;

function refFace(title, body, cls) {
  return page(`<div class="art">${refArt()}</div>` +
    `<div class="t rf sheetbox ${cls || ''}"><div class="head"><div class="kicker">The Fool’s Court</div>` +
    `<div class="big">${title}</div></div>${body}</div>`, REF_CSS);
}

function refFront() {
  const tag = (suit) => `<svg width="${S(108)}" height="${S(101)}" viewBox="0 0 92 86">` +
    `${envelope(suit, 46, 1, INK[suit], "'Lora', serif")}</svg>`;
  const bullets = [
    '<b>Answer in kind</b> if you can. If not, play anything.',
    'The <b>highest card of the kind led</b> wins.',
    'Any card of the kind holding <b>sway</b> beats it. Highest sway card wins.',
    '<b>Same kind and rank?</b> The one played last wins.'
  ];
  return refFace('Pledge &amp; Play',
    h3('Errand values') +
    `<div class="ev">${GameCards.SUITS.slice().sort((a, b) => GameCards.BID_VALUE[b] - GameCards.BID_VALUE[a])
      .map((suit) => `<div>${inlineEmblem(suit, S(52), INK[suit])}${tag(suit)}` +
        `<span style="color:${INK[suit]}">${GameCards.SUIT_ROLE[suit]}</span></div>`).join('')}</div>` +
    `<div class="note" style="margin-top:${S(18)}px"><b>Errands</b> are cards you set aside to pledge, ` +
      `not cards you play. Below 0 counts as 0.</div>` +
    h3('Winning an audience') +
    `<ul>${bullets.map((t) => `<li><span class="dot">&#9670;</span><span>${t}</span></li>`).join('')}</ul>`);
}

/** "0", "0–1" or a dash: how many kept pledges put this kind in sway. */
function swayRange(count, suit) {
  const made = Rules.SETUPS[count].sway.map((held, n) => (held === suit ? n : -1)).filter((n) => n >= 0);
  return !made.length ? '&ndash;' : made.length === 1 ? made[0] : made[0] + '&ndash;' + made[made.length - 1];
}

function refBack() {
  // Two for every Fool sent, whatever the number of players.
  const each = Rules.SETUPS[COUNTS[0]].foolsErrand / Rules.SETUPS[COUNTS[0]].errands;
  if (!COUNTS.every((n) => Rules.SETUPS[n].foolsErrand === each * Rules.SETUPS[n].errands)) {
    throw new Error('A Fool’s errand no longer pays the same per Fool; the reference card says it does.');
  }
  const rows = [
    ['Pledge kept', 'won exactly that many', `${Rules.FLAT_BONUS}, plus 2<br>per audience`],
    ['Pledge missed', 'over or under', 'your pledge, &minus;2<br>for each one off'],
    ['Fool’s errand kept', 'all Fools sent, none won', `+${each} per<br>Fool sent`],
    ['Hollow promise kept', 'pledged 0 another way, none won', `+${Rules.FLAT_BONUS}`],
    ['Pledged 0, won any', '', '&minus;2 each']
  ];
  return refFace('Favour &amp; Sway',
    h3('At the end of the night') +
    `<div>${rows.map(([k, small, v]) => `<div class="fr"><div class="k">${k}<small>${small}</small></div>` +
      `<div class="v">${v}</div></div>`).join('')}</div>` +
    h3('Sway, by pledges kept') +
    `<table><tr><th>Players</th>${COUNTS.map((n) => `<th>${n}</th>`).join('')}</tr>` +
    ['C', 'D', 'H', 'S', null].map((suit) => `<tr><td>` +
      (suit ? inlineEmblem(suit, S(34), INK[suit]) + GameCards.SUIT_ROLE_PLURAL[suit] : 'No Sway') +
      `</td>${COUNTS.map((n) => `<td>${swayRange(n, suit)}</td>`).join('')}</tr>`).join('') +
    `</table><div class="note" style="margin-top:${S(4)}px">First night: No Sway.</div>`, 'tight');
}

module.exports.refFront = refFront;
module.exports.refBack = refBack;
