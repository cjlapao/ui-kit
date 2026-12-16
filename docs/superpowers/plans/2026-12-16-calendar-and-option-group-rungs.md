# Calendar and option-group rungs — plan

Date: 2026-12-16 · Design: [2026-12-16-calendar-and-option-group-rungs-design.md](../specs/2026-12-16-calendar-and-option-group-rungs-design.md)

Order is deliberate: the public-API rename first, because everything after it
reads the props file; the shared floor module second, because three components
then point at one thing; the two option groups before the calendar, because they
are small enough to prove the pattern cheaply; the calendar's floors before its
sheet, so the sheet is the last thing standing between the branch and review.

Working constraints in force: parallel sketch mode — targeted tests only, never
the whole suite; no repo-wide lint; no git state changes and no commits unless
asked; `prettier --write` never; other agents' files untouched (`Learnings.md`,
`Gantt/*`, `TaskBoard/*`, `react/src/icons/*`, i18n catalogs, gantt demo pages).

Every "verify" line runs from `react/` unless stated. Desktop output must stay
byte-identical throughout: if a class string changes shape, it was wrong.

## Task 0 — free the name `format` on `DatePicker`

Design Decision 1. Public API; do it alone, before any rung code exists, so a
reviewer can see the rename without a styling diff on top of it.

- `DatePicker/types.ts` — add `dateFormat?: string` carrying the JSDoc and
  `@default "MMM d, yyyy"` that `format` has at `:53`; keep `format?: string`
  with `/** @deprecated Use `dateFormat`. Kept because callers pass it and
  PrimeVue names it `format`. */`.
- `DatePicker/DatePicker.tsx` — one resolution: `const dateTokenFormat =
  dateFormat ?? format ?? DEFAULT_DATE_FORMAT;` and repoint the eight consumers
  (`:73, 164, 167, 209, 222, 225, 253, 423`) at it. The memo deps at `:167` and
  `:225` must follow the new variable or the text goes stale.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/DatePicker --coverage.enabled=false`
  (669-line suite, no new failures) and `npx tsc --noEmit`.
- Add to `DatePicker.test.tsx` a small `describe("dateFormat")`: `dateFormat`
  wins, `format` alone still formats, neither gives the default.
- Do **not** touch the docs in this task; the datepicker docs still pass `format`
  through the alias, which is exactly what the alias is for. Task 6 moves them.

## Task 1 — `thumbRung.ts`, one owner for the floor and the sheet

Design Decision 3. Internal module; `pickerFormat.ts` is not in the barrel, so
there is no public surface to preserve.

- New `react/src/components/thumbRung.ts`: `SHEET_WRAPPER_CLASS` (verbatim from
  `pickerFormat.ts:99-100`), `SHEET_MAX_HEIGHT`, `SHEET_LIST_MAX_HEIGHT`
  (`pickerFormat.ts:26-27`), `SHEET_SCRIM_CLASS` (`fixed inset-0 bg-neutral-900/40`,
  the string at `Picker.tsx:848`), `THUMB_FLOOR = "min-h-11"`,
  `THUMB_FLOOR_TABLET = "min-h-10"`, `pickThumbFloor(format)` → floor / tablet
  floor / `undefined`, and re-export the ladder values this module's consumers
  need the way `pickerFormat.ts` does.
- Header comment must say why it exists: two places describing one visual result
  is the CodeBlock header bug, in a different costume.
- `pickerFormat.ts` — replace its literals with imports. The strings must end up
  identical; `MOBILE.sheet.wrapperClass` still resolves to the same text.
- New `thumbRung.test.ts`: `pickThumbFloor` per rung, and the ladder identity
  `toBe(COMPONENT_FORMATS)` in the style of `pickerFormat.test.ts:17-19`.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/thumbRung.test.ts src/components/pickerFormat.test.ts src/components/Picker.formats.test.tsx src/components/TagPicker.formats.test.tsx src/components/VariablePicker.formats.test.tsx --coverage.enabled=false`,
  then `npx tsc --noEmit`.
- Done when: all picker format tests green with no test file edited. If one
  fails, the hoisted string drifted — fix the module, not the test.

## Task 2 — `MultiSelectPills`

