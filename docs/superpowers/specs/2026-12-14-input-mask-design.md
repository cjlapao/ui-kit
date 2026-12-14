# InputMask — masked text entry on top of Input

Date: 2026-12-14
Status: approved
Reference: https://primevue.dev/mask/ (PrimeVue Mask/InputMask), vendored v4
algorithm at `.primevue/primevue/packages/primevue/src/inputmask/InputMask.vue`

## Problem

The kit has `Input`, `PasswordInput`, `SlugInput`, `SmartInput` and `InputOtp`,
but no way to constrain free text to a format — phone numbers, SSNs, card
numbers, serials. PrimeVue ships a Mask directive with a well-understood
pattern language; we want the same ergonomics as a kit component built on our
normal `Input`, so it inherits size/tone/variant/validation styling for free.

Scope for this iteration: **React only** (`@cjlapao/ui-kit`). The algorithm is
deliberately framework-agnostic so the Vue port is a later, small follow-up
(engine re-export + SFC), not a rewrite.

## Architecture

Two layers:

1. **Engine** — `common/utils/maskUtils.ts`, pure functions, no DOM, no
   React. A port of PrimeVue's vetted InputMask algorithm (the jQuery-Mask
   lineage): `compileMask`, `seekNext/seekPrev`, `clearBuffer`, `shiftLeft`,
   `shiftRight`, `checkVal`, `unmaskValue`, `isCompleted`. Re-exported from
   `react/src/utils/maskUtils.ts` like every other `common/utils` module.
2. **Component** — `react/src/components/InputMask.tsx`, a thin wrapper that
   renders `Input`, owns the character buffer ref, the caret, and the key /
   input / focus event wiring, and delegates every decision to the engine.

## Pattern language (PrimeVue parity)

| Char | Meaning |
| --- | --- |
| `9` | digit `[0-9]` |
| `a` | letter `[A-Za-z]` |
| `*` | alphanumeric `[A-Za-z0-9]` |
| any other char | literal, auto-filled and skipped (`-`, `(`, `)`, space, `x`…) |
| `?` | everything **after** the question mark is optional — `(999) 999-9999? x99999` |

`slotChar` (default `"_"`) fills unfilled slots; a multi-character `slotChar`
cycles the way PrimeVue's `getPlaceholder` does (position *i* takes
`slotChar[i]`, later positions reuse `slotChar[0]`).

## Public API

`InputMaskProps extends Omit<InputProps, "onChange" | "value" | "defaultValue">`
— every `Input` prop (`size`, `tone`, `variant`, `fillTone`, `leadingIcon`,
`validationStatus`, `className`, …) passes through unchanged. Plus:

| Prop | Default | Notes |
| --- | --- | --- |
| `mask` | — (required) | pattern above |
| `slotChar` | `"_"` | slot placeholder |
| `autoClear` | `true` | blur with an incomplete required part clears the field; `false` keeps the partial value visible |
| `unmask` | `false` | the model value carries the raw value (literals dropped) instead of the masked text |
| `value` / `defaultValue` | — | controlled / uncontrolled; when `unmask`, the accepted value is the raw string |
| `onChange?` | — | `({ target: { value }, nativeEvent, type: "change" })`; `target.value` is the model value (masked, or raw when `unmask`) |
| `onValueChange?` | — | `({ value, rawValue })` — PrimeVue's `onChange` payload; always both forms |
| `onComplete?` | — | fires when the last required slot receives its character |

`onFocus` / `onBlur` / `onKeyDown` pass through and are called after the
component's own handling.

## Behaviour (mirrors the vendored algorithm)

- **Buffer**: mask compiled once per (`mask`, `slotChar`) — `tests` (per-slot
  RegExp or `null` for literals), `partialPosition` (`?` boundary), `len`,
  `firstNonMaskPos`, `lastRequiredNonMaskPos`.
- **Typing** (keypress path): invalid character → ignored (preventDefault);
  valid character → next eligible slot from the caret, literals auto-filled,
  existing content shifts right (`shiftRight`), caret jumps to the next slot.
- **Backspace / Delete**: clear the slot run (`seekPrev`/`seekNext` skip
  literals), then `shiftLeft` re-packs the remaining input; caret lands at
  `max(firstNonMaskPos, begin)`.
- **Arrows**: native caret movement. **Enter**: blurs (PrimeVue parity).
  **Escape**: reverts to the value captured at focus.
- **Focus on empty**: caret at position 0; slots appear as characters are
  accepted. **Focus with value**: re-lay-out (`checkVal`) and place the caret
  after the last filled slot (full select when complete).
- **Blur** (`checkVal` without paste allowance): required part incomplete →
  `autoClear ? "" : partial visible`; otherwise the model value is trimmed to
  the last filled slot (no trailing `_ _ _`), while the field keeps the padded
  buffer while editing.
- **Paste / autofill / IME composition-end**: the browser changed the value
  outside the key handlers → the change path re-lays-out the raw text through
  `checkVal` (so pasting `5551234567` into `(999) 999-9999` yields
  `(555) 123-4567`) and positions the caret. Changes during IME composition
  are ignored until `compositionend`.
- **Mask / slotChar changed at runtime**: recompile and re-lay-out the current
  value, like PrimeVue's `initMask` watcher.
- **Controlled echo**: a `value` prop equal to what we last emitted is not
  re-laid-out (the `currentVal` guard), so controlled use doesn't fight the
  caret.
- Model emission: the all-placeholders buffer is emitted as `""`, never as
  `___-__-____`.

## Files

- `common/utils/maskUtils.ts` — engine
- `react/src/utils/maskUtils.ts` — re-export shim (kit convention)
- `react/src/components/InputMask.tsx` — component
- `react/src/utils/maskUtils.test.ts` — engine unit tests
- `react/src/components/InputMask.test.tsx` — component tests (RTL)
- `react/src/components/index.ts` — export `InputMask`, `InputMaskProps`
- `react/demo/src/kit-docs/components/input-mask/` — `InputMaskPage.tsx`,
  `InputMaskPlayground.tsx`, `inputMaskPlayground.ts`, `inputMaskFixture.ts`,
  `inputMaskStage.ts`, preview/snippet tests, and `examples/`: `Basic`,
  `FormatPatterns`, `Optional`, `SlotChar`, `Unmask`, `AutoClear`
- `react/demo/src/kit-docs/registry.ts` — entry under slug `input-mask`

## Out of scope

- Vue port (next iteration), `v-mask`-style directive, per-character option
  beyond `?`, escape syntax for literal `9/a/*` (PrimeVue has none either),
  android-legacy caret heuristics (the change/IME path covers modern mobile).

## Verification

- `vitest run` targeted at the two new test files plus the docs preview test.
- `npm --prefix react run lint` (tsc + eslint) clean.
