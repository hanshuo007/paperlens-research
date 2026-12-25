# PaperLens Workspace Rules

## Mandatory Frontend Design System Workflow

Whenever creating, refactoring, or modifying any frontend UI, layout, stylesheet, or React component in this repository:

1. **Read First**: Read [DESIGN.md](./DESIGN.md) and activate the `paperlens-design-system` skill (`.agents/skills/paperlens-design-system/SKILL.md`).
2. **Token-Only Styling**: Use only semantic CSS variables defined in `src/styles/tokens.css` for colors, spacing (`--space-*`), radii (`--radius-*`), typography (`--text-*`), control heights (`--control-*`), and shadows. Do not introduce arbitrary pixel values or mismatched design systems.
3. **Standard Breakpoints Only**: Use only Material Design 3 standardized breakpoints: `max-width: 1023px`, `max-width: 839px`, and `max-width: 599px`.
4. **Minimal Editorial Discipline**: Keep the interface clean — prefer typography and whitespace over decorative icons, emojis, heavy gradients, or glowing shadows.
5. **Mandatory Visual Verification**: After `npm run typecheck` and `npm run build` pass, render and inspect both Desktop (`1440×900`) and Mobile (`390×844`) screenshots before reporting completion. Fix any alignment, spacing, overlap, contrast, or overflow issues automatically.
