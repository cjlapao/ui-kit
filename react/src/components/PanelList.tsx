import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import classNames from "classnames";
import Panel, {
  type PanelVariant,
  type PanelTone,
  type PanelPadding,
  type PanelCorner,
} from "./Panel";
import ScrollArea, { type ScrollAreaVariant } from "./ScrollArea";
import Button from "./Button";
import Spinner from "./Spinner";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll";
import { useScrollOverflow } from "../hooks/useScrollOverflow";
import { useKitT } from "../i18n";
import {
  getSurfaceCornerClass,
  DEFAULT_SURFACE_CORNER,
  getSurfaceAccentColor,
  type SurfaceTransparency,
  type TrueColor,
} from "../theme/Theme";
import { getEditToneTokens } from "../../../common/theme/editTone";
import { devWarnA11yOnce } from "../../../common/a11y/warn";
import { devWarnOnce } from "../../../common/devWarn";
import type { ListInfiniteScrollState } from "../../../common/types/InfiniteScroll";

export type { ListInfiniteScrollState } from "../../../common/types/InfiniteScroll";

/**
 * A list of `Panel`-backed items the user can reorder by dragging.
 *
 * The container is a `Panel` wearing the list's own surface language
 * (`variant`/`tone`/`padding`/`corner`/`transparency`); its body is a
 * `ScrollArea` of rows, and each row is a `Panel` that carries only the
 * *surface* half of the Panel API — the item body is the caller's content,
 * with no title, media, badge or actions of its own. The grip handle lives
 * inside the item Panel, as the first thing in its body.
 *
 * What the component adds over a stack of Panels is the reorder gesture,
 * built on the SmartGridLayout playbook: the item Panel itself is the
 * draggable surface — so the browser's floating drag image is a full clone
 * of the item — but only a press that began on the grip initiates the drag;
 * the original row is removed from the flow the frame after `dragstart` and
 * a tone-tinted dashed ghost marks the live insertion point. Pointer drags
 * near the top/bottom edges auto-scroll the viewport; the grip is also a
 * keyboard reorder control (pick up, arrows, drop) because dragging has no
 * native keyboard equivalent.
 *
 * The order is fully controlled — `items` in, `onReorder` out — so a caller
 * that persists the sequence owns it outright. Touch is an explicit non-goal
 * (HTML5 DnD, same limitation as SmartGridLayout); the keyboard path is the
 * accessible alternative.
 *
 * The list can also grow instead of starting complete. `infiniteScroll` watches
 * a zero-height sentinel after the rows inside the list's own viewport and
 * appends pages through the caller's `onLoadMore`, with the kit's tail states
 * (spinner · retry · end marker) beneath them. A drag holds that back: no page
 * arrives mid-gesture, and the one the sentinel wanted comes after the drop —
 * the ghost never measures rows that were not there when it started.
 */

/** A drag from this list is only ever visible to this list. */
const PANEL_LIST_MIME = "application/x-panellist-item";

/**
 * How close to a viewport edge (px) a pointer or the ghost must be before
 * the list starts scrolling itself. Kept below half a minimum row so the
 * zone is always reachable when a row is visible.
 */
const EDGE_ZONE_PX = 48;

/** Scroll velocity (px/frame) at the very edge of the viewport. */
const MAX_SCROLL_VELOCITY = 18;

/**
 * How far past a candidate's midpoint the pointer must travel before the
 * ghost switches from its current slot. Same trick as SmartGridLayout's
 * `ROW_SWITCH_MARGIN_PX`: without a margin the ghost reflows the list, the
 * pointer falls on the other side of a midpoint, the ghost leaves, the list
 * snaps back — the flicker loop.
 */
const SWITCH_MARGIN_PX = 16;

/** Floor for a ghost whose measured row collapsed to nothing. */
const MIN_GHOST_HEIGHT = 48;

/**
 * The fetch contract belongs to the caller; the hook wants a function whether
 * or not `infiniteScroll` was passed. With it unset nothing can reach this.
 */
const NO_PAGE: () => Promise<void> = () => Promise.resolve();

export type PanelListGap = "sm" | "md" | "lg";

const GAP_CLASS: Record<PanelListGap, string> = {
  sm: "space-y-2",
  md: "space-y-3",
  lg: "space-y-4",
};

