# Graph viewport `minHeight` — design

Date: 2026-12-16 · Status: approved · Scope: `NetworkGraph`, `TraceGraph`, `AgentMap`, `KnowledgeMap` (+ `KnowledgeExplorer` pass-through via `KnowledgeMapSurfaceProps`) — React kit only; the Vue kit has none of these components.

## The ask

All four graph components take their height from a prop (or from a measured
parent under `fullHeight`) with an internal hard floor. Callers who want "never
smaller than this, but otherwise as it is today" have no lever: `height` pins,
`fullHeight` obeys the parent, and neither can say *at least*. Add one prop,
`minHeight`, that does exactly that:

- **unset → nothing changes.** The style objects stay byte-identical (the house
  twin test guards it).
- **set → the graph viewport is never shorter than that value**, whichever
  source would otherwise have made it smaller.

## The prop

```ts
/**
 * Minimum height of the graph viewport, in CSS pixels (number) or any CSS
 * length (string, e.g. "40vh", "12rem"). Unset — the current behavior: the
 * height prop (or the measured parent under fullHeight) rules alone. Set —
 * the viewport never renders shorter than this: it raises a smaller `height`
 * and floors a smaller fullHeight parent. An invalid value (NaN, negative,
 * empty string) behaves as unset.
 */
minHeight?: number | string;
```

`number | string` is the kit's established sizing shape —
`common/utils/cssLength.ts:14` resolves it (`number` → px, string passed
through untouched), already used by `DropdownButton` and `MenuButton`, and the
`number | string` precedent for this family is `MemoryLibrary.maxHeight`
(`MemoryLibrary.tsx:97`). No new shared token is introduced.

Invalid values are treated as unset: a number that is not `Number.isFinite` or
is `<= 0`, and a string that is empty after trim.

## Resolution contract (uniform across the four)

| input        | effect                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| unset/invalid | style objects untouched → byte-identical render                                                                          |
| number       | JS clamp at the height source: `Math.max(baseHeight, minHeight)` — layout math, canvas measure and skeleton all agree   |
| string       | `style.minHeight = cssLength(minHeight)` on the sizing element — CSS resolves `max()` against the base; the components measure their canvas with `ResizeObserver`/`getBoundingClientRect`, so the measured size automatically reflects the clamped box |

Interaction rules:

- **height mode**: `height={200} minHeight={400}` → 400.
- **fullHeight mode**: the same floor applies against the parent-driven height
  (the "never below minHeight" promise holds in both modes).
- Existing hard floors survive: final height ≥ `max(existingFloor, minHeight)`
  (160 NetworkGraph `NetworkGraph.tsx:335`, 120 KnowledgeMap
  `KnowledgeMap.tsx:219`, 160 AgentMap `AgentMap.tsx:241`; TraceGraph has none).
- TraceGraph/KnowledgeMap hard floors stay as they are: a `minHeight` smaller
  than the component's floor cannot make the canvas smaller than the floor.

## Rejected alternatives

- **JS-only clamp** (`Math.max` everywhere, strings resolved through a
  measurement probe): `%`/`vh` values cannot be compared in JS without probe
  machinery; more invasive on the existing numeric paths; risks non-identical
  renders for untouched callers.
- **CSS custom property per component** (`--cj-*-min-height` + a stylesheet
  rule): the CSS vars in these components are theme tokens (grid colors); using
  one for a layout input is indirection around a plain inline-style prop.

## Per-component placement

**NetworkGraph** (`types.ts:71-72` beside `height`; `NetworkGraph.tsx`).
Numeric: clamp `graphHeight` (`NetworkGraph.tsx:335`) with `Math.max` — the
graph box (`:691-707`) and the skeleton box (`:954`) already emit
`{ height, minHeight: graphHeight }`, so the floor flows to both. String: the
box/skeleton style gains `minHeight: cssLength(minHeight)` beside the existing
pair (CSS renders `max(graphHeight, value)`). Under `fullHeight` the box style
is currently `{}`; with `minHeight` set it becomes `{ minHeight: cssLength(v) }`
(numeric floors it in px, string in its own unit) — the canvas inside is
measured (`useNetworkCanvas.ts:365`) and picks the clamped box up.

