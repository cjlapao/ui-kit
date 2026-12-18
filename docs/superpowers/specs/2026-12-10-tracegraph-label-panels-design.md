# TraceGraph label panels — theme-aware chips, ellipsized by zoom, placed without piling up

Date: 2026-12-10 · Status: approved · Component: `react/src/components/TraceGraph` (React only)

## Problem

Labels today are bare `fillText` on the overlay canvas: no panel, so they sit on top of
lattice, edges and each other; the 80-character hard slice never shows an ellipsis; and
the collision test is a row heuristic (`|Δy| < 18` plus horizontal overlap) that ignores
the real text box, so labels visibly pile up. The component's own controls already use a
theme-aware panel idiom (`bg-white/90 … dark:bg-neutral-900/90`), and DiagramFlow wraps
its text in panels that truncate with `…` — labels should feel like siblings of both.

## Decisions (agreed)

1. **Label content unchanged**: the panel holds only `node.label ?? id` — no value line.
2. **Collisions**: try corner candidates around the node in priority order; only when
   every corner is taken does an ordinary label drop. Priority labels never drop.
3. **Zoom graduates the text**: the panel's max width grows with zoom, so zooming in
   reveals full labels; zooming out shows short ellipsized snippets.
4. **Theme from the surface under the canvas**: the component resolves the first
   non-transparent computed `backgroundColor` above the host (the theme switch flips
   ancestor classes, which the existing MutationObserver already watches) and hands it
   to the renderer as `paint.background`; luminance of *that* decides light or dark
   panel. Text color cannot carry the signal — body text is a mid-grey (`#737373`) in
   both themes here, which read as "dark text" and pinned every panel light.
   Still no new public props and no new observers.
5. **Architecture A**: keep "no DOM per point" — panels are painted on the overlay
   canvas, and all placement math lives in a pure module so it is testable without a
   canvas (jsdom answers every `getContext` with `null`).

## API — `common/traceGraph/labels.ts` (new, pure)

```ts
export interface TraceLabelInput { id: string; x: number; y: number; text: string; priority: boolean }
export interface TraceLabelBox { x: number; y: number; width: number; height: number }
export interface TraceLabel extends TraceLabelBox { id: string; text: string; truncated: boolean }
export interface TraceLabelOptions {
  width: number; height: number;        // viewport, screen px
  maxWidth: number;                      // cap for the text itself, screen px
  measure: (text: string) => number;     // text width in px (caller wraps ctx.measureText)
  max?: number;                          // placed-label cap, default 160
}

export const TRACE_LABEL_HEIGHT = 18;    // 12 px font + 3 px padding top and bottom
export function ellipsizeTraceLabel(text, maxWidth, measure): { text: string; truncated: boolean }
export function placeTraceLabels(labels: readonly TraceLabelInput[], options): TraceLabel[]
```

`placeTraceLabels` contract (pure, deterministic, no imports beyond types):

- Input order is respected: the renderer sorts priority labels first, stable within each
  lane (scene order), as today.
- Per label: measure `text`; if wider than `maxWidth`, shrink by binary search over code
  points (`Array.from`) to the longest prefix whose `prefix + "…"` measures ≤ `maxWidth`
  (at least one character always survives) and mark `truncated`.
- Panel box: `width = measured(shown) + 12` (6 px padding each side), `height = 18`.
- Corner candidates around the node dot at `(x, y)`, tried in this order —
  right `(x + 12, y − h/2)`, above `(x − w/2, y − 12 − h)`, left `(x − 12 − w, y − h/2)`,
  below `(x − w/2, y + 12)`. The 12 px gap clears the 4 px dot and keeps each corner far
  enough from its neighbours that a guttered candidate never clips a diagonally adjacent panel.
- A corner wins when the box, inflated by a 3 px gutter, intersects no already-placed
  box, intersects no dot's 7 px keep-out square (every projected node is passed as
  `options.dots`, so a label whose corner would smother a neighbour's dot steps to the
  next corner — one goes up, its neighbour goes down), and lies inside the viewport
  with an 8 px margin on all sides. The keep-out never blocks a node's own corners:
  the 12 px gap minus the gutter leaves 9 px against a 7 px keep-out.
- `priority: true` labels take the first dot-free corner, falling back to the **right**
  corner unconditionally — the selected, focused or hovered point is never left nameless.
- Stops after `max` placed labels (default 160). Non-priority labels that fit nowhere
  are dropped silently, as today.

## Rendering — renderer.ts, the shared overlay pass

