import type {
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { PlaygroundCodeContext } from "../../shared/playground/schema";
import { TRUE_COLORS } from "@cjlapao/ui-kit";
import {
  COMPARISON_LABELS,
  actionsOf,
  cellTextsOf,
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
 * false, `fullHeight` false, `hoverable` false, `loading` false. The five it leaves
 * genuinely unset — `density`, `corner`, `loaderType`, `checkTone`, `dashTone` — open at a
 * sentinel the engine prints nothing for: the table resolves the first three, and the two
 * marks simply follow the card, so an untouched control prints no attribute at all.
 * `dataset` and `cellTexts` are not props either — they are the list handed over in a
 * different shape, so they never reach the snippet as attributes, only as `PERMISSIONS`.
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

// The whole palette, not a hand-picked eight. The kit's `ColorSwatches` picker
// below renders exactly these hues, and `generate-safelist.mjs` already emits
// every tone shape for all 21 with a drift guard against `TRUE_COLORS` — so a
// reader can drive the card any TrueColor the component itself accepts.
const HUES = ["none", ...TRUE_COLORS];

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
      option("products", "Three plans, one feature list"),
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
  {
    kind: "toggle",
    id: "cellTexts",
    label: "Say three cells in words",
    group: "grid",
    prop: null,
    default: false,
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
    control: "swatches",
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

  /* --- the marks in the cells ------------------------------------------------- */
  {
    kind: "choice",
    id: "checkTone",
    label: "The tick's own hue",
    group: "marks",
    prop: "checkTone",
    default: "inherit",
    options: [
      option("inherit", "Follow the card — as shipped"),
      ...HUES.map((value) => option(value)),
    ],
    control: "swatches",
  },
  {
    kind: "choice",
    id: "dashTone",
    label: "The dash's own hue",
    group: "marks",
    prop: "dashTone",
    default: "inherit",
    options: [
      option("inherit", "Slate — as shipped"),
      ...HUES.map((value) => option(value)),
    ],
    control: "swatches",
  },
  {
    kind: "choice",
    id: "partialTone",
    label: "The partial mark's own hue",
    group: "marks",
    prop: "partialTone",
    default: "inherit",
    options: [
      option("inherit", "Follow the tick — as shipped"),
      ...HUES.map((value) => option(value)),
    ],
    control: "swatches",
  },
  {
    kind: "choice",
    id: "naTone",
    label: "The N/A dot's own hue",
    group: "marks",
    prop: "naTone",
    default: "inherit",
    options: [
      option("inherit", "Follow the dash — as shipped"),
      ...HUES.map((value) => option(value)),
    ],
    control: "swatches",
  },
  /* Glyph swaps by registry name only — the shipped mark prints nothing, and an
   * unresolvable name would not blank the cell anyway; the component keeps the
   * shipped glyph. Every option here is a real member of the `IconName` union,
   * pinned by the snippet test against the kit's own registry. */
  {
    kind: "choice",
    id: "checkIcon",
    label: "The tick's glyph",
    group: "marks",
    prop: "checkIcon",
    default: "shipped",
    options: [option("shipped", "The shipped ringed tick"), option("Check"), option("CheckCircle"), option("CheckmarkSeal"), option("Star")],
  },
  {
    kind: "choice",
    id: "dashIcon",
    label: "The dash's glyph",
    group: "marks",
    prop: "dashIcon",
    default: "shipped",
    options: [option("shipped", "The shipped dash"), option("Close"), option("Blocked"), option("BlockerCircular"), option("Disable")],
  },
  {
    kind: "choice",
    id: "partialIcon",
    label: "The partial mark's glyph",
    group: "marks",
    prop: "partialIcon",
    default: "shipped",
    options: [option("shipped", "The shipped tilde"), option("Equal"), option("Dots"), option("DotsVertical"), option("EyeOpen")],
  },
  {
    kind: "choice",
    id: "naIcon",
    label: "The N/A dot's glyph",
    group: "marks",
    prop: "naIcon",
    default: "shipped",
    options: [option("shipped", "The shipped dot"), option("Info"), option("EyeClosed"), option("SwitchOff"), option("Help")],
  },
  {
    kind: "toggle",
    id: "comparisonLabels",
    label: "Say it in product words",
    group: "marks",
    prop: null,
    default: false,
    emit: (value) =>
      value === true
        ? `stateLabels={{ yes: ${JSON.stringify(COMPARISON_LABELS.yes)}, partial: ${JSON.stringify(COMPARISON_LABELS.partial)}, no: ${JSON.stringify(COMPARISON_LABELS.no)}, na: ${JSON.stringify(COMPARISON_LABELS.na)} }}`
        : null,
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
    { id: "marks", title: "The marks in the cells", defaultOpen: false },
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

const MARKS = named([
  "checkTone",
  "dashTone",
  "partialTone",
  "naTone",
  "checkIcon",
  "dashIcon",
  "partialIcon",
  "naIcon",
]);

/** The fields the engine prints verbatim — the rest is written by hand below. */
const PLAIN = [byId("limit"), ...SURFACE, ...MARKS, ...WAITING];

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
    "checkTone",
    "dashTone",
    "partialTone",
    "naTone",
    "checkIcon",
    "dashIcon",
    "partialIcon",
    "naIcon",
    "stateLabels",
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
    ...h.props({ fields: [byId("comparisonLabels")] }),
    ...h.props({ fields: [byId("loaderProgress")] }),
    ...h.props({ fields: [byId("emptyCopy")] }),
  ];

  const dataDecls: string[] = [
    `// ${permissionsNote(dataset)}`,
    `const PERMISSIONS: AccessMatrixPermission[] = ${permissionsLiteral(dataset, cellTextsOf(state))};`,
  ];

  const body: string[] = ["return (", h.indent(h.element("AccessMatrix", attributes, 0), 2), ");"];

  const lines: string[] = [
    'import { AccessMatrix } from "@cjlapao/ui-kit";',
    'import type { AccessMatrixPermission } from "@cjlapao/ui-kit";',
    "",
    `// The action columns are the unique actions, in this order: ${actionsOf(dataset).join(", ")}.`,
    ...dataDecls,
    "",
    `export default function ${dataset === "products" ? "PlansDemo" : "RolesDemo"}() {`,
    h.indent(body.join("\n"), 2),
    "}",
    "",
  ];

  return lines.join("\n");
};
