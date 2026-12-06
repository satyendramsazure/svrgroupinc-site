# 010 — Remove the hover effect from the non-clickable "Enabling businesses" items

- **Status**: DONE (2026-12-02)
- **Commit**: n/a (project is not a git repository; snapshot of 2026-12-02)
- **Severity**: LOW
- **Category**: Purpose & frequency
- **Estimated scope**: 1 file (`site/css/styles.css`, 2 lines)

## Problem

The six items in homepage section 07 "Enabling businesses" are plain list items, not links:

```html
<!-- site/index.html:270–272 -->
<ol class="enablers">
  <li class="reveal"><span class="num">01</span><h3>Capital &amp; investment</h3><p>Route long-term capital</p></li>
  …
```
yet they react to hover:

```css
/* site/css/styles.css:299–300 */
.enablers li { background: var(--cream); padding: 1.75rem 1.6rem 2rem; transition: background-color .25s; }
.enablers li:hover { background: #FBFAF7; }
```
A hover reaction on something that does nothing when clicked falsely signals interactivity. Purpose: none.

## Target

```css
.enablers li { background: var(--cream); padding: 1.75rem 1.6rem 2rem; }
```
and the `.enablers li:hover { … }` line removed.

## Steps

1. In `site/css/styles.css:299`, delete ` transition: background-color .25s;` from the `.enablers li` rule (keep the rest).
2. Delete line `:300` (`.enablers li:hover { background: #FBFAF7; }`).

## Boundaries

- Do NOT change the `.enablers` grid or the reveal on these items.

## Verification

- **Mechanical**: `grep -n "enablers li:hover" site/css/styles.css` returns nothing.
- **Feel check**: homepage section 07: hovering items changes nothing; items still fade in on scroll.
- **Done when**: the items have no hover reaction.
