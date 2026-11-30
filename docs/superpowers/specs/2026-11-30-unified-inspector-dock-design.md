# Unified inspector dock — scroll body, pinned header/footer, exposed padding

Date: 2026-11-30 · Scope: React only (`NetworkGraph`, `DiagramFlow`, `AgentMap`, `KnowledgeExplorer`/`MemoryDetail`). The Vue kit has no inspector, so there is nothing to port.
Follows: `2026-11-19-inspector-dock-fit-based-design.md`, `2026-11-19-network-graph-inspector-design.md`

## Problem

The four component inspectors grew independently and now differ in every structural
property the user can set:

| property | NetworkGraph | DiagramFlow | AgentMap | KnowledgeExplorer |
| --- | --- | --- | --- | --- |
| body inside a scroll area | CSS `overflow:auto` on `__body`, inset by the panel padding | same | **none — long details clip** | kit `ScrollArea`, flush to the panel edge |
| body left/right padding | panel `px` (`padding="sm"`) | panel `px` | panel `px` | content `px` (inset) |
| pinned footer | `renderInspectorActions` (only when provided) | `renderInspectorActions` / built-in delete rows | **none** | action buttons scroll with the body |
| header extra actions | **no slot** | **no slot** | **no slot** | internal `headerActions` only |
| center + close header buttons | yes | yes | yes | yes |
| exposed inspector padding | **no prop** | **no prop** | **no prop** | `inspectorPadding` |
| resize handle default | `false` | `false` | `false` | `false` |

The shared resize handle (`components/internal/InspectorResize.tsx`, untracked) also has
a visual bug: **at rest the handle renders neutral gray — it should render the tone
color** and deepen on hover/focus/drag. Its hover/drag state is currently driven by
Tailwind `group-hover:opacity-*` utilities, which the component cannot assume exist on
the host (the same reason the file already carries its geometry in `inspector-resize.css`).

## Decision

**One internal shell — `components/internal/InspectorDock.tsx` — owns the inspector
chrome, and every host renders through it.** The four components get the same property
surface for the same structure; hosts keep supplying content and behavior.

### Shell anatomy

Panel (`padding="none"`, `scrollable={false}`, `flexBody`, `clickable={false}`,
forwarding `variant`/`tone`/`corner`/`glassOpacity`/`vibrancy`/`specularMode`):

1. **Header** (pinned) — eyebrow (`title`, shell class `cj-inspector-dock__eyebrow`,
   the one neutral-500/11px/uppercase/letterspaced style all four hosts duplicate today)
   plus a right cluster: `renderHeaderExtra` → center `IconButton` (icon `Target`,
   hidden when `onCenter` is absent) → close `IconButton` (icon `Close`).
   Header keeps the horizontal + top inset of `padding`.
2. **Body** — one `<ScrollArea variant="auto" horizontal={false} gutter={false}>`,
   edge-to-edge: **the scroll frame carries no left/right padding and the body content
   is flush left/right too** (vertical spacing is the content's own; the content keeps
   the scale's top/bottom inset). One scroller per inspector — NetworkGraph's nested
   neighbors `ScrollArea` is removed and the list scrolls with the body.
3. **Footer** (pinned, below the scroll, border-top) — rendered whenever the host
   supplies `actions`. Same block, same line, on all four.

Inset: `padding?: SurfacePadding` (default `sm` = today's panel inset) applies to the
header/footer horizontal inset and the body content's vertical inset only.

### Resize handle — tone at rest, self-contained states

`inspector-resize.css` owns every visual state (no Tailwind utilities for tone/opacity):

- rest: track + grabber pill render `var(--inspector-resize-idle)` (tone-400);
- `:hover`, `:focus-visible`, `[data-resizing]`: `var(--inspector-resize-active)` (tone-500);
- neutral fallbacks when the variables are absent; focus-visible ring in CSS.

The JSX only sets `--inspector-resize-idle/-active` from the `tone` prop and the
`data-resizing` attribute. `inspectorResizable` stays `false` everywhere (playgrounds
included) — now pinned by tests asserting no handle renders by default in each host.

### API added (all four components)

| prop | type | default | meaning |
| --- | --- | --- | --- |
| `inspectorPadding` | `SurfacePadding \| "auto"` | `"auto"` → `sm` | Inset of header/footer and body vertical inset (KnowledgeExplorer already had it; the others gain it) |
| `renderInspectorHeaderExtra` | `(selection…) => ReactNode` | — | Extra buttons between the title and the center/close cluster |
| `renderInspectorActions` | `(selection…) => ReactNode` | — | Pinned footer. NetworkGraph/DiagramFlow keep theirs; **AgentMap gains it** `(agent, project)`; **KnowledgeExplorer gains it** `(memory)` and the default `MemoryActionButtons` row moves from the scrolling body into the pinned footer |

Header button styling: the shell takes `buttonVariant`/`buttonTone` (default
`ghost`/`neutral`); NetworkGraph keeps passing its `inspectorButtonVariant/Tone` so no
visual behavior regresses. Header data attributes (`data-network-inspector-header`,
`data-diagram-inspector-header`, `data-agent-inspector-header`,
`data-knowledge-inspector-header`) stay on the header row via a shell prop, so existing
tests and QA scripts keep their anchors.

### Per-host wiring

- **NetworkGraph** — `inspectorContent` becomes shell children; `renderInspectorActions`
  feeds the footer; neighbors list loses its inner `ScrollArea`; `__body`/`__actions`
  overflow/grid CSS retires to the shell CSS (typography rules stay).
- **DiagramFlow** — node/group/connection branches feed shell children + actions; the
  loading skeleton renders body-only (no header) exactly as today.
- **AgentMap** — details move into the shell (fixes clipping — it gains the scroll
  area); new `renderInspectorActions` footer.
- **MemoryDetail** — rebuilt on the shell internally (public props unchanged);
  `MemoryActionButtons` becomes the shell footer's default content, `renderInspectorActions`
  overrides it from `KnowledgeExplorer`.

## Testing

- `InspectorResize.test.tsx`: handle keeps `data-inspector-resize`/`data-resizing`;
  track + pill elements exist; tone custom properties set from `tone`.
- Per host: no handle without `inspectorResizable`; footer renders when
  `renderInspectorActions` provided; body sits inside `[data-slot="scrollarea-viewport"]`;
  body content carries no horizontal padding classes; `inspectorPadding` changes the
  header/footer inset; header keeps center + close.
- Demo fixtures document the new props; playgrounds gain an `inspectorPadding` select.

## Out of scope

Vue kit (no inspector), dock fit/stacking rules (unchanged, spec 2026-11-19),
`useInspectorResize` clamping (unchanged).
