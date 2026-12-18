# Toast `maxWidth` — a deck that sizes to what it has to say

Date: 2026-12-02
Component: `ToastViewport` (react/src/components/Toast/)
Status: approved, in implementation

## The ask

`ToastViewport` has one size lever, `width`, and it is a *fixed* one: the corner
column is 18.75rem wide and every card is `width: 100%` of it. A two-word
"Saved" therefore wears the same 300px slab as a three-line incident report, and
the only way to make a toast narrower is to pick a narrower number and make
every toast in the deck pay for it.

Add `maxWidth`: a ceiling the deck sizes itself against. Content smaller than
the ceiling shows smaller; content larger than it stops at it and wraps.

## Two decisions, and why

**One column, not N cards.** A deck is one column with cards pinned to a corner
— that is what the collapsed clamp, the peek strips and the `scale()` fan-out
all assume. Letting each card shrink-wrap its own content is the cheaper
implementation, and it is wrong: a short card behind a long one leaves a ragged
edge hanging out of the deck, visible in expanded mode and in every peek strip.
So the *column* shrinks to its content, and the cards keep filling it. The
invariant "every card is 100% of the column" survives this feature untouched,
which is the reason the deck's geometry needs no changes at all.

**`width` becomes the floor.** `width` defaults to 18.75rem, so a rule as simple
as "clamp the column to `min(width, maxWidth)`" would never produce a card
narrower than 300px and the feature would be decoration. The rule that does
work, and reads like CSS:

- `maxWidth` absent → today, byte for byte. `width` defaults to
  `TOAST_DEFAULT_WIDTH`, nothing is measured, no extra layout flush.
- `maxWidth` present → the column is content-sized. `width` keeps its meaning
  as a length but loses its default: pass it and it is the floor, omit it and
  there is no floor, so a two-word toast really is a two-word card.

That is the `min-width`/`max-width`/`width: fit-content` idiom, so
`<ToastViewport width="20rem" maxWidth="34rem" />` says what it looks like:
never narrower than 20rem, never wider than 34.

## Why the number cannot come from CSS

A fixed-position container whose children are all `position: absolute` has no
in-flow content to shrink-wrap around: `width: auto` on it is 0, and the cards'
`width: 100%` would then be 0. `fit-content` needs something in flow, and the
deck cannot put anything in flow — the whole stack is absolutely positioned
against the corner, which is how a card leaves while the deck behind it reflows.

So the widest card's natural content width has to be measured, the same way the
kit already measures the ActionsReserve pool: no formula in JS could know the
font, the letter-spacing, the gaps, the padding, the glyph box and the close
button, and no CSS selector can express `max(…)` over N *absolutely positioned*
siblings. One number comes from the browser; CSS keeps doing the clamping.

## The measurement

`ToastMessageCard` already has a measuring pass that flashes `height: auto` on
the root to read a height the collapsed deck would not show it. `maxWidth` adds
a sibling reading, gated on a new `measureContentWidth` prop so a viewport that
never asks for it pays nothing:

```
height: force `height: auto`, read the rect, restore   — at the current column
width:  force `width: max-content`, read the rect, restore to ""
```

**Two reads, never one.** Forcing `max-content` also changes how the copy wraps,
and so the height it produces. The deck's offsets, its collapsed clamp and
`--kt-front-height` are all fed by that height, and they must keep describing the
card as it actually stands in its column — not as it would stand unwrapped. So
the two readings happen in their own pass each, and the width pass reads only a
width. Rounding is up, per `ActionsReserve`: a column a hair too generous is
invisible, one a hair tight is a clipped word.

The width belongs to the column, not the card, so it is reported to the viewport
alongside the height (`onMeasure(id, height, width)`), kept in a `widths`
registry beside `heights`, and pruned by the same effect that prunes heights
when messages leave the store.

`deriveColumnWidth(messages, widths)` is the one new piece of arithmetic, and it
is pure:

- the max over every card still **on screen**, which includes a *removing* one.
  The deck's own precedent is that a card mid-exit keeps the geometry it started
  with (`deriveStack` freezes its offset the same way), and a card that is
  `width: 100%` of the column has to be paid for or it squeezes its own copy
  while it flies away — re-wrapping mid-flight is exactly what the exit rules
  exist to prevent. The registry prunes it with the message, so holding it costs
  nothing past the exit window;
- cards hidden by `limit` **do** count. They are waiting their turn at the
  corner, and a column that widens the moment they surface is worse than one
  that was already ready for them;
- `null` when nothing has measured yet, which is the signal to hold the column
  at its floor rather than guess.

## What lands on the container

`maxWidth` absent — exactly today:

```
style = { width: "18.75rem", zIndex, … }
```

`maxWidth` present — the measured content width, clamped by CSS:

```
style = { width: "<measured>px", minWidth: width, maxWidth, zIndex, … }
```

`maxWidth` is never parsed, so it stays any CSS length: `"30rem"`,
`"min(92vw, 34rem)"`, `"none"`. `min()` in JS would have had to understand
those strings; `min-width`/`max-width` in CSS already do.

`ToastBreakpoints` grows to `{ width?: string; maxWidth?: string }`. The style
emitter is already generic over the entries and appends `!important`, so within
one breakpoint `width` pins the column and `maxWidth` caps it, which is what a
phone needs: cap the deck at 92vw rather than pin it there.

## It settles, and it does not loop

`max-content` does not depend on the width available, so the reading a card
reports is the same before and after the column changes. The sequence is: cards
mount and report → the column takes the max → the copy re-wraps at the new
width → the `ResizeObserver` on the content reports a corrected *height* → the
deck re-offsets. Then nothing changes and reporting stops, absorbed by the
registry's existing `prev === next ? prev : next` guards.

jsdom hands back zeros, so the `> 0` guards keep both registries empty and every
existing assertion about the container's inline styles still sees today's output.

## Not doing

- **No JS-side clamping against `maxWidth`.** It is a CSS length, not a number.
- **No per-card widths**, and no theme constant for the ceiling: `maxWidth` is
  opt-in, and `TOAST_DEFAULT_WIDTH` stays the never-break anchor the Alert spec
  pinned it to.
- **No change to `styles.css`.** The cards stay `width: 100%` of whatever the
  column is; the deck's state machine is not this feature's business.

## Tests

- `deriveColumnWidth` — max over the deck, removing cards ignored, hidden-by-
  `limit` cards counted, empty/unmeasured → `null`.
- Container styles with `getBoundingClientRect` stubbed: fit mode publishes the
  measured `width` in px, `min-width` only when `width` was passed, and
  `max-width` verbatim; no `maxWidth` → the fixed column, no `min-width`,
  no `max-width`, and no second measurement pass taken at all.
- A `max-width` breakpoint reaches the scoped `<style>`.
- The snippet prints `maxWidth="…"` only once the reader moves it, and the field
  is a name the `ToastViewport` props table has a row for.
