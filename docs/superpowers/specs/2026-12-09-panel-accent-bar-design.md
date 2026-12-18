# Panel `accentBar` — a true-colour bar on the left edge

Date: 2026-12-09 · Status: approved for implementation

## Problem

`Panel` speaks edge in two places only: `borderColor` rims the whole card, and `tone` tints the
whole surface. A caller who wants the classic "this card belongs to hue X" left edge — the
`border-l-4` card idiom — has no prop for it. `ActionPanel` already renders exactly this element
for its own chrome (`ActionPanel.tsx:267-279`), and its accent weight deliberately follows the
real radius (`ACCENT_GEOMETRY`, `ActionPanel.tsx:101-144`), because heavier corners clip the
strip and a fixed 4px beside a `rounded-xl` card disappears. That geometry knowledge is local to
`ActionPanel` today; the same language on `Panel` should not fork it.

## Rules

1. **API.** One addition to `PanelProps`, inert when absent (the component renders exactly as
   it does today):

   | Prop | Type | Default | Contract |
   | --- | --- | --- | --- |
   | `accentBar` | `TrueColor` | — (no bar) | Paints a full-height accent bar at the leading (left) edge. Presence is the switch; the value is one of the 21 true colours. Independent of `tone`. |

   `<Panel accentBar="emerald">…</Panel>`. Presence-means-on matches the neighbouring
   `borderColor` / `backgroundColor` props; the value is a bare `TrueColor` because
   "the panel's own tone" is *not* a state this bar has — a caller who wants that writes
   `accentBar={tone}`. No `undefined`-means-follow ambiguity.

2. **The element.** One `<span>` inside the root `<section>`, rendered first among the
   decorative layers:

   ```tsx
   {accentBar && (
     <span
       aria-hidden="true"
       data-accent-bar=""
       className={classNames(
         "pointer-events-none absolute inset-y-0 left-0 z-10 rounded-l-[inherit]",
         getSurfaceEdgeAccentWidth(corner),
         TRUE_COLOR_DOT_CLASSES[accentBar],
       )}
     />
   )}
   ```
   (`accentBar` is used directly — unlike `tone`, which resolves the deprecated `color` alias,
   there is nothing to resolve here.)

   `TRUE_COLOR_DOT_CLASSES[c]` (`bg-{c}-500 dark:bg-{c}-400`, `Theme.ts:76-98`) is the kit's
   canonical tone fill — the same paint `ActionPanel`'s accent and every dot/swatch wear. The
   root's `overflow-hidden` clips the bar to the corner radius, exactly as for `ActionPanel`.
   `z-10` keeps it above the nested wash, decoration gradients/shapes and the neutral hover
   veil. `pointer-events-none` keeps it transparent to clicks, so a clickable panel still
   activates through the bar's area.

3. **Overlay, not inset.** The bar costs no layout: it paints over the section's padding box.
   Every `PanelPadding` step except `none` leaves ≥ 8px of inset beside it, so header and body
   never collide with it. At `padding="none"` content may touch the bar — documented caveat;
   callers who force no padding pass their own inset, which is what `ActionPanel` does
   internally precisely because it forces `padding="none"` itself.

4. **Static.** No hover reveal, no animation. `ActionPanel.animateAccent` already owns the
   "edge appears on hover" expression; a second copy on `Panel` would be two ways to do the
   same gesture.

5. **Present everywhere.** The bar renders in every `variant` (glass and `subtle` included —
   the fill is opaque), under `loading` (chrome stays; the skeleton is body content), under
   `disabled` (caller-chosen decoration, not a state cue — same reasoning as `borderColor`),
   and for nested panels. It coexists with `borderColor`, `backgroundColor`, `active` and
   `pulse`; none of them silence it and it silences none of them.

