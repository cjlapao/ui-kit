import type { PlaygroundState } from "../../shared/playground/schema";
import type {
  DatePickerAppendTo,
  DatePickerSelectionMode,
  GlowIntensity,
  InputSize,
  InputValidationStatus,
  InputVariant,
  SurfaceCorner,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";

/* -------------------------------------------------------------------------- *
 * One fixture for the playground, the stage and both test files: the strings
 * and class hooks the page prints, and the readers that turn playground state
 * into props. Nothing here styles anything — the hooks exist so the tests can
 * find the elements the kit itself drew.
 * -------------------------------------------------------------------------- */

/** Stage hooks. The kit draws the field; these only say where to look. */
export const STAGE_CLASS = "kit-docs-datepicker-stage";
export const FIELD_CLASS = "kit-docs-datepicker-field";
export const INPUT_CLASS = "kit-docs-datepicker-input";
export const PANEL_CLASS = "kit-docs-datepicker-panel";

/** The kit's own overlay hook — present while the calendar is on screen. */
export const OVERLAY_CLASS = "dp-date-picker-overlay";

/** The copy the stage types into the field. */
export const PLACEHOLDER = "Pick a date";
export const RANGE_PLACEHOLDER = "Pick a range";
export const ARIA_LABEL = "Departure";

/** What the field shows for those values in the default `MMM d, yyyy`. */
export const DATE_FORMAT = "MMM d, yyyy";
export const TEXT_SINGLE = "Jun 12, 2026";
export const TEXT_RANGE = "Jun 3, 2026 - Jun 9, 2026";

/** The value the specimen opens with, so the calendar has a month to show. */
export const SINGLE_VALUE = new Date(2026, 5, 12);
export const RANGE_START = new Date(2026, 5, 3);
export const RANGE_END = new Date(2026, 5, 9);
export const MONTH_TITLE = "June 2026";

/** The constraint window, typed the way a caller would type it. */
export const MIN_DATE = "2026-06-04";
export const MAX_DATE = "2026-06-24";

/** Every accessible name the calendar draws out of the catalog. */
export const TOGGLE_NAME = "Choose a date";
export const TOGGLE_RANGE_NAME = "Choose a date range";
export const CLEAR_FIELD_NAME = "Clear date";
export const CLEAR_RANGE_NAME = "Clear date range";
export const GRID_NAME = "Calendar";
export const TODAY_NAME = "Today";
export const CLEAR_BAR_NAME = "Clear";
export const CHOOSE_MONTH_NAME = "Choose month";
export const CHOOSE_YEAR_NAME = "Choose year";

/** The weekday header: short names in the cell, full names in its `abbr`. */
export const WEEKDAY_MONDAY_FIRST = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const WEEKDAY_SUNDAY_FIRST = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAY_ABBR_MONDAY_FIRST = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/** Readouts under the stage. */
export const VALUE_REPORT = "value";
export const CONSTRAINT_REPORT = "constraint";

const read = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

const flag = (state: PlaygroundState, id: string, fallback: boolean): boolean => {
  const value = state[id];
  return typeof value === "boolean" ? value : fallback;
};

// ── Readers ─────────────────────────────────────────────────────────────────

export const modeOf = (state: PlaygroundState): DatePickerSelectionMode =>
  read(state, "mode", "single") === "range" ? "range" : "single";

export const isRange = (state: PlaygroundState): boolean => modeOf(state) === "range";

/** The date-fns tokens the reader typed — the prop that used to be called `format`. */
export const dateFormatOf = (state: PlaygroundState): string =>
  read(state, "dateFormat", DATE_FORMAT);

/**
 * The rung the field and the calendar dress themselves for. The unset answer is
 * `desktop`, which is what the component's own default is, so the snippet prints
 * nothing until the reader moves the control.
 */
export const rungOf = (state: PlaygroundState): "desktop" | "tablet" | "mobile" => {
  const value = state.format;
  return value === "mobile" || value === "tablet" ? value : "desktop";
};

/**
 * What the empty field says. The reader's words win; an empty box is not a
 * missing prompt but the prompt each mode carries on its own.
 */
export const placeholderOf = (state: PlaygroundState): string => {
  const typed = typeof state.placeholder === "string" ? state.placeholder : "";
  if (typed !== "") return typed;
  return isRange(state) ? RANGE_PLACEHOLDER : PLACEHOLDER;
};

export const ariaLabelOf = (state: PlaygroundState): string | undefined => {
  const value = state.ariaLabel;
  return typeof value === "string" && value !== "" ? value : undefined;
};

export const sizeOf = (state: PlaygroundState): InputSize =>
  read(state, "size", "md") as InputSize;

export const variantOf = (state: PlaygroundState): InputVariant =>
  read(state, "variant", "flat") as InputVariant;

export const toneOf = (state: PlaygroundState): TrueColor =>
  read(state, "tone", "blue") as TrueColor;

export const fillToneOf = (state: PlaygroundState): TrueColor | undefined => {
  const value = state.fillTone;
  return typeof value === "string" && value !== ""
    ? (value as TrueColor)
    : undefined;
};

export const glowOf = (state: PlaygroundState): GlowIntensity =>
  read(state, "glow", "subtle") as GlowIntensity;

export const statusOf = (state: PlaygroundState): InputValidationStatus =>
  read(state, "status", "none") as InputValidationStatus;

export const readonlyOf = (state: PlaygroundState): boolean =>
  flag(state, "readonly", false);

export const disabledOf = (state: PlaygroundState): boolean =>
  flag(state, "disabled", false);

export const inlineOf = (state: PlaygroundState): boolean => flag(state, "inline", false);

export const appendToOf = (state: PlaygroundState): DatePickerAppendTo =>
  read(state, "appendTo", "body") === "self" ? "self" : "body";

export const showOnFocusOf = (state: PlaygroundState): boolean =>
  flag(state, "showOnFocus", true);

export const hideOnSelectOf = (state: PlaygroundState): boolean =>
  flag(state, "hideOnSelect", true);

export const hideOnRangeOf = (state: PlaygroundState): boolean =>
  flag(state, "hideOnRangeSelection", false);

export const otherMonthsOf = (state: PlaygroundState): boolean =>
  flag(state, "otherMonths", true);

export const selectOtherOf = (state: PlaygroundState): boolean =>
  flag(state, "selectOther", false);

export const weekStartsOnOf = (state: PlaygroundState): 0 | 1 =>
  read(state, "weekStart", "1") === "0" ? 0 : 1;

export const showClearOf = (state: PlaygroundState): boolean =>
  flag(state, "showClear", false);

export const showBarOf = (state: PlaygroundState): boolean =>
  flag(state, "showButtonBar", false);

export const minDateOf = (state: PlaygroundState): string | undefined => {
  const value = state.minDate;
  return typeof value === "string" && value !== "" ? value : undefined;
};

export const maxDateOf = (state: PlaygroundState): string | undefined => {
  const value = state.maxDate;
  return typeof value === "string" && value !== "" ? value : undefined;
};

export const panelVariantOf = (state: PlaygroundState): "auto" | SurfaceVariant =>
  read(state, "panelVariant", "auto") as "auto" | SurfaceVariant;

export const panelToneOf = (state: PlaygroundState): "auto" | SurfaceTone =>
  read(state, "panelTone", "auto") as "auto" | SurfaceTone;

export const panelCornerOf = (state: PlaygroundState): SurfaceCorner =>
  read(state, "panelCorner", "auto") as SurfaceCorner;

export const raisedOf = (state: PlaygroundState): boolean =>
  flag(state, "raised", false);

// ── Derived facts the stage reports in words ────────────────────────────────

/** The value the specimen holds for the current mode. */
export const valueOf = (state: PlaygroundState): Date | [Date, Date | null] =>
  isRange(state) ? [RANGE_START, RANGE_END] : SINGLE_VALUE;

/** A `Date` as `2026-06-12`, read off its own parts — no timezone to drift. */
export const isoOf = (value: Date): string =>
  `${String(value.getFullYear())}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(
    value.getDate(),
  ).padStart(2, "0")}`;

/** What the field is holding, said in a way no date token can contradict. */
export const valueReadout = (state: PlaygroundState): string => {
  const tokens = dateFormatOf(state);
  return isRange(state)
    ? `${isoOf(RANGE_START)} → ${isoOf(RANGE_END)}, written as ${tokens}`
    : `${isoOf(SINGLE_VALUE)}, written as ${tokens}`;
};

/** What the input should be showing, in the default format only. */
export const textOf = (state: PlaygroundState): string =>
  dateFormatOf(state) === DATE_FORMAT
    ? isRange(state)
      ? TEXT_RANGE
      : TEXT_SINGLE
    : "";

/** The name the field's clear icon carries, or `null` when it is not drawn. */
export const clearNameOf = (state: PlaygroundState): string | null => {
  if (!showClearOf(state) || inlineOf(state) || disabledOf(state)) return null;
  return isRange(state) ? CLEAR_RANGE_NAME : CLEAR_FIELD_NAME;
};

/** Whether a Today/Clear row should be under the grid. */
export const barOf = (state: PlaygroundState): boolean => showBarOf(state);

/** The constraint window the reader typed, or `null` for an open calendar. */
export const windowOf = (state: PlaygroundState): string | null => {
  const from = minDateOf(state);
  const to = maxDateOf(state);
  if (from === undefined && to === undefined) return null;
  return `${from ?? "any day"} → ${to ?? "any day"}`;
};
