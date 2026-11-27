# TraceGraph full-size props + fitted zoom-out clamp

Date: 2026-11-27 · Status: approved · Component: `react/src/components/TraceGraph`

## Summary

Two TraceGraph props:

1. **`fullWidth` / `fullHeight`**, mirroring NetworkGraph and AgentMap exactly (names and
   defaults): the canvas fills the container width by default, and can fill a parent with a
   defined height, overriding the fixed `height`.
2. **`disableZoomOutWhenFitted`** (opt-in): once the whole graph fits, zooming out further is
   disabled — the zoom-out button greys out and wheel/pinch/handle zoom-out clamp at the
   fit level.

## API

```ts
/** Fill the height of a parent with a defined height (overrides `height`). */
fullHeight?: boolean;   // default false — NetworkGraph/AgentMap parity
/** Fill the available width. @default true */
fullWidth?: boolean;
/**
 * Keep the whole graph in frame: the minimum zoom becomes the level where
 * everything fits — capped at 100% — so zooming out further is disabled.
 */
disableZoomOutWhenFitted?: boolean;  // default false
```

## Full size

`fullWidth` (true): Panel root gets `w-full`; false: `w-fit max-w-full` — same semantics as
NetworkGraph's `cj-network-graph--full-width` / `--intrinsic-width` pair.

`fullHeight` (true): the height chain is Panel root `flex flex-col h-full` + `flexBody`
(its body sections already carry `flex-1 flex flex-col min-h-0`) + the inner graph wrapper
becomes `flex-1 min-h-0 relative min-w-0` + host `height: "100%"` instead of the `height`
prop. The existing host ResizeObserver makes the canvas follow parent resizes, and the fit
effect re-frames when the size changes. A sized parent is the host's responsibility — exactly
the sibling contract.

`panelProps.className` stays merged with the root classes.

## Fitted zoom-out clamp

Floor zoom, computed with the *same bbox math as the auto-fit* (padding 56 baked into
`fitTrace`), capped at 100% so a tiny graph rests at natural size instead of being
force-spread above 1:

```ts
fitZoom  = min(1, (width − 112)/max(112, bw), (height − 112)/max(72, bh))   // null when empty
floorZoom = disableZoomOutWhenFitted && fitZoom != null ? max(minZoom, min(fitZoom, maxZoom)) : minZoom
```

`floorZoom` replaces `minZoom` everywhere the lower bound is enforced:

- `zoomAt` clamp (wheel/pinch, pill ±, keyboard +/−, `zoomBy` paths),
- `handle.zoomTo`,
- the `fit()` camera command and the auto-fit/follow fits (`fitTrace` lower bound),
- the pill's zoom-out button `disabled` (`viewLabel <= floorZoom * 100`).

`disableZoomOutWhenFitted=false` → identical behavior to today. The floor tracks scene and
container size reactively (new nodes lower it; a taller parent raises it toward 1).

## Tests (`TraceGraph.test.tsx`)

- `fullHeight` renders the fill chain (h-full/flex classes on Panel root + body, host height
  100%); default keeps the 480px inline height.
- `fullWidth={false}` root uses fit-content width classes.
- Clamp on, small graph (fits at 100%): zoom-out button disabled at the fit level; `−` key /
  zoomAt floor at 100%, zoom-in unaffected.
- Clamp on, big graph: floor equals the fit level (< 1), zoom-out stops there.
- Clamp off (default): zoom-out stays enabled at minZoom (regression guard).

## Demo/docs

Playground: "Full height (sized parent)" + "Full width" toggles (preview wrapper gets a
fixed height when full height is on) and a "Disable zoom-out when fitted" toggle.
PropsTable rows for all three props; the `minZoom/maxZoom` row mentions the floor interplay.

## Compatibility

Additive: defaults keep every embedding pixel-identical. `disableZoomOutWhenFitted` is a
deliberate UX lock for monitoring-style canvases (small graphs pinned at natural size).
