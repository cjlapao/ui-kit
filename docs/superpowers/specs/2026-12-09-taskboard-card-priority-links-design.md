# TaskBoard card priority picker and card links

Date: 2026-12-09 · Status: approved for implementation

## Problem

The detailed card's meta row grew two gaps the user asked to close, on the
card they screenshotted in dark mode:

1. **The avatar column floats.** In the detailed layout the AvatarGroup
   bottom sits 6px above the baseline of the left-hand meta labels — its
   chip viewport carries 6px of padding the labels do not. It should sit on
   the same bottom line as the date and label rows.
2. **Priority is inert and links are missing.** The priority chip is paint
   only: there is no way to change it from the card, and no place at all for
   the app's own links. The chosen shape (with the user): the chip becomes a
   **menu** over a priority vocabulary — default P0…P5, replaceable by a
   `priorities` array where **index 0 is the highest** and each entry may
   name an `icon` — and a **links icon button** opens a **popover** whose
   body the app supplies. Picking a priority **writes through
   `onCardsChange`** (board-owned write, the user's choice).

## Rules

1. **Menu, not MenuButton.** The chip reuses the kit's `Menu` with its
   `trigger` prop — the lightest thing that owns open-state, the popup, the
   `role="menu"` rows, `aria-checked`, arrow keys and outside-click.
   `MenuButton` is a Button+Menu composition with sizes and tone machinery
   a colored chip already brings itself; adopting it would re-skin the chip
   for nothing. The chip's own markup (palette classes, `data-card-priority`,
   compact uppercase) is untouched; the caret (`ArrowDown`, `aria-hidden`)
   is added inside it.
2. **The vocabulary is data.** `TaskBoardPriority` gains `icon?: string` —
   an icon-registry name, so `common/` stays React-free. Order is rank:
   `priorities[0]` is the highest, index order is menu order. Absent prop →
   the built-in six, exported as `DEFAULT_TASKBOARD_PRIORITIES`
   (P0 rose … P5 neutral) from `common/taskboard/tokens.ts` and the kit
   barrel. The card chip shows the card's current entry's `icon` + `label`.
3. **Selection is a board write.** `setCardPriority(card, priorityId)` in
   `TaskBoard.tsx` clones `cards` with the one entry's `priority` swapped
   and calls `onCardsChange(next, { cardId, from, to })` with **from = to**
   (same column, lane, index) — a zero-distance move, the same protocol a
   drag commit speaks, so an app's persistence never sees a bare mutation.
   No `onCardsChange` → clicking a row changes nothing (read-only stays
   read-only).
4. **Links are the app's body, the kit's shell.** New board prop
   `renderCardLinks?: (card) => ReactNode | undefined` — same contract as
   `cardActions`: called per card per render, must be cheap and side-effect
   free. When it returns a body, the meta row grows an `IconButton`
   (icon `Link`, ghost, `aria-label` = the new `links` label) that opens a
   kit `Popover` carrying that body. Absent or `undefined` → nothing renders;
   byte-identity at defaults holds.
