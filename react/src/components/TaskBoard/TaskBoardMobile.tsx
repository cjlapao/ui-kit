/**
 * TaskBoardMobile — the mobile rung's view (private — `TaskBoard` renders it
 * when `format` is `"mobile"`). Same data, different question: the board
 * answers *where is everything*, this answers *what is in this column*.
 *
 * The columns controller is a thumb's row of chips — each column a rounded
 * chip in its own colour, the selected one ringed and washed in it — a
 * column with nothing in it cedes the row, saving the thumb the trip. A
 * chevron pages the row while it overflows. Below it the selected
 * column's name and count, then its cards stacked exactly as the desktop
 * column stacks them: the same `TaskBoardBucket`, so the drop contract, the
 * keyboard and the collab ghosts ride the board's context with no mobile
 * branch of their own. The Add card footer keeps the desktop column's rules
 * (`onAddCard`, `canAddCard`, the cap).
 *
 * The chip row is a `tablist` with roving focus — arrows move both focus and
 * selection, and the selected chip scrolls itself into view. It is not
 * `Tabs`: the rungs here are variable-width, per-column-tinted and count-
 * bearing, which is the phone's anatomy, not a settings switch.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import classNames from "classnames";
import {
  columnCount,
  effectiveMaxItems,
  bucketKey,
  getTaskBoardColumnTokens,
  type TaskBoardCard as Card,
  type TaskBoardColumn as ColumnType,
} from "../../../../common/taskboard";
import { getSurfaceTriggerTokens } from "../../theme/Theme";
import { ScrollArea } from "../ScrollArea";
import { Add } from "../../icons/components/Add";
import { ChevronRight } from "../../icons/components/ChevronRight";
import { TaskBoardBucket } from "./TaskBoardBucket";
import { REFUSED_DROP, useTaskBoard } from "./context";
import { columnCountLabel } from "./TaskBoardColumn";

export interface TaskBoardMobileProps {
  /** Columns in view order (the edit-mode preview, like the desktop row). */
  columns: ColumnType[];
  /** Committed buckets — the feed reads these, not the drag preview. */
  buckets: Map<string, Card[]>;
  /** The live preview cards — what the counts read, so they move with a drag. */
  cards: Card[];
}

