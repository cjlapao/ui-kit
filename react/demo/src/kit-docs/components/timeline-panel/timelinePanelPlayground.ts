import type {
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { PlaygroundCodeContext } from "../../shared/playground/schema";
import {
  countsOf,
  datasetNameOf,
  drawsNothing,
  hasCurrentRow,
  hasDepth,
  itemsLiteral,
  itemsNote,
  specsOf,
  shapeOf,
} from "./timelinePanelFixture";

/* ──────────────────────────────────────────────────────────────────────────────────
 * One config for the whole Timeline Panel page. The controls, the preview and the
 * Code view all read these fields: a control cannot exist that the snippet does not
 * know about, and the snippet cannot print a prop the preview never received.
 *
 * Every `default` is the value the component ships with, read from the destructuring
 * at the top of react/src/components/TimelinePanel/TimelinePanel.tsx — `variant`
 * "simple", `tone` "none", `padding` "sm", `corner` "none", `actionSize` "sm",
 * `loaderType` "spinner", `skeletonRows` 4, `animate` true, `showTrunkDots` false,
 * `raisedSurface` false — or, for the three glass knobs, the default the Panel itself
 * applies. The props the component genuinely leaves unset — `title`, `emptyState`,
 * `lineColor`, `className` — open at the value that means "not passed", so an
 * untouched control prints no attribute. `title` is the one exception, and the reason
 * is in its row of the API table.
 * ────────────────────────────────────────────────────────────────────────────── */

const option = (value: string, label?: string) => ({ value, label: label ?? value });

const VARIANTS = [
  "simple",
  "elevated",
  "outlined",
  "subtle",
  "tonal",
  "none",
  "default",
  "glass",
  "liquid-glass",
];

/** The variants whose own fill is see-through, which is where the glass knobs land. */
const GLASS_VARIANTS = ["glass", "liquid-glass", "default"];

const TONES = ["none", "blue", "emerald", "amber", "rose", "violet", "teal", "slate"];

const CORNERS = [
  "none",
  "rounded",
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
  "auto",
];

const PADDINGS = ["none", "xs", "sm", "md", "lg", "xl"];
const SIZES = ["xs", "sm", "md", "lg", "xl"];

const rowsAreDrawn = (state: PlaygroundState): boolean =>
  countsOf(datasetNameOf(state), shapeOf(state)).rows > 0;

const buttonsAreDrawn = (state: PlaygroundState): boolean =>
  state.actions === true &&
  countsOf(datasetNameOf(state), shapeOf(state)).buttons > 0;

const isGlass = (state: PlaygroundState): boolean =>
  GLASS_VARIANTS.includes(String(state.variant ?? "simple"));

const isLoading = (state: PlaygroundState): boolean => state.loading === true;

const isSkeleton = (state: PlaygroundState): boolean =>
  isLoading(state) && String(state.loaderType ?? "spinner") === "skeleton";

export const TIMELINE_FIELDS: PlaygroundField[] = [
  /* --- the rows the page hands over ------------------------------------------- */
  {
    kind: "choice",
    id: "dataset",
    label: "The rows the page hands over",
    group: "rows",
    prop: null,
    default: "snapshots",
    options: [
      option("snapshots", "Snapshots — a root, two depths, a live row"),
      option("deploys", "Deploys — no root, one current row"),
      option("releases", "Five rows, all in one column"),
      option("nested", "Five levels deep, which is two too many"),
      option("single", "A panel of one row"),
      option("none", "Nothing loaded yet"),
    ],
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "icons",
    label: "Every row carries an icon",
    group: "rows",
    prop: null,
    default: true,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "chips",
    label: "Icons sit in a round tinted chip",
    group: "rows",
    prop: null,
    default: true,
    when: (state) => state.icons === true,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "subtitles",
    label: "Every row has a second line",
    group: "rows",
    prop: null,
    default: true,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "nesting",
    label: "Rows are indented by depth",
    group: "rows",
    prop: null,
    default: true,
    when: hasDepth,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "rootAnchor",
    label: "One row is the root anchor",
    group: "rows",
    prop: null,
    default: true,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "currentAnchor",
    label: "One row is the current anchor",
    group: "rows",
    prop: null,
    default: true,
    when: hasCurrentRow,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "actions",
    label: "Rows carry their own buttons",
    group: "rows",
    prop: null,
    default: true,
    emit: () => null,
  },
  {
    kind: "choice",
    id: "actionSize",
    label: "Size of those buttons",
    group: "rows",
    prop: "actionSize",
    default: "sm",
    when: buttonsAreDrawn,
    options: SIZES.map((value) => option(value)),
  },
  {
    kind: "toggle",
    id: "overflow",
    label: "Rows carry a ⋮ menu",
    group: "rows",
    prop: null,
    default: false,
    emit: () => null,
  },

  /* --- the rail --------------------------------------------------------------- */
  {
    kind: "toggle",
    id: "trunkDots",
    label: "Dots on the trunk at every plain row",
    group: "rail",
    prop: "showTrunkDots",
    default: false,
    when: rowsAreDrawn,
  },
  {
    kind: "text",
    id: "lineColor",
    label: "One stroke for the whole rail",
    group: "rail",
    prop: "lineColor",
    default: "",
    when: rowsAreDrawn,
    placeholder: "#8b5cf6",
  },
  {
    kind: "toggle",
    id: "animate",
    label: "The rail draws in and the rows arrive staggered",
    group: "rail",
    prop: "animate",
    default: true,
  },

  /* --- the card it sits in ---------------------------------------------------- */
  {
    kind: "choice",
    id: "variant",
    label: "The surface",
    group: "card",
    prop: "variant",
    default: "simple",
    options: VARIANTS.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "tone",
    label: "One hue for rail, chips and heading",
    group: "card",
    prop: "tone",
    default: "none",
    options: TONES.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner",
    group: "card",
    prop: "corner",
    default: "none",
    options: CORNERS.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "padding",
    label: "Padding",
    group: "card",
    prop: "padding",
    default: "sm",
    options: PADDINGS.map((value) => option(value)),
  },
  {
    kind: "toggle",
    id: "fullWidth",
    label: "Fill the width it is given",
    group: "card",
    prop: "fullWidth",
    default: false,
  },
  {
    kind: "toggle",
    id: "hoverShadow",
    label: "Lift the card on hover",
    group: "card",
    prop: "hoverShadow",
    default: false,
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Force the first nested-panel step",
    group: "card",
    prop: "raisedSurface",
    default: false,
  },
  {
    kind: "text",
    id: "className",
    label: "Classes on the card",
    group: "card",
    prop: "className",
    default: "",
    placeholder: "max-w-md",
  },

  /* --- the variants you can see through --------------------------------------- */
  {
    kind: "choice",
    id: "specularMode",
    label: "Rim light",
    group: "glass",
    prop: "specularMode",
    default: "classic",
    docDefault: "classic",
    when: isGlass,
    options: [option("none"), option("classic"), option("halo")],
  },
  {
    kind: "choice",
    id: "vibrancy",
    label: "Backdrop",
    group: "glass",
    prop: "vibrancy",
    default: "medium",
    when: isGlass,
    options: [option("low"), option("medium"), option("high")],
  },
  {
    kind: "choice",
    id: "glassOpacity",
    label: "How much shows through",
    group: "glass",
    prop: "glassOpacity",
    default: "frosted",
    when: isGlass,
    options: [option("frosted"), option("light"), option("clear")],
  },

  /* --- while it loads --------------------------------------------------------- */
  {
    kind: "toggle",
    id: "loading",
    label: "Something is loading",
    group: "load",
    prop: "loading",
    default: false,
  },
  {
    kind: "choice",
    id: "loaderType",
    label: "How loading is shown",
    group: "load",
    prop: "loaderType",
    default: "spinner",
    when: isLoading,
    options: [
      option("spinner", "A spinner"),
      option("progress", "A progress bar"),
      option("skeleton", "Placeholders shaped like this timeline"),
    ],
  },
  {
    kind: "number",
    id: "skeletonRows",
    label: "Placeholder rows",
    group: "load",
    prop: "skeletonRows",
    default: 4,
    min: 1,
    max: 8,
    when: (state) => isSkeleton(state) && drawsNothing(state),
  },
  {
    kind: "toggle",
    id: "headerButton",
    label: "The header has its own button",
    group: "load",
    prop: null,
    default: true,
    emit: (value) =>
      value === true
        ? 'headerAction={{ label: "New snapshot", variant: "solid", color: "blue", size: "sm" }}'
        : null,
  },

  /* --- the words the page owes ------------------------------------------------ */
  {
    kind: "text",
    id: "title",
    label: "Heading",
    group: "words",
    prop: "title",
    docDefault: "",
    default: "Snapshots",
    placeholder: "Snapshots",
  },
  {
    kind: "text",
    id: "emptyWords",
    label: "Words for an empty panel",
    group: "words",
    prop: "emptyState",
    default: "",
    when: drawsNothing,
    placeholder: "No snapshots yet — create one.",
  },
];

export const timelinePanelConfig: PlaygroundConfig = {
  groups: [
    { id: "rows", title: "The rows", defaultOpen: true },
    { id: "rail", title: "The rail", defaultOpen: true },
    { id: "card", title: "The card it sits in", defaultOpen: true },
    { id: "glass", title: "See-through", defaultOpen: true },
    { id: "load", title: "While it loads", defaultOpen: true },
    { id: "words", title: "The words the page owes", defaultOpen: true },
  ],
  fields: TIMELINE_FIELDS,
};

const byId = (id: string): PlaygroundField => {
  const field = TIMELINE_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`timeline panel playground: no field "${id}"`);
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
  TIMELINE_FIELDS.filter((field) => field.group === group).map((field) => field.id);

/** The fields the engine prints verbatim; the rows and the header button write their own. */
const PLAIN = [
  byId("actionSize"),
  byId("trunkDots"),
  byId("lineColor"),
  byId("animate"),
  byId("variant"),
  byId("tone"),
  byId("corner"),
  byId("padding"),
  byId("fullWidth"),
  byId("hoverShadow"),
  byId("raisedSurface"),
  byId("className"),
  byId("specularMode"),
  byId("vibrancy"),
  byId("glassOpacity"),
  byId("loading"),
  byId("loaderType"),
  byId("skeletonRows"),
  byId("title"),
  byId("emptyWords"),
];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the
 * rendered panel and the printed snippet cannot disagree about what is set.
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
    "items",
    "title",
    "headerAction",
    "variant",
    "tone",
    "padding",
    "corner",
    "lineColor",
    "showTrunkDots",
    "actionSize",
    "fullWidth",
    "hoverShadow",
    "specularMode",
    "vibrancy",
    "glassOpacity",
    "raisedSurface",
    "loading",
    "loaderType",
    "skeletonRows",
    "emptyState",
    "animate",
    "className",
  ].sort();

