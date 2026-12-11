import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import classNames from "classnames";
import { getColorPaletteNames } from "../theme";
import { useSurfaceText } from "../contexts/SurfaceContext";
import { useIconRenderer } from "../contexts/IconContext";
import EmptyState from "./EmptyState";
import ScrollArea from "./ScrollArea";
import Button from "./Button";
import {
  ORIENTATIONS,
  hasTextColor,
  type ControlSize,
  type Orientation,
  type TrueColor,
} from "../theme/Theme";
import type { IconRenderer } from "../types/Icon";

export const MULTI_PROGRESS_ORIENTATIONS = ORIENTATIONS;
export type MultiProgressBarOrientation = Orientation;
export type MultiProgressBarLabelPosition = "start" | "end";

export interface MultiProgressBarSeries {
  key: string;
  label: string;
  labelClassName?: string;
  value: number;
  /** Accent for this segment. Omit to auto-assign from the theme palette. */
  tone?: TrueColor;
  /**
   * @deprecated Use `tone`. A raw class here cannot be dimmed or safelisted
   * with the rest, and callers were passing shades the palette never emits.
   */
  color?: string;
  /** Custom formatted value shown in the legend; falls back to `value`. */
  displayValue?: React.ReactNode;
  /** Icon shown in the legend instead of the colour dot. */
  icon?: Parameters<IconRenderer>[0];
}

export interface MultiProgressBarProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "color"> {
  /** Heading above the bar. */
  label?: string;
  labelClassName?: string;
  secondaryLabel?: React.ReactNode;
  secondaryLabelClassName?: string;
  totalLabel?: React.ReactNode;
  series: MultiProgressBarSeries[];

  /** Lower boundary of the range. @default 0 */
  min?: number;
  /** Upper boundary of the range. Falls back to `total`, then 100. */
  max?: number;
  /** @deprecated Use `max`. Kept so existing call sites keep working. */
  total?: number;

  /** @default "md" */
  size?: ControlSize;
  /**
   * Exact bar thickness in px, overriding the one `size` implies. Bar *width*
   * when vertical.
   */
  barSize?: number;
  /** @default "horizontal" */
  orientation?: MultiProgressBarOrientation;
  /** Track length for vertical bars. @default "200px" */
  height?: string | number;

  /** Where the legend sits relative to the bar. @default "end" */
  labelPosition?: MultiProgressBarLabelPosition;
  /** How the legend lays its rows out. @default "horizontal" */
  labelOrientation?: MultiProgressBarOrientation;
  /** Show the legend. @default true */
  showLabels?: boolean;
  /** @deprecated Use `showLabels={false}`. */
  hideLegend?: boolean;
  /** Show each segment's share as a percentage in the legend. @default false */
  showPercent?: boolean;
  /**
   * Legend rows rendered before Load more — and how many each click reveals.
   *
   * Off unless a positive number below `series.length`: a bar at or under the
   * cap renders every row exactly as it always did, with no scroll area and no
   * button. Past it the legend opens as a window the height of that first
   * page, and Load more — which sits outside the window, never inside it —
   * reveals the rest a page at a time without moving what is on screen.
   */
  maxVisibleLabels?: number;
  /** @default "Load more" */
  loadMoreLabel?: string;
  /** @default "Show less" */
  showLessLabel?: string;

  /** Accessible name for the meter. Falls back to `label`. */
  ariaLabel?: string;

  /** Show a skeleton shaped like the bar instead of the content. */
  loading?: boolean;
  /** Custom loading content, replacing the skeleton. */
  loadingState?: React.ReactNode;
  /** Show an error state in place of the content; a string is the message. */
  error?: React.ReactNode | null;
  /** Custom error content. */
  errorState?: React.ReactNode;
  /** Message shown when `series` is empty. @default "No items to display." */
  emptyMessage?: string;
  /** Custom empty content. */
  emptyState?: React.ReactNode;

  className?: string;
}

interface TooltipState {
  key: string;
  x: number;
  y: number;
}

const SIZE_TOKENS: Record<
  ControlSize,
  { track: number; label: string; meta: string; dot: string; dotActive: string }
