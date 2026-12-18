/**
 * BacklogTableSkeleton — the loading placeholder for the whole card: the bars
 * that stand in for the header band, and a table shaped like the backlog.
 *
 * Two exports rather than one block, because the band's wrapper and the
 * `data-backlog-viewport` scroller stay in `BacklogTable` and are shared with
 * the real content. A single wrapper of the skeleton's own would sit between
 * them and the Panel body, and under `fullHeight` that extra div is where the
 * flex column and the `min-h-0 flex-1` maths would move to — the placeholder
 * would then have its own layout rules to get wrong.
 *
 * Presentational, and it takes its shape pre-resolved the way
 * `TaskBoardSkeleton` does — the real columns, the real widths, the real
 * density and indent — so it can hold a shape the table already agreed on.
 */

import React from "react";
import classNames from "classnames";
import { SkeletonBar } from "../Panel";
import { backlogColumnWidth, type BacklogColumn, type BacklogColumnId } from "./useBacklogColumns";

/**
 * The ink Panel's `SkeletonBar` carries. `SkeletonBar` bakes `rounded-full`
 * into its base, and its own doc notes that a competing utility beside it is
 * settled by emission order rather than by the caller — so the shapes that are
 * not pills take the ink directly instead of fighting that base.
 */
const INK = "bg-black/10 dark:bg-white/10";
/** A parent, two children, a parent, a child, a parent: the default view shows the tree. */
const DEPTHS = [0, 1, 1, 0, 1, 0] as const;
/** Table's rhythm — varying widths so a placeholder reads as content, not columns. */
const TITLE_WIDTHS = ["w-full", "w-5/6", "w-4/5", "w-3/4"] as const;
/** The real header labels differ in length, so the bars standing in for them do too. */
const HEADER_WIDTHS = ["w-16", "w-24", "w-14", "w-20", "w-12"] as const;

export interface BacklogTableSkeletonBandProps {
  showTitle: boolean;
  showSubtitle: boolean;
  showSearch: boolean;
  showFilters: boolean;
  showColumnSelector: boolean;
}

/**
 * The band's bars, dropped into the band the real content uses so the padding
 * and the rule are owned once. Heights answer the line boxes they replace —
 * `text-xl` is 28px, `text-xs` 16px — because the band's height is what the
 * table sits under, and a shorter band means the table jumps up to meet it.
 */
export const BacklogTableSkeletonBand: React.FC<BacklogTableSkeletonBandProps> = ({
  showTitle, showSubtitle, showSearch, showFilters, showColumnSelector,
}) => (<>
  {(showTitle || showSubtitle) && <div className="min-w-0 shrink">{showTitle && <span className={classNames("block h-7 w-40 rounded-full", INK)} />}{showSubtitle && <span className={classNames("mt-1 block h-4 w-24 rounded-full", INK)} />}</div>}
  <div className="min-w-0 flex-1" />
  {showSearch && <span className={classNames("block h-7 w-36 rounded-md", INK)} />}
  {showFilters && <><SkeletonBar height="h-6" className="w-24" /><SkeletonBar height="h-6" className="w-20" /></>}
  {showColumnSelector && <span className={classNames("block h-7 w-7 rounded-md", INK)} />}
</>);

export interface BacklogTableSkeletonTableProps {
  /** The visible columns, in order — a hidden one draws no bars for itself. */
  columns: readonly BacklogColumn[];
  /** Resolved widths, so a resized column keeps its size across the swap. */
  widths: Partial<Record<BacklogColumnId, number>>;
  /** `densityTokens.cell`, so placeholder rows carry the height real rows will. */
  cellClass: string;
  /** The sticky header's surface class, reused verbatim. */
  headerClass: string;
  stickyHeader?: boolean;
  grid?: boolean;
  rows: number;
  /** Pixels per hierarchy level — the value the real rows indent by. */
  indent: number;
  /** The drag handle is the one slot whose presence is conditional in real rows. */
  movable: boolean;
}

const skeletonCell = (id: BacklogColumnId, index: number, depth: number, props: { movable: boolean; indent: number }) => {
  switch (id) {
    case "item": return <div className="flex w-full min-w-0 items-center gap-2">
      {props.movable && <span className="h-5 w-4 shrink-0" />}
      <div className="flex min-w-0 flex-1 items-center gap-2" style={{ marginInlineStart: depth * props.indent }}>
        {/* The chevron slot stands empty: it reserves the rail the tree hangs off. */}
        <span className="h-5 w-5 shrink-0" />
        <span className={classNames("block h-5 w-5 shrink-0 rounded-sm", INK)} />
        <SkeletonBar height="h-3" className={classNames("min-w-0", TITLE_WIDTHS[index % TITLE_WIDTHS.length])} />
      </div>
    </div>;
    // Badges are pills and an avatar is a circle, which is what their bars are.
    case "state": return <SkeletonBar height="h-4" className="w-16" />;
    case "priority": return <SkeletonBar height="h-4" className="w-12" />;
    case "assignee": return <div className="flex min-w-0 items-center gap-2"><SkeletonBar height="h-6" className="w-6 shrink-0" /><SkeletonBar height="h-3" className="w-16" /></div>;
    case "iteration": return <SkeletonBar height="h-3" className="w-12" />;
  }
};

/**
 * The table's placeholder: the same `<colgroup>` as the real one, because
 * `<colgroup>` is how column widths are expressed here and a div version would
 * need its own width model — two owners of column widths is how a skeleton
 * starts disagreeing with the table it stands in for.
 */
export const BacklogTableSkeletonTable: React.FC<BacklogTableSkeletonTableProps> = ({
  columns, widths, cellClass, headerClass, stickyHeader, grid, rows, indent, movable,
}) => (
  <table data-backlog-skeleton aria-hidden="true" className="w-full min-w-full table-fixed border-collapse text-left animate-pulse motion-reduce:animate-none">
    <colgroup>{columns.map(column => <col key={column.id} style={{ width: backlogColumnWidth(column, widths) }} />)}</colgroup>
    <thead><tr className="border-b">{columns.map((column, index) => <th key={column.id} className={classNames("text-left", cellClass, stickyHeader && "sticky top-0 z-10", stickyHeader && headerClass, grid && index > 0 && "border-l border-neutral-200 dark:border-neutral-700")}><SkeletonBar height="h-3" className={HEADER_WIDTHS[index % HEADER_WIDTHS.length]} /></th>)}</tr></thead>
    {/* Row rules follow the table's default: a placeholder's striping is not what a reader checks. */}
    <tbody>{Array.from({ length: Math.max(1, rows) }, (_, index) => <tr key={index} className="border-b border-neutral-200 last:border-b-0 dark:border-neutral-700">{columns.map((column, columnIndex) => <td key={column.id} className={classNames("align-middle", cellClass, grid && columnIndex > 0 && "border-l border-neutral-200 dark:border-neutral-700", column.id === "item" && "overflow-hidden")}>{skeletonCell(column.id, index, DEPTHS[index % DEPTHS.length], { movable, indent })}</td>)}</tr>)}</tbody>
  </table>
);
