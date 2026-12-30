/*
 * content.js — turns the editable sources into the blocks the sheets set.
 *
 *   rules.md    sections 1-8, the game itself
 *   whispers.md section 9 and the Whispers in full
 *   scoring.md  the pledge-against-audiences table and the scoring reference
 *
 * Two jobs, and nothing else:
 *
 *   1. Parse the shape of a source file — front matter, the `--- side ---`
 *      split, headings, paragraphs, lists, asides, boxes — into HTML.
 *   2. Build the `:::` blocks from the game's own data, so no figure on a
 *      printed sheet is ever typed by hand. Every count, payout and rank
 *      ladder below is read from js/rules.js, js/cards.js or whispers-data.js.
 *
 * Layout is rulesheet.js's business; this file decides nothing about where
 * anything sits on the page. See FORMAT.md for the author-facing format.
 *
 * A bad edit should fail loudly and name itself: an unknown {{token}}, an
 * unknown ::: block, or a Whisper group that neither file prints all stop the
 * build with a message rather than quietly dropping words off a sheet.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const { EMBLEM } = require('./fools-court-card-source/art');
const WHISPERS = require('./fools-court-card-source/whispers-data');

require('../js/cards.js');
require('../js/rules.js');
const { Rules, Cards } = globalThis;

const SRC = __dirname;

// ------------------------------------------------------------------ figures ---

const BURDENS = WHISPERS.filter((w) => w.burden).length;
const BOONS = WHISPERS.length - BURDENS;
const KIND_ORDER = ['S', 'H', 'D', 'C'];
const DECK_SIZE = Cards.makeDeck().length;

const ONES = ['nought', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
  'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** A number spelled out, for use inside a sentence. */
function word(n) {
  if (n < 0) return 'minus ' + word(-n);
  if (n < 20) return ONES[n];
  if (n < 100) {
    const rest = n % 10;
    return TENS[Math.floor(n / 10)] + (rest ? '-' + ONES[rest] : '');
  }
  return String(n);
}

/** A figure with a real minus sign where it is one. */
const signed = (n) => (n < 0 ? '&minus;' + Math.abs(n) : String(n));
/** Favour, with its sign, the way a score sheet writes it. Nought has none. */
const favour = (n) => (n < 0 ? '&minus;' + Math.abs(n) : (n === 0 ? '0' : '+' + n));

// ------------------------------------------------------------------- tokens ---
// Every number the prose is allowed to name. A figure typed into a source file
// goes stale silently; a token cannot.

const TOKENS = {
  allAssassins: Cards.BID_VALUE.S * Rules.BID_CARDS,
  bidCards: Rules.BID_CARDS,
  boons: BOONS,
  burdens: BURDENS,
  deckSize: DECK_SIZE,
  flatBonus: Rules.FLAT_BONUS,
  foolsErrandPay: Rules.FOOLS_ERRAND_PAY,
  foolsErrandSize: Rules.FOOLS_ERRAND_SIZE,
  handSize: Rules.HAND_SIZE,
  keepableMax: Rules.KEEPABLE_MAX,
  perKind: DECK_SIZE / Cards.SUITS.length,
  players: Rules.PLAYER_COUNT,
  pledgeAssassin: Cards.BID_VALUE.S,
  pledgeFool: Cards.BID_VALUE.C,
  pledgeLover: Cards.BID_VALUE.H,
  pledgeMerchant: Cards.BID_VALUE.D,
  season: Rules.SEASON_LENGTH,
  secondWhisperGap: Rules.SECOND_WHISPER_GAP,
  tricks: Rules.TRICKS_PER_HAND,
  whispers: WHISPERS.length
};

/** The token table: every figure, plus a spelled-out twin of each. */
function tokenTable(extra) {
  const out = {};
  for (const [key, value] of Object.entries(Object.assign({}, TOKENS, extra || {}))) {
    out[key] = typeof value === 'number' ? signed(value) : String(value);
    if (typeof value === 'number') out[key + 'Word'] = word(value);
  }
  out.minus = '&minus;';
  return out;
}

function fillTokens(text, tokens, where) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (!(name in tokens)) {
      throw new Error(where + ': unknown token {{' + name + '}}.\n' +
        'Known tokens: ' + Object.keys(tokens).sort().join(', '));
    }
    return tokens[name];
  });
}

