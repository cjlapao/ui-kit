import type { TreeItem } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/* ──────────────────────────────────────────────────────────────────────────────────
 * Everything the Tree page knows about the component, in one file: the data the tree is
 * handed, the knobs read out of the playground state, the DOM readers the stage and the
 * preview test share, and the two API tables.
 *
 * The rule the whole file obeys: a reader reads what is there. A control emptied by the
 * reader means the prop is absent, so the corresponding key is missing from the props the
 * preview is handed and from the printed snippet — never a stand-in value.
 * ────────────────────────────────────────────────────────────────────────────── */

/** Class on the stage wrapper, so a test can find its own preview and nothing else. */
export const STAGE_CLASS = "kit-docs-tree-stage";
/** Attribute on the element that holds the rendered tree. */
export const ROOT_ATTR = "data-tree-root";
/** Attribute on the hidden spans the stage writes its findings into. */
export const REPORT_ATTR = "data-report";
/** Attribute on the line written above the rendered tree. */
export const CAPTION_ATTR = "data-stage-caption";

export const TREE_REPORT = "tree";
export const SELECT_REPORT = "selection";
export const KEYBOARD_REPORT = "keyboard";

/** Structural selectors — the tree publishes roles, not kit-* classes. */
export const SELECTORS = {
  container: '[role="tree"]',
  row: '[role="treeitem"]',
  group: '[role="group"]',
  chevron: 'button[aria-hidden="true"]',
  checkbox: 'span[class*="place-items-center"][class*="border"]',
  label: "span.truncate",
  iconBox: 'span[class*="items-center"][class*="shrink-0"]',
} as const;

/* ──────────────────────────────────────────────────────────────────────────────────
 * The data. A site export, because everyone can read a folder tree and the labels make
 * the filter honest: a fragment like `mdx` matches under two different branches, so the
 * kept rows and their ancestors can be counted rather than eyeballed.
 * ────────────────────────────────────────────────────────────────────────────── */

const CONTENT: TreeItem = {
  id: "content",
  label: "Content",
  icon: "Library",
  children: [
    {
      id: "pages",
      label: "Pages",
      icon: "File",
      children: [
        { id: "home", label: "Home.mdx", icon: "File" },
        { id: "pricing", label: "Pricing.mdx", icon: "File" },
      ],
    },
    {
      id: "blog",
      label: "Blog",
      icon: "Script",
      children: [
        { id: "notes", label: "Release notes.mdx", icon: "Script" },
        { id: "interview", label: "Interview.mdx", icon: "Script" },
      ],
    },
  ],
};

const ASSETS: TreeItem = {
  id: "assets",
  label: "Assets",
  icon: "Image",
  children: [
    {
      id: "images",
      label: "Images",
      icon: "Image",
      children: [
        { id: "logo", label: "logo.svg", icon: "Image" },
        { id: "hero", label: "hero.webp", icon: "Image" },
      ],
    },
    {
      id: "fonts",
      label: "Fonts",
      icon: "Code",
      children: [{ id: "inter", label: "Inter.woff2", icon: "Code" }],
    },
  ],
};

const SETTINGS: TreeItem = {
  id: "settings",
  label: "Settings",
  icon: "Settings",
  children: [
    { id: "theme", label: "theme.json", icon: "Code" },
    { id: "redirects", label: "redirects.csv", icon: "File" },
  ],
};

const README: TreeItem = { id: "readme", label: "README.md", icon: "File" };

/** The branch one knob marks unreachable — a branch, so it still shows a chevron. */
export const DISABLED_BRANCH = "assets";

