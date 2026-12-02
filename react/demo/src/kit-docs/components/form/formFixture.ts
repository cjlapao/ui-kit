import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * Form as data.
 *
 * Three components, one playground: `FormSection` is a Panel with a header and
 * a footer, `FormLayout` is the grid inside it, `FormField` wires one control.
 * Only the field's own props can reach the control, so the state is split by
 * which component prints them (`set: "section" | "layout" | "field"`) and the
 * readers below say what each component does with what it is given.
 * -------------------------------------------------------------------------- */

export const SECTION_TITLE = "Account details";
export const SECTION_DESCRIPTION = "These are shown on your public profile.";
export const FIELD_LABEL = "First name";
export const SECOND_LABEL = "Role";
export const FIELD_DESCRIPTION = "As it appears on your badge.";
export const HINT = "Shown under the control.";
export const HELP_TEXT = "You can change this later.";
export const OPTIONAL_LABEL = "Optional";
export const FIRST_PLACEHOLDER = "Ada";
export const SECOND_PLACEHOLDER = "Designer";
export const FOOTER_CANCEL = "Cancel";
export const FOOTER_SAVE = "Save changes";
export const LABEL_ACTION = "Undo";
export const FIELD_HELP = "Enter the name that should appear on your badge.";

/** What `error` can be set to. `"none"` is the sentinel for "no error". */
export const ERROR_OPTIONS = [
  { value: "none", label: "No error" },
  { value: "This field needs attention.", label: "Needs attention" },
  { value: "Choose at least one option.", label: "Pick one" },
];

/** The kit's own scale, plus the case nobody writes down: leaving it unset. */
export const STATUS_OPTIONS = [
  { value: "auto", label: "Let the error decide" },
  { value: "none", label: "None" },
  { value: "error", label: "Error" },
  { value: "success", label: "Success" },
];

export const CHILD_OPTIONS = [
  { value: "input", label: "A bare control" },
  { value: "wrapped", label: "A div wrapped around it" },
];

export const COUNT_OPTIONS = [
  { value: "1", label: "One field" },
  { value: "2", label: "Two fields" },
];

export const COLUMN_OPTIONS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
];

export const ALIGN_OPTIONS = [
  { value: "start", label: "Start" },
  { value: "center", label: "Center" },
  { value: "stretch", label: "Stretch" },
];

export const FIELD_LAYOUT_OPTIONS = [
  { value: "stacked", label: "Stacked" },
  { value: "inline", label: "Inline" },
];

export const WIDTH_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "full", label: "Full" },
];

export const GLASS_AUTO = "panel";

export const STAGE_CLASS = "kit-docs-form-stage";
/** On the FormSection's own root, which is the Panel's. */
export const SECTION_CLASS = "kit-docs-form-section";

export const WIRING_REPORT = "wiring";
export const NOTES_REPORT = "notes";
export const GRID_REPORT = "grid";

/* --------------------------------- readers -------------------------------- */

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flagOf = (state: PlaygroundState, id: string, fallback: boolean): boolean => {
  const value = state[id];
  return typeof value === "boolean" ? value : fallback;
};

const choiceOf = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

/* ---- the section, which is a Panel with a header and a footer ---- */

export const titleOf = (state: PlaygroundState): string => textOf(state, "title");
export const sectionDescriptionOf = (state: PlaygroundState): string =>
  textOf(state, "sectionDescription");
export const showsFooter = (state: PlaygroundState): boolean =>
  flagOf(state, "footer", true);
export const paddingOf = (state: PlaygroundState): string =>
  choiceOf(state, "padding", "md");
export const sectionVariantOf = (state: PlaygroundState): string =>
  choiceOf(state, "variant", "elevated");
export const onGlassSection = (state: PlaygroundState): boolean =>
  sectionVariantOf(state) === "liquid-glass";
export const sectionToneOf = (state: PlaygroundState): string =>
  choiceOf(state, "tone", "none");
export const isTinted = (state: PlaygroundState): boolean =>
  sectionToneOf(state) !== "none";
export const cornerOf = (state: PlaygroundState): string =>
  choiceOf(state, "corner", "rounded-md");
export const raisesSurface = (state: PlaygroundState): boolean =>
  flagOf(state, "raisedSurface", false);
export const vibrancyOf = (state: PlaygroundState): string =>
  choiceOf(state, "vibrancy", GLASS_AUTO);
export const glassOpacityOf = (state: PlaygroundState): string =>
  choiceOf(state, "glassOpacity", GLASS_AUTO);
export const specularOf = (state: PlaygroundState): string =>
  choiceOf(state, "specularMode", GLASS_AUTO);

/* ---- the grid ---- */

export const columnsOf = (state: PlaygroundState): number =>
  Number(choiceOf(state, "columns", "2"));
export const alignOf = (state: PlaygroundState): string =>
  choiceOf(state, "align", "stretch");
export const gapOf = (state: PlaygroundState): string => choiceOf(state, "gap", "md");
export const verticalPaddingOf = (state: PlaygroundState): string =>
  choiceOf(state, "verticalPadding", "sm");
export const fieldCount = (state: PlaygroundState): number =>
  Number(choiceOf(state, "count", "2"));

/* ---- the field, which is the only one that touches the control ---- */

export const labelOf = (state: PlaygroundState): string => textOf(state, "label");
export const labelForOf = (state: PlaygroundState): string =>
  textOf(state, "labelFor");
