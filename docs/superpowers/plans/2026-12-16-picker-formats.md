# Picker family — the format ladder: implementation plan

Date: 2026-12-16 · Spec: `docs/superpowers/specs/2026-12-16-picker-formats-design.md`
Mode: parallel sketch (other agents in Gantt/i18n/icons) — targeted tests only,
readable diff, `// SKETCH:` where polish is owed.

Build order is bottom-up: the shared table first, then the picker with the most
behaviour, then the two that copy its shape. Each task lists how it is verified —
`npx vitest run` from `react/`, never the full suite while sketch mode is on.

## 1. The shared rung table — `react/src/components/pickerFormat.ts` (new)

`pickPickerRung(format)` → `{ isMobile, isTablet, rowClass, searchRowClass,
searchInputClass, filterChipClass, pillCap, triggerFloor, sheet }`, plus
`PICKER_SHEET_MAX_HEIGHT` / `PICKER_SHEET_LIST_MAX_HEIGHT` (`72vh` / `56vh`).
Desktop returns today's literals verbatim so the desktop branch cannot drift by
accident; `sheet` is `undefined` on both anchored rungs.

*Verify:* `npx vitest run src/theme/componentFormat.test.ts -t "picker"` — the
three alias assertions land here (`expect(PICKER_FORMATS).toBe(COMPONENT_FORMATS)`).

## 2. `react/src/hooks/useSheetScrollLock.ts` (new)

`useSheetScrollLock(active)` — while `active`, pin `document.body` overflow and
restore on cleanup. Export from `react/src/hooks/index.ts`.

*Verify:* covered by the sheet cases in task 3.

## 3. `Picker.tsx` — the ladder, and the sheet, end to end

- `format?: PickerFormat` prop + `PICKER_FORMATS` / `PickerFormat` aliases; JSDoc
  states each rung and what `mobile` ignores (`dropdownWidth`, `panelCorner`).
- `const rung = pickPickerRung(format)`; `const isSheet = !!rung.sheet`.
- **Wrapper**: on the sheet, `fixed inset-x-0 bottom-0 max-h-[72vh] overflow-hidden
  rounded-t-2xl` and `style={{ zIndex: style?.zIndex }}` — the anchor hook still runs
  and still gates first paint, only its z is read. Otherwise untouched.
- **Scrim** as a *sibling* of the popup root inside the same portal
  (`fixed inset-0 bg-neutral-900/40`, `zIndex - 1`) so the existing `pointerdown`
  handler dismisses it. `SKETCH:` note — the three siblings are polish-pass merge
  material.
- **Chrome**: `role="dialog"`, `aria-modal`, `aria-label={t("kit.picker.sheet")}`;
  `Panel corner={isSheet ? "square" : panelCorner}`; grabber row above the search.
- **Dressing**: search row / search input / filter chip / option row / group header /
  create row take `rung.*`; the list takes `rung.sheet?.listMaxHeight` in place of
  `computedMaxHeight` on the sheet rung; trigger floor is
  `triggerMinHeight || rung.triggerFloor` (an explicit `lines` still wins).
- **Pills**: drop the `maxPillsShown = 3` destructuring default →
  `const pillCap = maxPillsShown ?? rung.pillCap ?? 3`.
- **Footer** (multi only): `Clear · N selected · Done`, with
  `padding-bottom: env(safe-area-inset-bottom)`. The existing in-card clear row stays
  for the anchored rungs; `SKETCH:` note to merge the two.
- `useSheetScrollLock(open && isSheet)`.

*Verify:* `npx vitest run src/components/Picker.test.tsx -t "format"`.

## 4. `TagPicker.tsx` — same shape, its own vocabulary

Same nine edits, `kit.tagpicker.done` / `kit.tagpicker.sheet`, its own wrapper
`data-slot="tagpicker-popup"`, its own pills. No new behaviour of its own beyond
what its desktop card already does.

*Verify:* `npx vitest run src/components/TagPicker.test.tsx -t "format"`.

## 5. `VariablePicker.tsx` + `VariableMenu.tsx`

