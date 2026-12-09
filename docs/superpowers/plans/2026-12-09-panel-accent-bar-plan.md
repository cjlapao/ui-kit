# Implementation plan — Panel `accentBar`

Spec: `docs/superpowers/specs/2026-12-09-panel-accent-bar-design.md` (committed `a1aede3a`)
Branch: `main` (`ui-kit`). Package: `react/` + `common/` (additive only).

## Ground rules

- Colour is `TrueColor` only; the bar's fill is `TRUE_COLOR_DOT_CLASSES[tone]` and
  its width is the shared `SURFACE_EDGE_ACCENT_WIDTH` scale — literal classes, never
  interpolated, so the Tailwind scanner sees every one.
- `ActionPanel`'s public API and rendered classes may not change: the extraction is
  behaviour-preserving, and the existing per-corner table test is the proof.
- No new classes reach the CSS the kit does not already emit — widths come from the
  file the scanner already reads; no safelist work expected, verified by running
  `themeSafelist.test.ts` rather than assuming.
- Commit by explicit pathspec only — never `git add -A`. A concurrent session
  shares this checkout (uncommitted `Popover`/`WorkflowTracker` work).

## Task 1 — `common/theme/Theme.ts`: the shared scale

- [x] `SURFACE_EDGE_ACCENT_WIDTH` (`Theme.ts:1740-1746`) keyed by
      `Exclude<SurfaceCorner, "auto">` with `satisfies`, beside
      `getSurfaceCornerClass`/`getSurfaceCornerRem`.
- [x] `getSurfaceEdgeAccentWidth(corner)` (`Theme.ts:1749-1750`) folds `auto` to
      `DEFAULT_SURFACE_CORNER`, the accessor idiom; its `auto` answer (`w-1`) is
      what `ActionPanel`'s old `auto: w-1` entry already was.

## Task 2 — `react/src/components/ActionPanel.tsx`: consume, don't duplicate

- [x] `AccentGeometry` drops `width`; entries keep `inset`/`reserve`/`peel` only.
- [x] The lookup spreads the corner entry and adds
      `width: getSurfaceEdgeAccentWidth(corner)` (`:236-239`); the
      `?? ACCENT_GEOMETRY[DEFAULT_SURFACE_CORNER]` fallback stays for the rest.
- [x] Existing per-corner table test stays green; a new test asserts every
      `SURFACE_CORNERS` width equals the shared accessor's answer.

## Task 3 — `react/src/components/Panel.tsx`: the prop and the edge

- [x] `accentBar?: TrueColor` on `PanelProps` (`:296-315`) beside `borderColor` /
      `backgroundColor`, presence-is-the-switch JSDoc, `padding="none"` caveat.
- [x] Destructured at `:723`; rendered as the first child of the section
      (`:1379-1389`): `aria-hidden`, `data-accent-bar=""`, `pointer-events-none
      absolute inset-y-0 left-0 z-10 rounded-l-[inherit]`, shared width,
      canonical tone fill.

## Task 4 — `Panel.test.tsx`: the bar's contract (new describe, 34 cases)

- [x] No bar without the prop, across six prop combinations.
- [x] `it.each(TRUE_COLORS)`: geometry classes + `TRUE_COLOR_DOT_CLASSES[tone]`
      verbatim + `aria-hidden`.
- [x] Zero layout delta: bar-vs-bare section classes identical.
- [x] `it.each(SURFACE_CORNERS)` width parity; `auto` ≡ `rounded-md`.
- [x] Coexists with `tone`/`borderColor`/`backgroundColor`/`active` — no hue leaks
      either way.
- [x] Bar survives `loading` and `disabled`; click-through: a press on the bar
      fires the card's `onClick` exactly once.

## Task 5 — Docs and playground

- [x] `panelPlayground.ts`: `hueField("accentBar", "Accent bar", "No bar")` beside
      the other edge hues — empty choice prints nothing.
- [x] `PanelPlayground.tsx`: `accentBar={hueOf(state.accentBar)}`.
- [x] `PanelPage.tsx`: `PANEL_PROPS` row (the snippet guard's
      documents-every-field rule demands it) + an "The accent bar" `ExampleCard`.
- [x] `examples/AccentBar.tsx`: four cards — hue on a plain card, hue against a
      tone, wide-corner weight, clickable click-through.
- [x] `panelSnippet.test.ts`: absent when unset, `accentBar="teal"` when set.

## Gates run

- `vitest run src/components/Panel.test.tsx src/components/Panel.nesting.test.tsx
  src/components/ActionPanel.test.tsx src/theme/themeSafelist.test.ts
  demo/src/kit-docs/components/panel/` → **192 passed**.
- `react: npx tsc --noEmit` → clean. `vue: npx vue-tsc --noEmit` → clean
  (`common/` is shared; the addition is additive and verified from the Vue side too).
- Full React suite: 16,087 passed; the 57 failures sit in clock-driven chart preview
  tests (flaky — pass on re-run) and `dropdownButtonPreview.test.tsx`'s popup
  min-width case, which belongs to the concurrent uncommitted `Popover.tsx`
  `minWidth` work, not to this change.
