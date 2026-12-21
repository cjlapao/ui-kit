import {
  HELP,
  countedLength,
  counterVisible,
  fillToneOf,
  glassOpacityOf,
  glowIntensityOf,
  gradientFromOf,
  isControlled,
  isDisabled,
  isGhost,
  isGradient,
  isAutoGrow,
  isReadOnly,
  isUnderline,
  isSendArmed,
  labelOf,
  helpTextOf,
  limitOf,
  maxRowsOf,
  minRowsOf,
  panelOf,
  placeholderOf,
  resizeOf,
  showsCount,
  sizeOf,
  specularOf,
  statusOf,
  textOfState,
  variantOf,
  vibrancyOf,
} from "./textareaFixture";
import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * What the stage is showing, said in the reader's language.
 *
 * Every sentence here is a claim the preview tests check against the rendered
 * field, so the caption cannot promise a ring the component never draws or a
 * counter that moves when the kit has no way of knowing the value changed.
 * -------------------------------------------------------------------------- */

const sentence = (piece: string): string =>
  piece.charAt(0).toUpperCase() + piece.slice(1) + (piece.endsWith(".") ? "" : ".");

const surfaceClause = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  const size = sizeOf(state);
  const pieces: string[] = [
    `the field is a “${variant}” ${
      isUnderline(state) ? "rule — a border with no box to ring" : "box"
    } at the “${size}” rung`,
  ];
  if (isGradient(state)) {
    const colours = [gradientFromOf(state)]
      .filter((colour) => colour !== "")
      .map((colour) => `“${colour}”`)
      .join(" and ");
    pieces.push(
      `with a two-lobe halo behind it at “${glowIntensityOf(state)}”${
        colours === "" ? "" : `, tinted ${colours}`
      }, brightening only while the field has the caret`,
    );
  }
  const fill = fillToneOf(state);
  if (fill !== undefined) {
    pieces.push(
      isUnderline(state)
        ? `the fill was asked for “${fill}”, and an underline has no box for it to paint`
        : isGhost(state)
          ? `the wash wears “${fill}” while the hover rim stays with the accent, because a rim is an affordance and not paint`
          : `the fill wears “${fill}” while the focus border, the ring and the halo keep following the accent`,
    );
  }
  if (isAutoGrow(state)) {
    // The measurement owns the height now — the `resize` lever prints nothing
    // true, because the kit forced `resize-none` the moment it was asked to
    // grow. The caption says what the element actually does, not what the
    // lever still claims.
    const lines = String(minRowsOf(state));
    const ceiling = maxRowsOf(state);
    pieces.push(
      ceiling === 0
        ? `it starts ${lines === "1" ? "one line" : `${lines} lines`} tall and grows with the text with no ceiling — the box is measured, not dragged, so the corner stays still`
        : `it starts ${lines === "1" ? "one line" : `${lines} lines`} tall and grows with the text to ${ceiling} rows and then scrolls — the box is measured, not dragged, so the corner stays still, and the bar that scrolls it is the kit's own: the ScrollArea format, steady while the field is scrollable`,
    );
  } else {
    const resize = resizeOf(state);
    pieces.push(
      resize === "none"
        ? "the corner cannot be dragged — resize is off, so the size the reader sees is the size they get"
        : `the corner can be dragged ${resize}, and the grip is a pointer affordance: no key resizes a field`,
    );
  }
  return pieces.join(", ");
};

const counterClause = (state: PlaygroundState): string => {
  const limit = limitOf(state);
  const count = countedLength(state);
  if (limit === null || !counterVisible(state)) {
    return showsCount(state)
      ? "no counter is drawn, because a limit of nothing is not a limit — the counter needs a maximum as well as the will to show it"
      : "no counter is drawn, because the page did not ask for one";
  }
  return isControlled(state)
    ? `the page holds the text, so the counter tells the truth as the reader types: ${count} of ${limit} characters when the page last spoke`
    : `the field holds its own text, so the counter keeps saying ${count} of ${limit} — the length it was handed at mount — however much the reader types, because the kit is told nothing about what has been typed since`;
};

const wordsClause = (state: PlaygroundState): string => {
  const pieces: string[] = [];
  pieces.push(
    labelOf(state) === ""
      ? "nothing labels the field, so whatever names it lives elsewhere on the page — and the placeholder is not that name"
      : `a real <label> sits above the field, wired to it with htmlFor against an id the kit made up`,
  );
  if (placeholderOf(state) !== "") {
    pieces.push("the grey words inside are a placeholder, which most screen readers use as a last resort and drop as soon as a label exists");
  }
  pieces.push(
    helpTextOf(state) === ""
      ? "nothing hangs under the field, so a screen reader announces only the name — no hint, and never the counter's digits either"
      : `the hint under the field is announced with it, because aria-describedby points at the very span that reads “${helpTextOf(state)}”`,
  );
  return pieces.join("; ");
};

const statusClause = (state: PlaygroundState): string | null => {
  const status = statusOf(state);
  if (status === "none") return null;
  if (status === "error") {
    return `the field is in error: the surface and the hint turn rose, and aria-invalid rides along with the name so the announcement carries it — “${HELP.error}”`;
  }
  return `the field reads as settled: the surface and the hint turn emerald, and nothing is claimed to a screen reader — “${HELP.success}” is colour and prose, not state`;
};

const stateClause = (state: PlaygroundState): string | null => {
  if (isDisabled(state)) {
    return "the field is disabled: the frame greys, the caret goes away and the reader cannot type into it — the label and the hint stay exactly where they were, because they are not the control";
  }
  if (isReadOnly(state)) {
    return "the field is read-only: the reader can select, copy and arrow through the text but cannot change it, and nothing about the surface says so — a hint or a label has to";
  }
  return null;
};

const sendClause = (state: PlaygroundState): string | null => {
  if (!isSendArmed(state)) return null;
  return "the page handed it a send: plain Enter pushes what the field holds and blank Enter does nothing at all, while Shift+Enter keeps drafting — the kit owns the chord, the page only hears the text and clears the field itself";
};

const panelClause = (state: PlaygroundState): string => {
  const panel = panelOf(state);
  if (panel === "plain") {
    return "no panel surrounds it, so the box on screen is the field's own and the ring stays inside it";
  }
  if (panel === "outlined") {
    return "it sits in an outlined panel, which is the page's own box rather than one the field draws — the inset focus ring is what keeps a clipping panel from shearing it into squares";
  }
  return `it sits in a liquid-glass panel at “${glassOpacityOf(state)}” opacity and “${vibrancyOf(state)}” vibrancy with a “${specularOf(state)}” sheen, all of which belongs to the panel and none of it to the field`;
};

/** The stage's own words, in the order a reader's eye meets them. */
export const stageCaption = (state: PlaygroundState): string => {
  const pieces = [
    surfaceClause(state),
    counterClause(state),
    wordsClause(state),
    statusClause(state),
    stateClause(state),
    sendClause(state),
    panelClause(state),
  ].filter((piece): piece is string => piece !== null);
  // The seed is in the reader's hands, so say who wrote it.
  if (textOfState(state) !== "" && !isControlled(state)) {
    pieces.splice(1, 0, `the field was handed “${textOfState(state)}” and has kept it ever since`);
  }
  return pieces.map(sentence).join(" ");
};