The label block in `draw()` runs after the GPU/fallback branch, so both backends get
identical labels for free. New sequence:

1. Cull to on-screen points (same bounds as today), build `{ id, x, y, text, priority }`
   entries, keeping today's gate: `priority || (paint.labels && view.zoom >= .6)`.
2. `maxWidth = clamp(round(40 + 130 · view.zoom), 72, 240)` screen px — ≈118 px at 0.6×,
   ≈170 px at 1×, unclipped for most labels at ≥1.6×.
3. `placeTraceLabels` with `measure` bound to `ctx.measureText` (font already set to
   `12px Inter, system-ui, sans-serif`).
4. Paint each placed label: rounded panel path (r = 5) filled then stroked 1 px, then
   `fillText` at `(x + 6, y + TRACE_LABEL_HEIGHT / 2)` with `textBaseline = "middle"`
   (restored to `"alphabetic"` afterwards).

**Palette** from `paint.background` (the effective background behind the transparent
canvas — `#hex`, `rgb()`/`rgba()`, or the `color(srgb r g b / a)` form Tailwind v4
computes; an alpha-zero `color(srgb … / 0)` still counts as transparent in the walk):
relative luminance `0.2126r + 0.7152g + 0.0722b` (sRGB, 0–1 channels);
< 0.5 → dark panel `rgba(10,10,10,.95)` + border `rgba(255,255,255,.20)` — neutral-950
under the neutral-900 the kit's surfaces use, so the chip reads as a chip;
≥ 0.5 → light panel `rgba(255,255,255,.95)` + border `rgba(0,0,0,.14)`.
The label keeps the theme's `paint.text` only when that color reads on the chip of its
side (same luminance test); a mid-grey falls back to the `#f5f5f5` / `#404040` the DOM
chips use, so the chip never paints grey-on-grey. The decision is cached in a small
module-level map keyed by `background|text`. No `shadowBlur` — per-frame cost, and the
.95 alpha already separates panel from lattice.

**roundRect compatibility**: use `ctx.roundRect` when present, else a manual
`moveTo/arcTo` path in a private `panelPath` helper (old Safari fallback backend).

**Unchanged**: the 160 cap, hover promotion through `hoverLabels`, `showLabels`
semantics (`true` / `"hover"` / `false`), the 80-character hard slice before measuring
(a guard, not the visible truncation), and the fact that labels are overlay-canvas text
— the region stays one DOM element.

## Error handling

- `measure` returning 0 or NaN (jsdom-safe anyway since no context): the label falls
  through to a zero-width box and normal collision rules — never throws.
- Unparseable `paint.background`: treat as a light surface → light panel; unparseable
  `paint.text` counts as bright, so the light panel falls back to `#404040` text.
- Empty label string after trimming: the caller passes `label ?? id`; a whitespace label
  measures ~0 and simply draws an empty chip — consistent with today's `fillText("")`.

## Testing

New `react/src/components/TraceGraph/labels.test.ts` (pure, fast):

- corner fallback: a full-placed right slot pushes the next label to above, then left,
  then below; all four taken drops an ordinary label.
- priority immunity: a priority label still draws at the right corner into an occupied
  slot, and its box joins the placed set.
- ellipsis: with `measure = t => t.length * 10` and `maxWidth = 60`, a 20-character label
  shows five characters plus `…`; a short label is untouched and `truncated === false`;
  an extreme cap still keeps one character.
- viewport rejection: a node pinned to the right edge takes the above corner (right
  candidate overflows); a node in no-man's-land is dropped.
- the `max` option caps placed count.

Existing suites must keep passing untouched: component tests read `paint` flags, not
pixels; the docs playground asserts DOM, not canvas. tsc + eslint clean.

## Demo and docs

- `examples/SinglePath.tsx`: one node gets a deliberately long label so the ellipsis
  and the zoom graduation are visible on the docs page as shipped.
- `traceGraphFixture.tsx` — the `showLabels` row description gains the panel/ellipsis
  sentence; nothing else in the tables changes.
- `TraceGraphPage.tsx` — the screen-reader sentence "the labels are text painted onto
  the second canvas" becomes "small theme-aware panels painted onto the second canvas";
  the same paragraph stays otherwise intact.

## Non-goals

- No new public props (`labelMaxWidth`, per-node overrides): the component already owns
  these decisions, YAGNI.
- No DOM label layer, no text atlas, no minimap label changes, no Vue (no Vue twin).
- No i18n keys — panel chrome is canvas paint, and the live region is untouched.
