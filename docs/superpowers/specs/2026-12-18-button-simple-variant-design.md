# `simple` — a button that keeps its wash on

Date: 2026-12-18
Area: `common/theme/Theme.ts` (button + toggle token tables), docs playground.
Status: approved by the requester before implementation.

## Context

`Button` has eight variants (`BUTTON_VARIANTS`, Theme.ts:13) and none of them is
"quiet, but visibly a button". The two nearest are both wrong in a different
direction:

- `ghost` is text at rest and only *becomes* a box under the pointer
  (`hover:bg-{c}-100`, Theme.ts:2893). On a toolbar with four of them in a row,
  nothing tells you which are buttons until you hover — the affordance is
  borrowed from position.
- `soft` is a box at rest, but a paler one with a rim: `bg-{c}-50` +
  `ring-1 ring-inset ring-{c}-200` (Theme.ts:2889). It reads as a tinted chip,
  and the rim is what makes it read as chrome rather than as content.

The shape people keep asking for is `ghost`'s hover rung left switched on: the
`-100` wash, no rim, ink stepped to sit on it, and somewhere still deeper for
the persistent `active` state.

## Decision

Add a ninth variant, `simple`, in the shared ladder — one entry in
`BUTTON_VARIANTS`, four generated token rows, no component code.

`simple` is `ghost`'s ladder slid down one rung, extended below it. Its rest
fill is `ghost`'s hover fill; hover, `active` and `active`-hover continue the
same spacing. It carries no border and no ring of its own — only the focus ring
every variant carries.

The name is not new to the kit. `SURFACE_VARIANTS` already has `simple`
(Theme.ts:1090) and it means the same thing on a card: *"a soft fill, no
shadow, no ring"* — the comment reads "no shadow, no ring, and a fill that
drops to 15% in dark mode" (Theme.ts:1128-1130). A `simple` button on a
`simple` card is one
idea spelled twice, which is the argument for the word over `muted`, `tonal` or
`washed`.

### The ladder

Measured with the palette fixture `react/src/theme/contrast.test.ts` uses, all
21 tones, both schemes. Worst pair per rung in bold.

| state | light (16 hues) | light (5 achromatic) | dark (all 21) |
| --- | --- | --- | --- |
| rest | `bg-{c}-100` / `text-{c}-800` | `bg-{c}-200` / `text-{c}-800` | `bg-{c}-500/10` / `text-{c}-200` |
| hover | `bg-{c}-200` / `text-{c}-900` | `bg-{c}-300` / `text-{c}-900` | `bg-{c}-500/20` / `text-{c}-100` |
| active | `bg-{c}-300` / `text-{c}-900` | `bg-{c}-400` / `text-{c}-950` | `bg-{c}-400/25` / `text-{c}-100` |
| active‑hover | `bg-{c}-300` / `text-{c}-950` | `bg-{c}-400` / `text-{c}-950` | `bg-{c}-400/30` / `text-{c}-50` |
| **worst** | **6.06 · 5.30 · 5.11 · 5.00** | | **10.72 · 9.53 · 8.64 · 7.67** |

Four things the table settles that a sketch would not have:

- **The ink is part of the rung, not a detail.** The obvious rest rung —
  `ghost`'s hover fill under `ghost`'s own ink, `bg-{c}-100` + `text-{c}-700` —
  **fails AA for 7 of the 21 tones** (green 4.25:1, orange 4.37, amber 4.38,
  cyan 4.38, lime 4.40, yellow 4.43, emerald 4.49). `ghost` gets away with
  those two classes only because its ink is never at rest on that tint: its
  hover token carries `hover:text-{c}-800` and the gate scores the pair
  together. A permanent fill makes the pairing permanent, so `-800` is the rest
  ink — which is the lesson Theme.ts:2878-2885 already recorded for green and
  applied to one tone. Here all 21 need it.
- **The five achromatic tones ride the whole ladder one rung up in light mode**
  (`slate`, `gray`, `zinc`, `neutral`, `stone` — `ACHROMATIC_TONES`,
  Theme.ts:748). Measured from white, every hue clears the visibility floor at
  `-100` (ΔE 10–28) while those five measure 3.5–4.5: "not a field, it is a
  smudge". `ghostFillShades` (Theme.ts:772) already boosts them for fields, and
  a variant whose whole identity is a resting fill cannot skip it.
- **The boost is light-only.** That ΔE floor was measured from white. In dark,
  a hue-less `bg-{c}-500/10` over `neutral-900` is already visible, so all 21
  tones share one dark column.
- **`active-hover` steps the ink in light, not the fill.** The fill cannot go
  deeper: `bg-{c}-400` under `text-{c}-900` measures 3.48:1 on rose. Holding
  the fill and stepping the ink (`-900` → `-950`) is the same idiom `solid`
  light uses (Theme.ts:2946 holds `bg-{c}-300` and only steps text in dark).
  In dark the fill *does* step — `-500/20` → `-400/25` → `-400/30` — because
  the requester asked for the on-state to come "a tone up" there, and a lighter
  hue step is literally that: the same move `solid`'s dark active makes with
  `bg-{c}-300` (Theme.ts:2927).

### Two ripples, both requested

**`TOGGLE_VARIANTS` gains `simple`** (Theme.ts:3365). A toggle has one paintable
surface — the on-state track — so its rung is the ladder's **active** rung, not
its rest rung: `peer-checked:bg-{c}-300 dark:peer-checked:bg-{c}-400/25`,
`translucent: false` (the twin of `soft`, whose light step is opaque). Placing
it at the rest rung instead would have made it indistinguishable from `soft`
(`-200` / `500/40`) while `ghost` already owns `500/20` / `400/25`.

