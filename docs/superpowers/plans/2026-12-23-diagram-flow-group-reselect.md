# DiagramFlow group reselection plan

[Approved design](../specs/2026-12-23-diagram-flow-group-reselect-design.md) · `bfa5dbf3`

- [x] Test title selection, movement, trailing clicks, repeated taps, selection
  changes, callbacks, read-only access and the existing larger layouts.
- [x] Add groups to the shared selection state. Gate the group inspector
  independently from the title highlight. Keep dragging available.
- [x] Expose the callbacks in the playground and document the mobile behavior.
- [x] Run DiagramFlow tests, React lint and Chromium touch emulation.

All 290 tests across 13 files passed. React type checking and ESLint
passed. Chromium touch emulation at 390 px confirmed the first tap
selected the group, a 40 px drag moved it while keeping the inspector
closed, and the next tap opened it and fired the repeat callback.
No scope deviations.
