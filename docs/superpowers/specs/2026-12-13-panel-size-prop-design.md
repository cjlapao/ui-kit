# Panel — a `size` for the controls the card builds

Date: 2026-12-13 · Component: `react/src/components/Panel.tsx` (+ `ActivityFeed`)
Companion: `2026-12-13-activityfeed-item-kebab-menu-design.md` (the row kebab this
prop now sizes).

## Summary

Panel had three ways to be sized and only two of them were props. `padding` set the
body's inset, `menu.size` set the popup's row density, and the controls the card
builds for itself — the `actions` Buttons and the kebab trigger — were two
hardcodings that had never met: the kebab was `size="sm"`, the actions defaulted to
`size ?? "md"`. A caller who wanted a denser or a chunkier card wrote `padding`,
watched the copy move, and found the buttons exactly where they had been.

This adds the third prop: **`size?: PanelSize`**, `@default "sm"`, which sizes the
controls the card builds and nothing else. Each control stays individually
overrulable. `ActivityFeedItem.size` reaches the same machinery from a feed row,
where the card's own rest is `xs` rather than `sm`.

## Decisions (from brainstorming)

1. Deriving the control scale from `padding` was tried first and rejected: padding
   answers "how much room around the copy", which is not a question about buttons.
   A real prop with a name the reader can see beats a mapping nobody would guess.
2. `PanelProps.size?: PanelSize`, `@default "sm"`, drives **both** the kebab trigger
   and the `actions` Buttons. The actions' default therefore changes `md` → `sm`.
   That is the one visible regression, chosen deliberately: `sm` is what a kebab has
   always been, it is the kit's container rest, and an unstyled card's buttons
   coming down to meet its own kebab is the consistency the prop is for.
3. `size` drives **controls only, never the popup**. Panel's kebab still opens its
   `Menu` at `size="xs"` (`Panel.tsx:1234`) and `menu.size` still overrules it. The
   existing pin at `demo/src/kit-docs/components/panel/panelSnippet.test.ts` (the
   popup prints nothing at rest) keeps the two scales from crossing.
4. The kebab's override is a dedicated field, **`PanelMenu.triggerSize?: PanelSize`**,
   rather than telling everyone to reach into `triggerProps`. Full ladder:
   `triggerProps.size` > `menu.triggerSize` > the card's `size` > `"sm"`.
5. The ActivityFeed row Panel names its own scale: the feed is denser than a card,
   so its rows run their controls at `xs`, not at Panel's `sm`.
6. `ActivityFeedItem.size` then lifts the row's kebab **and** the popup inside it
   together — one word for one object — with `menu.triggerSize` and `menu.size`
   still separating the two halves. Wiring is "prop + `??` at the render site": no
   context, no padding-derived map, nothing that reaches sideways.

## Public API

```ts
// react/src/components/Panel.tsx
export type PanelSize = ControlSize;              // :74 — "xs" | "sm" | "md" | "lg" | "xl"

interface PanelProps {
  /** … @default "sm" */
  size?: PanelSize;                               // :229, destructured `size = "sm"` at :779
}

interface PanelMenu {
  /** … @default the card's size */
  triggerSize?: PanelSize;                        // :128
  /** `triggerProps.size` still beats it — that object spreads last. */
  triggerProps?: IconButtonProps;
}

// react/src/components/ActivityFeed.tsx
interface ActivityFeedItem {
  /** … @default "xs" — the feed's own row rest */
  size?: PanelSize;
}
```

`PanelSize` is exported from the barrel (`react/src/components/index.ts:543`)
alongside `PanelCorner` and `PanelPadding`. `ControlSize` comes through
`react/src/theme/Theme.ts`, which re-exports `common/theme/Theme.ts:381`.
`IconButton` boxes: `xs` `h-7` (28px), `sm` `h-8` (32px), `md` `h-10` (40px).

## The three scales, in one place

| prop | question it answers | rest |
| --- | --- | --- |
| `padding` | how much room around the body copy | `sm` |
| `size` | how big the card's own controls are | `sm` |
| `menu.size` | how dense the popup's rows read | `xs` (Panel's opinion, under Menu's `md`) |

Setting one moves none of the others. A `size="xl"` drawer has 48px controls and
`xs` popup rows until someone asks otherwise — pinned by
`Panel.test.tsx > Panel — size > leaves the popup's rows the popup's decision` and
by `… is not a second inset axis`, which compares the section's class string against
the same card with no `size` so the guard cannot drift with the padding scale.

## Render path

```tsx
// kebab — Panel.tsx:1278
<IconButton size={triggerSize ?? size} … {...triggerProps} />
// actions — Panel.tsx:1395 (inner destructure renames `size` to `actionSize`
// because the prop-level `size` is in scope: `const { size: actionSize, … } = action`)
<Button size={actionSize ?? size} … />
```

