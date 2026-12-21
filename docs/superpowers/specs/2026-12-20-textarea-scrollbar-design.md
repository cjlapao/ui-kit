# Textarea scrollbar — the field wears the kit's format

Date: 2026-12-20 · Status: approved · Scope: React kit only (Textarea family
stays React-only) · Depends on: none (ships second, after `onSend`)

## The ask

When the field scrolls — past `maxRows` under `autoGrow`, or inside any
height-constrained field — its scrollbar should be **the same format the kit
uses on `ScrollArea`**, not the OS chrome. `ScrollArea` does not style the
native bar: it hides it (`[scrollbar-width:none] [-ms-overflow-style:none]
[&::-webkit-scrollbar]:hidden`, `ScrollArea.tsx:477`) and paints its own
overlay thumb — `w-2.5` lane, `p-[3px]`, `rounded-full bg-neutral-300
dark:bg-neutral-600`, hover-darkens, opacity-fade on `data-[state=hidden]`
(`BAR_BASE`/`THUMB_BASE`, `ScrollArea.tsx:119-122`). Nothing else in the kit
reuses those constants; the thumb math (`ThumbMetrics`, :124-130, computed
at :215) and the drag trio (:362-418) are `ScrollArea`-private. "Same
format" means sharing them, not retyping them.

## Decisions

### No new prop — look, not API

`Textarea` shows the kit's vertical bar whenever the field actually scrolls
(`scrollHeight > clientHeight`, the same re-check triggers `useAutoGrow`
uses: scroll, resize, value change, mount). Steady while scrollable — the
shape of `ScrollArea`'s own `always` rung, bar and thumb visually identical.

- **Rejected: gesture-fade like `auto`.** Full sameness would drag the
  hover/scroll-timer visibility machinery onto every Textarea, for a bar a
  composer user mostly needs while staring at the ceiling row. (User's call,
  offered explicitly.)
- **Rejected: wrapping the field in `<ScrollArea>`.** A `<textarea>` scrolls
  inside its own box, not a wrapper's; the wrap gets a bar that scrolls
  nothing — a fake component.
- **Rejected: native `scrollbar-color`/`scrollbar-width`.** Explicitly not
  the ScrollArea format (the kit hides native bars everywhere else) and
  paints differently per engine.
- **Rejected: a `scrollbar`-style prop** (`"native" | "kit"`). Nobody asked
  for the native bar back; when nobody can opt out, the option is a lie in
  the types.

### Extraction, then adoption

One internal shared module (`react/src/components/scrollbarKit.ts`, not
exported from the barrel) owns the format in **one** source of truth:

- `HIDE_NATIVE` — the hide-the-native-bar class string (`ScrollArea:477`'s
  exact bytes),
- `BAR_BASE`, `THUMB_BASE` (:119-122 verbatim),
- `type ThumbMetrics`, `FITTING_THUMB`, and the pure `thumbMetrics()` math
  (:215's arithmetic, same rounding),
- `useThumbDrag(scrollerRef, trackRef, axis)` — the pointer trio (:362-418):
  `startDrag` captures the pointer, `moveDrag` maps track position back to
  `scroller.scrollTop`/`scrollLeft`, `endDrag` releases.

`ScrollArea` refactors to consume them with props, DOM and behaviour
**byte-identical** — its existing suite, unchanged, is the proof. No
`ScrollArea` prop, slot, class or test moves.

### The field's bar

- Rendered inside the wrapper `div` that already holds the `<textarea>`
  (`Textarea.tsx:338`) as a sibling after it — no new container in the DOM.
  The wrapper gains `relative` only while the bar is mounted, so a field
  that cannot scroll renders today's exact bytes (the twin stays byte-equal).
- Bar: `BAR_BASE` + the vertical lane classes (`right-0 top-0 h-full w-2.5
  flex-col border-x border-transparent p-[3px]`), `data-slot="textarea-scrollbar"`,
  thumb `data-slot="textarea-handle"`, `data-state` `visible`/`hidden` —
  the `scrollarea-*` vocabulary, field-named. `aria-hidden="true"`,
  `role="scrollbar"`, `aria-orientation="vertical"`, `aria-controls` →
  the textarea's id, `aria-valuenow` → thumb ratio × 100. Same reasoning as
  `ScrollArea`'s comment at :511-518: a role nothing keyboard-operates is
  announced but unusable, so AT hands it off; the pointer affordance is
  unchanged. The thumb answers **pointer drags only, never the keyboard** —
  caret movement is the textarea's own keyboard business.
- While the bar is mounted, the textarea also gets `HIDE_NATIVE` — the two
  are one state, applied together and removed together. A field that cannot
  scroll has no bar to make room for and pays nothing.
- Scrolling itself stays completely native: wheel, touch, caret keys drive
  the real (now invisible) scrollbar; the thumb only reads it and drags it.
- **Vertical only.** A textarea wraps; horizontal overflow is not a real
  field state. If one ever appears (a page forcing `white-space: pre`), its
  native bar stays native — said out loud, not papered over.

### Tracking

A small internal `useFieldScrollbar(ref)` (in `hooks/`, like `useAutoGrow`)
watches the element on the triggers `useAutoGrow` already uses (scroll
listener, `ResizeObserver`, `deps` for value/defaultValue, measure on
mount) and reports `{ scrollable, thumb }`. It is **active always** — an
ordinary field pays one ResizeObserver and a passive scroll listener, and
answers "no bar" — and it never writes to the element except through the
drag handler. `useAutoGrow` is untouched; two observers on one node is
honest, and fusing a height writer with a scroll watcher would mix two
reasons to change in one hook.

## Public API

None. `TextareaProps` does not move. The API change is in `scrollbarKit`'s
existence, which is internal.

## Docs & playground

- The page's `autoGrow` prose says the truth: past the ceiling the field
  scrolls **with the kit's own bar — the `ScrollArea` format**, and the
  native one is hidden while it does.
- The growth caption's claim gains the same sentence (caption claims are
  asserted by the preview test, so the test asserts the new truth).
- No playground field: nothing to toggle.

## Tests

- `ScrollArea.test.tsx` — **unchanged and green**: the extraction proof.
- `Textarea.test.tsx` — with `scrollHeight` stubbed past `clientHeight`:
  bar present, `data-state="visible"`, textarea carries `HIDE_NATIVE`;
  fitting field: no bar, textarea class byte-equal to the twin baseline,
  wrapper has no `relative`.
- Drag: pointer-down/move on the handle writes `scrollTop` (the idiom
  `ScrollArea.test.tsx` already uses).
- Preview test: the caption's scrollbar sentence is asserted; the
  native-bar claim holds.
