# Picker `allowCreate` — using a value that is not in the list

Date: 2026-12-09 · Status: approved for implementation

## Problem

`Picker` types into a search input that drives a listbox. When the query matches
nothing, the popup says `No items match your search.` and Enter is swallowed
(`if (filtered.length === 0) return;`), so a value the user can already see
themselves typing has no path to becoming a value. Two neighbouring gaps turned
out to be the same bug: the trigger resolves labels through
`items.find(o => o.id === selectedId)`, so single mode falls back to the
*placeholder* for an id the caller legitimately holds, and multi mode
`return null`s and silently drops the pill.

`TagPicker` already solved this shape in this repo — `allowCreate` +
`onCreateItem`, a create row that joins the keyboard ring, exact-match
suppression. This spec follows that precedent where the semantics agree and
diverges where they do not.

## Rules

1. **API.** Four additions to `PickerProps`, all inert when `allowCreate` is
   off (the component renders exactly as it does today):

   | Prop | Type | Default | Contract |
   | --- | --- | --- | --- |
   | `allowCreate` | `boolean` | `false` | A `＋ Add “query”` row joins the listbox while the trimmed query has no exact match. |
   | `onCreateItem` | `(item: PickerItem) => void` | — | Notification only, fired *after* the commit. Use it to append to the caller's catalogue. |
   | `normalizeValue` | `(label: string) => string` | — | Applied to the typed label before it becomes `id` and before the exact-match test. Same name, same meaning as `TagPicker`'s. |
   | `createLabel` | `string` | `t("kit.picker.create")` | Override the row's verb for hosts where "Add" is the wrong word. |

   A created value is `{ id: normalizeValue?.(query.trim()) ?? query.trim(),
   title: query.trim() }`. No icon, no tags, no group — nothing else is invented.

2. **Ownership.** The Picker commits and `onCreateItem` notifies. Confirming
   goes through the ordinary `onSelect` / `onMultiChange` path with the
   synthesized item, then fires `onCreateItem`. This is deliberately *not*
   `TagPicker`'s exclusive semantics: `TagPicker` labels from `value` itself,
   while `Picker`'s trigger labels come from `items`, so an exclusive hook
   would leave the field blank until the caller round-trips. A throw from the
   notify hook is not caught — the commit has already happened, so nothing of
   the user's is lost.

3. **The merge.** `catalog = items ++ created.filter(c => !items.some(i => i.id
   === c.id))`, where `created` is the values confirmed in this session. `items`
   always wins an id collision, so the moment the caller appends the value to
   their catalogue their entry *becomes* the row and the `new` cue drops.
   Everything downstream — `baseItems`, `filtered`, the group pass, the arrow
   ring, `showCreate`, trigger labels — reads `catalog`, never `items`.

   Created rows bypass `defaultFilter.predicate`: a predicate like
   `i => i.status === "stopped"` cannot match a row that has no `status`, and a
   value the user just typed being invisible is a dead end. They are ungrouped,
   so the group-contiguity pass leaves them after the last group and
   `groupSelectable` toggles never sweep them up.

4. **`showCreate` is false when:** `allowCreate` is off · `loading` (the popup is
   already saying "not ready", not "nothing found") · the trimmed query is empty
   (an empty catalogue keeps its `emptyMessage`) · the trimmed query exactly
   equals an existing row's searchable text — `textValue ?? title ?? id`, the
   same field the filter searches — or an existing `id` · the normalized value is
   already selected, in which case its own row is right there, checked.

5. **The keyboard ring.** `rowCount = filtered.length + (showCreate ? 1 : 0)`;
   arrows and Home/End clamp to `rowCount - 1`; Enter dispatches on the cursor —
   below `filtered.length` selects the row, at it creates. `activeIndex` already
   means "index into the ring", so the create row is one more index and
   `aria-activedescendant` picks up `${listboxId}-option-create` with no new
   plumbing. A new effect on `query` clamps the cursor, which also fixes a latent
   bug the ring exposes: typing to zero matches today leaves `activeIndex`
   pointing at a row no longer in the DOM — a dangling `aria-activedescendant` —
   and Enter reads `filtered[activeIndex]` as `undefined`. When nothing matches
   but the row is available, the cursor parks on it, so type → Enter commits.
   Multi mode's deliberate "nothing lit" (`-1`) is preserved while rows match.

