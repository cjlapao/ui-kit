# FileTree — a search bar that filters the folder you are in

Date: 2026-12-08
Status: approved design, pre-implementation
Branch: `main` (`ui-kit`)

## The problem

`FileTree` can already narrow a folder — it forwards `filter` to `Tree.filter`, which
matches labels recursively, keeps the ancestors of a hit and forces those branches
open. What it cannot do is let the reader type: there is no box. Today a page that
wants search renders an input of its own, holds the term in its own state and feeds
it back down as `filter`, which is the component's own job done twice, badly, in
whoever's page code got there first.

The kit also already owns the field: [`SearchBar`](../../../react/src/components/SearchBar.tsx)
— debounced input, clear button, leading glyph, `loading`, five variants. The
question is only how a *component* hands an embedded component's knobs to a page,
and [`FilterBar`](../../../react/src/components/FilterBar.tsx) already answered that:
`searchProps` spread last over its own defaults, plus a `showSearch` switch, and a
`Search` icon button that expands the field when the bar is too tight to carry it
permanently.

So this is not a new component. It is `SearchBar` living inside `FileTree`'s header,
with the props table open.

## Decisions taken in the design conversation

| Question | Choice |
| --- | --- |
| What does the term find? | The current folder, **recursively** — `Tree.filter` verbatim. Not whole-tree find with jump-to-result, not direct children only. |
| Where does the field live? | A `Search` trigger at the end of the toolbar; the field on a **row of its own** below the header, only while open. |
| How are its properties exposed? | **One `searchProps` passthrough**, spread over FileTree's defaults, typed `Omit<SearchBarProps, "onSearch">`. |
| Bar vs the page's `filter`? | **One axis.** While the bar holds a committed term, that is what filters; an empty bar leaves the field to `filter`. |
| Re-rooting? | The term **survives** it — up, entering a folder, a quick link, a typed path. The field stays open showing what is filtering. |
| Empty because of the search? | **Says so** — a separate message from "this folder is empty". |
| When does a term take effect? | **Enter commits.** Clearing releases instantly. `autoSearch` ships `false`. |
| Where does the code live? | Term state in `FileTree`; the expanded field a module-level unexported component beside the file's other private pieces — the `TagStrip` shape in `Tree`. |

## API

Five props, grouped in `FileTreeProps` next to `filter`:

```ts
/** Puts the Search trigger at the end of the header toolbar.
 *  @default false */
showSearch?: boolean;
/**
 * Accessible name of that trigger. FileTree names every control it renders —
 * `upLabel`, `pathLabel`, `headerAriaLabel` — and the search button is one more.
 * @default "Search this folder"
 */
searchLabel?: string;
/**
 * Forwarded to the embedded `SearchBar`, spread *over* the defaults FileTree
 * ships — `placeholder`, `variant`, `fillTone`, `size`, `color`, `leadingIcon`,
 * `debounceMs`, `autoSearch`, `disabled`, `loading`, `shouldClear`, `className`
 * are the page's to set. `onSearch` is withheld: it is the wire into
 * `Tree.filter`, and `Omit` makes reaching for it a type error rather than a
 * silent fork in who owns the term.
 */
searchProps?: Omit<SearchBarProps, "onSearch">;
/**
 * What the folder shows when the term matches nothing — a different fact from
 * "this folder has no children", and the reader is entitled to be told which.
 * @default "No matches in this folder"
 */
searchEmptyMessage?: ReactNode;
/** Reports the term as it *commits* — Enter, or a clear. Not a keystroke tap. */
onSearchTermChange?: (term: string) => void;
```

`SearchBarProps` is already in the public barrel, so `Omit<…>` is usable by a page
without reaching into `src`. Nothing new leaves the barrel.

### The spread, in order

```tsx
<SearchBar
  size={size === "sm" ? "xs" : "sm"}
  color={tone}
  placeholder={searchLabel}
  autoSearch={false}
  {...searchProps}
  onClear={handleClear}
/>
```

What FileTree owns is set **before** the spread, so the page overrides it; what the
page owns is set **after** it, because the page's clear is chained inside ours and
not replaced. `placeholder` defaults to the trigger's words — one phrase names both
the button and the field, and a page renames both or overrides either.

