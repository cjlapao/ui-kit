# Trace Graph grid background

Add the AgentMap's decorative lattice background to `TraceGraph`, following the established NetworkGraph/KnowledgeMap shape: a `grid` prop and a `gridTone` prop on `TraceGraphProps`, on by default.

## API

In `react/src/components/TraceGraph/types.ts`, alongside the existing display props:

- `grid?: boolean | Pick<GridBackgroundProps, "pattern" | "size" | "lineColor" | "dotSize" | "opacity" | "fade" | "fadeStart">` — `@default true`. `false` hides the lattice; an object overrides the `GridBackground` settings. `grid.lineColor` overrides `gridTone`.
- `gridTone?: TrueColor` — `@default "blue"`. Theme color of the lattice, applied as `var(--color-<tone>-500)`.

JSDoc follows the NetworkGraph/KnowledgeMap wording ("Decorative lattice behind the canvas…"). `GridBackgroundProps` is imported as a type from `../GridBackground`; `TrueColor` from `../../theme/Theme`. No other prop changes, no Vue work (TraceGraph is React-only), no renderer, camera, or i18n changes.

## Rendering

In `TraceGraph.tsx`, destructure `grid = true` and `gridTone = "blue"`; derive `gridEnabled = grid !== false` and `gridOverrides = typeof grid === "object" ? grid : undefined`.

Inside the keyboard-operated `hostRef` div — before the two canvases so plain DOM order keeps the lattice beneath them — render, when enabled:

```tsx
<GridBackground
  className="cj-trace-graph__grid"
  pattern="dots"
  size={32}
  lineColor="var(--cj-trace-graph-grid-color, var(--color-blue-500, #3b82f6))"
  dotSize={1.5}
  opacity={0.35}
  fade="radial"
  {...gridOverrides}
/>
```

and, only when the lattice is enabled, merge `--cj-trace-graph-grid-color: var(--color-<gridTone>-500)` into the host's existing inline style (`height`, `cursor`), the same mechanism AgentMap and NetworkGraph use. The lattice is static and decorative: `GridBackground` already renders `aria-hidden` and `pointer-events: none`, so hit-testing, pointer capture, the camera, and the renderer are untouched. Defaults match AgentMap's map: dots, 32 px lattice, 1.5 px dots, 35 % opacity, radial fade.

## Tests

In `TraceGraph.test.tsx`, mirror the three NetworkGraph grid tests:

1. The dot lattice renders by default (`radial-gradient` background, `32px 32px` size) and disappears with `grid={false}`.
2. `gridTone="emerald"` sets `--cj-trace-graph-grid-color` to `var(--color-emerald-500)` on the graph host.
3. `grid={{ pattern: "grid", size: 48, opacity: 0.4 }}` switches to line gradients, 48 px spacing, and 0.4 opacity.

## Docs and demo

- `react/demo/src/kit-docs/components/trace-graph/TraceGraphPage.tsx`: one `PropsTable` row for `grid / gridTone` describing the defaults and the `lineColor` override, in the table's existing prose style.
- `react/demo/src/kit-docs/components/trace-graph/TraceGraphPlayground.tsx`: a "Lattice background" control group — show toggle, pattern select (Dots/Lines), and tone select — copied from NetworkGraphPlayground's grid controls and forwarded as `grid={grid}` / `gridTone={gridTone}`.
