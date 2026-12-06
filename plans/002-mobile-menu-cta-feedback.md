# 002 — Restore press feedback and instant colour changes on the mobile-menu Contact button

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: MEDIUM
- **Category**: Physicality & origin / Interruptibility
- **Estimated scope**: 1 file (`site/css/styles.css`), ~10 lines inside one media block

## Problem

Inside `@media (max-width: 960px)` the mobile menu's stagger rules override the global button rules for the menu's **Contact** button (`.main-nav .btn`):

```css
/* site/css/styles.css:80 — global button (loses inside the open menu) */
transition: background-color .2s var(--ease), color .2s var(--ease), border-color .2s var(--ease), transform 160ms var(--ease);
/* :83 */
.btn:not([disabled]):active { transform: scale(0.97); }

/* :682–690 — inside @media (max-width: 960px) */
.main-nav li, .main-nav .btn { opacity: 0; transform: translateX(24px); transition: opacity 300ms var(--ease), transform 400ms var(--ease-drawer), background-color .2s var(--ease); }
.main-nav.is-open li, .main-nav.is-open .btn { opacity: 1; transform: none; }
.main-nav.is-open li:nth-child(1) { transition-delay: 80ms; }
.main-nav.is-open li:nth-child(2) { transition-delay: 115ms; }
.main-nav.is-open li:nth-child(3) { transition-delay: 150ms; }
.main-nav.is-open li:nth-child(4) { transition-delay: 185ms; }
.main-nav.is-open li:nth-child(5) { transition-delay: 220ms; }
.main-nav.is-open li:nth-child(6) { transition-delay: 255ms; }
.main-nav.is-open .btn { transition-delay: 290ms; }
```

1. `.main-nav.is-open .btn { transform: none }` has the same specificity as `.btn:not([disabled]):active` and comes later, so **the button never shrinks when pressed**.
2. The `transition-delay` stays applied the whole time the menu is open and has no per-property list, so the button's colour changes lag **290 ms**.
3. The transition list drops `color` and `border-color` (they change instantly) and would run a press on the 400 ms drawer curve.

Pressing the main call-to-action in the mobile menu feels dead.

## Target

Replace lines `:682–690` (the seven lines shown above, from `.main-nav li, .main-nav .btn {` through `.main-nav.is-open .btn { transition-delay: 290ms; }`) with:

```css
  /* Links follow the panel in, 35ms apart. Delays are listed per property and apply only to the
     entrance (opacity, transform); colour and press feedback stay instant. Closing is immediate. */
  .main-nav li, .main-nav .btn {
    opacity: 0; transform: translateX(24px);
    transition: opacity 300ms var(--ease), transform 400ms var(--ease-drawer),
                background-color .2s var(--ease), color .2s var(--ease), border-color .2s var(--ease),
                scale 160ms var(--ease);
  }
  .main-nav.is-open li, .main-nav.is-open .btn { opacity: 1; transform: none; }
  .main-nav.is-open li:nth-child(1) { transition-delay: 80ms, 80ms, 0s, 0s, 0s, 0s; }
  .main-nav.is-open li:nth-child(2) { transition-delay: 115ms, 115ms, 0s, 0s, 0s, 0s; }
  .main-nav.is-open li:nth-child(3) { transition-delay: 150ms, 150ms, 0s, 0s, 0s, 0s; }
  .main-nav.is-open li:nth-child(4) { transition-delay: 185ms, 185ms, 0s, 0s, 0s, 0s; }
  .main-nav.is-open li:nth-child(5) { transition-delay: 220ms, 220ms, 0s, 0s, 0s, 0s; }
  .main-nav.is-open li:nth-child(6) { transition-delay: 255ms, 255ms, 0s, 0s, 0s, 0s; }
  .main-nav.is-open .btn { transition-delay: 290ms, 290ms, 0s, 0s, 0s, 0s; }
  /* Press uses the independent `scale` property, so the entrance's `transform: none` can't cancel it */
  .main-nav .btn:not([disabled]):active { scale: 0.97; }
```

Values: press `scale: 0.97`, `160ms var(--ease)`. The delay list order matches the transition list order exactly: opacity, transform, background-color, color, border-color, scale.

## Repo conventions to follow

- Press feedback via the independent `scale` property already exists for cards: `site/css/styles.css:274–276` (`.strategy { transition: scale 160ms var(--ease); } .strategy:active { scale: .985; }`). Imitate it.
- Tokens: `--ease`, `--ease-drawer` in `:root` (`site/css/styles.css:29–31`).

## Steps

1. In `site/css/styles.css`, inside `@media (max-width: 960px) {`, find the seven lines quoted in Problem (starting `.main-nav li, .main-nav .btn {`). Replace them with the Target block. Keep the indentation (two spaces).
2. Do not change the `.main-nav { … }` and `.main-nav.is-open { … }` lines above them.

## Boundaries

- Do NOT edit the global `.btn` rules at `:73–84`.
- Do NOT touch `site/js/main.js` (plan 008 handles keyboard close).
- If plan 012 (duration tokens) already ran, keep whatever tokens replaced `.2s`/`160ms`; the structure above still applies.
- If the lines differ from the Problem excerpt, STOP and report.

## Verification

- **Mechanical**: site loads with no console errors (`node --env-file-if-exists=server/.env server/server.js`, http://localhost:8787).
- **Feel check** (DevTools device toolbar 375×812):
  - Tap ☰: links still arrive 35 ms apart, the Contact button last, as before.
  - Press and hold Contact: it shrinks to 97% within ~160 ms; release springs back.
  - In DevTools Animations panel at 10% speed, open the menu and confirm only opacity/transform carry the 80–290 ms delays.
  - With the menu open, press-and-hold Contact repeatedly: no 290 ms lag before the shrink.
  - Close the menu: everything disappears immediately (no delays).
- **Done when**: the Contact button in the open mobile menu visibly shrinks on press with no delay, and the entrance stagger is unchanged.
