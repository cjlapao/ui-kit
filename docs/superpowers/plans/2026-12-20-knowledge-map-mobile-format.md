# Knowledge map mobile format — plan

Date: 2026-12-20 · Spec: `docs/superpowers/specs/2026-12-20-knowledge-map-mobile-format-design.md`

React kit + shared i18n + kit-docs playground. Verification per task; targeted vitest only (`TMPDIR=$PWD/.tmp npx vitest run <pattern> --coverage.enabled=false` from `react/`).

1. **Types + exports** — `format?: ComponentFormat` on `KnowledgeMapProps` and `KnowledgeExplorerProps` (JSDoc draws each rung, names what `mobile` drops); `KNOWLEDGE_MAP_FORMATS`/`KnowledgeMapFormat`, `KNOWLEDGE_EXPLORER_FORMATS`/`KnowledgeExplorerFormat` aliases of `COMPONENT_FORMATS`.
   _Verify:_ `npx tsc --noEmit` clean.
2. **i18n** — `knowledge` namespace in `common/i18n/builtIn/{en,de,es,fr,pt}.ts` (+ any builtIn file carrying the namespace): `topicTags`, `topicOn`, `showTopicFilters`, `hideTopicFilters`.
   _Verify:_ i18n catalog/parity test (whatever covers builtIn completeness) green.
3. **fullHeight bottom fix (desktop/tablet)** — column-mode layout: canvas floor 120px never shrunk; legend column `flex: 0 1 auto; min-height: 0`; ScrollArea cap in `fullHeight` = `max(96, 45% of measured layout height)` via the existing ResizeObserver (which now keeps height too, not just the width threshold). Desktop/tablet renders otherwise byte-identical.
   _Verify:_ existing legend/pill tests green; new test pins the bounded cap + canvas floor.
4. **KnowledgeMap mobile rung** — strip button (states, swatch, chevron, aria), sheet reusing `legendContent`, internal open state + auto-close on gate loss, tap-canvas-to-close-and-select via the existing `moved` flag, Escape precedence, pill anchoring above strip/sheet, 180ms motion + reduced-motion opt-out, `data-legend-position="sheet"` + `data-sheet-open`; `legendPosition` ignored on mobile.
   _Verify:_ new `describe("mobile")` per spec; desktop/tablet tests untouched.
5. **Explorer forward** — top-level `format` forwarded to the map ahead of `{...map}`; PropDoc-ready JSDoc.
   _Verify:_ explorer tests pin forwarding + library/inspector byte-equality across rungs.
6. **Playground** — Format choice field on `knowledgeExplorerConfig` (group fleet, default desktop, `prop: "format"`), preview wiring + snippet emitter, `REAL_PROPS` += `format`, fixture `PropDoc` row per rung, per-rung hint ternary, preview tests per rung, fixture topics extended to ~14 if short.
   _Verify:_ `npx vitest run knowledgeExplorer` (preview + snippet + playground).
7. **Format identity** — `componentFormat.test.ts` asserts both new exports `toBe(COMPONENT_FORMATS)`.
   _Verify:_ that suite green.
8. **Wrap** — `npm --prefix react run lint`; commit docs + touched files by explicit pathspec.

Deviations get written into this plan, not silently.

9. **Polish, same day — the shouting chips.** Playground screenshots at
   phone width showed the 12px canvas chips reading as headlines: the kit
   chip claims ~14% of a desktop card but a third of a thumb-width one, and
   the chip height was a fixed 18px on top of it. The map now paints mobile
   chips with a width-proportional font — about 1px per 34px of canvas,
   clamped to 7–10px — and a matching `labelHeight` (font + 6), so the chip
   keeps the desktop's share of the card at every width. `desktop` and
   `tablet` keep the 12px chip and the default panel height untouched. The
   repro also surfaced a real overlap: the camera pill's mobile anchor
   cleared only the strip button's 40px, not the strip row's full height
   with its clearance padding, so it could land on the button — it now
   measures the row (96px floor; pill rests at 108px shut, 236px open). The
   rung's JSDoc and the fixture `PropDoc` row say all this, with their
   source citations refreshed. Canvas internals stay out of jsdom reach
   (the context mock returns null), so the chip sizing was verified with a
   headless-Chrome probe (`ctx.font` read back, screenshots at 320px), the
   pill anchoring by the mobile tests' inline-style assertions.
   _Verify:_ lint + the knowledge suites green; probe screenshots on the
   playground's mobile rung.
