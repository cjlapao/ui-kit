# StatCard — a `format` for the condensed mobile treatment

Date: 2026-12-15 · Component: `react/src/components/StatCard.tsx`

Reference: the Aeon mobile mockup — a header strip reading
`📈 0 Active | 🚩 0 Finished | ✋ 2 Needs you`, each item one inline row of
icon + figure + title, the urgent item wearing an amber fill.

## Summary

The card today is a stacked composition: a title row, a large figure, a
subtitle, a trend pill, progress, a meta strip, a footer — all inside a Panel.
On a phone that hierarchy collapses to a single line: *icon, number, word*.
Everything else is the option list a thumb has no room for.

This adds **`format?: StatCardFormat`**, `"desktop" | "mobile"`, `@default
"desktop"`. Desktop renders exactly what renders today — zero diff for every
existing consumer. Mobile keeps the same `Panel` surface, the same paging data
resolution and the same drilldown plumbing, and swaps the stacked content tree
for one inline row: `icon → value → label`.

## Decisions (from brainstorming)

1. **Branch inside `StatCard`, not a sibling component.** The Panel config,
   the per-page override chain (`activePage?.x ?? prop`) and the drilldown
   popover are already wired; a second component would duplicate all three and
   drift. Consumers keep one import.
2. **The mobile card keeps its Panel surface.** Each card is its own rounded
   surface; the app groups them in a row and draws the dividers. This keeps
   `tone`/`active`/`gradient`/hover behaviour meaningful on the card itself.
3. **In mobile format the card's `tone` fills the whole item** — the soft
   fill (`bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800`
   family, read through `getPillColorClasses(tone, "soft")`) across the
   compact row, the way the mockup's amber item does. Not just the icon.
4. **Loading and error get condensed mobile renderings**: a one-line skeleton
   (dot + short bar + bar) and an inline message with the same xs retry link.
   The `spinner`/`progress` loader types keep covering the card via Panel,
   unchanged.
5. **React only.** Vue's `StatTile` family is untouched.

## Public API

```ts
// react/src/components/StatCard.tsx
export const STAT_CARD_FORMATS = ["desktop", "mobile"] as const;
export type StatCardFormat = (typeof STAT_CARD_FORMATS)[number];

interface StatCardProps {
  /** Condensed single-row treatment for phone widths. @default "desktop" */
  format?: StatCardFormat;
}
```

`StatCardFormat` and `STAT_CARD_FORMATS` join the barrel exports next to the
other `STAT_CARD_*` unions.

## The mobile row

One flex row inside the same Panel: `icon → value → label`, `items-center`,
`gap-2`, `min-w-0`, truncating title. Icon renders only when `icon` is set —
bare, tone-tinted glyph (or the toned chip when `iconBackground`);
`iconPlacement` has no meaning in a single row and is ignored.

Type scales come from a dedicated `MOBILE_SIZE_TOKENS` table indexed by the
card's `size` (`valueSize` / `labelSize` still overrule their half):

| size | value          | label     | icon |
| ---- | -------------- | --------- | ---- |
| `xs` | `text-sm`      | `text-xs` | xs   |
| `sm` | `text-base`    | `text-xs` | sm   |
| `md` | `text-base`    | `text-sm` | md   |
| `lg` | `text-lg`      | `text-sm` | md   |
| `xl` | `text-xl`      | `text-sm` | lg   |

The value keeps `font-semibold tracking-tight` and the desktop value-colour
logic (`valueTone` / gradient-white); the label keeps the muted title colours.

### Hidden in mobile format

subtitle · trend pill and its caption · meta strip · footer · progress (both
drawings) · pager controls · `actions` · `body` · `children` · `decoration`
(forced `"none"`) · `square` (ignored — a row is not a square).

`pages` stays a *data* mechanism: each page's `label` / `value` / `icon`
overrides still resolve through the same chain; only the arrow controls
disappear. `valueTone`, `labelTone`, `iconTone`, `iconBackground` still speak.

### Kept whole

Every Panel surface prop (`variant`, `tone`, `corner`, `padding`,
`raisedSurface`), `gradient` (its wash outranks the tone fill and whites the
copy, exactly as on desktop), `active` / `activeTone`, `pulse` / `pulseTone`,
the hover props, `onClick`, and `drilldown` — the compact row is the trigger,
same aria, same popover.

### Tone fill

`format="mobile"` + a real `tone` + no `gradient` → the card forwards
`backgroundColor={tone}` and `borderColor={tone}` to its Panel. Those are
Panel's own fill-swap doors: on `elevated` they replace the variant's white
fill with the theme's tonal wash (`bg-{c}-200/60 dark:bg-{c}-500/15` family
from `getPanelToneStyles`) while keeping the shadow and ring, so the whole
padding box is filled the way the mockup's amber item is.

Passed through `className` instead, the `bg-*` would sit *beside* the
variant's `bg-white` and emission order would pick the winner (the same
hazard `Panel`'s `SkeletonBar` documents) — hence the dedicated props. No
hand-rolled class literals: the fill comes from the theme bag, so custom
themes and the safelist test cover it for free. `active` rims on top of the
fill the way it rims any surface; `gradient` paints its own background and
wins, as it already outranks the selection wash.

### Loading and error

- `loading` + `loaderType="skeleton"` (the default): an `aria-hidden` row —
  pulsing dot (icon-sized) + short value bar + shorter label bar. `spinner` /
  `progress` types keep going through Panel's overlay, unchanged.
- `error`: the row's content is replaced inline — optional icon + the message
  (`error.message` or the card's own fallback line) + the xs link-style retry
  when `onRetry`, with the same `stopPropagation`.

## Testing & docs

`react/src/components/StatCard.test.tsx`:

- mobile renders icon, value and label in one row and omits subtitle, trend,
  meta, footer, progress, pager;
- desktop default is byte-for-byte the old render (the existing suite covers
  it; one guard test that `format` alone changes nothing);
- `tone` produces the soft-fill classes on the card element, `gradient` wins;
- condensed skeleton on `loading`; compact error message + retry on `error`;
- paging still swaps value/label per page with no pager rendered;
- `onClick` / `drilldown` still produce the button role and the popover.

Playground: a `Format` choice in the *surface* group printing
`format="mobile"`; the hint explains what the format drops. New
`examples/Mobile.tsx` — the mockup's three-stat bar (`Active` / `Finished` /
amber `Needs you`) — wired into `StatCardPage` with its snippet covered by
`statCardSnippet.test.ts`.
