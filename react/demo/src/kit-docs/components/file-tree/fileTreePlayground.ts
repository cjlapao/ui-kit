import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  datasetNameOf,
  drawsNothing,
  fileSystemOf,
  FILE_ICONS_SAMPLE,
  fileIconsSampleOnOf,
  gitTagsOnOf,
  itemsLiteral,
  itemsNote,
  QUICK_LINKS,
  hasRowsOf,
  seedSelectedIds,
  selectionModeOf,
  searchOnOf,
} from "./fileTreeFixture";

/* ──────────────────────────────────────────────────────────────────────────────────
 * One config for the whole FileTree page. The controls, the preview and the Code view
 * all read these fields, so a control cannot exist that the snippet does not know
 * about, and the printed snippet cannot claim a prop the preview never received.
 *
 * Every `default` is the value `FileTree` itself ships with, read from the
 * destructuring at the top of react/src/components/FileTree.tsx: `headerAriaLabel`
 * "File navigation", `upLabel` "Go up one level", `pathLabel` "Folder path",
 * `fileIcon` "File", `selectionMode` "none", `tone`
 * "blue", `size` "md", `showSearch` false, `searchLabel` "Search this folder" and
 * `searchEmptyMessage` "No matches in this folder"; the boundary, the chips, the map,
 * the filter and the empty line
 * all open at the value that means "not passed", so an untouched control prints no
 * attribute at all. Two controls open above their documented default on purpose —
 * `rootLabel` and `ariaLabel` carry words because a browser whose header is blank
 * and whose tree cannot be named is a bug the page must not open wearing; their
 * `docDefault` is the empty string, so clearing either box prints nothing and the
 * reader sees the unset path.
 * ────────────────────────────────────────────────────────────────────────────── */

const option = (value: string, label?: string) => ({ value, label: label ?? value });

const HUES = ["blue", "emerald", "amber", "rose", "violet", "teal", "slate", "cyan"];

export const FILE_TREE_GROUPS: PlaygroundGroup[] = [
  { id: "data", title: "The file system", defaultOpen: true },
  { id: "header", title: "The header", defaultOpen: true },
  { id: "types", title: "File-type icons", defaultOpen: true },
  { id: "rows", title: "The rows", defaultOpen: true },
  { id: "words", title: "Names and empty folders", defaultOpen: true },
];

