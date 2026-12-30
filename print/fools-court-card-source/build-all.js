/*
 * build-all.js — renders every card face PrinterStudio needs.
 *   60 agents, counted from Cards.COPIES in js/cards.js
 *   22 Whispers
 *   2 sides of the quick-reference card
 *   2 card backs
 * Rendered at 2x into out/cards, then finish.py brings them down to the
 * 750 x 1125 px = 2.5" x 3.75" at 300 DPI that goes to the printer: the
 * 2.25" x 3.5" bridge trim plus 1/8" bleed on every side.
 */
const fs = require('fs');
const path = require('path');
const { BUILD } = require('./cards');
const { whisperFace, refFront, refBack, page } = require('./text-cards');
const { deckBack, whisperBack } = require('./backs');
const WHISPERS = require('./whispers-data');
const { renderAll } = require('./render');
const { ROLE } = require('./art');
const GameCards = globalThis.Cards;

const SUIT_ORDER = ['C', 'D', 'H', 'S'];
const OUT = path.join(__dirname, 'out', 'cards');

/** Put a bare SVG card on a page. */
function svgPage(svg) {
  return page(`<div class="art">${svg}</div>`, '');
}

function pad(n, w) { return String(n).padStart(w, '0'); }

function manifest(guides) {
  const items = [];
  const opt = { print: true, guides: !!guides };

  let n = 0;
  for (const suit of SUIT_ORDER) {
    for (const rank of GameCards.ranksOf(suit)) {
      const copies = GameCards.copiesOf(suit, rank);
      const html = svgPage(BUILD.heraldic.face({ suit, rank }, opt));
      for (let copy = 1; copy <= copies; copy++) {
        n += 1;
        items.push({
          name: `deck-${pad(n, 2)}_${ROLE[suit]}-${pad(rank, 2)}` + (copies > 1 ? `_${copy}of${copies}` : ''),
          html
        });
      }
    }
  }

  WHISPERS.forEach((w, i) => {
    items.push({
      name: `whisper-${pad(i + 1, 2)}_${w.burden ? 'BURDEN-' : ''}${w.name.replace(/[^A-Za-z]+/g, '-').replace(/^-|-$/g, '')}`,
      html: whisperFace(w)
    });
  });

  items.push({ name: 'back-deck', html: svgPage(deckBack(opt)) });
  items.push({ name: 'back-whisper', html: svgPage(whisperBack(opt)) });
  items.push({ name: 'reference-front', html: refFront() });
  items.push({ name: 'reference-back', html: refBack() });
  return items;
}

(async () => {
  const guides = process.argv.includes('--guides');
  const dir = guides ? OUT + '-guides' : OUT;
  fs.rmSync(dir, { recursive: true, force: true });
  const items = manifest(guides);
  console.log(`rendering ${items.length} cards to ${dir}`);
  await renderAll(items, dir);
  console.log('done');
})();
