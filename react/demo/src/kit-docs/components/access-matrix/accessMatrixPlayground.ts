import type {
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { PlaygroundCodeContext } from "../../shared/playground/schema";
import {
  ACTION_LABELS,
  datasetOf,
  permissionsLiteral,
  permissionsNote,
} from "./accessMatrixFixture";

/* ──────────────────────────────────────────────────────────────────────────────────
 * One config for the whole Access Matrix page. The controls, the preview and the Code
 * view all read these fields, so a control cannot exist that the snippet does not know
 * about, and the printed snippet cannot claim a prop the preview never received.
 *
 * Every `default` is the value `AccessMatrix` itself ships with, read from the
 * destructuring near the top of react/src/components/AccessMatrix.tsx: `limit` 5,
 * `variant` "outlined", `tone` "none", `bordered` false, `striped` false, `noBorders`
 * false, `fullHeight` false, `hoverable` false, `loading` false. The three it leaves
 * genuinely unset — `density`, `corner`, `loaderType` — open at the value the table
 * underneath resolves them to, so an untouched control prints no attribute at all.
 * ────────────────────────────────────────────────────────────────────────────── */

const option = (value: string, label?: string) => ({ value, label: label ?? value });

const SURFACES = [
  "outlined",
  "elevated",
  "subtle",
  "tonal",
  "default",
  "glass",
  "simple",
  "liquid-glass",
  "none",
];

const HUES = ["none", "blue", "emerald", "amber", "rose", "violet", "teal", "slate"];

const CORNERS = ["auto", "none", "rounded", "rounded-sm", "rounded-md", "rounded-lg", "rounded-xl"];

const isBusy = (state: PlaygroundState): boolean => state.loading === true;
const isSkeleton = (state: PlaygroundState): boolean =>
  isBusy(state) && String(state.loaderType ?? "spinner") === "skeleton";
const isBar = (state: PlaygroundState): boolean =>
  isBusy(state) && String(state.loaderType ?? "spinner") === "progress";
const isEmpty = (state: PlaygroundState): boolean => datasetOf(state) === "none";

export const ACCESS_MATRIX_FIELDS: PlaygroundField[] = [
  /* --- what the grid holds -------------------------------------------------- */
  {
    kind: "choice",
    id: "dataset",
    label: "The list the page hands over",
    group: "grid",
    prop: null,
    default: "all",
    options: [
      option("all", "Seven roles — the button appears"),
      option("authored", "Four roles — no button"),
      option("single", "One role"),
      option("none", "An empty list"),
    ],
    emit: () => null,
  },
  {
    kind: "number",
    id: "limit",
    label: "Roles shown before the button",
    group: "grid",
    prop: "limit",
    default: 5,
    docDefault: 5,
    when: (state) => !isEmpty(state),
  },

  /* --- the card it sits on -------------------------------------------------- */
  {
    kind: "choice",
    id: "variant",
    label: "Surface",
    group: "surface",
    prop: "variant",
    default: "outlined",
    options: SURFACES.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "tone",
    label: "Tone",
    group: "surface",
    prop: "tone",
    default: "none",
    options: HUES.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "density",
    label: "Row height",
    group: "surface",
    prop: "density",
    default: "default",
    options: [option("default"), option("compact"), option("minimal")],
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner",
    group: "surface",
    prop: "corner",
    default: "auto",
    options: CORNERS.map((value) => option(value)),
  },
  {
    kind: "choice",
    id: "stickyBackground",
    label: "The pinned resource column",
    group: "surface",
    prop: null,
    default: "opaque",
    options: [
      option("opaque", "Opaque — the table's own default"),
      option("transparent", "bg-transparent — the card shows through"),
    ],
    emit: (value) =>
      String(value) === "transparent" ? 'stickyBackground="bg-transparent"' : null,
  },
  {
    kind: "toggle",
    id: "striped",
    label: "Band the resource rows",
    group: "surface",
    prop: "striped",
    default: false,
  },
  {
    kind: "toggle",
    id: "bordered",
    label: "Grid lines between the actions",
    group: "surface",
    prop: "bordered",
    default: false,
  },
  {
    kind: "toggle",
    id: "noBorders",
    label: "Take the row dividers away",
    group: "surface",
    prop: "noBorders",
    default: false,
  },
  {
    kind: "toggle",
    id: "hoverable",
    label: "Let resource rows answer the pointer",
    group: "surface",
    prop: "hoverable",
    default: false,
  },
  {
    kind: "toggle",
    id: "fullHeight",
    label: "Fill the parent and scroll inside",
    group: "surface",
    prop: "fullHeight",
    default: false,
  },

  /* --- waiting -------------------------------------------------------------- */
  {
    kind: "toggle",
    id: "loading",
    label: "Show the loading treatment",
    group: "load",
    prop: "loading",
    default: false,
  },
  {
    kind: "choice",
    id: "loaderType",
    label: "Treatment",
    group: "load",
    prop: "loaderType",
    default: "spinner",
    options: [option("spinner"), option("progress"), option("skeleton")],
    when: isBusy,
  },
  {
    kind: "number",
    id: "loaderProgress",
    label: "Percentage the bar reports",
    group: "load",
    prop: null,
    default: 0,
    when: isBar,
    emit: (value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed > 0 ? `loaderProgress={${parsed}}` : null;
    },
  },
  {
    kind: "text",
    id: "loadingMessage",
    label: "What the overlay says",
    group: "load",
    prop: "loadingMessage",
    default: "",
    placeholder: "Loading roles…",
    when: (state) => isBusy(state) && !isSkeleton(state),
  },

  /* --- nothing to grant ----------------------------------------------------- */
  {
    kind: "text",
    id: "emptyCopy",
    label: "A line of the page's own",
    group: "empty",
    prop: null,
    default: "",
    placeholder: "Nothing has been granted yet",
    when: isEmpty,
    emit: (value) => {
      const text = String(value ?? "").trim();
      return text.length > 0 ? `emptyState=${JSON.stringify(text)}` : null;
    },
  },
];

export const accessMatrixConfig: PlaygroundConfig = {
  groups: [
    { id: "grid", title: "What the grid holds", defaultOpen: true },
    { id: "surface", title: "The card it sits on", defaultOpen: false },
    { id: "load", title: "Waiting", defaultOpen: false },
    { id: "empty", title: "Nothing to grant", defaultOpen: false },
  ],
  fields: ACCESS_MATRIX_FIELDS,
};

const byId = (id: string): PlaygroundField => {
  const field = ACCESS_MATRIX_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`access-matrix playground: no field "${id}"`);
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
  ACCESS_MATRIX_FIELDS.filter((field) => field.group === group).map((field) => field.id);

const named = (ids: string[]): PlaygroundField[] => ids.map(byId);

const SURFACE = named([
  "variant",
  "tone",
  "density",
  "corner",
  "striped",
  "bordered",
  "noBorders",
  "hoverable",
  "fullHeight",
]);

const WAITING = named(["loading", "loaderType", "loadingMessage"]);

/** The fields the engine prints verbatim — the rest is written by hand below. */
const PLAIN = [byId("limit"), ...SURFACE, ...WAITING];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the
 * rendered grid and the printed snippet cannot disagree about what is set.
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
    "permissions",
    "limit",
    "variant",
    "tone",
    "density",
    "corner",
    "stickyBackground",
    "striped",
    "bordered",
    "noBorders",
    "hoverable",
    "fullHeight",
    "loading",
    "loaderType",
    "loadingMessage",
    "loaderProgress",
    "emptyState",
  ].sort();