> = {
  xs: { track: 6, label: "text-xs", meta: "text-[10px]", dot: "w-1.5 h-1.5", dotActive: "w-2 h-2" },
  sm: { track: 8, label: "text-xs", meta: "text-[11px]", dot: "w-2 h-2", dotActive: "w-2.5 h-2.5" },
  md: { track: 10, label: "text-sm", meta: "text-xs", dot: "w-2 h-2", dotActive: "w-3 h-3" },
  lg: { track: 12, label: "text-base", meta: "text-sm", dot: "w-2.5 h-2.5", dotActive: "w-3.5 h-3.5" },
  xl: { track: 16, label: "text-lg", meta: "text-base", dot: "w-3 h-3", dotActive: "w-4 h-4" },
};

const SKELETON =
  "animate-pulse bg-black/10 motion-reduce:animate-none dark:bg-white/10";

const toPx = (value: string | number): string =>
  typeof value === "number" ? `${value}px` : value;

/**
 * A stacked breakdown bar: one quantity split into labelled shares.
 *
 * This absorbed `MeterGroup`, which drew the same picture without the hover
 * behaviour. Everything that component could do — an explicit `min`/`max`
 * range, vertical orientation, legend placement and direction, per-item icons,
 * loading / error / empty states, and `role="meter"` semantics — lives here
 * now, alongside the segment dimming and cursor-tracking tooltip this one
 * already had.
 */
