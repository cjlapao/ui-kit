import type {
  FileTreeIcon,
  FileTreeQuickLink,
  TreeItem,
  TreeTag,
} from "@cjlapao/ui-kit";
import type { PropDoc } from "../../shared/A11ySections";
import type { PlaygroundState } from "../../shared/playground/schema";

/* ──────────────────────────────────────────────────────────────────────────────────
 * Everything the FileTree page knows about the component, in one file: the file system
 * the browser is handed, the quick links it wears, the knobs read out of the playground
 * state, and the two API tables.
 *
 * The rule the whole file obeys is the Tree page's rule: a reader reads what is there.
 * A control emptied by the reader means the prop is absent, so the corresponding key is
 * missing from the props the preview is handed and from the printed snippet — never a
 * stand-in value. The two exceptions are deliberate: `ariaLabel` and `rootLabel` open at
 * words, because a browser whose header has no name and whose tree cannot be named is a
 * bug the playground must not open wearing. Both clear to genuinely unset.
 * ────────────────────────────────────────────────────────────────────────────── */

/** Class on the stage wrapper, so a test can find its own preview and nothing else. */
export const STAGE_CLASS = "kit-docs-file-tree-stage";
/** Attribute on the element that holds the rendered browser. */
export const ROOT_ATTR = "data-file-tree-root";
/** Attribute on the line written above the rendered browser. */
export const CAPTION_ATTR = "data-stage-caption";

/* ──────────────────────────────────────────────────────────────────────────────────
 * The data. A filesystem, because everyone can read one and the labels keep every
 * claim honest: the boundary hides `home` and `etc` entirely, a quick link to an id
 * the data does not have renders disabled, and the filter can be made to keep nothing
 * inside the browsed folder while matching text exists above it.
 * ────────────────────────────────────────────────────────────────────────────── */

const ROOT: TreeItem = {
  id: "root",
  label: "/",
  icon: "Server",
  children: [
    {
      id: "home",
      label: "home",
      icon: "Home",
      children: [
        {
          id: "user",
          label: "user",
          icon: "User",
          children: [
            {
              id: "documents",
              label: "Documents",
              icon: "Folder",
              children: [
                { id: "readme", label: "README.md", icon: "File" },
                { id: "notes", label: "notes.txt", icon: "File" },
              ],
            },
            {
              id: "pictures",
              label: "Pictures",
              icon: "Image",
              children: [{ id: "logo", label: "logo.png", icon: "Image" }],
            },
          ],
        },
      ],
    },
    {
      id: "etc",
      label: "etc",
      icon: "Settings",
      children: [{ id: "config", label: "config", icon: "File" }],
    },
  ],
};

/** A top level with nothing to enter: the browser has a header and no folders at all. */
const LOOSE: TreeItem[] = [{ id: "readme", label: "README.md", icon: "File" }];

export const DATASET_NAMES = ["full", "loose", "none"] as const;
export type FileTreeDatasetName = (typeof DATASET_NAMES)[number];

/* The git pills the reader can put on the rows. The field lives on TreeItem, and a
 *  page builds it from whatever its version control reports — here, hand-written answers
 *  keyed by row id covering the whole vocabulary: a status badge, the added and removed
 *  counts, an untracked marker and a conflict warning. home and etc carry a folder badge
 *  so the top level shows pills the moment the switch is thrown — real git browsers
 *  bubble a change indicator onto the folder that contains one — and double-clicking in
 *  reveals the per-file counts. They ride only the full tree: loose and none have no
 *  working state to report. */
const GIT_TAGS: Record<string, TreeTag[]> = {
  home: [{ label: "modified", title: "Contains modified files" }],
  etc: [{ label: "modified", title: "Contains modified files" }],
  readme: [
    { label: "modified", title: "Modified in working tree" },
    { label: "+2", tone: "green", title: "2 lines added" },
    { label: "−1", tone: "red", title: "1 line removed" },
  ],
  notes: [{ label: "modified", title: "Modified in working tree" }],
  logo: [{ label: "new", tone: "blue", title: "Untracked file" }],
  config: [{ label: "conflict", tone: "amber", title: "Unmerged paths" }],
};

