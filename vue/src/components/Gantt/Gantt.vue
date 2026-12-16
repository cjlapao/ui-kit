<script lang="ts">
import type { SurfaceTone } from "../../theme/Theme";
import type {
  GanttBarGeometry,
  GanttColumn,
  GanttContinuationStyle,
  GanttDate,
  GanttLabels,
  GanttLane,
  GanttLink,
  GanttRow,
  GanttSnap,
  GanttTask,
  GanttZoomTier,
  GanttRungId,
  TrueColor,
} from "../../../../common/gantt";
import type { VNodeChild } from "vue";
import type { PanelCorner, PanelLoaderType, PanelPadding, PanelVariant } from "../Panel.vue";
export type { GanttTask, GanttLink, GanttLane, GanttColumn, GanttSnap, GanttLabels, GanttZoomTier, TrueColor };
/** The Panel surface variant driving the Gantt chrome (re-exported name). */
export type GanttVariant = PanelVariant;
/** The shared container radius scale (re-exported Panel `corner` scale). */
export type GanttCorner = PanelCorner;
/** The shared container padding scale (re-exported Panel `padding` scale). */
export type GanttPadding = PanelPadding;
/** Loading treatment: `"skeleton"` (default) or any Panel `Loader` variant. */
export type GanttLoaderType = "skeleton" | PanelLoaderType;
export { mergeGanttLabels } from "./labels";

export interface GanttProps {
  /** The task list (controlled). Parents/children via `task.parent`. */
  tasks: GanttTask[];
  /** Dependencies (controlled). Omit for a bar-only chart. */
  links?: GanttLink[];
  /** Swimlanes / group bands. Tasks are assigned via `task.lane`. */
  lanes?: GanttLane[];
  /** Left-panel columns. Defaults to name / owner / progress. */
  columns?: GanttColumn[];
  /**
   * Chart header content. The header strip (above the column header) is
   * always rendered — it carries the zoom selector at the right edge (after
   * `actions`) — and these parts render when provided.
   */
  icon?: VNodeChild;
  /** Small uppercase eyebrow rendered above the `title`. */
  subtitle?: string;
  /** Large title line. */
  title?: string;
  /** Right-aligned actions region (e.g. a status pill). */
  actions?: VNodeChild;
  /**
   * Ad-hoc controls (any Vue/HTML) placed beside the zoom selector — by
   * default between the `actions` pill and the span selector.
   */
  headerActions?: VNodeChild;
  /**
   * Where `headerActions` live. `"end"` (default) pins them to the right
   * zone, immediately before the zoom selector; `"start"` rides the left
   * zone — after the title block, flush left when there is no icon/title.
   * @default "end"
   */
  headerActionsAlign?: "start" | "end";
  /**
   * Enable pointer editing (move / resize / reorder / link). Defaults to
   * `true` when a change listener is provided, or when set explicitly.
   */
  editable?: boolean;
  /** Explicit per-lane top-level order (controlled). */
  rowOrder?: string[];
  /** Controlled selection. When omitted the selection is internal. */
  selectedId?: string | null;
  /**
   * px per day. Controlled while provided (`zoom-change` only observes).
   * Zoom is a discrete ladder (`GANTT_ZOOM_LADDER`): any value is quantized
   * to the nearest rung, and `zoom-change` only ever emits rung values.
   */
  zoom?: number;
  /** Initial px per day when uncontrolled. Defaults to 192 (the week span's
   *  12-hour rung). Takes precedence over `initialSpan` when both are given. */
  initialZoom?: number;
  /**
   * How bars clipped by the view horizon mark their cut edge (and, with it,
   * the stubs on links that leave the window). `"chevron"` (default) squares
   * the end + `»`/`«`, `"fade"` dissolves toward the edge, `"hatch"` paints
   * a diagonal-stripe band.
   * @default "chevron"
   */
  continuationStyle?: GanttContinuationStyle;
  /**
   * Initial zoom span when uncontrolled — opens on that preset's ladder rung
   * (`"10min"` … `"quarter"`, resolved via `zoomForSpan` from
   * `GANTT_ZOOM_PRESETS`: 10 min → 10-minute cells, hour → 1 hour, day →
   * 6 hours, week → 12 hours, month → 1 day, quarter → 1 week). Ignored when
   * `zoom` is controlled; numeric `initialZoom` wins when both are given.
   */
  initialSpan?: GanttZoomTier;
  /** Floor of the steppable zoom, px per day. Defaults to 16 (the 1-week
   *  rung — the ladder's end). Rungs outside `[minZoom, maxZoom]` cannot be
   *  reached by ±, pinch or the pills. */
  minZoom?: number;
  /** Ceiling of the steppable zoom, px per day. Defaults to 5760 (the
   *  1-minute rung). */
  maxZoom?: number;
  /** Snap for drag edits. Defaults to `"day"`. */
  snap?: GanttSnap;
  /** Draw the today marker line. Defaults to `true`. */
  showToday?: boolean;
  /** Override the today date (demo/tests). */
  today?: GanttDate;
  /**
   * Scroll the body to bring "now" into view on open and whenever the zoom
   * rung changes (preset jumps, ±, pinch). "Now"
   * centers in the **visible** timeline region (right of the fixed columns),
   * and the open scroll waits for layout if the scroller mounts unmeasured
   * (hidden tab, animating container). Fine zoom or pinch within a tier never
   * re-centers, so manual panning is left alone. Independent of `showToday`.
   * @default true
   */
  autoScrollToToday?: boolean;
  /** Row height in px. Defaults to 44. */
  rowHeight?: number;
  /** Total component height (px or CSS length). Defaults to 520. */
  height?: number | string;
  /** Accent colour for chrome (today marker, selection, default bars). */
  color?: TrueColor;
  /**
   * Panel surface variant for the whole Gantt chrome — container fill,
   * border, header and toolbar. Propagated to the controls and the hairline
   * dividers through the shared surface tokens.
   * @default "elevated"
   */
  variant?: GanttVariant;
  /** Container tint, separate from task accent colors. @default "none" */
  tone?: SurfaceTone;
  /**
   * Corner radius of the panel surface — the shared container scale
   * (same `corner` vocabulary as Panel).
   * @default "rounded-sm"
   */
  corner?: GanttCorner;
  /**
   * Inset around the whole chart, inside the panel surface (Panel's
   * `padding` pass-through). The header seam and sticky columns keep
   * working — the chart is simply framed by the surface.
   * @default "none"
   */
  padding?: GanttPadding;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /**
   * Backdrop vibrancy for the liquid-glass variant (Panel pass-through).
   */
  vibrancy?: "low" | "medium" | "high" | number;
  /**
   * Glass fill opacity for the liquid-glass variant (Panel pass-through).
   * @default "frosted"
   */
  glassOpacity?: "frosted" | "light" | "clear" | number;
  /** Show a loading state in the body (skeleton rows by default). */
  loading?: boolean;
  /**
   * The loading treatment `loading` shows — `"skeleton"` replaces the row
   * area with the chart-shaped pulse; any other loader variant floats that
   * loader over the body instead, keeping any current rows visible.
   * @default "skeleton"
   */
  loaderType?: GanttLoaderType;
  /** Copy overrides. */
  labels?: Partial<GanttLabels>;
  /** Custom bar content; receives the task and its live geometry. */
  renderBar?: (task: GanttTask, geo: GanttBarGeometry) => VNodeChild;
  /** Custom cell content for user columns. */
  renderCell?: (value: unknown, task: GanttTask, column: GanttColumn) => VNodeChild | null;
  /**
   * Enables drag-to-resize of the fixed columns (like `Table.resizableColumns`).
   * Each column can opt out via `column.resizable = false`; the built-in
   * progress column does.
   */
  resizableColumns?: boolean;
  /**
   * Initial column width map (`columnKey → pixels`). Serialise with
   * `JSON.stringify` to save; parse and pass back to restore.
   */
  columnWidths?: Record<string, number>;
  /**
   * Locale for the scale/date labels. Defaults to the active kit i18n
   * locale (built-in English when no provider is mounted).
   */
  locale?: string;
}

export interface GanttEmits {
  (e: "tasks-change", tasks: GanttTask[]): void;
  (e: "links-change", links: GanttLink[]): void;
  (e: "reorder", order: string[]): void;
  (e: "select", id: string | null): void;
  (e: "zoom-change", zoom: number): void;
  /** Emitted with the full column width map after a column resize. */
  (e: "column-width-change", widths: Record<string, number>): void;
}
</script>

