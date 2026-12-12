/* ──────────────────────────────────────────────────────────────────────────────────
 * The Workflow Tracker playground: the config the controls render from, the gates they
 * hide behind, and the snippet the Code view prints.
 *
 * One rule holds the whole file together: the preview and the snippet are read out of
 * the same state by `plainProps` and `workflowCode`, so a knob either moves both or is
 * not a knob. `data`, `customStatuses`, `labels` and the three handlers are printed by
 * hand — a literal or a function is worth more than a name — and every one of them
 * round-trips through the fixture's own stored data.
 * ────────────────────────────────────────────────────────────────────────────── */

import type {
  WorkflowCustomStatusMap,
  WorkflowTrackerLabels,
} from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  COPY_PRESETS,
  WORKFLOW_LABELS,
  customStatusesOf,
  factsOf,
  rawWorkflowOf,
  titleIconLiteral,
  type CopyId,
  type RawStep,
  type WorkflowId,
} from "./workflowTrackerFixture";

const option = (value: string, label?: string) => ({ value, label: label ?? value });

/** `SURFACE_VARIANTS` from common/theme/Theme.ts, in the kit's own order. */
const VARIANTS = [
  "none",
  "elevated",
  "outlined",
  "subtle",
  "tonal",
  "default",
  "glass",
  "simple",
  "liquid-glass",
];

/**
 * The variants `isTranslucentVariant` answers true for — the theme's own list, which is
 * where the tracker reads it from, so a card's inner surfaces switch token sets on
 * exactly these.
 */
const SEE_THROUGH = ["glass", "liquid-glass", "default", "simple"];

/**
 * The variants that paint a ground of their own. `cardTone` is a hue for that ground:
 * on `outlined` — the default — and on `none` there is no ground to tint, so the
 * control hides rather than offering a knob that provably does nothing.
 */
const TINTABLE = VARIANTS.filter((variant) => variant !== "outlined" && variant !== "none");

const TONES = [
  "none",
  "blue",
  "sky",
  "indigo",
  "violet",
  "teal",
  "emerald",
  "amber",
  "rose",
  "red",
  "neutral",
  "slate",
];

const HUES = [
  "blue",
  "sky",
  "cyan",
  "teal",
  "emerald",
  "green",
  "lime",
  "yellow",
  "amber",
  "orange",
  "red",
  "rose",
  "violet",
  "purple",
  "fuchsia",
  "indigo",
  "slate",
  "neutral",
  "zinc",
  "stone",
  "gray",
];

const CORNERS = [
  "auto",
  "none",
  "rounded",
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
];

const PADDINGS = ["none", "xs", "sm", "md", "lg", "xl"];

/**
 * The two interaction hues. Left alone, each follows `accentColor`; naming a
 * hue is the override, and `neutral` is not a tint — the tile untinted and the
 * title left in its resting copy.
 */
const ROW_HUE_OPTIONS = [
  option("auto", "Auto (follows the accent)"),
  ...HUES.map((hue) => option(hue)),
];

/* ── Gates ─────────────────────────────────────────────────────────────────────── */

export const presetOf = (state: PlaygroundState): WorkflowId =>
  (String(state.workflow ?? "onboarding") as WorkflowId);

const hasSteps = (state: PlaygroundState): boolean => factsOf(presetOf(state)).steps > 0;

/** The tail controls only bite while something is actually folded away. */
const hasFoldedSubSteps = (state: PlaygroundState): boolean => {
  const cap = Number(state.subStepCap ?? 0);
  return cap > 0 && cap < factsOf(presetOf(state)).subSteps;
};

const isVariant = (state: PlaygroundState, list: string[]): boolean =>
  list.includes(String(state.variant ?? "outlined"));

const showsHeader = (state: PlaygroundState): boolean =>
  state.showHeader !== false && state.loading !== true;

const usesCustomStatus = (state: PlaygroundState): boolean =>
  state.customStatus === true && factsOf(presetOf(state)).custom > 0;

const paintsGround = (state: PlaygroundState): boolean => isVariant(state, TINTABLE);

