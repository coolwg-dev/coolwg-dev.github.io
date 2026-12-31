# coolwg-dev.github.io

Static GitHub Pages site for the `coolwg-dev` organization — pure HTML and CSS,
no build step, no JavaScript required by any page.

## Design system

All styling lives in `docs/assets/styles.css` ("ledger & ink" theme):
a flat paper background, ink text, hairline rules, and one functional accent
(deep ledger green). Headings use self-hosted Fraunces
(`docs/assets/fonts/fraunces-latin-var.woff2`); body text is the system stack
at 17px; dates, tickers, and code use the system mono stack.

Checked contrast pairs (WCAG): `#1C1B18` on `#FAF9F7` 16.0:1 · `#57544D` on
`#FAF9F7` 7.2:1 · `#1F6B45` on `#FAF9F7` 6.1:1 · white on `#1F6B45` 6.4:1.

Shared page chrome (skip link, header nav, footer) is duplicated markup on
every page — copy it from `docs/blog/_post-template.html` when creating a page.

## Quick start — preview locally

Serve the `docs/` folder from the repository root:

- **Python** (built-in): `python -m http.server 8000`
- **Node.js** (http-server): `npx http-server -p 8000`

Then open http://localhost:8000/docs/ (or `cd docs` and open
http://localhost:8000/).

## Deploy

`.github/workflows/deploy.yml` publishes `docs/` to the `gh-pages` branch on
every push to `main`. `docs/.nojekyll` is created by the workflow.

## Project structure

- `docs/index.html` — home page (work + writing index, typographic rows)
- `docs/blog/index.html` — writing index, grouped by topic, all languages linked
- `docs/blog/<slug><lang>/index.html` — one folder per post per language
  (`en`, `es`, `cn` = Simplified Chinese, `zh` = Traditional Chinese)
- `docs/blog/_post-template.html` — copy-and-edit template for new posts
- `docs/finance/hk-equity-tti/` — equity-research case study (HTML + PDFs;
  Python model in [financial-modelling](https://github.com/coolwg-dev/financial-modelling))
- `docs/assets/styles.css` — the entire design system
- `docs/assets/fonts/` — self-hosted Fraunces (latin, variable weight)
- `docs/robots.txt`, `docs/sitemap.xml` — served at the site root by Pages

## Adding a new blog post

1. Create a folder under `docs/blog/` named `<topic><lang>`, e.g.
   `docs/blog/my-new-posten/`.
2. Copy `docs/blog/_post-template.html` → `docs/blog/my-new-posten/index.html`.
3. Edit the new file:
   - `<title>`, `<meta name="description">`, and the canonical URL
   - `<html lang="…">` and the language label in the post meta line
     (`en` / `es` / `zh-CN` / `zh-HK`)
   - the `<h1>`, date, and `<article>` content
4. Add a row for the new post to `docs/blog/index.html` (grouped by topic),
   including the links to its other-language versions.
5. Run `node scripts/generate-sitemap.js`.

To translate an existing post, create `<topic><other-lang>/index.html` from the
same template and link both directions from the index.

## Scripts

- `node scripts/generate-sitemap.js` — regenerate `docs/sitemap.xml`
  (scans `docs/` for HTML files; skips `_post-template.html` and Google
  verification stubs)
- `node scripts/check-links.js` — verify that every internal link and asset
  reference resolves to a real file
- `node scripts/normalize-posts.js` — one-off migration tool (already run);
  kept for reference
