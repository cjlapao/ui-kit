/**
 * Everything the Network Graph page knows about `NetworkGraph` that is not a
 * knob: what the rendered document has to say about itself, the keys the canvas
 * really answers to, the strings that come from the catalog, the blocks of
 * source the page quotes, and the rows of the three prop tables.
 *
 * Every fact here was read out of `react/src/components/NetworkGraph/` — the
 * component, its model and its canvas hook — or out of the DOM the component
 * produces. Nothing here is a claim about what a graph "should" do.
 */
import type { KeyboardBinding, PropDoc } from "../../shared/A11ySections";
import { communities, makeNetwork } from "./data";

/* --------------------------------------------------------------- attributes */

export const ROOT_ATTR = "data-kit-docs-network-graph";
export const STAGE_ATTR = "data-kit-docs-network-graph-stage";
export const CAPTION_ATTR = "data-kit-docs-network-graph-caption";
export const FACT_ATTR = "data-kit-docs-network-graph-fact";
export const HINT_ATTR = "data-kit-docs-network-graph-hint";
/**
 * The shell prints the page's sentence under the control column, away from the
 * stage; this marks the paragraph that carries it so a test can tell the two
 * sentences apart instead of guessing from their class names.
 */
export const PANEL_HINT_ATTR = "data-kit-docs-network-graph-panel-hint";

/** Marks the frame the graph is standing in, so a test can tell frame from content. */
export const STAGE_CLASS = "kit-docs-network-graph-stage";

export const CANVAS_SELECTOR = "canvas";
export const GROUP_SELECTOR = '[role="group"]';
export const LIVE_SELECTOR = '[role="status"][aria-live="polite"]';
export const FIELDSET_SELECTOR = "fieldset";

/* ------------------------------------------------------------------ fixture */

/** The node counts the reader can pick. They are the demo's, not the kit's. */
export const NODE_COUNTS = [60, 180, 2000] as const;
/**
 * 180 is the demo's own choice — the figure the page has always opened with.
 * It is a data decision, not a prop, so no `@default` is being contradicted:
 * `nodes` has no default at all, it is required.
 */
export const DEFAULT_COUNT = 180;

/** The nodes the selection control offers, plus the "nothing" the prop defaults to. */
export const SELECTABLE_IDS = ["node-0", "node-7", "node-31"] as const;

/** The two ends of the path the reader can light up. */
export const PATH_FROM = "node-22";

/** The label a node carries in the fixture, straight from the generator. */
export function nodeLabel(id: string): string {
  const index = Number(id.replace(/^node-/, ""));
  const community = communities[index % communities.length];
  return `${community.label} ${Math.floor(index / communities.length) + 1}`;
}

/** The other end of the highlighted path, for a given node count. */
export const pathTarget = (count: number): string => `node-${count - 1}`;

/** The graph the stage renders, memo-free and deterministic. */
export const networkOf = (count: number) => makeNetwork(count);

/* -------------------------------------------------------------------- facts */

export interface NetworkFacts {
  /** The canvas: is it there, is it in the tab order, what is it called. */
  canvas: boolean;
  tabIndex: string;
  role: string;
  name: string;
  roleDescription: string;
  describedBy: string;
  /** Whether the id `aria-describedby` names resolves to an element with text. */
  description: string;
  hovered: string;
  /** The polite live region's text — the only thing announced on selection. */
  live: string;
  /** The sr-only status the loading branch prints, when the loading branch is on. */
  loading: string;
  skeleton: boolean;
  /** The group wrapper's own accessibility line. */
  groupRole: string;
  busy: string;
  disabled: string;
  /** Legend: its title, its rows, and the state of the select-all box. */
  legendTitle: string;
  legendRows: { label: string; checked: boolean; mixed: boolean; count: string }[];
  selectAll: { label: string; checked: boolean; mixed: boolean };
  /** The zoom pill: the buttons' accessible names and the percentage they share. */
  controls: string[];
  zoom: string;
  /** The find-a-node field, which is labelled only by its placeholder. */
  search: { label: string; placeholder: string; value: string };
  /** The empty state, and whether it offers to bring the communities back. */
  empty: { shown: boolean; title: string; subtitle: string; action: string };
  /** The inspector dock. */
  inspector: {
    present: boolean;
    hidden: string;
    inert: string;
    eyebrow: string;
    name: string;
    rows: { term: string; value: string }[];
    neighbours: string[];
    actions: string[];
  };
}

export const EMPTY_NETWORK_FACTS: NetworkFacts = {
  canvas: false,
  tabIndex: "",
  role: "",
  name: "",
  roleDescription: "",
  describedBy: "",
  description: "",
  hovered: "",
  live: "",
  loading: "",
  skeleton: false,
  groupRole: "",
  busy: "",
  disabled: "",
  legendTitle: "",
  legendRows: [],
  selectAll: { label: "", checked: false, mixed: false },
  controls: [],
  zoom: "",
  search: { label: "", placeholder: "", value: "" },
  empty: { shown: false, title: "", subtitle: "", action: "" },
  inspector: {
    present: false,
    hidden: "",
    inert: "",
    eyebrow: "",
    name: "",
    rows: [],
    neighbours: [],
    actions: [],
  },
};

