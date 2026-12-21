# StatCard — giving the mobile row's word its own line

Date: 2026-12-20 · Component: `react/src/components/StatCard.tsx`

Reference: a phone's stat strip — `⊘ 1 Blocked loops`, `♨ 2 Approval requests`,
each item one inline row of glyph + figure + word. The words are what run out of
room first: the figure and the glyph are fixed, so the label is the part that
truncates, and a strip of cards that all read "Blocked loo…" says nothing.

## Summary

The `mobile` rung draws one flex line — glyph, figure, word — and the word
carries `truncate`, so it loses to the two parts that never shrink. This adds
**`labelLayout?: StatCardLabelLayout`**, `"inline" | "stacked"`, `@default
"inline"`. `inline` is what the card draws today, byte for byte. `stacked` keeps
the glyph and the figure on the first line and gives the word the line below,
flush with the glyph, so it measures the whole padding box before it ellipsises.

More vertical space, less horizontal pressure — which is the trade a phone
header can afford and a desktop grid cannot.

## Decisions (from brainstorming)

1. **The word alone moves.** Only the `label` gets the second line. The rung's
   contract stays what the 2026-12-15 spec set: glyph, figure, word, and nothing
   else mounted — the subtitle, the pill, the strip, the progress and the
   pager's arrows stay absent. (Rejected: resurrecting the `subtitle` on a third
   line because the card suddenly has room for it — the rung is defined by what
   a thumb-sized header has room for, not by the height that happens to be left;
   a card that wants its subtitle wants `desktop`.)
2. **Flush with the glyph, not indented under the figure.** The whole point is
   the width the glyph and its gap would otherwise eat. Indenting it would also
   make the row read like the desktop stack's subtitle.
3. **A named layout union, not a boolean, and not a new rung.**
   `labelLayout?: "inline" | "stacked"` follows `ActionPanel`'s
   `actionLayout` / `ACTION_PANEL_ACTION_LAYOUTS`, which already uses
   "stacked" for parts that take separate lines; a boolean (`stackedLabel`) is
   one less export but is the kit's minority idiom for a two-position layout
   choice and cannot grow. A fourth `format` value is out: rungs are the shared
   ladder's whole-view shapes, decided in `common/`, and this is one part of the
   existing `mobile` view.
4. **It is the row's prop.** The stack already puts its title above the figure,
   so on `desktop` and `tablet` the prop is a no-op — exactly as `square` and
   `iconPlacement` are no-ops on the row, and documented the same way.
5. **React only.** The Vue `StatTile` family has no `mobile` rung to speak of,
   and the 2026-12-15 spec left Vue untouched; this does not change that.

## Public API

```ts
// react/src/components/StatCard.tsx
export const STAT_CARD_LABEL_LAYOUTS = ["inline", "stacked"] as const;
export type StatCardLabelLayout = (typeof STAT_CARD_LABEL_LAYOUTS)[number];

interface StatCardProps {
  /**
   * Where the word sits in the mobile row. `inline` — the default — keeps it
   * beside the figure; `stacked` gives it the line below, so the label reads
   * against the full card width instead of what the figure leaves. The stack
   * already puts its title on its own line, so this is the row's rung only.
   * @default "inline"
   */
  labelLayout?: StatCardLabelLayout;
}
```

`STAT_CARD_LABEL_LAYOUTS` and `StatCardLabelLayout` join the barrel exports next
to `STAT_CARD_ICON_PLACEMENTS`. Nothing is added to `common/`: this is not a
ladder decision, and no token or union is forked into one kit.

## The stacked row

Same `Panel`, same surface, same tone fill, same scale — only the wrapper
changes shape and the word moves out of it:

```jsx
<div className="flex min-w-0 flex-col gap-1 leading-none">
  <div className="flex min-w-0 items-center gap-2">{iconNode}{valueNode}</div>
  {labelNode /* min-w-0 truncate — the same classes, now full width */}
</div>
```

- The value and label spans are pulled out as `valueNode` / `labelNode` consts,
  so the two shapes share one class list and cannot drift.
- `gap-1` is the pair's rhythm. Both lines carry `leading-none`, so 4 px is what
  keeps two lines reading as one item rather than two cards stacked.
- The column's children stretch by default, which is what lets `truncate`
  measure the full padding box; `min-w-0` on the column keeps truncation able to
  fire inside the Panel body.
- The label keeps its `min-w-0 truncate font-medium` and its colour rules
  (`labelTone` / gradient-white) untouched — only its measure changes.

### Unchanged

`inline` renders exactly what renders today (a guard test pins it). The tone
fill, `gradient`, `active`, `pulse`, the hover props, `onClick`, `drilldown`,
paging data resolution and `size` scale all behave as they already do on the
row. A row with no value leaves line 1 to the glyph; a row with no label is one
line either way.

### Error and loading

- `error` keeps its single line: the message takes the row and the label is not
  drawn, so there is nothing to stack. The retry link stays inline as it is now.
- `loading` + `loaderType="skeleton"` mirrors the shape it stands in for — dot +
  figure bar on the first line, the word bar alone on the second. Still three
  pulsing bars; only their arrangement follows the format.

## Testing & docs

`react/src/components/StatCard.test.tsx`, in the mobile describe:

- `labelLayout="stacked"` puts the word on its own line — the first line holds
  the glyph and the figure and not the word, and the word is the column's own
  child with the label's scale, colour and `truncate` still on it;
- the default is byte-identical: omitting `labelLayout` equals
  `labelLayout="inline"`;
- the prop changes nothing on `desktop` or `tablet` (byte-identical to no prop);
- the stacked skeleton is two lines, still three pulses;
- `error` stays one line.

Playground (`statCardPlayground.ts`): a `Label layout` choice in the surface
group beside `Format`, offered only when the row is drawn, printing
`labelLayout="stacked"` and staying silent on the default — the same rule the
`format` ladder obeys. The mobile hint gains the sentence about what the second
line buys.

Docs (`statCardFixture.tsx`, `StatCardPage.tsx`, `examples/`): a `labelLayout`
row in the surface table, saying the stack ignores it; a `MATRIX` entry so the
"documents every prop the Code view can print" test keeps its teeth; a
`STAT_CARD_LABEL_LAYOUTS` assertion that the control offers exactly the union —
no extra rung, none missing; and a new `examples/MobileStacked.tsx` — two narrow
cards whose labels are long enough to have truncated inline — added to the page
and to the examples the snippet test audits.

Verification: focused vitest on `StatCard` and `statCard` from `react/`, then
`npm --prefix react run lint`.
