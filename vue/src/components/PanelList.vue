<script lang="ts">
import type { VNodeChild } from "vue";
import type {
  PanelVariant,
  PanelTone,
  PanelPadding,
  PanelCorner,
} from "./Panel.vue";
import type { ScrollAreaVariant } from "./ScrollArea.vue";
import type { SurfaceTransparency } from "../theme";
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
 * The order is fully controlled — `items` in, `reorder` out — so a caller
 * that persists the sequence owns it outright. Touch is an explicit non-goal
 * (HTML5 DnD, same limitation as SmartGridLayout); the keyboard path is the
 * accessible alternative.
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

/** The hook wants a callable even when no `infiniteScroll` object was passed. */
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
  body: VNodeChild;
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

export interface PanelListProps {
  items: PanelListItem[];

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
</script>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import classNames from "classnames";
import Panel from "./Panel.vue";
import ScrollArea from "./ScrollArea.vue";
import Button from "./Button.vue";
import Spinner from "./Spinner.vue";
import VNodeRenderer from "./internal/VNodeRenderer";
import { useClassAttrs } from "../utils/attrsUtils";
import { useKitT } from "../i18n";
import { useInfiniteScroll } from "../composables/useInfiniteScroll";
import { useScrollOverflow } from "../composables/useScrollOverflow";
import {
  getSurfaceCornerClass,
  DEFAULT_SURFACE_CORNER,
  getSurfaceAccentColor,
  type TrueColor,
} from "../theme";
import { getEditToneTokens } from "../../../common/theme/editTone";
import { devWarnA11yOnce } from "../../../common/a11y/warn";
import { devWarnOnce } from "../../../common/devWarn";

defineOptions({ name: "PanelList", inheritAttrs: false });

const props = withDefaults(defineProps<PanelListProps>(), {
  scrollbarVariant: "auto",
  mask: true,
  gap: "md",
  sortable: true,
  raisedSurface: true,
});

/**
 * `reorder` is called on every committed drop with the items in the new
 * order — the order is fully controlled, the list never mutates `items`.
 * `dragStateChange` lets the caller hide its own affordances (edit chrome)
 * while a drag runs; it mirrors React's `onDragStateChange`.
 */
const emit = defineEmits<{
  (e: "reorder", items: PanelListItem[]): void;
  (e: "dragStateChange", draggingId: string | null): void;
}>();

const t = useKitT();
const { classAttr, restAttrs } = useClassAttrs();

const drag = ref<DragState | null>(null);
// Set the frame *after* dragstart — the row must still be measurable when
// its height is captured for the ghost (a `hidden` element measures 0,
// which collapses the ghost to a hairline: SmartGridLayout's trap).
const hiddenItemId = ref<string | null>(null);
const announcement = ref("");

const scrollAreaRef = ref<ComponentPublicInstance | null>(null);
const ghostRef = ref<HTMLElement | null>(null);
// The sentinel and the end marker are siblings *after* the stack, inside the
// same ScrollArea — see the tail in the template. `scrollEl` is the viewport
// node, mirrored from `getScrollEl()` once the frame exists: the observer and
// the drag auto-scroll have to read one and the same element.
const sentinelRef = ref<HTMLDivElement | null>(null);
const tailRef = ref<HTMLElement | null>(null);
const scrollEl = ref<HTMLDivElement | null>(null);
const rowRefs = new Map<string, HTMLElement>();
const rowHeights = new Map<string, number>();
let pointerY: number | null = null;
let rafId: number | null = null;
let scrollZone: "top" | "bottom" | null = null;
let pendingFocusGripId: string | null = null;
// The ids captured at `dragstart`, in order — the prefix a live drag is still
// allowed to sit on (see the items watcher below).
let dragIds: string[] | null = null;
// The whole item Panel is the draggable surface — so the browser's floating
// drag image is a full clone of the item, not the little grip. We only
// *honour* a drag that began on the grip: the grip stamps this with its id
// on pointerdown, the Panel's dragstart checks it, and a drag begun anywhere
// else (a text-selection grab) is cancelled.
let gripPressed: string | null = null;

// Duplicate ids would make every lookup ambiguous; say it once in dev.
watch(
  () => props.items,
  (items) => {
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
  },
  { immediate: true },
);

function indexOfId(id: string): number {
  return props.items.findIndex((item) => item.id === id);
}

function labelOf(item: PanelListItem, position: number): string {
  return item.label ?? t("kit.panellist.item", { position });
}

/** Items minus the dragged one, in order — the candidate list slots count in. */
function candidatesOf(draggingId: string): PanelListItem[] {
  return props.items.filter((item) => item.id !== draggingId);
}

/**
 * The slot bounds a dragged row may not leave: locked (non-draggable)
 * neighbours keep their relative order with it — the row slides between
 * them, never past them. Both bounds are in candidate coordinates.
 */
function slotBounds(draggingId: string): { low: number; high: number } {
  const items = props.items;
  const o = indexOfId(draggingId);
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
}

function clampSlot(draggingId: string, slot: number): number {
  const { low, high } = slotBounds(draggingId);
  return Math.min(high, Math.max(low, slot));
}

/**
 * The React kit threads a `viewportRef` prop into `ScrollArea`; the Vue
 * `ScrollArea` owns its viewport node, so the kit reaches it the way
 * `Chat.vue` does — by querying the frame for its viewport slot.
 */
function getScrollEl(): HTMLDivElement | null {
  const root = scrollAreaRef.value?.$el;
  if (!(root instanceof HTMLElement)) return null;
  return root.querySelector<HTMLDivElement>('[data-slot="scrollarea-viewport"]');
}

/* ---------------------------------------------------- infinite scroll */

// The viewport is created with the frame, so mirroring it once on mount is
// enough; the composable and the overflow hook both track the ref, so they
// attach the moment it lands.
onMounted(() => {
  scrollEl.value = getScrollEl();
});

// One scroller, one bottom: the root is the same viewport element the drag
// auto-scroll reads (`getScrollEl()`), so the sentinel and the ghost agree on
// where the end of the list is. There is no React-style `observeKey` here:
// this composable is a `watchEffect` that tracks `sentinelRef`, so unmounting
// the sentinel takes the observer with it and re-mounting attaches a fresh
// one — and that fresh observer's own initial callback is what fires the
// deferred page. Nothing else parks it.
const {
  error: loadMoreError,
  busy: loadMoreBusy,
  loadMore,
} = useInfiniteScroll(scrollEl, sentinelRef, () => ({
  hasMore: props.infiniteScroll?.hasMore ?? false,
  onLoadMore: props.infiniteScroll?.onLoadMore ?? NO_PAGE,
  itemCount: props.items.length,
  // While a drag is live the under-fill effect has to stay quiet too — the
  // sentinel is unmounted, so this is the only other door into `loadMore`.
  minItems: drag.value ? 0 : props.infiniteScroll?.minItems ?? 0,
  rootMargin: props.infiniteScroll?.rootMargin,
  resetKey: props.infiniteScroll?.resetKey,
  onError: props.infiniteScroll?.onError,
}));

const retryMore = (): void => {
  void loadMore();
};

// The end marker answers "was there more than a page to scroll?", so a list
// that fits simply ends. The tail excludes its own box, as everywhere the
// kit gates a footer on this — a marker must never trigger itself in. And the
// whole measurement is asked for only when a marker could render: the line is
// opt-in (unlike the table's), so an un-asked-for observer is a ResizeObserver
// on the scroller for a string nobody will see.
const showsEndMarker = computed(
  () => props.infiniteScroll?.showEndMarker === true,
);
const tailScroller = computed(() =>
  showsEndMarker.value ? scrollEl.value : null,
);
const tailOverflow = useScrollOverflow(tailScroller, {
  excludeRef: tailRef,
  deps: () => [
    props.items,
    props.infiniteScroll?.hasMore,
    loadMoreError.value,
    loadMoreBusy.value,
  ],
});

// The one way to misuse this: no constraint to scroll against means the
// sentinel never leaves view, so the hook pages until `hasMore` says stop.
watch(
  [() => props.infiniteScroll, () => props.maxHeight],
  ([state, maxHeight]) => {
    if (!state || maxHeight !== undefined) return;
    devWarnOnce(
      "panellist-infinite-without-max-height",
      `<PanelList> has infiniteScroll but no maxHeight — the list never scrolls, so the sentinel is always in view and every page will load.`,
    );
  },
  { immediate: true },
);

function stopAutoScroll(): void {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  scrollZone = null;
  pointerY = null;
}

function resetDragState(): void {
  drag.value = null;
  hiddenItemId.value = null;
  gripPressed = null;
  stopAutoScroll();
}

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
function ensureAutoScrollLoop(): void {
  if (rafId !== null) return;
  const step = () => {
    rafId = requestAnimationFrame(step);
    const state = drag.value;
    const el = getScrollEl();

    if (!state || !el) return;

    if (el.scrollHeight <= el.clientHeight) return;
    const rect = el.getBoundingClientRect();
    const zone = Math.min(EDGE_ZONE_PX, rect.height / 3);
    let yTop: number;
    let yBottom: number;
    if (state.mode === "pointer") {
      const y = pointerY;
      if (y === null) return;
      yTop = y;
      yBottom = y;
    } else {
      const ghost = ghostRef.value;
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
      if (scrollZone !== zoneSide) {
        scrollZone = zoneSide;
        announcement.value = t("kit.panellist.edgeOfList");
      }
    } else if (scrollZone !== null) {
      scrollZone = null;
    }
  };
  rafId = requestAnimationFrame(step);
}

const draggingId = computed(() => drag.value?.draggingId ?? null);

// Cancel cleanly when the drag ends, and whenever the component unmounts
// — no frames may outlive either.
//
// Keyed on the drag *id*, never the `drag` object: the object's identity
// changes on every slot move, and an effect cleanup keyed on it would
// cancel the loop the first time the ghost moves — exactly when
// auto-scroll is most wanted.
watch(draggingId, (id) => {
  if (id === null) stopAutoScroll();
});

onBeforeUnmount(() => stopAutoScroll());

// A controlled list whose *order* changes mid-drag invalidates the snapshot
// wholesale; cancel rather than fight it. Appending a page is the exception
// the `infiniteScroll` feature rests on: the rows the drag captured are still
// the leading slice in the same order, nothing above the ghost moved, and the
// candidates the slot counts in only grew — so it is the same order and the
// drag lives. A reorder, a reload or a shrink is not, and cancels exactly as
// it did before.
watch(
  [() => props.items, drag],
  () => {
    const captured = dragIds;
    if (drag.value && captured !== null) {
      const items = props.items;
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
    dragIds = drag.value ? props.items.map((item) => item.id) : null;
  },
  { immediate: true },
);

// Announce drag-state changes; React held `onDragStateChange` in a ref so an
// inline callback's identity churn never counted as a drag-state change —
// the watcher fires only when the id itself changes.
watch(draggingId, (id) => emit("dragStateChange", id), { immediate: true });

// After a keyboard drop the row has moved; put focus back on the same
// item's grip, which is its handle — identified by id, not DOM position.
watch(
  drag,
  () => {
    if (drag.value || !pendingFocusGripId) return;
    const id = pendingFocusGripId;
    pendingFocusGripId = null;
    const row = rowRefs.get(id);
    const grip = row?.querySelector<HTMLElement>("[data-pl-grip]");
    grip?.focus();
  },
  { flush: "post" },
);

function startDrag(id: string, mode: "pointer" | "keyboard"): void {
  const o = indexOfId(id);
  if (o < 0) return;
  // The row's own array index is its neutral slot in candidate
  // coordinates (everything before it in `items` is before it in the
  // candidates too), clamped by whatever locked neighbours allow.
  const startSlot = clampSlot(id, o);
  dragIds = props.items.map((item) => item.id);
  drag.value = { mode, draggingId: id, slot: startSlot };
  // Next frame: heights are measured from the visible rows by their
  // refs before this lands.
  setTimeout(() => {
    hiddenItemId.value = id;
  }, 0);
  ensureAutoScrollLoop();
  const item = props.items[o];
  if (mode === "keyboard") {
    announcement.value = t("kit.panellist.pickUp", {
      label: labelOf(item, o + 1),
      position: startSlot + 1,
      total: props.items.length,
    });
  }
}

/**
 * Slot for a pointer position, from live candidate rects.
 *
 * The pointer's slot is the number of candidates whose midpoint it is
 * below; hysteresis then vetoes the change until the pointer has clearly
 * crossed the boundary the ghost would have to cross — the anti-flicker
 * rule SmartGridLayout learned the hard way.
 */
function pointerSlotFor(
  draggingIdOf: string,
  clientY: number,
  current: number,
): number {
  const candidates = candidatesOf(draggingIdOf);
  let naive = 0;
  for (const candidate of candidates) {
    const el = rowRefs.get(candidate.id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (clientY > (r.top + r.bottom) / 2) naive++;
  }
  if (naive === current) return current;
  if (naive > current) {
    const el = rowRefs.get(candidates[current]?.id ?? "");
    if (el) {
      const r = el.getBoundingClientRect();
      if (clientY <= (r.top + r.bottom) / 2 + SWITCH_MARGIN_PX) return current;
    }
  } else {
    const el = rowRefs.get(candidates[naive]?.id ?? "");
    if (el) {
      const r = el.getBoundingClientRect();
      if (clientY >= (r.top + r.bottom) / 2 - SWITCH_MARGIN_PX) return current;
    }
  }
  return clampSlot(draggingIdOf, naive);
}

function commitDrop(state: DragState): void {
  const items = props.items;
  const o = indexOfId(state.draggingId);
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
  emit("reorder", next);
  announcement.value = t("kit.panellist.dropped", {
    label: labelOf(dragged, slot + 1),
    position: slot + 1,
    total: items.length,
  });
}

/* ----------------------------------------------------------- pointer */

function onItemDragStart(event: DragEvent, id: string): void {
  // Honour only grip-initiated drags (see gripPressed above); any other
  // grab of the draggable Panel — text selection, a body pull — stays inert.
  if (gripPressed !== id) {
    event.preventDefault();
    return;
  }
  gripPressed = null; // a new drag needs a fresh grip press
  const dt = event.dataTransfer;
  if (dt) {
    dt.effectAllowed = "move";
    dt.setData(PANEL_LIST_MIME, id);
  }
  pointerY = event.clientY;
  startDrag(id, "pointer");
}

function onItemPointerDown(event: PointerEvent): void {
  // Any press that is not on the grip invalidates a stale grip press — a
  // later drag from the body stays inert.
  if (!(event.target as HTMLElement).closest("[data-pl-grip]")) {
    gripPressed = null;
  }
}

function onGripPointerDown(id: string): void {
  gripPressed = id;
}

function onStackDragOver(event: DragEvent): void {
  const state = drag.value;
  if (!state || state.mode !== "pointer") return; // not ours; no preventDefault
  // Guarded: `dataTransfer` is absent on synthetic events, and throwing
  // here would kill the drag loop under test.
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  event.preventDefault();
  pointerY = event.clientY;
  ensureAutoScrollLoop();
  const next = pointerSlotFor(state.draggingId, event.clientY, state.slot);
  if (next !== state.slot) drag.value = { ...state, slot: next };
}

function onStackDrop(event: DragEvent): void {
  const state = drag.value;
  if (!state || state.mode !== "pointer") return;
  event.preventDefault();
  if (event.dataTransfer) {
    const carried = event.dataTransfer.getData(PANEL_LIST_MIME);
    if (carried && carried !== state.draggingId) return; // foreign payload
  }
  commitDrop(state);
}

function onGripDragEnd(): void {
  if (drag.value?.mode === "pointer") resetDragState();
}

/* ---------------------------------------------------------- keyboard */

function onGripKeyDown(event: KeyboardEvent, id: string): void {
  const state = drag.value;
  if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    if (!state) startDrag(id, "keyboard");
    else if (state.draggingId === id) {
      pendingFocusGripId = state.draggingId;
      commitDrop(state);
    }
    return;
  }
  if (!state || state.draggingId !== id || state.mode !== "keyboard") return;
  if (event.key === "Escape") {
    event.preventDefault();
    pendingFocusGripId = state.draggingId;
    resetDragState();
    announcement.value = t("kit.panellist.cancelled");
    return;
  }
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault();
    const nextSlot = clampSlot(
      id,
      state.slot + (event.key === "ArrowDown" ? 1 : -1),
    );
    if (nextSlot === state.slot) {
      announcement.value = t("kit.panellist.edgeOfList");
      return;
    }
    drag.value = { ...state, slot: nextSlot };
    announcement.value = t("kit.panellist.position", {
      position: nextSlot + 1,
      total: props.items.length,
    });
    ensureAutoScrollLoop();
  }
}

/* ----------------------------------------------------------- render */

function setRowRef(id: string, el: unknown, hidden: boolean): void {
  if (!el || hidden) return; // see height trap above
  const element = el as HTMLElement;
  rowRefs.set(id, element);
  const height = element.getBoundingClientRect().height;
  if (height > 0) rowHeights.set(id, height);
}

// The ghost is the dragged row's silhouette: it wears the row's own
// resolved tone and corner (the exact ladder the item Panel uses, the
// "neutral" terminal included), so an unset row drags a neutral ghost —
// its own color. Only the explicit tone-less "none" row falls to the
// blue edit affordance; an invisible ghost is a broken affordance.
const ghostItem = computed(() => {
  const current = drag.value;
  return current
    ? props.items.find((c) => c.id === current.draggingId)
    : undefined;
});
const ghostTheme = computed(() => {
  const ghostTone = ghostItem.value?.tone ?? props.itemTone ?? props.tone ?? "neutral";
  return getEditToneTokens(
    (ghostTone !== "none" ? ghostTone : "blue") as TrueColor,
  );
});
const ghostCorner = computed(
  () =>
    ghostItem.value?.corner ??
    props.itemCorner ??
    props.corner ??
    DEFAULT_SURFACE_CORNER,
);
const toneName = computed(
  () => (props.tone && props.tone !== "none" ? props.tone : "blue") as string,
);
const showGrips = computed(() => props.sortable && props.items.length > 1);

// The tail wears the same accent the ghost does: the row ladder's terminal
// tone, so a plain list gets a neutral spinner and a toned one its own color.
const tailTone = computed(() =>
  getSurfaceAccentColor(props.itemTone ?? props.tone ?? "neutral"),
);

const containerClass = computed(() =>
  classNames("min-w-0", classAttr.value),
);
const gapClass = computed(() => GAP_CLASS[props.gap]);
const ghostClass = computed(() =>
  classNames(
    "pointer-events-none w-full border-2 border-dashed",
    ghostTheme.value.border,
    ghostTheme.value.tint,
    getSurfaceCornerClass(ghostCorner.value),
  ),
);
const gripClass = computed(() =>
  classNames(
    "flex shrink-0 cursor-grab select-none items-center rounded px-1 leading-none opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 active:cursor-grabbing",
    `text-${toneName.value}-600 dark:text-${toneName.value}-400`,
  ),
);

const frameStyle = computed(() =>
  props.maxHeight !== undefined
    ? {
        maxHeight:
          typeof props.maxHeight === "number"
            ? `${props.maxHeight}px`
            : props.maxHeight,
      }
    : undefined,
);

const ghostHeight = computed(() => {
  const id = drag.value?.draggingId ?? null;
  const height = id
    ? Math.max(rowHeights.get(id) ?? 0, MIN_GHOST_HEIGHT)
    : MIN_GHOST_HEIGHT;
  // Vue's style patcher does not append px to bare numbers the way React's
  // does; the unit is written down.
  return `${height}px`;
});

interface RowView {
  id: string;
  item: PanelListItem;
  isDragging: boolean;
  isHidden: boolean;
  rowClass: string;
  gripEnabled: boolean;
  gripAriaLabel: string;
  itemVariant: PanelVariant;
  itemTone: PanelTone;
  itemPadding?: PanelPadding;
  itemCorner?: PanelCorner;
  itemTransparency?: SurfaceTransparency;
  itemAccentBar?: TrueColor;
  itemRaisedSurface: boolean;
}

type RenderView =
  | { kind: "ghost"; key: string }
  | { kind: "row"; key: string; view: RowView };

// Render order = items in array order, plus the hidden dragged row, with
// the ghost inserted at the live slot — never by DOM surgery.
const renderViews = computed<RenderView[]>(() => {
  const entries: RenderEntry[] = [];
  const state = drag.value;
  if (state) {
    let placed = false;
    let seen = 0;
    for (const item of props.items) {
      if (item.id !== state.draggingId && seen === state.slot && !placed) {
        entries.push({ kind: "ghost", id: "__panel_list_ghost__" });
        placed = true;
      }
      entries.push({ kind: "item", id: item.id });
      if (item.id !== state.draggingId) seen++;
    }
    if (!placed) {
      entries.push({ kind: "ghost", id: "__panel_list_ghost__" });
    }
  } else {
    for (const item of props.items) entries.push({ kind: "item", id: item.id });
  }

  const views: RenderView[] = [];
  for (const entry of entries) {
    if (entry.kind === "ghost") {
      views.push({ kind: "ghost", key: "__panel_list_ghost__" });
      continue;
    }
    const item = props.items.find((candidate) => candidate.id === entry.id);
    if (!item) continue;
    const position = indexOfId(item.id) + 1;
    const isDragging = drag.value?.draggingId === item.id;
    const isHidden = hiddenItemId.value === item.id;
    views.push({
      kind: "row",
      key: item.id,
      view: {
        id: item.id,
        item,
        isDragging,
        isHidden,
        rowClass: classNames(isHidden && "hidden"),
        gripEnabled: showGrips.value && item.draggable !== false,
        gripAriaLabel: t("kit.panellist.reorderItem", {
          label: labelOf(item, position),
        }),
        itemVariant: item.variant ?? props.itemVariant ?? props.variant ?? "tonal",
        itemTone: item.tone ?? props.itemTone ?? props.tone ?? "neutral",
        itemPadding: item.padding ?? props.itemPadding ?? props.padding,
        itemCorner: item.corner ?? props.itemCorner ?? props.corner,
        itemTransparency:
          item.transparency ?? props.itemTransparency ?? props.transparency,
        itemAccentBar: item.accentBar ?? props.itemAccentBar,
        itemRaisedSurface: item.raisedSurface ?? props.raisedSurface,
      },
    });
  }
  return views;
});
</script>

<template>
  <Panel
    :variant="variant ?? 'none'"
    :padding="padding ?? 'none'"
    :tone="tone"
    :corner="corner ?? 'none'"
    :transparency="transparency"
    :class="containerClass"
    v-bind="restAttrs"
  >
    <ScrollArea
      ref="scrollAreaRef"
      :variant="scrollbarVariant"
      :mask="mask"
      :horizontal="false"
      :style="frameStyle"
      :aria-busy="infiniteScroll ? loadMoreBusy : undefined"
    >
      <div
        role="list"
        :class="gapClass"
        @dragover="onStackDragOver"
        @drop="onStackDrop"
      >
        <template v-for="entry in renderViews" :key="entry.key">
          <div
            v-if="entry.kind === 'ghost'"
            ref="ghostRef"
            aria-hidden="true"
            data-pl-ghost="true"
            :class="ghostClass"
            :style="{ height: ghostHeight }"
          />
          <div
            v-else
            :ref="(el) => setRowRef(entry.view.id, el, entry.view.isHidden)"
            role="listitem"
            :data-pl-row="entry.view.id"
            :hidden="entry.view.isHidden ? true : undefined"
            :class="entry.view.rowClass"
          >
            <Panel
              :variant="entry.view.itemVariant"
              :tone="entry.view.itemTone"
              :padding="entry.view.itemPadding"
              :corner="entry.view.itemCorner"
              :transparency="entry.view.itemTransparency"
              :accent-bar="entry.view.itemAccentBar"
              :raised-surface="entry.view.itemRaisedSurface"
              :draggable="entry.view.gripEnabled"
              class="min-w-0"
              :body-class-name="entry.view.item.className"
              @dragstart="onItemDragStart($event, entry.view.id)"
              @dragend="onGripDragEnd"
              @pointerdown="onItemPointerDown($event)"
            >
              <div class="flex items-center gap-2">
                <span
                  v-if="entry.view.gripEnabled"
                  data-pl-grip="true"
                  role="button"
                  :tabindex="0"
                  draggable="false"
                  :aria-label="entry.view.gripAriaLabel"
                  aria-roledescription="sortable"
                  :aria-pressed="entry.view.isDragging || undefined"
                  :class="gripClass"
                  @pointerdown="onGripPointerDown(entry.view.id)"
                  @dragend="onGripDragEnd"
                  @keydown="onGripKeyDown($event, entry.view.id)"
                >⠿</span>
                <div class="min-w-0 flex-1">
                  <VNodeRenderer :nodes="entry.view.item.body" />
                </div>
              </div>
            </Panel>
          </div>
        </template>
      </div>
      <!-- Siblings of the stack, never children of it: a `role="list"` may own
           only `listitem`s, so a spinner inside it would be announced as a
           row. The copy is Table's — the four `kit.table.*` strings already
           exist in all five locales, and a component with no built-in empty
           state is not the place to mint duplicates of them. Static text, not
           a live region: the `aria-live` box below carries the reorder
           narration, and a second one shouting "Loading more…" every page
           would drown it. `aria-busy` is the machine-readable signal. -->
      <template v-if="infiniteScroll">
        <!-- Rendered only while more may arrive — or a retry is owed — so the
             observer has something to watch, and never while a drag is live:
             unmounted, it takes the observer with it. -->
        <div
          v-if="!drag && (infiniteScroll.hasMore || loadMoreError)"
          ref="sentinelRef"
          aria-hidden="true"
          data-pl-sentinel="true"
        />
        <div
          v-if="loadMoreError"
          class="flex flex-col items-center justify-center gap-3 p-6 text-center"
        >
          <span class="text-sm text-rose-600 dark:text-rose-400">{{ t("kit.table.loadMoreError") }}</span>
          <Button
            size="sm"
            variant="outline"
            :color="tailTone"
            leading-icon="Refresh"
            @click="retryMore"
          >
            {{ t("kit.table.retryLoadMore") }}
          </Button>
        </div>
        <div v-else-if="infiniteScroll.hasMore" class="flex items-center justify-center p-8">
          <div class="flex flex-col items-center justify-center gap-3">
            <Spinner
              :color="tailTone"
              size="lg"
              variant="segments"
              thickness="thick"
            />
            <span class="text-sm text-neutral-500 dark:text-neutral-400">{{ t("kit.table.loadingMore") }}</span>
          </div>
        </div>
        <div
          v-else-if="items.length > 0 && showsEndMarker && tailOverflow"
          ref="tailRef"
          class="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400"
        >{{ t("kit.table.endOfResults") }}</div>
      </template>
    </ScrollArea>
    <div aria-live="polite" class="sr-only">{{ announcement }}</div>
  </Panel>
</template>