const text = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").replace(/\s+/g, " ").trim();

/**
 * Read what the component rendered. The canvas itself tells us nothing — a
 * `<canvas>` in a headless browser is one blank box — so every fact here comes
 * from the chrome around it, which is exactly the part a reader depends on.
 */
export function factsOf(root: HTMLElement | null): NetworkFacts {
  const next: NetworkFacts = {
    ...EMPTY_NETWORK_FACTS,
    legendRows: [],
    selectAll: { label: "", checked: false, mixed: false },
    controls: [],
    search: { label: "", placeholder: "", value: "" },
    empty: { shown: false, title: "", subtitle: "", action: "" },
    inspector: {
      present: false,
      hidden: "",
      inert: "",
      eyebrow: "",
      name: "",
      rows: [],
      neighbours: [],
      actions: [],
    },
  };
  if (!root) return next;

  const canvas = root.querySelector<HTMLCanvasElement>(CANVAS_SELECTOR);
  if (canvas) {
    next.canvas = true;
    next.tabIndex = canvas.getAttribute("tabindex") ?? "";
    next.role = canvas.getAttribute("role") ?? "";
    next.name = canvas.getAttribute("aria-label") ?? "";
    next.roleDescription = canvas.getAttribute("aria-roledescription") ?? "";
    next.describedBy = canvas.getAttribute("aria-describedby") ?? "";
    next.description = next.describedBy
      ? text(root.querySelector(`#${CSS.escape(next.describedBy)}`))
      : "";
    next.hovered = canvas.getAttribute("data-hovered") ?? "";
  }

  const group = root.querySelector(GROUP_SELECTOR);
  if (group) {
    next.groupRole = group.getAttribute("role") ?? "";
    next.busy = group.getAttribute("aria-busy") ?? "";
    next.disabled = group.getAttribute("aria-disabled") ?? "";
  }

  next.live = text(root.querySelector(LIVE_SELECTOR));
  next.skeleton = !!root.querySelector(".cj-network-graph__skeleton");
  for (const status of Array.from(root.querySelectorAll('[role="status"]'))) {
    if (status.hasAttribute("aria-live")) continue;
    next.loading = text(status);
  }

  const fieldset = root.querySelector(FIELDSET_SELECTOR);
  if (fieldset) {
    next.legendTitle = text(fieldset.querySelector("legend"));
    const boxes = Array.from(fieldset.querySelectorAll<HTMLInputElement>("input[type=checkbox]"));
    // The Checkbox names its input through a real <label>; the per-group count
    // sits beside that label, in the row, so it is read apart from the name.
    const infoOf = (box: HTMLInputElement, withCount: boolean) => {
      const label = box.closest("label");
      // Checkbox's own root is the label's parent; a legend row wraps that root
      // in a flex div whose other child is the count.
      const row = label?.parentElement?.parentElement ?? box.parentElement;
      const extras =
        withCount && row && row !== fieldset
          ? Array.from(row.children)
              .filter((child) => !child.querySelector("input[type=checkbox]"))
              .map((child) => text(child))
              .filter(Boolean)
          : [];
      return {
        label: text(label),
        checked: box.checked,
        mixed: box.getAttribute("aria-checked") === "mixed" || box.indeterminate === true,
        count: extras.join(" "),
      };
    };
    const first = boxes[0];
    if (first) {
      const head = infoOf(first, false);
      next.selectAll = { label: head.label, checked: head.checked, mixed: head.mixed };
    }
    for (const box of boxes.slice(1)) next.legendRows.push(infoOf(box, true));
  }

  const pill = root.querySelector(".cj-network-graph__skeleton-controls")
    ? null
    : root.querySelector("div.absolute.bottom-3.right-3");
  if (pill) {
    for (const button of Array.from(pill.querySelectorAll("button"))) {
      next.controls.push(text(button.querySelector(".sr-only")) || text(button));
    }
    // The percentage is the labelled thing in the pill that is not a button: an
    // `aria-label`d span whose text is a number and a percent sign.
    for (const labelled of Array.from(pill.querySelectorAll<HTMLElement>("[aria-label]"))) {
      if (labelled.tagName === "BUTTON") continue;
      const words = text(labelled);
      if (/%$/.test(words)) {
        next.zoom = words;
        break;
      }
    }
  }

  // The legend's rows are checkboxes, and a checkbox is an `<input>`. The find-a-node
  // field is the only other one, and it is the only one with a placeholder.
  const search = root.querySelector<HTMLInputElement>("input:not([type=checkbox])");
  if (search) {
    next.search = {
      label: search.getAttribute("aria-label") ?? "",
      placeholder: search.getAttribute("placeholder") ?? "",
      value: search.value,
    };
  }

  const empty = root.querySelector(".cj-network-graph__empty");
  if (empty) {
    next.empty = {
      shown: true,
      title: text(empty.querySelector("p.font-semibold")),
      subtitle: text(empty.querySelector("p.max-w-prose")),
      action: text(empty.querySelector("button")),
    };
  }

  const dock = root.querySelector("aside.cj-network-graph__inspector");
  if (dock) {
    next.inspector.present = true;
    next.inspector.hidden = dock.getAttribute("aria-hidden") ?? "";
    next.inspector.inert = dock.hasAttribute("inert") ? "inert" : "";
    next.inspector.eyebrow = text(dock.querySelector(".cj-inspector-dock__eyebrow"));
    next.inspector.name = text(dock.querySelector("h3"));
    const dts = Array.from(dock.querySelectorAll("dt"));
    const dds = Array.from(dock.querySelectorAll("dd"));
    next.inspector.rows = dts.map((dt, index) => ({
      term: text(dt),
      value: text(dds[index]),
    }));
    next.inspector.neighbours = Array.from(
      dock.querySelectorAll("button.cj-network-graph__neighbor"),
    ).map((button) => text(button));
    // Header pins Center and Close; the footer holds whatever the caller pinned.
    next.inspector.actions = Array.from(
      dock.querySelectorAll(".cj-inspector-dock__header button, [data-inspector-footer] button"),
    ).map((button) => button.getAttribute("aria-label") ?? text(button));
  }

  return next;
}

