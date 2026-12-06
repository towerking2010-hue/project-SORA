import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const out = resolve(root, 'www');
const files = ['index.html', 'app.js', 'chat.js', 'library.js', 'actions.js', 'style.css', 'chat.css', 'library.css', 'actions.css', 'manifest.json', 'sw.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'sora-icon.webp'];
const dirs = ['data', 'assets'];
for (const path of [...files, ...dirs]) {
  try { await stat(resolve(root, path)); }
  catch { throw new Error('Required SORA web asset is missing: ' + path); }
}
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const file of files) await cp(resolve(root, file), resolve(out, file));
for (const dir of dirs) await cp(resolve(root, dir), resolve(out, dir), { recursive: true });
// Use the exact in-app normal portrait as the PWA/header launcher artwork.
// The source bytes are WebP despite the legacy .png filename.
await cp(resolve(root, 'assets/sora/sora-normal.png'), resolve(out, 'sora-icon.webp'));
console.log('SORA web build ready in ./www');
