# Plan — Textarea autoGrow

Spec:
`docs/superpowers/specs/2026-12-20-textarea-auto-grow-design.md`
(approved 2026-12-20 before implementation).

React kit only; `common/` is not touched (no token, no vocabulary, no copy),
the Vue `Textarea.vue` is knowingly left behind (spec §1), and `Chat.tsx`'s
composer `grow()` stays as it is. Verification runs from `react/`:
`TMPDIR=$PWD/.tmp npx vitest run <pattern> --coverage.enabled=false`, plus
`npm --prefix react run lint`. Never `prettier --write`. Commit only the files
this task touched, by explicit pathspec.

## 1. The hook — `react/src/hooks/useAutoGrow.ts` (new, internal)

- [x] Model: `useScrollOverflow.ts` — a `latest` ref refreshed in an effect,
      the measuring itself in a `useLayoutEffect`, `ResizeObserver` behind
      `typeof ResizeObserver !== "undefined"`.
- [x] Signature: `useAutoGrow(ref, { active, minRows, maxRows, deps })`.
      `active: false` → every effect returns immediately: no listener, no
      observer, no style write.
- [x] Arithmetic per spec §3: `height = "auto"` → `want = scrollHeight +
      borderTop + borderBottom`, `lh` = computed `lineHeight`, else computed
      `fontSize × 1.5`, else `16 × 1.5`; `extra` = computed vertical padding +
      border; clamp to `[minRows × lh + extra, maxRows × lh + extra]` with
      `maxRows === 0` → no cap; `overflowY` `auto` past the cap, `hidden`
      below.
- [x] Triggers per spec §3: layout effect on `deps`; `input` +
      `compositionend` listeners on the element (uncontrolled typing);
      `ResizeObserver` on the element (width reflow, mount-hidden fields).
- [x] Not exported from `react/src/hooks/index.ts` — internal machinery, the
      `useScrollOverflow` precedent.

**Verify:** type-checks under `npm --prefix react run lint`; behaviour is
covered through `Textarea.test.tsx` (task 3) — a hook nobody renders measures
nothing, and `Textarea` is its only consumer, so no standalone test file.

## 2. The props — `react/src/components/Textarea.tsx`

- [x] `TextareaProps` gains `autoGrow?: boolean` (@default false),
      `minRows?: number`, `maxRows?: number` (@default 8, 0 uncapped), each
      with the JSDoc the spec's §1 says.
- [x] `rows` is destructured out of `rest`; a `style` prop is not.
- [x] Normalise: `floor = finite(minRows ?? rows ?? 1, floored, ≥1)`;
      `cap = maxRows == null ? 8 : finite(maxRows, floored, ≥0)`; constants
      `AUTO_GROW_DEFAULT_MAX_ROWS = 8`, `MINIMUM_MIN_ROWS = 1` beside
      `sizeTokens`.
- [x] Classes memo: `autoGrow ? null : sizeToken.minHeight` (dep already
      lists `sizeToken.minHeight`, add `autoGrow` as a dep);
      `resizeClass = autoGrow ? resizeClasses.none : resizeClasses[resize] ??
      resizeClasses.vertical`.
- [x] Element: `ref` composed with the hook's internal ref (callback that
      stores and forwards — the forwarded ref stays honest);
      `rows={autoGrow ? floor : rows}`; `useAutoGrow(internalRef, {
      active: autoGrow, minRows: floor, maxRows: cap, deps: [value,
      defaultValue, floor, cap, size, variant] })`.
- [x] Untouched: `inRow` wiring, label/help/counter/halo, focus pair,
      `__UI_INPUT` marker. With `autoGrow` off nothing renders differently —
      proven by the twin test, task 3.

## 3. Unit tests — `react/src/components/Textarea.test.tsx`

- [x] New `describe("Textarea — autoGrow")`, per spec §5: untouched twin
      (absent vs `false` vs plain: same `className`, no stray `rows`/`style`);
      `min-h-*` gone under `autoGrow` at every rung; `resize-none` forced
      against `resize="both"`; `rows` attribute (`rows={1}` → 1,
      `minRows={3} rows={1}` → 3, neither → 1); clamped px height with
      `scrollHeight` stubbed (jsdom `lh` = 24: `minRows={2}` floor 48px,
      `maxRows={3}` cap 72px); `maxRows={0}` uncapped; `overflowY` flips at
      the cap.
- [x] `it`-level `Object.defineProperty(el, "scrollHeight", …)` — the
      `ScrollArea.test.tsx` idiom, no prototype surgery.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run Textarea --coverage.enabled=false`.

## 4. Docs page + playground — `react/demo/src/kit-docs/components/textarea/`

- [x] `TextareaPage.tsx`: PropDoc rows `autoGrow`, `minRows`, `maxRows`
      (type/default/description in the voice of the existing rows); the
      "lists every prop" test list grows.
- [x] `textareaFixture.ts`: readers `isAutoGrow`, `minRowsOf` (@1),
      `maxRowsOf` (@8, 0 = uncapped).
- [x] `textareaPlayground.ts`: group "The height it takes"; `autoGrow`
      toggle; `minRows`/`maxRows` as `kind: "number"` steppers `when:
      isAutoGrow`; emit rules — bare `autoGrow`, `minRows={n}` when `n ≠ 1`,
      `maxRows={n}` when `n ≠ 8`, `maxRows={0}` prints literally.
- [x] `TextareaPlayground.tsx`: pass the three props onto the field.
- [x] `textareaStage.ts`: growth clause — with `autoGrow` the field carries
      no size-token floor, the grip is off, `rows` equals the floor, the kit
      writes the height; uncapped says so.
- [x] `examples/AutoGrow.tsx` (new): composer-shaped `autoGrow minRows={1}
      maxRows={6}`; registered in `TextareaPage.tsx`'s example list and in
      the preview test's import + title list (seven becomes eight).
- [x] `textareaSnippet.test.ts`: flag/numeric/uncapped emission rules,
      steppers silent while `autoGrow` is off, and the new states in
      `EVERY_STATE`.
- [x] `textareaPreview.test.tsx`: flipping `autoGrow` removes the `min-h-*`
      class and forces `resize-none` on the stage field; `rows` follows the
      stepper; the kit writes a px height; caption claims.

**Verify:** `TMPDIR=$PWD/.tmp npx vitest run textarea --coverage.enabled=false`
(picks up both demo test files), then `npm --prefix react run lint`.

## 5. Commit

- [x] One commit, explicit pathspecs: spec (already committed), plan,
      `useAutoGrow.ts`, `Textarea.tsx`, `Textarea.test.tsx`, the seven demo
      files above. `git status` before committing — the tree carries other
      agents' edits (i18n, ContentHeader, DiagramFlow) that must not ride
      along.

## Deviations

1. `useAutoGrow` lists `active` in the layout effect's own dep array
   (`[active, ref, ...deps]`), and the passive effect that attaches the
   `input`/`compositionend` listeners and the `ResizeObserver` also runs one
   measure on attach. Spec §3's dep list covered only `deps`; without these
   two, flipping `autoGrow` to true mid-session would paint no height until
   the value next changed. Everything else follows the spec's arithmetic and
   triggers.
2. Task 4's example sentence said "composer-shaped `autoGrow minRows={1}
   maxRows={6}`". `examples/AutoGrow.tsx` shows the rule twice instead: one
   bare `autoGrow` field that starts a line tall like an input, and one
   `minRows={2} maxRows={6}` field seeded with a story — the same measured
   behaviour, with the defaults the reader has to see next to the non-defaults.