export const FILE_TREE_FIELDS: PlaygroundField[] = [
  /* --- what the page hands over --------------------------------------------- */
  {
    kind: "choice",
    id: "dataset",
    label: "The file system the page hands over",
    group: "data",
    prop: null,
    default: "full",
    options: [
      option("full", "The whole tree — / down to logo.png"),
      option("loose", "A lone file, nothing to enter"),
      option("none", "Nothing at all"),
    ],
  },

  /* --- the ceiling and the jumps -------------------------------------------- */
  {
    kind: "choice",
    id: "boundary",
    label: "The ceiling it can never climb past",
    group: "header",
    prop: "topId",
    default: "none",
    options: [
      option("none", "Unset — the top of the data"),
      option("home", "home"),
      option("user", "user"),
    ],
    emit: (value) => (value === "none" ? null : `topId=${JSON.stringify(String(value))}`),
  },
  {
    kind: "toggle",
    id: "quickLinks",
    label: "Quick-link chips in the header",
    group: "header",
    prop: null,
    default: false,
  },
  {
    kind: "toggle",
    id: "locked",
    label: "Pin the browser to its chosen root",
    group: "header",
    prop: "locked",
    default: false,
  },
  {
    // Not a box inside the bar: the toolbar keeps its roving tab stop, so the
    // trigger is one button at its end and the field is a row of its own below.
    kind: "toggle",
    id: "showSearch",
    label: "The Search button at the end of the header",
    group: "header",
    prop: "showSearch",
    default: false,
  },
  {
    kind: "text",
    id: "rootLabel",
    label: "Bold header name at the top",
    group: "header",
    prop: "rootLabel",
    docDefault: "",
    default: "My Files",
    placeholder: "My Files",
  },
  {
    kind: "text",
    id: "headerAriaLabel",
    label: "Name for the header toolbar",
    group: "header",
    prop: "headerAriaLabel",
    default: "File navigation",
    placeholder: "File navigation",
  },
  {
    kind: "text",
    id: "upLabel",
    label: "Name for the up button",
    group: "header",
    prop: "upLabel",
    default: "Go up one level",
    placeholder: "Go up one level",
  },
  {
    kind: "text",
    id: "pathLabel",
    label: "Name for the path input",
    group: "header",
    prop: "pathLabel",
    default: "Folder path",
    placeholder: "Folder path",
  },

  /* --- the file-type layer ----------------------------------------------------- */
  {
    kind: "choice",
    id: "fileIcons",
    label: "File-type icon map",
    group: "types",
    prop: null,
    default: "off",
    options: [
      option("off", "No map — the kit's starter opinion fills the gaps"),
      option("sample", "The Go & docs sample map"),
    ],
  },
  {
    kind: "text",
    id: "fileIcon",
    label: "Glyph for a file nobody claimed",
    group: "types",
    prop: "fileIcon",
    default: "File",
    placeholder: "File",
  },

  /* --- the rows --------------------------------------------------------------- */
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
    id: "startSelected",
    label: "Rows chosen from the start",
    group: "rows",
    prop: null,
    default: "none",
    when: (state) =>
      selectionModeOf(state) !== "none" && hasRowsOf(state),
    options: [
      option("none"),
      option("one", "One file"),
      option("branch", "Every file under one folder"),
    ],
    emit: (value, state) => {
      const ids = seedSelectedIds(datasetNameOf(state), String(value));
      if (!ids.length) return null;
      return `defaultSelectedIds={[${ids.map((id) => `"${id}"`).join(", ")}]}`;
    },
  },
  {
    kind: "choice",
    id: "size",
    label: "Row and header pitch",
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
    // Placement is only a question once there are pills to place: over rows
    // with no `trailing` the attribute would print and change nothing, so the
    // control waits for the pills to be on.
    kind: "choice",
    id: "tagPlacement",
    label: "Where the pills wear",
    group: "rows",
    prop: "tagPlacement",
    default: "trailing",
    when: gitTagsOnOf,
    options: [
      option("trailing", "Beside the name"),
      option("below", "Under the name"),
    ],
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
    kind: "toggle",
    id: "gitTags",
    label: "Git pills on the rows",
    group: "rows",
    prop: null,
    default: false,
  },

  /* --- finding a row, and what the empty says -------------------------------- */
  {
    kind: "text",
    id: "filter",
    label: "Filter inside the current folder",
    group: "words",
    prop: "filter",
    default: "",
    placeholder: "logo",
  },
  {
    kind: "text",
    id: "ariaLabel",
    label: "Name for the tree region",
    group: "words",
    prop: "ariaLabel",
    docDefault: "",
    default: "Workspace files",
    placeholder: "Workspace files",
  },
  {
    kind: "text",
    id: "emptyMessage",
    label: "Words for an empty folder",
    group: "words",
    prop: "emptyMessage",
    default: "",
    when: drawsNothing,
    placeholder: "This folder is empty",
  },
  {
    // A name for a trigger that is not on screen would print an attribute that
    // changes nothing, so both search controls wait for the button being on.
    kind: "text",
    id: "searchLabel",
    label: "Words on the Search button and in the field",
    group: "words",
    prop: "searchLabel",
    default: "Search this folder",
    when: searchOnOf,
    placeholder: "Search this folder",
  },
  {
    kind: "text",
    id: "searchEmptyMessage",
    label: "Words when the term matches nothing",
    group: "words",
    prop: "searchEmptyMessage",
    default: "No matches in this folder",
    when: searchOnOf,
    placeholder: "No matches in this folder",
  },
];

