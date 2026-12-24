#!/usr/bin/env node
// What a change to an existing page lost or altered. No dependencies. Always exits 0.
// Usage: node inventory.mjs <before.html> <after.html>
//   Compare two pages written by shot.mjs --dump at the same width and state (the source, when no script builds the page).
// Lists headings, links, buttons, fields, ids and test hooks, images, and every figure, price, time and date.
// Each line is restored, or named in the report with its reason.

import { readFileSync } from 'node:fs';

const [before, after] = process.argv.slice(2);
if (!before || !after) { console.log('Usage: node inventory.mjs <before.html> <after.html>'); process.exit(0); }

function read(file) {
  const src = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, '');
  const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  const attr = (tag, n) => { const m = tag.match(new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? m[1] ?? m[2] ?? m[3] : ''; };
  const pairs = (re, fn) => [...src.matchAll(re)].map(fn).filter(Boolean);
  const body = text(src);
  return {
    headings: pairs(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (m) => text(m[2])),
    links: pairs(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (m) => { const t = m[0].match(/^<a\b[^>]*>/i)[0]; return `${text(m[1]) || attr(t, 'aria-label')} -> ${attr(t, 'href')}`; }),
    buttons: pairs(/<button\b[^>]*>([\s\S]*?)<\/button>/gi, (m) => text(m[1]) || attr(m[0].match(/^<button\b[^>]*>/i)[0], 'aria-label')),
    fields: pairs(/<(?:input|select|textarea)\b[^>]*>/gi, (m) => attr(m[0], 'name') || attr(m[0], 'id') || attr(m[0], 'aria-label') || attr(m[0], 'placeholder')),
    'ids and test hooks': pairs(/<[a-z][^>]*>/gi, (m) => [attr(m[0], 'id') && `#${attr(m[0], 'id')}`, attr(m[0], 'data-testid') && `testid ${attr(m[0], 'data-testid')}`].filter(Boolean).join(' ')),
    images: pairs(/<img\b[^>]*>/gi, (m) => (attr(m[0], 'src').startsWith('data:') ? attr(m[0], 'alt') : attr(m[0], 'src'))),
    figures: body.match(/[$€£¥]?\s?\d[\d,.:/–-]*\d(?:\s?(?:%|元|月|日|天|小时|分钟|[a-z]{1,8}\b))?|[$€£¥]\s?\d|\d\s?(?:%|元|天|个|项)/gi)?.map((t) => t.trim()) || [],
  };
}

const count = (list) => list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
const a = read(before), b = read(after);
let any = false;
for (const kind of Object.keys(a)) {
  const x = count(a[kind]), y = count(b[kind]);
  const gone = [...x].filter(([k]) => !y.has(k)).map(([k]) => k), fresh = [...y].filter(([k]) => !x.has(k)).map(([k]) => k);
  if (!gone.length && !fresh.length) continue;
  any = true;
  console.log(`\n${kind}`);
  for (const k of gone) console.log(`  gone  ${k}`);
  for (const k of fresh) console.log(`  new   ${k}`);
}
console.log(any ? '\nRestore each "gone" line or give its reason in the report; every "new" fact needs a source.' : 'Nothing lost, nothing new.');