const isSeeThrough = (state: PlaygroundState): boolean => isVariant(state, SEE_THROUGH);

const isLiquidGlass = (state: PlaygroundState): boolean =>
  String(state.variant ?? "outlined") === "liquid-glass";

const isCopyOverridden = (state: PlaygroundState): boolean =>
  String(state.copyLanguage ?? "en") !== "en";

/**
 * `live` belongs to the data, so the control has a third position: leave it alone and
 * each workflow keeps the value it ships with (the vendor pipeline is live, the quiet
 * single-step one is not). Only a deliberate override is worth a line in the snippet.
 */
const liveOverride = (state: PlaygroundState): string => String(state.live ?? "");

const liveOf = (state: PlaygroundState): boolean => {
  const choice = liveOverride(state);
  if (choice === "true") return true;
  if (choice === "false") return false;
  return rawWorkflowOf(presetOf(state)).live !== false;
};

const liveDiffers = (state: PlaygroundState): boolean =>
  liveOverride(state) !== "" && liveOf(state) !== (rawWorkflowOf(presetOf(state)).live !== false);

/** The title chip's mark: any node the caller brings, here a kit `CustomIcon` by name. */
const showsIcon = (state: PlaygroundState): boolean =>
  showsHeader(state) && state.showIcon !== false;

/* ── The controls ──────────────────────────────────────────────────────────────── */