<script setup lang="ts">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from "vue";
import classNames from "classnames";
import { useKitLocale, useKitT } from "../../i18n";
import {
  GANTT_MAX_ZOOM,
  GANTT_MIN_ZOOM,
  GANTT_ZOOM_PRESETS,
  DEFAULT_ROW_HEIGHT,
  applyDragDates,
  buildRows,
  buildTimeScale,
  clampViewRange,
  commitDragEdit,
  computeLinkFanOffsets,
  computeLinkPaths,
  computeViewRange,
  dateToX,
  effectiveViewHorizon,
  GANTT_RUNG_HORIZONS,
  getGanttSelectionTokens,
  getGanttTodayTokens,
  laneRollupProgress,
  LINK_RIGHT_GUTTER,
  rungForZoom,
  stepRung,
  rangeWidth,
  taskRollupProgress,
  todayScrollLeft,
  xToDate,
  zoomForSpan,
  toMs,
  MS_PER_DAY,
  MS_PER_HOUR,
  applyRowReorder,
  reorderPreviewTop,
  reorderDragSubtree,
} from "../../../../common/gantt";
import Panel from "../Panel.vue";
import Loader from "../Loader.vue";
import VNodeRenderer from "../internal/VNodeRenderer";
import { getSurfaceTextTokens, getSurfaceVariantClasses } from "../../theme/Theme";
import GanttScale from "./GanttScale.vue";
import GanttLinkLayer from "./GanttLinkLayer.vue";
import GanttBodyRow from "./GanttBodyRow.vue";
import GanttToolbar from "./GanttToolbar.vue";
import { useGanttDrag } from "./useGanttDrag";

defineOptions({ name: "Gantt", inheritAttrs: false });
const props = withDefaults(defineProps<GanttProps>(), {
  links: () => [],
  continuationStyle: "chevron",
  minZoom: GANTT_MIN_ZOOM,
  maxZoom: GANTT_MAX_ZOOM,
  snap: "day",
  showToday: true,
  autoScrollToToday: true,
  headerActionsAlign: "end",
  rowHeight: DEFAULT_ROW_HEIGHT,
  height: 520,
  color: "blue",
  variant: "elevated",
  tone: "none",
  corner: "rounded-sm",
  padding: "none",
  raisedSurface: false,
  loading: false,
  loaderType: "skeleton",
  resizableColumns: false,
});
const emit = defineEmits<GanttEmits>();
const t = useKitT();
const kitLocale = useKitLocale();
// Explicit prop wins; otherwise follow the app's active i18n locale.
const dateLocale = computed(() => props.locale ?? kitLocale.value);

const HEADER_HEIGHT = 52;
/** Grip/caret column width (w-9 = 36px) — part of the left block, so
 *  `leftWidth` includes it: the left block, grid lines and scale window all
 *  start at `leftWidth`, and the columns never overflow into the timeline. */
const GRIP_WIDTH = 36;

// Vue (unlike React) never appends `px` to numeric style values — the raw
// number lands in the style attribute and the browser ignores it. Every
// pixel geometry bound through `:style` must carry its unit explicitly.
const px = (n: number): string => `${n}px`;
const DEFAULT_COLUMNS: GanttColumn[] = [
  { key: "name", title: "Task", width: "220px", kind: "text" },
  { key: "owner", title: "Owner", width: "120px", kind: "owner" },
  // The progress cell (bar + percent readout) has a fixed layout.
  { key: "progress", title: "Progress", width: "110px", kind: "progress", resizable: false },
];
/** Smallest a resized column may be shrunk to. */
const MIN_COL_WIDTH = 80;

const resolvedColumns = computed<GanttColumn[]>(() =>
  // The built-in columns' titles follow the resolved labels, so the
  // default header translates with the kit locale.
  props.columns ??
  DEFAULT_COLUMNS.map((c) => ({
    ...c,
    title:
      c.key === "name"
        ? allLabels.value.task
        : c.key === "owner"
          ? t("kit.gantt.colOwner")
          : t("kit.gantt.colProgress"),
  })),
);
// Copy resolution: `labels` prop > kit.gantt catalog (translated) >
// nothing (the catalog always resolves through the engine's en fallback).
const allLabels = computed<GanttLabels>(() => ({
  loading: t("kit.gantt.loading"),
  empty: t("kit.gantt.empty"),
  today: t("kit.gantt.today"),
  select: t("kit.gantt.select"),
  move: t("kit.gantt.move"),
  resize: t("kit.gantt.resize"),
  link: t("kit.gantt.link"),
  progress: t("kit.gantt.progress"),
  duration: t("kit.gantt.duration"),
  task: t("kit.gantt.task"),
  ...props.labels,
}));
const accentColor = computed<TrueColor>(() => props.color);

// Surface chrome derived from the variant — one source for the container,
// header and hairline dividers, so the whole chart follows the Panel's
// surface language (solid vs translucent ink included).
const surfaceText = computed(() => getSurfaceTextTokens(props.variant));

// Chart header (icon / subtitle / title / actions) — the strip is always
// rendered and always carries the zoom selector (right edge, after the
// actions). `false` counts as absent for the VNode props: Vue boolean-casts
// VNode-typed props to `false` when they are not passed (VNodeChild's union
// includes boolean).
const hasNode = (v: unknown) => v != null && v !== false;
const hasIcon = computed(() => hasNode(props.icon));
const hasActions = computed(() => hasNode(props.actions));
const hasHeaderActions = computed(() => hasNode(props.headerActions));
// Icon tile chrome follows the panel variant (sits flush beside the container).
const chartHeaderTile = computed(() => getSurfaceVariantClasses(props.variant, props.tone));

// Whether the consumer wired change listeners (drives the `editable` default).
const instance = getCurrentInstance();
const vnodeProps = (instance?.vnode.props ?? {}) as Record<string, unknown>;
const hasChangeListeners =
  "onTasksChange" in vnodeProps || "onLinksChange" in vnodeProps || "onReorder" in vnodeProps;
const hasZoomListener = "onZoomChange" in vnodeProps;
const interactive = computed<boolean>(() => props.editable ?? hasChangeListeners);

// ── Zoom (controlled or internal) ─────────────────────────────────────────
const internalZoom = ref(
  props.initialZoom ?? (props.initialSpan ? zoomForSpan(props.initialSpan) : zoomForSpan("week")),
);
// Zoom is a discrete ladder: whatever px/day arrives (prop or state), the
// chart renders on the nearest rung of `GANTT_ZOOM_LADDER` — the header
// levels, the body grid and the drag snap all follow that one cell size.
const rung = computed(() =>
  rungForZoom(
    Math.min(props.maxZoom, Math.max(props.minZoom, props.zoom !== undefined ? props.zoom : internalZoom.value)),
  ),
);
const zoom = computed<number>(() => rung.value.pxPerDay);
const setZoom = (z: number) => {
  // Zoom freezes while loading: the toolbar is disabled, but the keyboard
  // +/− and ctrl+wheel paths must be blocked at the setter too, so the
  // chart can't be rescaled underneath the loading state.
  if (props.loading) return;
  // Quantise to the nearest rung before it lands anywhere — controlled
  // hosts only ever see rung values back through `zoom-change`.
  const rungValue = rungForZoom(Math.min(props.maxZoom, Math.max(props.minZoom, z))).pxPerDay;
  // A listener only observes; control lives in the `zoom` prop (same
  // convention as selection below), so a listening host still gets the
  // ladder stepper for free.
  if (hasZoomListener) emit("zoom-change", rungValue);
  if (props.zoom === undefined) internalZoom.value = rungValue;
};

// ── Selection (controlled or internal) ────────────────────────────────────
const internalSelection = ref<string | null>(null);
const selectedId = computed<string | null>(() =>
  props.selectedId !== undefined ? props.selectedId : internalSelection.value,
);
const setSelected = (id: string | null) => {
  emit("select", id);
  if (props.selectedId === undefined) internalSelection.value = id;
};

// ── Row order (controlled or internal) ────────────────────────────────────
const internalOrder = ref<string[] | undefined>(undefined);
const rowOrder = computed<string[] | undefined>(() => props.rowOrder ?? internalOrder.value);
const handleReorder = (order: string[]) => {
  emit("reorder", order);
  if (props.rowOrder === undefined) internalOrder.value = order;
};

// ── Collapse state (internal; seeds from `task.open === false`) ───────────
const collapsed = ref<Set<string>>(
  new Set(props.tasks.filter((t) => t.open === false).map((t) => t.id)),
);
const closedLanes = ref<Set<string>>(
  new Set((props.lanes ?? []).filter((l) => l.open === false).map((l) => l.id)),
);
// Reseed when the data array identity changes (a new dataset).
watch(
  () => props.tasks,
  (t) => {
    collapsed.value = new Set(t.filter((x) => x.open === false).map((x) => x.id));
  },
);
watch(
  () => props.lanes,
  (l) => {
    closedLanes.value = new Set((l ?? []).filter((x) => x.open === false).map((x) => x.id));
  },
);

