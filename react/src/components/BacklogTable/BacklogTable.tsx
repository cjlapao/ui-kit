import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Table, { type TableColumn, type TableProps } from "../Table";
import Badge from "../Badge";
import UserAvatar from "../UserAvatar";
import SearchBar from "../SearchBar";
import Select from "../Select";
import Popover, { type PopoverProps } from "../Popover";
import { useIconRenderer } from "../../contexts/IconContext";
import { getBadgeColorClasses } from "../../theme/Theme";
import { DEFAULT_BACKLOG_SCHEMA, moveBacklogItem, type BacklogItem, type BacklogSchema } from "./model";
import { useBacklogDrag, type BacklogDrop, type BacklogRow } from "./useBacklogDrag";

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
  className?: string;
}

type Row = BacklogRow;

export default function BacklogTable({ items, schema = DEFAULT_BACKLOG_SCHEMA, title = "Backlog", subtitle, showTitle = true, showSubtitle = true, showSearch = true, showFilter = true, showColumnSelector = true, showTypeIcons = true, showItemPopovers = true, renderItemPopover, popoverPlacement = "auto", popoverDelay = 1000, onItemClick, variant = "outlined", density = "compact", tone, color, corner, striped, bordered, noBorders, hoverable = true, stickyHeader, resizableColumns, onItemsChange, defaultExpandedIds = [], className }: BacklogTableProps) {
  const [expanded, setExpanded] = useState(() => new Set(defaultExpandedIds));
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  useEffect(() => { if (!showSearch) setQuery(""); }, [showSearch]);
  useEffect(() => { if (!showFilter) setStateFilter(""); }, [showFilter]);
  const [notice, setNotice] = useState("");
  const renderIcon = useIconRenderer();
  const rootRef = useRef<HTMLDivElement>(null);
  const allRows = useMemo(() => {
    const rows: Row[] = [];
    const visit = (nodes: BacklogItem[], depth: number, parentId: string | null) => nodes.forEach(item => {
      rows.push({ item, depth, parentId });
      visit(item.children ?? [], depth + 1, item.id);
    });
    visit(items, 0, null);
    return rows;
  }, [items]);
  const rows = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    const filtering = !!search || !!stateFilter;
    const matches = (item: BacklogItem): boolean => ( `${item.id} ${item.title} ${schema.types[item.type]?.label ?? item.type}`.toLocaleLowerCase().includes(search) && (!stateFilter || item.state === stateFilter) ) || (item.children ?? []).some(matches);
    const result: Row[] = [];
    const visit = (nodes: BacklogItem[], depth: number, parentId: string | null) => nodes.forEach(item => {
      if (filtering && !matches(item)) return;
      result.push({ item, depth, parentId });
      if (filtering || expanded.has(item.id)) visit(item.children ?? [], depth + 1, item.id);
    });
    visit(items, 0, null);
    return result;
  }, [items, expanded, query, schema, stateFilter]);
  function move(itemId: string, target: BacklogDrop) {
    const { parentId, index } = target;
    const next = moveBacklogItem(items, schema, itemId, parentId, index);
    if (!next || !onItemsChange) { setNotice("That move is not allowed by the hierarchy schema."); return; }
    onItemsChange(next, { itemId, parentId, index });
    if (parentId) setExpanded(current => new Set([...current, parentId]));
    setNotice(`Item moved ${target.position} ${target.targetId}.`);
  }
  const { drag, pointerDown, keyDown, blur } = useBacklogDrag({ items, schema, rows, rootRef, onMove: move, announce: setNotice });
  const columns: TableColumn<Row>[] = [
    { id: "item", header: "WORK ITEM", width: "50%", hideable: false, render: ({ item, depth }) => {
      const type = schema.types[item.type];
      const opened = query.trim() || stateFilter ? true : expanded.has(item.id);
      const popover = showItemPopovers ? (renderItemPopover ? renderItemPopover(item) : item.popover) : null;
      const hasPopover = popover != null && popover !== false;
      const titleClass = "min-w-0 truncate rounded text-left text-sm text-neutral-900 focus-visible:outline-2 dark:text-neutral-100";
      const itemTitle = onItemClick || hasPopover
        ? <button type="button" className={titleClass} onClick={onItemClick ? () => onItemClick(item) : undefined}>{item.title}</button>
        : <span className={titleClass}>{item.title}</span>;
      return <div data-backlog-row={item.id} className="flex min-w-0 items-center gap-2 rounded">
        {onItemsChange && <button type="button" aria-label={`Move ${item.title}`} aria-pressed={drag?.keyboard && drag.id === item.id} title="Drag to move; press Space for keyboard movement" className="grid h-5 w-4 shrink-0 cursor-grab touch-none place-items-center rounded p-0 text-neutral-400 hover:text-neutral-700 focus-visible:outline-2 active:cursor-grabbing dark:hover:text-neutral-100" onPointerDown={event => pointerDown(item.id, event)} onKeyDown={event => keyDown(item.id, event)} onBlur={() => blur(item.id)}><span aria-hidden="true" className="flex items-center justify-center">{renderIcon("Drag", "xs")}</span></button>}
        <div className="flex min-w-0 items-center gap-2" style={{ marginInlineStart: depth * 24 }}>
        {!!item.children?.length && <button type="button" className="grid h-5 w-5 shrink-0 place-items-center text-neutral-500 focus-visible:outline-2" aria-label={`${opened ? "Collapse" : "Expand"} ${item.title}`} aria-expanded={opened} onClick={() => setExpanded(current => { const next = new Set(current); if (next.has(item.id)) next.delete(item.id); else next.add(item.id); return next; })}><span className={`flex items-center justify-center transition-transform duration-150 ${opened ? "rotate-90" : ""}`} aria-hidden="true">{renderIcon("ChevronRight", "xs")}</span></button>}
        <span aria-hidden="true" className={`grid h-4 w-4 shrink-0 place-items-center rounded-sm ${getBadgeColorClasses(type?.tone ?? "neutral")}`}>{showTypeIcons && type?.icon ? renderIcon(type.icon, "xs", "h-3 w-3") : null}</span>
        <span className="sr-only">Level {depth + 1}. </span><span className="shrink-0 text-xs font-semibold uppercase text-neutral-700 dark:text-neutral-200">{type?.label ?? item.type} {item.id}</span>
        {hasPopover ? <Popover trigger={itemTitle} triggerMode="hover" openDelay={popoverDelay} openOnTriggerClick={false} placement={popoverPlacement} bareTrigger>{popover}</Popover> : itemTitle}
        {!opened && !!item.children?.length && <span className="shrink-0 text-xs text-neutral-500">{item.children.length} items</span>}
        </div>
      </div>;
    } },
    { id: "state", header: "STATE", width: "16%", render: ({ item }) => item.state ? <Badge count={item.state} tone={item.stateTone ?? "neutral"} variant="soft" size="md" ring={false} /> : "—" },
    { id: "assignee", header: "ASSIGNED TO", width: "21%", render: ({ item }) => item.assignee ? <div className="flex items-center gap-2"><UserAvatar user={item.assignee} tone={item.assignee.tone ?? "blue"} size="sm" /><span>{item.assignee.name}</span></div> : "—" },
    { id: "iteration", header: "ITERATION", width: "13%", render: ({ item }) => item.iteration ?? "—" },
  ];
  return <div ref={rootRef} className={className}>
    <Table<Row> data={rows} columns={columns} rowKey={row => row.item.id} rowClassName={row => {
      if (drag?.id === row.item.id) return "opacity-40";
      if (drag?.target?.targetId !== row.item.id) return "";
      return drag.target.position === "inside" ? "bg-blue-100 dark:bg-blue-950" : drag.target.position === "before" ? "border-t-2 border-t-blue-500" : "border-b-2 border-b-blue-500";
    }} variant={variant} density={density} tone={tone} color={color} corner={corner} striped={striped} bordered={bordered} noBorders={noBorders} hoverable={hoverable && !drag} stickyHeader={stickyHeader} resizableColumns={resizableColumns} showColumnSelector={showColumnSelector}
      headerActions={(showSearch || showFilter) ? <div className="flex items-center gap-3">{showSearch && <SearchBar ariaLabel="Search work items" placeholder="Search work items..." onSearch={setQuery} onClear={() => setQuery("")} autoSearch debounceMs={0} size="sm" />}{showFilter && <Select aria-label="Filter by state" size="sm" variant="elevated" value={stateFilter} onChange={event => setStateFilter(event.target.value)}><option value="">Filter</option>{Array.from(new Set(allRows.flatMap(row => row.item.state ? [row.item.state] : []))).map(state => <option key={state} value={state}>{state}</option>)}</Select>}</div> : (showTitle || (showSubtitle && subtitle) ? <></> : undefined)}
      headerTitle={(showTitle || (showSubtitle && subtitle)) ? <div>{showTitle && <div className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">{title}</div>}{showSubtitle && subtitle && <div className="mt-1 text-xs font-normal text-neutral-500">{subtitle}</div>}</div> : undefined} emptyState="No work items found" />
    <div role="status" className="sr-only">{notice}</div>
    {drag && !drag.keyboard && <div aria-hidden="true" className="pointer-events-none fixed z-50 rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm shadow-lg dark:bg-neutral-800" style={{ left: drag.x + 12, top: drag.y + 12 }}>{allRows.find(row => row.item.id === drag.id)?.item.title}{!drag.target && <span className="ml-2 text-red-600">No valid drop</span>}</div>}
  </div>;
}
