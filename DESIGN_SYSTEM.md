# TambeOS — Design System (`DESIGN_SYSTEM.md`)

## 1. Typography & 2+1 Font Rule
- **Display**: `Outfit` (section headings, KPI numerals, workspace titles).
- **Body**: `Plus Jakarta Sans` (forms, tables, prose), with dark-mode optical tracking compensation (`+0.005em`).
- **Monospace / Identifiers**: `JetBrains Mono` (SKUs, invoice references, workflow run counts, audit actions).
- **Tabular Discipline**: All currency amounts, invoice figures, and counts apply `tabular-nums`.

## 2. Liquid Glass, Glassmorphism & Rounded Geometry Tokens
- **60-30-10 Allocation**: Neutral slate/obsidian canvas (`#EDF4FF` light / `#020612` dark) layered with multi-focal luminous radial glow washes (`--ambient-glow-interactive` pointer-reactive halo, `--ambient-glow-primary` crown/orb washes, `--ambient-glow-secondary`, `--canvas-radial`), selective `.glass-surface` / `.glass-elevated` / `.glass-subtle` translucent panels with crisp multi-rim specular reflections (`--glass-highlight`, `--glass-inner-rim`, `--glass-inner-edge`, `--glass-bottom-bounce`, `--glass-sheen`) and dynamic hover glow response, plus focused Royal Blue (`#1D4ED8`) primary actions.
- **Graceful Fallbacks & Mobile Tuning**: `@supports not (backdrop-filter: ...)` opaque surface fallback and reduced mobile blur intensity (`14px`–`18px` below `768px`).
- **Radius Geometry Scale**: Standardized tokens `--radius-sm` (`10px`), `--radius-md` (`14px`), `--radius-lg` (`18px`), `--radius-xl` (`24px`), enforcing nested inner-radius parity.
- **Dual-Theme Support**: `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css` plus `localStorage` persistence (`tambeos_theme`) in `src/utils/theme.ts`.
- **Semantic Status**: Success (`emerald`), Warning (`amber`), Error (`red`) always paired with explicit text labels (no hue-only signaling).

## 3. Motion System & Reduced Motion
- **iOS-Fluid Compositor Curves**: `--ease-os-settle` (`cubic-bezier(0.22, 1, 0.36, 1)`), `--ease-os-spring` (`cubic-bezier(0.32, 1.24, 0.56, 1)`), `--ease-ios-sheet`, and sub-250ms transition budgets (`160ms`–`240ms`, plus smooth `320ms` theme cross-dissolve) animating GPU-composited `transform` and `opacity` only (`os-view-enter`, `os-dialog-enter`, `os-backdrop-enter`, `os-interactive-btn`, `os-interactive-card`).
- **Accessibility**: `@media (prefers-reduced-motion: reduce)` suppresses animations, transforms, pointer glow updates, and smooth scrolling automatically.

## 4. Navigation & Smooth Data Transactions
- **Top Bar Contract**: Single-row 3-zone header (Wordmark — 5 nav links — 1 primary CTA).
- **Command Palette (`Ctrl/Cmd + K`)**: Keyboard-accessible dialog (`role="dialog"`, `aria-modal="true"`) for instant module jumps, exports, theme switching, and universal search.
- **Transaction Safety**: Deferred search (`useDeferredValue`), geometry-matched skeleton loading, and `busyAction` duplicate-submission locks ensure confirmed backend writes before celebratory feedback.
- **Zero-Pill Discipline**: Static metadata rendered as clean unboxed text with `·` separators; single-level card elevation with hairline dividers.