// ------------------------------------------------------------------- inline ---

/** Bold, italic, em dashes, curly apostrophes. Raw HTML passes through. */
function inline(text, tokens, where) {
  let s = fillTokens(text, tokens, where);
  s = s.replace(/ -- /g, ' &mdash; ');
  s = s.replace(/([A-Za-z])'([A-Za-z])/g, '$1&rsquo;$2');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s("])_([^_]+)_(?=$|[\s.,;:!?)"])/g, '$1<em>$2</em>');
  return s.trim();
}

// -------------------------------------------------------------------- parse ---

function splitFrontMatter(raw, where) {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  if (lines[0].trim() !== '---') throw new Error(where + ': no front matter.');
  const end = lines.indexOf('---', 1);
  if (end < 0) throw new Error(where + ': front matter is never closed.');
  const meta = {};
  for (const line of lines.slice(1, end)) {
    if (!line.trim()) continue;
    const at = line.indexOf(':');
    if (at < 0) throw new Error(where + ': front-matter line is not "key: value": ' + line);
    meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return { meta, body: lines.slice(end + 1).join('\n') };
}

/**
 * One side of a leaf, as a list of blocks. The blocks are kept as data rather
 * than rendered here so that `::: contents` can be built from headings the
 * other files carry, which are not known until all three have been parsed.
 */
function parseSide(text, where) {
  const lines = text.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) { i += 1; continue; }

    // A fenced box, closed by a lone ':::'
    if (/^::: box\b/.test(line)) {
      const title = line.replace(/^::: box\s*/, '').trim();
      const inner = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== ':::') { inner.push(lines[i]); i += 1; }
      if (i >= lines.length) throw new Error(where + ': a "::: box" is never closed by ":::".');
      i += 1;
      blocks.push({ type: 'box', title: title, body: parseSide(inner.join('\n'), where) });
      continue;
    }

    // A generated block
    if (line.startsWith(':::')) {
      const spec = line.slice(3).trim();
      const name = spec.split(/\s+/)[0];
      blocks.push({ type: 'generated', name: name, arg: spec.slice(name.length).trim() });
      i += 1;
      continue;
    }

    // Headings
    let m = /^##\s+(.*)$/.exec(line);
    if (m) { blocks.push({ type: 'sub', title: m[1].trim() }); i += 1; continue; }
    m = /^#\s+(\d+)\.\s+(.*)$/.exec(line);
    if (m) {
      blocks.push({ type: 'section', n: Number(m[1]), title: m[2].trim() });
      i += 1;
      continue;
    }
    if (/^#\s/.test(line)) {
      throw new Error(where + ': a numbered heading must read "# 2. The deck": ' + line);
    }

    // An aside
    if (line.startsWith('>')) {
      const buf = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        buf.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'note', text: buf.join(' ') });
      continue;
    }

    // Lists. An item runs until a blank line or the next marker.
    m = /^([-*]|\d+\.)\s/.exec(line);
    if (m) {
      const ordered = /\d/.test(m[1]);
      const items = [];
      while (i < lines.length) {
        const here = lines[i].trim();
        if (!here) break;
        const mk = /^([-*]|\d+\.)\s+(.*)$/.exec(here);
        if (!mk) break;
        if (/\d/.test(mk[1]) !== ordered) break;
        const buf = [mk[2]];
        i += 1;
        while (i < lines.length && lines[i].trim() &&
               !/^([-*]|\d+\.)\s/.test(lines[i].trim()) &&
               !lines[i].trim().startsWith(':::')) {
          buf.push(lines[i].trim());
          i += 1;
        }
        items.push(buf.join(' '));
      }
      blocks.push({ type: 'list', ordered: ordered, items: items });
      continue;
    }

    // A paragraph runs until a blank line or the next marker.
    const buf = [];
    while (i < lines.length && lines[i].trim() &&
           !/^(#|>|:::|[-*] |\d+\.\s)/.test(lines[i].trim())) {
      buf.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'para', text: buf.join(' ') });
  }

  return blocks;
}

