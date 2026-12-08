# TaskBoard cardActionsAlign — hugging the row to a side

Date: 2026-12-08 · Status: approved for implementation

## Problem

The card actions row has always hugged the reading start. The user asked for a
property to align the actions to the right or the left; the agreed shape is a
**board-level prop over the whole row** — not per-action pinning.

## Rules

1. **API.** `TaskBoardProps.cardActionsAlign?: "start" | "end"`, default
   `"start"`. The names follow the kit's existing `DropdownMenu.align`; "end"
   means the **reading end**, so a `dir="rtl"` board mirrors for free — the
   family is already RTL-aware (see the `dir="rtl"` keyboard test).
2. **One class, nothing else.** `CardActions` reads the value from the board
   context and adds `justify-end` to the row through `classNames` when the
   value is `"end"`. At `"start"` the row's class string is byte-identical to
   today's. No new action fields, no per-action escape hatch (YAGNI; the user
   chose the single knob).
3. **Reserve stays honest.** The row remains pinned at resting width + widest
   single reveal (`ActionsReserve`); alignment only distributes inside that
   pinned box. Accepted consequence: end-aligned, a reveal grows its button
   toward the reading start (the cluster hugs the end, so the label keeps the
   edge and the icon leans back). The card never resizes either way — that is
   the reserve's guarantee, unchanged.
4. **Playground.** A `choice` knob `Actions align` (`start` / `end`, default
   `start`, `group: "behaviour"`, `prop: null`), `when` gated on the
   `cardActions` toggle being on. The stage passes `cardActionsAlign: "end"`
   only when flipped; the snippet prints `cardActionsAlign="end"` beside
   `cardActions={cardActionsFor}` only when flipped, and `cardActionsAlign`
   joins the printed-attribute name allow-list (the way `tone` did).

## Wiring

| File | Change |
| --- | --- |
| `react/src/components/TaskBoard/TaskBoard.tsx` | `cardActionsAlign` prop + doc comment; destructure in `BodyProps`, add to the ctx memo and its deps. |
| `react/src/components/TaskBoard/context.ts` | `cardActionsAlign?: "start" \| "end"` on the context type, beside `cardActions`. |
| `react/src/components/TaskBoard/TaskBoardCard.tsx` | `CardActions` reads it from `useTaskBoard()`; row gains `classNames(..., align === "end" && "justify-end")`. |
| `react/src/components/TaskBoard/TaskBoardCardActions.test.tsx` | Align tests (below). |
| `react/demo/.../taskBoardPlayground.ts` | Knob, snippet emission, allow-list entry. |
| `react/demo/.../TaskBoardPlayground.tsx` | `boardProps.cardActionsAlign` from the knob (omitted at `start`). |
| `react/demo/.../taskBoardPreview.test.tsx` | Knob flip test (below). |
| `react/demo/.../taskBoardFixture.tsx` | `TASKBOARD_PROPS` gains the row. |
| `react/demo/.../TaskBoardPage.tsx` | One prose clause beside the expandable sentence. |

Untouched: the reserve mechanics, the ExpandableButton paint, the busy-gate and
tab-stop behaviour, i18n, engine (`common/taskboard`).

## Tests

`TaskBoardCardActions.test.tsx`:

1. `cardActionsAlign="end"` → every `[data-card-actions]` carries
   `justify-end`.
2. Default → no `justify-` class on the row (identity guard with today).

`taskBoardPreview.test.tsx`: with `cardActions` on, choosing Actions align
`end` puts `justify-end` on the live row; back to `start` removes it.
`taskBoardSnippet.test.ts`: the attribute prints only when flipped and is in
the allow-list (the suite already walks knob → snippet, so the new knob is
covered by its existing sweep; the printed name gets an explicit assertion).

## Tuning note

Only two positions by design. If a split cluster (some actions per side) ever
wants to exist, it is additive: a per-action `align` with `ml-auto` on the
first end-pinned action — not today's problem.
