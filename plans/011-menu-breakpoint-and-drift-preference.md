# 011 — Match the menu's JS breakpoint to CSS, and respect reduced-motion changes for the hero drift

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: LOW
- **Category**: Accessibility
- **Estimated scope**: 1 file (`site/js/main.js`, ~15 lines)

## Problem

1. The mobile menu auto-closes when the window widens past 900px, but the CSS switches to the desktop header at 961px (`site/css/styles.css:677`, `@media (max-width: 960px)`). Between 901 and 960px an open menu never auto-closes:

```js
// site/js/main.js:32
  window.matchMedia('(min-width: 901px)').addEventListener('change', function (mq) { if (mq.matches) setMenu(false); });
```

2. The hero photo's mouse drift checks the visitor's motion preference **once**, at load. Turning on "reduce motion" mid-visit doesn't stop it:

```js
// site/js/main.js:47–50
  var hero = document.querySelector('.hero');
  var heroImg = document.querySelector('.hero-img');
  if (hero && heroImg && matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches) {
```

## Target

1. `site/js/main.js:32`:

```js
  window.matchMedia('(min-width: 961px)').addEventListener('change', function (mq) { if (mq.matches) setMenu(false); });
```

2. The drift block (from `var hero = document.querySelector('.hero');` through the closing `}` of its `if`, currently `:47–73`) checks the preferences live:

```js
  var hero = document.querySelector('.hero');
  var heroImg = document.querySelector('.hero-img');
  if (hero && heroImg) {
    var finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    var MAX = 8;    // px of travel from centre
    var TAU = 250;  // ms: time constant of the ease-out follow (higher = lazier)
    var tx = 0, ty = 0, cx = 0, cy = 0, last = 0, raf = 0;
    var step = function (t) {
      var dt = last ? Math.min(t - last, 64) : 16;
      last = t;
      var k = 1 - Math.exp(-dt / TAU); // frame-rate independent
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      heroImg.style.translate = cx.toFixed(2) + 'px ' + cy.toFixed(2) + 'px';
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(step);
      else { raf = 0; last = 0; }
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(step); };
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !finePointer.matches || reduceMotion.matches) return;
      var r = hero.getBoundingClientRect();
      tx = -((e.clientX - r.left) / r.width - 0.5) * 2 * MAX;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 2 * MAX;
      kick();
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
    // If the visitor turns on reduced motion mid-visit, stop and recentre at once
    reduceMotion.addEventListener('change', function (mq) {
      if (!mq.matches) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; tx = ty = cx = cy = 0;
      heroImg.style.translate = '';
    });
  }
```
(Everything inside `step`, `kick`, `pointerleave` is unchanged from the current code; only the gating moved into the handlers and the `change` listener was added.)

## Repo conventions to follow

- ES5 style (`var`, function expressions) as in the current block.
- Keep the existing comment above the block (`// Hero photo drift: …`).

## Steps

1. Edit `:32` to `(min-width: 961px)`.
2. Replace the drift block as specified. Keep its leading comment lines.

## Boundaries

- Do NOT change MAX (8) or TAU (250).
- Plan 013 edits the same block afterwards (rect caching); do this plan first.
- If the block differs from the excerpt, STOP and report.

## Verification

- **Mechanical**: `node --check site/js/main.js` prints nothing.
- **Feel check**:
  - Window at 940px wide: open ☰, widen the window to 1000px: the menu closes and the desktop header shows.
  - Desktop: move the mouse over the hero: the photo drifts as before (up to 8px, easing).
  - With the mouse over the hero, enable DevTools → Rendering → prefers-reduced-motion: reduce. The photo recentres immediately and no longer follows the mouse. Disable it: drift resumes on the next mouse move.
- **Done when**: both behaviours above pass.
