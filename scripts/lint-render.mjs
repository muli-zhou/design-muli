#!/usr/bin/env node
// Advisory check of the page as laid out, in local Chrome (Node 22+). No dependencies. Always exits 0 unless it cannot run.
// It measures what reading CSS cannot show: contrast, covered text, wrapped labels, sideways scroll, hit areas, cut text.
// Usage: node lint-render.mjs <url|file> [--widths 375,768,1280] [--dark] [--wait 600] [--steps steps.json] [--now ...]
//   --steps runs shot.mjs steps first and checks the state they end in; an open modal is checked alone.
//   Run once more with --dark when the product has a dark theme.
// Not covered: text over images and gradients (listed as NOT CHECKED), states you did not open, native apps.
// Each hit needs a decision: fix it, or say why it is right here.

import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CLOCK, findChrome, launchWithCdp, runSteps, sleep, toUrl } from './shot.mjs';

const REFS = {
  scroll: ['the page scrolls sideways', 'craft.md #36'],
  contrast: ['text under the contrast floor (4.5:1, or 3:1 when large)', 'craft.md #35'],
  field: ['field edges under 3:1', 'craft.md #35'],
  covered: ['text covered by something else (often a fixed bar with no room left for it)', 'craft.md #22'],
  wrap: ['control labels on more than one line', 'craft.md #36'],
  hit: ['hit areas under 44px on touch', 'craft.md #21'],
  name: ['controls or fields with no accessible name', 'craft.md #40'],
  cut: ['cut text holding a number, date or price', 'craft.md #37'],
  cutText: ['cut text: check that it can be read in full and that rows still differ', 'craft.md #37'],
  tabular: ['numbers in tables, controls or lists without tabular figures', 'craft.md #5'],
  stub: ['headings that end on a stub (one word, or one or two Chinese characters)', 'craft.md #43'],
  orphan: ['one item alone on the last row of a grid', 'craft.md #42'],
  heading: ['headings closer to what comes before than to what they head', 'craft.md #42'],
  edge: ['left edges 1 to 3px apart', 'craft.md #14'],
  image: ['images that failed to load', 'principles.md 11'],
  anchor: ['in-page links whose target lands under a fixed top bar', 'craft.md #22'],
};

