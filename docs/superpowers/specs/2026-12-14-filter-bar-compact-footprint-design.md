# FilterBar: a bar as wide as what it holds

**Date:** 2026-12-14
**Status:** approved
**Component:** `react/src/components/FilterBar.tsx`, `react/src/components/FilterBar.css`, docs filter-bar page

## The ask

The bar has only ever been a block. A `div` whose content is a row of controls takes the
width its container offers, so a filter bar above an empty table is 768px of surface around
a 40px search button and one button's worth of actions. Consumers want a second shape: a bar
that starts as the icon cluster it actually needs — the magnifier, the funnel — and spends
container width only when it has something to spend it on. Press Search and it becomes a
search field; apply a chip and it becomes chips. And it has to be visible in the docs, which
means putting the bar inside a container whose bounds are drawn, because an effect about
width is invisible in a container you cannot see.

## What was already there

Measured in the playground (768px stage, nothing applied, `variant="outlined"`), by adding
`w-max max-w-full` to the live root — the cheapest possible probe of whether the layout could
already do this:

| state | full width | `width: max-content` |
| --- | --- | --- |
| nothing applied | 768px | **569px** |
| search pressed | 768px | 768px (capped, wrapped to 118px tall) |
| two chips + the inline field | 768px | 768px (capped, 118px tall) |

It could. The children do not need the container: `.fb-search` is already `inline-flex` and
collapses to its 2.5rem trigger with the field at `width: 0`; the chip row is content-sized;
`.fb-filters` is `flex: 1 1 auto`, which distributes free space it only has when the bar has
free space. `max-width: 100%` is the ceiling, and past the ceiling the existing
`flex-wrap` on the root does the rest. So the missing half was the contract and the demo, not
the layout — which is why this is a boolean and one CSS rule rather than a subsystem.

## The contract

`fullWidth?: boolean`, `@default true`. `true` is today, byte for byte: no attribute, no rule,
no bar that has ever been written moves. `false` writes `data-fb-width="fit"` on the root.

```tsx
/**
 * How the bar spends the width its container offers. `true` (default) fills it.
 * `false` makes the bar as wide as what it holds, up to that width: an empty
 * one is the search trigger and the funnel, and it grows when the search opens
 * or a chip arrives. Past the container the decision stays with
 * `filtersOverflow` — a second row, or the chip row scrolling.
 * @default true
 */
fullWidth?: boolean;
```

Why a prop and not the documented `className` recipe: the promise has to live in the kit's own
stylesheet. A consumer's Tailwind build is under no obligation to emit `w-max` or `max-w-full`,
and the stylesheet contract test can only assert what it can read. `fullWidth` is also the
word the kit already uses for this axis — `Button`, `Checkbox`, `BadgeIcon`, `DropdownButton`
all take it — so `false` is the only new thing a consumer has to learn, and it is the inverse
of the default they already get from those components.

## The rule

Alongside the root's tokens, not buried in the one-row block:

```css
.kit-filter-bar[data-fb-width="fit"] { width: max-content; max-width: 100%; }
```

`max-content` is the same instrument that makes the chip row wider than its window under
`filtersOverflow="scroll"`; here it is pointed at the bar. `max-width: 100%` is what keeps a
compact bar from handing its overflow problem to the page — past the container, the content is
the container's to lay out, and `filtersOverflow` already says how.

Growth needs no code, because growth was never the bar's job: the search's own box goes 40 →
352 when pressed, arriving chips widen the row, and the bar is only as wide as the sum. It
shrinks the same way when a chip leaves. The empty row already gives its floor back
(`.fb-filters-scroll[data-fb-row="empty"] { min-width: 0 }`), so a compact bar with nothing
applied does not carry 4rem of nothing beside the funnel.

Growth is instant, deliberately. `width: max-content` is not an interpolable value, so a
sliding footprint means `interpolate-size: allow-keywords` (Chromium today, other engines
snap anyway) or measuring both widths in JS and animating a `style.width` — a new moving part,
an observer, a resize on every chip arrival, for a change the user causes themselves. The
search's own 40 → 352 transition still runs inside the jump, which is the part that reads as
motion.

## The funnel in a compact bar

`showFilterLabel` off — the default — means no funnel glyph until the row has content: a bar
with nothing applied spends no width naming itself. That economy is right for a bar that is
768px wide and invisible at the right edge; it is wrong for a bar whose whole job is to be a
small, legible cluster. A magnifier beside a dashed button is a toolbar for anything. The
funnel is what says *this is where the filters are*, and it costs 18px and a divider.

So the glyph gains one term, and only the compact bar pays for it:

```tsx
const showGlyph = showFilterLabel || chips.length > 0 || inlineTextFilters.length > 0 || !fullWidth;
```

The full-width invariant from the condensed-default spec stands untouched: nothing applied,
nothing painted, `showFilterLabel` the only way to buy it.

## The docs

The playground's width axis gets a third control, `Width: Fill | Fit`, beside the existing
overflow and stage-width controls — the footprint is a property of the bar, so it belongs where
the other properties of the bar are set.

Then one example section that draws its own container. The effect cannot be inferred from a
bar sitting in a full-bleed page: the reader has to see the box the bar was offered and watch
the bar decline most of it. A container with a visible edge and a label naming its width,
holding `fullWidth={false}`, in the state the request described — nothing applied, the search
unpressed — and it is the reader who presses Search and adds the chip, spending the container in
front of them. Below it, the same bar in a container that right-aligns its contents, because a
bar that hugs its content is also the first bar that can be placed rather than stretched.

## Tests

- **Unit** (`FilterBar.test.tsx`): `data-fb-width="fit"` when `fullWidth={false}`, absent
  otherwise — the default is not a rule applied late, it is no rule at all; the funnel painted
  with nothing applied when compact; the funnel still absent with nothing applied when full
  width, which is the condensed-default invariant re-asserted from the other side.
- **Stylesheet contract** (`styles.contract.test.ts`): the `fit` rule read from the `closure`
  set, in the family of the squeeze rule. A rule deleted by a future refactor is a broken
  promise, not a cosmetic loss.
- **Probe** (`.qa/filterbar-overflow-qa.mjs`, a new `fit` pass): empty footprint under the
  container width, open search at the container, one row under `filtersOverflow="scroll"` with
  the region still reaching its floor rather than squeezing chips, and the footprint back where
  it started once the chips are cleared. The probe is the only place any of this is measured —
  jsdom does no layout.

## Out of scope

No `minWidth` knob: the floor is what the content is, and a second number to guess is a second
number to get wrong. No alignment prop: a bar that hugs its content sits where its container
puts it, and `flex justify-end` already exists. No animation, for the reason above. Nothing
about the menu, the chips' motion, or the skeleton.