`triggerProps` still spreads after the named `size`, so the general escape hatch
keeps escaping. Nothing else about the kebab or the action row changed: no
`data-size` was added to the card section — the two controls already publish
`data-size` (`Button.tsx:308`, `IconButton.tsx:257`) and the section has no size of
its own.

### ActivityFeed

```tsx
const rowSize = item.size ?? "xs";                 // the feed's row rest
const rowMenu = item.menu
  ? item.size ? { size: item.size, ...item.menu }   // popup follows the row…
              : item.menu                           // …unless nothing was named
  : undefined;
// …
<Panel padding="xs" size={rowSize} menu={rowMenu} title={rowMenu ? rowContent : undefined} … />
```

Two details carry the design:

- The popup inherits **only when the row named a scale**. With `item.size` unset the
  feed passes `item.menu` untouched, so the menu says nothing about size and keeps
  Panel's resting corner density — the feed never writes an attribute the caller did
  not ask for.
- The spread order is `{ size: item.size, ...item.menu }`: the row's scale is the
  floor and the caller's own `menu.size` wins over it. `menu.triggerSize` overrides
  the box alone, and `triggerProps.size` wins over both.

Row padding stays `xs` and sub-rows are untouched: `size` measures controls, and a
sub-row has none of these.

## Blast radius

- **Every Panel with `actions` that names no size** gains smaller buttons (`md` →
  `sm`): 32px instead of 40px tall. In the kit's own code the only internal
  `PanelAction[]` producer is `knowledge/shared.tsx:131` `resolveMemoryActions`, and
  it already names a size per action, so nothing inside the kit moves.
- In the docs, 7 usages pass `actions={[`, 3 of them name a size — the other 4
  examples shrink to the new rest. Left as they are: they now show what an
  unstyled card looks like, which is the point of the change.
- Vue is out of scope and has drifted: `vue/src/components/Panel.vue:944` and
  `:1025` still write `:size="action.size ?? 'md'"` and the Vue kebab is still a
  hardcoded `sm`. The React change should be ported (or the Vue defaults raised)
  before the two kits are advertised as behaving alike.

## Tests

`react/src/components/Panel.test.tsx` — new `describe("Panel — size")`, 7 cases:

1. rest is `sm` for actions and kebab alike (the md→sm decision, on record);
2. one `size="lg"` sets all three controls;
3. `action.size="xs"` steps one button off without taking the kebab;
4. `menu.triggerSize="xs"` moves the dots alone;
5. `triggerProps={{ size: "md" }}` beats `triggerSize`, which beats the card;
6. the popup's rows stay the resting `xs` at `size="lg"`;
7. `size="xl"` leaves the section's class string byte-identical (not a second inset
   axis), while the same render proves the controls did move.

Assertions read `data-size`, which both controls publish, rather than class strings.
Menu's row density is asserted as **tokens** (`className.split(" ")`): `"py-1.5"`
contains `"py-1"`, so a substring check lets the sm set satisfy an xs assertion and
a scale test that looks strict is a tautology.

`react/src/components/ActivityFeed.test.tsx` — 5 cases appended to the existing
"row kebab menu" suite: the row's dots rest at the feed's `xs`; `item.size="sm"`
lifts dots and popup rows together; `menu.size="md"` keeps the popup separable while
the trigger stays on the row's scale; `menu.triggerSize="xs"` steps the handle off a
`size="lg"` row whose rows stay lg; and `size="xl"` renders a byte-identical row
(`size` is not the row's density).

## Demo & docs

- `PanelPage.tsx`: a `size` PropsTable row carrying the three-scales sentence; the
  `actions` row no longer claims "size to md"; the `menu` row names `triggerSize`
  and the ladder.
- `panelPlayground.ts`: a **Control size** select in the Surface group, resting on
  the component's own `sm`; `panelSnippet.test.ts` pins that it prints nothing at
  rest, prints `size="lg"` when moved, and never drags `padding` into the source.
  The playground's guard cases also check that the new prop is documented on the
  page and that the page documents nothing the playground cannot speak for.
- `ActivityFeedPage.tsx`: a `size` row in the `ActivityFeedItem` table (with the
  28px/`xs` rest spelled out) and the `menu` row updated for `triggerSize`.
- `examples/RowMenu.tsx`: the `flag` row names `size: "sm"` (handle and popup lift
  together), the disabled `invite` row names `triggerSize: "sm"` (handle alone,
  popup stays at the resting `xs`).
- `ActivityFeedPlayground.tsx`: a **Row control size** select under the kebab group,
  empty meaning the feed's own `xs`.
- `INVENTORY.md` regenerated.

## Out of scope

- Vue's Panel (documented drift above).
- A `size` on the popup from the card's own scale — deliberately *not* a feature.
- Making `size` a second inset axis, or making `padding` imply a control scale.
- Sub-row control sizing; a sub-row builds no controls of its own.
- `ActionPanel`, `TimelinePanel` and friends: they keep their own props and were not
  inspected for follow-on work.
