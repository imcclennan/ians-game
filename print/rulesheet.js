/*
 * rulesheet.js — the rules as boxed-game inserts: three leaves, each 8.5" x 5.5"
 * and printed on both sides.
 *
 *   out/rulesheet.html     sections 1-8: the game itself, three columns a side
 *   out/whispersheet.html  section 9 and the Whispers rule in full
 *   out/scoresheet.html    favour for every pledge against every result
 *
 * This file is the layout and nothing else. The wording lives in rules.md,
 * whispers.md and scoring.md, which are meant to be edited; content.js parses
 * them and fills in every count and payout from the game. To change what the
 * sheets say, edit the .md files and run this again — see FORMAT.md.
 *
 * The split is not cosmetic. The Whispers are optional, and a table playing
 * without them should be able to leave their leaf in the box; a table using
 * them needs all 22 words legible rather than crushed into the last column of
 * a sheet that is already full. The scoring leaf is split off for the opposite
 * reason: it is the one thing wanted open on the table all night, and the grid
 * needs the full width of a side, which the rules leaf spends on three columns.
 *
 * Section order and numbering follow js/rulebook.js so the printed sheets and
 * the app's Rules panel agree section for section: the game is 1-8 and the
 * Whispers are 9 and 10, on their own leaf. check-numbering.js compares the
 * two and also checks that sections 1-8 never mention the Whispers, because a
 * table whose insert sheet has gone missing must still have a whole game.
 *
 * Every number here is scored or counted by the game rather than typed: the
 * favour table, the worked examples, the deck's composition, the scoring grid,
 * the Whisper and burden counts. Each of them has been wrong on a printed
 * sheet at least once.
 */
const fs = require('fs');
const path = require('path');

const OX = '#4a1524', GOLD = '#8d6a2a', INK = '#20161a', DIM = '#5d4a4f';

const CROWN = "<path d='M9 56 L13 20 L28 40 L38 11 L50 35 L62 11 L72 40 L87 20 L91 56 Z'/>" +
  "<circle cx='13' cy='16' r='6'/><circle cx='38' cy='7' r='6'/><circle cx='62' cy='7' r='6'/>" +
  "<circle cx='87' cy='16' r='6'/><rect x='7' y='56' width='86' height='12' rx='4'/>";

// The court, laid under every leaf. Embedded rather than linked because
// mksheets loads the html from out/ and a relative path out of that directory
// is one more thing to get wrong. This is by far the faintest plate in the
// set: it sits under small text on both sides of a sheet, so anything a reader
// can actually notice is already too much. The plate is optional — without it
// the sheets set on plain stock, which is what a proof is for anyway.
const GROUND_FILE = path.join(__dirname, 'fools-court-card-source', 'watermarks',
  'rules-watermark.jpg');
const GROUND = fs.existsSync(GROUND_FILE)
  ? 'data:image/jpeg;base64,' + fs.readFileSync(GROUND_FILE).toString('base64')
  : null;
if (!GROUND) {
  console.warn('note: no ' + path.relative(__dirname, GROUND_FILE) +
    ' — the sheets set on plain stock.');
}

// The rules leaf is set from one scale, as the other two are. The Whispers
// section left this leaf and took about a column with it, so the type was
// raised rather than leave the sheet 70% full. This fails at 1.11.
const RSCALE = 1.10;
const rpx = (n) => `${(n * RSCALE).toFixed(2)}px`;

