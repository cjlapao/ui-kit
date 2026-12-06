import type { PlaygroundOption, PlaygroundState } from "../../shared/playground/schema";
import { TAB_IDS, TAB_LABELS } from "./tabsFixture";

/**
 * Everything the stage says, kept out of the component so the preview test can
 * read the same strings the reader sees instead of re-deriving them.
 *
 * These are **reader-facing** sentences: no `(:123)` in any of them. A line
 * reference belongs in the API table, the hint and the accessibility topics,
 * where the reader is already being pointed at source.
 */

/** Hook the preview test selects the stage by; styles come from the classes. */
export const STAGE_CLASS = "kit-docs-tabs-stage";

/** `[data-report="…"]` readouts the stage prints under the bar. */
export const READOUT_SELECTED = "selected";
export const READOUT_EVENT = "event";
export const READOUT_ACTIONS = "actions";

/** Read a field as text whether or not the state has it yet. */
export const str = (state: PlaygroundState, id: string, fallback = ""): string => {
  const value = state[id];
  return value === undefined || value === null ? fallback : String(value);
};

export const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

/** The only two variants that read the glass sub-props (`Tabs.tsx:509-525`). */
export const showsGlass = (state: PlaygroundState): boolean =>
  str(state, "variant", "underline") === "glass" ||
  str(state, "variant", "underline") === "liquid-glass";

/** Dividers are painted for two variants out of seven (`Tabs.tsx:527-528`). */
export const showsDividers = (state: PlaygroundState): boolean =>
  flag(state, "showDividers") &&
  ["underline", "minimal"].includes(str(state, "variant", "underline"));

/** The baseline under the underline variant, and only there (`Tabs.tsx:338`). */
export const showsUnderlineContainer = (state: PlaygroundState): boolean =>
  str(state, "variant", "underline") === "underline" &&
  str(state, "containerClassName").length === 0;

/** A defined `value` is what makes the bar controlled (`Tabs.tsx:395`). */
export const isControlled = (state: PlaygroundState): boolean =>
  str(state, "mode", "uncontrolled") === "controlled";

/** `value` is offered only in controlled mode, `defaultValue` only outside it. */
export const showsValue = isControlled;
export const showsDefaultValue = (state: PlaygroundState): boolean => !isControlled(state);

/** The `onChange` line only earns its place in the controlled snippet. */
export const showsOnChange = (state: PlaygroundState): boolean =>
  isControlled(state) && flag(state, "onChange");

/** The tab the bar opens on: `value`, then `defaultValue`, then the first item. */
export const initialTabId = (state: PlaygroundState): string => {
  if (isControlled(state)) return str(state, "value", TAB_IDS[0]);
  const seeded = str(state, "defaultValue");
  return seeded.length > 0 ? seeded : TAB_IDS[0];
};

/** Where the bar's index came from, in the reader's words. */
export const ownershipNote = (state: PlaygroundState): string => {
  const label = TAB_LABELS[initialTabId(state)] ?? initialTabId(state);
  if (isControlled(state)) {
    return `Controlled: value decides, so the bar moves only when the code above it does.`;
  }
  if (str(state, "defaultValue").length > 0) {
    return `Uncontrolled: the bar seeds its own index at “${label}”.`;
  }
  return `Uncontrolled: with no value passed, the first tab — “${label}” — holds the index.`;
};

/** What the actions lane is, if anything — actions belong to the selected tab only. */
export const actionsNote = (state: PlaygroundState): string => {
  const mode = str(state, "actions", "icon");
  if (initialTabId(state) !== TAB_IDS[0]) {
    return `Actions live on the first tab, so the selected tab shows none.`;
  }
  if (mode === "none") return `No contextual actions — the bar spends its whole width on tabs.`;
  if (str(state, "overflow", "scroll") === "menu" && str(state, "orientation", "horizontal") === "horizontal") {
    return `The selected tab's contextual actions appear below the responsive strip.`;
  }
  if (mode === "node") {
    return `One contextual action, handed over as a node: the kit renders it verbatim and ignores icon and onClick.`;
  }
  return flag(state, "actionPressed")
    ? `Two icon actions sit beside the selected tab; the pressed one reports aria-pressed.`
    : `Two icon actions sit beside the selected tab, each named by its label.`;
};

/** One line under the bar saying what the settings on screen amount to. */
export const stageCaption = (state: PlaygroundState): string => {
  const variant = str(state, "variant", "underline");
  const parts = [
    `${variant} variant at ${str(state, "size", "md")}, reading ${str(
      state,
      "orientation",
      "horizontal",
    )}.`,
    ownershipNote(state),
  ];
  if (showsGlass(state)) {
    parts.push(
      `The selected tab is marked by a ${str(
        state,
        "color",
        "blue",
      )} ring${str(state, "specularMode", "none") === "none" ? "" : " and a specular layer"}.`,
    );
  } else if (showsDividers(state)) {
    parts.push(`Hairline dividers sit between the tabs.`);
  }
  parts.push(actionsNote(state));
  if (str(state, "disabledAt", "none") !== "none") {
    parts.push(
      `“${TAB_LABELS[str(state, "disabledAt")] ?? ""}” is disabled: inert to clicks, stepped over by the arrows.`,
    );
  }
  return parts.join(" ");
};

/* ---------------------------------------------------------------------------
 * Option lists the config and the preview test share, so a test that names an
 * option is naming what the control actually offers.
 * ------------------------------------------------------------------------ */

const TITLE = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

export const MODE_OPTIONS: PlaygroundOption[] = [
  { label: "Uncontrolled", value: "uncontrolled" },
  { label: "Controlled", value: "controlled" },
];

/** One option per fixture tab — the ids the component reads. */
export const tabOptions = (): PlaygroundOption[] =>
  TAB_IDS.map((id) => ({ label: TAB_LABELS[id] ?? TITLE(id), value: id }));

/** The same list, plus the choice to name no tab at all. */
export const tabOptionsOrNone = (): PlaygroundOption[] => [
  { label: "First tab", value: "" },
  ...tabOptions(),
];

export const DISABLED_OPTIONS: PlaygroundOption[] = [
  { label: "None", value: "none" },
  ...TAB_IDS.map((id) => ({ label: TAB_LABELS[id] ?? TITLE(id), value: id })),
];

export const ACTION_OPTIONS: PlaygroundOption[] = [
  { label: "None", value: "none" },
  { label: "Icons", value: "icon" },
  { label: "Custom node", value: "node" },
];

/** `actionsColor` takes "auto" or any of the 21 tones (`Tabs.tsx:104`). */
export const ACTIONS_COLOR_OPTIONS: PlaygroundOption[] = [
  { label: "auto — follows the bar's tone", value: "auto" },
  ...["blue", "emerald", "amber", "rose", "violet", "slate"].map((tone) => ({
    label: TITLE(tone),
    value: tone,
  })),
];
