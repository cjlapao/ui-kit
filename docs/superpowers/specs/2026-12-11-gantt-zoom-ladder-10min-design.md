# Gantt zoom ladder + 10-minute span — design

**Date:** 2026-12-11 · **Status:** approved · **Modules:** `common/gantt`, React & Vue Gantt, i18n, demo

## Problem

Gantt zoom is a continuous pixels-per-day number: `±`, pinch and keys multiply by
1.15–1.25 and never settle on a known scale, so the header labels and the grid
can sit at any arbitrary width. The finest scale is 1 hour, so quick tasks
(minutes long) have no measurable size on the board. The toolbar spans
(Hour/Day/Week/Month/Quarter) are loose px/day constants, not definitions of a
cell size.

## Goal

Zoom becomes a **discrete ladder of cell sizes**; every zoom state is a known
scale, and the spans name rungs of that ladder:

| rung  | cell     | px/day | cell width | landing span        |
|-------|----------|--------|------------|---------------------|
| `1m`  | 1 min    | 5760   | 4 px       | — (zoom step only)  |
| `5m`  | 5 min    | 3456   | 12 px      | — (zoom step only)  |
| `10m` | 10 min   | 2880   | 20 px      | **`10min` (new)**   |
| `30m` | 30 min   | 1728   | 36 px      | — (zoom step only)  |
| `1h`  | 1 hour   | 1152   | 48 px      | `hour`              |
| `6h`  | 6 hours  | 384    | 96 px      | `day`               |
| `12h` | 12 hours | 192    | 96 px      | `week`              |
| `1d`  | 1 day    | 96     | 96 px      | `month`             |
| `1w`  | 1 week   | 16     | 112 px     | `quarter`           |

Decisions already made with the requester:

1. **Strictly discrete.** Every zoom action (± buttons, Ctrl/⌘-wheel, keyboard
   +/−, span pills) lands on a rung; a controlled numeric `zoom` is quantized to
   the nearest rung; `onZoomChange` only ever emits rung values.
2. **Snap follows the rung.** A dragged bar lands on the visible grid lines of
   the current rung whenever the cell is finer than the nominal snap unit.
3. Spans `5m`/`30m` rungs are reachable by stepping but get **no toolbar pill**;
   the pill row grows to six: `10 min · Hour · Day · Week · Month · Quarter`.

## Engine (`common/gantt`)

### `types.ts`

- `GanttRungId = "1m" | "5m" | "10m" | "30m" | "1h" | "6h" | "12h" | "1d" | "1w"`.
- `GANTT_ZOOM_LADDER: GanttRung[]` — ordered (zoomed-in → zoomed-out), each
  `{ id, cellMs, pxPerDay }` with the values of the table above (literal ms
  constants; `types.ts` stays free of `time.ts` imports, as today).
- `GANTT_ZOOM_PRESETS` becomes the span → rung map (6 entries, source of truth
  for `zoomForSpan`):
  `10 min→2880, Hour→1152, Day→384, Week→192, Month→96, Quarter→16`.
- `GanttZoomTier` gains `"10min"`: `"10min" | "hour" | "day" | "week" | "month" | "quarter"`.
- `GANTT_MIN_ZOOM = 16`, `GANTT_MAX_ZOOM = 5760` (the ladder ends).
- `GANTT_HOUR_PX_PER_DAY` and `pickBaseUnit` stay exported unchanged for
  backward compatibility, marked `@deprecated` — internal callers move to the
  ladder.

### `time.ts`

- `rungForZoom(pxPerDay): GanttRung` — nearest rung by log distance.
- `zoomForRung(id): number`, `stepRung(pxPerDay, dir, minZoom?, maxZoom?): number`
  — neighbour rung among the ladder entries inside `[minZoom, maxZoom]`; clamps
  at the ends.
- `snapDate(ms, snap, pxPerDay?)` keeps its signature; with `pxPerDay` the
  quantisation unit is now `min(nominalUnit, cellMs)` — the bar snaps to the
  visible cell when the cell is finer than the nominal snap:

  | snap    | cell ≥ nominal            | cell finer than nominal        |
  |---------|---------------------------|--------------------------------|
  | `none`  | raw ms                    | cell grid (cell < 1 day)       |
  | `hour`  | `startOfHour`             | cell grid                      |
  | `day`   | `startOfDay`              | cell grid (12h/6h/1h/30m/…)    |
  | `week`  | `startOfWeek`             | cell grid when cell < 1 week   |

  Omitting `pxPerDay` keeps the classic day/none semantics.
