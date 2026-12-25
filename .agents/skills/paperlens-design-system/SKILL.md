---
name: paperlens-design-system
description: >-
  Enforces PaperLens's unified Design System (Apple HIG clarity, Fluent 2/Carbon 4px spacing scale,
  Material Design 3 breakpoints, Atlassian token-only discipline) and runs mandatory Desktop + Mobile
  visual screenshot audits. Use whenever creating, editing, styling, or reviewing any frontend page,
  component, or CSS file in this workspace.
---

# PaperLens Frontend Design System Skill

Follow this runbook for every UI or CSS change in PaperLens.

## Step 1: Load Authoritative Spec
1. Read `DESIGN.md` at the repository root.
2. Read `src/styles/tokens.css` to confirm exact variable names before writing CSS or inline styles.

## Step 2: Implement Using Strict Tokens
1. **No arbitrary magic numbers**:
   - Spacing → `var(--space-05)` .. `var(--space-16)` (4px Fluent 2 / Carbon scale; `2px`/`6px` only for optical alignment).
   - Radii → `var(--radius-xs)` .. `var(--radius-pill)`.
   - Font sizes → `var(--text-xs)` .. `var(--text-display)`.
   - Controls → `var(--control-sm)` / `--control-md` / `--control-lg` / `--control-search`.
   - Colors → Semantic tokens only (`--bg`, `--surface`, `--ink`, `--muted`, `--brand`, `--stroke`, `--divider`). Never hardcode competing palettes.
2. **Breakpoints (Material Design 3 only)**:
   - `@media (max-width: 1023px)` — Expanded → Medium
   - `@media (max-width: 839px)` — Medium → Compact nav switch
   - `@media (max-width: 599px)` — Compact mobile (`16px` gutter, single-column stack, zero overflow)
3. **Tabular numerals**: Apply `font-variant-numeric: tabular-nums` to all metrics, scores, citation counts, and timers.
4. **Minimalism**: Do not add decorative icons, emojis, rainbow gradients, or redundant badges where clean typography suffices.

## Step 3: Build & Typecheck
Run:
```powershell
npm run typecheck; npm run build
```
Fix all TypeScript or Vite warnings/errors before visual auditing.

## Step 4: Desktop & Mobile Visual Audit
Launch the dev server (or target the live URL) and inspect rendered screenshots across both viewports:
1. **Desktop (`1440×900`)**: Homepage (`#/` Light + Dark), Explore (`#/explore`), Paper Showcase (`#/paper/1706.03762`).
2. **Mobile (`390×844`)**: Homepage (`#/`), Explore (`#/explore`), Paper Showcase (`#/paper/1706.03762`).
3. Verify every item in [Visual Audit Checklist](./references/visual-audit-checklist.md).
4. **Auto-fix loop**: If any clipping, horizontal overflow (`scrollWidth > innerWidth`), overlap (e.g., floating dock vs mobile bottom nav), contrast failure, or misalignment appears, fix the stylesheet, rebuild, and re-screenshot until every check passes cleanly.
