# 012 — Introduce shared duration tokens for interaction motion

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: LOW
- **Category**: Cohesion & tokens
- **Estimated scope**: 1 file (`site/css/styles.css`), ~35 value substitutions + 5 new tokens
- **Run last**: other plans edit some of the same lines.

## Problem

Easing curves are tokenised in `:root` (`site/css/styles.css:29–31`: `--ease`, `--ease-in-out`, `--ease-drawer`), but interaction durations are hand-typed in mixed notation and drift for the same kind of motion:

- hover/colour: `.2s` (`:80`, `:106`, `:110`, `:392`, `:424`, `:477`, `:682`), `200ms` (`:250`, `:256`, `:270`, `:286`, `:322`, `:418`, `:455`, `:550`, `:602`, `:605`), `.25s` (`:407`, `:411`)
- press: `160ms` (`:80`, `:274`, `:275`, `:407`, `:411`)
- small UI movement: `.25s` (`:110`), `250ms` (`:454`, `:600`)
- fades of chrome: `.3s` (`:99`, `:202`), `300ms` (`:594`, `:682`)
- general scroll reveal: `.7s` (`:411`, `:637`)

Example of drift: two hover colour changes, `.pair-card` at `.25s` (`:407`) and `.strategy h3` at `200ms` (`:270`).

## Target

Add to `:root`, directly after the `--ease-drawer` line:

```css
  /* Durations for interaction motion. Choreographed entrances (hero, timeline, model,
     roadmap, closing, sector cards) keep their bespoke values. */
  --dur-press: 160ms;   /* :active press feedback */
  --dur-hover: 200ms;   /* hover/focus colour, underline, small nudges */
  --dur-ui: 250ms;      /* small on-screen UI movement (tab indicator, rail ticks, icon morph) */
  --dur-fade: 300ms;    /* chrome fades (header backdrop, rail, menu items) */
  --dur-reveal: 700ms;  /* the general scroll reveal */
```

Then substitute **only** these durations (match by selector; keep every easing and every other property as-is):

| Selector (current line) | Current | Replace with |
|---|---|---|
| `.btn` (`:80`) | `.2s` ×3, `160ms` | `var(--dur-hover)` ×3, `var(--dur-press)` |
| `.site-header::before` (`:99`) | `.3s` | `var(--dur-fade)` |
| `.main-nav ul a` (`:106`) | `color .2s` | `color var(--dur-hover) ease` |
| `.nav-toggle span` (`:110`) | `.25s`, `.2s` | `var(--dur-ui)`, `var(--dur-hover)` |
| `.nav-toggle` (added by plan 009) | `160ms` | `var(--dur-press)` |
| `.timeline li::before` (`:202`) | `.3s` ×2 | `var(--dur-fade)` ×2 |
| `.sector-index a` (`:250`) | `200ms` | `var(--dur-hover)` |
| `.sector-index a::after` (`:256`) | `200ms` | `var(--dur-hover)` |
| `.strategy h3` (`:270`) | `200ms` | `var(--dur-hover)` |
| `.js .strategy.reveal` (`:274`) | `scale 160ms` | `scale var(--dur-press)` (leave `opacity 500ms`) |
| `.strategy` (`:275`) | `160ms` | `var(--dur-press)` |
| `.strategy-media img` (`:286`) | `200ms` | `var(--dur-hover)` |
| `.sdg-grid p a` (`:322`) | `200ms` ×2 | `var(--dur-hover)` ×2 |
| `.timeline-sector li` (`:392`) | `.2s` | `var(--dur-hover)` |
| `.pair-card` (`:407`) | `.25s` ×2, `160ms` | `var(--dur-hover)` ×2, `var(--dur-press)` |
| `.js .pair-card.reveal` (`:411`) | `.7s` ×2, `160ms`, `.25s` ×2 | `var(--dur-reveal)` ×2, `var(--dur-press)`, `var(--dur-hover)` ×2 |
| `.pair-media img` (`:418`) | `200ms` | `var(--dur-hover)` |
| `.link-arrow span` (`:424`) | `.2s` | `var(--dur-hover)` |
| `.form-tabs[data-input="pointer"]::before` (`:454`) | `250ms` | `var(--dur-ui)` |
| `.form-tabs button` (`:455`) | `200ms` (and `160ms` if plan 009 ran) | `var(--dur-hover)` (and `var(--dur-press)`) |
| `.field input, .field select, .field textarea` (`:477`) | `.2s` ×3 | `var(--dur-hover)` ×3 |
| `.file-drop` (found during execution) | `.2s` ×2 | `var(--dur-hover)` ×2 |
| `.legal-toc a` (`:550`) | `200ms` | `var(--dur-hover)` |
| `.section-rail` (`:594`) | `300ms` ×2 | `var(--dur-fade)` ×2 (if plan 003 ran, also in `.section-rail.is-shown`; the `visibility 0s linear 300ms` delay becomes `visibility 0s linear var(--dur-fade)`) |
| `.rail-tick` (`:600`) | `250ms` ×2 | `var(--dur-ui)` ×2 |
| `.rail-num, .rail-name` (`:602`) | `200ms` | `var(--dur-hover)` |
| `.rail-name` (`:605`) | `200ms` ×2 | `var(--dur-hover)` ×2 |
| `.js .reveal` (`:637`) | `.7s` ×2 | `var(--dur-reveal)` ×2 |
| `.main-nav li, .main-nav .btn` (`:682` or plan 002's version) | `300ms`, `.2s` (×3 after plan 002), `160ms` (after plan 002) | `var(--dur-fade)`, `var(--dur-hover)`, `var(--dur-press)` — leave `400ms var(--ease-drawer)` |

Note the effective value changes: `.pair-card` hover (`.25s`→`200ms`) and `.main-nav ul a`, which gains an explicit `ease` (it had none; the CSS default is `ease`, so no visual change).

## Repo conventions to follow

- Tokens live in `:root` at the top of `site/css/styles.css`, written like `--ease: cubic-bezier(.2, .7, .2, 1);`.
- Do NOT tokenise choreography values: hero (`700/800/1600ms`), sector hero (`500/600ms`), timeline (`90/300ms` animation), model/roadmap (`600/180/400ms`), strategy card reveal (`500/700/900ms`), closing (`1000/1600ms`), view transitions (`250/450ms`), form feedback (`150/250ms` animations), `.direct-load` photo (`500/1000ms`), `.timeline-sector … 400ms … 450ms`, mobile panel `400ms` — these are bespoke by design.

## Steps

1. Add the five tokens to `:root`.
2. Apply each row of the table. Line numbers may have shifted if other plans ran; find each rule by its selector.
3. Search the file for any remaining `.2s`, `.25s`, `.3s`, `.7s` inside `transition:` declarations; each remaining one must correspond to a row above — if it doesn't, STOP and report it rather than guessing.

## Boundaries

- Durations only. Do NOT change easings, properties, delays or choreography values.
- Do NOT touch HTML/JS.

## Verification

- **Mechanical**: `grep -nE "transition:[^;]*(\.2s|\.25s|\.3s|\.7s)" site/css/styles.css` returns nothing. No console CSS errors.
- **Feel check**: hover links/buttons/cards across homepage, a sector page and contact; press buttons; open the mobile menu; scroll to trigger reveals. Everything should feel identical, except the "complementary system" card's hover colour on sector pages, which is now 50ms quicker. In DevTools → Elements → Computed, confirm e.g. `.btn` transition-duration resolves to `0.2s, 0.2s, 0.2s, 0.16s`.
- **Done when**: all interaction durations come from the five tokens and nothing looks different.
