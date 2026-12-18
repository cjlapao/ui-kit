import {
  alignOf,
  columnsOf,
  cornerOf,
  childOf,
  describedByIds,
  danglingDescribedBy,
  effectiveStatus,
  errorOf,
  fieldCount,
  fieldDescriptionOf,
  fieldSizeOf,
  glassOpacityOf,
  gapOf,
  helpTextOf,
  hintOf,
  isInline,
  isRequired,
  isTinted,
  isWrapped,
  labelOf,
  labelForOf,
  optionalLabelOf,
  onGlassSection,
  paddingOf,
  raisesSurface,
  sectionDescriptionOf,
  sectionToneOf,
  sectionVariantOf,
  showsFooter,
  showsLabelAction,
  showError,
  specularOf,
  statusChoiceOf,
  titleOf,
  verticalPaddingOf,
  vibrancyOf,
  widthOf,
  GLASS_AUTO,
} from "./formFixture";
import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * What the stage is showing, said in the reader's language.
 *
 * Three components are on this stage and only one of them touches the control,
 * so the caption keeps the two jobs apart: the surface and the grid are page
 * furniture, and everything in the field's clause is a claim about attributes on
 * a real element — which the preview tests read back off that element.
 * -------------------------------------------------------------------------- */

const sentence = (piece: string): string =>
  piece.charAt(0).toUpperCase() + piece.slice(1) + (piece.endsWith(".") ? "" : ".");

const quoted = (value: string): string => `“${value}”`;

const named = (value: string): string => (value === GLASS_AUTO ? "" : quoted(value));

const sectionClause = (state: PlaygroundState): string => {
  const pieces = [
    `the section is a ${quoted(sectionVariantOf(state))} panel at the ${quoted(
      paddingOf(state),
    )} padding with ${quoted(cornerOf(state))} corners`,
  ];
  pieces.push(
    isTinted(state)
      ? `tinted ${quoted(sectionToneOf(state))}`
      : "untinted, so the surface is the variant's own",
  );
  if (onGlassSection(state)) {
    const glass = [
      named(glassOpacityOf(state)) ? `${named(glassOpacityOf(state))} glass` : "",
      named(vibrancyOf(state)) ? `${named(vibrancyOf(state))} vibrancy` : "",
      named(specularOf(state)) ? `${named(specularOf(state))} sheen` : "",
    ].filter((piece) => piece !== "");
    pieces.push(
      glass.length === 0
        ? "left on Panel's own glass defaults"
        : `with ${glass.join(", ")}, all of which is Panel's to render`,
    );
  }
  pieces.push(
    raisesSurface(state)
      ? "raisedSurface forces the first nesting step, which is what gives a tinted card its edge back on a matching background"
      : "the card sits at its own depth, so on a matching background a tint can go invisible",
  );
  pieces.push(
    showsFooter(state)
      ? "the footer is the page's own buttons above a top divider — the kit renders no buttons and submits nothing"
      : "there is no footer, so the actions are somewhere else on the page",
  );
  pieces.push(
    titleOf(state) === "" && sectionDescriptionOf(state) === ""
      ? "with nothing above the body, no header is drawn at all and the section is just a box"
      : "the heading is an <h2> whatever level your document is at, and its copy comes from the surface so glass darkens it instead of losing it",
  );
  return pieces.join(", ");
};

const gridClause = (state: PlaygroundState): string => {
  const columns = columnsOf(state);
  const align = alignOf(state);
  const fields = fieldCount(state);
  const pieces = [
    `${String(fields)} field${fields === 1 ? "" : "s"} in a grid of ${String(
      columns,
    )} column${columns === 1 ? "" : "s"} that collapses to one column on narrow screens`,
  ];
  pieces.push(
    align === "stretch"
      ? `rows are stretched, so ${quoted(fieldSizeOf(state))} type aside, each field spends the spare height on a spacer and the controls start on one line however much top matter its neighbour carries`
      : align === "start"
        ? "rows are top-aligned, so labels line up and the controls drift by exactly the height of the description or hint above them"
        : "whole fields are centred in their row",
  );
  pieces.push(
    `the gutters are ${quoted(gapOf(state))} and the block's vertical padding ${quoted(
      verticalPaddingOf(state),
    )}, with none of its own horizontally so the fields stay in line with the heading`,
  );
  return pieces.join(", ");
};