export const WORKFLOW_FIELDS: PlaygroundField[] = [
  /* The workflow */
  {
    kind: "choice",
    id: "workflow",
    label: "The workflow",
    group: "workflow",
    prop: null,
    docDefault: "onboarding",
    default: "onboarding",
    alwaysEmit: true,
    options: (Object.keys(WORKFLOW_LABELS) as WorkflowId[]).map((id) =>
      option(id, WORKFLOW_LABELS[id]),
    ),
  },
  {
    kind: "choice",
    id: "activeStep",
    label: "Which step the right column opens on",
    group: "workflow",
    prop: null,
    docDefault: "auto",
    default: "auto",
    when: hasSteps,
    options: [
      option("auto", "Auto - the first in-progress step"),
      option("first", "The first step"),
      option("middle", "A step in the middle"),
      option("last", "The last step"),
    ],
  },
  {
    kind: "toggle",
    id: "showIcon",
    label: "The mark in the title chip",
    group: "workflow",
    prop: null,
    docDefault: true,
    default: true,
    when: showsHeader,
  },
  {
    kind: "choice",
    id: "live",
    label: "The LIVE chip",
    group: "workflow",
    prop: null,
    docDefault: "",
    default: "",
    options: [
      option("", "Whatever the workflow itself says"),
      option("true", "Show it"),
      option("false", "Hide it"),
    ],
  },
  {
    kind: "toggle",
    id: "showHeader",
    label: "The page header",
    group: "workflow",
    prop: "showHeader",
    docDefault: true,
    default: true,
  },
  {
    kind: "toggle",
    id: "showLegend",
    label: "The status legend",
    group: "workflow",
    prop: "showLegend",
    docDefault: true,
    default: true,
  },
  {
    kind: "text",
    id: "emptyWords",
    label: "Words for a workflow with no steps",
    group: "workflow",
    prop: "emptyState",
    docDefault: "",
    default: "",
    when: (state) => !hasSteps(state),
  },

  /* Interaction */
  {
    kind: "toggle",
    id: "selectable",
    label: "Rows can be selected",
    group: "interaction",
    prop: null,
    docDefault: true,
    default: true,
  },
  {
    kind: "toggle",
    id: "subStepSelectable",
    label: "Sub-step rows can be selected",
    group: "interaction",
    prop: null,
    docDefault: false,
    default: false,
  },
  {
    kind: "toggle",
    id: "quickActions",
    label: "Quick actions are wired up",
    group: "interaction",
    prop: null,
    docDefault: true,
    default: true,
  },
  {
    kind: "toggle",
    id: "disableFuture",
    label: "Lock the stages that have not started",
    group: "interaction",
    prop: "disableFutureSteps",
    docDefault: false,
    default: false,
  },

  /* Sub-steps */
  {
    kind: "number",
    id: "subStepCap",
    label: "Sub-steps the rail shows before they fold",
    group: "substeps",
    prop: "maxVisibleSubSteps",
    docDefault: 0,
    default: 0,
    min: 0,
    max: 8,
    step: 1,
  },
  {
    kind: "choice",
    id: "subStepLoad",
    label: "How the rest are revealed",
    group: "substeps",
    prop: "subStepLoadMode",
    docDefault: "scroll",
    default: "scroll",
    when: hasFoldedSubSteps,
    options: [option("scroll"), option("button")],
  },
  {
    kind: "choice",
    id: "subStepOrder",
    label: "Which end of the list the first page keeps",
    group: "substeps",
    prop: "subStepOrder",
    docDefault: "reverse",
    default: "reverse",
    when: hasFoldedSubSteps,
    options: [option("reverse"), option("forward")],
  },

  /* Statuses */
  {
    kind: "toggle",
    id: "customStatus",
    label: "Register the shipping status",
    group: "statuses",
    prop: null,
    docDefault: false,
    default: false,
    when: (state) => factsOf(presetOf(state)).custom > 0,
  },

  /* The palette */
  {
    kind: "choice",
    id: "accentColor",
    label: "The hue for steps moving and the bar until every step is done",
    group: "palette",
    prop: "accentColor",
    docDefault: "blue",
    default: "blue",
    options: HUES.map((hue) => option(hue)),
  },
  {
    kind: "choice",
    id: "attentionColor",
    label: "The hue for attention",
    group: "palette",
    prop: "attentionColor",
    docDefault: "rose",
    default: "rose",
    options: HUES.map((hue) => option(hue)),
  },
  {
    kind: "choice",
    id: "blockedColor",
    label: "The hue for blocked",
    group: "palette",
    prop: "blockedColor",
    docDefault: "amber",
    default: "amber",
    options: HUES.map((hue) => option(hue)),
  },
  {
    kind: "choice",
    id: "failedColor",
    label: "The hue for failed",
    group: "palette",
    prop: "failedColor",
    docDefault: "red",
    default: "red",
    options: HUES.map((hue) => option(hue)),
  },
  {
    kind: "choice",
    id: "mutedColor",
    label: "The hue for skipped, not started and the quiet chrome",
    group: "palette",
    prop: "mutedColor",
    docDefault: "neutral",
    default: "neutral",
    options: HUES.map((hue) => option(hue)),
  },
  {
    kind: "toggle",
    id: "autoProgressTone",
    label: "Green the completion bar once every step is done",
    group: "palette",
    prop: "autoProgressTone",
    docDefault: true,
    default: true,
    // Only a run that can reach 100 % has the flip to show, so the knob hides
    // on the five presets that cannot rather than sitting there doing nothing.
    when: (state) => presetOf(state) === "complete",
  },
  {
    kind: "choice",
    id: "stepHoverColor",
    label: "The hue behind the row under the pointer",
    group: "palette",
    prop: "stepHoverColor",
    docDefault: "auto",
    default: "auto",
    options: ROW_HUE_OPTIONS,
    // An empty workflow has no rows to wash, and the collapsed rail draws its
    // steps as discs — the wash belongs to the expanded row alone.
    when: hasSteps,
  },
  {
    kind: "choice",
    id: "stepActiveColor",
    label: "The hue of the active step's title",
    group: "palette",
    prop: "stepActiveColor",
    docDefault: "auto",
    default: "auto",
    options: ROW_HUE_OPTIONS,
    when: hasSteps,
  },

  /* The cards */
  {
    kind: "choice",
    id: "variant",
    label: "What the cards are made of",
    group: "cards",
    prop: "variant",
    docDefault: "outlined",
    default: "outlined",
    options: VARIANTS.map((variant) => option(variant)),
  },
  {
    kind: "choice",
    id: "cardTone",
    label: "The hue those cards are tinted with",
    group: "cards",
    prop: "cardTone",
    docDefault: "none",
    default: "none",
    when: paintsGround,
    options: TONES.map((tone) => option(tone)),
  },
  {
    kind: "choice",
    id: "corner",
    label: "How round the cards are",
    group: "cards",
    prop: "corner",
    docDefault: "rounded-md",
    default: "rounded-md",
    options: CORNERS.map((corner) => option(corner)),
  },
  {
    kind: "choice",
    id: "iconCorner",
    label: "How round the title icon is",
    group: "cards",
    prop: "iconCorner",
    docDefault: "rounded-md",
    default: "rounded-md",
    when: showsHeader,
    options: CORNERS.map((corner) => option(corner)),
  },
  {
    kind: "choice",
    id: "padding",
    label: "Inset inside each card",
    group: "cards",
    prop: "padding",
    docDefault: "none",
    default: "none",
    options: PADDINGS.map((padding) => option(padding)),
  },
  {
    kind: "choice",
    id: "translucent",
    label: "Inner surfaces inside a see-through card",
    group: "cards",
    prop: null,
    docDefault: "",
    default: "",
    options: [
      option("", "Follow the variant"),
      option("true", "Force them translucent"),
      option("false", "Force them solid"),
    ],
  },
  {
    kind: "choice",
    id: "glassOpacity",
    label: "How much of the page shows through",
    group: "cards",
    prop: "glassOpacity",
    docDefault: "light",
    default: "light",
    when: isSeeThrough,
    options: [option("frosted"), option("light"), option("clear")],
  },
  {
    kind: "choice",
    id: "vibrancy",
    label: "How blurred that page is",
    group: "cards",
    prop: "vibrancy",
    docDefault: "",
    default: "",
    when: isLiquidGlass,
    options: [
      option("", "Let the Panel decide"),
      option("low"),
      option("medium"),
      option("high"),
    ],
  },
  {
    kind: "choice",
    id: "specularMode",
    label: "The rim light on the glass",
    group: "cards",
    prop: "specularMode",
    docDefault: "",
    default: "",
    when: isSeeThrough,
    options: [
      option("", "Let the Panel decide"),
      option("none"),
      option("classic"),
      option("halo"),
    ],
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Keep a tinted card off a matching background",
    group: "cards",
    prop: "raisedSurface",
    docDefault: false,
    default: false,
  },

  /* Layout */
  {
    kind: "number",
    id: "maxWidth",
    label: "Widest the whole tracker gets",
    group: "layout",
    prop: "maxWidth",
    docDefault: 1180,
    default: 1180,
    min: 640,
    max: 1600,
    step: 20,
  },
  {
    kind: "number",
    id: "railWidth",
    label: "Width of the rail column",
    group: "layout",
    prop: "railWidth",
    docDefault: 360,
    default: 360,
    min: 240,
    max: 560,
    step: 20,
  },
  {
    kind: "toggle",
    id: "stickyRail",
    label: "Stick the rail while the right column scrolls",
    group: "layout",
    prop: "stickyRail",
    docDefault: false,
    default: false,
  },
  {
    kind: "toggle",
    id: "fillHeight",
    label: "Fill the viewport instead of growing the page",
    group: "layout",
    prop: "fillHeight",
    docDefault: false,
    default: false,
  },
  {
    kind: "choice",
    id: "fillHeightOffset",
    label: "Height the app chrome above already took",
    group: "layout",
    prop: "fillHeightOffset",
    docDefault: "",
    default: "",
    when: (state) => state.fillHeight === true,
    options: [
      option("", "Subtract nothing"),
      option("88px"),
      option("10vh"),
      option("6rem"),
      option("160px"),
    ],
  },

  /* Row text */
  {
    kind: "choice",
    id: "statusPillPlacement",
    label: "Where the status badge sits against the words",
    group: "rows",
    prop: "statusPillPlacement",
    docDefault: "below",
    default: "below",
    options: [
      option("below", "On its own line under the label"),
      option("side", "Beside the label, as before"),
    ],
  },
  {
    kind: "choice",
    id: "rowTextFitting",
    label: "How much vertical room the words may take",
    group: "rows",
    prop: "rowTextFitting",
    docDefault: "wrap",
    default: "wrap",
    options: [
      option("wrap", "Let the row grow as the words wrap"),
      option("clamp", "One line each, ellipsized"),
    ],
  },

  /* States */
  {
    kind: "toggle",
    id: "loading",
    label: "Load it",
    group: "states",
    prop: "loading",
    docDefault: false,
    default: false,
  },
  {
    kind: "number",
    id: "loadingRows",
    label: "Rows in the rail skeleton",
    group: "states",
    prop: "loadingRows",
    docDefault: 6,
    default: 6,
    min: 1,
    max: 10,
    step: 1,
    when: (state) => state.loading === true,
  },

  /* Copy */
  {
    kind: "choice",
    id: "copyLanguage",
    label: "Whose words the tracker speaks",
    group: "copy",
    prop: null,
    docDefault: "en",
    default: "en",
    options: (Object.keys(COPY_PRESETS) as CopyId[]).map((id) =>
      option(id, COPY_PRESETS[id].label),
    ),
  },
];

