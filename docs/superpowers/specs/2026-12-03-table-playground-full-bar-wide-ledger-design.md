# Table playground — the whole command bar, and a ledger wide enough to scroll

Date: 2026-12-03
Component: docs playground (`react/demo/src/kit-docs/components/table/*`), probe fixture (`react/demo/probe/hscroll.tsx`)
Status: approved, in implementation

## The ask

The Playground shows a tidy six-column ledger with no bar at all, so the two
things worth exercising on a table — the header command bar with its column
selector, grouping menu, pin menu and resize handles, and a horizontal scroll
long enough to feel — are both switched off by default. The reader arrives at
the page, sees a small static grid, and has to find four separate toggles in
the control list before the component looks like the thing they came to
evaluate. Add the full bar and enough columns to overflow the card, in both the
docs Playground and the measurement probe, from one fixture.

## Four decisions, and why

**The bar is on because its defaults are on, not because a master switch
forces it.** `headerTitle` gets a caption (`"Service ledger"`), and
`headerActions`, `showColumnSelector`, `groupable`, `userStickyColumns` and
`resizableColumns` flip to `default: true` in place. A shadowing "whole bar"
toggle was the tempting shape and it is the wrong one: `plainProps` prints a
prop only when it differs from its default, so five fields still holding
`false` while the card shows six buttons would make the Code view print
nothing about a bar that is plainly on screen. Flipping the defaults keeps the
contract intact for free — everything on screen prints, and flipping one off
makes it vanish from the snippet as it always did. `footer` stays off: a footer
is not a command.

**Two named column sets, so the snippet keeps telling the truth.** `columns` is
always printed, and today it is printed as the literal `columns={COLUMNS}`;
a default-ON wide table would then claim six columns while showing twelve. The
fixture gains `WIDE_COLUMNS` beside the existing `COLUMNS`, and `tableCode()`
picks the constant name from the new `wideTable` toggle — `columns={WIDE_COLUMNS}`
or `columns={COLUMNS}` — with `columnsLiteral()` printing the six extra
definitions only while wide. `COLUMNS` keeps its name: renaming it
`CORE_COLUMNS` touches eight call sites to buy nothing, since
`columns={WIDE_COLUMNS}` beside `columns={COLUMNS}` reads clearly enough.

**Wider rows are derived, not typed out.** `LEDGER` is 31 hand-written
positional tuples and the paging, infinite-scroll and later-page fixtures all
build on it; making every caller carry eight more fields would be churn with no
upside. So `widen()` synthesises the new fields deterministically from the row's
own `id` (`hashOf(id) % …`, pure), and the Ledger always passes `data.map(widen)`
and types the table `Table<WideRow>`. Both column sets then share one generic,
and paging, `rowKey` and row selection never learn that anything changed.

**The probe opts in, so every baseline survives.** `hscroll.html` gains
`?bar=1&wide=1`, both defaulting to `0`. The synthetic 14 × 150px columns and
every number recorded in `.qa/table-hscroll-findings.md` — the 2,100px table,
the 1,252px of scroll — stay exactly as they were, and the harnesses gain the
option of measuring the twelve-column table a human is actually looking at.

## The wide columns

Six more columns, ≈870px on top of today's 830px, so ≈1,700px of table against
the playground card's ≈1,134px content box at a 1440px viewport — on the order
of 550px the reader can wheel through. Composition is deliberately mixed, so
that the measurer has something to disagree about rather than a row of
look-alike strings:

| column | width | shape |
| --- | --- | --- |
| `tier` | 110 | `Badge` — gold / silver / bronze |
| `version` | 110 | short mono string (`v4.2.1`) |
| `p95` | 150 | right-aligned number with a `Progress` bar |
| `errorRate` | 120 | right-aligned percentage |
| `lastDeploy` | 130 | date |
| `notes` | 250 | a long sentence, `nowrap: false`, wraps instead of truncating |

All six are `sortable` and eligible for the pin menu; three are `groupable`.
`Badge` and `Progress` are both already in the kit barrel, and `nowrap: false`
matters on its own: a `truncate` cell is a `flex: 1 1 0` span inside a
`min-w-0` flex, which is what made the old `max-content` ceiling read 195px
instead of 542px, and a wrapping cell keeps the widest thing in the table
honest.

