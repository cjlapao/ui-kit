# DiagramFlow on touch screens and narrow layouts

A person editing on a phone can tap a step, drag a connector into clear space
and lift to add a connected step. They can also tap the connector, pan to a
different part of the diagram and tap to place the step. Either path takes
one Undo to reverse. A touch laptop gets the same gestures with its desktop
layout intact.

## Scope and public API

Add one prop to React's `DiagramFlowProps`, imported from the existing theme
barrel. Destructure it before spreading surface props onto Panel.

```ts
/**
 * Desktop keeps the full toolbar and the configured inspector and minimap.
 * Tablet keeps every action in a scrollable row with larger targets and
 * stacks the inspector when the dock would crowd the canvas.
 * Mobile keeps Add, Connect, Fit, zoom and More. Other actions and the
 * optional overview move into More. The inspector always stacks below,
 * ignoring dock width, resizing and stacking thresholds.
 * @default "desktop"
 */
format?: ComponentFormat
```

The host chooses a format from `COMPONENT_FORMATS` in
`common/theme/ComponentFormat.ts`. Pointer events identify each interaction.
No device detection, automatic format switching, private format type or new
input prop. DiagramFlow currently ships in React only. Shared vocabulary and
translations stay in `common/`.

Preserve the controlled graph, operations, callbacks, node sizes, grid,
routing, export, viewport API, and defaults (`readOnly=true`,
`autoCreate=true`). Changing format cancels unfinished gestures and closes
More. Keep selection, graph, undo history and camera, subject to normal
viewport clamping and configured inspector reveal. Never remount the editor
or run fit-on-load again just to switch layouts.

## What each format shows

| Format | Actions outside the scrolling canvas | Inspector and overview |
| --- | --- | --- |
| Desktop | Current order, classes, sizing, hover, mouse and keyboard behavior. Omitted and explicit desktop render identically. | Existing docking, stacking threshold and optional minimap. |
| Tablet | Keep the full row, connection selectors and zoom readout. Reduce gaps, use 44 CSS px minimum button targets and let the row scroll horizontally. Keep focused actions in view. | Keep the optional minimap above the taller row. Honor an explicit `inspectorStackBelow`. Otherwise stack if the measured width cannot fit the resolved dock width, 16 px gap and `inspectorMinMainWidth`. Resize only while docked. |
| Mobile | Show Add step, Connect, Fit, zoom out, zoom in and More. Put branch, child, align, undo, redo, delete, connection selectors, zoom readout, follow and reset in More. If the row cannot fit, move the zoom pair into More together. | Stack the existing inspector below the graph. Ignore dock sizing and resize controls. When `minimap` is enabled, show the interactive overview inside More only. |

Use a labelled disclosure for More with real buttons and selects. Keep it
within the component, scroll its contents when needed, close on action,
outside press or Escape, and restore focus to its trigger on keyboard
dismissal. Escape dismisses the disclosure before clearing selection.
Read-only removes editing actions everywhere and retains navigation.
Disabled and loading states prevent interaction. Preserve the existing group
inspector rules, custom inspector slots and loading skeleton. For stacked
tablet/mobile `fullHeight`, constrain the open inspector to half the available
height with its own scrolling body so the canvas remains usable. Scope any
grid overrides to DiagramFlow.

## Starting a connection without hover

Today the 16-unit creation buttons appear on hover or focus. Both JSX and
`setHoveredNode` write their opacity and hit testing. A touch pointer leaving
the node can therefore hide the action before the next contact.

- In edit mode a tap on an enabled node selects it normally. Keep available
  side handles visible and interactive for that selection on tablet and
  mobile, and on desktop after touch or pen selection. Deselecting or
  switching selection removes the old handles. Keep desktop fine-pointer
  hover and keyboard focus behavior. Do not require a long press.
- Give those handles, selected reconnect endpoints and resize grips 44 × 44
  CSS px hit areas independent of canvas scale. Keep the visual anchor on
  its existing port. Offset conflicting hit areas outward with a visible
  link to the anchor. If space runs out, hide conflicting creation handles
  before resize grips and offer Connect in the toolbar without a fixed side.
  Keep keyboard access to every side and restore handles when zoom allows.
  Never cover embedded actions or leave invisible hit areas over the canvas.