6. **Shared geometry, no drift.** Extract the corner→width decision to `common/theme/Theme.ts`
   beside the other surface scales, following the `getSurfaceCornerClass` /
   `getSurfaceCornerRem` accessor idiom (`Theme.ts:1723-1727`):

   ```ts
   /**
    * The width of a leading-edge accent at each container corner. The accent is
    * a piece of the panel's edge, so its weight follows the real radius — the
    * two largest container radii need enough colour to remain visible after the
    * rounded clipping removes the top and bottom of the strip.
    */
   export const SURFACE_EDGE_ACCENT_WIDTH = {
     none: "w-0.5",
     rounded: "w-0.5",
     "rounded-sm": "w-[3px]",
     "rounded-md": "w-1",
     "rounded-lg": "w-1.5",
     "rounded-xl": "w-2",
   } as const satisfies Record<Exclude<SurfaceCorner, "auto">, string>;

   export const getSurfaceEdgeAccentWidth = (corner: SurfaceCorner): string =>
     SURFACE_EDGE_ACCENT_WIDTH[corner === "auto" ? DEFAULT_SURFACE_CORNER : corner];
   ```

   Literal classes, never interpolated, so the Tailwind scanner always sees them (the
   `TRUE_COLOR_DOT_CLASSES` rule). `ActionPanel`'s `ACCENT_GEOMETRY` keeps its `inset`,
   `reserve` and `peel` entries — those serve its reserving, content-shifting accent and its
   peel animation, which `Panel` neither has nor needs — but each `width` becomes
   `getSurfaceEdgeAccentWidth(corner)`. Today's `auto: w-1` entry equals the
   `DEFAULT_SURFACE_CORNER` (`rounded-md`) weight, so `auto` behaviour is unchanged on both
   sides. `ActionPanel`'s `ACCENT_GEOMETRY[corner] ?? ACCENT_GEOMETRY[DEFAULT_SURFACE_CORNER]`
   fallback stays for the `inset`/`reserve`/`peel` lookup.

## Wiring

| File | Change |
| --- | --- |
| `common/theme/Theme.ts` | `SURFACE_EDGE_ACCENT_WIDTH` + `getSurfaceEdgeAccentWidth` beside the corner accessors. |
| `react/src/components/Panel.tsx` | `accentBar?: TrueColor` prop (JSDoc, `@default undefined`); render branch; import `TRUE_COLOR_DOT_CLASSES` + the width accessor. |
| `react/src/components/ActionPanel.tsx` | `ACCENT_GEOMETRY` widths come from `getSurfaceEdgeAccentWidth`; drop the per-entry literal widths. |
| `react/src/components/Panel.test.tsx` | Bar tests (below). |
| `react/src/theme/themeSafelist.test.ts` | If needed for the new literal sites — the widths already ship for `ActionPanel`; confirm, don't assume. |
| `react/demo/.../panel/panelPlayground.ts` | `hueField("accentBar", "Accent bar", "No bar")` in the same group as `borderColor`/`backgroundColor`; snippet emits `accentBar=` only when set. |
| `react/demo/.../panel/PanelPlayground.tsx` | Pass `accentBar` through from playground state. |
| `react/demo/.../panel/PanelPage.tsx` | Prop-table entry beside the edge props; one line on the `padding="none"` caveat. |
| `react/demo/.../panel/examples/AccentBar.tsx` | New example: a couple of panels, a few hues, showing the bar independent of `tone`. |

**Untouched:** the Vue package (below), `PanelHero`, `PagedPanel`, `CollapsiblePanel` (they
inherit the prop through `PanelProps` for free, and no one asked for playground coverage
there), glass tokens, the nested-panel wash math, `ActionPanel`'s public API.

## Tests

`Panel.test.tsx`:

1. No `[data-accent-bar]` element by default, and none for any prop combination that omits
   `accentBar`.
2. `it.each(TRUE_COLORS)("paints the %s bar")` — element present, `aria-hidden`, carries
   `TRUE_COLOR_DOT_CLASSES[tone]` verbatim, carries `pointer-events-none`.
3. `it.each` over `SURFACE_CORNERS` — the width class is `getSurfaceEdgeAccentWidth(corner)`;
   `auto` and `rounded-md` report the same width.
4. Coexistence — with `borderColor` + `backgroundColor` + `active` set, the bar still renders
   with its own colour and neither edge prop leaks into its classes.
5. Click-through — a clickable panel with `accentBar` still fires `onClick` when the click
   lands on the bar's leftmost pixel column.
6. ActionPanel regression — `ActionPanel.test.tsx` (existing accent assertions) stays green;
   its per-corner widths are unchanged values now sourced from the shared accessor.

Playground: the snippet test (`panelSnippet.test.ts`) gains an `accentBar` case — absent when
unset, `accentBar="teal"` when set.

## Follow-up (deliberately not in this change)

- **Vue port** (declared out of scope for now): `vue/src/components/Panel.vue` mirrors the
  React render — one `aria-hidden` span in the root's decorative layer stack, `accentBar` prop
  on `PanelProps`, same shared accessor from `common/`. `SidePanel.vue`'s resize handle
  (`Panel.vue`-adjacent, `SidePanel.vue:166`) is a different thing (a drag grip, not chrome)
  and stays out of it.
- No right/top/bottom placements (leading-only until a caller asks), no hover-reveal, no
  gradient bar, no per-bar radius.
