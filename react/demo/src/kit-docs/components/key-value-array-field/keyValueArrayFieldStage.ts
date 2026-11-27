import type { PlaygroundState } from "../../shared/playground/schema";
import {
  HELP_COLLAPSE,
  HELP_EXPAND,
  addTextOf,
  capOf,
  disabledOf,
  duplicateSentence,
  errorOf,
  fillToneOf,
  flagOf,
  helpOf,
  keyColumnOf,
  labelOf,
  limitSentence,
  rowsOf,
  rowsSentence,
  sizeOf,
  toneOf,
  valueColumnOf,
  variantOf,
  visibleOf,
} from "./keyValueArrayFieldFixture";

/* -------------------------------------------------------------------------- *
 * The stage says in prose what the field claims in attributes. jsdom lays no
 * card out and types no keystroke, so nothing here pretends to have seen one:
 * each sentence states what the DOM was asked to do, quoting a name or a class
 * only where that string is the contract.
 * -------------------------------------------------------------------------- */

const sentence = (clause: string): string =>
  clause === ""
    ? ""
    : `${clause.charAt(0).toUpperCase()}${clause.slice(1).replace(/\.+$/, "")}.`;

const quoted = (value: string): string => `“${value}”`;

const rowsClause = (state: PlaygroundState): string =>
  `the group is named ${quoted(labelOf(state))} and holds ${rowsSentence(rowsOf(state))}; ` +
  "the array is the value, so adding, editing and removing each hand a whole new array to the handler";

const columnsClause = (state: PlaygroundState): string => {
  const key = keyColumnOf(state);
  const value = valueColumnOf(state);
  return (
    `the two headings read ${quoted(key)} and ${quoted(value)} and are marked aria-hidden, ` +
    `because every input already carries its own name — ${quoted(`${key} 1`)} and ${quoted(`${value} 1`)}`
  );
};

const duplicateClause = (state: PlaygroundState): string => {
  const rows = rowsOf(state);
  if (rows.length === 0) return "";
  return duplicateSentence(rows, flagOf(state));
};

const limitClause = (state: PlaygroundState): string => limitSentence(capOf(state));

const errorClause = (state: PlaygroundState): string => {
  const message = errorOf(state);
  if (!message) return "";
  return (
    `the field-level message ${quoted(message)} sits under the rows with role=alert, ` +
    "and the group points at it with aria-describedby"
  );
};

const stateClause = (state: PlaygroundState): string => {
  if (!visibleOf(state)) {
    return "isVisible is false, so the component returns nothing — no card, no group, no add button";
  }
  if (!disabledOf(state)) return "";
  return (
    "disabled reaches every input, both remove buttons and the add button, " +
    "and a row added by a previous handler would join them on the next render"
  );
};

const cardClause = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  if (variant === "plain") {
    return "variant is plain, so there is no card at all: the rows sit in a plain wrapper and the surface belongs to the page";
  }
  const fill = fillToneOf(state);
  const hues =
    fill === undefined
      ? "one hue owns the card, the add button and the inputs’ focus"
      : `the card wears ${quoted(toneOf(state))} while its inputs’ fill answers to ${quoted(fill)}`;
  return `the rows sit in a card whose section reports data-variant=${quoted(variant)}, and ${hues}`;
};

/** The explainer only becomes a disclosure past this many characters. */
const HELP_CUT = 200;

const helpClause = (state: PlaygroundState): string => {
  const help = helpOf(state);
  if (!help) return "";
  const words = "those two words are written into the component and no prop overrides them";
  if (help.length <= HELP_CUT) {
    return (
      `the explainer is ${help.length} characters, under the ${HELP_CUT} it cuts at, ` +
      `so it shows whole with no disclosure button at all`
    );
  }
  return (
    `the explainer runs to ${help.length} characters, past the ${HELP_CUT} it cuts at, so it sits behind a ` +
    `button reading ${quoted(HELP_EXPAND)} until opened and then ${quoted(HELP_COLLAPSE)} — ` +
    words
  );
};

const addClause = (state: PlaygroundState): string =>
  `the add button says ${quoted(addTextOf(state))} at the ${quoted(sizeOf(state))} step, ` +
  "the same step both inputs and every remove button are on";

export const keyValueArrayFieldCaption = (state: PlaygroundState): string =>
  [
    rowsClause,
    columnsClause,
    duplicateClause,
    limitClause,
    errorClause,
    stateClause,
    cardClause,
    helpClause,
    addClause,
  ]
    .map((clause) => clause(state))
    .filter((clause) => clause !== "")
    .map(sentence)
    .join(" ");
