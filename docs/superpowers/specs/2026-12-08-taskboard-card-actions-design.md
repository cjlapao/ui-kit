# TaskBoard — per-card actions row (`cardActions`)

Date: 2026-12-08
Component: `react/src/components/TaskBoard` (React only — there is no Vue TaskBoard;
the engine in `common/taskboard` is untouched)

## Problem

The board has no per-card action API. What exists:

- `actions` — a board header node, not per card.
- `onCardOpen` — click/Enter opens the app's editor.
- `onCardContextMenu` — right-click/Menu, and the **app** renders the menu; the
  actions only exist on demand, not in one visible, consistent place.
- `renderCard` — replaces the card body. Cramming buttons into it fights the
  shell: a nested button click bubbles into the card's `onClick` and fires
  `onCardOpen` unless prevented, and every `pointerdown` arms the drag gesture
  (`useTaskBoardDrag.startPress`), so each button must `stopPropagation` itself.
  And a focusable control inside the `role="button"` card is invalid ARIA — the
  card's own comments record the stance taken against exactly that (avatars,
  sub task dots).

Apps want the one thing the context menu cannot be: all of a card's actions,
always visible, in the same place on every card.

## Requested behavior

A board-level `cardActions` callback. For each card it returns a list of
structured actions; the **board** renders them as its own row at the bottom of
the card, identically on every card, and owns all interaction plumbing.

## Design

### API

One new interface in `context.ts`, beside `TaskBoardCardState` and
`TaskBoardContextMenuPayload` (it carries a `ReactNode`, so it cannot live in
the framework-free `common/taskboard`), re-exported by `TaskBoard.tsx` and
`TaskBoard/index.ts` — public from the kit index:

```ts
/** One button in a card's actions row — `TaskBoardCardAction`. */
export interface TaskBoardCardAction {
  /** Stable id — how your handler tells the actions apart. */
  id: string;
  /** Tooltip and accessible name of the button. */
  label: string;
  /** Registry icon name or your own element. Omitted → a compact text button. */
  icon?: string | React.ReactElement;
  /** Refuses clicks, stays visible. @default false */
  disabled?: boolean;
  /** Paints the button in the danger colour — archive/delete style. @default false */
  danger?: boolean;
  /** The tap. Fires with the card; the click never reaches the card shell. */
  onSelect?: (card: TaskBoardCard) => void;
}
```

One new prop on `TaskBoardProps`, documented beside `onCardOpen`:

```ts
/**
 * The card's bottom action row. The board renders every action the same way —
 * one place, one look, and the shell handles the rest: an action click never
 * opens the card, arms a drag or changes selection. `undefined` or an empty
 * list for a card → no row. Called during render; keep it cheap and free of
 * side effects.
 */
cardActions?: (card: TaskBoardCard) => TaskBoardCardAction[] | undefined;
```

Decisions:

- **Callback, not `card.actions`** — actions are behavior (callbacks); the card
  model stays serializable, matching the `data` payload discipline.
- **`onSelect(card)` per action**, not a board-wide `onCardAction` — the app's
  handler already knows which action it is written on; an id-bearing single
  callback adds a switch nobody asked for.
- **No new i18n strings** — buttons are named by the app's `label`; the five
  `kit.taskboard.*` catalogs stay untouched.
- **No action menu/overflow** — an app with more actions than fit returns one
  action that opens its own menu; YAGNI until asked.

### Rendering — the card shell (approach A)

`TaskBoardCard` always renders a shell around the body, so there is one code
path, not one with and one without actions:

```
<div data-card-shell>                        ← relative; the card surface (SOLID_CARD/GLASS_CARD or the tone), selected ring, grabbed clone, dragging placeholder, held ring + held/notice chips
  <div data-card-id role="button" tabIndex…> ← unchanged: every data-*/aria attribute, the cardProps/cardHandlers wiring, focus ring, padding, body or renderCard
  </div>
  <div data-card-actions>…buttons…</div>     ← only when the callback returns a non-empty list
</div>
```

- No actions on any card ⇒ the DOM differs from today by one transparent
  wrapper; the pixels are identical because the surface classes move from the
  card div to the wrapper that occupies the same box.
