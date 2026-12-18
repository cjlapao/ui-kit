# Thumb-rung quick wins — implementation plan

Date: 2026-12-16 · Spec:
[`2026-12-16-thumb-rung-quick-wins-design.md`](../specs/2026-12-16-thumb-rung-quick-wins-design.md)
· Package: `react/` (Vue parity open, see Deviations).

## Tasks

### 1. `MultiToggle` — raise the track to the thumb row

- [x] `MULTI_TOGGLE_FORMATS` / `MultiToggleFormat` beside the other
      component-owned aliases; `format?: MultiToggleFormat` with a JSDoc that
      says the rung **sizes and never trims**.
- [x] `resolveRungSize(rung, size)` immediately after `sizeTokens`: `mobile`
      floors `xs|sm|md` at `lg`, `tablet` floors `xs` at `sm`, `lg|xl` never
      move. `sizeTokens[resolvedSize]` feeds track *and* label classes; the
      `maxOptionWidth` callback now depends on `resolvedSize`, so the measured
      width matches the row drawn.
- **Verify:** `src/components/MultiToggle.test.tsx` →
      `describe("MultiToggle — mobile format")`: mobile `xs` wears the *real*
      `lg` row's class list (`h-11`, `text-base`); tablet `xs`→`sm` row,
      `md` unchanged; `lg|xl` identical at all rungs; `format="desktop"` twin
      byte-identical to an unpinned render while `mobile` is not; nothing
      trimmed (labels, icons, `.multi-toggle-indicator`).

### 2. `CodeBlock` — put the copy button on the floor

- [x] `CODE_BLOCK_FORMATS` / `CodeBlockFormat` + documented `format` prop.
- [x] `copyFloorClass`: `min-h-11 min-w-11` at `mobile`, `min-h-10 min-w-10`
      at `tablet`, `undefined` otherwise — passed to the copy `IconButton`,
      which keeps `size="xs"` so the glyph does not rescale.
- **Verify:** `CodeBlock.test.tsx` → `describe("CodeBlock — mobile format")`:
      floor classes present per rung and absent at `desktop`; `format="desktop"`
      markup identical to the unpinned twin (ids normalised — the tooltip
      wrapper mints a `useId` per mount); header, filename, all three line
      numbers and the copy button's accessible name survive `mobile`.

### 3. `SpeedDial` — grow the fan, and stop hiding labels behind hover

- [x] `SPEED_DIAL_FORMATS` / `SpeedDialFormat` + documented `format` prop.
- [x] `raiseItemSize(rung, size)` (mobile floor `lg`, tablet floor `md`) applied
      to the main button, the fan default and each `item.size`; `unit` is
      computed from the raised sizes so the fan lays out for what it drew.
- [x] Local `useCanHover()` (`matchMedia("(hover: none)")`, listens for
      `change`, absent `matchMedia` keeps hover semantics) — no shared hover
      hook exists in `src/hooks/`. `hoverOnlyLabels` is
      `type === "circle" && canHover && format === "desktop"`; a non-hoverable
      device reveals labels on open **with no `format` prop at all**.
- **Verify:** `SpeedDial.test.tsx` → `describe("SpeedDial — mobile format")`:
      `xs`+`mobile` main button class list **equals a real `size="lg"` render**,
      and the per-wrapper `transform` values equal the `lg` fan's and differ
      from the unpinned `xs` fan's; a per-item `size:"xs"` override is raised to
      a real `lg` item's classes; `tablet` equals the `md` row; circle labels
      are `group-hover:opacity-100` on desktop and `opacity-100` at mobile; a
      stubbed `matchMedia` reveals labels with no `format`; `format="desktop"`
      markup identical to the unpinned twin.

### 4. Playground + docs

- [x] `MultiToggle`: `format` choice control in the *sizing* group, prop wired
      in `MultiTogglePlayground.tsx`, `PropDoc` row repeating the JSDoc.
- [x] `CodeBlock`: `format` choice control in the *chrome* group (emits nothing
      at `desktop`), prop wired, `PropDoc` row.
- [ ] `SpeedDial`: **no kit-docs page exists** — see Deviations.
- **Verify:** `npx vitest run demo/src/kit-docs/components/{multi-toggle,code-block}`
      — 107 tests pass, including the house guard *"documents every prop its
      controls can print"*.

### 5. Public surface

