# 003 — Keep the hidden section rail out of the tab order, and place it after the header

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 2 files (`site/css/styles.css` ~3 lines, `site/js/main.js` 1 line)

## Problem

The homepage section rail (the "01–12" index fixed to the right edge on screens ≥1400px) is hidden with opacity only:

```css
/* site/css/styles.css:590–596 */
  .section-rail {
    display: block; position: fixed; right: 20px; top: 50%; z-index: 40;
    transform: translateY(-50%); color: var(--gold-dark);
    opacity: 0; pointer-events: none;
    transition: opacity 300ms var(--ease), color 300ms ease;
  }
  .section-rail.is-shown { opacity: 1; pointer-events: auto; }
```

While it is hidden (over the hero and the footer) its 12 links are still keyboard-focusable: Tab lands on invisible links, and `:focus-within` expands labels inside a container that is still at opacity 0. It is also appended at the end of `<body>`:

```js
// site/js/main.js:100
    document.body.appendChild(rail);
```
so in the tab order it comes **after the footer**, far from the content it indexes.

## Target

CSS (replace the two rules above):

```css
  .section-rail {
    display: block; position: fixed; right: 20px; top: 50%; z-index: 40;
    transform: translateY(-50%); color: var(--gold-dark);
    opacity: 0; visibility: hidden; pointer-events: none;
    /* visibility flips after the fade-out finishes, so hidden links leave the tab order */
    transition: opacity 300ms var(--ease), color 300ms ease, visibility 0s linear 300ms;
  }
  .section-rail.is-shown {
    opacity: 1; visibility: visible; pointer-events: auto;
    transition: opacity 300ms var(--ease), color 300ms ease, visibility 0s;
  }
```

JS (replace `site/js/main.js:100`):

```js
    // Right after the header in the DOM, so keyboard users reach it before the content it indexes
    header.insertAdjacentElement('afterend', rail);
```
(`header` is already defined at `site/js/main.js:10` as `document.querySelector('.site-header')`.)

## Repo conventions to follow

- The mobile menu already uses the same visibility pattern: `site/css/styles.css:679–680` (`visibility: hidden; transition: transform 400ms var(--ease-drawer), visibility 400ms;` / `.main-nav.is-open { … visibility: visible; }`).
- The reduced-motion rule at `:643` already allows `visibility` in its transition-property list, so no reduced-motion change is needed.

## Steps

1. In `site/css/styles.css`, inside `@media (min-width: 1400px) {`, replace the `.section-rail { … }` rule and the `.section-rail.is-shown { … }` line with the Target CSS.
2. In `site/js/main.js`, replace the line `    document.body.appendChild(rail);` with the two Target JS lines.

## Boundaries

- Do NOT change the rail's markup, labels, hover/focus styles, or the scroll-spy logic.
- Do NOT change any other rule's visibility.
- If either excerpt differs from what you find, STOP and report.

## Verification

- **Mechanical**: `node --check site/js/main.js` prints nothing. Site loads with no console errors.
- **Feel check** (desktop window ≥1440px wide, homepage):
  - At the top (hero visible), press Tab repeatedly from the address bar: focus goes skip-link → header links → Contact → into page content. No invisible focus stops.
  - Scroll to section 04, click into the page and Tab: after the header, focus enters the rail (labels expand on a backing), then the content.
  - Scroll fully into the footer: the rail fades out over ~300 ms (no snap), and Tab no longer reaches it.
  - With the mouse, the rail still appears/disappears and expands on hover exactly as before.
- **Done when**: hidden rail links are unreachable by Tab, and the rail's tab position is right after the header.
