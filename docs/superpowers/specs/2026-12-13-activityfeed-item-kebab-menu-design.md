# ActivityFeed — the Panel kebab, per item

**Date:** 2026-12-13
**Status:** approved by caller in session
**Component:** `ActivityFeed` (React only — `Menu` has no Vue counterpart; the Panel kebab is React-only for the same reason)
**Depends on:** `2026-12-12-panel-kebab-menu-design.md` (the `menu?: PanelMenu` prop this reuses)

## Summary

One new field, `ActivityFeedItem.menu?: PanelMenu`, lets a standard feed row carry the kit's
own kebab — the `DotsVertical` ghost `IconButton` opening `Menu` as a popup, with all of the
Panel kebab's defaults and every knob `MenuProps` already exposes. Nothing about the kebab is
re-implemented in the feed: the row is a `Panel`, and `menu` is handed to it as a prop, the same
passthrough `accentBar`, `active` and `pulse` already are.

The one real decision was geometry, and it comes from an asymmetry worth stating plainly: a
feed row is a Panel **with no `title` prop**. The item's `title` is mandatory *data*
(`title: string`), but the feed never forwards it — `entryContent` (`ActivityFeed.tsx:471-506`)
draws the title itself inside the row's dense cluster: `text-sm font-medium` span with the
`font-semibold` actor prefix, the `×n` `Pill`, the description `<p>`, the code `<code>` chip and
the `<time>` riding the right of the same flex line. Panel's own `title` is a different thing —
a `text-xl font-semibold leading-7` card heading in the header stack
(`Panel.tsx:1151-1164`) — so forwarding the string would print the title twice and repaint the
row's 14px line at 20px.

That matters because Panel's kebab has three cases, and a no-title Panel takes the second one:
the kebab rides the header block's top-right on a line of its own, and Panel's
`flex min-h-0 flex-1 flex-col gap-4` content column (`Panel.tsx:1404`) puts 16px beneath it. Handing `menu`
over naively therefore costs a kebab row ~44px (28px `sm` button + 16px gap) over its
neighbours.

The fix is not bespoke kebab markup. Panel's `title` accepts a **ReactNode** and renders it
verbatim — the `text-xl` `<h3>` wraps only the string branch (`Panel.tsx:1162-1164`). So when
(and only when) an item carries a `menu`, the feed hands the row's own content cluster to the
row Panel as its `title` node. Panel's case-1 title row (`Panel.tsx:1264-1273`) then runs:
`flex items-start justify-between gap-3`, content in `min-w-0 flex-1`, kebab `shrink-0` — dots
on the same visual line as the title, flush-right, popup hanging under them. Zero added row
height, and Panel's documented main case is the code path rather than its fallback.

## Decisions (from brainstorming)

| Question | Decision |
| --- | --- |
| Who owns the kebab | The row's `Panel`. `item.menu` is `PanelMenu`, spread to `<Panel menu>` — no feed-side `IconButton`/`Menu` markup |
| Frameworks | React only — `Menu` exists only in `react/src` (Vue has `DropdownMenu`, not `Menu`) |
| Naming | `menu` on the item — the same word Panel uses; the item's own right-side zone stays `actions` and keeps working alongside it |
| Type | Reuse `PanelMenu` (`Panel.tsx:101`, exported from the barrel at `index.ts:546`); no new type, no alias |
| Which items | Standard rows **and** custom-`body` rows — the kebab is chrome, independent of the template/`body` split. Not sub-items (see Out of scope) |
| Geometry | Kebab shares the row's line: content cluster goes to Panel as the `title` node when a `menu` is present |
| Trigger | Whatever Panel's kebab is — `IconButton icon="DotsVertical" variant="ghost" size="sm"`, plus `triggerProps` |
| Popup defaults | Panel's: `placement="bottom"`, `align="end"`, `size="xs"`, each overrulable per row |
| Label | Reuses `kit.panel.moreOptions` — **no new i18n key**; `triggerLabel` overrules |
| Feed-wide default | None. The caller maps `menu` onto the items it wants |

## Public API

```tsx
// react/src/components/ActivityFeed.tsx
import type { PanelMenu } from "./Panel";

export interface ActivityFeedItem {
  // …
  /**
   * The row's own kebab — the row's Panel's own `menu`, handed straight through.
   * …
   */
  menu?: PanelMenu;
}
```