`VariablePicker` takes the ladder; on the sheet it hands `VariableMenu` one new
additive prop, `sheet?: boolean` `@default false`, which swaps the card radius,
caps the list at the rung height, and lets the wrapper own the width. Its title row
becomes the sheet header with the existing `kit.variablepicker.close`; source tabs
stay a segmented row under it. `SmartInput` and `MarkdownEditor` never pass `sheet`,
so their cards cannot move.

*Verify:* `npx vitest run src/components/VariablePicker.test.tsx -t "format"` and
`src/components/SmartInput.test.tsx -t "VariableMenu"` (the untouched-consumer guard).

## 6. i18n — five keys, five locales

`kit.picker.done`, `kit.picker.sheet`, `kit.tagpicker.done`, `kit.tagpicker.sheet`,
`kit.variablepicker.sheet` in `common/i18n/builtIn/{en,es,fr,de,pt}.ts`. **Shared-file
caution:** those five are dirty from Gantt i18n work; edits stay inside the
`picker` / `tagpicker` / `variablepicker` blocks.

*Verify:* `npx vitest run src/i18n` (the parity test across locales).

## 7. Barrel + playground

`components/index.ts` exports the three alias pairs. Each of
`pickerPlayground.ts` / `tagPickerPlayground.ts` / `variablePickerPlayground.ts`
gains the `Format` choice (surface group) forwarded by the props builder, a
per-rung `hintFor` note, and a mobile preview case.

*Verify:* `npx vitest run demo/src/kit-docs/components/picker
demo/src/kit-docs/components/tag-picker demo/src/kit-docs/components/variable-picker`.

## 8. Type-check, then report

`npm --prefix react run lint` is the last step and the only non-targeted command;
if the tree is dirty from another agent's work, its errors get reported, not fixed.

## Deviations from spec

Six things came out differently in the code than in the table. None of them
changes a rung's meaning; each is a place where the spec's literal text was
either wrong about the kit or silent about something the kit required.

1. **TagPicker's mobile footer carries `Done` and nothing else.** The spec
   wrote the footer as `Clear · N selected · Done` for both multi pickers.
   TagPicker has no bulk-clear on any rung — `value` is the caller's array and
   the component has never offered a way to empty it — so inventing one for a
   phone alone would have made `mobile` a rung with a capability the desktop
   card lacks. The footer is `Done` only, and `Done` only dismisses.
2. **`VariableMenu` needed two props, not a geometry swap.** The component owns
   neither its corner nor its width — the caller passes `corner` and the Panel
   sizes itself — so the sheet rung is `sheet?: boolean` (dock the Panel to the
   bottom edge, `w-full`, grabber row) plus `thumb?: boolean` on `VariableRow`
   (`min-h-11`). Both default to the current behaviour, which is why
   `SmartInput` and `MarkdownEditor` are provably untouched: they pass neither.
3. **The sheet's corners are `corner="none"`, not `"square"`.** `"square"` is
   not a member of `SurfaceCorner`; the wrapper's own clip owns the sheet's
   `rounded-t-2xl`, and the Panel must not round its top against it.
4. **VariablePicker's *field* input stays on the field's own type scale.** The
   rung table's `text-base` search-input class was written for the search box
   *inside* a popup. VariablePicker's editable field is themed with the rest of
   the input family (`variant`/`corner`/`size`), and bumping only its mobile
   rung would put it out of step with every other field in a form. The iOS
   zoom-on-focus concern is real there too, and is left as a theme decision for
   the input family rather than settled under a picker's name.
5. **New rung tests live in new files.** `pickerFormat.test.ts`,
   `*.formats.test.tsx` and `VariableMenu.sheet.test.tsx` were added rather
   than appended to the four large existing test files, so the diff is one
   reviewable unit and no other agent's work collides with it mid-flight.
6. **The playground's pill-cap control means nothing at its own default.**
   Both stages used to hand `maxPillsShown` / `tagLimit` to the component
   unconditionally, which pinned the rung at three pills everywhere and made
   the mobile sheet contradict its own hint. Now a control left at its default
   is read as *no opinion* and the prop is omitted so the rung decides; a
   number typed by hand still wins on every rung, and the captions name who
   decided ("`tagLimit` is 3" versus "the mobile rung caps the row at 1"). The
   pages' props tables gained a `format` row each, which their own
   documents-every-control test requires.
