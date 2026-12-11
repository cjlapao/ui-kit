# Canvas label playbook — theme-aware panels for every painted component

Date: 2026-12-11
Status: approved (design agreed with the human; first adopter: NetworkGraph)
Supersedes nothing; generalizes `2026-12-10-tracegraph-label-panels-design.md`.

## Why

TraceGraph's label pass went from grey-on-grey `fillText` to theme-aware panels
through four shipped commits (`f09fff1e`, `4f0c8a46`, `b16c3c97`, `13877e6b`), and each
step caught a bug jsdom could not see. Two other components are still at the starting
line of that journey: NetworkGraph paints bare `ctx.fillText(node.label ?? node.id, …)`
with no panel, no ellipsis and no collision avoidance, and KnowledgeMap hand-rolls the
row heuristic (`|Δy| < 16` + horizontal overlap) that the TraceGraph spec deprecated.
Everything reusable about the TraceGraph solution — placement math, palette arithmetic,
chip painting and the verification protocol — should be one implementation that adopters
call, not folklore.

## Decisions (agreed)

1. **One shared module owns math + painter.** `common/labels/` exports placement,
   ellipsis, palette and a chip painter. Components keep their scene, their canvas and
   their gate policy, and pass screen-space data in. Adoption is ~30 lines per component.
2. **The painter is shared so the visual language is code.** Every chip in the kit is
   the same rounded rect, fill, 1 px hairline border and centred text; a component
   cannot drift into its own row heuristic again.
3. **Component-tuned geometry becomes options** with TraceGraph's proven numbers as
   defaults (see the API). Adopters pass what their anchors need.
4. **The surface walk stays in the component** (it is React + `getComputedStyle` code),
   but the spec pins the exact recipe, and the notation traps live in one place:
   `parseColor` in `common/labels/palette.ts` knows every shape `getComputedStyle`
   answers with — `rgb()` both notations, `#hex`, `color(srgb …)` and Tailwind v4's
   `oklch()`/`oklab()` theme tokens — and the walk's transparency test is
   `parseColor(value)?.[3] === 0`, never a hand-rolled regex. An alpha-zero color in
   any of those notations still counts as transparent.
5. **Verification is protocol, not suggestion** (section “Verification”): jsdom answers
   every `getContext` with `null`, so canvas paint correctness is proven by the live
   probe, never by a unit test.

## Shared module — `common/labels/`

Zero-import pure files, same discipline as `common/traceGraph/labels.ts`: no DOM, no
canvas, no React; every function is a table an adopter's test can assert against.

### `placement.ts`

```ts
interface LabelEntry { id: string; x: number; y: number; text: string;
  priority?: boolean; pad?: number }
interface KeepOut { x: number; y: number; radius?: number }
interface LabelOptions {
  width: number; height: number; maxWidth: number;
  measure: (text: string) => number;
  max?: number;            // placed-label cap; default 160
  pad?: number;            // corner offset from the anchor centre; default 12
  gutter?: number;         // collision inflation; default 3
  margin?: number;         // viewport inset; default 8
  padX?: number;           // text inset inside the chip; default 6
  labelHeight?: number;    // default LABEL_PANEL_HEIGHT = 18
  keepOuts?: readonly KeepOut[];  // painted anchors a chip must not smother
}
interface PlacedLabel { id: string; text: string; truncated: boolean;
  x: number; y: number; width: number; height: number }
placeLabels(entries, options): PlacedLabel[]
ellipsizeLabel(text, maxWidth, measure): { text: string; truncated: boolean }
labelMaxWidth(zoom): number   // clamp(round(40 + 130·zoom), 72, 240)
```

