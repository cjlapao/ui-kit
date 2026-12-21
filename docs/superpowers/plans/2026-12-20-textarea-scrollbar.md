# Plan — Textarea field scrollbar (the ScrollArea format) — 2026-12-20

Spec: `docs/superpowers/specs/2026-12-20-textarea-scrollbar-design.md` (committed at
`61f608ff`, approved). A `Textarea` whose text outgrows its box — the clamped
`autoGrow` ceiling included — scrolls with the kit's own bar: the exact
`ScrollArea` format, steady while scrollable (the `always` rung's shape), not a
gesture-fade. While the text fits, nothing renders and nothing styles: the
untouched field is byte-identical.

## Tasks

- [x] **1 — Extract the shared format into `react/src/components/scrollbarKit.ts`.**
  Moved verbatim out of `ScrollArea.tsx`: `HIDE_NATIVE` (the three-class native-bar
  hide), `BAR_BASE`, `THUMB_BASE`, `MIN_THUMB`, `ThumbMetrics`, `FITTING_THUMB`,
  `sameMetrics`, plus a pure `thumbMetrics(scroller, track, axis)` lifted from
  `thumb()`'s non-virtual branch and `useThumbDrag(scrollerRef, trackRef, axis)`
  — the drag trio's native path. Not barrel-exported: the public scrollbar stays
  `ScrollArea` itself; this is the format, not a second component.
- [x] **2 — Refactor `ScrollArea` onto the kit.** Imports the constants, the type,
  `sameMetrics` and `thumbMetrics` (the virtual branch of `thumb()` stays — a
  host-measured axis cannot come from the DOM). **Proof: the `ScrollArea` suite
  ran unchanged and green (50/50).**
- [x] **3 — `react/src/hooks/useFieldScrollbar.ts`.** Internal hook, mirrors
  `useAutoGrow`'s listening discipline on the same element: `scroll`, `input`
  and `compositionend` listeners, a `ResizeObserver` (window-resize fallback —
  jsdom has neither), and a deps-guarded layout pass for the mount, a
  programmatic value swap, and the frame the track itself appears in.
  Returns `{ scrollable, thumb, trackRef }`; state updates are value-guarded
  (`sameMetrics`) so unchanged frames bail out of React entirely.
- [x] **4 — `Textarea` wears the bar.** `fieldRef` joins the shared ref callback;
  the bar mounts inside the field's own wrapper (which gains `relative` only
  while the bar exists — the class is computed to `undefined` when neither the
  gradient nor the bar needs it, so the untouched wrapper has no `class`
  attribute at all), with `data-slot="textarea-scrollbar"`/`textarea-handle`,
  `data-state`, `role="scrollbar"`, `aria-orientation="vertical"`,
  `aria-controls` → the field id, `aria-valuenow`, `aria-hidden` like
  `ScrollArea`'s own bars. The textarea gets `HIDE_NATIVE` only while
  scrollable. Dragging the thumb writes the textarea's own `scrollTop`.
- [x] **5 — Tests.** Four new `describe`d its in `Textarea.test.tsx`: bar mounted
  with the ScrollArea-format classes when `scrollHeight` is stubbed high;
  nothing mounted, no classes added and no wrapper attribute when the text
  fits; the drag writes `scrollTop` (the `ScrollArea.test.tsx` pointer idiom,
  44px of pointer → 100 of scroll); the bar leaves when the content does.
- [x] **6 — Docs tell the truth.** The autoGrow and maxRows `PropDoc` rows and the
  a11y keyboard paragraph name whose bar it is; the growth stage caption gained
  "the bar that scrolls it is the kit's own: the ScrollArea format, steady
  while the field is scrollable" — and `textareaPreview.test.tsx` asserts both
  halves of that sentence. The whole page's `(:NNN)` citations were re-anchored
  against the source line-by-line (content-verified) after both features'
  insertions shifted everything below `:189`.

## Verification

- `TMPDIR=$PWD/.tmp npx vitest run Textarea textarea Chat chat ScrollArea
  scrollbarKit --coverage.enabled=false` — **305/305, 10 files**, the `ScrollArea`
  suite among them untouched.
- `npm run lint` (tsc + eslint) clean; `tsc --noEmit -p demo` shows no new errors.

## Deviations

- **`ScrollArea` keeps its own drag trio.** The shared `useThumbDrag` is that
  trio's native path, extracted verbatim for `Textarea`; `ScrollArea`'s copy is
  welded to `virtualScroll` (it calls the host's `onScroll` instead of writing
  `scrollTop`) and parameterising the hook for that would have been a rewrite
  with no second user. The suites pin both: `ScrollArea`'s drag tests exercise
  the virtual path, `Textarea`'s exercise the hook, and their shared arithmetic
  is one function — `thumbMetrics`.
- **No playground toggle.** The bar is not a prop — it answers `scrollHeight`,
  which jsdom-free browsers show and the caption states. The spec ruled it a
  no-field surface; nothing was invented for the panel.
