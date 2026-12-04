# DiagramFlow for architecture diagrams — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the ui-kit's `DiagramFlow` with shapes, ports, connector styles, nested/collapsible/banded groups, node and edge states with badges, and viewport control, all additive, then prepare a release for S95 to adopt.

**Architecture:** Each capability is a new optional field in `DiagramFlow/model.ts` plus a new file that draws it, wired into `DiagramFlow.tsx` and `router.ts` with small edits. Every new interaction is a `DiagramFlowOperation`. Defaults reproduce today's output exactly.

**Tech Stack:** React, TypeScript, tsup, vitest, Tailwind; the kit's demo app under `react/demo`.

**Spec:** [`design.md`](design.md) (this folder; requests K1–K6 and the kit-specific constraints). Read it, then the kit repository's `Learnings.md`, `docs/component-hardening-brief.md` and `docs/a11y-sr-checklist.md`, before starting any task.

## Where this runs

**In `/home/cjlapao/code/cjlapao/ui-kit`**, not in the Aeon repository. Every path below is relative to that repository. `cd react` for the React kit's commands. Verify the environment first: `git status` clean or understood, `cd react && npm run lint && npx vitest run` green, and record the baseline numbers (test count, demo type-error file count: 2 in React per the hardening brief) in T1's Notes, because every later task compares against them.

## Global Constraints

- Additive and optional. No existing prop changes meaning; a graph using none of the new fields renders as today; `react/src/components/DiagramFlow/DiagramFlow.test.tsx` passes **unedited**.
- New code goes in new files by concern; `DiagramFlow.tsx` and `router.ts` get only small wiring edits.
- No hand-written colour map; scales and tones come from `common/theme/Theme.ts`. Every dynamic class is safelisted via `scripts/generate-safelist.mjs` and verified per tone in the built CSS (hardening brief §5.5).
- Non-colour cues for every state and line style; keyboard and screen-reader parity for everything selectable (`docs/a11y-sr-checklist.md`).
- No Aeon vocabulary in the kit: nothing named architecture, module, zone or pattern.
- New interactions are `DiagramFlowOperation` variants handled by `applyDiagramFlowOperation`.
- Every new prop gets a demo control in `react/demo/src/kit-docs/components/diagram-flow/`.
- Vue has no `DiagramFlow`: state that in the T7 report.
- Commit steps apply when the owner has asked for commits. Do not publish; T7 stops before `make publish`.
- Record completion in `docs/aeon/SLICES.md` (the Aeon repo's tracker) and the task's Notes in the same change, saying what was not run. The Aeon repo is touched only for these records.

## Review Focus

1. A graph with none of the new fields renders identically to 0.2.77 (DOM and CSS), including selection, undo and the existing keyboard behaviour. (Every task)
2. A connection naming an unknown port, a group whose `parentId` is a cycle or missing, a collapsed group with edges into its members, a node with ports on a side but a `width` too small to space them: each is reported by `validateDiagramFlow` or degraded predictably, never thrown. (Tasks 2, 4)
3. A very large graph (hundreds of nodes) with the minimap and bundled edges stays interactive; shape and state changes do not re-layout the router. (Tasks 3, 4, 6)
4. Reduced-motion users get no animated `fitTo`; dashed and dimmed states survive a high-contrast or forced-colours mode. (Tasks 5, 6)
5. Dark and light themes, glass and opaque panels: every shape, fill, state and badge is legible in all four. (Tasks 1, 5)

---

### Task 1: Node shapes and fills (K1)

**Files:**
- Create: `react/src/components/DiagramFlow/shapes.tsx`, `react/src/components/DiagramFlow/DiagramFlow.shapes.test.tsx`, `react/demo/src/kit-docs/components/diagram-flow/examples/Shapes.tsx`
- Modify: `model.ts`, `DiagramFlow.tsx` (wiring), `diagram-flow.css`, `DiagramFlowPage.tsx` (demo controls), `index.ts`

**Interfaces:**
- Produces on `DiagramFlowNode`: `shape?: DiagramFlowShape` (`'card' | 'hexagon' | 'cylinder' | 'queue' | 'cloud' | 'actor' | 'pill'`, default `'card'`) and `fill?: 'solid' | 'outline' | 'hatched'` (default `'solid'`); exports `DIAGRAM_FLOW_SHAPES`, `DiagramFlowShape`, `DiagramFlowFill`. Every shape's outline touches the node's bounding box at each side's midpoint, so connection attachment (`ports.ts`) needs no change for them. Title, subtitle, items, icon, tone, `body`, `width`/`height` render inside the shape's inner box.

- [ ] **Step 1: Baseline.** Run `cd react && npm run lint && npx vitest run` and record the numbers in Notes.
- [ ] **Step 2: Write failing tests** — `TestEveryShapeRendersAtMinAndLargeSize` (120×60 and 360×100), `TestHitTestFollowsTheOutline`, `TestFillComposesWithTone` (3 fills × tones sampled), `TestDefaultShapeIsAByteIdenticalCard` (a graph with no `shape` renders the same DOM as before), `TestShapesDoNotAffectConnectionAttachment`.
- [ ] **Step 3: Run** `cd react && npx vitest run src/components/DiagramFlow` — expect the new tests FAIL.
- [ ] **Step 4: Implement** `shapes.tsx` (one function per outline returning the SVG/CSS clip and inner box), the fields in `model.ts`, the small wiring in `DiagramFlow.tsx`, hatched and outline fills in `diagram-flow.css` using theme tokens; safelist per hardening brief §5.5.
- [ ] **Step 5: Demo and docs.** Add the `Shapes` example and demo controls for `shape` and `fill`.
- [ ] **Step 6: Run** `cd react && npm run lint && npx vitest run && npm run build` and `cd react/demo && npx tsc --noEmit -p tsconfig.json && npx vite build` — PASS, demo error count not increased.
- [ ] **Step 7: Commit** `feat(react): DiagramFlow node shapes and fills`.

### Task 2: Ports on a node's border (K2)

**Files:**
- Create: `react/src/components/DiagramFlow/PortsLayer.tsx`, `react/src/components/DiagramFlow/DiagramFlow.ports.test.tsx`, `react/demo/src/kit-docs/components/diagram-flow/examples/Ports.tsx`
- Modify: `model.ts`, `ports.ts`, `router.ts` (attachment only), `DiagramFlow.tsx` (wiring), `DiagramFlowPage.tsx`, `index.ts`

**Interfaces:**
- Consumes: Task 1's shapes (ports sit on any shape's border).
- Produces: `DiagramFlowPort{ id: string; side: DiagramFlowSide; offset?: number /* 0–1 along the side */; label?: string; kind?: 'in' | 'out' | 'both'; tone?: TrueColor; data?: unknown }`; `DiagramFlowNode.ports?: DiagramFlowPort[]`; `DiagramFlowConnection.fromPort?: string`, `toPort?: string`; prop `onPortClick?(nodeId: string, portId: string): void`. A connection naming a port is routed from and to that port's coordinates; one naming an **unknown** port draws to the node and is reported by `validateDiagramFlow`. Ports with no `offset` auto-spread along their side and never overlap. Ports are focusable chips with an accessible name from `label`.
- The internal `DiagramPort` type in `ports.ts` stays; the Notes say how it relates to the public `DiagramFlowPort`.

