import type { ControlSize, PickerItem } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * The FieldRow playground, as data.
 *
 * `FieldRow` has three props — `gap`, `children`, `className` — so almost every
 * lever here is a decision about the *children*: how many fields, what sits
 * inside them, whether one has been wrapped in a div, whether a label-less
 * button closes the row. Those decisions are exactly what the row can and
 * cannot see, which is the thing the page is trying to teach.
 * -------------------------------------------------------------------------- */

/* ------------------------------- stage hooks ------------------------------ */

export const STAGE_CLASS = "kit-docs-fieldrow-stage";
/** On the grid root, so a test can tell the kit's row from the page's box. */
export const ROW_CLASS = "kit-docs-fieldrow-row";
/** The plain flex line the children sit on once there is no row. */
export const PLAIN_CLASS = "kit-docs-fieldrow-plain";
/** On every `FormField`, so the fields are findable whatever they contain. */
export const FIELD_CLASS = "kit-docs-fieldrow-field";
/** The page's own wrapper — the one the row cannot see through. */
export const WRAP_CLASS = "kit-docs-fieldrow-wrap";
/** The trailing action, so a test can tell it from a control. */
export const ACTION_CLASS = "kit-docs-fieldrow-action";

export const BANDS_REPORT = "bands";
export const CELLS_REPORT = "cells";
export const FILL_REPORT = "fill";

/* --------------------------------- the copy -------------------------------- */

export const FIRST_LABEL = "Deployment region";
export const SECOND_LABEL = "Kind";
export const THIRD_LABEL = "Replicas";
export const DESCRIPTION = "Pick where the workload lands.";
export const HINT = "Regions near your users.";
export const HELP_TEXT = "Whole numbers, 1 to 20.";
export const BUTTON_LABEL = "Deploy";

export const INPUT_PLACEHOLDER = "service-name";
export const COMBO_PLACEHOLDER = "Any kind";
export const SELECT_PLACEHOLDER = "Any kind";

export const FIRST_WIDTH = "w-72 max-w-full";
export const SECOND_WIDTH = "w-40 shrink-0";
export const THIRD_WIDTH = "w-28 shrink-0";

/** Two-line items: the subtitle is what makes a trigger taller than its box. */
export const REGION_ITEMS: PickerItem[] = [
  { id: "eu", title: "eu-west-1", subtitle: "Ireland" },
  { id: "us", title: "us-east-1", subtitle: "N. Virginia" },
];
/** The same two options with nothing under the title. */
export const PLAIN_ITEMS: PickerItem[] = [
  { id: "eu", title: "eu-west-1" },
  { id: "us", title: "us-east-1" },
];
export const REGION_ID = "eu";
export const REGION_TITLE = "eu-west-1";
export const REGION_SUBTITLE = "Ireland";

export const KINDS = ["function", "method", "type", "file"];
export const KIND = "method";

/** What the shared scale reserves at md, from the same table the kit uses. */
export const TWO_LINE_FLOOR = "min-h-[54px]";
export const ONE_LINE_FLOOR = "min-h-[38px]";

/** The column half of the row's gap, size by size. */
export const GAP_COLUMN: Record<string, string> = {
  xs: "gap-x-2",
  sm: "gap-x-3",
  md: "gap-x-4",
  lg: "gap-x-6",
  xl: "gap-x-8",
};
/** The row half never moves: it is a single line of fields. */
export const GAP_ROW = "gap-y-2";

/* --------------------------------- options -------------------------------- */

export const SECOND_OPTIONS = [
  { value: "combobox", label: "a combobox" },
  { value: "input", label: "an input" },
  { value: "select", label: "a native select" },
];

export const COUNT_OPTIONS = [
  { value: "2", label: "two fields" },
  { value: "3", label: "three fields" },
];

export const WIDTH_OPTIONS = [
  { value: "auto", label: "its content's own width" },
  { value: "full", label: "the width it is given" },
];

/* --------------------------------- readers -------------------------------- */

const text = (state: PlaygroundState, id: string): string =>
  typeof state[id] === "string" ? state[id] : "";

const word = (state: PlaygroundState, id: string, fallback: string): string =>
  typeof state[id] === "string" && state[id] !== "" ? state[id] : fallback;

const flag = (state: PlaygroundState, id: string, fallback: boolean): boolean =>
  typeof state[id] === "boolean" ? state[id] : fallback;

/** Are the children laid out by a `FieldRow`, or by an ordinary flex line? */
export const inRowOf = (state: PlaygroundState): boolean => flag(state, "inRow", true);

export const gapOf = (state: PlaygroundState): ControlSize =>
  word(state, "gap", "md") as ControlSize;

