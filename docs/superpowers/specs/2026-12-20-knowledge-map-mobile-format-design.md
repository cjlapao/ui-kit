# Knowledge map mobile format — design

Date: 2026-12-20 · Status: approved · Scope: React kit (`KnowledgeMap`, `KnowledgeExplorer`) + shared i18n + kit-docs playground. The Vue kit has no knowledge components; there is nothing to port.

## The problem

`KnowledgeMap` docks the topic legend right at ≥600px layout width and below the canvas otherwise. In `fullHeight` with the legend below, the legend wrapper is `shrink-0` and the ScrollArea cap is `100%` (`KnowledgeMap.tsx`, `legendCap`), so a tall legend — AEON's Memory page carries 14+ tags — refuses to shrink and crushes the flex-filled canvas to nothing. On a phone the whole card becomes the MAIN TAG list, with the camera pill floating over it (AEON `MemoryPage.tsx` renders `<KnowledgeExplorer fullHeight>` inside a flex host). None of the three kit rungs (`COMPONENT_FORMATS`) is drawn by these components yet, and the playground cannot exercise any mobile shape.

## Decisions (with the alternatives rejected at the brainstorm)

1. **Mobile legend = legend sheet.** The map keeps the whole card; the legend lives as a persistent bottom strip ("Main tag · 14 tags") that raises a scrolling sheet over the canvas. Rejected: (a) always-visible capped block below the map — permanently spends ~⅓ of a thumb-sized card on the filter; (b) horizontal chip rail — drops the desktop checkbox/count grammar and needs a Select-all chip.
2. **Tablet = the desktop composition** (the ladder's meaning: same composition, dressed for tighter widths). Rejected: always-bottom dock on tablet (second legend shape for no gain); tablet = mobile (a 10" landscape has room for the full dock).
3. **One `format` per workspace, top level on both components.** `KnowledgeMap.format` for standalone maps; `KnowledgeExplorer.format` forwarded to the map view. The `map` bag (`KnowledgeMapSurfaceProps`) stays format-free. Rejected: a `map.format` bag entry — two places that can disagree, needing precedence rules.
4. **Sheet closing: strip toggle + tap-outside closes and selects.** The strip is the persistent control; a non-drag tap on the visible canvas above the open sheet closes it _and_ runs the normal select pass; Escape closes; drag-pan never closes. Rejected: explicit-close-only (stray open sheet feels stuck); modal backdrop (map goes dark while filtering — the whole point is to watch the canvas react).
5. **The `fullHeight` bottom-legend crush is fixed format-independently** — hosts that never adopt `format` (today's AEON) must stop rendering legend-only. Rejected: fix only inside `format="mobile"` (leaves current consumers broken).

## Public API

The ladder is the theme's (`common/theme/ComponentFormat.ts`), never forked:

- `KnowledgeMap.tsx` exports `KNOWLEDGE_MAP_FORMATS = COMPONENT_FORMATS` and `type KnowledgeMapFormat = ComponentFormat`.
- `KnowledgeExplorer.tsx` exports `KNOWLEDGE_EXPLORER_FORMATS = COMPONENT_FORMATS` and `type KnowledgeExplorerFormat = ComponentFormat`.
- `format?: ComponentFormat` `@default "desktop"` on `KnowledgeMapProps` and `KnowledgeExplorerProps`, JSDoc drawing each rung and naming what it drops.
- The explorer forwards: `{...(format ? { format } : {})} {...map}` into `KnowledgeMap`. The library view and the inspector render identically on every rung (the library may design its own rungs later).

### What each rung draws

| rung      | legend                                                                                                                |
| --------- | --------------------------------------------------------------------------------------------------------------------- |
| `desktop` | today, byte-identical: right dock at ≥600px (`legendPosition` honored), below otherwise                               |
| `tablet`  | the desktop composition — same dock rules, same legend markup; never the sheet                                        |
| `mobile`  | strip + sheet at **any** width; `legendPosition` ignored; `data-legend-position="sheet"`; card carries `data-sheet-open` |

The format wins over the width heuristic: `mobile` draws strip + sheet even at 800px. The legend gate is unchanged everywhere: the strip renders only with `onTopicSelect`, `showLegend` (default true), not `loading`, and at least one cluster — exactly what gates the docked legend today.

### The strip

Full-width button pinned to the bottom of the map card, below the canvas (same inset grammar as the docked bottom legend):

- Label: `copy("topic")` + state — `{count} tags` when every topic is on, `{on} of {total} on` otherwise (all-off reads `0 of N on`).
- Leading swatch: neutral when all-on, the first enabled cluster's tone when filtered.
- Chevron flips with the state; `aria-expanded` + `aria-controls` point at the sheet; sr label from the new i18n keys.

### The sheet

- Absolutely positioned inside the canvas box, flush to its bottom edge: height = content, capped at `min(55% of the canvas box, 320px)`, floor 120px; checkboxes scroll in the kit `ScrollArea`.
- The markup **is** the desktop legend's fieldset — uppercase title, tri-state Select all, tone `Checkbox` + tabular count per cluster — rendered through the same `legendContent` builder into a second container (one source, two hosts).
- No backdrop; the canvas above stays visible and pannable. Single-pointer drag pans without closing; a non-drag tap closes **and** selects. Escape closes — while open it consumes Escape before the canvas's clear-selection path.
- Opening keeps focus on the strip button; the checkboxes follow in tab order.
- The camera pill anchors above the strip when closed and above the sheet's top edge when open (the existing "reserve the pill's zone" grammar, extended).
- 180ms ease slide/fade; nothing under `prefers-reduced-motion`. Open state is internal `useState`; it auto-closes when the legend gate disappears (loading, empty clusters).

### The desktop/tablet bottom fix (format-independent)

In column (legend-below) mode the layout stops crushing the canvas: the canvas keeps `min-height: 120px` and cannot shrink below it, and the legend column is `flex: 0 1 auto; min-height: 0` with its ScrollArea cap bounded to 45% of the measured layout height (floor 96px) instead of `100%` in `fullHeight`. Fixed-height bottom legends keep today's numbers when the measured height is small; the observable change is only "the legend can no longer eat the canvas".

### Shared i18n (common/i18n, `knowledge` namespace, all six builtIn languages)

- `topicTags`: `"{count} tags"` — strip, all-on.
- `topicOn`: `"{on} of {total} on"` — strip, filtered.
- `showTopicFilters` / `hideTopicFilters` — strip button sr/tooltip.

## Non-goals

Touch pinch-zoom (canvas gestures stay as they are: drag-pan, ctrl/⌘-wheel zoom); the library's own mobile rungs; AEON-side wiring (passing `format` from its shell viewport detection is an AEON follow-up once the kit version bumps).

## Verification

- `knowledge.test.tsx`: a `describe` per drawn rung (desktop stays byte-identical + pins the bottom fix; tablet has no sheet; mobile covers strip states, open/close, close-and-select, Escape, `showLegend={false}`, ignored `legendPosition`); explorer forwarding; library/inspector byte-identical across rungs. `componentFormat.test.ts` pins both new exports to `COMPONENT_FORMATS`.
- Playground (kit-docs Knowledge Explorer page): a Format choice on the live preview + snippet emitter, a `PropDoc` row per rung, per-rung hint, preview tests per rung; fixture carries enough topics (~12+) to exercise the sheet's scroll.
- Commands: `TMPDIR=$PWD/.tmp npx vitest run knowledge --coverage.enabled=false` (react), demo preview/snippet tests, `npm --prefix react run lint`.
