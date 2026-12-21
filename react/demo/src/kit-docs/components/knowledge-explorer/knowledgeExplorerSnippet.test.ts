/**
 * Guards for the Knowledge Explorer playground's Code view. Every claim the
 * snippet makes is checked against three sources of truth: the component's own
 * types (`react/src/components/knowledge/types.ts` and the shared
 * `common/knowledge/model.ts`), the copy in `common/i18n/builtIn/en.ts`, and the
 * stage the preview renders. Nothing here is allowed to assert what the snippet
 * *should* print from memory — the expectations were read off the emitter's real
 * output and the kit's real declarations.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  KNOWLEDGE_EXPLORER_FIELDS,
  knowledgeExplorerCode,
  knowledgeExplorerConfig,
} from "./knowledgeExplorerPlayground";
import {
  COPY,
  EXPLORER_PROPS,
  KIND_LABELS,
  LIBRARY_PROPS,
  MAP_PROPS,
  STATUS_LABELS,
  fleet,
  type PropRow,
} from "./knowledgeExplorerFixture";

import workspaceCode from "./examples/Workspace.tsx?raw";
import standaloneCode from "./examples/Standalone.tsx?raw";
import actionsCode from "./examples/Actions.tsx?raw";
import unprojectedCode from "./examples/Unprojected.tsx?raw";
import dockCode from "./examples/DockAndStack.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of KNOWLEDGE_EXPLORER_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  return knowledgeExplorerCode({ state, data: {}, h: createEmitter(knowledgeExplorerConfig, state) });
};

/** The tag itself, from `<KnowledgeExplorer` to its `/>`, quotes and braces respected. */
const tagOf = (code: string): string => {
  // Anchored on what follows the name, so `useState<KnowledgeExplorerView>` is
  // not mistaken for the tag.
  const match = /<KnowledgeExplorer[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no explorer");
  const at = match.index;
  let depth = 0;
  let mark = "";
  for (let i = at; i < code.length; i += 1) {
    const ch = code[i];
    if (mark) {
      if (ch === "\\") i += 1;
      else if (ch === mark) mark = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") mark = ch;
    else if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
    else if (depth === 0 && ch === "/" && code[i + 1] === ">") return code.slice(at, i + 2);
  }
  throw new Error("the explorer tag never closes");
};

const tagText = (code: string): string => tagOf(code);

/** Top-level attribute names of the explorer tag, in the order printed. */
const scanAttributes = (tag: string, skip: string): string[] => {
  const names: string[] = [];
  let depth = 0;
  let mark = "";
  let token = "";
  const flush = (): void => {
    if (token) names.push(token);
    token = "";
  };
  for (let i = 0; i < tag.length; i += 1) {
    const ch = tag[i];
    if (mark) {
      if (ch === "\\") i += 1;
      else if (ch === mark) mark = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      mark = ch;
      continue;
    }
    if (ch === "{") {
      depth += 1;
      flush();
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      flush();
      continue;
    }
    if (depth === 0 && /[\w$-]/.test(ch)) token += ch;
    else flush();
  }
  flush();
  return names.filter((name) => name !== skip);
};

const attributesOf = (code: string): string[] => scanAttributes(tagOf(code), "KnowledgeExplorer");

/** Attribute names of every kit component tag in an example, by tag name. */
const kitTagsOf = (code: string): Array<{ tag: string; attributes: string[] }> => {
  const imported = new Set<string>();
  for (const match of code.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s*from\s*"@cjlapao\/ui-kit"/g)) {
    if (match[1]) continue; // type-only imports are names, not components
    for (const part of match[2].split(",")) {
      const name = part.trim().split(/\s+as\s+/)[0];
      if (name) imported.add(name);
    }
  }
  const found: Array<{ tag: string; attributes: string[] }> = [];
  for (const name of imported) {
    const at = code.indexOf(`<${name}`);
    if (at === -1) continue;
    let depth = 0;
    let mark = "";
    let end = at;
    for (let i = at; i < code.length; i += 1) {
      const ch = code[i];
      if (mark) {
        if (ch === "\\") i += 1;
        else if (ch === mark) mark = "";
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") mark = ch;
      else if (ch === "{") depth += 1;
      else if (ch === "}") depth -= 1;
      else if (depth === 0 && ch === "/" && code[i + 1] === ">") {
        end = i + 2;
        break;
      } else if (depth === 0 && ch === ">") {
        end = i + 1;
        break;
      }
    }
    const tag = code.slice(at, end);
    found.push({ tag: name, attributes: scanAttributes(tag, name) });
  }
  return found;
};

/** Line and block comments only — strings are skipped, so an `https://` is never read as one. */
const commentsOf = (code: string): string => {
  const lines: string[] = [];
  let mark = "";
  let inBlock = false;
  let buffer: string[] = [];
  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    const next = code[i + 1];
    if (mark) {
      if (ch === "\\") i += 1;
      else if (ch === mark) mark = "";
      continue;
    }
    if (inBlock) {
      if (ch === "*" && next === "/") {
        inBlock = false;
        i += 1;
      } else if (ch === "\n") {
        lines.push(buffer.join(""));
        buffer = [];
      } else buffer.push(ch);
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") mark = ch;
    else if (ch === "/" && next === "/") {
      i += 1;
      buffer = [];
      while (i < code.length && code[i] !== "\n") {
        buffer.push(code[i]);
        i += 1;
      }
      lines.push(buffer.join(""));
      buffer = [];
      i -= 1;
    } else if (ch === "/" && next === "*") {
      inBlock = true;
      i += 1;
      buffer = [];
    }
  }
  return lines.join("\n");
};

/** The body of the `MEMORIES` literal, line by line. */
const memoryLines = (code: string): string[] => {
  const at = code.indexOf("const MEMORIES: MemoryRecord[] = [");
  if (at === -1) throw new Error("the snippet prints no fleet");
  const until = code.indexOf("];", at);
  return code.slice(at, until).split("\n");
};

/** The keys of one nested bag, at that bag's own depth only. */
const bagKeys = (code: string, bag: "library" | "map" | "defaultFilters"): string[] => {
  const at = code.indexOf(`${bag}={{`);
  if (at === -1) return [];
  const start = at + bag.length + 2;
  let depth = 0;
  let mark = "";
  let body = "";
  for (let i = start; i < code.length; i += 1) {
    const ch = code[i];
    if (mark) {
      body += ch;
      if (ch === "\\") body += code[i + 1] ?? "";
      else if (ch === mark) mark = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      mark = ch;
      body += ch;
      continue;
    }
    if (ch === "{") depth += 1;
    if (ch === "}") {
      depth -= 1;
      if (depth === 0) break;
    }
    body += ch;
  }
  const keys: string[] = [];
  let open = 0;
  let token = "";
  let quote = "";
  for (const ch of body) {
    if (quote) {
      if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{") {
      open += 1;
      token = "";
      continue;
    }
    if (ch === "}") {
      open -= 1;
      token = "";
      continue;
    }
    if (open === 0 && /[\w$]/.test(ch)) token += ch;
    else if (open === 0 && ch === ":") {
      if (token) keys.push(token);
      token = "";
    } else if (open === 0) token = "";
  }
  return keys;
};

/* The kit's own declarations, read from the sources the docs describe. */
const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const kitTypes = (): string =>
  read("../../../../../../react/src/components/knowledge/types.ts") +
  read("../../../../../../react/src/components/knowledge/MemoryGrid.tsx") +
  read("../../../../../../react/src/components/knowledge/MemoryToolbar.tsx") +
  read("../../../../../../react/src/components/knowledge/MemoryFilterBar.tsx") +
  read("../../../../../../react/src/components/knowledge/MemoryDetail.tsx") +
  read("../../../../../../react/src/components/Panel.tsx") +
  read("../../../../../../common/knowledge/model.ts");

const enCopy = (): string => read("../../../../../../common/i18n/builtIn/en.ts");

/** Any property name the kit declares, so an invented example prop cannot pass. */
const kitPropNames = (): Set<string> => {
  const source = kitTypes();
  const names = new Set<string>(["style", "className", "key", "ref"]);
  for (const match of source.matchAll(/^\s{2,}([A-Za-z_$][\w$]*)\??:/gm)) names.add(match[1]);
  for (const match of source.matchAll(/[{;,]\s*([A-Za-z_$][\w$]*)\??:/g)) names.add(match[1]);
  return names;
};

/** Props `KnowledgeExplorer` really has, straight out of `KnowledgeExplorerProps`. */
const REAL_PROPS = [
  "memories",
  "points",
  "relationships",
  "selectedId",
  "defaultSelectedId",
  "onSelectionChange",
  "query",
  "defaultQuery",
  "onQueryChange",
  "filters",
  "defaultFilters",
  "onFiltersChange",
  "view",
  "defaultView",
  "onViewChange",
  "inspector",
  "fullHeight",
  "format",
  "inspectorWidth",
  "inspectorMinMainWidth",
  "inspectorStackBelow",
  "inspectorTitle",
  "inspectorTone",
  "inspectorVariant",
  "inspectorPadding",
  "inspectorCorner",
  "library",
  "map",
  "regions",
  "renderRegion",
  "actions",
  "labels",
  "loading",
  "disabled",
  "className",
  "style",
  // The surface bag the explorer hands both views.
  "variant",
  "tone",
  "padding",
  "corner",
  "loaderType",
  "loaderMessage",
  "loaderProgress",
];

const documented = (rows: PropRow[]): Set<string> => {
  const names = new Set<string>();
  for (const row of rows) {
    for (const part of row.name.split("/")) {
      const name = part.trim().split(/\s+/)[0];
      if (name) names.add(name);
    }
  }
  return names;
};

const EXPLORER_ROWS = documented(EXPLORER_PROPS);
const LIBRARY_ROWS = documented(LIBRARY_PROPS);
const MAP_ROWS = documented(MAP_PROPS);

const EXAMPLES: Array<[string, string]> = [
  ["Workspace", workspaceCode],
  ["Standalone", standaloneCode],
  ["Actions", actionsCode],
  ["Unprojected", unprojectedCode],
  ["DockAndStack", dockCode],
];

const FORBIDDEN = [
  "inert",
  "tabIndex",
  "<canvas",
  "<Panel",
  "<MemoryCard",
  "<MemoryGrid",
  "<MemoryDetail",
  "<MemoryToolbar",
  "<MemoryFilterBar",
  "filterMemories(",
  "buildKnowledgeScene",
  "useKnowledgeCopy",
  "ResizeObserver",
  "--kit-knowledge-inspector-width",
  "aria-pressed",
  "role=",
];

/* ------------------------------------------------------------------- tests */

describe("the Knowledge Explorer snippet", () => {
  it("asks for the records, the placement and the two pieces of page state", () => {
    const text = snippet();
    expect(attributesOf(text)).toEqual([
      "memories",
      "points",
      "relationships",
      "view",
      "onViewChange",
      "selectedId",
      "onSelectionChange",
    ]);
    const tag = tagText(text);
    expect(tag).toContain("memories={MEMORIES}");
    expect(tag).toContain("view={view}");
    expect(tag).toContain("onViewChange={setView}");
    expect(tag).toContain("selectedId={selected}");
    expect(tag).toContain("onSelectionChange={setSelected}");
  });

  it("stays silent about everything that sits at its documented default", () => {
    const tag = tagText(snippet());
    for (const silent of [
      "defaultView",
      "defaultSelectedId",
      "defaultQuery",
      "defaultFilters",
      "library={{",
      "map={{",
      "actions=",
      "inspector=",
      "inspectorTitle",
      "inspectorWidth",
      "inspectorMinMainWidth",
      "inspectorStackBelow",
      "inspectorTone",
      "variant=",
      "tone=",
      "padding=",
      "corner=",
      "fullHeight",
      "loading",
      "disabled",
      "maxHeight",
      "limit:",
      "legendPosition",
      "showLegend",
      "showControls",
      "hoverHighlight",
      "showLabels",
      "autoRevealSelected",
      "showTitleDivider",
      "grid:",
      "size:",
      "dotSize",
      "opacity:",
      "fade:",
      "fadeStart",
      "height:",
    ]) {
      expect(tag, `${silent} printed while untouched`).not.toContain(silent);
    }
  });

  it("prints the whole fleet the preview is drawing, fields and all", () => {
    const text = snippet();
    expect(text).toContain("const MEMORIES: MemoryRecord[] = [");
    const lines = memoryLines(text);
    // Every record of the default fleet, none of them abbreviated.
    expect(lines.filter((line) => line.trim().startsWith('{ id: "'))).toHaveLength(
      fleet("team").length,
    );
    for (const record of fleet("team"))
      expect(text, `${record.id} missing from the fleet`).toContain(`{ id: "${record.id}"`);
    // The wider fleet is cut from the same records, never from invented ids.
    const known = new Set(fleet("broad").map((record) => record.id));
    for (const line of memoryLines(snippet({ dataset: "broad" }))) {
      const id = /^\s*\{ id: "([^"]+)"/.exec(line)?.[1];
      if (id) expect(known.has(id), `${id} is not a fleet record`).toBe(true);
    }
    expect(text).toContain('kind: "lesson"');
    expect(text).toContain('status: "needs-review"');
    expect(text).toContain("pinned: true");
    expect(text).toContain('sources: [{ id: "session"');
    expect(text).toContain("usage: { retrievalCount: 28");
    expect(text).toContain('relatedIds: ["retry", "logout"]');
  });

  it("keeps every value in the fleet one the component reads", () => {
    const text = snippet({ dataset: "broad" });
    for (const line of memoryLines(text)) {
      if (!line.trim().startsWith('{ id: "')) continue;
      expect(line).toMatch(/kind: "(lesson|decision|convention|pitfall|code|documentation)"/);
      if (line.includes("status:"))
        expect(line).toMatch(
          /status: "(active|needs-review|superseded|archived)"/,
        );
    }
    expect(snippet({ dataset: "empty" })).toMatch(/const MEMORIES: MemoryRecord\[\] = \[\s*\];/);
  });

  it("says what the dataset is before it prints it", () => {
    expect(snippet()).toMatch(/\/\/ 8 memories across 3 topics; the map places them by topic/);
    expect(snippet({ dataset: "empty" })).toContain(
      "// An empty workspace: both views answer with their own empty state.",
    );
  });

  it("seeds the page's state instead of printing an attribute for it", () => {
    const text = snippet();
    expect(text).toContain('const [view, setView] = useState<KnowledgeExplorerView>("library");');
    expect(text).toContain('const [selected, setSelected] = useState<string | null>("refresh");');
    expect(tagText(text)).not.toContain("defaultView");
    expect(tagText(text)).not.toContain("defaultSelectedId");

    const opened = snippet({ view: "map" });
    expect(opened).toContain('const [view, setView] = useState<KnowledgeExplorerView>("map");');

    const unchosen = snippet({ selected: "none" });
    expect(unchosen).toContain('const [selected, setSelected] = useState<string | null>(null);');
    expect(tagText(unchosen)).toContain("selectedId={selected}");
  });

  it("hands the reader's clicks back as the component's real callbacks", () => {
    const tag = tagText(snippet());
    expect(tag).toContain("onViewChange={setView}");
    expect(tag).toContain("onSelectionChange={setSelected}");
    // Both pieces of state are typed as the component types them, not as strings.
    expect(snippet()).toContain("useState<KnowledgeExplorerView>");
    expect(snippet()).toContain("useState<string | null>");
  });

  it("prints the projection only for the fleets that have one", () => {
    const projected = snippet();
    expect(tagText(projected)).toContain("points={POINTS}");
    expect(projected).toContain("const POINTS: KnowledgePoint[] = [");
    expect(projected).toContain('{ memoryId: "refresh", x: 120, y: 96, clusterId: "Authentication" },');
    expect(projected).toContain("Omit `points` and the kit arranges them by topic instead.");
    expect(projected).toContain("import type { KnowledgeExplorerView, MemoryRecord, KnowledgePoint");

    const unprojected = snippet({ dataset: "thin" });
    expect(tagText(unprojected)).not.toContain("points=");
    expect(tagText(unprojected)).not.toContain("relationships=");
    expect(unprojected).not.toContain("KnowledgePoint");
    expect(unprojected).not.toContain("KnowledgeRelationship");
    // The other half of the story: placement left to the kit.
    expect(unprojected).toMatch(/\/\/ 4 memories across \d+ topics/);
  });

  it("prints each relationship with both endpoints and its label", () => {
    const text = snippet();
    expect(text).toContain("const RELATIONSHIPS: KnowledgeRelationship[] = [");
    expect(text).toContain('source: "refresh"');
    expect(text).toContain('target: "retry"');
    expect(text).toContain('label: "retries through"');
  });

  it("folds the library's options into the one bag the component reads", () => {
    const tag = tagText(snippet({ maxHeight: 320, limit: 4, showFilterBar: false, groupByTopic: false }));
    expect(tag).toContain(
      'library={{ showFilterBar: false, groupByTopic: false, maxHeight: 320, limit: 4 }}',
    );
    // Zero on the two number controls means "the component decides", not `maxHeight: 0`.
    expect(tagText(snippet({ maxHeight: 0, limit: 0 }))).not.toContain("library={{");
  });

  it("never prints a library control the reader cannot see", () => {
    // `showSearch` hides behind `showFilterBar`, so its value has nowhere to go.
    const tag = tagText(snippet({ showFilterBar: false, showSearch: false }));
    expect(tag).toContain("library={{ showFilterBar: false }}");
    expect(tag).not.toContain("showSearch");

    const shown = tagText(snippet({ showSearch: false }));
    expect(shown).toContain("showSearch: false");
  });

  it("keeps library controls out of the map view and map controls out of the library view", () => {
    const mapped = tagText(snippet({ view: "map", maxHeight: 320, limit: 6, groupByTopic: false }));
    expect(mapped).not.toContain("library={{");
    expect(mapped).not.toContain("maxHeight");
    expect(mapped).not.toContain("groupByTopic");

    const listed = tagText(snippet({ mapHeight: 480, legendPosition: "right", showLegend: false }));
    expect(listed).not.toContain("map={{");
    expect(listed).not.toContain("legendPosition");
    expect(listed).not.toContain("height:");
  });

  it("folds the map's options into map={{…}} and the lattice into grid", () => {
    const lines = tagText(snippet({ view: "map", gridPattern: "grid", gridShimmer: true }));
    // Shimmer belongs to the dots: on lines the lever is hidden, so it prints nothing.
    expect(lines).toContain('grid: { pattern: "grid" }');
    expect(lines).not.toContain("shimmer");

    const dots = tagText(snippet({ view: "map", gridShimmer: true }));
    expect(dots).toContain("grid: { shimmer: true }");
    // The kit's own lattice is dots, so the pattern key only appears once it changes.
    expect(dots).not.toContain('pattern: "dots"');

    const flat = tagText(snippet({ view: "map", gridPattern: "none", gridShimmer: true }));
    expect(flat).toContain("grid: false");
    expect(flat).not.toContain("shimmer");

    expect(tagText(snippet({ view: "map" }))).not.toContain("map={{");
  });

  it("prints the lattice settings the reader tuned, and only those", () => {
    const tuned = tagText(
      snippet({
        view: "map",
        gridSize: 48,
        gridDotSize: 4,
        gridOpacity: 80,
        gridFade: "vertical",
        gridFadeStart: 40,
      }),
    );
    // Every member the component receives, in the order `GridBackground` takes them.
    expect(tuned).toContain(
      'grid: { size: 48, dotSize: 4, opacity: 0.8, fade: "vertical", fadeStart: 40 }',
    );

    // Only the solid core moves: the fade itself stays the component's own radial.
    const centre = tagText(snippet({ view: "map", gridFadeStart: 40 }));
    expect(centre).toContain("grid: { fadeStart: 40 }");

    // Off is off — a hidden lever's leftover value never reaches the code.
    const flat = tagText(
      snippet({
        view: "map",
        gridPattern: "none",
        gridSize: 48,
        gridOpacity: 80,
        gridFadeStart: 40,
      }),
    );
    expect(flat).toContain("grid: false");
    expect(flat).not.toContain("size:");
    expect(flat).not.toContain("opacity:");
    expect(flat).not.toContain("fadeStart");

    // On lines the dot levers are hidden, so their leftover values stay out too.
    const lined = tagText(snippet({ view: "map", gridPattern: "grid", gridDotSize: 4 }));
    expect(lined).toContain('grid: { pattern: "grid" }');
    expect(lined).not.toContain("dotSize");
  });

  it("writes the map's opt-outs as false rather than as an absent key", () => {
    const tag = tagText(
      snippet({
        view: "map",
        showLegend: false,
        showControls: false,
        hoverHighlight: false,
        showLabels: false,
        autoRevealSelected: false,
        legendPosition: "right",
        mapHeight: 480,
        gridTone: "violet",
        showTitleDivider: true,
      }),
    );
    expect(tag).toContain("showLegend: false");
    expect(tag).toContain("showControls: false");
    expect(tag).toContain("hoverHighlight: false");
    expect(tag).toContain("showLabels: false");
    expect(tag).toContain("autoRevealSelected: false");
    expect(tag).toContain('legendPosition: "right"');
    expect(tag).toContain("height: 480");
    expect(tag).toContain('gridTone: "violet"');
    expect(tag).toContain("showTitleDivider: true");

    const auto = tagText(snippet({ view: "map", legendPosition: "auto", gridTone: "auto" }));
    expect(auto).not.toContain("legendPosition");
    expect(auto).not.toContain("gridTone");
    expect(tagText(snippet({ view: "map", mapHeight: 360 }))).not.toContain("height:");
  });

  it("prints defaultFilters in the shape the component reads", () => {
    expect(tagText(snippet({ filterKind: "pitfall" }))).toContain(
      'defaultFilters={{ kind: ["pitfall"] }}',
    );
    expect(tagText(snippet({ filterStatus: "needs-review" }))).toContain(
      'defaultFilters={{ status: ["needs-review"] }}',
    );
    expect(tagText(snippet({ filterKind: "code", filterStatus: "archived" }))).toContain(
      'defaultFilters={{ kind: ["code"], status: ["archived"] }}',
    );
    expect(tagText(snippet())).not.toContain("defaultFilters");
  });

  it("seeds the search term rather than printing a filter for it", () => {
    expect(tagText(snippet({ query: "retry" }))).toContain('defaultQuery="retry"');
    expect(snippet({ query: "retry" })).not.toMatch(/[\s(]query="retry"/);
    expect(tagText(snippet({ query: "" }))).not.toContain("defaultQuery");
  });

  it("writes booleans bare, their opt-outs as expressions and numbers unquoted", () => {
    expect(tagText(snippet({ loading: true }))).toMatch(/\n\s+loading\n/);
    expect(tagText(snippet({ fullHeight: true }))).toMatch(/\n\s+fullHeight\n/);
    expect(tagText(snippet({ disabled: true }))).toMatch(/\n\s+disabled\n/);
    expect(tagText(snippet({ inspector: false }))).toContain("inspector={false}");
    expect(tagText(snippet({ inspectorWidth: 200 }))).toContain("inspectorWidth={200}");
    expect(tagText(snippet({ inspectorWidth: 200 }))).not.toContain('inspectorWidth="200"');
    expect(tagText(snippet({ variant: "outlined", tone: "emerald", padding: "md", corner: "rounded-lg" }))).toContain(
      'variant="outlined"',
    );
  });

  it("prints the map's format only off its documented rung", () => {
    // The ladder is forwarded, so it prints as the explorer's own prop —
    // and only when the reader moved it, on the view that shows the control.
    expect(tagText(snippet({ view: "map", format: "desktop" }))).not.toContain("format=");
    expect(tagText(snippet({ view: "map", format: "tablet" }))).toContain('format="tablet"');
    expect(tagText(snippet({ view: "map", format: "mobile" }))).toContain('format="mobile"');
    expect(tagText(snippet({ format: "mobile" }))).not.toContain("format=");
  });

  it("maps the placement control onto the one prop that decides it", () => {
    expect(tagText(snippet({ dock: "auto" }))).not.toContain("inspectorStackBelow");
    expect(tagText(snippet({ dock: "always-dock" }))).toContain("inspectorStackBelow={0}");
    expect(tagText(snippet({ dock: "always-stack" }))).toContain("inspectorStackBelow={1200}");

    // The dock floor only means something while the dock is being measured.
    expect(tagText(snippet({ inspectorMinMainWidth: 480 }))).toContain("inspectorMinMainWidth={480}");
    expect(tagText(snippet({ dock: "always-stack", inspectorMinMainWidth: 480 }))).not.toContain(
      "inspectorMinMainWidth",
    );
  });

  it("keeps the inspector's own copy out of the code while its default is in use", () => {
    expect(tagText(snippet())).not.toContain("inspectorTitle");
    expect(tagText(snippet({ inspectorTitle: "What we learned" }))).toContain(
      'inspectorTitle="What we learned"',
    );
    // Clearing the box means the component's own word, not an empty eyebrow.
    expect(tagText(snippet({ inspectorTitle: "" }))).not.toContain("inspectorTitle");
  });

  it("keeps what the component builds for itself out of the caller's hands", () => {
    for (const state of [
      {},
      { view: "map", gridPattern: "grid", showControls: false },
      { loading: true },
      { withActions: true, inspector: false },
      { dataset: "empty" },
    ] as Array<Partial<PlaygroundState>>) {
      const text = snippet(state);
      for (const own of FORBIDDEN) {
        expect(text, `${own} printed as though a caller could pass it`).not.toContain(own);
      }
    }
  });

  it("prints only props the component really has", () => {
    for (const changes of [
      {},
      { view: "map", gridPattern: "grid", gridShimmer: true, gridTone: "amber" },
      { loading: true, disabled: true, fullHeight: true, variant: "glass" },
      { withActions: true, filterKind: "lesson", filterStatus: "active", query: "retry" },
      { dataset: "empty", inspector: false },
      { dock: "always-dock", inspectorWidth: 480, inspectorTone: "violet" },
    ] as Array<Partial<PlaygroundState>>) {
      for (const name of attributesOf(snippet(changes))) {
        expect(REAL_PROPS, `${name} is not a KnowledgeExplorer prop`).toContain(name);
      }
    }
  });

  it("documents every attribute the playground can print", () => {
    for (const field of KNOWLEDGE_EXPLORER_FIELDS) {
      const printed =
        typeof field.prop === "string" ? field.prop : field.emit || field.prop === null ? null : field.id;
      if (printed === null) continue;
      const all = new Set([...EXPLORER_ROWS, ...LIBRARY_ROWS, ...MAP_ROWS]);
      expect(all, `${field.id} prints ${printed}, which no API table documents`).toContain(printed);
    }

    for (const changes of [
      {},
      { view: "map", gridPattern: "grid", mapHeight: 300 },
      { view: "map", format: "mobile" },
      { view: "map", legendMaxHeight: 200 },
      { maxHeight: 240, limit: 5, showSearch: false },
      { inspectorWidth: 200, inspectorTitle: "Notes", inspectorTone: "blue" },
    ] as Array<Partial<PlaygroundState>>) {
      for (const name of attributesOf(snippet(changes))) {
        expect(EXPLORER_ROWS, `${name} is printed but not documented`).toContain(name);
      }
      const code = snippet(changes);
      for (const key of bagKeys(code, "library")) {
        expect(LIBRARY_ROWS, `library={{ ${key} }} is undocumented`).toContain(key);
      }
      for (const key of bagKeys(code, "map")) {
        expect(MAP_ROWS, `map={{ ${key} }} is undocumented`).toContain(key);
      }
      for (const key of bagKeys(code, "defaultFilters")) {
        expect(EXPLORER_ROWS, `defaultFilters={{ ${key} }} is undocumented`).toContain(key);
      }
    }
  });

  it("has one API row per prop, each with a type and a description", () => {
    for (const rows of [EXPLORER_PROPS, LIBRARY_PROPS, MAP_PROPS]) {
      const seen = new Set<string>();
      for (const row of rows) {
        expect(seen, `${row.name} documented twice`).not.toContain(row.name);
        seen.add(row.name);
        expect(row.type, `${row.name} has no type`).not.toBe("");
        expect(row.description.length, `${row.name} has no description`).toBeGreaterThan(20);
      }
    }
  });

  it("keeps the reader-facing copy free of source citations", () => {
    for (const field of KNOWLEDGE_EXPLORER_FIELDS) {
      expect(hasCitation(field.label), `${field.id} label carries a citation`).toBe(false);
      for (const option of field.kind === "choice" ? field.options : []) {
        expect(hasCitation(option.label), `${field.id}/${option.value} carries a citation`).toBe(
          false,
        );
      }
    }
    for (const group of knowledgeExplorerConfig.groups ?? []) {
      expect(hasCitation(group.title), `${group.id} group title carries a citation`).toBe(false);
    }
    for (const state of [
      {},
      { view: "map" },
      { dataset: "empty" },
      { withActions: true },
      { loading: true },
    ] as Array<Partial<PlaygroundState>>) {
      const prose = commentsOf(snippet(state));
      expect(prose.length).toBeGreaterThan(20);
      expect(hasCitation(prose), `the snippet's comments cite source: ${prose}`).toBe(false);
    }
  });

  it("quotes the kit's own copy rather than inventing words for it", () => {
    const en = enCopy();
    for (const [key, value] of Object.entries(COPY)) {
      expect(en, `kit.knowledge.${key} is not "${value}"`).toContain(JSON.stringify(value));
    }
    for (const value of Object.values(KIND_LABELS)) {
      expect(en, `no kind is called "${value}"`).toContain(JSON.stringify(value));
    }
    for (const value of Object.values(STATUS_LABELS)) {
      expect(en, `no status is called "${value}"`).toContain(JSON.stringify(value));
    }
    // The placeholder the limit note is documented to carry.
    expect(COPY.limitReached).toContain("{count}");
  });

  it("ships examples that use real props, real values and no citations", () => {
    const names = kitPropNames();
    for (const [example, code] of EXAMPLES) {
      const tags = kitTagsOf(code);
      expect(tags.length, `${example} prints no kit component`).toBeGreaterThan(0);
      const prose = commentsOf(code);
      expect(prose.length, `${example} says nothing about itself`).toBeGreaterThan(40);
      expect(hasCitation(prose), `${example} cites source in its prose`).toBe(false);
      for (const { tag, attributes } of tags) {
        for (const name of attributes) {
          expect(names, `${example} passes ${name} to <${tag}>`).toContain(name);
        }
      }
    }
  });

  it("keeps the controlled playground and the uncontrolled example apart", () => {
    // The playground is driven, so it never prints the `default*` pair…
    for (const changes of [{}, { dataset: "thin" }, { view: "map" }] as Array<
      Partial<PlaygroundState>
    >) {
      const text = snippet(changes);
      expect(text).not.toContain("defaultView");
      expect(text).not.toContain("defaultSelectedId");
    }
    // …and the example that opts out of driving really does use them.
    expect(workspaceCode).toContain("defaultView=");
    expect(workspaceCode).toContain("defaultSelectedId=");
    expect(tagText(workspaceCode)).not.toContain("onViewChange");
    expect(tagText(workspaceCode)).not.toContain("onSelectionChange");
  });

  it("has an example for every state the page promises to explain", () => {
    const all = EXAMPLES.map(([, code]) => code).join("\n");
    for (const promise of [
      "defaultView",
      "defaultSelectedId",
      "inspectorTitle",
      "inspectorWidth",
      "inspectorMinMainWidth",
      "filterMemories",
      "MemoryGrid",
      "MemoryDetail",
      "MemoryToolbar",
      "MemoryCardAction",
      "onDiagnostics",
      "onTopicSelect",
      "points=",
      "actions=",
    ]) {
      expect(all, `no example explains ${promise}`).toContain(promise);
    }
  });
});
