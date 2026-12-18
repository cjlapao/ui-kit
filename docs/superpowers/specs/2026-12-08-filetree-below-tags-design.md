# Tree/FileTree: tags on a second row, scrolling horizontally — design

Date: 2026-12-08
Components: `react/src/components/Tree.tsx`, `react/src/components/FileTree.tsx`,
the FileTree and Tree kit-docs pages

## Problem

A workspace-docs browser 420 px wide renders its rows as `B…`, `P…`,
`QA Hello N…`, `Something…`. The names are being eaten by their own state.

That is not a bug — it is the contract the trailing-tags spec wrote: the pills
carry `shrink-0`, the label carries `truncate`, and "when the row runs out of
room it is the name that loses letters, never the state it reports." The
contract is right about a git panel, where a row carries `modified +1 −1`
beside a filename that mostly fits. It is wrong for a document list where
every row carries a status *and* an owner — two pills, ~180 px of chrome
before the name has been offered a single character. A file browser whose rows
cannot be read has failed at its one job.

What such a page wants is what every two-line list does: **the name gets the
whole first line and the state gets its own line under it.**

Two secondary facts shape the answer:

1. The tag set per row is a *set*, not a paragraph — `pending`,
   `agent:brainstormer`, `ready`, `user:3002`. It does not want to wrap into a
   two-line block of pills, and it must not truncate into `agent:brain…`. It
   wants one line that scrolls.
2. The pills are already coloured by `TreeTag.tone`. Whatever the layout, the
   tone map, the `title` and the decoration contract stay as they are.

## Decisions (confirmed)

- **One tag array, one layout switch.** `TreeItem.trailing` remains the only
  tag field; a new `tagPlacement` says where those pills wear. A second field
  (`tags`) would let the same row be inline in one place and stacked in
  another and leave a reader to guess which wins.
- **The leading controls sit on the name line**, and the strip starts at the
  label's left edge. The disclosure triangle and the file glyph belong to the
  item, not to its tags.
- **The strip scrolls horizontally and never wraps**: native scrollbar hidden,
  and a fade on the edge that actually has content behind it.
- **A row with no tags is untouched** in either placement, and `"trailing"` is
  the default, so every existing consumer and every existing docs example
  paints exactly as it does today.

## API

On `Tree`, forwarded by `FileTree`:

```ts
export const TREE_TAG_PLACEMENTS = ["trailing", "below"] as const;
export type TreeTagPlacement = (typeof TREE_TAG_PLACEMENTS)[number];

/**
 * Where `TreeItem.trailing` wears. "trailing" is today: a pill group
 * right-aligned after the label on the row's one line. "below" gives the
 * label the whole first line and puts the pills on a second line under it,
 * in a strip that scrolls horizontally rather than wrapping or truncating.
 * A row with no tags renders identically either way.
 * @default "trailing"
 */
tagPlacement?: TreeTagPlacement;
```

- Exported from the kit barrel next to `TreeTag` and `TreeSelectionMode`.
- `FileTree` puts the same prop on `FileTreeProps` (same doc, same default)
  and hands it to the inner `Tree` beside `tone`/`size`/`variant`. Its `rows`
  memo already spreads the node, so the tags ride the icon-decoration pass
  untouched.
- Placement is a *tree-level* decision on purpose: a panel whose rows disagree
  about where their state lives does not read as one list.

## Geometry

`md`, `tagPlacement="below"`, a tagged row:

```
▾ 📄  qa/hello-note.md                    ← chevron/checkbox/icon/spacer carry h-5
     ▸ pending  agent:brainstormer        ← strip: mt-1, starts under the label
```

`TreeSizeTokens` gains three fields; `renderNode` consults them only on a
stacked row:

| token | `sm` | `md` |
| --- | --- | --- |
| `rowStacked` — replaces `row`'s `h-8`/`h-9` | `py-1 gap-1.5 pr-2 text-xs` | `py-1.5 gap-2 pr-2.5 text-sm` |
| `firstLine` — on the chevron button, the checkbox, the file icon and the leaf spacer | `h-4` | `h-5` |
| `tagRow` — the name → strip gap | `mt-0.5` | `mt-1` |

