/**
 * TaskBoard internal context — what every column, lane cell and card needs
 * from the board, so the layouts do not thread a dozen props each.
 */

import type React from "react";
import { createContext, useContext, type ReactNode } from "react";
import {
  getTaskBoardCardToneTokens,
  type TaskBoardBoardToneTokens,
  type TaskBoardCardToneTokens,
  type TaskBoardCard,
  type TaskBoardCardLayout,
  type TaskBoardColumn,
  type TaskBoardPriority,
  type TaskBoardUser,
  type TrueColor,
} from "../../../../common/taskboard";
import type { ControlSize, SurfaceTextTokens, SurfaceTone } from "../../theme/Theme";
import type { TaskBoardText } from "./labels";
import type { TaskBoardLinksPopoverProps, TaskBoardPriorityMenuProps } from "./TaskBoard";

export interface TaskBoardCardState {
  /** This card is the one being dragged locally. */
  dragging: boolean;
  /** Picked up with the keyboard (Space) and moving slot by slot. */
  grabbed?: boolean;
  /** A peer holds this card (collaboration). */
  held?: TaskBoardUser;
  /** A short-lived note on the card, e.g. "Ben has this" after losing a grab race. */
  notice?: string;
  /** Colour of the notice tag (the peer it is about). */
  noticeColor?: TrueColor;
  selected: boolean;
  /** A guarded move (`onBeforeMove`) is awaiting its answer. */
  pending: boolean;
}

export interface TaskBoardContextMenuPayload {
  card: TaskBoardCard;
  column: string;
  lane: string | null;
  index: number;
  x: number;
  y: number;
  event: React.MouseEvent | React.KeyboardEvent;
}

/**
 * One button in a card's actions row — rendered by the board itself at the
 * bottom of the card, never by the app. Because the row is a sibling of the
 * card's `role="button"` body, an action click cannot open the card, arm a
 * drag or change selection, and a focused button's Space activates the
 * button, not a grab.
 */
export interface TaskBoardCardAction {
  /** Stable id — how your handler tells the actions apart. */
  id: string;
  /** The text that springs out of the icon button; the caption of the text one. Always the accessible name. */
  label: string;
  /**
   * Registry icon name or your own element. With it the button is the kit's
   * `ExpandableButton`: quiet at rest, the label springs out on hover or
   * focus, and the row holds its width while it does. Omitted → a compact
   * text button.
   */
  icon?: string | React.ReactElement;
  /** Refuses clicks, stays visible. @default false */
  disabled?: boolean;
  /** Paints the button in the danger colour — archive/delete style. @default false */
  danger?: boolean;
  /** The tap. Fires with the card; the click never reaches the card shell. */
  onSelect?: (card: TaskBoardCard) => void;
}

/** Per-size geometry — column width and the card's padding/type steps. */
export interface TaskBoardSizeTokens {
  columnWidth: number;
  cardPad: string;
  title: string;
  meta: string;
  gap: string;
}

export const TASKBOARD_SIZES: Record<ControlSize, TaskBoardSizeTokens> = {
  xs: { columnWidth: 232, cardPad: "p-2", title: "text-xs", meta: "text-[10px]", gap: "gap-1.5" },
  sm: { columnWidth: 248, cardPad: "p-2.5", title: "text-[13px]", meta: "text-[11px]", gap: "gap-2" },
  md: { columnWidth: 288, cardPad: "p-3", title: "text-sm", meta: "text-xs", gap: "gap-2" },
  lg: { columnWidth: 320, cardPad: "p-3.5", title: "text-[15px]", meta: "text-xs", gap: "gap-2.5" },
  xl: { columnWidth: 352, cardPad: "p-4", title: "text-base", meta: "text-sm", gap: "gap-3" },
};

