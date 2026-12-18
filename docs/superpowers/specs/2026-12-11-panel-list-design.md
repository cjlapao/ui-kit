# PanelList — sortable Panel-backed list with ghost drag & drop

**Date:** 2026-12-11
**Status:** approved by caller in session
**Component:** `PanelList` (React source of truth) + Vue port

## Summary

A list whose container is a `Panel` (variant/tone/padding/corner/transparency) and whose body
is a `ScrollArea` of item rows. Each item is a user-owned body rendered inside its own `Panel`
surface, with the surface subset of Panel props only — no title, subtitle, badge, media,
actions, or loader. The component's value-add is drag-to-reorder with the SmartGridLayout
ghost technique: the dragged row leaves the flow (a native drag-image clone follows the
pointer), and a tone-tinted dashed ghost placeholder marks the drop position. Pointer drags
near the top/bottom edges auto-scroll the viewport; a full keyboard path mirrors the same
behavior.

## Decisions (from brainstorming)

| Question | Decision |
| --- | --- |
| Item API | Data-driven `items` array with per-item surface props + `body: ReactNode` |
| Drag initiator | Grip handle only (like SmartGridLayout row handle); item bodies keep their own interactions |
| Keyboard | Full keyboard reorder (pick up / arrows / drop / cancel) — WCAG 2.5.7 |
| Gating | `sortable` prop on the list (default true) + per-item `draggable` (default true) |
| Name | `PanelList`, item type `PanelListItem` |
| Order state | Fully controlled: `items` + `onReorder(items)`; component holds no order |
| Engine | Native HTML5 DnD, copying the SmartGridLayout playbook (approach A); touch is a non-goal |

## Public API

```tsx
// react/src/components/PanelList.tsx
export interface PanelListItem {
  id: string;
  /** The user's content, rendered inside the item's own Panel surface. */
  body: React.ReactNode;
  /** Optional label for aria-live announcements; falls back to position. */
  label?: string;
  // Surface subset only — no title/subtitle/badge/media/actions/loader.
  variant?: PanelVariant;      // defaults to the list's value
  tone?: PanelTone;            // defaults to the list's value
  padding?: PanelPadding;      // defaults to the list's value
  corner?: PanelCorner;        // defaults to the list's value
  transparency?: SurfaceTransparency; // defaults to the list's value
  className?: string;
  /** @default true — false renders no grip; the item never moves and blocks insertion. */
  draggable?: boolean;
}

export interface PanelListProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  items: PanelListItem[];
  /** Called on every committed drop with the items in the new order. */
  onReorder: (items: PanelListItem[]) => void;

  // Container = Panel's surface language
  variant?: PanelVariant;      // @default Panel's "elevated"
  tone?: PanelTone;            // the list's tone → the ghost's hue too
  padding?: PanelPadding;
  corner?: PanelCorner;
  transparency?: SurfaceTransparency;

  // ScrollArea wiring
  maxHeight?: number | string; // the constraint that makes it scroll — and auto-scroll
  scrollbarVariant?: ScrollAreaVariant; // @default "auto"
  mask?: boolean;              // @default true
  gap?: "sm" | "md" | "lg";    // inter-item spacing (smart-grid scale)

  // Drag
  sortable?: boolean;          // @default true
  onDragStateChange?: (draggingId: string | null) => void;
}
```

Structure: `Panel` (container surface) → `ScrollArea` (given `viewportRef`) → row stack of
`[grip handle][Panel-backed item body]`. The grip carries `role="button"`, an `aria-label`,
and `aria-roledescription="sortable"`, and is the only `draggable` element.

Embedded decisions:

1. Item surface props default to the list's own — one coherent look by default; per-item
   override is the escape hatch.
2. The ghost is tinted by the **list's** `tone` (editor affordance, like SmartGridLayout's
   `editTheme`), not the dragged item's. Ghost height = dragged row's measured rect, with a
   floor.

## Drag mechanics (native HTML5 DnD, SmartGridLayout playbook)

1. **`dragstart` on the grip** — `effectAllowed="move"`; item `id` goes into `dataTransfer`
   plus a private MIME `application/x-panellist-item` so foreign drags render nothing. The
   native drag image is the floating clone.
