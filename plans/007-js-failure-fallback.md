# 007 — Show all content if the site script fails to load

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: LOW
- **Category**: Accessibility
- **Estimated scope**: 6 files (5 inline head scripts + `site/js/main.js` + `site/css/styles.css`), 1–3 lines each; then regenerate sector pages

## Problem

Every page adds the `js` class to `<html>` in an inline `<head>` script, which hides all `.reveal` content until `site/js/main.js` (loaded with `defer`) reveals it:

```html
<!-- site/contact.html:15, site/privacy.html:12, site/terms.html:12 -->
<script>document.documentElement.classList.add('js');</script>
<!-- site/index.html:16 — begins with the same call, followed by a pagereveal handler -->
<script>document.documentElement.classList.add('js');addEventListener('pagereveal',function(e){…});</script>
```
```js
// tools/build-sectors.mjs:127 — generator for site/sectors/*.html; begins
export const VT_HEAD_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');addEventListener('pagereveal', …
```
```css
/* site/css/styles.css:637 */
.js .reveal { opacity: 0; transform: translateY(16px); transition: opacity .7s var(--ease), transform .7s var(--ease); }
```

If `main.js` fails to load or throws before the observer is set up (network error, blocked script, syntax error introduced later), all reveal content — 23 blocks on each sector page — stays invisible permanently.

## Target

- `main.js` announces itself as its very first statement: `window.svrReady = true;`
- Each head script schedules a check: if `main.js` hasn't announced itself after 3000 ms, add the class `no-reveal` to `<html>`.
- CSS: `.no-reveal` forces reveal content visible.

Head snippet to add (exact text, inserted **immediately after** the first `…classList.add('js');` call in each script):

```js
setTimeout(function(){if(!window.svrReady)document.documentElement.classList.add('no-reveal');},3000);
```

CSS to add directly after the `.js .reveal.is-visible { … }` line (`site/css/styles.css:638`):

```css
/* Fallback when main.js never runs (see head scripts): show reveal content without motion */
.no-reveal .reveal, .no-reveal .reveal *,
.no-reveal .reveal::before, .no-reveal .reveal::after,
.no-reveal .reveal *::before, .no-reveal .reveal *::after { opacity: 1 !important; transform: none !important; clip-path: none !important; }
```

JS (first line inside the IIFE in `site/js/main.js`, before `document.documentElement.classList.add('js');` at `:3`):

```js
  window.svrReady = true; // head scripts reveal everything if this never gets set
```

## Repo conventions to follow

- Sector pages are generated: edit `tools/build-sectors.mjs`, then run `node tools/build-sectors.mjs` from the project root. Never hand-edit `site/sectors/*.html`.
- Head scripts are single-line minified JS. Keep them single-line.

## Steps

1. `site/js/main.js`: add the `window.svrReady = true;` line as described.
2. `site/css/styles.css`: add the CSS block after `:638`.
3. `site/contact.html:15`, `site/privacy.html:12`, `site/terms.html:12`: change the script content to `document.documentElement.classList.add('js');` + the head snippet (same `<script>` tag).
4. `site/index.html:16`: insert the head snippet right after the first `document.documentElement.classList.add('js');`.
5. `tools/build-sectors.mjs:127`: inside the `VT_HEAD_SCRIPT` template string, insert the head snippet right after `d.classList.add('js');`.
6. From the project root, run `node tools/build-sectors.mjs` (prints 8 `sectors/….html` lines).

## Boundaries

- Do NOT change the pagereveal logic in the head scripts.
- Do NOT change the 3000 ms value.
- If any head script doesn't start as quoted, STOP and report.

## Verification

- **Mechanical**: `node --check site/js/main.js` prints nothing; `grep -c "svrReady" site/*.html site/sectors/*.html` shows 1 per file (12 files).
- **Feel check**:
  - Normal load of http://localhost:8787: reveals animate as before; after 3 s, `<html>` does NOT have `no-reveal` (DevTools Elements).
  - In DevTools → Network, right-click `main.js` → Block request URL, reload a sector page: after ~3 s all content appears (no animation), and the page is fully readable.
  - Unblock and reload: normal behaviour returns.
- **Done when**: with `main.js` blocked, every page becomes fully visible within 3 s.