Simplest of the three: one floor on one `Pill`, applied through `className`
(`Pill.tsx:233`). It proves the rung plumbing end to end before the hard
component.

- New `react/src/components/multiSelectFormat.ts` — start it with the pills'
  rung; the panel's rung lands in Task 3 in the same file (one family, one table).
- `MultiSelectPills.tsx` — `format?: MultiSelectPillsFormat` with JSDoc stating
  each rung ("`desktop` the pills as drawn; `tablet` each pill on a 40px box;
  `mobile` on the kit's 44px floor — nothing is hidden, there is no `+N` cap"),
  `MULTI_SELECT_PILLS_FORMATS`/`MultiSelectPillsFormat` exported and added to
  `components/index.ts`; floor applied at the `Pill` at `:286-313`.
- New `MultiSelectPills.formats.test.tsx`: one `it` per rung, plus the twin test
  (`Picker.formats.test.tsx:187-200` idiom) that `format="desktop"` renders the
  unpinned twin byte for byte. Assert against a real `min-h-11` string, and say
  in a comment that the floor *is* the height claim — jsdom lays nothing out.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/MultiSelectPills.test.tsx src/components/MultiSelectPills.formats.test.tsx src/components/multiSelectFormat --coverage.enabled=false`
  and `npx tsc --noEmit`.

## Task 3 — `MultiSelectPanel`

- Same file, second rung table: `{ cardFloorClass, columns }`, `desktop` =
  `{ undefined, undefined }`.
- `MultiSelectPanel.tsx` — move `columns` out of the destructuring default
  (`:216`) into a resolution `columnsProp ?? (isMobile ? 1 : 2)`, keeping the
  1..`MAX_COLUMNS` clamp (`:396-398`) after it. `undefined` still means 2, so
  desktop cannot drift. Floor on the card at `:513` (next to `h-full`).
- JSDoc must state the one thing a reader will ask: a pinned `columns` wins over
  the rung, and `mobile` goes one column wide only when nobody pinned it.
- New `MultiSelectPanel.formats.test.tsx`: rung tests + twin. The column claim
  is testable *in jsdom* unlike a height — the grid writes
  `grid-template-columns` inline (`:440`) and `MultiSelectPanel.test.tsx:341`
  already queries `[style*='grid-template-columns']`, so assert
  `repeat(1, minmax(0, 1fr))` at `mobile`, `repeat(2, …)` with no `format`, and
  `repeat(3, …)` when a caller pins 3 on a phone.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/MultiSelectPanel.test.tsx src/components/MultiSelectPanel.formats.test.tsx --coverage.enabled=false`
  and `npx tsc --noEmit`.

## Task 4 — `DatePicker` field and calendar floors, no sheet yet

Design's rung table, desktop column verbatim.

- New `DatePicker/datePickerFormat.ts` — `DESKTOP` all-`undefined`, `TABLET` the
  40px floors, `MOBILE` the 44px floors plus `inputTextClass: "text-base"` and
  `fieldFloorClass: "min-h-11"`; `pickDatePickerRung`.
- `DatePicker/types.ts` — `format?: DatePickerFormat`, `@default "desktop"`,
  JSDoc naming what each rung renders (and that none of them drops the footer,
  the weekday header, or `showOtherMonths`).
- Apply: day cell (`DayGrid.tsx:238`), month/year cells (`CalendarPanel.tsx:365`),
  title buttons (`:391, :411`), nav `IconButton` (`:97` — floors as classes, not
  a bigger `size`, so the glyph does not rescale), field buttons
  (`DatePicker.tsx:550`), field floor and input text (`:673-675, :715`).
  `fieldSize` still flows to the footer buttons unchanged (`:584`).
- The rung must be threaded to `DayGrid`/`CalendarPanel` through props, resolved
  once in `DatePicker.tsx` and passed down — not re-resolved in each child.
- New `DatePicker.formats.test.tsx`: one `it` per rung per grown target, plus
  the twin test. The footer's ≈44px at `md` (`Theme.ts:460`) is already at the
  floor — assert it is *untouched*, which is the honest desktop claim.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/DatePicker --coverage.enabled=false`
  and `npx tsc --noEmit`. The 46-button inline assertion (`DatePicker.test.tsx:509`)
  and the width assertions (`:233, :242, :251`) must pass untouched.

## Task 5 — the calendar's bottom sheet

Design Decisions 2, 7, 8 and invariants 1-7. Highest-risk task; it goes last so a
bad diff cannot contaminate the simpler ones.

- `styles.css` — sheet modifiers next to the existing ones (`:827-857`):
  a `--sheet` rule clearing the 320px cap (scoped — the comment at `:852-854`
  explains why the cap must survive for the card), and slide keyframes keeping
  the `date-picker-overlay-enter`/`-leave` **class** names. If the animation
  *name* changes, widen the accepted set at `DatePicker.tsx:331-336` or the
  phase machine never unmounts. Reduced motion keeps a real 1ms animation, as
  `:890-898` does.
- `DatePicker.tsx` — in the portal branch only (`:633-645`): render the scrim as a
  **sibling** of the overlay (the `createPortal` child becomes a fragment —
  `Picker.tsx:837-851` for why it cannot be a child), keep the hook called and
  gate first paint, read only `zIndex` and `visibility` from it
  (`Picker.tsx:854-863` is the model), and apply `useSheetScrollLock(open &&
  isSheet)` from `hooks/useSheetScrollLock.ts`. `appendTo="self"` and `inline`
  paths must not change by one character.
- `CalendarPanel.tsx` — `aria-modal` on the existing dialog (`:536`), no new role
  on the wrapper (Decision 7); grabber inside the card gated `isSheet &&
  !inline`, `aria-hidden`, not a control (invariant 5 and the `Picker.tsx:892-898`
  precedent).
- Focus: opening a sheet moves focus along the path at `:304-307`, closing
  returns it with `focusInput()` (`:384-387`).
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/DatePicker --coverage.enabled=false`,
  `npx tsc --noEmit`, then the docs preview that queries the overlay class:
  `TMPDIR=$PWD/.tmp npx vitest run demo/src/kit-docs/components/datepicker --coverage.enabled=false`.
  New cases in `DatePicker.formats.test.tsx`: sheet present at `mobile` and
  absent at the other two rungs; `role="dialog"` count is exactly 1 with the
  sheet open; the overlay's `firstElementChild` is still the `Panel`; inline mode
  still renders no `.dp-date-picker-overlay` (`:507`) and still counts 46
  buttons; animation completes with the sheet's `animationName`.
- Then look at it in the playground at 390px. A rung that only passes tests is
  not done; the CodeBlock header was green and wrong.

## Task 6 — docs

- The three pages (`DatePickerPage`, `MultiSelectPanelPage`, `MultiSelectPillsPage`)
  get a `PropDoc` row for `format` saying what each rung renders and drops, in
  the same voice as the picker page's; the three playgrounds get a `format`
  choice in a `views` group copying `pickerPlayground.ts:266-277`, wired in the
  `*Playground.tsx` props.
- The datepicker docs move off the deprecated alias: 26 references across the 7
  files in `demo/src/kit-docs/components/datepicker/`, plus any
  `format=` passed to a `DatePicker` elsewhere in the demo (`I18nPlayground.tsx`
  does). Each becomes `dateFormat`; the ladder's `format` is only ever set by the
  new playground control.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run demo/src/kit-docs/components/datepicker demo/src/kit-docs/components/multi-select-panel demo/src/kit-docs/components/multi-select-pills --coverage.enabled=false`
  — the snippet/preview guards fail loudly if a control prints a prop the page
  does not document. Then `npx tsc --noEmit -p tsconfig.json` from `react/demo`
  (the `react/` tsconfig does not include `demo/`); expect only the known
  pre-existing errors elsewhere.
- Update `docs/component-mobile-readiness.md`: three rows move to shipped, with
  the rung's real content — including that `DatePicker`'s `format` name came from
  a rename and `format="dd/MM/yyyy"` still works.

## Task 7 — bookkeeping

- Spec gets any decision amendments that came out of implementing; this plan
  gets its Deviations entries filled in honestly, including anything skipped.
- Vue parity is an open question for the maintainer, not a silent follow-on.

## Verification summary

```
cd react
TMPDIR=$PWD/.tmp npx vitest run src/components/DatePicker src/components/MultiSelectPanel.test.tsx \
  src/components/MultiSelectPills.test.tsx src/components/MultiSelectPanel.formats.test.tsx \
  src/components/MultiSelectPills.formats.test.tsx src/components/thumbRung.test.ts \
  src/components/pickerFormat.test.ts src/components/Picker.formats.test.tsx --coverage.enabled=false
TMPDIR=$PWD/.tmp npx vitest run demo/src/kit-docs/components/datepicker \
  demo/src/kit-docs/components/multi-select-panel demo/src/kit-docs/components/multi-select-pills \
  --coverage.enabled=false
TMPDIR=$PWD/.tmp npx tsc --noEmit
```

Targeted files only. No `npm test`, no repo-wide eslint, no commits.

## Deviations

1. **The batch was mislabelled and the spec says so before designing.** It was
   chosen as "the popup family" on the assumption that all three components had a
   popup and the picker sheet would drop into each. `MultiSelectPanel` and
   `MultiSelectPills` have none — no portal, no `fixed`, no anchoring, no sheet
   word in either file — so the sheet applies to `DatePicker` only and the other
   two get a target floor and a column collapse. Writing the design against the
   label instead of the source would have invented a popup to retrofit.
2. **A public prop is renamed to obey the ladder rule.** `format` → `dateFormat`
   on `DatePicker`, alias kept working. AGENTS.md does not offer an alternative
   name for a view prop, and the kit's own deprecated aliases are the precedent
   for doing it without breaking callers. It is a 26-reference docs sweep and one
   public deprecation — the honest cost of not forking the vocabulary.
3. **The sheet geometry moves out of `pickerFormat.ts` into `thumbRung.ts`.**
   `pickerFormat.ts` is not exported from the barrel and has four importers, so
   this is internal. Its rung keeps every picker-specific field; only the shared
   constants are hoisted. If the pickers' format tests need editing, that is a
   bug in the hoist, not a test to update.
4. **No i18n strings are added.** `DatePicker`'s sheet reuses
   `kit.datepicker.panelAriaLabel` rather than gaining a `sheet` key like the
   pickers have. Deliberate: the catalogs are another agent's active area, and a
   label the panel already carries says the same thing.
5. **No `// SKETCH:` markers.** The rung tables are small, self-contained, and
   carry the JSDoc the review needs — same reasoning as the Tier 1 plan.
6. **What implementing found.** Eight things the design did not say, each of which
   changed code:

   1. **`DatePicker`'s `format` had to become a union, so the ladder lost its type
      safety on that one component.** `format` (the deprecated date token) and
      `format` (the ladder) are the same key, so the prop is
      `ComponentFormat | string`: a value in `COMPONENT_FORMATS` selects a rung, any
      other string is the token, and `dateFormat` wins when a half-migrated caller
      passes both. The cost is real — `format="moblie"` now compiles and then makes
      date-fns throw at render, where a `ComponentFormat` union would have caught it
      at the call site. Rejected alternatives: dropping the alias (breaks callers,
      and Deviation 2's promise was that the old spelling keeps working) and
      accepting the token only under `dateFormat` (same break). This is the one place
      the kit's vocabulary rule bends, and it is why `dateFormat` exists at all.
   2. **`DATEPICKER_FORMATS`, not `DATE_PICKER_FORMATS`.** The spec spelled it with
      the underscore; every sibling in `common/` and in `pickerFormat.ts` is
      `<Component>_FORMATS` read as one word (`STAT_CARD_FORMATS` is the exception
      because `StatCard` is one word). Followed the code, not the spec.
   3. **`pickSquareFloor` was added to `thumbRung.ts`.** The spec gave the linear
      helper only; `DatePicker`'s day cells, nav buttons and field icons are square
      targets that want `min-h-11 min-w-11`, and bolting `min-w-11` on at each call
      site is how the two halves drift apart.
   4. **The field's thumb floor applies only when the field is not in a row.**
      `min-h-11` loses to a parent's `h-full` in a flex row, so flooring a field that
      lives inside an `InputAddon` row buys nothing and advertises something false;
      the floor is applied in the standalone case only.
   5. **No new scroll-lock hook file.** The plan called for one; `useSheetScrollLock`
      already existed in `src/hooks` (used by the picker sheets), so it was added to
      the barrel and reused rather than duplicated — the shared-source rule applies
      inside a kit too.
   6. **The day cell's width left the rung and became a sheet property.** The rung
      carried `min-h-11 min-w-11`, but seven cells at 44px are 332px wide plus the
      grid's 24px of padding — wider than a 320px viewport, and the sheet wrapper
      clips with `overflow-hidden`, so the seventh column was simply gone. The mobile
      rung now carries the height only, and the sheet adds `w-full` per cell so each
      of the seven columns is as wide as the phone has: 53px at 400px, 44px from
      332px up, ~42px at 320px. A 42px cell is under the floor by 2px and is the
      honest answer on a 320px screen — clipping is worse than 2px. `appendTo="self"`
      keeps the rung's `w-8`, where a percentage of a max-content card is nothing.
      The tablet rung keeps `min-h-10 min-w-10`: 7×40+24 = 304, which fits the card.
   7. **A focus guard, or the sheet opened forever.** Closing the mobile sheet
      returns focus to the input, the input has `showOnFocus`, and `showOnFocus`
      opens the calendar — an infinite close/open loop that only exists on the sheet
      path, because the desktop card's blur handling never handed focus back on
      purpose. Fixed with `returningFocusRef`: the return sets a flag, the input's
      `onFocus` consumes it instead of re-opening. No existing test covered it;
      `DatePicker.formats.test.tsx` now does.
   8. **`aria-modal` only on the sheet.** The desktop card has always been a
      non-modal `role="dialog"` under a field it can be typed into; declaring it
      modal would have been a behaviour change nobody asked for. The sheet traps the
      page behind a scrim, so it is the one that says so.

   9. **A floored box needs its glyph and its margin dressed too, or the rung reads
      as padding.** The first pass gave the field's clear and toggle buttons their
      40px/44px boxes and stopped there. At the default `size` those buttons are 20px
      around a 20px glyph, so the glyph fills the box; a 44px box around that same
      glyph has 12px of air on each side, and the `ml-2` that had been separating two
      small boxes stayed in front of them, so the space between the text and the glyph
      went from 8px to about 20px. The field looked as though the rung had added
      padding inside it — which is what the review caught, and it is a fair thing to
      catch, because that gap is what a person sees. The rung now also carries
      `fieldGlyph` (the icon scale's `md` — 24px, the size an `lg` field already
      draws) and `fieldGapClass` (`ml-0`), applied to the leading icon and both
      trailing glyphs alike so the proportion of glyph to box is desktop's proportion
      at every rung. `undefined` at `desktop`; the desktop class strings are untouched
      and the main suite's class-list equality still passes.

   10. **The floor had to replace the field's vertical padding, not stack on it.**
      Same complaint, second pass, and this one was measurable: off the rendered
      screenshots the desktop field is 37px tall with 13px of air above the text while
      the `mobile` field was **61px with 24px** — the 44px floor plus the size token's
      `py-2` outside it, because the button the rung floors to 44px lives *inside* the
      field's padding and pushed the box past the field's own `min-h-11`, which never
      got to be the answer. A control a third taller than desktop is not a thumb floor.
      The rung now carries `fieldPadClass` (`py-0`) and replaces `sizeToken.py` — a
      replacement, not an append, because two `py-*` classes on one element are a
      same-specificity fight the stylesheet's order decides; the underline variant's
      `pt-2 pb-3` is replaced the same way with the rule still on the box's bottom edge.
      The field is 44px with the text 10px from the top, against desktop's 36px and
      12px, and the floored button now fills the field's height so the whole right-hand
      band is the tap target. The horizontal inset was never involved: `px-3`, 12px,
      identical on all three rungs. `undefined` at `desktop`; the class strings there
      are byte-identical and the main suite's class-list equality still passes.

   On the demo side, one change the plan did not call for: `MultiSelectPanel`'s
   `columns` control gained a **"Let the rung answer"** unset option, and its default
   became that option. With `columns` always pinned to a number the mobile rung's
   one-column answer was invisible in the playground, which is exactly the case
   AGENTS.md says must be selectable to exist. `columnsOf` now returns
   `number | undefined` and the stage's caption reads the resolved count from
   `tracksOf`, so the sentence still names a number either way. `MultiSelectPills`
   needed no such change — it has no rung-supplied default to hide.
