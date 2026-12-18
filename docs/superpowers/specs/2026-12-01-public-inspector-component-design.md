# Public `Inspector` component — two-pane body + docked inspector for kit consumers

Date: 2026-12-01 · Scope: React only (`react/src/components/Inspector/` + demo docs + builtIn i18n). The Vue kit has no inspector, so nothing is ported.
Follows: `2026-11-30-unified-inspector-dock-design.md` (the internal `InspectorDock` + `InspectorResize` this builds on).

## Problem

The four kit components with docked inspectors (NetworkGraph, DiagramFlow, AgentMap,
KnowledgeExplorer) each hand-roll the same split layout around the shared
`InspectorDock`: a root grid that animates `minmax(0,1fr) 0px → minmax(0,1fr) var(--width)`
with a 16 px gap, an aside that reveals via `grid-template-rows: 0fr → 1fr` + slide/fade,
a ResizeObserver stacking breakpoint, the resize handle wiring, and the full-height /
full-width modes. Consumers who build their own detail-pane UX (body left, inspector
right) have no public component to reuse and would have to duplicate all of it.

## Decision

**A new public component `Inspector`** that composes the existing internals — `Panel`
(left body), `InspectorDock` (right chrome), `useInspectorResize` +
`InspectorResizeHandle` — plus a new `inspector.css` that generalizes the split-layout
CSS from `network-graph.css` under the `cj-inspector` prefix. The four hosts are **not**
touched in this phase (zero regression risk); migrating them onto an extracted internal
`InspectorSplit` is phase B, after this component is validated.

```tsx
<Inspector
  open={!!selected}
  onClose={() => setSelected(null)}
  inspectorTitle="Selected row"
  inspectorHeaderExtra={<IconButton icon="Copy" size="sm" variant="ghost" onClick={copy} />}
  inspectorActions={<Button size="sm" onClick={archive}>Archive</Button>}
  inspectorPadding="md"
  inspectorResizable
  inspectorWidth={320}
  bodyPadding="sm"
  fullHeight
>
  <MyComponent … />        {/* left body, inside a variant="none" Panel */}
  {/* dock scroll body */}
  <template … inspectorContent={<MyDetails row={selected} />} />
</Inspector>
```

## Anatomy

```
.cj-inspector (grid root, --cj-inspector-width, drag/stack/full-* state classes)
├── .cj-inspector__main
│   └── Panel (variant="none" default, body* surface props, bodyPadding default "sm",
│             clickable={false}, scrollable={false}, flexBody when fullHeight)
│       └── div[role=group][aria-label=bodyAriaLabel] ← children
└── aside.cj-inspector__aside (inert + aria-hidden while closed, 0fr→1fr reveal)
    ├── InspectorResizeHandle (only when inspectorResizable && open && !stacked && !disabled)
    └── .cj-inspector__aside-inner
        └── InspectorDock ← inspectorContent; all InspectorDockProps surfaced as inspector*
```

## Props

Layout / trigger (controlled only):

| prop | type | default | meaning |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Shows the docked inspector; host owns selection state. |
| `onClose` | `() => void` | — | Renders the built-in close button when given. |
| `stackBelow` | `number` | `480` | Root width in px below which the inspector stacks below the body. |
| `fullHeight` | `boolean` | `false` | Fills a parent of defined height; body and inspector stretch together. |
| `fullWidth` | `boolean` | `true` | Stretches to the parent; `false` fits the content (`fit-content`, `max-width:100%`). |

Body (left):

| prop | type | default | meaning |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | The user's content, inside a Panel. |
| `bodyVariant` | `PanelVariant` | `"none"` | Panel surface variant of the body wrapper. |
| `bodyTone` / `bodyCorner` / `bodyGlassOpacity` / `bodyVibrancy` / `bodySpecularMode` / `bodyRaisedSurface` | Panel equivalents | Panel defaults | Forwarded to the body Panel. |
| `bodyPadding` | `SurfacePadding` | `"sm"` | Body Panel padding. |
| `bodyAriaLabel` | `string` | — | Accessible name for the body group. |
| `bodyClassName` / `bodyStyle` | | | Body Panel extras. |

Inspector (right) — 1:1 with `InspectorDockProps`:

