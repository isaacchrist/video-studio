// Bundle once, render stills at the given seconds, tile them into one sheet to read.
// Usage: node scripts/stills.mjs <entry.ts> <CompositionId> <out-dir> <sec> [sec...]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'child_process';
import fs from 'fs';
import path from 'path';
const [entry, id, out, ...secs] = process.argv.slice(2);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve(entry), publicDir: path.join(root, 'public')});
const composition = await selectComposition({serveUrl, id});
const files = [];
for (const s of secs) {
  const file = path.join(out, `s${String(Math.round(Number(s) * 100)).padStart(5, '0')}.jpeg`);
  await renderStill({composition, serveUrl, frame: Math.round(Number(s) * 30), output: file, imageFormat: 'jpeg', scale: 0.4, timeoutInMilliseconds: 120000, offthreadVideoCacheSizeInBytes: 256 * 1024 * 1024, offthreadVideoThreads: 2});
  files.push(file);
}
const cols = Math.min(files.length, 9);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((x) => ['-i', x]), '-filter_complex', `${files.map((_, i) => `[${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols)}*w0_${Math.floor(i / cols)}*h0`).join('|').replace(/(\d+)\*w0/g, (m, n) => n === '0' ? '0' : Array(Number(n)).fill('w0').join('+')).replace(/_(\d+)\*h0/g, (m, n) => '_' + (n === '0' ? '0' : Array(Number(n)).fill('h0').join('+')))}:fill=gray`, path.join(out, 'sheet.jpg')]);
fs.rmSync(serveUrl, {recursive: true, force: true}); // bundles land in RAM-backed /tmp
console.log('->', path.join(out, 'sheet.jpg'));
