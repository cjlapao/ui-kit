# `ContentActions actionsWidth="stable"` — one label's room, held once for the whole actions row

Date: 2026-12-02 · Scope: React only (`react/src/components/ContentActions.tsx`, `ExpandableButton.tsx`, their block in `react/src/styles.css`, a new internal coordinator, and the kit-docs pages). The Vue kit has no `ExpandableButton`, so nothing is ported.
Supersedes: `2026-12-02-expandable-button-reserved-actions-design.md`. That document's mechanism — a control donating its own open width permanently — is removed here, so this file replaces it rather than amending it.

## Problem

`ExpandableButton` is the kit's icon-only control that reveals its label on the
pointer: at rest a circle, on hover a circle plus a label, the row growing from
`grid-template-columns: 0fr` to `1fr` (styles.css:1216-1221). Growth is the whole
idea — until the control sits in a row that shares its width with something else.
`ContentActions` puts its actions in a `flex` row beside the content
(ContentActions.tsx:36-45), so in the header of a card the label's arrival takes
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
  slide right inside the fixed row; the row's own box never moves. Rejected:
  a trailing readout slot (the label would no longer sit with the control it names)
  and overlaying the label on its neighbours (the revealed name would cover the
  actions you reach for next).
- **The number is measured by the row**, not declared by the author. A
  `min-width` in `rem` is a guess that goes stale with every label, locale and
  font change — and it is wrong in both directions: too small reproduces today's
  reflow, too large buys back the dead space in the screenshot.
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

Δᵢ is one control's own cost of revealing: its open width minus its closed width,
both read from the DOM. `pool = max Δᵢ`. Let *p(t)* be the reveal's easing curve,
shared by the label track and the row's padding.

| state | row's flex content | row's `padding-inline-end` | box |
| --- | --- | --- | --- |
| at rest | Σ closedᵢ | `pool` | Σ closedᵢ + pool |
| action *k* revealing | Σ closedᵢ + Δₖ·p(t) | `pool − Δₖ·p(t)` | identical |
| hand-off *k*→*m* | Σ closedᵢ + Δₖ(1−p) + Δₘ·p | `pool − [Δₖ + p(Δₘ−Δₖ)]` | identical |

The hand-off line is the one worth checking, because it is where a naive design
breaks: `--ca-open` is a single transitioning value, going from Δₖ to Δₘ with the
incoming control's curve, and a CSS transition interpolates exactly
`V₀ + p(t)(V₁−V₀)` — which is the term the two labels contribute between them. So
one variable is enough; there is no need for a slot per control. Two consequences
follow for free:

- The revealed amount is always a convex combination of at most two Δs, so it stays
  in `[0, pool]`: the padding never goes negative and the row's scroll content
  never exceeds its box. No scrollbar, no clipped label.
- If the two labels are the same width, `--ca-open` does not change at all and no
  transition runs — the padding is already correct for both.

Exactness needs both controls to share a spring preset, which is the normal case
inside one row; neighbours with different `spring` presets differ by the difference
between their curves, bounded and transient. The row's padding transition takes the
duration and easing of the control that just claimed the slot, written inline by the
coordinator — the button's own `--_eb-dur`/`--_eb-ease` are local to it
(styles.css:1107-1113) and the row cannot inherit them.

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
    <span className="eb-measure-inner">{renderControl(true)}</span>   // width: max-content
  </span>
  {control}                                                     // the real button, +tooltip wrapper
</span>
```

| On the measuring render | Why |
| --- | --- |
| `data-expanded="true"` (ExpandableButton.tsx:523) | The only branch of the open selector list (styles.css:1270-1278) that `:disabled` does not gate, so it is open whatever the real control does. |
| no `data-expand-hover` / `-focus` / `data-hovered`, no `.eb-hitbox` | It must not answer to the pointer or the keyboard, and must not paint an open state it did not earn. |
| `className` **and `style`**, nothing else | Custom properties such as `--eb-label-gap` *are* geometry: a donor that misses them measures the wrong width. `id`, `data-*`, `aria-*`, `title`, `onClick`, the mouse/focus handlers and the tooltip stay on the real control — one control, one name, one tab stop. |
| `aria-hidden="true"`, `visibility: hidden`, `pointer-events: none` | Laid out, unpainted, unhittable, unfocusable, out of the a11y tree. |
| `.eb-measure` is a `0×0` span with `overflow: hidden`, the ghost inside a `width: max-content` span | The donor must not contribute to the row's scrollable overflow — with `labelPlacement="before"` (styles.css:1243-1245) it hangs off the control's leading edge, and the actions row is `overflow-x-auto` (ContentActions.tsx:39). A zero box that clips is the only shape that costs nothing in both directions; the measurement reads the inner span's `getBoundingClientRect().width`, which clipping does not change. |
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
  report(id: ActionLaneId, delta: number, spring: { duration: string; easing: string }): void;
}
useActionsReserve(enabled: boolean): { api: ActionsReserveApi | null; style: CSSProperties; Provider: … };
```

- `ContentActions` calls it with `actionsWidth === "stable"`, wraps the actions in
  `Provider` (a provider adds no DOM, so the row's direct children stay the actions
  and `[&>*]:shrink-0` still means what it says), and puts `style` on the region.
- `ExpandableButton` takes an `id` from `useId()`, reports on mount and from one
  `ResizeObserver` watching {real control, donor inner} — house style,
  measure once then on every callback (internal/InspectorResize.tsx:37-41), so a
  font swap, a renamed label or a `size` change re-prices the pool. Δ is clamped at
  0 and reported as 0 when the control cannot reveal on the pointer: the existing
  `ownsOpenState` predicate (ExpandableButton.tsx:316 — controlled, `click`,
  `always`) plus `disabled` and `loading`, which already suppress the hover
  (ExpandableButton.tsx:543). A control that is always open measures Δ 0 by itself,
  which is the right answer.