/** Explicit grid tracks; blank keeps FieldRow's automatic sizing. */
export const columnsOf = (state: PlaygroundState): string => text(state, "columns").trim();
export const actionAlignOf = (state: PlaygroundState): "stretch" | "center" =>
  state.actionAlign === "center" ? "center" : "stretch";

export const rowClassNameOf = (state: PlaygroundState): string => text(state, "className");

export const fieldCountOf = (state: PlaygroundState): number =>
  Number(word(state, "count", "2")) === 3 ? 3 : 2;

export const secondKindOf = (state: PlaygroundState): string =>
  word(state, "second", "combobox");

export const hasButtonOf = (state: PlaygroundState): boolean =>
  flag(state, "withButton", true);

/** True when the page has put a `div` between the row and one of its fields. */
export const wrapsFieldOf = (state: PlaygroundState): boolean => flag(state, "wrapped", false);

/** Whether the picker's items carry a subtitle, which is what makes it tall. */
export const richTriggerOf = (state: PlaygroundState): boolean =>
  flag(state, "subtitle", true);

export const itemsOf = (state: PlaygroundState): PickerItem[] =>
  richTriggerOf(state) ? REGION_ITEMS : PLAIN_ITEMS;

export const labelOneOf = (state: PlaygroundState): string => text(state, "label1");
export const labelTwoOf = (state: PlaygroundState): string => text(state, "label2");
export const labelThreeOf = (state: PlaygroundState): string => text(state, "label3");
export const descriptionOf = (state: PlaygroundState): string => text(state, "description");
export const hintOf = (state: PlaygroundState): string => text(state, "hint");
export const helpTextOf = (state: PlaygroundState): string => text(state, "helpText");

export const showsDescriptionOf = (state: PlaygroundState): boolean => descriptionOf(state) !== "";
export const showsHintOf = (state: PlaygroundState): boolean => hintOf(state) !== "";
export const showsHelpOf = (state: PlaygroundState): boolean => helpTextOf(state) !== "";

export const fieldSizeOf = (state: PlaygroundState): ControlSize =>
  word(state, "fieldSize", "md") as ControlSize;

export const widthOf = (state: PlaygroundState): string => word(state, "width", "auto");

export const isRequiredOf = (state: PlaygroundState): boolean =>
  flag(state, "required", false);

/** How many notes bands the row has anything to size itself by. */
export const notesCount = (state: PlaygroundState): number =>
  (showsDescriptionOf(state) ? 1 : 0) +
  (showsHintOf(state) ? 1 : 0) +
  (fieldCountOf(state) === 3 && showsHelpOf(state) ? 1 : 0);

/** How many of the row's children are fields the row can actually see. */
export const visibleFields = (state: PlaygroundState): number =>
  fieldCountOf(state) - (wrapsFieldOf(state) ? 1 : 0);

/** How many children the row had to put in a control-band cell of its own. */
export const controlCells = (state: PlaygroundState): number =>
  (hasButtonOf(state) ? 1 : 0) + (wrapsFieldOf(state) ? 1 : 0);

/* -------------------------------- readouts -------------------------------- */

export const bandsReadout = (state: PlaygroundState): string => {
  if (!inRowOf(state)) {
    return "no row, no bands — these are flex items and each box keeps its own height";
  }
  const seen = visibleFields(state);
  const hidden = wrapsFieldOf(state) ? ", one field hidden behind a div" : "";
  return `one grid on bands auto · 1fr · auto; ${seen} field${seen === 1 ? "" : "s"} span all three with subgrid${hidden}`;
};

export const cellsReadout = (state: PlaygroundState): string => {
  if (!inRowOf(state)) return "nothing was placed in a band";
  const parts: string[] = [];
  if (hasButtonOf(state)) parts.push("the label-less button");
  if (wrapsFieldOf(state)) parts.push("the field inside a div");
  if (parts.length === 0) return "every child is a field the row recognised";
  return `${parts.join(" and ")} went into a control-band cell alone, at row 2`;
};

export const fillReadout = (state: PlaygroundState): string => {
  const total = fieldCountOf(state) + (hasButtonOf(state) ? 1 : 0);
  if (inRowOf(state)) {
    if (actionAlignOf(state) === "center" && hasButtonOf(state)) {
      return "fields fill the band; the action keeps its height and sits centered";
    }
    return `every control asks to fill the band, so all ${total} children ride one height`;
  }
  return richTriggerOf(state)
    ? `nothing fills — the picker alone floors itself at ${TWO_LINE_FLOOR} because its items carry a subtitle, and its ${total - 1} neighbours sit at their own height`
    : `nothing fills and nothing floors — all ${total} children sit at their own content height`;
};