- A stacked row takes its height from the two lines plus `py-*`: ≈42 px at
  `sm`, ≈54 px at `md`, against 32/36 px for a single line. `my-0.5`,
  `rounded-md`, the tone wash and the focus ring all cover both lines: one
  row, one selection surface.
- `items-center` is dropped for `items-start` on a stacked row, and each
  leading control takes `firstLine` — the height of the name's own line box
  (16 px at `text-xs`, 20 px at `text-sm`). That pairing is what keeps the
  triangle and the glyph centred **on the name** instead of drifting to the
  seam between the two lines.
- The chevron's box goes 20×24 / 24×24 → 16×24 / 20×24: heights only, the
  width and the hit area's reach are untouched, and under `rowClickToggles`
  the row itself still opens the fold.
- Indentation is inherited, not computed: the strip lives inside the label
  column, so at depth 3 it starts under the name at depth 3.
- Untagged rows keep the exact `row` string and `items-center` they use today
  — the pitch of a list that has nothing to report must not move.

## The strip

```
<span data-slot="tree-tag-strip"
      className="flex min-w-0 items-center gap-1 overflow-x-auto
                 [scrollbar-width:none] [-ms-overflow-style:none]
                 [&::-webkit-scrollbar]:hidden">
  …pills, unchanged: shrink-0 whitespace-nowrap + sizeTokens.tag + TAG_TONES…
</span>
```

- **Never wraps.** The strip is a `flex` row with no `flex-wrap` and the pills
  keep `shrink-0 whitespace-nowrap`, so overflow is horizontal scroll, not a
  second pill line and not a clipped label.
- **The bar is hidden with the kit's own string** — the exact trio
  `ScrollArea`'s viewport uses — so no row grows a browser bar in either
  theme, and nothing re-derives the recipe.
- **The cue is a mask on the edge that has content behind it**: a
  `linear-gradient` `mask-image` (the `ScrollArea` fade pattern at 12 px, not
  its 24 px panel scale) applied right while `scrollLeft` is short of the end
  and left once the reader has scrolled in. A row whose pills all fit gets no
  mask at all: a strip that cannot scroll is not dressed up as if it could.
- Measurement is `scrollLeft` / `scrollWidth` / `clientWidth`, recomputed on
  `scroll`, on mount, and on a `ResizeObserver` (the drawer resizes, and
  `test-setup.ts` already stubs the observer globally — jsdom reports 0 for
  all three metrics, which lands on "fits, no mask", which is what the tests
  assert).
- Because that needs state, the strip is its own module-level component —
  `TagStrip` inside `Tree.tsx`, unexported. `renderNode` is a plain recursive
  function called in a loop: it cannot hold hooks.
- **Pointer and wheel only.** No tab stop: the tree's roving tabindex owns the
  keyboard, and a focusable strip inside every row would turn arrow navigation
  into a maze. No wheel hijack either — translating a vertical wheel to the
  strip's axis would steal the tree's own vertical scroll whenever the pointer
  rests on a pill.
- Decoration contract unchanged: the row's `aria-label` stays the bare label,
  the filter reads labels alone, tags never affect selection or activation.

## Components

- **`Tree.tsx`** — `TREE_TAG_PLACEMENTS` / `TreeTagPlacement`, the `tagPlacement`
  prop, three token fields, the `TagStrip` component, and in `renderNode` a
  branch on `const stacked = tagPlacement === "below" && !!node.trailing?.length`:
  the label `truncate` span and the strip become children of a
  `min-w-0 flex-1 flex-col` column, and the row swaps `row` → `rowStacked`,
  `items-center` → `items-start`, leading-control heights → `firstLine`. With
  `stacked` false the emitted markup is today's markup, character for
  character.
