# Textarea autoGrow — start like an input, grow to the content

Date: 2026-12-20 · Status: approved by the requester before implementation.
Area: `react/src/components/Textarea.tsx`, a new internal
`react/src/hooks/useAutoGrow.ts`, `Textarea.test.tsx`, and the kit-docs page
(`TextareaPage.tsx`, `textareaPlayground.ts`, `textareaFixture.ts`,
`textareaStage.ts`, `TextareaPlayground.tsx`, the two test files, and one new
worked example).
Related: [`2026-12-18-sidepanel-touch-resize-design.md`](2026-12-18-sidepanel-touch-resize-design.md)
(the React-only-scope precedent this copies).

## The ask

A consumer of the kit needs an "ask" field that starts the size of an input
and grows with what is typed. The consumer's agent reported two blockers it
could not beat from the mount:

- **No autogrow anywhere in the kit.** `TextareaProps` has `size`, `variant`,
  `fillTone`, `tone`, `validationStatus`, `resize`, `label`, `helpText`,
  `showCount`, `fullWidth`, `glow` — no `autoGrow`/`minRows`/`maxRows` — and
  no Textarea code measures its own content.
- **A floor a mount cannot honestly beat.** Each size paints an unconditional
  `min-h-*` (`Textarea.tsx` `sizeTokens`, applied in the classes memo). `md`
  is `min-h-28` — a 112px floor whatever `rows` says — and CSS `min-height`
  outranks an inline `height`, so `rows={1}` still starts two-plus lines
  tall. The only escape at the mount is a `!min-h-0` class, a class-level
  restatement of the const's size word, which the consumer's own rules
  forbid. That is exactly why the fix belongs in the kit: only the kit owns
  the `sizeTokens` table.

The kit already does this once, ad hoc: `Chat.tsx`'s composer calls a local
`grow()` (`height = "auto"` → `height = min(scrollHeight, 160px)`). This spec
promotes that technique to a documented prop with row semantics, without
touching the composer.

## Decisions, with the alternatives rejected

### 1. Three props, opt-in, React only

```ts
/** Grow with the content instead of wearing the size token's floor. @default false */
autoGrow?: boolean;
/** Row floor while `autoGrow`. Falls back to `rows`, then 1. */
minRows?: number;
/** Row ceiling while `autoGrow`. @default 8 — `0` leaves it uncapped */
maxRows?: number;
```

- `autoGrow` defaults to **false**: every render that does not ask for the
  feature is byte-identical to today. That is the house rule, and the twin
  test proves it.
- The floor is `floor = minRows ?? rows ?? 1`, so the consumer's `rows={1}`
  starts input-sized without learning a second vocabulary. `minRows` wins
  when both are given; `rows` is then **not** forwarded raw — the element
  gets `rows={floor}` so the attribute agrees with the measured floor and a
  no-JS paint is not contradicted by the JS one.
- `maxRows` defaults to **8** (agreed with the requester: `autoGrow` alone
  should not let one paste eat the page) and **`0` means uncapped**, the
  `KeyValueArrayField` idiom ("0 leaves it uncapped",
  `KeyValueArrayField.tsx` `maxRows` JSDoc). Row counts are floored and
  clamped (`minRows ≥ 1`, `maxRows ≥ 0`) through `Number.isFinite` guards —
  a `NaN` from `Number("abc")` in a playground falls back, it does not
  poison the arithmetic.
- **React only.** Vue's `Textarea.vue` has no variant system, no size-token
  composition worth suppressing, and a much weaker prop surface; half of this
  change has nowhere to land there. Same reasoning, and the same written
  down, as the SidePanel touch-resize spec.

Rejected alternatives, kept on the record:

- *Inline the measuring inside `Textarea.tsx`.* One file touched, but the
  component is already the full composition (label, hint, counter, halo,
  FieldRow); a measurement effect buried in there is only testable through
  the whole component. Rejected in favour of a hook.
- *Migrate `Chat.tsx`'s composer `grow()` onto the same hook.* Tempting
  dedupe, but the composer caps at a hardcoded 160px with no rows vocabulary,
  and changing its height behaviour is a behaviour change nobody asked for.
  Noted as a follow-up, out of scope here.
- *`min-h-0` at the mount.* A consumer-side restatement of the size word;
  the consumer's rules forbid it and the kit should not need the consumer to
  fight it. Suppression happens inside the classes memo instead.
- *Put row sizing into `sizeTokens` / `common/`.* The ladder is padding,
  type scale and the token floor — a measured height is behaviour, not a
  token. Nothing here both kits must agree on, so nothing goes to `common/`.

### 2. What `autoGrow` changes at the mount — four things, all gated

When (and only when) `autoGrow` is true:

1. **`sizeToken.minHeight` drops out of the classes memo.** The floor comes
   from `minRows`, measured, not from the size word. `padding` and `text`
   stay — the kit still wears its size, it just stops flooring its height.
2. **`resizeClass` is forced to `resize-none`** regardless of the `resize`
   prop. A drag grip and a measured height disagree; the measurement wins.
   `resize-none` already exists in the kit's class table, so no new Tailwind
   literal and no safelist change.
3. **`rows={floor}` on the element** (`floor = minRows ?? rows ?? 1`), as
   above.
4. **The hook owns `height` and `overflow-y` on the element's inline
   style.** The write is imperative (the same shape as the composer's
   `grow()`): React keeps owning the caller's `style` prop, and a caller who
   passes `style={{ height }}` while asking for `autoGrow` gets it
   overwritten at every measure — `autoGrow` means the kit owns the height.

