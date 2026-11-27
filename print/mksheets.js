/*
 * mksheets.js — the built sheets as PDFs, with a PNG proof of every side.
 *
 *   out/fools-court-rules.pdf      sections 1-8
 *   out/fools-court-whispers.pdf   section 9 and the Whispers in full
 *   out/fools-court-scoring.pdf    favour for every pledge against every result
 *   out/proof/<leaf>-side<n>.png   one image a side, for looking at
 *
 * Printed by the same Chrome that fit.js measures with, so a sheet that fits
 * in the report is the sheet that comes out of the printer. Run rulesheet.js
 * first; this file renders what is already in out/ and reads no sources.
 *
 * The proofs exist because a PDF of a sheet that is 97% full looks exactly
 * like a PDF of a sheet that is 103% full until someone opens it. They are
 * rendered at 2x and left at that size: a proof is for noticing a line that
 * went missing, not for the printer.
 *
 * Nothing is copied into "printing files" from here. That directory is an
 * edition that went to a printer, and which edition is current is a decision
 * rather than a build step.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromePath } = require('./chrome');

const OUT = path.join(__dirname, 'out');
const PROOF = path.join(OUT, 'proof');

// 8.5in x 5.5in at 96dpi, which is the page the sheets are set on.
const PAGE_W = 816, PAGE_H = 528;

const SHEETS = [
  ['rulesheet.html', 'fools-court-rules.pdf'],
  ['whispersheet.html', 'fools-court-whispers.pdf'],
  ['scoresheet.html', 'fools-court-scoring.pdf']
];

const url = (file) => 'file:///' + path.resolve(file).replace(/\\/g, '/');

function chrome(args) {
  execFileSync(chromePath(), [
    '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--virtual-time-budget=6000'
  ].concat(args), { stdio: ['ignore', 'ignore', 'ignore'] });
}

/** One PDF of a whole leaf: every side, in order, at the page's own size. */
function pdf(source, out) {
  chrome(['--no-pdf-header-footer', '--print-to-pdf=' + path.resolve(out), url(source)]);
  if (!fs.existsSync(out)) throw new Error('Chrome wrote no PDF for ' + source);
  return fs.statSync(out).size;
}

/**
 * A PNG of each side on its own. Chrome screenshots the viewport, so each
 * side is cut out into a page of its own first rather than trying to scroll
 * one window down a leaf.
 */
function proofs(source, stem) {
  const html = fs.readFileSync(path.join(OUT, source), 'utf8');
  const head = html.slice(0, html.indexOf('<body>') + 6);
  const sides = html.split(/(?=<div class="side )/).slice(1);
  const made = [];
  sides.forEach((side, i) => {
    const one = path.join(PROOF, stem + '-side' + (i + 1) + '.html');
    const png = path.join(PROOF, stem + '-side' + (i + 1) + '.png');
    fs.writeFileSync(one, head + side.replace(/<\/body><\/html>\s*$/, '') + '</body></html>');
    chrome([
      '--window-size=' + PAGE_W + ',' + PAGE_H,
      '--force-device-scale-factor=2',
      '--screenshot=' + path.resolve(png), url(one)
    ]);
    fs.rmSync(one, { force: true });
    if (fs.existsSync(png)) made.push(path.basename(png));
  });
  return made;
}

for (const [source, out] of SHEETS) {
  if (!fs.existsSync(path.join(OUT, source))) {
    console.error('out/' + source + ' is not built. Run rulesheet.js first.');
    process.exit(1);
  }
}

fs.mkdirSync(PROOF, { recursive: true });
for (const [source, out] of SHEETS) {
  const stem = out.replace(/^fools-court-|\.pdf$/g, '');
  const size = pdf(path.join(OUT, source), path.join(OUT, out));
  const made = proofs(source, stem);
  console.log('out/' + out + '  ' + Math.round(size / 1024) + 'kB' +
    '  (' + made.length + ' proof' + (made.length === 1 ? '' : 's') + ')');
}