const fieldClause = (state: PlaygroundState): string => {
  const pieces: string[] = [];
  if (labelOf(state) === "") {
    pieces.push(
      "nothing labels the control, so unless the page names it elsewhere a screen reader reaches an input with no name",
    );
  } else {
    pieces.push(
      `a real <label> ${
        labelForOf(state) === ""
          ? "points at an id FormField generates and clones onto the control"
          : `points at ${quoted(labelForOf(state))}, which the page promised it would own`
      }`,
    );
  }
  const described = describedByIds(state);
  if (described.length === 0) {
    pieces.push("no note is wired to it, so the control is announced on its own");
  } else {
    const notes = [
      fieldDescriptionOf(state),
      helpTextOf(state),
      errorOf(state),
      hintOf(state),
    ].filter((note) => note !== "");
    pieces.push(
      `its aria-describedby lists ${described
        .map((id) => quoted(id.replace(/^.*-/, "")))
        .join(", ")} — ${notes.map((note) => quoted(note)).join(", ")}`,
    );
  }
  const dangling = danglingDescribedBy(state);
  if (dangling.length > 0) {
    pieces.push(
      "and one of those ids belongs to the hint the error just replaced, so the announcement still points at an element that is not on the page",
    );
  }
  if (showError(state)) {
    pieces.push(
      `the error takes the hint's place under the control and turns it rose${
        statusChoiceOf(state) === "auto"
          ? ", with no validationStatus written anywhere — an error is the invalid state on its own"
          : ""
      }`,
    );
  }
  const status = effectiveStatus(state);
  if (status === "error") {
    pieces.push("the control carries aria-invalid, because that is the only way the state is announced");
  } else if (status === "success") {
    pieces.push(
      "a hint turns emerald while the help text keeps its muted colour, and none of it is announced — success here is colour and prose, not state",
    );
  }
  pieces.push(
    isRequired(state)
      ? `required paints a rose asterisk that is aria-hidden decoration while aria-required does the announcing${
          optionalLabelOf(state) === ""
            ? ""
            : ", and the optional mark is not drawn because a field cannot be both"
        }`
      : optionalLabelOf(state) === ""
        ? "neither required nor marked optional, which is a third answer the reader has to infer"
        : `the ${quoted(optionalLabelOf(state))} mark sits beside the label in muted copy, and it is text, not state`,
  );
  pieces.push(
    isInline(state)
      ? "the layout is inline, so on a wide screen the label takes one column of three and the control two — and the action, if there is one, moves under the description"
      : "the layout is stacked, so label, control and notes are one column and the action sits opposite the label",
  );
  if (showsLabelAction(state)) {
    pieces.push(
      "the action is a real button in the label row, which in DOM order means it comes before the field it belongs to",
    );
  }
  pieces.push(
    widthOf(state) === "full"
      ? "the field is set to fill the width its grid cell gives it"
      : "the field keeps its content's own width and lets the grid cell do the rest",
  );
  return pieces.join("; ");
};

const childClause = (state: PlaygroundState): string =>
  isWrapped(state)
    ? `the direct child on the stage is a ${quoted(childOf(state) === "wrapped" ? "wrapper div" : "control")} around the input, and FormField clones onto the direct child — so the id, the descriptions, aria-invalid and aria-required all land on the div, and the input underneath is a nameless box`
    : "the direct child is a bare control, which is what the clone needs to reach the element the reader types into";

/** The stage's own words, in the order a reader's eye meets them. */
export const stageCaption = (state: PlaygroundState): string => {
  const pieces = [
    sectionClause(state),
    gridClause(state),
    fieldClause(state),
    childClause(state),
  ];
  return pieces.map(sentence).join(" ");
};
