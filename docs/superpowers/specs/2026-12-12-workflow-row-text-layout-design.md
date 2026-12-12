# WorkflowTracker — status pill under the title, clamped rows, refunded scrollbar lane

**Date:** 2026-12-12
**Status:** approved by caller in session (design sections 1-3)
**Component:** `WorkflowTracker` (React only — no Vue counterpart exists in this repo)
**Follows:** `2026-12-10-workflow-rail-scroll-to-active-design.md` (same rail, same ScrollArea)

## Summary

Two props move the row's status badge off the title line and stop row height from
answering to content length. `statusPillPlacement` (default **`"below"`**) puts the badge on
its own line between the title and the meta — a rail step becomes title / badge / meta,
three lines, and the badge stops competing with the words that name the step.
`rowTextFitting` (default `"wrap"`) adds `"clamp"`: title, badge and meta each hold exactly
one line and ellipsize, so dragging the footer handle tall never reflows a row taller. They
are independent axes — four legal combinations, `side + wrap` being the layout the rail has
always had. Both are implemented once, in a small local part `WorkflowRowText`, so the rail's
step row and the details panel's sub-step row cannot drift apart.

Alongside them, an always-on fix with no prop of its own: the two rail scroll regions whose
content already trails 20px of padding stop paying `ScrollArea`'s 10px gutter lane
(`gutter={false}`), which is what steals row width the instant the footer grows tall enough
to scroll.

## Decisions (from brainstorming)

| Question | Decision |
| --- | --- |
| Surfaces in scope | Rail step row, sub-step rows, tracker header `LIVE` pill. The detail panel's **own** header keeps its layout |
| Where the pill goes when below | Its **own line**, between title and meta — three lines per step, not the badge sharing the meta line |
| Clamp scope | **Everything** clamps: title, badge and meta each take one row + ellipsis. The rail becomes a rigid ladder |
| API shape | Two flat props on `WorkflowTrackerStyleProps` (not one object, not one enum of four states) |
| `statusPillPlacement` default | **`"below"`** — a deliberate behaviour change in 0.2.x; `"side"` restores the old row exactly |
| `rowTextFitting` default | `"wrap"` — today's behaviour, so the height change is opt-in |
| Lane refund | **Not a prop.** A bug fix, applied only to regions whose content already pads ≥10px inside the scroller |
| Line reservation | A row with no `badge`/`meta` does **not** reserve that line — `clamp` fixes height-vs-text, which was the complaint; permanent gaps for absent fields is a different trade and not this one |
| Row abstraction | One new local part shared by the two row surfaces; the header keeps its own two-line tweak (it is icon + eyebrow + h2, not a row) |
| Rejected | A single abstraction across all three surfaces (the header has no badge/meta to place); data-attributes + a `styles.css` block (no CSS contract to police here, and the classes are structural) |

## Public API

Both members join `WorkflowTrackerStyleProps` (`chrome.ts:68`) so they ride the thread
`stepHoverColor` / `stepActiveColor` already ride, and are mirrored as explicit props on
`WorkflowTimelineProps` and `WorkflowDetailPanelProps` — the same duplication those two
already carry (`WorkflowTimeline.tsx:484-486`, `types.ts:223-233`).

```tsx
// react/src/components/WorkflowTracker/chrome.ts — WorkflowTrackerStyleProps
/**
 * Where the status badge sits against the row's title.
 * "below" — its own line under the title, meta last: three lines when the
 *           step has all three. "side" — inline after the title, the layout
 *           the rail has always had.
 * @default "below"
 */
statusPillPlacement?: "below" | "side";
/**
 * How row copy behaves when it runs out of width.
 * "wrap"  — the row grows to fit, today's behaviour.
 * "clamp" — title, badge and meta each hold one line and ellipsize, so row
 *           height stops answering to content length.
 * @default "wrap"
 */
rowTextFitting?: "wrap" | "clamp";
```

Neither reaches `Panel`: `buildCardProps` (`chrome.ts:204`) picks the members it forwards and
spreads nothing else, so presentational additions stay inert for the cards.

### The four combinations

| `placement` | `fitting` | Rail step row |
| --- | --- | --- |
| `below` | `wrap` | title line, badge line, meta line — each may wrap and grow the row |
| `below` | `clamp` | three lines, none of them ever wrapping (the ladder) |
| `side` | `wrap` | today's row: badge beside the title, both wrapping freely |
| `side` | `clamp` | one line: title truncated, badge truncated, meta truncated on its own line |

Placement decides the wrapper's flex direction; fitting decides whether the children may
wrap. Nothing branches on the pair, which is what keeps the two axes honest.

## The shared part