- The reveal is gated on `holds(id)`: `hoverOpen && holds(id)`. `enterHover` claims,
  which moves the slot; the previous holder re-renders closed on that commit instead
  of waiting for its own timer, and its timer only clears the slot if it still owns
  it. `leaveHover` keeps the `collapseDelay` grace untouched — it still protects
  wandering from a glyph into the label it just opened, and leaving the row — and
  the focus trigger claims the slot the same way, so a Tab never lands behind an
  open neighbour.
- The coordinator writes four inline custom properties and nothing else:
  `--ca-pool` (max of the reported Δs), `--ca-open` (the holder's Δ, `0px` when
  nobody holds it), `--ca-dur`, `--ca-ease` (the holder's curve, left in place while
  it collapses so the return trip uses the same curve it came out on).

## CSS

Replaces the `.eb-reserved*` block (styles.css:1147-1176). Everything is logical
properties, so RTL needs no rule of its own; nothing here is a Tailwind class, so
`react/scripts/check-css-contract.mjs` and the safelist are unaffected.

```css
[data-slot="content-actions-actions"][data-actions-width="stable"] {
  padding-inline-end: calc(var(--ca-pool, 0px) - var(--ca-open, 0px));
  transition: padding-inline-end var(--ca-dur, 0ms) var(--ca-ease, linear);
}
.eb-action { position: relative; display: inline-flex; flex-shrink: 0; }
.eb-measure {
  position: absolute; inset-block-start: 0; inset-inline-start: 0;
  width: 0; height: 0; overflow: hidden;          /* clipped: contributes nothing */
  visibility: hidden; pointer-events: none;       /* hidden by visibility, not display: the layout is the point */
}
.eb-measure-inner { width: max-content; }
@media (prefers-reduced-motion: reduce) {
  [data-slot="content-actions-actions"][data-actions-width="stable"] {
    transition-duration: 1ms;                     /* the button zeroes --_eb-dur locally; the row cannot inherit it */
  }
}
```

The room sits at the trailing inline edge, which is where the opened label's
siblings vacate it. `labelPlacement="before"` still holds the invariant — the
control's box grows and everything after it shifts by the same Δ — it just spends
room that is parked on the other side of the row. Documented, not fixed.

## Costs, said out loud

- A `ResizeObserver` per revealing action, only while a stable row is mounted. This
  kit has kept layout in CSS as a rule, and this is the exception: the number has to
  come from the rendered DOM because the DOM is the only thing that knows the label.
- The pool is only as wide as the widest **mounted** action. A lazily mounted action,
  or one whose label is a tooltip rather than a reveal, is not priced in.
- `expandOn="click"` and controlled actions are not covered — they are not the
  pointer's accident, and their width is already in the resting sum. Clicking one
  open still rewraps the description, as it does today.
- The row is `flex-initial min-w-0 overflow-x-auto` (ContentActions.tsx:39), so at
  narrow widths it is shrunk and the pool is the first thing squeezed out. The
  invariant is about the row not changing its own mind, not about winning every
  flex fight.
- `padding-inline-end` is the mechanism, so a caller setting their own
  `paddingInlineEnd` through `actionsClassName` overwrites the pool and the
  invariant goes with it. Nothing else the caller can set touches it.
- A stable row with nothing revealing in it is a no-op: every Δ is 0, the pool is
  `0px`, the padding is `0px`. Turning the mode on defensively costs nothing.
- One inline style write per hover change, and one context re-render across the row.
- Between the first paint and the first report the pool is `0px`. The first measure
  runs in a layout effect, before paint; during SSR it lands after hydration.

## Files

- `common/components/contentActions.ts` — `ContentActionsActionsWidth = "auto" | "stable"`,
  on `ContentActionsLayoutProps` beside `gap` and `align` (common/components/contentActions.ts:3-10).
- `react/src/components/internal/ActionsReserve.tsx` — new: context, coordinator,
  `useActionsReserve`, and the reporting hook the button uses.
- `react/src/components/ContentActions.tsx` — the prop, `data-actions-width`, the
  provider and the inline vars. The regions and their classes otherwise unchanged.
- `react/src/components/ExpandableButton.tsx` — delete the `reserved` prop
  (:187-194, :234) and the `.eb-reserved` cell (:611-645); keep `renderControl(ghost)`
  (:503) for the donor; add the registration, the claim/hold gating and the donor.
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
- Line citations on both pages re-anchored with `scripts/recite-doc-citations.mjs`,
  run once against the diff before the source commit.

## Validation

- `ActionsReserve` unit tests: pool = max of reported Δs; unmount and a re-reported
  Δ re-price it; `--ca-open` follows the holder and returns to `0px`; the curve vars
  follow the holder and survive its collapse; disabled/`ownsOpenState` report 0.
- `ExpandableButton.test.tsx`: no `.eb-measure` and byte-identical markup outside a
  stable row; inside one, the donor exists with `aria-hidden`/`visibility:hidden` and
  none of the consumer's `id`/`data-*`/`title`/handlers; A holds, B enters, A closes
  in the same commit and B is open; the grace still protects a leave whose
  `relatedTarget` is the control's own label; `report` receives the delta from the
  mocked widths.
- `ContentActions.test.tsx`: `data-actions-width` and the style vars appear only in
  stable mode; the two regions and their classes are otherwise untouched; the row's
  direct children are still the actions.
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

## Out of scope

Vue (no `ExpandableButton` to reserve), any per-control reserve, click and
controlled modes, the `labelPlacement="before"` nicety of parking the room on the
side the label comes out of, and teaching `ContentActions` anything about labels —
it only ever receives numbers.
