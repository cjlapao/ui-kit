import { getSurfaceAccentColor } from "../theme/Theme";
import type { SurfaceTone } from "../theme/Theme";
import type { SurfaceTransparency } from "../theme/Theme";
import React, {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import classNames from "classnames";
import Button from "./Button";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll";
import { useScrollOverflow } from "../hooks/useScrollOverflow";
import Panel from "./Panel";
import { ScrollArea, type ScrollAreaVariant } from "./ScrollArea";
import Spinner from "./Spinner";
import { useSurfaceText } from "../contexts/SurfaceContext";
import {
  DEFAULT_SURFACE_CORNER,
  getSurfacePaddingClass,
} from "../theme/Theme";
import type { ControlSize, PlainSurfaceVariant, TrueColor } from "../theme/Theme";
import type {
  PanelCorner,
  PanelPadding,
  PanelSpecularMode,
} from "./Panel";
import type { GlassOpacity, GlassVibrancy } from "../theme/glass";

/** Every container surface, plus `plain` for use inside a card that exists. */
export type InfiniteScrollPanelVariant = PlainSurfaceVariant;

/**
 * How the items are arranged.
 *
 * - `list`    — one column, reading order preserved
 * - `grid`    — responsive columns, reading order preserved (left to right)
 * - `masonry` — responsive columns, rows spanned to the item's height
 * - `columns` — balanced columns filled top-to-bottom, so reading order runs
 *               *down* each column rather than across
 *
 * Replaces the `masonry` / `useFixedColumns` boolean pair, which could express
 * four states of which only three meant anything and hid the reading-order
 * trade-off behind a name that did not mention it.
 */
export type InfiniteScrollLayout = "list" | "grid" | "masonry" | "columns";

const GAP_CLASSES: Record<ControlSize, string> = {
  xs: "gap-1.5",
  sm: "gap-2.5",
  md: "gap-4",
  lg: "gap-6",
  xl: "gap-8",
};

/** Grid row unit for the masonry span maths. */
const MASONRY_ROW_PX = 8;

export interface InfiniteScrollPanelProps<T> {
  items: T[];
  /** True while the *first* page is loading. */
  isLoading?: boolean;
  hasMore: boolean;
  /**
   * Awaited when more items are needed. Rejections are surfaced as a retry
   * state rather than swallowed into the console.
   */
  onLoadMore: () => Promise<void>;
  renderItem: (item: T, index: number) => React.ReactNode;
  /**
   * Stable key per item. Defaults to the index, which is safe only while the
   * list is append-only.
   */
  getItemKey?: (item: T, index: number) => React.Key;

  // ── Layout ────────────────────────────────────────────────────────────────
  /** @default "masonry" */
  layout?: InfiniteScrollLayout;
  /** Narrowest a column may get before the count drops. @default 300 */
  minColumnWidth?: number;
  maxColumns?: number;
  /** Explicit `grid-template-columns`, overriding the computed one. */
  columnTemplate?: string;
  /** Space between items. @default "md" */
  gap?: ControlSize;

  // ── Fetching ──────────────────────────────────────────────────────────────
  /**
   * How far below the viewport the sentinel is observed, in pixels. Used to be
   * `threshold`, which was multiplied by a magic 50 *and* reused as an item
   * count — two different meanings for one prop.
   * @default 320
   */
  rootMargin?: number;
  /**
   * Keep fetching until at least this many items are loaded, so a short first
   * page still fills the panel. @default 0
   */
  minItems?: number;

  // ── States ────────────────────────────────────────────────────────────────
  loadingComponent?: React.ReactNode;
  emptyComponent?: React.ReactNode;
  /** Shown once `hasMore` is false, there is something to show, and the
   * content overflows the scroll area (see `showEndMarker`). */
  endComponent?: React.ReactNode;
  /** Copy for the built-in end marker. @default "You have reached the end" */
  endMessage?: React.ReactNode;
  /**
   * Render the end-of-list marker at all. It only appears once the content
   * actually overflows the scroll area — a list that fits on one page just
   * ends; `false` switches the marker (built-in and `endComponent`) off even
   * then. @default true
   */
  showEndMarker?: boolean;
  /** Copy for the built-in empty state. @default "No items found" */
  emptyMessage?: React.ReactNode;
  /** Called when `onLoadMore` rejects, in addition to the retry state. */
  onError?: (error: unknown) => void;

  // ── Surface ───────────────────────────────────────────────────────────────
  /** @default "plain" — this is usually dropped into a card the app owns. */
  variant?: InfiniteScrollPanelVariant;
  tone?: SurfaceTone;
  corner?: PanelCorner;
  padding?: PanelPadding;
  glassOpacity?: GlassOpacity;
  transparency?: SurfaceTransparency;
  vibrancy?: GlassVibrancy;
  specularMode?: PanelSpecularMode;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /** Fixed height for the scroll area. Otherwise it fills its parent. */
  height?: number | string;
  /**
   * Floor for the scroll area's height, so one page — or none — still fills
   * it and the area keeps its presence.
   */
  minHeight?: number | string;
  className?: string;
  /** Class for the scrolling element itself. */
  bodyClassName?: string;
  /**
   * Reserve the `ScrollArea` overlay bar's 10px lane on the content's right
   * edge. A caller whose rows already trail their own ≥10px inset — or that
   * deliberately bleeds them edge-to-edge, like the Gantt mobile card feed —
   * refunds it with `false` so the content keeps an equal inset on both
   * edges and the thumb floats over the trailing inset instead of stacking a
   * second lane beside it. See `ScrollArea`'s `gutter`. @default true
   */
  gutter?: boolean;
  /**
   * Bar visibility for the region's overlay scrollbars. A touch-first
   * surface — a phone feed — has no use for a thumb it never grabs:
   * wheel and touch scroll the content either way, and a thumb floating
   * over the rows' right edge only reads as smudge. `@default "auto"`
   * (the `ScrollArea` default: macOS-style, visible on hover/scroll).
   */
  scrollbarVariant?: ScrollAreaVariant;
}

interface ScrollBodyProps<T>
  extends Omit<
    InfiniteScrollPanelProps<T>,
    "variant" | "corner" | "glassOpacity" | "vibrancy" | "specularMode" | "className"
  > {
  tone: TrueColor;
}

/**
 * Split out so it can read the surface context `Panel` publishes — a component
 * cannot consume a provider it renders itself.
 */
function ScrollBody<T>({
  items,
  isLoading = false,
  hasMore,
  onLoadMore,
  renderItem,
  getItemKey,
  layout = "masonry",
  minColumnWidth = 300,
  maxColumns,
  columnTemplate,
  gap = "md",
  rootMargin = 320,
  minItems = 0,
  loadingComponent,
  emptyComponent,
  endComponent,
  endMessage = "You have reached the end",
  showEndMarker = true,
  emptyMessage = "No items found",
  onError,
  tone,
  padding = "none",
  height,
  minHeight,
  bodyClassName,
  gutter = true,
  scrollbarVariant,
}: ScrollBodyProps<T>) {
  const surface = useSurfaceText();

  const [columnCount, setColumnCount] = useState(1);

  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);

  const { error, busy, loadMore } = useInfiniteScroll({
    rootRef: containerRef, sentinelRef, hasMore, onLoadMore, isLoading,
    itemCount: items.length, minItems, rootMargin, onError,
  });

  // The end marker answers "is there more than a page to scroll?", so a short
  // list that never scrolls simply ends. The marker's own box is excluded from
  // the measurement, so showing it cannot be what made it worth showing.
  const overflow = useScrollOverflow(containerRef, {
    excludeRef: footerRef,
    deps: [items, hasMore, error, busy, columnCount, layout],
  });

  // ── Columns ───────────────────────────────────────────────────────────────
  const usesColumns = layout !== "list";

  useLayoutEffect(() => {
    if (!usesColumns) {
      setColumnCount(1);
      return undefined;
    }
    const element = containerRef.current;
    if (!element) return undefined;

    const measure = () => {
      const gapPx = 16;
      const available = element.clientWidth;
      const fits = Math.max(
        1,
        Math.floor((available + gapPx) / (minColumnWidth + gapPx)),
      );
      setColumnCount(maxColumns ? Math.min(fits, maxColumns) : fits);
    };

    measure();
    // A ResizeObserver on the panel, not a window resize listener: the panel
    // is often in a resizable split and the window never changes size.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [usesColumns, minColumnWidth, maxColumns]);

  // ── Masonry spans ─────────────────────────────────────────────────────────
  const recomputeSpans = useCallback(() => {
    if (layout !== "masonry") return;
    const grid = gridRef.current;
    if (!grid) return;
    const rowGap = parseFloat(window.getComputedStyle(grid).rowGap || "0");
    for (const element of itemRefs.current) {
      if (!element) continue;
      const span = Math.max(
        1,
        Math.ceil(
          (element.getBoundingClientRect().height + rowGap) /
            (MASONRY_ROW_PX + rowGap),
        ),
      );
      const next = `span ${span}`;
      if (element.style.gridRowEnd !== next) element.style.gridRowEnd = next;
    }
  }, [layout]);

  useLayoutEffect(() => {
    // Stale refs when the list shrinks would otherwise be measured forever.
    itemRefs.current.length = items.length;
    if (layout !== "masonry") return undefined;

    recomputeSpans();
    const observer = new ResizeObserver(recomputeSpans);
    for (const element of itemRefs.current) {
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [items, layout, recomputeSpans]);

  // ── Layout classes ────────────────────────────────────────────────────────
  const gridStyle = useMemo<React.CSSProperties>(() => {
    if (!usesColumns) return {};
    if (columnTemplate) return { gridTemplateColumns: columnTemplate };
    // Inline, not `grid-cols-{n}` classes: the old version had a hand-written
    // ladder that stopped at 5, so a sixth column silently became one column.
    return {
      gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
      ...(layout === "masonry"
        ? { gridAutoRows: `${MASONRY_ROW_PX}px` }
        : {}),
    };
  }, [usesColumns, columnTemplate, columnCount, layout]);

  /** Balanced buckets, filled top-to-bottom within each column. */
  const buckets = useMemo(() => {
    if (layout !== "columns") return [];
    return Array.from({ length: columnCount }, (_, column) =>
      items
        .map((item, index) => ({ item, index }))
        .filter(({ index }) => index % columnCount === column),
    );
  }, [layout, items, columnCount]);

  const gapClass = GAP_CLASSES[gap] ?? GAP_CLASSES.md;

  const body = (() => {
    if (items.length === 0) {
      if (isLoading) {
        return (
          <div className="flex min-h-40 items-center justify-center p-8">
            {loadingComponent ?? <Spinner color={tone} size="lg" variant="segments" />}
          </div>
        );
      }
      return (
        emptyComponent ?? (
          <div
            className={classNames(
              "flex min-h-40 items-center justify-center p-12 text-center text-sm",
              surface.muted,
            )}
          >
            {emptyMessage}
          </div>
        )
      );
    }

    if (layout === "columns") {
      return (
        <div className={classNames("grid", gapClass)} style={gridStyle}>
          {buckets.map((bucket, column) => (
            <div key={column} className={classNames("flex flex-col", gapClass)}>
              {bucket.map(({ item, index }) => (
                <div key={getItemKey?.(item, index) ?? index}>
                  {renderItem(item, index)}
                </div>
              ))}
            </div>
          ))}
        </div>
      );
    }

    return (
      <div
        ref={gridRef}
        className={classNames(
          layout === "list" ? "flex flex-col" : "grid items-start",
          gapClass,
        )}
        style={gridStyle}
      >
        {items.map((item, index) => (
          <div
            key={getItemKey?.(item, index) ?? index}
            ref={(element) => {
              itemRefs.current[index] = element;
            }}
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    );
  })();

  const footer = (() => {
    if (error) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="text-sm text-rose-600 dark:text-rose-400">
            Could not load more items.
          </span>
          <Button
            size="sm"
            variant="outline"
            color={tone}
            leadingIcon="Refresh"
            onClick={() => {
              void loadMore();
            }}
          >
            Try again
          </Button>
        </div>
      );
    }

    if (hasMore) {
      return (
        <div className="flex items-center justify-center p-8">
          {loadingComponent ?? (
            <div className="flex flex-col items-center justify-center gap-3">
              <Spinner color={tone} size="lg" variant="segments" thickness="thick" />
              <span className={classNames("text-sm", surface.muted)}>
                Loading more...
              </span>
            </div>
          )}
        </div>
      );
    }

    if (items.length === 0) return null;
    if (!showEndMarker || !overflow) return null;

    // The list used to just stop, with no signal that it was finished — but
    // only once there was actually something to finish: a list that fits on
    // one page has no end of scrolling to announce.
    return (
      <div ref={footerRef}>
        {endComponent ?? (
          <div
            className={classNames(
              "flex items-center justify-center p-6 text-center text-xs",
              surface.muted,
            )}
          >
            {endMessage}
          </div>
        )}
      </div>
    );
  })();

  // The `ScrollArea` is the scroller — the kit's own scrollbars, not the
  // browser's (the old `scrollbar-thin` classes belonged to a plugin this
  // kit never installed, so the bar was always the platform default). The
  // hook watches the *viewport* element, so `viewportRef` is what the
  // IntersectionObserver and the reset-to-top both need.
  return (
    <ScrollArea
      viewportRef={containerRef}
      horizontal={false}
      gutter={gutter}
      variant={scrollbarVariant}
      className={classNames("h-full min-h-0", bodyClassName)}
      viewportClassName={classNames(
        "flex flex-col",
        // The inset lives on the scrolling element, not on the Panel around
        // it, so the scrollbar reaches the card's edge.
        getSurfacePaddingClass(padding),
      )}
      // The content wrapper is the ScrollArea's measurement box; it must not
      // participate in the flex column, so it stacks its children as blocks.
      contentClassName="block!"
      style={
        height === undefined && minHeight === undefined
          ? undefined
          : { height, minHeight }
      }
      aria-busy={busy}
    >
      {body}
      {/* Always rendered while more may arrive, so the observer has something
          to watch even before the first scroll. */}
      {(hasMore || Boolean(error)) && <div ref={sentinelRef} aria-hidden="true" />}
      {footer}
    </ScrollArea>
  );
}

export function InfiniteScrollPanel<T>({
  variant = "plain",
  tone: surfaceTone = "none",
  corner = DEFAULT_SURFACE_CORNER,
  padding = "none",
  glassOpacity,
  transparency,
  vibrancy,
  specularMode,
  raisedSurface = false,
  className,
  ...rest
}: InfiniteScrollPanelProps<T>) {
  const tone = getSurfaceAccentColor(surfaceTone);
  const body = <ScrollBody<T> tone={tone} padding={padding} {...rest} />;

  if (variant === "plain") {
    return <div className={classNames("h-full min-h-0", className)}>{body}</div>;
  }

  return (
    <Panel
      variant={variant}
      tone={surfaceTone}
      corner={corner}
      glassOpacity={glassOpacity}
        transparency={transparency}
      vibrancy={vibrancy}
      specularMode={specularMode}
      raisedSurface={raisedSurface}
      // No inset here: the scrolling body owns it, so its scrollbar reaches
      // the card's edge.
      padding="none"
      // The panel does not scroll; the body inside it does.
      scrollable={false}
      className={className}
    >
      {body}
    </Panel>
  );
}

export default InfiniteScrollPanel;