```tsx
// react/src/components/WorkflowTracker/parts.tsx — internal, not re-exported
export const WorkflowRowText: React.FC<{
  title: React.ReactNode;
  /** The caller owns selection styling — bold + stepActiveColor stays outside. */
  titleClassName?: string;
  meta?: React.ReactNode;
  /** The rail's meta and the sub-step note read differently; the caller picks. */
  metaClassName?: string;
  badge?: React.ReactNode;
  badgeTone?: TrueColor;
  status: WorkflowStatus;
  palette: WorkflowPalette;
  customStatuses?: WorkflowCustomStatusMap;
  placement: "below" | "side";
  fitting: "wrap" | "clamp";
}>;
```

`status` is the caller's already-normalized status — both call sites run
`normalizeStatus` before reaching the part, exactly as they do today, so the part stays
ignorant of custom-status maps beyond the tint lookup `WorkflowBadge` already does.

Two consumers, one set of rules:

- **Rail step row** — `WorkflowTimeline.tsx:708-753`. The `flex flex-wrap items-center gap-2`
  wrapper around the label span + `WorkflowBadge`, and the `mt-1 text-xs leading-5` meta
  `<p>`, are replaced by one call. `titleClassName` carries the active-state classes the row
  computes today (`font-semibold` + `activeTitle` vs `font-medium` + neutral).
- **Detail-panel sub-step row** — `WorkflowDetailPanel.tsx:160-196`. Label + optional `note`
  map to title + meta; the `w-10 shrink-0 text-right` duration column and the leading
  `WorkflowStatusNode` stay outside the part, exactly as now.
- **Rail nested sub-step list** (`WorkflowTimeline.tsx:300-345`) already renders a single
  truncated label and no badge, so it has nothing to place and inherits the behaviour with no
  markup change.

Rendering rules, both axes:

- `placement="below"` → `flex flex-col` with the title, then the badge, then the meta; each
  block renders only when the data carries it. `placement="side"` → the current
  `flex flex-wrap items-center gap-2` around title + badge, meta beneath.
- `fitting="clamp"` → `min-w-0 truncate` on title and meta, and `maxWidth` on the badge.
  `min-w-0` on every flex child the part emits, because a flex item's default `min-width: auto`
  lets one long unbreakable word outrun `truncate`.
- Collapsed rail is inert: the row's text is already `sr-only` (`WorkflowTimeline.tsx:703-707`).

## Badge clamping — nothing new to write

`Pill` already truncates: `maxWidth` (`Pill.tsx:119`) puts an inline `max-width` on the root
alongside its `max-w-full`, and only then adds `truncate` to the inner span
(`Pill.tsx:251`, `:294-296`). `WorkflowBadge` (`parts.tsx:94-116`) forwards one new optional
`maxWidth` prop straight through. `WorkflowRowText` passes a cap under `clamp` — enough for a
long `step.badge` to ellipsize instead of widening or wrapping the row.

## The header's `LIVE` pill

`WorkflowTracker.tsx:148-197` keeps its own tweak rather than joining the part:

- `side` (and today): the pill is the `justify-between` sibling of the icon + text column.
- `below`: the pill moves inside the `min-w-0` text column, under the `h2` — same
  `mt-1`/gap rhythm as the eyebrow above the title, and the `justify-between` header loses
  nothing because the column simply becomes two-line.
- `clamp`: the `h2` takes `truncate`, the pill takes a `maxWidth`. A long title stops lifting
  the whole card.

The detail panel's header (`WorkflowDetailPanel.tsx:70-103`) is **out of scope** and keeps its
current layout.

## Scrollbar lane — a refund, not a prop

`ScrollArea` deducts `SCROLLAREA_LANE_PX` (10px, `pr-2.5`) from its content the moment the
vertical axis starts scrolling (`ScrollArea.tsx:504`), so the overlay bar — `right-0 w-2.5`,
`:531` — never sits on top of text. Where the content already trails ≥10px of padding inside
the scroller, that padding *is* the lane and the deduction is a double charge: the rows lose
10px exactly when the user drags the footer tall enough to scroll, which is the width theft
this fixes. The audit, per region:

| Region | Trailing padding *inside* the scroller | Lane |
| --- | --- | --- |
| Rail step list (`WorkflowTimeline.tsx:649`) | expanded `px-5` (20px) / collapsed `px-2` (8px) | `gutter={collapsed}` — refund expanded only |
| Footer controls (`WorkflowTimeline.tsx:917`) | expanded `px-5` (20px) / collapsed `px-2` (8px) | `gutter={collapsed}` |
| Active step's sub-step box (`WorkflowTimeline.tsx:419`) | none — its `p-3` is on the outer box, *outside* the viewport, so it cannot clear the bar | keep the lane |
| Details card body (`WorkflowDetailsCard.tsx:44`) | caller-supplied `details`, nothing can be assumed | keep the lane |