**`SURFACE_TO_BUTTON_VARIANTS.simple: "link" → "simple"`** (Theme.ts:1108). This
one *is* a repaint of existing renders, so naming the blast radius rather than
pretending otherwise:

- On a `variant="simple"` card, the implied CTA becomes a filled button in
  `BreakdownCard` (:216), `ActivityFeed` (:1234, :1320) and `MemoryPagingTail`
  (:47). A bare link on a card that is already a soft fill was the weak reading
  — the CTA disappeared into the wash.
- `collapsibleToggleVariant("simple")` stops folding to `ghost` and returns
  `simple` (common/components/collapsibleToggle.ts:6 tests for `link`, so it
  took the link path). That is only safe *because* the toggle vocabulary gained
  the rung — the two decisions interlock, and neither is valid alone.

Nothing in the suite pins the old value, so this lands as a new assertion
rather than an edited one.

## Rejected alternatives

- **Alias `simple` to `soft`'s tokens.** One line, no new tokens. Rejected:
  `soft` is `-50` + a rim; it is a different box, and "looks almost like soft"
  is how two variants start drifting into one.
- **A translucent fill in both schemes** (`bg-{c}-500/10` in light too).
  Rejected on the kit's own measurement: a 10% wash of a hue on white falls
  under the ΔE visibility floor — the `-100` step puts the five hue-less tones
  at "3.5–4.5 … not a field, it is a smudge" (Theme.ts:741-744), which is
  exactly why ghost fields take solid steps in light and alpha only in dark.
- **A real pressed state (`active:bg-…`).** The requester's wording was read as
  the `active` prop plus pointer hover, which is what the four tables already
  model. No `Button` variant has a pressed rung today — the only `active:`
  rungs in the theme are a surface's (`getSurfaceHoverTokens`, Theme.ts:1407,
  plus one `group-active:` at :1455) — so a pressed rung is a fifth table
  across both kits, not a row in these four. Noted as a follow-up at most.
- **`simple` in `SLIDER_VARIANTS` too.** Rejected for now: a slider paints a
  track segment and a handle, and `getSliderVariantTokens` builds its own rung
  table per variant. Its own rung, its own change.
- **Leaving `SURFACE_TO_BUTTON_VARIANTS.simple` at `link`.** Offered as the
  conservative option and declined by the requester, who wanted the card and
  its CTA to read as one family.

## Public API

```ts
// common/theme/Theme.ts — re-exported by both kits, unchanged in shape
export const BUTTON_VARIANTS = [
  "solid", "soft", "outline", "ghost", "simple", "link", "clear", "icon", "glass",
] as const;
export const TOGGLE_VARIANTS = ["solid", "soft", "outline", "ghost", "simple", "glass"] as const;
```

No new props. `variant="simple"` accepts everything `ghost` does: `color`,
`size`, `weight`, `active`, `accent`/`accentColor`, `iconOnly`, `glass`,
`loading`, `tooltip`. `active` and `accentColor` follow the existing rule —
the active token replaces the variant's fill, and `accentColor` re-tones it
(Button.tsx:167-176, Button.vue:200-213).

`aria-expanded` keeps working for free: `getButtonOpenClasses` (Theme.ts:3271)
rewrites the variant's own hover token, so a `simple` trigger of an open `Menu`
holds its hover rung with no new code. (`Toggle`'s React `held` test is the
contract; the Vue `Button` has no open-class path at all today — out of scope,
recorded so nobody mistakes the silence for parity.)

## Non-goals

`SLIDER_VARIANTS`, `EDITOR_BUTTON_FOR_SURFACE` (SmartGridLayout.tsx:324),
`getButtonLinkClasses` (Button.tsx:355), and the tokens of the eight existing
variants: untouched. Byte-identical class lists for everything that is not
`simple` is the acceptance condition.

## Verification

- `react/src/theme/contrast.test.ts` — its own variant list (line 223, which
  excludes `glass` because glass is translucent and dynamic) gains `"simple"`,
  so all four states × 21 tones × both schemes are gated, not just eyeballed.
- `react/src/components/Button.test.tsx` — the two exhaustive records
  (`signatures` :389, `held` :458) are compile-forced to state `simple`'s
  signature and its held paint across all 21 tones.
- `react/src/components/Button.test.tsx:415` and
  `vue/src/components/Button.test.ts:392` list the variants that must have *no*
  rest fill (`ghost`, `clear`, `link`). `simple` stays out of both — it is the
  variant that exists to have one, and the assertions fail if it joins.
- `vue/src/components/Button.test.ts` — `signatures` (:368) is a
  `Record<string, …>`, so it fails at runtime rather than at the compiler when
  `it.each(BUTTON_VARIANTS)` (:378) reaches `simple`; it needs the same entry
  the React kit states, so both kits assert the same rung.
- `react/src/theme/themeSafelist.test.ts` reads the *built* stylesheet and
  walks `getButtonOpenClasses` over every variant, so any shape
  `scripts/generate-safelist.mjs` has not declared fails the build rather than
  silently falling back to `currentColor`.
- Docs: `BUTTON_PROPS`' `variant` row (ButtonPage.tsx:36) names `simple` and
  says what each rung paints; `examples/Variants.tsx` puts one next to `ghost`
  so the difference is visible side by side. The playground needs no change —
  its options are derived from `BUTTON_VARIANTS`/`TOGGLE_VARIANTS`
  (options.ts:105, :129), which is the rule that keeps a new rung selectable.