- Declared port chips in `PortsLayer` remain separate buttons firing
  `onPortClick`. Scope hover updates to creation controls. Protect custom
  bodies, links, fields, pills, steppers and `data-no-drag` content. A
  collapsed group proxy cannot become a persisted connection endpoint.

## Drag and tap placement

1. **Press.** Capture the initiating pointer on a connection handle. Treat
   movement below 8 CSS px for touch or pen as a tap. Preserve the existing
   4 px mouse threshold. Measure from the initial client point before
   applying zoom. Crossing the threshold latches dragging until release,
   even if the pointer comes back. No edge scrolling during a tap.
2. **Drag.** Draw the routed line and either highlight an eligible target
   or show the snapped new-step outline. Mark a blocked candidate with a
   visible non-colour cue and localized status. Keep the finger as the
   placement point and show feedback outside the contact area. Recompute
   from the latest client point on every edge-scroll frame, including a
   stationary hold in the existing 48 px band. Pause follow on manual pan.
3. **Tap instead.** A tap on a handle or Connect arms placement and shows a
   localized instruction plus a visible Cancel button. A subsequent tap on
   a node connects to it. A tap on clear canvas places a new connected step
   when allowed. One-finger background drags pan without placing or
   disarming, even after a compatibility click. An unarmed tap clears
   selection as today. Enable this empty-space tap for touch and pen in
   every format and for mouse in tablet/mobile previews. Keep the original
   desktop mouse and keyboard connection flow, including background click
   to cancel. Keyboard users retain Add branch and Connect.
4. **Resolve once.** Use current canvas bounds and zoom (`pointAt`), then
   the existing target and candidate rules. A valid target wins. A blocked
   or invalid target must never turn into a new step. Only a create gesture
   with `autoCreate` enabled may use empty space. Reconnect and
   `autoCreate=false` offer existing targets only, with an empty tap
   cancelling the connection. A blocked tap reports
   the problem and stays armed for retry. A blocked drag ends without an
   edit. Dropping outside the viewport or on overlaid controls cancels.
5. **Commit.** Both paths reuse `createCandidate` and `createAt` for grid
   snapping, 16-unit clearance, inherited parent, source side and reveal.
   Emit one `create` operation through `onChange`, then `onConnect` and
   `onNodeCreate` once each, and select the requested node. Existing targets
   use `finishConnection`. Consume any trailing synthetic click so it cannot
   re-arm, create twice or clear the new selection.

## Gesture boundaries and recovery

One pointer owns a gesture across pan, node move, group move, resize and
connection editing. A second contact during an edit cancels the edit and
suppresses placement until all contacts lift. Ignore stray move/up events
from other IDs. Preserve one-finger navigation, node and group movement,
zoom buttons, Ctrl-wheel and keyboard controls. Keep gesture suppression
local so the page, toolbar, fields and inspector can still scroll normally.

Cancel, Escape, pointer cancellation, unexpected capture loss, graph
replacement, edit lock, format switch or unmount must stop edge scrolling,
release capture safely and clear transient state with zero graph edits.
Normal capture release after a successful tap must leave placement armed.
Cancel the pending connection before switching to an unrelated edit.
Existing read-only navigation remains available. Localize instructions,
action names, blocked feedback and accessible labels in all five built-in
locales. Announce changes of state, never every pointer move.

## Alternatives and limits

- Enlarging hover buttons alone leaves touch users without a reliable way
  to reveal them. Long-press creation competes with node movement and
  delays every insertion. Selection plus explicit handles gives both paths
  a visible starting point.
- A separate phone editor would duplicate graph validation, history and
  camera behavior. Keep one canvas and change the surrounding controls.
- Standalone palette dragging, a new graph operation, a Vue port and
  two-finger pinch zoom are outside this pass. Add step keeps its existing
  standalone placement. The zoom buttons remain reachable at every width.

## Acceptance

At phone and tablet widths, create from a selected side by drag and by
tap, including after panning. Verify identical snapped results for the
same point, a single callback sequence and exact undo/redo. Verify blocked
and cancelled paths emit nothing, and that touching an existing target
only connects it. Exercise a touch laptop in desktop format, a mouse in
mobile format, keyboard-only navigation and all three playground choices.
Compare default and explicit desktop renders against the existing controls,
node classes and inspector behavior. Check actual touch capture and scrolling
in mobile browsers in addition to component tests.
