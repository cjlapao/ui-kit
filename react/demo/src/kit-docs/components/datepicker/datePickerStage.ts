import type { PlaygroundState } from "../../shared/playground/schema";
import {
  FORMAT,
  TOGGLE_NAME,
  TOGGLE_RANGE_NAME,
  appendToOf,
  barOf,
  disabledOf,
  fillToneOf,
  formatOf,
  glowOf,
  inlineOf,
  isRange,
  otherMonthsOf,
  panelCornerOf,
  panelToneOf,
  panelVariantOf,
  placeholderOf,
  raisedOf,
  readonlyOf,
  selectOtherOf,
  showClearOf,
  sizeOf,
  statusOf,
  textOf,
  toneOf,
  variantOf,
  weekStartsOnOf,
  windowOf,
} from "./datePickerFixture";

/* -------------------------------------------------------------------------- *
 * The stage says in prose what the calendar claims in attributes. jsdom lays
 * no calendar out and opens no portal, so nothing here pretends to have seen
 * one: each sentence states what the DOM was asked to do, in the reader's
 * language, quoting a class or a name only when that string is the contract.
 * -------------------------------------------------------------------------- */

const sentence = (clause: string): string =>
  clause === ""
    ? ""
    : `${clause.charAt(0).toUpperCase()}${clause.slice(1).replace(/\.+$/, "")}.`;

const quoted = (value: string): string => `“${value}”`;

const valueClause = (state: PlaygroundState): string => {
  const shown = textOf(state);
  const written =
    formatOf(state) === FORMAT
      ? `reads ${quoted(shown)} in ${quoted(FORMAT)}`
      : `is written by ${quoted(formatOf(state))}`;
  return isRange(state)
    ? `the field holds a window of two dates and ${written} — the two ends joined by the separator the kit picks, a plain ${quoted(
        " - ",
      )}`
    : `the field holds one date and ${written}`;
};

const fieldClause = (state: PlaygroundState): string => {
  const fill = fillToneOf(state);
  const parts = [
    `the box is the shared input token table at ${quoted(sizeOf(
      state,
    ))} on a ${quoted(variantOf(state))} surface, hue ${quoted(toneOf(state))}`,
  ];
  if (fill !== undefined) parts.push(`its fill alone wears ${quoted(fill)}`);
  const prompt = placeholderOf(state);
  parts.push(
    prompt === ""
      ? `it carries no prompt, so the field falls back to the catalog’s name for itself`
      : `while it is empty the field reads ${quoted(prompt)}`,
  );
  if (variantOf(state) === "gradient")
    parts.push(`the gradient variant lays a halo behind that box at ${quoted(glowOf(state))}`);
  if (statusOf(state) !== "none")
    parts.push(
      `and the ${quoted(
        statusOf(state),
      )} cue paints the border, the text and aria-invalid at once`,
    );
  if (readonlyOf(state))
    parts.push(`readonly refuses keystrokes and focus no longer opens the calendar`);
  if (disabledOf(state))
    parts.push(`disabled takes the field, both icons and the whole grid out of the tab order`);
  return parts.join(", ");
};

const overlayClause = (state: PlaygroundState): string => {
  if (inlineOf(state))
    return `with ${quoted(
      "inline",
    )} the calendar is the component — no input, no overlay, and the card drops its dialog role because nothing is floating`;
  const name = isRange(state) ? TOGGLE_RANGE_NAME : TOGGLE_NAME;
  return appendToOf(state) === "self"
    ? `the calendar hangs off the field as a positioned child rather than a portal, which is what ${quoted(
        "self",
      )} is for — callers that own the stacking; the button that opens it is named ${quoted(
        name,
      )}`
    : `the calendar is a portal on ${quoted(
        "document.body",
      )} measured against the field by the component’s own positioning hook, and the button that opens it is named ${quoted(
        name,
      )}`;
};

const gridClause = (state: PlaygroundState): string => {
  const parts = [
    `the week opens on ${weekStartsOnOf(state) === 1 ? "Monday" : "Sunday"}, headers and cells both`,
  ];
  parts.push(
    otherMonthsOf(state)
      ? selectOtherOf(state)
        ? `the neighbouring month’s days are drawn in their own cells and can be clicked, which is a second switch because drawing and accepting are separate promises`
        : `the neighbouring month’s days are drawn but refused — the switch that shows them is not the switch that accepts them`
      : `the neighbouring month’s days are left blank, yet their cells stay, so every row keeps its seven across`,
  );
  const window = windowOf(state);
  if (window !== null)
    parts.push(
      `the window runs ${quoted(
        window,
      )} and everything outside it stays in the grid, drawn and refused rather than removed`,
    );
  if (barOf(state))
    parts.push(
      `Today and Clear sit under the grid, sized and coloured by the field rather than by the card`,
    );
  if (showClearOf(state) && !inlineOf(state) && !disabledOf(state))
    parts.push(`the clear icon rides beside the field because a value is set — with none it is not drawn at all`);
  return parts.join(", ");
};

const panelClause = (state: PlaygroundState): string => {
  const surface = panelVariantOf(state);
  const tone = panelToneOf(state);
  const corner = panelCornerOf(state);
  const pinned = [
    surface === "auto" ? null : `surface ${quoted(surface)}`,
    tone === "auto" ? null : `tint ${quoted(tone)}`,
    corner === "auto" ? null : `corner ${quoted(corner)}`,
    raisedOf(state) ? `and its first depth step forced` : null,
  ].filter((part): part is string => part !== null);
  return pinned.length === 0
    ? `the card is the Panel the field implies — the surface it resolves to, tinted the way the kit resolves it, corner read from the theme`
    : `the card is told otherwise: ${pinned.join(", ")}, each of them independent of what the field wears`;
};

export const datePickerCaption = (state: PlaygroundState): string =>
  [
    valueClause(state),
    fieldClause(state),
    overlayClause(state),
    gridClause(state),
    panelClause(state),
  ]
    .map(sentence)
    .filter((line) => line !== "")
    .join(" ");