const DEEP: TreeItem = {
  id: "archive",
  label: "Archive",
  icon: "Library",
  children: [
    {
      id: "year",
      label: "2025",
      icon: "Library",
      children: [
        {
          id: "quarter",
          label: "Q1",
          icon: "Library",
          children: [
            {
              id: "month",
              label: "March",
              icon: "Library",
              children: [
                {
                  id: "week",
                  label: "Week 1",
                  icon: "Library",
                  children: [{ id: "minutes", label: "notes.md", icon: "Script" }],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const WIDE_FILES = [
  "index.html",
  "site.css",
  "main.js",
  "logo.svg",
  "favicon.ico",
  "CNAME",
  "robots.txt",
  "sitemap.xml",
  "404.html",
];

const WIDE: TreeItem[] = WIDE_FILES.map((label, index) => ({
  id: `file-${index}`,
  label,
  icon: "File",
}));

export const TREE_DATASETS = ["full", "deep", "wide", "single", "none"] as const;
export type TreeDatasetName = (typeof TREE_DATASETS)[number];

const datasetOf = (name: string): TreeItem[] => {
  switch (name) {
    case "deep":
      return [DEEP];
    case "wide":
      return WIDE.map((item) => ({ ...item }));
    case "single":
      return [CONTENT];
    case "none":
      return [];
    default:
      return [CONTENT, ASSETS, SETTINGS, README];
  }
};

/* ── walking the data (the same shapes the component derives, computed here for the
 *    reader's benefit: what to say, what to seed, what a filter keeps) ────────────── */

type Walk = { node: TreeItem; depth: number };

const walk = (items: TreeItem[], depth = 0, out: Walk[] = []): Walk[] => {
  for (const node of items) {
    out.push({ node, depth });
    if (node.children?.length) walk(node.children, depth + 1, out);
  }
  return out;
};

const isBranch = (node: TreeItem): boolean => Boolean(node.children?.length);

/** Ids in tree order — `all`, `branches` (anything with children) or `leaves`. */
export const idsOfKind = (dataset: string, kind: "all" | "branches" | "leaves"): string[] =>
  walk(datasetOf(dataset))
    .filter((entry) =>
      kind === "all" ? true : kind === "branches" ? isBranch(entry.node) : !isBranch(entry.node),
    )
    .map((entry) => entry.node.id);

/** Labels in tree order, for asserting the DOM against the data it was handed. */
export const labelsOfKind = (dataset: string, kind: "all" | "branches" | "leaves"): string[] =>
  walk(datasetOf(dataset))
    .filter((entry) =>
      kind === "all" ? true : kind === "branches" ? isBranch(entry.node) : !isBranch(entry.node),
    )
    .map((entry) => entry.node.label);

export type TreeCounts = {
  roots: number;
  branches: number;
  leaves: number;
  rows: number;
  deepest: number;
};

export const countsOf = (dataset: string): TreeCounts => {
  const entries = walk(datasetOf(dataset));
  return {
    roots: datasetOf(dataset).length,
    branches: entries.filter((entry) => isBranch(entry.node)).length,
    leaves: entries.filter((entry) => !isBranch(entry.node)).length,
    rows: entries.length,
    deepest: entries.reduce((best, entry) => Math.max(best, entry.depth + 1), 0),
  };
};

/* ── the filter, matching the component's own rule: case-insensitive substring on the
 *    label, and a branch stays when anything below it matches ─────────────────────── */

/** Ids the filter keeps — `null` when the filter is blank and therefore inactive. */
export const keptIdsOf = (dataset: string, filter: string): Set<string> | null => {
  const needle = filter.trim().toLowerCase();
  if (!needle.length) return null;
  const kept = new Set<string>();
  const scan = (node: TreeItem): boolean => {
    const self = node.label.toLowerCase().includes(needle);
    let below = false;
    for (const child of node.children ?? []) {
      if (scan(child)) below = true;
    }
    if (self || below) kept.add(node.id);
    return self || below;
  };
  for (const item of datasetOf(dataset)) scan(item);
  return kept;
};

/** How many rows a filter leaves standing — used to tell an empty result from no filter. */
export const keptRowCount = (dataset: string, filter: string): number => {
  const kept = keptIdsOf(dataset, filter);
  if (!kept) return countsOf(dataset).rows;
  return walk(datasetOf(dataset)).filter((entry) => kept.has(entry.node.id)).length;
};

/* ── the items the preview is handed ─────────────────────────────────────────────── */

export type ItemsOptions = { icons: boolean; disabledBranch: boolean };

/** A copy of the dataset with the knobs applied — icons live in the data, so the knobs
 *  that change them change the data, and the printed snippet carries the same copy. */
export const itemsOf = (dataset: string, options: ItemsOptions): TreeItem[] => {
  const build = (node: TreeItem): TreeItem => {
    const next: TreeItem = { id: node.id, label: node.label };
    if (options.icons && node.icon) next.icon = node.icon;
    if (options.disabledBranch && node.id === DISABLED_BRANCH) next.disabled = true;
    if (node.children?.length) next.children = node.children.map(build);
    return next;
  };
  return datasetOf(dataset).map(build);
};

const literalOf = (node: TreeItem, depth: number): string => {
  const pad = "  ".repeat(depth);
  const bits: string[] = [`id: "${node.id}"`, `label: "${node.label}"`];
  if (node.icon) bits.push(`icon: "${node.icon}"`);
  if (node.disabled) bits.push("disabled: true");
  if (node.children?.length) {
    const kids = node.children.map((child) => literalOf(child, depth + 2)).join(",\n");
    return `${pad}{ ${bits.join(", ")}, children: [\n${kids},\n${pad}] }`;
  }
  return `${pad}{ ${bits.join(", ")} }`;
};

export const itemsLiteral = (dataset: string, options: ItemsOptions): string => {
  const items = itemsOf(dataset, options);
  if (!items.length) return "[]";
  return `[\n${items.map((node) => literalOf(node, 1)).join(",\n")},\n]`;
};

/** The one-line note above the literal, so the snippet says what it is looking at. */
export const itemsNote = (dataset: string, options: ItemsOptions): string => {
  const counts = countsOf(dataset);
  if (counts.rows === 0) return "An empty list: nothing to walk, nothing to select.";
  const parts = [
    `${counts.roots} ${counts.roots === 1 ? "root" : "roots"}`,
    `${counts.branches} ${counts.branches === 1 ? "branch" : "branches"}`,
    `${counts.leaves} ${counts.leaves === 1 ? "file" : "files"}`,
    `up to ${counts.deepest} ${counts.deepest === 1 ? "level" : "levels"} deep`,
  ];
  if (!options.icons) parts.push("no icons");
  if (options.disabledBranch) parts.push(`"${DISABLED_BRANCH}" is disabled`);
  return `A site export — ${parts.join(", ")}.`;
};

/* ── the seeds: what the page hands over as already open / already chosen ────────── */

export const seedExpandedIds = (dataset: string, mode: string): string[] => {
  if (mode === "roots") return datasetOf(dataset).filter(isBranch).map((node) => node.id);
  if (mode === "all") return idsOfKind(dataset, "branches");
  return [];
};

/** Chosen files under one branch, so the branch itself can read as checked without
 *  its own id ever entering the value. */
export const seedSelectedIds = (dataset: string, mode: string): string[] => {
  if (mode === "one") {
    const first = idsOfKind(dataset, "leaves")[0];
    return first ? [first] : [];
  }
  if (mode === "branch") {
    const kept = new Set<string>();
    const collect = (node: TreeItem): void => {
      kept.add(node.id);
      for (const child of node.children ?? []) collect(child);
    };
    const target = datasetOf(dataset).find(isBranch);
    if (!target) return [];
    collect(target);
    return [...kept].filter((id) => !idsOfKind(dataset, "branches").includes(id));
  }
  return [];
};

/* ── state readers — raw, one per knob ───────────────────────────────────────────── */

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flagOf = (state: PlaygroundState, id: string): boolean => state[id] === true;

export const datasetNameOf = (state: PlaygroundState): string =>
  String(state.dataset ?? "full");
export const iconsOnOf = (state: PlaygroundState): boolean => flagOf(state, "showIcons");
export const disabledBranchOf = (state: PlaygroundState): boolean =>
  flagOf(state, "disabledBranch");
export const selectionModeOf = (state: PlaygroundState): string =>
  String(state.selectionMode ?? "none");
export const sizeOf = (state: PlaygroundState): string => String(state.size ?? "md");
export const toneOf = (state: PlaygroundState): string => String(state.tone ?? "blue");
export const filterOf = (state: PlaygroundState): string => textOf(state, "filter");
export const ariaLabelOf = (state: PlaygroundState): string => textOf(state, "ariaLabel");
export const emptyMessageOf = (state: PlaygroundState): string =>
  textOf(state, "emptyMessage");
export const startExpandedOf = (state: PlaygroundState): string =>
  String(state.startExpanded ?? "none");
export const startSelectedOf = (state: PlaygroundState): string =>
  String(state.startSelected ?? "none");

/** The items as the preview should receive them right now. */
export const itemsForState = (state: PlaygroundState): TreeItem[] =>
  itemsOf(datasetNameOf(state), {
    icons: iconsOnOf(state),
    disabledBranch: disabledBranchOf(state),
  });

/** True when the tree currently draws no rows at all — nothing handed over, or a filter
 *  that matches nothing. Both land in the same branch of the component. */
export const drawsNothing = (state: PlaygroundState): boolean => {
  const dataset = datasetNameOf(state);
  if (countsOf(dataset).rows === 0) return true;
  const filter = filterOf(state);
  return filter.trim().length > 0 && keptRowCount(dataset, filter) === 0;
};

/* ── DOM readers, shared by the stage's write-back and the preview test ──────────── */

const elements = (root: HTMLElement, selector: string): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(selector));

export const containerOf = (root: HTMLElement): HTMLElement | null =>
  root.querySelector<HTMLElement>(SELECTORS.container);

export const rowsIn = (root: HTMLElement): HTMLElement[] => elements(root, SELECTORS.row);
export const groupsIn = (root: HTMLElement): HTMLElement[] => elements(root, SELECTORS.group);
export const chevronsIn = (root: HTMLElement): HTMLElement[] => elements(root, SELECTORS.chevron);
export const boxesIn = (root: HTMLElement): HTMLElement[] => elements(root, SELECTORS.checkbox);

export const rowIdOf = (row: HTMLElement): string => row.dataset.treeId ?? "";
export const rowLabelOf = (row: HTMLElement): string =>
  row.querySelector(SELECTORS.label)?.textContent ?? "";
export const levelOf = (row: HTMLElement): number => Number(row.getAttribute("aria-level") ?? 0);
export const expandedOf = (row: HTMLElement): string | null =>
  row.getAttribute("aria-expanded");
export const selectedOf = (row: HTMLElement): string | null =>
  row.getAttribute("aria-selected");
export const checkedOf = (row: HTMLElement): string | null => row.getAttribute("aria-checked");
export const disabledOf = (row: HTMLElement): string | null => row.getAttribute("aria-disabled");
export const tabIndexOf = (row: HTMLElement): number => Number(row.getAttribute("tabindex") ?? -1);
export const padLeftOf = (row: HTMLElement): string => row.style.paddingLeft;
export const chevronTurnedOf = (row: HTMLElement): boolean =>
  Boolean(row.querySelector('span[class*="rotate-90"]'));

/** What the empty tree says, or `""` when it says nothing at all. */
export const emptyWordsOf = (root: HTMLElement): string => {
  const container = containerOf(root);
  if (!container || rowsIn(root).length) return "";
  return (container.textContent ?? "").trim();
};

/** Rows in tree order as `label(level)` — one string to assert an whole rendering with. */
export const drawnShapeOf = (root: HTMLElement): string[] =>
  rowsIn(root).map((row) => `${rowLabelOf(row)}@${levelOf(row)}`);

/* ──────────────────────────────────────────────────────────────────────────────────
 * The API tables. Types and defaults are read off the component's own signature in
 * react/src/components/Tree.tsx; the descriptions say what the prop does, and what
 * actually happens when a page sets it.
 * ────────────────────────────────────────────────────────────────────────────── */

/** One row of an API table. `PropsTable` takes these; the page never edits them. */
export type PropRow = {
  name: string;
  type: string;
  default?: string;
  description: string;
};

export const TREE_PROPS: PropRow[] = [
  {
    name: "items",
    type: "TreeItem[]",
    description:
      "The only required prop, and the whole shape of the tree: the nesting is the hierarchy, so nothing declares levels, and every &quot;id&quot; has to be unique because selection, expansion and the keyboard all address rows by it.",
  },
  {
    name: "selectionMode",
    type: "TreeSelectionMode",
    default: "&quot;none&quot;",
    description:
      "&quot;none&quot;, &quot;single&quot;, &quot;multiple&quot; or &quot;checkbox&quot;. In &quot;none&quot; a row click does nothing at all and Enter and Space are dead; &quot;single&quot; replaces rather than toggles, so clicking the same row twice keeps it selected; &quot;multiple&quot; adds and removes without a modifier; &quot;checkbox&quot; publishes &quot;aria-checked&quot; instead of &quot;aria-selected&quot; and derives a branch&rsquo;s state from its files.",
  },
  {
    name: "selectedIds",
    type: "string[]",
    description:
      "The controlled selection. Pass it and the tree stops keeping a selection of its own: clicks only report through &quot;onSelectionChange&quot;, so a page that passes this and ignores that callback has an unclickable tree.",
  },
  {
    name: "defaultSelectedIds",
    type: "string[]",
    default: "[]",
    description:
      "The opening selection for the uncontrolled tree, read once on first render. Under &quot;checkbox&quot; it seeds the derived look too — a branch whose files are all listed reads as checked although its own id is nowhere in the value.",
  },
  {
    name: "onSelectionChange",
    type: "(ids: string[]) =&gt; void",
    description:
      "Called with the full new list after every row click and after Enter or Space on the focused row. It never fires in &quot;none&quot; mode, and a branch&rsquo;s id only appears if the page actually chose that branch.",
  },
  {
    name: "expandedIds",
    type: "string[]",
    description:
      "The controlled set of open branches. While it is present the arrows and the chevron only report — the tree never opens or shuts a branch by itself.",
  },
  {
    name: "defaultExpandedIds",
    type: "string[]",
    default: "[]",
    description:
      "Which branches start open for the uncontrolled tree. Names for a leaf are harmless but pointless: a row without children is never expanded and shows no chevron.",
  },
  {
    name: "onExpandedChange",
    type: "(ids: string[]) =&gt; void",
    description:
      "The full new set of open branches after a chevron click or an arrow key. Left alone, the tree keeps this list in its own state.",
  },
  {
    name: "onToggle",
    type: "(node: TreeItem, expanded: boolean) =&gt; void",
    description:
      "The single-node view of the same event — the row that moved and where it went. Handy for logging a fold; a page keeping a set of ids wants &quot;onExpandedChange&quot; instead.",
  },
  {
    name: "onActivate",
    type: "(node: TreeItem) =&gt; void",
    description:
      "Activation, reported only: the row&rsquo;s double-click and Enter over the focused row both fire it, and the tree itself does nothing in response — rows move nobody. Space stays pure selection, so a keyboard user always keeps a gesture that only chooses. This is the seam &quot;FileTree&quot; builds its folder-entering on.",
  },
  {
    name: "rowClickToggles",
    type: "boolean",
    default: "false",
    description:
      "A folder row&rsquo;s click opens or shuts it as well as selecting it — the click-to-browse-down gesture. The second click of a quick pair on the same row is not a new click: the choice stays as the first click left it and the fold flip is undone, so a double-click leaves the row exactly as it was found. The chevron is untouched either way, still expand-only.",
  },
  {
    name: "filter",
    type: "string",
    description:
      "A case-insensitive substring match against labels, kept while it is non-blank. A branch survives because something below it matches, and a kept row is open exactly when the filter kept a row under it — one that survived on its own label alone is drawn as a plain row, with no chevron and no &quot;aria-expanded&quot; at all. Because every kept row is re-numbered, a filter also changes what &quot;aria-setsize&quot; and &quot;aria-posinset&quot; report.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: "&quot;blue&quot;",
    description:
      "The hue behind a selected row, a ticked box and a selected row&rsquo;s icon. It is interpolated into class names, so it has to be a real hue: there is no &quot;none&quot; here, and the focus ring stays neutral regardless.",
  },
  {
    name: "size",
    type: "TreeSize",
    default: "&quot;md&quot;",
    description:
      "&quot;md&quot; rows are 36 px tall on a 14 px type with 20 px of indent per level; &quot;sm&quot; rows are 32 px on 12 px type with 16 px. The indent is inline padding on the row, so a level is a number of pixels, not a class.",
  },
  {
    name: "variant",
    type: "TreeRowVariant",
    default: "&quot;soft&quot;",
    description:
      "How a chosen row wears the tone — and what an unchosen row does under the pointer. &quot;soft&quot; paints the row a pale wash of the tone carrying the tone&rsquo;s deep ink; &quot;solid&quot; fills it at the tone&rsquo;s glyph step with the kit&rsquo;s inverted ink, the way a filled glyph wears its color. Unchosen rows answer hover with the same tone either way: a paler wash under &quot;soft&quot;, a half-tone preview under &quot;solid&quot;. Under &quot;solid&quot; a ticked box flips to a white disc carrying the tone as ink, so it never vanishes into its own bar. The neutral tone keeps its own grey ladder in either wear.",
  },
  {
    name: "tagPlacement",
    type: "TreeTagPlacement",
    default: "&quot;trailing&quot;",
    description:
      "Where a row&rsquo;s &quot;trailing&quot; pills wear, decided once for the whole tree. &quot;trailing&quot; keeps them on the name&rsquo;s line, right-aligned, so the truncating label gives up its letters first; &quot;below&quot; hands the name the whole first line and puts the same pills on a second line under it, in a strip that scrolls sideways instead of wrapping — no tab stop, no wheel hijack, and a fade only on the edge with content behind it. A row with no tags is one line high either way.",
  },
  {
    name: "emptyMessage",
    type: "ReactNode",
    description:
      "The only words an empty tree is allowed to say, and there is no default: with no items — or a filter that matches nothing — and no message, the component renders a &quot;role&quot;=&quot;tree&quot; region holding nothing at all. The message goes in as a plain line of text; no live region announces it.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The accessible name of the &quot;role&quot;=&quot;tree&quot; container. In dev a missing one earns a console warning from the kit&rsquo;s a11y check, and a screen reader lands on an unnamed tree group either way; each row names itself from its label, so the container is the one name the page owes. There is no default — the playground starts it filled with its own words so the preview is never an unnamed region, and the snippet prints what the reader left there.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Extra classes on the container, which is a flex column that fills its parent&rsquo;s width. Rows are full-width children of it, so the usual trick is a max-width and a border on this element.",
  },
];

/** The shape of one entry of `items`, for the second API table. */
export const TREE_ITEM_PROPS: PropRow[] = [
  {
    name: "id",
    type: "string",
    description:
      "How selection, expansion and the keyboard address the row. It has to be unique across the whole tree, not just among siblings, and it has to be stable — an id that changes between renders is a row that forgets it was open.",
  },
  {
    name: "label",
    type: "string",
    description:
      "The text of the row, truncated with an ellipsis when the container is narrow. It is also the row&rsquo;s accessible name and the only thing the filter looks at.",
  },
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "A registry name or an element, drawn before the label. It carries no text and is not announced — a row is named by its label alone — so an icon that means something has to be repeated in the label.",
  },
  {
    name: "children",
    type: "TreeItem[]",
    description:
      "The rows below this one. An empty array is not a leaf in the eyes of the tree: what counts is a non-empty list, so a branch with no children gets neither chevron nor &quot;aria-expanded&quot;.",
  },
  {
    name: "disabled",
    type: "boolean",
    description:
      "A row that cannot be reached: it fades to half opacity, takes &quot;cursor-not-allowed&quot; and &quot;aria-disabled&quot;, ignores clicks and Enter and Space, and the arrow keys step straight over it. It keeps its chevron, so a disabled branch can still look openable and refuse.",
  },
  {
    name: "trailing",
    type: "TreeTag[]",
    description:
      "The pills a row wears — the git-panel vocabulary: a &quot;modified&quot; badge, a &quot;+1&quot; / &quot;−1&quot; pair. Where they wear is the tree&rsquo;s &quot;tagPlacement&quot; to say: right-aligned on the name&rsquo;s line by default, where the truncating label pushes them to the row&rsquo;s edge and a row that runs out of room loses name letters, not state letters; or on a second line under the name, where the name keeps the whole first line and the pills scroll sideways. Either way they are decoration — the filter never reads them and the row&rsquo;s accessible name stays the bare label.",
  },
];

/** The shape of one entry of `trailing`, for the third API table. */
export const TREE_TAG_PROPS: PropRow[] = [
  {
    name: "label",
    type: "string",
    description:
      "The pill&rsquo;s words — &quot;modified&quot;, &quot;+1&quot;, &quot;new&quot;. Short ones read best; a pill never truncates, so a long word decides when the row&rsquo;s name starts losing letters.",
  },
  {
    name: "tone",
    type: '"green" | "red" | "amber" | "blue" | "neutral"',
    default: '"neutral"',
    description:
      "The pill&rsquo;s colour pair — light background and deepened text, with a dark-mode sibling for each. What each colour means belongs to the page: the kit only says the same tone means the same thing.",
  },
  {
    name: "title",
    type: "string",
    description:
      "Hover tooltip for the pill — the place for the words a two-letter pill cannot hold (&quot;Modified in working tree&quot;).",
  },
];
