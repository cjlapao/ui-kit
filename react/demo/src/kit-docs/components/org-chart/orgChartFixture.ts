import type { OrgChartNode } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/* ──────────────────────────────────────────────────────────────────────────────────
 * Everything the Organization Chart page knows about the component, in one file: the
 * data the chart is handed, the knobs read out of the playground state, the DOM readers
 * the stage and the preview test share, and the three API tables.
 *
 * The rule the whole file obeys: a reader reads what is there. A control emptied by the
 * reader means the prop is absent, so the corresponding key is missing from the props the
 * preview is handed and from the printed snippet — never a stand-in value.
 * ────────────────────────────────────────────────────────────────────────────── */

/** Class on the stage wrapper, so a test can find its own preview and nothing else. */
export const STAGE_CLASS = "kit-docs-org-chart-stage";
/** Attribute on the element that holds the rendered chart. */
export const ROOT_ATTR = "data-org-chart-root";
/** Attribute on the hidden spans the stage writes its findings into. */
export const REPORT_ATTR = "data-report";
/** Attribute on the line written above the rendered chart. */
export const CAPTION_ATTR = "data-stage-caption";

export const CHART_REPORT = "chart";
export const SELECT_REPORT = "selection";
export const KEYBOARD_REPORT = "keyboard";

/** Structural selectors — the chart publishes roles, not kit-* classes. */
export const SELECTORS = {
  container: '[role="tree"]',
  card: '[role="treeitem"]',
  group: '[role="group"]',
  toggle: "button[aria-expanded]",
  checkbox: 'span[class*="place-items-center"][class*="border"]',
  badge: 'span[class*="min-w-3.5"]',
  label: "span.truncate",
  connector: 'div[aria-hidden="true"]',
} as const;

/* ──────────────────────────────────────────────────────────────────────────────────
 * The data. A company, because the shape is the point: one root at the top, a level
 * under it, elbow lines between them. The labels are real enough to read and unique
 * enough that a test can ask for one card by name.
 * ────────────────────────────────────────────────────────────────────────────── */

const FULL: OrgChartNode[] = [
  {
    id: "ceo",
    label: "Dana Whitfield",
    description: "Chief Executive",
    icon: "Users",
    children: [
      {
        id: "eng",
        label: "Engineering",
        description: "18 people",
        icon: "Code",
        children: [
          {
            id: "platform",
            label: "Platform",
            description: "6 people",
            icon: "Shield",
            children: [
              { id: "ada", label: "Ada Lovelace", description: "APIs", icon: "User" },
              { id: "grace", label: "Grace Hopper", description: "Infrastructure", icon: "User" },
            ],
          },
          {
            id: "apps",
            label: "Applications",
            description: "7 people",
            icon: "Globe",
            children: [
              { id: "alan", label: "Alan Turing", description: "Web", icon: "User" },
              {
                id: "margaret",
                label: "Margaret Hamilton",
                description: "Releases",
                icon: "User",
              },
            ],
          },
        ],
      },
      {
        id: "design",
        label: "Design",
        description: "5 people",
        icon: "Star",
        children: [
          { id: "dieter", label: "Dieter Rams", description: "Product", icon: "User" },
          { id: "susan", label: "Susan Kare", description: "Brand", icon: "User" },
        ],
      },
      {
        id: "ops",
        label: "Operations",
        description: "9 people",
        icon: "Settings",
        children: [
          { id: "office", label: "Office manager", description: "Facilities", icon: "User" },
        ],
      },
    ],
  },
];

