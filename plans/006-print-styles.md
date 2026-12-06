# 006 — Print and "Save as PDF" show all content

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 1 file (`site/css/styles.css`, one new block ~20 lines)

## Problem

`site/css/styles.css` has no `@media print` rules. Anything not yet scrolled into view is still in its pre-reveal state when printed or saved as PDF, so it prints blank or clipped:

```css
/* site/css/styles.css:637 */  .js .reveal { opacity: 0; transform: translateY(16px); … }
/* :277 */ .js .strategy.reveal .strategy-media { clip-path: inset(100% 0 0 0); … }   /* sector photos */
/* :371 */ .js .closing-img.reveal::before { transform: scale(1.06); clip-path: inset(0 100% 0 0); … } /* closing photo */
/* :242 */ .js #model .layers.reveal li { opacity: 0; transform: translateY(16px); … }
/* :339–340 */ .js .roadmap.reveal li { opacity: 0; … }  .js .roadmap.reveal .num::after { transform: scaleX(0); … }
```

The fixed header (`.site-header`, `position: fixed`) and the fixed section rail also print over content. Investors are likely to save these pages as PDF.

## Target

Append this block to `site/css/styles.css`. If plan 001 has run, place it **immediately before** the final reduced-motion block; otherwise at the end of the file:

```css
/* ---------- Print / Save as PDF: show everything, no motion, no fixed chrome ---------- */
@media print {
  .js .reveal, .js .reveal *,
  .js .reveal::before, .js .reveal::after,
  .js .reveal *::before, .js .reveal *::after {
    opacity: 1 !important; transform: none !important; clip-path: none !important;
    transition: none !important; animation: none !important;
  }
  .hero-img, .hero h1 .line > span, .hero .kicker, .hero .hero-lede, .hero .hero-actions, .hero .hero-foot,
  .sector-hero h1 .line > span, .sector-hero .crumbs, .sector-hero .label, .sector-hero .sector-lede, .sector-hero .sector-meta,
  .sector-photo { animation: none !important; opacity: 1 !important; transform: none !important; translate: none !important; }
  .site-header { position: absolute; }
  .section-rail, .nav-toggle, .skip-link { display: none !important; }
}
```

## Repo conventions to follow

- Section-comment style: `/* ---------- Name ---------- */` (see `site/css/styles.css:636` "Reveal").
- No other print rules exist; this is the only one.

## Steps

1. Add the Target block at the position described above.
2. Change nothing else.

## Boundaries

- Do NOT restyle the page for print (colours, fonts, page breaks). Out of scope.
- Do NOT touch HTML or JS.

## Verification

- **Mechanical**: no console CSS errors.
- **Feel check**: open http://localhost:8787 (fresh load, stay at the top, don't scroll), press Ctrl+P:
  - The preview shows every section's text, the eight sector photos in "Sector strategy", the four investment-model layers and roadmap moves with their gold lines, and the closing photo.
  - The header appears once at the top, not repeated over content; the section rail and ☰ button don't appear.
  - Repeat for `sectors/food.html` and `contact.html`.
  - On screen (not print) nothing changes: reveals still animate.
- **Done when**: a print preview taken without scrolling contains all content.
