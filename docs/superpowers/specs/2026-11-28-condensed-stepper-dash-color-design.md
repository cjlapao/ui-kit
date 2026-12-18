# CondensedStepper — tone-following dash colour + raisedSurface

**Date:** 2026-11-28
**Component:** `react/src/components/CondensedStepper.tsx` (`Dash`)

## Problem

The dashed connectors between the flanks and the anchor hard-code
`border-neutral-300 dark:border-neutral-700`. The rest of the strip dresses from
`tone` (anchor border/digits, discs' diffusion, surface variants), so on a tinted
strip the dashes are the one element that ignores the dress — and on a surface
matching the tint they can sink into the wash with no way to lift them.

## Design

Two new props on `CondensedStepperProps`:

1. **`dashColor?: TrueColor | "auto"` — default `"auto"`.**
   `auto` follows the component `tone`'s hue, but a rule is not a disc: the
   quiet dots sit at `500`/`400` (`TRUE_COLOR_DOT_CLASSES`), so the dash steps
   off in both directions — `border-{c}-300` in light (deeper than the wash),
   `dark:border-{c}-700` in dark (brighter than the ground). That is exactly
   the rung the neutral dash always wore; now it wears the tone's hue too.
   Passing any `TrueColor` overrides the hue; the same visibility rung applies
   to the override.

2. **`raisedSurface?: boolean` — default `false`.**
   The dash-only sibling of Panel's `raisedSurface`: when the strip sits on a
   surface matching its tint, step one rung further along the lightness ladder
   toward contrast — `border-{c}-400` in light, `dark:border-{c}-600` in dark.
   Applies whether the hue is auto or overridden. Pill, discs and surfaces are
   untouched — it floors contrast, never lowers it, and only for the rule.

## Implementation

- Two `Record<TrueColor, string>` literals next to `DISC_DIFFUSION` in the
  component: `DASH_TONE_CLASSES` (`300`/`700`) and `DASH_TONE_CLASSES_RAISED`
  (`400`/`600`). Complete per-tone literals, so Tailwind's scanner sees them
  directly (no safelist entry needed) and the record can never drift from
  `TrueColor` — the `DISC_DIFFUSION` pattern.
- `Dash` takes a `line: string` prop (the border-colour classes) instead of
  the hard-coded neutral pair; the parent computes
  `dashHue = dashColor === "auto" ? tone : dashColor` and picks the rung.

## Tests & docs

- `CondensedStepper.test.tsx`: auto follows tone at the 300/700 rung; tone
  change re-hues; `dashColor` overrides the hue (rung unchanged);
  `raisedSurface` steps to 400/600 on both auto and overridden hues and does
  not touch the pill's dress.
- Playground: Dash swatch palette with an `Auto` reset, `Raised surface`
  toggle in the Colours group.
- `CondensedStepperPage` props table: new `dashColor / raisedSurface` row.
