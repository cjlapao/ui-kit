import type { SurfaceTone, SurfaceVariant } from "../../theme/Theme";
/**
 * Gantt — a feature-rich, editable timeline chart.
 *
 * Built on the framework-agnostic engine in `common/gantt`: drag to move or
 * resize tasks, drag the row grip to reorder within a lane, drag from a bar
 * edge handle to create a dependency, collapse lanes and group rows,
 * wheel-zoom (⌘/Ctrl + trackpad pinch) or use the zoom toolbar, per-task /
 * per-lane / per-column TrueColor theming.
 *
 * The component is fully controlled: `tasks` / `links` / `rowOrder` in,
 * `onTasksChange` / `onLinksChange` / `onReorder` out. `editable` is derived
 * from the presence of those callbacks unless set explicitly.
 *
 * Usage:
 * ```tsx
 * <Gantt
 *   tasks={tasks}
 *   links={links}
 *   lanes={lanes}
 *   onTasksChange={setTasks}
 *   onLinksChange={setLinks}
 *   onReorder={setOrder}
 *   color="blue"
 * />
 * ```
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import classNames from "classnames";

import {
  GANTT_MAX_ZOOM,
  GANTT_MIN_ZOOM,
  GANTT_ZOOM_PRESETS,
  DEFAULT_GANTT_LABELS,
  DEFAULT_ROW_HEIGHT,
  GanttBarGeometry,
  GanttColumn,
  GanttDate,
  GanttLabels,
  GanttLane,
  GanttLink,
  GanttRow,
  GanttSnap,
  GanttTask,
  GanttZoomTier,
  GanttContinuationStyle,
  GanttRungId,
  TrueColor,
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
  ganttLinkLayerWidth,
  getGanttSelectionTokens,
  getGanttTodayTokens,
  laneRollupProgress,
  rungForZoom,
  stepRung,
  xToDate,
  zoomForSpan,
  rangeWidth,
  taskRollupProgress,
  todayScrollLeft,
  toMs,
  MS_PER_DAY,
  MS_PER_HOUR,
  applyRowReorder,
  reorderPreviewTop,
  reorderDragSubtree,
  type GanttStatus,
  type GanttMobileGrouping,
  type GanttMobileDateScope,
} from "../../../../common/gantt";
import {
  COMPONENT_FORMATS,
  getSurfaceTextTokens,
  getSurfaceVariantClasses,
  getSurfaceCornerRem,
  type ComponentFormat,
} from "../../theme/Theme";
import Panel, { type PanelCorner, type PanelLoaderType, type PanelPadding, type PanelVariant } from "../Panel";
import ScrollArea from "../ScrollArea";
import Loader, { type LoaderColor } from "../Loader";
import type { GlassOpacity, GlassVibrancy } from "../../theme/glass";
import { useKitEngine, useKitT } from "../../i18n";
import { GanttScale } from "./GanttScale";
import { GanttLinkLayer } from "./GanttLinkLayer";
import { GanttBodyRow } from "./GanttBodyRow";
import { GanttToolbar } from "./GanttToolbar";
import { GanttMobileList } from "./GanttMobileList";
import { useGanttDrag } from "./useGanttDrag";

export type { GanttTask, GanttLink, GanttLane, GanttColumn, GanttSnap, GanttLabels, GanttZoomTier, TrueColor };
/** The Panel surface variant driving the Gantt chrome (re-exported name). */
export type GanttVariant = PanelVariant;
/** The shared container radius scale (re-exported Panel `corner` scale). */
export type GanttCorner = PanelCorner;
/** The shared container padding scale (re-exported Panel `padding` scale). */
export type GanttPadding = PanelPadding;

/**
 * The chart's treatment — the theme engine's shared ladder, not a private
 * list: these are `COMPONENT_FORMATS` themselves, so a layout component can
 * hand its `format` straight down.
 *
 * `desktop` — the default — is the full composition the chart has always
 * drawn: the chart header, the detached column header, lane and task rows,
 * bars, the link layer, the zoom toolbar. `tablet` wears exactly that
 * composition, denser for the narrower shell — `rowHeight` defaults to 36
 * instead of 44 unless a knob pins its own; nothing is dropped. `mobile`
 * draws the other view of the same data: an expandable list — lane sections
 * with a task-count chip and a rolled-up percent bar, whose rows carry a
 * derived status pill and humanized execution times, with the date and
 * grouping controls kept at the top. There the scale, grid, column header,
 * bars, link layer and zoom toolbar are not mounted at all, and the props
 * that only drive them — the zoom family, `snap`, `continuationStyle`,
 * `links`, `resizableColumns`/`columnWidths`/`onColumnWidthChange`,
 * `columnEdges`, `rowHeight`, `editable` pointer edits and `renderBar` —
 * are accepted and ignored. `renderCell` still feeds the rows' `values`;
 * `renderMobileTask` and `renderMobileLane` are the row-level overrides.
 */
export const GANTT_FORMATS = COMPONENT_FORMATS;
export type GanttFormat = ComponentFormat;

const HEADER_HEIGHT = 52;
/** The tablet rung's denser rows — the chart, just more of it on screen. */
const TABLET_ROW_HEIGHT = 36;
/** Grip/caret column width (w-9) — part of the left block, so `leftWidth`
 *  includes it: the left block, the grid lines and the scale window all
 *  start at `leftWidth`, and the columns never overflow into the timeline. */
const GRIP_WIDTH = 36;
const DEFAULT_COLUMNS: GanttColumn[] = [
  { key: "name", title: "Task", width: "220px", kind: "text" },
  { key: "owner", title: "Owner", width: "120px", kind: "owner" },
  // The progress cell (bar + percent readout) has a fixed layout.
  { key: "progress", title: "Progress", width: "110px", kind: "progress", resizable: false },
];
/** Smallest a resized column may be shrunk to. */
const MIN_COL_WIDTH = 80;