const byId = (id: string): PlaygroundField => {
  const field = WORKFLOW_FIELDS.find((entry) => entry.id === id);
  if (!field) throw new Error(`workflow-tracker playground: no field "${id}"`);
  return field;
};

/** Is this field's control on screen for this state? */
export const shown = (id: string, state: PlaygroundState): boolean => {
  const field = byId(id);
  return field.when ? field.when(state) : true;
};

/** A field's value, or `undefined` when it still sits at the component's own default. */
export const valueOf = <T,>(id: string, state: PlaygroundState): T | undefined => {
  const field = byId(id);
  const value = state[id];
  if (value === undefined) return undefined;
  if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) return undefined;
  return value as T;
};

export const fieldIdsOf = (group: string): string[] =>
  WORKFLOW_FIELDS.filter((field) => field.group === group).map((field) => field.id);

/**
 * The fields the engine prints on its own. `data`, `customStatuses`, `labels` and the
 * three handlers write their own lines, because a literal or a function is worth more
 * than a name.
 */
const PLAIN = [
  byId("showHeader"),
  byId("showLegend"),
  byId("emptyWords"),
  byId("disableFuture"),
  byId("subStepCap"),
  byId("subStepLoad"),
  byId("subStepOrder"),
  byId("accentColor"),
  byId("attentionColor"),
  byId("blockedColor"),
  byId("failedColor"),
  byId("mutedColor"),
  byId("autoProgressTone"),
  byId("stepHoverColor"),
  byId("stepActiveColor"),
  byId("variant"),
  byId("cardTone"),
  byId("corner"),
  byId("iconCorner"),
  byId("padding"),
  byId("glassOpacity"),
  byId("vibrancy"),
  byId("specularMode"),
  byId("raisedSurface"),
  byId("maxWidth"),
  byId("railWidth"),
  byId("stickyRail"),
  byId("fillHeight"),
  byId("fillHeightOffset"),
  byId("statusPillPlacement"),
  byId("rowTextFitting"),
  byId("loading"),
  byId("loadingRows"),
];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the card
 * on screen and the snippet in the Code view cannot disagree about what is set.
 */
