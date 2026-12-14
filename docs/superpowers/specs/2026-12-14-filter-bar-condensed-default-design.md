# FilterBar — a bar that spends nothing until a filter exists

**Date:** 2026-12-14 · **Component:** `react/src/components/FilterBar.tsx` · **Status:** approved by CJ

## Why

The bar pays for three pieces of ornament before a single filter is applied: a divider, a funnel glyph,
the word **"Filters"**, and a grey line reading **"No filters applied"** — roughly 180px of a 560px bar
and, in one-row mode, the room the chips were promised. None of it tells a reader anything the group's
own accessible name (`aria-label="Filters"`) does not already say, and the empty message states the
obvious in the loudest tone available.

The bar should start as a search field with an *Add filter* button, and earn its filter furniture one
piece at a time — the glyph when there is something to look at, the word only if the caller asks for it.

## The rule

Everything hinges on one condition, already in the component for the scroller's sake:

> **the row has content** — a chip exists, *or* an inline text filter sits in the row.

| piece | nothing applied | row has content | `showFilterLabel` |
|---|---|---|---|
| divider between search and filters | — | present | present |
| funnel glyph | — | **present** | present |
| the word "Filters" | — | — | present |
| "No filters applied" | `sr-only` + `role="status"` | not rendered | painted, today's grey line |
| bar height | unchanged | unchanged | unchanged |

Consequences, all deliberate:

- The glyph is the *marker of a row that has content*, not the label's decoration. A bar whose only
  filter is an inline text field shows it: that field is filter content, and it is the same condition
  that decides `data-fb-row="content"` in one-row mode.
- Nothing shifts while the row is empty; the first chip brings the glyph and the divider in one commit,
  and removing the last chip takes them back the same way.
- The empty message is hidden, not deleted. `role="status"` keeps "No filters applied" spoken when the
  last chip is dropped, which is the moment the information is actually worth hearing — and costs no
  pixel, which is the point of the exercise.

## API

No new prop. Two existing defaults/meanings move, and nothing else changes.

- **`showFilterLabel` now defaults to `false`.** It is the word, the grey line and the divider as a set:
  passing it back gives the bar exactly as it is today, glyph and word and message included. It is the
  escape hatch, and it is documented as such — one prop, one meaning ("give me the caption").
- **`showEmptyState` keeps its `true` default** — the message still renders, now `sr-only`. `false`
  removes it from the DOM entirely, as it does today, for a caller who wants a reader to hear nothing.

A consequence for the scroller: `rowHasContent` today counts `showEmptyState`, because the message was a
painted child of the row. A `sr-only` child is not content, so the floor now counts only what is painted:

```ts
const rowHasContent = chips.length > 0 || inlineTextFilters.length > 0 || (showEmptyState && showFilterLabel);
```

`showEmptyState` leaves the publish effect's dependency list with it, since switching the message can no
longer change the row's width.

The predicates, in the one place they are read:

```ts
const showGlyph = showFilterLabel || chips.length > 0 || inlineTextFilters.length > 0;
// divider: showSearch && showGlyph · word: showFilterLabel · message: sr-only unless showFilterLabel
```

The caption span gains `data-fb-caption` so the stylesheet, the contract test and the QA probe can name
the thing without matching on its text.

## Files

| file | change |
|---|---|
| `react/src/components/FilterBar.tsx` | the two predicates above; caption span (471) split into glyph + word; message span (415) `sr-only` unless labelled, `role="status"` always; `rowHasContent` (384) and the effect's deps (405) |
| `react/src/components/FilterBar.css` | `sr-only` is the kit's existing convention (`Button`, `FileTree`), already in `dist/index.css`, so it costs no rule — but `.fb-filters` gained `flex-wrap: nowrap` in scroll mode, found while measuring this change (below) |
| `react/src/components/FilterBar.test.tsx` | five new tests (below) + adjust the ones that lean on the old default |
| `react/demo/src/kit-docs/components/filter-bar/filterBarPlayground.ts` | `showFilterLabel` field `default: false` |
| `…/filterBarFixture.ts` | `showFilterLabelOf = state.showFilterLabel === true` (was `!== false`) |
| `…/filterBarStage.ts` | `chipClause`'s two lines about the heading and the empty message now describe what is on screen |
| `…/FilterBarPage.tsx` | the props row (101) and the anatomy line (360) — the word is opt-in, the glyph follows content |
| `…/filterBarPreview.test.tsx` | the assertions that expect a visible "Filters" / empty line |
| `.qa/filterbar-overflow-qa.mjs` | the empty-row scenario no longer has to switch the message off to empty the row |

