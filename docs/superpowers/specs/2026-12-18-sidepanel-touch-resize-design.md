# SidePanel's resize handle, draggable by finger

Date: 2026-12-18 · Status: approved by the requester before implementation.
Area: `react/src/components/SidePanel.tsx`, a new internal
`react/src/components/internal/useCanHover.ts`, `SidePanel.test.tsx`, the docs
playground, and two lines of `docs/component-mobile-readiness.md`.
Related: [`2026-12-16-thumb-rung-quick-wins-design.md`](2026-12-16-thumb-rung-quick-wins-design.md)
(the `(hover: none)` precedent this copies),
[`2026-12-16-picker-formats-design.md`](2026-12-16-picker-formats-design.md).

## The bug

`SidePanel`'s drag handle binds `onMouseDown` (:647, spread at :1202) and then
listens on `window` for `mousemove` and `mouseup`. A touch does not produce a
stream of `mousemove` events, so a finger that grabs the edge moves nothing:
the drag dies at the first frame. On a phone the panel is fixed at whatever
`width` the host passed.

Two things sit behind that and would still make the handle unusable once the
events were fixed, so they are in scope:

- **The hit area is 12px** (`w-3` / `h-3`, :1214). The kit's own readiness
  audit (`docs/component-mobile-readiness.md:74`) lists exactly this row —
  "mouse drag-resize" — and the strip is well under the 24px any reachable
  target needs.
- **The line that says "this whole edge drags" is hover-only.** The bar is
  `opacity-0 … group-hover:opacity-70` (:851-853). The neutral grip pill does
  paint at rest, so there is *something* to see — a 4×40px bulge in the middle
  of the edge — but a device that cannot hover never learns the rest of that
  edge is grabbable. `Learnings.md` calls this what it is: *an affordance at
  `opacity-0` is not an affordance*.

Scope agreed with the requester: **React's `SidePanel` only.** Vue's
`SidePanel.vue:103` carries the identical mouse-only wiring and is knowingly
left broken; the Vue kit has no thumb vocabulary at all (no `format` ladder, no
`min-h-11` anywhere) so half of this change has nowhere to land there.
`SplitView`'s divider is likewise untouched — `useResizable` is already
pointer-based, and its missing `touch-action` is a separate row on the audit.

## Decision

Make the handle answer one pointer path for finger, pen and mouse, and give it
thumb-sized chrome on the only devices that need it.

### 1. Pointer events, captured, with the gesture handed back to us

`onPointerDown` replaces `onMouseDown`. The move/up listeners stay on `window`
(a touch pointer is implicitly captured to the element its `pointerdown` hit,
so its moves bubble from the handle to the window anyway) and gain a third
member:

| event | today | after |
| --- | --- | --- |
| down | `mousedown` on the handle | `pointerdown` on the handle |
| move | `mousemove` on `window` | `pointermove` on `window` |
| up | `mouseup` on `window` | `pointerup` on `window` |
| cancel | — | `pointercancel` on `window` |
| unmount mid-drag | — | teardown via a ref-held cleanup |

Four details, each of which is a bug rather than a flourish:

- **`pointercancel` is what a finger drag actually gets.** iOS takes the
  gesture when the drag runs into a system edge swipe, and the browser then
  fires `pointercancel` instead of `pointerup`. With no listener for it,
  `isDragging` stays true forever, the panel stops animating (the transition is
  suppressed while dragging, :938-941) and the body keeps `user-select: none`
  plus a `col-resize` cursor. One shared `stop()` serves up and cancel.
- **Explicit capture on the pressed handle**, `setPointerCapture` behind `?.`
  and a try/catch — the same guard `ToastMessageCard.tsx:236` records in
  `Learnings.md`. It buys desktop reliability for free: releasing the mouse
  outside the window currently strands the drag, because the teardown lives in
  `mouseup`, which never fires. With capture, the `pointerup` is delivered to
  the captured element and bubbles.
- **One pointer at a time.** The active `pointerId` goes in a ref and a second
  `pointerdown` arriving while a drag is in flight is ignored. A phone resting
  a thumb on the screen while dragging with a finger would otherwise restart
  the delta from the second contact's coordinates.
- **`e.button !== 0` returns early.** Today a right-drag on the handle resizes
  the panel. `InspectorResize.tsx:63` already refuses it.

`InspectorResize.tsx:62-89` is the model for all four — it is the kit's one
touch-capable edge handle, and this is it applied to the handle that was
missing the treatment.

What does **not** move: the delta maths per `side` and axis (:656-680), the
clamping, the `cursor`/`userSelect` body paint, the keyboard separator
(arrows/Home/End, :809-837), `aria-*`, and the parked-when-collapsed state.
The keyboard contract is already WCAG 2.1.1-complete and a finger does not
need it — it needed the pointer path.

### 2. `touch-action: none`, inline, on the handle

Without it the browser decides a vertical drag near the screen edge is a page
scroll and the panel never sees a second move event. It goes on the handle's
existing `style` object (:861) rather than as a `touch-none` class, for the
same reason `InspectorResize.tsx:89` does it inline: it is a behaviour switch
on one element, not chrome, and it is one less literal to safelist and then
prove in the built CSS. The handle is a *sibling* of the panel (:1187-1194),
never inside a scroller, so no ancestor's `touch-action` intersects with it.

### 3. Thumb chrome, keyed on `(hover: none)`

