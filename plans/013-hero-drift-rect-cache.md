# 013 — Stop measuring the hero on every mouse move

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: LOW
- **Category**: Performance
- **Estimated scope**: 1 file (`site/js/main.js`, ~6 lines)
- **Depends on**: plan 011 (edits the same block first)

## Problem

The hero photo's mouse drift reads the hero's position on every `pointermove` event (dozens per second), forcing a layout read each time:

```js
// site/js/main.js (hero drift block) — pointermove handler
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !finePointer.matches || reduceMotion.matches) return;  // after plan 011
      var r = hero.getBoundingClientRect();
      tx = -((e.clientX - r.left) / r.width - 0.5) * 2 * MAX;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 2 * MAX;
      kick();
    });
```
The rAF follow loop itself is fine (it stops once settled); only the repeated measurement is wasteful.

## Target

Measure once on entry and re-measure only after a scroll or resize:

```js
    var heroRect = null; // cached; cleared on scroll/resize
    var clearRect = function () { heroRect = null; };
    window.addEventListener('scroll', clearRect, { passive: true });
    window.addEventListener('resize', clearRect);
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !finePointer.matches || reduceMotion.matches) return;
      var r = heroRect || (heroRect = hero.getBoundingClientRect());
      tx = -((e.clientX - r.left) / r.width - 0.5) * 2 * MAX;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 2 * MAX;
      kick();
    });
```

## Repo conventions to follow

- Passive scroll listeners are already used: `site/js/main.js:13` (`window.addEventListener('scroll', onScroll, { passive: true });`).
- ES5 style.

## Steps

1. Confirm plan 011 has been applied (the handler references `finePointer` and `reduceMotion`). If not, STOP.
2. Replace the `hero.addEventListener('pointermove', …)` statement with the Target code (the three new declarations go immediately above it).

## Boundaries

- Do NOT change MAX, TAU, the step function, or the pointerleave handler.

## Verification

- **Mechanical**: `node --check site/js/main.js` prints nothing.
- **Feel check** (desktop): move the mouse across the hero: drift identical to before. Scroll down 100px with the mouse still over the hero and move it again: the drift direction still matches the cursor position (no offset). Resize the window and repeat.
- **Performance check**: DevTools → Performance, record 3 s of mouse movement over the hero: no "Forced reflow" warnings from `main.js`.
- **Done when**: drift behaves identically and `getBoundingClientRect` runs only after entry/scroll/resize.