/* ──────────────────────────────────────────────────────────────────────────────────
 * The snippet. One `<TimelinePanel>`, the rows it was handed, and only what the
 * reader actually turned on.
 * ────────────────────────────────────────────────────────────────────────────── */

export const timelinePanelCode = ({ state, h }: PlaygroundCodeContext): string => {
  const dataset = datasetNameOf(state);
  const shape = shapeOf(state);
  const rows = specsOf(dataset, shape);

  const attributes: string[] = [
    "items={ITEMS}",
    ...h.props({ fields: PLAIN }),
    ...h.props({ fields: [byId("headerButton")] }),
  ];

  const body: string[] = [
    "return (",
    h.indent(h.element("TimelinePanel", attributes, 0), 2),
    ");",
  ];

  const usesIcons = rows.some((row) => row.icon !== undefined);
  const lines: string[] = [
    usesIcons
      ? 'import { CustomIcon, TimelinePanel } from "@cjlapao/ui-kit";'
      : 'import { TimelinePanel } from "@cjlapao/ui-kit";',
    'import type { TimelinePanelItem } from "@cjlapao/ui-kit";',
    "",
    `// ${itemsNote(dataset, shape)}`,
    `const ITEMS: TimelinePanelItem[] = ${itemsLiteral(dataset, shape)};`,
    "",
  ];

  lines.push("export default function TimelinePanelDemo() {", h.indent(body.join("\n"), 2), "}", "");

  return lines.join("\n");
};