function parse(file) {
  const where = path.basename(file);
  const raw = fs.readFileSync(file, 'utf8');
  const front = splitFrontMatter(raw, where);
  const halves = front.body.split(/^--- side ---$/m);
  if (halves.length > 2) throw new Error(where + ': more than one "--- side ---".');
  return {
    where: where,
    meta: front.meta,
    sides: halves.map(function (half) { return parseSide(half, where); })
  };
}

// --------------------------------------------------------- generated blocks ---

const AGENT_INK = { C: '#492851', D: '#684d0e', H: '#7c241e', S: '#1e2530' };

const em = (suit, px) =>
  '<svg class="em" viewBox="0 0 100 100" width="' + px + '" height="' + px + '" ' +
  'fill="' + AGENT_INK[suit] + '" stroke="' + AGENT_INK[suit] + '" stroke-width="0" ' +
  'stroke-linecap="round" stroke-linejoin="round">' + EMBLEM[suit] + '</svg>';

const agent = (suit, plural, cls) =>
  '<span class="ag' + (cls ? ' ' + cls : '') + '">' + em(suit, 10) + '<b>' +
  (plural ? Cards.SUIT_ROLE_PLURAL : Cards.SUIT_ROLE)[suit] + '</b></span>';

const sway = (suit) => (suit === null ? '<b>No Sway</b>' : agent(suit, true));

/** What each kind promises when it goes out on an errand. */
function errandValues() {
  return '<table class="ev"><tr><th class="left">Agent</th><th class="n">Promises</th>' +
    '<th class="n">Four of them</th></tr>' +
    KIND_ORDER.map(function (suit) {
      const v = Cards.BID_VALUE[suit];
      const all = v * Rules.BID_CARDS;
      return '<tr>' +
        '<td class="left">' + agent(suit, true) + '</td>' +
        '<td class="n">' + signed(v) + '</td>' +
        '<td class="n">' + (all > 0 ? String(all) : 'nothing') + '</td></tr>';
    }).join('') + '</table>';
}

/** How a kind is arranged: its ranks, and where the deck strikes one twice. */
function composition() {
  return '<div class="kinds">' + KIND_ORDER.map(function (suit) {
    const ranks = Cards.ranksOf(suit).map(function (rank) {
      const n = Cards.copiesOf(suit, rank);
      return n === 1 ? rank : '<b>' + n + '&times;</b>' + rank;
    }).join(', ');
    return '<div class="kind">' +
      '<div class="kh">' + agent(suit, true, 'kname') +
      '<span class="kranks">' + ranks + '</span></div>' +
      '<p class="kn">' + Cards.KIND_NOTE[suit] + '</p>' +
      '</div>';
  }).join('') + '</div>';
}

/** The favour rules, scored by the game rather than typed. */
function favourTable() {
  const rows = [
    ['Pledge kept exactly',
      favour(Rules.FLAT_BONUS) + ', and 2 for every audience won'],
    ['Pledge missed, high or low',
      'the pledge itself, less 2 for every audience off it'],
    ['A <strong>Fool&rsquo;s errand</strong> kept &mdash; ' + word(Rules.FOOLS_ERRAND_SIZE) +
      ' Fools sent, no audience taken',
      '<b>' + favour(Rules.scoreHand(0, 0, true)) + '</b>'],
    ['A <strong>hollow promise</strong> kept &mdash; nothing pledged, but only by adding up',
      '<b>' + favour(Rules.scoreHand(0, 0, false)) + '</b>'],
    ['Pledged nothing, won audiences',
      '<b>' + favour(-2) + '</b> for every audience won']
  ];
  return '<table><tr><th class="left">Result</th><th class="left">Favour</th></tr>' +
    rows.map(function (r) {
      return '<tr><td class="left">' + r[0] + '</td><td class="left">' + r[1] + '</td></tr>';
    }).join('') + '</table>';
}

