# AccessMatrix `value` — a cell that says it in words

Date: 2026-12-03
Component: `AccessMatrix` (react/src/components/AccessMatrix.tsx, vue/src/components/AccessMatrix.vue)
Status: approved, in implementation

## The ask

Every action cell draws one of two icons — the tick or the dash. A page that
wants the cell to *say* something ("Full control", "Read only", "Inherited")
has nowhere to put it. Add an optional `value` to the permission triple: a
word that stands in for the icon.

## Three decisions, and why

**The word replaces the icon, the boolean stays the truth.** `value?: string`
on `AccessMatrixPermission`. A granted entry's word is tinted `checkTone`'s, a
refused entry's `dashTone`'s — the two knobs the previous change introduced.
`enabled` remains the source of state; the word just says more. Absent, empty
or whitespace-only means the icon shows, so a page piping blank strings out of
its data layer never gets an empty cell.

**Words are type, not stroke — so the steps differ from the icons.** A granted
word wears `text-{check}-600 dark:text-{check}-400`: the icon's 500 step is
tuned for stroke weight and reads washed as type. A refused word wears
`text-{dash}-500 dark:text-{dash}-400` when `dashTone` is set, and the kit's
standard muted text `text-neutral-500 dark:text-neutral-400` when it is not —
a refused cell's word must stay legible, so it does not inherit the dash
icon's deliberately faint 300 step. All four pairs are already safelisted.

**The word is the announcement — which puts a duty on the author.** The icon
spans keep their `aria-label`s; a text cell publishes its content as its own
accessible name. A cell whose word does not say which state it is (a bare
`"R/W"`) is carried by colour alone — the docs page says so. The cell stamps
`data-access-cell="value"` so the docs guards can count the three cell kinds
without leaning on aria-labels.

## Rendering

Centered `TextCell`, `text-sm` (the resource column's own type size),
`max-w-40 truncate` (10rem on the spacing scale — no arbitrary value, per the
Tailwind-v4 lesson) with `title={value}` so a clipped word survives as a
tooltip. Group-header rows are untouched.

## Surface area

- **Both kits**: `value?: string` on the interface; a `valueLookup` map keyed
  like the boolean lookup (`group::resource::action`); `TextCell` beside
  `EnabledCell`/`DisabledCell`.
- **Fixture** (`accessMatrixFixture.ts`): `AUTHORED_TEXT` — the one source of
  three demo words (`Owner::Billing::View` → "Full control",
  `Editor::Documents::Edit` → "Team only",
  `Viewer::Documents::View` → "Read only") — with `withAuthoredText()` shared
  by the preview, the printed `PERMISSIONS` literal and the counts;
  `SELECTORS.texted`; a `value` row in `PERMISSION_PROPS`; `countsOf` reports
  how many cells the words stand in for.
- **Playground**: one toggle in the grid group, *"Say three cells in words"*
  (`prop: null` — it shapes the data, never an attribute). Off = today, byte
  for byte.
- **Preview**: the cells report grows a "…say it in words" clause; the icon
  invariant becomes granted + refused + texted = bodies × action columns.
- **Tests**: both kits (tint by state, muted default, whitespace → icon,
  truncate + title, `data-access-cell`); the preview invariant and report;
  the snippet prints `value:` fields only while the toggle is on, and the
  entry-shape assertion grows `value`.

## Out of scope

Rich/ReactNode values, per-action defaults, any change to the icons' own
labelling.
