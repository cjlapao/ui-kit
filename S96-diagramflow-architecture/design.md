# S96-diagramflow-architecture — design

Status: **specified 2026-12-03; nothing built.** Slice **S96**, executed **in the ui-kit repository** (`/home/cjlapao/code/cjlapao/ui-kit`, package `@cjlapao/ui-kit`, source `react/src/components/DiagramFlow/`). The ask is in [`brief.md`](brief.md), the build plan in [`plan.md`](plan.md), the tasks in [`tasks/T1.md`](tasks/T1.md)–[`T7.md`](tasks/T7.md). The consumer is **S95** ([`../S95-architecture-view/`](../S95-architecture-view/)), whose adoption tasks wait for this slice.

**Required release:** **TBD** — release **candidate 0.2.78** built, packed and Aeon-verified by T7 on 2026-12-03 (see [`tasks/T7.md`](tasks/T7.md)); the published version is recorded here when the owner publishes and `npm view @cjlapao/ui-kit@0.2.78 version` answers it; S95's Gate K reads it.

Kit state when this was written: **0.2.77**. The kit's own repository rules apply to everything here: `Learnings.md` first, `docs/component-hardening-brief.md` (definition of done, verification protocol), `docs/a11y-sr-checklist.md`.

| Request | Task | Touches |
| --- | --- | --- |
| K1 Node shapes and fills | [T1](tasks/T1.md) | `model.ts`, a new shapes file, `diagram-flow.css` |
| K2 Ports on a node's border | [T2](tasks/T2.md) | `model.ts`, `ports.ts`, `router.ts`, a new ports layer |
| K3 Connector styles | [T3](tasks/T3.md) | `model.ts`, `router.ts`, connection drawing |
| K4 Nested, collapsible, banded groups | [T4](tasks/T4.md) | `model.ts`, group drawing, `applyDiagramFlowOperation` |
| K5 States and badges | [T5](tasks/T5.md) | `model.ts`, node and connection drawing |
| K6 Viewport, minimap, export | [T6](tasks/T6.md) | `DiagramFlow.tsx` handle, a new minimap file |
| Release and hand-off | [T7](tasks/T7.md) | version, docs, demo, Aeon compatibility check |

## Why