When `autoGrow` is false the hook's effects early-return, add no listeners,
observe nothing, and write no styles; the classes memo receives the same
inputs and the element gets the same attributes.

### 3. The hook: `react/src/hooks/useAutoGrow.ts`, internal

The house model is `useScrollOverflow`: a `latest` ref refreshed every
render, a `useLayoutEffect` that measures, and a `ResizeObserver` guarded by
`typeof ResizeObserver !== "undefined"`. Like `useScrollOverflow` it stays
out of the `hooks/index.ts` barrel — `Textarea` is its only consumer, and a
measuring hook is machinery, not public API.

The arithmetic, all of it inside the kit where `sizeTokens.padding` is
known:

```
cs    = getComputedStyle(el)
lh    = parseFloat(cs.lineHeight) if finite
        else (parseFloat(cs.fontSize) if finite else 16) × 1.5
extra = paddingTop + paddingBottom + borderTop + borderBottom (computed px)

el.style.height = "auto"
want = el.scrollHeight + borderTop + borderBottom   // scrollHeight already
                                                  // includes the padding
min  = minRows × lh + extra
cap  = maxRows === 0 ? Infinity : maxRows × lh + extra
el.style.height    = `${clamp(want, min, cap)}px`
el.style.overflowY = want > cap ? "auto" : "hidden"
```

The border term is there because Tailwind preflight makes every element
`box-sizing: border-box`, so the `height` we set must include the border
while `scrollHeight` does not.

Triggers, each of which is a bug rather than a flourish:

- **A `useLayoutEffect` on `[value, defaultValue, floor, cap, size, variant]`**
  — a controlled value that changes from outside (prefill, undo, a page that
  holds the text) must re-measure without a keystroke, and a `size` or
  `variant` swap changes the padding the arithmetic reads.
- **An `input` and `compositionend` listener on the element** — an
  uncontrolled field is typed into without a single re-render, so props
  never change and the layout effect never re-fires. `compositionend` is the
  IME case: during composition the browser paints its own candidate text, and
  measuring per keystroke would jitter; one measure at the end is enough.
- **A `ResizeObserver` on the element** — the width can change under a
  constant value (a sidebar collapsing, a `SplitView` drag), which rewraps
  the text and strands the old height; the observer also covers a field that
  mounted hidden, whose all-zero measurement is meaningless and must be redone
  when it appears. A missing `ResizeObserver` (jsdom, old WebView) degrades
  to the layout effect, as `useScrollOverflow` already does.
- **jsdom honesty**: `scrollHeight` is 0 and there is no computed style, so
  the clamp lands exactly on `minRows × lh + 0` — the "starts like an input"
  state, deterministically, which is what the tests assert against.

### 4. Docs and playground

The house rule — a playground control exposes every prop; a test covers every
drawn state:

- **PropDoc rows** for `autoGrow`, `minRows`, `maxRows` in
  `TextareaPage.tsx`, written the way the existing rows are — what the code
  does, not what the JSDoc wishes.
- **A "The height it takes" group** in the playground: an `autoGrow` toggle
  and two `kind: "number"` steppers (`minRows` 1–10 @1, `maxRows` 0–20 @8),
  the steppers `when`-gated on `autoGrow` so they stay out of the controls —
  and out of the snippet — until the toggle asks. Emission: bare `autoGrow`
  flag, `minRows={n}` whenever `n ≠ 1`, `maxRows={n}` whenever `n ≠ 8`;
  `maxRows={0}` prints literally, because uncapped is a decision, not a
  default.
- **A growth clause in the stage caption**, checked by the preview tests the
  same way the surface clause is: with `autoGrow` on the field carries no
  `min-h-*` class and `resize-none`, its `rows` attribute equals the floor,
  and the kit writes a `px` height onto it.
- **One worked example**, `examples/AutoGrow.tsx` — a composer-shaped field,
  `autoGrow minRows={1} maxRows={6}` — joining the example list and its
  titles test.

### 5. Tests

`Textarea.test.tsx` gains a `Textarea — autoGrow` describe:

- the untouched twin: `autoGrow` absent vs `autoGrow={false}` vs the plain
  field — identical `className`, and no `rows`/`style` attributes appear;
- `min-h-*` present without `autoGrow`, absent with it, at every rung;
- `resize-none` forced even when `resize="both"` is asked;
- `rows` attribute: `rows={1}` alone → `1`; `minRows={3} rows={1}` → `3`;
  neither → `1`;
- growth: with `scrollHeight` stubbed, the kit writes a clamped px height
  (jsdom fallback `lh` is `16 × 1.5 = 24`, so `minRows={2}` floors at
  `48px`, `maxRows={3}` caps at `72px`);
- `maxRows={0}` grows past eight rows' worth uncapped; the default caps at
  `8 × lh + 0`;
- at the cap, `overflow-y` is `auto`, below it `hidden`.

Demo side: PropDoc table tests, the new playground controls, snippet rules
(flag/numeric emission, hidden-stepper silence, "only documented props" list)
and preview claims (classes, `rows`, inline height, caption) as in §4.

### Out of scope, stated so nobody "discovers" it in the PR

- Vue parity (reasoned in §1).
- Migrating `Chat.tsx`'s composer onto the hook (reasoned in §1).
- `FieldRow` interplay: `inRow` already appends `min-h-0`, and the inline
  height composes with the row's flex sizing untouched.