export const plainProps = (state: PlaygroundState): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const field of PLAIN) {
    if (field.when && !field.when(state)) continue;
    const value = state[field.id];
    if (value === undefined) continue;
    if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) continue;
    out[typeof field.prop === "string" ? field.prop : field.id] = value;
  }
  return out;
};

/** Every attribute name the Code view may print. Each one is a row of the API table. */
export const printedAttributes = (): string[] =>
  [
    "accentColor",
    "attentionColor",
    "autoProgressTone",
    "blockedColor",
    "cardTone",
    "corner",
    "customStatuses",
    "data",
    "disableFutureSteps",
    "emptyState",
    "failedColor",
    "fillHeight",
    "fillHeightOffset",
    "glassOpacity",
    "iconCorner",
    "labels",
    "loading",
    "loadingRows",
    "maxVisibleSubSteps",
    "maxWidth",
    "mutedColor",
    "onStepAction",
    "onStepSelect",
    "onSubStepSelect",
    "padding",
    "raisedSurface",
    "railWidth",
    "rowTextFitting",
    "showHeader",
    "showLegend",
    "specularMode",
    "statusPillPlacement",
    "stepActiveColor",
    "stepHoverColor",
    "stickyRail",
    "subStepLoadMode",
    "subStepOrder",
    "translucentSurfaces",
    "variant",
    "vibrancy",
  ].sort();