export interface GanttProps {
  /** The task list (controlled). Parents/children via `task.parent`. */
  tasks: GanttTask[];
  /**
   * How bars clipped by the view horizon mark their cut edge (and, with it,
   * the stubs on links that leave the window). `"chevron"` (default) squares
   * the end + `»`/`«`, `"fade"` dissolves toward the edge, `"hatch"` paints
   * a diagonal-stripe band.
   * @default "chevron"
   */
  continuationStyle?: GanttContinuationStyle;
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
  icon?: ReactNode;
  /** Small uppercase eyebrow rendered above the `title`. */
  subtitle?: string;
  /** Large title line. */
  title?: string;
  /** Right-aligned actions region (e.g. a status pill). */
  actions?: ReactNode;
  /**
   * Ad-hoc controls (any React/HTML) placed beside the zoom selector — by
   * default between the `actions` pill and the span selector.
   */
  headerActions?: ReactNode;
  /**
   * Where `headerActions` live. `"end"` (default) pins them to the right
   * zone, immediately before the zoom selector; `"start"` rides the left
   * zone — after the title block, flush left when there is no icon/title.
   * @default "end"
   */
  headerActionsAlign?: "start" | "end";
  /**
   * Enable pointer editing (move / resize / reorder / link). Defaults to
   * `true` when any of `onTasksChange`, `onLinksChange`, `onReorder` is
   * provided, or when the prop is set explicitly.
   */
  editable?: boolean;
  onTasksChange?: (tasks: GanttTask[]) => void;
  onLinksChange?: (links: GanttLink[]) => void;
  /** Emitted with the new per-lane top-level id order after a reorder drop. */
  onReorder?: (order: string[]) => void;
  /** Explicit per-lane top-level order (controlled). */
  rowOrder?: string[];
  /** Controlled selection. When omitted the selection is internal. */
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /**
   * px per day. Controlled while provided (`onZoomChange` only observes).
   * Zoom is a discrete ladder (`GANTT_ZOOM_LADDER`): any value is quantized
   * to the nearest rung, and `onZoomChange` only ever emits rung values.
   */
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** Initial px per day when uncontrolled. Defaults to 192 (the week span's
   *  12-hour rung). Takes precedence over `initialSpan` when both are given. */
  initialZoom?: number;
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
   * Scroll the body to bring "now" into view on open and whenever the header
   * tier changes — Hour↔Day↔Week↔Month↔Quarter, i.e. preset jumps. "Now"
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
  /**
   * Fill the height of a parent with a defined height (the root becomes
   * `h-full`); `height` (default 520) then acts as a **min-height** — the
   * chart grows to the parent and never shrinks below the given value.
   * A parent with no defined height degrades gracefully to that min-height.
   * @default false
   */
  fullHeight?: boolean;
  /**
   * Fill the available width (`Panel` `fullWidth` pass-through).
   * @default false
   */
  fullWidth?: boolean;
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
   * The chart's treatment, from the theme engine's shared ladder. `desktop`
   * — the default — is the full composition; `tablet` wears it denser
   * (`rowHeight` defaults to 36); `mobile` replaces the chart with the
   * expandable list — sections, status pills, times — and does not mount
   * the scale, grid, column header, bars, link layer or zoom toolbar at
   * all. See `GANTT_FORMATS` for what each rung draws and drops.
   * @default "desktop"
   */
  format?: GanttFormat;
  /**
   * Mobile view: how the list groups its rows — `"lane"` is one expandable
   * section per swimlane (the "epic" list), `"flat"` one plain list of
   * top-level tasks. Ignored off `mobile`.
   * @default "lane"
   */
  mobileGrouping?: GanttMobileGrouping;
  /** Called when the user switches the mobile grouping control. */
  onMobileGroupingChange?: (grouping: GanttMobileGrouping) => void;
  /**
   * Mobile view: which tasks the list shows — `"today"` keeps those
   * overlapping the `today` day, `"week"` those in its ISO week, `"all"`
   * everything. The date-window twin of the zoom ladder. Ignored off
   * `mobile`.
   * @default "all"
   */
  mobileDateScope?: GanttMobileDateScope;
  /** Called when the user switches the mobile date-scope control. */
  onMobileDateScopeChange?: (scope: GanttMobileDateScope) => void;
  /**
   * Mobile view: show the kit's grouping segmented control (By lane |
   * Flat). Turn it off when the host renders its own. Ignored off `mobile`.
   * @default true
   */
  mobileShowGrouping?: boolean;
  /**
   * Mobile view: show the kit's date-scope segmented control (Today | This
   * week | All). Turn it off when the host renders its own. Ignored off
   * `mobile`.
   * @default true
   */
  mobileShowDateScope?: boolean;
  /**
   * Mobile view: the lane sections' "N tasks" count chip. Ignored off
   * `mobile`.
   * @default true
   */
  mobileLaneCount?: boolean;
  /**
   * Mobile view: the lane sections' rolled-up percent label and slim bar.
   * Ignored off `mobile`.
   * @default true
   */
  mobileLaneProgress?: boolean;
  /**
   * Mobile view: the task rows' status pill, derived from `progress` /
   * `type` (with `badge`/`badgeColor` as the explicit override). Ignored
   * off `mobile`.
   * @default true
   */
  mobileStatus?: boolean;
  /**
   * Mobile view: the task rows' humanized time sentence, derived from the
   * planned `start`/`end` — the model carries no created/started stamps,
   * so it says *Starts/Started*, not *Created*. Ignored off `mobile`.
   * @default true
   */
  mobileTimes?: boolean;
  /**
   * Mobile view: the elapsed hairline bar on running rows (start clock,
   * progress fill, Now handle). Ignored off `mobile`.
   * @default true
   */
  mobileTimeBar?: boolean;
  /**
   * Mobile view: pill tones per derived status. Defaults: running `amber`,
   * not-started `neutral`, finished `green`, milestone `blue`. Ignored off
   * `mobile`.
   */
  mobileStatusTones?: Partial<Record<GanttStatus, TrueColor>>;
  /**
   * Mobile view: whether lane sections start expanded when neither
   * `lane.open` nor a user toggle has spoken. Ignored off `mobile`.
   * @default true
   */
  mobileOpenAll?: boolean;
  /**
   * Mobile view: custom task-row content — the row-level twin of
   * `renderBar` (`renderMobileTask(task, lane)`; `lane` is null under flat
   * grouping).
   */
  renderMobileTask?: (task: GanttTask, lane: GanttLane | null) => React.ReactNode;
  /**
   * Mobile view: custom lane-section header (`renderMobileLane(lane,
   * stats)`; `stats` carries `taskCount` and the rolled-up `progress`).
   */
  renderMobileLane?: (
    lane: GanttLane,
    stats: { taskCount: number; progress: number },
  ) => React.ReactNode;
  /**
   * Surface variant for the zoom controls (the Hour/Day/Week/Month/Quarter pill
   * with its ± buttons). Defaults to the chart's own `variant` — pin it to
   * take the controls out of the chart's surface family, e.g. a `none`
   * chart whose pill still needs to read as raised chrome.
   */
  controlsVariant?: SurfaceVariant;
  /** Container tint for the zoom controls. Defaults to the chart's own `tone`. */
  controlsTone?: SurfaceTone;
  /**
   * Frame the fixed-column block with vertical hairlines on its outer
   * edges — the new left line plus the fixed/timeline seam on the right
   * (which is always drawn). On painted surfaces the card border already
   * frames the left edge; on `variant="none"` this keeps the table boxed.
   * The line follows the surface divider token, so it tints with the
   * variant/tone like every other hairline.
   * @default false
   */
  columnEdges?: boolean;
  /**
   * Corner radius of the panel surface — the shared container scale
   * (same `corner` vocabulary as Panel). On a `variant="none"` chart, which
   * paints no card to round, this step instead shapes the **table box**
   * (`data-gantt-frame`: the column-header strip + body, not the chart
   * header): its top corners round the column-header strip, its bottom
   * corners the body scroller, closed by hairline borders in the surface
   * divider.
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
  /**
   * Backdrop vibrancy for the liquid-glass variant (Panel pass-through).
   */
  vibrancy?: GlassVibrancy;
  /**
   * Glass fill opacity for the liquid-glass variant (Panel pass-through).
   * @default "frosted"
   */
  glassOpacity?: GlassOpacity;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /** Show a loading state in the body (skeleton rows by default). */
  loading?: boolean;
  /**
   * The loading treatment `loading` shows — `"skeleton"` replaces the row
   * area with the chart-shaped pulse; any other `Loader` variant floats that
   * loader over the body instead, keeping any current rows visible.
   * @default "skeleton"
   */
  loaderType?: PanelLoaderType;
  /** Replace the built-in skeleton (a spinner overlay keeps its loader). */
  loadingState?: React.ReactNode;
  /** Replace the built-in empty message. */
  emptyState?: React.ReactNode;
  /** Copy overrides. */
  labels?: Partial<GanttLabels>;
  /** Custom bar content; receives the task and its live geometry. */
  renderBar?: (task: GanttTask, geo: GanttBarGeometry) => React.ReactNode;
  /** Custom cell content for user columns (`renderCell(value, task, column)`). */
  renderCell?: (value: unknown, task: GanttTask, column: GanttColumn) => React.ReactNode;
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
  /** Called when the user finishes resizing a column. Receives the full updated widths map. */
  onColumnWidthChange?: (widths: Record<string, number>) => void;
  /**
   * Locale for the scale/date labels. Defaults to the active kit i18n
   * locale (built-in English when no provider is mounted).
   */
  locale?: string;
}

/** Merge user copy with the defaults. */
export function mergeGanttLabels(overrides?: Partial<GanttLabels>): GanttLabels {
  return { ...DEFAULT_GANTT_LABELS, ...overrides };
}

