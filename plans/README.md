# Animation improvement plans

From the site-wide animation audit of 2026-12-02 (Emil Kowalski animation playbook: purpose & frequency, easing & duration, physicality, interruptibility, performance, accessibility, cohesion). Each plan is self-contained: an executor needs no other context.

The project is not a git repository, so plans are stamped with the audit date instead of a commit. Before executing a plan, compare its "current code" excerpts with the files; if they differ, the plan says to stop and report.

| # | Plan | Severity | Status |
|---|---|---|---|
| 001 | [Move the reduced-motion block to the end of the stylesheet](001-reduced-motion-block-order.md) | MEDIUM | DONE |
| 002 | [Restore press feedback on the mobile-menu Contact button](002-mobile-menu-cta-feedback.md) | MEDIUM | DONE |
| 003 | [Keep the hidden section rail out of the tab order](003-section-rail-focus.md) | MEDIUM | DONE |
| 004 | [Show a jumped-to section immediately](004-anchor-jump-reveal.md) | MEDIUM | DONE |
| 005 | [Reveal content when keyboard focus enters it](005-focus-reveals-content.md) | MEDIUM | DONE |
| 006 | [Print and Save-as-PDF show all content](006-print-styles.md) | MEDIUM | DONE |
| 007 | [Show all content if the site script fails](007-js-failure-fallback.md) | LOW | DONE |
| 008 | [Keyboard-driven mobile menu opens/closes instantly](008-keyboard-menu-no-animation.md) | LOW | DONE |
| 009 | [Press feedback on contact tabs and ☰ button](009-press-feedback-tabs-toggle.md) | LOW | DONE |
| 010 | [Remove hover from non-clickable "Enabling businesses" items](010-remove-enablers-hover.md) | LOW | DONE |
| 011 | [Menu JS breakpoint = CSS; drift respects reduced-motion changes](011-menu-breakpoint-and-drift-preference.md) | LOW | DONE |
| 012 | [Shared duration tokens for interaction motion](012-duration-tokens.md) | LOW | DONE |
| 013 | [Stop measuring the hero on every mouse move](013-hero-drift-rect-cache.md) | LOW | DONE |

## Recommended execution order

1. **001**: moves a block other CSS plans insert near.
2. **002 → 008**: both touch the mobile menu (CSS in 002, JS + one CSS rule in 008).
3. **003**: section rail.
4. **004 → 005**: 005 uses the `revealNow` helper that 004 adds.
5. **006 → 007**: independent; 006 places its block before the reduced-motion block (after 001).
6. **009, 010**: independent, tiny.
7. **011 → 013**: 013 edits the drift block after 011 restructures it.
8. **012 last**: it substitutes durations across lines that 002, 003 and 009 change.

## Dependencies

- 005 depends on 004.
- 013 depends on 011.
- 006 prefers 001 first (placement only).
- 012 should run after 002, 003, 009 (it lists their new values).
- 007 edits `tools/build-sectors.mjs` → run `node tools/build-sectors.mjs` afterwards to regenerate `site/sectors/*.html`.

## Not planned (by design)

Raised in the audit and deliberately kept: overall amount of motion, snap scrolling and the hero mouse drift (explicit requests); the 180 ms steps and late footnote in the investment-model and roadmap sequences (explanatory sequences); the hero's longer gap before the subtitle (headline lands first); `scaleX(0)` line draws (lines, not objects); the view-transition group's size morph (inherent to the API); the site's softer `--ease` curve (consistent repo convention).

## Missed opportunities (not yet planned)

1. Business-plan submission success: the form empties instantly; replace it with a proper confirmation state (`site/js/forms.js:196`).
2. "Sending…" state: the button's dimming and label swap snap; its width jumps (`site/js/forms.js:151`, `site/css/styles.css:507`).
3. Choosing a pitch-deck file gives no visible confirmation (`site/js/forms.js:71`).
4. Section rail: the label backing pops in while names fade (`site/css/styles.css:601`).
