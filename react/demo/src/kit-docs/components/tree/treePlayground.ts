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
  itemsLiteral,
  itemsNote,
  seedExpandedIds,
  seedSelectedIds,
} from "./treeFixture";

/* ──────────────────────────────────────────────────────────────────────────────────
 * One config for the whole Tree page. The controls, the preview and the Code view all
 * read these fields, so a control cannot exist that the snippet does not know about, and
 * the printed snippet cannot claim a prop the preview never received.
 *
 * Every `default` is the value `Tree` itself ships with, read from the destructuring at
 * the top of react/src/components/Tree.tsx: `selectionMode` "none", `tone` "blue",
 * `size` "md", and the two seed lists empty. The props it leaves genuinely unset —
 * `filter`, `ariaLabel`, `emptyMessage` — open at the value that means "not passed", so
 * an untouched control prints no attribute at all; `ariaLabel` opens at a name because a
 * tree without one is a tree a screen reader cannot name.
 * ────────────────────────────────────────────────────────────────────────────── */

const option = (value: string, label?: string) => ({ value, label: label ?? value });

const HUES = ["blue", "emerald", "amber", "rose", "violet", "teal", "slate", "cyan"];

const hasBranches = (state: PlaygroundState): boolean => countsOf(datasetNameOf(state)).branches > 0;
const hasRows = (state: PlaygroundState): boolean => countsOf(datasetNameOf(state)).rows > 0;
const canChoose = (state: PlaygroundState): boolean =>
  String(state.selectionMode ?? "none") !== "none";

export const TREE_FIELDS: PlaygroundField[] = [
  /* --- what the page hands over --------------------------------------------- */
  {
    kind: "choice",
    id: "dataset",
    label: "The list the page hands over",
    group: "shape",
    prop: null,
    default: "full",
    options: [
      option("full", "A site export — 4 roots, 17 rows open"),
      option("deep", "One chain, 6 levels deep"),
      option("wide", "Nine files, no branches at all"),
      option("single", "One branch, shut"),
      option("none", "Nothing at all"),
    ],
    emit: () => null,
  },
  {
    kind: "toggle",
    id: "showIcons",
    label: "Every row carries an icon",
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

  /* --- where it opens and what starts chosen -------------------------------- */
  {
    kind: "choice",
    id: "startExpanded",
    label: "Branches open from the start",
    group: "opening",
    prop: null,
    default: "none",
    when: hasBranches,
    options: [option("none"), option("roots", "The top ones"), option("all", "Every branch")],
    emit: (value, state) => {
      const ids = seedExpandedIds(datasetNameOf(state), String(value));
      if (!ids.length) return null;
      return `defaultExpandedIds={[${ids.map((id) => `"${id}"`).join(", ")}]}`;
    },
  },
  {
    kind: "choice",
    id: "startSelected",
    label: "Files chosen from the start",
    group: "opening",
    prop: null,
    default: "none",
    when: (state) => canChoose(state) && hasRows(state),
    options: [
      option("none"),
      option("one", "One file"),
      option("branch", "Every file under one branch"),
    ],
    emit: (value, state) => {
      const ids = seedSelectedIds(datasetNameOf(state), String(value));
      if (!ids.length) return null;
      return `defaultSelectedIds={[${ids.map((id) => `"${id}"`).join(", ")}]}`;
    },
  },

  /* --- the rows themselves --------------------------------------------------- */
  {
    kind: "choice",
    id: "selectionMode",
    label: "Choosing rows",
    group: "rows",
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
    id: "size",
    label: "Row size",
    group: "rows",
    prop: "size",
    default: "md",
    options: [option("md", "Comfortable"), option("sm", "Tight")],
  },
  {
    kind: "choice",
    id: "variant",
    label: "How a chosen row wears its tint",
    group: "rows",
    prop: "variant",
    default: "soft",
    options: [option("soft", "Pale wash"), option("solid", "Solid fill")],
  },
  {
    kind: "choice",
    id: "tone",
    label: "Tint of a chosen row",
    group: "rows",
    prop: "tone",
    default: "blue",
    options: HUES.map((value) => option(value)),
  },
  {
    kind: "text",
    id: "className",
    label: "Classes on the box",
    group: "rows",
    prop: "className",
    default: "",
    placeholder: "max-w-sm rounded-lg border",
  },

  /* --- finding a row, and what an empty tree says --------------------------- */
  {
    kind: "text",
    id: "filter",
    label: "Filter",
    group: "words",
    prop: "filter",
    default: "",
    placeholder: "mdx",
  },
  {
    kind: "text",
    id: "ariaLabel",
    label: "Name for the whole tree",
    group: "words",
    prop: "ariaLabel",
    docDefault: "",
    default: "Site export",
    placeholder: "Site export",
  },
  {
    kind: "text",
    id: "emptyMessage",
    label: "Words for an empty tree",
    group: "words",
    prop: "emptyMessage",
    default: "",
    when: drawsNothing,
    placeholder: "Nothing here yet",
  },
];

export const treeConfig: PlaygroundConfig = {
  groups: [
    { id: "shape", title: "What is handed over", defaultOpen: true },
    { id: "opening", title: "How it opens", defaultOpen: true },
    { id: "rows", title: "The rows", defaultOpen: true },
    { id: "words", title: "Finding a row", defaultOpen: true },
  ],
  fields: TREE_FIELDS,
};

const byId = (id: string): PlaygroundField => {
  const field = TREE_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`tree playground: no field "${id}"`);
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
  TREE_FIELDS.filter((field) => field.group === group).map((field) => field.id);

/** The fields the engine prints verbatim; the seed lists are written by their `emit`. */
const PLAIN = [
  byId("selectionMode"),
  byId("size"),
  byId("variant"),
  byId("tone"),
  byId("className"),
  byId("filter"),
  byId("ariaLabel"),
  byId("emptyMessage"),
];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the
 * rendered tree and the printed snippet cannot disagree about what is set.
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
    "items",
    "selectionMode",
    "size",
    "variant",
    "tone",
    "className",
    "filter",
    "ariaLabel",
    "emptyMessage",
    "defaultExpandedIds",
    "defaultSelectedIds",
  ].sort();

/* ──────────────────────────────────────────────────────────────────────────────────
 * The snippet. One `<Tree>`, the list it was handed, and only what the reader actually
 * turned on.
 * ────────────────────────────────────────────────────────────────────────────── */

export const treeCode = ({ state, h }: PlaygroundCodeContext): string => {
  const dataset = datasetNameOf(state);
  const options = {
    icons: state.showIcons === true,
    disabledBranch: state.disabledBranch === true,
  };

  const attributes: string[] = [
    "items={ITEMS}",
    ...h.props({ fields: PLAIN }),
    ...h.props({ fields: [byId("startExpanded")] }),
    ...h.props({ fields: [byId("startSelected")] }),
  ];

  const body: string[] = [
    "return (",
    h.indent(h.element("Tree", attributes, 0), 2),
    ");",
  ];

  const lines: string[] = [
    'import { Tree } from "@cjlapao/ui-kit";',
    'import type { TreeItem } from "@cjlapao/ui-kit";',
    "",
    `// ${itemsNote(dataset, options)}`,
    `const ITEMS: TreeItem[] = ${itemsLiteral(dataset, options)};`,
    "",
    "export default function OutlineDemo() {",
    h.indent(body.join("\n"), 2),
    "}",
    "",
  ];

  return lines.join("\n");
};
