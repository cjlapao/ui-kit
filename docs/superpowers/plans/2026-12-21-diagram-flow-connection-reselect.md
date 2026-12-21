# DiagramFlow connection reselection plan

[Approved design](../specs/2026-12-21-diagram-flow-connection-reselect-design.md) · `be42e5a5`

- [x] Test line and label presses, endpoint handles, keyboard activation,
  callbacks, switching and clearing, read-only mode and all three formats.
- [x] Share activation across the connection targets in DiagramFlow.tsx.
  Keep selected endpoints available while deferring the mobile inspector.
- [x] Update the callback and format docs and live playground.
- [x] Run DiagramFlow tests, React lint and a Chromium touch check.

All 285 tests across 13 files passed. React type checking and ESLint passed.
Chromium touch emulation at 390 px confirmed two handles with the inspector
closed on first tap and an open inspector with the callback after a delayed
second tap. No scope deviations.