const CSS = `
@page { size: 8.5in 5.5in; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #fff; }
body { font-family: 'Lora', Georgia, serif; color: ${INK}; }
.side { width: 8.5in; height: 5.5in; padding: 0.3in 0.34in 0.26in; position: relative;
        page-break-after: always; overflow: hidden; background: #faf6ec; }
/* The ground sits in a layer of its own so the second side can be flipped
   without turning the text over with it. */
.side::before { content: ''; position: absolute; inset: 0; z-index: 0;
                ${GROUND ? `background: url('${GROUND}') center / cover no-repeat;` : ''} }
.side.s2::before { transform: scaleX(-1); }
.side > * { position: relative; z-index: 1; }
.side:last-child { page-break-after: auto; }
.cols { column-count: 3; column-gap: 0.2in; column-fill: auto; height: 4.34in; }
.side.s2 .cols { height: 4.62in; }
.side.s2 { padding-top: 0.24in; }

/* heads */
.mast { display: flex; align-items: center; gap: 9px; border-bottom: 2px solid ${OX};
        padding-bottom: 5px; margin-bottom: 3px; }
.mast h1 { margin: 0; font-size: 18px; font-weight: 600; color: ${OX}; line-height: 1.02; }
.mast .sub { margin: 1px 0 0; font-size: 8.6px; color: ${DIM}; font-style: italic; }
.mast .meta { margin-left: auto; text-align: right; font-family: 'Carlito', system-ui, sans-serif;
              font-size: 7.2px; letter-spacing: .12em; text-transform: uppercase; color: ${GOLD};
              line-height: 1.55; }
.s2head { display: flex; align-items: baseline; border-bottom: 1.4px solid ${OX};
          padding-bottom: 4px; margin-bottom: 4px; }
.s2head b { font-size: 12px; color: ${OX}; font-weight: 600; }
.s2head span { margin-left: auto; font-family: 'Carlito', system-ui, sans-serif; font-size: 7.2px;
               letter-spacing: .12em; text-transform: uppercase; color: ${GOLD}; }
.runner { position: absolute; left: 0.34in; right: 0.34in; bottom: 0.11in; display: flex;
          border-top: 1px solid #e6d9c2; padding-top: 3px;
          font-family: 'Carlito', system-ui, sans-serif; font-size: 6.8px; letter-spacing: .11em;
          text-transform: uppercase; color: ${GOLD}; }
.runner span:last-child { margin-left: auto; }

/* type */
h2 { font-size: ${rpx(9.8)}; margin: ${rpx(6)} 0 ${rpx(2)}; color: ${OX}; font-weight: 700; line-height: 1.16;
     break-after: avoid; display: flex; align-items: baseline; gap: 4px; }
h2:first-child { margin-top: 0; }
h2 .n { font-family: 'Carlito', system-ui, sans-serif; font-size: ${rpx(7.6)}; color: ${GOLD}; }
h2 .opt { font-family: 'Carlito', system-ui, sans-serif; font-size: 6.2px; letter-spacing: .09em;
          text-transform: uppercase; color: ${GOLD}; border: 1px solid #e6d5b6; border-radius: 2px;
          padding: 0 3px; }
h3 { font-size: ${rpx(8.8)}; margin: ${rpx(4.6)} 0 ${rpx(1.6)}; color: ${OX}; font-weight: 700;
     line-height: 1.18; break-after: avoid; }
p { margin: 0 0 ${rpx(2.6)}; font-size: ${rpx(8.5)}; line-height: 1.32; text-align: justify; hyphens: auto; }
p.first { margin-top: 0; }
.note { font-size: ${rpx(7.9)}; color: ${DIM}; font-style: italic; line-height: 1.32; }
ol, ul { margin: 0 0 ${rpx(2.6)}; padding-left: ${rpx(10)}; font-size: ${rpx(8.5)}; line-height: 1.3; }
li { margin-bottom: ${rpx(1.4)}; }
b, strong { font-weight: 700; }
.ag { white-space: nowrap; }
.ag .em { vertical-align: -0.13em; margin-right: 1.5px; }
.dim { color: ${DIM}; }

/* contents */
.toc { border: 1px solid #e6d9c2; border-left: 2.5px solid ${GOLD}; padding: 5px 7px 6px;
       margin: 0 0 5px; break-inside: avoid; }
.toc .lbl { font-family: 'Carlito', system-ui, sans-serif; font-size: 6.6px; letter-spacing: .14em;
            text-transform: uppercase; color: ${GOLD}; margin-bottom: 3px; }
.toc ol { list-style: none; padding: 0; margin: 0; font-size: ${rpx(8)}; line-height: 1.36; }
.toc li { display: flex; gap: 5px; margin: 0; }
.toc li i { font-style: normal; color: ${GOLD}; min-width: 10px; text-align: right;
            font-variant-numeric: tabular-nums; }
.toc li s { text-decoration: none; color: ${DIM}; margin-left: auto; font-size: 7.2px;
            font-family: 'Carlito', system-ui, sans-serif; }

/* the components box */
.kit { border: 1px solid #e6d9c2; padding: 5px 7px 6px; margin: 0 0 5px; break-inside: avoid; }
.kit .lbl { font-family: 'Carlito', system-ui, sans-serif; font-size: 6.6px; letter-spacing: .14em;
            text-transform: uppercase; color: ${GOLD}; margin-bottom: 3px; }
.kit ul { list-style: none; padding: 0; margin: 0; font-size: ${rpx(8)}; line-height: 1.38; }

/* a box of last resort: the questions a table actually stops on */
.dbox { border: 1px solid #e6d9c2; border-top: 2.5px solid ${GOLD}; padding: 5px 7px 2px;
        margin: ${rpx(4)} 0 ${rpx(3)}; break-inside: avoid; }
.dbox .lbl { font-family: 'Carlito', system-ui, sans-serif; font-size: 6.6px; letter-spacing: .14em;
             text-transform: uppercase; color: ${GOLD}; margin-bottom: 3px; }
.dbox ul { font-size: ${rpx(7.9)}; line-height: 1.28; padding-left: ${rpx(9)}; margin-bottom: ${rpx(2)}; }

/* tables */
/* A table split across a column break loses its header and reads as two
   unrelated tables, so it moves whole. */
table { width: 100%; border-collapse: collapse; font-size: ${rpx(8.1)}; margin: ${rpx(2)} 0 ${rpx(3.4)};
        break-inside: avoid; }
th { font-family: 'Carlito', system-ui, sans-serif; font-size: 6.6px; letter-spacing: .09em;
     text-transform: uppercase; color: ${GOLD}; font-weight: 700; text-align: left;
     border-bottom: 1px solid ${GOLD}; padding: 0 3px 1.5px; }
td { padding: 1.5px 3px; border-bottom: 1px solid #efe5d5; vertical-align: top;
     font-variant-numeric: tabular-nums; }
td.n, th.n { text-align: right; }
td.left, th.left { text-align: left; }
tr:last-child td { border-bottom: 0; }

/* examples */
.ex { display: grid; grid-template-columns: 1fr auto; font-size: 8.1px; margin: 1px 0 4px; }
.ex div { border-bottom: 1px solid #f2eade; padding: 1px 0; }
.ex .r { text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }

/* whisper list */
.wl { font-size: 7.9px; }
.wl .w { margin-bottom: 1.9px; line-height: 1.27; break-inside: avoid; }
.wl .w b { color: ${OX}; }
.wl .w.burden b { color: ${OX}; }
.wgroup { font-family: 'Carlito', system-ui, sans-serif; font-size: 6.6px; letter-spacing: .11em;
          text-transform: uppercase; color: ${GOLD}; margin: 4px 0 1.5px; break-after: avoid; }
.wgroup:first-child { margin-top: 1px; }
.wsign { display: none; }

/* The four kinds and the politics of each ladder. A kind is kept whole so its
   name, its ranks and its note never separate across a column break. */
.kinds { margin: ${rpx(2)} 0 ${rpx(3.4)}; }
.kind { break-inside: avoid; margin-bottom: ${rpx(4)}; }
.kh { display: flex; align-items: baseline; gap: ${rpx(6)}; font-size: ${rpx(8.1)};
      border-bottom: 0.6px solid ${GOLD}; border-bottom-color: color-mix(in srgb, ${GOLD} 55%, transparent); padding-bottom: ${rpx(1.4)}; }
/* The ranks are set smaller than the name beside them so the longest of the
   four fits on one line. The Merchants set the size: theirs is the only kind
   that runs all fifteen ranks, and at the row's own size it needs 203px next
   to a 66px name in a 237px column. nowrap so a future change cannot wrap it
   back to two lines quietly -- fit.js fails if any of them does. */
.kh .kranks { margin-left: auto; text-align: right; font-variant-numeric: tabular-nums;
           font-size: ${rpx(6.8)}; white-space: nowrap; }
.kn { font-size: ${rpx(7.6)}; line-height: 1.3; color: ${DIM}; font-style: italic;
      margin: ${rpx(1.6)} 0 0; }
`;