// ---------- Runs in the page ----------
function audit(touch) {
  const out = {}, skipped = {};
  const add = (k, t) => { (out[k] ??= new Set()).add(t); };
  const skip = (why, t) => { (skipped[why] ??= new Set()).add(t); };
  const modal = [...document.querySelectorAll('dialog:modal, [aria-modal="true"]')].filter((d) => d.checkVisibility()).at(-1);
  const root = modal || document.body;
  const all = [...root.querySelectorAll('*')];
  const quote = (t) => { const s = t.replace(/\s+/g, ' ').trim(); return `"${s.length > 40 ? s.slice(0, 38) + '…' : s}"`; };
  const id = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : '');
  const say = (el) => `${id(el)} ${quote(el.innerText || el.getAttribute('aria-label') || '')}`;
  const cs = (el) => getComputedStyle(el);
  const shown = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest('[aria-hidden="true"]');
  const hiddenForSight = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const r = e.getBoundingClientRect(), s = cs(e); if (s.overflow !== 'visible' && (r.width <= 2 || r.height <= 2)) return true; if (/inset\((50|100)%/.test(s.clipPath)) return true; } return false; };

  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const memo = new Map();
  const rgba = (c) => { if (!memo.has(c)) { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; memo.set(c, [d[0], d[1], d[2], d[3] / 255]); } return memo.get(c); };
  const over = (a, b) => { const o = a[3] + b[3] * (1 - a[3]); return o ? [0, 1, 2].map((i) => (a[i] * a[3] + b[i] * b[3] * (1 - a[3])) / o).concat(o) : [0, 0, 0, 0]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const canvas = rgba(matchMedia('(prefers-color-scheme: dark)').matches && /dark/.test(cs(document.documentElement).colorScheme) ? '#121212' : '#ffffff');

  // What is painted behind a point, from the given element down. null: an image or gradient is in the way.
  const behind = (stack, from) => {
    let acc = [0, 0, 0, 0];
    for (const e of stack.slice(from)) {
      const s = cs(e);
      if (/^(IMG|VIDEO|CANVAS|PICTURE|IFRAME)$/.test(e.tagName) || s.backgroundImage !== 'none') return null;
      acc = over(acc, rgba(s.backgroundColor));
      if (acc[3] > 0.995) return acc;
    }
    return over(acc, canvas);
  };
  const alpha = (el) => { let a = 1; for (let e = el; e; e = e.parentElement) a *= Number(cs(e).opacity); return a; };
  const center = (el) => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });

  // Hit testing must see everything that is painted.
  const style = document.createElement('style');
  style.textContent = '*, *::before, *::after { pointer-events: auto !important; }';

  // ---------- Page ----------
  const W = document.documentElement.clientWidth;
  const wide = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const clipX = [document.documentElement, document.body].some((e) => /hidden|clip/.test(cs(e).overflowX));
  if (wide > window.__lintWidth + 1 && !clipX) {
    const who = all.filter((e) => shown(e) && e.getBoundingClientRect().right > window.__lintWidth + 1 && ![...e.children].some((c) => c.getBoundingClientRect().right > window.__lintWidth + 1));
    add('scroll', `${wide}px wide in a ${window.__lintWidth}px window${who[0] ? `, e.g. ${say(who[0])}` : ''}`);
  }
  for (const im of all) if (im.tagName === 'IMG' && im.complete && !im.naturalWidth && im.getAttribute('src') && shown(im)) add('image', `${id(im)} ${im.getAttribute('src').slice(0, 60)}`);

  // ---------- Text runs: contrast, covered ----------
  const texts = [];
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) {
    const n = tw.currentNode, el = n.parentElement;
    if (!n.data.trim() || !el || el.closest('script, style, noscript, template, option, svg') || !shown(el) || hiddenForSight(el)) continue;
    texts.push([n, el]);
  }
  if (texts.length > 1500) skip('only the first 1500 text runs were measured', String(texts.length));
  const range = document.createRange();
  document.head.append(style);
  for (const [n, el] of texts.slice(0, 1500)) {
    center(el);
    range.selectNodeContents(n);
    const r = [...range.getClientRects()].find((q) => q.width > 2 && q.height > 2);
    if (!r) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
    const stack = document.elementsFromPoint(x, y);
    const at = stack.findIndex((e) => e === el || el.contains(e));
    if (at < 0) continue; // clipped away, e.g. past a line clamp
    const top = stack[0];
    if (top !== el && !el.contains(top) && !top.contains(el)) {
      const blocker = stack.slice(0, at).find((e) => !e.contains(el) && (rgba(cs(e).backgroundColor)[3] > 0.5 || e.tagName === 'IMG'));
      if (blocker) { add('covered', `${say(el)} under ${id(blocker)}`); continue; }
    }
    const s = cs(el);
    if (el.closest(':disabled, [aria-disabled="true"]')) continue;
    const bg = behind(stack, stack.indexOf(el) < 0 ? at : stack.indexOf(el));
    if (!bg || /text/.test(s.backgroundClip)) { skip('text over an image or gradient', say(el)); continue; }
    const c = rgba(s.color), fg = over([c[0], c[1], c[2], c[3] * alpha(el)], bg);
    const size = parseFloat(s.fontSize), need = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
    const got = ratio(fg, bg);
    if (got < need - 0.005) add('contrast', `${got.toFixed(2)}:1 ${hex(fg)} on ${hex(bg)}, ${size}px: ${say(el)}`);
  }

  // ---------- Fields ----------
  for (const el of all) {
    if (!el.matches('input:not([type=hidden], [type=checkbox], [type=radio], [type=range], [type=color], [type=file], [type=submit], [type=button], [type=image], [type=reset]), textarea, select') || !shown(el) || el.disabled) continue;
    const s = cs(el);
    center(el);
    const r = el.getBoundingClientRect();
    const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const i = stack.indexOf(el);
    const outer = i >= 0 && behind(stack, i + 1);
    if (outer) {
      const edge = parseFloat(s.borderBottomWidth) > 0 && s.borderBottomStyle !== 'none' ? over(rgba(s.borderBottomColor), outer) : null;
      const fill = over(rgba(s.backgroundColor), outer);
      const wraps = []; // a composer often draws its edge on a wrapper a few levels up
      for (let e = el.parentElement; e && wraps.length < 4 && e.getBoundingClientRect().height < r.height + 120; e = e.parentElement) wraps.push(e);
      const wrap = wraps.find((e) => parseFloat(cs(e).borderBottomWidth) > 0), wrapEdge = wrap ? over(rgba(cs(wrap).borderBottomColor), outer) : null;
      const byShadow = [el, ...wraps].some((e) => cs(e).boxShadow !== 'none');
      const best = Math.max(ratio(fill, outer), edge ? ratio(edge, outer) : 1, wrapEdge ? ratio(wrapEdge, outer) : 1);
      if (best < 2.995 && byShadow) skip('field edges drawn by a shadow', id(el));
      else if (best < 2.995) add('field', `${best.toFixed(2)}:1 ${id(el)}${el.name ? ` name=${el.name}` : ''}`);
    }
    if (el.placeholder && !el.value) {
      const fill = i >= 0 && behind(stack, i), p = getComputedStyle(el, '::placeholder');
      if (fill) { const c = rgba(p.color), g = ratio(over([c[0], c[1], c[2], c[3] * Number(p.opacity)], fill), fill); if (g < 4.495) add('contrast', `${g.toFixed(2)}:1 placeholder ${quote(el.placeholder)}`); }
    }
    if (!el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.title) add('name', `${id(el)}${el.placeholder ? ` (a placeholder is not a label: ${quote(el.placeholder)})` : ''}`);
  }

  // ---------- Controls ----------
  const lines = (el) => {
    const tops = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.data.trim()) { range.selectNodeContents(w.currentNode); for (const q of range.getClientRects()) if (q.width > 1 && q.height > 1) tops.push(q.top + q.height / 2); }
    tops.sort((a, b) => a - b);
    return tops.filter((t, i) => !i || t - tops[i - 1] > parseFloat(cs(el).fontSize) * 0.6).length;
  };
  for (const el of all) {
    if (!el.matches('button, a[href], [role=button], [role=tab], [role=menuitem], [role=switch], summary, input[type=checkbox], input[type=radio], th') || !shown(el) || hiddenForSight(el)) continue;
    const text = (el.innerText || '').trim();
    const inline = el.tagName === 'A' && cs(el).display === 'inline' && el.parentElement.innerText.trim().length > text.length + 1;
    const oneLabel = text && text.length <= 40 && !text.includes('\n') && ![...el.querySelectorAll('*')].some((c) => /^(block|flex|grid)$/.test(cs(c).display) && (c.innerText || '').trim());
    if (oneLabel && !inline && lines(el) > 1) add('wrap', say(el));
    if (el.tagName === 'TH') continue;
    if (!text && !el.matches('input') && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.title && ![...el.querySelectorAll('img[alt], svg title, [aria-label]')].some((c) => c.getAttribute('alt') || c.getAttribute('aria-label') || c.textContent.trim())) add('name', `${id(el)} in ${id(el.parentElement)}`);
    if (touch && !inline && !el.disabled) {
      center(el);
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const label = el.labels?.[0] || el.closest('label'), lr = label?.getBoundingClientRect();
      if (lr && lr.width >= 43.5 && lr.height >= 43.5) continue;
      const hits = (dx, dy) => { const h = document.elementFromPoint(Math.min(Math.max(x + dx, 0), innerWidth - 1), Math.min(Math.max(y + dy, 0), innerHeight - 1)); return !!h && (el.contains(h) || (label && label.contains(h))); };
      const okW = r.width >= 43.5 || (hits(-21, 0) && hits(21, 0)), okH = r.height >= 43.5 || (hits(0, -21) && hits(0, 21));
      if (!okW || !okH) add('hit', `${Math.round(r.width)}×${Math.round(r.height)} ${say(el)}`);
    }
  }
  style.remove();

  // ---------- Cut text, figures ----------
  for (const el of all) {
    if (!shown(el) || hiddenForSight(el)) continue;
    const s = cs(el), own = [...el.childNodes].some((c) => c.nodeType === 3 && c.data.trim());
    const cut = (s.textOverflow === 'ellipsis' && s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) || (s.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 2);
    if (cut && el.innerText?.trim()) add(/\d/.test(el.innerText) ? 'cut' : 'cutText', say(el));
    const t = own ? el.textContent.trim() : '';
    if (/\d.*\d/.test(t) && /^[\s\d.,:%$€£¥+\-–−/×xhmsk元天]+$/i.test(t) && el.closest('table, li, dl, button, input, [role=row], [role=listitem]') && !/tabular-nums/.test(s.fontVariantNumeric) && !/tnum/.test(s.fontFeatureSettings) && !/mono/i.test(s.fontFamily.split(',')[0])) add('tabular', say(el));
  }

  // ---------- Headings ----------
  const cjk = /[\u3400-\u9fff\u3040-\u30ff]/;
  for (const h of all) {
    if (!h.matches('h1, h2, h3, h4, [role=heading]') || !shown(h) || hiddenForSight(h)) continue;
    const near = (d) => { let e = h[d]; while (e && (!shown(e) || !e.getBoundingClientRect().height || /absolute|fixed/.test(cs(e).position))) e = e[d]; return e; };
    const a = near('previousElementSibling'), b = near('nextElementSibling'), r = h.getBoundingClientRect();
    if (a && b && (a.innerText || '').trim().length >= 40) {
      const up = r.top - a.getBoundingClientRect().bottom, down = b.getBoundingClientRect().top - r.bottom;
      if (up >= 0 && down >= 0 && up < down * 0.75 && down - up >= 12) add('heading', `${Math.round(up)}px above, ${Math.round(down)}px below: ${say(h)}`);
    }
    // Last line: collect the characters and the line each is on.
    const chars = [], w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) for (let i = 0; i < w.currentNode.length; i++) {
      range.setStart(w.currentNode, i); range.setEnd(w.currentNode, i + 1);
      const q = range.getBoundingClientRect(); if (q.width) chars.push([w.currentNode.data[i], q.top + q.height / 2]);
    }
    if (chars.length > 3) {
      const last = chars.at(-1)[1], half = parseFloat(cs(h).fontSize) * 0.6;
      const tail = chars.filter((c) => Math.abs(c[1] - last) < half).map((c) => c[0]).join('').trim();
      if (chars.some((c) => c[1] < last - half) && (cjk.test(tail) ? tail.replace(/[，。、：；！？」）\s]/g, '').length <= 2 : !/\s/.test(tail) && tail.length < 12)) add('stub', `last line ${quote(tail)} in ${say(h)}`);
    }
  }

  // ---------- Grids and edges ----------
  for (const g of all) {
    if (!/grid|flex/.test(cs(g).display) || !shown(g)) continue;
    const kids = [...g.children].filter((c) => shown(c) && c.getBoundingClientRect().height > 40);
    if (kids.length < 4 || new Set(kids.map((k) => k.tagName)).size > 1) continue;
    const rows = Map.groupBy(kids, (k) => Math.round(k.getBoundingClientRect().top / 4));
    const n = [...rows.values()].map((r) => r.length);
    const lastW = kids.at(-1).getBoundingClientRect().width;
    if (n.length > 1 && n.at(-1) === 1 && n[0] > 1 && lastW < g.getBoundingClientRect().width * 0.7) add('orphan', `${kids.length} items as ${n.join(' + ')} in ${id(g)}`);
  }
  const lefts = [];
  for (const el of all) {
    if (!el.matches('h1, h2, h3, h4, p, li, img, table, dt, dd, figure, section > *, main > *') || !shown(el) || hiddenForSight(el) || el.closest('button, nav, td, th') || !/^(block|flex|grid|table|list-item)$/.test(cs(el).display) || /center|right|end/.test(cs(el).textAlign)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 40 && r.height > 8) lefts.push([r.left + (el.tagName === 'IMG' ? 0 : parseFloat(cs(el).paddingLeft) + parseFloat(cs(el).borderLeftWidth)), el, r.top]);
  }
  lefts.sort((a, b) => a[2] - b[2]);
  for (let i = 0; i < lefts.length; i++) for (let j = i + 1; j < Math.min(i + 6, lefts.length); j++) {
    const d = Math.abs(lefts[i][0] - lefts[j][0]);
    if (d >= 0.9 && d <= 3.1) add('edge', `${d.toFixed(1)}px: ${say(lefts[i][1])} and ${say(lefts[j][1])}`);
  }

  // ---------- Anchors under a fixed top bar ----------
  const bar = modal ? null : all.find((e) => /fixed|sticky/.test(cs(e).position) && shown(e) && parseFloat(cs(e).top) <= 1 && e.getBoundingClientRect().width > W * 0.8 && e.getBoundingClientRect().height < 200);
  if (bar) for (const a of all) {
    if (!a.matches('a[href^="#"]') || a.getAttribute('href').length < 2) continue;
    const t = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
    if (!t || t === bar || bar.contains(t) || t.matches('main')) continue;
    const room = (parseFloat(cs(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(cs(t).scrollMarginTop) || 0) + (parseFloat(cs(t).paddingTop) || 0);
    if (room < bar.getBoundingClientRect().height) add('anchor', `#${t.id}: ${Math.round(room)}px of room, bar is ${Math.round(bar.getBoundingClientRect().height)}px`);
  }
  scrollTo({ top: 0, behavior: 'instant' });
  const plain = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v]]));
  return { out: plain(out), skipped: plain(skipped), texts: texts.length, modal: modal ? id(modal) : null };
}