export interface PanelListItem {
  id: string;
  /** The user's content, rendered inside the item's own `Panel` surface. */
  body: React.ReactNode;
  /** Accessible name for reorder announcements; falls back to position. */
  label?: string;
  /**
   * Surface props only — the item has no title, media, badge or actions.
   * Omitted, the item wears the list's own value, so one coherent surface
   * is the default and per-item deviation is the escape hatch.
   */
  /** @default — the list's `variant`; "tonal" when the list leaves it unset */
  variant?: PanelVariant;
  /** @default — the list's `tone`; "neutral" when the list leaves it unset */
  tone?: PanelTone;
  padding?: PanelPadding;
  corner?: PanelCorner;
  transparency?: SurfaceTransparency;
  className?: string;
  /**
   * `false` renders no grip, and the item is a wall: the dragged row may
   * not pass it, in either drag mode.
   * @default true
   */
  draggable?: boolean;
  /**
   * A color edge bar on the item's Panel (`Panel`'s `accentBar`).
   * @default — the list's `itemAccentBar` (unset: no bar)
   */
  accentBar?: TrueColor;
  /**
   * Renders the item's nested Panel with the raised-surface wash, so rows
   * pop off the list's floor. Omitted, the item wears the list's value.
   * @default — the list's `raisedSurface` (true)
   */
  raisedSurface?: boolean;
}

export interface PanelListProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "color"> {
  items: PanelListItem[];
  /** Called on every committed drop with the items in the new order. */
  onReorder: (items: PanelListItem[]) => void;

  // Container = the Panel's surface language.
  /**
   * The list's floor. Items follow this when set; left unset they ride the
   * default floor ("none") and wear their own defaults (variant "tonal",
   * tone "neutral") so raised rows read against it.
   * @default "none"
   */
  variant?: PanelVariant;
  /**
   * The list's tone. Items follow it when set; left unset they default to
   * "neutral". The ghost rides the dragged row's resolved tone (item →
   * `itemTone` → `tone` → "neutral"); an explicit "none" falls back to the
   * blue edit affordance.
   */
  tone?: PanelTone;
  /**
   * Container inset, defaulting to none — the flat floor has no padding;
   * rows do NOT inherit that default (unset rows fall to Panel's own).
   * @default "none"
   */
  padding?: PanelPadding;
  /**
   * Container radius, defaulting to none — the flat floor is square; rows
   * do NOT inherit that default (unset rows fall to Panel's own). The
   * ghost rides the dragged row's resolved corner, not this floor value.
   * @default "none"
   */
  corner?: PanelCorner;
  transparency?: SurfaceTransparency;

  // Items are a surface language of their own: these steer every row at
  // once without touching the container's floor. Per-item values still
  // win; left unset each field falls through to the list's own value and
  // then to the item default (variant "tonal", tone "neutral").
  /** Item variant for all rows. @default — the list's `variant`; "tonal" when unset */
  itemVariant?: PanelVariant;
  /** Item tone for all rows. @default — the list's `tone`; "neutral" when unset */
  itemTone?: PanelTone;
  /** Item padding for all rows. @default — the list's `padding`; Panel's own when unset */
  itemPadding?: PanelPadding;
  /**
   * Item corner radius for all rows — the ghost's corner follows it too.
   * @default — the list's `corner`; Panel's own when unset
   */
  itemCorner?: PanelCorner;
  /** Item transparency for all rows. @default — the list's `transparency` */
  itemTransparency?: SurfaceTransparency;
  /** Accent bar on every row. @default — none; per item `accentBar` overrides */
  itemAccentBar?: TrueColor;
  /**
   * Renders every item Panel with the raised-surface wash — rows pop off
   * the (flat by default) list floor. Items may override individually.
   * @default true
   */
  raisedSurface?: boolean;

  // ScrollArea wiring.
  /** The constraint that makes the list scroll — and auto-scroll while dragging. */
  maxHeight?: number | string;
  /**
   * Append pages as the bottom of the list nears: a zero-height sentinel after
   * the rows, watched inside the list's own viewport, and the kit's tail
   * states (spinner · retry · end marker). Fully caller-owned, like the order
   * itself — `hasMore` in, `onLoadMore` out.
   *
   * The end-of-results line is the one part the caller has to ask for:
   * `showEndMarker: true`. A list the reader is arranging rarely needs to be
   * told it has a bottom; a table does, and keeps its marker by default.
   *
   * Needs `maxHeight`: with nothing to scroll, the sentinel is always in view
   * and every page loads. Unset — the common case — the list stays a plain
   * stack: no sentinel, no observer, no tail.
   */
  infiniteScroll?: ListInfiniteScrollState;
  /** Bar visibility behaviour, forwarded to `ScrollArea`. @default "auto" */
  scrollbarVariant?: ScrollAreaVariant;
  /** @default true — a clipped row reads as clipped, not finished. */
  mask?: boolean;
  /** Inter-item spacing. @default "md" */
  gap?: PanelListGap;

