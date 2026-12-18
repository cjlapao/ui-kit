# TraceGraph hover preview + per-item popover chrome

Date: 2026-11-27 · Status: approved · Component: `react/src/components/TraceGraph`, `common/traceGraph/model.ts`

## Summary

TraceGraph gains a passive hover preview in the spirit of NetworkGraph's `hoverHighlight`,
plus per-item popover chrome:

1. **Line hover** highlights the connection with the *selected-edge treatment* and paints
   both endpoint nodes with the same selected-style ring — visually identical to selection,
   but it never changes selection state or fires callbacks ("the node would just be the node").
2. **Node hover** gives the node the same emphasis.
3. **`showLabels?: boolean | "hover"`** — in `"hover"` mode labels appear only for hovered
   items; selected/keyboard-focused nodes keep their labels in every mode.
4. **`node.popoverPanel?: { variant?, tone?, padding? }`** styles the `renderNodePopover`
   panel per item, and the `×` close button follows the same resolved variant/tone.

## API

```ts
// react/src/components/TraceGraph/types.ts
showLabels?: boolean | "hover";              // default true (unchanged behavior)
hoverHighlight?: boolean;                    // default true

// common/traceGraph/model.ts — TraceGraphNode
import type { SurfacePadding, SurfaceTone, SurfaceVariant } from "../theme/Theme";
popoverPanel?: { variant?: SurfaceVariant; tone?: SurfaceTone; padding?: SurfacePadding };
```

`common/traceGraph/model.ts` is consumed only by the React component (verified by grep), and
`SurfaceVariant`/`SurfaceTone`/`SurfacePadding` already live in `common/theme/Theme.ts`, so the
model type stays precise without importing from `react`.

## Hover model

- `TraceGraph.tsx` adds `hoveredEdge: string | null` next to the existing `hovered` node-id
  state. The pointer-move `hitIndex.pick()` already returns `{ node?, edge? }`; when no node is
  hit we keep `hit.edge?.id ?? null` (node hits win ties, so a point over a node still hovers
  the node). The two states are mutually exclusive.
- Both clear on pan/drag (already done for `hovered`), `pointerleave`, and `disabled`; the
  cursor becomes `pointer` over lines too.
- Nothing else reacts to hover: no `onNodeSelect`/`onEdgeSelect`, no popover/tooltip for edges
  (tooltips stay node-only).

Paint options (`renderer.ts` `TracePaintOptions`) gain:

```ts
hoveredNodes: Set<string>;   // hovered node, or hovered edge's {source, target}
hoveredEdge: string | null;  // hovered connection id
hoverLabels: boolean;        // promote hovered items into the priority label lane
```

Computed in the component: when `hoverHighlight` is false all three are empty/false.
`labels` stays `showLabels === true`, so `"hover"` mode disables the bulk pass through the
existing gate.

- **Edges**: the three `paint.selectedEdge === edge.id` checks (GPU alpha ×1 vs .65/.3, glow
  width ×2, fallback lineWidth 2.5 vs 1.5) become
  `paint.selectedEdge === edge.id || paint.hoveredEdge === edge.id` — the exact selected
  treatment the user asked for. Active-dot animation is untouched.
- **Nodes**: hover joins the selected lane — the GPU selected/focused flag bit (node buffer
  push) and the fallback ring check become
  `selected || focused || hoveredNodes.has(id) || activeNodes.has(id)`. Hovered nodes render
  the static selected-style ring; genuinely active nodes keep their animated pulse.
- **Labels**: `priority = selected || focused || (hoverLabels && hoveredNodes.has(id))`.
  Priority labels already bypass the `zoom < .6` gate and occupancy culling, so hover reveals
  labels even zoomed out. `showLabels === false` → `hoverLabels: false`: labels never render.

Behavior table (`hoverHighlight` default true):

| mode | bulk labels | hovered node | hovered line | selected/focused labels |
| --- | --- | --- | --- | --- |
| `true` | zoom ≥ .6, occupancy-culled | ring + label | selected look + endpoints ring + endpoint labels | always |
| `"hover"` | off | ring + label | selected look + endpoints ring + endpoint labels | always |
| `false` | off | ring | selected look + endpoints ring | always |
| `hoverHighlight={false}` | per mode, minus all hover promotion | — | — | always |

## Per-item popover chrome

The `renderNodePopover` overlay currently hardcodes
`<Panel variant="elevated" tone={tone} corner={corner} padding="xs">` and a neutral `×` button.
Resolution per field, falling back to today's values:

```ts
const chrome = overlayNode?.popoverPanel;
const popoverVariant = chrome?.variant ?? "elevated";
const popoverTone    = chrome?.tone ?? tone;   // SurfaceTone; component tone today
const popoverPadding = chrome?.padding ?? "xs";
```

`corner` stays the component's. The chrome applies to the tooltip overlay as well (same
surface). The close button keeps the static `buttonClass` base (Tailwind classes must stay
static for the JIT scanner) and adds inline styles derived from the resolved values: border
color from `var(--color-{popoverTone}-500)` when the tone is not `"none"`, hairline/transparent
border for `simple`/`glass` variants, matching the panel chrome ("same variant, tone").

## Tests (`TraceGraph.test.tsx`, renderer is mocked; assert `setScene` paint args)

1. Hovering a line (pointermove over an edge midpoint with no node nearby) → paint
   `hoveredEdge === edge.id`, `hoveredNodes` = `{source, target}`.
2. Pointer over a node sitting on a line → `hovered` node set, `hoveredEdge` null (node wins).
3. `hoverHighlight={false}` → paint hover fields stay empty on the same pointermove.
4. `showLabels="hover"` → paint `labels: false, hoverLabels: true`; `showLabels={false}` →
   `hoverLabels: false`; default → `labels: true, hoverLabels: true` on hover.
5. `node.popoverPanel = { variant: "glass", tone: "emerald", padding: "md" }` → popover Panel
   renders glass/emerald/md chrome (class/attr assertions) and the close button carries the
   emerald inline border/tint; absent fields keep `elevated`/component tone/`xs`.

## Demo/docs

- `TraceGraphPlayground`: "Labels" select `On / Off / On hover` (replacing the boolean toggle)
  and a "Tint popover with node tone" toggle that sets `popoverPanel={{ tone }}` on the demo
  nodes, so painting is visible end to end.
- `TraceGraphPage` PropsTable: `showLabels` row gains `"hover"`, new `hoverHighlight` row,
  `renderNodePopover` row documents `node.popoverPanel` + tone-following close button.

## Compatibility

- Defaults preserve today's rendering; hover effects are purely additive and passive.
- `showLabels` boolean values keep working (`"hover"` is the only new value).
- `TraceGraphNode.popoverPanel` is optional; existing data is unaffected. Layout functions
  spread node fields through, so positioned nodes keep the chrome.
