import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { TableLoaderType, TableProps } from "../Table";
import classNames from "classnames";
import Panel from "../Panel";
import IconButton from "../IconButton";
import { type MenuItem } from "../Menu";
import Checkbox from "../Checkbox";
import { useKitT } from "../../i18n";
import Badge from "../Badge";
import UserAvatar from "../UserAvatar";
import FilterBar, { type FilterBarFilter, type FilterBarValue, type FilterBarProps } from "../FilterBar";
import type { SearchBarProps } from "../SearchBar";
import Popover, { type PopoverProps } from "../Popover";
import { useIconRenderer } from "../../contexts/IconContext";
import { getBadgeColorClasses, getSurfaceTextTokens, getTableDensityTokens, isGlassSurface, NEUTRAL_TONES, type TrueColor } from "../../theme/Theme";
import { DEFAULT_BACKLOG_SCHEMA, moveBacklogItem, BACKLOG_PRIORITIES, BACKLOG_PRIORITY_LABELS, BACKLOG_PRIORITY_TONES, type BacklogItem, type BacklogItemAction, type BacklogSchema } from "./model";
import { useBacklogDrag, type BacklogDrop, type BacklogRow } from "./useBacklogDrag";
import { BACKLOG_COLUMNS, backlogColumnWidth, useBacklogColumns, type BacklogColumnId } from "./useBacklogColumns";
import BacklogRowActions, { type BacklogRowMenuProps } from "./BacklogRowActions";
import { BacklogTableSkeletonBand, BacklogTableSkeletonTable } from "./BacklogTableSkeleton";
import type { IconButtonProps } from "../IconButton";

/** FilterBar options. Search callbacks are composed with the backlog's own search. */
export type BacklogFilterBarProps = Omit<Partial<FilterBarProps>, "searchProps"> & { searchProps?: Partial<SearchBarProps> };

/** Menu presentation and callbacks; item contents and disclosure are owned by the backlog. */
export type BacklogItemMenuProps = BacklogRowMenuProps;

export interface BacklogTableProps extends Pick<TableProps<BacklogItem>, "variant" | "density" | "tone" | "color" | "corner" | "striped" | "bordered" | "noBorders" | "hoverable" | "stickyHeader" | "resizableColumns"> {
  /** Nested items with globally unique IDs. The consumer owns the hierarchy. */
  items: BacklogItem[];
  schema?: BacklogSchema;
  title?: string;
  subtitle?: string;
  showTitle?: boolean;
  showSubtitle?: boolean;
  showSearch?: boolean;
  showFilter?: boolean;
  showColumnSelector?: boolean;
  /** Fill a height-constrained parent and scroll the table body. @default false */
  fullHeight?: boolean;
  /** Configure the embedded FilterBar. Additional filters can be handled in onChange. */
  filterBarProps?: BacklogFilterBarProps;
  /** Show item IDs beside their type labels. @default false */
  showItemIds?: boolean;
  /** Show item type labels beside their titles. @default false */
  showItemType?: boolean;
  /** Enable the per-item action menu. @default false */
  showItemMenu?: boolean;
  /** Override menu appearance, layout, and callbacks. */
  itemMenuProps?: BacklogItemMenuProps;
  /** Provide menu entries for each work item. */
  getItemMenu?: (item: BacklogItem) => MenuItem[];
  /** Handle a selected menu entry together with its work item. */
  onItemMenuSelect?: (action: MenuItem, item: BacklogItem) => void;
  /**
   * Provide the quick actions a row shows beside its kebab. No callback, or an
   * empty array, renders no cluster at all — the array owns the visibility, the
   * way `onItemsChange` owns the drag handle.
   */
  getItemActions?: (item: BacklogItem) => BacklogItemAction[];
  /** Handle a quick action together with its work item. */
  onItemActionSelect?: (action: BacklogItemAction, item: BacklogItem) => void;
  /** Defaults every quick action's IconButton shares; an action's own `triggerProps` win. */
  itemActionProps?: Omit<IconButtonProps, "icon" | "onClick" | "aria-label" | "tooltip">;
  /** Show the type's icon in its colored badge. @default true */
  showTypeIcons?: boolean;
  /** Enable popovers supplied by an item or renderItemPopover. @default true */
  showItemPopovers?: boolean;
  /** Compute content per item; when supplied, takes precedence over item.popover. */
  renderItemPopover?: (item: BacklogItem) => ReactNode;
  popoverPlacement?: PopoverProps["placement"];
  /** Delay before opening an item preview on hover or focus, in milliseconds. @default 1000 */
  popoverDelay?: number;
  /** Item activation is independent of its hover preview. */
  onItemClick?: (item: BacklogItem) => void;
  /** Enables moving; persist or store the returned hierarchy in the consumer. */
  onItemsChange?: (items: BacklogItem[], move: { itemId: string; parentId: string | null; index: number }) => void;
  defaultExpandedIds?: string[];
  /**
   * The backlog is being fetched. Under the default `loaderType` the whole
   * interior — header band, column headers and rows — becomes a placeholder
   * shaped like this table: the filter bar's chips, facets and result count are
   * all derived from the data in flight, so leaving them live would offer
   * controls whose numbers are about to be wrong. Under `"spinner"` or
   * `"progress"` the rows stay on screen under a `Panel` overlay, which is what
   * a refresh that must not pull the reader's data out from under them is for.
   * `filterBarProps.loading` means something narrower — the facets themselves
   * are fetching — and is untouched by this; set both and the skeleton wins,
   * because the filter bar is not rendered at all.
   * @default false
   */
  loading?: boolean;
  /**
   * How `loading` is shown, matching `Panel` and `Table`: a `"skeleton"` of
   * pulsing bars shaped like the backlog, or a `"spinner"` or `"progress"`
   * overlay over the rows that are still on screen.
   * @default "skeleton"
   */
  loaderType?: TableLoaderType;
  /** Determinate value for `loaderType="progress"`, 0–100. */
  loaderProgress?: number;
  /** Announced while loading. The skeleton itself is decoration and says nothing. */
  loadingMessage?: string;
  /** Rows drawn by `loaderType="skeleton"`. @default 6 */
  skeletonRows?: number;
  className?: string;
}