// --------------------------------------------------------------- the layout ---
// The wording and the generated tables both come from content.js. Everything
// below decides only where they sit on the page.
// A bad edit should say what is wrong in one line, not bury it in a stack
// trace. Anything content.js throws is a problem with one of the .md sources.
let CONTENT;
try {
  CONTENT = require('./content').build();
} catch (err) {
  console.error('\nCould not build the sheets from the sources:\n');
  console.error('  ' + err.message.split('\n').join('\n  '));
  console.error('\nSee FORMAT.md.\n');
  process.exit(1);
}

const mast = (m) => `
  <div class="mast">
    <svg width="30" height="22" viewBox="0 0 100 74" fill="${OX}">${CROWN}</svg>
    <div>
      <h1>${m.title}</h1>
      <p class="sub">${m.subtitle}</p>
    </div>
    <div class="meta">${m.meta}</div>
  </div>`;

const runner = (m, which) =>
  `<div class="runner"><span>${m.runner}</span><span>${m[which]}</span></div>`;

/** A leaf: the first side takes the masthead, the second a slim head. */
function leaf(doc, extraClass) {
  const m = doc.meta;
  const cls = extraClass ? ' ' + extraClass : '';
  const sideOne = `
<div class="side s1${cls}">
  ${mast(m)}
  <div class="cols">
    ${doc.sides[0]}
  </div>
  ${runner(m, 'side1-runner')}
</div>`;
  const sideTwo = `
<div class="side s2${cls}">
  <div class="s2head"><b>${m['side2-title']}</b><span>${m['side2-subtitle']}</span></div>
  <div class="cols">
    ${doc.sides[1]}
  </div>
  ${runner(m, 'side2-runner')}
</div>`;
  return sideOne + sideTwo;
}