The collapsed rail pays its own lane because 8px is not a lane. `gutter` chooses a padding
class and nothing else — the overflow measurement (`activeStepScroll.ts:57-58` reads computed
`overflowY`) is untouched, and the rail's `table-fixed w-full` content class stays: it is what
stops one long unbreakable label setting the list's min-content width (`:655-664`).

> Correction to the design conversation: the sub-step box's `p-3` was first read as a refund
> candidate. It is not — that padding lives outside the viewport, so the bar would overlap the
> labels. It keeps its lane.

## Files touched

| File | Change |
| --- | --- |
| `react/src/components/WorkflowTracker/chrome.ts` | two members + JSDoc on `WorkflowTrackerStyleProps` (`:68`) |
| `react/src/components/WorkflowTracker/types.ts` | same two on `WorkflowTrackerProps` (next to `stepActiveColor`, `:233`) |
| `react/src/components/WorkflowTracker/parts.tsx` | `WorkflowRowText`; `maxWidth` on `WorkflowBadge` (`:94-116`) |
| `react/src/components/WorkflowTracker/WorkflowTimeline.tsx` | two props on `WorkflowTimelineProps` (`:447`); step row → `WorkflowRowText` (`:708-753`); `gutter={collapsed}` (`:649`, `:917`) |
| `react/src/components/WorkflowTracker/WorkflowTracker.tsx` | destructure + `styleProps` entry (`:97`); header pill (`:148-197`) |
| `react/src/components/WorkflowTracker/WorkflowTrackerRail.tsx` | destructure (`:252` block) + forward to `WorkflowTimeline` (`:503` block) |
| `react/src/components/WorkflowTracker/WorkflowDetailPanel.tsx` | two props; sub-step row → `WorkflowRowText` (`:160-196`) |
| `react/src/components/WorkflowTracker/WorkflowTrackerStepDetails.tsx` | forward the two props to `WorkflowDetailPanel` (`:75`) |
| `WorkflowTrackerParts.test.tsx`, `WorkflowTracker.test.tsx` | the suites below |
| `react/demo/src/kit-docs/components/workflow-tracker/` | fixture knobs + one example |

Standalone parts keep working unchanged: `WorkflowTrackerRail`, `WorkflowTrackerStepDetails`
and `WorkflowTrackerRollups` all `extend WorkflowTrackerStyleProps`, so the two props arrive
through the same object the composite already builds.

## Tests

In the existing WorkflowTracker suites:

1. `below` (default): the badge is a sibling block *after* the title and *before* the meta —
   asserted structurally (three element rows), not by class name.
2. `side`: badge and title share one wrapper — the pre-change shape.
3. `clamp`: title and meta carry truncation, and the badge is capped (assert the resolved
   `max-width` style and the truncation classes — jsdom lays nothing out, so the assertion is
   on the declarations, not on measured geometry).
4. `side + clamp` and `below + wrap` — the two cross combinations render, proving the axes are
   independent.
5. Header: `below` puts the `LIVE` pill inside the text column; `side` leaves it as the
   `justify-between` sibling; `clamp` truncates the `h2`.
6. Lane: rail step list and footer controls pass `gutter={false}` when expanded and `gutter`
   default when collapsed; the sub-step box and the details card keep the lane. (jsdom lays
   nothing out, so the geometry is handed over by the suite's own `stubRailLayout` and the
   assertion reads the viewport's padding class back off the DOM.)
7. Regression: an unbreakable 120-char label with `clamp` neither widens the rail nor grows the
   row (the `table-fixed` guard from `:655-664` still holds).

Targeted runs only, `TMPDIR=$PWD/.qa/tmp` prefixed. No `styles.css` change is expected — if one
turns out necessary, the Tailwind rebuild follows: `cd react && npx @tailwindcss/cli -i
./src/styles.css -o ./dist/index.css`.

## Docs and demo

- `workflowTrackerFixture.tsx`: both props as knobs, alongside the existing colour knobs.
- One new example, `ClampedRail.tsx` (working title): a 260px rail, deliberately long labels,
  `below + clamp`, next to the existing `CollapsibleRail` so the ladder reads against the
  wrapping row.
- The tracker's kit-docs page gains a short section: the three-line row is the default, `side`
  restores the old row, `clamp` is what keeps the rail from growing.
- Changelog: `statusPillPlacement` defaults to `"below"` — rows gain a line; `side` restores it.

## Out of scope

- The detail panel header's layout (explicitly excluded).
- Reserving badge/meta lines on rows whose data omits them.
- Vue — no `WorkflowTracker` exists there.
- Any new `ScrollArea` prop; the lane refund is a call-site choice, not an API change.
- Pill's own internals: `maxWidth` already does the truncation.
