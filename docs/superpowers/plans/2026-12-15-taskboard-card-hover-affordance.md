# TaskBoard clickable-card hover affordance — implementation plan

Spec: `docs/superpowers/specs/2026-12-15-taskboard-card-hover-affordance-design.md`.
Ground rules: default-off prop — an unset board renders byte-identical (class-list
equality against an `on`-twin pins it); no double quotes inside `@default` JSDoc
strings; no new class shapes (everything is `getSurfaceHoverTokens` /
`SURFACE_NEUTRAL_HOVER` output — the safelist is already emitted); commit only
files this task touched, by explicit pathspec.

## Task 1 — Context (`react/src/components/TaskBoard/context.ts`)

- [x] `TaskBoardContextValue` gains `cardHoverable?: boolean` (the prop, verbatim)
      and `boardTone?: SurfaceTone` (the raw board `tone` prop — `boardTint`
      carries no hue name; the JSDoc cross-links the two).
- [x] `resolveTaskBoardCardHoverHue(card.tone, cardTone, boardTone)` beside
      `resolveTaskBoardCardTone`: own tone → `cardTone` (`"none"` → no hue) →
      board tone when untoned cards are inheriting the tint (`cardTone`
      absent and `boardTone` neither `undefined` nor `"none"`). `undefined`
      means veil. JSDoc says out loud that the chain mirrors the paint chain
      and why (a hover that disagrees with the resting paint).
- Verify: `npm --prefix react run lint` (types only at this point — nothing
  reads the new fields yet).

## Task 2 — The prop (`TaskBoard.tsx`)

- [x] `cardHoverable?: boolean` after `onCardOpen` in `TaskBoardProps`, JSDoc
      from the spec (no `"` in `@default false`); destructure beside
      `onCardOpen`; ctx object gains `cardHoverable,` and `boardTone: tone,`
      (next to `boardTint`/`cardTone`); both added to the `useMemo` deps.
- Verify: lint; `TMPDIR=$PWD/.tmp npx vitest run src/components/TaskBoard/TaskBoard --coverage.enabled=false` —
  existing board tests all green (nothing painted yet).

## Task 3 — The paint (`TaskBoardCard.tsx`)

- [x] Import `getSurfaceHoverTokens`, `SURFACE_NEUTRAL_HOVER` from
      `../../theme/Theme`; read `cardHoverable`, `boardTone` off ctx; compute
      `hoverHue` via the new resolver, `hoverable = cardHoverable &&
      !state.held && !state.dragging && Boolean(onCardOpen ||
      onCardContextMenu || onClick || onContextMenu)`, `hoverTokens =
      hoverable && hoverHue ? getSurfaceHoverTokens(surface.translucent ?
      "glass" : "elevated", hoverHue, "ring") : null`.
- [x] Shell: static `"relative rounded-lg transition-shadow"` splits so a
      tinted hover swaps in `transition-[background-color,box-shadow]
      duration-200` (one transition list, never two); add `wash`, `pressed`,
      and the rim only when `!state.selected && !state.grabbed` (the resting
      `ring-2` owns box-shadow then); veil-only case adds `group` instead.
- [x] Veil span as the shell's last child when `hoverable && !hoverHue`:
      `pointer-events-none absolute inset-0 rounded-[inherit] bg-transparent
      transition-colors duration-200` + the two `SURFACE_NEUTRAL_HOVER`
      pairs, `aria-hidden`.
- Verify: same TaskBoard vitest pattern as Task 2 — still green (all new
  paint is behind the prop).

## Task 4 — Tests (`TaskBoardAppearance.test.tsx`)

- [x] New `describe("TaskBoard card hover", …)`: the nine cases from the spec
      §Tests — off-twin class-list equality, own-tone hover derived from
      `getSurfaceHoverTokens("elevated", "rose", "ring")` (never hardcoded),
      `onCardContextMenu`-only qualifies, no handlers → no paint, `cardTone`
      and board-`tone` hue chains, `cardTone="none"` on a toned board → veil,
      `variant="glass"` → the `glass` rung, held + dragging suppression
      (collab transport harness / pointer-drag harness), selected → wash yes
      rim no, and the resolver parity walk over every
      (own tone, cardTone, board tone) triple.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/TaskBoard --coverage.enabled=false` (from `react/`).

## Task 5 — Playground (`react/demo/src/kit-docs/components/task-board/`)

- [x] `taskBoardPlayground.ts`: `cardHoverable` toggle, group `behaviour`,
      default `false`, `when: openable || contextMenu`, placed after
      `contextMenu`; printed as the bare attribute only when on **and** an
      opportunity is printed; `"cardHoverable"` added to `printedAttributes()`.
- [x] `taskBoardFixture.tsx`: `TASKBOARD_PROPS` row after `onCardContextMenu` —
      the prop's JSDoc in prose, saying the hover follows the card's own hue.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/kit-docs/components/task-board --coverage.enabled=false` (from `react/`) —
  snippet honesty, API tables and preview all green.

## Task 6 — Full verification

- [x] `TMPDIR=$PWD/.tmp npx vitest run src/components/TaskBoard src/theme --coverage.enabled=false` (card suite + `themeSafelist` walk — proves zero new shapes needed).
- [x] `npm --prefix react run lint`.
- [x] Commit spec-adjacent docs with the code they describe, by explicit
      pathspec (plan + 5 source files + 2 test/demo files).

## Deviations (written here, not silently)

1. **The click-opportunity predicate dropped the card's own `onClick`/
   `onContextMenu` props.** Implementation reconnaissance found
   `useTaskBoardKeyboard.ts:151` rides the board's keyboard-selection handler
   on **every** card's `onClick` through `cardProps`, so a props-based check
   is true on every board and the hover would paint on cards with nothing to
   click. The board's `onCardOpen`/`onCardContextMenu` are the opportunity's
   only truth. The spec's §1 was corrected with this finding.
2. **The held-suppression test lives in `TaskBoardCollab.test.tsx`, not the
   appearance file** — beside the fake-transport harness it needs; the
   appearance file already owned a drag harness, so the dragging test stayed
   there. Each suppression test sits next to the machinery it drives.
3. **The playground toggle defaults to off**, matching the prop's default —
   the Code view prints only what differs from the default, so the baseline
   snippet is untouched.
4. **The live stage needed its own handoff.** The knob initially reached only
   the Code view (`taskBoardAttributes`); the preview stage builds its board
   props by hand in `TaskBoardPlayground.tsx`, and the prop was missed there.
   A user report caught what no test covered; the fix ships with a
   stage-level regression test — flip the knob, the shells wash — so the two
   halves of the playground can never disagree again.