export function sameFacts(a: NetworkFacts, b: NetworkFacts): boolean {
  return (
    a.canvas === b.canvas &&
    a.tabIndex === b.tabIndex &&
    a.role === b.role &&
    a.name === b.name &&
    a.roleDescription === b.roleDescription &&
    a.describedBy === b.describedBy &&
    a.description === b.description &&
    a.hovered === b.hovered &&
    a.live === b.live &&
    a.loading === b.loading &&
    a.skeleton === b.skeleton &&
    a.groupRole === b.groupRole &&
    a.busy === b.busy &&
    a.disabled === b.disabled &&
    a.legendTitle === b.legendTitle &&
    a.selectAll.label === b.selectAll.label &&
    a.selectAll.checked === b.selectAll.checked &&
    a.selectAll.mixed === b.selectAll.mixed &&
    JSON.stringify(a.legendRows) === JSON.stringify(b.legendRows) &&
    a.controls.join("|") === b.controls.join("|") &&
    a.zoom === b.zoom &&
    JSON.stringify(a.search) === JSON.stringify(b.search) &&
    JSON.stringify(a.empty) === JSON.stringify(b.empty) &&
    JSON.stringify(a.inspector) === JSON.stringify(b.inspector)
  );
}

/** One line under the graph, in the same numbers the rows carry. */
export function captionOf(facts: NetworkFacts): string {
  if (facts.skeleton) {
    return "a skeleton of the whole component — search bar, canvas, zoom pill, legend column — with one polite line saying the graph is loading";
  }
  if (facts.empty.shown) {
    return facts.empty.action
      ? `an empty canvas with nothing to show and a ${facts.empty.action} button to put the communities back`
      : "an empty canvas with nothing to show and no way back, because there was never a node to hide";
  }
  const off = facts.legendRows.filter((row) => !row.checked).length;
  const legend =
    facts.legendRows.length === 0
      ? "no legend at all"
      : `${facts.legendRows.length} communities${off > 0 ? `, ${off} switched off` : ""}`;
  const dock = facts.inspector.present
    ? facts.inspector.hidden === "true"
      ? "the inspector is closed and inert"
      : `the inspector open on ${facts.inspector.name} with ${facts.inspector.rows.map((row) => `${row.value} ${row.term.toLowerCase()}`).join(", ")}`
    : "no inspector asked for";
  return `a canvas in ${facts.role || "no"} role that is ${
    facts.tabIndex === "-1" ? "out of the tab order" : "a tab stop"
  }, ${legend}, and ${dock}`;
}

