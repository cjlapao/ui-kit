# VariablePicker field revamp — design spec

Date: 2026-11-28
Status: approved (design walkthrough complete; pending final spec review)

## Problem

`VariablePicker` today is a context-less card: header + SearchBar + group Tabs + rich
variable rows. It cannot be used as a form field — consumers like `SmartInput` must
dock it themselves, and there is no way to say "this setting is *either* a typed
value *or* a reference to a variable" in one control. `Picker` solves the plain-option
field case; `TagPicker` proves free text can live in a field trigger. The variable
picker deserves the same treatment, keeping all of its current capacity.

## Product decisions (validated in brainstorm session)

1. **One value**: the field holds exactly one thing — literal text *or* one variable
   ref. No multi, no mixed prose-with-tokens (that stays `SmartInput`'s job).
2. **One level**: the dropdown is today's card hung directly under the field (no
   flat-list + flyout cascade; options A/B/C evaluated, A chosen).
3. **Visual model D**: a ref renders as a token chip + muted resolved value; a
   literal is plain text. Typed token-shaped text is recognized and becomes a ref;
   a token that names no known variable renders flagged (rose, dashed, `!`) and is
   *not* blocked from committing. Secret variables show `••••••` in the resolved
   slot — never the value, no reveal affordance (kit doctrine).
4. **One query**: the field itself filters the card rows live (true combobox). The
   card's own SearchBar exists only for hosts that don't have a query owner
   (`SmartInput`/`MarkdownEditor` keep it).

## Component surface

`VariablePicker` (`react/src/components/VariablePicker.tsx`) is revamped in place into
the field + attached menu. A new `VariableMenu` is extracted: today's card body,
exported for the docked consumers.

### Props

```ts
interface VariablePickerProps {
  /** Literal text OR one full token ({{ var::source::name }}). */
  value?: string;
  /** Commit-based only: Enter, Tab/blur/outside-click, row pick, ✕. Never per keystroke. */
  onChange?: (value: string) => void;
  /** Fires additionally when the committed value parses as a ref. */
  onSelectVariable?: (variable: SmartVariable) => void;

  groups: SmartVariableGroup[];
  resolve?: SmartVariableResolver;
  placeholder?: string;
  title?: string;
  loading?: boolean;

  // field family — same vocabulary as Picker/Input:
  tone?: TrueColor;            // @default "blue"
  inputFillTone?: TrueColor;
  variant?: InputVariant;      // @default "flat"
  corner?: SurfaceCorner;      // @default "auto"
  size?: ControlSize;          // @default "md"
  validationStatus?: ValidationStatus;
  gradientFrom?: string; gradientTo?: string; glowIntensity?: GlowIntensity;
  disabled?: boolean;
  fullWidth?: boolean;         // @default true
  leadingIcon?: string | React.ReactElement;

  // menu card:
  panelVariant?: "auto" | SurfaceVariant;   // @default "auto" (follows field variant)
  panelTone?: "auto" | SurfaceTone;
  panelCorner?: SurfaceCorner;
  raisedSurface?: boolean;
  optionHoverTone?: OptionRowTone;
  className?: string;
}
```

No `multi`, `selectedIds`, `initialSearch` (gone — the query is the field), or
`hideCaret`. `menuPopupZ` awareness comes from context, not props.

### Parsing rule (exact)

- `ref` iff `value.trim()` **fully** matches `SMART_VAR_REGEX` (single token; parse
  via `parseSmartVariable` + `findDefinition` for tone/secret/unknown). A token
  *substring* inside a longer string is a literal.
- Literal otherwise — plain field text.
- Unknown ref (token shape, no definition in `groups`, `groups.length > 0`): chip
  flagged rose-dashed `!` + tooltip (`kit.smartinput.noSuchVariable`), committed
  anyway; the caller's string stays the source of truth.

### Field states

- **display** (not editing): literal = plain text; ref = `SmartVariableBadge`
  (token mode: group tone, `VAR:`/`ENV:` prefix) + muted `= <resolved>`; secret →
  `••••••`; trailing `✕` (non-empty, not disabled) + caret toggle button.
- **edit** (focused via the text area, not the caret button): raw input holding the
  committed string; for a ref that is the token text itself, **select-all on entry**
  so typing replaces it ("selecting replaces typing, typing replaces selecting").
- **Query definition**: the query is the *in-progress edit text* while typing in the
  box, and **empty when the menu was opened via the caret** — opening from a
  committed value (literal or ref) shows the full list, never a pre-filtered one.
  The first keystroke (replacing the select-all text) becomes the filter. The caret
  button is its own focus target; ArrowDown from it opens the menu and hands the
  cursor to the list.

Commits: Enter (no row highlighted), Tab, blur, outside-click → `onChange(text)`.
Row click / Enter on highlighted → `onChange(row.fullToken)` (+ `onSelectVariable`),
close, focus back to field. `✕` → commit `""`.

## Interaction & ARIA

- Field input: `role="combobox"`, `aria-expanded`, `aria-controls`,
  `aria-autocomplete="list"`, `aria-activedescendant` — APG combobox-with-list,
  the same pattern as `Picker`'s search box, moved to the value box.
