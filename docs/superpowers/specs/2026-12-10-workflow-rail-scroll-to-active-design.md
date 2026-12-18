# Workflow rail: scroll to the active step

**Date:** 2026-12-10 · **Component:** `@cjlapao/ui-kit` WorkflowTracker (rail + composite)
**Status:** approved by the caller, implementation follows this spec

## The problem

A rail with a run whose active step sits below the fold opens as a bare list. Two of its
regions can scroll — the steps `ScrollArea` (`fillHeight` / `cardScrollable` mode) and the
nested sub-step box (`maxVisibleSubSteps` cap) — and neither one is ever brought to the
step that is actually running. The only mount scroll in the file today pins the sub-step
box to its **bottom** in `subStepOrder="reverse"` (`bottomedRef`), which shows the newest
tail but is unrelated to the active step and does nothing in `"forward"` mode, nothing in
the steps viewport, and nothing when the live sub-step sits above the fold of a long run.

So a host that mounts the tracker cold — or advances `data.activeStepId` during a live run
— has no way to land the reader on the running step, and no way to ask for it.

## Behaviour wanted

One action, **"put me where the run is"**, covering both containers in order:

1. the nearest scrollable ancestor *inside the rail* of the active step row
   (`li[aria-current="step"]`) — the steps `ScrollArea`;
2. inside that row, the nearest scrollable ancestor *inside that row* of the live sub-step
   row — the nested box.

Each region moves only when **both** hold:

- it actually scrolls: `scrollHeight - clientHeight > 1` — this is the caller's "when there
  is scroll on load" condition, and the reason an uncapped sub-step box or a rail in
  non-filling mode is left alone;
- the target row is **not already fully visible** — a rail that already shows the active
  step never twitches.

Semantics are `scrollIntoView({ block: "nearest" })` hand-written, so the **page is never a
participant**: only `scrollTop` on elements inside the rail's own shell is assigned, and
`window.scrollTo` must never fire as a result of this work. A row taller than its viewport
lands top-aligned, which falls out of nearest-edge arithmetic rather than a special case.

Fires automatically **on mount** and **whenever the resolved active step id changes**.
Never while `loading`, never on data appends, never on collapse. Opt-out with one boolean,
`followActiveStep` (default `true`). The explicit call works regardless of that prop.

## API

```ts
export interface WorkflowActiveScrollHandle {
  scrollToActive(options?: { behavior?: "auto" | "smooth" }): void;
}
```

`WorkflowTrackerRail` and `WorkflowTracker` become `forwardRef` components carrying that
same handle, exported from the package index. One shape for both, so a host holding either
ref writes the same call.

`behavior` defaults to `"auto"` (instant — a mount that smooth-scrolls is a mount that
moves twice). An explicit `"smooth"` is honoured unless `prefers-reduced-motion` is set, in
which case it degrades to instant; the kit's `prefersReducedMotion()` (`theme/Theme`,
SSR-safe) is the single source of that decision, as it is for the rail's collapse curve.

`followActiveStep?: boolean` — default `true` — gates the *automatic* fire on both the rail
and the composite. It is a rail behaviour, so the rail owns the prop; the composite only
forwards it.

## The routine

`react/src/components/WorkflowTracker/activeStepScroll.ts` — new, no React, no state:

```ts
scrollActiveStepIntoView(root: HTMLElement | null, options?: { behavior?: "auto" | "smooth" }): boolean
```

Returns whether anything moved. Internals, each independently testable: `isScrollableY`,
`nearestScrollableAncestor(el, root)`, `scrollNearest(vp, target, behavior)`,
`findActiveStepRow(root)`, `findLiveSubStepRow(stepRow)`.

- `nearestScrollableAncestor` walks parents and **stops when the walk leaves `root`** —
  containment is the mechanism, not a comment. The sub-step pass passes the active `li` as
  its own `root`, so a sub-step scroll can never escape into the steps viewport or beyond.
- `scrollNearest` compares rects, computes one delta (align-top when both edges are
  out — a row taller than the viewport), and skips a zero-sized rect: an element with no
  layout has no visible position to argue about.
- The live sub-step is the row whose status is `running` or `in_progress` — the two
  statuses that already make its label bold. `running` is preferred when both exist.
  Identification needs a handle that today exists only as a class, so the nested `li` gains
  `data-workflow-substep-live={status}`. An attribute, not a class: nothing to safelist and
  no rule for the CSS contract script to demand.

## Effect timing

The sub-step box is capped **after** first paint: `frozenMaxPx` is measured in a layout
effect and applied on the following commit. On the first commit the box is not scrollable,
so a single layout-effect pass would find `scrollHeight === clientHeight`, bail, and the
feature would silently do nothing on mount — the exact case requested.

So the rail's `useLayoutEffect` runs the routine twice: once synchronously on commit, then
once in a `requestAnimationFrame` follow-up that lands after the cap is applied and after
the reverse-order tail pin (`bottomedRef`) has written `scrollTop`. Both passes are
idempotent — the second is a no-op when the first worked — and the frame is cancelled on
cleanup and on `activeStepId` change. Child-before-parent effect order plus that frame is
what makes "the pin first, then correct if it is still off-screen" deterministic instead of
a race.

Effect dependencies: `[activeStepId, followActiveStep, loading]`.

## Files

| File | Change |
| --- | --- |
| `activeStepScroll.ts` | new — the routine |
| `activeStepScroll.test.ts` | new — the routine against stubbed rects |
| `WorkflowTrackerRail.tsx` | `forwardRef`, handle, gated effect, `followActiveStep` prop |
| `WorkflowTracker.tsx` | `forwardRef`, forwards the handle to the rail, forwards the prop |
| `WorkflowTimeline.tsx` | `data-workflow-substep-live` on the nested live `li` |
| `types.ts` | `followActiveStep` on `WorkflowTrackerProps` |
| `index.ts` | export `WorkflowActiveScrollHandle` |
| docs page + `examples/ScrollToActive.tsx` | prop rows; a long rail with a button calling the handle |

The sub-step reverse/append logic is untouched, so the tail behaviour that exists stays.

## Acceptance

- Routine: moves a row out of view; does not move a fully visible row; does not move when
  the region cannot scroll; aligns a tall row's top; prefers the `running` row; a sub-step
  pass never scrolls an element outside its step row.
- Rail: `fillHeight` with the last of 12 steps active → steps viewport `scrollTop` moves;
  already-visible → stays `0`; `followActiveStep={false}` → stays `0`; changing
  `activeStepId` follows; capped sub-steps in scroll mode → the nested box moves;
  `window.scrollTo` spy never fires; `ref.current.scrollToActive()` works on the rail **and**
  the composite, and works with `followActiveStep={false}`.
- Reduced motion: an explicit `"smooth"` request takes the instant path.
- Existing 134 kit WorkflowTracker tests and the styles contract stay green; `tsc` and
  `eslint src` clean.
