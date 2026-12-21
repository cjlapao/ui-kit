# DiagramFlow node reselection plan

[Design](../specs/2026-12-21-diagram-flow-reselect-design.md) · `1ddc32e6`

- [x] Cover the two presses, creation, keyboard, connection targets, clearing
  and switching selection, and unchanged tablet and desktop behavior in
  `DiagramFlow.touch.test.tsx`.
- [x] In `DiagramFlow.tsx`, separate selection from inspector visibility,
  invoke the new callback on ordinary reselection and avoid duplicate edits.
- [x] Document and exercise both events in the playground.
- [x] Run the DiagramFlow and diagram-flow test suites and React lint.

All 280 tests across 13 files passed, along with React type checking and
ESLint. Chromium touch emulation at 390 px verified that the first press
and connector handle left the inspector closed. After canceling placement
and waiting over two seconds, pressing the same node opened the inspector
and reported reselection. No scope deviations.
