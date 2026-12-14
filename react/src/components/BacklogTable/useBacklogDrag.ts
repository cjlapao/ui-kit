import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { canMoveBacklogItem, findBacklogItem, type BacklogItem, type BacklogSchema } from "./model";

export interface BacklogRow { item: BacklogItem; depth: number; parentId: string | null }
export interface BacklogDrop { parentId: string | null; index: number; targetId: string; position: "before" | "inside" | "after" }
interface CloneGeometry { width: number; tableWidth: number; scrollLeft: number; grabX: number; grabY: number; height: number }
interface Drag { id: string; target: BacklogDrop | null; keyboard: boolean; x: number; y: number; clone?: CloneGeometry }
interface Options {
  items: BacklogItem[];
  rows: BacklogRow[];
  schema: BacklogSchema;
  rootRef: RefObject<HTMLDivElement | null>;
  onMove: (id: string, target: BacklogDrop) => void;
  onExpand: (id: string) => void;
  announce: (message: string) => void;
}

/** Resolve slots against the unfiltered siblings, after removing the dragged item. */
export function backlogDropFor(items: BacklogItem[], schema: BacklogSchema, id: string, row: BacklogRow, position: BacklogDrop["position"]): BacklogDrop | null {
  if (row.item.id === id) return null;
  const parentId = position === "inside" ? row.item.id : row.parentId;
  if (!canMoveBacklogItem(items, schema, id, parentId)) return null;
  const siblings = (parentId === null ? items : findBacklogItem(items, parentId)?.children ?? []).filter(item => item.id !== id);
  const anchor = siblings.findIndex(item => item.id === row.item.id);
  const index = position === "inside" ? siblings.length : anchor + (position === "after" ? 1 : 0);
  const locate = (nodes: BacklogItem[], parent: string | null): { parent: string | null; index: number } | undefined => {
    for (const [i, node] of nodes.entries()) {
      if (node.id === id) return { parent, index: i };
      const found = locate(node.children ?? [], node.id);
      if (found) return found;
    }
  };
  const current = locate(items, null);
  if (current?.parent === parentId && current.index === index) return null;
  return { parentId, index, targetId: row.item.id, position };
}