5. **The card never opens from inside a popup.** React synthetic events
   bubble through the **component** tree, and `MenuPopup`/`Popover` portal
   into `document.body` while still rendering *inside* the card's subtree —
   so a row click would otherwise reach the card body's `onClick` and fire
   `onCardOpen`. The card body div guards every interaction handler
   (`onClick`, `onKeyDown`, `onPointerDown`, `onClickCapture`,
   `onContextMenu`) with `fromPortal(e)`: a target outside the body element
  's own subtree is the popup's business, never the card's. The chip and the
   links trigger additionally stop their own `pointerdown`/`click`/`keydown`
   and ride the roving tab stop (`tabIndex` 0 only on the card's stop).
6. **Baselines.** In the detailed layout the AvatarGroup pulls up by its own
   viewport padding (`-mb-1.5` = the 6px the 24px chips carry in a 36px
   viewport) so its bottom lines up with the meta column's labels. Compact
   layout is untouched.
7. **One new label.** `links` joins `TaskBoardLabels` /
   `DEFAULT_TASKBOARD_LABELS` / `labels.ts` KEYS / all five built-in
   catalogs (en/de "Links", es "Enlaces", fr "Liens", pt "Links").

## Wiring

| File | Change |
| --- | --- |
| `common/taskboard/types.ts` | `TaskBoardPriority.icon?: string`; `TaskBoardLabels.links`. |
| `common/taskboard/tokens.ts` | `DEFAULT_TASKBOARD_PRIORITIES` (P0…P5). |
| `common/i18n/builtIn/{en,de,es,fr,pt}.ts` | `links` after `due`. |
| `react/src/components/TaskBoard/TaskBoard.tsx` | `priorities` + `renderCardLinks` props + docs; ctx: priorities `Map`, `setCardPriority`, `renderCardLinks`. |
| `react/src/components/TaskBoard/context.ts` | `setCardPriority`, `renderCardLinks` on the context type. |
| `react/src/components/TaskBoard/TaskBoardCard.tsx` | chip → `Menu` trigger (caret, optional icon); links `Popover`+`IconButton` in both layouts; `hasMeta` counts it; `Avatars.pullToBaseline` (detailed only); body-div portal guards. |
| `react/src/components/TaskBoard/index.ts` | barrel exports `DEFAULT_TASKBOARD_PRIORITIES`. |
| `react/src/components/TaskBoard/labels.ts` | `links` key. |
| `react/src/components/TaskBoard/TaskBoardCardPicker.test.tsx` | new suite (below). |
| `react/demo/.../taskBoardPlayground.ts` | `cardLinks` knob (`prop: null`, snippet emits `renderCardLinks={linksFor}` + the `linksFor` decl). |
| `react/demo/.../TaskBoardPlayground.tsx` | stage passes `renderCardLinks` when the knob is on. |
| `react/demo/.../taskBoardPreview.test.tsx` | meta-row controls describe (chip is a BUTTON over a menu; links trigger rides the knob). |
| `react/demo/.../taskBoardSnippet.test.ts` | `renderCardLinks`/`linksFor` emission. |
| `react/demo/.../taskBoardFixture.tsx` | `priorities` (rank/picker/icon story), `renderCardLinks` row, `priority` + `labels` notes refreshed. |
| `react/demo/.../TaskBoardPage.tsx` | `Priority picker and card links` example card + A11y prose (the two in-card controls are the deliberate exceptions that swallow their own events). |
| `react/demo/.../examples/CardPicker.tsx` | new runnable example: custom vocabulary (Today/This week/Someday with icons) vs built-in P0–P5, links popover, controlled editor board. |

Untouched: the engine beyond the `icon` field, drag mechanics (`startPress`
and friends keep their contract — the guard filters, never reorders), lane
chrome, `cardActions` (they live outside the card button and need no
guard), playground's other knobs.

## Tests

Kit (`TaskBoardCardPicker.test.tsx`, 15 tests): default menu is the built-in
six in rank order; a custom `priorities` array keeps its order, marks the
card's current entry `aria-checked`, renders entry icons; picking writes
`onCardsChange` exactly once with the swap + zero-distance move and leaves
other cards' priorities alone; read-only board never writes; **neither
opening the picker nor picking a row fires `onCardOpen`** (rule 5); the
links trigger is absent without `renderCardLinks` and present with it, its
popover body renders and a body click opens neither card nor drag; compact
layout gets both controls; roving tab stop; avatar `-mb-1.5` only detailed.
Demo: preview flips the `cardLinks` knob and finds the trigger; snippet
emission. Full run: 23 files / 412 tests green, `npm run lint` green, both
`tsc --noEmit` passes (the demo's one error is the pre-existing
`ConsumerIcons.tsx` mismatch from the `wip` commit).