Semantics unchanged from the shipped TraceGraph pass: candidates right → above → left →
below; a corner wins when the gutter-inflated box hits neither an already-placed chip
nor any keep-out square (radius, default 7); binary-search ellipsis with a
one-character floor and NaN-safe measuring; ordinary labels drop when every corner is
blocked, priority labels step to the first dot-free corner, prefer any on-canvas
corner over an off-card one, and are clamped back inside the canvas when no corner
fits — they never drop, and never drift off-card either.
`entry.pad` generalizes the corner offset so an adopter with fat anchors (a node ring)
pushes corners outside its own keep-out: an anchor must never block its own corners, so
callers set `pad ≥ radius + gutter + 2` (TraceGraph's own dot: 12 − 3 = 9 > 7).

### `palette.ts`

`labelPalette(background, text)` with today's exact strings — dark chip
`rgba(10,10,10,.95)` / border `rgba(255,255,255,.20)` / ink fallback `#f5f5f5`; light
chip `rgba(255,255,255,.95)` / border `rgba(0,0,0,.14)` / ink fallback `#404040` — the
`#hex` / `rgb()` / `rgba()` / `color(srgb …)` parser, the luminance rule
`(0.2126r + 0.7152g + 0.0722b) / 255 < .5`, the reads-on-its-own-chip text rule, and
the bounded 32-entry cache. An unparseable background is light.

### `paint.ts`

```ts
paintLabelPanel(ctx, placed, panel, style: { font: string; padX?: number }): void
```

roundRect-else-arcTo path, fill, 1 px border stroke, `textBaseline` middle → restored
alphabetic, `fillText` at `(x + padX, y + height / 2)`. The only canvas-touching file;
correctness proven by the probe protocol, not jsdom.

### `index.ts`

Re-exports. `common/traceGraph/labels.ts` is deleted in the refactor commit; TraceGraph
imports `common/labels` and passes its positions as `keepOuts` with default radius —
byte-identical behaviour, proven by probe parity (chip pixel counts must match the
pre-refactor runs exactly).

## Integration contract — every adopter

1. Paint labels **last**, in screen space, after the scene pass; on a second canvas
   when the base pass is GPU or expensive (TraceGraph), on the same canvas with
   `setTransform(dpr, 0, 0, dpr, 0, 0)` when it is a plain 2D buffer (NetworkGraph).
   The no-DOM-per-point invariant is non-negotiable.
2. Resolve the surface pair (text, background) from the host/canvas element:
   `getComputedStyle` colour; walk ancestors for the first opaque `backgroundColor` —
   transparent is `!value || value === "transparent" || parseColor(value)?.[3] === 0`;
   feed the found value to `labelPalette` unchanged (it parses `oklch(0.205 0 0)`-style
   Tailwind v4 surfaces — the notation that hid a dark card behind a white chip);
   fall back to `#ffffff`; watch `class`, `style`, `data-color-scheme` up the chain with
   a MutationObserver (adopters already have one for tone colours — extend it).
3. Build entries priority-first (selected/focused/hovered first — they never drop),
   slice text at 80 characters before measuring, cull off-viewport ±40 before placement,
   and own the visibility gate (TraceGraph: `labels && zoom ≥ 0.6`; NetworkGraph:
   `showLabels && zoom ≥ 0.8 && nodes.length ≤ 250`).
4. Pass **every** painted anchor as a `keepOut` with its true screen radius, and set
   `entry.pad` so a fat anchor clears its own corners (rule above).
5. Use `labelMaxWidth(zoom)` and the kit font `12px Inter, system-ui, sans-serif` so
   zoom graduates text identically everywhere.
6. Docs hygiene: pinning tests quote source lines — update the quote and the prose in
   the same commit as the source change, and let the prop description state the panel,
   ellipsis and collision behaviour.

## Verification protocol (mandatory per adopter)

- Unit tests cover only the pure module: corner walk (coordinates asserted), collision,
  keep-out census cases, ellipsis floor, viewport clamp, cap, palette strings including
  the `color(srgb …)` regression.
- Probe: `react/demo/probe/<component>-labels.{html,tsx}` on the live dev server
  (`class="dark"` + a light twin made by stripping the class), importing
  `../src/index.css`. Stub `webgl2` from `getContext` when a base canvas must be read
  back. Run headless Chrome (`--headless=new --no-sandbox --disable-gpu
  --enable-unsafe-swiftshader --virtual-time-budget=20000`), then:
  - chip pixel classes prove the palette side in both themes;
  - a **census with labels on vs off** proves anchors survive: count solid saturated
    cores (a ±3 px cross — inside an r≥4 disc, outside any 2.5 px stroke) and require
    on == off;
  - the ancestor walk is printed alongside for diagnosis;
  - `--screenshot` + `read_image` eyeball before committing. No probe result, no claim.
- Gates: scoped `npx vitest run` on the component + docs directories, `tsc --noEmit`,
  `eslint` on both source trees.

## First adopter — NetworkGraph

`useNetworkCanvas.draw()` today paints labels inside the node loop in world space
(`12/zoom px sans-serif` text, no panel, no collision). The refactor:

- delete the `fillText` block from the node loop and add a screen-space label pass at
  the end of `draw()` (same canvas, `setTransform(dpr,…)`), keeping the pinned gate
  string `(showLabels && v.zoom >= 0.8 && nodes.length <= 250)` intact;
- entries: `node.label ?? node.id` sliced to 80, culled ±40 px, priority =
  selected/focused/hovered;
- keep-outs: every visible node's screen position with radius
  `max(node.radius * v.zoom, 1.5) + 4` (disc plus its selection ring); entries carry
  `pad = max(12, radius + 5)` so a fat hub never blocks its own corners;
- surface pair: extend the existing `readColors` with the background walk (it already
  owns the theme MutationObserver) and hand `{text, background}` to `labelPalette`;
- measure + paint through the shared module; `maxWidth = labelMaxWidth(v.zoom)`.

NetworkGraph gains, for free, the TraceGraph behaviours its users never had: chips that
read on any theme, ellipsized long labels that zoom into full text, labels that walk
around each other and around every node.

## Non-goals

No new public props (NetworkGraph keeps `showLabels`; KnowledgeMap is a later adopter),
no public export of `common/labels` (internal, like the TraceGraph helpers), no DOM
label layer, no GPU text atlas, no i18n changes, no committed probes (the directory is
gitignored), no Vue.

## Testing & rollout

1. Spec commit (this file).
2. Extraction commit: `common/labels/` + TraceGraph repointed + shared test suite under
   `react/src/components/internal/` + docs excerpt re-points; TraceGraph probe counts
   must match the pre-refactor numbers exactly.
3. NetworkGraph commit: integration + its docs fixture prose + probe pair, both themes
   screenshotted and census-verified.