export function useBacklogDrag(options: Options) {
  const opts = useRef(options); opts.current = options;
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const expandId = drag?.target?.position === "inside" ? drag.target.targetId : null;
  useEffect(() => {
    if (!expandId) return;
    const row = opts.current.rows.find(entry => entry.item.id === expandId);
    if (!row?.item.children?.length) return;
    const timer = setTimeout(() => opts.current.onExpand(expandId), 600);
    return () => clearTimeout(timer);
  }, [expandId]);
  const update = (next: Drag | null) => { dragRef.current = next; setDrag(next); };
  const stop = () => { cleanup.current?.(); cleanup.current = null; };
  useEffect(() => () => { cleanup.current?.(); }, []);
  const label = (target: BacklogDrop) => {
    const title = findBacklogItem(opts.current.items, target.targetId)?.title ?? target.targetId;
    return `${target.position} ${title}`;
  };
  const cancel = () => { stop(); update(null); opts.current.announce("Move cancelled."); };
  const finish = (current: Drag) => {
    stop(); update(null);
    if (current.target) opts.current.onMove(current.id, current.target);
    else opts.current.announce("Move cancelled. No valid destination.");
  };
  const pointerDown = (id: string, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || dragRef.current) return;
    event.preventDefault();
    const startX = event.clientX, startY = event.clientY, pointerId = event.pointerId;
    const source = event.currentTarget.closest("tr");
    const viewport = opts.current.rootRef.current?.querySelector<HTMLElement>("[data-backlog-viewport]");
    const rowRect = source?.getBoundingClientRect();
    const viewportRect = viewport?.getBoundingClientRect();
    const startIndex = opts.current.rows.findIndex(row => row.item.id === id);
    const startDepth = opts.current.rows[startIndex]?.depth ?? 0;
    let endIndex = startIndex + 1;
    while (endIndex < opts.current.rows.length && opts.current.rows[endIndex].depth > startDepth) endIndex++;
    const visibleBlock = opts.current.rows.slice(startIndex, endIndex);
    const rowElements = Array.from(opts.current.rootRef.current?.querySelectorAll<HTMLElement>("[data-backlog-row]") ?? []);
    const height = visibleBlock.reduce((total, row) => {
      const marker = rowElements.find(element => element.dataset.backlogRow === row.item.id);
      return total + (marker?.closest("tr")?.getBoundingClientRect().height || rowRect?.height || 44);
    }, 0);
    const width = Math.min(viewportRect?.width || rowRect?.width || 800, window.innerWidth);
    const clone: CloneGeometry = { width, tableWidth: source?.closest("table")?.getBoundingClientRect().width || width, scrollLeft: viewport?.scrollLeft ?? 0, grabX: startX - (viewportRect?.left ?? rowRect?.left ?? 0), grabY: startY - (rowRect?.top ?? 0), height };
    let active = false;
    let frame: number | null = null;
    let lastX = startX, lastY = startY;
    const scroll = () => {
      if (!active) return;
      let node = document.elementFromPoint?.(lastX, lastY)?.parentElement ?? null;
      while (node) {
        const rect = node.getBoundingClientRect();
        if (node.scrollHeight > node.clientHeight && lastX >= rect.left && lastX <= rect.right) {
          const delta = lastY < rect.top + 36 && lastY >= rect.top ? -12 : lastY > rect.bottom - 36 && lastY <= rect.bottom ? 12 : 0;
          if (delta) {
            const before = node.scrollTop;
            node.scrollTop += delta;
            if (node.scrollTop !== before) { resolve(lastX, lastY); break; }
          }
        }
        node = node.parentElement;
      }
      frame = requestAnimationFrame(scroll);
    };
    const resolve = (x: number, y: number) => {
      const el = document.elementFromPoint?.(x, y);
      const ghost = el?.closest("[data-backlog-ghost]");
      if (ghost && opts.current.rootRef.current?.contains(ghost)) {
        update({ id, target: dragRef.current?.target ?? null, keyboard: false, x, y, clone });
        return;
      }
      const tr = el?.closest("tr");
      const marker = tr?.querySelector<HTMLElement>("[data-backlog-row]");
      const row = opts.current.rows.find(entry => entry.item.id === marker?.dataset.backlogRow);
      let target: BacklogDrop | null = null;
      if (row && tr && opts.current.rootRef.current?.contains(tr)) {
        const rect = tr.getBoundingClientRect();
        const relative = rect.height ? (y - rect.top) / rect.height : 0.5;
        const position = relative < 0.25 ? "before" : relative > 0.75 ? "after" : "inside";
        target = backlogDropFor(opts.current.items, opts.current.schema, id, row, position);
      }
      update({ id, target, keyboard: false, x, y, clone });
    };
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      lastX = e.clientX; lastY = e.clientY;
      if (!active && Math.hypot(e.clientX - startX, e.clientY - startY) < 5) return;
      if (!active) { active = true; frame = requestAnimationFrame(scroll); opts.current.announce("Item picked up. Drag to a highlighted position."); }
      resolve(e.clientX, e.clientY);
    };
    const up = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (active && dragRef.current) finish(dragRef.current); else stop();
    };
    const abort = (e: globalThis.PointerEvent) => { if (e.pointerId === pointerId) cancel(); };
    const escape = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") cancel(); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", abort); window.addEventListener("keydown", escape);
    cleanup.current = () => { active = false; if (frame !== null) cancelAnimationFrame(frame); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", abort); window.removeEventListener("keydown", escape); };
  };
  const keyDown = (id: string, event: KeyboardEvent<HTMLButtonElement>) => {
    const current = dragRef.current;
    if (!current && (event.key === " " || event.key === "Enter")) {
      event.preventDefault();
      update({ id, target: null, keyboard: true, x: 0, y: 0 });
      opts.current.announce("Item picked up. Use arrow keys to choose a destination, Space to drop, Escape to cancel.");
    } else if (current?.keyboard && current.id === id) {
      if (event.key === "Escape" || event.key === "Tab") { cancel(); if (event.key === "Escape") event.preventDefault(); return; }
      if (event.key === " " || event.key === "Enter") { event.preventDefault(); finish(current); return; }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      const targets = opts.current.rows.flatMap(row => (["before", "inside", "after"] as const).map(position => backlogDropFor(opts.current.items, opts.current.schema, id, row, position)).filter((target): target is BacklogDrop => !!target));
      if (!targets.length) { opts.current.announce("No valid destinations."); return; }
      const selected = current.target ? targets.findIndex(target => target.targetId === current.target!.targetId && target.position === current.target!.position) : -1;
      const nextIndex = selected < 0 ? (event.key === "ArrowDown" ? 0 : targets.length - 1) : Math.max(0, Math.min(targets.length - 1, selected + (event.key === "ArrowDown" ? 1 : -1)));
      const target = targets[nextIndex];
      update({ ...current, target }); opts.current.announce(`Move ${label(target)}.`);
    }
  };
  const blur = (id: string) => { if (dragRef.current?.keyboard && dragRef.current.id === id) cancel(); };
  return { drag, pointerDown, keyDown, blur };
}
