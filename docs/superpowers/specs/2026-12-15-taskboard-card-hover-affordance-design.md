# TaskBoard clickable-card hover affordance — design

**Date:** 2026-12-15
**Status:** design approved by the caller (options 2 / 1 / A), this document is the record
**Components:** `TaskBoard`, `TaskBoardCard` (React kit only — there is no Vue `TaskBoard`)

## The problem

Every `TaskBoard` card body is permanently `role="button"` with `cursor-pointer`
(`TaskBoardCard.tsx:458-463`), but the click only *does* something when the board
has `onCardOpen` (or a right-click menu via `onCardContextMenu`) — and the card has
**no pointer feedback at all**: no `hover:` class exists anywhere on the shell or
the body. The cursor changes and the surface stays dead.

`Panel` solved exactly this for clickable cards (`Panel.tsx:848`):
`isHoverable = hoverable ?? Boolean(onClick)`, then `getSurfaceHoverTokens()`
washes, presses and ignites the rim in the card's own hue, with the additive
`SURFACE_NEUTRAL_HOVER` veil when there is no hue to wash with
(`Panel.tsx:1169-1174, 1513, 1634-1643`). The kanban card is the one big
clickable surface in the kit that still ignores the pointer.

## Design

### 1. Public API — one opt-in prop

```tsx
/**
 * Clickable cards answer the pointer. When set and the board has a click
 * opportunity — `onCardOpen` or `onCardContextMenu` — every card washes one
 * step under the cursor, presses one further and ignites its rim: the kit's
 * standard clickable-surface hover (`getSurfaceHoverTokens`), in the hue the
 * card already wears (its own `tone` → the board's `cardTone` → the board's
 * own hue when untoned cards inherit the board tint; a card with no hue
 * anywhere takes the kit's neutral veil instead). Off by default, so a board
 * that never asks for it renders exactly as before. A card held by a peer and
 * the in-flight drag placeholder never answer.
 */
cardHoverable?: boolean; // @default false
```

It travels on the board context. The hover paints when `cardHoverable` is on
**and** the board holds a click opportunity for the card: `ctx.onCardOpen ||
ctx.onCardContextMenu`. The card's own `onClick`/`onContextMenu` props are
**not** the signal — an implementation reconnaissance found the board rides
its keyboard-selection handler on every card's `onClick` through
`cardProps` (`useTaskBoardKeyboard.ts:151`), so a props-based check would be
true on every board and the affordance would paint on cards with nothing to
click. (This narrows Panel's `hoverable ?? Boolean(onClick)` auto-detection,
which is honest only where the component owns its `onClick` outright.)

