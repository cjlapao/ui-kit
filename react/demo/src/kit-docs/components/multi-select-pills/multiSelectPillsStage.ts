import type { PlaygroundState } from "../../shared/playground/schema";
import {
  DISABLED_VALUE,
  OPTIONS,
  cornerOf,
  descriptionOf,
  disabledOf,
  gapOf,
  glassOpacityOf,
  hostOf,
  isGlassHost,
  isGlassy,
  isSingle,
  legendOf,
  roleSentence,
  rungOf,
  selectionSentence,
  sizeOf,
  specularOf,
  submitString,
  tabStopSentence,
  toneOf,
  unselectedVariantOf,
  variantOf,
  vibrancyOf,
} from "./multiSelectPillsFixture";

/* -------------------------------------------------------------------------- *
 * The stage says in prose what the control claims in attributes. jsdom lays no
 * card out and clicks no pill, so no sentence here claims to have watched one:
 * each states what the DOM was asked to do, and quotes a word or a class only
 * where that string is the contract.
 * -------------------------------------------------------------------------- */

const sentence = (clause: string): string =>
  clause === ""
    ? ""
    : `${clause.charAt(0).toUpperCase()}${clause.slice(1).replace(/\.+$/, "")}.`;

const quoted = (value: unknown): string => `“${String(value)}”`;

/** The fieldset, what names it, and what is merely next to it. */
const groupClause = (state: PlaygroundState): string => {
  const legend = legendOf(state);
  const helper = descriptionOf(state);
  const named = legend
    ? `the fieldset is named by its own legend ${quoted(legend)} through aria-labelledby`
    : "there is no legend, so the group carries no accessible name at all";
  const helperClause = helper
    ? `, and the helper line ${quoted(helper)} is a plain paragraph after it — no aria-describedby links the two`
    : ", and with no description there is no helper text to miss";
  return `${named}${helperClause}`;
};

/** Roles, and how many ways in there are for Tab. */
const roleClause = (state: PlaygroundState): string =>
  `the pills are ${roleSentence(state)}${
    isSingle(state)
      ? ", because a radiogroup is one control and Tab owes it one stop"
      : ", because a checkbox group is a stack of independent controls"
  }`;

/** What is picked, and what a submit would send. */
const valueClause = (state: PlaygroundState, selected: string[]): string =>
  `${selectionSentence(selected)}, and a submit would carry ${quoted(
    submitString(state, selected),
  )}`;

/** How picking behaves, which is where the two modes really differ. */
const pickClause = (state: PlaygroundState): string => {
  if (isSingle(state)) {
    return allowDeselectText(state);
  }
  return (
    "multiple mode adds to and removes from the array in click order, and no key is " +
    "hijacked to do it — every pill is a real button, so Space toggles it and Enter follows"
  );
};

const allowDeselectText = (state: PlaygroundState): string => {
  const radius =
    "arrows walk the row, picking as they go, wrapping at both ends and skipping the disabled pill";
  if (state.allowDeselect === false) {
    return (
      `single mode is a radiogroup, so ${radius}; allowDeselect is off, so clicking the ` +
      "picked pill keeps it and the group cannot be emptied by pointer — the choice is required"
    );
  }
  return `single mode is a radiogroup, so ${radius}; clicking the picked pill clears the group, and arrows never do`;
};

const tabStopClause = (state: PlaygroundState, selected: string[]): string =>
  tabStopSentence(state, selected);

const pillClause = (state: PlaygroundState): string => {
  const picked = variantOf(state);
  const plain = unselectedVariantOf(state);
  const tone = toneOf(state);
  const glass =
    picked === "glass" || picked === "liquid-glass" || plain === "glass" || plain === "liquid-glass"
      ? ", which really blurs — a glass pill drops the tone’s fill and takes the shared glass rim instead"
      : "";
  return (
    `a picked pill is ${quoted(picked)} and an unpicked one ${quoted(plain)} in ${quoted(tone)}${glass}, ` +
    `at the ${quoted(sizeOf(state))} step of the shared scale with ${quoted(cornerOf(state))} corners ` +
    `and ${quoted(gapOf(state))} between them`
  );
};

/**
 * Which rung the row is dressed for, said only when a rung adds something.
 * `desktop` is the component thinking nothing — no floor at all, the pills the
 * `size` scale draws — so the caption says nothing about it.
 */
const rungClause = (state: PlaygroundState): string => {
  const rung = rungOf(state);
  if (rung === "desktop") return "";
  return rung === "tablet"
    ? "this is the tablet rung: the same row in the same wrap, every pill floored at the pointer’s 40px"
    : "this is the mobile rung: every pill floored at the thumb’s 44px, which is the tap target itself, since the whole pill is the button — and nothing is folded behind a +N to save the row that wrap costs";
};

const checkClause = (state: PlaygroundState): string =>
  state.checkmark === true
    ? "checkmark swaps a picked pill’s own icon for the kit’s Check, so the state is not carried by fill alone"
    : "checkmark is off, so only the fill and aria-checked say which pills are picked";

const disabledClause = (state: PlaygroundState): string => {
  if (!disabledOf(state)) {
    return (
      `the disabled pill ${quoted(labelOfDisabled())} is a natively disabled button with aria-disabled, ` +
      "and the fieldset is enabled"
    );
  }
  return (
    "disabled is on, so the fieldset itself carries the attribute, every pill is inert and dimmed, " +
    "and nothing in the group answers a click"
  );
};

const labelOfDisabled = (): string =>
  OPTIONS.find((option) => option.value === DISABLED_VALUE)?.label ?? DISABLED_VALUE;

const glassClause = (state: PlaygroundState): string => {
  if (!isGlassy(state)) return "";
  return (
    `the glass props ride straight through to Pill — ${quoted(glassOpacityOf(state))} fill, ` +
    `${quoted(vibrancyOf(state))} vibrancy and ${quoted(specularOf(state))} sheen, which on its own ` +
    "would be classic for liquid-glass and none for plain glass"
  );
};

const hostClause = (state: PlaygroundState): string => {
  const host = hostOf(state);
  if (host === "none") {
    return "the group sits on the page, so the legend and helper take the page’s own text colours";
  }
  if (isGlassHost(state)) {
    return (
      "the card around it is the demo’s own Panel in liquid glass — not a prop of this component — " +
      "and the legend and helper read their colours off that surface instead of a hard-coded neutral"
    );
  }
  return "the card around it is the demo’s own Panel, not a prop of the component";
};

export const multiSelectPillsCaption = (
  state: PlaygroundState,
  selected: string[],
): string =>
  [
    (each: PlaygroundState) => groupClause(each),
    (each: PlaygroundState) => roleClause(each),
    (each: PlaygroundState) => valueClause(each, selected),
    (each: PlaygroundState) => pickClause(each),
    (each: PlaygroundState) => tabStopClause(each, selected),
    (each: PlaygroundState) => pillClause(each),
    (each: PlaygroundState) => rungClause(each),
    (each: PlaygroundState) => checkClause(each),
    (each: PlaygroundState) => disabledClause(each),
    (each: PlaygroundState) => glassClause(each),
    (each: PlaygroundState) => hostClause(each),
  ]
    .map((clause) => clause(state))
    .filter((clause) => clause !== "")
    .map(sentence)
    .join(" ");
