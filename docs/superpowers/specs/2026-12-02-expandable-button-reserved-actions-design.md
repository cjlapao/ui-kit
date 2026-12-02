# `ExpandableButton reserved` — hold the expanded width so an actions row stops moving

Date: 2026-12-02 · Scope: React only (`react/src/components/ExpandableButton.tsx` + its block in `react/src/styles.css` + the kit-docs pages). `ContentActions` itself is not modified, and the Vue kit is not touched: it has no `ExpandableButton` to give the prop to.

## Problem

`ExpandableButton` is the kit's icon-only control that reveals its label on the
pointer: at rest a circle, on hover a circle plus a label, the row growing from
`grid-template-columns: 0fr` to `1fr` (styles.css:1212-1220). Growth is the
whole idea — until the control sits in a row that shares its width with
something else. `ContentActions` puts its actions in a `flex` row beside the
content (`ContentActions.tsx`, `[&>*]:shrink-0`), so in the header of a card the
label's arrival takes the width out of the title: hovering an action squeezes
the heading, and in a narrow header the title's `truncate` starts cutting
different words depending on where the cursor is. The row reflows under the
pointer, which is the one thing a hover affordance should never do.

## Decision

**A `reserved` prop on `ExpandableButton`** (default `false`) that holds the
expanded width permanently: the control carries the width of its own open state
at rest, so revealing the label changes no size and nothing beside it moves.

```tsx
<ContentActions
  align="center"
  contentClassName="overflow-hidden"
  actions={[
    <ExpandableButton reserved variant="soft" icon="Star" label="Pin agent" />,
    …
  ]}
>
  <h3 className="truncate text-lg font-semibold">Brainstormer</h3>
</ContentActions>
```

Rejected, and why:

- **Overlay the label** (absolute-position it over the row on hover). Keeps the
  row still, but the label then covers the content it belongs to, and a control
  that paints over its neighbours needs its own stacking story. The kit's
  growth model — the `0fr → 1fr` track — exists precisely so the label is
  laid out, not floated.
- **Reserve at the row** (`ContentActions` measuring its actions and holding
  space). The row would have to know a control's open width, which depends on
  the label text, its font, `labelGap`, `labelSlide`, the caller's own
  `className` and `size`. Measured, therefore stale the moment any of them
  changes; and it would only work inside `ContentActions`.
- **A sibling wrapper component** (`<ReservedAction>`). Doubles the API surface
  for something that is a property of the control, and a wrapper cannot render
  the donor as the *same* control — see below.
- **CSS-only reservation** (`grid-template-columns: 1fr` always). The open/closed
  paint model lives on the button's own box (`data-expanded` selects the track,
  the label, the icon motion), so a track that never collapses still leaves a
  control that measures its closed width. The width has to come from something
  that is actually laid out open.

**The room is donated, not measured.** `renderControl(ghost)` (ExpandableButton.tsx:503)
renders the control twice from the *same locals*, and the two sit in one CSS
grid cell (`styles.css:1147-1176`), so the cell is exactly as wide as the open
state because a copy of the open state is standing in it:

```tsx
<span className="eb-reserved" data-label-placement={labelPlacement}
      onMouseEnter={…} onMouseLeave={…}>          // :622-645
  <span className="eb-reserved-ghost" aria-hidden="true">
    {renderControl(true)}                          // the donor: geometry only
  </span>
  {control}                                        // the real button (+tooltip)
</span>
```

Because the donor is the same component with the same props, the paddings, the
glyph box, the font, `labelGap`, `labelSlide` and the caller's `className`
cannot disagree with the control whose space it is holding. That exactness is
the entire reason it is a second render rather than a measurement.

The donor is stripped to geometry:

| On the donor | Why |
| --- | --- |
| `data-expanded="true"` (:523) | The only branch of the open selector list that `:disabled` does not gate, so the donor stays open whatever the real control does. |
| no `data-expand-hover` / `-focus` / `data-hovered` | It must not answer to the pointer or the keyboard, and it must not paint an open state it did not earn. |
| no `.eb-hitbox` | Its hover padding is not a live target. |
| `ref`, `onClick`, `onMouse*`, `onFocus`, `onBlur`, `title`, tooltip, `…restProps` all absent | One control, one name, one tab stop. `id`/`data-*`/`aria-*` from the consumer land on the real button only, so the DOM never has two elements claiming them. |
| `aria-hidden="true"` + `visibility: hidden` | Laid out, painted nothing, unhittable (`pointer-events: none`), unfocusable, out of the a11y tree. `aria-hidden` says the same thing to anything reading the DOM rather than the stylesheet. |

