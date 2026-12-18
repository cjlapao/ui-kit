# ActivityFeed — the item's own accent bar, beside the status dot

Date: 2026-12-07 · Status: approved for implementation
Parent: [`2026-12-09-panel-accent-bar-design.md`](./2026-12-09-panel-accent-bar-design.md) — the `Panel` prop this hands through

## Goal

Let a feed row wear a true-colour bar across its left edge, the same piece of edge a `Panel`
wears with `accentBar`, **in addition to** the status dot the row already draws. Opt-in per
item; a feed that names nothing renders exactly as it does today.

```tsx
<ActivityFeed
  items={[
    { id: "1", title: "Deployment failed", timestamp: "2m ago", tone: "rose", accentBar: "rose" },
    { id: "2", title: "Backup finished", timestamp: "1h ago", tone: "emerald" },
  ]}
/>
```

## Problem

The feed speaks status in exactly one place: the dot at
[`ActivityFeed.tsx:456-462`](../../react/src/components/ActivityFeed.tsx),
`size-2 rounded-full` filled by `getTrueColorDotClass(item.tone ?? dotFloor)`. A caller who wants
the row's *edge* to carry the hue — the idiom that reads at a glance down a long list, where a
2px dot does not — has nothing to set.

The row is already a `Panel`
([`ActivityFeed.tsx:646`](../../react/src/components/ActivityFeed.tsx)), and `Panel` already grew
the exact element in `accentBar`
([`Panel.tsx:1379-1386`](../../react/src/components/Panel.tsx)). So this is a prop hand-off, not
new chrome: the feed currently hands the row Panel `active`, `activeTone`, `hoverColor`, `pulse`,
`pulseTone` and `borderColor` — `accentBar` simply was never in the list.

Measured in the playground at Aeon's ruling (`variant`/`tone` `none`, `rowVariant simple`,
`rowTone neutral`, `padding sm`) with Panel's own class list overlaid on the real rows
(`.qa/feed-row-accent-preview.mjs`):