## Surface area

`tableFixture.ts` (the `WideRow` type, `hashOf`, `widen`, `WIDE_COLUMNS`,
`columnsLiteral`), `tablePlayground.ts` (six defaults, the `wideTable` toggle in
the `scroll` group, the two constant names in `tableCode`), `TablePlayground.tsx`
(column set choice, `data.map(widen)`, and `wideTable` joins the `Stage` remount
key so resize handles left over from the narrow set cannot haunt the wide one),
`probe/hscroll.tsx` (two URL params).

Tests that move with it: seven `across 6 columns` assertions become twelve in
`tablePreview.test.tsx`, `tableSnippet.test.ts` expects the bar props in the
default snippet and the wide constant name, and any preview test asserting the
bar is *absent* has to clear the caption first — the "waits outside the card"
report is only reachable with `headerTitle` empty and no actions.

## The regression this uncovered, and fixed first

Trying to set this up surfaced a live break in the component itself: wide tables
no longer scrolled sideways at all and painted over whatever sat beside them.
The horizontal-scroll fix taken earlier bounded the *measurement* by the
narrowest ancestor but never bounded the *box*. A chain of shrink-to-fit boxes —
a `width: fit-content` host, a `flex-wrap` row, a `grid` cell, an
`inline-block` — agrees to be as wide as the table asks, and a `min-width: auto`
flex item hands the table's width upward unasked, so the scroller ends up as
wide as its own content and has nothing left to scroll. In the probe,
`fit | inline | grid | flexwrap` at 14 columns all reported
`table=2100 vp=2100 frame=2100 scrollable=0px frameRight=2133` against a
1440px viewport: not a fill, as the matrix called it, but the grid off the edge
of the page. `TableViewport` now *applies* the bound it measures —
`frame.style.maxWidth = ${container}px` before the read — which turns the
overflow back into a scroll, and collapses the chain above it to the same number
so the next pass measures what this one did. `.qa/table-hscroll-overflow-qa.mjs`
is the harness that caught it and the one that keeps it caught.

**And a second one, once the ledger was in place.** With the bar up and twelve
columns drawn, the under-load harness went red on its own shape — 17 backward
steps under a re-rendering host, none of them inside a long task — while every
narrower shape stayed green. Nothing wrote the scroller: the setter, `scrollTo`,
`scrollBy` and `scrollIntoView` were all wrapped and silent, and box, table,
`scrollWidth` and cap were identical either side of the step. The measurement
itself was the thief. To read what the columns want, `measure()` puts both tables
at `table-layout: auto; width: <container>px; min-width: 0`; for the length of
that read the content is no wider than the box, and the layout the read forces
clamps the offset to what the squeezed table can hold — 1041 → 863 in the probe,
960 → 0 on the docs page. The widths go back on the next line; the reader's
position did not. It now travels across the pass and is put back after the widths
are written, in a `finally` so no early exit skips it. Two guards keep it caught:
`table-who-scrolls-qa.mjs` (and the playground harness's "6 host re-renders kept
the view: 0px of give") in the browser, and a `Table` test that emulates the clamp
at the flush the read forces, since jsdom has no layout to give it.

## Out of scope

The two deferred findings in `.qa/table-hscroll-findings.md` — §2, the re-render
cost (400 × 20 cells plus 20 host re-renders at p95 577ms), and §3a, `measure()`
running on every render — plus any change to `Table.tsx` itself, virtualisation,
and the probe's `[data-kick]` host.

## Verification

`table-hscroll-fill-matrix-qa.mjs` (7 wrappers × narrow / wide / narrow+surface,
20 re-renders plus a resize nudge each, verdict per cell), `overflow-qa` at 1440
and 1180 on `/table` and on the probe's six wrappers, the jitter / mirror /
head-tug / header-wheel / remeasure / under-load harnesses, `docs-loop-qa` and
`mount-loop-qa` for idempotence, and the `Table` suites under vitest.