/** The rows the stage prints beside the graph, in reading order. */
export function factRowsOf(facts: NetworkFacts): { label: string; value: string }[] {
  return [
    {
      label: "Tab stop",
      value: facts.canvas
        ? facts.tabIndex === "-1"
          ? "none — the canvas leaves the order while locked"
          : `yes — ${facts.tabIndex}, inside ${facts.role || "no role"}`
        : "no canvas",
    },
    {
      label: "Named as",
      value: facts.name || "nothing",
    },
    {
      label: "Role it is given",
      value: facts.roleDescription
        ? `${facts.role}, announced as ${facts.roleDescription}`
        : facts.role || "none",
    },
    {
      label: "Described by",
      value: facts.description || "nothing, and no key legend to read",
    },
    { label: "Announced", value: facts.live || "nothing" },
    {
      label: "Legend",
      value:
        facts.legendRows.length === 0
          ? "absent"
          : `${facts.legendTitle}: ${
              facts.selectAll.checked
                ? "all on"
                : facts.selectAll.mixed
                  ? "partly on"
                  : "all off"
            }, ${facts.legendRows.filter((row) => row.checked).length} of ${
              facts.legendRows.length
            } visible`,
    },
    {
      label: "Zoom pill",
      value: facts.controls.length
        ? `${facts.controls.join(", ")} — at ${facts.zoom || "an unknown zoom"}`
        : "hidden with the controls",
    },
    {
      label: "Find a node",
      value: facts.search.label
        ? `labelled ${facts.search.label}, placeholder says the same`
        : "not rendered",
    },
    {
      label: "Inspector",
      value: !facts.inspector.present
        ? "not asked for"
        : facts.inspector.hidden === "true"
          ? `closed — aria-hidden and ${facts.inspector.inert || "not inert"}`
          : `${facts.inspector.eyebrow} · ${facts.inspector.name} — ${facts.inspector.rows
              .map((row) => `${row.term} ${row.value}`)
              .join(", ")}; ${facts.inspector.neighbours.length} neighbour buttons, ${
              facts.inspector.actions.length
            } actions`,
    },
  ];
}

/** The stage's own line: what to look at, and what the reading is not. */
export const STAGE_HINT =
  "The canvas is one box: nothing in this list comes from the picture, all of it comes from the chrome around it. That is the honest limit of a graph drawn on a canvas — the nodes, edges and colours are pixels, and everything a reader gets is the legend, the live line, the zoom pill and the dock.";

/* ------------------------------------------------------------------ keyboard */

/**
 * The bindings are the ones `keyboard` in the component implements, plus the
 * browser's own answer for the single focusable node. Nothing here is a
 * suggestion about what a graph keyboard ought to do.
 */
export const NETWORK_KEYS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the find-a-node field, then the canvas itself — the only focusable thing in the drawing. The zoom pill's buttons and the legend's checkboxes are ordinary controls in their own order. While the graph is disabled or loading the canvas carries tabindex=-1, so the order loses a stop instead of stranding one.",
  },
  {
    keys: ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
    action:
      "Moves the focus one node in declaration order and wraps at both ends, skipping whatever a hidden community took out of the graph, then pans the canvas so the new node is in view. Left and Up step backwards, Right and Down forwards. The walk starts from the selected node when the canvas has just been tabbed into and nothing is focused yet.",
  },
  {
    keys: ["Enter", "Space"],
    action:
      "Selects the focused node — the same selection a click makes, so the inspector opens and the live line changes. With nothing focused it does nothing.",
  },
  {
    keys: ["Escape"],
    action:
      "Clears the focus and the selection together, which closes the inspector when there is one.",
  },
  {
    keys: ["Home"],
    action: "Fits the whole visible graph into the canvas again.",
  },
  {
    keys: ["+", "="],
    action: "Zooms in by a quarter, around the middle of the box.",
  },
  {
    keys: ["-"],
    action: "Zooms out by a fifth. Both directions stop at the model's own bounds, 5% and 800%.",
  },
];

/** Keys the graph deliberately does not answer to, and what happens instead. */
export const NETWORK_KEYLESS: KeyboardBinding[] = [
  {
    keys: ["Any key while disabled or loading"],
    action:
      "The handler returns before it looks at the key: no arrow moves focus, Enter selects nothing, Escape leaves the selection alone. The canvas is not in the tab order either, so this is a second line rather than the only one.",
  },
  {
    keys: ["Alt", "Ctrl", "Meta with an arrow"],
    action:
      "Ignored outright, so a browser or an extension that owns a chord keeps it. Ctrl on its own is not ignored: Ctrl + scroll is the other way to zoom, and it calls preventDefault so the page does not pinch-zoom instead.",
  },
  {
    keys: ["Letter keys"],
    action:
      "Nothing binds them. Searching by typing is the find-a-node field's job, and it is a real combobox the reader tabs to rather than a mode the canvas falls into.",
  },
];

/* --------------------------------------------------------------------- i18n */

export const QUOTE_FILES = {
  component: "react/src/components/NetworkGraph/NetworkGraph.tsx",
  model: "react/src/components/NetworkGraph/model.ts",
  canvas: "react/src/components/NetworkGraph/useNetworkCanvas.ts",
  types: "react/src/components/NetworkGraph/types.ts",
  catalog: "common/i18n/builtIn/en.ts",
} as const;

