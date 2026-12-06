# 001 — Move the reduced-motion block to the end of the stylesheet

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 1 file (`site/css/styles.css`), move ~28 lines + 1 selector added

## Problem

The `@media (prefers-reduced-motion: reduce)` block sits at `site/css/styles.css:639–666`, **before** the responsive blocks at `:669` (`max-width: 1100px`), `:677` (`max-width: 960px`) and `:722` (`max-width: 640px`). Several reduced-motion overrides have the same specificity as rules inside those later blocks, so on small screens the later rules win and the overrides are dead:

```css
/* site/css/styles.css:651 — reduced-motion override (loses on ≤960px) */
.js .closing-img.reveal::before { clip-path: none; transform: none; }
/* site/css/styles.css:715 — later, inside @media (max-width: 960px), same specificity, wins */
.js .closing-img.reveal::before { clip-path: inset(0 0 100% 0); }
```
Effect: under reduced motion on mobile, the closing photo is clipped until revealed and then *cuts* in; it stays fully hidden if the IntersectionObserver never fires.

```css
/* :653 — override */             .js #day .timeline.is-visible li::after { animation: none; }
/* :709 — later in 960px block */ .js #day .timeline.is-visible li::after { animation-name: line-draw-y; }
```
Effect: only inert because the shorthand left duration at 0s, which is fragile.

```css
/* :654 — override */             .main-nav li, .main-nav .btn { transform: none; }
/* :682 — later in 960px block */ .main-nav li, .main-nav .btn { opacity: 0; transform: translateX(24px); transition: … }
```
Effect: dead override (movement is only suppressed by the `!important` transition-property rule at `:643`).

Separately, the hover-arrow override at `:656` misses the higher-specificity card rule at `:289`:

```css
/* :289 (inside @media (hover: hover) and (pointer: fine)) */
.strategy:hover .link-arrow span { transform: translateX(4px); }
/* :656 — override list does not include it */
.strategy:hover .strategy-media img, .pair-card:hover .pair-media img, a:hover .link-arrow span, .link-arrow:hover span { transform: none; }
```

## Target

- The entire reduced-motion block, unchanged in content except for one added selector, is the **last** thing in `site/css/styles.css` (after the final `@media (max-width: 640px) { … }` block that currently ends the file).
- Line `:656` becomes:

```css
  .strategy:hover .strategy-media img, .pair-card:hover .pair-media img, .strategy:hover .link-arrow span, a:hover .link-arrow span, .link-arrow:hover span { transform: none; }
```

## Repo conventions to follow

- One stylesheet: `site/css/styles.css`. Comments use `/* … */` above rules. Keep the block's existing comments.
- The block begins with the comment `/* Fewer, gentler: fades stay, movement goes. …` — keep it.

## Steps

1. In `site/css/styles.css`, cut the full block from the line `@media (prefers-reduced-motion: reduce) {` (currently `:639`) through its closing `}` (currently `:666`, the line right before the blank line and `/* ---------- Responsive ---------- */`).
2. Paste it at the very end of the file, after the last closing `}` of the final `@media (max-width: 640px)` block, preceded by one blank line and the comment line `/* ---------- Reduced motion (kept last so it wins over responsive rules) ---------- */`.
3. In the pasted block, edit the line that starts with `.strategy:hover .strategy-media img,` so it equals the Target line above.
4. Do not change any other line.

## Boundaries

- Do NOT edit any rule outside the moved block.
- Do NOT touch HTML or JS files.
- If the block you find doesn't start/end where described (drift), STOP and report instead of improvising.

## Verification

- **Mechanical**: open `site/css/styles.css` and confirm the last `@media` in the file is `prefers-reduced-motion: reduce`. Run the site (`node --env-file-if-exists=server/.env server/server.js` from the project root, open http://localhost:8787); DevTools console shows no CSS errors.
- **Feel check** (Chrome DevTools → Rendering → "Emulate CSS media feature prefers-reduced-motion: reduce", device toolbar at 375×812):
  - Scroll to the closing section ("Every essential of everyday life."): the photo is visible immediately/fades with the text, never wipes and never stays hidden.
  - In "The Brush to Bedsheet day" timeline, the vertical line is fully drawn; dots fade, nothing sweeps.
  - Open the ☰ menu: links fade in, they do not slide from the right.
  - At desktop width with a mouse, hover a sector card in "Sector strategy": the "Explore sector →" arrow does not move.
  - With reduced motion OFF, all of the above animate exactly as before (wipe, sweep, slide, nudge).
- **Done when**: the reduced-motion block is last in the file and all four checks pass.
