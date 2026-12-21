# DiagramFlow pinch zoom implementation plan

[Approved design](../specs/2026-12-21-diagram-flow-pinch-design.md) · `7d5cb69e`

- [x] Extend the controlled host in `DiagramFlow.touch.test.tsx` and verify
  failing cases for a moving midpoint, scale limits, interrupted edits,
  cancellation, follow mode and eligibility in each format.
- [x] In `useDiagramPointer.ts`, track current touch positions, transfer
  capture to the canvas when a pair qualifies and cancel the old gesture.
  End on lift, loss of capture or reset. Block leftover touches and clicks.
- [x] In `DiagramFlow.tsx`, start from the current scroll and zoom, account
  for the fixed centering inset, pause following and cancel animated camera
  moves. Apply scale and pan through the existing viewport and respect
  scroll bounds. Keep desktop and embedded controls out of the gesture.
- [x] Document the two-finger controls in format JSDoc, playground hints,
  example and accessibility notes. Keep toolbar alternatives accessible.
- [x] Run the React DiagramFlow and diagram-flow Vitest suites with coverage
  disabled, React lint and type checks, and Chromium touch emulation at phone
  and tablet widths. Check desktop behavior and single-finger editing after
  a pinch. Record any deviations here.

## Verification

All 274 tests across 13 DiagramFlow and playground test files passed,
including 18 new cases. React type checking and ESLint passed.

Chromium touch emulation at 390 and 768 CSS pixels confirmed midpoint
tracking, panning and unchanged page zoom. On the mobile example, the
gesture canceled armed placement, reached 200% and 10%, and returned to
100%. A subsequent one-finger connector drag created one connected step.
The same gesture left the desktop camera unchanged. Physical devices were
not tested. No scope deviations.
