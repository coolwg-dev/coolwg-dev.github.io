#!/usr/bin/env node
/**
 * check-links.js — verify that every internal link and asset reference in
 * the HTML files under docs/ resolves to a real file on the site.
 *
 * - <base> is docs/ (GitHub Pages serves this folder)
 * - "/..." resolves from docs/, anything else resolves relative to the page
 * - directory links resolve to <dir>/index.html
 * - http(s), mailto:, tel:, and pure-anchor links are skipped
 *
 * Exit 1 if any reference is broken.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'docs');

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) acc.push(full);
  }
  return acc;
}

function extractRefs(html) {
  const refs = [];
  const attrRe = /(?:href|src)\s*=\s*"([^"]*)"/gi;
  let m;
  while ((m = attrRe.exec(html)) !== null) refs.push(m[1]);
  return refs;
}

function resolveTarget(fromFile, ref) {
  let pathname = ref.split('#')[0];
  if (pathname === '') return null; // pure in-page anchor
  let base;
  if (pathname.startsWith('/')) {
    base = path.join(ROOT, decodeURIComponent(pathname));
  } else {
    base = path.join(path.dirname(fromFile), decodeURIComponent(pathname));
  }
  if (fs.existsSync(base) && fs.statSync(base).isDirectory()) {
    return path.join(base, 'index.html');
  }
  return base;
}

const pages = walk(ROOT);
let broken = 0;
let checked = 0;

for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  for (const ref of extractRefs(html)) {
    if (/^(https?:|mailto:|tel:)/i.test(ref)) continue;
    checked++;
    const target = resolveTarget(page, ref);
    if (target === null) continue;
    if (!fs.existsSync(target)) {
      broken++;
      console.log(`BROKEN  ${path.relative(ROOT, page)}  ->  ${ref}`);
    }
  }
}

console.log(`\n${pages.length} pages, ${checked} internal references checked, ${broken} broken`);
process.exit(broken ? 1 : 0);
