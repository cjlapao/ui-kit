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
  nodesLiteral,
  nodesNote,
  seedExpandedIds,
  seedSelectedIds,
} from "./orgChartFixture";

/* ──────────────────────────────────────────────────────────────────────────────────
 * One config for the whole Organization Chart page. The controls, the preview and the
 * Code view all read these fields, so a control cannot exist that the snippet does not
 * know about, and the printed snippet cannot claim a prop the preview never received.
 *
 * Every `default` is the value the component itself ships with, read from the
 * destructuring at the top of react/src/components/OrganizationChart.tsx:
 * `collapsible` true, `selectionMode` "none", `tone` "blue", the open list meaning every
 * branch and the selection empty. The props it leaves genuinely unset — `ariaLabel`,
 * `emptyMessage` — open at the value that means "not passed", so an untouched control
 * prints no attribute; `ariaLabel` opens at a name because a chart without one is a
 * chart a screen reader cannot name.
 * ────────────────────────────────────────────────────────────────────────────── */

const option = (value: string, label?: string) => ({ value, label: label ?? value });

const HUES = ["blue", "emerald", "amber", "rose", "violet", "teal", "slate", "cyan"];

const hasBranches = (state: PlaygroundState): boolean =>
  countsOf(datasetNameOf(state)).branches > 0;
const canChoose = (state: PlaygroundState): boolean =>
  String(state.selectionMode ?? "none") !== "none";

export const ORG_FIELDS: PlaygroundField[] = [
  /* --- what the page hands over ----------------------------------------------- */
  {
    kind: "choice",
    id: "dataset",
    label: "The org the page hands over",
    group: "shape",
    prop: null,
    default: "full",
    options: [
      option("full", "A company — 1 root, 13 cards open"),
      option("deep", "One chain, 6 levels deep"),
      option("wide", "Nine reports in one row"),
      option("single", "A chart of one card"),
      option("none", "No org at all"),
    ],
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "showIcons",
    label: "Every card carries an icon",
    group: "shape",
    prop: null,
    default: true,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "showDescriptions",
    label: "Every card has a second line",
    group: "shape",
    prop: null,
    default: true,
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "disabledBranch",
    label: "One branch cannot be reached",
    group: "shape",
    prop: null,
    default: false,
    when: hasBranches,
    emit: () => null,
  },

  /* --- where it starts open and what starts chosen ---------------------------- */
  {
    kind: "choice",
    id: "startExpanded",
    label: "Branches open from the start",
    group: "opening",
    prop: null,
    default: "all",
    options: [
      option("all", "Every branch, as the kit ships it"),
      option("roots", "Only the top branches"),
      option("none", "Everything shut"),
    ],
    emit: (value, state) => {
      const ids = seedExpandedIds(datasetNameOf(state), String(value));
      if (String(value) === "all") return null;
      return `defaultExpandedIds={[${ids.map((id) => `"${id}"`).join(", ")}]}`;
    },
  },
  {
    kind: "choice",
    id: "startSelected",
    label: "Cards chosen from the start",
    group: "opening",
    prop: null,
    default: "none",
    when: canChoose,
    options: [
      option("none", "Nothing yet"),
      option("one", "One report"),
      option("branch", "Every report under one branch"),
    ],
    emit: (value, state) => {
      const ids = seedSelectedIds(datasetNameOf(state), String(value));
      if (!ids.length) return null;
      return `defaultSelectedIds={[${ids.map((id) => `"${id}"`).join(", ")}]}`;
    },
  },

  /* --- the cards themselves --------------------------------------------------- */
  {
    kind: "toggle",
    id: "collapsible",
    label: "Branches can be shut by hand",
    group: "cards",
    prop: "collapsible",
    default: true,
  },
  {
    kind: "choice",
    id: "selectionMode",
    label: "Choosing cards",
    group: "cards",
    prop: "selectionMode",
    default: "none",
    options: [
      option("none", "Nothing is selectable"),
      option("single", "One at a time"),
      option("multiple", "Any number"),
      option("checkbox", "Checkboxes"),
    ],
  },
  {
    kind: "choice",
    id: "tone",
    label: "Tint of a chosen card",
    group: "cards",
    prop: "tone",
    default: "blue",
    when: canChoose,
    options: HUES.map((value) => option(value)),
  },
  {
    kind: "toggle",
    id: "customContent",
    label: "The page draws the card content",
    group: "cards",
    prop: null,
    default: false,
    emit: (value) => (value === true ? "renderNode={cardContent}" : null),
  },
  {
    kind: "text",
    id: "className",
    label: "Classes on the scrolling box",
    group: "cards",
    prop: "className",
    default: "",
    placeholder: "max-h-96",
  },

  /* --- the words the page owes ------------------------------------------------ */
  {
    kind: "text",
    id: "ariaLabel",
    label: "Name for the whole chart",
    group: "words",
    prop: "ariaLabel",
    docDefault: "",
    default: "Company",
    placeholder: "Company",
  },
  {
    kind: "text",
    id: "emptyMessage",
    label: "Words for an empty chart",
    group: "words",
    prop: "emptyMessage",
    default: "",
    when: drawsNothing,
    placeholder: "No org chart yet",
  },
];

