# `ContentActions actionsWidth="stable"` — one label's room, held once for the whole actions row

Date: 2026-12-02 · Scope: React only (`react/src/components/ContentActions.tsx`, `ExpandableButton.tsx`, their block in `react/src/styles.css`, a new internal coordinator, and the kit-docs pages). The Vue kit has no `ExpandableButton`, so nothing is ported.
Supersedes: `2026-12-02-expandable-button-reserved-actions-design.md`. That document's mechanism — a control donating its own open width permanently — is removed here, so this file replaces it rather than amending it.

## Problem

`ExpandableButton` is the kit's icon-only control that reveals its label on the
pointer: at rest a circle, on hover a circle plus a label, the row growing from
`grid-template-columns: 0fr` to `1fr` (styles.css:1272-1277,:1333). Growth is the whole
idea — until the control sits in a row that shares its width with something else.
`ContentActions` puts its actions in a `flex` row beside the content
(ContentActions.tsx:37-58), so in the header of a card the label's arrival takes
width out of the title: the description's line count depends on where the cursor
is, and `truncate` starts cutting different words. A hover affordance that moves
the layout under the pointer is the one thing it should never do.

The first fix — `reserved` on the control, each one holding its own open width —
traded that for a worse problem. Three actions holding three labels is the width
of the fully expanded row: the icons stranded a label's width apart in the middle
of the card, and the reveal had nothing left to reveal. The expandable control
earns its keep precisely because only one of them is ever open; a mode that bills
for all of them at rest deletes the reason to use it.

What the row actually owes the content is not `Σ openᵢ` but **the closed widths
plus one label** — the room for the widest single reveal, held once, whatever the
pointer is doing.

## Decision

**A row-level mode: `ContentActions actionsWidth?: "auto" | "stable"`** (default
`"auto"`, so nothing changes for existing callers). With `"stable"` the actions
region holds a fixed width equal to the actions at rest plus the room one reveal
needs, and no control carries any reservation of its own.

```tsx
<ContentActions
  align="center"
  actionsWidth="stable"
  actions={[
    <ExpandableButton variant="soft" icon="Pencil" label="Edit agent" />,
    <ExpandableButton variant="soft" icon="Copy" label="Duplicate agent" />,
    <ExpandableButton tone="danger" icon="Trash" label="Delete agent" />,
  ]}
>
  <h3 className="truncate text-lg font-semibold">Brainstormer</h3>
  <p className="line-clamp-3 text-sm text-slate-500">{summary}</p>
</ContentActions>
```

Decided with the requester, and what was rejected:

- **Anchor: the label stays beside its own icon.** Actions after the revealed one
  slide inside the fixed row; the row's own box never moves. Rejected:
  a trailing readout slot (the label would no longer sit with the control it names)
  and overlaying the label on its neighbours (the revealed name would cover the
  actions you reach for next). Which actions slide, and which way, follows from
  where the room is parked — see the room's side below: with the room packed ahead
  of the cluster, it is the actions *before* the revealed one that slide, and the
  revealed control keeps the trailing edge it had at rest.
- **The row is pinned, and packing places the room.** Amended twice during
  implementation, at the requester's ask. The room first sat behind the cluster, so a
  stable row's icons sat a label in from the edge every other element in the card
  hugged and the two rows in the comparison example stopped reading as the same
  component; it then moved to the row's leading edge as a `padding-inline-start` that
  shrank as the label grew. Both were measured in a browser and the second failed:
  two transitions cancelling each other hold only while both clocks agree, and a
  second hover arriving while the first label is still closing restarts the padding's
  clock and not the label's — up to 4px of the description, on the hover a reader
  actually performs. What ships pins the row instead, at `restingSpan + pool`, and
  packs the children `safe flex-end`, so the room is not a length anything animates
  but the gap between the row's box and the cluster inside it. Rejected: keeping the
  room in padding on either edge (a second clock, and the failure above);
  `justify-content: flex-end` with no pin (a content-sized row is exactly as wide as
  its content, so packing changes nothing — the icons just travel with the reveal);
  and `margin-inline-start` on the row (same look, but the row's border box breathes
  by Δ while the margin compensates, so any background or ring a caller puts on the
  row moves). The consequence is forced rather than chosen: with the box pinned,
  something has to absorb a reveal's Δ inside it, and that something is the position
  of every action ahead of the reveal — each slides along the row by Δ while the
  reveal's own trailing edge stays put. `labelPlacement="before"` is the placement
  this pairing was made for: the label grows toward the free end and the reveal's own
  icon stays exactly put.
