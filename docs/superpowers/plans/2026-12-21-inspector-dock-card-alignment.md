# Aligned inspector pair implementation plan

[Approved design](../specs/2026-12-21-inspector-dock-card-alignment-design.md) · `6965b4b7`

- [ ] In `react/demo/probe/`, extend the alignment probe into a measuring
  harness: one page, five host shapes for `DiagramFlow` (docked `height={620}`,
  default `560`, `fullHeight` in a 620px parent, stacked, `inspectorResizable`),
  each with a node selected, reporting the canvas-card and dock-card rects,
  their top/bottom delta and the card-to-card distance. Record the failing
  baseline from the current CSS before editing it.
- [ ] Add the CSS-contract describe to `NetworkGraph.test.tsx` that reads
  `network-graph.css` and pins: open rule `gap:12px`;
  `--inspector-open > .cj-network-graph__main { padding:2px }`; base
  `.cj-network-graph__main` carries no padding; `__inspector-inner` keeps
  `padding:2px`; reduced motion disables the main-column transition. Verify it
  fails against the current file.
- [ ] In `network-graph.css`, change the open gap `16px → 12px`, add the
  `--inspector-open > .cj-network-graph__main { padding:2px }` rule with its
  `transition:padding 240ms ease`, and add `.cj-network-graph__main` to the
  `prefers-reduced-motion` transition kill list. Say why the two pixels exist
  in the comment, so the next reader does not "fix" the clearance away.
- [ ] Re-measure with the probe: every shape reports the same top and bottom
  for the two cards and a 16px card-to-card gap. Also confirm the no-dock
  render still puts the canvas card flush with the layout root.
- [ ] Run the DiagramFlow, diagram-flow and NetworkGraph Vitest suites with
  coverage disabled plus React lint and type checks. Confirm
  `DiagramFlow.test.tsx` and `NetworkGraph.test.tsx` pass unedited. Record any
  deviations here.

## Verification