// The Whispers leaf carries less than the rules leaf, so it is set larger
// rather than left half empty. One scale drives every size on it; fit.js
// reports how full each side comes out. This fails at 1.38.
const WSCALE = 1.36;
const wpx = (n) => `${(n * WSCALE).toFixed(2)}px`;

const WCSS = CSS + `
/* The Whispers are a list rather than an argument, so the columns balance
   instead of filling in order and leaving the last one empty. */
.wsheet .cols { column-fill: balance; }
.wsheet .cols p { font-size: ${wpx(8.9)}; }
.wsheet .cols p.note { font-size: ${wpx(8.4)}; }
.wsheet h3 { font-size: ${wpx(9.4)}; margin: 7px 0 2px; color: ${OX}; font-weight: 700;
             break-after: avoid; }
.wsheet .w { margin-bottom: ${wpx(4.4)}; line-height: 1.29; font-size: ${wpx(8.9)};
             break-inside: avoid; }
.wsheet .wsign { display: block; font-size: ${wpx(7.6)}; font-style: italic; color: ${DIM};
                 margin-top: .6px; }
.wsheet .wgroup { margin: 6px 0 2px; }
.wsheet .w b { color: ${OX}; }
/* The runner promises that a fleuron means a burden. It sits against the name:
   as a ::after on the entry it landed below the sign-off and read as a stray
   bullet. */
.wsheet .w .bm { font-style: normal; color: ${GOLD}; margin: 0 0 0 1px; }
`;

/*
 * The scoring leaf.
 *
 * Side 1 is one column, not three: the grid is 12 pledges against 12 results
 * and wants the whole width of the side. Side 2 is the rule the grid came
 * from, set in two columns — the leaf is meant to lie open on the table all
 * night, so the side a player turns to mid-argument is set larger than the
 * rules leaf rather than denser.
 *
 * The grid's own sizes are worked back from the side: 13 columns across
 * 7.82in of usable width, 13 rows down 4.34in. Nothing here is a guess that
 * fit.js cannot catch.
 */
// Two scales, because the two sides carry different things. Side 1 is a grid
// of fixed pixels with a note under it, so its scale only moves the note and
// the sheet is 97% full either way. Side 2 is all prose and tables, and at the
// rules leaf's own size it filled three quarters of the box and read as
// unfinished. It fails at 1.36.
const S1SCALE = 1.22;
const S2SCALE = 1.32;
const s1px = (n) => `${(n * S1SCALE).toFixed(2)}px`;
const s2px = (n) => `${(n * S2SCALE).toFixed(2)}px`;

