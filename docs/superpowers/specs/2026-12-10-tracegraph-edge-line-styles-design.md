# TraceGraph edge line styles — solid, dashed, dotted, dash-dot

**Date:** 2026-12-10 · **Component:** `react/src/components/TraceGraph`, `common/traceGraph`
**Status:** approved by the caller, implementation follows this spec

## The problem

Every TraceGraph connection is painted the same way: one solid ribbon, tinted by `edge.tone`,
dimmed when the curve runs backwards in time. An app whose edges mean different things —
a tool call versus a retry versus a telemetry hop versus a merge — has no way to say so.
Colour alone is already spoken for by the lane, so the only free channel left is the line
itself.

The two backends do not even agree on today's one distinction: the canvas fallback dashes
back edges (`setLineDash([3, 5])`) at full alpha, while the WebGL path only dims them
(alpha .3) with no dash. The same graph looks different depending on which backend won
the context race.

## Behaviour wanted

An edge can opt into one of four named line styles, chosen by the app to encode whatever
its edge types mean. The graph stays semantics-free — it knows "dashed", not "retry".

- `style?: TraceLineStyle` on `TraceGraphEdge`; default solid. Unknown/undefined → solid.
- Four presets, defined once as **screen-pixel** patterns so a dash is the same size on
  screen at 10% zoom and at 800%, matching how `setLineDash` already behaves in the
  fallback:

  | preset   | period (px) | pattern (on/off, px)            |
  | -------- | ----------- | ------------------------------- |
  | `solid`  | —           | no mask                         |
  | `dashed` | 10          | 6 on, 4 off                     |
  | `dotted` | 6           | 1.5 on, 4.5 off                 |
  | `dash-dot` | 15        | 7 on, 3 off, 1.5 on, 3.5 off    |

- Selected/hovered emphasis (alpha 1, 2× ribbon width / 2.5 px line) keeps whatever
  pattern the edge has; the active-travel shimmer and sparkles are style-independent.
- Back-edge unification, as agreed:
  - an **unstyled** back edge renders `dashed` **and** dimmed to alpha .3 in *both*
    backends (fixing the fallback's full-alpha dash and the GPU's dashless dim);
  - an **explicit** `style` always wins — including over the back-edge default, and it
    lifts the automatic dim (a back edge can be a solid line if the app says so).

## API

```ts
// common/traceGraph/model.ts
export type TraceLineStyle = "solid" | "dashed" | "dotted" | "dash-dot";

export interface TraceGraphEdge {
  id: string;
  source: string;
  target: string;
  status?: TraceGraphStatus;
  tone?: string;
  style?: TraceLineStyle;   // NEW
  metadata?: unknown;
}
```

`layoutTraceGraph` already spreads `...edge` into `TracePositionedEdge`, so the style
reaches the renderer with no layout change. The component's `types.ts` re-export list
gains `TraceLineStyle` next to `TraceGraphEdge`. **No new component props** — styles ride
on the edges exactly like `tone` does, and there is nothing for a playground field to
set beyond the fixture toggle described below.

One source of truth for both backends, in a new pure module (unit-testable, no DOM):

```ts
// common/traceGraph/lines.ts
export interface TraceDashPattern { period: number; segments: [on: number, gap: number][] }
export const TRACE_DASH: Partial<Record<TraceLineStyle, TraceDashPattern>>; // solid → absent
export function traceStyleCode(style: TraceLineStyle | undefined): 0 | 1 | 2 | 3; // solid|dashed|dotted|dash-dot
export function resolveTraceEdgeStyle(edge: { style?: TraceLineStyle; back: boolean }): TraceLineStyle;
// explicit style wins; unstyled back edge → "dashed"; everything else → "solid"
```

The GLSL pattern constants and the fallback's `setLineDash` arrays are both derived from
`TRACE_DASH` (the fallback flattens `segments` to `[on, gap, …]`; the GPU constants are
written from the same table and a test pins the table's arithmetic: each pattern's
segments sum to its period).

## Rendering

### WebGL (`renderer.ts`) — shader dash mask

Chosen over CPU dash geometry (explodes vertex counts and forces re-meshing on every
zoom change, breaking the `setScene`-only-on-scene-change contract the streaming
animation relies on) and over a pattern texture (filtering artifacts on steep curve
segments; only four presets to justify texture plumbing).

