import type { ComponentFormat } from "../theme";
import { pickThumbFloor } from "./thumbRung";

/**
 * What the two option groups — `MultiSelectPanel`'s grid of selectable cards and
 * `MultiSelectPills`' wrapping row of pill buttons — draw on each rung of the
 * theme's format ladder.
 *
 * Neither component has a popup, so neither has a sheet: both are always-visible
 * fieldsets, and what a phone costs them is reach, not chrome. Hence the small
 * table — a floor, and for the panel a column count. Neither rung removes
 * anything: no option, description, label pill, legend or helper text is dropped,
 * and there is deliberately no `+N` cap here (the pills' `+N` folklore belongs to
 * `Picker`, whose pills live in a one-line trigger; here every pill is already
 * its own control, and hiding options on the smallest screen to save a row a
 * finger can reach is the wrong trade).
 *
 * Every field is a *default*: a rung moves what the component uses when the
 * caller stayed silent, and never overrides what the caller pinned. Desktop
 * entries are `undefined` — which is how "the desktop render is today's render,
 * byte for byte" is guaranteed rather than hoped for.
 */

export type MultiSelectPanelRung = {
  isMobile: boolean;
  isTablet: boolean;
  /**
   * Floor for a selectable card, appended to the card's own classes.
   *
   * The card is the control: `Panel` carries the `role="checkbox"` and the
   * `onClick`, so flooring the card floors the tap target. The 20px checkbox box
   * inside it is decoration by comparison — growing *that* would drag the label
   * to `text-lg` to buy reach the card already provides.
   */
  cardFloorClass: string | undefined;
  /**
   * Grid tracks when the caller stayed silent. `undefined` means "the
   * component's own default", which is 2 — so a rung that names no column count
   * cannot override one, and desktop resolves exactly what it resolved before.
   * A caller who wrote `columns={3}` keeps 3 columns on a phone, awkward as
   * that will be: the rung is the default, not the decision.
   */
  columns: number | undefined;
};

const PANEL_DESKTOP: MultiSelectPanelRung = {
  isMobile: false,
  isTablet: false,
  cardFloorClass: undefined,
  columns: undefined,
};

const PANEL_TABLET: MultiSelectPanelRung = {
  ...PANEL_DESKTOP,
  isTablet: true,
  // Same composition, same column count — a 768px screen has room for two cards
  // side by side. What it has less of is precision, so the cards grow taller.
  cardFloorClass: pickThumbFloor("tablet"),
};

const PANEL_MOBILE: MultiSelectPanelRung = {
  ...PANEL_DESKTOP,
  isMobile: true,
  // One column: at two, a card on a 390px screen is ~180px wide and a two-word
  // option wraps into the floor. The width the phone does not have is spent on
  // the target instead.
  columns: 1,
  cardFloorClass: pickThumbFloor("mobile"),
};

/** The panel's rung. `undefined` is `desktop` — the ladder's default. */
export function pickMultiSelectPanelRung(
  format: ComponentFormat | undefined,
): MultiSelectPanelRung {
  if (format === "mobile") return PANEL_MOBILE;
  if (format === "tablet") return PANEL_TABLET;
  return PANEL_DESKTOP;
}

export type MultiSelectPillsRung = {
  isMobile: boolean;
  isTablet: boolean;
  /**
   * Floor for a pill. The whole pill is the control — `Pill` renders a
   * `<button>` because it is given an `onClick` — so this floor *is* the tap
   * target's height, and at `md` the target it replaces is 24px (`h-6`).
   */
  pillFloorClass: string | undefined;
};

const PILLS_DESKTOP: MultiSelectPillsRung = {
  isMobile: false,
  isTablet: false,
  pillFloorClass: undefined,
};

const PILLS_TABLET: MultiSelectPillsRung = {
  ...PILLS_DESKTOP,
  isTablet: true,
  pillFloorClass: pickThumbFloor("tablet"),
};

const PILLS_MOBILE: MultiSelectPillsRung = {
  ...PILLS_DESKTOP,
  isMobile: true,
  pillFloorClass: pickThumbFloor("mobile"),
};

/** The pills' rung. `undefined` is `desktop` — the ladder's default. */
export function pickMultiSelectPillsRung(
  format: ComponentFormat | undefined,
): MultiSelectPillsRung {
  if (format === "mobile") return PILLS_MOBILE;
  if (format === "tablet") return PILLS_TABLET;
  return PILLS_DESKTOP;
}