export interface TaskBoardContextValue {
  text: TaskBoardText;
  surface: SurfaceTextTokens;
  color: TrueColor;
  size: TaskBoardSizeTokens;
  /** Resolved expanded-column width; `auto` has already fallen back to size. */
  columnWidth: number | string;
  /** The board's density setting — parts that need it (card dot sizes) read it here. */
  controlSize: ControlSize;
  cardLayout: TaskBoardCardLayout;
  priorities: Map<string, TaskBoardPriority>;
  locale: string;
  editable: boolean;
  renderCard?: (card: TaskBoardCard, state: TaskBoardCardState) => ReactNode;
  onCardOpen?: (card: TaskBoardCard) => void;
  /** The card's bottom action row — rendered by the card shell, never the app. */
  cardActions?: (card: TaskBoardCard) => TaskBoardCardAction[] | undefined;
  /** Which reading edge the actions row hugs; "end" adds `justify-end`. */
  cardActionsAlign?: "start" | "end";
  /**
   * The board-owned write behind the priority picker: clone the card with
   * the new priority and push it through `onCardsChange`. A no-op on a
   * read-only board — the picker still opens, nothing can change.
   */
  setCardPriority: (card: TaskBoardCard, priorityId: string) => void;
  /** The app's body for the card's links popover; `undefined` for a card
   * means the trigger itself is absent. */
  renderCardLinks?: (card: TaskBoardCard) => ReactNode;
  /** The one tabbable card id — the actions row gates its buttons on it. */
  tabStop?: string | null;
  onCardContextMenu?: (payload: TaskBoardContextMenuPayload) => void;
  /**
   * The board is drawing the mobile rung (private — set only by
   * `TaskBoardBody` when `format="mobile"`). Desktop never sets it, so every
   * part that reads it stays byte-identical there. The card grows its "…"
   * overflow — the touch twin of right-click — only under this flag.
   */
  mobile?: boolean;
  /**
   * The board opts its clickable cards into answering the pointer — see
   * `TaskBoardProps.cardHoverable`. The board only says the offer is live;
   * the card decides whether it has a click opportunity and what it wears.
   */
  cardHoverable?: boolean;
  onAddCard?: (target: { column: string; lane: string | null }) => void;
  /** Filter the Add card button per column / column × lane cell; absent = allow. */
  canAddCard?: (target: { column: string; lane: string | null }) => boolean;
  /** Card surface classes for the board's surface (solid vs translucent). */
  cardSurface: string;
  /** Column well fill. */
  wellSurface: string;
  /** Radius class of the column wells (columnCorner). */
  columnCornerClass: string;
  /** Edit mode: props for a column's drag grip (absent outside edit mode). */
  columnGripProps?: (column: TaskBoardColumn, index: number) => React.ButtonHTMLAttributes<HTMLButtonElement> & {
    "data-column-grip": string;
  };
  /** The column being dragged (edit mode), shown as a placeholder in the row. */
  draggingColumnId?: string | null;
  /** Edit mode: commit one edited column (absent outside edit mode). */
  onEditColumn?: (next: TaskBoardColumn) => void;
  /** Every column, for editors that refer to the others (transition rules). */
  allColumns?: TaskBoardColumn[];
  /** Board-wide default for `column.maxItems`. */
  boardMaxItems?: number;
  /** Dots a card shows for its sub tasks; anything past them stacks. */
  subtaskMaxVisible: number;
  /** Opaque-enough fill for sticky headers that cards scroll under. */
  stickySurface: string;
  /** The board's own tone, for surfaces that carry none of their own — an
   *  untoned card lifts one step lighter than the board's fill, lane chrome
   *  one step deeper. Absent at `tone="none"`, where the neutral surfaces
   *  above are the whole paint. */
  boardTint?: TaskBoardBoardToneTokens;
  /** The board's `tone` prop as named — `boardTint` above carries the paint
   *  but no hue name; `resolveTaskBoardCardHoverHue` reads the hue from here. */
  boardTone?: SurfaceTone;
  /**
   * The tone an untoned card wears — see `TaskBoardProps.cardTone`.
   * `undefined` follows the board tint, `"none"` stays plain.
   */
  cardTone?: SurfaceTone;
  /** Live state of a card (drag / hold / selection / pending). */
  cardState: (card: TaskBoardCard) => TaskBoardCardState;
  /** Extra props for a card element — pointer and keyboard wiring. */
  cardProps?: (card: TaskBoardCard, slot: { column: string; lane: string | null; index: number }) => React.HTMLAttributes<HTMLDivElement>;
  /** Paint for the priority picker's popup, already resolved
   *  (override → board → kit default) — spread it onto the `Menu`. */
  priorityMenuChrome: TaskBoardPriorityMenuProps;
  /** Paint for the links popover, resolved the same way — spread onto the
   *  `Popover`. */
  linksPopoverChrome: TaskBoardLinksPopoverProps;
  /** Per-bucket drop feedback: the insertion index and whether the drop is allowed. */
  dropTarget?: { bucket: string; index: number; valid: boolean } | null;
}

/**
 * A refused drop target — painted on the whole column well (or lane cell),
 * replacing its fill, so "not here" reads as one block, not as a red band
 * between the cards.
 */
export const REFUSED_DROP = "cursor-not-allowed bg-red-500/10 ring-2 ring-inset ring-red-500/40 dark:bg-red-500/15";

export const TaskBoardContext = createContext<TaskBoardContextValue | null>(null);

export function useTaskBoard(): TaskBoardContextValue {
  const ctx = useContext(TaskBoardContext);
  if (!ctx) throw new Error("TaskBoard parts must render inside <TaskBoard>");
  return ctx;
}

/**
 * What a card shell wears: its own tone first, then the board's default tone
 * for untoned cards (`cardTone`), then the inherited board tint one step
 * lighter, then nothing — `null` means the caller keeps its own neutral
 * surface. One chain, shared by the card, the drag clone and the column
 * clone, so a clone can never disagree with the card it mirrors.
 */
export function resolveTaskBoardCardTone(
  tone: TrueColor | undefined,
  cardTone: SurfaceTone | undefined,
  boardTint: TaskBoardBoardToneTokens | undefined,
): TaskBoardCardToneTokens | null {
  if (tone) return getTaskBoardCardToneTokens(tone);
  if (cardTone === undefined) {
    return boardTint ? { solid: boardTint.cardSolid, glass: boardTint.cardGlass } : null;
  }
  if (cardTone === "none") return null;
  return getTaskBoardCardToneTokens(cardTone);
}

/**
 * The hue a card's hover wears — a one-for-one mirror of
 * `resolveTaskBoardCardTone`'s chain: the card's own tone, then the board's
 * default tone for untoned cards, then the board's own hue where untoned
 * cards are inheriting the board tint. A hover that disagrees with the
 * resting paint is the same wrongness as a button whose focus ring does not
 * match its hover, so the two chains must never fork; a parity test walks
 * them case-by-case. `undefined` means no hue anywhere — the hover takes
 * the kit's neutral veil (`SURFACE_NEUTRAL_HOVER`) instead of a tinted wash.
 */
export function resolveTaskBoardCardHoverHue(
  tone: TrueColor | undefined,
  cardTone: SurfaceTone | undefined,
  boardTone: SurfaceTone | undefined,
): TrueColor | undefined {
  if (tone) return tone;
  if (cardTone !== undefined) return cardTone === "none" ? undefined : cardTone;
  return boardTone === undefined || boardTone === "none" ? undefined : boardTone;
}
