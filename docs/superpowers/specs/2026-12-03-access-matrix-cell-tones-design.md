# AccessMatrix `checkTone` / `dashTone` — marks that can disagree with the card

Date: 2026-12-03
Component: `AccessMatrix` (react/src/components/AccessMatrix.tsx, vue/src/components/AccessMatrix.vue)
Status: approved, in implementation

## The ask

`AccessMatrix` has one accent lever, `tone`, and it paints everything accent-coloured:
the card surface, the group-header band, the count Badge, the Show-more button — and
the two marks in the action cells. The enabled tick wears the surface's accent
(`text-${tone}-500 dark:text-${tone}-400`) and the disabled dash is hardcoded
`text-slate-300 dark:text-slate-600`. So a rose-tinted roles grid cannot keep its
band and still say "granted" in emerald, and the dash cannot be recoloured at all.

Add two knobs so each mark can pick its own hue: `checkTone` and `dashTone`.

## Two decisions, and why

**Flat tone props, not a `cells` object and not render props.** The kit is
flat-prop-first and the playground/snippet engine maps one field to one attribute;
`Select.fillTone` ("the hue the box's fill wears when it should disagree with
`tone`") is the established precedent for a disagreeing accent. Render props
(`enabledCell`/`disabledCell`) would push the `aria-label`s — the whole reason the
two states survive without colour — into caller hands, and the docs page's
accessibility sections are written around the kit owning those marks.

**Omitted is today, byte for byte.** Both props are optional and their absent
values reproduce the current strings exactly:

- `checkTone` absent → the check resolves through
  `getSurfaceAccentColor(checkTone ?? surfaceTone)`, so it follows the surface
  accent exactly as it does now, `"none"` surfaces included (neutral tick).
  A set `checkTone` routes through `getSurfaceAccentColor` too, so `"none"`
  means neutral — the kit-wide meaning.
- `dashTone` absent → the literal `text-slate-300 dark:text-slate-600`, with no
  interpolation at all (a static class pair next to a dynamic one on the same
  element resolves by emission order, which is the DynamicImg lesson).
  A set `dashTone` interpolates `text-${accent}-300 dark:text-${accent}-600`.

Everything else — group band, sticky-cell hover, Badge, Show-more button — keeps
following `tone`. This is about the marks, not the card.

## Safelist

Nothing to add. `text-{c}-500`, `dark:text-{c}-400`, `text-{c}-300` and
`dark:text-{c}-600` are already emitted for every TrueColor by
`scripts/generate-safelist.mjs` (:113–116, :210–213).

## Surface area

- **React** `AccessMatrix.tsx`: two props on `AccessMatrixProps`; `EnabledCell`
  keeps its `tone` prop and receives the resolved check accent; `DisabledCell`
  grows a `tone` prop and interpolates only when one is set.
- **Vue** `AccessMatrix.vue`: the same two props on `AccessMatrixProps` plus
  `withDefaults` entries (`undefined`, like `emptyState`); `EnabledCell(tone)` /
  `DisabledCell(tone)` signatures.
- **Playground** `accessMatrixPlayground.ts`: two `choice` fields in a new group
  *"The marks in the cells"*, opening at `"inherit"` (the `stickyBackground`
  pattern — `prop: null` + custom `emit`, so inherit prints no attribute);
  `printedAttributes()` gains `checkTone` and `dashTone`.
- **Preview** `AccessMatrixPlayground.tsx`: the two marks' values map into the
  preview props beside `stickyBackgroundOf`, mapping `"inherit"` to omission.
- **Docs** `accessMatrixFixture.ts`: two `ACCESS_MATRIX_PROPS` rows mirroring the
  component docstrings; `AccessMatrixPage.tsx`'s paint section mentions the
  knobs beside the existing "check takes the tone's 500 step" copy.
- **Tests**: React and Vue component tests assert a disagreeing tick
  (`checkTone="emerald"` on a `tone="rose"` card), a recoloured dash
  (`dashTone="violet"`), and that the untouched props keep today's exact
  classes; the snippet test keeps the printed attributes and playground fields
  in lockstep.

## Out of scope

Per-action or per-group tones, custom mark glyphs, any change to the dash's
`aria-label` story or to `Table`'s group-band helpers.
