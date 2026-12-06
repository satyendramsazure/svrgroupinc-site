# 008 — Open and close the mobile menu instantly when it's driven by the keyboard

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: LOW
- **Category**: Purpose & frequency
- **Estimated scope**: 2 files (`site/js/main.js` ~10 lines, `site/css/styles.css` 1 rule)

## Problem

Keyboard-initiated actions should not animate. The mobile menu (screens ≤960px) always plays its 400 ms drawer slide and link stagger, including when it is closed with **Escape** or toggled with **Enter/Space** on the ☰ button:

```js
// site/js/main.js:25–31
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
```
```css
/* site/css/styles.css:679 (inside @media (max-width: 960px)) — the panel */
  .main-nav { … transform: translateX(100%); visibility: hidden; transition: transform 400ms var(--ease-drawer), visibility 400ms; }
```

## Target

When the menu is opened/closed from the keyboard, the panel and its links change state with no transition. Pointer/touch behaviour is unchanged.

CSS — add inside `@media (max-width: 960px)`, directly after the `.main-nav.is-open { … }` line:

```css
  /* Keyboard-driven open/close is instant (no slide, no stagger) */
  .main-nav.menu-instant, .main-nav.menu-instant li, .main-nav.menu-instant .btn { transition: none !important; }
```

JS — replace `site/js/main.js:25–31` (shown above) with:

```js
  // Keyboard-driven open/close skips the slide: add `menu-instant` for two frames around the change
  function setMenuInstant(open) {
    nav.classList.add('menu-instant');
    setMenu(open);
    requestAnimationFrame(function () { requestAnimationFrame(function () { nav.classList.remove('menu-instant'); }); });
  }
  toggle.addEventListener('click', function (e) {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    // e.detail === 0 means the click came from the keyboard (Enter/Space), not a pointer
    if (e.detail === 0) setMenuInstant(open); else setMenu(open);
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenuInstant(false); toggle.focus(); }
  });
```

## Repo conventions to follow

- The contact page already distinguishes keyboard vs pointer and skips motion for keyboard: `site/js/forms.js` (tab list `data-input="keyboard"` / `"pointer"`) with `site/css/styles.css:454` (`.form-tabs[data-input="pointer"]::before { transition: … }`). Same principle here.
- ES5 style in `main.js`.

## Steps

1. Add the CSS rule at the position described.
2. Replace the JS lines `:25–31` with the Target JS.

## Boundaries

- Do NOT change `setMenu` itself or the panel/link transitions for pointer use.
- Do NOT change the ☰/✕ icon morph (`.nav-toggle span`).
- If plan 002 has run, the `.main-nav li, .main-nav .btn` rules look different; that's expected — only add the new rule.

## Verification

- **Mechanical**: `node --check site/js/main.js` prints nothing.
- **Feel check** (DevTools device toolbar 375×812):
  - Tap ☰ with the mouse/touch: panel slides in, links stagger in — unchanged.
  - Press Escape: the menu disappears at once, focus returns to ☰.
  - Tab to ☰ and press Enter: menu appears at once with all links visible (no slide, no stagger). Press Enter again: closes at once.
- **Done when**: keyboard open/close has zero animation; pointer open/close is unchanged.
