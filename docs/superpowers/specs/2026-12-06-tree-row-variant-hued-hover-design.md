# Tree row variant + hued hover — design

Date: 2026-12-06
Components: `react/src/components/Tree.tsx`, `react/src/components/FileTree.tsx`,
`common/theme/Theme.ts`, `scripts/generate-safelist.mjs`

## Problem

Three gaps reported against the playground, which turn out to live in two
different places:

1. **`tone` looks dead in the FileTree playground.** `tone` is a real prop and
   a real knob, but it paints only the *selected* row, and FileTree ships
   `selectionMode: "none"` — with no way to start a row selected (the Tree
   playground has the `startSelected` knob; the FileTree playground never got
   one), moving the tint knob cannot show an effect. This is a **playground**
   gap.
2. **There is no `variant`.** Zero occurrences in `Tree.tsx` / `FileTree.tsx`.
   The chosen row can only ever wear the pale tone wash
   (`bg-{c}-50/80 text-{c}-800`); the bold solid active-row look (VS Code
   Explorer–style) has no way to be asked for. This is a **component** gap.
3. **Hover is hard-coded neutral.** The unselected row hover is a fixed
   `hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50` and the selected
   fill replaces the hover class entirely. The tone never reaches hover, so a
   tinted panel stays grey until something is chosen. This is a **component**
   gap.

## Decisions (confirmed)

- `variant` controls the **fill style of the row states** — not row shape:
  `soft` (today's wash, the default) | `solid` (full tone fill, the kit's
  documented glyph-fill ink recipe).
- Hover for **unselected** rows follows tone **and** variant: a pale hue wash
  under `soft`, a half-filled tone preview under `solid`. Disabled rows
  unchanged. Selected rows keep today's behavior (the fill replaces hover
  classes).

## API

On `Tree`, forwarded by `FileTree`:

```ts
export type TreeRowVariant = "soft" | "solid";

/**
 * soft = today's pale tone wash (unchanged); solid = full tone fill with the
 * kit's glyph-fill ink, the active-row look. @default "soft"
 */
variant?: TreeRowVariant;
```

`TreeRowVariant` is exported from the kit barrel (`components/index.ts`),
alongside `TreeTag` et al.

## Tokens — `common/theme/Theme.ts`

Kit grammar for per-tone classes: a table **generated from `TRUE_COLORS`**
(the `getSelectedRowTokens` pattern, ~line 2251) whose template-literal
shapes are each declared in `scripts/generate-safelist.mjs`, walked by
`react/src/theme/themeSafelist.test.ts`. A hand-written literal table of 21
tones is the bug the theme file's own comment records (the Picker table that
spelled `red` as rose and shipped nothing).

```ts
export interface TreeRowTokens {
  /** Classes for the chosen row (replaces hover). */
  selected: string;
  /** Classes for an unselected row at hover. */
  hover: string;
}

export const getTreeRowTokens = (
  tone: TrueColor,
  variant: TreeRowVariant,
): TreeRowTokens => …
```

`TreeRowVariant` ("soft" | "solid") is declared next to the getter in the
shared theme (the components re-export it; Vue has no Tree, so no parity work).

The ladder, per hue `c` in `TRUE_COLORS` (all 21, `neutral` included):

| state | soft (default) | solid |
| --- | --- | --- |
| selected | `bg-{c}-50/80 text-{c}-800 dark:bg-{c}-500/10 dark:text-{c}-300` — byte-identical to today's classes | `bg-{c}-700 text-white dark:bg-{c}-400 dark:text-{c}-950` — the kit glyph-fill recipe (saturated `-700`/`-400` disc, white ink light / `-950` ink dark), the pairing that keeps white-on-yellow legible where the dot step (500/400) is not |
| hover | `hover:bg-{c}-100/70 dark:hover:bg-{c}-500/15` — hue analog of today's `neutral-100/70`; with `tone="neutral"` it degrades to the existing neutral hover | `hover:bg-{c}-500/25 dark:hover:bg-{c}-400/25` — a half-filled preview; copy stays default, it previews, it does not commit |

Notes:

- Soft selected classes move verbatim from the inline template in `Tree.tsx`
  into the table; the soft path must be pixel-identical to today.
- `neutral` gets a one-off override, the way `selectedRowTokens.neutral`
  does: its soft hover is pinned to **today's exact pair**,
  `hover:bg-neutral-100/70 dark:hover:bg-neutral-800/50` — the generator's
  `dark:hover:bg-neutral-500/15` would not match what neutral rows ship
  today, and neutral must be the no-op path. (Light-mode selections
  `bg-neutral-50/80 …` come off the generator untouched.)
