# Gantt mobile format — the chart becomes a card feed

Date: 2026-12-15. Status: implemented; amended 2026-12-15 — accordion sections
became a card feed (see *Amendment* at the bottom).
Companion plan: `docs/superpowers/plans/2026-12-15-gantt-mobile-format.md`.
Predecessor: `docs/superpowers/specs/2026-12-15-component-format-design.md`
(the ladder this feature now rides).
Reference: Aeon's phone "Timeline" screen — epic sections with count chip and
0%/100% bar, task rows with status pill and execution times, date and
grouping pills kept at the top.

## Summary

`Gantt` today draws one view: the editable timeline (fixed columns, lanes,
bars, link layer, zoom pill). The ladder decision for this component is
`format?: ComponentFormat` — the theme engine's shared
`desktop | tablet | mobile` ladder, never a private union:

- **`desktop`** — today's chart, untouched. A byte-identity guard says so.
- **`tablet`** — the same chart, denser: `rowHeight` defaults to 36 instead
  of 44. The composition is identical; a narrower shell just buys back rows.
- **`mobile`** — a different view of the same data: an **expandable list**.
  Lanes ("epics") become lane cards showing the lane name, a task
  count chip, and a rolled-up percent with a slim bar; opening one reveals
  its tasks — title, a derived status pill, and humanized execution times,
  with a slim elapsed bar for tasks running *now*. The header strip and the
  date/grouping controls stay at the top; the timeline — scale, grid,
  column header, bars, link layer, zoom pill — is **not mounted at all**.

The view reuses the kit rather than redrawing it: `Accordion` (sections,
a11y — amended: the cards are `CollapsiblePanel` inside `InfiniteScrollPanel`,
see below), `Pill` + `Spinner` (status), `Progress` (epic bar),
`Tabs variant="segmented"` (the two top controls), and the engine's own
`laneRollupProgress`/`buildRows` for the numbers. Everything personalizable
is a prop, every prop documented and playground-controlled.

## Decisions (from research on the current component)

