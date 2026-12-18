# Plan — SidePanel's resize handle, draggable by finger

Spec:
`docs/superpowers/specs/2026-12-18-sidepanel-touch-resize-design.md`
(approved 2026-12-18 before implementation).

React kit only; `common/` is not touched (no token, no vocabulary, no copy),
the Vue `SidePanel.vue` handle is knowingly left mouse-only, and `SplitView` /
`useResizable` stay out of scope. Verification runs from `react/`:
`TMPDIR=$PWD/.tmp npx vitest run <pattern> --coverage.enabled=false`, plus
`npm --prefix react run lint`. Never `prettier --write`. Commit only the files
this task touched, by explicit pathspec.

## 1. One `useCanHover`, not three — `react/src/components/internal/useCanHover.ts`

- [x] New internal module holding, verbatim from `SpeedDial.tsx:146-157`, the
      `canHover` hook: starts `true`, corrected in an effect, `change` listener,
      `typeof window`/`matchMedia` guards, JSDoc explaining why the first paint
      is the desktop answer (server markup + the byte-identical twin tests).
      Named `useCanHover` and exported.
- [x] `SpeedDial.tsx` deletes its local copy and imports it from
      `./internal/useCanHover`. Its only use site (:85, the `circle`-fan label
      reveal) is unchanged, so its behaviour is identical.
- [x] Not exported from `react/src/hooks/index.ts` or any public barrel: kit
      internal chrome policy.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run SpeedDial --coverage.enabled=false`
— the fan-label tests must stay green with the hook hoisted.

## 2. The pointer drag path — `SidePanel.tsx:625-695` + the handle at :1195-1221

- [x] `onMouseDown` → `onPointerDown` (`React.PointerEvent`); spread at :1202 as
      `onPointerDown={handleParked ? undefined : onPointerDown}`.
- [x] Guard: `if (!resizable || isDraggingRef.current || e.button !== 0) return;`
      — a second finger cannot restart an in-flight delta, and a right-drag no
      longer resizes.
- [x] `e.preventDefault()`, then capture on the pressed handle in a
      `try { … } catch {}` behind `?.`, exactly the `ToastMessageCard.tsx:236`
      shape; the active `pointerId` goes into a ref alongside
      `startXRef`/`startWidthRef`.
- [x] The move handler keeps today's maths per `side` and `vertical` (:656-680)
      byte for byte, and ignores events whose `pointerId` is not the active one.
- [x] One `stop()` (shared by `pointerup` and `pointercancel`) clears the
      `pointerId` ref, `isDragging`/`isDraggingRef`, the body `cursor` and
      `userSelect`, and removes all three window listeners. `pointercancel` is
      the new listener — without it an iOS edge-swipe strand the drag.
- [x] The teardown goes into a ref that an unmount-only effect calls, so
      unmounting mid-drag restores the body styles
      (`InspectorResize.tsx:52-54` is the twin).
- [x] `handleStyle` (:861) gains `touchAction: "none"`. Inline, like
      `InspectorResize.tsx:89`.
- [x] Keyboard separator (:809-837), `aria-*`, `handleParked`, `BAR_INSET` and
      the grip geometry untouched.

## 3. Thumb chrome on a no-hover device

- [x] `const canHover = useCanHover();` beside the other handle state.
- [x] Local constant for the touch hit strip, next to `COLLAPSED_RAIL_WIDTH` /
      `BAR_INSET`: the desktop and no-hover class pairs in one table, documented
      with the WCAG 2.5.8 floor and the 24-not-44 reasoning from the spec.
- [x] `barTone` / `gripTone` (:851-857) become three-way — dragging, hoverable,
      no-hover — keeping the template-interpolated `bg-${effectiveTone}-400`
      shape untouched so no safelist entry changes; the no-hover rows are what
      hover paints today (`opacity-70` bar, `opacity-100` tone layer, rest
      layer `opacity-0`).
- [x] The handle's own width class (:1214) reads `w-3`/`h-3` or `w-6`/`h-6`
      from `canHover`. Nothing else in the class list moves: the strip grows
      outward from the anchored inner edge, so the bar and pill stay on the
      panel's edge line.

## 4. Tests — `SidePanel.test.tsx`

- [x] `startResize` (:367) and the two vertical drags (:877, :945) drive
      `pointerDown` on the handle / `pointerMove` + `pointerUp` on `window`.
      `jsdom`'s `PointerEvent` carries `clientX`/`clientY` — the `DragEvent`
      caveat in `Learnings.md:702` does not apply, and
      `InspectorResize.test.tsx:18-23` is the proof.
- [x] The drag-styling test (:528, :679) presses with `pointerDown`.
- [x] New: `pointercancel` ends the drag, restores `document.body.style.cursor`
      and `userSelect`, and a following drag still works.
- [x] New: `unmount()` mid-drag restores both body styles.
- [x] New: a second `pointerdown` mid-drag does not move the panel to the second
      contact's delta; a `button: 2` down does not start a drag at all.
- [x] New (touch chrome): with `window.matchMedia` stubbed so `(hover: none)`
      matches — stub it *before* render, and give the returned object an
      `addEventListener` — the handle carries `w-6`, a `side="top"` panel
      carries `h-6`, the bar carries `opacity-70`, `data-sp-grip-rest` carries
      `opacity-0` and `data-sp-grip-active` carries `opacity-100`.
- [x] New (the twin): same tree, no stub, still `w-3` / bar `opacity-0` /
      rest layer `opacity-100` — the class list the current tests pin at :508,
      :646, :669-676.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run SidePanel SpeedDial --coverage.enabled=false`.