const tagTree = (list: TreeItem[]): TreeItem[] =>
  list.map((node) => {
    const decorated = GIT_TAGS[node.id]
      ? { ...node, trailing: GIT_TAGS[node.id] }
      : node;
    return node.children?.length
      ? { ...decorated, children: tagTree(node.children) }
      : decorated;
  });

const DATASETS: Record<FileTreeDatasetName, TreeItem[]> = {
  full: [ROOT],
  loose: LOOSE,
  none: [],
};

/** Chips for the header: two ids the data knows, one it does not — that chip renders
 *  disabled, which is the behaviour the page exists to show. */
export const QUICK_LINKS: FileTreeQuickLink[] = [
  { id: "user", label: "Home", icon: "Home" },
  { id: "documents", label: "Documents", icon: "Folder" },
  { id: "downloads", label: "Downloads", icon: "Download" },
];

/** The "Go & docs" file-type map the playground hands over when the reader turns the
 *  map on. It demonstrates the grammar rather than being useful: a suffix key, an
 *  exact filename that overrules even the icon the data carries, and a key this tree
 *  has no file for at all. Over this tree, README.md loses the File glyph the data
 *  gave it and wears Book — which is exactly what a hit does. */
export const FILE_ICONS_SAMPLE: Record<string, FileTreeIcon> = {
  ".go": "Code",
  "README.md": "Book",
  "Dockerfile": "Docker",
};

/** Every node, with its parent, walked once at module load. */
const index = new Map<string, { node: TreeItem; parent: string | null }>();
const indexWalk = (list: TreeItem[], parent: string | null): void => {
  for (const node of list) {
    index.set(node.id, { node, parent });
    indexWalk(node.children ?? [], node.id);
  }
};
indexWalk([ROOT], null);

export const itemsOf = (
  dataset: FileTreeDatasetName,
  gitTags = false,
): TreeItem[] => {
  const items = DATASETS[dataset];
  return gitTags ? tagTree(items) : items;
};

export const labelOf = (id: string): string | undefined => index.get(id)?.node.label;

export const parentOf = (id: string): string | null => index.get(id)?.parent ?? null;

/** Rows the current dataset holds. */
export const countsOf = (dataset: FileTreeDatasetName): { rows: number; folders: number } => {
  let rows = 0;
  let folders = 0;
  const walk = (list: TreeItem[]): void => {
    for (const node of list) {
      rows += 1;
      if (node.children?.length) {
        folders += 1;
        walk(node.children);
      }
    }
  };
  walk(itemsOf(dataset));
  return { rows, folders };
};

/* ──────────────────────────────────────────────────────────────────────────────────
 * The knobs, read out of the state the same playground owns.
 * ────────────────────────────────────────────────────────────────────────────── */

export const datasetNameOf = (state: PlaygroundState): FileTreeDatasetName => {
  const raw = String(state.dataset ?? "full");
  return (DATASET_NAMES as readonly string[]).includes(raw)
    ? (raw as FileTreeDatasetName)
    : "full";
};

/** "none" means the prop is genuinely unset — the implicit top is the boundary then. */
export const boundaryOf = (state: PlaygroundState): string =>
  String(state.boundary ?? "none");

export const quickLinksOnOf = (state: PlaygroundState): boolean => state.quickLinks === true;

/** Whether the reader put the git pills on the rows. The pills are data, not a prop:
 *  they ride the same ITEMS the Code view prints, so preview and snippet cannot
 *  disagree about which rows wear them. */
export const gitTagsOnOf = (state: PlaygroundState): boolean => state.gitTags === true;

/** Whether the reader turned the search control on. `searchLabel` and
 *  `searchEmptyMessage` are questions a field that is not on screen cannot
 *  answer, so their controls wait for it the way the pill placement waits for
 *  the pills. */
export const searchOnOf = (state: PlaygroundState): boolean =>
  state.showSearch === true;

/** The one resolution of the file system the reader is handed: the dataset, plus the
 *  pills when the reader turned them on. The preview and the Code view both call it. */
export const fileSystemOf = (state: PlaygroundState): TreeItem[] =>
  itemsOf(datasetNameOf(state), gitTagsOnOf(state));

