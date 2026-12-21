# Aligned inspector pair implementation plan

[Approved design](../specs/2026-12-21-inspector-dock-card-alignment-design.md) · `6965b4b7`

- [x] In `react/demo/probe/`, extend the alignment probe into a measuring
  harness: one page, ten host shapes — `DiagramFlow` docked `height={620}`,
  default `560`, `fullHeight` in a 620px parent, stacked, `inspectorResizable`,
  and no dock; plus the public `Inspector` docked, `fullHeight`, stacked and
  closed — each reporting the two card rects, their near/far delta and the
  card-to-card distance. Record the failing baseline from the current CSS
  before editing it.
- [x] Add the CSS-contract describe to `NetworkGraph.test.tsx` that reads
  `network-graph.css` and pins: open rule `gap:12px`;
  `--inspector-open > .cj-network-graph__main { padding:2px }`; base
  `.cj-network-graph__main` carries no padding and is the only rule that pads
  it; `__inspector-inner` keeps `padding:2px`; reduced motion disables the
  main-column transition. Verify it fails against the current file.
- [x] In `network-graph.css`, change the open gap `16px → 12px`, add the
  `--inspector-open > .cj-network-graph__main { padding:2px }` rule with its
  `transition:padding 240ms ease`, and add `.cj-network-graph__main` to the
  `prefers-reduced-motion` transition kill list. Say why the two pixels exist
  in the comment, so the next reader does not "fix" the clearance away.
- [x] **Deviation, scope widened mid-flight:** the harness grew the four
  `Inspector` shapes and found the same 2px there — `inspector.css` declares
  in its header that it mirrors `network-graph.css`, so it got the same two
  declarations under its own prefix plus its own contract describe in
  `Inspector.test.tsx`. Leaving the declared mirror wrong while fixing the
  original would have been the worse half-finished state. `AgentMap` and
  `KnowledgeExplorer` stay out, as the spec says.
- [x] Re-measure with the probe: every shape reports the same top and bottom
  for the two cards and a 16px card-to-card gap, and the dockless shapes still
  put the body card flush with the host box. Note: the probe reads the
  **built** `react/dist/index.css`, so the Tailwind CLI step
  (`npx @tailwindcss/cli -i ./src/styles.css -o ./dist/index.css`, the
  `onSuccess` of `tsup.config.ts`) has to run between a CSS edit and a
  measurement.
- [x] Run the DiagramFlow, diagram-flow and NetworkGraph Vitest suites with
  coverage disabled plus React lint and type checks. Confirm
  `DiagramFlow.test.tsx` and `NetworkGraph.test.tsx` pass unedited. Record any
  deviations here.

## Verification

Baseline, measured in headless Chrome before any edit — all five `DiagramFlow`
shapes failed, and the same failure showed up in the `Inspector` shapes once
they were added:

| shape | Δtop | Δbottom | Δleft / Δright | card gap |
| --- | --- | --- | --- | --- |
| docked 620 / 560 / resizable | 2 | 0 | — | 18 |
| `fullHeight` 620 | 2 | 2 | — | 18 |
| stacked | — | — | 2 / −2 | 18 |

After: ten of ten shapes report `Δtop 0`, `Δbottom 0` (the content-sized
`Inspector` pair sizes each card to its own content, so only the near edge and
the gap are claims there) and a 16px card-to-card gap; the two closed shapes
still sit flush at the host box (`card@root {top:0, left:0}`).
`node probe/df-align.mjs <url> --shot` exits 0 and writes the annotated seam
shot.

Suites: `npx vitest run DiagramFlow diagram-flow NetworkGraph Inspector
--coverage.enabled=false` → **458 tests, 19 files, one failure**:
`DiagramFlow.lines.test.tsx > renders every style × weight × route combination`
times out at 5000 ms under file-parallel load. It is pre-existing — the same
run with this slice's CSS and test additions stashed fails the same test the
same way (447 passed), and in isolation it passes 10/10 in 2.5 s. The change is
CSS and test text only; jsdom does not apply the stylesheets at all.
`npm run lint` (`tsc --noEmit` + eslint) clean. `DiagramFlow.test.tsx` and
`NetworkGraph.test.tsx` untouched and green.
