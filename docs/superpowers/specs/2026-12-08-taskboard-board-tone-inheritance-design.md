# TaskBoard — board-tone inheritance for untoned cards and lane chrome

Date: 2026-12-08
Status: approved by the user in session ("yes lets write the specs and implement them")
Component: `react/src/components/TaskBoard`, tokens in `common/taskboard/tokens.ts`
Companion spec: `2026-12-08-taskboard-card-actions-design.md` (the card shell this builds on)

## Problem

The board's `tone` prop paints the container Panel, but the cards, the lanes'
fixed column and its sticky headers paint fixed neutral surfaces
(`SOLID_CARD`, `SOLID_STICKY`). Set the playground's "Surface tone" to violet
over a tinted variant and the board goes violet while every card stays a
neutral slab — the tone change looks broken (user screenshots, 2026-12-08).

The kit already has the grammar the user is asking for: `raisedSurface` /
`NESTED_PANEL_WASH` steps a nested panel one level off its ground. What's
missing is the hue-aware version of that step inside the board.

## Rules

1. `tone="none"` (the default) is a **byte-identity** case: every class string
   this component renders is exactly what it is today. No wrapper, no extra
   layer, no changed memo output beyond `boardTint: undefined`.
2. The **board's `tone` prop** is the only parent tone. Column `color` and
   lane colours keep painting only their accents — they never tint cards.
3. A card with its own `card.tone` wins outright: its existing
   `getTaskBoardCardToneTokens` paint is untouched. Inheritance applies only
   to **untoned** cards, in both layouts (columns and lanes).
4. Untoned cards take a **lighter rung of the board's hue** — the card sits
   one step raised off the board ground, the way the depth wash does, but in
   the hue the board wears.
5. Lanes only: the fixed lane column and the sticky header row (all four
   `stickySurface` sites in `TaskBoardLaneGrid` — corner cell, header cells,
   the header row behind it, the lane-label column) take a **darker rung** of
   the same hue, so scrolling cards read as above the chrome, not beside it.
   Columns-view wells and headers do not change.
6. The paint follows **every variant**: the solid rungs on solid boards, the
   glass rungs when `useSurfaceText().translucent` (the same switch the card
   shell and sticky chrome already make between `SOLID_*`/`GLASS_*`).
7. The drag clone follows the card it clones (rule 4), staying opaque per the
   clone's existing "reads over anything" contract.

## Rungs

New in `common/taskboard/tokens.ts`, same shape and export style as
`getTaskBoardCardToneTokens` (static template classes so Tailwind's scanner
sees them):

```ts
export interface TaskBoardBoardToneTokens {
  /** Untoned card on a solid board, one step lighter than the board's fill.
   *  Opaque in both schemes so the drag clone can use it too. */
  cardSolid: string;   // bg-{c}-50 ring-{c}-100 dark:bg-{c}-900 dark:ring-{c}-500/25
  /** The same step on a translucent board. */
  cardGlass: string;   // bg-{c}-100/50 ring-{c}-200/50 dark:bg-{c}-500/10 dark:ring-{c}-400/25
  /** Lane chrome (fixed column + sticky headers), one step deeper. */
  chromeSolid: string; // bg-{c}-200/70 dark:bg-{c}-950
  chromeGlass: string; // bg-{c}-200/40 dark:bg-{c}-950/70
}
export function getTaskBoardBoardToneTokens(c: TrueColor): TaskBoardBoardToneTokens
```

These are starting rungs, chosen against the playground's tonal+violet/dark
pair; implementation verifies them in the browser and may retune the alpha or
shade — the rule (lighter for cards, darker for chrome, same hue, both modes,
chrome opaque enough to hide scrolled content) is the contract, the exact step
is tuning. `bg-{c}-900`/`bg-{c}-950` are already generated rungs elsewhere in
the theme table (`overlayGradient` uses `-900/70`, card tones use `-950`), so
no safelist change is expected; the build check confirms it.

