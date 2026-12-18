# TaskBoard cardTone — the tone an untoned card wears

Date: 2026-12-08 · Status: approved for implementation

## Problem

Untoned cards follow the board's `tone` one step lighter (the inheritance
shipped this week). Apps want a lever in between: "give every card that does
not set its own tone THIS default tone" — either a colour of its own, or no
tone at all even on a toned board. The chosen shape (with the user): a
**default tone** — a colour makes untoned cards wear exactly the rung they
would wear if that tone were their own; `"none"` keeps them plain; absent
keeps today's inherited lighter rung.

## Rules

1. **API.** `TaskBoardProps.cardTone?: TrueColor | "none"`. Absent by default.
   The full paint precedence for a card shell:
   `card.tone` > `cardTone` > board-tone inheritance (one step lighter) >
   neutral `cardSurface`. A colour paints via the existing
   `getTaskBoardCardToneTokens` — the byte-identical own-tone rung; `"none"`
   paints nothing even when the board carries a `tone`.
2. **Cards only.** The lanes' fixed column and sticky headers keep following
   the board `tone` via `boardTint`; `cardTone` redirects nothing else.
3. **`data-tone` keeps its meaning.** It is the card's *own* declared tone;
   an override paints but never stamps the attribute (the same contract the
   inheritance already has).
4. **Clones follow the card.** The drag clone and the edit-mode column clone's
   mini-cards resolve through the same path, so an override reaches all three
   surfaces by construction.
5. **One resolver, three call sites.** The resolution is factored into
   `resolveTaskBoardCardTone(tone, cardTone, boardTint)` exported from
   `context.ts` — returning `{ solid, glass } | null` — and used by
   `TaskBoardCard`, `TaskBoardDragLayer` and `TaskBoardColumnEdit`. Each site
   keeps its own wrapper (shell branch, `cloneRung` opaque ring, column-clone
   `shadow-sm ring-1`); only the decision is shared. The drag clone's
   `OPAQUE_CARD` and the column clone's `cardSurface` fallbacks stay for the
   `null` case.

## Wiring

| File | Change |
| --- | --- |
| `react/src/components/TaskBoard/TaskBoard.tsx` | `cardTone` prop + doc comment; destructure, ctx memo, memo deps. |
| `react/src/components/TaskBoard/context.ts` | `cardTone?: TrueColor \| "none"` on the context type; exported `resolveTaskBoardCardTone` + its value type. |
| `react/src/components/TaskBoard/TaskBoardCard.tsx` | Shell paint uses the resolver (destructure `cardTone` from ctx). |
| `react/src/components/TaskBoard/TaskBoardDragLayer.tsx` | Clone paint uses the resolver. |
| `react/src/components/TaskBoard/TaskBoardColumnEdit.tsx` | Preview-card paint uses the resolver. |
| `react/src/components/TaskBoard/TaskBoardAppearance.test.tsx` | Override tests (below). |
| `react/demo/.../taskBoardPlayground.ts` | `Default card tone` select (`inherited` default + tone list), snippet emission, allow-list entry. |
| `react/demo/.../TaskBoardPlayground.tsx` | `boardProps.cardTone` — omitted at `inherited`. |
| `react/demo/.../taskBoardPreview.test.tsx` | Knob flip on the live board. |
| `react/demo/.../taskBoardFixture.tsx` | `TASKBOARD_PROPS` row. |
| `react/demo/.../TaskBoardPage.tsx` | Card-tones blurb clause. |

Untouched: the engine (`common/taskboard` — both token getters already
exist), lane chrome, `data-tone`, i18n, playground snippet's action sample.

## Tests

`TaskBoardAppearance.test.tsx`:

1. `cardTone="emerald"` on a plain board puts the own-tone rung
   (`getTaskBoardCardToneTokens("emerald")`) on untoned shells — and the
   shells match, class-for-class, a board whose cards carry
   `card.tone="emerald"` outright.
2. `cardTone="none"` on a violet-toned board keeps shells neutral (no
   violet classes), while the lane chrome still takes the deeper violet rung
   (chrome unaffected rule, checked in the same run).
3. `card.tone="rose"` beats `cardTone="emerald"`.
4. Drag clone follows the override (own-tone solid rung, opaque).
5. Absent `cardTone` keeps the inherited lighter rung — the existing
   board-tone tests are the guard; no rewrite.

Playground preview: `inherited → emerald → none` flips untoned shells between
inherited rung, own-tone rung and neutral on the live board; snippet prints
`cardTone="emerald"` / `cardTone="none"` only when moved off `inherited`, and
the name is allow-listed.

## Tuning note

`"none"` vs absent is deliberately two states: `absent` is the app saying
"board decides", `"none"` is the app opting the cards out. If a third idea
ever wants to exist (say, follow the column colour), it is a new value in the
same union — the resolver's chain is the extension point.