`PanelMenu` is `Omit<MenuProps, "items">` plus `items?: MenuItem[]`, `triggerLabel?: string` and
`triggerProps?: Partial<IconButtonProps>`, so per row the caller can name the popup's `variant`,
`tone`, `padding`, `corner` and glass pair, the row knobs (`size`, `itemTone`, `itemPadding`,
`itemCorner`, `washSelected`), behaviour (`onSelect`, `selectedKey`, `closeOnSelect`,
`submenuMode`, `renderItem`, controlled `open` / `defaultOpen` / `onOpenChange`), popup geometry
(`placement`, `align`, `width`, `maxWidth`, `maxHeight`) and slots (`header`, `footer`,
`className`, `style`). An absent or empty `items` still draws the kebab — an empty menu is a
kebab with nothing to show, exactly as on a card.

## Render path

`FeedRow` builds the row's content line once and chooses the slot by whether a kebab exists:

```tsx
const rowContent = (
  <div id={headerId} className="flex items-start gap-3">
    {item.body != null ? item.body : entryContent(item, getTrueColorDotClass(item.tone ?? dotFloor))}
    {item.actions != null && actionsZone(item.actions)}
    {chevron}
  </div>
);
const subRegion = hasSubs ? <grid region as today /> : null;

<Panel
  /* …every existing prop unchanged, plus… */
  menu={item.menu}
  title={item.menu ? rowContent : undefined}
>
  {item.menu ? subRegion : <>{rowContent}{subRegion}</>}
</Panel>
```

Two rules keep the blast radius where it belongs:

1. **No kebab → today's tree, byte for byte.** `title` stays `undefined`, the content stays in
   the body, Panel writes no header section, and every feed that names no `menu` renders
   exactly as it did. This is the invariant the whole component is written to.
2. **The body stays empty when it has nothing to hold.** `bodyChildren` must be `null`, not
   `[null, null]`: Panel's `children ? … : null` (`Panel.tsx:1280`) tests truthiness, and an
   array of two nulls would still produce an empty body section — which the content column's
   `gap-4` would then pad with 16px for nothing. A kebab row without `subItems` renders the
   header line and nothing else.

## Geometry — what a kebab row costs

| | today | with `menu` |
| --- | --- | --- |
| row height (no subs) | content line | unchanged — the kebab rides the same line |
| gap row → opened sub-rows | 12px (`space-y-3` on Panel's body wrapper) | 16px (Panel's content column `gap-4`, the disclosure region being the body's only child) |
| content's right inset | `pr-1` (Panel's body refund of `ScrollArea`'s thumb lane) | none — the kebab owns that lane, flush-right at the padding edge, exactly as a card's kebab does |

Both deltas are 4px and both are the price of using Panel's real layout instead of fighting it.
They are documented in the props table rather than papered over with a compensation class: a
`maxHeight` feed's overlay thumb rides the rows' `xs` padding, so on a kebab row the thumb lane
sits under the dots — the same place a card's kebab already lives.

## States & wiring

- **Disclosure** — all `Menu`'s: `aria-haspopup` / `aria-expanded` / `aria-controls` written by
  `Menu`'s trigger clone, outside-dismiss, Escape, arrow-key open, typeahead, submenus.
- **The kebab never activates the row.** Panel's card-action guard is section-scoped
  (`isClickOwnedByDescendant(sectionRef.current, …)`, `Panel.tsx:849`), so a kebab press is
  swallowed as a descendant control's click in *both* row modes — the row-as-toggle
  (`subItems` without `onClick`) and the row-with-`onClick`. Asserted for both.
- **The row's own `actions` zone is untouched** and may coexist: `actions` rides the content
  line beside the timestamp; `menu` owns the corner above it.
- **Custom `body`** — the kebab renders, because it is chrome and the `body`/template split only
  decides what fills the content line.
- **`loading`** — the feed's `skeleton` mode replaces the rows wholesale, so no kebab (and no
  placeholder kebab) exists while it draws; `spinner` / `progress` keep the real rows beneath the
  overlay, kebab included, dimmed like everything under it.
- **`triggerProps.disabled`** inerts one row's kebab. The feed itself never hands the row Panel a
  `disabled`.
- **The feed keeps zero menu state.** Controlled `open` / `onOpenChange` pass straight through to
  `Menu`; uncontrolled stays `Menu`'s.

### A note on the a11y dev warning

Panel's clickable-card warning is body-scoped — `hasInteractiveDescendant(bodyRef.current)`
(`Panel.tsx:870-886`) — deliberately, so the component's own chrome never trips it. On a kebab
row the content cluster is the header, so a row with `onClick` plus an interactive `actions`
zone no longer reports. That is the correct verdict (those controls are no longer inside a
`role="button"` body), and rows without a `menu` keep reporting as they do today.

## i18n

None. `kit.panel.moreOptions` ("More options", already in all five built-ins from the Panel
kebab) names the kebab unless `triggerLabel` overrules — one kit word, shared by both kebabs.

## Tests

