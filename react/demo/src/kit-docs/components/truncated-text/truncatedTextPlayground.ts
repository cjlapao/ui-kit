/**
 * The Truncated Text playground: one declaration of the component's options,
 * which produces the controls column, the props the stage renders and the source
 * the Code view prints.
 *
 * The component has six props and no rest spread, so the interesting half of the
 * column is not the props — it is the two levers that shape the *box*. Whether
 * the text is cut off is a measurement the browser makes about a container, and
 * the container is the page's, not the component's: narrowing it is the only
 * honest way to reach the truncated state, which is why the width and the row are
 * stage levers (`prop: null`) rather than pretend props.
 */
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import { APP_COPY, DEMO_DELAY, FRAME_DEFAULT, FRAME_MAX, FRAME_MIN, FRAME_STEP } from "./truncatedTextFixture";

/* ------------------------------------------------------------- predicates */

export const inRow = (state: PlaygroundState): boolean => state.frame === "row";

export const withNeighbour = (state: PlaygroundState): boolean =>
  inRow(state) && state.neighbour === true;

/** Whether the label currently has the `min-w-0` div behind it. */
export const hasWrapper = (state: PlaygroundState): boolean => state.noWrapper !== true;

const textOf = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
};

const numberOf = (state: PlaygroundState, id: string, fallback: number): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

/* --------------------------------------------------------------- controls */

export const GROUPS: PlaygroundGroup[] = [
  { id: "content", title: "The string", defaultOpen: true },
  { id: "element", title: "The element", defaultOpen: true },
  { id: "tooltip", title: "The tooltip", defaultOpen: true },
  { id: "page", title: "The page around it", defaultOpen: true },
];

export const FIELDS: PlaygroundField[] = [
  {
    id: "text",
    label: "Text",
    group: "content",
    kind: "text",
    default: APP_COPY.digest,
    prop: "text",
    alwaysEmit: true,
    placeholder: "The label the reader cannot finish reading",
  },
  {
    id: "className",
    label: "Extra classes",
    group: "content",
    kind: "text",
    default: "",
    prop: "className",
    placeholder: "min-w-0 flex-1",
  },
  {
    id: "as",
    label: "Element",
    group: "element",
    kind: "choice",
    default: "div",
    prop: "as",
    control: "segments",
    options: [
      { label: "div", value: "div" },
      { label: "span", value: "span" },
      { label: "p", value: "p" },
    ],
  },
  {
    id: "noWrapper",
    label: "Drop the min-w-0 wrapper",
    group: "element",
    kind: "toggle",
    default: false,
    prop: "noWrapper",
  },
  {
    id: "tooltipPosition",
    label: "Preferred side",
    group: "tooltip",
    kind: "choice",
    default: "top",
    prop: "tooltipPosition",
    control: "select",
    options: [
      { label: "Above", value: "top" },
      { label: "Below", value: "bottom" },
      { label: "Left", value: "left" },
      { label: "Right", value: "right" },
    ],
  },
  {
    id: "delay",
    label: "Reveal delay (ms)",
    group: "tooltip",
    kind: "number",
    default: DEMO_DELAY,
    docDefault: 2000,
    prop: "delay",
    min: 0,
    max: 4000,
    step: 100,
  },
  {
    id: "width",
    label: "Box width (px)",
    group: "page",
    kind: "number",
    default: FRAME_DEFAULT,
    prop: null,
    min: FRAME_MIN,
    max: FRAME_MAX,
    step: FRAME_STEP,
  },
  {
    id: "frame",
    label: "The box",
    group: "page",
    kind: "choice",
    default: "box",
    prop: null,
    control: "segments",
    options: [
      { label: "Plain box", value: "box" },
      { label: "Flex row", value: "row" },
    ],
  },
  {
    id: "neighbour",
    label: "Give it a neighbour",
    group: "page",
    kind: "toggle",
    default: false,
    prop: null,
    when: (state) => inRow(state),
  },
  {
    id: "siblingShrink",
    label: "Let the neighbour keep its width",
    group: "page",
    kind: "toggle",
    default: true,
    prop: null,
    when: (state) => withNeighbour(state),
  },
];

