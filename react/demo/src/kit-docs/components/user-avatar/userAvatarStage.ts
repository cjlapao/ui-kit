import {
  USER_AVATAR_PRESET_SIZES,
  USER_AVATAR_SHAPES,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * Reader-facing truth about the specimen, plus the option lists the controls
 * are built from.
 *
 * Nothing here quotes a line number: a caption or a control label that reads
 * “(:155)” is documentation smuggled into the UI. The lines live in the API
 * table and the prose on the page, where a reader who wants them can find them.
 */

export const STAGE_CLASS = "kit-docs-user-avatar-stage";

/** The readouts under the preview. */
export const READOUT_ROLE = "role";
export const READOUT_NAME = "name-source";
export const READOUT_CLICKS = "clicks";
export const READOUT_ERROR = "error";

export const str = (state: PlaygroundState, key: string, fallback = ""): string => {
  const value = state[key];
  return typeof value === "string" ? value : fallback;
};

export const flag = (state: PlaygroundState, key: string): boolean =>
  state[key] === true;

/** The pixel box the reader asked for, or 0 for “use the ladder”. */
export const exactPx = (state: PlaygroundState): number => {
  // The chrome hands a `number` field back as a number, a typed text box as a
  // string: both are the box the reader asked for, `NaN` and 0 are not.
  const typed = state.exactPx;
  const raw =
    typeof typed === "number" ? typed : Number(str(state, "exactPx", "0"));
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
};

/** PrimeVue’s spellings, so the ladder control can name them as what they are. */
const PRESET_LABELS: Record<string, string> = {
  normal: "normal — PrimeVue’s md",
  large: "large — PrimeVue’s lg",
  xlarge: "xlarge — PrimeVue’s xl",
};

export const SIZE_OPTIONS = [
  ...["xs", "sm", "md", "lg", "xl"].map((value) => ({
    label: value,
    value,
  })),
  ...USER_AVATAR_PRESET_SIZES.map((value) => ({
    label: PRESET_LABELS[value] ?? value,
    value,
  })),
];

export const SHAPE_OPTIONS = USER_AVATAR_SHAPES.map((value) => ({
  label: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

/** The deprecated spelling, with “not passed” as its resting state. */
export const VARIANT_OPTIONS = [
  { label: "Not passed", value: "" },
  ...SHAPE_OPTIONS,
];

export const ICON_OPTIONS = [
  { label: "None", value: "none" },
  { label: "User", value: "User" },
  { label: "Users", value: "Users" },
  { label: "Settings", value: "Settings" },
  { label: "Star", value: "Star" },
  { label: "Your own element", value: "element" },
];

export const PERSON_OPTIONS = [
  { label: "Ada Lovelace — the full record", value: "named" },
  { label: "Grace — a handle and an e-mail", value: "handle" },
  { label: "Katherine — an e-mail only", value: "mail" },
  { label: "Nobody — the user is null", value: "none" },
];

export const PICTURE_OPTIONS = [
  { label: "Whatever the person carries", value: "user" },
  { label: "A portrait of its own", value: "portrait" },
  { label: "A link that cannot load", value: "broken" },
  { label: "An empty string", value: "empty" },
];

export const isClickable = (state: PlaygroundState): boolean =>
  flag(state, "onClick");

/** `disabled` is destructured out of the spread, so without a handler it lands nowhere. */
export const showsDisabled = (state: PlaygroundState): boolean => isClickable(state);

/** Which content the component lands on, in its own order of preference. */
export type Branch =
  | "template"
  | "label"
  | "icon"
  | "picture"
  | "initial"
  | "glyph";

export const contentBranch = (state: PlaygroundState): Branch => {
  if (flag(state, "template")) return "template";
  if (str(state, "label").length > 0) return "label";
  if (str(state, "icon", "none") !== "none") return "icon";
  const picture = str(state, "picture", "user");
  const blocked = picture === "empty";
  const hasPicture =
    !blocked && (picture !== "user" || str(state, "person", "named") === "named");
  if (hasPicture) return "picture";
  const person = str(state, "person", "named");
  if (person !== "none") return "initial";
  return "glyph";
};

const BRANCH_SENTENCE: Record<Branch, string> = {
  template:
    "children replace the inside wholesale — the wrapper keeps its box, its shape and its name.",
  label: "the label is painted on the tone chip, and it outranks the icon and the picture.",
  icon: "an icon sits on the tone chip, scaled to the ladder rung of the box.",
  picture:
    "the picture fills the box; it carries no name of its own, because the wrapper already does. A link that fails to load drops to the initial, or to the glyph when there is nothing to take an initial from.",
  initial:
    "with no label, icon or picture, the first letter of the person’s identifier is painted on the tone chip.",
  glyph:
    "with nothing to show and nobody to name, the generic person glyph appears on the tone chip, and the name comes from the kit’s own translated string.",
};

/** What names the avatar, in the reader’s words — the chain the preview shows. */
export const nameSource = (state: PlaygroundState): string => {
  if (str(state, "ariaLabel").length > 0) return "the aria-label you passed";
  const branch = contentBranch(state);
  if (branch !== "template" && branch !== "glyph") {
    const person = str(state, "person", "named");
    if (person === "named") return "the person’s name";
    if (person === "handle") return "the handle";
    if (person === "mail") return "the e-mail address";
  }
  if (str(state, "label").length > 0) return "the label text";
  return "the kit’s translated fallback string";
};

/** The line under the preview. It describes what is on screen; it cites nothing. */
export const stageCaption = (state: PlaygroundState): string => {
  const shape = str(state, "shape", "circle");
  const variant = str(state, "variant", "");
  const corner = variant.length > 0 && shape === "circle" ? variant : shape;
  const px = exactPx(state);
  const size = str(state, "size", "md");
  const box = px
    ? `${px} pixels square, whatever ladder rung that lands nearest`
    : `on the “${size}” rung`;
  const parts = [
    `A ${corner} avatar, ${box}, with a ${str(state, "tone", "neutral")} chip.`,
    `Its content is ${BRANCH_SENTENCE[contentBranch(state)]}`,
  ];
  parts.push(
    isClickable(state)
      ? flag(state, "disabled")
        ? "It is a button, disabled: dimmed, inert, and out of the tab order."
        : "It is a button — a tab stop with a focus ring in the chip’s tone."
      : "It is content: role=img, deliberately outside the tab order.",
  );
  return parts.join(" ");
};
