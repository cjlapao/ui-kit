# Textarea `onSend` — Enter pushes, Shift+Enter drafts

Date: 2026-12-20 · Status: approved · Scope: React kit only (the Textarea
family has no Vue twin; the earlier React-only decision stands)

## The ask

A chat composer: **Enter sends, Shift+Enter starts a new line.** The kit's
own `Chat` composer already does this by hand (`Chat.tsx:817-825`) —
`Enter && !shiftKey → preventDefault + send(draft)` — without an IME guard,
without a blank guard the send button has, and without letting a page's own
`onKeyDown` have a word. The feature belongs on `Textarea` itself so every
composer on top of the kit gets it right once.

## Decisions

### Presence of the callback *is* the feature

`onSend?: (text: string) => void`. Providing it arms Enter-to-send; omitting
it means Enter behaves natively and the render keeps today's exact attribute
set. This is `SearchBar`'s `onSearch` idiom: one domain callback, no
companion boolean.

- **Rejected: `enterToSend` boolean + callback.** Two props for one feature;
  a callback nothing can trigger is a dead prop.
- **Rejected: `onEnter`.** Names the key, not the intent; two components
  with `onEnter` could mean different keymaps. The kit's own button already
  says "Send".
- **Rejected: configurable send chord** (Ctrl+Enter variants, keymap props).
  Speculative — every real use is the chat composer. If a second chord ever
  shows up, that is when this gets designed.
- **Rejected: leaning on `<form onSubmit>`.** Enter in a textarea never
  submits a form (the browser inserts a newline), and the kit does not
  invent a `<form>` the page didn't ask for.

### The keydown contract, in order

The kit's wrapper (installed only when `onSend` or the caller's own
`onKeyDown` exists) does, in this order:

1. **Caller's `onKeyDown` first.** If it `preventDefault()`s, the kit stands
   down — the `FilterBar:771` (`!event.defaultPrevented`) idiom. A page that
   already binds Enter keeps its meaning.
2. **Bail, natively,** when `event.nativeEvent.isComposing` — the
   `InputMask:401` guard. During CJK composition Enter belongs to the IME;
   sending mid-composition ships half-formed text.
3. **Bail, natively,** when `key !== "Enter"` or **any modifier** is held
   (Shift, Ctrl, Alt, Meta). Plain Enter is the send chord; a modifier makes
   it a native newline, and no browser/OS shortcut can trigger a send.
4. **Bail** when `readOnly`. A `disabled` field receives no key events at
   all; nothing to do.
5. **Blank rule:** if the element's text is empty or all whitespace,
   `preventDefault()` and stop — Enter does *nothing*, not even insert a
   newline. This mirrors the kit's own Chat send button, disabled on
   `!draft.trim()`. (Letting it through would insert a newline into a blank
   field and grow an autoGrow field a row for nothing.)
6. Otherwise `preventDefault()` and `onSend(text)` with the element's
   **raw, untrimmed** value — Chat passes `draft` untrimmed today; the page
   decides what to trim.

The kit **never clears the field**. Clearing after a send is the page's
job — same value contract as the counter (`showCount` reads what the page
owns). A controlled page clears via its `value`; an uncontrolled page owns
its own mess.

### Shape: inline wrap, not a hook

Destructure `onSend` (it must never reach the DOM element) and `onKeyDown`
out of the rest spread; attach a wrapper `onKeyDown` to the textarea only
when either exists. This is exactly how the component already wraps
`onFocus`/`onBlur` for the halo (`Textarea.tsx:367-374`) — the established
shape for callback-size logic.

- **Rejected: a `useEnterToSend` hook.** Hooks earn their keep by
  subscribing to something; this one subscribes to nothing — no effect, no
  listener, no observer. It would be the only "hook" in `hooks/` without an
  effect, and ceremony around ~15 honest lines.

### Chat adopts it

`Chat.tsx:817-825` swaps its hand-rolled handler for the kit's own
`onSend={(text) => { void send(text); const el = composerRef.current; if (el)
grow(el); }}`. The composer gains the IME guard and the blank guard it never
had, and the kit stops shipping two Enter implementations. Behaviour deltas
to Chat, both wanted: a blank Enter now does nothing instead of calling
`send("")`, and a page-level `onKeyDown` veto becomes possible.

## Public API

One addition to `TextareaProps`:

```ts
/**
 * Enter sends: a plain Enter (no Shift/Ctrl/Alt/Meta) on a non-blank
 * field calls `onSend` with the raw current text and swallows the
 * newline; blank Enter does nothing at all. Shift+Enter (and any
 * modified Enter) is a native newline; Enter during IME composition
 * belongs to the IME; `readOnly` is inert. The page's own `onKeyDown`
 * runs first and can veto by preventing default. The kit never
 * clears the field — clearing is the page's job.
 * @default undefined — Enter behaves natively
 */
onSend?: (text: string) => void;
```

## Docs & playground

- `TEXTAREA_PROPS` gains the `onSend` row (truthful line citations).
- The page's keyboard section must stop claiming "binds no keys"
  unconditionally: until the page hands it `onSend` the field binds no
  keys; with it, Enter is the send chord. The preview assertion that pins
  the old claim follows the truth.
- Playground specimen wires `onSend` to a last-heard reporter the caption
  names; a `onSend` toggle field arms/backs it out.
- New example `EnterToSend.tsx` in composer shape: `autoGrow` + `onSend`
  + a Send button that calls the same path.

## Tests

Unit (`Textarea.test.tsx`): plain Enter fires with raw text and prevents
the newline; Shift/Ctrl/Alt/Meta+Enter fall through natively; blank Enter
prevents and never calls; `isComposing` never calls; `readOnly` never
calls; caller `onKeyDown` runs first and a prevented event stops the send;
caller `onKeyDown` still runs when `onSend` is absent; byte-identical twin
with no callbacks. Chat: existing composer tests stay green; blank Enter
no longer reaches `onMessage`. Preview/snippet tests updated to the new
keyboard claim; every state still documented.