**TraceGraph** (`types.ts:28`; `TraceGraph.tsx`). Canvas div (`:332`) carries
`height: fullHeight ? "100%" : height`. Numeric: clamp the fixed-mode number
(and seed the initial `size` state, `:67`, with the same clamp so the first
frame agrees). String: `style.minHeight = cssLength(v)` beside it in both modes
— under `fullHeight` it floors `"100%"`, otherwise the fixed height; the
ResizeObserver (`:200`) measures the clamped rect. Under `fullHeight` a numeric
floor likewise arrives as `minHeight: cssLength(v)` (there is no JS height
source to clamp when the parent rules) — the same element, one mechanism.

**AgentMap** (`AgentMapProps` in `AgentMap.tsx`; no `height` prop exists).
`graphHeight` (`:241`) is the numeric heart: `420` fixed, or measured
(`viewportHeight`, floored 160 / 45 % rule) under `fullHeight`. Numeric:
`graphHeight = Math.max(computed, minHeight)` — one clamp lifts the ScrollArea
(`:397`, `style={{ height: graphHeight }}`), the canvas frame, the canvas and
the project layout (`:244`, `top: graphHeight / 2` centering). String:
`minHeight: cssLength(v)` goes on the `cj-agent-map__viewport` style (`:393`)
— the element the fullHeight measure observes — and on the orbs `ScrollArea`
style so the fixed-mode viewport stretches to the floor (project circles keep
the computed layout then; documented in the JSDoc). The skeleton root mirrors
the floor when set and not `fullHeight`, so loading and loaded agree on height.

**KnowledgeMap** (`KnowledgeMapProps.height` `knowledge/types.ts:244`, and
`KnowledgeMapSurfaceProps` `:320` so `KnowledgeExplorer` forwards it through its
existing `{...map}` spread, `KnowledgeExplorer.tsx:138`, with no explorer code
change). Canvas host (`KnowledgeMap.tsx:380`): numeric →
`height: fullHeight ? undefined : Math.max(120, height, minHeight)` plus the CSS
floor; the measure branch (`:219`) uses the prop when fixed and unfloored, and
`rect.height` (already CSS-clamped) whenever `fullHeight` or a string floor is
set; the camera's initial `size` state (`:49`) takes the numeric floor too.
Under `fullHeight` the host has no inline height; the CSS `minHeight` floors it
and the ResizeObserver reports the result.

## Docs and playgrounds

Each component's kit-docs page gains a PropDoc row for `minHeight` (the
fixture prop tables: `networkGraphFixture.tsx`, trace-graph's fixture,
`agentMapFixture.ts`, `knowledgeExplorerFixture.ts` — the map group for the
explorer) stating what the number and the string do in height and fullHeight
mode, mirroring the existing `height`/`maxHeight` rows. Each playground gains
one number control, `0 = off`, mirroring `maxHeight`'s "px, 0 grows" idiom
(`knowledgeExplorerPlayground.ts:206-215`): the string shape stays documented,
not clicked — same as `MemoryLibrary.maxHeight`. Snippet tests that cross-check
the prop tables against `types.ts` gain the row.

## Tests

Per component (`NetworkGraph.test.tsx`, `TraceGraph.test.tsx`,
`AgentMap.test.tsx`, `knowledge.test.tsx`), following the byte-identical twin
idiom:

1. unset → no `minHeight` in the emitted styles; the untouched twin matches
   (existing `NetworkGraph.test.tsx:899, :914` guards keep their meaning).
2. numeric raises: `height=200 minHeight=400` → 400px (NetworkGraph/TraceGraph
   box styles, KnowledgeMap canvas host + measure branch, AgentMap `graphHeight`
   via the single-project `top: graphHeight / 2` centering).
3. numeric below the existing floor → the floor still wins (e.g. NetworkGraph
   `height=100 minHeight=50` → 160).
4. string → `style.minHeight` verbatim (`"40vh"`) on the sizing element, both
   modes.
5. invalid (`NaN`, `-5`, `""`) → behaves as unset.
6. Explorer forwards `map.minHeight` to the map canvas host.

Playground preview tests gain the control's wiring assertions where those suites
enumerate fields.
