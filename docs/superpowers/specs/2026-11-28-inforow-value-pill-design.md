# InfoRow value pill — display-only Pill chrome on the main value

Date: 2026-11-28
Status: approved (both kits) — pending spec review

## Purpose

`InfoRow` rows in details panels (the `Connection` panel is the motivating
screen) want a value that reads as a labelled chip — "current", "wal",
"healthy" — without losing the row's core promise: **copy copies the value
itself**. Today a caller can fake a pill in React by passing a styled node as
`value`, but that suppresses the copy button entirely (`copyText` comes from
a string/number/boolean value). The fix is a display mode, not a different
value.

Three new props, both kits:

```
showAsPill?: boolean;            // @default false
pillTone?: PillTone;             // @default "blue"  (Pill's own default)
pillVariant?: PillVariant;       // @default "soft"  (Pill's own default)
```

Brainstorm decisions (2026-11-28): knobs are tone + variant only (size follows
the row, corner stays `full`); the pill paints **only the main-line value**;
the pill must **never grow the row** — the height-parity contract established
by the same-day copy-button fix extends to this feature. `showAsPill` is a
display flag on the plain text value, not a node channel: `value` keeps its
string-ish contract and copy keeps writing `copyText`.

## Scope

- Both kits (the parity rule): `react/src/components/InfoRow.tsx` and
  `vue/src/components/InfoRow.vue` + `vue/src/components/internal/InfoRowContent.vue`.
- Tests: `InfoRow.test.tsx` / `InfoRow.test.ts`, the axe scan, the demo
  playground + docs page for InfoRow.
- `Pill` itself is **not** modified. Its props are consumed as-is.

Out of scope, recorded not silently dropped: `pillSize` / `pillCorner` /
`uppercase` / `pulse` / dot / pass-through `pillProps`; sub-item values
pillable; the `—` empty placeholder pillable; coupling `pillTone` to the
row's `tone` (row tone is interaction wash; pill colour is content, and the
defaults stay Pill's own `blue`/`soft`).

## API

React (`InfoRowProps`):

```ts
/**
 * Render the value inside a `Pill` — display-only chrome. Copy still
 * writes the raw value text; `pillTone`/`pillVariant` choose the Pill
 * look. Loading, error, the empty placeholder and sub-items stay plain
 * text. A ReactNode `value` ignores this flag, exactly as it already
 * forgoes the copy button.
 */
showAsPill?: boolean;
pillTone?: PillTone;     // @default "blue"
pillVariant?: PillVariant; // @default "soft"
```

`value` keeps its ReactNode type (widening it to string is a breaking change
the feature does not need — the pill path is *designed* for the string-ish
values, and only those reach `copyText`); `PillTone`/`PillVariant` are
imported from `./Pill`, not re-declared.

Vue (`InfoRowProps`): same three props (`value` is already
`string | number | boolean | null`). The view object gains the settled
decisions — `showPill: boolean`, `pillTone: PillTone`, `pillVariant:
PillVariant`, `pillSize: PillSize` — so the template branches but never
derives.

## Behaviour

**When it paints.** `showPill && !loading && !hasError && !isEmpty &&
!omitValue` — the same predicate gate the value span has today, plus the
flag. `showCopy` is independent: a pill value is still copyable, the copy
cluster is unchanged, and `copyText`/`onCopy` see the raw normalized string
(boolean values localise to Yes/No *then* pill).

**Composition.** The existing `valueSpan` (measurement ref, `truncate`,
truncation-tooltip anchor, caller `valueClassName`) becomes the Pill's
child rather than the cluster's:

```tsx
<Pill tone={pillTone} variant={pillVariant} size={PILL_SIZE_BY_ROW_SIZE[size]} maxWidth="100%">
  {valueSpan}
</Pill>
```

`maxWidth="100%"` is load-bearing: it is what gives Pill's own label span
`truncate`, completing the min-width-0 shrink chain through Pill's
inline-flex root — without it the inner `truncate` span cannot shrink and
the pill overflows the cluster. The truncation tooltip keeps wrapping the
value node exactly as today.

**Height contract.** The pill is real in-flow content, so its box must equal
the value's text line. `PILL_SIZE_BY_ROW_SIZE = { xs: "xs", sm: "xs", md:
"sm", lg: "md", xl: "lg" }` makes Pill's fixed box (`h-4`/`h-5`/`h-6`/`h-7`)
land exactly on the value line (`text-xs`→16, `text-sm`→20, `text-base`→24,
`text-lg`→28) for `sm`–`xl`. Known exception: `xs` rows (`text-[11px]`,
normal leading ≈13px) grow ≤3px because Pill's smallest box is `h-4`. Tests
pin the table; the pill never picks a size taller than the text line it
annotates.

**Colour ownership** (§5.1, the one-class rule). In pill mode the tone
paints the text, so the row's own value colour (`valueColorClass`) is
**suppressed** on the inner span — no same-specificity `text-*` race. A
caller's text colour in `valueClassName` still wins; `mono` still applies;
`wrap` is ignored (a pill is one line — truncate + tooltip stay).
`font-medium` and the focus-ring behaviour on the value span stay.

**States stay plain.** Loading (skeleton/spinner), error text, the `—`
placeholder and all sub-item lines render exactly as today. `hideIfEmpty`
semantics unchanged.

**Vue.** `InfoRowContent.vue` imports `Pill.vue` (beside `IconButton` and
`TooltipWrapper`) and wraps the value span under `v-if="view.showPill"`;
the class decisions live in `InfoRow.vue`'s computed pipeline like every
other resolved class.

## Tests

React + Vue, mirroring:

1. `showAsPill` paints the pill chrome (tone/variant classes present) and
   the value text is still in the DOM once.
2. Copy invariants: with `showAsPill`, clicking copy writes the **raw value**
   (`clipboard.writeText("current")`), `onCopy` gets it too; a boolean pills
   "Yes"/"No" and still copies that text.
3. Loading, error and empty placeholder are **not** pillled.
4. Size table pinned: an `md` row's Pill carries the `sm` pill box (`h-5`),
   `lg` → `md` (`h-6`), `xl` → `lg` (`h-7`) — the height-parity guard.
5. Caller colour override survives pill mode; the row's default value colour
   is absent from the inner span (no racing class).
6. `axe-scan.test.tsx` gains an `InfoRow (pill value)` entry.

Demo: playground gains a `showAsPill` toggle + `pillTone`/`pillVariant`
selects (disabled unless on, options from `PILL_VARIANTS`/the shared tone
list), one example showing a status row ("State: current") as a pill, and
the docs props table gains the three rows.

## Risks / notes

- The demo (and any dist consumer) takes the kit CSS from `dist/index.css`;
  a new literal class in the components is invisible to the running site
  until `tailwindcss -i src/styles.css -o dist/index.css` re-runs. This bit
  the same-day copy-reveal work (spacer widened by no rule, animation
  "lost"); rebuilding `dist` is part of completing a class-adding change.
- `xs`-row ≤3px growth is the single accepted deviation from height parity
  (documented on the prop, pinned by the size-table test as an exception).
- Glass variants (`glass`, `liquid-glass`) bring Pill's own backdrop blur
  over the row wash — accepted, it is Pill behaving normally.