| prop | maps to | notes |
| --- | --- | --- |
| `inspectorContent` | `children` | The dock's scrollable body content. |
| `inspectorTitle` / `inspectorHeaderExtra` / `inspectorHeaderData` | `title` / `headerExtra` / `headerData` | Header row. |
| `onInspectorCenter` + `inspectorCenterLabel` | `onCenter` / `centerLabel` | Built-in center button renders when the callback is given; label defaults to `kit.inspector.center`. |
| `inspectorCloseLabel` | `closeLabel` | Default `kit.inspector.close`; button renders when `onClose` is given. |
| `inspectorButtonVariant` / `inspectorButtonTone` / `inspectorButtonWeight` | `buttonVariant` / `buttonTone` / `buttonWeight` | Defaults `ghost` / `neutral`. |
| `inspectorActions` | `actions` | Pinned footer; rendered only when given. |
| `inspectorPadding` | `padding` | Default `sm`; header/footer inset + body vertical inset. |
| `inspectorBodyAriaLabel` | `bodyAriaLabel` | Accessible name of the dock scroll region. |
| `inspectorVariant` / `inspectorTone` / `inspectorCorner` / `inspectorGlassOpacity` / `inspectorVibrancy` / `inspectorSpecularMode` / `inspectorRaisedSurface` | Panel equivalents | Dock surface forwarding. |

Resize (identical to `InspectorSizingProps`): `inspectorWidth` (default 280),
`inspectorResizable` (default `false`, handle hidden unless given),
`inspectorMinWidth` (180), `inspectorMaxWidth` (900), `onInspectorWidthChange`.
`disabled` disables both Panes and hides the handle. `className`/`style` land on the root.

## Behaviors (host parity)

- Closed state keeps the aside mounted, collapsed (`0fr`), `inert` + `aria-hidden` —
  the reveal animates in both directions.
- Root classes: `cj-inspector--open`, `--stacked`, `--full-height`, `--full-width` /
  `--intrinsic-width`, and `cj-inspector-resizing` while dragging (host parity).
- 240 ms column/gap transition, 180/240 ms aside fade/slide; `prefers-reduced-motion`
  kills all of them.
- `stackBelow` breakpoint measured with a `ResizeObserver` on the root (same technique
  as NetworkGraph). When stacked: no handle, dock gets `minHeight: 240` (DiagramFlow's rule).
- Handle tone follows `inspectorTone ?? bodyTone ?? "none"` (hosts' follow pattern).
- i18n: new `kit.inspector` builtIn namespace (`center`, `close`) in en/de/es/fr/pt;
  the resize handle keeps reusing `kit.sidepanel.resize`.

## Files

- `react/src/components/Inspector/Inspector.tsx` (+ `index.ts`, `Inspector.test.tsx`)
- `react/src/components/Inspector/inspector.css` — split layout, `cj-inspector` prefix;
  `network-graph.css` stays untouched.
- `react/src/index.ts` — export `Inspector` + `InspectorProps`.
- `common/i18n/builtIn/{en,de,es,fr,pt}.ts` — `kit.inspector` namespace.
- `react/demo/src/kit-docs/components/inspector/` — page + examples + playground +
  `registry.ts` entry, following kit-docs CONVENTIONS (A11y section, keyboard table,
  PropsTable, schema playground).
- `.qa/inspector-component-qa.mjs` — playwright screenshot pass (repo pattern).

## Validation (gate before phase B)

- Vitest: closed = inert + aria-hidden, open reveals; `onClose` click; footer only with
  `inspectorActions`; header extra + center/close gating; `inspectorPadding` CSS vars;
  handle gated by `resizable && open && !stacked`; keyboard resize fires
  `onInspectorWidthChange`; stack flips past `stackBelow`.
- `npm --prefix react run lint`, vitest, `npm --prefix react run build`, QA screenshots
  (closed/open/stacked/resized) + the demo playground for the visual pass.

## Phase B (after validation, separate spec)

Extract the generalized layout into `components/internal/InspectorSplit` and migrate the
four hosts onto it, preserving their QA DOM anchors (`data-*-inspector-header`,
`cj-network-graph__*` class hooks) and tests.
