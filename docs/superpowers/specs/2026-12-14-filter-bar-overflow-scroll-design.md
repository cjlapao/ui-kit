# FilterBar: a filter row that grows into the space, then scrolls

Approved 2026-12-14. Today the bar's filter area takes the room it is given and
re-wraps when it runs out: a crowded bar grows a second row and the chips end up
stacked in a narrow column. Add a second behaviour a consumer can opt into —
search and the applied filters sit together at the left, a new filter lands in
the free space beside them, and when that space is gone the row scrolls
sideways instead of making the bar taller.

## Scope

React kit only — `react/src/components/FilterBar.tsx`, `FilterBar.css`,
`FilterBar.test.tsx`, the documentation page and playground, and a `.qa` layout
probe for the half jsdom cannot see. Vue has no `FilterBar` (same scoping as the
2026-11-20 loader, 2026-11-21 text-filter and 2026-11-23 single-select specs).
Every existing call site — `MemoryFilterBar`, `BacklogTable`, the docs — must
render byte-identical until it asks for the new mode.

## Public API

One prop, one named value:

```ts
export interface FilterBarProps {
  /**
   * How the filter area behaves when the chips outgrow the bar.
   * - `"wrap"` (default) — today's bar: the area re-wraps and the strip grows
   *   a row. The DOM is exactly what it is now: no scroller, no wrapper.
   * - `"scroll"` — one row, always. Search, the Filters caption, the actions
   *   and both slots keep their natural width; the filter area is the only
   *   thing that gives, so a chip lands in the free space beside the search
   *   and, once that is gone, the chip row scrolls sideways.
   * @default "wrap"
   */
  filtersOverflow?: "wrap" | "scroll";
}
```

The two halves are one lever on purpose. A `nowrap` scroller is content-sized by
nature, so "hug the chips, grow into the space, then scroll" is a single
behaviour and not two knobs that can be set against each other.

The root publishes the mode as `data-fb-overflow`, and `FilterBar.css` carries
the whole layout — the file's own header contract says the component ships no
layout for these nodes, and this keeps that true.

`BacklogTable` needs no change: `filterBarProps` is already
`Omit<Partial<FilterBarProps>, "searchProps">`, so the knob arrives through the
type. `MemoryFilterBar` does not surface it — it has no layout opinion to
change.

## Layout model

```
wrap (today)   [search] │ ⧨ Filters  chip chip chip  Name…      [+ Add filter]  3 of 11
scroll         [search] │ ⧨ Filters │▌chip chip chip  Name…   ░░│[+ Add filter]  3 of 11
                                               ↑ ScrollArea, the only thing that shrinks
```

**The strip.** Under `scroll` the root becomes `flex-nowrap`. `leading`,
`.fb-search`, the divider, the Filters heading, `.fb-actions` and `trailing` are
`shrink-0` at their natural width. `.fb-filters` is the single `flex: 1 1 auto`
item. It already owns the free space, so a new chip appears at the end of the
content and eats into that space — the row grows without ever moving the
actions — until nothing is left, and then it scrolls.

**The floor.** The floor belongs to the scroller, not the region:
`.fb-filters-scroll` (the `ScrollArea` frame) gets `min-width:
var(--fb-filters-min)`, `4rem` — about one chip — while the divider and the
heading are `flex: 0 0 auto` beside it. So the region can give everything except
that sliver, and the hint that the row scrolls never disappears. The pinned
groups outside keep their natural size. A consumer container narrower than the
caption plus the floor plus the actions overflows, and that is the consumer's
container being absurd rather than the bar's problem. There is deliberately no
fallback back to wrapping: a layout that changes shape under the user mid-resize
is worse than one that simply runs out.

**Inside the region.** Only the chips and the inline text fields move under the
scroller. The divider and the Filters heading stay outside it: they caption the
region, so a scrolled row never loses its own title, and the heading would
otherwise sit under a fade at `scrollLeft: 0`.