- [x] `MULTI_TOGGLE_FORMATS` / `type MultiToggleFormat`,
      `CODE_BLOCK_FORMATS` / `type CodeBlockFormat` and
      `SPEED_DIAL_FORMATS` / `type SpeedDialFormat` added to the barrel
      (`src/components/index.ts`) the way `STAT_CARD_FORMATS` is exported —
      otherwise the rung is usable inside the kit and invisible to a host.
- [x] Each const is the theme's own array (`= COMPONENT_FORMATS`), asserted in
      `src/theme/componentFormat.test.ts` alongside `StatCard` and `Gantt`:
      identity, not a copy, so one `format` state can be lifted and handed to
      all of them without a cast.
- **Verify:** `npx vitest run src/theme/componentFormat.test.ts` → 6 tests pass.

### 6. Audit correction

- [x] `Menu`'s P1 row was a misread (tap already opens a tier); corrected in
      [`component-mobile-readiness.md`](../../component-mobile-readiness.md),
      no code change. `MultiToggle`, `CodeBlock`, `SpeedDial` rows now record
      the shipped rung.

## Verification actually run

```
TMPDIR=$PWD/.tmp npx vitest run src/components/{MultiToggle,CodeBlock,SpeedDial}.test.tsx src/theme/componentFormat.test.ts --coverage.enabled=false
  → 106 tests passed (15 new rung tests + 3 new ladder tests)
TMPDIR=$PWD/.tmp npx vitest run demo/src/kit-docs/components/multi-toggle demo/src/kit-docs/components/code-block --coverage.enabled=false
  → 107 tests passed
TMPDIR=$PWD/.tmp npx tsc --noEmit                     (react/src)  → clean
TMPDIR=$PWD/.tmp npx tsc --noEmit -p tsconfig.json    (react/demo) → only the pre-existing errors
      (`custom-icon/examples/ConsumerIcons.tsx`, `gantt/GanttPlayground.tsx`,
      `radio/*`, `stat-tile/examples/Drilldown.tsx` — none touched by this slice;
      the only error reported in a file I edited is `multiTogglePlayground.ts:272`,
      the pre-existing `showToneDot` custom field, 100 lines above my addition)
```

## Deviations

1. **Spec and plan were written after the code.** Sketch mode was on (other
   agents are editing `Gantt`, `TaskBoard`, `icons` and the i18n catalogs in the
   same tree), and the ask was "start with the tier 1 so we can test it" — so the
   three components landed first and this document is the record. Read it as a
   design doc that the implementation had already settled, not as a plan that
   was followed; the decisions themselves are unchanged.
2. **`SpeedDial`'s rung has no playground control**, because `SpeedDial` has no
   kit-docs page at all (no entry in `demo/src/kit-docs/registry.ts`, zero
   references under `demo/src/kit-docs/`) — a fact worth fixing on its own
   merits. The rung is covered by tests and documented in its JSDoc, but the
   AGENTS.md rule *"a playground control exposes every rung"* is unmet for this
   one component until a page exists. Not stubbed here: a page is a fixture,
   examples, snippet tests and a registry entry — its own task.
3. **`useCanHover` is local to `SpeedDial`** rather than a `src/hooks/` export.
   It has one consumer; promoting it to a shared hook before a second one exists
   is the kind of API the audit exists to catch. `ExpandableButton` keeps its own
   inline `matchMedia` (`ExpandableButton.tsx:637`) — if a third caller appears,
   all three should move together.
4. **No Vue parity pass.** `MultiToggle`, `CodeBlock` and `SpeedDial` each gained
   a `format` prop that the Vue kit does not have yet, so the two kits now differ
   on three components. Open question for the maintainer, not acted on.
5. **No `// SKETCH:` markers** on the new branches: the code is small,
   self-contained and already carries the JSDoc the review needs.
6. **Task 2 shipped a visual regression and was fixed after review.** The first
   cut grew the copy button and left the header row's `py-2` alone; the row is a
   flex row as tall as its tallest child, so the rung handed the phone a 60px
   header (56px at `tablet`) against desktop's 44px — desktop is already at the
   floor, an `h-7` `xs` button over `py-2`. Fixed by swapping `py-2` for `py-0`
   on that row at the two grown rungs, which puts `mobile` back on 44px and
   `tablet` on 40px, and covered by a new test. Recorded because the task's own
   tests stayed green the whole time: class-list equality proves *which classes*,
   not *what the browser paints*, and jsdom has no layout. Any rung that grows a
   control should ask what its container's height is derived from — here, and in
   the fan geometry for `SpeedDial`, which is why `unit` is recomputed from the
   raised sizes rather than left alone.