/* ── What the preview mounts ───────────────────────────────────────────────────── */

export interface WorkflowPreviewProps {
  preset: WorkflowId;
  /** Resolved: the workflow's own value unless the reader overrode it. */
  live: boolean;
  /** Whether the title chip holds the `CustomIcon`, and the hue that icon is told to wear. */
  icon: boolean;
  accent: string;
  activeStepId?: string;
  plain: Record<string, unknown>;
  handlers: { step: boolean; subStep: boolean; action: boolean };
  customStatuses?: WorkflowCustomStatusMap;
  labels?: Partial<WorkflowTrackerLabels>;
  /** What the reports should say, so a test can assert a claim rather than re-derive it. */
  facts: ReturnType<typeof factsOf>;
}

/** The one place the preview's props are assembled, so the Code view can be read against it. */
export const previewPropsOf = (state: PlaygroundState): WorkflowPreviewProps => {
  const preset = presetOf(state);
  const copy = String(state.copyLanguage ?? "en") as CopyId;
  const cap = Number(state.subStepCap ?? 0);
  const plain = plainProps(state);
  if (cap === 0) delete plain.maxVisibleSubSteps;
  const translucent = String(state.translucent ?? "");
  return {
    preset,
    live: liveOf(state),
    icon: showsIcon(state),
    accent: String(state.accentColor ?? "blue"),
    activeStepId: valueOf<string>("activeStep", state)
      ? resolveActiveStepId(state)
      : undefined,
    plain: {
      ...plain,
      ...(translucent === "true" || translucent === "false"
        ? { translucentSurfaces: translucent === "true" }
        : {}),
    },
    handlers: {
      step: state.selectable !== false,
      subStep: state.subStepSelectable === true,
      action: state.quickActions !== false,
    },
    customStatuses: usesCustomStatus(state) ? customStatusesOf(true) : undefined,
    labels: isCopyOverridden(state) ? COPY_PRESETS[copy].labels : undefined,
    facts: factsOf(preset),
  };
};

/** `activeStepId` for the current preset, or nothing at all for the automatic reading. */
export const resolveActiveStepId = (state: PlaygroundState): string | undefined => {
  const ids = rawWorkflowOf(presetOf(state)).steps.map((step) => step.id);
  const choice = String(state.activeStep ?? "auto");
  if (ids.length === 0 || choice === "auto") return undefined;
  if (choice === "first") return ids[0];
  if (choice === "last") return ids[ids.length - 1];
  return ids[Math.floor((ids.length - 1) / 2)];
};

/* ── The snippet ───────────────────────────────────────────────────────────────── */