export const Gantt: React.FC<GanttProps> = ({
  tasks,
  links = [],
  lanes,
  columns,
  icon,
  subtitle,
  title,
  actions,
  headerActions,
  headerActionsAlign = "end",
  editable,
  onTasksChange,
  onLinksChange,
  onReorder,
  rowOrder: rowOrderProp,
  selectedId: selectedIdProp,
  onSelect,
  zoom: zoomProp,
  onZoomChange,
  initialZoom,
  initialSpan,
  continuationStyle = "chevron",
  minZoom = GANTT_MIN_ZOOM,
  maxZoom = GANTT_MAX_ZOOM,
  snap = "day",
  showToday = true,
  today,
  autoScrollToToday = true,
  rowHeight: rowHeightProp,
  height = 520,
  fullHeight = false,
  fullWidth = false,
  color = "blue",
  variant = "elevated",
  tone = "none",
  format = "desktop",
  mobileGrouping: mobileGroupingProp,
  onMobileGroupingChange,
  mobileDateScope: mobileDateScopeProp,
  onMobileDateScopeChange,
  mobileShowGrouping = true,
  mobileShowDateScope = true,
  mobileLaneCount = true,
  mobileLaneProgress = true,
  mobileStatus = true,
  mobileTimes = true,
  mobileTimeBar = true,
  mobileStatusTones,
  mobileOpenAll = true,
  renderMobileTask,
  renderMobileLane,
  controlsVariant,
  controlsTone,
  corner = "rounded-sm",
  padding = "none",
  vibrancy,
  glassOpacity,
  raisedSurface = false,
  loading = false,
  loaderType = "skeleton",
  loadingState,
  emptyState,
  labels,
  renderBar,
  renderCell,
  resizableColumns = false,
  columnEdges = false,
  columnWidths,
  onColumnWidthChange,
  locale,
}) => {
  // `false` counts as absent (React idiom — and Vue boolean-casts
  // VNode-typed props to `false` when they are not passed).
  const hasNode = (v: unknown) => v != null && v !== false;
  const t = useKitT();
  const kitEngine = useKitEngine();
  // Explicit prop wins; otherwise follow the app's active i18n locale.
  const dateLocale = locale ?? kitEngine.locale;
  // Copy resolution: `labels` prop > kit.gantt catalog (translated) >
  // nothing (the catalog always resolves through the engine's en fallback).
  const allLabels = useMemo<GanttLabels>(
    () => ({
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
      ...labels,
    }),
    [t, labels],
  );
  const resolvedColumns =
    columns ??
    // The built-in columns' titles follow the resolved labels, so the
    // default header translates with the kit locale.
    DEFAULT_COLUMNS.map((c) => ({
      ...c,
      title:
        c.key === "name"
          ? allLabels.task
          : c.key === "owner"
            ? t("kit.gantt.colOwner")
            : t("kit.gantt.colProgress"),
    }));
  const interactive =
    editable ?? Boolean(onTasksChange || onLinksChange || onReorder);

  // Surface chrome derived from the variant — one source for the container,
  // header and hairline dividers, so the whole chart follows the Panel's
  // surface language (solid vs translucent ink included).
  const surfaceText = useMemo(() => getSurfaceTextTokens(variant), [variant]);

  // On a `none` chart nothing paints, so the corner prop would have nothing
  // to round. There the TABLE (column-header strip + body) wears its own
  // hairline frame — the chart header above stays outside it, as panel
  // chrome — and the `corner` step shapes that box: top corners on the
  // column-header strip, bottom corners on the body scroller. The header
  // seam is handed to the frame's own top border so no line doubles, and
  // `columnEdges` yields its left line to the frame (same pixel, once).
  const tableFramed = variant === "none";
  const cornerRem = getSurfaceCornerRem(corner);

  // The format ladder (see GANTT_FORMATS): desktop is the chart, tablet the
  // same chart denser, mobile a different view entirely — the list below
  // never mounts the scale, grid, column header, bars or link layer.
  const isMobile = format === "mobile";
  const isTablet = format === "tablet";
  const rowHeight =
    rowHeightProp ?? (isTablet ? TABLET_ROW_HEIGHT : DEFAULT_ROW_HEIGHT);

  // ── Zoom (controlled or internal) ─────────────────────────────────────────
  const [internalZoom, setInternalZoom] = useState(
    initialZoom ?? (initialSpan ? zoomForSpan(initialSpan) : zoomForSpan("week")),
  );
  // Zoom is a discrete ladder: whatever px/day arrives (prop or state), the
  // chart renders on the nearest rung of `GANTT_ZOOM_LADDER` — the header
  // levels, the body grid and the drag snap all follow that one cell size.
  const rung = useMemo(
    () => rungForZoom(Math.min(maxZoom, Math.max(minZoom, zoomProp ?? internalZoom))),
    [zoomProp, internalZoom, minZoom, maxZoom],
  );
  const zoom = rung.pxPerDay;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  // Zoom freezes while loading: the toolbar is disabled, but the keyboard
  // +/− and ctrl+wheel paths must be blocked at the setter too, so the
  // chart can't be rescaled underneath the loading state.
  const loadingRef = useRef(false);
  loadingRef.current = loading;
  const setZoom = useCallback(
    (z: number) => {
      if (loadingRef.current) return;
      // Quantise to the nearest rung before it lands anywhere — controlled
      // hosts only ever see rung values back through `onZoomChange`.
      const rungValue = rungForZoom(Math.min(maxZoom, Math.max(minZoom, z))).pxPerDay;
      if (onZoomChange) onZoomChange(rungValue);
      // A listener only observes; control lives in the `zoom` prop (same
      // convention as selection above), so a listening host still gets the
      // ladder stepper for free.
      if (zoomProp === undefined) setInternalZoom(rungValue);
    },
    [minZoom, maxZoom, onZoomChange, zoomProp],
  );

  // ── Selection (controlled or internal) ────────────────────────────────────
  const [internalSelection, setInternalSelection] = useState<string | null>(null);
  const selectedId =
    selectedIdProp !== undefined ? selectedIdProp : internalSelection;
  const setSelected = useCallback(
    (id: string | null) => {
      onSelect?.(id);
      if (selectedIdProp === undefined) setInternalSelection(id);
    },
    [onSelect, selectedIdProp],
  );

  // ── Row order (controlled or internal) ────────────────────────────────────
  const [internalOrder, setInternalOrder] = useState<string[] | undefined>(undefined);
  const rowOrder = rowOrderProp ?? internalOrder;

  // Reorder commit: notify the parent and, when uncontrolled, apply the new
  // order internally so the rows reflow immediately.
  const handleReorder = useCallback(
    (order: string[]) => {
      onReorder?.(order);
      if (rowOrderProp === undefined) setInternalOrder(order);
    },
    [onReorder, rowOrderProp],
  );

  // ── Collapse state (internal; seeds from `task.open === false`) ───────────
  const [collapsed, setCollapsed] = useState<Set<string>>(
    () => new Set(tasks.filter((t) => t.open === false).map((t) => t.id)),
  );
  const [closedLanes, setClosedLanes] = useState<Set<string>>(
    () => new Set((lanes ?? []).filter((l) => l.open === false).map((l) => l.id)),
  );

  // Reseed when the data array identity changes (a new dataset).
  const tasksRef = useRef(tasks);
  const lanesRef = useRef(lanes);
  useEffect(() => {
    if (tasksRef.current !== tasks) {
      tasksRef.current = tasks;
      setCollapsed(new Set(tasks.filter((t) => t.open === false).map((t) => t.id)));
    }
    if (lanesRef.current !== lanes) {
      lanesRef.current = lanes;
      setClosedLanes(new Set((lanes ?? []).filter((l) => l.open === false).map((l) => l.id)));
    }
  }, [tasks, lanes]);

  // The sets hold the *collapsed* ids. Clicking an open row adds it; clicking
  // a collapsed row removes it.
  const toggleCollapse = useCallback((taskId: string, isOpen: boolean) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (isOpen) next.add(taskId);
      else next.delete(taskId);
      return next;
    });
  }, []);
  const toggleLane = useCallback((laneId: string, isOpen: boolean) => {
    setClosedLanes((prev) => {
      const next = new Set(prev);
      if (isOpen) next.add(laneId);
      else next.delete(laneId);
      return next;
    });
  }, []);

  // Effective task list with overrides applied (collapse + drag previews).
  const effectiveTasks = useMemo(() => {
    let out = tasks;
    if (collapsed.size > 0) {
      out = out.map((t) => (collapsed.has(t.id) ? { ...t, open: false } : t));
    }
    return out;
  }, [tasks, collapsed]);

  const effectiveLanes = useMemo(() => {
    if (closedLanes.size === 0) return lanes;
    return (lanes ?? []).map((l) =>
      closedLanes.has(l.id) ? { ...l, open: false } : l,
    );
  }, [lanes, closedLanes]);

  // ── Derived model ──────────────────────────────────────────────────────────
  const committedModel = useMemo(
    () => buildRows(effectiveTasks, effectiveLanes, rowOrder, rowHeight),
    [effectiveTasks, effectiveLanes, rowOrder, rowHeight],
  );

  // The padded data window over every task. Fine rungs clamp this to a
  // renderable horizon (`GANTT_RUNG_HORIZONS`) — the visible window, not
  // this, is what the grid, scale and bars lay out against.
  const fullRange = useMemo(() => {
    const starts = tasks.map((t) => toMs(t.start));
    const ends = tasks.map((t) => toMs(t.end));
    return computeViewRange(starts, ends);
  }, [tasks]);

  // ── Column widths (drag-to-resize) ─────────────────────────────────────────
  // Stored per column key; a missing entry falls back to the column's own
  // `width` (160px default), so partially-populated maps mix cleanly.
  const [colWidths, setColWidths] = useState<Record<string, number>>(() =>
    columnWidths ? { ...columnWidths } : {},
  );
  // Sync when the columnWidths prop changes (e.g. after loading saved config).
  useEffect(() => {
    if (!columnWidths) return;
    setColWidths((prev) => ({ ...prev, ...columnWidths }));
  }, [columnWidths]);

  const effectiveColWidth = (col: GanttColumn) => {
    const stored = colWidths[col.key];
    if (stored != null && stored > 0) return stored;
    const m = /^(\d+(?:\.\d+)?)px$/.exec(col.width ?? "");
    return m ? Number(m[1]) : 160;
  };

  // Columns with their effective (post-resize) width resolved — every width
  // consumer (header cells, body cells, left block, clone) uses this, so a
  // resize moves the whole fixed block, grid lines and timeline origin.
  const sizedColumns = useMemo(
    () => resolvedColumns.map((c) => ({ ...c, width: `${effectiveColWidth(c)}px` })),
     
    [resolvedColumns, colWidths],
  );
  const effectiveWidthsRef = useRef<Record<string, number>>({});
  effectiveWidthsRef.current = Object.fromEntries(
    sizedColumns.map((c) => [c.key, effectiveColWidth(c)]),
  );

  const leftWidth = useMemo(
    () => GRIP_WIDTH + resolvedColumns.reduce((sum, c) => sum + effectiveColWidth(c), 0),
     
    [resolvedColumns, colWidths],
  );

  // Transient resize state: one drag at a time, tracked by refs so the
  // window listeners never close over stale state.
  const resizingRef = useRef<{ key: string; startX: number; startWidth: number } | null>(null);
  const [resizingKey, setResizingKey] = useState<string | null>(null);

  const startColumnResize = useCallback(
    (e: React.PointerEvent, key: string) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const startWidth = effectiveWidthsRef.current[key] ?? 160;
      const startX = e.clientX;
      resizingRef.current = { key, startX, startWidth };
      setResizingKey(key);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      const onMove = (ev: PointerEvent) => {
        const r = resizingRef.current;
        if (!r) return;
        const next = Math.max(MIN_COL_WIDTH, Math.round(r.startWidth + (ev.clientX - r.startX)));
        setColWidths((prev) => (prev[r.key] === next ? prev : { ...prev, [r.key]: next }));
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
        resizingRef.current = null;
        setResizingKey(null);
        // The full effective map (every column), like Table's width callback.
        onColumnWidthChange?.(effectiveWidthsRef.current);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [onColumnWidthChange],
  );

  // Clean up any lingering body styles if the component unmounts mid-resize.
  useEffect(
    () => () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    },
    [],
  );

  // Bar geometry + body height are derived from the *live* model (the
  // previewed row order while a reorder drag is in flight) — they're
  // defined below, after the drag hook, so the link layer follows rows as
  // they move.

  // ── Scrolling / zoom anchoring ─────────────────────────────────────────────
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  // The detached header's scale content — it must track the body scroller's
  // horizontal position so the header stays aligned with the grid. We use a
  // transform instead of copying `scrollLeft`: the body's scroll range can be
  // wider than the header window (the link layer's right-outside detours push
  // the body's scrollWidth past the timeline), so a clamped scrollLeft would
  // desync, while a translate tracks the body 1:1 at every position.
  const headerScaleRef = useRef<HTMLDivElement | null>(null);

  const syncHeaderScale = useCallback(() => {
    const s = scrollRef.current;
    const h = headerScaleRef.current;
    if (s && h) h.style.transform = `translateX(${-s.scrollLeft}px)`;
  }, []);

  // ── The visible window (horizon-clamped) ─────────────────────────────────
  // A minute per cell across a quarter is 130k grid columns — neither the
  // DOM nor the eye can hold that. On horizon-bound rungs the window is
  // `anchor ± horizon(rung)`: anchored on the date centred on screen when
  // the user last zoomed (before any zoom: today, or the data's middle when
  // today lies outside the data), widened to fill the viewport so the grid
  // never leaves a dead strip beside it. `anchorRef` is written on zoom
  // actions only — never by scrolling — so panning within a rung can't feed
  // the window and jitter it. The `1w` rung renders the full data window.
  const baseAnchor = useMemo(() => {
    const t0 = toMs(today ?? new Date());
    return t0 >= fullRange.start && t0 <= fullRange.end
      ? t0
      : (fullRange.start + fullRange.end) / 2;
  }, [fullRange, today]);
  const anchorRef = useRef<number | null>(null);
  // Fresh data (a different project, a reload) invalidates any captured
  // zoom anchor — keyed on the padded range, so ordinary edits that don't
  // move the data's span keep the user's window.
  useEffect(() => {
    anchorRef.current = null;
  }, [fullRange.start, fullRange.end]);
  // The viewport width drives the horizon's fill; measure it so the window
  // grows to fill the pane once the scroller has a box. jsdom never reports
  // a size — there the pure horizon stands, keeping renders deterministic.
  const [viewportPx, setViewportPx] = useState(0);
  useEffect(() => {
    // loading/isEmpty swap the scroller for the skeleton/empty block (and
    // back), so this re-runs to measure the fresh element.
    const el = scrollRef.current;
    if (!el) return;
    setViewportPx(el.clientWidth);
    if (typeof ResizeObserver !== "function") return;
    const ro = new ResizeObserver(() => setViewportPx(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading, tasks.length]);
  const range = useMemo(() => {
    const horizon = GANTT_RUNG_HORIZONS[rung.id];
    if (horizon == null) return fullRange;
    const visiblePx = Math.max(0, viewportPx - leftWidth);
    return clampViewRange(
      effectiveViewHorizon(horizon, zoom, visiblePx),
      anchorRef.current ?? baseAnchor,
    );
  }, [fullRange, rung, zoom, leftWidth, baseAnchor, viewportPx]);

  const timelineWidth = rangeWidth(range.start, range.end, zoom);
  const scaleLevels = useMemo(
    () => buildTimeScale(range.start, range.end, zoom, dateLocale),
    [range, zoom, dateLocale],
  );

  // Pin the clamped window's centre to the date the user is looking at.
  // Zoom actions call this before changing the rung; scrolling never does,
  // so panning keeps the window where it is.
  const captureAnchor = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return; // unmeasured — keep the default
    const cx = (leftWidth + el.clientWidth) / 2;
    const tl = el.scrollLeft + cx - leftWidth;
    anchorRef.current = xToDate(tl, range.start, zoomRef.current);
  }, [leftWidth, range.start]);

  // A zoom that lands on a NEW rung is a jump to "now" — the rung-jump
  // effect re-centres the body there — so the horizon-clamped window must
  // re-anchor to "now" as well. Anchoring it on the viewed centre instead
  // would strand the target outside the window (today line not rendered,
  // the scroll clamped at the edge of empty grid). Zoom within a rung keeps
  // the viewed-centre anchor: the window must not move under the fingers.
  const anchorForZoomTo = useCallback(
    (next: number) => {
      if (rungForZoom(next).id === rung.id) captureAnchor();
      else anchorRef.current = null;
    },
    [rung.id, captureAnchor],
  );

  // One rung per zoom action (`in` = finer cells). Zoom keeps the date under
  // the pointer stationary: within a rung the window is zoom-invariant, so
  // timeline coordinates scale uniformly by `k` (plus the shift from a
  // re-anchored horizon window) and:
  //   newScrollLeft = tl·k + shift + leftWidth − (pointer x on screen)
  const stepZoom = useCallback(
    (dir: "in" | "out", pointerClientX?: number) => {
      const el = scrollRef.current;
      const from = zoomRef.current;
      const next = stepRung(from, dir, minZoom, maxZoom);
      const k = next / from;
      if (k === 1) return; // already at the bound — leave the scroll alone
      // Anchor for where this jump lands (viewed centre within a rung,
      // "now" across rungs), then predict the window the next rung will
      // render: a window that re-anchors shifts the timeline origin, and
      // the scroll compensation must know it.
      anchorForZoomTo(next);
      const horizon = GANTT_RUNG_HORIZONS[rungForZoom(next).id];
      const visiblePx = el ? Math.max(0, el.clientWidth - leftWidth) : 0;
      const nextStart =
        horizon == null
          ? fullRange.start
          : clampViewRange(
              effectiveViewHorizon(horizon, next, visiblePx),
              anchorRef.current ?? baseAnchor,
            ).start;
      const shiftPx = ((range.start - nextStart) / MS_PER_DAY) * next;
      if (el && pointerClientX != null) {
        const rect = el.getBoundingClientRect();
        const screenX = pointerClientX - rect.left;
        // Pointer x in content space at the current zoom.
        const contentX = screenX + el.scrollLeft;
        const tl = contentX - leftWidth; // in timeline space
        el.scrollLeft = Math.max(0, tl * k + shiftPx + leftWidth - screenX);
      } else if (el) {
        // Anchor the centre of the visible timeline region.
        const cx = (leftWidth + el.clientWidth) / 2;
        const tl = el.scrollLeft + cx - leftWidth;
        el.scrollLeft = Math.max(0, tl * k + shiftPx + leftWidth - cx);
      }
      setZoom(next);
    },
    [minZoom, maxZoom, leftWidth, setZoom, fullRange, range.start, baseAnchor, anchorForZoomTo],
  );

  // Trackpad pinch fires wheel events continuously; one rung per ~120 units
  // of accumulated delta (reset on direction change) walks the ladder at a
  // human pace instead of rocketing to the end of it.
  const wheelAccRef = useRef(0);
  const wheelSignRef = useRef(0);
  // Trackpad pinch (⌘/Ctrl + wheel) zooms; a plain wheel must keep scrolling.
  // React's onWheel is passive, so the non-passive native listener owns this.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const sign = e.deltaY < 0 ? 1 : -1;
      if (sign !== wheelSignRef.current) {
        wheelSignRef.current = sign;
        wheelAccRef.current = 0;
      }
      wheelAccRef.current += Math.abs(e.deltaY);
      if (wheelAccRef.current >= 120) {
        wheelAccRef.current = 0;
        stepZoom(sign === 1 ? "in" : "out", e.clientX);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    // ScrollArea forwards `onScroll` to its frame, and a viewport scroll
    // does not bubble — the header's scale window tracks the scroller on a
    // native listener on the element that actually scrolls.
    el.addEventListener("scroll", syncHeaderScale);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", syncHeaderScale);
    };
    // loading/isEmpty swap the scroller for the fixed skeleton/empty block
    // (and back), so this must re-run to re-attach on the fresh element.
  }, [stepZoom, syncHeaderScale, loading, tasks.length]);

  // Re-align the header scale when the timeline geometry changes (zoom,
  // range, columns) — the body scroller keeps its own scrollLeft, so only
  // the detached window needs to catch up.
  useEffect(() => {
    syncHeaderScale();
  }, [syncHeaderScale, timelineWidth, zoom, range.start, leftWidth]);

  // ── Drag machinery ─────────────────────────────────────────────────────────
  // Latest rendered rows (the live preview order while a reorder drag is in
  // flight) — the hook resolves reorder drop targets against this at event
  // time so they track the real-time preview.
  const liveRowsRef = useRef<GanttRow[] | null>(null);
  const dragApi = useGanttDrag({
    scrollRef,
    overlayRef,
    rows: committedModel.rows,
    tasksById: committedModel.tasksById,
    rowsRef: liveRowsRef,
    zoom,
    snap,
    rangeStart: range.start,
    rowHeight,
    leftWidth,
    interactive,
    tasks,
    links,
    accentColor: color,
    onTasksChange,
    onLinksChange,
    onReorder: handleReorder,
    rowOrder,
    setSelected,
  });

  // Live reorder preview: while a grip drag has *decided* a target (the
  // pointer crossed a block's midpoint — `beforeId !== undefined`), rows
  // render in the previewed order, so the slot closes up and reopens around
  // the ghost. The dragged object (the row and its visible children)
  // renders as the floating clone + a dashed ghost slot spanning its full
  // height. The committed order only changes on drop.
  const liveReorder = useMemo(() => {
    const d = dragApi.drag;
    if (d?.kind !== "reorder" || d.beforeId === undefined) return null;
    return applyRowReorder(effectiveTasks, d.taskId, d.beforeId, rowOrder);
  }, [dragApi.drag, effectiveTasks, rowOrder]);

  const liveModel = useMemo(
    () =>
      liveReorder
        ? buildRows(
            liveReorder.tasks,
            effectiveLanes,
            liveReorder.order,
            rowHeight,
          )
        : committedModel,
    [liveReorder, effectiveLanes, rowHeight, committedModel],
  );
  liveRowsRef.current = liveModel.rows;

  // Bar geometry for every visible task row (link layer + drag math).
  const bars = useMemo(() => {
    const map = new Map<string, GanttBarGeometry>();
    for (const row of liveModel.rows) {
      if (!row.task) continue;
      const t = row.task;
      const s = toMs(t.start);
      const e = toMs(t.end);
      const milestone = t.type === "milestone";
      const left = dateToX(s, range.start, zoom);
      const width = milestone ? 0 : Math.max(6, dateToX(e, range.start, zoom) - left);
      map.set(t.id, {
        taskId: t.id,
        left,
        width,
        top: row.top,
        height: row.height,
        milestone,
      });
    }
    return map;
  }, [liveModel.rows, range, zoom]);

  const bodyHeight =
    liveModel.rows.length > 0
      ? liveModel.rows[liveModel.rows.length - 1].top +
        liveModel.rows[liveModel.rows.length - 1].height
      : 0;

  // Keyboard editing on the focused bar.
  const onBarKeyDown = useCallback(
    (e: React.KeyboardEvent, task: GanttTask) => {
      if (!interactive || task.locked || !onTasksChange) return;
      // The nudge step follows the visible grid: the finer of the snap unit
      // and the current rung's cell (mirrors `snapDate`'s rung refine) —
      // arrow-key edits land where the drag would have dropped the bar.
      const nominalStepMs =
        snap === "week" ? 7 * MS_PER_DAY : snap === "hour" ? MS_PER_HOUR : MS_PER_DAY;
      const stepMs = Math.min(nominalStepMs, rung.cellMs);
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
        onTasksChange(tasks.map((t) => (t.id === task.id ? edited : t)));
      }
    },
    [interactive, snap, rung, tasks, onTasksChange, setSelected],
  );

  // Remove the currently-selected link (shared by the Delete key and the
  // floating delete control / double-click).
  const deleteSelectedLink = useCallback(() => {
    const sel = dragApi.linkSelected;
    if (!sel || !interactive || !onLinksChange) return;
    const key = (l: GanttLink) => l.id ?? `${l.source}~${l.target}~${l.type ?? "fs"}`;
    const selKey = key(sel);
    onLinksChange(links.filter((l) => key(l) !== selKey));
    dragApi.setLinkSelected(null);
  }, [dragApi, links, interactive, onLinksChange]);

  // Delete key removes the selected link; Escape deselects (only when the
  // chart has focus — it gains focus the moment a link is selected).
  // Otherwise the chart itself is keyboard-navigable from its focusable
  // root: ArrowUp/ArrowDown walk the selection across visible rows
  // (bars use Left/Right for date nudging), Home/End jump to the first/
  // last row, and +/- zoom. Keys a focused bar already handles bubble
  // here only when the bar passed on them.
  const moveSelection = useCallback(
    (where: 1 | -1 | "first" | "last") => {
      const rows = liveModel.rows;
      if (!rows.length) return;
      const keyOf = (r: (typeof rows)[number]) =>
        r.task ? r.task.id : `lane:${r.lane?.id ?? ""}`;
      const idx = rows.findIndex((r) => keyOf(r) === selectedId);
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
      rootRef.current
        ?.querySelector(`[data-row-key="${next.key}"]`)
        ?.scrollIntoView?.({ block: "nearest" });
    },
    [liveModel.rows, selectedId, setSelected],
  );

  const onRootKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (dragApi.linkSelected) {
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
    },
    [dragApi, deleteSelectedLink, moveSelection, stepZoom],
  );

  // Select a link and move focus to the chart so the Delete key works right
  // after the click. Selecting nothing (deselect) also clears the focus target.
  const handleSelectLink = useCallback(
    (link: GanttLink | null) => {
      dragApi.setLinkSelected(link);
      if (link) rootRef.current?.focus();
    },
    [dragApi],
  );

  // Pressing anywhere outside a connector (or its delete control) clears the
  // link selection. Pointerdown — not click — is used because interactive bars
  // call preventDefault on pointerdown, which suppresses the click event.
  const handleRootPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as Element).closest?.("[data-gantt-keep-link-selection]")) return;
      if (dragApi.linkSelected) dragApi.setLinkSelected(null);
    },
    [dragApi],
  );

  const todayX = dateToX(toMs(today ?? new Date()), range.start, zoom);
  const todayVisible = showToday && todayX >= 0 && todayX <= timelineWidth;

  // Auto-scroll to "now": on open (instant) and on rung jumps (smooth).
  // "Now" centers in the *visible* timeline region — the fixed column block
  // covers the scroller's left edge, so `leftWidth` is passed in to keep the
  // line off dead-center-of-nothing. Same-tier zoom (fine ±, pinch) never
  // re-centers — the rung bookkeeping keeps manual panning within a scale
  // untouched.
  const scrollTierRef = useRef<GanttRungId | null>(null);
  const openScrollCancelRef = useRef<(() => void) | null>(null);
  const scrollGeomRef = useRef({ todayX, leftWidth });
  scrollGeomRef.current = { todayX, leftWidth };
  // Nothing to center on while loading or without tasks; the open scroll
  // (re)runs when `loading` flips off, so a chart that mounts loading still
  // lands on today when the data arrives.
  const openScrollBlockedRef = useRef(false);
  openScrollBlockedRef.current = loading || tasks.length === 0;
  const scrollBodyToToday = useCallback((el: HTMLElement, behavior: ScrollBehavior) => {
    const geom = scrollGeomRef.current;
    const left = todayScrollLeft(geom.todayX, el.clientWidth, el.scrollWidth, geom.leftWidth);
    if (typeof el.scrollTo === "function") el.scrollTo({ left, behavior });
    else el.scrollLeft = left;
  }, []);

  // Open: jump to "now" instantly, and stay pinned there while the page
  // settles. Layout is fluid early on (CSS arriving in dev, fonts, lazy
  // rows): the scroller box AND its content are observed, so every resize
  // re-commits the centering against fresh geometry — scrollWidth growth
  // leaves the box untouched and is invisible to a viewport-only observer.
  // The user's first wheel/touch takes the wheel back; hosts without RO
  // (none, or the inert test polyfill) keep the immediate commit as final.
  useEffect(() => {
    const el = scrollRef.current;
    if (!autoScrollToToday || !el) return;
    scrollTierRef.current = rungForZoom(zoomRef.current).id;
    if (openScrollBlockedRef.current) return;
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
      openScrollCancelRef.current = null;
    };
    openScrollCancelRef.current = stop;
    const scrollToNow = () => {
      if (active && !openScrollBlockedRef.current) scrollBodyToToday(el, "auto");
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
    return stop;
  }, [autoScrollToToday, loading, scrollBodyToToday]);

  // Rung jumps (preset buttons, controlled zoom crossing rungs) re-center
  // animated; a jump while the open scroll is still pending just takes over.
  useEffect(() => {
    if (!autoScrollToToday) return;
    if (scrollTierRef.current === null) return;
    if (scrollTierRef.current === rung.id) return;
    scrollTierRef.current = rung.id;
    openScrollCancelRef.current?.();
    // The scroller unmounts under the skeleton/empty block, and centering
    // is pointless while loading — the tier bookkeeping above is what
    // must not be skipped.
    const el = scrollRef.current;
    if (!el || loadingRef.current) return;
    scrollBodyToToday(el, "smooth");
  }, [autoScrollToToday, zoom, scrollBodyToToday]);
  const todayTokens = getGanttTodayTokens(color);
  const selectionTokens = getGanttSelectionTokens(color);
  const isEmpty = tasks.length === 0;

  const drag = dragApi.drag;
  const dragTask = drag?.taskId ? committedModel.tasksById.get(drag.taskId) : undefined;
  // Reorder insertion indicator: resolved against the *current* previewed
  // rows, so the line sits on the edge of the slot the ghost occupies.
  // `null` before the pointer decides a target (nothing previewed yet);
  // an end-of-scope drop (`beforeId === null`) shows the line at the
  // block's bottom edge.
  const reorderLineY =
    drag?.kind === "reorder" && drag.beforeId !== undefined
      ? reorderPreviewTop(liveModel.rows, `task:${drag.taskId}`, drag.beforeId)
      : null;
  // The floating clone is the visible object being dragged: the row *and*
  // its visible children (one row for a leaf, the whole expanded block for
  // an open group). Driven by the live rows so the clone shows the exact
  // subtree at its previewed spot.
  const dragSubtree = useMemo(() => {
    if (dragApi.drag?.kind !== "reorder") return null;
    return reorderDragSubtree(
      liveModel.rows,
      `task:${dragApi.drag.taskId}`,
    );
  }, [dragApi.drag, liveModel.rows]);
  const dragSubtreeKeys = useMemo(
    () => new Set((dragSubtree ?? []).map((r) => r.key)),
    [dragSubtree],
  );
  // The floating clone is a snapshot of the chart's visible box, captured
  // when the grip is grabbed: it is pinned over the chart (left/width = the
  // chart box) and its full-width rows are scrolled by the same scrollLeft
  // the body had — so it always shows exactly what the live row showed, at
  // the width the user can actually see. (Deriving the clone's x from the
  // row's viewport rect instead — the old behaviour — walked the whole
  // clone off-screen on a scrolled chart: the row's content origin sits at
  // −scrollLeft, and capping the width then hid the pointer-side entirely.)
  const dragCloneGeomRef = useRef<{
    left: number;
    width: number;
    scrollLeft: number;
  } | null>(null);
  const handleGripPointerDown = useCallback(
    (rowKey: string, task: GanttTask, e: React.PointerEvent) => {
      const rootEl = rootRef.current;
      const width = rootEl?.clientWidth || 0; // 0 = unmeasured host
      dragCloneGeomRef.current = rootEl && width
        ? {
            left: rootEl.getBoundingClientRect().left,
            width,
            scrollLeft: scrollRef.current?.scrollLeft ?? 0,
          }
        : null;
      dragApi.onGripPointerDown(rowKey, task, e);
    },
    [dragApi],
  );
  const dragSubtreeHeight = useMemo(
    () => (dragSubtree ?? []).reduce((sum, r) => sum + r.height, 0),
    [dragSubtree],
  );
  const liveDragDates = useMemo(() => {
    if (!drag || !dragTask) return null;
    if (drag.kind !== "move" && drag.kind !== "resize-start" && drag.kind !== "resize-end") return null;
    return applyDragDates(
      { kind: drag.kind, originStart: drag.originStart, originEnd: drag.originEnd },
      drag.x - drag.startX,
      zoom,
      snap,
    );
  }, [drag, dragTask, zoom, snap]);

  // While a progress drag is live, the dragged task's percent complete is
  // replaced by the pointer's live value, so the progress fill, the % readout
  // and the Progress column all follow the knob in real time (committed only
  // on drop).
  const liveDragProgress =
    drag?.kind === "progress" && drag.liveProgress != null ? drag.liveProgress : null;

  // While a drag is live, the previewed edit of the dragged task (live dates
  // for a move/resize, live progress for the knob) — the single input to the
  // live re-rolls below.
  const dragOverride = useMemo(() => {
    if (!drag || !dragTask) return null;
    if (drag.kind === "progress" && drag.liveProgress != null) {
      return { ...dragTask, progress: drag.liveProgress };
    }
    if (
      (drag.kind === "move" || drag.kind === "resize-start" || drag.kind === "resize-end") &&
      liveDragDates
    ) {
      return { ...dragTask, start: liveDragDates.start, end: liveDragDates.end };
    }
    return null;
  }, [drag, dragTask, liveDragDates]);

  // The lane that owns the dragged task re-rolls its roll-up with the
  // previewed edit, so the lane's Progress column follows the child in real
  // time — a move/resize changes the duration weights, the progress knob
  // changes the leaf value. Committed values are unchanged until the drop.
  const liveLaneProgress = useMemo(
    () =>
      dragOverride && dragTask
        ? laneRollupProgress(effectiveTasks, dragTask.id, dragOverride)
        : null,
    [dragOverride, dragTask, effectiveTasks],
  );

  // The dragged task's ancestor groups are read-only roll-ups of their
  // children, so each re-rolls live as the child moves/resizes/edits.
  const liveGroupProgress = useMemo(() => {
    if (!dragOverride || !dragTask) return null;
    const byId = new Map(effectiveTasks.map((t) => [t.id, t]));
    const m = new Map<string, number>();
    let p = dragTask.parent != null ? byId.get(dragTask.parent) : undefined;
    while (p) {
      const r = taskRollupProgress(effectiveTasks, p.id, dragOverride);
      if (r != null) m.set(p.id, r);
      p = p.parent != null ? byId.get(p.parent) : undefined;
    }
    return m.size > 0 ? m : null;
  }, [dragOverride, dragTask, effectiveTasks]);

  // While a move/resize drag is live, the dragged task's committed geometry is
  // replaced by its preview geometry, so its dependency arrows re-route in
  // place (following the bar as it moves/resizes) instead of snapping on drop.
  const liveLinkBars = useMemo(() => {
    if (!liveDragDates || !dragTask) return bars;
    const g = bars.get(dragTask.id);
    if (!g) return bars;
    const left = dateToX(liveDragDates.start, range.start, zoom);
    const width = g.milestone
      ? 0
      : Math.max(6, dateToX(liveDragDates.end, range.start, zoom) - left);
    if (left === g.left && width === g.width) return bars;
    return new Map(bars).set(dragTask.id, { ...g, left, width });
  }, [bars, liveDragDates, dragTask, range, zoom]);

  const linkPaths = useMemo(
    () => computeLinkPaths(links, liveLinkBars, color),
    [links, liveLinkBars, color],
  );
  // Route-aware bounds — but only where routes can actually be seen. On a
  // horizon-clamped rung the link layer clips off-window geometry (stubs
  // mark the cut inside the gutter), so reserving scroll width for the
  // furthest off-window endpoint would be pure dead space.
  const routeBoundless = GANTT_RUNG_HORIZONS[rung.id] == null;
  const linkLayerWidth = useMemo(
    () =>
      ganttLinkLayerWidth(
        linkPaths,
        timelineWidth,
        routeBoundless ? undefined : timelineWidth,
      ),
    [linkPaths, timelineWidth, routeBoundless],
  );

  // The clone's fixed-position box: the card tracks the pointer at the grab
  // offset, but its left edge is clamped inside the chart box, so a capped
  // clone can never be dragged (or scrolled) off-screen — the dragged
  // object must always stay visible while the reorder is live.
  const cloneBox = useMemo(() => {
    const g = dragCloneGeomRef.current;
    if (!drag || drag.kind !== "reorder" || !g || drag.clientX == null || drag.clientY == null)
      return null;
    const width = Math.min(leftWidth + linkLayerWidth, g.width);
    const rawLeft = drag.clientX - (drag.grabOffset?.x ?? 0);
    return {
      left: Math.min(Math.max(rawLeft, g.left), g.left + g.width - width),
      top: drag.clientY - (drag.grabOffset?.y ?? 0),
      width,
    };
  }, [drag, leftWidth, linkLayerWidth]);

  // Route-aware bounds can grow or shrink independently of the time scale.
  // Re-apply the body scroll transform so the detached header stays aligned.
  useEffect(() => {
    syncHeaderScale();
  }, [linkLayerWidth, syncHeaderScale]);

  // Port slots per bar edge: the hover link handle sits on the largest free
  // slot (never on the static fan) and passes the same offset to the
  // rubber-band preview.
  const linkFan = useMemo(() => computeLinkFanOffsets(links, bars), [links, bars]);

  // ── Render ─────────────────────────────────────────────────────────────────
  // The chart is a Panel: the container chrome (fill, border, backdrop,
  // corner) comes from the surface variant, and the surface context flows to
  // every control inside. The header is detached from the body — a fixed
  // strip above the scroller, so it never scrolls; only the body scrolls.
  return (
    <Panel
      ref={rootRef}
      variant={variant}
      tone={tone}
      padding={padding}
      corner={corner}
      vibrancy={vibrancy}
      glassOpacity={glassOpacity}
      raisedSurface={raisedSurface}
      flexBody
      scrollable={false}
      fullWidth={fullWidth}
      className={classNames(
        "select-none outline-none focus:outline-none",
        // Fill the parent; `height` steps down to a min-height (§spec
        // 2026-11-19) so a short parent degrades to the fixed look.
        fullHeight && "h-full",
      )}
      style={fullHeight ? { minHeight: height } : { height }}
      data-gantt
      aria-busy={loading || undefined}
      tabIndex={0}
      aria-label={t("kit.gantt.root")}
      onKeyDown={onRootKeyDown}
      onPointerDown={handleRootPointerDown}
    >
      <div className="flex h-full min-h-0 flex-col">
        {isMobile ? (
          /* The mobile rung draws the other view of the same data — the
             expandable list. The chart below (header strip, detached column
             header, scale, grid, rows, link layer, zoom toolbar, loader
             overlay) is not mounted at all, only swapped out. */
          <GanttMobileList
            tasks={tasks}
            rows={committedModel.rows}
            lanes={effectiveLanes}
            columns={resolvedColumns}
            selectedId={selectedId}
            onSelect={setSelected}
            today={today}
            dateLocale={dateLocale}
            color={color}
            variant={variant}
            tone={tone}
            labels={allLabels}
            loading={loading}
            loaderType={loaderType}
            loadingState={loadingState}
            emptyState={emptyState}
            closedLanes={closedLanes}
            onToggleLane={toggleLane}
            collapsed={collapsed}
            onToggleCollapse={toggleCollapse}
            icon={icon}
            subtitle={subtitle}
            title={title}
            actions={actions}
            headerActions={headerActions}
            headerActionsAlign={headerActionsAlign}
            grouping={mobileGroupingProp}
            onGroupingChange={onMobileGroupingChange}
            dateScope={mobileDateScopeProp}
            onDateScopeChange={onMobileDateScopeChange}
            showGrouping={mobileShowGrouping}
            showDateScope={mobileShowDateScope}
            laneCount={mobileLaneCount}
            laneProgress={mobileLaneProgress}
            status={mobileStatus}
            times={mobileTimes}
            timeBar={mobileTimeBar}
            statusTones={mobileStatusTones}
            openAll={mobileOpenAll}
            renderCell={renderCell}
            renderMobileTask={renderMobileTask}
            renderMobileLane={renderMobileLane}
          />
        ) : (
          <>
        {/* ── Chart header (always rendered; icon | eyebrow + title | actions
              | zoom selector). The zoom selector always lives here — it never
              floats over the scale window. ── */}
        <div
          className={classNames(
            // The seam below the chart header is normally this strip's
            // border; when the table carries its own frame the frame's top
            // border IS that seam — one line, not two.
            "flex shrink-0 items-center gap-3 px-4 py-3",
            !tableFramed && "border-b",
            surfaceText.divider,
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {hasNode(icon) && (
              <div
                className={classNames(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  getSurfaceVariantClasses(variant, tone),
                )}
              >
                {icon}
              </div>
            )}
            {(title != null || subtitle != null) && (
              <div className="min-w-0">
                {subtitle != null && (
                  <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    {subtitle}
                  </div>
                )}
                {title != null && (
                  <div className="truncate text-lg font-semibold text-neutral-900 dark:text-white">
                    {title}
                  </div>
                )}
              </div>
            )}
            {/* Actions are host chrome — meaningless against data that is
                still arriving, so they vanish while loading. */}
            {headerActionsAlign === "start" && !loading && hasNode(headerActions) && (
              <div
                data-gantt-header-region="start"
                className="flex shrink-0 items-center gap-2"
              >
                {headerActions}
              </div>
            )}
          </div>
          {hasNode(actions) && !loading && (
            <div className="flex shrink-0 items-center gap-2">{actions}</div>
          )}
          {headerActionsAlign === "end" && !loading && hasNode(headerActions) && (
            <div data-gantt-header-region="end" className="flex shrink-0 items-center gap-2">
              {headerActions}
            </div>
          )}
          {/* Zoom selector — always in the header strip (after the actions),
              never floating over the scale window. `ml-auto` keeps it at the
              right edge when no icon/title/actions are present. */}
          <div className="ml-auto shrink-0">
            <GanttToolbar
              tone={controlsTone ?? tone}
              variant={controlsVariant ?? variant}
              zoom={zoom}
              presets={GANTT_ZOOM_PRESETS}
              disabled={loading}
              onZoomTo={(v) => {
                // A preset jump re-anchors the window too — on "now" when
                // it crosses rungs (the body follows to today), on the
                // viewed centre within a rung.
                anchorForZoomTo(v);
                setZoom(v);
              }}
              onZoomBy={(f) => stepZoom(f > 1 ? "in" : "out")}
            />
          </div>
        </div>
        {/* ── Header (detached: labels | synced scale window) ── */}
        {/* On a framed (none) table this strip is the box's top edge: the
            frame's border-x + top border + rounded corners live here, and
            overflow-hidden keeps the fixed block's opaque fill from
            painting square over the round. */}
        <div
          data-gantt-frame={tableFramed ? "" : undefined}
          className={classNames(
            "relative flex shrink-0 items-stretch border-b",
            surfaceText.divider,
            tableFramed && ["overflow-hidden", "border-x", "border-t"],
          )}
          style={{
            height: HEADER_HEIGHT,
            ...(tableFramed
              ? { borderRadius: `${cornerRem} ${cornerRem} 0 0` }
              : {}),
          }}
        >
          <div
            data-gantt-columns
            className={classNames(
              // The fixed column headers wear the blended card, like the body's
              // pinned blocks — `relative` so the blend's base paints inside
              // this box, not the whole strip.
              "relative flex items-stretch border-r ui-table-sticky-cell bg-transparent",
              surfaceText.divider,
              // The frame's left border is this same pixel on a framed
              // table — drawing both is the double line.
              columnEdges && !tableFramed && "border-l",
            )}
            style={{ width: leftWidth }}
          >
            {/* Grip/caret column — no label (the name column carries it). */}
            <div className="w-9 shrink-0" />
            {sizedColumns.map((col) => {
              const resizable = resizableColumns && col.resizable !== false;
              return (
              <div
                key={col.key}
                className={classNames(
                  "relative flex shrink-0 items-center border-r px-2 text-[11px] font-semibold uppercase tracking-wide text-neutral-600 last:border-r-0 dark:text-neutral-400",
                  surfaceText.divider,
                )}
                style={{
                  width: col.width ?? "160px",
                  justifyContent: col.align === "center" ? "center" : col.align === "right" ? "flex-end" : "flex-start",
                }}
              >
                <span className="truncate">{col.title}</span>
                {resizable && (
                  /* Resize handle — Table's header-edge pattern: an 8px hit
                      area whose 1px line sits exactly on the column border.
                      Absolute insets stop at the padding edge (1px inside
                      border-r), so `-right-px` reaches the border box and
                      `justify-end` puts the line in that outermost pixel —
                      the border's own pixel. The cell carries no
                      overflow-hidden so the line can paint over the border
                      (the title span truncates itself). */
                  <div
                    role="separator"
                    aria-hidden="true"
                    data-gantt-col-resize={col.key}
                    className="group/rh absolute inset-y-0 -right-px z-10 flex w-2 cursor-col-resize select-none items-stretch justify-end"
                    onPointerDown={(e) => startColumnResize(e, col.key)}
                    title={t("kit.gantt.resizeColumn", { column: col.title })}
                  >
                    <div
                      className="h-full w-px bg-neutral-300 transition-colors group-hover/rh:bg-neutral-400 dark:bg-neutral-600 dark:group-hover/rh:bg-neutral-500"
                      style={
                        resizingKey === col.key
                          ? { backgroundColor: `var(--color-${color}-500)` }
                          : undefined
                      }
                    />
                  </div>
                )}
              </div>
              );
            })}
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <div
              ref={headerScaleRef}
              className="relative h-full"
              style={{ width: timelineWidth }}
            >
              <GanttScale levels={scaleLevels} height={HEADER_HEIGHT} />
              {todayVisible && !loading && !isEmpty && (
                <div
                  className={classNames(
                    "pointer-events-none absolute inset-y-0 z-[1] border-l-2",
                    todayTokens.line,
                  )}
                  style={{ left: todayX }}
                />
              )}
              {todayVisible && !loading && !isEmpty && (
                <div
                  className="pointer-events-none absolute top-1 z-10 -translate-x-1/2"
                  style={{ left: todayX }}
                >
                  <span className={classNames("rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm", todayTokens.chip)}>
                    {allLabels.today}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Body (the only scroller) ─────────────────────────────────── */}
        {/* The kit's ScrollArea owns the viewport: native scrollbars hidden
            (the white `::-webkit-scrollbar-corner` square cannot exist once
            they are gone), thin overlay thumbs instead — same on every
            browser, unlike the Chrome-only `-webkit-scrollbar` string.
            `scrollRef` is forwarded to the viewport, so header sync, zoom
            anchoring, pinch and the drag hook all still drive the element
            that actually scrolls; the header sync rides a native scroll
            listener on it (React's `onScroll` would land on the frame, and
            scroll does not bubble). On a none chart this half wears the
            frame's bottom: border-x/b closing the table box with the
            `corner` step rounding it; the frame's overflow-hidden plus the
            viewport's `rounded-[inherit]` clip the sticky columns to the
            round. */}
        <div className="relative min-h-0 flex-1">
          {/* Skeleton and empty are ONE block pinned to the body box, not
              the zoom-sized scroll content — they never reflow when the
              tier changes, and nothing scrolls inside them. */}
          {loading && loaderType === "skeleton" ? (
            loadingState ?? (
              <GanttSkeleton rows={12} rowHeight={rowHeight} leftWidth={leftWidth} columnEdges={columnEdges && !tableFramed} />
            )
          ) : !loading && isEmpty ? (
            <div
              data-gantt-empty
              className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500"
            >
              {emptyState ?? allLabels.empty}
            </div>
          ) : (
        <ScrollArea
          data-gantt-frame={tableFramed ? "" : undefined}
          className={classNames(
            "gantt-scroller h-full",
            tableFramed && ["border-x", "border-b", surfaceText.divider],
          )}
          style={tableFramed ? { borderRadius: `0 0 ${cornerRem} ${cornerRem}` } : undefined}
          viewportRef={scrollRef}
          viewportClassName="overscroll-contain"
          tabIndex={-1}
        >
          <div style={{ width: leftWidth + linkLayerWidth, minWidth: "100%" }}>
            <div className="relative" style={{ height: bodyHeight }}>
              {/* Grid lines (behind bars, above row backgrounds) */}
              <div
                data-gantt-grid
                className="pointer-events-none absolute inset-y-0 z-0"
                style={{ left: leftWidth, width: timelineWidth }}
              >
                {scaleLevels.length > 0 &&
                  scaleLevels[scaleLevels.length - 1].columns.map((c) => (
                    <div
                      key={c.id}
                      className={classNames(
                        "absolute inset-y-0 border-r",
                        c.major
                          ? "border-neutral-300 dark:border-neutral-600"
                          : "border-neutral-100 dark:border-neutral-800",
                      )}
                      style={{ left: dateToX(c.start, range.start, zoom), width: c.width }}
                    />
                  ))}
                {todayVisible && !loading && (
                  <div
                    className={classNames("absolute inset-y-0 border-l-2", todayTokens.line)}
                    style={{ left: todayX }}
                  />
                )}
              </div>

              {/* Rows */}
              {liveModel.rows.map((row) => {
                // The dragged object renders as a dashed ghost slot in-flow
                // (spanning the whole expanded block, so the rows close up
                // behind it); the floating clone below is the visible
                // object being dragged. Descendant rows travel inside the
                // clone and render nothing in-flow.
                const isDragSource =
                  drag?.kind === "reorder" &&
                  row.task != null &&
                  row.task.id === drag.taskId;
                if (isDragSource) {
                  return (
                    <div
                      key={row.key}
                      data-row-key={row.key}
                      data-gantt-ghost="true"
                      aria-hidden="true"
                      className="pointer-events-none flex border-b"
                      style={{ height: dragSubtreeHeight || row.height }}
                    >
                      <div
                        className="m-1 flex-1 rounded-md border-2 border-dashed"
                        style={{
                          borderColor: `var(--color-${color}-400)`,
                          background: `color-mix(in srgb, var(--color-${color}-500) 6%, transparent)`,
                        }}
                      />
                    </div>
                  );
                }
                if (drag?.kind === "reorder" && dragSubtreeKeys.has(row.key)) {
                  return null; // a descendant row: rendered inside the clone
                }
                return (
                  <GanttBodyRow
                    key={row.key}
                    row={row}
                    columns={sizedColumns}
                  leftWidth={leftWidth}
                  timelineWidth={timelineWidth}
                  rangeStart={range.start}
                  zoom={zoom}
                  continuationStyle={continuationStyle}
                  color={color}
                  interactive={interactive}
                  fanOut={row.task ? linkFan.bars.get(row.task.id)?.out : undefined}
                  fanIn={row.task ? linkFan.bars.get(row.task.id)?.inc : undefined}
                  selected={
                    row.task ? row.task.id === selectedId : selectedId === `lane:${row.lane?.id ?? ""}`
                  }
                  labels={allLabels}
                  locale={dateLocale}
                  renderCell={renderCell}
                  renderBar={renderBar}
                  drag={drag}
                  liveDates={liveDragDates ?? null}
                  liveProgress={
                    row.task && drag?.taskId === row.task.id ? liveDragProgress : null
                  }
                  liveLane={
                    row.lane && liveLaneProgress && row.lane.id === liveLaneProgress.laneId
                      ? liveLaneProgress.progress
                      : null
                  }
                  liveRollup={
                    row.task && row.isGroup
                      ? liveGroupProgress?.get(row.task.id) ?? null
                      : null
                  }
                  onBarPointerDown={dragApi.onBarPointerDown}
                  onResizePointerDown={dragApi.onResizePointerDown}
                  onGripPointerDown={handleGripPointerDown}
                  onLinkHandlePointerDown={dragApi.onLinkHandlePointerDown}
                  onProgressPointerDown={dragApi.onProgressPointerDown}
                  onCaretClick={toggleCollapse}
                  onLaneCaretClick={toggleLane}
                  onSelect={(id) => setSelected(id)}
                  onBarKeyDown={onBarKeyDown}
                  selectionTokens={selectionTokens}
                  dividerClass={surfaceText.divider}
                  columnEdges={columnEdges && !tableFramed}
                />
                );
              })}

              {/* Dependency overlay (above rows, below handles via z-index) */}
              <GanttLinkLayer
                ref={overlayRef}
                width={linkLayerWidth}
                height={bodyHeight}
                offsetLeft={leftWidth}
                paths={linkPaths}
                color={color}
                selected={dragApi.linkSelected}
                rubber={dragApi.rubber}
                interactive={interactive}
                clipWindowPx={timelineWidth}
                continuationStyle={continuationStyle}
                onSelectLink={handleSelectLink}
                onDeleteLink={interactive && onLinksChange ? deleteSelectedLink : undefined}
              />

              {/* Reorder insertion indicator — travels with the dragged row's
                  previewed slot */}
              {drag?.kind === "reorder" && reorderLineY != null && (
                <div
                  className="pointer-events-none absolute z-30 h-0.5 rounded-full"
                  style={{
                    left: leftWidth,
                    width: timelineWidth,
                    top: reorderLineY,
                    backgroundColor: `var(--color-${color}-500)`,
                  }}
                />
              )}

              {/* Floating clone — the visible object being dragged (a
                  pointer-event drag has no browser drag image). Follows the
                  pointer at the grab offset; the dashed ghost slot above
                  marks where it will land. A group drag carries its whole
                  expanded block. */}
              {drag?.kind === "reorder" &&
                drag.clientX != null &&
                drag.clientY != null &&
                dragSubtree &&
                // Portaled to document.body: the variant's Panel may carry a
                // backdrop-filter (glass / liquid-glass / default), which
                // makes it the containing block for this `fixed` clone — and
                // then the body scroller's overflow would clip it away, so
                // the clone only showed on solid variants. From document.body
                // there is no filtered/overflowing ancestor and the fixed
                // clone always tracks the viewport pointer.
                createPortal(
                  <div
                    data-gantt-drag-clone="true"
                    aria-hidden="true"
                    className="pointer-events-none fixed z-50"
                    style={
                      cloneBox
                        ? { left: cloneBox.left, top: cloneBox.top, width: cloneBox.width }
                        : {
                            left: drag.clientX - (drag.grabOffset?.x ?? 0),
                            top: drag.clientY - (drag.grabOffset?.y ?? 0),
                            width: leftWidth + linkLayerWidth,
                          }
                    }
                  >
                    <div
                      className="overflow-hidden rounded-lg bg-white/95 shadow-2xl ring-1 ring-black/10 backdrop-blur-sm dark:bg-neutral-900/95 dark:ring-white/20"
                      style={{
                        boxShadow: `0 8px 32px rgba(0, 0, 0, 0.28), inset 2px 0 0 var(--color-${color}-500)`,
                      }}
                    >
                      {/* The captured scroll window: a real (inert)
                          scroller so the row's sticky left block pins like
                          in the live chart and the timeline shows the same
                          window the user was looking at. */}
                      <div
                        data-gantt-clone-viewport="true"
                        className="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        ref={(el) => {
                          if (el && dragCloneGeomRef.current)
                            el.scrollLeft = dragCloneGeomRef.current.scrollLeft;
                        }}
                      >
                        {/* Content-width track (like the live body): the
                            rows must carry their full width, else they
                            shrink to the capped card and the sticky name
                            block falls outside the row's own box — off to
                            the left of everything, clone looks empty. */}
                        <div style={{ width: leftWidth + linkLayerWidth }}>
                        {dragSubtree.map((row) => (
                        <GanttBodyRow
                          key={row.key}
                          row={row}
                          columns={sizedColumns}
                          leftWidth={leftWidth}
                          timelineWidth={timelineWidth}
                          rangeStart={range.start}
                          zoom={zoom}
                          continuationStyle={continuationStyle}
                          color={color}
                          interactive
                          fanOut={row.task ? linkFan.bars.get(row.task.id)?.out : undefined}
                          fanIn={row.task ? linkFan.bars.get(row.task.id)?.inc : undefined}
                          selected={row.task ? row.task.id === selectedId : false}
                          labels={allLabels}
                          locale={dateLocale}
                          renderCell={renderCell}
                          renderBar={renderBar}
                          drag={drag}
                          liveDates={null}
                          liveProgress={null}
                          liveLane={null}
                          liveRollup={null}
                          onBarPointerDown={() => undefined}
                          onResizePointerDown={() => undefined}
                          onGripPointerDown={() => undefined}
                          onLinkHandlePointerDown={() => undefined}
                          onProgressPointerDown={() => undefined}
                          onCaretClick={() => undefined}
                          onLaneCaretClick={() => undefined}
                          onSelect={() => undefined}
                          onBarKeyDown={() => undefined}
                          selectionTokens={selectionTokens}
                          dividerClass={surfaceText.divider}
                        />
                      ))}
                        </div>
                      </div>
                    </div>
                  </div>,
                  document.body,
                )}

              {/* Live drag readout */}
              {drag && drag.kind !== "reorder" && dragTask && liveDragDates && (
                <div
                  className="pointer-events-none absolute z-50 rounded-md bg-neutral-900/90 px-2 py-1 text-[11px] font-medium text-white shadow-lg dark:bg-neutral-700/95"
                  style={{
                    left: leftWidth + (drag.x ?? 0) + 12,
                    top: (drag.y ?? 0) - 24,
                  }}
                >
                  {formatRangeLabel(liveDragDates.start, liveDragDates.end, rung.cellMs, dateLocale)}
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
          )}
        {loading && loaderType !== "skeleton" && (
          <div
            data-gantt-loader
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <Loader variant={loaderType} color={color as LoaderColor} />
          </div>
        )}
        </div>
          </>
        )}
      </div>
    </Panel>
  );
};

Gantt.displayName = "Gantt";

function formatRangeLabel(start: number, end: number, cellMs: number, locale?: string): string {
  const fmt = (ms: number) =>
    new Intl.DateTimeFormat(locale ?? "en", {
      day: "numeric",
      month: "short",
      ...(cellMs <= MS_PER_DAY ? { hour: "2-digit", minute: "2-digit" } : {}),
    }).format(new Date(ms));
  return `${fmt(start)} → ${fmt(end)}`;
}

/** Skeleton placeholder rows while data loads. */
const GanttSkeleton: React.FC<{
  rows: number;
  rowHeight: number;
  leftWidth: number;
  columnEdges?: boolean;
}> = ({
  rows,
  rowHeight,
  leftWidth,
  columnEdges,
}) => (
  <div data-gantt-skeleton className="h-full overflow-hidden animate-pulse motion-reduce:animate-none" aria-busy="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex" style={{ height: rowHeight }}>
        <div
          className={classNames(
            "sticky left-0 flex items-center border-b border-neutral-100 ui-table-sticky-cell bg-transparent px-3 dark:border-neutral-800",
            columnEdges && "border-l",
          )}
          style={{ width: leftWidth }}
        >
          <div
            className="h-3 rounded-full bg-neutral-200 dark:bg-neutral-700"
            style={{ width: `${40 + ((i * 37) % 45)}%` }}
          />
        </div>
        <div className="relative flex-1">
          <div
            className="absolute top-1/2 h-4 -translate-y-1/2 rounded-md bg-neutral-200/80 dark:bg-neutral-700/60"
            style={{
              left: `${((i * 53) % 40) + 5}%`,
              width: `${25 + ((i * 29) % 35)}%`,
            }}
          />
        </div>
      </div>
    ))}
  </div>
);