## Geometry

The header is one tight row today — `↑  ▸ src/components  [home] [etc]` — at `h-9`
(`h-8` at `sm`), where the chips already lose letters to the path before anything
else does. It is not getting a text input inside it.

**At rest** the toolbar gains one button, last after the chips: the `Search` glyph
on `CONTROL_REST` at `tokens.button`, the same treatment as the up button, with
`aria-expanded={open}` and `aria-controls` pointing at the field row.

**Open**, the sibling row between the toolbar and the tree viewport shows itself, and
focus moves into the field:

| Token | sm | md |
| --- | --- | --- |
| row | `shrink-0 border-b … px-1 py-1.5` | `shrink-0 border-b … px-1.5 py-2` |
| row, closed | `hidden inert` — mounted, not rendered | same |
| field `size` | `"xs"` | `"sm"` |
| field `color` | `tone` | `tone`, unless `searchProps.color` says otherwise |

The row **stays mounted** while closed, `hidden` and `inert` — `FilterBar`'s own
contract for its search region, for its own reason: unmounting `SearchBar` drops what
the reader typed just because the field went away. Keeping it mounted also means
`aria-controls` names an element that exists, and that closing the field is hiding
it, not forgetting it: reopen and the draft is exactly where it was, with the term
still committed and still filtering.

The row lives **outside** the `role="toolbar"` element on purpose: a toolbar owns a
roving keyboard contract, and a text input inside it is a widget that wants its own
tab stop. It is a sibling of the toolbar, above the scrolling viewport, so it is
`shrink-0` like the header and never scrolls away.

Opening focuses the input, the same effect shape the address bar uses for
`editingPath`. The trigger is the only thing that closes it.

`locked` does not reach the search. The lock darkens every *move* the component can
make on its own — up, quick links, the address bar — and filtering is a read, not a
move: it never changes what the reader is looking at, only how much of it is on
screen. `searchProps.disabled` stays the page's lever.

## Two wires: Enter commits, clearing releases

`autoSearch` ships `false`, which deletes the only wire that used to fire while
typing. After it, the term moves on exactly two:

1. **Enter** — `SearchBar`'s own `handleKeyDown` calls `triggerSearch`, abort
   controller included, and FileTree stores what it is handed.
2. **Clear** — the ✕ button, or Escape, empties the input and fires `onClear`. That
   is why `onClear` has to be FileTree's to wire: with `autoSearch` off the debounce
   effect returns early, so without it the box would look empty over rows that are
   still filtered. Ours resets the term and then calls the page's.

The consequences worth naming:

- `onSearchTermChange` reports the **committed** term, at the same two moments. A
  callback that fired per keystroke while nothing filtered would be a name that
  lies.
- The trigger's filled "a filter is live" state follows the committed term too.
  Typing is quiet; Enter is what lights the button.
- A page that wants live narrowing back is one `searchProps={{ autoSearch: true }}`
  away, and `debounceMs` means something again only in that mode.
- Escape therefore clears and stays open — `SearchBar` returns focus to its own
  input on clear, and closing while doing that would drop focus on the floor.

## One filter axis

```ts
const committed = term.trim();
const effectiveFilter = committed ? term : filter;
```

`effectiveFilter` is what reaches `Tree`. `Tree.filter` already trims, lowercases,
matches recursively, keeps the ancestors of a hit and forces those branches open, so
a file buried in a closed subfolder surfaces itself with no second matching
implementation anywhere — which is the whole reason this reuses the prop instead of
pruning `items` in `FileTree` and reinventing expansion.

Because the bar and `filter` are the same axis, the `filter` prop's doc comment gains
one sentence: while the bar holds a committed term it is the term that filters, and a
page that genuinely wants both pre-prunes `items` itself.

The empty state splits on one fact FileTree already knows without any matching:

- `rows.length === 0` → the page's `emptyMessage`. The folder has nothing, term or
  no term.
- rows exist and nothing survives → `searchEmptyMessage`. Only ever passed while a
  term is committed, and `Tree` renders the empty block only when it has truly
  rendered no rows — so the two messages can never be swapped.

A matched row keeps everything it wore: pills, tone, `tagPlacement`, file-type icon.
Placement and filtering are orthogonal, and the row is the same component either way.