const printStep = (step: RawStep, index: number, total: number): string[] => {
  const lines: string[] = [];
  const simple: [string, unknown][] = [
    ["id", step.id],
    ["label", step.label],
    ["status", step.status],
    ["badge", step.badge],
    ["meta", step.meta],
    ["elapsed", step.elapsed],
    ["description", step.description],
    ["owner", step.owner],
    ["startedAt", step.startedAt],
    ["sla", step.sla],
    ["disabled", step.disabled],
  ];
  const head = simple
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  const subSteps = step.subSteps ?? [];
  const actions = step.actions ?? [];
  const single =
    head.join(", ") +
    (actions.length > 0
      ? `, actions: [${actions
          .map((action) =>
            action.tone === undefined
              ? `{ id: ${JSON.stringify(action.id)}, label: ${JSON.stringify(action.label)} }`
              : `{ id: ${JSON.stringify(action.id)}, label: ${JSON.stringify(action.label)}, tone: ${JSON.stringify(action.tone)} }`,
          )
          .join(", ")}]`
      : "");
  const fits = `  { ${single} }`.length <= 88 && subSteps.length === 0 && !step.details;
  if (fits) {
    lines.push(`{ ${single} },`);
    return lines;
  }
  lines.push("{");
  for (const [key, value] of simple) {
    if (value === undefined) continue;
    lines.push(`${key}: ${JSON.stringify(value)},`);
  }
  if (subSteps.length > 0) {
    lines.push("subSteps: [");
    subSteps.forEach((subStep, position) => {
      const parts = [`id: ${JSON.stringify(subStep.id)}`, `label: ${JSON.stringify(subStep.label)}`, `status: ${JSON.stringify(subStep.status)}`];
      if (subStep.badge !== undefined) parts.push(`badge: ${JSON.stringify(subStep.badge)}`);
      if (subStep.note !== undefined) parts.push(`note: ${JSON.stringify(subStep.note)}`);
      if (subStep.duration !== undefined) parts.push(`duration: ${JSON.stringify(subStep.duration)}`);
      lines.push(`{ ${parts.join(", ")} }${position === subSteps.length - 1 ? "" : ","}`);
    });
    lines.push("],");
  }
  if (step.details !== undefined) {
    lines.push(
      `details: <p className={DETAILS_CLASS}>${step.details}</p>,`,
    );
  }
  if (actions.length > 0) {
    lines.push("actions: [");
    for (const action of actions) {
      lines.push(
        action.tone === undefined
          ? `{ id: ${JSON.stringify(action.id)}, label: ${JSON.stringify(action.label)} },`
          : `{ id: ${JSON.stringify(action.id)}, label: ${JSON.stringify(action.label)}, tone: ${JSON.stringify(action.tone)} },`,
      );
    }
    lines.push("],");
  }
  lines.push(`}${index === total - 1 ? "" : ","}`);
  return lines;
};

/** The `data` literal, printed from the same stored rows the preview mounts. */
export const workflowLiteralOf = (state: PlaygroundState): string => {
  const preset = presetOf(state);
  const raw = rawWorkflowOf(preset);
  const activeStepId = resolveActiveStepId(state);
  const lines: string[] = ["{"];
  lines.push(`  eyebrow: ${JSON.stringify(raw.eyebrow)},`);
  lines.push(`  title: ${JSON.stringify(raw.title)},`);
  if (showsIcon(state)) lines.push(`  icon: ${titleIconLiteral(String(state.accentColor ?? "blue"))},`);
  if (liveDiffers(state)) lines.push(`  live: ${liveOf(state)},`);
  if (activeStepId !== undefined) lines.push(`  activeStepId: ${JSON.stringify(activeStepId)},`);
  if (raw.steps.length === 0) {
    lines.push("  steps: [],");
  } else {
    lines.push("  steps: [");
    raw.steps.forEach((step, index) => {
      for (const line of printStep(step, index, raw.steps.length)) {
        lines.push(`    ${line}`);
      }
    });
    lines.push("  ],");
  }
  lines.push("}");
  return lines.join("\n");
};