/* ──────────────────────────────────────────────────────────────────────────────────
 * The snippet. One `<AccessMatrix>`, the list it was handed, and only what the reader
 * actually turned on.
 * ────────────────────────────────────────────────────────────────────────────── */

export const accessMatrixCode = ({ state, h }: PlaygroundCodeContext): string => {
  const dataset = datasetOf(state);
  const attributes: string[] = [
    "permissions={PERMISSIONS}",
    ...h.props({ fields: PLAIN }),
    ...h.props({ fields: [byId("stickyBackground")] }),
    ...h.props({ fields: [byId("loaderProgress")] }),
    ...h.props({ fields: [byId("emptyCopy")] }),
  ];

  const dataDecls: string[] = [
    `// ${permissionsNote(dataset)}`,
    `const PERMISSIONS: AccessMatrixPermission[] = ${permissionsLiteral(dataset)};`,
  ];

  const body: string[] = ["return (", h.indent(h.element("AccessMatrix", attributes, 0), 2), ");"];

  const lines: string[] = [
    'import { AccessMatrix } from "@cjlapao/ui-kit";',
    'import type { AccessMatrixPermission } from "@cjlapao/ui-kit";',
    "",
    `// The action columns are the unique actions, in this order: ${ACTION_LABELS.join(", ")}.`,
    ...dataDecls,
    "",
    "export default function RolesDemo() {",
    h.indent(body.join("\n"), 2),
    "}",
    "",
  ];

  return lines.join("\n");
};
