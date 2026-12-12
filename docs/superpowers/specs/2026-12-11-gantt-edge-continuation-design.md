# Gantt horizon-edge continuation rendering — design

Date: 2026-12-11 · Status: approved by user (visual companion round: chevron/fade/hatch mockups)
Companion to: `2026-12-11-gantt-view-horizon-design.md`

## Problem

The per-rung view horizon ends the rendered window mid-bar on fine rungs. Today bars are not
clipped at the window edge at all: the row timeline cell has no overflow clip, so long bars
flow past the grid into the link gutter and read as **finished** wherever they happen to be
cut off. The same leak exists for dependency links (link SVG is `overflow-visible`).

## Decision summary (from the companion session)

- **Bars**: clip to the window edge, square the clipped end, and mark it with a
  continuation treatment that says "the task continues beyond".
- **One style drives all surfaces** — bars, link stubs, mirrored left edges — selected via
  a **prop only**: `continuationStyle?: "chevron" | "fade" | "hatch"`, default `"chevron"`.
  No toolbar control; the demo docs page gets a picker.
- **Milestones outside the window**: an **edge chip** — a small diamond in the task color
  pinned ~2 px inside the row's window edge, native `title` = `name — date`, decorative
  (`aria-hidden` aside from the title).
- **Links**: **in scope now** — link paths are clipped to the window via an SVG `clipPath`,
  and every endpoint whose bar is off-window gets a stub marker at the edge in the same
  three-style vocabulary. Detour routing is untouched; clipping is presentation-only.

## Visual vocabulary

| Style | Bar clipped end | Link off-window endpoint |
| --- | --- | --- |
| `chevron` (default) | square end + bold `»` inside the bar at the edge (`«` mirrored left) | solid triangle stub pointing out at the edge |
| `fade` | square end + ~14 px gradient dissolving toward the edge | stroke gradient fade near the edge |
| `hatch` | square end + ~12 px white diagonal-stripe band | small hatched square at the edge |

Markers are decorative: `aria-hidden`, no information carried — bars keep their real dates
in tooltips/aria-labels.

## Bars & milestones semantics

- Bar div clipped to `[max(left,0), min(right, timelineWidth)]`; rounded corners only on
  non-clipped ends.
- **Progress fill stays true to the full task span**: the fill is computed against the
  full (unclipped) width and then clipped, so a 60 %-done task clipped at 20 % shows its
  progress edge at its true position, not at 60 % of the visible sliver.
- Drag handles on clipped ends are hidden (they are off-window); body-drag still works.
- The drag ghost clone is clipped with the same helper so it can't leak either.
- Row timeline cells gain `overflow-hidden` as a hard safety net in both kits. The link
  layer lives outside the row cells as its own overlay, so right-detour visibility in the
  gutter is unaffected.

## Engine additions (`common/gantt/time.ts`, pure)

```ts
export type GanttContinuationStyle = "chevron" | "fade" | "hatch";
export const GANTT_CONTINUATION_STYLES: readonly GanttContinuationStyle[];
export interface ClippedSegment { left: number; width: number; clippedLeft: boolean; clippedRight: boolean; }
export function clipSegmentToWindow(startPx: number, endPx: number, windowPx: number): ClippedSegment | null;
export function offWindowSide(x: number, windowPx: number): "left" | "right" | null;
```

`clipSegmentToWindow` is shared by bars, link endpoints and the drag clone;
`offWindowSide` drives milestone chips and link stub sides. Re-exported from both kit
barrels next to the horizon helpers.

## Tests

- Engine: clip inside / left-out / right-out / fully-out / boundary-touch; `offWindowSide`
  sides; style table completeness.
- React + Vue component (on a clamped rung, e.g. 10-min): clipped bar width + square end;
  marker rendered per style incl. switching chevron→fade→hatch; left-edge mirror; milestone
  chip appears for off-window milestone and not for in-window; link SVG has a clipPath and
  an off-window endpoint produces a stub.
- Demo docs gantt page: 3-way style picker drives the prop.

## Not in scope

Auto-scroll-to-reveal off-window items; minimap/overview strip (candidate future answer to
"where am I in the whole plan"); changing horizon table values.