/** Which file-type map the reader turned on: none or the "Go & docs" sample. */
export const fileIconsSampleOnOf = (state: PlaygroundState): boolean =>
  String(state.fileIcons ?? "off") === "sample";

export const selectionModeOf = (state: PlaygroundState): string =>
  String(state.selectionMode ?? "none");

/** Whether rows exist to pick at all: the gate for the seed knob, which has
 *  nothing to select from an emptied dataset. */
export const hasRowsOf = (state: PlaygroundState): boolean =>
  countsOf(datasetNameOf(state)).rows > 0;

/** The rows the seed knob picks from the start, straight out of the dataset:
 *  one file — the first leaf in walking order — or every file directly under
 *  the first folder that holds one. Folders are never picked: a browser picks
 *  files. The preview hands these ids and the snippet prints them from the
 *  same call, so the two cannot name different rows. */
export const seedSelectedIds = (
  dataset: FileTreeDatasetName,
  mode: string,
): string[] => {
  const leaves: string[] = [];
  const folders: TreeItem[] = [];
  const walk = (list: TreeItem[]): void => {
    for (const node of list) {
      if (node.children?.length) {
        folders.push(node);
        walk(node.children);
      } else {
        leaves.push(node.id);
      }
    }
  };
  walk(itemsOf(dataset));
  if (mode === "one") return leaves.length ? [leaves[0]] : [];
  if (mode === "branch") {
    const target = folders.find((folder) =>
      folder.children?.some((child) => !child.children?.length),
    );
    return (
      target?.children
        ?.filter((child) => !child.children?.length)
        .map((child) => child.id) ?? []
    );
  }
  return [];
};

export const filterOf = (state: PlaygroundState): string => String(state.filter ?? "");

export const rootLabelOf = (state: PlaygroundState): string => String(state.rootLabel ?? "");

/** Rows the inner Tree is handed before the reader clicks anything: the boundary's
 *  children when it is set, the whole list at the implicit top. */
export const renderedSliceOf = (state: PlaygroundState): TreeItem[] => {
  const items = itemsOf(datasetNameOf(state));
  const boundary = boundaryOf(state);
  if (boundary === "none") return items;
  return index.get(boundary)?.node.children ?? [];
};

/** Rows Tree would draw for a list under a filter: a row stands when its own label
 *  matches or a descendant's does — the same keeping rule Tree applies. */
const keptUnder = (items: TreeItem[], filter: string): number => {
  const needle = filter.trim().toLowerCase();
  if (!needle) return items.length;
  const matches = (node: TreeItem): boolean =>
    node.label.toLowerCase().includes(needle) ||
    (node.children ?? []).some(matches);
  return items.filter(matches).length;
};

/** An empty line can show: the folder on screen holds nothing, or the filter keeps nothing. */
export const drawsNothing = (state: PlaygroundState): boolean =>
  keptUnder(renderedSliceOf(state), filterOf(state)) === 0;

/* ──────────────────────────────────────────────────────────────────────────────────
 * Snippet helpers — one source for the preview's data and the Code view's literal.
 * `format()` puts every leaf on its own line, so the printed tree reads like the
 * `TreeItem[]` the reader would have typed.
 * ────────────────────────────────────────────────────────────────────────────── */

