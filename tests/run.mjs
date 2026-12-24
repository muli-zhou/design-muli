#!/usr/bin/env node
// Checks the lints against a page with every fault and a page with none. Usage: node tests/run.mjs
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const run = async (script, file, ...args) => (await promisify(execFile)('node', [join(here, '../scripts', script), join(here, file), ...args])).stdout;
const titles = [...readFileSync(join(here, '../scripts/lint-render.mjs'), 'utf8').matchAll(/^ {2}\w+: \['(.+?)', '/gm)].map((m) => m[1]);
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

const [seeded, clean, dark, tells] = await Promise.all([
  run('lint-render.mjs', 'seeded.html', '--widths', '375'),
  run('lint-render.mjs', 'clean.html'),
  run('lint-render.mjs', 'clean.html', '--dark'),
  run('lint-design.mjs', 'tells.css'),
]);
for (const t of titles) check(seeded.includes(t), `seeded page: ${t}`);
for (const [name, out] of [['light', clean], ['dark', dark]]) {
  const ok = out.includes('No findings.') && !out.includes('NOT CHECKED');
  check(ok, `clean page, ${name}: no findings`);
  if (!ok) console.log(out);
}
for (const t of ['part of a heading', 'monospace on labels', ':hover outside']) check(tells.includes(t), `tells.css: ${t}`);
process.exitCode = bad ? 1 : 0;