Ring and shadow grammar stays the card's: the card branch renders
`shadow-sm ring-1` + the rung's `bg/ring` pair, mirroring how own-tone cards
compose (`"shadow-sm ring-1"` + `tone.solid`); glass adds `backdrop-blur-md`
as today.

## Wiring

| Site | Today | After |
| --- | --- | --- |
| `context.ts` | — | `boardTint?: TaskBoardBoardToneTokens` on `TaskBoardContextValue` |
| `TaskBoard.tsx` body ctx memo | `cardSurface`, `stickySurface` neutral constants | `tone` destructured from props; `boardTint: tone && tone !== "none" ? getTaskBoardBoardToneTokens(tone) : undefined`, added to memo deps |
| `TaskBoardCard.tsx` shell | `tone ? "shadow-sm ring-1" + tone.* : cardSurface` | own tone → as today; else `boardTint` → `"shadow-sm ring-1"` (+ blur on glass) + `boardTint.cardSolid/cardGlass`; else `cardSurface` |
| `TaskBoardLaneGrid.tsx` ×4 | `stickySurface` | translucent ? (`boardTint ? "backdrop-blur-md" + chromeGlass : stickySurface`) : (`boardTint?.chromeSolid ?? stickySurface`) |
| `TaskBoardDragLayer.tsx` | `card.tone ? tone.solid : OPAQUE_CARD` | untoned + `boardTint` → `"shadow-2xl ring-1" + boardTint.cardSolid` (opaque rung), else `OPAQUE_CARD` |
| `TaskBoardColumnEdit.tsx` card preview | `card.tone ? … : cardSurface` | same precedence as the shell, so the editor's live preview matches the board |

No public API changes: `boardTint` is context-internal, `tone` already exists
on `TaskBoardProps`, `getTaskBoardBoardToneTokens` is exported from the
engine package alongside its sibling token getters. No new `kit.taskboard.*`
i18n keys. No playground knob, snippet, or printed-attribute changes — the
existing "Surface tone" knob and its snippet line exercise all of this;
`tone` is already in the snippet's allow-list.

## Out of scope

- Column-view wells/headers (rule 5, user's ask was lanes).
- Column/lane-colour tinting of contents (declined in questions).
- Peer-hold, selection, notice, pending, dragging paints — all stay neutral
  and keep compositing the same way on a tinted card.
- `TaskBoardRemoteGhosts` — remote ghosts keep `OPAQUE_CARD`; they are
  ephemeral overlays, not board surfaces.

## Tests

`TaskBoardAppearance.test.tsx` (existing shell/token helpers reused):

1. `tone="blue"` + solid board → every untoned shell carries the `cardSolid`
   rung's classes (`bg-blue-50`, `dark:bg-blue-900`); no `bg-white` on shells.
2. Own tone wins: a `tone="emerald"` card on a `tone="blue"` board keeps
   `getTaskBoardCardToneTokens("emerald").solid`; siblings follow the board.
3. Lanes: fixed column + header cells carry `chromeSolid` (`bg-violet-200/70`,
   `dark:bg-violet-950`), never `cardSolid`; cards never carry `chromeSolid`.
4. Translucent surface → `cardGlass`/`chromeGlass` with `backdrop-blur-md`.
5. Byte-identity: with `tone` unset, shell/lanes classes contain
   `SOLID_CARD`/`SOLID_STICKY` substrings exactly as today (the current
   assertions already cover this — kept green).
6. Drag clone inherits the card rung (`[data-taskboard-clone]` carries
   `bg-blue-50`+`dark:bg-blue-900`, not `bg-white`).

`taskBoardPreview.test.tsx`: flip the "Surface tone" knob to violet on the
lanes board → shells carry the violet light rung and the four sticky sites
carry the deep rung; flip back to none → both go away. (Knob-driving helper
from the existing cardActions preview describe.)

Verification: `npx vitest run src/components/TaskBoard` + the two demo task-board
suites; eyeball both layouts at tonal+violet dark/light in the playground.
