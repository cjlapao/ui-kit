import type { PlaygroundState } from "../../shared/playground/schema";
import {
  GAP_COLUMN,
  TWO_LINE_FLOOR,
  actionAlignOf,
  columnsOf,
  fieldCountOf,
  gapOf,
  hasButtonOf,
  notesCount,
  richTriggerOf,
  visibleFields,
  wrapsFieldOf,
  inRowOf,
} from "./fieldRowFixture";

/* -------------------------------------------------------------------------- *
 * The stage says in prose what the layout claims in classes. jsdom lays no
 * grid out, so nothing here pretends to have measured a pixel: every sentence
 * states what the DOM was asked to do, in the reader's language, with the
 * class name quoted when the class name is the contract.
 * -------------------------------------------------------------------------- */

const sentence = (clause: string): string =>
  clause === "" ? "" : `${clause.charAt(0).toUpperCase()}${clause.slice(1).replace(/\.+$/, "")}.`;

const quoted = (value: string): string => `“${value}”`;

const rowClause = (state: PlaygroundState): string =>
  inRowOf(state)
    ? `the row is one CSS grid laid out column by column on three bands — labels at ${quoted(
        "auto",
      )}, the controls on ${quoted("1fr")}, notes at ${quoted("auto")} — and its ${visibleFields(
        state,
      )} field${visibleFields(state) === 1 ? "" : "s"} span all three with subgrid`
    : `with no row to share bands with, these children are flex items on an ordinary line, and every box answers for its own height`;

const cellClause = (state: PlaygroundState): string => {
  if (!inRowOf(state)) return "";
  if (wrapsFieldOf(state)) {
    return `one field sits behind a ${quoted(
      "div",
    )}, and the row only recognises a field it can see directly, so that whole field was placed in the control band alone — its label never reaches the label band`;
  }
  if (hasButtonOf(state) && actionAlignOf(state) === "center") {
    return `the label-less button is centered at its own height in the control band`;
  }
  if (hasButtonOf(state)) {
    return `the label-less button is not a field, so the row gave it a cell of its own on the control band only, which is what keeps it at field height instead of reaching up beside the labels`;
  }
  return `every child is a field, so nothing needed a cell of its own`;
};

const fillClause = (state: PlaygroundState): string => {
  const neighbours = fieldCountOf(state) - 1 + (hasButtonOf(state) ? 1 : 0);
  if (inRowOf(state)) {
    return actionAlignOf(state) === "center" && hasButtonOf(state)
      ? `the fields fill the control band while the action keeps its own height and sits centered`
      : `every control inside a field is told to fill the band, so the tallest trigger sets the height and the other ${neighbours} ride it`;
  }
  return richTriggerOf(state)
    ? `nothing fills the band — the picker floors itself at ${quoted(
        TWO_LINE_FLOOR,
      )} because its items carry a subtitle, and its ${neighbours} neighbours stay at their own height`
    : `nothing fills the band and nothing reserves a height, so all of them are exactly as tall as their content`;
};

const gapClause = (state: PlaygroundState): string => {
  const size = gapOf(state);
  if (!inRowOf(state)) {
    return `the gutter here is the plain line’s own ${quoted(
      "gap-3",
    )} — the row is the only thing that reads ${quoted(size)} off the control scale`;
  }
  return `the gutter between children follows the control scale — ${quoted(
    size,
  )} is ${quoted(GAP_COLUMN[size] ?? "gap-x-4")} — while the row gutter stays ${quoted(
    "gap-y-2",
  )}, because a row is one line deep`;
};

const columnsClause = (state: PlaygroundState): string =>
  inRowOf(state) && columnsOf(state)
    ? `the explicit column tracks are ${quoted(columnsOf(state))}`
    : "";

const notesClause = (state: PlaygroundState): string => {
  const notes = notesCount(state);
  if (!inRowOf(state)) {
    return notes === 0
      ? `no field carries a note, and with no band to share each field is only as tall as what it holds`
      : `${notes} notes sit under the controls, and each field grows for its own alone`;
  }
  if (notes === 0) {
    return `no field carries a note, so the notes band is present and empty, and the controls still start on the same line`;
  }
  if (notes === 1) {
    return `one note under one control gives the notes band something to size itself by, and every other field pays for it`;
  }
  return `${notes} notes sit under the controls, and the tallest of them sizes that band for the whole row`;
};

export const fieldRowCaption = (state: PlaygroundState): string =>
  [rowClause(state), columnsClause(state), cellClause(state), fillClause(state), gapClause(state), notesClause(state)]
    .map(sentence)
    .filter((line) => line !== "")
    .join(" ");
