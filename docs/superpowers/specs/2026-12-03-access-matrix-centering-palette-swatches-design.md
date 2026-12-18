# AccessMatrix polish — headers over their columns, the full palette, swatch pickers

Date: 2026-12-03
Component: `Table` (both kits, alignment fix) + the Access Matrix playground (`react/demo/src/kit-docs/components/access-matrix/`, playground engine)
Status: approved in brainstorming

## The ask

Three reports from the playground, one of which turned out not to exist:

1. **"Some of the cells do not follow the correct tone if the panel is tonal."** — Not reproducible.
   The exact state (tonal card, `tone="emerald"`, marks untouched) was rendered in real headless
   Chromium against the built `dist/index.css`, light and dark, `outlined` and `tonal`: the header
   band rides `bg-{tone}-50`/`dark:bg-{tone}-950`, the fold bands `bg-{tone}-100`/`dark:bg-{tone}-500/20`,
   the count badges/ticks/word cells the 500/400/600 steps — every cell follows the tone. The
   screenshot's grey folds are a stale artifact on the demo page (the kit CSS is imported from
   `dist/index.css`, rebuilt the same morning; a vite server started before that serves the old copy).
   **No component change is made for this item.** If it reappears after a demo restart with a fresh
   load, it returns as its own bug with the exact state.
2. **"The text and marks are not centered with the header title."** — Real, root-caused, fixed here.
3. **"For the playground let's use all of the TRUE_COLORs."** — The three tone knobs (`tone`,
   `checkTone`, `dashTone`) currently offer a hard-coded 8-hue shortlist; they get all 21 hues.
4. **"For selecting them let's use the color swatches."** — The tone knobs render as buttons/select;
   they render the kit's own `ColorSwatches` instead (the user's explicit choice of mechanism).

## Fix 1 — one alignment class per `th` (the real bug)

Chromium's computed styles: an action-column header resolves `text-align: left` while its marks sit
centered. The header label is the only thing in the column that isn't over its cells.

The cause is a Tailwind collision, not a layout mistake. `Table.tsx`'s `headerBaseClasses` hard-codes
`text-left`, and the column alignment adds a second `text-*` utility (`text-center` for
`align: "center"`). Two same-specificity utilities on one element: the stylesheet's emission order —
not the class attribute — decides, and `text-left` wins. The inner `justify-center` flex is a
red herring: its label span carries `flex-1`, so text alignment is what actually centers.

**Fix**: `headerBaseClasses` loses `text-left` in both kits
(`react/src/components/Table.tsx`, `vue/src/components/Table.vue`). The `th` already appends
`getCellAlignment(column.align)`, which returns `text-left` when a column has no `align` — so every
`th` now emits **exactly one** alignment utility: the requested one, or the left default. No other
call site of `headerBaseClasses` exists, and no test in either package asserts `text-left` on a `th`
(verified by grep before writing this line).

This fixes every table in the kit, not just the matrix — the bug lives in the shared header.

## Fix 2 — the full TRUE_COLORS palette on the three tone knobs

`accessMatrixPlayground.ts` replaces the hard-coded
`HUES = ["none", "blue", "emerald", "amber", "rose", "violet", "teal", "slate"]` with
`["none", ...TRUE_COLORS]`, importing `TRUE_COLORS` from `@cjlapao/ui-kit` (precedent:
`colorSwatchesFixture.tsx` already imports it).

- `tone`: `none` + the 21 hues.
- `checkTone` / `dashTone`: keep their leading sentinel (`inherit`, labels "Follow the card — as
  shipped" / "Slate — as shipped"), then `none` + the 21 hues — same shape as today, just wider.

Sentinels keep printing nothing into the snippet (`emit` untouched). `scripts/generate-safelist.mjs`
already emits every `@source` shape for all 21 hues and carries a drift guard against
`common/theme/Theme.ts` — the compiled CSS is verified to contain the classes the matrix emits, so
no CSS work is needed.

## Fix 3 — swatch picker via the kit's `ColorSwatches`

`ColorSwatches` (React kit; `ColorSwatches.vue` exists too) already does the whole job: default
palette `TRUE_COLORS`, `selectable` puts a tone-neutral ring on the chosen dot, each dot is a
`<button aria-label={tone} aria-pressed>`, the group carries `role="group"` + accessible name. No
kit component changes.

- `shared/playground/schema.ts`: the `choice` control union grows `"swatches"`.
- `shared/playground/PlaygroundControls.tsx`: a new branch renders, inside the existing `Control`
  label wrapper:
  - `<ColorSwatches selectable size="sm" colors={hueOptions} value={current hue or undefined} onSelect={(tone) => set(field.id, tone)} />`
  - one **sentinel dot button**: a `size-4` circle with a dashed neutral ring + the sentinel option's
    label, `aria-pressed` when the field currently sits on the sentinel; clicking writes it back.
  The branch splits `field.options` into the option whose value is not a `TrueColor` (the sentinel —
  at most one, first position, which all three tone fields already follow) and the hue options
  (rendered in canonical `TRUE_COLORS` order).
- The three tone fields set `control: "swatches"`. Every other field renders exactly as today.

The engine invariant holds: one control, one state value, one snippet line — the swatches edit the
same `choice` state the buttons did; field ids are unchanged, so the page still counts 20 fields
(the inventory audit is re-run to confirm).

## Tests

- `Table.test.tsx` / `Table.test.ts`: an `align: "center"` column's `th` class carries `text-center`
  and **not** `text-left`; a no-align column's `th` carries `text-left` and not `text-center`.
- Demo access-matrix suites: the tone fields expose all 21 hues (clicking the `rose` dot inside
  `role=group "Colour swatches"` sets the state and the snippet line), the sentinel dot resets to
  the sentinel, and untouched knobs still print nothing.
- Re-run (all with the `TMPDIR=$PWD/../node_modules/.tmp` prefix, from `react/` / `vue/`):
  `AccessMatrix.test.tsx`, `Table.test.tsx`, `demo/src/kit-docs/components/access-matrix`,
  vue `AccessMatrix.test.ts` + `Table.test.ts`, `tsc --noEmit`, `vue-tsc --noEmit`, inventory audit.
- Post-fix the headless Chromium probe re-runs: action `th` computes `text-align: center`,
  resource `th` stays `left`.

## Commits

1. `docs(specs): the Access Matrix centering fix, full palette and swatch pickers` — this file.
2. `fix: let table headers sit over their columns` — both Tables + Table tests.
3. `feat: give the Access Matrix playground the full palette and swatch pickers` — schema +
   controls + playground fields + demo tests + inventory audit.

## Out of scope (known drift, unchanged)

- The Vue matrix's neutral fold band (pre-existing; follow-up ticket suggested earlier).
- `react/demo/src/kit-docs/components/stat-tile/examples/Drilldown.tsx`'s 6 pre-existing tsc errors.
