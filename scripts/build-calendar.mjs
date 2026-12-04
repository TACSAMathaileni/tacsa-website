// Builds calendar/events.json from the yearly calendar files in calendar/.
//
//   node scripts/build-calendar.mjs             -> local: writes calendar/events.json
//   node scripts/build-calendar.mjs --out _site -> CI: writes _site/calendar/events.json
//
// Each year is one text file named after the year, e.g. calendar/2027.txt.
// Format (see calendar/README.md):
//
//   JANUARY
//   7 | Ministers' Council | district
//   19 - 25 | Prayer & Fasting | local
//   30 - 1 Feb | Passover Revival | local
//
// Lines starting with # are notes and are ignored. A line that can't be read is
// skipped with a warning (shown in the GitHub Actions log) instead of stopping
// the whole website from updating.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'calendar');

const outArg = process.argv.indexOf('--out');
const SITE = outArg > -1 ? path.resolve(ROOT, process.argv[outArg + 1]) : ROOT;
const inCI = !!process.env.GITHUB_ACTIONS;

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const monthIndex = word => {
  const w = word.trim().toLowerCase().replace(/[^a-z]/g, '');
  if (w.length < 3) return -1;
  return MONTHS.findIndex(m => m.startsWith(w) && (w.length >= 3));
};

let warnings = 0;
function warn(file, lineNo, msg) {
  warnings++;
  if (inCI) console.log(`::warning file=calendar/${file},line=${lineNo}::${msg}`);
  else console.warn(`  calendar/${file} line ${lineNo}: ${msg}`);
}

function typeOf(word) {
  const w = (word || '').trim().toLowerCase();
  if (!w || w.startsWith('local')) return 'local';
  if (/district|national|wide/.test(w)) return 'wide';
  return null;
}

// "7", "19-25", "19 – 25", "30 - 1 Apr", "30-1 April"
function parseDate(text) {
  const m = text.trim().match(/^(\d{1,2})(?:\s*[-–—]\s*(\d{1,2})(?:\s*([A-Za-z]+))?)?$/);
  if (!m) return null;
  const day = +m[1];
  const ev = { day };
  if (m[2]) {
    const endDay = +m[2];
    if (m[3]) {
      const mi = monthIndex(m[3]);
      if (mi < 0) return null;
      ev.endDay = endDay;
      ev.endLabelSuffix = ' ' + SHORT[mi];
    } else if (endDay !== day) {
      if (endDay < day) return null; // "30 - 1" needs the month: "30 - 1 Apr"
      ev.endDay = endDay;
    }
  }
  return ev;
}

const daysIn = (year, month) => new Date(year, month + 1, 0).getDate();

const out = { generated: new Date().toISOString(), years: {} };
const files = fs.existsSync(SRC)
  ? fs.readdirSync(SRC).filter(f => /^\d{4}\.txt$/i.test(f)).sort()
  : [];

for (const file of files) {
  const year = parseInt(file, 10);
  const months = Array.from({ length: 12 }, () => []);
  let month = -1;
  let count = 0;

  fs.readFileSync(path.join(SRC, file), 'utf8').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/^﻿/, '').trim();
    const n = i + 1;
    if (!line || line.startsWith('#')) return;

    if (!line.includes('|')) {
      const mi = monthIndex(line);
      if (mi > -1 && /^[A-Za-z\s:]+$/.test(line)) { month = mi; return; }
      warn(file, n, `"${line}" is not a month name or an event. Events need | between the date and the name.`);
      return;
    }
    if (month < 0) { warn(file, n, 'Event is above the first month name. Put the month name (e.g. JANUARY) on a line above it.'); return; }

    const [dateText, label, typeText] = line.split('|').map(s => s.trim());
    const ev = parseDate(dateText);
    if (!ev) { warn(file, n, `Can't read the date "${dateText}". Use 7, or 19 - 25, or 30 - 1 Apr.`); return; }
    if (ev.day < 1 || ev.day > daysIn(year, month)) { warn(file, n, `${MONTHS[month][0].toUpperCase() + MONTHS[month].slice(1)} ${year} has no day ${ev.day}.`); return; }
    if (!label) { warn(file, n, 'The event has no name.'); return; }
    const type = typeOf(typeText);
    if (!type) { warn(file, n, `"${typeText}" should be local, district or national. Shown as local.`); }

    months[month].push({ ...ev, label, type: type || 'local' });
    count++;
  });

  out.years[year] = months;
  console.log(`${year}: ${count} event${count === 1 ? '' : 's'}`);
}

if (!files.length) console.log('No calendar files found (calendar/2027.txt etc.).');

fs.mkdirSync(path.join(SITE, 'calendar'), { recursive: true });
fs.writeFileSync(path.join(SITE, 'calendar', 'events.json'), JSON.stringify(out, null, 2));
if (warnings) console.log(`\n${warnings} line(s) skipped or adjusted, see above.`);