/** Worked examples, each one scored by js/rules.js. */
function examples() {
  const rows = [[2, 2], [1, 1], [4, 3], [2, 4]].map(function (p) {
    return '<div>Pledged ' + p[0] + ', won ' + p[1] + '</div>' +
      '<div class="r">' + favour(Rules.scoreHand(p[0], p[1], false)) + '</div>';
  });
  rows.push(
    '<div>' + word(Rules.FOOLS_ERRAND_SIZE) + ' Fools out, won nothing</div>' +
    '<div class="r">' + favour(Rules.scoreHand(0, 0, true)) + '</div>',
    '<div>' + word(Rules.FOOLS_ERRAND_SIZE) + ' Fools out, won 2</div>' +
    '<div class="r">' + favour(Rules.scoreHand(0, 2, true)) + '</div>',
    '<div>Nothing pledged some other way, won nothing</div>' +
    '<div class="r">' + favour(Rules.scoreHand(0, 0, false)) + '</div>');
  return '<div class="ex">' + rows.join('') + '</div>';
}

/** Pledges kept last night -> who holds sway tonight. */
function swayTable() {
  return '<table><tr><th class="left">Pledges kept</th>' +
    '<th class="left">Sway next night</th></tr>' +
    Rules.SWAY_LADDER.map(function (suit, kept) {
      return '<tr><td class="left">' + (kept === 1 ? '1 noble' : kept + ' nobles') + '</td>' +
        '<td class="left">' + sway(suit) + '</td></tr>';
    }).join('') + '</table>';
}

/**
 * Favour for every pledge against every number of audiences won: pledges down
 * the side, audiences won across the top. Both run 0 to the number of
 * audiences contested, which covers every pledge that can be kept and every
 * result that can be reached.
 *
 * The one cell that is two answers is 0 against 0, where what was sent decides
 * it: a whole errand of Fools is a Fool's errand, while anything else that
 * merely adds up to nothing is a hollow promise. It is split in two rather
 * than footnoted, because that cell is the one a table actually argues about.
 */
function scoreGrid() {
  const max = Rules.TRICKS_PER_HAND;
  const span = [];
  for (let n = 0; n <= max; n += 1) span.push(n);

  const head = '<tr><th class="corner"><span class="cw">won &rarr;</span>' +
    '<span class="cb">&darr; pledged</span></th>' +
    span.map(function (w) { return '<th class="n">' + w + '</th>'; }).join('') + '</tr>';

  const body = span.map(function (bid) {
    const cells = span.map(function (won) {
      if (bid === 0 && won === 0) {
        return '<td class="split">' +
          '<span class="fe"><b>' + favour(Rules.scoreHand(0, 0, true)) + '</b>' +
          '<i>Fool&rsquo;s errand</i></span>' +
          '<span class="hp"><b>' + favour(Rules.scoreHand(0, 0, false)) + '</b>' +
          '<i>hollow promise</i></span>' +
          '</td>';
      }
      const score = Rules.scoreHand(bid, won, false);
      const cls = Rules.madeBid(bid, won) ? 'n kept' : (score < 0 ? 'n neg' : 'n pos');
      return '<td class="' + cls + '">' + favour(score) + '</td>';
    }).join('');
    // "axis", not "side": a `.side` here would be picked up by every selector
    // that means a side of a leaf, fit.js's included.
    return '<tr><th class="n axis">' + bid + '</th>' + cells + '</tr>';
  }).join('');

  // The key names the kinds of cell by showing them, so the grid needs no
  // legend in prose and the prose needs no colour names in it.
  const key = '<div class="key">' +
    '<span><i class="k1"></i>pledge kept</span>' +
    '<span><i class="k2"></i>missed, still paying</span>' +
    '<span><i class="k3"></i>missed, costing</span>' +
    '<span><i class="k4"></i>pledged nothing</span>' +
    '</div>';

  return '<table class="grid">' + head + body + '</table>' + key;
}

/**
 * The pledges that can be sent out but never kept. Assassins promise enough
 * that a whole errand of them comes to more audiences than the court has to
 * give, so those rows sit off the bottom of the grid; they are named here
 * rather than left for a table to discover mid-season.
 */
function unkeepable() {
  const rows = [];
  for (let bid = Rules.KEEPABLE_MAX + 1; bid <= Cards.BID_VALUE.S * Rules.BID_CARDS; bid += 1) {
    rows.push('<tr><td class="n">' + bid + '</td>' +
      '<td class="n">' + favour(Rules.scoreHand(bid, Rules.TRICKS_PER_HAND, false)) + '</td>' +
      '<td class="left">every audience taken, and still ' +
      word(bid - Rules.TRICKS_PER_HAND) + ' short</td></tr>');
  }
  return '<table><tr><th class="n">Pledge</th><th class="n">At best</th>' +
    '<th class="left">Why</th></tr>' + rows.join('') + '</table>';
}