10. **Same day — the docked column stopped matching its parent, and the
   mobile rung asked for the full width.** Two asks, two roots. First, the
   docked inspector sat at a fixed height while the view grew: the parity
   variable was fed through component state by an observer on the view
   section itself, but that section remounts (`key={view}`, and every
   loading flip), so the round-trip re-rendered the very node being
   measured — React bailed with "Maximum update depth exceeded" and the
   observer was left measuring a detached element at the 34rem fallback.
   It also hid the playground's own offender: `KnowledgeExplorerPlayground`
   installs a stage `ResizeObserver` as a module side effect, gated only by
   a flag its own install sets, so in a real browser it answered for the
   grid with the pretend 720×400 stage and pinned the inspector there for
   the whole page. The parity is now written imperatively — never through
   state — by the grid's one long-lived observer, which re-syncs its
   targets each render (the grid plus whichever view section is live) and
   measures the live view node: the inspector follows the view the way
   NetworkGraph's follows the graph, a taller body scrolling inside, and
   never the other way. The playground observer installs only where nothing
   can measure for real (no native `ResizeObserver`), and its stub answers
   the grid at the stage height, not 400. A docked inspector alone in the
   grid (view closed) releases `height` to `auto` rather than inheriting a
   stale variable. The alignment pass surfaced a
   third offender: the stacked rule's sticky `top: 1rem` stayed live on the
   docked column (whose inline `position: relative` anchors the resize
   grip), shifting the card 16px down — padded under the parent's top,
   overhanging at its bottom, height right. The docked rule releases `top`
   to `auto`, and CSS-contract tests pin both halves (sticky lives on in
   the stacked pane; the 2px ring-clearance padding stays). Second, the ladder: the `mobile` rung forces the stacked
   layout outright (`format === "mobile"` or measured width — the rung has
   no room for a side column whatever the browser reports); desktop and
   tablet keep the measured rule byte-identical.
   _Verify:_ knowledge suites green (height-parity, forced-stack/dock,
   mobile-full-width); live headless probe — variable, view and inspector
   heights agree (1427/1427/1427 library, 705/705/705 map) and the mobile
   rung stacks at desktop width with the inspector as wide as the grid.

11. **Legend ceiling — `legendMaxHeight` (host follow-up).** In the field a
   wide topic set (eighteen clusters) towered over a short host card until the
   map itself barely showed; the kit's own caps — the bottom column at
   `height` minus the insets and pill reserve, the sheet at 55% of the canvas
   capped to 320px — can still be taller than the room a host leaves. The
   legend box now obeys one ceiling in both the docked column and the mobile
   sheet: `legendMaxHeight` — pixels, or any CSS length; a percentage resolves
   against the map's measured layout box, so `"20%"` reads as a fifth of what
   the host actually gave the card. Invalid values behave as unset, and unset
   renders byte-identically to before. (Deviation from "just cap it at 20%": a
   blanket 20% default would shrink a healthy short list to a sliver — the
   host sets its own ceiling and the kit's caps stay the default; the
   percentage resolves in JS because a frame's `%` height would resolve
   against an auto-height wrapper and never bind.)
   _Verify:_ the ceiling `describe` — px, any CSS length, % against the
   measured box, nonsense falls back, sheet shares the cap, unset twin
   identical; playground control (Legend ceiling), snippet case, PropDoc row;
   live probe — at a 96px ceiling the legend viewport holds 144px of content
   inside a 96px client while the canvas stands at 360px across all three
   settings.
