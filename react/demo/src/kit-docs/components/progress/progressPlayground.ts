/**
 * The Progress playground's one description.
 *
 * `Progress` has nineteen declared props, and the interesting ones are the three
 * that have no default at all: `color`, `tone` and `motion`. Each of them is
 * resolved by a chain inside the component — `color ?? tone ?? "blue"` and
 * `motion ?? (showShimmer ? "shimmer" : "none")` — so the honest control for
 * them is an *unset* option that passes `undefined` through and prints nothing.
 * A panel that opened at `color="blue"` would be stating a default the component
 * does not have.
 *
 * Three fields are preview levers (`prop: null`) because no prop says them: the
 * demo's own value animation, the surface the bar sits on, and whether the
 * reader's formatter is mounted. The first two never reach the code; the third
 * prints through the `format` data source below, which is the only thing that
 * can hand the plate and the snippet the same function.
 */
import type {
  EmitHelpers,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import { defaultDeclarations } from "../../shared/playground";
import {
  controlSizeOptions,
  progressCornerOptions,
  progressMotionDirectionOptions,
  progressMotionOptions,
  progressMotionSpeedOptions,
  trueColorOptions,
} from "../../shared/options";
import {
  FORMAT_CONST,
  FORMAT_ID,
  FORMAT_STORAGE_SOURCE,
  SAMPLE_LABEL,
  UNSET,
  formatStorage,
  isOn,
} from "./progressFixture";

export const PROGRESS_FILENAME = "Progress.tsx";

export const PROGRESS_GROUPS: PlaygroundGroup[] = [
  { id: "extent", title: "How far along", defaultOpen: true },
  { id: "bar", title: "The bar", defaultOpen: true },
  { id: "motion", title: "The motion" },
  { id: "copy", title: "The copy" },
  { id: "demo", title: "In the demo" },
];

/** The choice that means "say nothing", so the component's own chain runs. */
const UNSET_OPTION = (label: string) => ({ label, value: UNSET });

/**
 * `Progress` publishes `aria-valuemin` and `aria-valuemax` unswapped and
 * unvalidated, so the fields let a reader reach the state where they disagree
 * with the bar — a `min` above `max` empties the fill while the announced
 * number keeps the clamped raw value.
 */
export const PROGRESS_FIELDS: PlaygroundField[] = [
  // ── How far along ──────────────────────────────────────────────────────────
  {
    id: "value",
    kind: "number",
    group: "extent",
    label: "Value",
    default: 0,
    min: 0,
    max: 100,
    step: 1,
  },
  {
    id: "min",
    kind: "number",
    group: "extent",
    label: "Minimum",
    default: 0,
    min: 0,
    max: 100,
    step: 1,
  },
  {
    id: "max",
    kind: "number",
    group: "extent",
    label: "Maximum",
    default: 100,
    min: 1,
    max: 1000,
    step: 1,
  },
  {
    id: "indeterminate",
    kind: "toggle",
    group: "extent",
    label: "Indeterminate",
    default: false,
  },

  // ── The bar ────────────────────────────────────────────────────────────────
  {
    id: "size",
    kind: "choice",
    group: "bar",
    label: "Size",
    default: "md",
    options: controlSizeOptions,
    control: "select",
  },
  {
    id: "corner",
    kind: "choice",
    group: "bar",
    label: "Corner",
    default: "full",
    options: progressCornerOptions,
  },
  {
    id: "color",
    kind: "choice",
    group: "bar",
    label: "Color",
    // Destructured with no initializer: `blue` is what the fallback resolves to,
    // not what the prop defaults to, so the panel opens on "leave unset".
    default: UNSET,
    options: [UNSET_OPTION("Leave unset"), ...trueColorOptions],
    control: "select",
  },
  {
    id: "tone",
    kind: "choice",
    group: "bar",
    label: "Tone",
    default: UNSET,
    options: [UNSET_OPTION("Leave unset"), ...trueColorOptions],
    control: "select",
  },

  // ── The motion ─────────────────────────────────────────────────────────────
  {
    id: "motion",
    kind: "choice",
    group: "motion",
    label: "Motion",
    // No `@default` on the prop either — `showShimmer` decides, below.
    default: UNSET,
    options: [UNSET_OPTION("Leave unset"), ...progressMotionOptions],
    control: "select",
  },
  {
    id: "motionSpeed",
    kind: "choice",
    group: "motion",
    label: "Motion speed",
    default: "normal",
    options: progressMotionSpeedOptions,
  },
  {
    id: "motionDirection",
    kind: "choice",
    group: "motion",
    label: "Motion direction",
    default: "forward",
    options: progressMotionDirectionOptions,
  },
  {
    id: "showShimmer",
    kind: "toggle",
    group: "motion",
    label: "Show shimmer (deprecated)",
    // The deprecated prop is destructured to `true`, and it is the reason a bar
    // with no `motion` still animates — so the panel opens on the component's
    // `true` and prints the line only when the reader turns it off.
    default: true,
  },

  // ── The copy ───────────────────────────────────────────────────────────────
  {
    id: "label",
    kind: "text",
    group: "copy",
    label: "Label",
    // An unnamed progress bar is the state the component's own docstring warns
    // about, so the panel opens unnamed and the sample copy sits in the
    // placeholder instead of in the snippet.
    default: UNSET,
    placeholder: SAMPLE_LABEL,
  },
  {
    id: "showValue",
    kind: "toggle",
    group: "copy",
    label: "Show value",
    default: false,
  },
  {
    id: "useFormatter",
    kind: "toggle",
    group: "copy",
    label: "Custom formatValue",
    default: false,
    // The toggle is the demo's; the line it puts in the source comes from the
    // `format` data source, which prints the function itself.
    prop: null,
  },

  // ── In the demo ────────────────────────────────────────────────────────────
  {
    id: "animate",
    kind: "toggle",
    group: "demo",
    label: "Animate the value",
    default: false,
    prop: null,
  },
  {
    id: "onGlass",
    kind: "toggle",
    group: "demo",
    label: "On a glass panel",
    default: false,
    prop: null,
  },
];

export const PROGRESS_DATA: PlaygroundDataSource[] = [
  {
    id: FORMAT_ID,
    constName: FORMAT_CONST,
    prop: "formatValue",
    label: "written for this demo",
    note: "a plain function — Progress calls it with the clamped value and the percent, and hands the result to assistive technology as aria-valuetext",
    when: (state: PlaygroundState) => isOn(state.useFormatter),
    // One description, two readers: the plate mounts this function through
    // `data[FORMAT_ID]` and the Code view prints `FORMAT_STORAGE_SOURCE` for it,
    // so a snippet cannot name a formatter the stage is not running.
    value: () => formatStorage,
    emit: "source",
    source: () => FORMAT_STORAGE_SOURCE,
  },
];

export const PROGRESS_CONFIG: PlaygroundConfig = {
  groups: PROGRESS_GROUPS,
  fields: PROGRESS_FIELDS,
  data: PROGRESS_DATA,
};

/** The field ids that exist only to move the plate. */
export const PROGRESS_LEVER_IDS = ["useFormatter", "animate", "onGlass"];

/**
 * The Code view.
 *
 * One element, printed from the same state the plate mounts. Nothing here needs
 * a custom emitter: every prop either prints as a literal or is worth nothing
 * until the reader moves it. The formatter's `const` comes from
 * `defaultDeclarations`, which is what keeps `formatValue={formatStorage}` and
 * its declaration appearing together or not at all.
 */
export const progressCode = ({
  state,
  h,
}: {
  state: PlaygroundState;
  h: EmitHelpers;
}): string =>
  h.snippet({
    imports: ["Progress"],
    decls: defaultDeclarations(PROGRESS_CONFIG, state, h),
    body: h.demo(h.element("Progress", h.props(), 2)),
  });