const toggleCollapse = (taskId: string, isOpen: boolean) => {
  const next = new Set(collapsed.value);
  if (isOpen) next.add(taskId);
  else next.delete(taskId);
  collapsed.value = next;
};
const toggleLane = (laneId: string, isOpen: boolean) => {
  const next = new Set(closedLanes.value);
  if (isOpen) next.add(laneId);
  else next.delete(laneId);
  closedLanes.value = next;
};

const effectiveTasks = computed<GanttTask[]>(() => {
  if (collapsed.value.size === 0) return props.tasks;
  return props.tasks.map((t) => (collapsed.value.has(t.id) ? { ...t, open: false } : t));
});
const effectiveLanes = computed<GanttLane[] | undefined>(() => {
  if (closedLanes.value.size === 0) return props.lanes;
  return (props.lanes ?? []).map((l) => (closedLanes.value.has(l.id) ? { ...l, open: false } : l));
});

// ── Derived model ──────────────────────────────────────────────────────────
// While a reorder drag is live, rows render in the previewed order (the
// dragged row moved into its slot); the committed order only changes on
// drop. `liveReorder` is declared after the drag hook below — the getter
// only runs after setup, so the reference is safe.
const model = computed(() => {
  const r = liveReorder.value;
  return buildRows(
    r ? r.tasks : effectiveTasks.value,
    effectiveLanes.value,
    r ? r.order : rowOrder.value,
    props.rowHeight,
  );
});

// The padded data window over every task. Fine rungs clamp this to a
// renderable horizon (`GANTT_RUNG_HORIZONS`) — the visible window, not
// this, is what the grid, scale and bars lay out against.
const fullRange = computed(() => {
  const starts = props.tasks.map((t) => toMs(t.start));
  const ends = props.tasks.map((t) => toMs(t.end));
  return computeViewRange(starts, ends);
});

// ── The visible window (horizon-clamped) ───────────────────────────────────
// A minute per cell across a quarter is 130k grid columns — neither the
// DOM nor the eye can hold that. On horizon-bound rungs the window is
// `anchor ± horizon(rung)`: anchored on the date centred on screen when
// the user last zoomed (before any zoom: today, or the data's middle when
// today lies outside the data), widened to fill the viewport so the grid
// never leaves a dead strip beside it. `anchorRef` is written on zoom
// actions only — never by scrolling — so panning within a rung can't feed
// the window and jitter it. The `1w` rung renders the full data window.
const baseAnchor = computed(() => {
  const t0 = toMs(props.today ?? new Date());
  return t0 >= fullRange.value.start && t0 <= fullRange.value.end
    ? t0
    : (fullRange.value.start + fullRange.value.end) / 2;
});
const anchorRef = ref<number | null>(null);
// Fresh data (a different project, a reload) invalidates any captured zoom
// anchor — keyed on the padded range, so ordinary edits that don't move the
// data's span keep the user's window.
watch(
  () => [fullRange.value.start, fullRange.value.end] as const,
  () => {
    anchorRef.value = null;
  },
);
// The viewport width drives the horizon's fill; measured below. jsdom
// never reports a size — there the pure horizon stands, keeping tests
// deterministic.
const viewportPx = ref(0);
const range = computed(() => {
  const horizon = GANTT_RUNG_HORIZONS[rung.value.id];
  if (horizon == null) return fullRange.value;
  const visiblePx = Math.max(0, viewportPx.value - leftWidth.value);
  return clampViewRange(
    effectiveViewHorizon(horizon, zoom.value, visiblePx),
    anchorRef.value ?? baseAnchor.value,
  );
});
const timelineWidth = computed(() => rangeWidth(range.value.start, range.value.end, zoom.value));
const scaleLevels = computed(() =>
  buildTimeScale(range.value.start, range.value.end, zoom.value, dateLocale.value),
);
const leftWidth = computed(() =>
  GRIP_WIDTH +
    resolvedColumns.value.reduce((sum, c) => sum + effectiveColWidth(c), 0),
);

// ── Column widths (drag-to-resize) ─────────────────────────────────────────
// Stored per column key; a missing entry falls back to the column's own
// `width` (160px default), so partially-populated maps mix cleanly.
const colWidths = ref<Record<string, number>>({ ...(props.columnWidths ?? {}) });
// Sync when the columnWidths prop changes (e.g. after loading saved config).
watch(
  () => props.columnWidths,
  (source) => {
    if (!source) return;
    Object.assign(colWidths.value, source);
  },
);

const effectiveColWidth = (col: GanttColumn): number => {
  const stored = colWidths.value[col.key];
  if (stored != null && stored > 0) return stored;
  const m = /^(\d+(?:\.\d+)?)px$/.exec(col.width ?? "");
  return m ? Number(m[1]) : 160;
};

// Columns with their effective (post-resize) width resolved — every width
// consumer (header cells, body cells, left block, clone) uses this, so a
// resize moves the whole fixed block, grid lines and timeline origin.
const sizedColumns = computed<GanttColumn[]>(() =>
  resolvedColumns.value.map((c) => ({ ...c, width: `${effectiveColWidth(c)}px` })),
);

// Transient resize state: one drag at a time.
const resizingRef = ref<{ key: string; startX: number; startWidth: number } | null>(null);
const resizingKey = ref<string | null>(null);

const startColumnResize = (e: PointerEvent, key: string) => {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const startWidth = effectiveColWidth(
    resolvedColumns.value.find((c) => c.key === key) ?? { key, title: "" },
  );
  const startX = e.clientX;
  resizingRef.value = { key, startX, startWidth };
  resizingKey.value = key;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  const onMove = (ev: PointerEvent) => {
    const r = resizingRef.value;
    if (!r) return;
    const next = Math.max(MIN_COL_WIDTH, Math.round(r.startWidth + (ev.clientX - r.startX)));
    if (colWidths.value[r.key] !== next) {
      colWidths.value = { ...colWidths.value, [r.key]: next };
    }
  };
  const onUp = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    resizingRef.value = null;
    resizingKey.value = null;
    // The full effective map (every column), like Table's width callback.
    emit(
      "column-width-change",
      Object.fromEntries(sizedColumns.value.map((c) => [c.key, effectiveColWidth(c)])),
    );
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
};

// Clean up any lingering body styles if the component unmounts mid-resize.
onBeforeUnmount(() => {
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
});

// Bar geometry for every visible task row (link layer + drag math).
const bars = computed(() => {
  const map = new Map<string, GanttBarGeometry>();
  for (const row of model.value.rows) {
    if (!row.task) continue;
    const t = row.task;
    const s = toMs(t.start);
    const e = toMs(t.end);
    const milestone = t.type === "milestone";
    const left = dateToX(s, range.value.start, zoom.value);
    const width = milestone ? 0 : Math.max(6, dateToX(e, range.value.start, zoom.value) - left);
    map.set(t.id, { taskId: t.id, left, width, top: row.top, height: row.height, milestone });
  }
  return map;
});
const bodyHeight = computed(() => {
  const rows = model.value.rows;
  return rows.length > 0 ? rows[rows.length - 1].top + rows[rows.length - 1].height : 0;
});

// ── Scrolling / zoom anchoring ─────────────────────────────────────────────
const scrollRef = ref<HTMLElement | null>(null);
const overlayRef = ref<HTMLElement | null>(null);
// The Panel component instance — its `$el` is the chart's root section.
const rootRef = ref<{ $el: HTMLElement } | null>(null);
// The detached header's scale content — it must track the body scroller's
// horizontal position so the header stays aligned with the grid. We use a
// transform instead of copying `scrollLeft`: the body's scroll range can be
// wider than the header window (the link layer's right-outside detours push
// the body's scrollWidth past the timeline), so a clamped scrollLeft would
// desync, while a translate tracks the body 1:1 at every position.
const headerScaleRef = ref<HTMLElement | null>(null);

const syncHeaderScale = () => {
  const s = scrollRef.value;
  const h = headerScaleRef.value;
  if (s && h) h.style.transform = `translateX(${-s.scrollLeft}px)`;
};
// Re-align the header scale when the timeline geometry changes (zoom, range,
// columns) — the body scroller keeps its own scrollLeft.
watch([timelineWidth, zoom, range, leftWidth], syncHeaderScale);

