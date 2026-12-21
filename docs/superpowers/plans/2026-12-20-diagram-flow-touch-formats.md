# DiagramFlow touch and format implementation plan

[Approved design](../specs/2026-12-20-diagram-flow-touch-formats-design.md) · `8fa3fee1`

**First milestone** — On a phone, tap a node, drag a visible handle into
clear space and lift. One step and one connection appear. Undo removes both.
Repeat by tapping the handle, panning, then tapping the destination.

Tasks 1–4 deliver placement. Tasks 5–7 finish layout, documentation and
device verification. Work in `react/src/components/DiagramFlow/` unless a
different path is given. Use the existing controlled graph throughout.

## 1. Pin the baseline and introduce the shared format

- [ ] Add `DiagramFlow.formats.test.tsx` with separate desktop, tablet and
  mobile groups. Compare omitted format against explicit desktop on twins
  for root, toolbar, node and inspector classes and normalized markup.
  Cover editable, read-only and loading states. Retain existing snapshots.
- [ ] In `DiagramFlow.tsx` import `ComponentFormat` through
  `../../theme/Theme`, add the spec's prop documentation and default to
  `"desktop"`. Consume it before the Panel spread. Pass it to
  `DiagramFlowControls.tsx`. Do not key the canvas by format.
- [ ] Add `DiagramFlow.touch.test.tsx` with a controlled test host, a graph
  containing a parented step, a valid target and open space, callback spies,
  pointer capture stubs and measured canvas/viewport bounds. Use the real
  component for default assertions. Existing local wrappers in several
  tests explicitly set `readOnly={false}` and `autoCreate={false}`.
- [ ] Confirm the test events carry distinct pointer IDs, pointer types and
  client coordinates. Include pointer leave, lost capture and the trailing
  click a real touch sequence may produce.

**Check** — First run the desktop twins and existing suite before changing
gestures. Add failing touch cases for disappearing handles and background
taps that currently clear the selection. Keep the regression tests in
sibling files.

## 2. Make selected handles reachable

- [ ] In `DiagramFlow.tsx`, track the input that selected a node. Reconcile
  the JSX visibility rules and imperative `setHoveredNode` updates so a
  touch selection survives pointer leave and blur. Retain fine-pointer
  hover, focus and active drag feedback without rerendering the whole graph
  for hover changes.
- [ ] Distinguish side handles from `PortsLayer.tsx` chips, which also have
  `data-diagram-port-node`. Preserve chip activation and prevent drag or
  selection through pills, steppers, custom bodies, fields and links.
- [ ] In `diagram-flow.css` and the handle layout, separate the painted
  anchor from a 44 CSS px hit area. Inside the transformed canvas use
  `44 / zoom` world units. Apply the same treatment to enabled resize and
  reconnect controls. Resolve collisions as specified, keeping a keyboard
  focus path, a visible focus indicator and toolbar Connect available.
- [ ] Exclude disabled nodes and collapsed proxies as edit sources. On
  desktop, restore the original handle presentation for mouse selection.

**Check** — Test touch and pen selection in all formats, a subsequent
mouse selection, ordinary desktop hover, focus traversal, deselection,
read-only and disabled states. Exercise shaped nodes, occupied sides,
declared chips and low zoom. Check screen dimensions in Task 7.

## 3. Give each pointer gesture one owner

- [ ] Coordinate the existing refs for pan, node drag, group drag, resize and
  connection drag in `DiagramFlow.tsx`. Record the owning pointer ID on
  node drags too. Guard all move, up, cancel and capture-loss paths before
  changing state or stopping someone else's edge scroll.
- [ ] Distinguish a press from a latched drag in client coordinates. Start
  connection preview and edge scroll at 8 px for touch/pen or 4 px for
  mouse. Account for a final up with no intervening move. Crossing the
  threshold and returning to the start cannot arm a tap. Keep the original
  node, group and viewport coordinate conversions.
- [ ] Use one cleanup path for cancellation and lifecycle changes. Clear
  previews, release owned capture and cancel the animation frame. Mark
  normal release complete before releasing capture. On a second touch
  during an edit, cancel and wait for all contacts to end. Only suppress
  clicks belonging to the consumed sequence. Keep ordinary clicks usable.
- [ ] Track the latest client point in the running edge-scroll loop.
  Reproject via `pointAt` after scrolling and again on release. Keep the
  existing 48 px band and follow pause. Stop scrolling outside the viewport
  or over UI. Under capture, check the actual release coordinates against
  the viewport and overlays rather than trusting the event target.

**Check** — Simulate 7/8 px and 3/4 px boundaries at different zoom levels,
a hold near each edge, two IDs, a second finger and a late pointerup.
Cancel with Escape, pointercancel, lost capture, read-only, disabled,
loading, graph replacement, format change and unmount. Advance queued
frames after each cancellation. Expect no edits, stale scroll or previews.

## 4. Resolve drag and tap through one creation path

- [ ] Extend the existing `connecting` mode with the initiating input.
  A handle tap preserves its side. Toolbar Connect starts without a fixed
  side. Preserve existing keyboard activation and desktop mouse cancellation.
  Give placement a visible Cancel action and a localized hint matching
  whether empty space is allowed.
- [ ] In the background pan handlers, act on a stationary, eligible
  placement tap once. After a pan keep placement armed and consume the
  generated click. Retain ordinary unarmed clear-selection behavior.
