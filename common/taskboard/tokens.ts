/**
 * TaskBoard colour tokens — TrueColor → Tailwind class maps.
 *
 * Every dynamic class produced here is emitted by
 * `scripts/generate-safelist.mjs` (TaskBoard section), because the scanner
 * only sees static strings.
 */

import { TRUE_COLORS, type TrueColor } from "../theme/Theme";
import type { TaskBoardPriority } from "./types";

export interface TaskBoardColumnTokens {
  /** Coloured top edge of a column well. */
  edge: string;
  /** The selected chip's rim and wash on the mobile rung — the column's
   *  colour as the thumb knows it: identity around the name, not a top edge. */
  chip: string;
  /** An idle chip's rim on the mobile rung — the column's colour, the
   *  border only and half-voiced, so the row reads as a palette before
   *  anything is picked; selection still raises it to the full `chip`. */
  chipIdle: string;
  /** WIP readout when the column is at or over its limit. */
  wipFull: string;
}

export function getTaskBoardColumnTokens(c: TrueColor): TaskBoardColumnTokens {
  return {
    edge: `border-t-${c}-500`,
    chip: `ring-${c}-500 bg-${c}-500/10`,
    chipIdle: `ring-${c}-500/50`,
    wipFull: `text-${c}-600 dark:text-${c}-400`,
  };
}

export interface TaskBoardChipTokens {
  /** Priority chips and coloured tags. */
  chip: string;
}

export function getTaskBoardChipTokens(c: TrueColor): TaskBoardChipTokens {
  return { chip: `bg-${c}-100 text-${c}-700 dark:bg-${c}-500/20 dark:text-${c}-300` };
}

/**
 * The vocabulary a board uses when the app says nothing: P0 down to P5,
 * index 0 the highest. A custom `priorities` array replaces this wholesale —
 * same rule, your order is the rank.
 */
export const DEFAULT_TASKBOARD_PRIORITIES: TaskBoardPriority[] = [
  { id: "p0", label: "P0", color: "rose" },
  { id: "p1", label: "P1", color: "red" },
  { id: "p2", label: "P2", color: "orange" },
  { id: "p3", label: "P3", color: "amber" },
  { id: "p4", label: "P4", color: "blue" },
  { id: "p5", label: "P5", color: "neutral" },
];

export interface TaskBoardCardToneTokens {
  /** Tinted card on a solid board — opaque in both schemes, so the drag
   *  clone (portaled over anything) can use it too. */
  solid: string;
  /** Tinted card on a translucent (glass) board. */
  glass: string;
}

export function getTaskBoardCardToneTokens(c: TrueColor): TaskBoardCardToneTokens {
  return {
    solid: `bg-${c}-50 ring-${c}-200 dark:bg-${c}-950 dark:ring-${c}-500/30`,
    glass: `bg-${c}-100/60 ring-${c}-300/50 dark:bg-${c}-500/15 dark:ring-${c}-400/30`,
  };
}

export interface TaskBoardBoardToneTokens {
  /** An untoned card on a solid board of this hue, one step lighter than the
   *  board's fill — the hue twin of the nested-panel depth step. Opaque in
   *  both schemes, so the drag clone (portaled over anything) can use it. */
  cardSolid: string;
  /** The same step on a translucent (glass) board. */
  cardGlass: string;
  /** Lane chrome — the fixed lane column and the sticky headers — one step
   *  deeper than the board's fill, opaque enough that cards scrolling beneath
   *  don't bleed through. */
  chromeSolid: string;
  chromeGlass: string;
}

/**
 * The board's own tone, handed to everything that has no tone of its own.
 *
 * An untoned card is not a neutral slab on a tinted board: it takes the
 * board's hue one step lighter, so a violet board lifts its cards into
 * violet too. Lanes' fixed column and header row take the same hue one step
 * *deeper* — the chrome is ground, the cards are above it. `tone="none"`
 * never calls this; its surfaces stay the plain neutral classes.
 *
 * Static classes, so Tailwind's scanner sees every rung.
 */
export function getTaskBoardBoardToneTokens(c: TrueColor): TaskBoardBoardToneTokens {
  return {
    // Rings deliberately reuse the rungs the own-tone card wears — the
    // safelist already pays for them; only the fills step.
    cardSolid: `bg-${c}-50 ring-${c}-200 dark:bg-${c}-900 dark:ring-${c}-500/30`,
    cardGlass: `bg-${c}-100/50 ring-${c}-300/50 dark:bg-${c}-500/10 dark:ring-${c}-400/30`,
    chromeSolid: `bg-${c}-200/70 dark:bg-${c}-950`,
    chromeGlass: `bg-${c}-200/40 dark:bg-${c}-950/70`,
  };
}

export interface TaskBoardPeerTokens {
  /** Ring on a card a peer is holding. */
  ring: string;
  /** The remote ghost card in the peer's target slot. */
  ghost: string;
  /** The name tag riding the ghost / held card. */
  label: string;
}

export function getTaskBoardPeerTokens(c: TrueColor): TaskBoardPeerTokens {
  return {
    ring: `ring-${c}-500`,
    ghost: `border-${c}-500 bg-${c}-500/10`,
    label: `bg-${c}-500 text-white`,
  };
}

export interface TaskBoardSelectionTokens {
  /** Selected card ring. */
  ring: string;
  /** Drop insertion line. */
  line: string;
  /** Floating drag clone ring. */
  clone: string;
}

export function getTaskBoardSelectionTokens(c: TrueColor): TaskBoardSelectionTokens {
  return {
    ring: `ring-2 ring-${c}-500`,
    line: `bg-${c}-500`,
    clone: `ring-2 ring-${c}-400/50`,
  };
}

// Peers get the saturated hues only — grey peers would read as "disabled".
const PEER_PALETTE = TRUE_COLORS.filter(
  (c) => !["slate", "gray", "zinc", "neutral", "stone"].includes(c),
) as TrueColor[];

/** A stable colour for a user id (FNV-1a over the id). */
export function peerColor(userId: string): TrueColor {
  let h = 0x811c9dc5;
  for (let i = 0; i < userId.length; i++) {
    h ^= userId.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return PEER_PALETTE[(h >>> 0) % PEER_PALETTE.length];
}
