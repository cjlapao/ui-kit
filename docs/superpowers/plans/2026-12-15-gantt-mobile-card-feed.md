# Plan — Gantt mobile rung: lane cards in an infinite feed

Spec: `docs/superpowers/specs/2026-12-15-gantt-mobile-format-design.md`
(Amendment section). The rung already exists; this pass re-composes its body
and re-tints its hairlines. Approved in session 2026-12-15.

1. **Shared token** — `common/gantt/tokens.ts` gains
   `getGanttSurfaceHairline(tone, variant)`: TrueColor →
   `border-{tone}-200 dark:border-{tone}-800`; `"none"` →
   `getSurfaceTextTokens(variant).divider` byte-identical. Verify: classes
   already in `common/safelist.css` global sweeps (`border-*-200`,
   `dark:border-*-800`) — no generator edit.
2. **Body re-composition** — `GanttMobileList.tsx`: drop `Accordion` and the
   two `gantt-mobile-scroll` overflow divs; one `InfiniteScrollPanel`
   (`layout="list"`, `variant="plain"`, `showEndMarker={false}`,
   `bodyClassName="overscroll-contain"`) feeds lane `CollapsiblePanel`s
   (`variant="tonal"`, `tone={lane.color ?? color}`, `raisedSurface`,
   `corner="md"`, count `Pill` in the title, progress cluster in `actions`,
   `contentMaxHeight` raised) or flat rows. Internal paging: window of 8,
   reset on grouping/scope change, `onLoadMore` grows the window. Open-state
   helpers (`userOpen`/`closedLanes`/`lane.open`/`mobileOpenAll`) and the
   `onToggleLane` mirror are untouched.
3. **Hairlines** — header strip, controls strip, in-card row dividers and
   flat separators use `getGanttSurfaceHairline(tone, variant)`.
4. **Tests** — `Gantt.test.tsx` mobile describe: keep behaviour assertions;
   retarget the collapse test to the card header; new tests — the feed
   mounts a `ScrollArea` (`[data-slot="scrollarea"]`), a lane card wears its
   lane tone, `tone="amber"` tints the hairlines while the default stays
   neutral, and the feed pages (8-up window, sentinel loads the rest —
   IntersectionObserver stub per `InfiniteScrollPanel.test.tsx`).
   Desktop/tablet suites must stay green.
5. **Playground/docs** — fixture hints + `GanttPage` description say
   "collapsible lane cards in a paging feed" instead of "accordion
   sections"; playground status line counts "lane card(s)";
   `ganttPreview.test.tsx` follows the wording.
6. **Verify** — `TMPDIR=$PWD/.tmp npx vitest run src/components/Gantt
   demo/src/kit-docs/components/gantt --coverage.enabled=false` (react),
   vue Gantt (untouched, must stay 56), `npm --prefix react run lint`;
   rebuild `react/dist/index.css` (tailwind CLI) so the docs dev server
   shows the tinted rules. Commit spec + plan + code together.

Deviations so far: none beyond the spec amendment itself.
