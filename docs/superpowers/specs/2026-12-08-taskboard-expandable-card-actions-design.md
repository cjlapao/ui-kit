# TaskBoard card actions as ExpandableButtons

Date: 2026-12-08 · Status: approved for implementation

## Problem

`cardActions` renders each action as either an icon-only `IconButton` (when
`action.icon` is set — the label lives only in a tooltip and the accessible
name) or a text `Button` (without it). The user asked to "select the type of
button"; the kit answer is its own `ExpandableButton`: icon at rest, the label
springs out on the pointer or the keyboard, width-stable in a tight row. The
decision taken with the user: **auto** — every icon action becomes an
ExpandableButton — and the component's own defaults own the reveal mechanics
("we should use the expandablebutton from the ui kit, it takes care of that").

## Rules

1. **Render rule.** In `CardActions` (`TaskBoardCard.tsx`), an action with
   `icon` renders as the kit's `ExpandableButton`; an action without one keeps
   today's text `Button`. `TaskBoardCardAction` gains no fields; no new
   `TaskBoard` props.
2. **Quiet paint.** The ExpandableButton is styled to the row, not to a sidebar:
   `variant="ghost"`, `rounded="md"`, `size={actionButtonSize(controlSize)}`,
   `color={action.danger ? "red" : undefined}`. Its resting paint must equal
   what today's ghost `IconButton` shows (same `data-color` story: the kit
   default both components carry) — pinned by a parity test, not by prose.
3. **Reveal owned by the component.** No `expandOn`, `spring`, `collapseDelay`,
   `elevate` or motion props are passed. Whatever `ExpandableButton` defaults
   to today and tomorrow is the board's behavior.
4. **Name and label.** `label={action.label}` and `srLabel={action.label}` —
   the visible text is `aria-hidden` while collapsed, so the accessible name
   must come from `srLabel`. **No tooltip**: a tooltip repeating the label the
   reveal just showed is noise; the reveal itself is the affordance. (Icon
   actions therefore lose the tooltip — an accepted, visible change.)
5. **Width stability.** The `[data-card-actions]` row opts into the kit's
   reserve: `useActionsReserve(true)` gives `{ api, style, rowRef }`, applied
   to the row element alongside `data-actions-width="stable"`; the buttons are
   wrapped in `<ActionsReserveProvider api={api}>`. `ExpandableButton` already
   self-measures against that context (`useActionsReserveApi` +
   `useActionReserveMeasure`), so one label reveals at a time and the row —
   and the card — never change width in any column size. Text-only rows still
   get the provider; the plain `Button` simply never reports a delta.
6. **Everything else does not move.** Divider, row padding and `gap-1`; the
   busy-gate (`dragging | grabbed | pending | held` disables every action and
   `fire()` re-checks it); roving `tabIndex` (only the tabbable card's buttons
   join the tab order); `data-card-action={action.id}`; the row stays a
   sibling of the `role="button"` card body, so hover-expansion can never arm
   a drag or open the card.

## Wiring

| File | Change |
| --- | --- |
| `react/src/components/TaskBoard/TaskBoardCard.tsx` | `CardActions`: icon branch becomes `ExpandableButton` (rule 2–4); row adopts `useActionsReserve` + `ActionsReserveProvider` (rule 5); drop the `IconButton` import if nothing else uses it. |
| `react/src/components/TaskBoard/TaskBoardCardActions.test.tsx` | Re-aim at the new paint (below). |
| `react/demo/.../task-board/taskBoardPreview.test.tsx` | The `cardActions` knob flip asserts the action button exists with `data-card-action` and collapsed label text. |
| `react/demo/.../task-board/TaskBoardPage.tsx` | Prose: icon actions are quiet at rest and spring their label out on hover/focus; the row keeps its width while they do. |

Untouched: playground config and snippets (the `cardActions` toggle already
prints `cardActions={cardActionsFor}`), the fixture's action sample, i18n,
engine (`common/taskboard`), selection/peer/notice/tone paints.

## Tests

In `TaskBoardCardActions.test.tsx` (jsdom):

1. Icon action renders a button carrying `data-card-action`, whose text
   includes `action.label` (present-but-collapsed) and whose accessible name
   is `action.label` via `aria-label`.
2. Parity: the button carries `data-variant="ghost"` and a `data-color` of the
   component default for non-danger — the same default-color ghost the row's
   `IconButton` already wore, so the resting paint does not shift — while a
   `danger` one carries `data-color="red"`. (`ExpandableButton` emits both
   attributes; `data-card-action` rides the rest-spread onto the button.)
3. The row carries the stable-width contract: `data-actions-width="stable"`
   and a `--ca-pool` style applied by the reserve hook.
4. Text action (no icon) still renders a plain text `Button` with the label as
   caption; not an expandable.
5. Busy-gate and click semantics unchanged: while dragging, buttons are
   disabled and `onSelect` never fires; otherwise one click fires it once and
   the card shell's `onCardOpen` does not.

Guard: `themeSafelist.test.ts` + demo build prove `ExpandableButton`'s
ghost/red/size classes are already emitted (it is a shipping component with a
docs page, so they are expected — verified, not assumed).

## Tuning note

The ghost-vs-icon variant and `rounded` are taste calls inside the contract
(resting paint = the quiet row, reveal = component defaults). If the row ends
up reading too flat next to the card meta, retune the props handed in rule 2;
the rules themselves hold.