- **The number is measured by the row**, not declared by the author. A
  `min-width` in `rem` is a guess that goes stale with every label, locale and
  font change — and it is wrong in both directions: too small reproduces today's
  reflow, too large buys back the dead space in the screenshot.
- **The measured room carries a caller-settable margin.** `reserveMargin` is a
  percentage of headroom on `max Δᵢ` — **ten by default**, clamped to 0–100, so
  `reserveMargin={0}` is the exact fit and `{100}` at most doubles one label's room.
  Decided with the requester: the room is read once in a layout effect and then trusted
  for the life of the row, and the ways it can turn out short — a webfont landing after
  that reading, a browser zoom, a label a hair wider than the donor pair measured — are
  precisely the ways a pinned box becomes an overflowing one, which is the one failure
  this mode cannot absorb. Rejected: deriving the headroom from the font size (still a
  guess, and an unhonest one — the caller is the one who knows what fonts they ship),
  and expressing it on the CSS side as `calc(var(--ca-pool) * 1.1)` (the same arithmetic
  written in two languages, with a percentage arriving disguised as a length). It lands
  on the pool alone: `deltaOf` stays the raw Δ, so the label is never stretched by a
  number nobody measured.
- **The measured room carries a caller-settable margin.** `reserveMargin` is a
  percentage of headroom on `max Δᵢ` — **ten by default**, clamped to 0–100, so
  `reserveMargin={0}` is the exact fit and `{100}` at most doubles one label's room.
  Decided with the requester: the room is read once in a layout effect and then
  trusted for the life of the row, and the ways it can turn out short — a webfont
  landing after that reading, a browser zoom, a label a hair wider than the donor pair
  measured — are precisely the ways a pinned box becomes an overflowing one, which is
  the one failure this mode cannot absorb. Rejected: deriving the headroom from the
  font size (still a guess, and an unhonest one — the caller is the one who knows what
  fonts they ship), and expressing it on the CSS side as `calc(var(--ca-pool) * 1.1)`
  (the same arithmetic written in two languages, with a percentage arriving disguised
  as a length). It lands on the pool alone: `deltaOf` stays the raw Δ, so the label is
  never stretched by a number nobody measured.
- **One label at a time, coordinated.** Reveals become mutually exclusive, which
  is what makes the arithmetic exact. Rejected: sizing the pool for two labels
  (a third of the way back to the broken row for three actions) and accepting the
  transient (the description rewraps for up to `collapseDelay` on the way from one
  action to the next).
- **`ExpandableButton.reserved` is replaced, not kept alongside.** Inside a row it
  is wrong; outside one there is nothing to stabilise — a permanently wide button
  is a `Button` with a label. Nothing shipped it yet (0.2.73 predates the prop), so
  this is a removal, not a deprecation.

## The arithmetic

Δᵢ is one control's own cost of revealing: its open width minus its closed width, both
read from the DOM and rounded up. `pool = ⌈max Δᵢ × (1 + m / 100)⌉`, `m` being
`reserveMargin` — the caller's percentage of headroom, ten unless they say otherwise —
because only one label is ever out, and a room measured once has to be trusted
afterwards. The rounding happens once, on the way out: a room a hair too generous is
invisible, one a hair too tight is the overflow this module exists to prevent.
`restingSpan` is what the row costs with nothing revealed: its children side by side —
each revealing action priced from its own pinned closed render, everything else from its
own box — plus `column-gap × (n−1)` and the row's own padding and border, rounded up.

| state | row's flex content | row's `flex-basis` | box |
| --- | --- | --- | --- |
| at rest | Σ closedᵢ | restingSpan + pool | identical |
| action *k* revealing | Σ closedᵢ + Δₖ·p(t) | restingSpan + pool | identical |
| hand-off *k*→*m* | Σ closedᵢ + Δₖ(1−p) + Δₘ·p | restingSpan + pool | identical |