/** What the box holds. Counted from the deck and the Whisper list. */
function inTheBox() {
  const items = [
    '<li><b>' + DECK_SIZE + ' agent cards</b> &mdash; ' +
      (DECK_SIZE / Cards.SUITS.length) + ' of each kind</li>',
    '<li><b>' + WHISPERS.length + ' Whisper cards</b> &mdash; optional, on their own leaf</li>',
    '<li><b>6 quick-reference cards</b></li>',
    '<li><b>This leaf</b>, the Whispers leaf and the scoring leaf</li>',
    '<li>Something to keep score with, for ' + Rules.SEASON_LENGTH + ' nights</li>'
  ];
  return '<div class="kit"><div class="lbl">In this box</div><ul>' +
    items.join('') + '</ul></div>';
}

/** The Whisper entries of one group. */
function whisperGroup(name, printed) {
  const group = WHISPERS.filter(function (w) { return w.group === name; });
  if (!group.length) {
    throw new Error('whispers.md: no Whisper belongs to the group "' + name + '".\n' +
      'Groups: ' + [...new Set(WHISPERS.map(function (w) { return w.group; }))].join(', '));
  }
  group.forEach(function (w) { printed.add(w.id); });
  return '<div class="wgroup">' + name + '</div><div class="wl">' +
    group.map(function (w) {
      return '<div class="w' + (w.burden ? ' burden' : '') + '"><b>' + w.name + '</b>' +
        (w.burden ? '<span class="bm">&#10022;</span>' : '') +
        ' &mdash; ' + w.line + '<span class="wsign">' + w.signed + '</span></div>';
    }).join('') + '</div>';
}

/** Every group not already printed. */
function whisperRest(printed) {
  const left = WHISPERS.filter(function (w) { return !printed.has(w.id); });
  const groups = [...new Set(left.map(function (w) { return w.group; }))];
  return groups.map(function (name) { return whisperGroup(name, printed); }).join('');
}

// ------------------------------------------------------------------- render ---

function heading(n, title, optional) {
  return '<h2><span class="n">' + n + '</span>' + title +
    (optional ? '<span class="opt">optional</span>' : '') + '</h2>';
}

/** The contents list, assembled from the headings the sources actually carry. */
function contents(sections) {
  return '<div class="toc"><div class="lbl">The rules</div><ol>' +
    sections.map(function (s) {
      return '<li><i>' + (s.n || '&bull;') + '</i>' + s.title + '<s>' + s.at + '</s></li>';
    }).join('') + '</ol></div>';
}

function renderBlocks(blocks, ctx, first) {
  let atTop = first;
  const out = [];
  for (const block of blocks) {
    switch (block.type) {
      case 'section':
        out.push(heading(block.n, inline(block.title, ctx.tokens, ctx.where), block.optional));
        break;
      case 'sub':
        out.push('<h3>' + inline(block.title, ctx.tokens, ctx.where) + '</h3>');
        break;
      case 'para':
        out.push('<p' + (atTop ? ' class="first"' : '') + '>' +
          inline(block.text, ctx.tokens, ctx.where) + '</p>');
        break;
      case 'note':
        out.push('<p class="note">' + inline(block.text, ctx.tokens, ctx.where) + '</p>');
        break;
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul';
        out.push('<' + tag + '>' + block.items.map(function (it) {
          return '<li>' + inline(it, ctx.tokens, ctx.where) + '</li>';
        }).join('') + '</' + tag + '>');
        break;
      }
      case 'box':
        out.push('<div class="dbox">' +
          '<div class="lbl">' + inline(block.title, ctx.tokens, ctx.where) + '</div>' +
          renderBlocks(block.body, ctx, false) + '</div>');
        break;
      case 'generated':
        out.push(generated(block, ctx));
        break;
      default:
        throw new Error(ctx.where + ': cannot render a "' + block.type + '" block.');
    }
    atTop = false;
  }
  return out.join('\n');
}