- Typing opens the menu and filters (one query). ↓/↑ open/move the keyboard
  cursor; cursor wash follows the keyboard-only doctrine (`resolveOptionRowWash`;
  mouse clicks never park a highlight — Picker precedent).
- Enter: pick highlighted row, else commit. Esc ladder: close + revert text to last
  committed value; second Esc blurs. Outside-click commits (blur semantics).
- Caret button opens/closes the menu without touching the text; focus stays in the
  field; on close (by any path) focus returns to the field.
- Edge state: typing a string that matches nothing leaves the list empty — the
  empty state says so and implies the escape hatch: *Enter keeps what you typed as
  the value* (new i18n key under `kit.variablepicker.*`). The caret-open path can
  never dead-end because it opens unfiltered.
- `disabled`: input inert, caret disabled, menu cannot open. `loading`: spinner row
  in the card (`kit.variablepicker.loading`); the field stays editable (unlike
  `Picker` — the box holds the value, it is not just a button).

## Internals

- **Popup**: consume the existing `react/src/hooks/useAnchoredPopupPosition.ts`
  (viewport-clamped, portal-friendly math already used by `Combobox`/`Table`).
  Extend it with the options its older duplicate copies needed — the SideMenu
  `useMenuPopupZIndex` tier and `Picker`'s exact z-ladder — as *optional* params so
  existing consumers are untouched. Click-outside/Escape handling stays in the
  component (kit idiom; small code).
- **Migration**: `Picker.tsx` and `TagPicker.tsx` then delete their local
  positioning copies and consume the hook. Their existing test suites are the
  safety net. If a migration fights the hook's semantics (e.g. z-index formula
  drift), that component keeps its local copy rather than contorting the hook, and
  the reason is recorded in `Learnings.md`.
- **`VariableMenu.tsx`**: today's card body verbatim — Panel + Header(close) +
  group Tabs + ScrollArea + `VariableRow`s (label, description, resolved value,
  secret masking, token badge). Changes from today: `query` is a controlled prop
  (was internal `search` state) paired with `onQueryChange?: (query: string) => void`;
  `searchBar?: boolean` (default `true`) decides whether the built-in `SearchBar`
  renders (it drives `onQueryChange`); `initialSearch` is dropped. Rows are a real
  `listbox`; the `VariableRow` component is reused, not forked.
- **Consumers**: `SmartInput` and `MarkdownEditor` swap `VariablePicker` →
  `VariableMenu` (SmartInput passes its `pickerFilter` as `query` +
  `onQueryChange`; MarkdownEditor relies on `searchBar` default). Their dock
  portals/positioning stay theirs; behavior identical to today.
- **Exports** (`components/index.ts`): `VariablePicker` (new shape),
  `VariablePickerProps`, `VariableMenu`, `VariableMenuProps`.

## Error & empty handling

- `groups.length === 0` → "no variables" empty row (today's `kit.variablepicker.noVariables`).
- Filtered-to-nothing → per-group `emptyMessage` / no-matches message (today's keys)
  + the keep-as-value hint when opened from the field with a non-matching literal.
- Unknown token → flagged chip, tooltip, no blocking.
- Secret → masked everywhere the resolved value would render (card rows and field).

## Testing

- `VariablePicker.test.tsx` (rewrite): parsing (`"{{ var::a::b }}"` ref;
  `"{{a}}b"`, `" {{ var::a::b }} x"` literals; `env::` refs), typing opens+filters,
  Enter picks highlighted vs commits, Tab/blur/outside-click commit, Esc reverts,
  ✕ commits `""`, onChange fires on commits only, unknown flag, secret `••••••`,
  aria combobox attributes, caret opens without altering value, disabled/loading.
- `VariableMenu.test.tsx` (new): tabs + controlled query filtering, per-group empty
  messages, resolved/secret masking rows, header close, `searchBar` on/off.
- Repoint `popupRowWash.test.tsx` and `fieldFamilyFillContract.test.tsx` cases that
  render `VariablePicker` (card concerns → `VariableMenu`; field-fill contract →
  new field). Add `VariablePicker` to `axe-scan.test.tsx`.
- `useAnchoredPopupPosition`: extend hook test coverage only if the new optional
  options prove tricky; component suites are the primary proof for the migration.
- Playwright/docs preview tests under `react/demo/src/kit-docs/components/variable-picker/`
  updated to the new control.

## Docs & i18n

- Kit-docs playground: revamped `VariablePicker` page (playground engine, per the
  recent "put X on the playground engine" series); `Docked` example becomes a
  `VariableMenu` example; `SecretsAndMissing` updated for field + card states.
- New i18n keys under `kit.variablepicker.*` (placeholder, keep-as-value hint,
  loading) added to every locale — `catalog-consistency.test.ts` guards.

## Out of scope

- Vue port (`vue/src/components/VariablePicker.vue` keeps today's behavior until a
  follow-up).
- Multi-value, mixed template strings, token autocompletion inside longer prose
  (SmartInput territory).
- Any change to `SmartInput`'s dock UX beyond the component swap.