1. **`format` on `Gantt`, not a `GanttList` sibling.** AGENTS.md: planning a
   component includes deciding whether it has different views; Gantt now
   does. Same component = same controlled state (selection, collapse,
   `rowOrder`), same Panel chrome, same `data-gantt`/`aria-busy` contract,
   one playground. `GANTT_FORMATS = COMPONENT_FORMATS` and
   `type GanttFormat = ComponentFormat` are aliases (StatCard's precedent),
   so a host can feed one `format` down the tree.
2. **Tablet is genuinely intermediate.** Full chart, `rowHeight ?? 36`.
   (Rejected: hiding the link layer or columns — that is a different
   *composition*, which is what `mobile` is for.)
3. **Status is derived, not added.** `GanttTask` has no status field —
   today status is *inferred from* `progress` (and `type: "milestone"`); a
   `badge`/`badgeColor` pair is the only explicit, untyped channel. A
   breaking-free vocabulary lives with the engine:
   `common/gantt/status.ts` exports `GANTT_STATUSES = ["not-started",
   "running", "finished", "milestone"]`, `type GanttStatus`, and
   `deriveGanttStatus(task, nowMs)` (milestone type wins; `progress >= 1`
   finished; `> 0` running; else not-started). Explicit `task.badge`
   replaces the derived pill's label and `task.badgeColor` its tone — the
   badge remains the escape hatch, the derivation the default. (Rejected:
   a `status` field on `GanttTask` — the model is shared with the Vue kit
   and hosts; derivation reads existing truth, a field would fork it.)
4. **Times are derived from planned dates.** The model has no
   created/started timestamps, so the screenshots' "Created today" cannot be
   rendered truthfully. The list instead reads *planned* `start`/`end`:
   not-started → "Starts {day}"; running → "Started {day}" plus the elapsed
   bar from `start` to *now*; finished → "{day}, {start} – {end}". A new
   shared helper `formatRelativeDay(ms, referenceMs, locale?)` in
   `common/gantt/time.ts` (Intl.RelativeTimeFormat: "Today"/"Yesterday"/
   "Tomorrow" localized) supplies `{day}`; `formatClock` supplies the rest.
   (Rejected: new `startedAt`/`createdAt` fields — data hosts don't have
   them; the planned dates already answer "when does it run?".)
5. **Sections are lanes; `flat` grouping drops the bands.** Mobile semantics
   of lanes *are* epics. A second grouping mode ("flat") lists top-level
   tasks with no sections, so the view works on lane-less data too.
6. **The kit draws the two top controls; host controls keep riding.** The
   header strip (icon/subtitle/title/`actions`/`headerActions`) stays at the
   top of the mobile view — that is where Aeon's "By epic | Today" pills
   live. The kit's own controls are the two `Tabs variant="segmented"`
   groups — grouping (`By lane | Flat`) and date scope (`Today | This week
   | All`) — mountable off (`mobileShowGrouping`/`mobileShowDateScope`) so a
   host with its own controls can suppress them. Both honor the existing
   `controlsVariant`/`controlsTone`. The zoom toolbar never mounts on
   mobile; date filtering replaces the zoom window, with `today` as the
   clock. (Rejected: keeping the zoom pill — a phone row cannot be dragged
   through a 1-minute rung, and `zoom` has no meaning without a timeline.)
7. **`Accordion` is the section — superseded by the Amendment below.** Its
   `badge` slot rendered the "2 tasks" chip; the percent label + bar rode
   `actions`; open state came from `useAccordion` seeded by `lane.open` (and
   `mobileOpenAll`); collapsed bodies were `inert`. The card feed keeps every
   one of those semantics via `CollapsiblePanel` instead — see *Amendment*.
8. **Loading/empty keep their DOM contract.** `loading` still sets
   `aria-busy` and swaps the body for `loadingState ?? GanttMobileSkeleton`
   (`data-gantt-skeleton`), empty still renders `data-gantt-empty` with
   `emptyState ?? allLabels.empty` — the same "loading beats empty" tests
   must pass with `format="mobile"`.
9. **What mobile accepts and ignores, said out loud.** `zoom`/`initialZoom`
   /`initialSpan`/`minZoom`/`maxZoom`/`onZoomChange`, `snap`,
   `continuationStyle`, `links`, `resizableColumns`/`columnWidths`/
   `onColumnWidthChange`, `rowHeight` (mobile rows are auto-height; tablet
   only uses the 36 default), `columnEdges`, `editable` pointer edits,
   `renderBar`: accepted, not mounted, documented in the prop JSDoc and the
   fixture — the StatCard idiom. `renderCell` still feeds the row's
   `values`-derived extras; `renderMobileTask`/`renderMobileLane` are the
   row-level overrides, mirroring `renderBar`/`renderCell`.
10. **Selection survives; keyboard walk stays desktop.** Tapping a task row
    routes through the existing `setSelected` (so `selectedId`/`onSelect`
    and the `lane:<id>` convention keep working); arrow-key walking is
    part of the timeline's grid and is documented as desktop-only.
11. **Vue gets the vocabulary, not the view.** `GANTT_STATUSES`,
    `deriveGanttStatus`, `formatRelativeDay` live in `common/` — both kits
    share them. The Vue `Gantt.vue` mobile branch follows in its own pass,
    the way StatCard's Vue side stayed vocabulary-only.

## Public API (new on `GanttProps`, all with `@default`)

```ts
format?: GanttFormat;                      // ComponentFormat; @default "desktop"
mobileGrouping?: "lane" | "flat";          // @default "lane"  (+ onMobileGroupingChange)
mobileDateScope?: "today" | "week" | "all"; // @default "all"  (+ onMobileDateScopeChange)
mobileShowGrouping?: boolean;              // @default true — kit's grouping segmented row
mobileShowDateScope?: boolean;             // @default true — kit's date segmented row
mobileLaneCount?: boolean;                 // @default true — "N tasks" chip
mobileLaneProgress?: boolean;              // @default true — NN% + slim Progress bar
mobileStatus?: boolean;                    // @default true — derived status Pill
mobileTimes?: boolean;                     // @default true — the humanized time sentence
mobileTimeBar?: boolean;                   // @default true — elapsed bar for running tasks
mobileStatusTones?: Partial<Record<GanttStatus, TrueColor>>;
                                           // @default running amber · not-started
                                           // neutral · finished green · milestone blue
mobileOpenAll?: boolean;                   // @default true — when lane.open is undefined
renderMobileTask?: (task: GanttTask, lane: GanttLane | null) => ReactNode;
renderMobileLane?: (lane: GanttLane, stats: { taskCount: number; progress: number }) => ReactNode;
```

`common/gantt` gains `GANTT_STATUSES`/`GanttStatus`/`deriveGanttStatus`
(`status.ts`) and `formatRelativeDay` (`time.ts`), re-exported through the
Gantt barrel so the data model stays one import.

## The rows (what mounts)

- **Lane card header** — `CollapsiblePanel` header: lane label (tinted with
  the lane's own `getGanttLaneTokens` label), count chip (`{n} task(s)`,
  singular handled, `Pill size="xs" variant="outline"`) beside it; right
  cluster: `NN%` beside a `Progress size="xs" color={lane.color ?? color}`,
  both from `laneRollupProgress`/`buildRows`; the chevron (rotating caret)
  comes from the component. Amended from the original `Accordion` item.
- **Task row** — private `GanttMobileTaskRow` in
  `GanttMobileList.tsx`: title line (milestones get a diamond glyph);
  second line = `Pill` (`tone` from `mobileStatusTones`, `icon` = Spinner
  for running / `Check` for finished / bare `dot` for not-started, `badge`
  override honoured) + muted time sentence; third line (running only) =
  hairline track with `start` dot, tone-coloured fill to *now*, hollow
  handle, `04:30`/`Now` captions under the ends. Rows are separated by the
  surface hairline; a tap calls `setSelected` and the selected row carries
  the chart's selection tokens.

## i18n

New `kit.gantt.*` keys in **all five** catalogs (en/es/fr/de/pt), ICU where
plural: `groupLane` ("By lane"), `groupFlat` ("Flat"), `scopeToday` (reuse
`today`), `scopeWeek` ("This week"), `scopeAll` ("All"), `statusNotStarted`
("Not started"), `statusRunning` ("Running"), `statusFinished` ("Finished"),
`statusMilestone` ("Milestone"), `startedOn` ("Started {when}"),
`startsOn` ("Starts {when}"), `doneOn` ("{when}, {start} – {end}"),
`now` ("Now"), `taskCount` ("{count, plural, one {# task} other {# tasks}}").

## Playground

`GANTT_FIELDS` gains `format` (Desktop/Tablet/Mobile choice beside
`variant`) and the mobile knobs, each with
`when: (state) => state.format === "mobile"` (the schema already supports
conditional fields). `ganttFixture.tsx` gains the `format` row (ladder
sentence, what each rung drops) and one row per new prop; a new
`examples/Mobile.tsx` shows the list with lanes, a running task and a
finished one; `GanttPage.tsx` gets the section. The snippet tests pin the
printed props and that the control column offers exactly `COMPONENT_FORMATS`.

## Testing & docs

- `Gantt.test.tsx`: `describe("Gantt — mobile format")` — sections/counts/
  percents render; **absent**: no `[data-gantt-bar]`, no
  `[data-gantt-toolbar]`, no column header, no link layer; tap-to-expand
  (`aria-expanded`, `inert` content); flat grouping; date scope filters
  future tasks; selection emits ids; loading keeps `aria-busy` +
  `data-gantt-skeleton` and hides the controls; empty keeps
  `data-gantt-empty`/`emptyState`; `describe("Gantt — tablet format")` —
  `rowHeight ?? 36` equals a pinned `rowHeight={36}` desktop render, and the
  byte-identity guard: default === `format="desktop"` === today's classes.
- `componentFormat.test.ts` gains `expect(GANTT_FORMATS).toBe(COMPONENT_FORMATS)`.
- Demo: `ganttPreview.test.tsx` drives the new `format` field; the snippet
  suite pins `format="mobile"` printing, default omission, and every new
  prop declared in `GanttProps` (its source-regex test does this for free).

## Amendment — lane cards in an infinite feed (2026-12-15)

The first build wore the original decision 7: one `Accordion` on `plain`
chrome. On a tinted card it read as a grey ladder — every hairline came from
`getSurfaceTextTokens(variant)`, which is variant-aware but **tone-blind**,
so wine/amber cards were ruled in `border-neutral-200/700`; and lanes were
only text headers, so groups had to be remembered, not seen. The reference
app (Aeon's phone Timeline) draws what the rung should be: one **separate
card per lane** in a **long feed that pages as you scroll**. Both shapes are
kit components, so the revision is a re-composition, not a redraw.

- **Body = `InfiniteScrollPanel` (`layout="list"`, `variant="plain"`)** for
  both groupings. It renders the kit's own `ScrollArea` (which the bare
  `overflow-y-auto` div lacked — the "use the scroll area" defect is closed
  with it) and observes a sentinel via the shared `useInfiniteScroll`.
  Paging is internal: the feed shows the first `MOBILE_PAGE_SIZE` (8) items
  and `onLoadMore` reveals the next batch; the window resets when grouping
  or date scope changes; the end marker is off (a task feed just ends).
- **Each lane = one `CollapsiblePanel`** (`variant="tonal"`,
  `tone={lane.color ?? color}`, `raisedSurface`, `corner="md"`). The lane's
  identity comes from the kit's own surface scales — the card *fill* is the
  lane hue, the same family the chart's lane bands wear — no bespoke
  border/wash classes. `CollapsiblePanel` extends the Panel API, so nested
  depth comes from `raisedSurface`, and collapse keeps its semantics
  verbatim: `aria-expanded`, `inert` collapsed region, `0fr→1fr` animated
  grid, chevron caret. Open state keeps `lane.open`/`mobileOpenAll`/
  `closedLanes` mirroring to the parent unchanged. `contentMaxHeight`
  raises the inner scroll cap so a lane grows before it scrolls.
- **Grey → tint hairlines.** New shared getter
  `getGanttSurfaceHairline(tone, variant)` in `common/gantt/tokens.ts`:
  a TrueColor tone rules `border-{tone}-200 dark:border-{tone}-800` (the
  StatTile divider precedent); `tone="none"` returns
  `getSurfaceTextTokens(variant).divider` **byte-identical to today**.
  Applied to the header and controls strips, the row dividers inside cards,
  and the flat rows' separators. `border-*-200` / `dark:border-*-800` are
  already emitted by the safelist's global sweeps — no generator change.
- **Flat grouping** rides the same feed (rows are the items), each row
  separated by the same tone hairline — it stays "a single divided list",
  just scrolled and paged like the card view.
- **Rejected:** extending `Accordion` with per-item class hooks and a
  hairline opt-out (keeps one component, but stacked rows with shared
  hairlines is the wrong shape for separate cards); bespoke sections on
  `useAccordion` (total control, but re-litigates redraw-vs-reuse).
- **Trade-off recorded:** the Accordion's arrow-key walking goes away —
  card headers are independent buttons, as they are in the reference app.
  The timeline's keyboard grid model is desktop-only either way.
- **Vue stays vocabulary-only** (decision 11 unchanged — `Gantt.vue` has no
  mobile rung to update).