// Pin the clamped window's centre to the date the user is looking at. Zoom
// actions call this before changing the rung; scrolling never does, so
// panning keeps the window where it is.
const captureAnchor = () => {
  const el = scrollRef.value;
  if (!el || el.clientWidth === 0) return; // unmeasured — keep the default
  const cx = (leftWidth.value + el.clientWidth) / 2;
  const tl = el.scrollLeft + cx - leftWidth.value;
  anchorRef.value = xToDate(tl, range.value.start, zoom.value);
};

// A zoom that lands on a NEW rung is a jump to "now" — the rung-jump watcher
// re-centres the body there — so the horizon-clamped window must re-anchor
// to "now" as well. Anchoring it on the viewed centre instead would strand
// the target outside the window (today line not rendered, the scroll clamped
// at the edge of empty grid). Zoom within a rung keeps the viewed-centre
// anchor: the window must not move under the fingers.
const anchorForZoomTo = (next: number) => {
  if (rungForZoom(next).id === rung.value.id) captureAnchor();
  else anchorRef.value = null;
};

// One rung per zoom action (`in` = finer cells). Zoom keeps the date under
// the pointer stationary: within a rung the window is zoom-invariant, so
// coordinates scale by `k` — plus the shift of a re-anchored horizon window.
const stepZoom = (dir: "in" | "out", pointerClientX?: number) => {
  const el = scrollRef.value;
  const from = zoom.value;
  const next = stepRung(from, dir, props.minZoom, props.maxZoom);
  const k = next / from;
  if (k === 1) return; // already at the bound — leave the scroll alone
  // Anchor for where this jump lands (viewed centre within a rung, "now"
  // across rungs), then predict the window the next rung renders: a
  // re-anchored window shifts the timeline origin, and the scroll
  // compensation must know it.
  anchorForZoomTo(next);
  const horizon = GANTT_RUNG_HORIZONS[rungForZoom(next).id];
  const visiblePx = el ? Math.max(0, el.clientWidth - leftWidth.value) : 0;
  const nextStart =
    horizon == null
      ? fullRange.value.start
      : clampViewRange(
          effectiveViewHorizon(horizon, next, visiblePx),
          anchorRef.value ?? baseAnchor.value,
        ).start;
  const shiftPx = ((range.value.start - nextStart) / MS_PER_DAY) * next;
  if (el && pointerClientX != null) {
    const rect = el.getBoundingClientRect();
    const screenX = pointerClientX - rect.left;
    const contentX = screenX + el.scrollLeft;
    const tl = contentX - leftWidth.value;
    el.scrollLeft = Math.max(0, tl * k + shiftPx + leftWidth.value - screenX);
  } else if (el) {
    // Anchor the centre of the visible timeline region.
    const cx = (leftWidth.value + el.clientWidth) / 2;
    const tl = el.scrollLeft + cx - leftWidth.value;
    el.scrollLeft = Math.max(0, tl * k + shiftPx + leftWidth.value - cx);
  }
  setZoom(next);
};

// A preset jump re-anchors the window too — on "now" when it crosses rungs
// (the body follows to today), on the viewed centre within a rung.
const zoomToPreset = (value: number) => {
  anchorForZoomTo(value);
  setZoom(value);
};

// Trackpad pinch fires wheel events continuously; one rung per ~120 units of
// accumulated delta (reset on direction change) walks the ladder at a human
// pace instead of rocketing to the end of it.
let wheelAcc = 0;
let wheelSign = 0;
const onWheel = (e: WheelEvent) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  e.preventDefault();
  const sign = e.deltaY < 0 ? 1 : -1;
  if (sign !== wheelSign) {
    wheelSign = sign;
    wheelAcc = 0;
  }
  wheelAcc += Math.abs(e.deltaY);
  if (wheelAcc >= 120) {
    wheelAcc = 0;
    stepZoom(sign === 1 ? "in" : "out", e.clientX);
  }
};
// The scroller unmounts under the skeleton/empty block, so this binds
// against whatever element is current — re-run whenever those branches flip.
let wheelEl: HTMLElement | null = null;
const bindWheelZoom = () => {
  const el = scrollRef.value;
  if (el === wheelEl) return;
  if (wheelEl) wheelEl.removeEventListener("wheel", onWheel);
  wheelEl = el;
  if (el) el.addEventListener("wheel", onWheel, { passive: false });
};
onMounted(bindWheelZoom);
watch(() => [props.loading, props.tasks.length === 0] as const, bindWheelZoom, {
  flush: "post",
});
onBeforeUnmount(() => {
  wheelEl?.removeEventListener("wheel", onWheel);
  wheelEl = null;
});

// The horizon grows to fill the viewport — measure the scroller box (it
// unmounts under the skeleton/empty block, so re-measure when those flip).
let viewportRo: ResizeObserver | null = null;
const bindViewport = () => {
  viewportRo?.disconnect();
  viewportRo = null;
  const el = scrollRef.value;
  if (!el) return;
  if (el.clientWidth !== viewportPx.value) viewportPx.value = el.clientWidth;
  if (typeof ResizeObserver !== "function") return;
  viewportRo = new ResizeObserver(() => {
    if (el.clientWidth !== viewportPx.value) viewportPx.value = el.clientWidth;
  });
  viewportRo.observe(el);
};
onMounted(bindViewport);
watch(() => [props.loading, props.tasks.length === 0] as const, bindViewport, {
  flush: "post",
});
onBeforeUnmount(() => {
  viewportRo?.disconnect();
  viewportRo = null;
});

// ── Drag machinery ─────────────────────────────────────────────────────────
const emitTasksChange = (tasks: GanttTask[]) => emit("tasks-change", tasks);
const emitLinksChange = (links: GanttLink[]) => emit("links-change", links);

const dragApi = useGanttDrag({
  scrollRef,
  overlayRef,
  rows: computed(() => model.value.rows),
  tasksById: computed(() => model.value.tasksById),
  zoom,
  snap: computed(() => props.snap),
  rangeStart: computed(() => range.value.start),
  rowHeight: computed(() => props.rowHeight),
  leftWidth,
  interactive,
  tasks: computed(() => props.tasks),
  links: computed(() => props.links),
  rowOrder,
  accentColor,
  onTasksChange: emitTasksChange,
  onLinksChange: emitLinksChange,
  onReorder: handleReorder,
  setSelected,
});

// Live reorder preview: while a grip drag has *decided* a target (the
// pointer crossed a block's midpoint — `beforeId !== undefined`), rows
// render in the previewed order, so the slot closes up and reopens around
// the ghost. The dragged object (the row and its visible children) renders
// as the floating clone + a dashed ghost slot spanning its full height.
// The committed order only changes on drop.
const liveReorder = computed<ReturnType<typeof applyRowReorder> | null>(() => {
  const d = dragApi.drag.value;
  if (d?.kind !== "reorder" || d.beforeId === undefined) return null;
  return applyRowReorder(effectiveTasks.value, d.taskId, d.beforeId, rowOrder.value);
});

// Keyboard editing on the focused bar.
const onBarKeyDown = (e: KeyboardEvent, task: GanttTask) => {
  if (!interactive.value || task.locked || !hasChangeListeners) return;
  // The nudge step follows the visible grid: the finer of the snap unit and
  // the current rung's cell (mirrors `snapDate`'s rung refine) — arrow-key
  // edits land where the drag would have dropped the bar.
  const nominalStepMs =
    props.snap === "week" ? 7 * MS_PER_DAY : props.snap === "hour" ? MS_PER_HOUR : MS_PER_DAY;
  const stepMs = Math.min(nominalStepMs, rung.value.cellMs);
  let ns = toMs(task.start);
  let ne = toMs(task.end);
  let handled = true;
  const shift = e.shiftKey;
  switch (e.key) {
    case "ArrowLeft":
      if (shift) ns = Math.min(ns - stepMs, ne - 3_600_000);
      else {
        const dur = ne - ns;
        ns -= stepMs;
        ne = ns + dur;
      }
      break;
    case "ArrowRight":
      if (shift) ne = Math.max(ne + stepMs, ns + 3_600_000);
      else {
        const dur = ne - ns;
        ns += stepMs;
        ne = ns + dur;
      }
      break;
    case "ArrowUp":
    case "ArrowDown":
      handled = false;
      break;
    case "Enter":
    case " ":
      setSelected(task.id);
      break;
    default:
      handled = false;
  }
  if (!handled) return;
  e.preventDefault();
  const edited = commitDragEdit(task, ns, ne);
  if (edited !== task) {
    emitTasksChange(props.tasks.map((t) => (t.id === task.id ? edited : t)));
  }
};

