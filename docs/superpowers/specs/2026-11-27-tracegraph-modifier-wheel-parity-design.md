# TraceGraph wheel parity with NetworkGraph

Date: 2026-11-27 · Status: approved · Component: `react/src/components/TraceGraph`

## Summary

TraceGraph's mouse model becomes NetworkGraph's: **mouse drag pans, zoom requires the
keyboard** — the wheel only zooms while Ctrl (⌘/trackpad pinch, which browsers deliver as
Ctrl+wheel) is held. A plain wheel is left to the page: the graph never `preventDefault`s it.
Exact parity, no new props — same scheme everywhere in the kit.

## Change

`TraceGraph.tsx` wheel listener: after the existing `disabled || loading` and the pill/search
chrome guards, add `if (!event.ctrlKey) return;` **before** `preventDefault()`, then zoom as
today. So:

| gesture | before | after |
| --- | --- | --- |
| wheel | zoom (always captured) | page scrolls; graph untouched |
| Ctrl/⌘+wheel, pinch | zoom | zoom (captured) |
| left drag | pan | pan (unchanged) |

NetworkGraph's modifier checks on its *keyboard* handler stay out of scope; its pointer side
is a plain left-drag pan, which TraceGraph already matches.

## Copy

`kit.traceGraph.help` gains the modifier across all five built-ins, phrasing it the way the
diagram/network graphs already do ("Ctrl + scroll to zoom"): e.g. en
"Drag to pan; Ctrl + scroll or pinch to zoom. …". The TraceGraph docs page's follow-mode
paragraph updates "Drag, scroll, pinch…" accordingly.

## Tests

- Existing wheel tests gain `ctrlKey: true` (the pill-over guard only matters for captured
  wheels).
- New: plain wheel does not capture the event (`fireEvent.wheel` returns `true`, follow mode
  and the pill's zoom % unchanged) while Ctrl+wheel does (`false`, pauses following).

## Compatibility

Behavioral change by request: embedding full-viewport apps (e.g. Tauri) must now hold Ctrl to
wheel-zoom — matching every other kit canvas; the pill, keyboard and pinch paths are
unaffected.