export const fileTreeConfig: PlaygroundConfig = {
  groups: FILE_TREE_GROUPS,
  fields: FILE_TREE_FIELDS,
  data: [
    {
      id: "items",
      constName: "ITEMS",
      prop: "items",
      label: "The file system",
      emit: "source",
      value: (state) => fileSystemOf(state),
      source: (state) =>
        itemsLiteral(datasetNameOf(state), gitTagsOnOf(state)),
    },
    {
      id: "quickLinks",
      constName: "QUICK_LINKS",
      prop: "quickLinks",
      label: "The quick links",
      note: "two chips name real folders; Downloads names an id the data does not have, so it renders disabled",
      emit: "literal",
      value: () => QUICK_LINKS,
      when: (state) => state.quickLinks === true,
    },
    {
      id: "fileIconsMap",
      constName: "FILE_ICONS",
      prop: "fileIcons",
      label: "The file-type map",
      note: "exact filenames, then the longest suffix, then the star — a hit overrules even the icon the data carries",
      emit: "literal",
      value: () => FILE_ICONS_SAMPLE,
      when: fileIconsSampleOnOf,
    },
  ],
};

const byId = (id: string): PlaygroundField => {
  const field = FILE_TREE_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`file-tree playground: no field "${id}"`);
  return field;
};

/** Is this field's control on screen for this state? */
export const shown = (id: string, state: PlaygroundState): boolean => {
  const field = byId(id);
  return field.when ? field.when(state) : true;
};

/** The fields the engine prints verbatim; the boundary and the chips print themselves. */
const PLAIN = [
  byId("rootLabel"),
  byId("headerAriaLabel"),
  byId("upLabel"),
  byId("pathLabel"),
  byId("fileIcon"),
  byId("selectionMode"),
  byId("size"),
  byId("variant"),
  byId("tagPlacement"),
  byId("tone"),
  byId("filter"),
  byId("ariaLabel"),
  byId("emptyMessage"),
  byId("locked"),
  byId("showSearch"),
  byId("searchLabel"),
  byId("searchEmptyMessage"),
];

export const plainFieldIds = (): string[] => PLAIN.map((field) => field.id);

/**
 * The props the preview is handed for the plain controls: the same fields, the same
 * `when` gates and the same doc-default suppression the Code view applies, so the
 * rendered browser and the printed snippet cannot disagree about what is set.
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
    "quickLinks",
    "topId",
    "fileIcons",
    "fileIcon",
    "rootLabel",
    "headerAriaLabel",
    "upLabel",
    "pathLabel",
    "selectionMode",
    "size",
    "variant",
    "tagPlacement",
    "tone",
    "defaultSelectedIds",
    "filter",
    "ariaLabel",
    "emptyMessage",
    "locked",
    "showSearch",
    "searchLabel",
    "searchEmptyMessage",
  ].sort();

/* ──────────────────────────────────────────────────────────────────────────────────
 * The snippet. One `<FileTree>`, the file system it was handed, the chips it wears
 * when the reader turned them on, and only what the reader actually changed.
 * ────────────────────────────────────────────────────────────────────────────── */

export const fileTreeCode = ({ state, h }: PlaygroundCodeContext): string => {
  // ITEMS is declared by hand rather than through `defaultDeclarations` only so its
  // comment can count the rows the reader is actually handed — "one filesystem, /
  // down to logo.png" would be a lie over an emptied dataset.
  const decls: string[] = [
    h.const("ITEMS", {
      source: h.source("items"),
      label: "The file system",
      note: itemsNote(datasetNameOf(state), gitTagsOnOf(state)),
    }),
  ];
  for (const source of fileTreeConfig.data ?? []) {
    if (source.id === "items") continue;
    if (source.when && !source.when(state)) continue;
    decls.push(
      h.const(source.constName ?? source.id, {
        value: source.value(state),
        label: source.label,
        note: source.note,
      }),
    );
  }
  return h.snippet({
    imports: ["FileTree"],
    decls,
    body: h.demo(h.indent(h.element("FileTree", h.props(), 2), 2)),
  });
};