/** Every string `kit.networkGraph.*` prints, quoted from the English catalog. */
export const TRANSLATED: { text: string; owner: string }[] = [
  { text: "Network graph", owner: "kit.networkGraph.name" },
  { text: "Zoom in", owner: "kit.networkGraph.zoomIn" },
  { text: "Zoom out", owner: "kit.networkGraph.zoomOut" },
  { text: "Zoom", owner: "kit.networkGraph.zoom" },
  { text: "Fit", owner: "kit.networkGraph.fit" },
  { text: "Reset", owner: "kit.networkGraph.reset" },
  { text: "Find a node", owner: "kit.networkGraph.findNode" },
  { text: "No visible nodes", owner: "kit.networkGraph.empty" },
  {
    text: "Load nodes into the graph, or turn a community back on to see them here.",
    owner: "kit.networkGraph.emptySubtitle",
  },
  { text: "Communities", owner: "kit.networkGraph.communities" },
  { text: "Select all", owner: "kit.networkGraph.selectAll" },
  {
    text: "Drag to pan. Ctrl + scroll to zoom. Arrow keys browse nodes; Enter selects; Escape clears; Home fits; +/− zoom.",
    owner: "kit.networkGraph.instructions",
  },
  { text: "{label} · {count} connections", owner: "kit.networkGraph.nodeStatus" },
  { text: "{nodes} nodes · {edges} connections", owner: "kit.networkGraph.summary" },
  { text: "Inspector", owner: "kit.networkGraph.inspector" },
  { text: "ID", owner: "kit.networkGraph.nodeId" },
  { text: "Connections", owner: "kit.networkGraph.connections" },
  { text: "Connected nodes", owner: "kit.networkGraph.neighbors" },
  { text: "Center on node", owner: "kit.networkGraph.centerOnNode" },
  { text: "Close", owner: "kit.networkGraph.close" },
  { text: "Loading graph…", owner: "kit.networkGraph.loading" },
];

/**
 * Keys a reader might expect to find and will not, because the component has no
 * such string to print. Listed so a translator does not go looking for them.
 */
export const NEVER_TRANSLATED = [
  "kit.networkGraph.node",
  "kit.networkGraph.edge",
  "kit.networkGraph.community",
];

/** Copy the component writes itself, in English or not at all. */
export const ENGLISH_ONLY: { key: string; text: string }[] = [
  {
    key: "the zoom percentage",
    text: "Math.round(zoom * 100) and a literal % — a number, not a catalog string, and never run through Intl",
  },
  {
    key: "the node id",
    text: "rendered in a code element as the caller wrote it, so an id is never localised or truncated",
  },
  {
    key: "the neighbour and legend counts",
    text: "raw numbers in tabular figures, again without Intl",
  },
];

/* ------------------------------------------------------------------ excerpts */

/**
 * The blocks the page quotes, each verified line by line against the file it
 * names. A block is titled for what it settles, never for a line number.
 */