export const orgChartConfig: PlaygroundConfig = {
  groups: [
    { id: "shape", title: "What is handed over", defaultOpen: true },
    { id: "opening", title: "How it starts", defaultOpen: true },
    { id: "cards", title: "The cards", defaultOpen: true },
    { id: "words", title: "The words the page owes", defaultOpen: true },
  ],
  fields: ORG_FIELDS,
};

const byId = (id: string): PlaygroundField => {
  const field = ORG_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`org chart playground: no field "${id}"`);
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
  ORG_FIELDS.filter((field) => field.group === group).map((field) => field.id);

/** The fields the engine prints verbatim; the seeds and the custom card are written by `emit`. */
const PLAIN = [
  byId("collapsible"),
  byId("selectionMode"),
  byId("tone"),
  byId("className"),
  byId("ariaLabel"),
  byId("emptyMessage"),
];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the
 * rendered chart and the printed snippet cannot disagree about what is set.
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

/** Every attribute name the Code view may print. Each is a row of the API table. */
export const printedAttributes = (): string[] =>
  [
    "nodes",
    "collapsible",
    "selectionMode",
    "tone",
    "className",
    "ariaLabel",
    "emptyMessage",
    "defaultExpandedIds",
    "defaultSelectedIds",
    "renderNode",
  ].sort();

/* ──────────────────────────────────────────────────────────────────────────────────
 * The custom card content, printed as source so the Code view shows what the preview is
 * actually drawing. `OrgChartPlayground.tsx` renders the same markup; the snippet test
 * holds the two to the same class strings, so they cannot drift apart.
 * ────────────────────────────────────────────────────────────────────────────── */

export const CARD_CONTENT_SOURCE = [
  "function cardContent({ node, level, selected }: OrgChartRenderContext) {",
  "  return (",
  "    <>",
  '      <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">',
  "        L{level}",
  "      </span>",
  '      <span className="max-w-44 truncate text-sm font-medium text-neutral-800 dark:text-neutral-100">',
  "        {node.label}",
  "      </span>",
  "      {node.description ? (",
  '        <span className="max-w-44 truncate text-xs text-neutral-500 dark:text-neutral-400">',
  "          {node.description}",
  "        </span>",
  "      ) : null}",
  "      {selected ? (",
  '        <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">',
  "          chosen",
  "        </span>",
  "      ) : null}",
  "    </>",
  "  );",
  "}",
].join("\n");

/* ──────────────────────────────────────────────────────────────────────────────────
 * The snippet. One `<OrganizationChart>`, the org it was handed, and only what the
 * reader actually turned on.
 * ────────────────────────────────────────────────────────────────────────────── */

export const orgChartCode = ({ state, h }: PlaygroundCodeContext): string => {
  const dataset = datasetNameOf(state);
  const options = {
    icons: state.showIcons === true,
    descriptions: state.showDescriptions === true,
    disabledBranch: state.disabledBranch === true,
  };
  const custom = state.customContent === true;

  const attributes: string[] = [
    "nodes={NODES}",
    ...h.props({ fields: PLAIN }),
    ...h.props({ fields: [byId("startExpanded")] }),
    ...h.props({ fields: [byId("startSelected")] }),
    ...h.props({ fields: [byId("customContent")] }),
  ];

  const body: string[] = [
    "return (",
    h.indent(h.element("OrganizationChart", attributes, 0), 2),
    ");",
  ];

  const lines: string[] = [
    'import { OrganizationChart } from "@cjlapao/ui-kit";',
    custom
      ? 'import type { OrgChartNode, OrgChartRenderContext } from "@cjlapao/ui-kit";'
      : 'import type { OrgChartNode } from "@cjlapao/ui-kit";',
    "",
    `// ${nodesNote(dataset, options)}`,
    `const NODES: OrgChartNode[] = ${nodesLiteral(dataset, options)};`,
    "",
  ];

  if (custom) {
    lines.push(CARD_CONTENT_SOURCE, "");
  }

  lines.push("export default function OrgChartDemo() {", h.indent(body.join("\n"), 2), "}", "");

  return lines.join("\n");
};