- **`FileTree.tsx`** — one prop in the interface, one forward to `Tree`. The
  header, the address bar and the chips are untouched.

## Playground + docs

Parity rule, as the Tree page already obeys it: every control prints, every
print is documented.

- **FileTree playground**: `kind: "choice"`, `id: "tagPlacement"`,
  `prop: "tagPlacement"`, `default: "trailing"`, group **The rows**, after
  `variant`; options `trailing` ("Beside the name") / `below` ("Under the
  name"). Joins `PLAIN` and `printedAttributes`, so it is suppressed at the
  doc default and prints `tagPlacement="below"` when moved. It only means
  anything when pills exist, so the control carries
  `when: gitTags is on` — a placement knob over rows with no tags prints an
  attribute that changes nothing.
- **Tree playground**: no new control. That playground has no tags control —
  nothing it hands the rows ever carries `trailing` — so a placement knob
  there could only print an attribute that changes nothing on screen. Its
  field test only inspects controls that exist, so the prop goes uncontrolled
  there without failing anything; the FileTree page is where the two
  placements are actually comparable.
- **Props tables**: `tagPlacement` rows in `TREE_PROPS` and `FILE_TREE_PROPS`
  — the props-table ↔ declared-interface test fails the FileTree page
  otherwise. And the `trailing` row of the `TreeItem` table, which today
  promises "drawn right-aligned after the label", gains the sentence that
  says where that is decided: `tagPlacement` is what moves those same pills
  under the name. The FileTree page's `trailing` prose gets the same
  sentence.
- **New example** `examples/BelowTags.tsx` on the FileTree page: a
  four-document workspace folder — `ready` (green) + `user:3002` (blue),
  `pending` (amber) + `agent:brainstormer` (neutral), and one row with five
  tags so the strip is visibly scrollable — the screenshot's own vocabulary,
  next to the existing `GitStatus.tsx` example, which keeps showing what
  `"trailing"` does.
- Prose on both pages: the second line is why the name stops truncating, and
  the strip scrolls because the tag set is a set.

## Testing

- `Tree.test.tsx`, describe `Tree — tag placement`:
  - `"below"` renders `[data-slot="tree-tag-strip"]` holding the pills in
    order, carrying `overflow-x-auto` and the three bar-hiding utilities, and
    each pill keeps its tone class and `title`.
  - The strip is a sibling of the truncate span inside the label column, and
    the leading controls carry `firstLine` (`h-5` at `md`).
  - A row with no `trailing` still carries `h-9` at `md` — the untagged pitch
    does not move.
  - Default placement is unchanged: today's trailing group keeps `ml-auto`
    (the existing "trailing tags" suite must pass untouched).
  - No mask is applied when the strip does not overflow; stubbing the metrics
    to report overflow applies the right-edge gradient and nothing on the
    left, and a scrolled-in strip swaps to the left edge.
  - Filtering is unaffected by tags in either placement.
- `FileTree.test.tsx`: `tagPlacement="below"` reaches the rows through the
  icon-decoration memo — the strip is present on a file row and the row's
  `aria-label` is still the bare label.
- Docs suites: `tagPlacement` suppressed at the default and printed when
  moved; `TREE_PROPS` / `FILE_TREE_PROPS` match the interfaces; the new
  example's tags are the data, so the snippet prints them and no attribute.

## Out of scope

- No wrapping mode, no per-row opt-in, no `renderTag` escape hatch — the
  structured `TreeTag` stays the whole vocabulary.
- No keyboard stop on the strip, no wheel-to-horizontal translation.
- No `TreeRow` extraction out of `Tree.tsx`. It is worth doing someday; it is
  not the vehicle for a layout flag, and dragging the click-pairing, roving
  focus and checkbox derivation through a props boundary is regression risk
  bought for nobody.
- No Vue work: `vue/src/components/TreeView` is the diagram tree, unrelated
  to this row, and no Vue `Tree`/`FileTree` exists.