The last column is the point: it is a constant, so the row cannot move and there is
nothing to keep in step. Two properties of the arithmetic still earn their keep:

- The revealed amount is always a convex combination of at most two Δs, so it stays in
  `[0, max Δᵢ] ⊆ [0, pool]`: the cluster never grows past the pinned box, and the
  headroom only widens that inclusion — it cannot undo it, because it is applied to the
  room and never to the Δs. Were the cluster to grow past the box, content
  overflowing a `flex-end` row is pushed past the leading edge, where the row's own
  `overflow-x-auto` cannot reach it — which is why the packing is `safe flex-end`.
- If the two labels are the same width, nothing changes at all between the two hovers.

Exactness now needs only that the label track stop at the number the row parked the room
at — the same Δ, written back onto the control as `--_eb-cols-open` rather than left to
`1fr` — and that the parts which change width ride an overshoot-free curve (`--ca-ease`,
the row's, rather than the control's spring). An overshoot past the mark is a reveal that
has left the room, and a reveal outside the room is overflowing content: the cluster at
the other edge for a frame. The `transform` keeps the spring, because nothing it does
changes a width.

## The donor, demoted

The row cannot compute `max Δᵢ` from N in-flow labels in CSS, and no formula
derived in JS would know the label's font, letter-spacing, `--_eb-gap`,
`--_eb-slide`, the control's padding and the caller's own `className`. So the open
width still comes from a render of the real thing — `renderControl(ghost)`
(ExpandableButton.tsx:503), the same component with the same locals — but it is no
longer a landowner. It becomes a measuring stick: zero box, clipped, absolutely
positioned, and only rendered when a stable row is asking.

```tsx
<span className="eb-action">                                    // only inside a stable row
  <span className="eb-measure" aria-hidden="true">              // 0×0, clipped, never painted
    <span className="eb-measure-inner">{renderControl("closed")}</span>  // width: max-content
    <span className="eb-measure-inner">{renderControl("open")}</span>    // the price, and the pin
  </span>
  {control}                                                     // the real button, +tooltip wrapper
</span>
```

