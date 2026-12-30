/*
 * build.js — the rulebook: twelve half-letter pages.
 *
 *   node build.js
 *
 * writes to out/
 *   rulebook-pages.pdf     the pages in reading order, 5.5 x 8.5 in
 *   rulebook-booklet.pdf   three landscape letter sheets, printed on both
 *                          sides (flip on the short edge), folded and stapled
 *
 * The prose is here. Every number that the game knows is read from js/, so a
 * rule changed there is changed on the page; anything that no longer fits its
 * page stops the build rather than being clipped.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromePath } = require('../chrome');

require('../../js/cards.js');
require('../../js/rules.js');
require('../../js/whispers.js');
const { Cards, Rules, Whispers } = globalThis;
const { EMBLEM } = require('../fools-court-card-source/art');
const { envelope, INK } = require('../fools-court-card-source/cards');
const GROUPS = require('../fools-court-card-source/whispers-data');

const OUT = path.join(__dirname, 'out');
const COUNTS = Object.keys(Rules.SETUPS).map(Number);
const S = Rules.SETUPS, FOUR = S[4];
const NAME = Cards.SUIT_ROLE_PLURAL;
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
const LAST = Rules.LAST_NIGHT;
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

// ------------------------------------------------------------------ markup ---
// Bold, curly apostrophes and real minus signs, in the words only: never inside a
// tag, where a minus belongs to a drawing.
const b = (t) => String(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/(<[^>]*>)/)
  .map((part) => (part[0] === '<' ? part
    : part.replace(/'/g, '’').replace(/(^|\s)-(\d)/g, '$1−$2'))).join('');
const h = (t) => `<h2>${b(t)}</h2>`;
const p = (t, cls) => `<p class="${cls || ''}">${b(t)}</p>`;
const ul = (...a) => `<ul>${a.map((x) => `<li>${b(x)}</li>`).join('')}</ul>`;
const ol = (...a) => `<ol>${a.map((x) => `<li>${b(x)}</li>`).join('')}</ol>`;
const fl = (t) => p(t, 'fl');
const table = (head, rows, cls) => `<table class="${cls || ''}"><tr>${head.map((x) => `<th>${b(x)}</th>`).join('')}</tr>` +
  rows.map((row) => `<tr>${row.map((x) => `<td>${b(x)}</td>`).join('')}</tr>`).join('') + '</table>';
const em = (suit, cls) => `<svg class="${cls || 'em'}" viewBox="0 0 100 100" fill="${INK[suit]}">${EMBLEM[suit].replace(/'/g, '"')}</svg>`;
const env = (suit) => `<svg class="env" viewBox="0 0 96 90">${envelope(suit, 48, 1, INK[suit], 'Lora')}</svg>`;
const list = (names) => names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];

const card = (() => {
  const dir = path.join(__dirname, '..', 'printing files', 'v4', 'agent-deck-60');
  const files = fs.readdirSync(dir);
  return (role, rank) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir,
    files.find((f) => f.includes(`_${role}-${String(rank).padStart(2, '0')}`)))).toString('base64');
})();

const ranks = (suit) => (Cards.ranksOf(suit).length === Cards.HIGHEST_VALUE
  ? `1 to ${Cards.HIGHEST_VALUE}, one of each`
  : Cards.ranksOf(suit).map((rank) => rank + (Cards.copiesOf(suit, rank) > 1 ? ' ×' + Cards.copiesOf(suit, rank) : '')).join(', '));
function sway(count, suit) {
  const made = S[count].sway.map((held, n) => (held === suit ? n : -1)).filter((n) => n >= 0);
  return !made.length ? '–' : made.length === 1 ? String(made[0]) : `${made[0]}–${made[made.length - 1]}`;
}
const leftOut = (count) => list(S[count].leaveOut.map((id) => Whispers.BY_ID[id].name));
if (String(S[5].leaveOut) !== String(S[6].leaveOut) || S[4].leaveOut.length) {
  throw new Error('The Whispers left out by player count have changed; the text on page 8 needs rewriting.');
}
if (!COUNTS.every((n) => S[n].nights === 2 * n)) throw new Error('Not every player is steward twice any more; see page 7.');
// "Removed for 5 or 6 players", for a Whisper that some tables leave in the box.
function removed(id) {
  const at = COUNTS.filter((n) => S[n].leaveOut.includes(id));
  return at.length ? `<br><i class="rm">Removed for ${at.join(' or ')} players</i>` : '';
}
const words = (group) => `<h3>${group}</h3>` + table(['Whisper', 'On the card', 'Signed'],
  GROUPS.filter((w) => w.group === group).map((w) => [`**${w.name}**`, Whispers.BY_ID[w.id].line + removed(w.id), w.signed]), 'wh');
const burdens = Whispers.ALL.filter((w) => w.burden).length, all = Whispers.ALL.length;

function grid() {
  const most = Math.max(...COUNTS.map((n) => S[n].audiences));
  let g = '<table class="grid"><tr><th></th>';
  for (let won = 0; won <= most; won++) g += `<th>${won}</th>`;
  for (let bid = 0; bid <= most; bid++) {
    g += `</tr><tr><th>${bid}</th>`;
    for (let won = 0; won <= most; won++) {
      const v = Rules.scoreHand(bid, won, false);
      g += `<td class="${bid === won ? 'k' : v > 0 ? 'p' : v < 0 ? 'n' : ''}">` +
        (bid + won === 0 ? `${signed(FOUR.foolsErrand)}*<br>${signed(v)}†` : signed(v) || '0') + '</td>';
    }
  }
  return g + '</tr></table>';
}
const example = (bid, won, label, why, fool) => [label, String(won), signed(Rules.scoreHand(bid, won, fool)), why];

// ------------------------------------------------------------------- pages ---
const PAGES = [
  `<div class="fr"><div class="ey">Rules of play</div><h1>The Fool’s<br>Court</h1>` +
  `<div class="er">${['C', 'D', 'H', 'S'].map((k) => em(k, 'cem')).join('')}</div><img src="../assets/cover.jpg">` +
  `<p class="sub">A trick-taking game of promises,<br>for three to six players</p></div>`,

  h('Overview') +
  p('Three to six nobles compete for the ear of the monarch over a season of nights. At the start of each night every player secretly promises how many audiences they will win, then plays to win exactly that many: overshooting is punished as surely as falling short. The player with the most favour after the last night wins.') +
  p('**Written for four players.** For 3, 5 or 6, see Other player counts.', 'new') +
  `<table class="terms">${[['night', 'a hand', 'kind', 'a suit'], ['pledge', 'a bid', 'sway', 'the trump suit'],
    ['errand', 'a card placed face down to make up a pledge', 'favour', 'points'], ['audience', 'a trick', 'steward', 'the dealer']]
    .map((row) => `<tr>${row.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>` +
  h('Components') +
  ul(`**Agent deck:** ${Cards.makeDeck().length} cards, 15 of each kind: Assassins, Lovers, Merchants and Fools`,
    `**Whisper deck:** ${all} cards, used only in the optional variant`,
    '**Playing mat:** a night track, a favour track and five sway boxes',
    '**Quick-reference cards:** 1 for each player',
    '**Markers:** 6 player markers for the favour track, plus a night marker and a sway marker') +
  h('Setup') +
  p('The first steward is whoever most recently watched a movie about royalty: a documentary about a king or queen, a movie in which someone plays one, or any movie with King or Queen in the title.') +
  p('Each night:') +
  ol(`The steward shuffles and deals the whole agent deck, **${FOUR.hand} cards to each player**.`,
    `Each player sends **${WORDS[FOUR.errands]} agents** out on errands, face down.`,
    `The player to the steward's left opens the first of **${FOUR.audiences} audiences**.`,
    'The stewardship passes one seat clockwise after every night.') +
  fl('The steward deals the cards and keeps the peace, and is thanked for neither.'),

  h('The agents') +
  p('Agents are ranked by their standing at court, but **rank only compares agents of the same kind**. No kind outranks another, except the kind holding sway.') +
  ul('**Duplicate cards.** Cards of the same kind and rank are identical. The pips beside the rank show how many copies the deck holds.',
    "**Kind and rank.** An agent's kind sets its errand value, printed in the **envelope** in the card's corner. Its rank decides whether it wins an audience.") +
  `<div class="cor"><div class="cr" style="background-image:url(${card('Assassin', 15)})"></div><div class="cl"><div><b>Rank</b>, with pips for the copies in the deck</div><div><b>Errand value</b>, in the envelope</div><div><b>Kind</b></div></div></div>` +
  p('Each kind has its own set of ranks:') +
  `<table class="ag">${[['S', 15], ['H', 14], ['D', 15], ['C', 5]].map(([k, top]) =>
    `<tr><td><div class="th" style="background-image:url(${card(Cards.SUIT_ROLE[k], top)})"></div></td><td><b>${NAME[k]}</b><br><span class="rk">${ranks(k)}</span><br>${b(Cards.KIND_NOTE[k])}</td></tr>`).join('')}</table>`,

  h('Making a pledge') +
  p(`Before any card is played, each player places **${WORDS[FOUR.errands]} cards** from their hand face down as errands. Add up the numbers in their envelopes. The total is the player's **pledge**: the number of audiences they promise to win.`) +
  `<div class="evs">${['S', 'H', 'D', 'C'].map((k) => `<div>${em(k)}${env(k)}<span style="color:${INK[k]}">${NAME[k]}</span></div>`).join('')}</div>` +
  ul('**Example.** An Assassin, two Merchants and a Fool make a pledge of 3 + 1 + 1 − 1 = 4.',
    '**Pledges below zero.** Errands that add up to less than zero make a pledge of 0.',
    "**Fool's errand and hollow promise.** A pledge of 0 made by sending four Fools is a Fool's errand. A pledge of 0 made any other way, such as two Fools and two Merchants, is a hollow promise.",
    `**Errands are out of play.** Each player plays the night with their other ${FOUR.audiences} cards.`) +
  fl('Sending four Fools is an old and honourable way of promising nothing.') +
  h('Secrecy at court') +
  ul('**Errands.** Errands stay face down until the night ends, then all players reveal them at once.',
    "**Favour.** Each player's favour is shown on the mat's favour track.",
    '**Table talk.** You may say anything about your hand, your errands or your pledge, true or false. You may make deals, but no one has to keep them.',
    '**No proof.** You may not show anyone your cards or your errands before the night ends.') +
  fl('Everyone at court is lying. The skill is in knowing about what.'),

  h('Playing the night') +
  p("The player to the steward's left opens the first audience with any card, including one of the kind holding sway. Play goes clockwise, one card each.") +
  ul('**Answer in kind.** If you hold a card of the kind led, you must play one. Otherwise, play any card.',
    '**Winning an audience.** The highest card of the kind led wins. If any cards of the kind holding sway were played, the highest of those wins instead.',
    '**Ties.** If the two best cards share a kind and rank, **the one played last wins**: the court remembers the later word.',
    `**The next audience.** The winner opens the next, until all ${FOUR.audiences} have been played.`) +
  p('**Example.** Lovers hold sway. Ana opens with the Merchant 12, and Ben plays the Merchant 14. Cara has no Merchants, so she plays the Lover 2. Dev plays the Merchant 15. Cara wins, because Lovers hold sway.', 'ex') +
  p('**Example of a tie.** With no kind holding sway, Ana opens with an Assassin 15. Ben plays an Assassin 14 and Cara an Assassin 13. Dev plays another Assassin 15 and wins, because he played it after Ana.', 'ex') +
  fl('The monarch hears one word from each noble, and remembers only the best of them.') +
  h('End of the night') + p('The night ends after the last audience.') +
  ol('All players reveal their errands at once.', 'Each player scores favour and records it on the favour track.',
    'Count how many players kept their pledge exactly. That sets the sway for the next night. Move the sway marker to that box on the mat.') +
  fl('The errands come home at dawn, and a clerk who has never once been wrong opens the ledger.'),

  h('Winning favour') + p('At the end of the night, each player compares the audiences they won with their pledge.') +
  table(['Result', 'Favour'], [
    ['Pledge kept exactly', `**+${Rules.FLAT_BONUS}, plus 2 per audience won**`],
    ['Pledge missed, over or under', '**the pledge, minus 2 per audience over or under**'],
    ["Fool's errand kept: four Fools sent, no audiences won", `**+${FOUR.foolsErrand}**`],
    ['Hollow promise kept: pledge of 0 made another way, no audiences won', `**+${Rules.FLAT_BONUS}**`],
    ['Pledge of 0, audiences won', '**−2 per audience won**']], 'fav') +
  p('**Examples.**') +
  table(['Pledged', 'Won', 'Favour', 'Why'], [
    example(2, 2, '2', 'kept: 1 + 2×2'), example(1, 1, '1', 'kept: 1 + 2×1'),
    example(4, 3, '4', 'missed by 1: 4 − 2×1'), example(2, 4, '2', 'missed by 2: 2 − 2×2'),
    example(0, 0, '0, four Fools', `Fool's errand kept: +${FOUR.foolsErrand}`, true),
    example(0, 2, '0, four Fools', "Fool's errand broken: −2×2", true),
    example(0, 0, '0, another way', 'hollow promise kept: +1', false)], 'exs'),

  h('Who holds sway') +
  p('One kind may **hold sway** for a night. A card of that kind beats any card of another kind. Sway is set by how many players kept their pledge exactly the night before, and everyone knows it before pledges are made.') +
  table(['Pledges kept exactly last night', 'Sway tonight'], FOUR.sway.map((k, n) => [String(n), k ? em(k) + ' ' + NAME[k] : 'No Sway']), 'sw') +
  p('The first night of the season is played at **No Sway**, where no kind beats another.') +
  fl('When the whole court fails, the Fool rules it; when the whole court succeeds, nobody does.') +
  h('Winning the season') +
  p(`A four-player season is **${WORDS[FOUR.nights]} nights**, so every player is steward twice. The last night of a season is called **${LAST}**. After it, the player with the most favour wins.`) +
  p('Ties are broken, in order, by:') +
  ol(`More favour won on ${LAST}.`, `The higher pledge on ${LAST}.`, `The higher combined rank of the errands sent on ${LAST}.`) +
  fl(`On the night of ${LAST} the ledger closes, and the court learns whose voice it has been listening to.`),

  h('Other player counts') +
  p('With three, five or six players the whole deck is still dealt, and everything works as above except for the changes on this page.') +
  table(['Players', ...COUNTS], [
    ['Cards dealt to each player', ...COUNTS.map((n) => S[n].hand)],
    ['Errands sent', ...COUNTS.map((n) => S[n].errands)],
    ['Audiences played', ...COUNTS.map((n) => S[n].audiences)],
    ['Nights in a season', ...COUNTS.map((n) => S[n].nights)],
    ["Fool's errand kept", ...COUNTS.map((n) => signed(S[n].foolsErrand))]], 'pc') +
  ul(`**Six players:** ${WORDS[S[6].audiences]} audiences are played, but the highest possible pledge is ${S[6].highestPledge}.`,
    `**Fool's errand.** Every errand you send must be a Fool: ${WORDS[S[3].errands]} with three players, ${WORDS[S[5].errands]} with five, ${WORDS[S[6].errands]} with six.`,
    '**Night track.** The mat marks the last night for each number of players.') +
  '<h3>Who holds sway</h3>' +
  table(['Pledges kept, by players', ...COUNTS], ['C', 'D', 'H', 'S', null].map((k) =>
    [k ? em(k) + ' ' + NAME[k] : 'No Sway', ...COUNTS.map((n) => sway(n, k))]), 'pc') +
  p('With three players, No Sway comes up only on the first night.') +
  '<h3>Whispers to leave in the box</h3>' +
  ul(`**Three players:** ${leftOut(3)}.`, `**Five or six players:** ${leftOut(5)}.`),

  h('Optional variant: the Whispers') +
  p(`To play with the Whispers, shuffle the Whisper cards face down at the start of each night. A Whisper changes how its holder's favour is counted, sets a condition on the errands they send, or both. ${WORDS[all - burdens][0].toUpperCase() + WORDS[all - burdens].slice(1)} of the ${all} earn favour; the other ${burdens}, the **burdens**, cost favour instead.`) +
  ul('**Taking a Whisper.** After the deal and before any pledge is made, each eligible player may look at their hand, then take one Whisper or decline.',
    '**Eligibility.** The court does not confide in whoever is winning. Only a player with less favour than the highest at the table may take one.') +
  p(`**${Rules.SECOND_WHISPER_GAP} or more behind.** If you are ${Rules.SECOND_WHISPER_GAP} or more favour behind the highest at the table and choose to take a Whisper, take **two**. Read both and **keep one**. Put the other on the bottom of the Whisper deck, face down, without showing it.`, 'new') +
  ul("**Cost.** Taking one costs nothing, but you can't read it first.",
    '**Secrecy.** Everyone sees that you took a Whisper, but not which one. It is revealed with the errands when the night ends. The Watched is the only exception.',
    '**Which agents count.** Some Whispers count only the agent that won the audience for you. Others count every agent in an audience you won, whoever played it. Each card says which.',
    "**Pledges set aside.** Sworn to the Fool, In Another's Pay and The Understudy score the night another way. Your pledge still counts as kept or broken for sway.",
    "**Demands.** Five Whispers set a condition on your **errands**: the cards you place face down to make your pledge, not the cards you play during the night. You don't have to meet it, but if you don't, the Whisper does nothing. A demand your hand can't meet is waived.",
    '**Other player counts.** With three, five or six players, some Whispers stay in the box.') +
  fl("Not every word is the monarch's. A Whisper is whatever reaches a noble before the night begins, and each one is signed by whoever sent it."),

  h('The Whispers in full') + ['Conditions on your errands', 'How your result is scored', 'How you compare to the table'].map(words).join(''),

  words('How you win audiences') + words('Burdens') +
  h('If you are in doubt') +
  ul('**No card of the kind led?** Play any card, including one of the kind holding sway.',
    '**The two best cards share a kind and rank?** The one played last wins.',
    '**Errands add up to less than zero?** The pledge is 0. It is a hollow promise unless every errand is a Fool.',
    "**Sent only Fools and won an audience?** The Fool's errand is broken: −2 per audience won.",
    '**Everyone kept their pledge?** With four or more players, the next night is played at No Sway. With three, Assassins hold sway.'),

  h('Favour at a Glance') +
  p('Find your pledge down the left and the audiences you won across the top. Your favour is where they meet.') + grid() +
  p('Green: pledge kept. Yellow: missed, but still gains favour. Red: missed, loses favour. Uncoloured: missed, scores 0.', 'sm') +
  p(`* Fool's errand, with four players. ${COUNTS.filter((n) => n !== 4).map((n) => `${signed(S[n].foolsErrand)} with ${WORDS[n]}`).join(', ')}. &nbsp; † Hollow promise.`, 'sm') +
  p(`Audiences in a night: ${COUNTS.map((n) => `${S[n].audiences} with ${WORDS[n]}`).join(', ')} players.`, 'sm')
];
const printed = new Set(GROUPS.map((w) => w.group));
for (const group of printed) if (!PAGES.join('').includes(`<h3>${group}</h3>`)) throw new Error('No page prints the Whispers under "' + group + '"');
if (PAGES.length !== 12) throw new Error('A folded booklet needs a multiple of four pages; this has ' + PAGES.length);

// --------------------------------------------------------------------- css ---
const CSS = `
@font-face { font-family:Unc; src:url(../assets/UncialAntiqua-Regular.ttf); }
@font-face { font-family:Lora; font-weight:400 700; src:url(../assets/Lora-Variable.ttf); }
@font-face { font-family:Lora; font-weight:400 700; font-style:italic; src:url(../assets/Lora-Italic-Variable.ttf); }
* { box-sizing:border-box; -webkit-print-color-adjust:exact; }
body { margin:0; font-family:Lora,serif; font-size:9.4pt; line-height:1.36; color:#33141c; }
.pg { width:5.5in; height:8.5in; padding:.5in .52in .6in; position:relative; overflow:hidden; background:#fffdf7; }
.no { position:absolute; bottom:.28in; left:0; right:0; text-align:center; font-size:7.5pt; color:#9a7428; }
h2 { font-family:Unc; font-weight:400; font-size:16pt; color:#4a1524; margin:0 0 5pt; border-bottom:.7pt solid #b8924a; padding-bottom:2pt; line-height:1.15; }
* + h2 { margin-top:11pt; }
h3 { font-size:10pt; color:#8a6420; margin:9pt 0 3pt; } h3:first-child { margin-top:0; }
p { margin:0 0 5pt; } ul, ol { margin:0 0 5pt; padding-left:13pt; } li { margin-bottom:2.6pt; } li::marker { color:#9a7428; }
.fl { font-style:italic; text-align:center; text-wrap:balance; color:#7a4a30; margin:6pt 0 0; font-size:9pt; }
table { width:100%; border-collapse:collapse; margin:3pt 0 7pt; font-size:8.8pt; }
th { text-align:left; color:#fdf6e6; background:#4a1524; padding:2.6pt 5pt; font-weight:600; }
td { padding:2.8pt 5pt; border-bottom:.5pt solid #dcc9a0; vertical-align:top; }
.terms td:nth-child(odd) { font-weight:700; color:#4a1524; } .terms td { padding:2pt 4pt; }
.new { background:#f6ead0; border:.7pt solid #b8924a; border-radius:3pt; padding:4.5pt 7pt; } .ex { padding-left:9pt; color:#4d2b32; }
.em { width:12pt; height:12pt; vertical-align:-2.5pt; } .rk { font-weight:600; color:#8a6420; }
.th { width:.52in; height:.809in; border-radius:3pt; background-size:.578in .867in; background-position:center; } .ag td:first-child { width:.6in; }
.evs { display:flex; justify-content:space-around; margin:6pt 0 8pt; } .evs div { display:flex; flex-direction:column; align-items:center; gap:3pt; font-weight:700; font-size:9pt; }
.evs .em { width:19pt; height:19pt; } .env { width:.62in; }
.cor { display:flex; gap:.2in; align-items:stretch; margin:4pt 0 7pt; } .cr { width:.98in; height:1.05in; border-radius:5pt; background-size:2.3in auto; background-position:-.115in -.115in; }
.cl { display:flex; flex-direction:column; justify-content:space-between; padding:.165in 0 .16in; }
.pc th:not(:first-child), .pc td:not(:first-child) { text-align:center; font-weight:600; width:.55in; } .sw td:first-child { font-weight:700; width:46%; }
.fav td:first-child { width:52%; } .exs td:nth-child(3) { font-weight:700; }
.wh { font-size:8.3pt; margin-bottom:4pt; } .wh td { padding:2pt 4pt; line-height:1.25; } .wh td:first-child { width:1.12in; } .wh td:last-child { width:.98in; font-style:italic; } .wh th { padding:1.6pt 4pt; }
.rm { color:#8a2f1e; font-weight:600; }
.back { padding:.5in .34in; } .grid { font-size:7pt; table-layout:fixed; } .grid th, .grid td { text-align:center; padding:3.6pt 0; border:.5pt solid #d9c7a0; line-height:1.2; }
.k { background:#bfdcae; font-weight:700; } .p { background:#f8e7a6; } .n { background:#f3c9c0; } .sm { font-size:8pt; margin-bottom:3pt; }
.cover { padding:.42in; background:#4a1524; } .cover .fr { height:100%; border:1.6pt solid #d6ad50; outline:.6pt solid #d6ad50; outline-offset:-5pt; text-align:center; color:#f3ead7; padding:.42in .3in; }
.cover h1 { font-family:Unc; font-weight:400; font-size:39pt; line-height:1.05; margin:.14in 0; color:#d6ad50; } .ey { letter-spacing:3pt; text-transform:uppercase; font-size:8.5pt; }
.cover img { width:3.35in; border:1pt solid #d6ad50; } .cem { width:24pt; height:24pt; margin:0 5pt .14in; fill:#d6ad50; } .sub { font-size:12pt; font-style:italic; margin-top:.2in; }
.sheet { display:flex; width:11in; height:8.5in; overflow:hidden; }`;

const pages = PAGES.map((body, i) => {
  const cover = i === 0, back = i === PAGES.length - 1;
  return `<section class="pg${cover ? ' cover' : back ? ' back' : ''}">${cover ? body : `<div class="in">${body}</div>`}` +
    (cover || back ? '' : `<div class="no">${i + 1}</div>`) + '</section>';
});
const doc = (size, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>The Fool’s Court: rules of play</title>` +
  `<style>@page { size:${size}; margin:0; } ${CSS} body > * { break-after:page; } body > *:last-child { break-after:auto; }</style></head><body>${body}</body></html>`;

// Sheet by sheet, outside then inside: 12|1, 2|11, 10|3, 4|9, 8|5, 6|7.
const n = pages.length, sides = [];
for (let s = 0; s < n / 4; s++) sides.push([n - 2 * s, 1 + 2 * s], [2 + 2 * s, n - 1 - 2 * s]);

fs.mkdirSync(OUT, { recursive: true });
const files = {
  'rulebook-pages': doc('5.5in 8.5in', pages.join('')),
  'rulebook-booklet': doc('11in 8.5in', sides.map(([l, r]) => `<div class="sheet">${pages[l - 1]}${pages[r - 1]}</div>`).join(''))
};
const chrome = (args) => execFileSync(chromePath(), ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=6000', ...args],
  { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 }).toString();
for (const [name, html] of Object.entries(files)) fs.writeFileSync(path.join(OUT, name + '.html'), html);

// Does everything fit? Measured in the same Chrome that prints it.
const probe = path.join(OUT, 'probe.html');
fs.writeFileSync(probe, files['rulebook-pages'].replace('</body>', `<script>document.fonts.ready.then(() => { document.body.innerHTML = '<pre>' +
  [...document.querySelectorAll('.pg')].map((s) => { const c = s.querySelector('.in'); return c ? ((c.lastElementChild.getBoundingClientRect().bottom - s.getBoundingClientRect().top) / 96).toFixed(2) : 0; }).join(' ') + '</pre>'; });</script></body>`));
const ends = chrome(['--dump-dom', 'file://' + probe]).match(/<pre>([\d. ]+)<\/pre>/)[1].split(' ').map(Number);
fs.rmSync(probe);
console.log('each page ends at (in): ' + ends.join(' '));
const over = ends.map((e, i) => (e > 8.08 ? i + 1 : 0)).filter(Boolean);
if (over.length) { console.error('too long for the page: ' + over.join(', ')); process.exit(1); }

for (const name of Object.keys(files)) {
  chrome(['--no-pdf-header-footer', '--print-to-pdf=' + path.join(OUT, name + '.pdf'), 'file://' + path.join(OUT, name + '.html')]);
  console.log('out/' + name + '.pdf');
}