The architecture view draws modules, the zones they sit in, the boundaries they expose and the dependencies between them, for any architecture style (hexagonal, layered, event-driven, a person's own). `DiagramFlow` is the right base: Aeon already uses it for the flow-blueprint page, and the S94 work taught it groups and the `loop` outcome. Today it draws one node shape (a card), connectors that differ only by outcome and colour, flat groups, and no per-node state beyond `status` and `active`. That is enough for a workflow and not enough for an architecture. This slice adds it. Everything is **additive and optional**: a graph that uses none of it renders exactly as it does today.

## Principles

1. **Optional props, today's look as the default.** No existing prop changes meaning. A node without `shape` is a card; a connection without `lineStyle` is solid.
2. **Data, not behaviour.** The application decides what a shape or a state *means*. The kit only draws it and reports interactions through `onChange`/callbacks, as it does now.
3. **Non-colour cues.** Every state and every line style is distinguishable without colour (dash pattern, icon, outline), because the diagram carries "this is a deviation" and "this is legacy" and a colour-blind person must still see both.
4. **Keyboard and screen-reader parity** for anything new that can be selected (ports, collapsed groups).
5. **The same operations model.** New interactions arrive as `DiagramFlowOperation` variants, so undo history and `applyDiagramFlowOperation` keep working.

## K1 — Node shapes (task T1)

**Need.** A node can be drawn as something other than a card, so a database, a queue, an external system and a hexagonal core are recognisable at a glance.
**Why.** Level 1 and level 2 of the view ([`../S95-architecture-view/ui-design.md`](../S95-architecture-view/ui-design.md) §Visual language): persistence adapters are cylinders, event topics are queues, external systems are clouds, a hexagonal core is a hexagon.
**Proposed API** on `DiagramFlowNode`:
```ts
type DiagramFlowShape = 'card' | 'hexagon' | 'cylinder' | 'queue' | 'cloud' | 'actor' | 'pill';
shape?: DiagramFlowShape;                 // default 'card'
fill?: 'solid' | 'outline' | 'hatched';   // default 'solid'; hatched = legacy, outline = draft/proposed
```
Title, subtitle, items, icon, tone, `body`, `width`/`height` keep working inside every shape; text is clipped or wrapped within the shape's inner box, and the node's connection points follow the shape's outline.
**Acceptance.** Each shape renders at 120×60 minimum and at 360×100; hit-testing and selection follow the outline; `fill` composes with `tone`; both themes; snapshot and a11y tests; a story per shape.
**Workaround today (what Aeon's adapter does until this ships).** Everything is a card; zone and kind are shown by tone and subtitle text.

## K2 — Ports on a node's border (task T2)

**Need.** A node can declare named ports on its sides, drawn as small chips on the border, and a connection can attach to a port.
**Why.** The hexagonal view shows boundaries as ports; an architecture reader needs to see *which* port a dependency uses and whether a dependency bypasses one.
**Proposed API:**
```ts
interface DiagramFlowPort { id: string; side: DiagramFlowSide; offset?: number /* 0–1 along the side */;
  label?: string; kind?: 'in' | 'out' | 'both'; tone?: TrueColor; data?: unknown }
// DiagramFlowNode:       ports?: DiagramFlowPort[]
// DiagramFlowConnection: fromPort?: string; toPort?: string
// callbacks:             onPortClick?(nodeId: string, portId: string): void
```
Routing starts and ends at the port. A connection that names an unknown port is drawn to the node and reported by `validateDiagramFlow`. Ports are focusable and announced.
**Acceptance.** Ports on all four sides and on every shape from K1; several ports on one side do not overlap (auto-spread when `offset` is absent); a port with a label shows it on hover/focus; `validateDiagramFlow` reports dangling port ids.
**Workaround today (what Aeon's adapter does until this ships).** Ports are listed as `items` inside the card and connections attach by `fromSide`/`toSide`.

## K3 — Connector styles (task T3)

**Need.** A connection can be solid, dashed or dotted, thin or thick, routed orthogonally or curved, with independent end caps and an optional count badge.
**Why.** Dashed means "inferred" or "proposed"; red dashed with a warning cap means a deviation; thick means many dependencies bundled; an open-arrow cap means implements and a plain arrow means depends.
**Proposed API** on `DiagramFlowConnection`:
```ts
lineStyle?: 'solid' | 'dashed' | 'dotted';          // default 'solid'
weight?: 'thin' | 'normal' | 'thick';               // default 'normal'
route?: 'orthogonal' | 'curved' | 'straight';       // default as today
sourceCap?: DiagramFlowCap; targetCap?: DiagramFlowCap;
type DiagramFlowCap = 'none' | 'arrow' | 'open-arrow' | 'bulb' | 'diamond';
count?: number;                                     // a small badge on the line when > 1
```
`connectorStyle` and `direction` keep working; when `sourceCap`/`targetCap` are set they win. A connection whose `outcome` is `failure` keeps its colour but gains the dash pattern only if `lineStyle` says so.
**Acceptance.** All combinations render and are distinguishable in greyscale; dashed lines animate correctly when `animated` is set; labels stay readable on dashed lines; hit area is not reduced by `thin`.
**Workaround today (what Aeon's adapter does until this ships).** Tone only (colour) and the label text.

## K4 — Nested, collapsible, banded groups (task T4)

**Need.** A group can sit inside another, can be collapsed to one node, and can be drawn as a full-width band.
**Why.** A monorepo is components containing modules; layered architectures are horizontal tiers; a person needs to collapse a component to see the rest.
**Proposed API** on `DiagramFlowGroup`:
```ts
parentId?: string;                      // nesting
collapsed?: boolean;                    // drawn as one node with a child count; edges to members re-attach to it and bundle
kind?: 'region' | 'band';               // 'band' spans the canvas width, titled at the left edge
badge?: string; subtitle?: string;
fill?: 'solid' | 'outline' | 'hatched';
// operations: { type: 'toggle-group'; id: string; collapsed: boolean }
```
**Acceptance.** Three levels of nesting; moving a parent moves its children; collapsing re-attaches and bundles edges (K3 `count`); a band group renders behind its members and does not capture their pointer events; `applyDiagramFlowOperation` handles `toggle-group`.
**Workaround today (what Aeon's adapter does until this ships).** Flat groups only; a component's modules are drawn without a collapse.

## K5 — Node and edge states, badges (task T5)

**Need.** A node or connection can be dimmed, highlighted, or marked warning/error, and a node can carry small badges.
**Why.** The PR overlay outlines what a change touches and fades the rest; the intent overlay marks deviations; badges carry provenance (`computed`, `agent`, `person`) and "legacy".
**Proposed API:**
```ts
// DiagramFlowNode and DiagramFlowConnection:
state?: 'default' | 'dimmed' | 'highlighted' | 'warning' | 'error';
// DiagramFlowNode:
badges?: { label: string; tone?: TrueColor; icon?: string; title?: string }[];
```
`dimmed` lowers contrast but keeps text readable at WCAG AA for large text; `highlighted` adds an outline (not only a colour change); `warning` and `error` add an icon.
**Acceptance.** States compose with `status`, `active` and `tone`; every state differs from `default` without relying on hue; both themes.
**Workaround today (what Aeon's adapter does until this ships).** Tone changes and extra subtitle text.

## K6 — Viewport control, minimap, export (task T6)

**Need.** The application can read and set the viewport, focus a node, fit the view to a set of nodes, show a minimap, and export the canvas.
**Why.** Level 1 → level 2 is a semantic zoom that the application drives; a 200-module component needs a minimap; a person will want to put the picture in a document.
**Proposed API:**
```ts
// props:  onViewportChange?(v: { x: number; y: number; zoom: number }): void; minimap?: boolean
// ref:    fitTo(nodeIds: string[], opts?: { padding?: number }): void; focus(nodeId: string): void;
//         setViewport(v: { x: number; y: number; zoom: number }): void; exportImage(format: 'png' | 'svg'): Promise<Blob>
```
**Acceptance.** `fitTo` animates unless reduced motion is requested; the minimap shows groups and respects `dimmed`; `exportImage` includes groups and badges and excludes the inspector.
**Workaround today (what Aeon's adapter does until this ships).** None for the viewport; no minimap; no export. Level switching works but does not animate.

## Not in this slice

Auto-layout (Aeon computes positions itself, per pattern, in `ui/src/features/archview/layout/`); any diagram knowledge of architecture, patterns or zones (the kit stays generic); a new inspector (the kit's own is used as the flow page uses it); editing semantics for the new elements beyond `onChange`.


## Constraints specific to the kit repository

- `DiagramFlow.tsx` is already ~1090 lines and `router.ts` ~1310. New capability goes in **new files** by concern (shapes, ports layer, caps, group drawing, minimap), not by growing those; wire them with small edits. (Aeon's SIZE1 does not bind the kit, but the same reasoning applies.)
- `ports.ts` already exists and means *attachment points* (`DiagramPort`, `freeDiagramPort`). The new public type is `DiagramFlowPort`; keep the internal name, extend the module, and say in the task Notes how the two relate.
- **Vue:** the Vue kit has no `DiagramFlow` (only `ConnectionFlow`), so there is nothing to mirror. State that explicitly in the T7 report, as the hardening brief's definition of done allows.
- Every new prop needs a demo control in `react/demo/src/kit-docs/components/diagram-flow/` (Learnings: "shipping a prop without a demo control means shipping it unreachable").
- Nothing Aeon-specific enters the kit: no "architecture", "module", "zone" or "pattern" in props, types, copy or tests. The kit draws shapes, ports, lines, groups and states; the application decides what they mean.
- Additive only. A graph that uses none of the new fields renders **byte-for-byte as before**; the existing `DiagramFlow.test.tsx` passes unedited.
- Publishing is the owner's act: T7 prepares the release and stops; it does not run `make publish`.