const BLOCKS = {
  'contents': (b, ctx) => contents(ctx.sections),
  'in-this-box': () => inTheBox(),
  'errand-values': () => errandValues(),
  'composition': () => composition(),
  'favour-table': () => favourTable(),
  'examples': () => examples(),
  'sway-table': () => swayTable(),
  'score-grid': () => scoreGrid(),
  'unkeepable': () => unkeepable(),
  'whispers': (b, ctx) => (b.arg ? whisperGroup(b.arg, ctx.printed) : whisperRest(ctx.printed)),
  'whispers-rest': (b, ctx) => whisperRest(ctx.printed)
};

function generated(block, ctx) {
  const make = BLOCKS[block.name];
  if (!make) {
    throw new Error(ctx.where + ': unknown block "::: ' + block.name + '".\n' +
      'Known blocks: ' + Object.keys(BLOCKS).join(', ') + ', box <title>.');
  }
  return make(block, ctx);
}

// -------------------------------------------------------------------- build ---

function build() {
  const rules = parse(path.join(SRC, 'rules.md'));
  const whispers = parse(path.join(SRC, 'whispers.md'));
  const scoring = parse(path.join(SRC, 'scoring.md'));

  // The contents list is assembled from what the files carry, so renaming,
  // renumbering or moving a section updates it without anyone remembering to.
  const sections = [];
  rules.sides.forEach(function (blocks, side) {
    for (const b of blocks) {
      if (b.type === 'section') {
        sections.push({ n: b.n, title: b.title, at: 'side ' + (side + 1) });
      }
    }
  });
  // A leaf whose sections are declared in its front matter rather than set as
  // headings — the Whispers run as one continuous rule and two numbered
  // sections at once — names them as "section", "section2", "section3".
  for (const suffix of ['', '2', '3']) {
    const n = whispers.meta['section' + suffix];
    if (!n) continue;
    sections.push({
      n: Number(n),
      title: whispers.meta['section' + suffix + '-title'] || whispers.meta.title,
      at: 'Whispers leaf'
    });
  }
  sections.push({
    n: null,
    title: scoring.meta['section-title'] || scoring.meta.title,
    at: 'scoring leaf'
  });

  // How the Whisper words divide between the two sides of their leaf, for the
  // runners there. Counted rather than typed: the split moves with a group.
  const tally = new Set();
  const sideCount = whispers.sides.map(function (blocks) {
    const before = tally.size;
    for (const b of blocks) {
      if (b.type !== 'generated') continue;
      if (b.name === 'whispers' && b.arg) {
        WHISPERS.filter(function (w) { return w.group === b.arg; })
          .forEach(function (w) { tally.add(w.id); });
      } else if (b.name === 'whispers' || b.name === 'whispers-rest') {
        WHISPERS.forEach(function (w) { tally.add(w.id); });
      }
    }
    return tally.size - before;
  });

  const docs = {
    rules: { doc: rules, tokens: tokenTable() },
    whispers: {
      doc: whispers,
      tokens: tokenTable({ sideAWords: sideCount[0] || 0, sideBWords: sideCount[1] || 0 })
    },
    scoring: { doc: scoring, tokens: tokenTable() }
  };

  const out = {};
  for (const key of Object.keys(docs)) {
    const doc = docs[key].doc;
    const tokens = docs[key].tokens;
    const printed = new Set();
    const ctx = { tokens: tokens, sections: sections, printed: printed, where: doc.where };
    const meta = {};
    for (const k of Object.keys(doc.meta)) {
      meta[k] = fillTokens(doc.meta[k], tokens, doc.where);
    }
    out[key] = {
      meta: meta,
      sides: doc.sides.map(function (blocks, i) { return renderBlocks(blocks, ctx, i === 0); })
    };
    if (key === 'whispers') {
      const missing = WHISPERS.filter(function (w) { return !printed.has(w.id); });
      if (missing.length) {
        throw new Error('whispers.md never prints ' + missing.length + ' of the ' +
          WHISPERS.length + ' words: ' +
          missing.map(function (w) { return w.name; }).join(', ') + '.\n' +
          'Print the group it belongs to, or add "::: whispers-rest".');
      }
    }
  }
  return out;
}

module.exports = {
  build: build,
  TOKENS: TOKENS,
  tokenTable: tokenTable,
  word: word,
  favour: favour,
  signed: signed
};
