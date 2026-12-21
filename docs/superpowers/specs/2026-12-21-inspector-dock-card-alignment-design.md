# Aligned inspector pair — the canvas card shares the dock's 2px inset

Date: 2026-12-21 · Scope: React only, `DiagramFlow` and `NetworkGraph` (the two hosts of
`network-graph.css`). The Vue kit has no inspector.
Follows: `2026-11-30-unified-inspector-dock-design.md`, `2026-11-19-network-graph-inspector-design.md`

## Problem

Measured in headless Chrome against the playground's own props (`height={620}`,
`inspector`, node selected — probe: `react/demo/probe/df-align.*`, gitignored):

| element | docked 620 | `fullHeight` in 620 |
| --- | --- | --- |
| canvas card `[data-diagram-flow]` | 24 → 646 (622) | 1212 → 1832 (620) |
| inspector card `.cj-inspector-dock` | **26** → 646 (620) | **1214** → **1830** (616) |

The inspector card sits **2px below** the canvas card when docked — and 2px short of it at
*both* ends under `fullHeight`. Card-to-card distance is **18px**, though the layout grid
says `gap:16px`. All three measurements are the same two pixels.

## Cause

One rule, the shared dock idiom — [network-graph.css:10](../../../react/src/components/NetworkGraph/network-graph.css):

```css
.cj-network-graph__inspector-inner { min-height:0; height:100%; padding:2px; overflow:hidden; }
```

The aside must clip for the `0fr → 1fr` reveal, and the wrapper's `padding:2px` keeps the
dock's Panel rim out of that clip — "ring-clearance padding", named as such in
`plans/2026-12-20-knowledge-map-mobile-format.md` and pinned by a CSS-contract test in
`knowledge/knowledge.test.tsx`. With `box-sizing:border-box` those 2px come off the dock's
box, while the canvas column — `.cj-network-graph__main` — has no matching inset, so the
two cards start at different lines.

`DiagramFlow` makes it worse in the docked case: it hands the dock an inline
`minHeight: height` ([DiagramFlow.tsx:1503](../../../react/src/components/DiagramFlow/DiagramFlow.tsx)),
so the row grows to `height + 4` — taller than the canvas card's `height + 2` — and the
dock slides down 2px instead of being inset symmetrically. `NetworkGraph` and `AgentMap`
pass no min-height, which is why they show 2px at both ends rather than a shift.

## Decision

**While a dock is open, the canvas column carries the same 2px inset as the dock's
wrapper, and the grid gap gives back what the inset takes.** Two declarations in
`network-graph.css`, no component or prop change:

```css
.cj-network-graph.cj-network-graph--inspector-open { …; gap:12px; }
.cj-network-graph--inspector-open > .cj-network-graph__main { padding:2px; }
```

- `padding:2px` on the main column (not on the Panel) keeps the Panel's own box — and its
  ring, shadow and `h-full` contract — untouched; it moves the card inside its cell.
- `gap` 16 → 12 so the **card edges stay 16px apart**: 2 (canvas inset) + 12 + 2 (dock
  inset). The reserve the layout spends on chrome — 16px — is exactly what it was, so
  `useInspectorResize`'s `hostWidth − 16` guard needs no change.
- Both rules are keyed to `--inspector-open`, so **every render without an open dock is
  unchanged**: no inspector, or an inspector mounted with nothing selected, still puts the
  canvas card flush with the host's box.
- Stacking needs no extra rule: `--stacked` keeps the same 12px gap, now between two
  equally inset cards, so stacked cards also share one left and right edge and keep the
  16px they were designed with.
- The padding animates with the dock: `transition:padding 240ms ease` on `__main`, added to
  the file's existing `prefers-reduced-motion` kill list, so opening the inspector is one
  motion instead of a 2px snap plus a column grow.

Both hosts share `network-graph.css`, so `NetworkGraph` is fixed by the same two lines —
which is the point: this is the grammar of the docked inspector, not a DiagramFlow tweak.

## Rejected alternatives

- **Drop the vertical half of the ring-clearance padding (`padding:0 2px`).** Truly flush,
  but it removes the clearance the `overflow:hidden` reveal was given, on all four hosts,
  and the KnowledgeMap contract test pins `padding: 2px` in its docked rule. It needs a
  rim-clip inspection per host per variant (outlined, glass, raised, dark) before it is
  safe; the gain over the chosen rule is 2px.
- **Move the inset to the grid root (`padding:2px` on `.cj-network-graph`) and clear the
  wrapper's.** Changes every render, including the common no-inspector one, and the aside
  still clips on its own edges, so the clearance has to come back anyway.
- **Patch `diagram-flow.css` only.** Forks shared grammar to one host and leaves
  `NetworkGraph` — same file, same defect — wrong. Rejected by the shared-source rule.
- **Remove the inline `minHeight: height` on the dock.** Fixes the down-shift only by
  making it a 2px inset at both ends; still misaligned, and it removes a deliberate floor
  for short hosts.

## Out of scope

`AgentMap` (`.cj-agent-map__inspector-inner`, same 2px) and `KnowledgeExplorer` (its docked
`.kit-knowledge-inspector { padding:2px }`) carry the same offset and are **not** touched
here: AgentMap's main column is a map plus a legend column, and KnowledgeMap's docked height
comes from a JS-measured `--kit-knowledge-inspector-height` written against the view panel,
so each needs its own measurement pass and its own contract tests. Vue: no inspector.

## Testing

- CSS contract (jsdom has no layout, so the file is the unit): the open rule sets
  `gap:12px`; `--inspector-open > .cj-network-graph__main` sets `padding:2px`; the base
  `.cj-network-graph__main` rule sets no padding; `__inspector-inner` keeps `padding:2px`;
  reduced motion kills the main transition.
- Real geometry: the throwaway probe asserts, per host shape (docked 620, default 560,
  `fullHeight`, stacked, `inspectorResizable`), that the canvas and dock rects share top
  and bottom to 0.05px and that `dock.left − canvas.right === 16`.
- `DiagramFlow.test.tsx` and `NetworkGraph.test.tsx` pass unedited — no DOM change.
