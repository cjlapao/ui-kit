/**
 * Gantt — public surface.
 *
 * The `Gantt` component plus the framework-agnostic engine types (re-exported
 * from `common/gantt`) so consumers can import the data model from one place:
 *
 * ```tsx
 * import { Gantt, sampleGantt, type GanttTask, type GanttLane } from "@cjlapao/ui-kit";
 * ```
 */

export { Gantt, mergeGanttLabels, GANTT_FORMATS } from "./Gantt";
export type {
  GanttProps,
  GanttVariant,
  GanttCorner,
  GanttPadding,
  GanttFormat,
} from "./Gantt";

// Re-export the engine's public types/values so the data model is one import.
export {
  sampleGantt,
  sampleGanttLanes,
  sampleGanttTasks,
  sampleGanttLinks,
  GANTT_ZOOM_PRESETS,
  GANTT_ZOOM_LADDER,
  GANTT_MIN_ZOOM,
  GANTT_MAX_ZOOM,
  GANTT_HOUR_PX_PER_DAY,
  GANTT_RUNG_HORIZONS,
  clampViewRange,
  effectiveViewHorizon,
  GANTT_CONTINUATION_STYLES,
  clipSegmentToWindow,
  offWindowSide,
  rungForZoom,
  zoomForRung,
  stepRung,
  DEFAULT_GANTT_LABELS,
  GANTT_STATUSES,
  deriveGanttStatus,
  GANTT_MOBILE_GROUPINGS,
  GANTT_MOBILE_DATE_SCOPES,
} from "../../../../common/gantt";
export type {
  GanttTask,
  GanttLink,
  GanttLane,
  GanttColumn,
  GanttSnap,
  GanttLabels,
  GanttDate,
  GanttTaskType,
  GanttLinkType,
  GanttZoom,
  GanttZoomTier,
  GanttRung,
  GanttRungId,
  GanttContinuationStyle,
  ClippedSegment,
  GanttStatus,
  GanttMobileGrouping,
  GanttMobileDateScope,
} from "../../../../common/gantt";