- [ ] **Step 1: Write failing tests** — `TestPortsOnAllFourSidesAndEveryShape`, `TestAutoSpreadNeverOverlaps`, `TestConnectionAnchorsAtThePort`, `TestUnknownPortIsReportedNotThrown`, `TestPortIsFocusableAndNamed`, `TestOnPortClickFires`, `TestNoPortsMeansUnchangedRouting`.
- [ ] **Step 2: Run** `cd react && npx vitest run src/components/DiagramFlow` — new tests FAIL.
- [ ] **Step 3: Implement** the layer, the model fields, the attachment change in `router.ts`/`ports.ts` (smallest edit that lets a connection request a specific coordinate), and `validateDiagramFlow` reporting.
- [ ] **Step 4: Demo and docs**, then **Run** the full verification from Task 1 Step 6 — PASS.
- [ ] **Step 5: Commit** `feat(react): DiagramFlow ports`.

### Task 3: Connector styles (K3)

**Files:**
- Create: `react/src/components/DiagramFlow/caps.tsx`, `react/src/components/DiagramFlow/DiagramFlow.lines.test.tsx`, `react/demo/src/kit-docs/components/diagram-flow/examples/Lines.tsx`
- Modify: `model.ts`, `router.ts` (curved and straight routes; the orthogonal one exists), connection drawing in `DiagramFlow.tsx`, `diagram-flow.css`, `DiagramFlowPage.tsx`

