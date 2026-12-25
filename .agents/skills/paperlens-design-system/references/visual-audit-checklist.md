# PaperLens Visual Audit Checklist

Use this checklist when inspecting rendered Desktop (`1440×900`) and Mobile (`390×844`) screenshots.

## 1. Token & Breakpoint Compliance
- [ ] All spacing values come from `--space-*` (4px base grid, optical `2px`/`6px` only).
- [ ] All corner radii come from `--radius-*`.
- [ ] All `@media` queries use only `1023px`, `839px`, or `599px`.
- [ ] Zero competing accent hues or unapproved gradients.

## 2. Layout, Alignment & Whitespace
- [ ] Horizontal gutters are balanced (`24px` desktop, `16px` mobile).
- [ ] Cards in the same row share equal heights and aligned internal baselines.
- [ ] Standalone search homepage (`#/`) keeps search, hot tags, featured dock, and footer cleanly inside a single viewport with zero catalog clutter.
- [ ] Typography maintains clear hierarchy: Display H1 → Section H2 → Card H3 → Body → Meta.
- [ ] Numeric KPIs, scores, and citation counts align cleanly with `tabular-nums`.

## 3. Mobile Adaptation (`390×844`)
- [ ] Zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
- [ ] Floating action dock on Paper Showcase sits cleanly **above** the mobile bottom navigation bar with visible clearance.
- [ ] Primary interactive buttons and search input feel comfortable to tap (avoid cramped text wrapping).
- [ ] Complex modules (constellation SVG, formula tokens, architecture pipeline, filter sidebar) scroll or wrap gracefully without cutting off content.

## 4. Dual-Theme Parity & Runtime Health
- [ ] Both Light (Warm Paper `#faf9f6` + Cobalt `#2145d6`) and Dark (Matte Carbon `#0d0e11` + Periwinkle `#7b9cff`) pass comfortable contrast.
- [ ] Theme toggle switches instantaneously without white-on-light or dark-on-dark flash.
- [ ] Zero console errors and zero failed (`>= 400`) network requests.