`aria-expanded` on the donor is `true` — it *is* expanded; it is also hidden, so
no assistive technology is asked to read it.

## Interaction rules

- **The lane is the pointer target.** With `reserved` on a pointer mode
  (`hover`, `hover+focus`), `onMouseEnter`/`onMouseLeave` move to the cell
  (:626-639): the whole lane — the reserved tail included — opens the action,
  which is what the space reads as. The button then keeps only the consumer's
  own handlers (`buttonOwnsHover`, :510), because walking from the glyph into
  the room it just opened is not an exit. React's synthetic `mouseleave` walks
  ancestors, so a leave on the button whose `relatedTarget` is inside the cell
  does not fire the cell's leave — and a real pointer over the `pointer-events:
  none` donor reports the cell, so the same rule holds for actual mice.
- `disabled` and `loading` gate the cell's handlers exactly as they gate the
  button's, so a disabled action cannot be opened by its own lane.
- **Everything else is untouched**: focus, the `(hover: none)` touchscreen
  rules, `expandOn="click"`, controlled `expanded`, `always`, and the whole
  `onExpandedChange` reporting contract. A `click` control keeps a cell with no
  hover handlers at all.
- **`labelPlacement` keeps the glyph rooted.** `justify-items` on the cell
  follows it (`:1158-1166`), so the resting circle lands exactly where the
  donor's glyph is. Both `start` and `end` are inline-axis, so RTL needs no
  rule of its own.
- `flex-shrink: 0` sits on the cell, not on the button, because the cell — not
  the button — is now the actions row's direct child. A cell shrunk below the
  donor is a control overflowing its own box.

## The consequence, said out loud

Reserved width is **permanent**: the header's title gives up the full label
width whether or not anyone hovers. `labelGap`, `labelSlide` and the label's own
length all count towards it, so long labels in narrow headers need shorter
labels, not this prop. Both docs pages carry that sentence — a hover affordance
that stops moving is worth the space, but the space is the price.

## Docs

- `ExpandableButtonPage.tsx`: a `reserved` row in `EXPANDABLE_BUTTON_PROPS`
  (every prop the playground can set must be documented —
  `expandableButtonSnippet.test.ts` asserts it).
- `expandableButtonPlayground.ts` + `ExpandableButtonPlayground.tsx`: a
  `reserved` toggle in the reveal group. It must default off, or the at-rest
  snippet test would see a third attribute.
- `expandableButtonStage.ts`: one clause in `stageCaption()` for the reserved
  state.
- `content-actions/examples/ReservedActions.tsx` + a third `ExampleCard`: the
  same header twice — actions that grow, actions that reserved — so the
  difference is the only thing on screen, trade-off included.
- Line citations in both pages were re-anchored after the component grew.

## Validation

- `ExpandableButton.test.tsx` → "reserved width": off-by-default byte identity
  with the pre-change markup; the donor is geometry only (pinned open, no
  hitbox, no consumer `id`/`data-*`/`title`, click on it does nothing, one
  `getByRole("button")` with the accessible name and the `id`);
  `data-label-placement` on both cell and donor; lane hover opens, the
  `collapseDelay` grace applies, and a leave whose `relatedTarget` is the cell
  does not collapse; the consumer's `onMouseEnter` stays on the control; a
  `click` cell has no hover handlers; the tooltip wrapper is the cell's child,
  and the donor has none.
- `ContentActions.test.tsx`: a reserved action leaves the regions and their
  classes alone, puts an `.eb-reserved` cell in the row, and keeps one button in
  the a11y tree.
- `npm --prefix react run lint` (tsc + eslint), `npm --prefix react run build`
  (includes `check-css-contract.mjs` — `eb-` is not a contract prefix, so no
  safelist change), the kit-docs snippet/preview tests.