- Cell-grid quantisation is calendar-aligned: sub-hour cells are seeded from
  `startOfHour` (cell sizes divide the hour; DST-safe), 6h/12h cells from
  midnight + hour arithmetic (`00/06/12/18`, `00/12`), day/week cells unchanged.
- `buildTimeScale` derives the rung from `pxPerDay` and builds fine+coarse:

  | rung           | fine level                              | coarse level                        |
  |----------------|-----------------------------------------|-------------------------------------|
  | `1m`/`5m`/`10m`/`30m` | cell columns, `HH:MM` labels merged by the width rule (smallest divisor-of-hour whose merged width ≥ 20 px), `major` on `:00` | hours — hour-number labels, `major` + day-number sublabel at midnight |
  | `1h`           | hours (today's hour level: merged labels, `major` at midnight) | days |
  | `6h`           | `00/06/12/18` blocks, `major` at `00`   | days                                |
  | `12h`          | `AM`/`PM` halves (Intl `dayPeriod`), `major` at midnight | days          |
  | `1d`           | days (today's day level)                | months                              |
  | `1w`           | weeks `W##` (today's week level)        | months                              |

- New label helpers: `formatClock(ms)` (`HH:MM`, h23), `formatDayPeriod(ms)`
  (Intl `dayPeriod: "short"`).
- Body grid lines + the `major` border keep following the **fine level** — no
  render-layer change beyond what the engine emits.

## React & Vue components (mirror each other)

- `zoom` resolves once: clamp → `rungForZoom` → `zoom = rung.pxPerDay`. All
  geometry, scale, drag and events use the quantized value.
- ± buttons / keyboard +/− / wheel step **one rung** (`stepRung`). Wheel
  accumulates `deltaY` (threshold ≈ 120, reset on direction change) so trackpad
  pinch walks the ladder instead of rocketing through it.
- Span pills jump directly (`zoomForSpan`), matching the current tier-centered
  scroll re-entry (recenter when `rung.id` changes — replaces `pickBaseUnit`
  in `scrollTierRef`).
- Keyboard nudge `stepMs` follows the same effective snap unit as dragging.
- Drag range tooltip shows `HH:MM` on every sub-day rung (was: `zoom >= 24`).
- `minZoom`/`maxZoom` props filter the ladder used for stepping and clamping.
- Toolbar: six pills from `GANTT_ZOOM_PRESETS`; active pill logic (log distance
  < 0.15) keeps working — unlabeled rungs (`5m`, `30m`) match no pill by
  construction.

## i18n

`kit.gantt.zoom10min` in all five catalogs: en `"10 min"`, es `"10 min"`,
fr `"10 min"`, de `"10 Min"`, pt `"10 min"`.

## Demo / docs / samples

- `ganttFixture.tsx`: `GANTT_SPANS` + `"10min"` (labels: "10 minutes"),
  `zoomOfSpan` map → rung values, prop-table texts for `initialZoom`
  (default 192 = Week), `initialSpan` (six names), `minZoom` (16),
  `maxZoom` (5760).
- `ganttPlayground.ts`: nothing structural (options come from `GANTT_SPANS`).
- `GanttPage.tsx` copy: "five presets" → six.
- Existing examples keep compiling; no example pins old px/day values except
  tests.

## Tests

- **Engine** (`gantt-engine.test.ts`): preset table → 6 entries/new values;
  `rungForZoom` midpoint behaviour; `stepRung` clamping + bounds filtering;
  sub-hour `buildTimeScale` (minute columns, merged `HH:MM` labels, `:00`
  majors, hour coarse level); 6h/12h levels; `snapDate` follows the rung
  (day→6h grid, none→10m clamp, week stays week on the `1d` rung).
  `pickBaseUnit` legacy tests stay green (unchanged behaviour).
- **Component** (`Gantt.test.tsx`): default uncontrolled zoom 16 → 192
  (Week active); toolbar preset expectations → new rung values; hour-scale
  assertion re-anchored from 288 to 1152; controlled quantization test
  (`zoom={48}` renders as the 96 rung).
- **Demo**: preview test "five presets" → six; snippet test gains a
  `initialSpan="10min"` case.

## Out of scope

- Month/year cell rungs (coarsest is `1w`; the quarter span shows weeks).
- New `GanttSnap` values — snapping follows the rung, no fixed `10min`/`5min`
  snap pins.
- `vue/dist/types` build artifacts (regenerated by the build).

## Compatibility notes (intentional behavior changes)

- `zoomForSpan`/preset px/day values change (e.g. `day`: 48 → 384 px/day).
- Default uncontrolled zoom: 16 → 192 px/day (still the Week span).
- `zoom`/`onZoomChange` are still px/day numbers, but only rung values appear.