`useCanHover()` moves out of `SpeedDial.tsx:146` — its second copy, after
`ExpandableButton.tsx:637` — into
`react/src/components/internal/useCanHover.ts`, and both `SpeedDial` and
`SidePanel` read it from there. It is `true` at first paint and corrected in an
effect, which is what keeps the server markup and every byte-identical twin
test on today's desktop class list; a `change` listener covers the mouse that
gets unplugged, and a missing `matchMedia` (jsdom, an old WebView) leaves it
`true`. That last part is why the query is the *polishing* half and the drag
path is the *fixing* half: a device that is never asked about still drags.

`!canHover` changes exactly two things, both on the handle:

| | desktop (unchanged) | no-hover device |
| --- | --- | --- |
| hit strip | `w-3` / `h-3` — 12px | `w-6` / `h-6` — 24px |
| bar at rest | `opacity-0`, `opacity-70` on hover | `opacity-70` |
| grip, rest layer | `opacity-100`, hands over on hover | `opacity-0` |
| grip, tone layer | `opacity-0`, `opacity-100` on hover | `opacity-100` |

- **24px, not the kit's 44px thumb floor.** `min-h-11` is what a *discrete
  control a user aims at* must reach. This is an edge strip that already spans
  the full height of the panel along its axis, so aiming along that axis is
  free; the only hard dimension is the depth a thumb must land in, and 24px is
  the WCAG 2.5.8 minimum for it. 44px would lay an invisible grab band 44px
  deep over the content gutter beside the panel — wider than the roomiest
  `inset` gap (`INSET_GAP.lg`, :71-79), so it would reach past the panel's own
  gutter and start eating taps from the content next to it, to serve a drag
  that already works at 24. Rejected.
- **The strip grows outward, into the content gutter.** The handle box is
  anchored with its inner edge on the panel's edge line (`right: edgeOffset`
  for a right-docked panel, :861), so widening it extends it away from the
  panel and the 2px bar and 4px pill stay exactly where they are. Growing it
  inward instead would cover the panel's own content and eat its taps. Nothing
  in `BAR_INSET` (:104-120) or the `-right-px` / `-left-0.5` offsets moves.
- **On a no-hover device the hover rung *is* the resting rung** — bar and grip
  wear what hover paints, so the whole edge reads as draggable and a drag still
  deepens to `-500` under the finger. That keeps the ladder's two rungs legible
  on a phone, where "the pointer happens to be here" cannot be shown: at rest
  reads as the hovered desktop panel, dragging reads as grabbed. Doing it in
  JS off the boolean, rather than as a `[@media(hover:none)]:` arbitrary
  variant, is what makes it testable — jsdom cannot reproduce a phone, and
  `Learnings.md` already paid for that lesson on `SpeedDial`.

No new per-tone class shapes enter the file: the tone string stays interpolated
exactly as at :851-857, so the safelist question is unchanged.

## Public API

None. No prop is added, no prop changes meaning, no token moves, no copy is
added to the five catalogs — `kit.sidepanel.resize` already names the separator
and the touch half of this change says nothing that needs naming. That is the
cheap shape the readiness audit asks for, and it is deliberate: a `format`
rung would be the wrong lever here, because the readiness note for this row
("drop the resize chrome at a `mobile` rung", `component-mobile-readiness.md:74`
and `:278`) points the opposite way from what was asked for. A finger user
wants the drag, not its removal. Those two lines get corrected in this commit.

`useCanHover` stays out of the `src/hooks` barrel: it is kit-internal chrome
policy, not a public hook, and the barrel is the kit's public surface.

## Tests

`react/src/components/SidePanel.test.tsx`. The `startResize` helper (:367) and
the two vertical drags (:877, :945) switch from `mouseDown`/`mouseMove`/
`mouseUp` to `pointerDown`/`pointerMove`/`pointerUp` — the pointer path *is*
the mouse path now, so no coverage is traded away. `jsdom` has a constructible
`PointerEvent` (the `InspectorResize.test.tsx:18` drags prove `clientX`
survives the init object, and `clientY` rides the same `MouseEvent` init), so
the `clientY` drops `Learnings.md:702` records for `DragEvent` do not apply.

New, in the existing "the resize handle" and "resize grip" describes:

1. a drag that ends in `pointercancel` restores `document.body.style.cursor`
   and `userSelect` and lets a later drag work;
2. unmounting mid-drag restores both body styles (the `InspectorResize` test at
   :34 is the twin for this shape);
3. a second `pointerdown` while dragging does not restart the delta — dragging
   from a stale second contact's coordinate must not jump the width;
4. a non-primary button does not start a drag;
5. with `window.matchMedia` stubbed so `(hover: none)` matches, the handle
   carries `w-6` (and `h-6` on a `top` panel), the bar carries `opacity-70`,
   the rest layer carries `opacity-0` and the tone layer `opacity-100`;
6. with no stub — the twin the kit always uses — the same tree still reads
   `w-3`, bar `opacity-0`, rest layer `opacity-100`, so the desktop class list
   is byte-identical to the one the current tests pin (:508, :646, :669-676).

Verification, per the house rules: targeted
`TMPDIR=$PWD/.tmp npx vitest run SidePanel --coverage.enabled=false` plus
`SpeedDial` and the docs fixtures under `demo/src/kit-docs/components/side-panel/`;
`npm --prefix react run lint`; then rebuild the CSS and substring-check
`w-6`, `h-6` and `opacity-70` in `react/dist/index.css` after checking its mtime
against the source — all three exist in today's build, so no safelist entry is
owed, and `Learnings.md:903` is right that the check has to be against a build
newer than the edit that motivated it.