// Remove the currently-selected link (shared by the Delete key and the
// floating delete control / double-click).
const deleteSelectedLink = () => {
  const sel = dragApi.linkSelected.value;
  if (!sel || !interactive.value || !hasChangeListeners) return;
  const key = (l: GanttLink) => l.id ?? `${l.source}~${l.target}~${l.type ?? "fs"}`;
  const selKey = key(sel);
  emitLinksChange(props.links.filter((l) => key(l) !== selKey));
  dragApi.setLinkSelected(null);
};

// Delete key removes the selected link; Escape deselects (the chart gains
// focus the moment a link is selected, so these fire right after a click).
// Otherwise the chart itself is keyboard-navigable from its focusable
// root: ArrowUp/ArrowDown walk the selection across visible rows (bars
// use Left/Right for date nudging), Home/End jump to the first/last row,
// and +/- zoom. Keys a focused bar already handled don't reach here.
const moveSelection = (where: 1 | -1 | "first" | "last") => {
  const rows = model.value.rows;
  if (!rows.length) return;
  const keyOf = (r: (typeof rows)[number]) => (r.task ? r.task.id : `lane:${r.lane?.id ?? ""}`);
  const idx = rows.findIndex((r) => keyOf(r) === selectedId.value);
  const next =
    where === "first"
      ? rows[0]
      : where === "last"
        ? rows[rows.length - 1]
        : idx === -1
          ? where === -1
            ? rows[rows.length - 1]
            : rows[0]
          : rows[Math.min(rows.length - 1, Math.max(0, idx + where))];
  if (!next) return;
  setSelected(keyOf(next));
  // Keep the moved-to row in view inside the scroller.
  (rootRef.value?.$el as HTMLElement | undefined)
    ?.querySelector(`[data-row-key="${next.key}"]`)
    ?.scrollIntoView?.({ block: "nearest" });
};

const onRootKeyDown = (e: KeyboardEvent) => {
  if (dragApi.linkSelected.value) {
    if (e.key === "Escape") {
      dragApi.setLinkSelected(null);
      return;
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      deleteSelectedLink();
    }
    return;
  }
  switch (e.key) {
    case "ArrowDown":
      e.preventDefault();
      moveSelection(1);
      break;
    case "ArrowUp":
      e.preventDefault();
      moveSelection(-1);
      break;
    case "Home":
      e.preventDefault();
      moveSelection("first");
      break;
    case "End":
      e.preventDefault();
      moveSelection("last");
      break;
    case "+":
    case "=":
      e.preventDefault();
      stepZoom("in");
      break;
    case "-":
    case "_":
      e.preventDefault();
      stepZoom("out");
      break;
    default:
      break;
  }
};

// Select a link and move focus to the chart so the Delete key works right
// after the click. The template ref resolves to the Panel component instance,
// so focus its root element.
const handleSelectLink = (link: GanttLink | null) => {
  dragApi.setLinkSelected(link);
  if (link) (rootRef.value?.$el as HTMLElement | undefined)?.focus();
};
// Pressing anywhere outside a connector (or its delete control) clears the
// link selection. Pointerdown — not click — is used because interactive bars
// call preventDefault on pointerdown, which suppresses the click event.
const handleRootPointerDown = (e: PointerEvent) => {
  if ((e.target as Element).closest?.("[data-gantt-keep-link-selection]")) return;
  if (dragApi.linkSelected.value) dragApi.setLinkSelected(null);
};
const handleDeleteLink = (link: GanttLink) => {
  void link; // the chip always targets the selected link
  deleteSelectedLink();
};

// Typed wrappers for the row/toolbar event handlers (keeps the template free of
// implicit-any inline arrows).
const hBarPointerDown = (t: GanttTask, ev: PointerEvent) => dragApi.onBarPointerDown(t, ev);
const hResizePointerDown = (t: GanttTask, edge: "start" | "end", ev: PointerEvent) =>
  dragApi.onResizePointerDown(t, edge, ev);
// The floating clone is a snapshot of the chart's visible box, captured
// when the grip is grabbed: it is pinned over the chart (left/width = the
// chart box) and its full-width rows are scrolled by the same scrollLeft
// the body had — so it always shows exactly what the live row showed, at
// the width the user can actually see. (Deriving the clone's x from the
// row's viewport rect instead — the old behaviour — walked the whole
// clone off-screen on a scrolled chart: the row's content origin sits at
// −scrollLeft, and capping the width then hid the pointer-side entirely.)
let dragCloneGeom: { left: number; width: number; scrollLeft: number } | null = null;
const hGripPointerDown = (k: string, t: GanttTask, ev: PointerEvent) => {
  const rootEl = rootRef.value?.$el as HTMLElement | undefined;
  const width = rootEl?.clientWidth || 0; // 0 = unmeasured (jsdom, hidden host)
  dragCloneGeom =
    rootEl && width
      ? {
          left: rootEl.getBoundingClientRect().left,
          width,
          scrollLeft: scrollRef.value?.scrollLeft ?? 0,
        }
      : null;
  dragApi.onGripPointerDown(k, t, ev);
};
// The clone's inert viewport: apply the captured window once, on mount.
const setCloneViewport = (el: unknown) => {
  const node = el as HTMLElement | null;
  if (node && dragCloneGeom && "scrollLeft" in node)
    node.scrollLeft = dragCloneGeom.scrollLeft;
};
// The clone's fixed-position box: track the pointer at the grab offset, but
// clamp its left edge inside the chart box, so a capped clone can never be
// dragged (or scrolled) off-screen — the dragged object must always stay
// visible while the reorder is live. Unmeasured hosts keep the full-width
// pointer-tracked behaviour.
const cloneStyle = () => {
  const d = drag.value;
  if (!d || d.clientX == null || d.clientY == null) return {};
  const contentWidth = leftWidth.value + timelineWidth.value + LINK_RIGHT_GUTTER;
  if (!dragCloneGeom) {
    return {
      left: d.clientX - (d.grabOffset?.x ?? 0) + 'px',
      top: d.clientY - (d.grabOffset?.y ?? 0) + 'px',
      width: contentWidth + 'px',
    };
  }
  const g = dragCloneGeom;
  const width = Math.min(contentWidth, g.width);
  const rawLeft = d.clientX - (d.grabOffset?.x ?? 0);
  return {
    left: Math.min(Math.max(rawLeft, g.left), g.left + g.width - width) + 'px',
    top: d.clientY - (d.grabOffset?.y ?? 0) + 'px',
    width: width + 'px',
  };
};
const hLinkHandlePointerDown = (t: GanttTask, side: 1 | -1, ev: PointerEvent, fromOffset?: number) =>
  dragApi.onLinkHandlePointerDown(t, side, ev, fromOffset);
const hProgressPointerDown = (t: GanttTask, ev: PointerEvent) => dragApi.onProgressPointerDown(t, ev);
const hCaretClick = (id: string, open: boolean) => toggleCollapse(id, open);
const hLaneCaretClick = (id: string, open: boolean) => toggleLane(id, open);
const hSelect = (id: string) => setSelected(id);
const hBarKeyDown = (ev: KeyboardEvent, t: GanttTask) => onBarKeyDown(ev, t);
const hZoomBy = (f: number) => stepZoom(f > 1 ? "in" : "out");

const todayX = computed(() => dateToX(toMs(props.today ?? new Date()), range.value.start, zoom.value));
const todayVisible = computed(() => (props.showToday ? todayX.value >= 0 && todayX.value <= timelineWidth.value : false));

