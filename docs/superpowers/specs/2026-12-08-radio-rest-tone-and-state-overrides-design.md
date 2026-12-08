# Radio rest tone (glass/ghost) and overridable active/hover colours — design

Date: 2026-12-08
Components: `react/src/components/Radio.tsx`, `react/src/components/RadioGroup.tsx`, `common/theme/Theme.ts`

## Problem

The radio circle only shows its `tone` in the **selected** state: the checked
ring and dot (`getRadioControlTokens`, `Theme.ts:3586-3600`) and the guarded
hover rim. At rest every variant is achromatic — `glass` rests on
`bg-white/45 … dark:bg-white/10` and `ghost` on `bg-neutral-200
dark:bg-neutral-800/60` (the Checkbox-inherited `checkboxVariantTokens`).

That diverges from the kit's own glass *fields*: `fieldFillFor`
(`Theme.ts:803-823`) makes a glass Input "asked for rose stays sheer"
(`bg-{hue}-100/45 dark:bg-{hue}-500/10`), and the ghost fields paint their fill
with the hue (`Theme.ts:855-878`). A violet radio group on a violet glass form
looks grey until something is selected — the control hides the identity the
rest of the field family advertises.

Separately, the state steps are welded to the accent: there is no way to get a
tone-tinted resting circle that *checks* in a different colour, the way
`WorkflowTracker` (`stepHoverColor`/`stepActiveColor`, 2026-12-07 spec) and
`Panel.hoverColor` let a caller pin a state hue.

## API

Two new props on **both** `RadioProps` and `RadioGroupProps`, the group
supplying defaults through `RadioGroupContext` exactly as `size`, `variant` and
`tone` do — option prop wins over group default:

```ts
/**
 * Hue of the *checked* state: ring, dot and focus ring. Defaults to the
 * accent (`tone ?? color ?? group's tone`); set it to pin the state a
 * different colour than the rest surface.
 */
activeColor?: TrueColor;
/**
 * Hue of the hover rim. Defaults to the accent; the rim itself is guarded
 * `:not(:checked):not(:disabled)` (see getRadioControlTokens' predecessor).
 */
hoverColor?: TrueColor;
```

Resolution in `Radio`, matching the existing chain style:

```ts
const accent = tone ?? color ?? group?.tone ?? "blue";
const active = activeColor ?? group?.activeColor ?? accent;
const hover = hoverColor ?? group?.hoverColor ?? accent;
```

Why bare `TrueColor` and not the kit's other shape, `TrueColor | "auto"`:
there is no third hue behind these props to fall through to — `undefined`
*is* "follow the accent", and `Panel.hoverColor?: TrueColor` is the
closest API. An `"auto"` union would be ceremony around `undefined`.

## Theme changes (`common/theme/Theme.ts`)

1. **`getRadioRestTintTokens(variant: InputVariant, color: TrueColor): string`**
   — a *replacement* for `surface.fill`, only for the two variants the ask
   names:
   - `glass`: `bg-{c}-100/45 backdrop-blur-md backdrop-saturate-[1.2]
     shadow-sm dark:bg-{c}-500/10` — `fieldFillFor`'s glass string with the
     frost machinery (blur/saturate/shadow) kept, since the wash replaces
     only the `bg-*` pair of the current fill.
   - `ghost`: `bg-{c}-200 dark:bg-{c}-500/15` — solid step light (a small
     area needs the full step, the lesson already recorded on the ghost
     checkbox token), translucent wash dark, matching the fields.
   - every other variant, and `color === "neutral"` for these two: `""` —
     the variant fill stands, achromatic stays achromatic.

2. **Split the hover rim out of `RadioControlTokens`** into
   **`getRadioHoverTokens(color): string`** — the same guarded pair
   (`peer-[:not(:checked):not(:disabled):hover]:border-{c}-500`
   `dark:…-{c}-400`). It can now be a different hue than the checked state,
   so it can no longer ride in the "active" token object. `RadioControlTokens`
   shrinks back to `{ checked, dot, ring }` and `getRadioControlTokens` is
   called with `active`.

3. `getRadioGlassDotTokens(active)` — glass's opaque dot follows the active
   hue (it is the mark, not the surface).

## Component changes

- `Radio.tsx`: box `className` becomes
  `classNames(restTint || surface.fill, …)`; the non-error branch keeps
  `classNames(surface.border, hoverTokens)` where `hoverTokens =
  getRadioHoverTokens(hover)`. Everything else (sibling geometry, error
  border, disabled border-only rule, focus ring classes) is untouched —
  `tokens.ring` simply comes from the `active`-hued getter now.
- `RadioGroup.tsx`: two `TrueColor` props, destructured, added to the context
  value. `RadioGroupContextProps` carries them.

## State interplay (the rules that have bitten before)

- **The wash survives error and disabled.** Error replaces the *border* only
  (`hasError ? rose : …`, the box fill is already untouched by it — the same
  shape Checkbox ships) and disabled paints the border grey while the row's
  `opacity-60` says the word. The wash is identity, not state.
- **Checked never fights the wash**: the wash is a plain `bg-*` (specificity
  0,1,0) and every checked fill is a `peer-checked:` rule (≥0,2,0), so the
  checked paint wins *structurally*, not by emission order. No arbitrary
  variant needed here, unlike the hover rim (measured: `peer-hover` emits
  after `peer-checked` at equal specificity — see `getRadioControlTokens`).
- **Glass with `activeColor` ≠ `tone`**: the frost keeps the *rest* hue and
  the dot goes opaque in the active hue — "violet chip, emerald mark". This
  is deliberate identity/state separation, and the docs page says so.

## Docs kit (CONVENTIONS.md requires all of it)

- Playground: two `ColorSwatches` fields in the *shape* group, "Active
  colour" / "Hover colour", empty = follows tone; emitted after `tone` in the
  heavy-attribute order — after the tone slot, which itself emits either
  `tone=` or the legacy `color=` (the two are one slot in the emitted
  opening tag).
  Stage caption names the divergence when either is set.
- `RadioPage`: rows for both props with citations; the "Variants and the
  glass dot" topic gains a sentence on the rest wash; the playground hint
  gets one sentence on rest-vs-state hues.
- Tests: `Radio.test.tsx` (wash per tone on glass/ghost only; neutral hue
  washes nothing; `activeColor` moves the checked border, dot and focus-ring
  hue — the focus *offset* stays the achromatic pair; `hoverColor` moves the
  guarded rim; group default + option-wins; error keeps the wash), `radioPreview.test.tsx` (swatch controls paint),
  `radioSnippet.test.ts` (emit order + omission when unset).
- Safelist: shapes for `bg-{COLOR}-100/45`, `dark:bg-{COLOR}-500/10`,
  `bg-{COLOR}-200`, `dark:bg-{COLOR}-500/15` (skipping any the field
  recipes already emit); `themeSafelist.test.ts` walks the new getters.
- Citations re-anchored after the source grows; INVENTORY untouched (page
  already ✅).

## Rejected alternatives

- **Raw class props for checked/hover** — bypasses the TrueColor/safelist
  discipline every kit colour obeys; rejected.
- **`TrueColor | "auto"` unions** — no fall-through hue exists behind these
  two props; `undefined` already means follow-the-accent.
- **Wash on all six variants** — the ask scopes it to the two translucent/
  quiet surfaces; opaque `flat`/`elevated` rest tint would compete with the
  checked fill, which is the whole point of the opaque rest being white.
- **`checkedShade`/`hoverShade`** — moving the `-700`/`-400` steps freely
  re-breaks the WCAG 3:1 arithmetic those steps were chosen for.
