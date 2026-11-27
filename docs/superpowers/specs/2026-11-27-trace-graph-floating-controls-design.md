# Trace Graph floating controls

Replace TraceGraph's top toolbar row with NetworkGraph's floating chrome: a frosted camera pill anchored bottom-right inside the canvas host, and a search chip floating top-right. The divider-bearing top bar disappears entirely — the canvas host becomes the only content of the panel body. `showControls` now gates the floating overlays instead of the top bar; when false, neither the pill nor the chip renders.

## Layout

Both overlays reuse NetworkGraph's exact pill treatment — `absolute … z-10 flex items-center gap-0.5 rounded-lg border border-neutral-200 bg-white/90 p-1 shadow-sm backdrop-blur dark:border-neutral-700 dark:bg-neutral-900/90` — with `IconButton size="xs" variant="ghost" color="slate"`.

- **Bottom-right pill** (`bottom-3 right-3`, stable hook `data-trace-controls`): Fit (NetworkGraph's corner-brackets SVG), zoom out (minus SVG), the `%` readout as NetworkGraph's `min-w-[3.5ch] px-1 text-center text-[11px] tabular-nums` span, zoom in (`Add` icon), and the follow toggle as a target/crosshair SVG `IconButton` keeping `aria-pressed={follow === "following"}` and the Pause/Resume/Follow copy. Zoom-out/zoom-in additionally disable at the `minZoom`/`maxZoom` bounds from the `viewLabel` readout, NetworkGraph-style.
- **Top-right search chip** (`right-3 top-3`, stable hook `data-trace-search`): the existing input (same `aria-label`/placeholder from `kit.traceGraph.search`, same disabled rule) inside a frosted chip; the results list keeps its current markup, opening downward — full room, unlike a bottom-anchored dropdown which the host's `overflow-hidden` would clip.

All copy flows through the existing `LABEL_KEYS` literals — no new catalog keys, no i18n churn. The `Details` button, empty state, sr-only help/status lines, and keyboard model stay exactly as they are.

## Pointer and wheel isolation

The host div owns canvas drags, picks, and wheel zoom, so the overlays must not leak into them. Each overlay React-stops `onPointerDown` (the host's React pointer handlers never see control clicks, so clicking a button never starts a drag or a click-through pick) and React-stops `onWheel`. The host's wheel zoom is a native `addEventListener`, immune to synthetic stopping, so its handler also early-returns when the event target is contained in either overlay (refs). Typing in the search input is already safe — the host's key handling ignores events whose target is not itself.

## Tests

Keep the existing role-based tests working unchanged (accessible names come from `srLabel`/placeholder and are untouched), and add:

1. With controls shown, the host contains the `data-trace-controls` pill with buttons "Fit", "Zoom out", "Zoom in" and "Follow live", and the search chip hosts the "Find a point" textbox.
2. `showControls={false}` renders neither overlay (no "Fit" button, no textbox).
3. Wheeling over the pill does not pause follow mode (the native handler's containment check).

## Docs

- `TraceGraphPage.tsx`: the `showControls` sentence in the PropsTable describes the floating pill and top-right search chip; the a11y "Toolbar and help copy" phrasing becomes pill/search wording.
