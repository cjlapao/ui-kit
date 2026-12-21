# Plan — Textarea `onSend` (Enter pushes, Shift+Enter drafts)

Spec: `docs/superpowers/specs/2026-12-20-textarea-enter-send-design.md`
(`61f608ff`). React only. Each task verifies before the next.

## Tasks

- [x] **1. `Textarea.tsx` — the prop and the wrapper.**
  Destructure `onSend`; keep `onKeyDown` destructured too; install the
  wrapper only when either exists (no-callback renders keep today's
  attribute set). Order per spec: caller first → `defaultPrevented` /
  `isComposing` / key+modifiers / `readOnly` / blank guards → prevent +
  `onSend(element text, raw)`. Blank Enter prevents with no callback.
  Blankness and `readOnly` read from `event.currentTarget`, not props, so
  neither native attribute gets pulled out of the rest spread.
  Verify: `npx vitest run Textarea --coverage.enabled=false`.

- [x] **2. `Textarea.test.tsx` — `describe("onSend")`.**
  Plain Enter fires with raw text and prevents; Shift/Ctrl/Alt/Meta fall
  through native; blank prevents and never calls; `isComposing` never
  calls; `readOnly` never calls; caller `onKeyDown` runs first, its
  `preventDefault` vetoes; caller `onKeyDown` still runs with no `onSend`;
  twin — no callbacks, byte-identical `outerHTML` against baseline.

- [x] **3. `Chat.tsx` — the composer becomes a kit field.**
  `Textarea` with `autoGrow rows={1} maxRows={4} value={draft}`, `onSend`
  calling `send`, wrapped in `min-w-0 flex-1` for the row. `grow()`,
  `composerRef` and the hand-rolled `onKeyDown` all retire — `autoGrow`
  measures what `grow` measured, so the post-send `grow(el)` is dead code.
  Verify: `npx vitest run Chat --coverage.enabled=false`.

- [x] **4. Docs page — the keyboard truth changes.**
  `TEXTAREA_PROPS` gains the `onSend` row with real line citations. The
  KEYBOARD doc comment, the Enter row and the a11y paragraph stop
  claiming "binds no keys" unconditionally — no keys *until the page hands
  it `onSend`*; the table grows an Enter-with-`onSend` row. Preview
  assertion at `textareaPreview.test.tsx:653` follows the new wording.

- [x] **5. Playground — the composer toggle.**
  Toggle field `onSend` (states group) with an `emit` override printing
  `onSend={(text) => send(text)}`; fixture reader `sendArmed(state)`;
  specimen wires a last-heard reporter the stage caption names. New
  example `EnterToSend.tsx`: composer shape — `autoGrow` + `onSend` +
  Send button sharing one path. Snippet test: the state is covered via
  `TEXTAREA_PROPS`'s row.

- [x] **6. Verify and commit.**
  `npx vitest run Textarea Chat --coverage.enabled=false` from `react/`;
  `npm --prefix react run lint`; `npx tsc --noEmit -p demo` grepped for
  textarea; commit by explicit pathspec: `Textarea.tsx`, `Textarea.test.tsx`,
  `Chat.tsx`, plan file, docs files, example.

## Deviations

- **Task 3 is bigger than the spec sentence, and the spec's sentence was
  wrong about the repo**: the Chat composer is a raw `<textarea>`
  (`Chat.tsx:806-826`), not a kit `Textarea` — "swap the hand-rolled block
  for `onSend`" only means something once the composer *is* the kit field.
  It now is: `autoGrow` also retires `grow()`, so Chat sheds both
  hand-rolled pieces, not just the keyboard one. Visuals move to the kit
  field's own styling (one padding/rounding shift in the composer row);
  no Chat test pins the old chrome — the tests find the field by label.
- **Task 4/5 grew a sibling nobody predicted**: the *Chat* docs page pinned the hand-rolled composer
  in its own source-reading tests (`chatSnippet.test.ts`) and keyboard prose. Those pins moved to the
  truth of the kit-field composer: the page now cites `onSend` (:814) and the inline fields
  (:894-895, :944-945), `COMPOSER_MAX_HEIGHT_PX` retired with `grow()`, and the blank-send story
  gained the kit's swallow. No Chat behaviour test moved — the composer is found by label.