// ---------- Command line ----------
async function main() {
  const argv = process.argv.slice(2), opt = { widths: [375, 768, 1280], wait: 600 };
  let target;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--widths') opt.widths = argv[++i].split(',').map(Number).filter(Boolean);
    else if (argv[i] === '--dark') opt.dark = true;
    else if (argv[i] === '--wait') opt.wait = Number(argv[++i]);
    else if (argv[i] === '--steps') opt.steps = JSON.parse(readFileSync(argv[++i], 'utf8'));
    else if (argv[i] === '--now') opt.now = argv[++i];
    else target = argv[i];
  }
  if (!target) { console.log('Usage: node lint-render.mjs <url|file> [--widths 375,768,1280] [--dark] [--wait 600] [--steps steps.json] [--now 2027-05-14T14:30]'); return; }
  const chrome = findChrome();
  if (!chrome || typeof WebSocket !== 'function') throw new Error('NOT CHECKED: lint-render needs Node 22+ and a local Chrome, Chromium, Edge or Brave.');
  const b = await launchWithCdp(chrome), tmp = mkdtempSync(join(tmpdir(), 'lint-'));
  const found = new Map(), skipped = new Map();
  try {
    await b.send('Page.enable');
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: opt.dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
    if (opt.now) await b.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK(opt.now) });
    console.log(`lint-render: ${target}${opt.dark ? ' (dark)' : ''}`);
    for (const w of opt.widths) {
      const mobile = w < 768, vh = w < 640 ? 812 : w < 1024 ? 1024 : 800;
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: vh, deviceScaleFactor: 1, mobile });
      await b.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
      const loaded = b.once('Page.loadEventFired');
      const nav = await b.send('Page.navigate', { url: toUrl(target) });
      if (nav.errorText) throw new Error(`NOT CHECKED: cannot open ${target} (${nav.errorText})`);
      let timer;
      await Promise.race([loaded, new Promise((r) => { timer = setTimeout(r, 15000); })]);
      clearTimeout(timer);
      await sleep(opt.wait);
      if (opt.steps) await runSteps(b, opt.steps, (l) => join(tmp, `${l}.png`), { w, vh, mobile, scale: 1, quiet: true });
      const { result, exceptionDetails } = await b.send('Runtime.evaluate', { returnByValue: true, expression: `window.__lintWidth = ${w}; (${audit})(${mobile})` });
      if (exceptionDetails) throw new Error(`NOT CHECKED at ${w}px: ${exceptionDetails.exception?.description || exceptionDetails.text}`);
      const { out, skipped: sk, texts, modal } = result.value;
      if (!texts) console.log(`\nNOT CHECKED: no visible text at ${w}px, so this is not a clean result.`);
      if (modal) console.log(`  ${w}px: checked the open modal ${modal} only`);
      for (const [map, src] of [[found, out], [skipped, sk]]) for (const [k, items] of Object.entries(src)) {
        if (!map.has(k)) map.set(k, new Map());
        for (const it of items) { const m = map.get(k); m.set(it, [...(m.get(it) || []), w]); }
      }
    }
  } finally { b.close(); rmSync(tmp, { recursive: true, force: true }); }
  // One line per colour pair and size, not one per element.
  if (found.has('contrast')) {
    const groups = new Map();
    for (const [t, ws] of found.get('contrast')) { const k = t.split('px: ')[0]; if (!groups.has(k)) groups.set(k, { t, ws: new Set(), n: 0 }); const g = groups.get(k); g.n++; ws.forEach((w) => g.ws.add(w)); }
    found.set('contrast', new Map([...groups.values()].sort((a, b) => b.n - a.n).map((g) => [`${g.t}${g.n > 1 ? ` and ${g.n - 1} more` : ''}`, [...g.ws]])));
  }
  const list = (m) => {
    const rows = [...m];
    for (const [t, ws] of rows.slice(0, 8)) console.log(`    [${ws.join(', ')}] ${t}`);
    if (rows.length > 8) console.log(`    ... ${rows.length - 8} more`);
  };
  if (!found.size) console.log('\nNo findings.');
  for (const [k, [title, ref]] of Object.entries(REFS)) if (found.has(k)) { console.log(`\n- ${found.get(k).size} ${title}  -> ${ref}`); list(found.get(k)); }
  for (const [why, m] of skipped) { console.log(`\nNOT CHECKED: ${why}. Look at these on the render.`); list(m); }
  console.log(`\nAdvisory only, at ${opt.widths.join(', ')}px and in this one state: fix each hit, or say why it is right here.`);
}

main().catch((e) => { console.error(e.message || e); process.exitCode = 1; });