  // Drag.
  /** @default true — `false` renders a plain static list, no grips. */
  sortable?: boolean;
  /** Lets the caller hide its own affordances (edit chrome) while a drag runs. */
  onDragStateChange?: (draggingId: string | null) => void;
}

/** Live drag state; one shape so every exit path resets the same way. */
interface DragState {
  mode: "pointer" | "keyboard";
  draggingId: string;
  /** Insertion slot in *candidate* coordinates (items minus the dragged one). */
  slot: number;
}

type RenderEntry =
  | { kind: "item"; id: string }
  | { kind: "ghost"; id: "__panel_list_ghost__" };

export function PanelList({
  items,
  onReorder,
  variant,
  tone,
  padding,
  corner,
  transparency,
  itemVariant,
  itemTone,
  itemPadding,
  itemCorner,
  itemTransparency,
  itemAccentBar,
  raisedSurface = true,
  maxHeight,
  infiniteScroll,
  scrollbarVariant = "auto",
  mask = true,
  gap = "md",
  sortable = true,
  onDragStateChange,
  className,
  ...rest
}: PanelListProps): React.JSX.Element {
  const t = useKitT();

  const [drag, setDrag] = useState<DragState | null>(null);
  // Set the frame *after* dragstart — the row must still be measurable when
  // its height is captured for the ghost (a `hidden` element measures 0,
  // which collapses the ghost to a hairline: SmartGridLayout's trap).
  const [hiddenItemId, setHiddenItemId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const scrollElRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const rowHeights = useRef(new Map<string, number>());
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const pointerYRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const scrollZoneRef = useRef<"top" | "bottom" | null>(null);
  const pendingFocusGripId = useRef<string | null>(null);
  // The whole item Panel is the draggable surface — so the browser's floating
  // drag image is a full clone of the item, not the little grip. We only
  // *honour* a drag that began on the grip: the grip stamps this ref on
  // pointerdown, the Panel's dragstart checks it, and a drag begun anywhere
  // else (a text-selection grab) is cancelled.
  const gripPressedRef = useRef<string | null>(null);
  const dragIdsRef = useRef<string[] | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const tailRef = useRef<HTMLDivElement | null>(null);

  /* ---------------------------------------------------- infinite scroll */

  const dragging = drag !== null;

  // One scroller, one bottom: the root is the same viewport element the drag
  // auto-scroll reads (`scrollElRef`), so the sentinel and the ghost agree on
  // where the end of the list is. `observeKey` is the seam the drag pauses
  // fetching through — while it is live the sentinel is not rendered, and
  // coming out of the drag re-runs the effect, so the observer's own initial
  // callback is what fires the deferred page. Nothing else parks it.
  const {
    error: loadMoreError,
    busy: loadMoreBusy,
    loadMore,
  } = useInfiniteScroll({
    rootRef: scrollElRef,
    sentinelRef,
    hasMore: infiniteScroll?.hasMore ?? false,
    onLoadMore: infiniteScroll?.onLoadMore ?? NO_PAGE,
    itemCount: items.length,
    minItems: dragging ? 0 : infiniteScroll?.minItems ?? 0,
    rootMargin: infiniteScroll?.rootMargin,
    resetKey: infiniteScroll?.resetKey,
    onError: infiniteScroll?.onError,
    observeKey: `${infiniteScroll ? "on" : "off"}:${dragging ? "dragging" : "idle"}`,
  });

  // The end marker answers "was there more than a page to scroll?", so a list
  // that fits simply ends. The tail excludes its own box, as everywhere the
  // kit gates a footer on this — a marker must never trigger itself in. And
  // the whole measurement is asked for only when a marker could render: the
  // line is opt-in (unlike the table's), so an un-asked-for observer is a
  // ResizeObserver on the scroller for a string nobody will see.
  const showsEndMarker = infiniteScroll?.showEndMarker === true;
  const tailOverflow = useScrollOverflow(
    showsEndMarker ? scrollElRef : undefined,
    {
      excludeRef: showsEndMarker ? tailRef : undefined,
      deps: [items, infiniteScroll?.hasMore, loadMoreError, loadMoreBusy],
    },
  );

  // The one way to misuse this: no constraint to scroll against means the
  // sentinel never leaves view, so the hook pages until `hasMore` says stop.
  useEffect(() => {
    if (!infiniteScroll || maxHeight !== undefined) return;
    devWarnOnce(
      "panellist-infinite-without-max-height",
      `<PanelList> has infiniteScroll but no maxHeight — the list never scrolls, so the sentinel is always in view and every page will load.`,
    );
  }, [infiniteScroll, maxHeight]);

  const setDragBoth = useCallback((next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  }, []);

  // Duplicate ids would make every lookup ambiguous; say it once in dev.
  useEffect(() => {
    const seen = new Set<string>();
    for (const item of items) {
      if (seen.has(item.id)) {
        devWarnA11yOnce(
          `panellist-dup-${item.id}`,
          `PanelList received duplicate item ids ("${item.id}"). Reordering cannot resolve an ambiguous id.`,
        );
        break;
      }
      seen.add(item.id);
    }
  }, [items]);

  const indexOf = useCallback(
    (id: string) => items.findIndex((item) => item.id === id),
    [items],
  );

  const labelOf = useCallback(
    (item: PanelListItem, position: number) =>
      item.label ?? t("kit.panellist.item", { position }),
    [t],
  );

  /** Items minus the dragged one, in order — the candidate list slots count in. */
  const candidatesOf = useCallback(
    (draggingId: string) =>
      items.filter((item) => item.id !== draggingId),
    [items],
  );

  /**
   * The slot bounds a dragged row may not leave: locked (non-draggable)
   * neighbours keep their relative order with it — the row slides between
   * them, never past them. Both bounds are in candidate coordinates.
   */
  const slotBounds = useCallback(
    (draggingId: string): { low: number; high: number } => {
      const o = indexOf(draggingId);
      if (o < 0) return { low: 0, high: items.length };
      const restIndex = (index: number) => (index < o ? index : index - 1);
      let low = 0;
      let high = items.length - 1;
      for (let i = o - 1; i >= 0; i--) {
        if (items[i].draggable === false) {
          low = restIndex(i) + 1;
          break;
        }
      }
      for (let i = o + 1; i < items.length; i++) {
        if (items[i].draggable === false) {
          high = restIndex(i);
          break;
        }
      }
      return { low, high };
    },
    [items, indexOf],
  );

  const clampSlot = useCallback(
    (draggingId: string, slot: number) => {
      const { low, high } = slotBounds(draggingId);
      return Math.min(high, Math.max(low, slot));
    },
    [slotBounds],
  );

  const stopAutoScroll = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    scrollZoneRef.current = null;
    pointerYRef.current = null;
  }, []);

  const resetDragState = useCallback(() => {
    setDragBoth(null);
    setHiddenItemId(null);
    gripPressedRef.current = null;
    stopAutoScroll();
  }, [setDragBoth, stopAutoScroll]);

  /**
   * One rAF loop for both drag modes while a drag is alive.
   *
   * Pointer mode follows the sampled pointer Y (`dragover` goes quiet at the
   * edge, which is exactly where scrolling matters — so the position is
   * sampled from events and consumed by the frame, not driven by them).
   * Keyboard mode follows the live ghost rect, which the arrow keys move.
   * Either way, velocity ramps from 0 at the zone's inner border to
   * `MAX_SCROLL_VELOCITY` at the viewport edge, squared so a hard push to
   * the border scrolls fast while a hover near the inside creeps.
   */
  const ensureAutoScrollLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    const step = () => {
      rafRef.current = requestAnimationFrame(step);
      const state = dragRef.current;
      const el = scrollElRef.current;

      if (!state || !el) return;

      if (el.scrollHeight <= el.clientHeight) return;
      const rect = el.getBoundingClientRect();
      const zone = Math.min(EDGE_ZONE_PX, rect.height / 3);
      let yTop: number;
      let yBottom: number;
      if (state.mode === "pointer") {
        const y = pointerYRef.current;
        if (y === null) return;
        yTop = y;
        yBottom = y;
      } else {
        const ghost = ghostRef.current;
        if (!ghost) return;
        const gr = ghost.getBoundingClientRect();
        yTop = gr.top;
        yBottom = gr.bottom;
      }
      let velocity = 0;
      let zoneSide: "top" | "bottom" | null = null;
      if (yTop < rect.top + zone) {
        const depth = (rect.top + zone - yTop) / zone;
        velocity = -MAX_SCROLL_VELOCITY * Math.min(1, Math.max(0, depth)) ** 2;
        zoneSide = "top";
      } else if (yBottom > rect.bottom - zone) {
        const depth = (yBottom - (rect.bottom - zone)) / zone;
        velocity = MAX_SCROLL_VELOCITY * Math.min(1, Math.max(0, depth)) ** 2;
        zoneSide = "bottom";
      }
      if (velocity !== 0) {
        el.scrollTop += velocity;
        if (scrollZoneRef.current !== zoneSide) {
          scrollZoneRef.current = zoneSide;
          setAnnouncement(t("kit.panellist.edgeOfList"));
        }
      } else if (scrollZoneRef.current !== null) {
        scrollZoneRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, [t]);

  // Cancel cleanly when the drag ends, and whenever the component unmounts
  // — no frames may outlive either.
  //
  // Keyed on the drag *id*, never the `drag` object: the object's identity
  // changes on every slot move, and an effect cleanup keyed on it would
  // cancel the loop the first time the ghost moves — exactly when
  // auto-scroll is most wanted.
  const draggingId = drag?.draggingId ?? null;
  useEffect(() => {
    if (draggingId === null) stopAutoScroll();
  }, [draggingId, stopAutoScroll]);
  useEffect(() => () => stopAutoScroll(), [stopAutoScroll]);

  // A controlled list whose *order* changes mid-drag invalidates the snapshot
  // wholesale; cancel rather than fight it. Appending a page is the exception
  // the `infiniteScroll` feature rests on: the rows the drag captured are
  // still the leading slice in the same order, nothing above the ghost moved,
  // and the candidates the slot counts in only grew — so it is the same order
  // and the drag lives. A reorder, a reload or a shrink is not, and cancels
  // exactly as it did before.
  useEffect(() => {
    const captured = dragIdsRef.current;
    if (dragRef.current && captured !== null) {
      let stale = items.length < captured.length;
      if (!stale) {
        for (let index = 0; index < captured.length; index++) {
          if (items[index].id !== captured[index]) {
            stale = true;
            break;
          }
        }
      }
      if (stale) resetDragState();
    }
    // Re-tracking the prefix on every change is what lets two pages in one
    // drag both count as appends.
    dragIdsRef.current = dragRef.current ? items.map((item) => item.id) : null;
  }, [items, drag, resetDragState]);

  // Announce drag-state changes and keep `onDragStateChange` out of render.
  // Held in a ref: an inline callback from the caller changes identity on
  // every render, and notifying on identity churn is not a drag-state change.
  const onDragStateChangeRef = useRef(onDragStateChange);
  onDragStateChangeRef.current = onDragStateChange;
  useEffect(() => {
    onDragStateChangeRef.current?.(draggingId);
  }, [draggingId]);

  // After a keyboard drop the row has moved; put focus back on the same
  // item's grip, which is its handle — identified by id, not DOM position.
  useEffect(() => {
    if (drag || !pendingFocusGripId.current) return;
    const id = pendingFocusGripId.current;
    pendingFocusGripId.current = null;
    const row = rowRefs.current.get(id);
    const grip = row?.querySelector<HTMLElement>("[data-pl-grip]");
    grip?.focus();
  }, [drag]);

  const startDrag = useCallback(
    (id: string, mode: "pointer" | "keyboard") => {
      const o = indexOf(id);
      if (o < 0) return;
      // The row's own array index is its neutral slot in candidate
      // coordinates (everything before it in `items` is before it in the
      // candidates too), clamped by whatever locked neighbours allow.
      const startSlot = clampSlot(id, o);
      dragIdsRef.current = items.map((item) => item.id);
      setDragBoth({ mode, draggingId: id, slot: startSlot });
      // Next frame: heights are measured from the visible rows by their
      // refs before this lands.
      setTimeout(() => setHiddenItemId(id), 0);
      ensureAutoScrollLoop();
      const item = items[o];
      if (mode === "keyboard") {
        setAnnouncement(
          t("kit.panellist.pickUp", {
            label: labelOf(item, o + 1),
            position: startSlot + 1,
            total: items.length,
          }),
        );
      }
    },
    [items, indexOf, clampSlot, setDragBoth, ensureAutoScrollLoop, t, labelOf],
  );

  /**
   * Slot for a pointer position, from live candidate rects.
   *
   * The pointer's slot is the number of candidates whose midpoint it is
   * below; hysteresis then vetoes the change until the pointer has clearly
   * crossed the boundary the ghost would have to cross — the anti-flicker
   * rule SmartGridLayout learned the hard way.
   */
  const pointerSlotFor = useCallback(
    (draggingId: string, clientY: number, current: number) => {
      const candidates = candidatesOf(draggingId);
      let naive = 0;
      for (const candidate of candidates) {
        const el = rowRefs.current.get(candidate.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (clientY > (r.top + r.bottom) / 2) naive++;
      }
      if (naive === current) return current;
      if (naive > current) {
        const el = rowRefs.current.get(candidates[current]?.id ?? "");
        if (el) {
          const r = el.getBoundingClientRect();
          if (clientY <= (r.top + r.bottom) / 2 + SWITCH_MARGIN_PX) return current;
        }
      } else {
        const el = rowRefs.current.get(candidates[naive]?.id ?? "");
        if (el) {
          const r = el.getBoundingClientRect();
          if (clientY >= (r.top + r.bottom) / 2 - SWITCH_MARGIN_PX) return current;
        }
      }
      return clampSlot(draggingId, naive);
    },
    [candidatesOf, clampSlot],
  );

  const commitDrop = useCallback(
    (state: DragState) => {
      const o = indexOf(state.draggingId);
      if (o < 0) {
        resetDragState();
        return;
      }
      const candidates = candidatesOf(state.draggingId);
      const slot = clampSlot(state.draggingId, state.slot);
      const originalSlot = candidates.filter((c) => items.indexOf(c) < o).length;
      resetDragState();
      if (slot === originalSlot) return;
      const dragged = items[o];
      const next = [...candidates];
      next.splice(slot, 0, dragged);
      onReorder(next);
      setAnnouncement(
        t("kit.panellist.dropped", {
          label: labelOf(dragged, slot + 1),
          position: slot + 1,
          total: items.length,
        }),
      );
    },
    [items, indexOf, candidatesOf, clampSlot, resetDragState, onReorder, t, labelOf],
  );

  /* ----------------------------------------------------------- pointer */

  const handleItemDragStart = useCallback(
    (event: React.DragEvent, id: string) => {
      // Honour only grip-initiated drags (see gripPressedRef above); any
      // other grab of the draggable Panel — text selection, a body pull —
      // stays inert.
      if (gripPressedRef.current !== id) {
        event.preventDefault();
        return;
      }
      gripPressedRef.current = null; // a new drag needs a fresh grip press
      const dt = event.dataTransfer;
      if (dt) {
        dt.effectAllowed = "move";
        dt.setData(PANEL_LIST_MIME, id);
      }
      pointerYRef.current = event.clientY;
      startDrag(id, "pointer");
    },
    [startDrag],
  );

  const handleStackDragOver = useCallback(
    (event: React.DragEvent) => {
      const state = dragRef.current;
      if (!state || state.mode !== "pointer") return; // not ours; no preventDefault
      // Guarded: `dataTransfer` is absent on synthetic events, and throwing
      // here would kill the drag loop under test.
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      event.preventDefault();
      pointerYRef.current = event.clientY;
      ensureAutoScrollLoop();
      const next = pointerSlotFor(state.draggingId, event.clientY, state.slot);
      if (next !== state.slot) setDragBoth({ ...state, slot: next });
    },
    [pointerSlotFor, setDragBoth, ensureAutoScrollLoop],
  );

  const handleStackDrop = useCallback(
    (event: React.DragEvent) => {
      const state = dragRef.current;
      if (!state || state.mode !== "pointer") return;
      event.preventDefault();
      if (event.dataTransfer) {
        const carried = event.dataTransfer.getData(PANEL_LIST_MIME);
        if (carried && carried !== state.draggingId) return; // foreign payload
      }
      commitDrop(state);
    },
    [commitDrop],
  );

  const handleGripDragEnd = useCallback(() => {
    if (dragRef.current?.mode === "pointer") resetDragState();
  }, [resetDragState]);

  /* ---------------------------------------------------------- keyboard */

  const handleGripKeyDown = useCallback(
    (event: React.KeyboardEvent, id: string) => {
      const state = dragRef.current;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (!state) startDrag(id, "keyboard");
        else if (state.draggingId === id) {
          pendingFocusGripId.current = state.draggingId;
          commitDrop(state);
        }
        return;
      }
      if (!state || state.draggingId !== id || state.mode !== "keyboard") return;
      if (event.key === "Escape") {
        event.preventDefault();
        pendingFocusGripId.current = state.draggingId;
        resetDragState();
        setAnnouncement(t("kit.panellist.cancelled"));
        return;
      }
      if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        event.preventDefault();
        const nextSlot = clampSlot(
          id,
          state.slot + (event.key === "ArrowDown" ? 1 : -1),
        );
        if (nextSlot === state.slot) {
          setAnnouncement(t("kit.panellist.edgeOfList"));
          return;
        }
        setDragBoth({ ...state, slot: nextSlot });
        setAnnouncement(
          t("kit.panellist.position", {
            position: nextSlot + 1,
            total: items.length,
          }),
        );
        ensureAutoScrollLoop();
      }
    },
    [startDrag, commitDrop, resetDragState, candidatesOf, clampSlot, setDragBoth, ensureAutoScrollLoop, t, items.length],
  );

  /* ----------------------------------------------------------- render */

  // The ghost is the dragged row's silhouette: it wears the row's own
  // resolved tone and corner (the exact ladder the item Panel uses, the
  // "neutral" terminal included), so an unset row drags a neutral ghost —
  // its own color. Only the explicit tone-less "none" row falls to the
  // blue edit affordance; an invisible ghost is a broken affordance.
  const ghostItem = drag ? items.find((c) => c.id === drag.draggingId) : undefined;
  const ghostTone = ghostItem?.tone ?? itemTone ?? tone ?? "neutral";
  const ghostTheme = getEditToneTokens(
    ghostTone !== "none" ? ghostTone : "blue",
  );
  const ghostCorner =
    ghostItem?.corner ?? itemCorner ?? corner ?? DEFAULT_SURFACE_CORNER;
  const showGrips = sortable && items.length > 1;

  const dragId = drag?.draggingId ?? null;
  const ghostHeight = dragId
    ? Math.max(rowHeights.current.get(dragId) ?? 0, MIN_GHOST_HEIGHT)
    : MIN_GHOST_HEIGHT;

  // Render order = items in array order, plus the hidden dragged row, with
  // the ghost inserted at the live slot — never by DOM surgery.
  const renderOrder: RenderEntry[] = [];
  if (drag) {
    let placed = false;
    let seen = 0;
    for (const item of items) {
      if (item.id !== drag.draggingId && seen === drag.slot && !placed) {
        renderOrder.push({ kind: "ghost", id: "__panel_list_ghost__" });
        placed = true;
      }
      renderOrder.push({ kind: "item", id: item.id });
      if (item.id !== drag.draggingId) seen++;
    }
    if (!placed) {
      renderOrder.push({ kind: "ghost", id: "__panel_list_ghost__" });
    }
  } else {
    for (const item of items) renderOrder.push({ kind: "item", id: item.id });
  }

  // The tail is the list's three loading states, in the priority order
  // `InfiniteScrollPanel` established, and it is a sibling of the stack rather
  // than a child: a `role="list"` may own only `listitem`s, so a spinner
  // inside it would be announced as a row. Its copy is Table's — the four
  // `kit.table.*` strings already exist in all five locales, and a component
  // with no built-in empty state is not the place to mint duplicates of them.
  // It is static text, not a live region: the `aria-live` box below carries the
  // reorder narration, and a second one shouting "Loading more…" every page
  // would drown it. `aria-busy` is the machine-readable signal.
  const tailTone: TrueColor = getSurfaceAccentColor(itemTone ?? tone ?? "neutral");
  const tail = !infiniteScroll ? null : loadMoreError ? (
    <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="text-sm text-rose-600 dark:text-rose-400">
        {t("kit.table.loadMoreError")}
      </span>
      <Button
        size="sm"
        variant="outline"
        color={tailTone}
        leadingIcon="Refresh"
        onClick={() => void loadMore()}
      >
        {t("kit.table.retryLoadMore")}
      </Button>
    </div>
  ) : infiniteScroll.hasMore ? (
    <div className="flex items-center justify-center p-8">
      <div className="flex flex-col items-center justify-center gap-3">
        <Spinner color={tailTone} size="lg" variant="segments" thickness="thick" />
        <span className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("kit.table.loadingMore")}
        </span>
      </div>
    </div>
  ) : items.length > 0 &&
    showsEndMarker &&
    tailOverflow ? (
    <div
      ref={tailRef}
      className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400"
    >
      {t("kit.table.endOfResults")}
    </div>
  ) : null;

  return (
    <Panel
      variant={variant ?? "none"}
      padding={padding ?? "none"}
      tone={tone}
      corner={corner ?? "none"}
      transparency={transparency}
      className={classNames("min-w-0", className)}
      {...rest}
    >
      <ScrollArea
        variant={scrollbarVariant}
        mask={mask}
        horizontal={false}
        viewportRef={scrollElRef}
        aria-busy={infiniteScroll ? loadMoreBusy : undefined}
        style={
          maxHeight !== undefined
            ? {
                maxHeight:
                  typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
              }
            : undefined
        }
      >
        <div
          role="list"
          className={GAP_CLASS[gap]}
          onDragOver={handleStackDragOver}
          onDrop={handleStackDrop}
        >
          {renderOrder.map((entry) => {
            if (entry.kind === "ghost") {
              return (
                <div
                  key="__panel_list_ghost__"
                  ref={ghostRef}
                  aria-hidden="true"
                  data-pl-ghost="true"
                  className={classNames(
                    "pointer-events-none w-full border-2 border-dashed",
                    ghostTheme.border,
                    ghostTheme.tint,
                    getSurfaceCornerClass(ghostCorner),
                  )}
                  style={{ height: ghostHeight }}
                />
              );
            }
            const item = items.find((candidate) => candidate.id === entry.id);
            if (!item) return null;
            const position = indexOf(item.id) + 1;
            const isDragging = drag?.draggingId === item.id;
            const isHidden = hiddenItemId === item.id;
            const gripEnabled = showGrips && item.draggable !== false;
            return (
              <div
                key={item.id}
                ref={(el) => {
                  if (!el || isHidden) return; // see height trap above
                  rowRefs.current.set(item.id, el);
                  const height = el.getBoundingClientRect().height;
                  if (height > 0) rowHeights.current.set(item.id, height);
                }}
                role="listitem"
                data-pl-row={item.id}
                hidden={isHidden}
                className={classNames(isHidden && "hidden")}
              >
                <Panel
                  variant={item.variant ?? itemVariant ?? variant ?? "tonal"}
                  tone={item.tone ?? itemTone ?? tone ?? "neutral"}
                  padding={item.padding ?? itemPadding ?? padding}
                  corner={item.corner ?? itemCorner ?? corner}
                  transparency={item.transparency ?? itemTransparency ?? transparency}
                  accentBar={item.accentBar ?? itemAccentBar}
                  raisedSurface={item.raisedSurface ?? raisedSurface}
                  draggable={gripEnabled}
                  onDragStart={(event) => handleItemDragStart(event, item.id)}
                  onDragEnd={handleGripDragEnd}
                  onPointerDown={(event) => {
                    // Any press that is not on the grip invalidates a stale
                    // grip press — a later drag from the body stays inert.
                    if (!(event.target as HTMLElement).closest("[data-pl-grip]")) {
                      gripPressedRef.current = null;
                    }
                  }}
                  className="min-w-0"
                  bodyClassName={item.className}
                >
                  <div className="flex items-center gap-2">
                    {gripEnabled ? (
                      <span
                        data-pl-grip="true"
                        role="button"
                        tabIndex={0}
                        draggable={false}
                        aria-label={t("kit.panellist.reorderItem", {
                          label: labelOf(item, position),
                        })}
                        aria-roledescription="sortable"
                        aria-pressed={isDragging || undefined}
                        onPointerDown={() => {
                          gripPressedRef.current = item.id;
                        }}
                        onDragEnd={handleGripDragEnd}
                        onKeyDown={(event) => handleGripKeyDown(event, item.id)}
                        className={classNames(
                          "flex shrink-0 cursor-grab select-none items-center rounded px-1 leading-none opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 active:cursor-grabbing",
                          `text-${
                            tone && tone !== "none" ? tone : "blue"
                          }-600 dark:text-${
                            tone && tone !== "none" ? tone : "blue"
                          }-400`,
                        )}
                      >
                        ⠿
                      </span>
                    ) : null}
                    <div className="min-w-0 flex-1">{item.body}</div>
                  </div>
                </Panel>
              </div>
            );
          })}
        </div>
        {infiniteScroll ? (
          <>
            {/* Rendered only while more may arrive — or a retry is owed — so
                the observer has something to watch, and never while a drag is
                live: unmounted, it takes the observer with it. */}
            {!dragging && (infiniteScroll.hasMore || loadMoreError) && (
              <div ref={sentinelRef} aria-hidden="true" data-pl-sentinel="true" />
            )}
            {tail}
          </>
        ) : null}
      </ScrollArea>
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </Panel>
  );
}

export default PanelList;