**Why opt-in, not automatic:** an automatic hover would repaint every existing
board — cards are always `role="button"`, so "has a click opportunity" is not
the same question as Panel's "has an `onClick`", and a silent baseline change
is the one thing the house rules forbid ("untouched renders stay
byte-identical"). The caller asked for *an option*.

### 2. The paint — on the shell, beside the resting tone

The tone paint lives on the `[data-card-shell]` element, so the hover belongs
there too:

- **Tinted card:** `getSurfaceHoverTokens(surface.translucent ? "glass" :
  "elevated", hue, "ring")` contributes `wash`, `pressed` and the rim ignition
  to the shell's class list. `"ring"` because every card state wears a
  `ring-1` at rest (tone ring, `SOLID_CARD`/`GLASS_CARD` hairline) — the
  ignition must paint the property that exists. `"glass"` on a translucent
  board because its card rests on the sheer `{c}-100/60` rung, which the
  `sheer` depth step (`-200/70`) clears; the `plain` step would hover onto a
  colour the card already wears.
- **Hueless card** (plain card, `tone`/`cardTone`/board tone all absent or
  `"none"`): the shell grows `group` and a last-child veil —
  `pointer-events-none absolute inset-0 rounded-[inherit] bg-transparent
  transition-colors duration-200` + `SURFACE_NEUTRAL_HOVER.wash/.pressed` —
  Panel's fallback markup verbatim, compositing over whatever the card is.
- **Hue chain:** `resolveTaskBoardCardHoverHue(card.tone, cardTone,
  boardTone)` in `context.ts`, a one-for-one mirror of
  `resolveTaskBoardCardTone`'s chain, so the hover can never disagree with the
  resting paint — a card that rests violet hovers violet. A parity test walks
  both chains case-by-case. Context gains the raw board `tone` prop
  (`boardTone`) beside the resolved `boardTint`, which carries no name.
- **Transitions:** the shell's static `transition-shadow` becomes
  `transition-[background-color,box-shadow] duration-200` only while a tinted
  hover paints — Panel's "one transition list, never two" rule
  (`Panel.tsx:1486-1497`). The veil span eases its own background. With the
  feature off the class list is byte-identical to today.

### 3. What suppresses what

| card state              | hover                                                            |
| ----------------------- | ---------------------------------------------------------------- |
| `held` (peer owns it)   | nothing paints — the card is `cursor-not-allowed`, a visual answer to a pointer it functionally refuses reads as a bug |
| `dragging` (placeholder)| nothing paints — it is already a dimmed dashed ghost             |
| `selected` / `grabbed`  | wash + pressed paint, **rim ignition skipped**                    |
| `pending`               | paints normally — Enter/click still do things                     |

The rim skip is a property collision, not a taste call: the resting selection
ring is `ring-2 ring-{color}-500` (or the grabbed clone rung), and
`hover:ring-1` would thin the selection under the pointer exactly when the
reader is looking hardest at it. `getSurfaceHoverTokens` bundles width with
colour because a ring colour without a width is inert (`Theme.ts`, rule 3) —
here the width always exists at rest, and where the resting width is the
*selection's*, the ignition just loses its own layer away.

The actions row lives inside the shell, so hovering it lights the whole card —
the same as a Panel with an actions strip, and the strip is visually part of
the card. Clicking it still never opens the card: the wiring is untouched
(actions remain siblings of the body). Keyboard gets nothing new: the focus
ring already answers the tab stop, Enter still opens.

### 4. Safelist

Zero new class shapes: everything painted is `getSurfaceHoverTokens` or
`SURFACE_NEUTRAL_HOVER` output, both already walked across variants × tones ×
rim kinds by `themeSafelist.test.ts` and emitted by
`scripts/generate-safelist.mjs` (container-surface-hover section). The plan
carries the verification step; no generator edit is expected, and if the walk
test ever complains, the generator — not the card — gets the new line.

### 5. Playground and docs

`taskBoardPlayground.ts` gains a `cardHoverable` toggle in the *behaviour*
group, visible while `openable` or `contextMenu` is on (a hover with nothing
to hover for is a control that does nothing), printed as a bare attribute only
when on and an opportunity is present; `printedAttributes()` and the
`TASKBOARD_PROPS` PropDoc row follow, keeping the honesty tests green.

### Decisions, and the alternatives they reject

- **Board-level auto-detection (`onCardOpen`/`onCardContextMenu`), not a
  per-card flag.** The caller chose this over an `openable === false`
  per-card opt-out: on a board that opens cards, every card opens — the
  board holds the truth, and a second per-card veto would let a card look
  dead while its Enter key still works.
- **Reuse of the Theme hover, not a new `getTaskBoardCardHoverTokens()` in
  `common/taskboard/tokens.ts`.** The taskboard token getters own *their*
  vocabularies (chip, edge, peer, tone); hover rungs are Theme's measured
  ladder, and forking them would need new safelist lines and a new drift
  test for a second opinion on a colour scale that already exists.
- **Not pure CSS (`has-*` arbitrary variants).** Hostile to
  `@source inline` safelisting, cannot suppress per state, and hides the
  affordance from the class-list-equality tests that guard every other card
  paint.
- **`elevated`/`glass` + `ring` as the getter's arguments**, because they
  describe what the card actually wears (a ring, a white/sheer fill) — the
  getter's `rimKind` override exists precisely for components that draw a
  different rim than the variant table assumes.

## Tests

`TaskBoardAppearance.test.tsx`, new describe:

1. `cardHoverable` unset → shell class list equals the `cardHoverable={false}`
   twin's (house idiom), and carries none of the hover shapes.
2. `on` + `onCardOpen` → a card with its own `tone` carries that hue's wash,
   pressed and rim, derived in the test from `getSurfaceHoverTokens` itself
   (never hardcoded).
3. `onCardContextMenu` alone qualifies the same way; neither handler → nothing
   paints even with the prop on.
4. Board `cardTone` → every untoned card hovers that hue; board `tone` alone →
   untoned cards hover the board hue; `cardTone="none"` on a toned board →
   veil, no tint classes; plain board + plain card → veil and `group`.
5. Translucent board (`variant="glass"`) → the getter's `glass` rung, derived
   the same way.
6. Held (collab harness) and dragging (pointer harness) → no hover classes.
7. Selected → wash + pressed present, rim ignition absent.
8. Parity: for every (own tone, cardTone, board tone) triple,
   `resolveTaskBoardCardHoverHue` agrees with what `resolveTaskBoardCardTone`
   paints (hue ↔ the tone tokens that hue renders).
9. Enter still opens, click still opens (existing tests, untouched).

Playground: the toggle prints `cardHoverable` only when on with an
opportunity; the honesty and API-table tests cover naming. Vue kit: no
TaskBoard, nothing to do — stated so the inventory check is explicit.