- Focus ring, disabled (`opacity-50`, no pointer), chevron, checkbox and
  trailing pills are untouched by the variant.

### Safelist

Shapes the walk may find undeclared get added to
`scripts/generate-safelist.mjs`: the two hover families
(`hover:bg-{COLOR}-100/70`, `dark:hover:bg-{COLOR}-500/15`,
`hover:bg-{COLOR}-500/25`, `dark:hover:bg-{COLOR}-400/25`) plus the selected
families if absent (`bg-{COLOR}-50/80` and `dark:bg-{COLOR}-500/10` already
ship; check `-700`, `-400` solid, `text-white`, `dark:text-{COLOR}-950`).
`themeSafelist.test.ts` imports `getTreeRowTokens` and walks it for all
tones × both variants, so an undeclared shape fails the suite instead of
silently falling back.

## Components

- `Tree.tsx`: `variant` prop, default `"soft"`; the row's className swaps the
  two inline tone templates for `getTreeRowTokens(tone, variant)`:
  `selectedByMode ? tokens.selected : tokens.hover`. Everything else —
  `my-0.5`, size tokens, ring, disabled — stands.
- `FileTree.tsx`: `variant` in `FileTreeProps` (same doc, same default),
  forwarded to the inner `Tree` alongside `tone`/`size`. The header, the
  address bar and the chips keep their existing neutral control chrome
  (`CONTROL_REST`) — the variant is about rows, not the toolbar.

## Playground + docs (parity rule: every control prints, every print is documented)

Both playgrounds get a `variant` choice control in the **rows** group, after
"Row size", before "Tint of a chosen row":

- `kind: "choice"`, `id: "variant"`, `prop: "variant"`, `default: "soft"`,
  options `soft` ("Pale wash") / `solid` ("Solid fill").
- Added to `PLAIN` and `printedAttributes` in both playgrounds (a plain prop;
  suppressed at the doc default, prints `variant="solid"` when moved).
- `TREE_PROPS` and `FILE_TREE_PROPS` each gain the `variant` row (the props
  table ↔ declared-interface tests keep both honest).

FileTree playground additionally gains the **`startSelected` knob**, ported
from the Tree playground (`treePlayground.ts` ~line 95):

- `kind: "choice"`, `id: "startSelected"`, `prop: null`, `default: "none"`,
  group "rows" (after `selectionMode`), options `none` / `one` ("One file") /
  `branch` ("Every file under one branch").
- `when: selectionMode is single|multiple and the dataset has rows` — exactly
  Tree's `canChoose && hasRows` gate: ids chosen while nothing can be chosen
  print nothing and select nothing.
- `emit` prints `defaultSelectedIds={["…"]}` from a new fixture helper
  `seedSelectedIds(datasetName, how)` (`one` → one file id, `branch` → the
  file ids under one folder).
- The preview passes `defaultSelectedIds` through explicitly (like `topId`),
  and `startSelected` joins the stage `key` — pre-chosen rows are an opening
  state, so it remounts the browser like a new file system does.
- `defaultSelectedIds` is already in `FILE_TREE_PROPS` (it is on
  `FileTreeProps`), so the table test needs no new row.

Together with the existing `selectionMode` and `tone` knobs this makes the
tint finally visible: choose a mode, choose what starts chosen, move the tint,
switch the fill — every combination now shows on screen.

## Testing

- `Tree.test.tsx`, new describe "Tree — row variant": soft selected rows carry
  the current classes unchanged (soft must be a byte-for-byte no-op); solid
  selected rows carry `bg-blue-700 text-white` + the dark pair; unselected
  hover classes are hued per variant; `tone="neutral"` soft hover equals
  today's neutral hover string.
- `FileTree.test.tsx`: `variant="solid"` reaches the rows through FileTree's
  decoration pass.
- `themeSafelist.test.ts`: walk `getTreeRowTokens` for all tones/variants.
- Docs suites: `variant` suppressed at default and printed when moved in both
  playgrounds; `startSelected` prints `defaultSelectedIds` only when the gate
  passes; labels stay citation-free (`hasCitation`).
- Built CSS: after the demo build, grep for the new shapes
  (`.hover\:bg-blue-100\/70`, `.hover\:bg-blue-500\/25`, `.bg-blue-700` …) —
  every shape the getter can emit exists in the stylesheet.

## Out of scope

- No `hoverTone` prop (tone drives hover; a third tone knob invites a matrix
  nobody sets).
- No row-shape variant (flush vs capsule) — the chosen meaning is fill style.
- Trailing pills keep their own tone treatment in both variants.
- Vue: no `Tree`/`FileTree` exists there; nothing to mirror.