/** One chain, six levels deep — the shape that makes the horizontal scroll appear. */
const DEEP: OrgChartNode[] = [
  {
    id: "ceo",
    label: "Dana Whitfield",
    description: "Chief Executive",
    icon: "Users",
    children: [
      {
        id: "coo",
        label: "Sam Okafor",
        description: "Chief Operating",
        icon: "Shield",
        children: [
          {
            id: "vp",
            label: "Priya Raman",
            description: "VP Infrastructure",
            icon: "Globe",
            children: [
              {
                id: "director",
                label: "Noah Berg",
                description: "Director of Platforms",
                icon: "Code",
                children: [
                  {
                    id: "lead",
                    label: "Iris Lindqvist",
                    description: "Team lead",
                    icon: "Star",
                    children: [
                      { id: "senior", label: "Kai Meyer", description: "Senior engineer", icon: "User" },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

/** Nine cards in one row: wider than any stage, which is what `overflow-x-auto` is for. */
const WIDE: OrgChartNode[] = [
  {
    id: "partner",
    label: "Founding partner",
    description: "A studio of ten",
    icon: "Users",
    children: [
      { id: "p1", label: "Amara Diallo", description: "Research", icon: "User" },
      { id: "p2", label: "Ben Ortiz", description: "Strategy", icon: "User" },
      { id: "p3", label: "Chen Wei", description: "Data", icon: "User" },
      { id: "p4", label: "Dara Quinn", description: "Content", icon: "User" },
      { id: "p5", label: "Efe Nwosu", description: "Support", icon: "User" },
      { id: "p6", label: "Farid Aziz", description: "Finance", icon: "User" },
      { id: "p7", label: "Greta Solm", description: "Legal", icon: "User" },
      { id: "p8", label: "Hugo Paredes", description: "Sales", icon: "User" },
      { id: "p9", label: "Ines Marchetti", description: "People", icon: "User" },
    ],
  },
];

/** A chart of one card: no branch, so no toggle anywhere. */
const SINGLE: OrgChartNode[] = [
  { id: "solo", label: "Freelance designer", description: "One-person studio", icon: "User" },
];

/** The id that can be marked unreachable, and nothing else carries `disabled`. */
export const DISABLED_BRANCH = "design";

export type ItemsOptions = {
  icons: boolean;
  descriptions: boolean;
  disabledBranch: boolean;
};

const DATASETS: Record<string, OrgChartNode[]> = {
  full: FULL,
  deep: DEEP,
  wide: WIDE,
  single: SINGLE,
  none: [],
};

export const ORG_DATASETS = ["full", "deep", "wide", "single", "none"] as const;

const datasetOf = (dataset: string): OrgChartNode[] => DATASETS[dataset] ?? DATASETS.none;

const isBranch = (node: OrgChartNode): boolean => Boolean(node.children?.length);

const walk = (list: OrgChartNode[], visit: (node: OrgChartNode) => void): void => {
  for (const node of list) {
    visit(node);
    if (node.children?.length) walk(node.children, visit);
  }
};

/* ── counting, so the stage can say how much it drew ─────────────────────────────── */

export type Counts = {
  roots: number;
  branches: number;
  leaves: number;
  rows: number;
  deepest: number;
};

export const countsOf = (dataset: string): Counts => {
  const counts: Counts = { roots: 0, branches: 0, leaves: 0, rows: 0, deepest: 0 };
  const depth = (list: OrgChartNode[], level: number): void => {
    for (const node of list) {
      counts.rows += 1;
      counts.deepest = Math.max(counts.deepest, level);
      if (isBranch(node)) {
        counts.branches += 1;
        depth(node.children ?? [], level + 1);
      } else {
        counts.leaves += 1;
      }
    }
  };
  const roots = datasetOf(dataset);
  counts.roots = roots.length;
  depth(roots, 1);
  return counts;
};

export const idsOfKind = (dataset: string, kind: "all" | "branches" | "leaves"): string[] => {
  const ids: string[] = [];
  walk(datasetOf(dataset), (node) => {
    if (kind === "all") ids.push(node.id);
    else if (kind === "branches" && isBranch(node)) ids.push(node.id);
    else if (kind === "leaves" && !isBranch(node)) ids.push(node.id);
  });
  return ids;
};

export const labelsOfKind = (dataset: string, kind: "all" | "branches" | "leaves"): string[] => {
  const wanted = new Set(idsOfKind(dataset, kind));
  const labels: string[] = [];
  walk(datasetOf(dataset), (node) => {
    if (wanted.has(node.id)) labels.push(node.label);
  });
  return labels;
};

/** Every id strictly below one node, in tree order — what a checkbox click cascades over. */
export const descendantsOf = (dataset: string, id: string): string[] => {
  const found: string[] = [];
  const collect = (list: OrgChartNode[]): void => {
    for (const node of list) {
      found.push(node.id);
      if (node.children?.length) collect(node.children);
    }
  };
  const hunt = (list: OrgChartNode[]): void => {
    for (const node of list) {
      if (node.id === id) {
        collect(node.children ?? []);
        return;
      }
      if (node.children?.length) hunt(node.children);
    }
  };
  hunt(datasetOf(dataset));
  return found;
};

/* ── the nodes, built from the knobs that change the data itself ──────────────────
 *  Icons, the second line and the unreachable branch are properties of the data, not of
 *  the component, so the controls that change them change the data — and the printed
 *  snippet carries the same copy. */
export const nodesOf = (dataset: string, options: ItemsOptions): OrgChartNode[] => {
  const build = (node: OrgChartNode): OrgChartNode => {
    const next: OrgChartNode = { id: node.id, label: node.label };
    if (options.descriptions && node.description) next.description = node.description;
    if (options.icons && node.icon) next.icon = node.icon;
    if (options.disabledBranch && node.id === DISABLED_BRANCH) next.disabled = true;
    if (node.children?.length) next.children = node.children.map(build);
    return next;
  };
  return datasetOf(dataset).map(build);
};

const literalOf = (node: OrgChartNode, depth: number): string => {
  const pad = "  ".repeat(depth);
  const bits: string[] = [`id: "${node.id}"`, `label: "${node.label}"`];
  if (node.icon) bits.push(`icon: "${node.icon}"`);
  if (node.description) bits.push(`description: "${node.description}"`);
  if (node.disabled) bits.push("disabled: true");
  if (node.children?.length) {
    const kids = node.children.map((child) => literalOf(child, depth + 2)).join(",\n");
    return `${pad}{ ${bits.join(", ")}, children: [\n${kids},\n${pad}] }`;
  }
  return `${pad}{ ${bits.join(", ")} }`;
};

export const nodesLiteral = (dataset: string, options: ItemsOptions): string => {
  const nodes = nodesOf(dataset, options);
  if (!nodes.length) return "[]";
  return `[\n${nodes.map((node) => literalOf(node, 1)).join(",\n")},\n]`;
};

/** The one-line note above the literal, so the snippet says what it is looking at. */
export const nodesNote = (dataset: string, options: ItemsOptions): string => {
  const counts = countsOf(dataset);
  if (counts.rows === 0) return "No org at all: the chart has nothing to draw.";
  const parts = [
    `${counts.roots} ${counts.roots === 1 ? "root" : "roots"}`,
    `${counts.branches} ${counts.branches === 1 ? "branch" : "branches"}`,
    `${counts.leaves} ${counts.leaves === 1 ? "report" : "reports"}`,
    `up to ${counts.deepest} ${counts.deepest === 1 ? "level" : "levels"} deep`,
  ];
  if (!options.icons) parts.push("no icons");
  if (!options.descriptions) parts.push("no second line");
  if (options.disabledBranch) parts.push(`"${DISABLED_BRANCH}" is disabled`);
  return `A company chart — ${parts.join(", ")}.`;
};

/* ── the seeds: what the page hands over as already open / already chosen ────────── */

/** "all" is the component's own default — it prints no attribute at all. */
export const seedExpandedIds = (dataset: string, mode: string): string[] => {
  if (mode === "all") return idsOfKind(dataset, "branches");
  if (mode === "roots") return datasetOf(dataset).filter(isBranch).map((node) => node.id);
  return [];
};

/** Chosen reports under one branch, so the branch itself can read as filled without
 *  its own id ever entering the value. */
export const seedSelectedIds = (dataset: string, mode: string): string[] => {
  if (mode === "one") {
    const first = idsOfKind(dataset, "leaves")[0];
    return first ? [first] : [];
  }
  if (mode === "branch") {
    const target = datasetOf(dataset).find(isBranch);
    if (!target) return [];
    return descendantsOf(dataset, target.id).filter(
      (id) => !idsOfKind(dataset, "branches").includes(id),
    );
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
export const descriptionsOnOf = (state: PlaygroundState): boolean =>
  flagOf(state, "showDescriptions");
export const disabledBranchOf = (state: PlaygroundState): boolean =>
  flagOf(state, "disabledBranch");
export const collapsibleOffOf = (state: PlaygroundState): boolean =>
  state.collapsible === false;
export const customContentOf = (state: PlaygroundState): boolean => flagOf(state, "customContent");
export const selectionModeOf = (state: PlaygroundState): string =>
  String(state.selectionMode ?? "none");
export const toneOf = (state: PlaygroundState): string => String(state.tone ?? "blue");
export const ariaLabelOf = (state: PlaygroundState): string => textOf(state, "ariaLabel");
export const emptyMessageOf = (state: PlaygroundState): string =>
  textOf(state, "emptyMessage");
export const startExpandedOf = (state: PlaygroundState): string =>
  String(state.startExpanded ?? "all");
export const startSelectedOf = (state: PlaygroundState): string =>
  String(state.startSelected ?? "none");

/** The nodes as the preview should receive them right now. */
export const nodesForState = (state: PlaygroundState): OrgChartNode[] =>
  nodesOf(datasetNameOf(state), {
    icons: iconsOnOf(state),
    descriptions: descriptionsOnOf(state),
    disabledBranch: disabledBranchOf(state),
  });

/** Is the chart the component cannot draw at all — no nodes and no filter to blame? */
export const drawsNothing = (state: PlaygroundState): boolean =>
  countsOf(datasetNameOf(state)).rows === 0;

/* ── DOM readers — what the component actually published ─────────────────────────── */

const query = <T extends HTMLElement>(root: HTMLElement, selector: string): T[] =>
  Array.from(root.querySelectorAll<T>(selector));

export const containerOf = (root: HTMLElement): HTMLElement | null =>
  root.querySelector<HTMLElement>(SELECTORS.container);

export const cardsIn = (root: HTMLElement): HTMLElement[] =>
  query<HTMLElement>(root, SELECTORS.card);

export const groupsIn = (root: HTMLElement): HTMLElement[] =>
  query<HTMLElement>(root, SELECTORS.group);

export const togglesIn = (root: HTMLElement): HTMLButtonElement[] =>
  query<HTMLButtonElement>(root, SELECTORS.toggle);

export const boxesIn = (root: HTMLElement): HTMLElement[] =>
  query<HTMLElement>(root, SELECTORS.checkbox);

export const badgesIn = (root: HTMLElement): HTMLElement[] =>
  query<HTMLElement>(root, SELECTORS.badge);

export const connectorsIn = (root: HTMLElement): HTMLElement[] =>
  query<HTMLElement>(root, SELECTORS.connector);

export const cardIdOf = (card: HTMLElement): string => card.dataset.orgId ?? "";

export const cardLabelOf = (card: HTMLElement): string =>
  card.getAttribute("aria-label") ?? "";

export const levelOf = (card: HTMLElement): number =>
  Number(card.getAttribute("aria-level") ?? 0);

export const setsizeOf = (card: HTMLElement): string | null => card.getAttribute("aria-setsize");
export const posinsetOf = (card: HTMLElement): string | null => card.getAttribute("aria-posinset");
export const expandedOf = (card: HTMLElement): string | null =>
  card.getAttribute("aria-expanded");
export const selectedOf = (card: HTMLElement): string | null =>
  card.getAttribute("aria-selected");
export const checkedOf = (card: HTMLElement): string | null => card.getAttribute("aria-checked");
export const disabledOf = (card: HTMLElement): string | null => card.getAttribute("aria-disabled");
export const tabIndexOf = (card: HTMLElement): number => Number(card.getAttribute("tabindex"));
export const groupLabelOf = (group: HTMLElement): string | null =>
  group.getAttribute("aria-labelledby");

/** What the shut toggle says its branch holds — the count badge, or null when open. */
export const badgeOf = (card: HTMLElement): string | null =>
  card.querySelector<HTMLElement>(SELECTORS.badge)?.textContent ?? null;

/** The toggle's own accessible name, which the kit writes in English. */
export const toggleNameOf = (card: HTMLElement): string | null =>
  card.querySelector("button")?.getAttribute("aria-label") ?? null;

export const labelLinesOf = (card: HTMLElement): string[] =>
  query<HTMLElement>(card, SELECTORS.label).map((node) => node.textContent ?? "");

export const emptyWordsOf = (root: HTMLElement): string =>
  containerOf(root)?.textContent?.trim() ?? "";

/** `["Dana Whitfield@1", "Engineering@2", …]` — the chart as drawn, top down. */
export const drawnShapeOf = (root: HTMLElement): string[] =>
  cardsIn(root).map((card) => `${cardLabelOf(card)}@${levelOf(card)}`);

/* ── the API tables ──────────────────────────────────────────────────────────────── */

export type PropRow = {
  name: string;
  type: string;
  required?: boolean;
  default?: string;
  description: string;
};

export const ORG_PROPS: PropRow[] = [
  {
    name: "nodes",
    type: "OrgChartNode[]",
    required: true,
    description:
      "The hierarchy. The nesting is the whole shape — no prop declares a level or a width — and the top-level entries are the roots, which sit side by side in one centred row. Everything below a shut branch is not hidden: it is never rendered, connectors included.",
  },
  {
    name: "collapsible",
    type: "boolean",
    default: "true",
    description:
      "Whether a branch gets the round toggle on its bottom edge. The default is true; expansion is always driven by the expanded state either way, so at false the chart still honours an open list, still publishes &quot;aria-expanded&quot; on the card — and gives the reader no pointer way at all to shut a branch. Turning it off is a statement that the page owns the open list.",
  },
  {
    name: "expandedIds",
    type: "string[]",
    description:
      "Take the open list away. From then on a toggle click only reports through the callbacks: nothing moves unless the page writes the list back. Ids of branches only — a leaf in the list does nothing.",
  },
  {
    name: "defaultExpandedIds",
    type: "string[]",
    default: "every branch",
    description:
      "Where the chart starts with the page not watching. Left alone it is every branch, so an untouched chart arrives fully open and the reader&rsquo;s first act is usually to shut something; pass a shorter list, or an empty one, to start folded.",
  },
  {
    name: "onExpandedChange",
    type: "(ids: string[]) => void",
    description:
      "The whole open list after every toggle, controlled or not — the batch view, and the one to pair with expandedIds.",
  },
  {
    name: "onToggle",
    type: "(node: OrgChartNode, expanded: boolean) => void",
    description:
      "The same moment seen from one card: the node and whether it is now open. Fired after onExpandedChange, and only by the toggle — a card click that only selects never reaches it.",
  },
  {
    name: "selectionMode",
    type: '"none" | "single" | "multiple" | "checkbox"',
    default: '"none"',
    description:
      "What a card click means, and which attribute publishes it. In &quot;none&quot; a click is handled and does nothing; &quot;single&quot; replaces rather than toggles, so a second click cannot clear it; &quot;multiple&quot; adds and removes; &quot;checkbox&quot; swaps &quot;aria-selected&quot; for &quot;aria-checked&quot;, draws the box in the top-right corner, and cascades — clicking a branch writes its id and every descendant&rsquo;s in one go, and clears them the same way.",
  },
  {
    name: "selectedIds",
    type: "string[]",
    description:
      "The chosen ids, held by the page. While it is present the chart never writes its own selection, whatever the mode says.",
  },
  {
    name: "defaultSelectedIds",
    type: "string[]",
    default: "[]",
    description:
      "The starting selection for an uncontrolled chart. Branch ids are meaningful here — in checkbox mode a branch listed on its own reads as filled, and its descendants stay out of the list.",
  },
  {
    name: "onSelectionChange",
    type: "(ids: string[]) => void",
    description:
      "Every chosen id after a card click or Enter/Space, including the descendants a checkbox cascade just pulled in or pushed out.",
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"blue"',
    description:
      "The hue of a chosen card&rsquo;s border and wash, of the checkbox box, and of a chosen card&rsquo;s icon. It is one of the 21 theme hues, and the classes are built from it at render, so a hue outside the scale renders nothing.",
  },
  {
    name: "renderNode",
    type: "(context: OrgChartRenderContext) => ReactNode",
    description:
      "Replaces the icon, the label and the second line — and only those. The card, its roles and states, the corner checkbox and the toggle are still the component&rsquo;s, so a custom card cannot accidentally lose its accessibility.",
  },
  {
    name: "emptyMessage",
    type: "ReactNode",
    description:
      "What to say when nodes is empty. It lands in a centred line of text inside the same &quot;role&quot;=&quot;tree&quot; container; with no message the container renders with nothing inside it, and no live region announces the difference.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "The accessible name of the &quot;role&quot;=&quot;tree&quot; container. Every card already names itself from its label, so this is the one name the page owes and nothing warns you when it is missing — the kit&rsquo;s dev-time a11y check does not run here, and a screen reader simply lands on an unnamed group. The playground starts it filled so the preview is never nameless.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Appended to the scrolling container, which is the element carrying &quot;overflow-x-auto&quot; — so a chart wider than its box scrolls here, and a caller&rsquo;s own padding goes on this element rather than on a card.",
  },
];

export const ORG_NODE_PROPS: PropRow[] = [
  {
    name: "id",
    type: "string",
    required: true,
    description:
      "Unique across the whole chart, not just among siblings: it is what the open list, the selection and a cascade all speak.",
  },
  {
    name: "label",
    type: "string",
    required: true,
    description:
      "The card&rsquo;s one line of weight, and the source of its &quot;aria-label&quot;. It is truncated at the card&rsquo;s own width rather than wrapped, so a long or translated title loses its tail rather than growing the row.",
  },
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "A registry name, or an element of your own. Absent means no icon line at all — the card does not reserve space for one. A chosen card tints it with the tone.",
  },
  {
    name: "description",
    type: "string",
    description:
      "The quieter second line under the label, for the role under a name or the headcount under a department. Truncated like the label, and skipped entirely when empty.",
  },
  {
    name: "children",
    type: "OrgChartNode[]",
    description:
      "What makes a card a branch. An empty array is not a branch: no toggle, no elbow lines, no &quot;aria-expanded&quot;, exactly as a leaf. Children render inside a &quot;role&quot;=&quot;group&quot; labelled by the parent card.",
  },
  {
    name: "disabled",
    type: "boolean",
    description:
      "Reads as unreachable: &quot;aria-disabled&quot;, a not-allowed cursor at half opacity, out of the tab order, and both the card click and Enter/Space return before doing anything. The toggle keeps its drawing and refuses too — but the branch stays open if the open list says so, because that list is the page&rsquo;s business.",
  },
];

export const ORG_CONTEXT_PROPS: PropRow[] = [
  {
    name: "node",
    type: "OrgChartNode",
    description: "The very node being drawn, so a custom card can read its own fields.",
  },
  {
    name: "level",
    type: "number",
    description:
      "1-based depth, the same number the card carries in &quot;aria-level&quot; — a chart of one root starts at 1, not 0.",
  },
  {
    name: "selected",
    type: "boolean",
    description:
      "Whether the card reads as chosen. In checkbox mode it is the derived answer — the branch counts as chosen when its whole subtree does — which is why the card&rsquo;s border and this flag never disagree.",
  },
  {
    name: "expanded",
    type: "boolean",
    description:
      "Whether the branch is open. False for a leaf, always, and the toggle next door is rendered from the same value.",
  },
  {
    name: "hasChildren",
    type: "boolean",
    description:
      "Whether anything lives under this node — the flag to branch your own drawing on, instead of guessing from node.children.",
  },
];