export const EXCERPT_GROUPS: [string, string[], string][] = [
  [
    "The keyboard model, in one handler",
    [
      '    if (locked || event.altKey || event.ctrlKey || event.metaKey) return;',
      '      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)',
      "        event.key === \"ArrowLeft\" || event.key === \"ArrowUp\" ? -1 : 1;",
      '      } else if (event.key === "Enter" || event.key === " ") {',
      '      } else if (event.key === "Escape") {',
      '      } else if (event.key === "Home") {',
      '      } else if (event.key === "+" || event.key === "=") {',
    ],
    QUOTE_FILES.component,
  ],
  [
    "The canvas, and the four attributes that make it readable",
    [
      "              tabIndex={locked ? -1 : 0}",
      '              role="application"',
      '              aria-roledescription={t("kit.networkGraph.name")}',
      '              aria-label={ariaLabel ?? t("kit.networkGraph.name")}',
      "              aria-describedby={helpId}",
      "              onKeyDown={keyboard}",
    ],
    QUOTE_FILES.component,
  ],
  [
    "The one announcement a selection gets",
    [
      '          role="status"',
      '          aria-live="polite"',
      '          aria-atomic="true"',
      '                label: focusedNode.label ?? focusedNode.id,',
      '                count: model.adjacency.get(focusedNode.id)?.size ?? 0,',
    ],
    QUOTE_FILES.component,
  ],
  [
    "The dock that hides its own controls",
    [
      '          className="cj-network-graph__inspector relative"',
      '          aria-hidden={!selectedNode || undefined}',
      "          inert={!selectedNode || undefined}",
    ],
    QUOTE_FILES.component,
  ],
  [
    "A legend that is a real fieldset",
    [
      '      <legend className="mb-3 text-xs font-semibold uppercase tracking-widest">',
      '        {t("kit.networkGraph.communities")}',
      "        indeterminate={",
      "          model.groups.some((g) => enabled.has(g.id)) &&",
      "          !model.groups.every((g) => enabled.has(g.id))",
    ],
    QUOTE_FILES.component,
  ],
  [
    "The count beside a checkbox is not part of its name",
    [
      "          <span className=\"text-xs tabular-nums opacity-60\">",
      "            {counts.get(group.id) ?? 0}",
    ],
    QUOTE_FILES.component,
  ],
  [
    "Reset is not only a viewport reset",
    [
      '        srLabel={t("kit.networkGraph.reset")}',
      '        tooltip={t("kit.networkGraph.reset")}',
      "          select(null);",
      "          setFocused(null);",
      "          canvas.fit();",
    ],
    QUOTE_FILES.component,
  ],
  [
    "Nothing moves when the reader asked for less motion",
    [
      '        window.matchMedia("(prefers-reduced-motion: reduce)").matches',
      "      );",
      "      if (",
      "        typeof window.matchMedia === \"function\" &&",
    ],
    QUOTE_FILES.canvas,
  ],
  [
    "A canvas that knows its own resolution",
    [
      "    const dpr = Math.min(window.devicePixelRatio || 1, 2);",
    ],
    QUOTE_FILES.canvas,
  ],
  [
    "Where the nodes come from, and where they do not",
    [
      "  const clusterDistance =",
      "    groupIds.length > 1 ? Math.max(160, Math.sqrt(nodes.length) * 12) : 0;",
      "    const angle = index * Math.PI * (3 - Math.sqrt(5));",
      "      radius: Number.isFinite(node.radius)",
      "        ? Math.max(1, Math.min(40, node.radius!))",
    ],
    QUOTE_FILES.model,
  ],
  [
    "The two bounds a page cannot set",
    [
      "export const clampZoom = (zoom: number) => Math.max(0.05, Math.min(8, zoom));",
      "  const reach = Math.max(40, 8 / zoom);",
      "          distance <= Math.max(node.radius, 8 / zoom) &&",
    ],
    QUOTE_FILES.model,
  ],
  [
    "The instructions, as the catalog writes them",
    [
      '      instructions: "Drag to pan. Ctrl + scroll to zoom. Arrow keys browse nodes; Enter selects; Escape clears; Home fits; +/− zoom.",',
      '      nodeStatus: "{label} · {count} connections",',
    ],
    QUOTE_FILES.catalog,
  ],
  [
    "What a caller may leave out of a node",
    [
      "  label?: string;",
      "  community?: string;",
      "  tone?: TrueColor;",
      "  /** World coordinates. Supply both to bypass automatic placement. */",
      "  x?: number;",
      "  y?: number;",
      "  /** Radius in world units, clamped to 1–40. Default: 4. */",
      "  radius?: number;",
    ],
    QUOTE_FILES.types,
  ],
];

/* --------------------------------------------------------------- prop tables */

export const NETWORK_TABLE_TITLES = [
  "NetworkGraphProps",
  "The data you hand in",
  "The selection, and the one helper the kit exports",
];

const SURFACE_ROWS: PropDoc[] = [
  {
    name: "variant",
    type: "SurfaceVariant",
    default: '"elevated"',
    description: "Panel surface, forwarded from the graph to its own Panel.",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none"',
    description:
      "Surface tint. It also feeds the lattice: an untinted graph draws the grid in blue, a tinted one follows its own colour.",
  },
  {
    name: "corner, glassOpacity, vibrancy, specularMode, raisedSurface, className, style, title, description",
    type: "PanelProps",
    description:
      "Picked from Panel and forwarded. Title and description become the Panel's own heading, above the graph.",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "Replaces the whole body with a shaped skeleton — search bar, canvas, zoom pill, legend rows — and a sr-only status line. The canvas is not mounted at all, so nothing is drawn into a box nobody can see.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "Locks selection, filtering, the controls and the keyboard handler, and drops the canvas from the tab order. The wrapper reports aria-disabled rather than going inert, so the graph stays readable.",
  },
];