**Interfaces:**
- Produces on `DiagramFlowConnection`: `lineStyle?: 'solid' | 'dashed' | 'dotted'`, `weight?: 'thin' | 'normal' | 'thick'`, `route?: 'orthogonal' | 'curved' | 'straight'`, `sourceCap?` and `targetCap?: 'none' | 'arrow' | 'open-arrow' | 'bulb' | 'diamond'`, `count?: number` (a badge on the line when > 1). `connectorStyle` and `direction` keep working; when a cap is set it wins. The hit area of a `thin` line is not reduced.

- [ ] **Step 1: Write failing tests** — `TestEveryStyleWeightRouteCapCombinationRenders`, `TestStylesAreDistinguishableInGreyscale` (compare the dash arrays and cap geometry, not hue), `TestDashedLabelStaysReadable`, `TestThinLineKeepsItsHitArea`, `TestCountBadgeAppearsAboveOne`, `TestAnimatedDashedLineStillAnimates`, `TestNoNewFieldsMeansUnchangedPath`.
- [ ] **Step 2: Run** `cd react && npx vitest run src/components/DiagramFlow` — new tests FAIL.
- [ ] **Step 3: Implement** caps and the two new routes beside the existing router (new functions, not edits to the orthogonal router's core).
- [ ] **Step 4: Demo and docs**, then the full verification — PASS.
- [ ] **Step 5: Commit** `feat(react): DiagramFlow connector styles`.

### Task 4: Nested, collapsible, banded groups (K4)

**Files:**
- Create: `react/src/components/DiagramFlow/groupsLayer.tsx`, `react/src/components/DiagramFlow/DiagramFlow.groups.test.tsx`, `react/demo/src/kit-docs/components/diagram-flow/examples/NestedGroups.tsx`
- Modify: `model.ts` (group fields, the `toggle-group` operation, `applyDiagramFlowOperation`, `validateDiagramFlow`), `DiagramFlow.tsx`, `DiagramFlowPage.tsx`

**Interfaces:**
- Consumes: Task 3's `count` for bundled edges.
- Produces on `DiagramFlowGroup`: `parentId?: string`, `collapsed?: boolean`, `kind?: 'region' | 'band'`, `badge?: string`, `subtitle?: string`, `fill?: 'solid' | 'outline' | 'hatched'`; operation `{ type: 'toggle-group'; id: string; collapsed: boolean }`. A collapsed group draws as one node with a member count; edges to its members re-attach to it and bundle with `count`. A `band` group spans the canvas width behind its members, titled at the left edge, and does not capture its members' pointer events. Nesting to three levels; moving a parent moves its children; a cycle or missing parent is reported by `validateDiagramFlow` and drawn as a root.

- [ ] **Step 1: Write failing tests** — `TestThreeLevelsOfNesting`, `TestMovingAParentMovesItsChildren`, `TestCollapseReattachesAndBundlesEdges`, `TestBandSpansWidthAndLetsPointerThrough`, `TestCycleOrMissingParentIsReportedAndDrawnAsRoot`, `TestToggleGroupAppliesAndUndoes`, `TestFlatGroupsUnchanged`.
- [ ] **Step 2: Run** `cd react && npx vitest run src/components/DiagramFlow` — new tests FAIL.
- [ ] **Step 3: Implement** the groups layer and the operation; membership stays the application's data (the kit never infers it).
- [ ] **Step 4: Demo and docs**, then the full verification — PASS.
- [ ] **Step 5: Commit** `feat(react): DiagramFlow nested collapsible banded groups`.

### Task 5: Node and edge states, badges (K5)

**Files:**
- Create: `react/src/components/DiagramFlow/states.ts`, `react/src/components/DiagramFlow/DiagramFlow.states.test.tsx`, `react/demo/src/kit-docs/components/diagram-flow/examples/States.tsx`
- Modify: `model.ts`, node and connection drawing, `diagram-flow.css`, `DiagramFlowPage.tsx`

**Interfaces:**
- Consumes: Task 1 shapes (states apply to any shape).
- Produces: `state?: 'default' | 'dimmed' | 'highlighted' | 'warning' | 'error'` on nodes and connections; `badges?: { label: string; tone?: TrueColor; icon?: string; title?: string }[]` on nodes. `dimmed` lowers contrast but keeps text at WCAG AA for large text; `highlighted` adds an outline, not only a hue change; `warning` and `error` add an icon. States compose with `status`, `active` and `tone`.

- [ ] **Step 1: Write failing tests** — `TestEveryStateDiffersFromDefaultWithoutHue`, `TestDimmedKeepsContrast`, `TestStatesComposeWithStatusActiveAndTone`, `TestBadgesRenderAndAreNamed`, `TestForcedColorsKeepsTheCues`, `TestNoStateMeansUnchanged`.
- [ ] **Step 2: Run** `cd react && npx vitest run src/components/DiagramFlow` — new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Demo and docs**, then the full verification — PASS.
- [ ] **Step 5: Commit** `feat(react): DiagramFlow states and badges`.

### Task 6: Viewport control, minimap, export (K6)

**Files:**
- Create: `react/src/components/DiagramFlow/Minimap.tsx`, `react/src/components/DiagramFlow/exportImage.ts`, `react/src/components/DiagramFlow/DiagramFlow.viewport.test.tsx`, `react/demo/src/kit-docs/components/diagram-flow/examples/Viewport.tsx`
- Modify: `DiagramFlow.tsx` (expose a ref handle; if it is not already a `forwardRef`, add one without changing its props), `DiagramFlowPage.tsx`

**Interfaces:**
- Consumes: Task 4 groups and Task 5 states (the minimap draws groups and respects `dimmed`).
- Produces: props `onViewportChange?(v: { x: number; y: number; zoom: number }): void`, `minimap?: boolean`; ref handle `{ fitTo(nodeIds: string[], opts?: { padding?: number }): void; focus(nodeId: string): void; setViewport(v): void; exportImage(format: 'png' | 'svg'): Promise<Blob> }`. `fitTo` and `focus` animate unless reduced motion is requested. `exportImage` includes groups and badges and excludes the inspector.

- [ ] **Step 1: Write failing tests** — `TestFitToFramesTheNodes`, `TestReducedMotionSkipsTheAnimation`, `TestOnViewportChangeReportsPanAndZoom`, `TestMinimapDrawsGroupsAndDimmed`, `TestExportIncludesGroupsAndBadgesNotTheInspector`, `TestHundredsOfNodesStayInteractive` (a named time bound, measured and recorded), `TestNoRefUseMeansUnchanged`.
- [ ] **Step 2: Run** `cd react && npx vitest run src/components/DiagramFlow` — new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Demo and docs**, then the full verification — PASS.
- [ ] **Step 5: Commit** `feat(react): DiagramFlow viewport control, minimap and export`.

### Task 7: Docs, verification and release hand-off

**Files:**
- Modify: `react/demo/src/kit-docs/components/diagram-flow/DiagramFlowPage.tsx` (the docs page covers K1–K6), `Learnings.md` (append), `VERSION` and the package versions per the repository's own bump convention (see the `chore: bump version to 0.2.77` commit), the Aeon repo's `docs/aeon/S96-diagramflow-architecture/design.md` ("Required release") and `docs/aeon/SLICES.md`

**Interfaces:**
- Produces: a release **candidate** (version bumped, built, packed with `npm pack`), the hardening brief's definition of done evidenced with numbers, a verified statement that Aeon's existing consumers still work, and the version recorded for S95.

- [ ] **Step 1: Definition of done.** Walk `docs/component-hardening-brief.md` §7 line by line for the five new areas; the screenshots (light and dark, opaque and glass) per §6; `docs/a11y-sr-checklist.md`; append `Learnings.md`; report the numbers (tests, demo error files) against the Task 1 baseline.
- [ ] **Step 2: Aeon compatibility.** `cd react && npm pack`, then in a **scratch worktree** of the Aeon repo (never its main checkout, never committed) install the tarball in `ui/` and run `cd ui && npx vitest run src/features/flow-blueprints` and `npx tsc -b --noEmit`; the results must equal the same commands on the unmodified worktree. Record both outputs.
- [ ] **Step 3: Prepare the release.** Bump the version per the repository's convention, build (`npm run build` in both kits that changed, i.e. React only), and commit `chore: bump version to <x.y.z>`. **Stop. Do not run `make publish`.**
- [ ] **Step 4: Hand off.** Tell the owner the version and the exact publish command from the Makefile. When the owner confirms the release is published and `npm view @cjlapao/ui-kit@<x.y.z> version` answers it, write that version into `design.md` ("Required release"), mark T1–T7 and the slice row in `docs/aeon/SLICES.md`, and say which S95 tasks this unblocks (T18, T19).
- [ ] **Step 5: Commit** (in the Aeon repo, records only) `docs(S96): record the released kit version`.