export const fieldDescriptionOf = (state: PlaygroundState): string =>
  textOf(state, "fieldDescription");
export const hintOf = (state: PlaygroundState): string => textOf(state, "hint");
export const helpTextOf = (state: PlaygroundState): string =>
  textOf(state, "helpText");
export const errorOf = (state: PlaygroundState): string => {
  const value = choiceOf(state, "error", "none");
  return value === "none" ? "" : value;
};
export const showError = (state: PlaygroundState): boolean => errorOf(state) !== "";
/** What the reader set, before the kit derives anything. */
export const statusChoiceOf = (state: PlaygroundState): string =>
  choiceOf(state, "status", "auto");
/** What the kit ends up with — `validationStatus ?? (error ? "error" : "none")`. */
export const effectiveStatus = (state: PlaygroundState): string =>
  statusChoiceOf(state) === "auto" ? (showError(state) ? "error" : "none") : statusChoiceOf(state);
export const isRequired = (state: PlaygroundState): boolean =>
  flagOf(state, "required", false);
export const optionalLabelOf = (state: PlaygroundState): string =>
  textOf(state, "optionalLabel");
/** `optionalLabel` is drawn only when the field is not required. */
export const showsOptionalMark = (state: PlaygroundState): boolean =>
  !isRequired(state) && optionalLabelOf(state) !== "";
export const showsLabelAction = (state: PlaygroundState): boolean =>
  flagOf(state, "labelAction", false);
export const showsFieldHelp = (state: PlaygroundState): boolean =>
  flagOf(state, "fieldHelp", false);
export const fieldLayoutOf = (state: PlaygroundState): string =>
  choiceOf(state, "layout", "stacked");
export const isInline = (state: PlaygroundState): boolean =>
  fieldLayoutOf(state) === "inline";
export const fieldSizeOf = (state: PlaygroundState): string =>
  choiceOf(state, "fieldSize", "md");
export const widthOf = (state: PlaygroundState): string => choiceOf(state, "width", "auto");
export const childOf = (state: PlaygroundState): string => choiceOf(state, "child", "input");
export const isWrapped = (state: PlaygroundState): boolean => childOf(state) === "wrapped";

/* ---- what the clone will write, in the order the kit writes it ---- */

/** The notes the kit will hand to `aria-describedby`, in its own order. */
export const describedByIds = (state: PlaygroundState): string[] => {
  const id = announcedId(state);
  const ids: string[] = [];
  if (fieldDescriptionOf(state) !== "") ids.push(`${id}-description`);
  if (helpTextOf(state) !== "") ids.push(`${id}-help`);
  if (showError(state)) ids.push(`${id}-error`);
  if (hintOf(state) !== "") ids.push(`${id}-hint`);
  return ids;
};

/** The ids listed on the control that are not on screen — a replaced hint. */
export const danglingDescribedBy = (state: PlaygroundState): string[] =>
  showError(state) && hintOf(state) !== ""
    ? [`${announcedId(state)}-hint`]
    : [];

/**
 * The id the label points at. `labelFor` wins, then the child's own `id`, then
 * one FormField generates; a wrapper swallows it either way.
 */
export const announcedId = (state: PlaygroundState): string =>
  labelForOf(state) !== "" ? labelForOf(state) : "the id FormField generates";

/** Does the element carrying that id answer to it? A wrapper says no. */
export const controlAnswers = (state: PlaygroundState): boolean => !isWrapped(state);

/** The wiring, in the reader's words, for the stage's own line. */
export const wiringReadout = (state: PlaygroundState): string => {
  const target = announcedId(state);
  if (!labelOf(state)) {
    return "there is no label element, so nothing above the control names it";
  }
  if (isWrapped(state)) {
    return `the label points at ${target}, and it is the wrapper div that answers to it — the input underneath carries no id, no description and no invalid state`;
  }
  const marks = [
    "aria-describedby",
    ...(effectiveStatus(state) === "error" ? ["aria-invalid"] : []),
    ...(isRequired(state) ? ["aria-required"] : []),
  ];
  return `the label points at ${target}, and the control answers to it with ${marks.join(
    " and ",
  )}`;
};

/** The notes under and above the control, as the kit lays them out. */
export const notesReadout = (state: PlaygroundState): string => {
  const pieces: string[] = [];
  if (fieldDescriptionOf(state) !== "") pieces.push("description");
  if (helpTextOf(state) !== "") pieces.push("help text");
  if (showError(state)) pieces.push("error");
  if (hintOf(state) !== "") pieces.push(showError(state) ? "hint (replaced)" : "hint");
  if (pieces.length === 0) return "no notes at all — the control stands alone";
  return `wired notes: ${pieces.join(", ")}`;
};

/** What the grid is doing to the row. */
export const gridReadout = (state: PlaygroundState): string => {
  const columns = columnsOf(state);
  const align = alignOf(state);
  const fields = fieldCount(state);
  const row =
    align === "stretch"
      ? "stretched, so every field spends the spare height on a spacer and the controls start on one line"
      : align === "start"
        ? "top-aligned, so labels start on one line and the controls drift by however much top matter each field carries"
        : "centred as whole fields";
  return `${String(fields)} field${fields === 1 ? "" : "s"} in ${String(
    columns,
  )} column${columns === 1 ? "" : "s"}, rows ${row}`;
};
