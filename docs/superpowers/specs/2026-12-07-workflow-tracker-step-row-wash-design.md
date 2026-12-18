# WorkflowTracker step-row wash and active title tint — design

Date: 2026-12-07
Components: `react/src/components/WorkflowTracker/`

## Problem

In the expanded rail a step row has no interaction paint at all:

- **Hover** is collapsed-only. `hover:bg-neutral-100 dark:hover:bg-white/5` is
  applied behind the `collapsed &&` guard on both the button and the read-only
  row (`WorkflowTimeline.tsx:674`, `:691`), so an expanded row — the one the
  reader actually reads and clicks — does nothing under the pointer.
- **The active step** is marked by copy weight only: `font-semibold
  text-neutral-900 dark:text-white` on the label (`:628`) plus
  `aria-current="step"` on the `li`. The accent marker bar is collapsed-only
  too (`:709`), so in the state where the list is fully visible the selected
  row — the one whose details card is open beside it — is the only row that
  still looks like every other row.

The hue of both states should follow the accent, and each should be
overridable. `accentColor` itself stays untouched: it still paints the nodes,
the progress bar while steps are outstanding, the running spinner, the
running-row wash, the selection marker and the quick-action tint.

## API

Two props on `WorkflowTrackerStyleProps` (`chrome.ts`), the shared styling
contract the composite and every standalone part already reads, mirrored on
`WorkflowTrackerProps` (`types.ts`) the way `autoProgressTone` is:

```ts
/**
 * Wash behind an expanded step row while the pointer is over it.
 * "auto" follows `accentColor`; any TrueColor overrides the hue.
 * @default "auto"
 */
stepHoverColor?: TrueColor | "auto";
/**
 * Hue the active step's title is tinted with — the one the data names and the
 * details card is showing. The row is left to `stepHoverColor`.
 * "auto" follows `accentColor`.
 * @default "auto"
 */
stepActiveColor?: TrueColor | "auto";
```

`TrueColor | "auto"` with `@default "auto"` is the kit's existing shape for
this exact idea (`CondensedStepper.dashColor`, `NetworkGraph.gridTone`,
`knowledge/*` `controlsTone`), and it resolves the same way —
`value === "auto" ? accent : value`. Declaring them on the style contract, not
on the composite, is what keeps a standalone `<WorkflowTrackerRail collapsible />`
pixel-identical to the same rail inside `<WorkflowTracker>`.

**One wash, one tint.** The pointer's rung is a background; the active step's
rung is its title. The first cut washed the whole row in `stepActiveColor`, and
on the stage it read as a second panel — a fill the size of the list, on a row
that already carries its status hue in the node, the badge and the details card
beside it, so a `failed` step opened for inspection arrived wearing its status
twice over. Selection is a state of the data, so it rides the word that names
the step; the row is left to the pointer alone.

The collapsed 9×9 disc keeps today's neutral tile (a test pins
`hover:bg-neutral-100 dark:hover:bg-white/5` on it). This feature is scoped to
the expanded list; the collapsed one already carries the accent in its
selection marker.

## The two rungs — `surfaces.ts`, beside `getRowHighlight`

```ts
export const resolveRowHue = (
  value: TrueColor | "auto",
  accent: TrueColor,
): TrueColor => (value === "auto" ? accent : value);

/** The pointer's background, on a row that can be clicked. */
export const getRowHover = (hue: TrueColor, translucent: boolean): string => …

/** The copy the active step's title wears. */
export const getActiveTitleTint = (hue: TrueColor): string => …
```

| state | solid card | glass card |
| --- | --- | --- |
| hover (row) | `hover:bg-{hue}-50 dark:hover:bg-{hue}-500/15` | `hover:bg-{hue}-100/70 dark:hover:bg-{hue}-500/15` |
| active (title) | `text-{hue}-800 dark:text-{hue}-300` | the same pair — ink, not fill |

- The hover rung is Tree's `soft` hover, hue and all, and it is the only
  background an expanded row ever paints. The running sub-step row inside the
  details card keeps its own `getRowHighlight` wash, which is paler — a sub-step
  should not out-paint the step that carries it.
- The title pair is Tree's `soft` **selected** copy: `{c}-800` on a white card,
  `{c}-300` on a dark one, the kit's tested recipe for hue-bearing words at
  14px. It is also why Tree's selected *wash* is not copied here — Tree carries
  selection in that copy and lets its fill stay fainter than its hover rung
  (`dark:bg-{c}-500/10` against `500/15`), a trade available only to a component
  whose row does not have to say it is selected on its own.
- Glass gets the alpha hover for the reason already written at the top of
  `surfaces.ts`: an opaque tint on a see-through card reads as a hole punched in
  the glass. The title does not change with the card, because it is ink.
- Every shape above is already declared in `scripts/generate-safelist.mjs` —
  Tree's `soft` rows and the Combobox row wash emit them. **No safelist
  change.** Because both rungs are built with template literals, they are
  verified two ways: `WorkflowTracker.test.tsx` asserts the emitted classes,
  and both getters join the walk in `themeSafelist.test.ts` so a retuned rung
  whose shape was never declared fails the build instead of painting nothing.