/** The snippet: the component, with only the props the column was asked for. */
export function truncatedTextCode({ h }: PlaygroundCodeContext): string {
  return h.snippet({
    imports: ["TruncatedText"],
    body: h.demo(h.element("TruncatedText", h.props(), 0)),
  });
}

export const TRUNCATED_TEXT_CONFIG: PlaygroundConfig = {
  groups: GROUPS,
  fields: FIELDS,
};

/* ------------------------------------------------------------------- props */

/**
 * The props for the stage, derived from the same fields the Code view prints.
 * A control that is hidden by `when` holds a value that never reaches either.
 */
export function truncatedTextPropsOf(
  state: PlaygroundState,
): Record<string, string | number | boolean> {
  const props: Record<string, string | number | boolean> = {
    text: textOf(state, "text", APP_COPY.digest),
  };

  const className = state.className;
  if (typeof className === "string" && className.trim().length > 0) {
    props.className = className;
  }

  const as = String(state.as ?? "div");
  if (as !== "div") props.as = as;

  if (state.noWrapper === true) props.noWrapper = true;

  const side = String(state.tooltipPosition ?? "top");
  if (side !== "top") props.tooltipPosition = side;

  const delay = numberOf(state, "delay", DEMO_DELAY);
  if (delay !== 2000) props.delay = delay;

  return props;
}

/** The box width the stage draws its frame at. Never a prop; never in the code. */
export function frameWidthOf(state: PlaygroundState): number {
  const width = numberOf(state, "width", FRAME_DEFAULT);
  return Math.min(FRAME_MAX, Math.max(FRAME_MIN, width));
}

/* -------------------------------------------------------------------- hint */

/**
 * One line under the controls about what the reader is looking at. Every branch
 * is a consequence of the state, not an invitation to believe a knob does more
 * than it does.
 */
export function hintFor(state: PlaygroundState): string {
  const text = textOf(state, "text", APP_COPY.digest);
  const width = frameWidthOf(state);

  if (withNeighbour(state) && !hasWrapper(state)) {
    return (
      "There is no min-w-0 div behind the label and a neighbour is sharing the row, so " +
      "the browser will not shrink the text below its own content: the row overflows " +
      "instead of the label ellipsising. That is the wrapper earning its keep."
    );
  }
  if (withNeighbour(state)) {
    return (
      "The min-w-0 div is the only reason the label gives up room to its neighbour " +
      "rather than pushing it out of the row. Turn the wrapper off to watch that fail."
    );
  }
  if (state.noWrapper === true) {
    return (
      "The wrapper is off inside a plain box, where nothing was fighting for the " +
      "space anyway. It is the flex child case the prop was written for, not this one."
    );
  }
  if (text.length <= 24) {
    return (
      "That string fits, so the element carries no tab stop and the tooltip has " +
      "nothing to say: the component keeps the wrapper mounted and hands it no text. " +
      "Lengthen it, or narrow the box."
    );
  }
  if (width >= FRAME_MAX) {
    return (
      "The box is at its widest, which is where a long string stops being cut off. " +
      "The verdict is a measurement, so it is the box's width that decides, not the text."
    );
  }
  if (numberOf(state, "delay", DEMO_DELAY) >= 1000) {
    return (
      "A second or more of holding the pointer still before the string appears — " +
      "which is the documented default rather than a demo value, and a long time to " +
      "wait when all you wanted was the end of a filename."
    );
  }
  if (String(state.tooltipPosition ?? "top") !== "top") {
    return (
      "The side is a preference. The placement model measures the tip, flips it to the " +
      "opposite side when the preferred one has no room, then to a perpendicular one, " +
      "so what you asked for is not always what you get."
    );
  }
  return (
    "Narrow the box until the ellipsis appears: the tab stop, the focus ring and the " +
    "tooltip all go with the measurement, and none of them is a prop you can force on. " +
    "Focus reaches the label only while it is cut, and the wrapper answers focus as " +
    "plainly as it answers a pointer."
  );
}
