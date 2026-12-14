# BacklogTable — per-row quick actions and a Priority column

Date: 2026-12-14
Status: approved
Depends on: the row kebab (`757856f3 feat(panel): kebab menu button in the title row, backed by Menu`, and the backlog item menu added in the working tree today)

## Problem

A backlog row can currently do two things: open its preview, and open the kebab
menu. Anything a user does to a majority of items — reassign, schedule, mark
done — is buried one click deep behind three dots that themselves only appear
on hover. That is the wrong shape for a *quick* action: the common case should
cost one click, not two, and it should not have to share a popup with the
rare case.

At the same time the table has no notion of priority. `BacklogItem` carries
`state`, `assignee` and `iteration`, and the columns derive from exactly those,
so there is nowhere to rank work — and the two columns people consult least
(`Iteration`, and priority once it exists) are permanently on, spending width
they do not earn.

Three decisions were taken with the product owner before design:

1. Quick actions are **an array**, not a single button — a row may expose more
   than one, and the cluster shows whenever the array has anything in it.
2. The cluster **reveals with the kebab**, on row hover and row focus, rather
   than sitting in the row permanently.
3. Priority is a **fixed scale with kit-owned tones**, not a free label plus a
   consumer-picked colour, so two backlogs in the same product cannot render
   *Urgent* in different colours.
4. Priority **joins the filter bar** beside State and Assigned to, because the
   built-in filtering only understands those two — a consumer's own
   `filterBarProps.filters` reports through `onChange` but never narrows rows,
   so a hand-rolled priority filter would be a control that does nothing.

## Architecture

Two files carry the row's right-hand side, and the column list stays a
framework-free constant.

| Concern | File |
| --- | --- |
| Action shape, priority scale, tones, labels | `react/src/components/BacklogTable/model.ts` |
| Column list, widths, hidden-by-default set, resize | `react/src/components/BacklogTable/useBacklogColumns.ts` |
| The cluster: quick actions then the kebab | `react/src/components/BacklogTable/BacklogRowActions.tsx` (new) |
| Props, filter derivation, cell rendering | `react/src/components/BacklogTable/BacklogTable.tsx` |

The cluster is a component rather than more inline JSX because
`BacklogTable.tsx` already holds drag, filtering, popovers and the kebab, and
the folder is already split by concern (`model.ts`, `useBacklogColumns.ts`,
`useBacklogDrag.ts`). One job per file: `BacklogRowActions` owns the auto
margin, the reveal classes, the accessible naming and the button defaults.
The table keeps ownership of `openItemMenuId` and hands it down, so the kebab's
"stay visible while open" rule stays where the open state lives.

## Quick actions

### Data shape

```ts
/** model.ts */
export interface BacklogItemAction {
  /** Stable identity, reported to the callback. Unique within the item's array. */
  id: string;
  /** Tooltip text and the accessible name — the button reads "〈label〉 for 〈item title〉". */
  label: string;
  /** Registry icon name, IconProvider name, or an element. Same grammar as MenuItem.icon. */
  icon: string | ReactElement;
  /** IconButton colour. Omit to follow the table's own accent (`controlColor`). */
  tone?: TrueColor;
  disabled?: boolean;
  /** Escape hatch onto this action's IconButton, spread last. Mirrors Panel's `menu.triggerProps`. */
  triggerProps?: Omit<IconButtonProps, "icon" | "onClick" | "aria-label" | "tooltip">;
}
```

### Props

```ts
/** BacklogTableProps */
getItemActions?: (item: BacklogItem) => BacklogItemAction[];
onItemActionSelect?: (action: BacklogItemAction, item: BacklogItem) => void;
itemActionProps?: Omit<IconButtonProps, "icon" | "onClick" | "aria-label" | "tooltip">;
```

There is deliberately **no `showItemActions` prop**. The array drives
visibility: `getItemActions` absent, or returning `[]`, renders no cluster at
all. This is the contract `onItemsChange` already uses to enable the drag
handle, and it means a row never shows an empty gutter. Spread order is
defaults → `itemActionProps` → per-action fields → `action.triggerProps`, so
the consumer's most specific word always wins.

Kit defaults on each button: `variant="ghost"`, `size="xs"`, `color` from
`action.tone ?? controlColor` — the same `xs` scale the kebab trigger uses, so
the cluster reads as one control set.

### Layout

```
[drag] [ content flex-1 ] [ data-backlog-item-actions  ml-auto flex gap-1 ] [ data-backlog-item-menu ]
```

Actions render in array order, then the kebab exactly where it sits today. The
cluster owns `ml-auto`, and the kebab carries it **only when the cluster is
absent**: two auto margins on siblings split the free space between them, which
would strand the actions somewhere in the middle of a wide row, so exactly one
element owns the push to the right edge. With no actions the cluster renders
nothing, the kebab takes the margin, and today's rows are pixel-identical.

`data-backlog-item-menu` keeps its attribute name (existing tests key on it)
and gains a sibling, `data-backlog-item-actions`, for the same reason.

### Reveal and guards

