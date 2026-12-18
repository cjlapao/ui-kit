/**
 * The ECG Monitor playground schema.
 *
 * One description of the component's options drives the controls column, the stage
 * and the Code view. Every `default` below is the value the component destructures,
 * read from `react/src/components/EcgMonitor.tsx` — the panel no longer opens at a
 * width or a glow it invented.
 *
 * Two of the number fields deliberately reach past the component's own clamps. The
 * clamp is the component's behaviour, so the reader should be able to ask for 300
 * beats per minute and watch the rhythm refuse to go faster; a slider capped at the
 * clamp could only ever demonstrate the safe half of the story.
 */

import type { EcgMonitorState } from "@cjlapao/ui-kit";
import type {
  EmitHelpers,
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";

/** The three rhythms the component knows, in the order it declares them. */
export const STATE_OPTIONS: readonly PlaygroundOption[] = [
  { value: "healthy", label: "Healthy" },
  { value: "warning", label: "Warning" },
  { value: "unhealthy", label: "Unhealthy" },
];

export const ECG_GROUPS: PlaygroundGroup[] = [
  { id: "signal", title: "Signal", defaultOpen: true },
  { id: "canvas", title: "Canvas", defaultOpen: true },
  { id: "ink", title: "Trace ink" },
];

/** True when the canvas is stretching to its container instead of taking `width`. */
export const isFullWidth = (state: PlaygroundState): boolean =>
  state.useFullWidth === true;

/** The colour the kit will hand the canvas, or `null` when the state decides it. */
export const lineColorOf = (state: PlaygroundState): string | null => {
  const typed = typeof state.lineColor === "string" ? state.lineColor.trim() : "";
  return typed === "" ? null : typed;
};

export const ECG_FIELDS: PlaygroundField[] = [
  {
    kind: "choice",
    id: "state",
    prop: "state",
    group: "signal",
    label: "Health state",
    default: "healthy",
    options: STATE_OPTIONS.map((option) => ({ ...option })),
  },
  {
    kind: "number",
    id: "bpm",
    prop: "bpm",
    group: "signal",
    label: "Beats per minute",
    default: 60,
    min: 0,
    max: 300,
    step: 5,
  },
  {
    kind: "number",
    id: "width",
    prop: "width",
    group: "canvas",
    label: "Width",
    default: 600,
    min: 120,
    max: 960,
    step: 20,
    when: (state) => !isFullWidth(state),
  },
  {
    kind: "number",
    id: "height",
    prop: "height",
    group: "canvas",
    label: "Height",
    default: 160,
    min: 48,
    max: 320,
    step: 8,
  },
  {
    kind: "toggle",
    id: "useFullWidth",
    prop: "useFullWidth",
    group: "canvas",
    label: "Stretch to the container",
    default: false,
  },
  {
    kind: "number",
    id: "lineWidth",
    prop: "lineWidth",
    group: "ink",
    label: "Stroke weight",
    default: 2,
    min: 0,
    max: 12,
    step: 0.5,
  },
  {
    kind: "number",
    id: "lineGlowIntensity",
    prop: "lineGlowIntensity",
    group: "ink",
    label: "Glow",
    default: 0.6,
    min: 0,
    max: 2,
    step: 0.1,
  },
  {
    kind: "toggle",
    id: "showGrid",
    prop: "showGrid",
    group: "ink",
    label: "ECG paper grid",
    default: false,
  },
  {
    kind: "text",
    id: "lineColor",
    prop: "lineColor",
    group: "ink",
    label: "Trace colour",
    default: "",
    placeholder: "#22d3ee",
  },
];

export const ECG_CONFIG: PlaygroundConfig = {
  groups: ECG_GROUPS,
  fields: ECG_FIELDS,
};

/** Dumped from the field list — never hand-written. */
export const ECG_FIELD_IDS: readonly string[] = ECG_FIELDS.map((field) => field.id);

/** Fields that shape the picture but are not attributes of their own. */
export const ECG_LEVER_IDS: readonly string[] = ECG_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/** Fields whose line of code is written by the page rather than by `props()`. */
export const ECG_EMITTED_IDS: readonly string[] = ECG_FIELDS.filter(
  (field) => typeof field.emit === "function",
).map((field) => field.id);

export const ECG_FILENAME = "ServiceHeartbeat.tsx";

/** The state the stage mounts, coerced from the choice control's string. */
export const stateOf = (state: PlaygroundState): EcgMonitorState => {
  const wanted = String(state.state);
  const known = STATE_OPTIONS.some((option) => option.value === wanted);
  return (known ? wanted : "healthy") as EcgMonitorState;
};

export const ecgMonitorCode = ({
  state,
  h,
}: PlaygroundCodeContext): string =>
  h.demo(h.element("EcgMonitor", printedAttributes(state, h), 2));

/**
 * `props()` already skips a field sitting on its documented default, which is the
 * whole rule here: a blank trace colour must not print `lineColor=""`, because an
 * empty string is not the component's default and would be handed straight to the
 * canvas as a colour.
 */
function printedAttributes(state: PlaygroundState, h: EmitHelpers): string[] {
  const typed = typeof state.lineColor === "string" ? state.lineColor.trim() : "";
  if (typed !== "") return h.props();
  /*
   * A blank trace colour is the reader's way of saying "let the state decide", not a
   * colour of its own, so it must not print `lineColor=""` — an empty string is not
   * the component's default and would reach the canvas as a colour.
   */
  return h.props({
    fields: ECG_FIELDS.filter((field) => field.id !== "lineColor"),
  });
}