const SCSS = CSS + `
.ssheet.s1 .cols { column-count: 1; height: 4.34in; }
.ssheet.s2 .cols { column-count: 2; column-fill: balance; }
.ssheet.s1 .cols p { font-size: ${s1px(8.3)}; }
.ssheet.s1 .cols p.note { font-size: ${s1px(7.8)}; }
.ssheet.s2 .cols p { font-size: ${s2px(8.3)}; }
.ssheet.s2 .cols p.note { font-size: ${s2px(7.8)}; }
.ssheet.s2 h2 { font-size: ${s2px(9.8)}; }
.ssheet.s2 h3 { font-size: ${s2px(8.8)}; }
.ssheet.s2 table { font-size: ${s2px(8.1)}; }
.ssheet.s2 li { font-size: ${s2px(8.3)}; }
.ssheet.s2 .ex { font-size: ${s2px(8.1)}; }
.ssheet.s2 .dbox ul { font-size: ${s2px(7.9)}; }

/* The grid. Fixed layout so all twelve result columns are the same width
   whatever is in them -- a 12 column that sized itself to "+23" and a 0
   column that sized itself to "+1" would put the diagonal on a curve. */
.grid { table-layout: fixed; width: 100%; margin: 2px 0 4px; font-variant-numeric: tabular-nums; }
.grid th, .grid td { padding: 0; text-align: center; height: 24px; line-height: 1;
                     border: 0.5px solid #e9dcc4; font-size: 9.6px; }
.grid th { font-family: 'Lora', Georgia, serif; font-size: 9px; letter-spacing: 0;
           text-transform: none; color: ${GOLD}; text-align: center;
           border-bottom: 0.5px solid #e9dcc4; background: #f4ecd9; font-weight: 700; }
.grid th.axis { width: 58px; }
/* The corner says which axis is which, so neither margin has to carry a label
   into the body of the grid. */
.grid th.corner { background: ${OX}; color: #f7efdd; padding: 2px 4px; }
.grid th.corner span { display: block; font-family: 'Carlito', system-ui, sans-serif;
                       font-size: 6.2px; letter-spacing: .08em; text-transform: uppercase;
                       line-height: 1.5; font-weight: 400; white-space: nowrap; }
.grid th.corner .cw { text-align: right; }
.grid th.corner .cb { text-align: left; }
.grid td { color: ${DIM}; background: #fdfaf1; }
/* The diagonal is the only outcome worth having, so it is the only thing on
   the grid that is allowed to be dark. */
.grid td.kept { background: ${OX}; color: #fdf6e6; font-weight: 700; font-size: 10.4px; }
.grid td.pos { color: ${INK}; background: #f6f0e0; }
.grid td.neg { color: #9a8a86; }
/* 0/0 is the one cell with two answers, and which one depends on what was sent
   rather than on anything the grid's axes can show. It is split in two and
   both halves are named in the cell itself: a footnote is the one place a
   table will not look while it is arguing. */
.grid td.split { padding: 0; background: #f4ecd9; vertical-align: middle; }
.grid td.split span { display: block; height: 11.5px; line-height: 11.5px; white-space: nowrap; }
.grid td.split .fe { border-bottom: 0.5px solid #ddc9a6; }
.grid td.split b { font-size: 8.6px; color: ${OX}; font-weight: 700; margin-right: 2px; }
.grid td.split i { font-family: 'Carlito', system-ui, sans-serif; font-style: normal;
                   font-size: 4.9px; letter-spacing: .04em; text-transform: uppercase;
                   color: ${GOLD}; }

/* The key under the grid, naming the three kinds of cell by showing them. */
.key { display: flex; gap: 12px; align-items: center; font-family: 'Carlito', system-ui, sans-serif;
       font-size: 6.6px; letter-spacing: .09em; text-transform: uppercase; color: ${GOLD};
       margin: 0 0 5px; }
.key i { display: inline-block; width: 11px; height: 8px; border: 0.5px solid #e9dcc4;
         margin-right: 3px; vertical-align: -1px; }
.key .k1 { background: ${OX}; }
.key .k2 { background: #f6f0e0; }
.key .k3 { background: #fdfaf1; }
.key .k4 { background: #f4ecd9; }
`;

const page = (title, css, body) => `<!doctype html><html><head><meta charset="utf-8">
<title>${title}</title><style>${css}</style></head><body>${body}</body></html>`;

const out = path.join(__dirname, 'out');
fs.mkdirSync(out, { recursive: true });

const SHEETS = [
  ['rulesheet.html', "The Fool's Court — rules", CSS, leaf(CONTENT.rules)],
  ['whispersheet.html', "The Fool's Court — the Whispers", WCSS,
    leaf(CONTENT.whispers, 'wsheet')],
  ['scoresheet.html', "The Fool's Court — favour at a glance", SCSS,
    leaf(CONTENT.scoring, 'ssheet')]
];

for (const [file, title, css, body] of SHEETS) {
  fs.writeFileSync(path.join(out, file), page(title, css, body));
  console.log('wrote out/' + file);
}