| On the measuring render | Why |
| --- | --- |
| `data-expanded={audience === "open"}` (ExpandableButton.tsx:595) | The only branch of the open selector list (styles.css:1326-1334) that `:disabled` does not gate, so the open donor is open whatever the real control does, and the closed donor is closed. |
| no `data-expand-hover` / `-focus` / `data-hovered`, no `.eb-hitbox` | It must not answer to the pointer or the keyboard, and must not paint an open state it did not earn. |
| `className` **and `style`**, nothing else | Custom properties such as `--eb-label-gap` *are* geometry: a donor that misses them measures the wrong width. `id`, `data-*`, `aria-*`, `title`, `onClick`, the mouse/focus handlers and the tooltip stay on the real control — one control, one name, one tab stop. |
| `aria-hidden="true"`, `visibility: hidden`, `pointer-events: none` | Laid out, unpainted, unhittable, unfocusable, out of the a11y tree. |
| `.eb-measure` is a `0×0` span with `overflow: hidden`, each render inside a `width: max-content` span | The donors must not contribute to the row's scrollable overflow — with `labelPlacement="before"` (styles.css:1299-1304) the open one hangs off the control's leading edge, and the actions row is `overflow-x-auto` (ContentActions.tsx:56). A zero box that clips is the only shape that costs nothing in both directions; the measurements read the inner spans' `getBoundingClientRect().width`, which clipping does not change. The row's own resting span is summed from those same inner boxes, which is why the row can price itself without a second render. |
| the outer `.eb-action` span, rather than hanging the donor off the button | The ghost is a `<button>`, and a button inside a button is invalid. `.eb-action` is also the containing block for the donor and keeps `flex-shrink: 0` (belt and braces over the row's `[&>*]:shrink-0`). |

Outside a stable row the context is absent, no donor and no wrapper are rendered, and
the control's markup is what it was before this feature existed.

## The coordinator

`react/src/components/internal/ActionsReserve.tsx`, one purpose: hold the pool and
the single reveal slot.

```ts
type ActionLaneId = string;                                    // React useId()
interface ActionsReserveApi {
  claim(id: ActionLaneId): void;                              // take the slot; the previous holder learns by consuming
  release(id: ActionLaneId): void;                            // give it up, if still held
  holds(id: ActionLaneId): boolean;                           // gates the reveal
  deltaOf(id: ActionLaneId): number;                          // the control's own price, for its label track
  report(id: ActionLaneId, delta: number): void;              // one Δ; the pool is the max of these
}
useActionsReserve(enabled: boolean, reserveMargin?: number): {
  api: ActionsReserveApi | null; style: CSSProperties; rowRef: …
};                                                            // reserveMargin defaults to 10, clamped to 0–100
```

- `ContentActions` calls it with `actionsWidth === "stable"`, wraps the actions in
  `Provider` (a provider adds no DOM, so the row's direct children stay the actions
  and `[&>*]:shrink-0` still means what it says), hands the hook the row's element
  through `rowRef` and puts `style` on the region.
- `ExpandableButton` takes an `id` from `useId()`, reports on mount and from one
  `ResizeObserver` watching the row's children and both donor inners — house style,
  measure once then on every callback (internal/InspectorResize.tsx:37-41), so a
  font swap, a renamed label or a `size` change re-prices the pool. Δ is clamped at
  0 and reported as 0 when the control cannot reveal on the pointer: the `contributes`
  predicate (ExpandableButton.tsx:333 — not `ownsOpenState` at :311, not `disabled`,
  not `loading`). Such an action is already counted at rest, so it has nothing to
  reserve, and an unmeasured action contributes nothing to the pool rather than being
  guessed at.
- The reveal is gated on `holds(id)`: `hoverOpen && holds(id)`. `enterHover` claims,
  which moves the slot; the previous holder re-renders closed on that commit instead
  of waiting for its own timer, and its timer only clears the slot if it still owns
  it. `leaveHover` keeps the `collapseDelay` grace untouched — it still protects
  wandering from a glyph into the label it just opened, and leaving the row — and
  the focus trigger claims the slot the same way, so a Tab never lands behind an
  open neighbour.
- The coordinator writes three inline custom properties and nothing else:
  `--ca-base` (the row's own resting span), `--ca-pool` (the max of the reported Δs
  plus `reserveMargin` percent of headroom) and `--ca-ease` (the overshoot-free curve
  the width-changing parts of a reveal ride). The margin is folded into the number
  before it is published, so the stylesheet never knows it exists: one arithmetic, in
  one language, and `--_eb-cols-open` still carries the unmargined price.
  There is no property naming the holder: the box does not know who is revealing, and
  that is exactly why it cannot move.

## CSS

Replaces the `.eb-reserved*` block (styles.css:1147-1176). Everything is logical
properties, so RTL needs no rule of its own; nothing here is a Tailwind class, so
`react/scripts/check-css-contract.mjs` and the safelist are unaffected.

```css
[data-slot="content-actions-actions"][data-actions-width="stable"] {
  flex-basis: calc(var(--ca-base, 0px) + var(--ca-pool, 0px));  /* border-box: the whole pin */
  justify-content: flex-end;                                    /* the room goes ahead of the cluster */
  justify-content: safe flex-end;                               /* …and never past the leading edge */
}
.eb-action { position: relative; display: inline-flex; flex-shrink: 0; }
.eb-measure {
  position: absolute; inset-block-start: 0; inset-inline-start: 0;
  width: 0; height: 0; overflow: hidden;          /* clipped: contributes nothing */
  visibility: hidden; pointer-events: none;       /* hidden by visibility, not display: the layout is the point */
}
.eb-measure-inner { width: max-content; }
```

The row has no `transition` of its own and no reduced-motion rule: nothing on it
animates, and the button already zeroes its own `--_eb-dur` under
`prefers-reduced-motion` (styles.css:1347-1350). The two `justify-content` lines are
one declaration and its fallback, not two rules — a browser without `safe` gets the
plain packing, which is correct until the day it is not. The room goes at the trailing
edge's inside, because the row is aligned to the trailing edge by whatever contains it
and an actions cluster that does not sit on that edge reads as misaligned rather than
as holding room: packing, not padding, is what puts the empty space where nothing
animates it. Flow then positions every action from the content box's start, so a
reveal's Δ slides the actions ahead of it along the row while the reveal's trailing
edge stays put. `labelPlacement="before"` is the placement this pairing was made for:
the label grows toward the free end and the reveal's own icon stays exactly put.

## Costs, said out loud

- A `ResizeObserver` per revealing action, only while a stable row is mounted. This
  kit has kept layout in CSS as a rule, and this is the exception: the number has to
  come from the rendered DOM because the DOM is the only thing that knows the label.
- The pool is only as wide as the widest **mounted** action. A lazily mounted action,
  or one whose label is a tooltip rather than a reveal, is not priced in.
- `expandOn="click"` and controlled actions are not covered — they are not the
  pointer's accident, and their width is already in the resting sum. Clicking one
  open still rewraps the description, as it does today.
- The row is `flex-initial min-w-0 overflow-x-auto` (ContentActions.tsx:56), so at
  narrow widths it is shrunk and the pool is the first thing squeezed out. The
  invariant is about the row not changing its own mind, not about winning every
  flex fight.
- `reserveMargin` is bought at rest, not during a reveal: the extra room sits empty the
  whole time nothing is opening, which is exactly why it is cheap to give — and why it
  is clamped. Nor can it rescue a row from its container: at a width where the flex
  fight above is lost, the headroom is the first thing to go.
- `flex-basis` is the mechanism, so a caller setting `flexBasis` or `width` on the row
  through `actionsClassName` replaces the pin and the invariant goes with it; a
  `justifyContent` moves the room back behind the cluster — same width, wrong look.
  `padding-inline-*` is priced into `--ca-base`, so a caller's padding costs what it
  costs and still holds. Nothing else the caller can set touches it.
- A stable row with nothing revealing in it is a no-op: every Δ is 0, the pool is
  `0px`, and the basis is the row's own resting span — the width it already had.
  Turning the mode on defensively costs nothing.
- One inline style write per hover change, and one context re-render across the row.
- The row's resting span is read from the DOM too, so it is right about fonts, gaps
  and the caller's own classes; it is re-read when a child or a donor box changes.
- Between the first paint and the first report the pool is `0px`. The first measure
  runs in a layout effect, before paint; during SSR it lands after hydration.

## Files

- `common/components/contentActions.ts` — `ContentActionsActionsWidth = "auto" | "stable"`,
  on `ContentActionsLayoutProps` beside `gap` and `align` (common/components/contentActions.ts:3-10).
  `reserveMargin?: number` beside it, with `CONTENT_ACTIONS_RESERVE_MARGIN_DEFAULT`
  (10) and `CONTENT_ACTIONS_RESERVE_MARGIN_MAX` (100) next to the type, so the
  documented default and the clamp are one fact in one file.
- `react/src/components/internal/ActionsReserve.tsx` — new: context, coordinator,
  `useActionsReserve`, the row's own `restingSpan` measurement, and the reporting hook
  the button uses.
- `react/src/components/ContentActions.tsx` — the prop, `data-actions-width`, the
  provider, the inline vars and handing the hook the row's element. The regions and
  their classes otherwise unchanged.
- `react/src/components/ExpandableButton.tsx` — delete the `reserved` prop
  (:187-194, :234) and the `.eb-reserved` cell (:611-645); keep `renderControl`
  (:579) for the two donors; add the registration, the claim/hold gating, the price
  written back as `--_eb-cols-open` and the donors.
- `react/src/styles.css` — delete :1147-1176, add the block above.
- kit-docs, both pages — see below.
- `.qa/content-actions-stable-width-qa.mjs` — playwright pass, repo pattern.

## Docs

- **Content Actions page**: an `actionsWidth` row in the props table; the a11y
  paragraph written for `reserved` is rewritten for the row mode (it cites
  `ExpandableButton.tsx:641-643`, which is being deleted); prose that
  states the invariant and the two costs worth naming (one label's room, not two;
  click/controlled actions are not covered); the playground's `reserved` toggle
  becomes `actionsWidth` in the actions group, and the snippet test's rule that a
  field with a `prop` must be documented now applies to it. The stage caption and
  the snippet's `actions` source follow the toggle, and the at-rest snippet keeps
  printing only `icon` and `label`.
- **Expandable Button page**: the `reserved` prop row, playground toggle and stage
  caption clause go; one sentence stays, pointing at `actionsWidth="stable"` as the
  way to stop a row of these from moving the layout. The page must not promise a
  per-control reserve the component no longer has.
- **Examples**: `examples/ReservedActions.tsx` becomes `StableActions.tsx` — the same
  header twice, actions that grow beside actions in a stable row, so the difference is
  the only thing on screen, trade-off included.
- `reserveMargin` gets a props row of its own — the snippet test fails on a playground
  field whose `prop` is undocumented — plus a numeric control in the playground's
  actions group that `when` hides beside `auto`, taking its line of code with it, and a
  line in the stage's holding note saying what the number buys and what it does not.
- Line citations on both pages re-anchored with `scripts/recite-doc-citations.mjs`,
  run once against the diff before the source commit.

## Validation

- `ActionsReserve` unit tests: pool = max of reported Δs; unmount and a re-reported
  Δ re-price it; the pool holds one label and not the sum; the slot is exclusive and
  forget releases it; `--ca-base` prices the row from the pinned closed renders and
  counts plain children; `--ca-ease` is overshoot-free; disabled/`ownsOpenState`
  contribute nothing; a row settles instead of oscillating. And the margin: the pool
  carries it at 0, 10, 25 and 100 while `deltaOf` stays the raw Δ; a negative, a
  percentage past the ceiling and `NaN` each resolve to a row that is simply not
  generous rather than to a room of `NaNpx`; and `--ca-base` — measured geometry — does
  not move when the headroom does.
- `ExpandableButton.test.tsx`: no `.eb-measure` and byte-identical markup outside a
  stable row; inside one, the donor exists with `aria-hidden`/`visibility:hidden` and
  none of the consumer's `id`/`data-*`/`title`/handlers; A holds, B enters, A closes
  in the same commit and B is open; the grace still protects a leave whose
  `relatedTarget` is the control's own label; `report` receives the delta from the
  mocked widths.
- `ContentActions.test.tsx`: `data-actions-width` and the style vars appear only in
  stable mode; the two regions and their classes are otherwise untouched; the row's
  direct children are still the actions.
- `ExpandableButton.test.tsx`, once more for the margin: a stable row with
  `reserveMargin={50}` publishes a room of ⌈92 × 1.5⌉ while the control's own
  `--_eb-cols-open` stays `92px` — the one assertion that keeps the margin from quietly
  becoming a wider reveal.
- kit-docs snippet test: the headroom is hidden and unprinted beside `auto`, unprinted
  at its default, printed as `reserveMargin={40}` on demand, and never on an action.
- kit-docs snippet and preview tests for both pages, including the at-rest snippet
  printing only `icon` and `label`.
- `npm --prefix react run lint`, `npm --prefix react run build` (runs
  `check-css-contract.mjs`), the demo suites, and `npx tsc --noEmit -p demo` filtered
  to the files touched — the repo carries pre-existing errors in stat-tile and
  variable-picker.
- `.qa/content-actions-stable-width-qa.mjs` is the decisive one, because it asserts
  the complaint rather than the DOM: load the stable example, measure the content
  region's `getBoundingClientRect().width` at rest, mid-transition and revealed for
  every action, assert they are identical to the pixel, and assert the same
  measurements *do* differ in the ordinary row. Screenshots for both states.
  Two more since the pin: the row's own box equals `--ca-base` + `--ca-pool` in every
  one of those frames, and the cluster sits against the trailing edge — so a
  regression that pins the wrong width, or parks the room behind the icons, fails here
  and not in review.
  And one since the margin: the playground's headroom control is driven from 0 to 100 on
  the stage, where the row's box must grow by exactly the pool's growth, the content may
  pay for that once at rest and must then sit still through a reveal at either setting,
  the cluster must still hug the trailing edge, and the label must arrive at the width it
  measured — the same at 0 as at 100, which is the difference between headroom and a
  wider button.

## Out of scope

Vue (no `ExpandableButton` to reserve), any per-control reserve, click and
controlled modes, the `labelPlacement="before"` nicety of parking the room on the
side the label comes out of, and teaching `ContentActions` anything about labels —
it only ever receives numbers.
