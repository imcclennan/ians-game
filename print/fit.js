/*
 * fit.js — does every side of every leaf actually fit?
 *
 * Two ways to overflow, and the sheets use both kinds of column. With
 * `column-fill: auto` content spills sideways into a further column that the
 * side then clips, so the symptom is horizontal. With `column-fill: balance`
 * it spills downward past the bottom of the box, and the symptom is vertical.
 * A check that only measures one of them passes a broken sheet, which is how
 * a paragraph went missing off the bottom of side 1 once already.
 *
 * Also checks that nothing runs under the runner along the foot, and that each
 * kind's rank ladder still holds one line.
 *
 * Measured in headless Chrome rather than a driver, because the only thing
 * needed here is one page of layout numbers: the page is copied to a temp file
 * with a measuring script appended, Chrome is asked to dump the DOM, and the
 * numbers are read back out of it. No browser automation to install, and the
 * same Chrome that prints the PDFs does the measuring, so the two cannot
 * disagree about the layout.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromePath } = require('./chrome');

const OUT = path.join(__dirname, 'out');
const SHEETS = ['rulesheet.html', 'whispersheet.html', 'scoresheet.html'];

// Every block that carries text. `.w` is listed on its own rather than as
// `.wl > div`: the Whisper entries moved out of that wrapper, the selector was
// not updated with them, and the check went blind to the one kind of element
// that was actually overflowing.
const SEL = 'h2, h3, p, table, ol, ul, li, .toc, .kit, .dbox, .ex, .ex > div, .w, .wgroup, .key';

/*
 * Runs inside the page. Everything it learns goes into one JSON string in the
 * title, because --dump-dom is the whole channel back.
 */
function measure(sel) {
  const sides = [...document.querySelectorAll('.side')].map((side, i) => {
    const cols = side.querySelector('.cols');
    const box = cols.getBoundingClientRect();
    const runner = side.querySelector('.runner');
    const runnerTop = runner ? runner.getBoundingClientRect().top : Infinity;
    const count = Number(getComputedStyle(cols).columnCount) || 1;
    let right = 0, bottom = 0, under = 0, last = '';
    for (const el of cols.querySelectorAll(sel)) {
      const b = el.getBoundingClientRect();
      if (b.width === 0 && b.height === 0) continue;
      if (b.right - box.left > right) right = b.right - box.left;
      if (b.bottom - box.top > bottom) {
        bottom = b.bottom - box.top;
        last = el.textContent.trim().slice(0, 46).replace(/\s+/g, ' ');
      }
      if (b.bottom > runnerTop) under++;
    }
    // With column-fill:auto every full column reaches the bottom, so the
    // overall height saturates at 100% and says nothing about slack. What
    // slack there is lives in the last column, so measure each separately.
    const colW = box.width / count;
    const deepest = new Array(count).fill(0);
    for (const el of cols.querySelectorAll(sel)) {
      const b = el.getBoundingClientRect();
      if (b.width === 0 && b.height === 0) continue;
      const col = Math.min(count - 1, Math.max(0, Math.floor((b.left - box.left + 2) / colW)));
      deepest[col] = Math.max(deepest[col], b.bottom - box.top);
    }
    return {
      side: i + 1,
      wide: Math.round(box.width), needWide: Math.round(right),
      tall: Math.round(box.height), needTall: Math.round(bottom),
      cols: deepest.map(Math.round), under: under, last: last
    };
  });

  // The four rank lists must each hold one line. The Merchants run all fifteen
  // ranks and are within a couple of pixels of their column, so this is the
  // first thing an edit to the deck or the type size will break.
  const ranks = [...document.querySelectorAll('.kind')].map((k) => {
    const span = k.querySelector('.kh .kranks');
    const row = k.querySelector('.kh');
    const name = row && row.querySelector('.kname');
    if (!span || !name) return null;
    const cs = getComputedStyle(span);
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
    // Headroom is the row, less the name and the flex gap, less what the ranks
    // actually need on one line. The name is measured from its own element:
    // .kh fills the column, so hiding the span tells you nothing.
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    return {
      kind: name.textContent.trim(),
      lines: Math.round(span.getBoundingClientRect().height / lh),
      spare: Math.round(row.clientWidth - name.scrollWidth - gap - span.scrollWidth)
    };
  }).filter(Boolean);

  return { sides: sides, ranks: ranks };
}

/** Load a built sheet in Chrome and read its layout back. */
function layoutOf(file) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fit-'));
  try {
    const probe = path.join(tmp, 'probe.html');
    fs.writeFileSync(probe,
      fs.readFileSync(path.join(OUT, file), 'utf8') +
      '<script>document.title = "FIT" + JSON.stringify((' + measure.toString() +
      ')(' + JSON.stringify(SEL) + '));</script>');
    const dom = execFileSync(chromePath(), [
      '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--window-size=816,528', '--virtual-time-budget=4000',
      '--dump-dom', 'file:///' + probe.replace(/\\/g, '/')
    ], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
    const m = /<title>FIT(.*?)<\/title>/s.exec(dom);
    if (!m) throw new Error('the page never reported its layout — is it valid HTML?');
    return JSON.parse(m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

let bad = 0;
for (const file of SHEETS) {
  const { sides, ranks } = layoutOf(file);
  console.log(file);
  for (const r of ranks) {
    const ok = r.lines === 1;
    if (!ok) bad++;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${r.kind} ranks: ${r.lines} line(s), ` +
      `${r.spare}px spare`);
  }
  for (const s of sides) {
    const overW = s.needWide - s.wide, overH = s.needTall - s.tall;
    const problems = [];
    if (overW > 2) problems.push(`spills ${overW}px past the last column`);
    if (overH > 2) problems.push(`runs ${overH}px below the box (last: "${s.last}")`);
    if (s.under > 0) problems.push(`${s.under} block(s) under the runner`);
    if (problems.length) bad++;
    // Balanced columns can fit and still look wrong: a leaf that uses half its
    // box reads as unfinished, so the fill is reported alongside.
    const used = s.cols.reduce((a, b) => a + b, 0);
    const fill = Math.round(100 * used / (s.cols.length * s.tall));
    const sparse = fill < 85 && overH <= 2 && overW <= 2;
    console.log(`  ${problems.length ? 'FAIL' : 'ok  '}  side ${s.side}: ` +
      `columns ${s.cols.join(' / ')} of ${s.tall}px  (${fill}% full)` +
      `${sparse ? '  — sparse' : ''}` +
      (problems.length ? '\n          ' + problems.join('\n          ') : ''));
  }
}
console.log(bad ? `\n${bad} check(s) failed` : '\nevery side fits');
process.exit(bad ? 1 : 0);
