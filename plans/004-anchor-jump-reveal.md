# 004 — Show a jumped-to section immediately instead of after its scroll reveal

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: MEDIUM
- **Category**: Purpose & frequency
- **Estimated scope**: 2 files (`site/js/main.js` ~25 lines, `site/css/styles.css` 1 rule)

## Problem

The header menu (`site/index.html:37–42`, `href="#purpose"` … `"#roadmap"`) and the section rail (`site/js/main.js:90`, `a.href = '#' + s.id`) jump with smooth scrolling:

```css
/* site/css/styles.css:36 */
html { scroll-behavior: smooth; scroll-padding-top: var(--header-h); }
```

The destination's content is still in its hidden pre-reveal state (`site/css/styles.css:637`, `.js .reveal { opacity: 0; transform: translateY(16px); transition: opacity .7s …, transform .7s … }`). It only begins its 700 ms fade (plus stagger) once the IntersectionObserver at `site/js/main.js:125–141` fires on arrival. A visitor who asked for that section directly waits ~0.7–1.2 s for it to appear. Arriving from another page with a hash (`index.html#esg` from sector/contact/legal pages) has the same delay.

## Target

Content inside the destination section is shown **instantly** (no transition) when:
- a same-page link `a[href^="#"]` is clicked (except the skip link `#main`), or
- the page loads with a `location.hash` that matches an element.

Sections scrolled past on the way keep their normal reveal (unchanged).

CSS — extend the existing arrival rule at `site/css/styles.css:176` so it also covers pseudo-elements of the reveal element itself and `::after` (needed by the roadmap rule lines and the closing photo):

```css
/* While arriving through a transition or an anchor jump, content already on screen is shown without its scroll reveal */
.vt-arrive .reveal, .vt-arrive .reveal::before, .vt-arrive .reveal::after,
.vt-arrive .reveal *, .vt-arrive .reveal *::before, .vt-arrive .reveal *::after { transition: none !important; }
```

JS — in `site/js/main.js`, inside the `// Reveal on scroll` block:

1. Declare the observer variable before the `if/else` so a helper can reach it: change `var io = new IntersectionObserver(` (`:125`) to assign to an `io` declared as `var io = null;` just after `var items = document.querySelectorAll('.reveal');` (`:119`).
2. Add this helper right after that declaration:

```js
  // Show reveal content inside `container` immediately, skipping its fade (used for anchor jumps)
  function revealNow(container) {
    var targets = [];
    if (container.classList && container.classList.contains('reveal')) targets.push(container);
    Array.prototype.push.apply(targets, container.querySelectorAll('.reveal:not(.is-visible)'));
    if (!targets.length) return;
    var root = document.documentElement;
    root.classList.add('vt-arrive');
    targets.forEach(function (el) {
      if (io) io.unobserve(el);
      el.style.transitionDelay = '';
      el.classList.add('is-visible');
    });
    // Two frames: the visible state paints with transitions off, then transitions return
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('vt-arrive'); }); });
  }
```

3. After the `if/else` that sets up the observer (just before the closing `})();` of the file), add:

```js
  // Anchor jumps (header menu, section rail, links from other pages) land on visible content
  function revealTarget(hash) {
    var id = (hash || '').replace(/^#/, '');
    if (!id || id === 'main') return;
    var target = document.getElementById(id);
    if (target) revealNow(target);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) revealTarget(a.getAttribute('href'));
  });
  revealTarget(location.hash);
```

## Repo conventions to follow

- The same "show without transition" mechanism is already used for view-transition arrivals: the head script adds `vt-arrive` to `<html>` and marks in-view `.reveal` elements `is-visible` (`site/index.html:16`, `tools/build-sectors.mjs:127`). Reuse the class; do not invent a new one.
- `main.js` is ES5-style (`var`, `function`), no modules. Keep that style.

## Steps

1. Edit `site/css/styles.css:176` to the Target CSS (keep it in the same place).
2. In `site/js/main.js`, apply JS steps 1–3 exactly.
3. Leave the existing per-batch stagger logic (`STEP`, `SPREAD`, the `setTimeout` that clears delays) unchanged.

## Boundaries

- Do NOT change `html { scroll-behavior: smooth }`.
- Do NOT change the IntersectionObserver options.
- Do NOT touch `site/js/forms.js` or the head scripts.
- Plan 005 builds on `revealNow`; do this plan first.
- If excerpts differ from what you find, STOP and report.

## Verification

- **Mechanical**: `node --check site/js/main.js` prints nothing; no console errors on load.
- **Feel check** (desktop, homepage, fresh load at top):
  - Click "ESG" in the header: during the smooth scroll the ESG columns are already present when the section arrives — no fade-in after landing.
  - Click "Roadmap": the four moves and their gold lines are already drawn on arrival.
  - Reload `http://localhost:8787/#brands`: brand rows are visible immediately.
  - Scroll back up slowly from the top normally (no jump) on a fresh load: sections still fade/rise in as before.
  - Rail (≥1400px window): click "08": same instant result.
  - DevTools Animations panel at 10%: after a jump, no transitions run on the target section's `.reveal` elements.
- **Done when**: every anchor jump lands on fully visible content, and normal scrolling still reveals.