export const TaskBoardMobile: React.FC<TaskBoardMobileProps> = ({ columns, buckets, cards }) => {
  const { text, surface, color, wellSurface, columnCornerClass, onAddCard, canAddCard, boardMaxItems, dropTarget } =
    useTaskBoard();
  const rowRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef(new Map<string, HTMLButtonElement>());
  const groupId = React.useId();

  // Which column the screen shows — internal like the Gantt rung's controls.
  // The first column at mount; if the active one disappears from the data,
  // selection re-parks on the first rather than showing nothing.
  const [activeId, setActiveId] = useState<string | undefined>(columns[0]?.id);
  // A column with nothing in it has nothing to answer — its chip cedes the
  // row. Visibility reads the committed buckets, not the drag preview, so a
  // card mid-flight never blinks its column out from under the thumb; the
  // counts on the chips that stay still ride the preview.
  const visible = columns.filter((c) => (buckets.get(bucketKey(c.id, null))?.length ?? 0) > 0);
  // When the shown column empties (its chip is gone), selection re-parks on
  // the first column that still has something; when nothing has anything,
  // the feed keeps showing the active column so its Add card footer — the
  // only way back — stays on screen.
  const active =
    (visible.length && (visible.find((c) => c.id === activeId) ?? visible[0])) ||
    columns.find((c) => c.id === activeId) ||
    columns[0];
  useEffect(() => {
    if (!visible.length) return;
    if (!activeId || !visible.some((c) => c.id === activeId)) setActiveId(visible[0].id);
  }, [visible, activeId]);

  // Does the chip row overflow, and is its end in sight? The chevron cue
  // exists only while there is more to the right.
  const [paged, setPaged] = useState({ overflow: false, end: true });
  const measure = useCallback(() => {
    const el = rowRef.current?.querySelector<HTMLElement>('[data-slot="scrollarea-viewport"]');
    if (!el) return;
    const rest = el.scrollWidth - el.clientWidth;
    setPaged({ overflow: rest > 1, end: rest - el.scrollLeft <= 1 });
  }, []);
  useEffect(() => {
    const el = rowRef.current?.querySelector<HTMLElement>('[data-slot="scrollarea-viewport"]');
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure, columns.length]);

  // The selected chip stays under the thumb's eye when arrows move it.
  const select = useCallback((id: string) => {
    setActiveId(id);
    // jsdom has no scrollIntoView; the optional call keeps the tests honest
    // about the selection without faking a scroller.
    chipRefs.current.get(id)?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "Home" ? -index : e.key === "End" ? visible.length - 1 - index : 0;
    if (!step && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next = visible[Math.min(visible.length - 1, Math.max(0, index + step))];
    if (next) select(next.id);
  };

  if (!active) return null;

  const max = effectiveMaxItems(active, boardMaxItems);
  const count = columnCount(cards, active.id);
  const full = max !== undefined && count >= max;
  const addable = canAddCard?.({ column: active.id, lane: null }) !== false;
  const bucketCards = buckets.get(bucketKey(active.id, null)) ?? [];
  // A refused drop paints the well, not a band between cards — same rule as
  // the desktop column. (The bucket marks its own refusal line; the well is
  // the block the reader sees.)
  const refused = Boolean(dropTarget && !dropTarget.valid && dropTarget.bucket === bucketKey(active.id, null));
  const trigger = getSurfaceTriggerTokens(color);

  return (
    <div data-taskboard-mobile className="flex min-h-0 flex-1 flex-col">
      {/* ── The columns controller — chips in the column's colour, the ›
          cue only while the row has more to the right. ── */}
      <div ref={rowRef} className="relative shrink-0">
        <ScrollArea
          data-taskboard-chips
          variant="hidden"
          tabIndex={-1}
          className="min-h-0"
          // ScrollArea's content box is display:table — it shrink-wraps to
          // the chip row's own width, which is exactly the overflow the
          // chevron cue measures. The row itself is the flex.
          contentClassName="px-3 py-2"
        >
          <div role="tablist" aria-label={text("columns")} className="flex w-max items-center gap-2">
            {visible.map((col, index) => {
              const selected = col.id === active.id;
              const colMax = effectiveMaxItems(col, boardMaxItems);
              const colCount = columnCount(cards, col.id);
              const tokens = getTaskBoardColumnTokens(col.color ?? color);
              return (
                <button
                  key={col.id}
                  type="button"
                  role="tab"
                  id={`${groupId}-tab-${col.id}`}
                  aria-selected={selected}
                  aria-controls={`${groupId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  data-column-chip={col.id}
                  data-active={selected || undefined}
                  ref={(el) => {
                    if (el) chipRefs.current.set(col.id, el);
                    else chipRefs.current.delete(col.id);
                  }}
                  title={col.wipLimit !== undefined ? text("wip", { count: colCount, limit: col.wipLimit }) : undefined}
                  onClick={() => select(col.id)}
                  onKeyDown={(e) => onKeyDown(e, index)}
                  className={classNames(
                    "shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm ring-1 ring-inset transition-colors motion-reduce:transition-none",
                    selected
                      ? classNames(tokens.chip, "font-semibold", surface.heading)
                      : classNames(tokens.chipIdle, surface.muted),
                    trigger.hover,
                    trigger.focusRing,
                  )}
                >
                  {col.title}
                  <span className={classNames("ml-1.5", selected ? surface.muted : undefined)}>
                    {columnCountLabel(colCount, colMax)}
                  </span>
                </button>
              );
            })}
          </div>
        </ScrollArea>
        {paged.overflow && !paged.end && (
          // A cue, not a control — touch and keys page the row themselves
          // (the tabs scroll themselves into view), so it stays out of the
          // tab ring and out of the name.
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            data-chips-more
            onClick={() => {
              const el = rowRef.current?.querySelector<HTMLElement>('[data-slot="scrollarea-viewport"]');
              el?.scrollBy({ left: el.clientWidth * 0.8, behavior: "smooth" });
            }}
            className={classNames(
              "absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-1 shadow ring-1 ring-black/10 dark:ring-white/15",
              surface.translucent ? "bg-white/90 dark:bg-neutral-900/90" : wellSurface,
              surface.muted,
            )}
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* ── The visible column — name, count, its cards as the desktop
          stacks them, and the Add card footer under the same rules. ── */}
      <div className="flex items-baseline gap-2 px-3 pb-1">
        <span className={classNames("truncate text-sm font-semibold select-none", surface.heading)}>
          {active.title}
        </span>
        <span data-column-count className={classNames("text-xs", surface.muted)}>
          {text("cardCount", { count })}
        </span>
      </div>
      <div
        data-column-id={active.id}
        data-column-target={active.id}
        data-drop-zone
        className={classNames(
          "mx-3 mb-3 flex min-h-0 flex-1 flex-col rounded-lg",
          columnCornerClass,
          wellSurface,
          refused && REFUSED_DROP,
        )}
      >
        <ScrollArea
          data-taskboard-scroll
          variant="hidden"
          horizontal={false}
          tabIndex={-1}
          className="min-h-0 flex-1"
          contentClassName="px-2 pt-2 pb-2"
        >
          <div
            role="tabpanel"
            id={`${groupId}-panel`}
            aria-labelledby={`${groupId}-tab-${active.id}`}
            className="flex min-h-full flex-col"
          >
            {bucketCards.length === 0 ? (
              <p className={classNames("py-6 text-center text-sm", surface.muted)}>{text("empty")}</p>
            ) : (
              <TaskBoardBucket
                column={active.id}
                lane={null}
                cards={bucketCards}
                label={`${active.title}, ${text("cardCount", { count: bucketCards.length })}`}
              />
            )}
          </div>
        </ScrollArea>
        {onAddCard && addable && !full && (
          <button
            type="button"
            onClick={() => onAddCard({ column: active.id, lane: null })}
            className={classNames(
              "mx-2 mb-2 flex items-center justify-center gap-1 rounded-lg py-1.5 text-sm",
              surface.muted,
              trigger.hover,
              trigger.focusRing,
            )}
          >
            <Add className="h-3.5 w-3.5" aria-hidden="true" />
            {text("addCard")}
          </button>
        )}
      </div>
    </div>
  );
};

TaskBoardMobile.displayName = "TaskBoardMobile";

/** Skeleton twin of `TaskBoardSkeleton` — same shimmer, phone-shaped:
 *  a chip strip, the column line, and card blocks in the well. */
export const TaskBoardMobileSkeleton: React.FC = () => (
  <div data-taskboard-skeleton aria-hidden="true" className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3">
    <div className="flex gap-2">
      {[24, 20, 28].map((w, i) => (
        <div
          key={i}
          style={{ width: w * 4 }}
          className="h-7 shrink-0 animate-pulse rounded-full bg-black/10 motion-reduce:animate-none dark:bg-neutral-100/10"
        />
      ))}
    </div>
    <div className="h-3.5 w-24 animate-pulse rounded bg-black/10 motion-reduce:animate-none dark:bg-neutral-100/10" />
    {[72, 96, 64].map((h, i) => (
      <div
        key={i}
        style={{ height: h }}
        className="animate-pulse rounded-lg bg-black/[0.06] motion-reduce:animate-none dark:bg-neutral-100/[0.08]"
      />
    ))}
  </div>
);
