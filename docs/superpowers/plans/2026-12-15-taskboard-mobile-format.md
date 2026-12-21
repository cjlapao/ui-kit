# TaskBoard mobile format — implementation plan

Spec: `docs/superpowers/specs/2026-12-15-taskboard-mobile-format-design.md`.
Ground rules: desktop renders stay byte-identical (guard tests first, not
last); no double quotes inside `@default` JSDoc strings (build hazard);
`common/` stays framework-agnostic; new i18n keys land in **all five**
catalogs in the same commit as the code that reads them; commit only files
this task touched, by explicit pathspec; Vue has no mobile rung.

## Task 1 — The ladder on the board (`TaskBoard.tsx` props)

- [x] Theme import gains `COMPONENT_FORMATS` + `type ComponentFormat`;
      `TASKBOARD_FORMATS = COMPONENT_FORMATS; type TaskBoardFormat =
      ComponentFormat;` (Gantt/StatCard precedent), exported through
      `TaskBoard/index.ts`.
- [x] `format?: ComponentFormat` on `TaskBoardProps` with the rung JSDoc —
      desktop = the board; tablet = the same board at `size` sm; mobile =
      one column at a time (chips controller, column title + N items, card
      feed) — and the said-out-loud ignore list: `layout="lanes"`,
      `editMode`, `columnWidth`, `columnCorner`, `autoCollapseEmpty`, the
      column-editing chrome, `height`.
- [x] `format = "desktop"` destructure; `isMobile`/`isTablet` beside the
      other derived flags; tablet density: `size = isTablet ? "sm" : …`
      only when the host left it unset (`size ?? …`).
- Verify: existing TaskBoard suites untouched — all green (the byte-identity
  proof until Task 5 pins it).

## Task 2 — Context + the card's overflow (`context.ts`, `TaskBoardCard.tsx`)

- [x] `mobile?: boolean` on the board context (desktop never sets it) plus
      whatever plumbing the overflow trigger needs (it can call the same
      `onCardContextMenu` the shell's `contextmenu` handler calls, with the
      button rect's x/y — no new public prop).
- [x] Card shell: when `ctx.mobile && onCardContextMenu`, an absolutely
      positioned "…" button at the top reading end (the screenshot's
      corner), `aria-label` from the labels vocabulary, `stopPropagation` so
      it never opens the card or arms a drag; focus ring from the board's
      trigger tokens. Desktop DOM byte-identical (flag off).
- Verify: `TaskBoardCardActions`/`Drag`/`EditMode` suites green unmodified.

## Task 3 — The mobile view (`TaskBoard/TaskBoardMobile.tsx`, private)

- [x] Props: the slice of `TaskBoardProps` the view needs + derived data
      from the body (buckets, viewColumns, counts, handlers).
- [x] Chips row: horizontal `ScrollArea` (hidden scrollbar, like the Gantt
      feed's), one chip per column — `rounded-full` border in
      `getTaskBoardColumnTokens(column.color ?? color)` edge tone, muted
      count, selected = colour ring + wash + `aria-selected`;
      `role="tablist"` with roving arrow-key focus; a trailing › button
      that pages the row, shown only while the row overflows (scrollWidth
      probe, ResizeObserver), hidden at rest.
- [x] Column heading: title + "N items" muted line.
- [x] Feed: the active column's cards in `TaskBoardBucket` inside a
      `ScrollArea` (the bucket is the drop zone — keep `data-column-target`
      + `data-drop-zone` on the mobile wrapper); Add card at the foot under
      the same `onAddCard`/`canAddCard`/`maxItems` rules; empty column →
      centred muted line + Add.
- [x] Mobile skeleton twin (chip strip + three card blocks) for
      `loaderType="skeleton"`; empty/error states unchanged.
- [x] Chips scroll the selected one into view; selection is internal state
      (first column at mount; re-park when the active column disappears).

## Task 4 — Fork the body (`TaskBoard.tsx`)

- [x] Inside `TaskBoardBody`, after the loading/error ladder, pick the
      columns-row content: `{isMobile ? <TaskBoardMobile … /> :
      laneView ? <TaskBoardLaneGrid …/> : <ScrollArea …columns…>}` — the
      context provider, drag layer, column clone, remote ghosts, live region
      and header all stay mounted exactly as now. Desktop path untouched.
- Verify: `data-taskboard-columns` never mounts on mobile; desktop twin
  tests green.

## Task 5 — i18n + playground + tests

- [x] New label keys (overflow menu button, "N items" if the vocabulary
      lacks it) in all five catalogs, same commit as the reading code.
- [x] Playground: `format` radio (`data-item-id="format"`, three rungs),
      PropDoc row stating the rungs + the mobile ignore list, caption
      reports the visible column's count and the rung.
- [x] `TaskBoard.test.tsx` (or a `TaskBoardMobile.test.tsx` beside the
      other taskboard suites): chip list/counts/selection/tone, one-column
      mount, drop-zone attrs present, overflow button gating + payload,
      add-card rules, lanes grid never mounts on mobile, desktop twin
      guard.
- [x] Docs preview tests for the new control rows.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/TaskBoard
  demo/src/kit-docs/components/taskboard --coverage.enabled=false`;
  `npm --prefix react run lint`; Tailwind CLI rebuild if new literals;
  probe at `http://localhost:5174/taskboard` (phone-shaped viewport,
  chips tap, card overflow press, add card) with cropped pixel proof.

## Deviations (recorded, not silent)

- The feed is `TaskBoardBucket` inside a plain `ScrollArea`, not the Gantt
  feed's `InfiniteScrollPanel` — the bucket already owns the drop contract
  (`data-column-target`/`data-drop-zone`, drag hover, add-card foot), and
  the mobile view is a column's whole card set, not an infinite stream.
- The heading line reuses the vocabulary's existing `cardCount` label
  ("N cards") — no new `items` key was added; the new keys are `columns`
  (the chips row's `aria-label`) and `cardMenu` (the "…" button's).
- The "…" overflow button lives in `TaskBoardCard` (gated on
  `ctx.mobile && onCardContextMenu && !held && !dragging`) rather than in
  `TaskBoardMobile` — it is part of the card shell's corner, and the
  desktop DOM stays byte-identical because the flag never lights there.
- The chips row carries its own measured `›` cue (ScrollArea hidden
  scrollbar + scrollWidth probe) instead of `useHorizontalOverflow`, which
  measures page-level containers and misreports inside nested flex.
- Follow-up (after the first commit): the chips row shows only columns with
  something in them — a column whose committed bucket is empty cedes its
  chip, saving the thumb the trip. Visibility reads the committed buckets,
  not the drag preview, so a card in flight never blinks its column out;
  the counts on the chips that stay still ride the preview. When the shown
  column empties, selection re-parks on the first non-empty column; when
  every column is empty the row is silent and the feed keeps the active
  column's Add card footer — the only way back — on screen.
- Tests: `TaskBoardMobile.test.tsx` (16) covers the rungs' DOM with the
  house class-list fingerprint twins; the playground ladder is covered by
  `taskBoardPreview.test.tsx`'s "the format ladder" block, where a chip
  tap waits out the stage's MutationObserver frame (`settleFrame`) since
  column selection is the board's own state, not a knob.
- Docs page slug is `task-board`; the probe runs at
  `http://localhost:5174/task-board` (phone-shaped viewport, chips tap,
  "…" press → `onCardContextMenu → r5 @ x,y` in the event log).
