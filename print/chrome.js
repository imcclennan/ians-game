/*
 * chrome.js — find a Chrome to render with.
 *
 * The sheets are measured by fit.js and printed by mksheets.js, and both want
 * the same engine: a PDF that came out of one Chrome and a fit report that
 * came out of another is a report about the wrong document. So both ask here,
 * and both get the same answer.
 *
 * Set CHROME to point at a particular binary. Otherwise the usual places are
 * tried in turn, Chrome before Edge because Edge is the fallback rather than
 * the intent, and both are Chromium either way.
 */
const fs = require('fs');

const CANDIDATES = [
  process.env.CHROME,
  // Windows
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  process.env.LOCALAPPDATA && process.env.LOCALAPPDATA.replace(/\\/g, '/') +
    '/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  // macOS
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  // Linux
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean);

let found = null;

/** The Chrome both fit.js and mksheets.js render with. */
function chromePath() {
  if (found) return found;
  for (const candidate of CANDIDATES) {
    if (fs.existsSync(candidate)) { found = candidate; return found; }
  }
  throw new Error('no Chrome found. Set CHROME to the browser to render with; ' +
    'tried:\n  ' + CANDIDATES.join('\n  '));
}

module.exports = { chromePath };