- [ ] Reuse `pointAt`, `dropAt`, `finishConnection`, `createCandidate` and
  `createAt`. Distinguish an invalid hit from clear space. Preserve
  `activateNode` and its click callback for direct taps on nodes. Reject
  self, disabled, proxy and unavailable targets without creating a step.
  Guard empty placement for reconnect and `autoCreate={false}`.
- [ ] Keep the preview and final snapped box aligned. Show a non-colour
  blocked indicator and announce state transitions in the existing status
  area. Keep blocked taps armed for retry. End blocked drags. Clear pending
  state on success before a trailing click or delayed parent update.
- [ ] Add placement, Cancel and More labels to `common/i18n/builtIn/` in
  `en.ts`, `de.ts`, `es.ts`, `fr.ts` and `pt.ts`. The existing
  `kit.diagramFlow.more` interpolates a count for node items. Give toolbar
  More its own key.

**Check** — Run both paths at the same world point after scroll and zoom.
Match snapped position, parent, source side and outcome. Assert exactly
one `onChange(create)`, then one `onConnect` and one `onNodeCreate`.
Undo restores the original graph and redo restores both IDs. Verify a valid
existing node only connects, reconnect preserves metadata, blocked taps
can retry, and delayed parent updates cannot duplicate a request.

## 5. Adapt the toolbar, overview and inspector

- [ ] Keep the existing desktop path in `DiagramFlowControls.tsx`. Share
  handlers and enablement across formats. Tablet keeps every control in
  one horizontally scrollable row with 44 px button targets. Position the
  overview above the actual row height.
- [ ] Mobile shows Add step, Connect, Fit, minus, plus and More. Measure
  available toolbar width and move both zoom controls into More when they
  no longer fit. Use an accessible disclosure for the remaining actions,
  selectors, zoom value and optional interactive minimap. Render each
  control once. Cover dismissal, focus return and Escape priority.
- [ ] In `DiagramFlow.tsx`, use the measured host width for tablet stacking.
  Test the default boundary of 616 px (280 + 16 + 320), changes to dock
  width and explicit `inspectorStackBelow` including zero. Always stack
  mobile and omit its resize handle. Preserve group editing and slots.
  Scope height and overflow rules in `diagram-flow.css` so NetworkGraph
  remains unaffected.
- [ ] On live format changes verify the same graph, history, selection,
  scroll position and zoom survive where bounds permit. Close transient
  controls and cancel incomplete gestures. Preserve loading and the
  existing fit, reveal, follow and viewport reporting contracts.

**Check** — Complete the three format groups. Assert action availability in
edit and read-only modes, mobile overflow and overview navigation, keyboard
focus, disabled controls, stacked full-height behavior, and a successful
Undo after changing format.

## 6. Expose all formats in the playground

- [ ] In `react/demo/src/kit-docs/components/diagram-flow/DiagramFlowPage.tsx`
  source the control from `COMPONENT_FORMATS` and pass the typed selection
  to the live preview. Keep the current graph while switching formats.
- [ ] Add a `format` row to the inline props table and a hint per format.
  Document inspector overrides, overview placement, More, how to enable
  editing, drag and tap creation, cancellation and the effect of disabling
  auto-create. Extend the pointer and keyboard guidance.
- [ ] Add a small editable example in `examples/TouchPlacement.tsx` beside
  `Basics.tsx`, with a visible starting node and room to place a second
  one. Show its source using the existing example pattern.
- [ ] Add a sibling `DiagramFlowPage.test.tsx` asserting the exact shared
  options, default selection, preview changes and example interaction.

**Check** — Use the playground with a mouse in mobile format and with touch
in desktop format. Confirm the hint matches the active editing settings.

## 7. Verify and record results

Run from the repository root.

```sh
(cd react && TMPDIR=$PWD/.tmp npx vitest run DiagramFlow diagram-flow --coverage.enabled=false)
npm --prefix react run lint
npm --prefix vue run lint
git diff --check
```

The Vue check covers shared locale types. For browser verification run
`npm --prefix react/demo run dev` and open the Diagram Flow playground.

| Environment | Exercise | Pass condition |
| --- | --- | --- |
| iPhone Safari and Android Chrome, portrait and landscape | Select, drag in each direction, hold at an edge, tap, pan, tap, undo and redo | No hover needed, placement matches preview, no page movement during a drag, one edit per creation |
| Tablet, touch and pen where available | Scroll full toolbar, use a chip, move a group, resize, reconnect, rotate during placement | Targets stay usable, controls keep their own gestures, resize and reflow produce no extra edit |
| Narrow embedded editor, 320 and 390 CSS px | Open More, use overview, inspect a node with full height, scroll surrounding page and fields | No clipped actions, no hidden canvas or accidental drop under controls |
| Desktop and hybrid laptop | Alternate touch, mouse and keyboard, test Ctrl-wheel, focus, Escape, disabled and read-only | No stuck handles or selection loss, existing desktop shortcuts and layout remain intact |

At 50%, 100% and 200% zoom measure visible touch controls in CSS pixels.
At minimum zoom check collision fallback and keyboard reachability. Record
device/browser, results and any unavailable physical-device checks below.
Commit only the files changed for this work by explicit pathspec.

## Verification record and deviations

Planning baseline on 2026-12-20 — nine targeted existing tests passed in
`DiagramFlow.test.tsx` for creation, targeting, cancellation, panning,
selection, hover and edge scrolling. These cover the current editor.
Implementation and device verification remain pending.

No deviations from the approved design. Record changes and reasons here.
