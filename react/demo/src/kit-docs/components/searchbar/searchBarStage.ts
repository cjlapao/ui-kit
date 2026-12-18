import {
  KIT_PLACEHOLDER,
  autoSearchOf,
  isManual,
  colorOf,
  debounceOf,
  fillToneOf,
  glowIntensityOf,
  gradientFromOf,
  gradientToOf,
  initialQueryOf,
  isDisabled,
  isGradient,
  isLoading,
  isUnderline,
  leadingIconOf,
  linesOf,
  panelOf,
  placeholderOf,
  showsKitPlaceholder,
  sizeOf,
  specularOf,
  variantOf,
  vibrancyOf,
  glassOpacityOf,
} from "./searchBarFixture";
import type { PlaygroundState } from "../../shared/playground/schema";

/* ------------------------------------------------------------------------ *
 * What the stage is showing, in one sentence under it.
 *
 * The bar is a component whose whole subject is *timing*, so the caption keeps
 * two things apart that are easy to confuse: what the field is holding and what
 * the bar has reported. The list under the strip answers the second one only.
 * ------------------------------------------------------------------------ */

const quoted = (value: string): string => `“${value}”`;

/** Uppercase the first letter, since the pieces arrive as clauses. */
const sentence = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1) + (/[.!?]$/.test(text) ? "" : ".");

const surfaceClause = (state: PlaygroundState): string => {
  const parts = [
    `The bar is a ${quoted(variantOf(state))} field at the ${quoted(sizeOf(state))} rung`,
  ];
  if (isUnderline(state)) {
    parts.push("and an underlined field has no box to paint, so a fill hue asks for nothing there");
  }
  if (isGradient(state)) {
    parts.push(
      `with a ${quoted(glowIntensityOf(state))} gradient halo that brightens while the field is focused`,
    );
    const from = gradientFromOf(state);
    const to = gradientToOf(state);
    parts.push(
      from || to
        ? `its ${[from ? `near edge ${quoted(from)}` : null, to ? `far edge ${quoted(to)}` : null]
            .filter((each): each is string => each !== null)
            .join(" and ")} ${from && to ? "are" : "is"} the reader's own colour`
        : "and both edges of that halo are derived from the accent, so no colour is named here",
    );
  }
  const fill = fillToneOf(state);
  const tone = colorOf(state);
  if (fill) {
    parts.push(
      `the fill wears ${quoted(fill)}${tone && tone !== fill ? ` while focus, ring, icons and the glow stay on ${quoted(tone)}` : " as the accent does"}`,
    );
  }
  const lines = linesOf(state);
  if (lines !== undefined) {
    parts.push(
      `the control band is held at ${lines === 1 ? "one" : "two"} line${lines === 1 ? "" : "s"}${lines === 2 ? ", the height a two-row FieldRow reserves" : ""}`,
    );
  }
  return parts.join(", ");
};

const iconClause = (state: PlaygroundState): string => {
  const icon = leadingIconOf(state);
  return icon === "Search"
    ? "the leading glyph is the kit's own magnifier"
    : `the leading glyph is ${quoted(icon)}, named by the page — a name the icon registry does not know draws nothing`;
};

const queryClause = (state: PlaygroundState): string => {
  const seed = initialQueryOf(state);
  const debounce = debounceOf(state);
  const parts: string[] = [];
  parts.push(
    seed === ""
      ? "the field starts empty"
      : `${quoted(seed)} is in the field from the start, which the bar hands to ${quoted("onSearch")} once its own timer has run`,
  );
  if (autoSearchOf(state)) {
    parts.push(
      debounce === 0
        ? "a query fires on the next tick after the last keystroke, with no wait at all"
        : `a query fires ${debounce}ms after the last keystroke, so only the last of a burst of typing is searched`,
    );
  } else {
    parts.push(
      "typing never fires — Enter does, so a reader who wants nothing searched gets it by not pressing the key",
    );
  }
  parts.push("Enter fires immediately and cancels whatever was still waiting");
  return parts.join("; ");
};

const firedClause = (state: PlaygroundState): string => {
  const base =
    "the list under the bar answers the query the bar has fired, never the text the field is holding — that gap is the debounce, and it is the thing a reader sees move";
  if (isManual(state)) {
    return `${base}; with auto search off, nothing fires from typing while the field holds a half-typed word`;
  }
  return base;
};

const placeholderClause = (state: PlaygroundState): string =>
  showsKitPlaceholder(state)
    ? `nobody gave it a placeholder, so the kit's own ${quoted(KIT_PLACEHOLDER)} stands in — the translated one, which is the only string of the two the catalog owns`
    : `its placeholder is the page's own ${quoted(placeholderOf(state))}, and a placeholder written this way is deliberately not translated`;

const busyClause = (state: PlaygroundState): string | null => {
  if (!isLoading(state)) return null;
  return (
    "the bar is busy: the leading glyph is a spinner and the strip publishes aria-busy, " +
    "while the field stays enabled and typable — a search that mutes the keyboard is a search nobody can refine"
  );
};

const disabledClause = (state: PlaygroundState): string | null =>
  isDisabled(state)
    ? "the bar is disabled: the field takes nothing, the bar is dimmed, and a clear button is not there to click while it is"
    : null;

const panelClause = (state: PlaygroundState): string => {
  const panel = panelOf(state);
  if (panel === "plain") return "no Panel surrounds it, so the bar is the only surface on screen";
  if (panel === "outlined") return "it sits in an outlined Panel, which is where the bar's own box stops and the page's begins";
  return `it sits in a liquid-glass Panel — a ${quoted(specularOf(state))} specular pass at ${quoted(glassOpacityOf(state))} opacity and ${quoted(vibrancyOf(state))} vibrancy — and those four words are the Panel's props, not the bar's`;
};

export const stageCaption = (state: PlaygroundState): string => {
  const pieces: (string | null)[] = [
    surfaceClause(state),
    iconClause(state),
    queryClause(state),
    firedClause(state),
    placeholderClause(state),
    busyClause(state),
    disabledClause(state),
    panelClause(state),
  ];
  return pieces
    .filter((piece): piece is string => piece !== null && piece.length > 0)
    .map(sentence)
    .join(" ");
};
