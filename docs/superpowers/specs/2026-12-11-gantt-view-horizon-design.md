# Gantt fine-rung view horizon — design

Follow-up to `2026-12-11-gantt-zoom-ladder-10min-design.md`.

## Problem

The body grid renders one `<div>` per fine-level column and the header one per
column per level — three DOM nodes per column, no windowing. At the fine rungs
this explodes: a quarter-long dataset on the `1m` rung (5760 px/day) is
~130,000 minute columns × 3 ≈ 400k nodes, and the scroll width is unusable
anyway (1 day = 5760px, a quarter = 460,800px). `computeViewRange` pads the
data span by ±7 days and renders all of it at every zoom — fine for `1d`/`1w`
cells, impossible for minute cells.

## Goal

At fine rungs the chart renders a bounded window around what the user is
looking at, not the whole padded data span — while every coarse rung (and the
quarter preset in particular) keeps rendering the full window as before.

## The table (`GANTT_RUNG_HORIZONS`, common/gantt/time.ts)

One-sided horizon in ms; the window is `anchor ± horizon`. Numbers keep the
fine level between ~24 and ~90 columns (the DOM budget) while staying a
meaningful slice of time; each is ≥ the rung's own cell-width needs.

| Rung | Horizon | Fine cells | Reads as |
| --- | --- | --- | --- |
| `1m` | ±30 min | 60 | half an hour of minutes (user-set) |
| `5m` | ±2 h | 48 | a morning in five-minute blocks |
| `10m` | ±4 h | 48 | a half-day of ten-minute blocks |
| `30m` | ±8 h | 32 | a working day of quarter-hours |
| `1h` | ±12 h | 24 | a day's work in hours |
| `6h` | ±2 d | 16 | a long weekend in blocks |
| `12h` | ±1 w | 28 | the week span in half-days |
| `1d` | ±45 d | 90 | a month span with slack (the month preset lands here) |
| `1w` | — | | unbounded; a quarter must render whole (90 days = 13 cells) |

## Semantics

- **Anchor.** The date pinned at the centre of the visible timeline region
  when the user last changed zoom (preset buttons, `+/−` keys, steppers,
  ctrl+wheel). Before any zoom action: `today` when it lies inside the padded
  data range, else the range's middle. Scrolling alone never moves the anchor
  — panning pans *within* the window, and the window can't jitter by feeding
  `scrollLeft` back into the range.
- **Viewport fill.** The table is a floor, not a ceiling:
  `effectiveViewHorizon` grows the window until it spans the visible timeline
  (×1.25 slack), so a horizon never leaves a dead strip beside the grid.
  An unmeasured viewport (jsdom) keeps the pure horizon — deterministic tests.
- **Zoom compensation.** A rung step re-anchors the window, so the timeline
  origin shifts between renders. `stepZoom` predicts the next window's start
  and folds `shiftPx` into the pointer/centre scroll math, keeping the date
  under the pointer (or the centre) stationary across the transition.
- **Everything follows the window**: `timelineWidth`, `buildTimeScale`,
  `todayX`, bar/link geometry and `useGanttDrag({ rangeStart })` all consume
  the clamped `range`, so drag→date mapping and hit-testing agree with pixels.
- Coarse `1w` (and any rung absent from the table) renders `computeViewRange`
  exactly as before.

## Components

Both kits rename the old `range` memo to `fullRange` and derive `range` from
`fullRange` + `rung.id` + `baseAnchor`/`anchorRef` + measured viewport width
(`viewportPx`, measured on mount/resize; the scroller unmounts under the
skeleton, so re-measure when those branches flip). `captureAnchor()` runs at
the top of `stepZoom` and before preset jumps (`zoomToPreset` /
`onZoomTo` wrapper). The grid container gains `data-gantt-grid` for
testability.

## Drive-by fix: Vue numeric `:style` values

Vue — unlike React — never appends `px` to numeric style values; the raw
number lands in `style` and the CSSOM discards it. The Vue Gantt family bound
its entire geometry layer (`leftWidth`, `timelineWidth`, `todayX`, bar
left/width, row heights…) through bare numbers, which renders as *no style at
all* in the browser. Fixed with an explicit `px()` helper across
`Gantt.vue`, `GanttBodyRow.vue`, `GanttCell.vue` and `GanttTaskBar.vue` —
mandatory now that the clamped window shifts every origin.

## Tests

- Engine: table completeness/monotonicity, `clampViewRange` centring and
  minimum-window growth, `effectiveViewHorizon` fill/no-shrink rules, bounded
  scale column counts (60 minute cells; 24 hour cells).
- Components (both kits): minute-rung grid width 240px / 60 columns over a
  40-day spread; hour-rung window centred on today (bar at 576px of 1152px);
  data-middle anchor fallback when today is outside the data (React);
  week rung renders the full padded window (React).