const format = (value: unknown, level: number): string => {
  const pad = "  ".repeat(level);
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const parts = value.map((item) => format(item, level + 1));
    const flat = `[${parts.join(", ")}]`;
    if (!flat.includes("\n") && flat.length + level * 2 <= 72) return flat;
    return `[\n${parts.map((part) => `${pad}  ${part}`).join(",\n")},\n${pad}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).filter(
    ([, item]) => item !== undefined,
  );
  if (entries.length === 0) return "{}";
  const parts = entries.map(
    ([key, item]) => `${key}: ${format(item, level + 1)}`,
  );
  const flat = `{ ${parts.join(", ")} }`;
  if (!flat.includes("\n") && flat.length + level * 2 <= 72) return flat;
  return `{\n${parts.map((part) => `${pad}  ${part}`).join(",\n")},\n${pad}}`;
};

export const itemsLiteral = (
  dataset: FileTreeDatasetName,
  gitTags = false,
): string => format(itemsOf(dataset, gitTags), 0);

export const itemsNote = (
  dataset: FileTreeDatasetName,
  gitTags = false,
): string => {
  const { rows, folders } = countsOf(dataset);
  const pills = gitTags && dataset === "full" ? ", six of them wearing git pills" : "";
  if (rows === 0) return "nothing at all — the browser is left with its header and an empty body";
  if (folders === 0) return `${rows} file${rows === 1 ? "" : "s"} and no folder — there is nothing to enter`;
  return `${rows} nodes, ${folders} of them folders — / down to logo.png, with etc beside home${pills}`;
};

/* ──────────────────────────────────────────────────────────────────────────────────
 * The API tables. Every default below is the component's own, read from the
 * destructuring at the top of react/src/components/FileTree.tsx — and the snippet
 * test fails the page when one drifts.
 * ────────────────────────────────────────────────────────────────────────────── */

export const FILE_TREE_PROPS: PropDoc[] = [
  {
    name: "items",
    type: "TreeItem[]",
    description:
      "The whole hierarchy — the same list &quot;Tree&quot; eats. Only the browsed folder&rsquo;s subtree is ever rendered; the rest of the list stays out of the DOM, but its ids stay known, and that is what quick links, ↑ and the ceiling resolve against.",
  },
  {
    name: "currentId",
    type: "string | null",
    description:
      "Controlled: the folder whose contents are shown; null or omitted is the top. The ceiling still wins — an id above &quot;topId&quot; is reported through &quot;onCurrentChange&quot; but never obeyed, and a dev warning says so once.",
  },
  {
    name: "defaultCurrentId",
    type: "string",
    default: "undefined (uncontrolled)",
    description:
      "Where browsing starts when the page does not hold the current folder. Read once; above the ceiling it is clamped down, with a dev warning.",
  },
  {
    name: "onCurrentChange",
    type: "(id: string | null) => void",
    description:
      "Reports every re-root the component makes — ↑, a quick link, entering a folder; null is back at the top. A click on a link already at the browsed folder is a no-op and reports nothing.",
  },
  {
    name: "quickLinks",
    type: "FileTreeQuickLink[]",
    description:
      "Labeled chips on the right of the header; clicking re-roots to that node. An id the data does not have — or one outside the ceiling&rsquo;s subtree — renders the chip disabled rather than broken, and &quot;locked&quot; renders every chip disabled.",
  },
  {
    name: "onActivate",
    type: "(node: TreeItem) => void",
    description:
      "The page&rsquo;s own open handler. Present, it owns double-click and Enter on folders — nothing re-roots — and it is the file-open callback; absent, activating a folder enters it and a file reports nothing.",
  },
  {
    name: "fileIcons",
    type: "Record<string, FileTreeIcon>",
    description:
      "The app&rsquo;s file-type map, keyed by exact filename (&quot;Dockerfile&quot;, &quot;.env&quot;), by extension (&quot;.go&quot;, &quot;.test.tsx&quot; — the longest suffix wins) or by &quot;*&quot; for everything else, all case-insensitive. A hit replaces even the icon the data carries: the map is a declaration, not a fallback. Folders are never consulted — a folder named &quot;.app&quot; is still a folder.",
  },
  {
    name: "fileIcon",
    type: "FileTreeIcon",
    default: "&quot;File&quot;",
    description:
      "What an unclaimed file shows. A file&rsquo;s icon resolves in order of intent: the user map, then the icon the data carries, then the kit&rsquo;s built-in starter map (extensions → Code, Image, Book, Archive, Settings, Script, Docker glyphs), then this. A registry name, an element, or an SVG component.",
  },
  {
    name: "topId",
    type: "string",
    description:
      "The outermost folder the browser may ever show. ↑ is disabled there, a &quot;currentId&quot; above it is clamped down, and a quick link outside its subtree renders disabled. The node never appears as a row; its label is the bold header name at the top. Unset — or unknown, with a dev warning — makes the top of &quot;items&quot; the boundary.",
  },
  {
    name: "rootLabel",
    type: "string",
    description:
      "The bold header name at the implicit top — only reachable when &quot;topId&quot; is unset, since an explicit boundary names itself. The same word is the base the header path is built from and the optional leading segment a typed path may start with.",
  },
  {
    name: "locked",
    type: "boolean",
    default: "false",
    description:
      "Pins the browser to the root the page chose. Every gesture the component itself uses to re-root is shut off at once: double-click and Enter no longer enter a folder (&quot;onActivate&quot;, when supplied, still reports — only the automatic move dies), ↑ renders disabled, quick links render disabled, and the bold name no longer opens the address bar. Single-click selection and folder open/shut keep working, so the tree stays browsable inside the locked root. The lock follows the page, not the pointer: a controlled &quot;currentId&quot; change still re-roots.",
  },
  {
    name: "headerAriaLabel",
    type: "string",
    default: "&quot;File navigation&quot;",
    description:
      "Accessible name of the header toolbar — one of the two strings the kit speaks by default.",
  },
  {
    name: "upLabel",
    type: "string",
    default: "&quot;Go up one level&quot;",
    description:
      "Accessible name of the ↑ button; the chevron glyph itself is decoration and the name overrides it.",
  },
  {
    name: "pathLabel",
    type: "string",
    default: "&quot;Folder path&quot;",
    description:
      "Accessible name of the input the bold header name opens into — the third string the kit speaks by default. The name is a button; click or Enter on it swaps in the input, Enter commits a path that lands on a browsable node at or below the ceiling, and Escape or blur reverts without moving.",
  },
  {
    name: "selectionMode",
    type: "TreeSelectionMode",
    default: '"none"',
    description:
      "Passed to the inner Tree: none, single, multiple or checkbox. Space stays pure selection whatever the mode.",
  },
  {
    name: "selectedIds",
    type: "string[]",
    description: "Controlled selection, passed straight to Tree.",
  },
  {
    name: "defaultSelectedIds",
    type: "string[]",
    default: "[]",
    description: "Seed for the uncontrolled selection; a one-shot read, like Tree&rsquo;s.",
  },
  {
    name: "onSelectionChange",
    type: "(ids: string[]) => void",
    description: "Reports the chosen ids, from Tree. A row click both selects and — on a folder — opens it, since &quot;rowClickToggles&quot; is what makes this a browser.",
  },
  {
    name: "expandedIds",
    type: "string[]",
    description:
      "Controlled expansion, passed straight to Tree. Folds belong to the Tree instance, so they survive a re-root: enter a folder, climb out, and it is still open how you left it.",
  },
  {
    name: "defaultExpandedIds",
    type: "string[]",
    default: "[]",
    description: "Seed for the uncontrolled open list; a one-shot read.",
  },
  {
    name: "onExpandedChange",
    type: "(ids: string[]) => void",
    description: "Reports the open list, from Tree.",
  },
  {
    name: "onToggle",
    type: "(node: TreeItem, expanded: boolean) => void",
    description: "The single-row view of a fold change, from Tree.",
  },
  {
    name: "filter",
    type: "string",
    description:
      "Case-insensitive substring on labels, filtering within the browsed folder only — text above the ceiling can match and still show nothing. One axis with the search bar: while the bar holds a committed term, that term is what filters and this prop waits. A page that genuinely wants both pre-prunes &quot;items&quot; itself.",
  },
  {
    name: "showSearch",
    type: "boolean",
    default: "false",
    description:
      "Adds a Search button to the end of the header toolbar. The reader opens it, types, and presses Enter — that commits the term into Tree&rsquo;s own filter, which matches recursively, keeps the ancestors of a hit and forces the branches holding one open. The field is not inside the toolbar&rsquo;s &quot;role=toolbar&quot; element but on a row of its own below the header, because a toolbar owns a roving keyboard contract and a text field wants its own tab stop. Enter searches and clearing releases; a page that wants typing to search asks for &quot;autoSearch&quot; through searchProps.",
  },
  {
    name: "searchLabel",
    type: "string",
    default: '"Search this folder"',
    description:
      "The accessible name of that button, and the field&rsquo;s own screen-reader label — one phrase names both, and the field keeps being named after its placeholder disappears under the reader&rsquo;s keystrokes. It doubles as the placeholder; &quot;searchProps.placeholder&quot; overrides only the hint.",
  },
  {
    name: "searchProps",
    type: "Omit&lt;SearchBarProps, &quot;onSearch&quot;&gt;",
    description:
      "Everything the embedded &quot;SearchBar&quot; accepts, spread over the defaults FileTree ships: placeholder, variant, fillTone, size, color, leadingIcon, debounceMs, autoSearch, disabled, loading, shouldClear, onClear and className are the page&rsquo;s to set. FileTree ships the field a step below the tree&rsquo;s own density, wearing the tone, with &quot;autoSearch&quot; off so Enter is what searches. &quot;onSearch&quot; is withheld — it is the wire into Tree&rsquo;s filter, and a page holding it would fork who owns the term. The lock does not reach the field either: filtering is a read, not a move.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The selection tint of the rows; it reaches the inner Tree and never the header, whose buttons stay neutral at any tone.",
  },
  {
    name: "size",
    type: "TreeSize",
    default: '"md"',
    description:
      "Row pitch, and the header follows it: the bar and the chips track the row height — h-9 and a 28 px chip at md, h-8 and a 24 px chip at sm.",
  },
  {
    name: "variant",
    type: "TreeRowVariant",
    default: '"soft"',
    description:
      "How a chosen row wears its tint, handed straight to the inner &quot;Tree&quot;: &quot;soft&quot; is a pale wash of the tone, &quot;solid&quot; a full tone fill in the kit&rsquo;s glyph-fill ink. Unchosen rows answer hover with the same tone either way. The header never does — its buttons stay neutral at any tone or wear.",
  },
  {
    name: "tagPlacement",
    type: "TreeTagPlacement",
    default: '"trailing"',
    description:
      "Where the rows&rsquo; pills wear. &quot;trailing&quot; keeps them on the name&rsquo;s line, right-aligned, so the truncating label gives up its letters first; &quot;below&quot; hands the name the whole first line and puts the same pills on a second line under it, in a strip that scrolls sideways instead of wrapping — the setting for a narrow browser whose rows carry a status and an owner. A row with no tags is one line either way, and the tones, the tooltips and the decoration contract belong to the tags, not to the placement.",
  },
  {
    name: "emptyMessage",
    type: "ReactNode",
    description:
      "Shown in place of the rows when the browsed folder has no children at all. A folder that has children but shows none because the term matches nothing answers with searchEmptyMessage instead — an empty folder and a folder the term none of are two different facts, and the reader is entitled to be told which.",
  },
  {
    name: "searchEmptyMessage",
    type: "ReactNode",
    default: '"No matches in this folder"',
    description:
      "What the rows area says while a committed term matches nothing in the browsed folder. Only reachable through the search bar, and never swapped with emptyMessage: a folder with no children answers with emptyMessage whatever the term says.",
  },
  {
    name: "onSearchTermChange",
    type: "(term: string) => void",
    description:
      "Reports the term as it commits — Enter, or a clear. Not a keystroke tap: with autoSearch off, typing alone is not a search, and a callback that fired per keystroke while nothing was filtering would be a name that lies. A page counting what a term found, or echoing it into its own URL, reads it here.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "Accessible name of the tree region — Tree warns in dev when it is missing, so this is the one control the playground opens pre-filled and clears to nothing on purpose.",
  },
  {
    name: "className",
    type: "string",
    description: "Appended to the outer wrapper div, not to the header or the rows.",
  },
  {
    name: "style",
    type: "CSSProperties",
    description: "Inline style on the outer wrapper div.",
  },
];

export const FILE_TREE_QUICK_LINK_PROPS: PropDoc[] = [
  {
    name: "id",
    type: "string",
    description:
      "Id of the node clicking re-roots to. An id the tree does not know — or cannot reach because it lives above &quot;topId&quot; — renders the chip disabled rather than broken.",
  },
  {
    name: "label",
    type: "string",
    description:
      "The chip&rsquo;s words, which are also its accessible name; the icon carries no text of its own.",
  },
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "A registry name or an element, drawn before the label and purely decorative.",
  },
];
