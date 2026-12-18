import type { PlaygroundState } from "../../shared/playground/schema";
import {
  OPTIONS,
  allowDeselectOf,
  checkboxToneOf,
  activeToneOf,
  columnsOf,
  descriptionOf,
  disabledOf,
  gapOf,
  hostOf,
  isGlassHost,
  isGlassy,
  isSelectable,
  isSingle,
  labelOf,
  roleSentence,
  rungOf,
  submitString,
  toneOf,
  tracksOf,
} from "./multiSelectPanelFixture";

/**
 * What the stage says about itself, in the reader’s language and with the
 * component’s own words for its props. Every clause here is a claim the preview
 * test can check against the DOM; nothing is promised that the source does not
 * do.
 */

const titleOf = (value: string): string =>
  OPTIONS.find((option) => option.value === value)?.title?.toString() ?? value;

const nameClause = (state: PlaygroundState): string | null => {
  const label = labelOf(state).trim();
  const helper = descriptionOf(state).trim();
  if (label && helper) {
    return `a fieldset named “${label}” by its legend, with “${helper}” wired to it through aria-describedby`;
  }
  if (label) return `a fieldset named “${label}” by its legend`;
  if (helper) {
    return "an unnamed fieldset — the helper is still wired by aria-describedby, but nothing names the group";
  }
  return "an unnamed fieldset with no helper line";
};

const gridClause = (state: PlaygroundState): string => {
  const tracks = tracksOf(state);
  return `${tracks} equal ${tracks === 1 ? "track" : "tracks"}, one row height for the whole grid, cards ${gapOf(state)} apart`;
};

/**
 * Which rung the group is dressed for, said only when a rung says something the
 * rest of the caption has not. `desktop` is the component thinking nothing: no
 * floor, no column count, the same render this page has always shown.
 */
const rungClause = (state: PlaygroundState): string | null => {
  const rung = rungOf(state);
  if (rung === "desktop") return null;
  const pinned = columnsOf(state) !== undefined;
  if (rung === "tablet")
    return "this is the tablet rung: the same cards in the same tracks, every one of them floored at the pointer’s 40px so a hand on a tablet can be trusted with a tap";
  return pinned
    ? "this is the mobile rung: cards floored at the thumb’s 44px, and the tracks stay where the caller pinned them because a rung is a default and not an override"
    : "this is the mobile rung: cards floored at the thumb’s 44px and one card per row, since nobody pinned the tracks and a two-word option in a 180px card wraps into the floor";
};

const valueClause = (selected: string[]): string => {
  const picked = selected.filter(isSelectable);
  if (picked.length === 0) return "nothing is picked";
  const named = picked.map(titleOf);
  const spoken =
    named.length === 1
      ? named[0]
      : `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
  return `${spoken} ${picked.length === 1 ? "is" : "are"} picked`;
};

const submitClause = (state: PlaygroundState, selected: string[]): string =>
  `what a submit carries is ${submitString(state, selected)}`;

const pickClause = (state: PlaygroundState): string => {
  if (!isSingle(state)) {
    return "Enter and Space press the card in focus; the arrow keys do nothing here, which is what a checkbox group is";
  }
  return "the arrow keys and Home/End move to another card and pick it as they go, wrapping at both ends and stepping over the disabled one";
};

const deselectClause = (state: PlaygroundState): string | null => {
  if (!isSingle(state)) return null;
  return !allowDeselectOf(state)
    ? "allowDeselect is off, so the choice is required and one card is always picked"
    : "clicking the picked card clears the group, and the arrows never do";
};

const disabledClause = (state: PlaygroundState): string | null =>
  disabledOf(state)
    ? "the whole group is disabled at the fieldset, so no card answers a pointer or a key and none of them posts"
    : null;

const hueClause = (state: PlaygroundState): string | null => {
  const box = checkboxToneOf(state);
  const selection = activeToneOf(state);
  const tone = toneOf(state);
  const parts: string[] = [];
  if (box && box !== tone) parts.push(`the box is ${box} while the card is ${tone}`);
  if (selection) parts.push(`the selected state wears ${selection}`);
  return parts.length === 0 ? null : parts.join(", and ");
};

const glassClause = (state: PlaygroundState): string | null => {
  if (!isGlassy(state)) return null;
  const host = isGlassHost(state)
    ? "the grid sits on a glass card, so the cards have something to be sheer against"
    : "the cards are see-through, so their glass trio has something to do";
  return host;
};

const sentence = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

export const multiSelectPanelCaption = (
  state: PlaygroundState,
  selected: string[],
): string => {
  const clauses = [
    nameClause(state),
    roleSentence(state),
    gridClause(state),
    rungClause(state),
    valueClause(selected),
    submitClause(state, selected),
    pickClause(state),
    deselectClause(state),
    disabledClause(state),
    hueClause(state),
    glassClause(state),
    hostOf(state) === "none" && !isGlassy(state)
      ? "the group is on the page itself, with no card of the demo’s own around it"
      : null,
  ].filter((clause): clause is string => Boolean(clause));

  return clauses.map((clause) => `${sentence(clause)}.`).join(" ");
};
