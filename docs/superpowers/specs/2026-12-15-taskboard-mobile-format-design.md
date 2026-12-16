# TaskBoard mobile format — the board becomes a column feed

Date: 2026-12-15. Status: approved design, implementing.
Companion plan: `docs/superpowers/plans/2026-12-15-taskboard-mobile-format.md`.
Predecessor: `docs/superpowers/specs/2026-12-15-component-format-design.md`
(the ladder this feature rides) and
`docs/superpowers/specs/2026-12-15-gantt-mobile-format-design.md` (the rung
pattern this copy follows: sibling renderer, header strip kept, custom top
controller, card feed below).
Reference: the Aeon phone "Roadmap" screen — a horizontally scrollable chip
row of stages with counts (the selected chip wears the stage's colour ring),
the chosen stage's title and "N items" line, and its item cards stacked in a
scrollable feed; each card shows its status pill, a "…" overflow at the top
corner, and a footer with the priority picker and meta icons.

## Summary

`TaskBoard` today draws one view: the kanban/lane board (a Panel whose body
scrolls columns horizontally, each a well with header, card list and Add
card). The ladder decision for this component is `format?: ComponentFormat`
— the theme engine's shared `desktop | tablet | mobile` ladder, never a
private union:

- **`desktop`** — today's board, untouched. A byte-identity guard says so.
- **`tablet`** — the same board, denser: `size` defaults to `"sm"` (the
  board's own density knob) instead of `"md"`. The composition is identical;
  a narrower shell just buys back columns on screen.
- **`mobile`** — a different view of the same data: **one column at a
  time**. The header strip stays; under it a custom chips row is the column
  controller; the selected column's title + "N items" line introduces its
  cards, stacked in a vertical scroll exactly as the desktop column stacks
  them. The horizontal column strip, column collapse, column editing and
  the lanes grid are **not mounted at all**.

## Decisions

1. **`format` on `TaskBoard`, not a `TaskBoardMobile` sibling component.**
   AGENTS.md: planning a component includes deciding whether it has
   different views; the board now does. Same component = same controlled
   state (cards, columns, selection, collab), same Panel chrome, same
   `data-taskboard`/`aria-busy` contract, one playground.
   `TASKBOARD_FORMATS = COMPONENT_FORMATS` and
   `type TaskBoardFormat = ComponentFormat` are aliases (StatCard/Gantt's
   precedent).
2. **The mobile branch lives inside `TaskBoardBody`.** The provider, drag
   layer, column clone and remote ghosts stay mounted exactly as on desktop
   — only the columns-row content swaps for the mobile view. (Rejected: a
   separate mobile body re-wiring collab/drag state — drift risk against
   the engine's rules; rejected: `mobile` flags scattered through
   `TaskBoardColumn` — branches across the byte-identical desktop path.)
3. **The chips row is a custom controller, not `Tabs`.** The Gantt rung
   uses `Tabs variant="segmented"` for its two fixed controls; the board's
   controller is a variable-width, per-column-tinted, scrollable chip row
   with counts and an overflow cue — the screenshot's anatomy. It is built
   from kit tokens (`getTaskBoardColumnTokens` for the chip's ring,
   `getSurfaceTriggerTokens` for press/focus), lives in
   `TaskBoardMobile.tsx`, and is keyboard-operable as a tablist
   (`role="tablist"`/`tab`, roving focus, arrow keys) so it composes with
   the board's roving card stop without stealing it.
4. **Column selection is internal state.** The first column is active at
   mount; a data change that removes the active column re-parks selection on
   the first. (Rejected for now: a controlled `activeColumnId` — YAGNI; the
   Gantt rung's grouping/scope state set the same precedent, and a control
   prop can be added later without breaking this.)
5. **Cards are the desktop cards.** `TaskBoardCard` renders unchanged
   inside `TaskBoardBucket` — the bucket keeps its drop-zone contract, so
   drag reorder inside the visible column, the drop line, keyboard moves,
   priority picker, `cardActions`, links popover, selection and collab
   ghosts all ride the existing context with zero mobile branches.
6. **The "…" overflow is the touch twin of right-click.** A card shows a
   top-corner overflow button **only when the board has
   `onCardContextMenu`** (same click-opportunity rule as `cardHoverable`),
   gated by the ctx `mobile` flag desktop never sets. It fires
   `onCardContextMenu` with the button's rect — the host opens its own menu
   and moves cards across columns through the controlled `cards`/
   `onCardsChange` API. Long-press still fires `contextmenu` natively and
   keeps working. Cross-column drag has no drop target on a one-column
   screen and is deliberately absent; within-column drag is real drag.
7. **Desktop-only props are ignored on mobile, and the docs say so.**
   `layout="lanes"` (the grid is a desktop composition — mobile always
   shows the flat columns view), `editMode`, `columnWidth`, `columnCorner`,
   `autoCollapseEmpty`, `onColumnsChange` chrome (add-column, edit button,
   collapse caret), `height` (the feed owns its scroll). The `format` JSDoc
   and the playground PropDoc row state this list — "draw the rungs you
   designed, and say so."
8. **Empty and loading follow the board's contract.** Whole board empty →
   the existing `data-taskboard-empty` line. A selected empty column → a
   centred muted line (`labels.empty` vocabulary) with the Add card button
   under it when `onAddCard` allows the column (still respecting
   `maxItems`/`canAddCard`). Loading with `loaderType="skeleton"` swaps in a
   mobile skeleton twin (chip strip + card blocks), the way Gantt grew
   `GanttMobileSkeleton`; other loader types keep Panel's overlay.
9. **The header is `TaskBoardHeader`, reused untouched.** The reference's
   "Roadmap / Test QA · Whole workspace / Timeline + filter" is exactly
   `title` / `subtitle` / `actions` (plus peers from the collab transport).

## API

```ts
export interface TaskBoardProps {
  // …existing props unchanged…
  /**
   * The ladder rung. `desktop` (default) is the board as it has always
   * drawn; `tablet` is the same board at `size="sm"` density; `mobile` is
   * one column at a time — the header strip, a scrollable chips controller,
   * the column's title + count, and its cards stacked in a vertical feed.
   * Mobile ignores `layout="lanes"`, `editMode`, `columnWidth`,
   * `columnCorner`, `autoCollapseEmpty` and the column-editing chrome;
   * cards keep drag (within the column), pickers and actions, and grow a
   * "…" overflow that opens `onCardContextMenu` where right-click would.
   * @default "desktop"
   */
  format?: ComponentFormat;
}
```

`TASKBOARD_FORMATS = COMPONENT_FORMATS` exported as the component's alias,
matching `GANTT_FORMATS`.

## Playground + docs

- The taskboard fixture gains the `format` radio control (same
  `data-item-id="format"` idiom as the Gantt page) and a PropDoc row for
  `format` saying what each rung draws and drops.
- Caption reports the rung: mobile says the visible column's card count and
  "one column at a time" so tests can read what the screen shows.

## Tests

- `format="mobile"` renders the chips row: one tab per column, counts per
  chip, selected chip carries the column tone; tapping a chip swaps the
  feed to that column's cards and mounts only those.
- The bucket/drop contract holds in the feed (drop-zone attrs present);
  keyboard card move still works with the board's keys.
- Overflow button appears only with `onCardContextMenu`, fires it with the
  button's coordinates, and long-press `contextmenu` still fires.
- Add card respects `onAddCard`/`canAddCard`/`maxItems` on mobile; empty
  column shows the muted line.
- `layout="lanes"` + `format="mobile"` never mounts the lane grid.
- Desktop byte-identity: the unpinned-twin idiom — `format="desktop"` (and
  the default) renders the known class lists; the mobile ctx flag is unset.
- Playground: format radio switches rungs; caption says the mobile truth.

## Verification

Subset vitest (TaskBoard + kit-docs taskboard), `npm --prefix react run
lint`, Tailwind CLI rebuild if new literals, probe at
`http://localhost:5174/taskboard` in a phone-shaped viewport (chips tap,
card overflow press, add card) with cropped pixel proof.
