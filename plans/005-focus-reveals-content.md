# 005 — Reveal content immediately when keyboard focus enters it

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 1 file (`site/js/main.js`, ~6 lines)
- **Depends on**: plan 004 (uses its `revealNow` helper)

## Problem

Reveal content is hidden (`opacity: 0`) until the observer fires with `rootMargin: '0px 0px -8% 0px', threshold: 0.08` (`site/js/main.js:141`). Links inside hidden reveal elements stay focusable — e.g. sector list links (`.sector-index li.reveal`), "Explore sector →" in `.strategy.reveal` cards, SDG tile links. When a keyboard user tabs to one, the browser scrolls it only *just* into view — often inside the bottom 8% the observer ignores — so the focused link can remain invisible.

```js
// site/js/main.js:141 — current observer options
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
```

## Target

When focus moves into any not-yet-visible `.reveal` element, that element is shown immediately (no transition), using plan 004's helper. Add after the `revealTarget(location.hash);` line from plan 004 (end of the IIFE, before `})();`):

```js
  // Keyboard focus never lands on invisible content: reveal the focused item's container at once
  document.addEventListener('focusin', function (e) {
    var hidden = e.target.closest && e.target.closest('.reveal:not(.is-visible)');
    if (hidden) revealNow(hidden);
  });
```

## Repo conventions to follow

- ES5 style (`var`, `function`), event listeners on `document` (see `site/js/main.js:29` keydown).
- `revealNow(container)` is defined by plan 004 in the same file.

## Steps

1. Confirm plan 004 is applied (`function revealNow(` exists in `site/js/main.js`). If not, STOP.
2. Add the Target snippet just before the final `})();` of `site/js/main.js`.

## Boundaries

- Do NOT change observer options or the reveal CSS.
- Do NOT add `tabindex` anywhere.
- If `revealNow` is missing, STOP and report.

## Verification

- **Mechanical**: `node --check site/js/main.js` prints nothing.
- **Feel check** (desktop, homepage, fresh load at top, don't scroll with the mouse):
  - Press Tab repeatedly past the hero and header. Each time focus moves into a later section (sector list "01 Food", SDG links, "Explore sector →"), the focused link and its card are visible at once — never an outline around nothing.
  - Mouse users: scrolling normally still shows the usual fade/rise reveals.
- **Done when**: every Tab stop is visible at the moment it receives focus.
