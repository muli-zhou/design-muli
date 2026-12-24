#!/usr/bin/env node
// Advisory copy check for interface text. No dependencies. Always exits 0.
// Scans the visible text of an HTML file (or a plain text file) for:
//   - copy smells: how-to-use phrases, marketing words, chatty filler, exclamation marks
//   - rows that are really paragraphs (list and tappable rows outside a dialog or article)
//   - strings the project has banned: the "Banned strings" section of DESIGN-NOTES.md (beside the file, in the
//     current folder, or given with --notes), searched in the whole source, scripts and image paths included
//   - the same short fact (time, date, count, amount, duration) repeated 3 or more times
// Usage: node lint-copy.mjs <file ...> [--min 3] [--notes DESIGN-NOTES.md]
// Each file is scanned as a whole; a repeated fact may sit on different screens, so judge each hit.
// When scripts build the page, the source holds little text: lint the .html files written by shot.mjs --dump.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';

// Edit this list when a new smell recurs. Each entry: kind, a regular expression, and a short note.
const PATTERNS = [
  // How to use the interface
  ['how-to', /\b(click|tap|press|swipe|scroll|drag|hover)\b[^.]{0,40}\b(to|here|below|above|on)\b/i, 'explains how to use the UI; let form and position say it'],
  ['how-to', /\bclick here\b|\btap here\b|\bsee below\b|\bas shown\b/i, 'explains how to use the UI'],
  ['how-to', /\byou can\b|\bfeel free\b|\bsimply\b|\bjust (tap|click|select)\b/i, 'instructional filler'],
  ['how-to', /\b(will|are) (automatically )?(sync|synced|saved|updated)\b/i, 'narrates behaviour the reader does not need'],
  ['how-to', /(点击|点一下|点按|轻点|轻触|长按|左滑|右滑|上滑|下拉|滑动)[^。]{0,12}(查看|打开|进入|切换|展开|即可|可以|在)/, '解释界面用法'],
  ['how-to', /(你|您)可以|即可查看|在这里|此处|如下所示|以下是/, '解释界面用法或叙述可见内容'],
  ['how-to', /会(自动)?同步|已为(你|您)/, '叙述读者不需要知道的行为'],
  // Marketing voice
  ['marketing', /\b(seamless(ly)?|effortless(ly)?|powerful|robust|cutting[- ]edge|state[- ]of[- ]the[- ]art|revolutionary|game[- ]chang\w*|world[- ]class|next[- ]level|supercharge\w*|unlock|elevate|delightful|amazing|awesome|comprehensive|ultimate|magic(al)?)\b/i, 'marketing voice'],
  ['marketing', /一键|极致|全新|赋能|无缝|强大的|轻松|畅享|尽享|开启.{0,6}之旅|为(你|您)打造|沉浸式|颠覆|革命性|超值|爆款/, '营销腔'],
  // Chatty filler
  ['filler', /\b(heads[- ]up|pro tip|don't forget|remember to|note that|please note)\b/i, 'chatty filler; state the warning itself'],
  ['filler', /温馨提示|小贴士|友情提示|别忘了|记得|请注意/, '口语化提示；直接写要注意的事'],
  // Raw errors and leaked values
  ['raw-error', /\b(undefined|NaN|\[object Object\]|Error:? \d{3}|HTTP \d{3}|status code|\w+(Error|Exception)\b(?=[:\s]|$)|ECONN\w+)/, 'raw or empty error; say what did not load, what is safe, and offer Retry'],
  ['raw-error', /\b(request failed|something went wrong|an error (has )?occurred)\b/i, 'empty error; say what did not load, what is safe, and offer Retry'],
  ['raw-error', /系统异常|未知错误|请求失败|服务器错误|错误码|出错了/, '原始或空洞的报错；写清什么没加载出来、数据是否安全，并给出重试'],
  // Strings of facts, changes with no base
  ['dot-run', /[^·]·[^·]+·[^·]/, 'three or more parts joined by dots; use lines or columns'],
  // Exclamation
  ['exclamation', /[!！]/, 'exclamation mark'],
];

// Facts worth counting. Each match is normalised (spaces collapsed) before counting.
const FACT = new RegExp([
  String.raw`\b\d{1,2}:\d{2}\b`,                                              // 14:30
  String.raw`\b\d{1,2}\/\d{1,2}\b`,                                           // 12/8
  String.raw`\d{1,2}月\d{1,2}日`,                                             // 12月8日
  String.raw`[$€£¥]\s?\d[\d,]*(\.\d+)?`,                                      // $120
  String.raw`\b\d+(\.\d+)?\s?(days?|nights?|weeks?|hours?|hrs?|h|mins?|minutes?|km|mi|kg|items?|%)\b`,
  String.raw`\d+(\.\d+)?\s?(天|晚|周|小时|分钟|公里|千米|元|项|个|人|%)`,
].join('|'), 'gi');

// ---------- Visible text, one block per element that starts its own line ----------
const INLINE = new Set('a abbr b bdi br button cite code data dfn em font i img input kbd label mark q s samp small span strong sub sup time u var wbr'.split(' '));
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const isListRow = (el) => el.tag === 'li' || el.tag === 'tr' || /^(listitem|row|option)$/.test(el.role);
const isTapRow = (el) => el.tag === 'button' || el.tag === 'a' || el.tag === 'summary' || el.role === 'button';
const isDetail = (el) => el.tag === 'dialog' || el.tag === 'article' || el.role === 'dialog';

function decode(t) {
  return t.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

// Returns { blocks: [{ n, text }], rows: [{ n, text }] }; rows are list rows and tappable rows outside a detail layer.
function visibleText(src, isHtml) {
  if (!isHtml) return { blocks: src.split('\n').map((text, i) => ({ n: i + 1, text })), rows: [] };
  const blank = (m) => m.replace(/[^\n]/g, ' ');
  const s = src.replace(/<!--[\s\S]*?-->|<!doctype[^>]*>/gi, blank).replace(/<(script|style|template|svg)\b[\s\S]*?<\/\1>/gi, blank);
  const blocks = [], rows = new Map(), stack = [];
  let n = 1, buf = '', bufLine = 1;
  const flush = () => { if (buf.trim()) blocks.push({ n: bufLine, text: decode(buf) }); buf = ''; };
  for (const [tok] of s.matchAll(/<\/?[a-z][^>]*>|[^<]+|</gi)) {
    const tag = tok.match(/^<(\/?)([a-z][\w-]*)/i);
    if (!tag) {
      if (tok.trim()) {
        if (!buf.trim()) bufLine = n + (tok.match(/^\s*/)[0].match(/\n/g) || []).length;
        const row = stack.some(isDetail) ? null : stack.findLast(isListRow) || stack.findLast(isTapRow);
        if (row) { if (!rows.has(row)) rows.set(row, { n: row.n, text: '' }); rows.get(row).text += ' ' + decode(tok); }
      }
      buf += tok;
    } else {
      const name = tag[2].toLowerCase();
      if (!INLINE.has(name)) flush(); else buf += ' ';
      for (const m of tok.matchAll(/\b(alt|title|placeholder|aria-label)\s*=\s*("([^"]*)"|'([^']*)')/gi)) blocks.push({ n, text: decode(m[3] ?? m[4]) });
      if (tag[1]) { const i = stack.findLastIndex((el) => el.tag === name); if (i >= 0) stack.length = i; }
      else if (!VOID.has(name) && !/\/>$/.test(tok)) stack.push({ tag: name, role: (tok.match(/\brole\s*=\s*["']?([\w-]+)/i) || [])[1] || '', n });
    }
    n += (tok.match(/\n/g) || []).length;
  }
  flush();
  return { blocks, rows: [...rows.values()] };
}

// A row longer than this many CJK characters (a Latin word counts 1.8, so about 33 words) is a paragraph, not a row.
// Set from a real revision: rows of 60 or more drew complaints about long, tiring text; after the rewrite nearly all were under 55.
const ROW_LIMIT = 60;
const cjk = (t) => (t.match(/[\u3400-\u9fff\u3040-\u30ff]/g) || []).length;
const words = (t) => (t.match(/[A-Za-z][\w'’-]*/g) || []).length;

// ---------- Banned strings from DESIGN-NOTES.md ----------
function bannedList(notes) {
  const section = notes.match(/^## Banned strings\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
  if (!section) return null;
  return [...section[1].matchAll(/^- (?:"([^"\n]+)"|「([^」\n]+)」|`([^`\n]+)`)\s*(?:- *(.*))?$/gm)]
    .map((m) => ({ s: m[1] ?? m[2] ?? m[3], why: m[4] || '' })).filter((b) => !/^<.*>$/.test(b.s));
}

function checkFile(file, min, notesArg) {
  let src;
  try { src = readFileSync(file, 'utf8'); } catch (e) { console.log(`Cannot read ${file}: ${e.message}`); return; }
  const isHtml = /\.(html?|xhtml|vue|svelte|jsx|tsx)$/i.test(extname(file)) || /<\w+[^>]*>/.test(src.slice(0, 2000));
  const { blocks, rows } = visibleText(src, isHtml);
  const clip = (t) => (t.length > 90 ? t.slice(0, 87) + '...' : t);
  const clean = (t) => t.replace(/\s+/g, ' ').trim();

  const smells = [];
  const facts = new Map();
  let seen = 0;
  for (const { n, text } of blocks) {
    const line = clean(text);
    if (!line) continue;
    seen += line.length;
    for (const [kind, re, note] of PATTERNS) {
      const m = line.match(re);
      if (m) smells.push({ n, kind, hit: m[0], note, text: clip(line) });
    }
    for (const m of line.matchAll(FACT)) {
      const key = m[0].replace(/\s+/g, ' ').toLowerCase();
      if (!facts.has(key)) facts.set(key, []);
      facts.get(key).push(n);
    }
  }
  for (const { n, text } of rows) {
    const line = clean(text), c = cjk(line), w = words(line);
    if (c + w * 1.8 > ROW_LIMIT) smells.push({ n, kind: 'long-row', hit: c > w ? `${c} CJK characters` : `${w} words`, note: 'a paragraph in a list; main line, two points, the rest in the detail layer (principle 7)', text: clip(line) });
  }

  console.log(`lint-copy: ${file}`);
  // Text that scripts put on the page is not in the source, so "none" would be a false pass.
  const scripts = isHtml ? [...src.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)] : [];
  const scriptLen = scripts.reduce((sum, m) => sum + m[1].length, 0);
  const unchecked = scripts.length > 0 && ((seen < 500 && (scriptLen > 2000 || scripts.some((m) => /\ssrc\s*=/.test(m[0].slice(0, 300))))) || scriptLen > seen * 20 && scriptLen > 20000);
  if (unchecked) console.log(`\nNOT CHECKED: only ${seen} characters of text are in the markup; scripts build the rest. Run shot.mjs --dump and lint the .html files it writes.`);
  if (!smells.length) console.log(`\nCopy smells: none${unchecked ? ' in the markup (see NOT CHECKED)' : ''}`);
  else {
    console.log(`\nCopy smells: ${smells.length}`);
    for (const s of smells) console.log(`  L${s.n}  [${s.kind}] "${s.hit}" - ${s.note}\n        ${s.text}`);
  }

  const notesFile = notesArg || [join(dirname(file), 'DESIGN-NOTES.md'), 'DESIGN-NOTES.md'].find((f) => existsSync(f));
  if (notesFile) {
    let banned = null;
    try { banned = bannedList(readFileSync(notesFile, 'utf8')); } catch (e) { console.log(`\nCannot read ${notesFile}: ${e.message}`); }
    if (banned) {
      // The whole source counts, scripts, attributes and file names included: a banned item can sit in data or an image path.
      const lines = src.toLowerCase().split('\n');
      const hits = banned.map((b) => ({ ...b, at: lines.flatMap((l, i) => (l.includes(b.s.toLowerCase()) ? [i + 1] : [])) })).filter((b) => b.at.length);
      console.log(`\nBanned strings (${notesFile}, ${banned.length} listed): ${hits.length || 'none found'}`);
      for (const h of hits) console.log(`  "${h.s}"  lines ${h.at.slice(0, 12).join(', ')}${h.at.length > 12 ? ` ... ${h.at.length - 12} more` : ''}${h.why ? `  - ${h.why}` : ''}`);
    }
  }

  const repeated = [...facts].filter(([, ls]) => ls.length >= min).sort((a, b) => b[1].length - a[1].length);
  if (!repeated.length) console.log(`\nFacts repeated ${min}+ times: none`);
  else {
    console.log(`\nFacts repeated ${min}+ times: ${repeated.length} (check whether they share a screen; a top-strip statement plus one bare fact below is allowed)`);
    for (const [k, ls] of repeated) console.log(`  "${k}" x${ls.length}  lines ${ls.join(', ')}`);
  }
}

function main() {
  const files = [];
  let min = 3, notes = null;
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--min') min = Number(args[++i]) || 3;
    else if (args[i] === '--notes') notes = args[++i];
    else if (!args[i].startsWith('--')) files.push(args[i]);
  }
  if (!files.length) {
    console.log('Usage: node lint-copy.mjs <file.html|file.txt ...> [--min 3] [--notes DESIGN-NOTES.md]');
    return;
  }
  files.forEach((f, i) => { if (i) console.log('\n----------\n'); checkFile(f, min, notes); });
  console.log('\nAdvisory only: judge each hit against references/copy.md.');
}

try { main(); } catch (e) { console.log(`lint-copy error: ${e.message}`); }
process.exitCode = 0;
