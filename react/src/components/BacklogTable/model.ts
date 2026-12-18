import type { TrueColor } from "../../theme";
import type { ReactElement, ReactNode } from "react";
import type { IconButtonProps } from "../IconButton";

/** The type identifiers are application-defined; labels and tones only affect presentation. */
export interface BacklogType {
  label: string;
  tone?: TrueColor;
  /** Registry icon name, custom icon name supplied by IconProvider, or an element. */
  icon?: string | ReactElement;
  children: readonly string[];
}
export interface BacklogSchema {
  root: readonly string[];
  types: Record<string, BacklogType>;
}

/**
 * The fixed priority scale. A tuple rather than a bare union, for the reason
 * `TRUE_COLORS` is one: the runtime list and the type can never drift, and the
 * filter and the playground enumerate the tuple instead of restating the rungs.
 */
export const BACKLOG_PRIORITIES = ["urgent", "high", "medium", "low", "none"] as const;
export type BacklogPriority = (typeof BACKLOG_PRIORITIES)[number];

/**
 * Kit-owned colours, so two backlogs in the same product cannot render
 * `urgent` in different hues the way a consumer-picked `stateTone` can.
 */
export const BACKLOG_PRIORITY_TONES: Record<BacklogPriority, TrueColor> = {
  urgent: "red",
  high: "orange",
  medium: "amber",
  low: "sky",
  none: "neutral",
};

/** The word a user reads, kept beside the rung a consumer sends. */
export const BACKLOG_PRIORITY_LABELS: Record<BacklogPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "None",
};

/**
 * One quick action in a row's cluster: the thing a user does to most items,
 * which should cost one click rather than the two a kebab row costs.
 */
export interface BacklogItemAction {
  /** Stable identity reported to the callback. Unique within the item's array. */
  id: string;
  /** Tooltip text and the accessible name — the button reads "〈label〉 for 〈item title〉". */
  label: string;
  /** Registry icon name, IconProvider name, or an element. Same grammar as `MenuItem.icon`. */
  icon: string | ReactElement;
  /** IconButton colour. Omit it and the action follows the table's own accent. */
  tone?: TrueColor;
  disabled?: boolean;
  /** Escape hatch onto this action's IconButton, spread last — Panel's `menu.triggerProps`. */
  triggerProps?: Omit<IconButtonProps, "icon" | "onClick" | "aria-label" | "tooltip">;
}

export interface BacklogItem {
  id: string;
  type: string;
  title: string;
  state?: string;
  stateTone?: TrueColor;
  /** One of the fixed rungs. Omitted and "none" are the same cell: an em dash. */
  priority?: BacklogPriority;
  assignee?: { name: string; avatarUrl?: string; tone?: TrueColor };
  iteration?: string;
  /** Content opened from this item's title. Omit to leave the title as text. */
  popover?: ReactNode;
  children?: BacklogItem[];
}
export const DEFAULT_BACKLOG_SCHEMA: BacklogSchema = {
  root: ["epic"],
  types: {
    epic: { label: "Epic", tone: "purple", icon: "Rocket", children: ["feature", "story"] },
    feature: { label: "Feature", tone: "blue", icon: "Star", children: ["story", "task"] },
    story: { label: "User story", tone: "green", icon: "Book", children: ["task"] },
    task: { label: "Task", tone: "amber", icon: "Task", children: [] },
  },
};

export function findBacklogItem(items: readonly BacklogItem[], id: string): BacklogItem | undefined {
  for (const item of items) {
    if (item.id === id) return item;
    const found = findBacklogItem(item.children ?? [], id);
    if (found) return found;
  }
}

/** Returns false for unknown items/types, forbidden relationships and cycles. */
export function canMoveBacklogItem(items: readonly BacklogItem[], schema: BacklogSchema, itemId: string, parentId: string | null): boolean {
  const item = findBacklogItem(items, itemId);
  if (!item || !schema.types[item.type]) return false;
  if (parentId === null) return schema.root.includes(item.type);
  const parent = findBacklogItem(items, parentId);
  if (!parent || !schema.types[parent.type] || findBacklogItem([item], parentId)) return false;
  return schema.types[parent.type].children.includes(item.type);
}

/** Inserts at an index in the destination after removing the item; omitted means append. */
export function moveBacklogItem(items: readonly BacklogItem[], schema: BacklogSchema, itemId: string, parentId: string | null, index?: number): BacklogItem[] | null {
  if (!canMoveBacklogItem(items, schema, itemId, parentId)) return null;
  const item = findBacklogItem(items, itemId)!;
  const remove = (nodes: readonly BacklogItem[]): BacklogItem[] => nodes.filter(node => node.id !== itemId).map(node => node.children ? { ...node, children: remove(node.children) } : node);
  const remaining = remove(items);
  const insertAt = (nodes: BacklogItem[]) => {
    const result = [...nodes];
    result.splice(index === undefined ? result.length : Math.max(0, Math.min(index, result.length)), 0, item);
    return result;
  };
  if (parentId === null) return insertAt(remaining);
  const insert = (nodes: BacklogItem[]): BacklogItem[] => nodes.map(node => node.id === parentId
    ? { ...node, children: insertAt(node.children ?? []) }
    : node.children ? { ...node, children: insert(node.children) } : node);
  return insert(remaining);
}
