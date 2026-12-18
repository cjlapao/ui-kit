# TaskBoard dark theme — lift the cards, warm the washes

Date: 2026-12-08 · Status: approved for implementation (option A)

## Problem

In dark mode the neutral card wears `dark:bg-neutral-900` — the panel's own
base — while the well beneath it is a 4% wash *above* that base. The card
therefore sits below its own background and separation lives entirely in a
10%-white hairline: flat, and darker than it should read. And every dark
layer the board stacks (rings, well, glass) is a literal `#fff` wash, which
reads cold against the warm-neutral stack.

## Rules (option A — lift + warm)

1. **Cards rise.** The neutral card and the drag clone's neutral fill move
   `dark:bg-neutral-900` → `dark:bg-neutral-800`: clearly above the well,
   matching how a toned board already reads (deep chrome, lighter cards).
2. **Chrome stays.** `SOLID_STICKY` keeps `dark:bg-neutral-900` — chrome sits
   *below* the cards, mirroring the toned-board rule where chrome takes the
   deep rung and cards the light one.
3. **Washes warm up.** Board-owned literal-white alphas move to the neutral
   family at the same strengths: `ring-white/10` → `ring-neutral-100/10`
   (solid card, glass card, drag clone), well `dark:bg-white/[0.04]` →
   `dark:bg-neutral-100/[0.04]`, glass card `dark:bg-white/10` →
   `dark:bg-neutral-100/10`, glass well `dark:bg-white/5` →
   `dark:bg-neutral-100/5`, and everything inside the card — actions-row
   divider `dark:border-white/10` and the plain chip `dark:bg-white/10` →
   `neutral-100/10`, skeleton bars the same. Chrome-side washes (column
   count chips, drag-outline placeholders) stay as they are — this pass is
   about the cards.
4. **Light mode does not move.** Only `dark:` classes change; the
   light-mode byte-identity tests (`bg-white`, `ring-black/5`, well
   `bg-black/[0.03]`) keep pinning it.
5. **Out of scope.** Panel's kit-wide `dark:ring-white/10` (not board-owned);
   the toned dark rungs (`dark:bg-{c}-950` own / `-900` inherited) — settled
   last week, retuned only if the lifted neutral card makes them look dark
   next to it. `GLASS_STICKY` already wears `dark:bg-neutral-900/70` and
   stays.

## Wiring

| File | Change |
| --- | --- |
| `react/src/components/TaskBoard/TaskBoard.tsx` | `SOLID_CARD`, `GLASS_CARD`, `SOLID_WELL`, `GLASS_WELL` constants (rules 1, 3). |
| `react/src/components/TaskBoard/TaskBoardCard.tsx` | Actions-row divider and plain chip washes (rule 3). |
| `react/src/components/TaskBoard/TaskBoardSkeleton.tsx` | Skeleton bars (rule 3). |
| `react/src/components/TaskBoard/TaskBoardDragLayer.tsx` | `OPAQUE_CARD` follows the card (rule 1). |
| `react/src/components/TaskBoard/TaskBoardAppearance.test.tsx` | A dark-mode pin (below). |

All classes are literal strings in scanned source — no safelist or generator
work. No token changes, no playground changes, no docs churn beyond this spec.

## Tests

- New pin in the appearance suite: on a plain board the untoned shell carries
  the prefixed tokens `dark:bg-neutral-800` and `dark:ring-neutral-100/10`
  (jsdom keeps the `dark:` prefix inside the class token — the toned tests
  already assert that way), and no longer `dark:bg-neutral-900`; the drag
  clone matches. This guards the lift; the existing light-mode `bg-white`
  tests keep guarding that nothing else moved.

## Verification

`npm run lint`, the taskboard suites, demo typecheck — then the user compares
:5175 in dark mode (hard refresh). Values are tunable behind a stable contract
(same precedent as the toned rungs): if 800 pops too hard or the warm cast
still reads cold, one step / one family swap is the whole fix.