// Auto-scroll to "now": on open (instant) and on rung jumps (smooth).
// "Now" centers in the *visible* timeline region — the fixed column block
// covers the scroller's left edge, so `leftWidth` is passed in to keep the
// line off dead-center-of-nothing. Stepping within the current rung never
// re-centers — the rung bookkeeping keeps manual panning untouched.
let scrollTier: GanttRungId | null = null;
let openScrollCancel: (() => void) | null = null;
const scrollToToday = (behavior: ScrollBehavior) => {
  const el = scrollRef.value;
  if (!el) return;
  const left = todayScrollLeft(todayX.value, el.clientWidth, el.scrollWidth, leftWidth.value);
  if (typeof el.scrollTo === "function") el.scrollTo({ left, behavior });
  else el.scrollLeft = left;
};
// Open: jump to "now" instantly, and stay pinned there while the page
// settles. Layout is fluid early on (CSS arriving in dev, fonts, lazy rows):
// the scroller box AND its content are observed, so every resize re-commits
// the centering against fresh geometry — scrollWidth growth leaves the box
// untouched and is invisible to a viewport-only observer. The user's first
// wheel/touch takes the wheel back; hosts without RO (none, or the inert test
// polyfill) keep the immediate commit as final.
// Nothing to center on while loading or without tasks; the open scroll
// (re)runs when `loading` flips off, so a chart that mounts loading still
// lands on today when the data arrives.
const openScrollBlocked = () => props.loading || isEmpty.value;
const runOpenScroll = () => {
  const el = scrollRef.value;
  if (!el) return;
  let active = true;
  let ro: ResizeObserver | null = null;
  const stop = () => {
    if (!active) return;
    active = false;
    ro?.disconnect();
    ro = null;
    el.removeEventListener("wheel", stop);
    el.removeEventListener("pointerdown", stop);
    el.removeEventListener("touchstart", stop);
    openScrollCancel = null;
  };
  openScrollCancel = stop;
  const scrollToNow = () => {
    if (active && !openScrollBlocked()) scrollToToday("auto");
  };
  scrollToNow();
  if (typeof ResizeObserver === "function") {
    ro = new ResizeObserver(scrollToNow);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
  }
  el.addEventListener("wheel", stop, { passive: true });
  el.addEventListener("pointerdown", stop, { passive: true });
  el.addEventListener("touchstart", stop, { passive: true });
};
onMounted(() => {
  if (props.autoScrollToToday && scrollTier === null) {
    scrollTier = rung.value.id;
    if (!openScrollBlocked()) runOpenScroll();
  }
});
onBeforeUnmount(() => openScrollCancel?.());
watch(
  () => [props.autoScrollToToday, zoom.value] as const,
  ([on]) => {
    if (!on) {
      openScrollCancel?.();
      scrollTier = null;
      return;
    }
    if (scrollTier === null) {
      scrollTier = rungForZoom(zoom.value).id;
      if (!openScrollBlocked()) runOpenScroll();
      return;
    }
    const tier = rungForZoom(zoom.value).id;
    if (scrollTier === tier) return;
    scrollTier = tier;
    // The scroller unmounts under the skeleton/empty block, and centering
    // is pointless while loading — the rung bookkeeping above is what
    // must not be skipped.
    if (props.loading || !scrollRef.value) return;
    openScrollCancel?.();
    scrollToToday("smooth");
  },
);
// Data arriving ends the loading state: that's the moment "today" becomes
// centerable, so the open scroll runs then. Post-flush so the scroller the
// v-else branch just brought back is in the DOM.
watch(
  () => props.loading,
  (on) => {
    if (on) openScrollCancel?.();
    else if (props.autoScrollToToday && !openScrollBlocked()) runOpenScroll();
  },
  { flush: "post" },
);
const todayTokens = computed(() => getGanttTodayTokens(accentColor.value));
const selectionTokens = computed(() => getGanttSelectionTokens(accentColor.value));
const isEmpty = computed(() => props.tasks.length === 0);

const drag = computed(() => dragApi.drag.value);
// Reorder insertion indicator: resolved against the *current* previewed
// rows, so the line sits on the edge of the slot the dragged row occupies
// and travels with it (zero render lag).
const reorderLineY = computed<number | null>(() => {
  const d = drag.value;
  if (d?.kind !== "reorder" || d.beforeId === undefined) return null;
  return reorderPreviewTop(model.value.rows, `task:${d.taskId}`, d.beforeId);
});
// The floating clone is the visible object being dragged: the row *and*
// its visible children (one row for a leaf, the whole expanded block for
// an open group). Driven by the live rows so the clone shows the exact
// subtree at its previewed spot.
const dragSubtree = computed<GanttRow[] | null>(() => {
  const d = drag.value;
  if (d?.kind !== "reorder") return null;
  return reorderDragSubtree(model.value.rows, `task:${d.taskId}`);
});
const dragSubtreeKeys = computed(() => new Set((dragSubtree.value ?? []).map((r) => r.key)));
const dragSubtreeHeight = computed(() => (dragSubtree.value ?? []).reduce((sum, r) => sum + r.height, 0));
const dragTask = computed(() => (drag.value?.taskId ? model.value.tasksById.get(drag.value.taskId) : undefined));
const liveDragDates = computed(() => {
  const d = drag.value;
  const t = dragTask.value;
  if (!d || !t) return null;
  if (d.kind !== "move" && d.kind !== "resize-start" && d.kind !== "resize-end") return null;
  return applyDragDates(
    { kind: d.kind, originStart: d.originStart, originEnd: d.originEnd },
    d.x - d.startX,
    zoom.value,
    props.snap,
  );
});

// While a progress drag is live, the dragged task's percent complete is
// replaced by the pointer's live value, so the progress fill, the % readout
// and the Progress column all follow the knob in real time (committed only
// on drop).
const liveDragProgress = computed(
  () =>
    drag.value?.kind === "progress" && drag.value.liveProgress != null
      ? drag.value.liveProgress
      : null,
);

// While a drag is live, the previewed edit of the dragged task (live dates
// for a move/resize, live progress for the knob) — the single input to the
// live re-rolls below.
const dragOverride = computed<GanttTask | null>(() => {
  const d = drag.value;
  const t = dragTask.value;
  if (!d || !t) return null;
  if (d.kind === "progress" && d.liveProgress != null) {
    return { ...t, progress: d.liveProgress };
  }
  if (
    (d.kind === "move" || d.kind === "resize-start" || d.kind === "resize-end") &&
    liveDragDates.value
  ) {
    return { ...t, start: liveDragDates.value.start, end: liveDragDates.value.end };
  }
  return null;
});

// The lane that owns the dragged task re-rolls its roll-up with the
// previewed edit, so the lane's Progress column follows the child in real
// time — a move/resize changes the duration weights, the progress knob
// changes the leaf value. Committed values are unchanged until the drop.
const liveLaneProgress = computed(() =>
  dragOverride.value && dragTask.value
    ? laneRollupProgress(effectiveTasks.value, dragTask.value.id, dragOverride.value)
    : null,
);

// The dragged task's ancestor groups are read-only roll-ups of their
// children, so each re-rolls live as the child moves/resizes/edits.
const liveGroupProgress = computed<Map<string, number> | null>(() => {
  const o = dragOverride.value;
  const t = dragTask.value;
  if (!o || !t) return null;
  const byId = new Map(effectiveTasks.value.map((x) => [x.id, x]));
  const m = new Map<string, number>();
  let p = t.parent != null ? byId.get(t.parent) : undefined;
  while (p) {
    const r = taskRollupProgress(effectiveTasks.value, p.id, o);
    if (r != null) m.set(p.id, r);
    p = p.parent != null ? byId.get(p.parent) : undefined;
  }
  return m.size > 0 ? m : null;
});

// While a move/resize drag is live, the dragged task's committed geometry is
// replaced by its preview geometry, so its dependency arrows re-route in
// place (following the bar as it moves/resizes) instead of snapping on drop.
const liveLinkBars = computed(() => {
  const live = liveDragDates.value;
  const t = dragTask.value;
  if (!live || !t) return bars.value;
  const g = bars.value.get(t.id);
  if (!g) return bars.value;
  const left = dateToX(live.start, range.value.start, zoom.value);
  const width = g.milestone
    ? 0
    : Math.max(6, dateToX(live.end, range.value.start, zoom.value) - left);
  if (left === g.left && width === g.width) return bars.value;
  return new Map(bars.value).set(t.id, { ...g, left, width });
});

const linkPaths = computed(() => computeLinkPaths(props.links, liveLinkBars.value, accentColor.value));

// Port slots per bar edge: the hover link handle sits on the largest free
// slot (never on the static fan) and passes the same offset to the
// rubber-band preview.
const linkFan = computed(() => computeLinkFanOffsets(props.links, bars.value));

function formatRangeLabel(start: number, end: number, cellMs: number): string {
  const fmt = (ms: number) =>
    new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
      ...(cellMs <= MS_PER_DAY ? { hour: "2-digit", minute: "2-digit" } : {}),
    }).format(new Date(ms));
  return `${fmt(start)} → ${fmt(end)}`;
}

const colJustify = (col: GanttColumn) =>
  col.align === "center" ? "center" : col.align === "right" ? "flex-end" : "flex-start";
</script>

