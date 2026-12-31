#!/usr/bin/env node
/**
 * normalize-posts.js — one-off mechanical normalization for docs/blog/<slug>/index.html
 *
 * Brings every post onto the shared design system without touching article content:
 *   1. Fixes <html lang> from the folder suffix (en / es / cn -> zh-CN / zh -> zh-HK)
 *   2. Removes broken og:image meta tags
 *   3. Adds canonical link
 *   4. Swaps the old layout wrapper for <main id="main" class="post">
 *   5. Rebuilds the post header (crumbs + plain h1 + mono meta line)
 *   6. Downgrades <article> classes to the shared .prose
 *   7. Removes the old back-link paragraph
 *   8. Inserts shared site header / footer chrome
 *
 * Idempotent: files already containing .site-header chrome are skipped.
 * Fails loudly (exit 1) if any expected pattern is missing, so nothing
 * silently stays broken.
 */
const fs = require('fs');
const path = require('path');

const BLOG_DIR = path.join(__dirname, '..', 'docs', 'blog');

const LANG_BY_SUFFIX = { en: 'en', es: 'es', cn: 'zh-CN', zh: 'zh-HK' };
const LABEL_BY_SUFFIX = {
  en: 'English',
  es: 'Español',
  zh: '繁體中文',
  cn: '简体中文',
};

const SITE_HEADER = `<a class="skip-link" href="#main">Skip to content</a>

    <header class="site-header">
      <div class="wrap">
        <a class="wordmark" href="/">coolwg-dev</a>
        <nav class="site-nav" aria-label="Site">
          <a href="/#work">Work</a>
          <a href="/blog/">Writing</a>
          <a href="https://github.com/coolwg-dev" target="_blank" rel="noopener">GitHub</a>
        </nav>
      </div>
    </header>

    `;

const SITE_FOOTER = `

    <footer class="site-footer">
      <div class="wrap">
        <p>© 2026 coolwg-dev</p>
        <nav aria-label="Elsewhere">
          <a href="https://www.linkedin.com/in/colman-wong-396721231/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <span aria-hidden="true">·</span>
          <a href="https://github.com/coolwg-dev" target="_blank" rel="noopener noreferrer">GitHub</a>
        </nav>
      </div>
    </footer>
  </body>`;

function suffixOf(folderName) {
  const m = folderName.match(/(en|es|cn|zh)$/);
  return m ? m[1] : null;
}

function normalize(folderName) {
  const filePath = path.join(BLOG_DIR, folderName, 'index.html');
  if (!fs.existsSync(filePath)) return { folder: folderName, skipped: 'no index.html' };

  let html = fs.readFileSync(filePath, 'utf8');
  const problems = [];

  if (html.includes('site-header')) return { folder: folderName, skipped: 'already normalized' };

  const suffix = suffixOf(folderName);
  if (!suffix) return { folder: folderName, skipped: 'no language suffix' };

  // 1. html lang
  const correctLang = LANG_BY_SUFFIX[suffix];
  if (!/<html lang="[^"]*"/.test(html)) {
    problems.push('missing <html lang>');
  } else {
    html = html.replace(/<html lang="[^"]*"/, `<html lang="${correctLang}"`);
  }

  // 2. og:image (all referenced non-existent files)
  html = html.replace(/\s*<meta\s+property="og:image"[^>]*>\s*/gi, '\n    ');

  // 3. canonical
  if (!html.includes('rel="canonical"')) {
    html = html.replace(
      /(<link rel="stylesheet"[^>]*>)/,
      `<link rel="canonical" href="https://coolwg-dev.github.io/blog/${folderName}/" />\n    $1`
    );
  }

  // 4. main wrapper
  if (!/<main class="container mx-auto px-4 py-12 prose max-w-3xl">/.test(html)) {
    problems.push('old <main> wrapper not found');
  } else {
    html = html.replace(
      '<main class="container mx-auto px-4 py-12 prose max-w-3xl">',
      '<main id="main" class="post">'
    );
  }

  // 5. rebuild header
  const headerMatch = html.match(/<header class="mb-8">([\s\S]*?)<\/header>/i);
  if (!headerMatch) {
    problems.push('old post header not found');
  } else {
    const inner = headerMatch[1];
    const titleMatch = inner.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const dateMatch = inner.match(/(\d{4}-\d{2}-\d{2})/);
    if (!titleMatch) problems.push('h1 not found in old header');
    if (!dateMatch) problems.push('date not found in old header');
    if (titleMatch && dateMatch) {
      const title = titleMatch[1].trim();
      const date = dateMatch[1];
      const label = LABEL_BY_SUFFIX[suffix];
      const newHeader =
        `<p class="crumbs"><a href="/blog/">← All writing</a></p>\n      ` +
        `<header class="post-header">\n        <h1>${title}</h1>\n        ` +
        `<p class="post-meta">${date} · ${label}</p>\n      </header>`;
      html = html.replace(headerMatch[0], newHeader);
    }
  }

  // 6. article classes
  if (!/<article class="prose prose-slate max-w-none">/.test(html)) {
    problems.push('old <article> classes not found');
  } else {
    html = html.replace(
      /<article class="prose prose-slate max-w-none">/g,
      '<article class="prose">'
    );
  }

  // 7. remove old back-link paragraph
  if (!/<p class="mt-12">/.test(html)) {
    problems.push('old back-link not found');
  } else {
    html = html.replace(/\s*<p class="mt-12">[\s\S]*?<\/p>/, '\n    ');
  }

  // 8. shared chrome
  html = html.replace(/<body>/, `<body>\n    ${SITE_HEADER}`);
  html = html.replace(/<\/body>/, `${SITE_FOOTER}`);

  if (problems.length) {
    return { folder: folderName, error: problems.join('; ') };
  }

  fs.writeFileSync(filePath, html, 'utf8');
  return { folder: folderName, ok: true, lang: correctLang };
}

const folders = fs
  .readdirSync(BLOG_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

let errors = 0;
let changed = 0;
let skipped = 0;

for (const folder of folders) {
  const result = normalize(folder);
  if (result.error) {
    errors++;
    console.error(`ERROR  ${result.folder}: ${result.error}`);
  } else if (result.skipped) {
    skipped++;
    console.log(`skip   ${result.folder} (${result.skipped})`);
  } else {
    changed++;
    console.log(`ok     ${result.folder} -> lang=${result.lang}`);
  }
}

console.log(`\n${changed} normalized, ${skipped} skipped, ${errors} errors`);
process.exit(errors ? 1 : 0);