6. **Commit paths.** Single: `onSelect(item)`, close, clear the query — the
   identical shape to picking a row. Multi: `onMultiChange([...ids, id])`, the
   popup stays open and the query stays put, so the list collapses to the one row
   just typed, checked and emerald — visible confirmation the value exists. Both
   remember the value in `created`. In single mode a created value the user later
   abandons stays listed as an ordinary row (session recents), which costs
   nothing: unselected rows carry no cue in either mode.

7. **The `new` cue.** A row that is selected *and* came from `created` *and* is
   absent from `items` wears `TagPicker`'s emerald: `bg-emerald-50
   dark:bg-emerald-900/20` wash, `text-emerald-500 dark:text-emerald-400` check,
   `text-emerald-700 dark:text-emerald-300` title, and the `new` pill. Multi
   trigger pills for those ids swap the tone's `filterActive` pair for the static
   emerald pair. Once the caller appends the value, all of it disappears.

8. **The unknown-id fallback.** `items.find` misses → look in `created` → still a
   miss, render the id as text. Fixes both trigger paths above for any caller
   holding an id absent from `items` (loaded from storage, deleted from a server
   catalogue).

9. **The visible verb is "Add", not "Create".** `TagPicker` says *Create*
   because `onCreateItem` persists a tag; `Picker` commits a value and merely
   notifies, so "Add" is the honest word. The row's `aria-label` is
   `Add “{label}” as a new value` — a screen reader should not have to infer
   that a quoted string is a value being invented.

## Wiring

| File | Change |
| --- | --- |
| `react/src/components/Picker.tsx` | Four props; `created` state; `catalog` merge; `showCreate`; ring bounds + clamp effect; `handleCreate`; create row; emerald cue; trigger label fallback. |
| `common/i18n/builtIn/{en,es,fr,de,pt}.ts` | `kit.picker.create`, `kit.picker.createAria`, `kit.picker.newBadge` — all five, or `catalog-consistency.test.ts` fails. |
| `react/src/components/Picker.test.tsx` | Create-row, ring, commit and label tests (below). |
| `react/demo/.../picker/pickerFixture.ts` | `allowCreateOf(state)` + the props pass-through helper. |
| `react/demo/.../picker/pickerPlayground.ts` | `allowCreate` control + snippet emission. |
| `react/demo/.../picker/PickerPlayground.tsx` | Hand `allowCreate` / `onCreateItem` to the field. |
| `react/demo/.../picker/PickerPage.tsx` | Prose for the new prop and the three catalogue strings. |

The tone classes the row needs (`text-{c}-500/-700`, `dark:text-{c}-400/-300`)
are already declared in `scripts/generate-safelist.mjs`; no safelist work. The
row's markup is `TagPicker`'s, hairline separator and washes included.

**Untouched:** `common/` beyond the catalogues, `TagPicker`, the Vue package
(below), `useAnchoredPopupPosition`, the group logic.

## Tests

`Picker.test.tsx`, ten cases: absent without `allowCreate`; absent for an empty
query, an exact match, an already-selected value and while `loading`; present and
replacing the no-results message for a non-matching query; Enter commits the
synthesized item and fires `onCreateItem` after `onSelect`; the ring reaches the
row and clamps; multi keeps the popup open and a second commit via the row
untoggles; an unknown `selectedId` labels in single and survives as a pill in
multi; an unticked created row stays listed; a caller-appended item dedupes and
drops the cue.

Playground preview: the `allowCreate` toggle adds the row on a non-matching
query; the popup's `role="option"` count now includes it, so the row-count
assertions account for the extra row.

## Follow-up (deliberately not in this change)

The Vue port is mechanical: `vue/src/components/Picker.vue` has the same three
sites — `selectedItem` (line ~257), `itemById` (~471), the empty state (~727) —
plus the ring bounds in its key handler and the row itself. `TagPicker.vue` is
the reference for the row markup.

No async create, no per-item validation rules, no grouping for created values.