<template>
  <!--
    The chart is a Panel: the container chrome (fill, border, backdrop,
    corner) comes from the surface variant, and the surface context flows to
    every control inside. The header is detached from the body — a fixed
    strip above the scroller, so it never scrolls; only the body scrolls.
  -->
  <Panel
    ref="rootRef"
    :variant="variant"
    :tone="tone"
    :padding="padding"
    :corner="corner"
    :raised-surface="raisedSurface"
    :vibrancy="vibrancy"
    :glass-opacity="glassOpacity"
    :flex-body="true"
    :scrollable="false"
    class="select-none outline-none focus:outline-none"
    :style="{ height: typeof height === 'number' ? `${height}px` : height }"
    data-gantt
    :aria-busy="loading ? 'true' : undefined"
    tabindex="0"
    :aria-label="t('kit.gantt.root')"
    @keydown="onRootKeyDown"
    @pointerdown="handleRootPointerDown"
  >
    <div class="flex h-full min-h-0 flex-col">
      <!-- ── Chart header (always rendered; icon | eyebrow + title | actions
           | zoom selector — the selector never floats over the scale) ── -->
      <div
        :class="classNames('flex shrink-0 items-center gap-3 border-b px-4 py-3', surfaceText.divider)"
      >
        <div class="flex min-w-0 flex-1 items-center gap-3">
          <div
            v-if="hasIcon"
            :class="
              classNames(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                chartHeaderTile,
              )
            "
          >
            <VNodeRenderer :nodes="icon" />
          </div>
          <div v-if="title || subtitle" class="min-w-0">
            <div
              v-if="subtitle"
              class="truncate text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
            >
              {{ subtitle }}
            </div>
            <div v-if="title" class="truncate text-lg font-semibold text-neutral-900 dark:text-white">
              {{ title }}
            </div>
          </div>
          <!-- Actions are host chrome — meaningless against data that is
               still arriving, so they vanish while loading. -->
          <div
            v-if="headerActionsAlign === 'start' && hasHeaderActions && !loading"
            data-gantt-header-region="start"
            class="flex shrink-0 items-center gap-2"
          >
            <VNodeRenderer :nodes="headerActions" />
          </div>
        </div>
        <div v-if="hasActions && !loading" class="flex shrink-0 items-center gap-2">
          <VNodeRenderer :nodes="actions" />
        </div>
        <div
          v-if="headerActionsAlign === 'end' && hasHeaderActions && !loading"
          data-gantt-header-region="end"
          class="flex shrink-0 items-center gap-2"
        >
          <VNodeRenderer :nodes="headerActions" />
        </div>
        <!-- Zoom selector — always in the header strip (after the actions),
             never floating over the scale window. `ml-auto` keeps it at the
             right edge when no icon/title/actions are present. -->
        <div class="ml-auto shrink-0">
          <GanttToolbar
            :tone="tone"
            :variant="variant"
            :zoom="zoom"
            :presets="GANTT_ZOOM_PRESETS"
            :disabled="loading"
            @zoom-to="zoomToPreset"
            @zoom-by="hZoomBy"
          />
        </div>
      </div>
      <!-- ── Header (detached: labels | synced scale window) ── -->
      <div
        :class="classNames('relative flex shrink-0 items-stretch border-b', surfaceText.divider)"
        :style="{ height: px(HEADER_HEIGHT) }"
      >
        <div
          :class="classNames('relative flex items-stretch border-r ui-table-sticky-cell bg-transparent', surfaceText.divider)"
          :style="{ width: px(leftWidth) }"
        >
          <!-- Grip/caret column — no label (the name column carries it). -->
          <div class="w-9 shrink-0" />
          <div
            v-for="col in sizedColumns"
            :key="col.key"
            :class="
              classNames(
                'relative flex shrink-0 items-center border-r px-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-600 last:border-r-0 dark:text-neutral-400',
                surfaceText.divider,
              )
            "
            :style="{ width: col.width ?? '160px', justifyContent: colJustify(col) }"
          >
            <span class="truncate">{{ col.title }}</span>
            <!-- Resize handle — Table's header-edge pattern: an 8px hit area
                 whose 1px line sits exactly on the column border. Absolute
                 insets stop at the padding edge (1px inside border-r), so
                 `-right-px` reaches the border box and `justify-end` puts
                 the line in that outermost pixel — the border's own pixel.
                 The cell carries no overflow-hidden so the line can paint
                 over the border (the title span truncates itself). -->
            <div
              v-if="resizableColumns && col.resizable !== false"
              role="separator"
              aria-hidden="true"
              data-gantt-col-resize="true"
              :data-col-key="col.key"
              class="group/rh absolute inset-y-0 -right-px z-10 flex w-2 cursor-col-resize select-none items-stretch justify-end"
              :title="t('kit.gantt.resizeColumn', { column: col.title })"
              @pointerdown.prevent.stop="startColumnResize($event, col.key)"
            >
              <div
                class="h-full w-px bg-neutral-300 transition-colors group-hover/rh:bg-neutral-400 dark:bg-neutral-600 dark:group-hover/rh:bg-neutral-500"
                :style="resizingKey === col.key ? { backgroundColor: `var(--color-${accentColor}-500)` } : undefined"
              />
            </div>
          </div>
        </div>
        <div class="relative min-w-0 flex-1 overflow-hidden">
          <div ref="headerScaleRef" class="relative h-full" :style="{ width: px(timelineWidth) }">
            <GanttScale :levels="scaleLevels" :height="HEADER_HEIGHT" />
            <div
              v-if="todayVisible && !loading && !isEmpty"
              :class="classNames('pointer-events-none absolute inset-y-0 z-[1] border-l-2', todayTokens.line)"
              :style="{ left: px(todayX) }"
            />
            <div
              v-if="todayVisible && !loading && !isEmpty"
              class="pointer-events-none absolute top-1 z-10 -translate-x-1/2"
              :style="{ left: px(todayX) }"
            >
              <span :class="classNames('rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm', todayTokens.chip)">
                {{ allLabels.today }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Body (the only scroller) ─────────────────────────────────── -->
      <div class="relative min-h-0 flex-1">
        <!-- Skeleton and empty are ONE block pinned to the body box, not
             the zoom-sized scroll content — they never reflow when the
             tier changes, and nothing scrolls inside them. -->
        <!-- Loading skeleton (override with the `loading` slot) -->
        <template v-if="loading && loaderType === 'skeleton'">
          <slot name="loading">
            <div data-gantt-skeleton class="h-full overflow-hidden animate-pulse motion-reduce:animate-none" aria-busy="true">
            <div v-for="i in 12" :key="i" class="flex" :style="{ height: px(rowHeight) }">
              <div
                class="sticky left-0 flex items-center border-b border-neutral-100 ui-table-sticky-cell bg-transparent px-3 dark:border-neutral-800"
                :style="{ width: px(leftWidth) }"
              >
                <div
                  class="h-3 rounded-full bg-neutral-200 dark:bg-neutral-700"
                  :style="{ width: `${40 + ((i * 37) % 45)}%` }"
                />
              </div>
              <div class="relative flex-1">
                <div
                  class="absolute top-1/2 h-4 -translate-y-1/2 rounded-md bg-neutral-200/80 dark:bg-neutral-700/60"
                  :style="{ left: `${((i * 53) % 40) + 5}%`, width: `${25 + ((i * 29) % 35)}%` }"
                />
              </div>
            </div>
            </div>
          </slot>
        </template>

        <!-- Empty state -->
        <div
          v-else-if="!loading && isEmpty"
          data-gantt-empty
          class="absolute inset-0 flex items-center justify-center text-sm text-neutral-500"
        >
          <slot name="empty">{{ allLabels.empty }}</slot>
        </div>

        <!-- ── Body (the only scroller) ─────────────────────────────────── -->
        <div
          v-else
          ref="scrollRef"
          class="gantt-scroller h-full overflow-auto overscroll-contain [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-200 dark:[&::-webkit-scrollbar-thumb]:bg-neutral-700 hover:[&::-webkit-scrollbar-thumb]:bg-neutral-300 dark:hover:[&::-webkit-scrollbar-thumb]:bg-neutral-600 [&::-webkit-scrollbar-track]:bg-transparent"
          @scroll="syncHeaderScale"
        >
        <div :style="{ width: px(leftWidth + timelineWidth + LINK_RIGHT_GUTTER), minWidth: '100%' }">

        <!-- Rows -->
        <div class="relative" :style="{ height: px(bodyHeight) }">
          <!-- Grid lines (behind bars, above row backgrounds) -->
          <div data-gantt-grid class="pointer-events-none absolute inset-y-0 z-0" :style="{ left: px(leftWidth), width: px(timelineWidth) }">
            <template v-if="scaleLevels.length > 0">
              <div
                v-for="c in scaleLevels[scaleLevels.length - 1].columns"
                :key="c.id"
                :class="
                  classNames(
                    'absolute inset-y-0 border-r',
                    c.major
                      ? 'border-neutral-300 dark:border-neutral-600'
                      : 'border-neutral-100 dark:border-neutral-800',
                  )
                "
                :style="{ left: px(dateToX(c.start, range.start, zoom)), width: px(c.width) }"
              />
            </template>
            <div
              v-if="todayVisible && !loading"
              :class="classNames('absolute inset-y-0 border-l-2', todayTokens.line)"
              :style="{ left: px(todayX) }"
            />
          </div>

          <!-- Rows -->
          <template v-for="row in model.rows" :key="row.key">
            <!-- The dragged object renders as a dashed ghost slot in-flow
                 (spanning the whole expanded block, so the rows close up
                 behind it); the floating clone below is the visible object
                 being dragged. Descendant rows travel inside the clone and
                 render nothing in-flow. -->
            <div
              v-if="drag?.kind === 'reorder' && row.task != null && row.task.id === drag.taskId"
              :data-row-key="row.key"
              data-gantt-ghost="true"
              aria-hidden="true"
              class="pointer-events-none flex border-b"
              :style="{ height: (dragSubtreeHeight || row.height) + 'px' }"
            >
              <div
                class="m-1 flex-1 rounded-md border-2 border-dashed"
                :style="{
                  borderColor: `var(--color-${accentColor}-400)`,
                  background: `color-mix(in srgb, var(--color-${accentColor}-500) 6%, transparent)`,
                }"
              />
            </div>
            <GanttBodyRow
              v-else-if="!(drag?.kind === 'reorder' && dragSubtreeKeys.has(row.key))"
              :row="row"
            :columns="sizedColumns"
            :left-width="leftWidth"
            :timeline-width="timelineWidth"
            :range-start="range.start"
            :zoom="zoom"
            :continuation-style="continuationStyle"
            :color="accentColor"
            :interactive="interactive"
            :fan-out="row.task ? linkFan.bars.get(row.task.id)?.out : undefined"
            :fan-in="row.task ? linkFan.bars.get(row.task.id)?.inc : undefined"
            :selected="row.task ? row.task.id === selectedId : selectedId === `lane:${row.lane?.id ?? ''}`"
            :labels="allLabels"
            :locale="dateLocale"
            :render-cell="renderCell"
            :render-bar="renderBar"
            :drag="drag"
            :live-dates="liveDragDates ?? null"
            :live-progress="row.task && drag?.taskId === row.task.id ? liveDragProgress : null"
            :live-lane="row.lane && liveLaneProgress && row.lane.id === liveLaneProgress.laneId ? liveLaneProgress.progress : null"
            :live-rollup="row.task && row.isGroup ? (liveGroupProgress?.get(row.task.id) ?? null) : null"
            :selection-tokens="selectionTokens"
            :divider-class="surfaceText.divider"
            @bar-pointer-down="hBarPointerDown"
            @resize-pointer-down="hResizePointerDown"
            @grip-pointer-down="hGripPointerDown"
            @link-handle-pointer-down="hLinkHandlePointerDown"
            @progress-pointer-down="hProgressPointerDown"
            @caret-click="hCaretClick"
            @lane-caret-click="hLaneCaretClick"
            @select="hSelect"
            @bar-keydown="hBarKeyDown"
          />
          </template>

          <!-- Dependency overlay (above rows, below handles via z-index) -->
          <div
            ref="overlayRef"
            class="pointer-events-none absolute top-0 z-10"
            :style="{ left: `${leftWidth}px`, width: `${timelineWidth + LINK_RIGHT_GUTTER}px`, height: `${bodyHeight}px` }"
          >
            <GanttLinkLayer
              :width="timelineWidth + LINK_RIGHT_GUTTER"
              :height="bodyHeight"
              :paths="linkPaths"
              :color="accentColor"
              :clip-window-px="timelineWidth"
              :continuation-style="continuationStyle"
              :selected="dragApi.linkSelected.value"
              :rubber="dragApi.rubber.value"
              :interactive="interactive"
              :on-delete-link="interactive && hasChangeListeners ? handleDeleteLink : undefined"
              @select-link="handleSelectLink"
            />
          </div>

          <!-- Reorder insertion indicator -->
          <div
            v-if="drag?.kind === 'reorder' && reorderLineY != null"
            class="pointer-events-none absolute z-30 h-0.5 rounded-full"
            :style="{
              left: px(leftWidth),
              width: timelineWidth + 'px',
              top: reorderLineY != null ? reorderLineY + 'px' : '',
              backgroundColor: 'var(--color-' + accentColor + '-500)',
            }"
          />

          <!-- Floating clone — the visible object being dragged (a
               pointer-event drag has no browser drag image). Follows the
               pointer at the grab offset; the dashed ghost slot above marks
               where it will land. A group drag carries its whole expanded
               block.
               Portaled to document.body: the variant's surface may carry a
               backdrop-filter (glass / liquid-glass / default), which makes
               it the containing block for this `fixed` clone — and then the
               body scroller's overflow would clip it away, so the clone only
               showed on solid variants. From document.body there is no
               filtered/overflowing ancestor and the fixed clone always
               tracks the viewport pointer. -->
          <Teleport to="body">
          <div
            v-if="drag?.kind === 'reorder' && drag.clientX != null && drag.clientY != null && dragSubtree"
            data-gantt-drag-clone="true"
            aria-hidden="true"
            class="pointer-events-none fixed z-50"
            :style="cloneStyle()"
          >
            <div
              class="overflow-hidden rounded-lg bg-white/95 shadow-2xl ring-1 ring-black/10 backdrop-blur-sm dark:bg-neutral-900/95 dark:ring-white/20"
              :style="{
                boxShadow: `0 8px 32px rgba(0, 0, 0, 0.28), inset 2px 0 0 var(--color-${accentColor}-500)`,
              }"
            >
              <!-- The captured scroll window: a real (inert) scroller so the
                   row's sticky left block pins like in the live chart and the
                   timeline shows the same window the user was looking at. -->
              <div
                data-gantt-clone-viewport="true"
                class="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                :ref="setCloneViewport"
              >
              <!-- Content-width track (like the live body): the rows must
                   carry their full width, else they shrink to the capped
                   card and the sticky name block falls outside the row's
                   own box — off to the left of everything, clone looks
                   empty. -->
              <div :style="{ width: (leftWidth + timelineWidth + LINK_RIGHT_GUTTER) + 'px' }">
              <GanttBodyRow
                v-for="subRow in dragSubtree"
                :key="subRow.key"
                :row="subRow"
                :columns="sizedColumns"
                :left-width="leftWidth"
                :timeline-width="timelineWidth"
                :range-start="range.start"
                :zoom="zoom"
                :continuation-style="continuationStyle"
                :color="accentColor"
                :interactive="true"
                :fan-out="subRow.task ? linkFan.bars.get(subRow.task.id)?.out : undefined"
                :fan-in="subRow.task ? linkFan.bars.get(subRow.task.id)?.inc : undefined"
                :selected="subRow.task ? subRow.task.id === selectedId : false"
                :labels="allLabels"
                :locale="dateLocale"
                :render-cell="renderCell"
                :render-bar="renderBar"
                :drag="drag"
                :live-dates="null"
                :live-progress="null"
                :live-lane="null"
                :live-rollup="null"
                :selection-tokens="selectionTokens"
                :divider-class="surfaceText.divider"
                @bar-pointer-down="() => undefined"
                @resize-pointer-down="() => undefined"
                @grip-pointer-down="() => undefined"
                @link-handle-pointer-down="() => undefined"
                @progress-pointer-down="() => undefined"
                @caret-click="() => undefined"
                @lane-caret-click="() => undefined"
                @select="() => undefined"
                @bar-keydown="() => undefined"
              />
              </div>
              </div>
            </div>
           </div>
          </Teleport>

          <!-- Live drag readout -->
          <div
            v-if="drag && drag.kind !== 'reorder' && dragTask && liveDragDates"
            class="pointer-events-none absolute z-50 rounded-md bg-neutral-900/90 px-2 py-1 text-[11px] font-medium text-white shadow-lg dark:bg-neutral-700/95"
            :style="{ left: px(leftWidth + (drag.x ?? 0) + 12), top: px((drag.y ?? 0) - 24) }"
          >
            {{ formatRangeLabel(liveDragDates.start, liveDragDates.end, rung.cellMs) }}
          </div>
        </div>
        </div>
      </div>
      <div
        v-if="loading && loaderType !== 'skeleton'"
        data-gantt-loader
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
      >
        <Loader :variant="loaderType" :color="color" />
      </div>
      </div>
    </div>
  </Panel>
</template>