The cluster carries the kebab's reveal verbatim — `transition-opacity
group-hover/backlog-row:opacity-100 group-focus-within/backlog-row:opacity-100`,
`opacity-0` at rest — so one hover reveals the whole right edge, and Tab into
the row reveals it too. The kebab keeps its own `opacity-100` while its menu is
open; the actions have no open state, so they follow hover alone.

Clicking an action must not fire `onItemClick`. No new guard is needed: the row
already ignores any click whose target is inside `button, a, input, select,
textarea, [role=button], [contenteditable=true]`. A test pins that rather than
a `stopPropagation` nobody needs.

## Priority

### Model

```ts
/** model.ts */
export const BACKLOG_PRIORITIES = ["urgent", "high", "medium", "low", "none"] as const;
export type BacklogPriority = (typeof BACKLOG_PRIORITIES)[number];
export const BACKLOG_PRIORITY_TONES: Record<BacklogPriority, TrueColor> = {
  urgent: "red", high: "orange", medium: "amber", low: "sky", none: "neutral",
};
export const BACKLOG_PRIORITY_LABELS: Record<BacklogPriority, string> = {
  urgent: "Urgent", high: "High", medium: "Medium", low: "Low", none: "None",
};
```

plus `priority?: BacklogPriority` on `BacklogItem`. The scale is a tuple, not a
bare union, for the same reason `TRUE_COLORS` is: the runtime list and the type
can never drift, and the filter and the playground enumerate the tuple instead
of restating the rungs.

### Cell

A `Badge` on the State recipe — `count={BACKLOG_PRIORITY_LABELS[priority]}`,
`tone={BACKLOG_PRIORITY_TONES[priority]}`, `variant="soft"`, `size="md"`,
`ring={false}` — so the two ranking columns read as siblings. `undefined` and
`"none"` both render `—`: a chip that says *None* is decoration competing with
the chips that mean something.

### Column

`{ id: "priority", label: "Priority", width: 120 }` slotted **after State**:

```
Work item │ State │ Priority │ Assigned to │ Iteration
                  hidden ▸                 hidden ▸
```

`useBacklogColumns` initialises `hidden` to an exported
`DEFAULT_HIDDEN_COLUMNS = ["iteration", "priority"]` so the test and the docs
name the same list instead of restating it. No new prop: the column selector
already renders every non-item column as a checkbox driven by `hidden`, so both
columns come back with one click each and `toggle` is untouched. `colgroup`
widths, header resize handles and the drag clone table all derive from
`columns` and follow for free.

### Filter

`filterOptions` grows a third entry beside State and Assigned to: the four
named rungs in `BACKLOG_PRIORITIES` order — never alphabetical, since *Urgent*
belongs at the top and not between *Low* and *Medium* — each with a count, plus
`No priority` for unset and `none`, mirroring `No assignee`. `activeFilters`
picks it up through the existing loop, and `direct()` gains one predicate:

```ts
(!selectedPriorities.length || selectedPriorities.includes(item.priority ?? "none"))
```

so the unset bucket filters properly. A consumer's own `filterBarProps.filters`
still takes precedence, as it does for the other two.

## Docs, playground, tests

- **Playground**: a new `itemActions` group with *Show quick actions* (default
  on) driving `getItemActions` to return two actions — *Reassign* `Users`,
  *Schedule* `Calendar` — or `[]`, plus an action-count select (1/2/3) so the
  cluster can be watched at width. `backlogCode` emits
  `getItemActions`/`onItemActionSelect` only when the toggle is on, exactly as
  `showItemMenu` does today.
- **Fixture**: `priority` spread across the demo items so the badge, all five
  tones and the filter counts are visible the moment the column is ticked.
- **Component tests** (`BacklogTable.test.tsx`, mirroring the two item-menu
  tests): no cluster when the array is empty or absent; buttons carry the
  `〈label〉 for 〈title〉` name and the reveal classes; activating an action
  reports `(action, item)` and leaves `onItemClick` untouched; `itemActionProps`
  and `action.triggerProps` both reach the button with `triggerProps` last.
- **Column tests**: `iteration` and `priority` hidden by default; both listed
  unchecked in the selector; enabling `priority` renders the badge with its tone
  class; the priority filter narrows rows, `No priority` included.
- **Docs page**: `PropsTable` rows for `getItemActions`,
  `onItemActionSelect`, `itemActionProps` and `BacklogItemAction`; an
  `A11yTopic` sentence covering the new buttons; the `BacklogItem.priority` row.

## Build note

New class strings under `react/src` are invisible to the playground until the
kit stylesheet is regenerated — `npx @tailwindcss/cli -i ./src/styles.css -o
./dist/index.css` in `react/`, the same step `tsup`'s `onSuccess` runs. The
demo aliases the kit's JS to `react/src` but takes its CSS from
`react/dist/index.css`, so a fresh class otherwise renders unstyled with no
error. `styles.contract.test.ts` needs nothing: no new stylesheet enters the
closure.

## Out of scope

- Sorting by priority or any other column.
- Search matching priority — search stays `id` + `title` + type label.
- A configurable column set (`columns` / `defaultHiddenColumns` props).
  `renderCell` and the filter derivation are keyed to known column ids, so
  free-form columns need a renderer registry plus a filter contract: a separate
  feature, not this one.
- A Vue port. The React kit owns `BacklogTable` today and `vue/` has no
  backlog component.
- Persisting column visibility. `hidden` stays component state.

## Verification

`npm --prefix react test -- BacklogTable` (component + columns), the playground
snippet test, `npm --prefix react run lint`, then the CSS rebuild and a browser
check of the playground: hover reveals actions and kebab together, an action
fires its callback without selecting the row, both default-hidden columns
re-appear from the column selector, and the priority filter narrows the rows.
