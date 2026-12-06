# 009 — Add press feedback to the contact-form tabs and the ☰ menu button

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: LOW
- **Category**: Physicality & origin
- **Estimated scope**: 1 file (`site/css/styles.css`, ~4 lines)

## Problem

Every button on the site shrinks slightly when pressed, except two pressable controls:

```css
/* site/css/styles.css:455 — contact page tabs ("Send a message" / "Submit a business plan") */
.form-tabs button { position: relative; …; cursor: pointer; transition: color 200ms ease; }
/* :109 — the ☰ mobile menu button */
.nav-toggle { display: none; width: 44px; height: 44px; border: 0; background: transparent; cursor: pointer; padding: 10px; flex-direction: column; justify-content: center; gap: 5px; }
```
Neither has an `:active` state, so pressing them gives no tactile confirmation (especially noticeable on touch, where hover is off).

## Target

Use the independent `scale` property (doesn't conflict with any `transform` on these elements; the ☰ morph animates the child `span`s' `transform`, not the button):

```css
/* .form-tabs button — append to the existing transition, then add the press rule */
.form-tabs button { …existing…; transition: color 200ms ease, scale 160ms var(--ease); }
.form-tabs button:active { scale: 0.97; }

/* .nav-toggle — add transition and press rule */
.nav-toggle { …existing…; transition: scale 160ms var(--ease); }
.nav-toggle:active { scale: 0.95; }
```
Values: tabs `0.97`, small icon button `0.95` (playbook range 0.95–0.98), `160ms var(--ease)`.

## Repo conventions to follow

- Exemplar: `site/css/styles.css:274–276`
  ```css
  .js .strategy.reveal { transform: none; transition: opacity 500ms var(--ease), scale 160ms var(--ease); }
  .strategy { transition: scale 160ms var(--ease); }
  .strategy:active { scale: .985; }
  ```

## Steps

1. In the `.form-tabs button { … }` rule (`:455`), change `transition: color 200ms ease;` to `transition: color 200ms ease, scale 160ms var(--ease);`.
2. Directly after the `.form-tabs button:hover { … }` line (`:456`), add `.form-tabs button:active { scale: 0.97; }`.
3. In the `.nav-toggle { … }` rule (`:109`), append `transition: scale 160ms var(--ease);` before the closing `}`.
4. Directly after that rule, add `.nav-toggle:active { scale: 0.95; }`.

## Boundaries

- Do NOT change the tab indicator (`.form-tabs::before`) or the ☰ icon morph (`.nav-toggle span`).
- Do NOT add hover motion.

## Verification

- **Mechanical**: no console CSS errors.
- **Feel check**:
  - Contact page: press and hold a tab: its label shrinks to 97% within ~160 ms; release returns. The sliding indicator still slides on click.
  - Mobile (375×812): press and hold ☰: it shrinks to 95%; tap still opens the menu and the icon still morphs to ✕.
  - Reduced motion (Rendering panel): the shrink happens instantly (no transition) — acceptable press feedback.
- **Done when**: both controls visibly respond on press.
