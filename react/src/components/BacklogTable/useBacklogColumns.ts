import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";

export const BACKLOG_COLUMNS = [
  { id: "item", label: "Work item", width: 480 },
  { id: "state", label: "State", width: 150 },
  { id: "priority", label: "Priority", width: 120 },
  { id: "assignee", label: "Assigned to", width: 200 },
  { id: "iteration", label: "Iteration", width: 150 },
] as const;
export type BacklogColumnId = (typeof BACKLOG_COLUMNS)[number]["id"];
/** One column of the backlog table: its identity, its label, its design-time width. */
export type BacklogColumn = (typeof BACKLOG_COLUMNS)[number];

/**
 * The one owner of a column's rendered width: pixels once someone drags the
 * divider, otherwise a share of the 980px design width. The table, the drag
 * clone and the skeleton all read it, so they cannot disagree about where the
 * columns fall — which is the whole job of the skeleton.
 */
export const backlogColumnWidth = (column: BacklogColumn, widths: Partial<Record<BacklogColumnId, number>>) =>
  widths[column.id] ?? `${column.width / 980 * 100}%`;

/**
 * The two columns people consult least start out of the way and come back from
 * the column selector, one click each. Exported so the tests and the docs name
 * this list instead of restating it.
 */
export const DEFAULT_HIDDEN_COLUMNS: readonly BacklogColumnId[] = ["iteration", "priority"];

/** Owns the visible columns and pixel widths of the native backlog table. */
export function useBacklogColumns(tableRef: RefObject<HTMLTableElement | null>) {
  const [hidden, setHidden] = useState<BacklogColumnId[]>(() => [...DEFAULT_HIDDEN_COLUMNS]);
  const [widths, setWidths] = useState<Partial<Record<BacklogColumnId, number>>>({});
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);
  const columns = BACKLOG_COLUMNS.filter(column => !hidden.includes(column.id));
  const toggle = (id: BacklogColumnId) => setHidden(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  const measured = () => Object.fromEntries(columns.map(column => {
    const header = tableRef.current?.querySelector<HTMLElement>(`[data-backlog-column="${column.id}"]`);
    return [column.id, widths[column.id] ?? (header?.getBoundingClientRect().width || column.width)];
  })) as Partial<Record<BacklogColumnId, number>>;
  const resize = (id: BacklogColumnId, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault(); event.stopPropagation();
    cleanup.current?.();
    const start = event.clientX, pointerId = event.pointerId;
    const original = measured();
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId === pointerId) setWidths({ ...original, [id]: Math.max(80, (original[id] ?? 80) + e.clientX - start) });
    };
    const stop = (e: globalThis.PointerEvent) => { if (e.pointerId === pointerId) { cleanup.current?.(); cleanup.current = null; } };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", stop); window.addEventListener("pointercancel", stop);
    cleanup.current = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", stop); };
  };
  const resizeKey = (id: BacklogColumnId, event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const current = measured();
    setWidths({ ...current, [id]: Math.max(80, (current[id] ?? 80) + (event.key === "ArrowRight" ? 10 : -10)) });
  };
  return { columns, hidden, toggle, widths, resize, resizeKey };
}