New `describe("row kebab menu", …)` in `react/src/components/ActivityFeed.test.tsx`, thirteen
cases (helpers `MENU`, `rowAt`, `kebabIn`, `kebabCount`, `kebabRowOf`, `columnOf`, `bodyOf`):

1. *names nothing by default, so no row grows a kebab* — no `menu` anywhere → no kebab button;
2. *hands the kebab to its own row's Panel, disclosure and all* — `aria-haspopup="menu"`,
   `aria-expanded="false"`, inside *that* row's `li`;
3. *shares the row's line instead of taking a line of its own* — the kebab's box and the content
   cluster are siblings of Panel's title row, and a kebab row with no sub-items holds **no body
   section** (`bodyOf(row)` is the `pr-1` section; the empty-body/`gap-4` trap);
4. *leaves a kebab-less row on the tree it always had* — its content still sits in the Panel body;
5. *opens its rows under the dots and routes activation through `onSelect`* — portal rows appear,
   `Escape` closes, the press reports the picked item;
6. *never activates the row's own action* — action mode: `onClick` untouched by a dots press;
7. *never folds the row's disclosure* — toggle mode (no `onClick`): `aria-expanded` holds through
   open and Escape. The two modes are separate tests on purpose: with `onClick` set the row stops
   being the toggle and carries no `aria-expanded` at all, so a combined test's fold assertion
   checks nothing;
8. *keeps one row's kebab out of another's popup* — the other trigger stays `aria-expanded="false"`;
9. *takes the caller's name and trigger escape hatch* — `triggerLabel` overrules `kit.panel.moreOptions`,
   `triggerProps.className` lands on the button;
10. *dresses its own popup, independently of the card and the row* — `tone`/`variant` reach
    `data-tone` / `data-variant` on the popup surface;
11. *rides a custom body too* — the kebab is chrome, not content;
12. *keeps the disclosure region beside the kebab and still folds with it* — `aria-controls` still
    resolves, the sub-rows render, the region opens and closes with the row;
13. *opens a controlled popup without being asked* — `menu={{ open: true }}`.

## Demo & docs

- **Playground** (`activity-feed/ActivityFeedPlayground.tsx`): a **row kebab menu** toggle (on by
  default) that puts `menu` — `DEAL_MENU`, Open deal / Copy deal id / separator / Archive deal
  (danger) — on the CRM row (id 2), which already carries an `onClick`, a code chip and a count:
  action mode, beside real content. Rows 1 and 3 keep their hand-rolled `dotsMenu` zones from
  `actions`, so both grammars stay on screen at once — the caller's trigger sits beside the time,
  the kit's owns the corner and costs no row height. A **Kebab popup tone** select feeds
  `menu.tone`, proving the popup dresses itself independently of the row and the card.
- **New example** `activity-feed/examples/RowMenu.tsx` + page section (the `?raw` import
  pattern): seven rows — a populated menu with `triggerLabel`, a tinted popup (`tone`/`variant`)
  on an action row, a kebab beside an open disclosure, one on a custom `body` row, one sharing a
  row with an `actions` zone, one with `triggerProps.disabled`, and one plain row for contrast;
  an `aria-live` line under the feed reports the popup's `onSelect`. Plus the `menu` row in the
  `ActivityFeedItem` PropsTable.
- **INVENTORY.md**: activity-feed example count 4 → 5.

## Out of scope

- **Vue.** No `Menu` to wire to; `ActivityFeedItem` in `vue/` gains nothing.
- **Sub-items.** A sub-row is not a Panel — it is the wash `div`/`button` in the disclosure
  column (`ActivityFeed.tsx:784-816`), so there is no Panel to hand a `menu` to. `sub.actions`
  already covers the case, and a popup inside a collapsed region is its own problem.
- **Feed-wide default menu.** Per item, or map it yourself.
- **Selectable/bulk rows.** No checkbox column, no multi-select grammar — that is a different
  feature with its own geometry argument.

## Files touched

| File | Change |
| --- | --- |
| `react/src/components/ActivityFeed.tsx` | `menu?: PanelMenu` on `ActivityFeedItem`; `FeedRow` slots the content as Panel's `title` when a kebab is present |
| `react/src/components/ActivityFeed.test.tsx` | row kebab suite (11 cases above) |
| `react/demo/src/kit-docs/components/activity-feed/ActivityFeedPlayground.tsx` | Row kebab menu toggle + menu data |
| `react/demo/src/kit-docs/components/activity-feed/ActivityFeedPage.tsx` | `menu` props row, new example section |
| `react/demo/src/kit-docs/components/activity-feed/examples/RowMenu.tsx` | new example |
| `react/demo/src/kit-docs/INVENTORY.md` | example count 4 → 5 |
| `Learnings.md` | short note: a header-less Panel's kebab takes its own line — the `title` node is the way to share it |