## Playground and docs parity

The docs tests are the enforcement, so they get stated up front:

- `FILE_TREE_PROPS` gains a row for **each** of the five props — the test compares
  the table against the keys of `FileTreeProps` exactly.
- Playground controls: a `showSearch` toggle in the **header** group; `searchLabel`
  and `searchEmptyMessage` as text fields in the **names and empty folders** group,
  both gated on `showSearch` — a control for a field that is not on screen would
  print an attribute that changes nothing. Each control ships at the value the
  component ships, which the snippet test checks by reading the destructure.
- **No** control for `searchProps` and none for `onSearchTermChange`: an object and a
  callback are not honest attributes in the Code view, and `printedAttributes()` must
  stay a subset of the documented props.
- A new `examples/FindInFolder.tsx`, registered in `FileTreePage.tsx` beside the
  others: a folder where the reader sees Enter-to-search at work, a field wearing
  `fillTone`, and a page that counts what the term matched through
  `onSearchTermChange`.
- The `filter` prop's table row is reworded for the one-axis rule, and the header
  section's description says where the trigger sits and why the field is not in the
  toolbar.

`Tree` gets no new control and no docs change: it already has `filter`, and this
feature does not touch it.

## Testing

`FileTree.test.tsx`, a `FileTree — search` describe:

1. No trigger at all unless `showSearch` — the default tree is byte-identical to
   today's.
2. The trigger carries the accessible name, `aria-expanded="false"`, and an
   `aria-controls` that resolves even while the row is closed — the row is mounted,
   just `hidden` and `inert`, and its input is unreachable.
3. Clicking it opens the row, focuses the input, and the input's placeholder is the
   trigger's phrase by default.
4. Typing alone filters nothing — the rows are untouched until Enter.
5. Enter filters: the folder shows the match, a closed subfolder's match surfaces
   with its branch forced open, and non-matches are gone.
6. Clearing (✕ or Escape) restores the whole folder at once.
7. The page's `filter` answers while the bar is empty and yields to a committed term.
8. The term survives a re-root — entering a folder keeps both the term and the open
   field, and the new folder is filtered by it.
9. Closing the field with the trigger keeps the uncommitted draft and the committed
   term alike: reopening shows the draft, and the rows are still filtered.
10. `searchEmptyMessage` answers "children exist, none match"; `emptyMessage`
    answers "no children" — and each stays out of the other's way.
11. `searchProps` overrides actually override: `placeholder`, `size`, `variant`, and
    `autoSearch: true` narrowing on typing.
12. `locked` leaves the trigger and the field live.
13. `onSearchTermChange` fires on Enter and on clear, and never per keystroke.
14. The trigger carries its filled state only while a term is committed.

`Tree.test.tsx` must pass untouched — it is the proof the feature needed nothing from
the tree. Gates: both component files green, then the two docs folders, then
`npm --prefix react run lint`. Every class the row and the trigger need is a literal
in the source, so Tailwind sees it; no arbitrary value beyond what the file already
uses.

## Out of scope

- Finding across the whole tree below `topId`, with results listed by path and
  jumping the reader to them. That needs its own matching pass and a result row; it
  is its own feature.
- A `value`-controlled field. `SearchBar` is uncontrolled by design — `initialValue`,
  no `value` — and a field that drifts from the page's string is worse than one the
  page does not own.
- Type-to-search: a letter pressed while the tree holds focus opening the field with
  that letter.
- Matching `trailing` tag labels, searching file contents, server-side search (the
  page still has `filter` and its own box for that).
- New i18n keys. `FileTree`'s strings are English prop defaults — `upLabel`,
  `pathLabel`, `headerAriaLabel` — and `searchLabel`, `placeholder` and
  `searchEmptyMessage` follow that; `SearchBar` handles its own catalogue internally.
- A `SearchBar` change: no new prop, no touched input. The field's accessible
  name is solved inside `FileTree` instead — the row wraps the field in a
  `<label>` carrying an `sr-only` span, because a placeholder-only input
  computes to no name at all and a hint that vanishes under the reader's first
  keystroke is not a name. `FilterBar` renders `SearchBar` with a placeholder
  alone and keeps that gap today; the same two lines would close it there.
