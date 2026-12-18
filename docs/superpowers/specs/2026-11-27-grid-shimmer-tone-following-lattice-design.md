# GridBackground consumers: shimmer + tone-following lattice

Every component that paints a `GridBackground` gains two things. First, the `shimmer` boolean is exposed through each consumer's `grid` override object, so `grid={{ shimmer: true }}` turns on GridBackground's reduced-motion-safe highlight. Second, the lattice stops being hardcoded blue: each consumer's `gridTone` widens to `TrueColor | "auto"` and defaults to `"auto"`, which follows the component's theme tone. `GridBackground` itself is untouched — it already defaults to inherited `currentColor` and already ships the shimmer layer.

## Auto resolution and precedence

Precedence everywhere: `grid.lineColor` > explicit `gridTone` color > `"auto"` follows the component's tone > the component's untinted default. An untinted tone (missing, `"none"` or `"neutral"`) keeps today's color exactly, so every default render is unchanged; a tinted component tone now tints the lattice with it via `var(--color-<tone>-500)`.

| Component | `"auto"` follows | Untinted default |
| --- | --- | --- |
| TraceGraph | `tone` when it is a `TrueColor` | `"blue"` |
| NetworkGraph | the graph tone (`surfaceTone`) | `"blue"`; the empty-state robot follows the same resolved color so glow and lattice stay in sync |
| AgentMap | `panelTone` | `"blue"` |
| KnowledgeMap | the map's resolved `chain.controlsTone` (card accent, already floors neutral → kit blue) | `"blue"` |
| DiagramFlow | the `tone` prop when it is a `TrueColor` | its neutral `#a3a3a3` |

Type-wise `gridTone?: TrueColor | "auto"` with `@default "auto"` on AgentMap, NetworkGraph, KnowledgeMap (both `KnowledgeMapProps` and `KnowledgeMapSurfaceProps`), DiagramFlow (new prop, matching its siblings), and TraceGraph. A `TrueColor` membership check (the `TRUE_COLOR_HEX` palette keys, the same table the renderer resolves colors from) decides "is a tone" vs "untinted", so future surface values degrade to the fallback instead of leaking into the var.

## Shimmer

`"shimmer"` joins the `Pick<GridBackgroundProps, …>` list on every consumer's `grid` prop: AgentMap (whose `grid` also normalizes from `false | Pick<…>` to `boolean | Pick<…>` for parity with its siblings), NetworkGraph, KnowledgeMap ×2, DiagramFlow's `DiagramFlowGridProps`, and TraceGraph. GridBackground's existing shimmer rendering (animated overlay + reduced-motion handling) does the work; nothing new is needed in the component itself.

## Tests

For each of the five suites, three additions in the file's existing style:

1. `"auto"` follows a tinted tone — setting the component's tone (TraceGraph `tone="emerald"`, NetworkGraph `tone="violet"`, AgentMap `panelTone="sky"`, KnowledgeMap card tone, DiagramFlow `tone="amber"`) lands `var(--color-<tone>-500)` on the grid color var (or DiagramFlow's dot gradient).
2. Untinted renders today's color — the blue (or DiagramFlow's `#a3a3a3`) defaults hold with no tone set, and an explicit `gridTone` still wins over a tinted tone.
3. `grid={{ shimmer: true }}` renders GridBackground's shimmer layer (the `cj-grid-background-shimmer` element) inside the lattice host.

Existing grid tests (explicit `gridTone`, `GridBackground` overrides, defaults) must pass unchanged.

## Playgrounds and docs

- "Grid shimmer" toggle in every existing grid control group: AgentMapPage, NetworkGraphPlayground, TraceGraphPlayground, and the knowledge/diagram playgrounds where they exist.
- `grid / gridTone` PropsTable rows on the affected doc pages describe the new default: `"auto"` follows the component's theme tone, untinted keeps the historical color, and `grid={{ shimmer: true }}` animates the dots.