```
.fb-filters                                  .fb-filters
  divider · heading · chips · text fields      divider · heading
                                                 └ ScrollArea → viewport → .fb-chip-row
```

`.fb-chip-row` is a real node (`display: flex; flex-wrap: nowrap; align-items:
center; gap: var(--fb-gap)`) holding `FilterChips` (still `display: contents`)
and `.fb-text-fields`. The empty-selection message is chip-row content and
scrolls with the row. `ScrollArea` runs `horizontal` with `vertical={false}`, so
the vertical axis and its bar lane never appear.

Wrap mode keeps exactly today's DOM — no scroller, no `.fb-chip-row`, no new
class — per the house rule that every new pixel is opt-in.

## Overflow affordance, motion, keyboard

**The fade.** The viewport carries `data-fb-scroll`, reporting where the row
stands rather than what is painted: `"start"` (at the beginning), `"end"` (at the
end), `"both"` (somewhere in between) and `"fit"` (nothing to scroll). It is
written from a scroll listener plus a `ResizeObserver` on the scroller's content,
attached to the element `ScrollArea` already hands over through `viewportRef` —
the same route `DiagramFlow` takes to its own viewport. `FilterBar.css` masks the
right edge at `start` and `both`, the left edge at `end` and `both`, and nothing
at `fit`. The depth is `SCROLLAREA_MASK_FADE_PX`, the constant `ScrollArea`
exports, so the bar's fade and the kit's own are the same 24px.

`ScrollArea`'s own `mask` stays off. It fades both ends for as long as the axis
overflows, which would leave the Filters heading under a permanent left fade at
rest and read as a bug.

**The thumb** is `ScrollArea`'s default `variant="auto"` — thin, on hover and
while scrolling, gone when idle. An overlay bar costs no layout lane, so the
strip measures identical whether or not the row scrolls, which is the same
promise the bar already makes about its skeleton.

**An arriving chip.** When a chip id appears that was not there last frame, the
row scrolls it to `nearest` on the inline axis after layout: the filter you just
added is on screen. Nothing scrolls when the row already fits, and a chip removed
in the same commit — which stays mounted a beat to collapse — never drags the
row. `scrollIntoView` is not used: it may scroll an ancestor, and the bar has no
business moving the page. The row's own `scrollLeft` is set instead, smooth under
normal motion and instant under `prefers-reduced-motion`, which is also what the
existing `@media` block already demands of the chip transitions.

**Keyboard.** `ScrollArea` puts the viewport in the tab order only while it
actually overflows, and a focused viewport takes arrows, Home and End natively.
The chips stay buttons, so Tab reaching one lets the browser scroll it into view
for us. The fade is decoration: `aria-hidden`, no role, nothing announced — the
bar's own `role="group"` already carries the Filters name.

## What it must not disturb

- **The skeleton contract.** `.fb-filters` stays mounted, hidden and inert under
  `loaderType="skeleton"`, and so does the scroller inside it: the scroll
  position and any half-typed text filter survive a refetch, exactly as the
  typed query already does.
- **Search expansion.** Opening the field to 22rem squeezes the filter area to
  its floor and back with its scroll position untouched.
- **Inline text filters.** The 14rem field is one more `shrink-0` item in the
  row, so focusing it — or a chip's label jumping to it through
  `textFieldRefs` — lets the browser bring it into view.
- **The exiting chip's gap.** `.fb-chip[data-exiting="true"]:last-child` hands
  its gap back so unmount is geometrically a no-op. Inside `.fb-chip-row` the
  trailing `.fb-text-fields` can be the real last child; the arithmetic stays
  right, because where a neighbour exists the gap is real and must be handed
  back. The probe measures this rather than trusting it.