| What | Read |
| --- | --- |
| Bar width | 2px — `getSurfaceEdgeAccentWidth("rounded")` → `w-0.5`, the row corner's step |
| Bar height | the full row (44px and 76px rows measured) |
| Gap bar → dot | 10px (the row's `xs`/`sm` inset leaves 12px, the bar takes 2px of it) |
| Corner | `radius: 4px`, row `overflow: hidden` — the bar's ends follow the row's radius |
| Fill | resolved in the shipped stylesheet: `oklch(0.712 0.194 13.428)` = rose-400 dark, `oklch(0.828 0.189 84.429)` = amber-400 dark |
| With `active` | the 2px inset selection rim rings the row and the bar stays visible inside it — neither eats the other |

No collision to solve, no new safelist entries (the bar's classes ship with `Panel`), no new theme
code.

## Decisions (from the design session)

1. **The hue is the caller's, never inherited.** `item.accentBar` is a bare `TrueColor`: it does
   not fall back to `item.tone`, and there is no feed-level `rowAccentBar`. This is `Panel`'s own
   semantics — *"a card whose bar matches its own tint writes `accentBar={tone}`"*
   (`Panel.tsx:300-315`) — carried to the row. Presence is the switch, so there is no
   "on with no colour" state, and the dot and the edge stay two separate messages.
2. **React only.** `vue/src/components/Panel.vue` has no `accentBar` to hand the hue to (nor an
   `ActionPanel`), so the Vue kit gains nothing here. The parity gap stays a `Panel` gap, not a
   feed gap: whoever ports the bar to Vue's Panel can then add this field to the Vue item type.
3. **Top-level rows only, not sub-rows.** Rows are Panels; sub-rows are wash divs
   (`NESTED_PANEL_WASH[1]` + `SUB_ROW_PADDING`, `ActivityFeed.tsx:735-741`). A bar there means
   hand-rolling the overlay span and making the wrapper `relative overflow-hidden` to clip it —
   and that wrapper's negative-margin bleed and the actions zone's documented 4px button spill are
   precisely what a clip cuts. The stepped sub-dot (`TRUE_COLOR_SUB_DOT_CLASSES`) already says
   *one level in*.
4. **Hand it through, do not redraw it, do not open a bag.** Rejected alternatives: drawing the
   span in `FeedRow` would re-derive the width from the corner and sit outside `Panel`'s clip,
   forking the knowledge `SURFACE_EDGE_ACCENT_WIDTH` (`Theme.ts:1729-1750`) exists to keep single;
   a `rowProps?: Partial<PanelProps>` pass-through would make every future `Panel` prop an
   undocumented feed API, where the item type enumerates its hand-offs deliberately today.

## Design

### 1. API — `react/src/components/ActivityFeed.tsx`

One field on `ActivityFeedItem`, immediately after `tone`:

```ts
/**
 * Paint a true-colour bar across the row's left edge — the row's Panel's own
 * `accentBar`, so the same piece of edge a card wears: full height, clipped by
 * `rowCorner`, weighted by it too, and an overlay that shifts no layout.
 *
 * It is the dot's neighbour, never its replacement: the dot keeps drawing, and
 * the two hues are independent, because this one is the caller's to name and
 * never follows `tone`. A row that wants its edge to match its dot writes
 * `accentBar: item.tone`. Unset draws no bar, so every feed today renders
 * exactly as it does now. Sub-rows carry no bar — they are not Panels, and the
 * stepped sub-dot already says *one level in*.
 */
accentBar?: TrueColor;
```

`TrueColor` is already imported and already the type of `tone`, `hoverTone` and `activeTone`.

### 2. The hand-off — `FeedRow`

One prop on the row Panel, in the block that already carries the state hand-offs
(`ActivityFeed.tsx:654-669`):

```tsx
accentBar={item.accentBar}
```

`FeedRow` gains no new parameter — it already receives the whole `item`
(`ActivityFeed.tsx:1032`), and the field is read off it like `item.active` is. Consequences that
come free and need no code:

- **A custom-`body` row keeps its bar.** `body` replaces the row's *content* (`:675-680`); the bar
  is the Panel's, drawn from `Panel.tsx:1379` before the body is ever reached.
- **`rowCorner` owns the weight**, because `Panel` calls `getSurfaceEdgeAccentWidth(corner)` and
  the row passes `corner={rowCorner}` (`:649`). `rounded` → 2px, `rounded-lg` → 6px.
- **The bar is above the washes** (`z-10`) and transparent to clicks (`pointer-events-none`), so a
  clickable row still activates through its own edge.

### 3. Docs and playground — `react/demo`

- `ActivityFeedPage.tsx`: a row in the `ActivityFeedItem` table immediately after `tone`, saying
  the two things that are easy to get wrong — the hue is never inherited from `tone`, and the
  weight follows `rowCorner`.
- `examples/AuditLog.tsx`: give two of its entries an `accentBar` so the docs show bar and dot
  together in situ, not only in the playground.
- `ActivityFeedPlayground.tsx`: a `ToggleRow` **accent bar** plus a `SelectControl` **Accent hue**
  (the 21 true colours), setting the field on **row 2** — the row whose dot is blue, so the default
  view shows the two hues doing separate jobs rather than echoing each other. Follows the
  `activeRow` / `attentionRow` pattern at `:319-326`: state reaches one singled-out row, and the
  memo's dependency list gains the two new pieces of state.

### 4. Tests — `react/src/components/ActivityFeed.test.tsx`

`Panel`'s own `describe("Panel — the accentBar edge")` (`Panel.test.tsx:1521`) already pins the
bar's internals — position classes, `aria-hidden`, the canonical fill, no bar when the prop is
absent. The feed's tests pin only the wiring, so each one asserts through the row it belongs to:

1. **Nothing asks, nothing draws** — no `[data-accent-bar]` anywhere in the feed when no item
   carries the field. This is the byte-identical guarantee.
2. **The bar lands on its own row's Panel** — one item with `accentBar: "emerald"` yields exactly
   one `[data-accent-bar]`, inside that row's `section`, carrying `bg-emerald-500` /
   `dark:bg-emerald-400`; the sibling rows have none.
3. **The dot survives it** — the same row still draws its `size-2 rounded-full` dot in `item.tone`,
   because the bar is a neighbour, not a replacement.
4. **A custom-`body` row keeps its bar** — `body` set, bar still present.
5. **Sub-rows never grow one** — a row with `subItems` renders subs whose wrapper holds no
   `[data-accent-bar]`.
6. **The weight follows `rowCorner`** — `w-0.5` at `rounded`, `w-1.5` at `rounded-lg`; a hardcoded
   width would pass 1–5 and fail here.

## Out of scope

- `rowAccentBar` on the feed, and any fallback from `accentBar` to `tone` — decided against above.
- `accentBar` on `ActivityFeedSubItem`, and the `relative overflow-hidden` sub-row wrapper change
  it would need.
- `vue/` — the Vue `Panel` has no `accentBar`; porting it is its own task, not this one's.
- Any new theme helper, safelist entry, or `common/` change.

## Verification

```bash
cd react && TMPDIR=$PWD/.tmp npx vitest run src/components/ActivityFeed.test.tsx \
  src/components/Panel.test.tsx --coverage.enabled=false
# The docs pages' tests live under demo/src and are picked up by the same config
# (react/vitest.config.ts:33-34), so the playground change is covered too:
cd react && TMPDIR=$PWD/.tmp npx vitest run kit-docs/components/activity-feed --coverage.enabled=false
cd react && npx tsc --noEmit && npx eslint src
node .qa/feed-row-accent-preview.mjs 5175   # rewritten to drive the playground control
```

The QA probe stops injecting and starts driving: set **accent bar** on, pick a hue, then read the
row's `[data-accent-bar]` — width 2px at `rounded`, the gap to the dot at 10px, the row still
`overflow: hidden`, and the computed `backgroundColor` resolved (not `rgba(0, 0, 0, 0)`, which is
how a missing safelist entry would announce itself). Screenshots to `.qa/out/accent-*.png` in both
schemes, with the row also `active`, and the whole dirty tree parse-checked with
`node .qa/parse-check.mjs` before pushing.