type Row = BacklogRow;
// One disclosure slot plus the row's 8px gap: the next level's chevron
// lands directly beneath its parent's type icon.
const TREE_INDENT = 28;
const UNASSIGNED = "unassigned";
const assigneeKey = (item: BacklogItem) => item.assignee?.name ? `name:${item.assignee.name}` : UNASSIGNED;

export default function BacklogTable({ items, schema = DEFAULT_BACKLOG_SCHEMA, title = "Backlog", subtitle, showTitle = true, showSubtitle = true, showSearch = true, showFilter = true, showColumnSelector = true, fullHeight = false, filterBarProps, showItemIds = false, showItemType = false, showItemMenu = false, itemMenuProps, getItemMenu, onItemMenuSelect, getItemActions, onItemActionSelect, itemActionProps, showTypeIcons = true, showItemPopovers = true, renderItemPopover, popoverPlacement = "auto", popoverDelay = 1000, onItemClick, variant = "outlined", density = "compact", tone, color, corner, striped, bordered, noBorders, hoverable = true, stickyHeader, resizableColumns, onItemsChange, defaultExpandedIds = [], loading = false, loaderType = "skeleton", loaderProgress, loadingMessage, skeletonRows = 6, className }: BacklogTableProps) {
  const [expanded, setExpanded] = useState(() => new Set(defaultExpandedIds));
  const [query, setQuery] = useState(() => filterBarProps?.searchProps?.initialValue ?? "");
  const [uncontrolledFilters, setFilters] = useState<FilterBarValue>(() => filterBarProps?.defaultValue ?? {});
  const filters = filterBarProps?.value ?? uncontrolledFilters;
  const searchVisible = filterBarProps?.showSearch ?? showSearch;
  const searchCallbacks = useRef(filterBarProps?.searchProps);
  searchCallbacks.current = filterBarProps?.searchProps;
  const handleSearch = useCallback<NonNullable<SearchBarProps["onSearch"]>>((value, signal) => { setQuery(value); searchCallbacks.current?.onSearch?.(value, signal); }, []);
  const handleSearchClear = useCallback(() => { setQuery(""); searchCallbacks.current?.onClear?.(); }, []);
  useEffect(() => { if (!searchVisible) setQuery(""); }, [searchVisible]);
  useEffect(() => { if (!showFilter) setFilters({}); }, [showFilter]);
  const [notice, setNotice] = useState("");
  const [openItemMenuId, setOpenItemMenuId] = useState<string | null>(null);
  const renderIcon = useIconRenderer();
  const rootRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const { columns, hidden, toggle, widths, resize, resizeKey } = useBacklogColumns(tableRef);
  const t = useKitT();
  const allRows = useMemo(() => {
    const rows: Row[] = [];
    const visit = (nodes: BacklogItem[], depth: number, parentId: string | null) => nodes.forEach(item => {
      rows.push({ item, depth, parentId });
      visit(item.children ?? [], depth + 1, item.id);
    });
    visit(items, 0, null);
    return rows;
  }, [items]);
  const filterOptions = useMemo<FilterBarFilter[]>(() => {
    // Keep applied choices visible even if a data refresh removes the last
    // matching item; otherwise the bar would hide an active filter.
    const states = Array.from(new Set([...allRows.flatMap(({ item }) => item.state ? [item.state] : []), ...(filters.state ?? [])])).sort((a, b) => a.localeCompare(b));
    const names = Array.from(new Set([...allRows.flatMap(({ item }) => item.assignee?.name ? [item.assignee.name] : []), ...(filters.assignee ?? []).filter(value => value.startsWith("name:")).map(value => value.slice(5))])).sort((a, b) => a.localeCompare(b));
    const stateCounts = new Map<string, number>();
    const assigneeCounts = new Map<string, number>();
    // Unset and "none" share a bucket, so the "No priority" option counts both.
    const priorityCounts = new Map<string, number>();
    for (const { item } of allRows) {
      if (item.state) stateCounts.set(item.state, (stateCounts.get(item.state) ?? 0) + 1);
      const key = assigneeKey(item);
      assigneeCounts.set(key, (assigneeCounts.get(key) ?? 0) + 1);
      const priority = item.priority ?? "none";
      priorityCounts.set(priority, (priorityCounts.get(priority) ?? 0) + 1);
    }
    const assignees = names.map(name => ({ value: `name:${name}`, label: name, count: assigneeCounts.get(`name:${name}`) ?? 0 }));
    if (allRows.some(({ item }) => !item.assignee?.name) || filters.assignee?.includes(UNASSIGNED)) assignees.push({ value: UNASSIGNED, label: "No assignee", count: assigneeCounts.get(UNASSIGNED) ?? 0 });
    // Fixed rung order, never alphabetical: Urgent belongs at the top of the list,
    // not filed between Low and Medium.
    const priorities = BACKLOG_PRIORITIES.filter(priority => priority !== "none").map(priority => ({ value: priority as string, label: BACKLOG_PRIORITY_LABELS[priority], count: priorityCounts.get(priority) ?? 0 }));
    priorities.push({ value: "none", label: "No priority", count: priorityCounts.get("none") ?? 0 });
    // The category badge counts ranked work only, the way State counts rows that have a state.
    let priorityTotal = 0;
    for (const priority of BACKLOG_PRIORITIES) if (priority !== "none") priorityTotal += priorityCounts.get(priority) ?? 0;
    return [
      { id: "state", label: "State", count: [...stateCounts.values()].reduce((sum, count) => sum + count, 0), options: states.map(state => ({ value: state, label: state, count: stateCounts.get(state) ?? 0 })) },
      { id: "priority", label: "Priority", count: priorityTotal, options: priorities },
      { id: "assignee", label: "Assigned to", count: allRows.length, options: assignees },
    ];
  }, [allRows, filters]);
  const resolvedFilterOptions = filterBarProps?.filters ?? filterOptions;
  const activeFilters = useMemo(() => Object.fromEntries((showFilter ? resolvedFilterOptions : []).flatMap(filter => {
    if (filter.type === "text") {
      const term = filters[filter.id]?.[0]?.trim();
      return term ? [[filter.id, [term]]] : [];
    }
    const allowed = new Set(filter.options.map(option => option.value));
    const selected = (filters[filter.id] ?? []).filter(value => allowed.has(value));
    return selected.length ? [[filter.id, filter.type === "single" ? selected.slice(0, 1) : selected]] : [];
  })) as FilterBarValue, [resolvedFilterOptions, filters, showFilter]);
  const { rows, matchCount, filtering } = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    const selectedStates = activeFilters.state ?? [];
    const selectedAssignees = activeFilters.assignee ?? [];
    const selectedPriorities = activeFilters.priority ?? [];
    const filtering = !!search || !!selectedStates.length || !!selectedPriorities.length || !!selectedAssignees.length;
    const direct = (item: BacklogItem) => `${item.id} ${item.title} ${schema.types[item.type]?.label ?? item.type}`.toLocaleLowerCase().includes(search)
      && (!selectedStates.length || selectedStates.includes(item.state ?? ""))
      && (!selectedPriorities.length || selectedPriorities.includes(item.priority ?? "none"))
      && (!selectedAssignees.length || selectedAssignees.includes(assigneeKey(item)));
    const kept = new Set<string>();
    let matchCount = 0;
    const mark = (item: BacklogItem): boolean => {
      const matches = direct(item);
      if (matches) matchCount++;
      let childMatches = false;
      for (const child of item.children ?? []) if (mark(child)) childMatches = true;
      if (matches || childMatches) kept.add(item.id);
      return matches || childMatches;
    };
    items.forEach(mark);
    const result: Row[] = [];
    const visit = (nodes: BacklogItem[], depth: number, parentId: string | null) => nodes.forEach(item => {
      if (filtering && !kept.has(item.id)) return;
      result.push({ item, depth, parentId });
      if (filtering || expanded.has(item.id)) visit(item.children ?? [], depth + 1, item.id);
    });
    visit(items, 0, null);
    return { rows: result, matchCount, filtering };
  }, [items, expanded, query, schema, activeFilters]);
  function move(itemId: string, target: BacklogDrop) {
    const { parentId, index } = target;
    const next = moveBacklogItem(items, schema, itemId, parentId, index);
    if (!next || !onItemsChange) { setNotice("That move is not allowed by the hierarchy schema."); return; }
    onItemsChange(next, { itemId, parentId, index });
    if (parentId) setExpanded(current => new Set([...current, parentId]));
    setNotice(`Item moved ${target.position} ${target.targetId}.`);
  }
  const { drag, pointerDown, keyDown, blur } = useBacklogDrag({ items, schema, rows, rootRef, onMove: move, onExpand: id => setExpanded(current => current.has(id) ? current : new Set([...current, id])), announce: setNotice });
  const densityTokens = getTableDensityTokens(density);
  // The card draws its own placeholder; Panel keeps the overlay treatments. Handing
  // Panel `loading` in skeleton mode would nest PanelSkeleton — a card of media,
  // title and text lines — inside a placeholder that is already shaped like a table.
  const showSkeleton = loading && loaderType === "skeleton";
  const surfaceText = getSurfaceTextTokens(variant);
  const controlColor: TrueColor = color ?? (!tone || tone === "none" || tone === "neutral" ? "blue" : tone);
  const hasTint = !!tone && tone !== "none" && !NEUTRAL_TONES.includes(tone);
  const headerClass = isGlassSurface(variant)
    ? hasTint
      ? `bg-${tone}-50/50 text-${tone}-700 border-${tone}-200/60 dark:bg-${tone}-500/15 dark:text-${tone}-100 dark:border-${tone}-500/30`
      : "bg-white/20 text-neutral-700 border-neutral-200/60 dark:bg-white/5 dark:text-neutral-100 dark:border-white/10"
    : hasTint
      ? `bg-${tone}-50 text-${tone}-700 dark:bg-${tone}-950 dark:text-${tone}-100 border-${tone}-200 dark:border-${tone}-500/30`
      : "bg-neutral-50 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700";
  const stripeClass = hasTint ? `bg-${tone}-50/55 dark:bg-${tone}-500/8` : "bg-neutral-50/55 dark:bg-neutral-800/15";
  const hoverClass = hasTint ? `hover:bg-${tone}-100/55 dark:hover:bg-${tone}-500/13` : "hover:bg-neutral-100/55 dark:hover:bg-neutral-800/25";
  const grid = bordered && !noBorders;
  const resized = Object.keys(widths).length > 0;
  const totalWidth = columns.reduce((total, column) => total + (widths[column.id] ?? column.width), 0);
  const dragStart = drag ? rows.findIndex(row => row.item.id === drag.id) : -1;
  let dragEnd = dragStart + 1;
  if (dragStart >= 0) while (dragEnd < rows.length && rows[dragEnd].depth > rows[dragStart].depth) dragEnd++;
  const draggedRows = dragStart >= 0 ? rows.slice(dragStart, dragEnd) : [];
  const draggedIds = new Set(draggedRows.map(row => row.item.id));
  const displayedRows = drag?.target && !drag.keyboard ? rows.filter(row => !draggedIds.has(row.item.id)) : rows;
  let ghostIndex = -1;
  if (drag?.target) {
    const targetIndex = displayedRows.findIndex(row => row.item.id === drag.target!.targetId);
    if (targetIndex >= 0) {
      ghostIndex = targetIndex;
      if (drag.target.position !== "before") {
        ghostIndex++;
        while (ghostIndex < displayedRows.length && displayedRows[ghostIndex].depth > displayedRows[targetIndex].depth) ghostIndex++;
      }
    }
  }

  const renderWorkItem = ({ item, depth }: Row) => {
    const type = schema.types[item.type];
    const opened = filtering || expanded.has(item.id);
    const popover = showItemPopovers ? (renderItemPopover ? renderItemPopover(item) : item.popover) : null;
    const hasPopover = popover != null && popover !== false;
    const titleClass = "min-w-0 truncate rounded text-left text-sm text-neutral-900 focus-visible:outline-2 dark:text-neutral-100";
    const itemTitle = onItemClick || hasPopover
      ? <button type="button" className={titleClass} onClick={onItemClick ? () => onItemClick(item) : undefined}>{item.title}</button>
      : <span className={titleClass}>{item.title}</span>;
    return <div data-backlog-row={item.id} className="flex w-full min-w-0 items-center gap-2">
      {onItemsChange && <button type="button" aria-label={`Move ${item.title}`} aria-pressed={drag?.keyboard && drag.id === item.id} title="Drag to move; press Space for keyboard movement" className="grid h-5 w-4 shrink-0 cursor-grab touch-none place-items-center rounded p-0 text-neutral-400 hover:text-neutral-700 focus-visible:outline-2 active:cursor-grabbing dark:hover:text-neutral-100" onPointerDown={event => pointerDown(item.id, event)} onKeyDown={event => keyDown(item.id, event)} onBlur={() => blur(item.id)}><span aria-hidden="true" className="flex items-center justify-center">{renderIcon("Drag", "xs")}</span></button>}
      <div className="flex min-w-0 flex-1 items-center gap-2" style={{ marginInlineStart: depth * TREE_INDENT }}>
        {item.children?.length ? <button type="button" className="grid h-5 w-5 shrink-0 place-items-center rounded text-neutral-500 focus-visible:outline-2" aria-label={`${opened ? "Collapse" : "Expand"} ${item.title}`} aria-expanded={opened} onClick={() => setExpanded(current => { const next = new Set(current); if (next.has(item.id)) next.delete(item.id); else next.add(item.id); return next; })}><span className={classNames("flex items-center justify-center transition-transform duration-150 motion-reduce:transition-none", opened && "rotate-90")} aria-hidden="true">{renderIcon("ChevronRight", "xs")}</span></button> : <span aria-hidden="true" className="h-5 w-5 shrink-0" />}
        <span data-backlog-type-icon aria-hidden="true" className={classNames("grid h-5 w-5 shrink-0 place-items-center rounded-sm", getBadgeColorClasses(type?.tone ?? "neutral"))}><span className="flex h-3 w-3 items-center justify-center">{showTypeIcons && type?.icon ? renderIcon(type.icon, "xs", "h-3 w-3") : null}</span></span>
        <span className="sr-only">Level {depth + 1}. {!showItemType && `${type?.label ?? item.type}. `}</span>{(showItemType || showItemIds) && <span className="shrink-0 text-xs font-semibold uppercase text-neutral-700 dark:text-neutral-200">{showItemType && (type?.label ?? item.type)}{showItemType && showItemIds && " "}{showItemIds && item.id}</span>}
        {hasPopover ? <Popover trigger={itemTitle} triggerMode="hover" openDelay={popoverDelay} openOnTriggerClick={false} placement={popoverPlacement} bareTrigger>{popover}</Popover> : itemTitle}
        {!opened && !!item.children?.length && <span className="shrink-0 text-xs text-neutral-500">{item.children.length} items</span>}
      </div>
      <BacklogRowActions item={item} controlColor={controlColor} actions={getItemActions?.(item) ?? []} itemActionProps={itemActionProps} onActionSelect={onItemActionSelect} showMenu={showItemMenu} menuItems={getItemMenu?.(item) ?? []} menuOpen={openItemMenuId === item.id} menuProps={{ ...itemMenuProps, onOpenChange: open => { setOpenItemMenuId(open ? item.id : null); itemMenuProps?.onOpenChange?.(open); }, onSelect: action => { itemMenuProps?.onSelect?.(action); onItemMenuSelect?.(action, item); } }} />
    </div>;
  };

  const renderCell = (id: BacklogColumnId, row: Row) => {
    const { item } = row;
    switch (id) {
      case "item": return renderWorkItem(row);
      case "state": return item.state ? <Badge count={item.state} tone={item.stateTone ?? "neutral"} variant="soft" size="md" ring={false} /> : "—";
      // An unranked item gets a dash, not a chip reading "None": a badge that
      // says nothing competes for the eye with the badges that say something.
      case "priority": return item.priority && item.priority !== "none" ? <Badge count={BACKLOG_PRIORITY_LABELS[item.priority]} tone={BACKLOG_PRIORITY_TONES[item.priority]} variant="soft" size="md" ring={false} /> : "—";
      case "assignee": return item.assignee ? <div className="flex items-center gap-2"><UserAvatar user={item.assignee} tone={item.assignee.tone ?? "blue"} size="sm" /><span className="truncate">{item.assignee.name}</span></div> : "—";
      case "iteration": return item.iteration ?? "—";
    }
  };

  return <div ref={rootRef} aria-busy={loading || undefined} className={classNames(fullHeight && "h-full w-full min-h-0", className)}>
    <Panel variant={variant} tone={tone} corner={corner} padding="none" scrollable={false} flexBody={fullHeight} loading={loading && !showSkeleton} loaderType={loaderType} loaderProgress={loaderProgress} loaderMessage={loadingMessage} className={classNames("min-w-0 max-w-full", fullHeight && "h-full min-h-0")}>
      {(showSkeleton || showTitle || (showSubtitle && subtitle) || searchVisible || showFilter || showColumnSelector || filterBarProps?.showResultCount || filterBarProps?.loading || filterBarProps?.leading != null || filterBarProps?.trailing != null) && <div className={classNames("flex min-w-0 items-center gap-4 border-b px-6 py-3", fullHeight && "shrink-0", surfaceText.divider)}>
        {showSkeleton ? <div aria-hidden="true" data-backlog-skeleton="band" className="contents"><BacklogTableSkeletonBand showTitle={showTitle} showSubtitle={Boolean(showSubtitle && subtitle)} showSearch={searchVisible} showFilters={showFilter} showColumnSelector={showColumnSelector} /></div> : <>
        {(showTitle || (showSubtitle && subtitle)) && <div className="min-w-0 shrink">{showTitle && <div className={classNames("truncate text-xl font-semibold", surfaceText.heading)}>{title}</div>}{showSubtitle && subtitle && <div className={classNames("mt-1 truncate text-xs", surfaceText.muted)}>{subtitle}</div>}</div>}
        <div aria-hidden="true" className={classNames("min-w-0", filterBarProps?.fullWidth ? "w-0" : "flex-1")} />
        <FilterBar key={searchVisible ? "search-visible" : "search-hidden"} variant="none" tone="none" corner="none" padding="none" size="sm" color={controlColor}
          aria-label="Backlog filters" filtersOverflow="scroll" fullWidth={false} showAddFilter={showFilter} showFilterLabel={false} showEmptyState={showFilter} showResultCount={false} showMenuCounts={false}
          {...filterBarProps} className={classNames(filterBarProps?.className, filterBarProps?.fullWidth && "flex-1")} showSearch={searchVisible}
          searchProps={{ ariaLabel: "Search work items", placeholder: "Search work items...", autoSearch: true, debounceMs: 0, ...filterBarProps?.searchProps, onSearch: handleSearch, onClear: handleSearchClear }}
          filters={showFilter ? resolvedFilterOptions : []} value={activeFilters} onChange={value => { setFilters(value); filterBarProps?.onChange?.(value); }} filteredCount={filterBarProps?.filteredCount ?? matchCount} totalCount={filterBarProps?.totalCount ?? allRows.length} itemLabel={filterBarProps?.itemLabel ?? "work items"}
          trailing={(showColumnSelector || filterBarProps?.trailing != null) ? <>{filterBarProps?.trailing}{showColumnSelector && <Popover trigger={<IconButton icon="EyeOpen" size="xs" variant="ghost" color={controlColor} aria-label={t("kit.table.toggleColumnVisibility")} />} placement="bottom" align="end" arrow={false}>
            <div className="flex min-w-36 flex-col gap-3"><div className="text-xs font-semibold">{t("kit.table.columns")}</div>{BACKLOG_COLUMNS.filter(column => column.id !== "item").map(column => <Checkbox key={column.id} size="sm" label={column.label} tone={controlColor} checked={!hidden.includes(column.id)} onChange={() => toggle(column.id)} />)}</div>
          </Popover>}</> : undefined} />
        </>}
      </div>}
      <div data-backlog-viewport className={classNames("min-w-0 max-w-full overflow-auto", fullHeight && "min-h-0 flex-1")}>
        {showSkeleton ? <BacklogTableSkeletonTable columns={columns} widths={widths} cellClass={densityTokens.cell} headerClass={headerClass} stickyHeader={stickyHeader} grid={grid} rows={skeletonRows} indent={TREE_INDENT} movable={Boolean(onItemsChange)} /> : <table ref={tableRef} className="min-w-full table-fixed border-collapse text-left" style={{ minWidth: resized ? totalWidth : 800, width: resized ? `max(100%, ${totalWidth}px)` : "100%" }}>
          <colgroup>{columns.map(column => <col key={column.id} style={{ width: backlogColumnWidth(column, widths) }} />)}</colgroup>
          <thead><tr className={classNames("border-b", headerClass)}>{columns.map((column, index) => <th key={column.id} scope="col" data-backlog-column={column.id} className={classNames("relative text-left text-xs font-semibold uppercase tracking-wide", densityTokens.cell, stickyHeader && "sticky top-0 z-10", stickyHeader && headerClass, grid && index > 0 && "border-l border-neutral-200 dark:border-neutral-700")}>
            {column.label}
            {resizableColumns && <button type="button" aria-label={`Resize ${column.label} column`} title="Drag or use the arrow keys to resize" className="absolute inset-y-0 right-0 z-10 w-2 cursor-col-resize touch-none hover:bg-blue-400/50 focus-visible:bg-blue-400/50 focus-visible:outline-none" onPointerDown={event => resize(column.id, event)} onKeyDown={event => resizeKey(column.id, event)} />}
          </th>)}</tr></thead>
          <tbody>{rows.length ? displayedRows.flatMap((row, index) => {
            // The placeholder has no focusable content; it is decoration in the table.
            // eslint-disable-next-line jsx-a11y/no-aria-hidden-on-focusable
            const ghost = <tr key="backlog-drop-placeholder" data-backlog-ghost="true" aria-hidden="true"><td colSpan={columns.length} className="p-0"><div className="m-1 rounded-md border-2 border-dashed" style={{ height: Math.max(20, (drag?.clone?.height ?? 44) - 8), borderColor: `var(--color-${controlColor}-400)`, background: `color-mix(in srgb, var(--color-${controlColor}-500) 6%, transparent)` }} /></td></tr>;
            const bodyRow = <tr key={row.item.id} onClick={onItemClick ? event => {
              const target = event.target;
              if (!(target instanceof Element) || !event.currentTarget.contains(target) || target.closest("button, a, input, select, textarea, [role=button], [contenteditable=true]")) return;
              onItemClick(row.item);
            } : undefined} className={classNames("group/backlog-row", onItemClick && "cursor-pointer", onItemsChange && "select-none", !noBorders && "border-b border-neutral-200 dark:border-neutral-700 last:border-b-0", striped && index % 2 === 1 && stripeClass, hoverable && !drag && hoverClass, drag?.id === row.item.id && "opacity-40", drag?.target?.targetId === row.item.id && drag.target.position === "inside" && "bg-blue-100 dark:bg-blue-950")}>
              {columns.map((column, columnIndex) => <td key={column.id} className={classNames("align-middle text-sm", densityTokens.cell, grid && columnIndex > 0 && "border-l border-neutral-200 dark:border-neutral-700", column.id === "item" && "overflow-hidden")}>{renderCell(column.id, row)}</td>)}
            </tr>;
            return [...(ghostIndex === index ? [ghost] : []), bodyRow, ...(ghostIndex === displayedRows.length && index === displayedRows.length - 1 ? [ghost] : [])];
          }) : <tr><td colSpan={columns.length} className="px-6 py-16 text-center text-sm text-neutral-500">No work items found</td></tr>}</tbody>
        </table>}
      </div>
    </Panel>
    <div role="status" className="sr-only">{notice}</div>
    {drag && !drag.keyboard && drag.clone && typeof document !== "undefined" && createPortal(<div data-backlog-drag-clone="true" aria-hidden="true" inert className={classNames("pointer-events-none fixed z-50 overflow-hidden rounded-lg shadow-2xl ring-1 backdrop-blur-sm", drag.target && "bg-white/95 ring-black/10 dark:bg-neutral-900/95 dark:ring-white/20")} style={{ left: Math.max(0, Math.min(drag.x - drag.clone.grabX, window.innerWidth - drag.clone.width)), top: drag.y - drag.clone.grabY, width: drag.clone.width, backgroundColor: drag.target ? undefined : "#9f1239", color: drag.target ? undefined : "#fff", outline: drag.target ? undefined : "1px solid #fb7185" }}>
      <div className="overflow-hidden"><table className="table-fixed border-collapse text-left" style={{ width: drag.clone.tableWidth, transform: `translateX(${-drag.clone.scrollLeft}px)` }}><colgroup>{columns.map(column => <col key={column.id} style={{ width: backlogColumnWidth(column, widths) }} />)}</colgroup><tbody>{draggedRows.map(row => <tr key={row.item.id} data-backlog-clone-row={row.item.id} className="border-b border-neutral-200 dark:border-neutral-700">{columns.map(column => <td key={column.id} className={classNames("align-middle text-sm", densityTokens.cell, column.id === "item" && "overflow-hidden")}>{column.id === "item" ? <div className="flex min-w-0 items-center gap-2"><span className="flex h-5 w-4 shrink-0 items-center justify-center" style={{ color: `var(--color-${controlColor}-500)` }}>{renderIcon("Drag", "xs")}</span><div className="flex min-w-0 items-center gap-2" style={{ marginInlineStart: row.depth * TREE_INDENT }}>
        {row.item.children?.length ? <span className="grid h-5 w-5 shrink-0 place-items-center text-neutral-500"><span className={classNames("flex", expanded.has(row.item.id) && "rotate-90")}>{renderIcon("ChevronRight", "xs")}</span></span> : <span className="h-5 w-5 shrink-0" />}
        <span className={classNames("grid h-5 w-5 shrink-0 place-items-center rounded-sm", getBadgeColorClasses(schema.types[row.item.type]?.tone ?? "neutral"))}>{showTypeIcons && schema.types[row.item.type]?.icon ? renderIcon(schema.types[row.item.type].icon, "xs", "h-3 w-3") : null}</span>
        {(showItemType || showItemIds) && <span className="shrink-0 text-xs font-semibold uppercase">{showItemType && (schema.types[row.item.type]?.label ?? row.item.type)}{showItemType && showItemIds && " "}{showItemIds && row.item.id}</span>}<span className="truncate">{row.item.title}</span>
      </div></div> : renderCell(column.id, row)}</td>)}</tr>)}</tbody></table></div>
      {!drag.target && <div className="border-t px-3 py-1 text-xs" style={{ borderColor: "#fb7185", color: "#fff" }}>No valid drop</div>}
    </div>, document.body)}
  </div>;
}