Untouched on purpose: `BacklogTable.tsx:224` already passes both flags explicitly and keeps its current
look; the one-row scroll layout's fade and its arrival behaviour are unchanged; no prop is added, so
no new way to say the same thing exists.

**Found while measuring it.** The probe compares the row's left edge with the caption painted and without.
The edges did not move at all — because `.fb-filters` kept the wrapping layout's `flex-wrap: wrap`, the row
was placed by its *hypothetical* width: too wide to sit beside the caption, it dropped to a second line
underneath it and the bar grew a row instead of narrowing one, `data-fb-row` and the height steady while it
did (500px of chip row where 42 was meant to be). `flex-wrap: nowrap` on the scroll-mode region is the fix:
the row is free to shrink to its 4rem floor and the caption stays at its head, which is what the mode has
always claimed. The probe now also measures which of the region's children fall outside the row's own band,
because a stable height is only evidence of one row if the caption is *beside* it.

Two more findings came off the same stage afterwards, in dark mode, from the consumer's side of the screen.
A `//` comment sat where a JSX child belongs — JSX has no line comments, so React rendered the three lines
as a text node and the bar shipped its own source as copy beside the chips. That anonymous flex item was also
the "500px of chip row" above: a paragraph that long in a row that refuses to wrap spends its *height*. And
`nowrap` alone had traded one lie for another — chips are flex items, `0 1 auto` with `max-width: 100%`, so
given a window narrower than the row they shrank instead of the row overflowing, down to 22.6px of first
letters; the row never overflowed, so the `ResizeObserver` writing `data-fb-scroll` never fired. The row is
`width: max-content` with its items `flex: 0 0 auto; max-width: none`, and the region clips what it cannot
seat, because a 31px region holding 136px of pinned furniture had been laying chips across the Add filter
button. See `fix(filter-bar): the row scrolls, it does not squeeze`.

## Tests

Unit (`FilterBar.test.tsx`), beside the tests the suite already had:

1. *says nothing about filters until one is applied* — no "Filters" text, no `[data-fb-caption]`, no
   divider; the message is in the DOM, `role="status"`, carrying `sr-only`.
1b. *the message belongs to the reader, not the eye* — `role="status"` and `sr-only` together, and
    `showEmptyState: false` takes it out of the DOM altogether.
2. *brings the glyph with the first chip* — `[data-fb-caption]` appears with a chip and holds no text;
   the divider appears beside it.
3. *`showFilterLabel` gives the old bar back* — "Filters" text present, message painted
   (`text-neutral-400`, not `sr-only`), divider present with nothing applied.
4. the inline text field counts as content: glyph with a text filter and no chips.

Docs (`filterBarPreview.test.tsx`): the stage's empty and heading clauses track the new default, and the
snippet test's condensed call site still renders nothing for the caption.

Then, in order: `npm run lint` · unit · docs tests · `.qa/filterbar-overflow-qa.mjs`, which must report the
same height at every chip count, `data-fb-row="empty"` for a row with nothing applied *without* the message
being switched off, no child of the filters region outside the row's own band, and — the economy this
change is for — a row whose left edge sits some 46px further left than with the caption painted. A
before/after screenshot of the live stage is the evidence attached to the implementation commit.

## Out of scope

- The `FilterBar.tsx:NNN` citations in the docs prose, already adrift from the uncommitted `showAddFilter`
  work and validated by nothing.
- Any change to how chips, the menu, or the result count look.
- `Learnings.md`, which carries CJ's uncommitted edits.