export const workflowCode = ({ state, h }: PlaygroundCodeContext): string => {
  const props = previewPropsOf(state);
  const preset = props.preset;
  const facts = factsOf(preset);
  const attributes: string[] = ["data={WORKFLOW}"];
  for (const attribute of h.props({ fields: PLAIN })) attributes.push(attribute);
  if (props.handlers.step) attributes.push("onStepSelect={selectStep}");
  if (props.handlers.subStep) attributes.push("onSubStepSelect={selectSubStep}");
  if (props.handlers.action && facts.withActions > 0)
    attributes.push("onStepAction={runAction}");
  if (props.customStatuses) attributes.push("customStatuses={SHIPPING}");
  if (props.labels) attributes.push("labels={COPY}");
  const translucent = String(state.translucent ?? "");
  if (translucent === "true" || translucent === "false") {
    attributes.push(`translucentSurfaces={${translucent}}`);
  }

  const names: string[] = ["WorkflowTracker"];
  if (props.icon) names.push("CustomIcon");
  const typeImports: string[] = ["WorkflowData"];
  if (props.customStatuses) typeImports.push("WorkflowCustomStatusMap");
  if (props.labels) typeImports.push("WorkflowTrackerLabels");

  const lines: string[] = [
    `import { ${names.join(", ")} } from "@cjlapao/ui-kit";`,
    `import type { ${typeImports.sort().join(", ")} } from "@cjlapao/ui-kit";`,
    "",
  ];

  if (facts.withDetails > 0) {
    lines.push(
      "// Where a details node has to bring its own layout, the card only frames it.",
      `const DETAILS_CLASS = ${JSON.stringify("px-5 py-4 text-sm leading-6 text-neutral-600 dark:text-neutral-300")};`,
      "",
    );
  }
  lines.push(
    `// ${WORKFLOW_LABELS[preset]}`,
    `const WORKFLOW: WorkflowData = ${h.indent(workflowLiteralOf(state), 0)};`,
    "",
  );

  if (props.customStatuses) {
    lines.push(
      "// A status the kit has never heard of. Until this exists, its steps read as not started.",
      "const SHIPPING: WorkflowCustomStatusMap = {",
      "  shipping: {",
      '    label: "Shipping",',
      '    icon: "Rocket",',
      '    color: "teal",',
      "  },",
      "};",
      "",
    );
  }

  if (props.labels) {
    const copy = String(state.copyLanguage ?? "en") as CopyId;
    lines.push(
      `// ${COPY_PRESETS[copy].label}. Anything left out keeps the kit's English.`,
      `const COPY: WorkflowTrackerLabels = ${h.indent(
        literalOf(COPY_PRESETS[copy].labels ?? {}),
        0,
      )};`,
      "",
    );
  }

  if (props.handlers.step || props.handlers.subStep || (props.handlers.action && facts.withActions > 0)) {
    lines.push("// Yours. The tracker stays read-only without them, and draws none of these affordances.");
    if (props.handlers.step) {
      lines.push(
        "const selectStep = (stepId: string) => {",
        "  // the parent owns the selection: store it, hand it back as data.activeStepId",
        "};",
      );
    }
    if (props.handlers.subStep) {
      lines.push(
        "const selectSubStep = (stepId: string, subStepId: string) => {",
        "  // open whatever this sub-step's evidence lives behind",
        "};",
      );
    }
    if (props.handlers.action && facts.withActions > 0) {
      lines.push(
        "const runAction = (stepId: string, actionId: string) => {",
        "  // call the API that approves, nudges or retries, then refetch the workflow",
        "};",
      );
    }
    lines.push("");
  }

  const body: string[] = [
    "return (",
    h.indent(h.element("WorkflowTracker", attributes, 0), 2),
    ");",
  ];

  lines.push(
    "export default function WorkflowTrackerDemo() {",
    h.indent(body.join("\n"), 2),
    "}",
    "",
  );

  return lines.join("\n");
};

/** A plain JSON-ish object printer for the label dictionaries, which are plain data. */
const literalOf = (value: unknown, level = 0): string => {
  const pad = "  ".repeat(level);
  const inner = "  ".repeat(level + 1);
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value !== "object" || value === null) return String(value);
  const entries = Object.entries(value as Record<string, unknown>).filter(
    ([, item]) => item !== undefined,
  );
  if (entries.length === 0) return "{}";
  const body = entries
    .map(
      ([key, item]) =>
        `${inner}${/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key)}: ${literalOf(item, level + 1)}`,
    )
    .join(",\n");
  return `{\n${body},\n${pad}}`;
};

export const workflowConfig: PlaygroundConfig = {
  groups: [
    { id: "workflow", title: "The workflow", defaultOpen: true },
    { id: "interaction", title: "Who can click what", defaultOpen: true },
    { id: "substeps", title: "The sub-steps" },
    { id: "statuses", title: "Statuses beyond the eight" },
    { id: "palette", title: "The hues everything is drawn from" },
    { id: "cards", title: "The cards they sit on" },
    { id: "layout", title: "The two columns" },
    { id: "rows", title: "How a row spends its room" },
    { id: "states", title: "Loading and empty" },
    { id: "copy", title: "Whose words" },
  ],
  fields: WORKFLOW_FIELDS,
};