- **Suppression is structural, not patched.** The actions row is a *sibling* of
  the `role="button"` body: clicks cannot reach `onCardOpen` or selection
  (neither handler is an ancestor), `pointerdown` cannot arm the drag
  (`startPress` lives on the body), and Space on a focused button activates the
  button — the card's `onKeyDown` never sees it. `useTaskBoardDrag` and
  `useTaskBoardKeyboard` keep their logic; `useTaskBoardKeyboard` additionally
  returns the already-computed `tabStop`.
- ARIA stays valid: no focusable descendant of a `role="button"`.
- The drag clone (`TaskBoardDragLayer`) and the column-edit preview
  (`TaskBoardColumnEdit`) render bodies only — actions are absent from drags
  with no extra code.
- `renderCard` does not opt out: the row is shell, not body, and shows for
  custom cards too. Both card layouts (`detailed`, `compact`) show it.

Row chrome: `flex items-center gap-1`, a hairline top divider, padding keyed to
the size tokens; buttons are the kit's `IconButton` (`variant="ghost"`, size
stepped down from `controlSize`, `srLabel` + `tooltip` from `label`) or a
compact `Button` when `icon` is omitted. `danger` ⇒ `color="red"`.

### Focus & states

- `TaskBoardContextValue` gains `cardActions` (the callback) and `tabStop` (the
  one tabbable card id the keyboard hook already computes).
- Action buttons get `tabIndex = card.id === tabStop ? 0 : -1` — the roving
  model holds: Tab from a focused card walks its actions then leaves the board;
  arrows still walk cards. While a keyboard grab is live the card's existing
  "Tab cancels the grab" rule already covers tabbing into the footer.
- The board disables every action while it owns the card: `dragging`, `grabbed`,
  `pending`, `held` — plus each action's own `disabled`. `locked` cards and
  non-editable boards do **not** disable actions: those gate moves, not actions.

### Playground, docs and prose

`react/demo/src/kit-docs/components/task-board`:

- New `behaviour` toggle **"Actions on the cards"** (default on) in
  `taskBoardPlayground.ts`; the stage wires a `cardActionsFor(card)` returning
  Duplicate (`icon="Clone"`) and Archive (`icon="Archive"`, `danger`) that log
  `` cardAction → <cardId> / <actionId> `` to the event strip; the Code view
  prints `cardActions={cardActionsFor}` plus the matching decl and imports
  `type TaskBoardCardAction` only while the knob is on. `cardActions` joins
  `printedAttributes()`.
- `taskBoardFixture.tsx`: `SELECTORS.cardActions = "[data-card-actions]"`; a
  `cardActions` row in `TASKBOARD_PROPS`; a `TASKBOARD_ACTION_PROPS` table.
- Prose correction — three places claim the card never hosts a tab stop
  (`TaskBoardCard.tsx` doc-comments, `TaskBoardPage.tsx` a11y section,
  `taskBoardFixture.tsx` subtask row): they must say the actions row is the
  one board-owned exception, gated by the roving tab stop.
- `taskBoardSnippet.test.ts` and `taskBoardPreview.test.tsx`: matrix entries
  for the new knob, attribute-on/off honesty checks, and a preview test that
  clicks a card's action button and reads the log line back.

### Tests — `TaskBoardCardActions.test.tsx` (new)

1. No callback / empty list ⇒ no `[data-card-actions]` in the bucket.
2. Buttons carry their labels as accessible names; `disabled` actions stay
   visible and disabled; `danger` paints the danger colour.
3. Clicking an action calls `onSelect(card)` and fires **neither**
   `onCardOpen` nor `onSelectionChange`.
4. `pointerdown`/move on the footer never starts a drag (no `[data-dragging]`).
5. Tab-stop gating: the roving card's buttons are `tabindex="0"`, every other
   card's are `-1`.
6. Space on a focused action button activates it and does not grab the card
   (no `[data-grabbed]`).
7. A held or pending card's actions are disabled.
8. `renderCard` cards still get the row.
9. Existing family tests audited: state/surface class assertions move from the
   `[data-card-id]` div to the `[data-card-shell]` wrapper.

## Out of scope

- Menu-style action overflow, per-action tones beyond `danger`, separators.
- Anything in `common/taskboard` — the engine stays action-blind.
- Vue (there is no Vue TaskBoard).
