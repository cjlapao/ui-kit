# Gantt mobile format — implementation plan

Spec: `docs/superpowers/specs/2026-12-15-gantt-mobile-format-design.md`.
Ground rules: desktop renders stay byte-identical (guard test first, not
last); no double quotes inside `@default` JSDoc strings (build hazard);
`common/` stays framework-agnostic; new i18n keys land in **all five**
catalogs in the same commit as the code that reads them; commit only files
this task touched, by explicit pathspec.

## Task 1 — Shared vocabulary (`common/gantt/`)

- [x] New `common/gantt/status.ts`: `GANTT_STATUSES = ["not-started",
      "running", "finished", "milestone"] as const`, `type GanttStatus`,
      `deriveGanttStatus(task, nowMs?)` — milestone type wins, `progress
      >= 1` → finished, `> 0` → running, else not-started (doc block says
      why: the model has no status field; the derivation is the truth
      `progress` already carries, `badge`/`badgeColor` stay the override
      hatch).
- [x] `common/gantt/time.ts`: `formatRelativeDay(ms, referenceMs, locale?)`
      via `Intl.RelativeTimeFormat` day-diff of `startOfDay`s — "Today" /
      "Yesterday" / "Tomorrow" / localized fallback; beside `formatClock`.
- [x] `common/gantt/index.ts` re-exports both; `status.test.ts` lives beside
      `gantt-engine.test.ts` in `react/src/components/Gantt/` (where the
      engine's tests live), asserting the ladder order and each derivation
      branch incl. the `progress` 0/1 boundaries and the milestone type.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/Gantt/gantt-engine src/components/Gantt/status --coverage.enabled=false` (from `react/`).

## Task 2 — The rung (`Gantt.tsx` props + fork)

- [x] Extend the theme import with `COMPONENT_FORMATS` + `type
      ComponentFormat`; `GANTT_FORMATS = COMPONENT_FORMATS; type GanttFormat
      = ComponentFormat;` with the ladder JSDoc (desktop = the chart;
      tablet = the same chart at `rowHeight` 36; mobile = the expandable
      list — timeline, scale, grid, column header, link layer and zoom pill
      **not mounted**; which props mobile accepts-and-ignores, said out
      loud).
- [x] `format = "desktop"` in the destructure; `isMobile`/`isTablet` beside
      `tableFramed`; `rowHeight = isTablet ? 36 : DEFAULT_ROW_HEIGHT` when
      unpinned (`rowHeight ?? (…)` — explicit always wins, on every rung).
- [x] Fork at the single clean point (inside `<div className="flex h-full
      min-h-0 flex-col">`, 1397): `{isMobile ? <GanttMobileList … /> : <>…
      three existing siblings …</>}` — the root `<Panel>` (data-gantt,
      aria-busy, tabIndex, aria-label, onKeyDown) untouched.
- [x] Pass `GANTT_FORMATS`/`GanttFormat` through `Gantt/index.ts`.
- Verify: existing `Gantt.test.tsx` untouched — all 86 `it`s still green
  (the byte-identity proof until Task 4 pins it).

## Task 3 — The mobile view (`Gantt/GanttMobileList.tsx`, private)

- [x] Sections: kit `Accordion` (`variant="none"`, `multiple`, chevron left,
      `useAccordion` seeded from `lane.open`/`mobileOpenAll`; `onItemToggle`
      keeps `toggleLane` in sync so collapse survives a format flip). Lane
      header: `title` = label; `badge` = `{n} task(s)` via `taskCount` ICU;
      `actions` = `NN%` over `Progress size="xs" motion="none"
      color={lane.color ?? color}` from `laneRollupProgress`.
- [x] `GanttMobileTaskRow`: title (milestone glyph); status `Pill` (tone
      from `mobileStatusTones` defaults running-amber/not-started-neutral/
      finished-green/milestone-blue, `icon` Spinner/Check/dot, `badge`/
      `badgeColor` override); time sentence via `formatRelativeDay` +
      `formatClock` (`startedOn`/`startsOn`/`doneOn`); running-only elapsed
      bar (hairline track, start dot, fill to *now*, hollow handle,
      `04:30`/`Now` captions); tap → `setSelected`, selection tokens like
      the chart's rows.
- [x] Top controls: two `Tabs variant="segmented" size="xs"` groups
      (grouping By lane|Flat; scope Today|This week|All) honoring
      `controlsVariant`/`controlsTone` and the `mobileShow*` switches;
      `dateScope` filters tasks overlapping `today`-anchored day/ISO week/
      everything; the header strip (icon/subtitle/title/actions/
      headerActions) renders above them.
- [x] Loading/empty: same ternary shape as the chart body —
      `data-gantt-skeleton` (`loadingState ?? GanttMobileSkeleton`, built
      from `Shimmer`), `data-gantt-empty` + `emptyState ?? allLabels.empty`,
      loading freezes the two Tabs groups.
- [x] All `mobile*` props + JSDoc with `@default`s per the spec; the
      accepted-and-ignored list echoed in the `format` JSDoc.
- Verify: `npx tsc --noEmit -p tsconfig.json` clean.

## Task 4 — Tests (`Gantt.test.tsx` + ladder test)

- [x] `describe("Gantt — mobile format")`: renders sections/counts/
      percents/status/times; the absence list (`data-gantt-bar`,
      `data-gantt-toolbar`, column header, link layer all null — "not
      hidden, absent"); tap expands (`aria-expanded`, `inert` when
      collapsed); flat grouping; `dateScope="today"` hides next-week tasks;
      tap emits `onSelect(id)`; `loading` keeps `aria-busy` +
      `data-gantt-skeleton` and disables the controls; `emptyState` node
      shows; explicit `renderMobileTask` replaces a row.
- [x] `describe("Gantt — tablet format")`: default tablet === pinned
      `rowHeight={36}` render; !== default desktop; explicit `rowHeight`
      wins; and the guard — `format="desktop"` innerHTML === no-format
      innerHTML (and the chart's `data-gantt-grid` rows measure 44px).
- [x] `componentFormat.test.ts`: `expect(GANTT_FORMATS).toBe(COMPONENT_FORMATS)`.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run src/components/Gantt --coverage.enabled=false`.