- **The chip FLIP.** It compares `getBoundingClientRect().left` between frames.
  Measured against the viewport, scrolling the row looks like every chip having
  slid, and the bar animates chips nobody touched. It has to store and compare
  `left + viewport.scrollLeft` — a position in the scroll content, invariant
  under scrolling — and it keeps measuring on every commit as it already does.
- **The popup.** `Menu` is a portal and never sees any of this.

## Validation

`FilterBar.test.tsx` gains a `filtersOverflow="scroll"` block covering the jsdom
half:

- the default renders no `[data-slot="scrollarea"]` node and no `.fb-chip-row`
  at all, so wrap mode is provably untouched;
- in scroll mode the chips and `.fb-text-fields` sit inside
  `[data-slot="scrollarea-viewport"]` while the divider and the Filters heading
  sit outside it;
- the empty-selection message is inside the row;
- the region — scroller included — stays mounted and inert under the skeleton;
- a chip arriving past the edge calls `scrollTo` on the forwarded viewport, and
  under `prefers-reduced-motion` it is instant;
- a chip leaving does not scroll;
- the FLIP's stored position accounts for the viewport's `scrollLeft`, so a
  scroll alone produces no `element.animate` call.

`.qa/filterbar-overflow-qa.mjs` covers what jsdom cannot: Playwright against the
demo at `QA_W=1680` (below that the playground itself wraps, a false lead already
recorded in `Learnings.md`), bounded by `timeout 200`. The assertions are the
strip's height being identical at one chip and at twelve; the actions' `right`
never moving as chips are added; the filter area never measuring under its
floor; the fade's `data-fb-scroll` following the scroll position; a chip added at
full width landing inside the viewport's own rect; and an exiting chip leaving no
gap behind. The stylesheet must be rebuilt first
(`npx @tailwindcss/cli -i ./src/styles.css -o ./dist/index.css`) — the demo
`@import`s `dist/index.css`, and a stale build makes a layout probe lie.

Documentation, the four surfaces a pass-through prop owes:

- `FilterBarPage`'s `FILTER_BAR_PROPS` gains the row with both meanings;
- the playground gains a `filtersOverflow` two-way control in the Behavior group,
  with its `filterBarFixture` accessor and a `filterBarPlayground` line, printed
  only when it is not the default;
- `filterBarStage` gains a caption clause that says only what the state decides —
  one row that scrolls, versus the strip growing a row;
- `filterBarPreview.test.tsx` proves the knob reaches the component.

## Alternatives considered

- **Native `overflow-x-auto` with `THIN_SCROLLBAR_FIELD`** — the `ContentActions`,
  `Tree` and `FileTree` precedent, and fewer nodes. Rejected: a classic
  scrollbar reserves its lane, so the strip grows a few pixels at the exact
  moment it starts scrolling, against a bar whose loading story is "same shape
  from the first frame to the last"; and the keyboard-scrollable viewport and its
  focus ring would be rebuilt by hand.
- **Making `ScrollArea`'s `mask` position-aware** — better for every consumer of
  `mask`, but it edits a component with tests across the kit to serve one row of
  one bar. The fade is a bar-level detail and lives in the bar's own contract.
- **Two props, `filtersSizing: "fill" | "fit"` and `filtersOverflow: "wrap" |
  "scroll"`** — allows a content-hugging row that still wraps, but nobody
  described wanting that, and it multiplies the combinations the docs and the
  playground have to prove. Rejected for one lever.
- **Scrolling the whole strip, search and actions included** — one scroller, the
  simplest DOM, but the magnifier and Add filter can both slide off the bar that
  is supposed to be always usable. Rejected: the pinned ends are the point.
- **The whole region scrolling, caption included** — one box instead of two, but
  a scrolled row loses the heading that says what it is. Rejected.
- **No floor** — hands every pixel to the pinned groups, and lets the bar end up
  showing no trace at all of the filters that are applied. Rejected.
- **Scroll-to-end on any chip change** — a simple rule that yanks the row around
  while someone is reading it. Rejected for scroll-on-arrival only.