const GRAPH_ROWS: PropDoc[] = [
  { name: "nodes", type: "readonly NetworkGraphNode[]", description: "Required. The nodes to draw." },
  { name: "edges", type: "readonly NetworkGraphEdge[]", description: "Required. Edges naming nodes by id; an edge to an unknown id is dropped." },
  {
    name: "communities",
    type: "readonly NetworkGraphCommunity[]",
    default: "[]",
    description:
      "Groups, in order. A node naming a community that is not listed still gets a group, inferred with the id as its label and no tone.",
  },
  {
    name: "height",
    type: "number",
    default: "480",
    description: "Canvas height in CSS pixels, with 160 as the floor.",
  },
  {
    name: "minHeight",
    type: "number | string",
    description:
      "Floor for the canvas. A number raises a smaller height; a CSS length (\"40vh\", \"12rem\") rides on the box's own min-height, so percent and viewport floors work without the page measuring them. It floors the parent's height under fullHeight too. Unset — or a value that is not a usable length — is no floor at all.",
  },
  {
    name: "selectedNodeId, defaultSelectedNodeId, onNodeSelect",
    type: "string | null, (node | null) => void",
    default: "null",
    description:
      "Controlled or uncontrolled selection. A selection naming a hidden node reads as none, so hiding a community can empty the inspector without the page noticing.",
  },
  {
    name: "visibleCommunityIds, onVisibleCommunitiesChange",
    type: "readonly string[], (ids: string[]) => void",
    description:
      "Omit both and the legend filters internally. Pass the ids and the legend becomes a view of the page's own state.",
  },
  {
    name: "highlightedEdgeIds",
    type: "readonly string[]",
    default: "[]",
    description:
      "Edge ids to draw as a lit path. The kit does not choose them; findNetworkPath does, when the page asks it to.",
  },
  {
    name: "showCommunities",
    type: "boolean",
    default: "true",
    description: "The legend. It also disappears when there are no groups or no visible node to legend.",
  },
  { name: "legendPanel", type: "boolean", default: "false", description: "Wrap the legend in a Panel." },
  {
    name: "legendVariant, legendTone",
    type: '"auto" | SurfaceVariant, "auto" | SurfaceTone',
    default: '"auto"',
    description: "The legend Panel's surface; auto follows the graph.",
  },
  {
    name: "legendPosition",
    type: '"auto" | "right" | "bottom"',
    default: '"auto"',
    description:
      "Auto docks right at 600px of component width or more, measured on the component rather than the window, and stacks below otherwise.",
  },
  { name: "showLabels", type: "boolean", default: "false", description: "Paint each node's label as a themed chip that walks around its neighbours and never covers a dot; long labels ellipsize until you zoom." },
  {
    name: "showControls",
    type: "boolean",
    default: "true",
    description: "The find-a-node field and the zoom pill.",
  },
  {
    name: "grid",
    type: "boolean | GridBackgroundProps subset",
    default: "true",
    description:
      "The lattice behind the canvas. An object overrides the defaults; grid.lineColor wins over gridTone, and shimmer only applies to dots.",
  },
  {
    name: "gridTone",
    type: 'TrueColor | "auto"',
    default: '"auto"',
    description: "Lattice colour. auto follows the graph's tone, and an untinted graph lands on blue.",
  },
  {
    name: "hoverHighlight",
    type: "boolean",
    default: "true",
    description:
      "Ring the node under the pointer, with its label and at full opacity even while a selection dims the rest. It never selects, never fires a callback and never opens the inspector.",
  },
  { name: "fullHeight", type: "boolean", default: "false", description: "Fill a parent with a defined height, overriding height." },
  { name: "fullWidth", type: "boolean", default: "true", description: "Fill the available width." },
  {
    name: "autoRevealSelected",
    type: "boolean",
    default: "true",
    description:
      "Once the dock has finished animating, pan the shortest distance that brings the selected node into view. Honours prefers-reduced-motion by skipping the wait and the animation.",
  },
  {
    name: "autoCenterSelected",
    type: "boolean",
    default: "true",
    description: "Centre instead of barely revealing, when autoRevealSelected is on.",
  },
  {
    name: "autoFitOnInspector",
    type: "boolean",
    default: "false",
    description: "Also animate a fit into the shrunken canvas when the dock opens. It changes the zoom, so it is opt-in.",
  },
  {
    name: "ariaLabel",
    type: "string",
    description:
      "Names both the group and the canvas. Left alone, both take the kit's Network graph string — and the canvas's role description takes it too, so a reader hears the same three words where the role should have spoken.",
  },
  {
    name: "emptyMessage",
    type: "ReactNode",
    description:
      "Replaces the built-in empty state entirely, including its Select all offer.",
  },
  {
    name: "onViewportChange",
    type: "(viewport: NetworkGraphViewport) => void",
    description: "Fires on pan and zoom, including every frame of an animation.",
  },
];