const MultiProgressBar: React.FC<MultiProgressBarProps> = ({
  label,
  labelClassName,
  secondaryLabel,
  secondaryLabelClassName,
  totalLabel,
  series,
  min = 0,
  max,
  total,
  size = "md",
  barSize,
  orientation = "horizontal",
  height = "200px",
  labelPosition = "end",
  labelOrientation = "horizontal",
  showLabels = true,
  hideLegend = false,
  showPercent = false,
  maxVisibleLabels,
  loadMoreLabel = "Load more",
  showLessLabel = "Show less",
  ariaLabel,
  loading = false,
  loadingState,
  error,
  errorState,
  emptyMessage = "No items to display.",
  emptyState,
  className,
  ...rest
}) => {
  const text = useSurfaceText();
  const renderIcon = useIconRenderer();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // The capped legend: how many rows are open, the height the first page
  // measured before anything capped it, and the two elements those numbers
  // are read from and written to.
  const [visibleCount, setVisibleCount] = useState<number>(maxVisibleLabels ?? 0);
  const [frozenMaxPx, setFrozenMaxPx] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const listId = useId();

  const tokens = SIZE_TOKENS[size] ?? SIZE_TOKENS.md;
  const thickness = barSize ?? tokens.track;
  const isVertical = orientation === "vertical";
  const legendVisible = showLabels && !hideLegend;

  const resolvedSeries = useMemo(() => {
    const palette = getColorPaletteNames(series.length);
    return series.map((s, i) => {
      const tone = s.tone ?? palette[i];
      return {
        ...s,
        // A raw `color` class still wins, so existing call sites keep working.
        fill: s.color ?? `bg-${tone}-500`,
        tint: `text-${tone}-600 dark:text-${tone}-400`,
      };
    });
  }, [series]);

  // `total` is the old name for the upper bound.
  const upper = max ?? total ?? 100;
  // A degenerate range would divide by zero; pin it to 1 so the share stays finite.
  const range = upper - min || 1;

  const sum = series.reduce(
    (acc, s) => acc + (Number.isFinite(s.value) ? s.value : 0),
    0,
  );

  const segments = useMemo(() => {
    const raw = resolvedSeries
      .filter((s) => s.value > 0)
      .map((s) => {
        const p = ((s.value - min) / range) * 100;
        return {
          ...s,
          pct: Math.max(0, Math.min(100, Number.isFinite(p) ? p : 0)),
        };
      });
    // Segments are stacked, so their shares cannot exceed the track. When the
    // values overflow the range, scale them down together rather than letting
    // the last ones fall off the end.
    const totalPct = raw.reduce((acc, s) => acc + s.pct, 0);
    const factor = totalPct > 100 ? 100 / totalPct : 1;
    return raw.map((s) => ({ ...s, pct: s.pct * factor }));
  }, [resolvedSeries, min, range]);

  /* ------------------------------------------------------- the capped legend */

  const totalRows = resolvedSeries.length;
  // Presence is the switch and the count decides: a cap the breakdown never
  // reaches is not a cap, and the legend renders bare, as it always has.
  const capped =
    maxVisibleLabels != null &&
    maxVisibleLabels > 0 &&
    totalRows > maxVisibleLabels;
  // The first page is owed its rows whatever `visibleCount` says. That state
  // lags a live cap change by a frame — the effect that re-folds it runs after
  // this render — and a legend reading that frame would be an empty list under
  // a control, with no height to measure either.
  const firstPage = Math.min(maxVisibleLabels ?? 0, totalRows);
  // `capped` gates the slice, so an uncapped bar is never clipped by a stale
  // count — a breakdown that grows from 10 series to 40 after mount shows 40.
  const shownCount = capped
    ? Math.min(Math.max(visibleCount, firstPage), totalRows)
    : totalRows;
  const hasMore = capped && shownCount < totalRows;

  // Re-cap when the caller moves the number live (a playground knob, a
  // setting): the slice snaps to the new first page and the window is measured
  // again from it. Growing `series` never re-folds what the reader revealed —
  // only the cap itself resets the page.
  const capRef = useRef(maxVisibleLabels);
  useEffect(() => {
    if (capRef.current === maxVisibleLabels) return;
    capRef.current = maxVisibleLabels;
    setVisibleCount(
      maxVisibleLabels != null && maxVisibleLabels > 0
        ? Math.min(maxVisibleLabels, totalRows)
        : totalRows,
    );
  }, [maxVisibleLabels, totalRows]);

  // Freeze the window at the natural height of the first page. The reading is
  // taken from layout, and only while the list is standing at exactly that
  // page: a frame still holding the wider page the reader had open would
  // freeze the window a row too tall, and a frame holding fewer rows than the
  // page — the one a live cap change goes through before the state below
  // catches up — would freeze it shut. Non-zero only, because an element that
  // is not laid out has no height worth caching. Revealed rows then scroll
  // inside that height instead of pushing the legend open, which is also why
  // clicking Load more moves nothing on screen.
  useLayoutEffect(() => {
    if (!capped) return;
    const node = listRef.current;
    if (!node || node.children.length !== firstPage) return;
    const height = node.offsetHeight;
    if (height > 0) setFrozenMaxPx(height);
  }, [capped, maxVisibleLabels, firstPage, shownCount]);

  const handleSegmentEnter = (key: string, e: React.MouseEvent) => {
    setHoveredKey(key);
    setTooltip({ key, x: e.clientX, y: e.clientY });
  };
  const handleSegmentMove = (key: string, e: React.MouseEvent) => {
    setTooltip({ key, x: e.clientX, y: e.clientY });
  };
  const handleSegmentLeave = () => {
    setHoveredKey(null);
    setTooltip(null);
  };

  const tooltipSegment = tooltip
    ? segments.find((s) => s.key === tooltip.key)
    : null;

  // A stacked bar is a breakdown of one quantity, so it is a `meter` — and the
  // value text names every slice, because the numbers otherwise exist only
  // inside a hover tooltip.
  const summary = segments
    .map((s) => `${s.label}: ${s.value} (${s.pct.toFixed(1)}%)`)
    .join(", ");

  // Only the open rows reach the DOM; the rest stay unread until Load more.
  const legendSeries = capped
    ? resolvedSeries.slice(0, shownCount)
    : resolvedSeries;

  const list = (
    <ol
      ref={listRef}
      id={capped ? listId : undefined}
      aria-label="Breakdown"
      className={classNames(
        "flex gap-x-4 gap-y-1.5",
        tokens.meta,
        labelOrientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
      )}
    >
      {legendSeries.map((s) => {
        const isActive = hoveredKey === s.key;
        const isDimmed = hoveredKey !== null && !isActive;
        const pct = segments.find((seg) => seg.key === s.key)?.pct ?? 0;

        return (
          <li
            key={s.key}
            className={classNames(
              "flex cursor-pointer select-none items-center gap-1.5 whitespace-nowrap",
              "transition-all duration-200",
              isActive ? text.heading : isDimmed ? "opacity-40" : text.muted,
            )}
            onMouseEnter={() => setHoveredKey(s.key)}
            onMouseLeave={() => setHoveredKey(null)}
          >
            {s.icon ? (
              <span className={classNames("flex items-center", s.tint)}>
                {renderIcon(s.icon, "sm")}
              </span>
            ) : (
              /* Dot — grows and glows on hover */
              <span
                aria-hidden="true"
                className={classNames(
                  "inline-block shrink-0 rounded-full transition-all duration-200",
                  s.fill,
                  isActive
                    ? classNames(tokens.dotActive, "shadow-md brightness-110")
                    : tokens.dot,
                  isDimmed && "opacity-30",
                )}
              />
            )}
            <span
              className={classNames(
                "font-semibold transition-colors duration-200",
                isActive ? text.heading : text.body,
              )}
            >
              {s.displayValue ?? s.value}
            </span>
            {s.label}
            {showPercent && (
              <span className={text.muted}>({Math.round(pct)}%)</span>
            )}
          </li>
        );
      })}
    </ol>
  );

  // Capped, the list gains a window and the control that empties it. The
  // button is a SIBLING of the scroll frame, so the frozen height stays the
  // rows' own: a four-row window plus a button, never three rows plus a
  // button. Uncapped, the list renders exactly as it always did — no wrapper,
  // no scroller, nothing measured.
  const legend =
    legendVisible &&
    (capped ? (
      <div className="flex flex-col gap-1.5">
        <ScrollArea
          variant="hover"
          horizontal={false}
          viewportRef={viewportRef}
          viewportClassName="overscroll-contain"
          style={
            frozenMaxPx != null ? { maxHeight: frozenMaxPx } : undefined
          }
        >
          {list}
        </ScrollArea>
        <div className="flex">
          <Button
            size="xs"
            variant="link"
            aria-expanded={!hasMore}
            aria-controls={listId}
            onClick={() => {
              if (hasMore) {
                // No scrollTop write here on purpose: the window is already
                // the height it will stay, so a reveal adds rows below the
                // fold and leaves the reading position exactly where it was.
                setVisibleCount((count) =>
                  Math.min(count + (maxVisibleLabels ?? 0), totalRows),
                );
                return;
              }
              // Folding back: the rows below the reader no longer exist, so a
              // stale offset would leave them staring at the tail of a page
              // they can already see.
              setVisibleCount(maxVisibleLabels ?? 0);
              if (viewportRef.current) viewportRef.current.scrollTop = 0;
            }}
          >
            {hasMore ? loadMoreLabel : showLessLabel}
          </Button>
        </div>
      </div>
    ) : (
      list
    ));

  const bar = (
    <div
      ref={barRef}
      className={classNames(
        "relative overflow-hidden rounded-full bg-black/10 shadow-inner dark:bg-white/10",
        isVertical ? "shrink-0" : "w-full",
      )}
      style={
        isVertical
          ? { width: thickness, height: toPx(height) }
          : { height: thickness }
      }
    >
      <div
        className={classNames(
          "flex h-full w-full",
          isVertical ? "flex-col" : "flex-row",
        )}
      >
        {segments.map((s) => {
          const isActive = hoveredKey === s.key;
          const isDimmed = hoveredKey !== null && !isActive;
          return (
            <div
              key={s.key}
              aria-hidden="true"
              data-meter-segment
              className={classNames(
                "shrink-0 grow-0 cursor-pointer transition-all duration-200 ease-out",
                isVertical ? "w-full" : "h-full",
                s.fill,
                isActive && "brightness-110",
                isDimmed && "opacity-25",
              )}
              style={
                isVertical ? { height: `${s.pct}%` } : { width: `${s.pct}%` }
              }
              onMouseEnter={(e) => handleSegmentEnter(s.key, e)}
              onMouseMove={(e) => handleSegmentMove(s.key, e)}
              onMouseLeave={handleSegmentLeave}
            />
          );
        })}
      </div>
    </div>
  );

  const skeletonChips = resolvedSeries.length > 0 && (
    <div
      className={classNames(
        "flex gap-2",
        labelOrientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
      )}
    >
      {resolvedSeries.map((s) => (
        <div key={s.key} className="flex items-center gap-1.5">
          <div className={classNames("h-2 w-2 rounded-full", SKELETON)} />
          <div className={classNames("h-3 w-20 rounded", SKELETON)} />
        </div>
      ))}
    </div>
  );

  const skeleton = (
    <div
      className={classNames(
        "flex gap-3",
        // Mirrors the content layout — legend on the cross axis.
        isVertical ? "flex-row items-center" : "flex-col items-stretch",
      )}
    >
      {labelPosition === "start" ? skeletonChips : null}
      <div
        className={classNames(
          "relative overflow-hidden rounded-full",
          SKELETON,
          isVertical ? "shrink-0" : "w-full",
        )}
        style={
          isVertical
            ? { width: thickness, height: toPx(height) }
            : { height: thickness }
        }
      />
      {labelPosition === "end" ? skeletonChips : null}
    </div>
  );

  const content = loading ? (
    (loadingState ?? skeleton)
  ) : error ? (
    (errorState ?? (
      <EmptyState
        variant="plain"
        icon="Error"
        iconColor="rose"
        title="Something went wrong"
        subtitle={
          typeof error === "string" ? error : "An unexpected error occurred."
        }
        showIcon
      />
    ))
  ) : series.length === 0 ? (
    (emptyState ?? (
      <EmptyState variant="plain" icon="ViewGrid" title={emptyMessage} showIcon />
    ))
  ) : (
    <div
      className={classNames(
        "flex gap-3",
        // The legend sits on the cross axis: a horizontal bar has it above or
        // below, a vertical bar has it to the side.
        isVertical ? "flex-row items-center" : "flex-col items-stretch",
        labelPosition === "start" &&
          (isVertical ? "flex-row-reverse" : "flex-col-reverse"),
      )}
    >
      {bar}
      {legend}
    </div>
  );

  const hasHeader =
    label != null || secondaryLabel != null || totalLabel != null;

  return (
    <div
      role="meter"
      aria-label={ariaLabel ?? label ?? "Breakdown"}
      aria-valuemin={min}
      aria-valuemax={upper}
      aria-valuenow={sum}
      aria-valuetext={summary || undefined}
      aria-busy={loading || undefined}
      data-orientation={orientation}
      className={classNames("w-full", className)}
      {...rest}
    >
      {hasHeader && (
        <div className="mb-2 flex items-start justify-between">
          <div className="flex flex-col">
            {label != null && (
              <span
                className={classNames(
                  tokens.label,
                  "font-semibold",
                  !hasTextColor(labelClassName) && text.heading,
                  labelClassName,
                )}
              >
                {label}
              </span>
            )}
            {secondaryLabel && (
              <span
                className={classNames(
                  tokens.meta,
                  "mt-0.5",
                  !hasTextColor(secondaryLabelClassName) && text.muted,
                  secondaryLabelClassName,
                )}
              >
                {secondaryLabel}
              </span>
            )}
          </div>
          {totalLabel && (
            <span
              className={classNames(tokens.meta, "font-medium", text.muted)}
            >
              {totalLabel}
            </span>
          )}
        </div>
      )}

      {content}

      {/* Tooltip — rendered in a portal so no ancestor overflow:hidden can clip it */}
      {tooltip &&
        tooltipSegment &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[9999]"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              transform: "translate(-50%, calc(-100% - 12px))",
            }}
          >
            <div className="whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-2 text-xs text-white shadow-xl ring-1 ring-black/10 dark:bg-white dark:text-neutral-900 dark:ring-black/5">
              <p className="font-semibold leading-tight">
                {tooltipSegment.label}
              </p>
              <p className="mt-0.5 text-neutral-400 dark:text-neutral-500">
                {tooltipSegment.displayValue ?? tooltipSegment.value}
                <span className="mx-1 opacity-40">·</span>
                {tooltipSegment.pct.toFixed(1)}%
              </p>
            </div>
            {/* Arrow */}
            <div className="absolute left-1/2 top-full -translate-x-1/2 border-x-[5px] border-t-[5px] border-x-transparent border-t-neutral-900 dark:border-t-white" />
          </div>,
          document.body,
        )}
    </div>
  );
};

MultiProgressBar.displayName = "MultiProgressBar";

export default MultiProgressBar;
