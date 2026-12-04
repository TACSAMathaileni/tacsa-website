// Builds gallery/manifest.json from the photo folders in gallery/.
//
//   node scripts/build-gallery.mjs            -> local: writes gallery/manifest.json
//   node scripts/build-gallery.mjs --out _site -> CI: copies the public site into _site
//                                                and writes the manifest there
//
// If the `sharp` package is installed (it is in the GitHub Action), smaller
// WebP copies are made for the grid (thumb) and the full-screen viewer (large),
// so visitors never download multi-megabyte camera originals.

import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Album order on the page. `folder` is the folder name inside gallery/.
const ALBUMS = [
  { folder: 'sunday-services',    title: 'Sunday Services' },
  { folder: 'childrens-ministry', title: "Children's Ministry" },
  { folder: 'youth-ministry',     title: 'Youth Ministry' },
  { folder: 'weekly-events',      title: 'Weekly Events' },
  { folder: 'events',             title: 'Events' },
];

// Files and folders that make up the public website. Everything else in the
// repository (contracts, brand assets, screenshots) is never published.
const PUBLIC_ITEMS = ['index.html', 'images'];

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);
const THUMB_WIDTH = 900;
const LARGE_WIDTH = 2000;

const outArg = process.argv.indexOf('--out');
const OUT = outArg > -1 ? path.resolve(ROOT, process.argv[outArg + 1]) : null;
const SITE = OUT || ROOT;

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { /* optional */ }

const urlPath = (...segments) => segments.map(encodeURIComponent).join('/');
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

if (OUT) {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const item of PUBLIC_ITEMS) {
    const from = path.join(ROOT, item);
    if (fs.existsSync(from)) fs.cpSync(from, path.join(OUT, item), { recursive: true });
  }
}

const manifest = { generated: new Date().toISOString(), albums: [] };
const skipped = [];

for (const album of ALBUMS) {
  const dir = path.join(ROOT, 'gallery', album.folder);
  const files = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter(f => !f.startsWith('.') && fs.statSync(path.join(dir, f)).isFile())
    : [];

  // Newest first: phone and WhatsApp file names start with the date.
  const photos = files
    .filter(f => {
      const ok = IMAGE_EXT.has(path.extname(f).toLowerCase());
      if (!ok && !/^readme\.md$/i.test(f)) skipped.push(`${album.folder}/${f}`);
      return ok;
    })
    .sort((a, b) => collator.compare(b, a));

  const entries = [];
  for (const file of photos) {
    const src = urlPath('gallery', album.folder, file);
    const entry = { src, thumb: src, large: src };

    if (OUT) {
      fs.mkdirSync(path.join(OUT, 'gallery', album.folder), { recursive: true });
      fs.copyFileSync(path.join(dir, file), path.join(OUT, 'gallery', album.folder, file));
    }

    if (sharp) {
      try {
        const input = path.join(dir, file);
        const meta = await sharp(input).rotate().metadata();
        const rotated = (meta.orientation || 1) >= 5;
        const w = rotated ? meta.height : meta.width;
        const h = rotated ? meta.width : meta.height;
        const thumbDir = path.join(SITE, 'gallery', '_thumbs', album.folder);
        const largeDir = path.join(SITE, 'gallery', '_large', album.folder);
        fs.mkdirSync(thumbDir, { recursive: true });
        fs.mkdirSync(largeDir, { recursive: true });
        await sharp(input).rotate().resize({ width: THUMB_WIDTH, withoutEnlargement: true })
          .webp({ quality: 74 }).toFile(path.join(thumbDir, file + '.webp'));
        await sharp(input).rotate().resize({ width: LARGE_WIDTH, withoutEnlargement: true })
          .webp({ quality: 82 }).toFile(path.join(largeDir, file + '.webp'));
        entry.thumb = urlPath('gallery', '_thumbs', album.folder, file + '.webp');
        entry.large = urlPath('gallery', '_large', album.folder, file + '.webp');
        entry.w = w;
        entry.h = h;
      } catch (err) {
        console.warn(`Could not resize ${album.folder}/${file}: ${err.message}. Using the original.`);
      }
    }
    entries.push(entry);
  }

  manifest.albums.push({ id: album.folder, title: album.title, photos: entries });
  console.log(`${album.title}: ${entries.length} photo${entries.length === 1 ? '' : 's'}`);
}

fs.mkdirSync(path.join(SITE, 'gallery'), { recursive: true });
fs.writeFileSync(path.join(SITE, 'gallery', 'manifest.json'), JSON.stringify(manifest, null, 2));

if (skipped.length) {
  console.warn(`\nSkipped ${skipped.length} file(s) that are not JPG, PNG, WebP, GIF or AVIF:`);
  skipped.forEach(f => console.warn('  ' + f));
}
if (!sharp) console.log('\n(sharp not installed: using original photos, no resized copies.)');

// Also build the events calendar (calendar/<year>.txt -> calendar/events.json),
// so the existing "Publish website" action publishes it without any changes.
const calendarScript = path.join(ROOT, 'scripts', 'build-calendar.mjs');
if (fs.existsSync(calendarScript)) {
  console.log('\nEvents calendar:');
  await import(pathToFileURL(calendarScript).href);
}
