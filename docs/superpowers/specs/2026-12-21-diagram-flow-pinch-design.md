# DiagramFlow pinch zoom

## Scope

React DiagramFlow enables two-finger navigation in the existing mobile and
tablet formats, including read-only diagrams. The default desktop format
keeps its current multi-touch cancellation behavior. Disabled and loading
diagrams ignore the gesture. No new props or format values are needed.
This supersedes the pinch deferral in the touch formats design.

## Gesture

Two touches starting on the same diagram canvas cancel any single-pointer
preview or armed placement without committing an edit or changing selection.
The canvas includes its nodes and editing handles. Embedded controls, the
inspector, toolbar, minimap and scrollbars cannot start a pinch.

On the second touch, snapshot both current positions, zoom and scroll.
Scale the starting zoom by the distance ratio, clamped to 10% through 200%.
Keep the graph point under the starting midpoint under the moving midpoint,
including when moving in parallel or at a zoom limit. Respect scroll bounds
and the fixed screen-space padding used by the centering camera. Ignore a
zero starting distance. Manual navigation pauses following and stops animated
camera movement. Use the existing viewport reporting and minimap behavior.

Lifting either finger ends navigation at the current view. A third contact,
pointer cancellation, lost capture, graph replacement, format change or
lock also ends the gesture. Ignore the remaining contacts until all lift,
including clicks generated from the gesture. A fresh touch can edit normally.

## Alternatives and verification

A fixed midpoint would require lifting and dragging again to pan. Native page
zoom would scale the controls as well and bypass viewport callbacks. Reuse
DiagramFlow's pointer handling and camera instead. Keep zoom buttons for
single-pointer and keyboard access.

Test both formats, anchoring, limits, following, interrupted edits, cleanup,
excluded controls, and the unchanged desktop default. Exercise real touch
event sequences in a browser with touch emulation.
