# Thumb-rung quick wins — `MultiToggle`, `CodeBlock`, `SpeedDial`

Date: 2026-12-16 · Status: implemented · Related:
[`docs/component-mobile-readiness.md`](../../component-mobile-readiness.md) (the
audit these three came from),
[`2026-12-16-picker-formats-design.md`](2026-12-16-picker-formats-design.md)
(the `format` ladder precedent this copies).

## Why these three

The readiness audit sorted 159 entries into "needs a rung", "measures itself but
nobody wrote down what it does at 390px", and "already fine". The three here
came out of the first cut of the P2 table on one criterion: **the geometry they
need at thumb size already exists in the file**, so a rung is a pointer into a
table the component already draws rather than a new set of literals.

| component | what was wrong on a phone | what already existed |
| --- | --- | --- |
| `MultiToggle` | an `xs`/`sm`/`md` group is a 28/32/36px strip — the track height is the hit area, so a thumb aims at less than the 44px floor | `sizeTokens.lg` is `h-11 text-base` — exactly 44px at 16px label |
| `CodeBlock` | the copy action is an `IconButton` at `size="xs"`, a ~24px target, and it is the only control in the card | the header row already holds it; `min-*` beats a fixed `height` in CSS |
| `SpeedDial` | a `circle` fan's item labels are `opacity-0 group-hover:opacity-100` — with no hover there is no label, ever | the non-`circle` types already reveal labels on `expanded`; `SIZE_PX` records what each size row costs |

All three are **silent-default fixes**: a host that asks for nothing gets today's
pixels, and the ladder only moves what the component itself chose.

## Decisions

**1. The rung raises a row of the existing scale; it never invents classes.**
`MultiToggle`'s mobile rung is `sizeTokens.lg`; `SpeedDial`'s is `ButtonSize`
`lg` (48px, per its own `SIZE_PX`). The rung is therefore a lookup into a table
that desktop already draws and tests already cover — which is what keeps a
"mobile view" from becoming a second implementation. A rung that *lowered* a
row (`xl` → 44px) would be the ladder shrinking a control, so `lg`/`xl` are
drawn as pinned on all three rungs in both components.

Rejected: appending `min-h-11` to the track. It works, but it puts a second
height authority beside `sizeTokens`, and the two disagree the first time a new
row is added to the table.

**2. `CodeBlock` uses `min-h-11 min-w-11` on the button, not a bigger `size`.**
The rung is about the area a thumb lands in. Growing the `size` would also
redraw the glyph at a different scale from the block's own type, which is a
look change and not a reach change. `min-height` beats the `height` the `xs`
size sets, so the box grows and the icon stays centred in it.

The row the button sits in is a flex row whose height is its tallest child plus
its `py-2`, so growing the button alone grew the header: desktop's bar is already
44px (an `h-7` `xs` button over `py-2`), and the rung was handing a phone 60px and
a tablet 56px. The rung therefore swaps `py-2` for `py-0` on the row it just grew,
which puts `mobile` back on desktop's 44px — the bar does not move, only the
target inside it — and `tablet` on 40px, the rung's own tighter dressing. A swap,
not an append: `py-0` written after `py-2` in the same class attribute does not
win, because Tailwind orders those two utilities in the stylesheet, not in the
attribute. The first cut shipped without this and the maintainer caught it by eye
— which is worth recording, because class-list equality cannot see a rendered
height and the rung's own tests were green throughout.

**3. `SpeedDial`'s labels are fixed twice: by the rung and by the device.**
A hover-only affordance is a bug on a device with no hover, and a host should
not have to know the ladder exists to avoid it — so `(hover: none)` reveals the
labels regardless of rung, following `ExpandableButton`'s use of the same query
(`ExpandableButton.tsx:637`). The rung is the dependable half: it makes the
behaviour selectable in the playground, assertable in a test, and available to a
desktop-layout host that renders a phone-shaped panel.

Rejected: the media query alone. jsdom cannot reproduce a phone, so a rung-only
fix would be untestable — and a host that pins `format="mobile"` for a
responsive shell would still be waiting on a pointer capability it does not
have.

**4. Nothing is dropped at any rung in these three.**
`StatCard`'s mobile view deletes the subtitle, pill and pager. These components
have no such parts: a segmented group needs every label to be selectable, and a
code block has one job. So all three JSDoc blocks say what the rung *raises* and
state plainly that nothing is trimmed — a documented "no view change" is honest,
an invented one would not be.

**5. `SpeedDial`'s fan geometry follows the buttons it actually drew.**
The rung is applied before `unit` is computed (`SpeedDial.tsx` — the largest
button in play drives spacing). Laying a fan out for 28px buttons and then
rendering 48px ones collides, so `radius` fallbacks and offsets derive from the
raised sizes.

**6. `Menu`'s tiered submenus were reported broken and are not.**
The audit row claimed a tap could not open a tier, read off the
`onMouseEnter` handler (`Menu/Menu.tsx:223`). `activate` at `Menu.tsx:178`
toggles the tier on click and the render at `:233` is gated on `expanded`, so a
thumb already opens submenus. **No change shipped.** The row is corrected in the
inventory instead.

## Public API

Each component gains one optional prop, the theme's ladder, `@default "desktop"`:

```ts
format?: MultiToggleFormat;   // = ComponentFormat; MULTI_TOGGLE_FORMATS
format?: CodeBlockFormat;     // = ComponentFormat; CODE_BLOCK_FORMATS
format?: SpeedDialFormat;     // = ComponentFormat; SPEED_DIAL_FORMATS
```

What each rung draws, verbatim from the three JSDoc blocks:

| rung | `MultiToggle` | `CodeBlock` | `SpeedDial` |
| --- | --- | --- | --- |
| `desktop` | the caller's `size` row, nothing dropped | today's composition verbatim | every button as given; `circle` labels hidden until hover |
| `tablet` | the `sm` row and up | copy button on a 40px box | no button below `md` (40px); labels ride the open state |
| `mobile` | the `lg` row and up — 44px track, 16px label | copy button on the 44px floor | no button below `lg` (48px); labels ride the open state |

Per-item and per-option overrides (`item.size`, `size`) are raised too, never
lowered. `lg`/`xl` are drawn as pinned on every rung.

## Out of scope

`PanelList`'s pointer-drag reorder (the grip answers `ArrowUp`/`ArrowDown` at
`PanelList.tsx:799`, so a pointer fallback can copy proven semantics — but it is
a reimplementation of drag, not a rung), the `Tabs` → `ResponsiveTabs` docs
pointer and the `Toast` width recipe (both docs-only, both still queued), and
`SpeedDial`'s kit-docs page: it has none, so its rung has no playground control
yet. That gap is recorded in the plan as the one rule this slice could not
satisfy.