2. **Hide the original next frame** (rAF/`setTimeout(0)`), not synchronously — the
   measured-height ref must capture the row's rect before it goes `hidden`, or the ghost
   collapses to a hairline (SmartGridLayout's measured trap). Hidden rows leave the flow so
   the list closes up behind the drag and reopens at the insertion point.
3. **Ghost placeholder** — `border-2 border-dashed` in `editTheme.border` + `editTheme.tint`
   from shared `getEditToneTokens(tone)`, `pointer-events-none`, `aria-hidden`, corner radius
   on the item scale, height = dragged row's measured rect (floored). Inserted via a render-
   order array (`{kind:"item"|"ghost", id}`) — never DOM surgery.
4. **Insertion index from a snapshot** — row rects (screen space) captured once at
   `dragstart`; `dragover` maps `clientY` onto the frozen list. Live hit-testing feeds back on
   itself (ghost shifts rows → pointer falls outside → ghost leaves → rows snap back — the
   flicker loop SmartGridLayout documents at SmartGridLayout.tsx:1066). Hysteresis (a
   switch margin past the midpoint) stops two neighbors trading the ghost.
5. **Commit** — `drop` reorders and calls `onReorder(newItems)`; every exit path
   (drop/Esc/`dragend`/items-change) goes through one `resetDragState()`.

### Auto-scroll

While a drag (pointer or keyboard) is active, a `requestAnimationFrame` loop samples the
pointer Y (from `dragover`, which goes quiet at the edges — hence rAF) against the ScrollArea
viewport rect via `viewportRef`. Inside an edge zone (~48 px, scaled by row-height floor),
scroll velocity ramps 0 → ~18 px/frame exponentially toward the viewport edge. The loop parks
when content fits (`scrollHeight <= clientHeight`), stops on `dragend`, and its frame is
cancelled on unmount. Keyboard navigation in the zone uses the same controller.

### Keyboard path (grip focused)

- `Space`/`Enter` — pick up: row hidden, ghost at its own index, `aria-pressed`, live-region
  announcement `t("kit.panellist.pickUp")` (item `label`, fallback position).
- `ArrowUp`/`ArrowDown` — move the insertion point through the snapshot order, clamped,
  skipping non-draggable items (walls); edge-zone entry auto-scrolls.
- `Space`/`Enter` — drop: `onReorder`; focus stays on the moved item's grip (tracked by id).
- `Esc` — cancel with no `onReorder`.
- `aria-live="polite"` announces position ("Row 3 of 7"); the viewport keeps ScrollArea's
  native arrow/Page scrolling.

### Edge cases & error handling

- Empty/single item, or `sortable={false}` → no grips; the container remains a valid static
  `PanelList`. No built-in empty state (YAGNI).
- Drop resolving to the same position → `onReorder` **not** called.
- Non-draggable items: never a drag source; insertion walls for pointer and keyboard.
- Duplicate/missing ids → `devWarnA11yOnce` once in dev; unknown drop ids ignored.
- Foreign drags (no private MIME) → no ghost, no drop. `dataTransfer` absence on synthetic
  events guarded, like SmartGridLayout.tsx:3262.
- `items` identity change mid-drag → `resetDragState()` (snapshot invalidated wholesale).
- No `maxHeight` → nothing overflows; auto-scroll controller parks itself. No timers survive
  unmount.
- Reduced motion → ghost appears instantly (nothing to gate). RTL unaffected (vertical list).
- Touch → explicit non-goal (HTML5 DnD limitation, same as SmartGridLayout).

## Shared extraction: `common/theme/editTone.ts`

`EDIT_TONE_TOKENS` / `getEditToneTokens` move verbatim from `SmartGridLayout.tsx` to
`common/theme/editTone.ts` (generated from `TRUE_COLORS`; class shapes
`border-{c}-300 dark:border-{c}-700`, `bg-{c}-500/10`, `bg-{c}-500 dark:bg-{c}-400` are all
already emitted by `scripts/generate-safelist.mjs`). SmartGridLayout re-imports; one ghost
language across the kit, no behavior change.

## Repo integration

| Where | Change |
| --- | --- |
| `react/src/components/PanelList.tsx` + `.test.tsx` | New component (smart-grid-shaped single file) |
| `common/theme/editTone.ts` | Extracted tone tokens; SmartGridLayout re-imports |
| `common/i18n/builtIn/{en,es,fr,de,pt}.ts` | `kit.panellist.*` keys (grip aria, pick-up/dropped/position/edge-of-list announcements) in every locale — catalog-consistency test enforces parity |
| `react/src/components/index.ts` | Barrel: `PanelList`, `PanelListProps`, `PanelListItem` |
| `react/demo/src/kit-docs/components/panel-list/` | Page + Playground + fixture + snippet test (smart-grid-layout folder pattern) |
| `react/demo/src/kit-docs/registry.ts` | Entry: slug `panel-list`, category Layout, existing registry icon |
| `vue/src/components/PanelList.vue` + `.test.ts` | Port per `vue/CONVENTIONS.md` — `items` prop + `reorder` emit (controlled parity), `useClassAttrs`, grips/ghost/keyboard ported |

## Testing

Colocated `PanelList.test.tsx` (vitest + testing-library), mirroring
`SmartGridLayout.test.tsx`'s synthetic-DnD approach:

1. **Render** — container carries the list's Panel surface; items inherit list-level surface
   props and can override; grip visibility under `sortable`/`draggable`/single item.
2. **Pointer DnD** (stubbed `DataTransfer`) — ghost lands above/below midpoint at the right
   index; original hidden next frame; `drop` → correct `onReorder` payload; same-position
   drop → no call; foreign MIME → no ghost; Esc/`dragend` → clean reset.
3. **Auto-scroll** — mocked rects + rAF: zone entry ramps `scrollTop` in the right direction,
   zone exit stops it, fitting content never starts the loop, unmount cancels the frame.
4. **Keyboard** — pick-up → arrows → drop commits the right order; Esc cancels without
   `onReorder`; focus returns to the moved item's grip; non-draggable skipped; `aria-live` and
   `aria-pressed`/`aria-roledescription` present.

## Out of scope

Touch drag; cross-list drags; item add/remove/edit UIs; virtualization (ScrollArea is not
virtualized and neither is this); built-in empty state; FLIP drop animations (the smart grid
reflows without them).
