# Table sticky columns wear the card they are pinned to

Date: 2026-12-03
Component: `react/src/components/Table.tsx`, `react/src/components/AccessMatrix.tsx` (one comment), `.qa/table-sticky-tone-qa.mjs`, `react/demo/probe/hscroll.tsx`
Status: approved, in implementation

## The ask

A pinned column does not take the table's tone. On a `tonal` or `simple` card in
dark mode the pinned column sits as a grey slab while the rest of the row shows
the tint, and with zebra striping the mismatch appears only on every other row —
which is how the reader noticed it. What was measured on a dark `tonal` amber
card:

```
card    section.ui-surface-fill   color(srgb 0.226 0.167 0.044)   the brown that is there
pinned ::before                   color(srgb 0.226 0.167 0.044)   correct, from the CSS
pinned own class  "bg-white"      oklch(0.205 0 0)               flat grey, from the JS
pinned ::after                    oklch(0.205 0 0)               inherits the cell, paints over
```

## Three decisions, and why

**The cell stops guessing its own background.** A sticky cell has to be opaque —
the grid scrolls beneath it — and the stylesheet already handles that properly:
`.ui-table-sticky-cell::before` fills the box with `--ui-table-sticky-base`, which
is `var(--ui-surface-opaque, …)`, the card's own fill composited to full alpha by
`common/surface-transparency.css`, falling back to white / neutral-900 when the
surface publishes no composite. `::after` sits above it with
`background-color: inherit`, which exists to carry the cell's *own* paint — the
hover fill, or a caller's colour. The bug is that `Table.tsx:1866` hands every
sticky cell `bg-white dark:bg-neutral-900` as that own paint, so the correct
composite is painted over by a guess about a card the `Table` was never told
about. Striped rows escape only because the same code passes `bg-transparent`
there, which is the accidental proof that the class should not be there at all.

**The default becomes "nothing", not a different colour.** The chain at
`Table.tsx:1857-1866` keeps its shape — `isSelected`, `isHighlighted`,
`isStripedRow → bg-transparent` — and the fourth branch resolves to
`stickyBackgroundFn ?? stickyBackground`, with no fallback class when neither is
set. The same change applies to the group-expand spacer at `Table.tsx:1805-1810`,
which carries the identical `bg-white dark:bg-neutral-900` for the same reason.
Opaqueness does not depend on the class: `::before` still fills the box and
`isolation: isolate` still keeps scrolled content from bleeding through, so the
pin stays a pin.

**`stickyBackground` keeps meaning exactly what it says.** A caller who passes a
class still gets it on the cell, and `::after` still carries it — that is the
documented override, and `AccessMatrix` leans on it for its group rows. What
changes is only the documented *default*: the docstring at `Table.tsx:99` stops
promising `bg-white dark:bg-neutral-900` and says the surface the table is
sitting on, composited opaque so scrolled content stays behind it. The
`AccessMatrix.tsx:488` comment that points at "Table's opaque default" is retargeted
with it. `AccessMatrix.test.tsx:127` already asserts the explicit-prop path and is
unaffected.

## What this does not reach

`subtle`, `glass` and `liquid-glass` resolve to high transparency, and
`getSurfaceTransparencyClasses` returns those fills untouched — no
`--ui-surface-color` / `--ui-surface-alpha` pair, therefore no
`--ui-surface-opaque` for the pin to read. Those three keep the white /
neutral-900 base, on a card that may itself be tinted. That is a deliberate
limit of this change, and the split is not how strong the tint is but whether the
variant precomposes it at all: `tonal` and `simple` ask for `transparency: "none"`,
which turns their fill into the variable pair the pin reads, while the three above
ask for `"high"`, which keeps the raw translucent class — measured on dark
`glass/amber`, the card is `oklab(… / 0.15)` and the pin is `oklch(0.205 0 0)`.
Closing that gap means touching the shared theme path every surface in the kit
composes through, and it changes the backdrop behaviour those variants exist to
provide. The harness names the case rather than hiding it — see below.

## Verification

`.qa/table-sticky-tone-qa.mjs` drives the probe (`?wide=1&sticky=1&variant=…&tone=…
&dark=1`) across 7 variants × 3 tones × 2 modes and reads three things off the
first row: the pinned cell's first opaque-or-translucent paint (its `::before`),
a plain cell's first paint walking up to the card, and whether any ancestor
publishes `--ui-surface-opaque`. Colours resolve through a canvas
(`ctx.fillStyle` + `getImageData`), because `oklab()` and `oklch()` defeat a
`rgba()` regex — the first draft of this harness reported Δ0 on every translucent
case, a pass manufactured by not being able to read the colour. Each colour is
then composited over the page background by its own alpha before comparison, and
**match** means the three channels agree within a summed distance of 8. Verdicts
are three-way so the harness cannot pass by silence: match, **mismatch** with both
colours printed, or **known-translucent** — no composite published, both colours
printed, not a green tick.

Component tests in `Table.test.tsx`: a plain sticky cell carries no
`bg-white`/`bg-neutral-900` class and still carries `ui-table-sticky-cell`;
`stickyBackground` still lands on the cell; a selected and a highlighted row each
still put their own class on the sticky cell. The `Table` suites and the existing
`hscroll` battery rerun unchanged, plus a mid-scroll screenshot of a dark
`tonal amber` card with text passing under the pin.