- Vertex layout grows 12 → **14 floats** (stride 48 → 56 bytes): append `a_s` (cumulative
  arc length along the edge in **world** units, accumulated in `setScene` from
  `edge.points`) and `a_style` (0–3 via `traceStyleCode`; `resolveTraceEdgeStyle` is
  applied in `setScene`, so the buffer already carries the back-edge default). Node dots
  push `0, 0` for both. `lineCount = lines.length / 14`.
- Vertex shader passes `v_s = a_s * u_view.z` — screen pixels, so the pattern is
  zoom-stable — plus `v_style`.
- Fragment shader, line passes only (`u_points < .5`), core **and** halo: multiply alpha
  by a mask over `fract(v_s / period)` — for each `[on, gap]` segment, an on-window of
  `smoothstep` gates softened by `fwidth(v_s)` so dash edges antialias instead of
  aliasing. A dashed line therefore has a dashed glow, and the active-travel branch
  composes with the mask rather than replacing it.
- Lines with no dash to draw (solid, and forward edges by default) keep `mask = 1`, so
  only the two back-edge cases above change appearance; everything else is bit-identical.

### Canvas fallback (`drawFallback`)

- `ctx.setLineDash(flatten(TRACE_DASH[style]))` (or `[]` for solid) before the edge's
  path and its glow stroke; `ctx.lineCap = "round"` for `dotted`/`dash-dot` so dots read
  round, `"butt"` otherwise. The existing `edge.back ? [3, 5] : []` special case is
  deleted — `resolveTraceEdgeStyle` subsumes it.
- Back-edge alpha: `resolveTraceEdgeStyle` decides the dash; the stroke alpha becomes
  `.3` when `edge.back && !edge.style` (the fallback never dims today — this is the
  half of the parity fix, matching the GPU's existing .3), `.65` otherwise as today;
  selected/hovered still override to full alpha.

Picking is unchanged: `TraceHitIndex` tests the full polyline, gaps and all — a dash gap
is still one pointer target, same as canvas hit-testing implies today.

## Demo & docs

- `react/demo/src/kit-docs/components/trace-graph/fixture.ts`:
  `createTraceFixture(turns, edgeStyles = false)` — when on: planner search edges
  `dashed`, coder tool edges (`read`/`test`) `dotted`, merge edges `dash-dot`, the turn
  spine stays `solid`.
- `traceGraphPlayground.ts`: one toggle in **The run**, *"Vary line styles by what the
  edge connects"* (`prop: null` — it selects fixture edges, not component props),
  consulted by `traceOf`; `edgeLiteral` gains `style` to its printed key list so the
  Code view shows `style: "dashed"` on styled edges.
- New example `examples/EdgeStyles.tsx` (registered with the existing seven) showing a
  small run whose four edge kinds each carry a style.
- `TraceGraphPage.tsx`: one paragraph on `edge.style`, the four presets, and the
  back-edge convention (unstyled back edges are dashed + dim; an explicit style wins).
- No new i18n keys — the styles are canvas paint, not copy.

## Testing

- New `common/traceGraph/lines.test.ts`: `resolveTraceEdgeStyle` precedence (explicit
  beats back-edge default, back → dashed, forward → solid, unknown string → treated
  solid through `traceStyleCode`), `TRACE_DASH` segment sums equal the period.
- `model.test.ts`: `layoutTraceGraph` carries `style` through to `TracePositionedEdge`.
- `TraceGraph.test.tsx`: with the renderer mocked, styled edges reach `setScene` intact
  (`scene.edges` carries `style`), and a back edge with an explicit `style` is not
  rewritten.
- Playground print tests (`traceGraphSnippet.test.ts`, `traceGraphPreview.test.tsx`):
  the new toggle prints `style: "…"` literals when on and nothing when off.
- GLSL correctness is verified visually in the demo on both backends (the playground's
  Backend segment forces `renderer="canvas"` for the fallback path), per repo convention.

## Out of scope

- Vue port — TraceGraph exists only in the React package (verified by grep).
- Custom per-edge dash arrays, animated dash offsets, per-style legends.
- Edge labels or tooltips describing the style.