### Placement

The rungs go on the row's own element — the `row` the timeline builds as a
`<button>` when the list selects and a plain `<div>` when it does not —
which is what makes the paint stop at the row: quick actions and the nested
sub-step box are siblings in the `li`, not children of the row, so they stay
outside the wash. The expanded row gains a bleed so the tint is not flush
against the label — `px-2 py-1 -mx-2 -my-1 rounded-lg`, net-zero layout
movement, comfortably inside the list's own `px-5` so nothing reaches the
scroller's clip — plus `transition-colors`, so the wash arrives as a fade and
not a flash. The connector stays absolutely positioned against the `li` and
paints above the row's background, so the line is never cut.

## Three deliberate edges

1. **The two rungs are on different elements, so the active row answers the
   pointer too.** The wash belongs to the row and the tint to the span inside
   it, which is what lets a selected row hover like any other: they cannot
   fight over one element's `background-color`, and the pair — `{c}-800` copy on
   a `{c}-50` fill — is the combination Tree already ships and tests.
2. **A read-only row does not invite the pointer.** The hover rung goes only on
   rows that actually select: `onStepSelect` present. Without a click handler
   the row is a `<div>` describing the pipeline, and a hover wash would
   advertise an interaction it does not have. The title's hue still arrives on
   the active one — it is a state of the data, not an affordance.
3. **`"neutral"` is not a tint.** With `accentColor="neutral"`, or an explicit
   `stepHoverColor="neutral"`, the hover rung falls back to the kit's neutral
   tile — `hover:bg-neutral-100 dark:hover:bg-white/5`, the classes the collapsed
   disc already uses — because `bg-neutral-50` on a white card is invisible; Tree
   made the same call when the generated hue step tinted rows nobody had tinted.
   A neutral `stepActiveColor` tints nothing at all: the title keeps its resting
   copy, so the bold weight and the details card beside the list are the signal.

Disabled rows emit no hover rung at all — they are `pointer-events-none` and an
existing test asserts their class list carries no `hover:`.

`loading` and the empty state never reach the list, so neither can paint a
wash.

## Tests

`WorkflowTracker.test.tsx`

- `resolveRowHue` / `getRowHover` / `getActiveTitleTint` units: `auto` → the
  accent's classes; `"violet"` → violet classes; `neutral` → the tile and the
  resting copy; the translucent hover differs from the solid one.
- Expanded row carries `hover:bg-blue-50 dark:hover:bg-blue-500/15` by default;
  `stepHoverColor="violet"` replaces the hue and leaves no `blue` behind.
- The active step's title carries `font-semibold text-blue-800
  dark:text-blue-300`, and its row carries the hover rung with no fill of its
  own; `stepActiveColor="violet"` moves the title and nothing else.
- An unselected title keeps `text-neutral-700` and never picks up the tint.
- A row with no `onStepSelect` carries no `hover:` rung; the active step's title
  is tinted whether or not the row selects.
- A neutral accent leaves the title in its resting copy, bold alone.
- A see-through card (`variant="glass"`) emits the alpha hover; the title pair
  is the same one.

`WorkflowTrackerParts.test.tsx`

- The standalone rail washes its rows and tints its active title in the accent
  when left alone, and its rows and titles come out class-for-class identical to
  the composite's with each prop overridden — the contract that keeps the parts
  and the composite identical.
- The collapsed disc still has `hover:bg-neutral-100` and no hue in it.

`themeSafelist.test.ts`

- `getRowHover(tone, false)`, `getRowHover(tone, true)` and
  `getActiveTitleTint(tone)` join the walk, so every rung the theme can compose
  for all 21 hues is checked against the built stylesheet. No generator change was needed — the shapes already ship — which
  is exactly what the walk is for: retune a rung later and the missing shade
  fails the build instead of silently painting nothing.

## Docs

- Two prop-table rows beside `accentColor`/`autoProgressTone` in
  `workflowTrackerFixture.tsx`, each saying what it paints, that `"auto"`
  follows the accent, and that the active row is the one the details card is
  showing.
- Two `choice` controls in the playground's palette group: `auto — follows the
  accent` plus the 21 hues, `docDefault: "auto"`, registered in `PLAIN` and in
  `printedAttributes()` so the Code view can print them and
  `workflowTrackerSnippet.test.ts` treats `auto` as the default it must not
  print.
- Both are gated `when` the preset has steps: on `empty` there is no row to
  hover, and the page's own rule is that a control that cannot move anything
  stays off the panel.
- Two preview tests drive the stage itself: left alone, the row's wash and the
  active title both arrive in the accent; choosing a hue moves each and leaves
  the old hue off it; the knobs disappear on the `empty` preset.

## Revision — the active rung moved to the title

The first build of this feature washed the active step's whole row
(`bg-{hue}-100 dark:bg-{hue}-500/25`, `bg-{hue}-100/80` on glass). On the stage
the fill outranked the rest of the rail: the row is the largest thing in the
list, and that row already wears its status hue in the node, the badge and the
card beside it. The active rung is now the step's own word — bold and tinted —
and the hover rung, freed of the one-element conflict that had kept the active
row out of it, is emitted on every row that can be clicked.
