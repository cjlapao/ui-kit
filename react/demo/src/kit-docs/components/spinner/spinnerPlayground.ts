/**
 * The Spinner playground schema.
 *
 * One description of the component's options drives the controls column, the stage
 * and the Code view. Every `default` below is the value the component destructures,
 * read from `react/src/components/Spinner.tsx` — the panel opens at no variant, colour
 * or copy it invented. The label is the one field that opens somewhere the component
 * does not: it opens wearing the copy this demo has always shown, and says so through
 * `docDefault`, so the Code view still starts at the component's real default of no
 * label at all.
 *
 * The component has five props and no callbacks, so the panel has five controls plus
 * one lever. The lever is the frame the plate is drawn on: `Panel` is not a prop of
 * `Spinner`, so it writes no line of code, and saying so is better than quietly
 * printing a `<Panel>` the reader never asked for.
 */

import type { SpinnerSize, SpinnerThickness, SpinnerVariant, TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  controlSizeOptions,
  spinnerThicknessOptions,
  spinnerVariantOptions,
  trueColorOptions,
} from "../../shared/options";

/** The shared control scale, in the order the kit declares it. */
export const SIZE_OPTIONS: readonly PlaygroundOption[] = controlSizeOptions.map(
  (option) => ({ value: String(option.value), label: String(option.label ?? option.value) }),
);

/** The 21 true colours the spinner palette is generated from. */
export const COLOR_OPTIONS: readonly PlaygroundOption[] = trueColorOptions.map((option) => ({
  value: String(option.value),
  label: String(option.label ?? option.value),
}));

/** The two paints. Nothing else animates: the component picks one or the other. */
export const VARIANT_OPTIONS: readonly PlaygroundOption[] = spinnerVariantOptions.map(
  (option) => ({ value: String(option.value), label: String(option.label ?? option.value) }),
);

/** The three border weights, which mean different pixel counts per size. */
export const THICKNESS_OPTIONS: readonly PlaygroundOption[] = spinnerThicknessOptions.map(
  (option) => ({ value: String(option.value), label: String(option.label ?? option.value) }),
);

export const SPINNER_GROUPS: PlaygroundGroup[] = [
  { id: "ring", title: "The ring", defaultOpen: true },
  { id: "naming", title: "Naming", defaultOpen: true },
  { id: "stage", title: "In the demo" },
];

export const SPINNER_FIELDS: PlaygroundField[] = [
  {
    kind: "choice",
    id: "size",
    prop: "size",
    group: "ring",
    label: "Size",
    default: "md",
    options: SIZE_OPTIONS.map((option) => ({ ...option })),
  },
  {
    kind: "choice",
    id: "color",
    prop: "color",
    group: "ring",
    label: "Colour",
    default: "blue",
    options: COLOR_OPTIONS.map((option) => ({ ...option })),
  },
  {
    kind: "choice",
    id: "variant",
    prop: "variant",
    group: "ring",
    label: "Variant",
    default: "solid",
    options: VARIANT_OPTIONS.map((option) => ({ ...option })),
  },
  {
    kind: "choice",
    id: "thickness",
    prop: "thickness",
    group: "ring",
    label: "Thickness",
    default: "normal",
    options: THICKNESS_OPTIONS.map((option) => ({ ...option })),
  },
  {
    kind: "text",
    id: "label",
    prop: "label",
    group: "naming",
    label: "Visible label",
    /*
     * The plate has worn this copy since the page existed, so the field opens with it
     * rather than stripping the demo down to a bare ring. `docDefault` is what keeps
     * that honest: the emitter treats the value as "nothing has moved", so the Code
     * view still opens at the component's own default — no `label` at all. Clearing
     * the box, which *is* the component's default, prints nothing rather than
     * `label=""`, because an empty visible span would also swallow the announcement.
     */
    default: "Deploying update",
    docDefault: "Deploying update",
    placeholder: "Syncing files",
  },
  {
    kind: "toggle",
    id: "onGlass",
    prop: null,
    group: "stage",
    label: "On a glass panel",
    default: false,
  },
];

export const SPINNER_CONFIG: PlaygroundConfig = {
  groups: SPINNER_GROUPS,
  fields: SPINNER_FIELDS,
};

/** Dumped from the field list — never hand-written. */
export const SPINNER_FIELD_IDS: readonly string[] = SPINNER_FIELDS.map((field) => field.id);

/** Fields that shape the picture but are not attributes of their own. */
export const SPINNER_LEVER_IDS: readonly string[] = SPINNER_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/** Fields whose line of code is written by the page rather than by `props()`. */
export const SPINNER_EMITTED_IDS: readonly string[] = SPINNER_FIELDS.filter(
  (field) => typeof field.emit === "function",
).map((field) => field.id);

export const SPINNER_FILENAME = "DeployIndicator.tsx";

/* --------------------------------------------------------------- coercions */

/** A choice control hands back a string; the component wants one of its own names. */
function oneOf<Value extends string>(
  state: PlaygroundState,
  id: string,
  options: readonly PlaygroundOption[],
  fallback: Value,
): Value {
  const wanted = String(state[id]);
  return options.some((option) => option.value === wanted)
    ? (wanted as Value)
    : fallback;
}

export const sizeOf = (state: PlaygroundState): SpinnerSize =>
  oneOf<SpinnerSize>(state, "size", SIZE_OPTIONS, "md");

export const colorOf = (state: PlaygroundState): TrueColor =>
  oneOf<TrueColor>(state, "color", COLOR_OPTIONS, "blue");

export const variantOf = (state: PlaygroundState): SpinnerVariant =>
  oneOf<SpinnerVariant>(state, "variant", VARIANT_OPTIONS, "solid");

export const thicknessOf = (state: PlaygroundState): SpinnerThickness =>
  oneOf<SpinnerThickness>(state, "thickness", THICKNESS_OPTIONS, "normal");

/**
 * The typed copy, or `undefined` when the box says nothing. Blank is judged on the
 * trimmed string — a box of spaces is a reader meaning "no label" — but the value is
 * handed over untouched, so the plate renders precisely the string the Code view
 * prints.
 */
export const labelOf = (state: PlaygroundState): string | undefined => {
  const typed = typeof state.label === "string" ? state.label : "";
  return typed.trim() === "" ? undefined : typed;
};

/** The plate's lever: `true` puts the ring on a translucent `Panel`. */
export const isOnGlass = (state: PlaygroundState): boolean => state.onGlass === true;

/* ------------------------------------------------------------------- code */

export const spinnerCode = ({ state, h }: PlaygroundCodeContext): string =>
  h.demo(h.element("Spinner", printedAttributes(state, h), 2));

/**
 * `props()` already skips a field sitting on its documented default, which is the
 * whole rule here. The one field that needs a hand is the label: an empty box means
 * "say nothing", and `label=""` is not the component's default — it would render a
 * visible empty span and, with it, no announcement at all.
 */
function printedAttributes(
  state: PlaygroundState,
  h: PlaygroundCodeContext["h"],
): string[] {
  if (labelOf(state) !== undefined) return h.props();
  return h.props({ fields: SPINNER_FIELDS.filter((field) => field.id !== "label") });
}