## Task 5 — i18n (all five catalogs, one commit with Task 3)

- [x] `common/i18n/builtIn/{en,es,fr,de,pt}.ts`: `kit.gantt.groupLane`,
      `groupFlat`, `scopeWeek`, `scopeAll`, `statusNotStarted`,
      `statusRunning`, `statusFinished`, `statusMilestone`, `startedOn`,
      `startsOn`, `doneOn`, `now`, `taskCount` (plural ICU). EN wording per
      the spec; translations natural, not literal.
- Verify: `GanttI18n.test.tsx` idiom — render mobile under `es`/`fr`, assert
  a couple of the new strings; the demo's snippet test resolves every
  `kit.gantt.*` key through the ICU parser (existing guard).

## Task 6 — Playground + docs (`react/demo/src/kit-docs/components/gantt/`)

- [x] `ganttPlayground.ts`: `format` choice (Desktop/Tablet/Mobile, beside
      `variant`) + the mobile knobs each `when: format === "mobile"`;
      `ganttPropsOf` forwards them; hint note for the mobile rung.
- [x] `ganttFixture.tsx`: the `format` PropDoc row (ladder sentence, drops
      list) + one row per new prop; new `examples/Mobile.tsx` (lanes with
      open/collapsed, a running task with elapsed bar, a finished one, a
      milestone) + `GanttPage.tsx` section mirroring the Lanes section.
- Verify: `TMPDIR=$PWD/.tmp npx vitest run demo/src/kit-docs/components/gantt --coverage.enabled=false`.

## Task 7 — Whole-kit verification + commit

- [x] From `react/`: `npx tsc --noEmit -p tsconfig.json`;
      `TMPDIR=$PWD/.tmp npx vitest run src/components/Gantt src/theme/componentFormat demo/src/kit-docs/components/gantt --coverage.enabled=false`;
      `npm run lint` (tsc+eslint) — new files only, no `prettier --write`.
- [x] From repo root: `npm --prefix vue run lint` (Vue must still type-check
      against the shared `common/gantt` additions).
- [x] Full `react/` suite once (`TMPDIR=$PWD/.tmp npx vitest run --coverage.enabled=false`)
      — desktop Gantt's 86 tests + StatCard's ladder guards must be green.
- [x] Commit spec + plan + implementation + tests + catalogs by explicit
      pathspec.

## Out of scope (written down)

Vue mobile rendering (vocabulary shared, branch deferred — StatCard
precedent); `startedAt`/`createdAt` model fields (spec Decision 4); mobile
drag-editing and the zoom ladder (accepted-and-ignored); arrow-key walk on
mobile rows.

## Deviations from the spec (written in as they happen)

- `deriveGanttStatus(task)` takes no `nowMs` — the spec sketched one, but no
  branch consumes it: the derivation is pure `progress`/`type`, exactly what
  the bars already read. (Task 1)
- The time sentences pass one `{when}` placeholder holding the relative day
  and the clock joined (`"today, 04:30"`), built in the component. The catalog
  keeps one placeholder per sentence; splitting day and clock across two keys
  would have made every translated string a three-word puzzle. (Task 3)
- The running row's elapsed bar fills by `task.progress`, not by elapsed
  fraction of the span — the bar answers "how much is done", the handles and
  the `Now` caption answer "how far in we are". Filling by elapsed would have
  drawn two bars that disagree about the same task. (Task 3)
- The mobile vocabularies (`GanttMobileGrouping`, `GanttMobileDateScope` and
  their value lists) live in `common/gantt/types.ts`, not in `theme/` — they
  are engine data like `GanttStatus`, not the theme's view ladder. The ladder
  itself stays the theme's: `GANTT_FORMATS` is `COMPONENT_FORMATS` by
  identity. (Task 2)
- The controls row does not inherit `controlsVariant`/`controlsTone`: the
  segmented `Tabs` chrome has its own style vocabulary and the surface
  variants do not map onto it. The props are simply absent from the list
  rather than half-applied. (Task 3)
- `renderMobileLane` owns the whole section header — the default count badge
  and roll-up `actions` step aside for the override, since `stats` hands the
  override everything they printed. The chevron and tap-to-collapse stay.
  (Task 3)
- `GanttMobileList` takes the full `tasks` array: lane roll-up percentages are
  the engine's `laneRollupProgress` over the whole plan — the exact numbers
  the chart's lane headers print — because `buildRows` only stamps `progress`
  on lane rows during a drag. (Task 3)