const INSPECTOR_ROWS: PropDoc[] = [
  {
    name: "inspector",
    type: "boolean",
    default: "false",
    description:
      "The dock beside the graph. While nothing is selected it is aria-hidden and inert, so its buttons are not a tab stop nobody can see.",
  },
  { name: "inspectorVariant, inspectorTone", type: '"auto" | SurfaceVariant, "auto" | SurfaceTone', default: '"auto"', description: "The dock's surface; auto follows the graph." },
  {
    name: "inspectorWidth",
    type: "number",
    default: "280",
    description: "Initial column width in CSS pixels. Drag the dock's inner edge to resize it; the default range is 180–900.",
  },
  { name: "inspectorResizable", type: "boolean", default: "false", description: "Mount the SidePanel-style handle on the dock's inner edge. Arrow keys, Home and End also resize it; the handle is hidden when the dock stacks." },
  { name: "inspectorMinWidth", type: "number", default: "180", description: "The handle's floor in CSS pixels." },
  { name: "inspectorMaxWidth", type: "number", default: "900", description: "Its ceiling; the host can impose a smaller one." },
  { name: "onInspectorWidthChange", type: "(width: number) => void", description: "Reports every width the user set with the handle." },
  {
    name: "inspectorMinMainWidth",
    type: "number",
    default: "320",
    description:
      "The graph column's floor and the only thing that decides dock or stack, measured on the component. The dock's own width never moves it.",
  },
  {
    name: "inspectorStackBelow",
    type: "number",
    description:
      "Replaces that comparison outright. 0 always docks beside the graph; a value no column reaches always stacks below it.",
  },
  {
    name: "inspectorTitle",
    type: "ReactNode",
    description: "The eyebrow above the node's name. Defaults to the kit's Inspector string.",
  },
  {
    name: "inspectorPadding",
    type: '"none" | "xs" | "sm" | "md" | "lg" | "xl" | "auto"',
    default: '"auto"',
    description: "The inset the pinned header, the pinned footer and the body's bottom carry. auto uses the kit's standard sm; the scrolling body stays flush against the left and right edges whatever the inset.",
  },
  {
    name: "renderInspectorHeaderExtra",
    type: "(node, info) => ReactNode",
    description: "Anything pinned to the header, before the built-in Center and Close buttons.",
  },
  { name: "inspectorButtonVariant", type: "ButtonVariant", default: '"ghost"', description: "Surface of the built-in header buttons." },
  { name: "inspectorButtonTone", type: "TrueColor", default: '"neutral"', description: "Their colour." },
  { name: "inspectorButtonWeight", type: "ButtonWeight", description: "Their weight, when the caller wants one." },
  {
    name: "renderInspectorBody",
    type: "(node, info) => ReactNode",
    description: "Replaces the built-in Connected nodes list. The name, the chip and the ID and Connections rows stay, because they are outside the slot.",
  },
  {
    name: "renderInspectorActions",
    type: "(node, info, helpers) => ReactNode",
    description:
      "Adds custom footer actions. The helpers include the same center and close actions as the built-in header buttons.",
  },
];

const DATA_ROWS: PropDoc[] = [
  { name: "id", type: "string", description: "The node's key. A repeat of an id is ignored — the first one wins." },
  { name: "label", type: "string", description: "What is drawn, searched, announced and printed in the dock. Falls back to the id." },
  { name: "community", type: "string", description: "The group this node belongs to. Without it the node is never filtered and never chipped." },
  { name: "tone", type: "TrueColor", description: "The node's own colour, over the community's." },
  { name: "x, y", type: "number", description: "World coordinates. Both together bypass the layout entirely; half of each is treated as absent." },
  { name: "radius", type: "number", default: "4", description: "Radius in world units, clamped to 1–40." },
  { name: "id (edge)", type: "string", description: "The edge's key. A repeat is dropped, and so is an edge touching an unknown node." },
  { name: "source, target (edge)", type: "string", description: "Node ids. The graph is undirected for counting and for path finding." },
  { name: "tone (edge)", type: "TrueColor", description: "The edge's colour, over the graph's accent." },
  { name: "id (community)", type: "string", description: "The group key a node's community names." },
  { name: "label (community)", type: "string", description: "The legend row, the chip in the dock and the neighbour list's heading." },
  { name: "tone (community)", type: "TrueColor", description: "The group's colour, used by its checkbox, its chip and its nodes." },
  { name: "x, y, zoom (viewport)", type: "number", description: "What onViewportChange reports and what a fit or a zoom produces. Zoom lives between 0.05 and 8." },
];

const SELECTION_ROWS: PropDoc[] = [
  {
    name: "label",
    type: "string",
    description: "The selected node's label, or its id when it has none.",
  },
  {
    name: "community",
    type: "NetworkGraphCommunity | undefined",
    description: "The group's metadata, when the node belongs to one that was declared.",
  },
  {
    name: "connectionCount",
    type: "number",
    description:
      "Every connection the node has, visible or not — the same number the live region reads out.",
  },
  {
    name: "neighbors",
    type: "readonly NetworkGraphNode[]",
    description:
      "Direct neighbours in declaration order, with the hidden ones left out — so a filtered community empties the list without changing the count above it.",
  },
  {
    name: "centerOnNode",
    type: "() => void",
    description: "The helper behind Center on node, handed to a custom footer.",
  },
  {
    name: "close",
    type: "() => void",
    description: "Clears the selection, which is what closes the dock.",
  },
  {
    name: "findNetworkPath",
    type: "(edges, source, target) => string[]",
    description:
      "The one model function the kit exports: the edge ids along the shortest unweighted, undirected path, or an empty array when the two are not connected. Feed it to highlightedEdgeIds.",
  },
];

export const NETWORK_TABLES: PropDoc[][] = [
  [...GRAPH_ROWS, ...INSPECTOR_ROWS, ...SURFACE_ROWS],
  DATA_ROWS,
  SELECTION_ROWS,
];