## 5. Docs

- [x] `react/demo/src/kit-docs/components/side-panel/SidePanelPage.tsx`: the
      resizable prose (:92-105) and the `resizable` PropDoc row (:299) say the
      separator drags with finger, mouse or pen, and that on a device with no
      hover the strip is 24px and the edge paints itself at rest. Keyboard line
      unchanged.
- [x] `SidePanelPlayground.tsx` hint (:307) gains the finger clause if its
      assertion list covers the pointer contract.
- [x] `docs/component-mobile-readiness.md`: the `SidePanel` row (:74) and the
      affordance-audit bullet (:278) stop telling the next author to drop the
      resize chrome at a `mobile` rung — record that the edge drag now works by
      finger, that the audit's suggestion was not taken, and that `SplitView`
      is the remaining row.
- [x] No i18n copy anywhere: `kit.sidepanel.resize` already names the separator.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run kit-docs --coverage.enabled=false`
— the docs fixtures assert against the component's copy and line references.

## 6. Gate

- [x] `npm --prefix react run lint` (`tsc --noEmit` + eslint).
- [x] Rebuild the CSS, then check the built file is newer than this task's
      source edits before substring-grepping `w-6`, `h-6`, `opacity-70` in
      `react/dist/index.css` (`Learnings.md:903`). All three exist in today's
      build, so no safelist entry is owed; if a build ever drops one, the fix is
      a safelist line in `common/safelist-classes.css`, not a colour change.
- [x] `git status` shows only: `SidePanel.tsx`, `SidePanel.test.tsx`,
      `internal/useCanHover.ts`, `SpeedDial.tsx`, the two demo side-panel files,
      `component-mobile-readiness.md`, and this spec + plan.
- [x] Commit by explicit pathspec, docs with the code they describe.

## Deviations

- **The `resizable` JSDoc came along** (§3 did not ask for it). It read "drag the
  left edge", which is the wrong edge for a `side="left"` panel and said nothing
  about the gesture that is the whole point of this change. It now names the
  content-facing edge, the finger/pen/mouse path, the 24px strip and the five keys.
- **Every bare line citation in the side-panel docs moved** (§5 listed three files
  to *reword*, not to *renumber*). `SidePanel.tsx` grew ~79 lines, so the `(:NNN)`
  references the docs fixtures and the playground hint carry — the house idiom for
  "this claim is checkable" — pointed 65 to 79 lines short of their landmarks. All
  208 of them were remapped from the `git diff -U0` hunk map across
  `SidePanelPage.tsx`, `SidePanelPlayground.tsx`, `sidePanelPreview.test.tsx` and
  `sidePanelSnippet.test.ts`. Citations carrying a filename (`en.ts:435-440`,
  `Theme.ts:1531`) name other files and were left alone. So §6's file list gains
  those last two files.
- **The playground hint got a paragraph, not a clause** (§5 expected "the finger
  clause"). Each of its paragraphs is one claim with its own bold lead; the pointer
  contract is a claim of its own, so it is one paragraph: **The edge takes a
  finger.**
- **The tree is shared.** `SideMenuLayout`'s new `mobileToggleHeight` prop is
  somebody else's uncommitted work in the same checkout; §6's "only these files"
  is read against this task's pathspec, and the commit names only those.
