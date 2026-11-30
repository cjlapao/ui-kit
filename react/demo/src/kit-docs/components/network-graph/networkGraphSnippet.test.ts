/**
 * Guards for the Network Graph playground's Code view and for every claim this page
 * makes about the component, its model and its catalog.
 *
 * Three sources of truth, none of them memory: what `networkGraphCode` really
 * prints, what the interfaces and the model really say in `react/src/components/`
 * and `react/src/components/NetworkGraph/`, and what the five catalogs really
 * contain. The findings worth guarding are that the snippet's generator is the
 * demo's own generator, that the seven bindings in the keyboard table are the
 * seven the handler tests, that the twenty-one strings the page quotes are all
 * twenty-one the namespace has, and that the zoom, the ids and the counts are
 * written by the component in English with no dictionary and no `Intl` behind them.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { findNetworkPath } from "../../../../../src/components/NetworkGraph/model";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  DEFAULT_COUNT,
  ENGLISH_ONLY,
  EXCERPT_GROUPS,
  NEVER_TRANSLATED,
  NETWORK_KEYLESS,
  NETWORK_KEYS,
  NETWORK_TABLES,
  NETWORK_TABLE_TITLES,
  NODE_COUNTS,
  PATH_FROM,
  QUOTE_FILES,
  SELECTABLE_IDS,
  STAGE_HINT,
  TRANSLATED,
  nodeLabel,
  pathTarget,
} from "./networkGraphFixture";
import {
  FIELDS,
  GROUPS,
  NETWORK_GRAPH_CONFIG,
  defaultsOf,
  networkGraphCode,
  networkGraphHintFor,
  networkGraphPropsOf,
  networkOf,
  pathEdgesOf,
} from "./networkGraphPlayground";

import announceCode from "./examples/Announce.tsx?raw";
import basicsCode from "./examples/Basics.tsx?raw";
import communitiesCode from "./examples/Communities.tsx?raw";
import inspectorCode from "./examples/Inspector.tsx?raw";
import largeCode from "./examples/LargeNetwork.tsx?raw";
import pathsCode from "./examples/Paths.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import dataCode from "./data.ts?raw";
import pageCode from "./NetworkGraphPage.tsx?raw";
import stageCode from "./NetworkGraphPlayground.tsx?raw";
import fixtureCode from "./networkGraphFixture.tsx?raw";
import schemaCode from "./networkGraphPlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const FILES = {
  component: "../../../../../src/components/NetworkGraph/NetworkGraph.tsx",
  model: "../../../../../src/components/NetworkGraph/model.ts",
  canvas: "../../../../../src/components/NetworkGraph/useNetworkCanvas.ts",
  types: "../../../../../src/components/NetworkGraph/types.ts",
  sizing: "../../../../../src/components/internal/InspectorResize.tsx",
  catalog: "../../../../../../common/i18n/builtIn/en.ts",
} as const;

const CATALOGS: [string, unknown][] = [
  ["de", DE_KIT_CATALOG],
  ["en", EN_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const catalogEntry = (catalog: unknown, dotted: string): unknown =>
  dotted
    .split(".")
    .reduce<unknown>(
      (node, key) =>
        node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined,
      catalog,
    );

const commentsOf = (code: string): string[] => [
  ...(code.match(/\/\/[^\n]*/g) ?? []),
  ...(code.match(/\/\*[\s\S]*?\*\//g) ?? []),
];

/** The body of an exported interface, brace-matched at column zero. */
const interfaceBody = (source: string, name: string): string => {
  const start = source.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const rest = source.slice(start);
  const end = rest.indexOf("\n}");
  if (end < 0) throw new Error(`${name} never closes`);
  return rest.slice(0, end);
};

/** Every member an interface declares itself, `Pick`s excluded. */
const declaredMembers = (source: string, name: string): string[] =>
  Array.from(
    interfaceBody(source, name).matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\??\s*:/gm),
  ).map((found) => found[1]);

/** The names an interface pulls in from another with `Pick`, read from its union. */
const pickedMembers = (source: string, name: string): string[] => {
  const head = interfaceBody(source, name);
  const pick = /extends[\s\S]*?Pick<[\s\S]*?>/.exec(head);
  if (!pick) return [];
  return Array.from(pick[0].matchAll(/^\s*\|\s*"([A-Za-z][A-Za-z0-9_]*)"/gm)).map(
    (found) => found[1],
  );
};

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState =>
  ({ ...defaultsOf(), ...changes }) as PlaygroundState;

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return networkGraphCode({ state, h: createEmitter(NETWORK_GRAPH_CONFIG, state) });
};

/** One `<NetworkGraph …>` element, from its name to its closing bracket. */
const tagAt = (code: string, start: number): string => {
  let depth = 0;
  let quote = "";
  for (let index = start; index < code.length; index += 1) {
    const char = code[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0 && code.startsWith("/>", index)) return code.slice(start, index + 2);
    if (depth === 0 && code.startsWith(">", index)) return code.slice(start, index + 1);
  }
  throw new Error("the printed <NetworkGraph> never closes");
};

/** The `<NetworkGraph … />` element the Code view prints for a set of knobs. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<NetworkGraph(?=[\s/>])/.exec(code);
  if (!match) throw new Error("the snippet prints no <NetworkGraph>");
  return tagAt(code, match.index);
};

/** A row's prop names, with the bracket that says which type a field belongs to. */
const heads = (name: unknown): string[] =>
  String(name)
    .split(",")
    .map((each) => each.replace(/\s*\([^)]*\)\s*$/, "").trim())
    .filter((each) => each !== "");

/** The attribute names a printed tag carries, with comments and brace bodies emptied. */
const attrNames = (raw: string): string[] => {
  const tag = raw.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    // The opening quote and both braces survive, so `tone="rose"` and `grid={…}` still
    // read as attributes; what is dropped is only what sits between the braces.
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      flat += char;
      continue;
    }
    if (char === "{") {
      depth += 1;
      flat += char;
      continue;
    }
    if (char === "}") {
      depth -= 1;
      flat += char;
      continue;
    }
    if (depth === 0) flat += char;
  }
  return Array.from(
    flat.matchAll(/([A-Za-z][A-Za-z0-9_]*)=(?:"|{)|\s([A-Za-z][A-Za-z0-9_]*)[\s>\/]/g),
  ).map((found) => found[1] ?? found[2] ?? "");
};

const typesSource = read(FILES.types);
const sizingSource = read(FILES.sizing);
const componentSource = read(FILES.component);
const modelSource = read(FILES.model);
const canvasSource = read(FILES.canvas);

/** Everything `NetworkGraphProps` accepts: its own members plus the `Pick`ed panel ones. */
const realProps = (): Set<string> =>
  new Set([
    ...declaredMembers(typesSource, "NetworkGraphProps"),
    ...pickedMembers(typesSource, "NetworkGraphProps"),
    ...declaredMembers(sizingSource, "InspectorSizingProps"),
  ]);

/* ------------------------------------------------- the snippet it prints */

describe("the snippet", { timeout: 60000 }, () => {
  it("imports the component the reader is looking at, and only what the code uses", () => {
    const code = snippet();
    expect(code).toContain('import { NetworkGraph } from "@cjlapao/ui-kit";');
    expect(code).toContain(
      'import type { NetworkGraphCommunity, NetworkGraphEdge, NetworkGraphNode } from "@cjlapao/ui-kit";',
    );
    // The path finder and the viewport type arrive only with the knobs that need them.
    expect(code).not.toContain("findNetworkPath }");
    expect(code).not.toContain("useState");
  });

  it("brings the path finder and the hooks in when the knobs ask for them", () => {
    const code = snippet({ path: true, report: true, customBody: true, inspector: true });
    expect(code).toContain('import { NetworkGraph, findNetworkPath } from "@cjlapao/ui-kit";');
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain("NetworkGraphSelectionInfo");
    expect(code).toContain("NetworkGraphViewport");
  });

  it("says how many nodes the graph was generated with, and answers to the empty knob", () => {
    expect(snippet()).toContain(`// ${DEFAULT_COUNT} nodes across 6 communities.`);
    expect(snippet({ count: "60" })).toContain("// 60 nodes across 6 communities.");
    expect(snippet({ count: "2000" })).toContain("// 2,000 nodes across 6 communities.");
    const bare = snippet({ empty: true });
    expect(bare).toContain("const { nodes: NODES, edges: EDGES } = makeNetwork(0);");
    expect(bare).toContain("// No nodes: the empty state is the component's own");
  });

  it("hoists the same six communities the demo's own data file declares", () => {
    const code = snippet();
    expect(code).toContain("const COMMUNITIES: NetworkGraphCommunity[] = [");
    for (const [, id, label, tone] of dataCode.matchAll(
      /\{ id: "([a-z]+)", label: "([A-Za-z]+)", tone: "([a-z]+)" \}/g,
    )) {
      expect(code, id).toContain(`id: "${id}", label: "${label}", tone: "${tone}"`);
    }
    // A stray comma in a joined literal leaves an empty slot in the array.
    expect(code).not.toContain("},,");
  });

  it("prints the demo's generator, not a paraphrase of it", () => {
    const code = snippet();
    for (const line of [
      "function makeNetwork(count: number) {",
      "const parent = i < 6 ? 0 : (i % 6) + Math.floor(Math.floor(i / 6) / 3) * 6;",
      "target: `node-${Math.min(i - 1, parent)}`,",
      "target: `node-${Math.floor(i * 0.61)}`,",
    ]) {
      expect(dataCode, line).toContain(line);
      expect(code, line).toContain(line);
    }
    expect(code).toContain("const { nodes: NODES, edges: EDGES } = makeNetwork(180);");
  });

  it("asks the model for the path, between the ends the fixture names", () => {
    for (const count of NODE_COUNTS) {
      const code = snippet({ count: String(count), path: true });
      expect(code, String(count)).toContain(
        `const PATH = findNetworkPath(EDGES, "${PATH_FROM}", "${pathTarget(count)}");`,
      );
      expect(code).toContain("highlightedEdgeIds={PATH}");
    }
    expect(snippet({ path: false })).not.toContain("const PATH");
    expect(snippet({ path: false })).not.toContain("highlightedEdgeIds");
  });

  it("drops the route with the graph, rather than printing a path to nothing", () => {
    const code = snippet({ path: true, empty: true });
    expect(code).not.toContain("const PATH");
    expect(code).not.toContain("highlightedEdgeIds");
    expect(code).toContain('import { NetworkGraph } from "@cjlapao/ui-kit";');
  });

  it("prints the lattice only when the knobs ask for something the component would not do", () => {
    // The component's own default is a dot lattice with no sweep.
    expect(componentSource).toContain("grid = true");
    expect(snippet()).not.toContain("grid=");
    expect(snippet({ gridOn: false })).toContain("grid={false}");
    expect(snippet({ gridPattern: "grid" })).toContain(
      'grid={{ pattern: "grid", shimmer: false }}',
    );
    expect(snippet({ gridShimmer: true })).toContain(
      'grid={{ pattern: "dots", shimmer: true }}',
    );
  });

  it("opens on a node the graph can actually reach", () => {
    for (const id of SELECTABLE_IDS) {
      expect(snippet({ selected: id, inspector: true })).toContain(
        `defaultSelectedNodeId="${id}"`,
      );
    }
    expect(snippet({ selected: "none" })).not.toContain("defaultSelectedNodeId");
  });

  it("hands over a body that only uses what the selection info carries", () => {
    const code = snippet({ customBody: true, inspector: true });
    expect(code).toContain("const renderInspectorBody = (");
    expect(code).toContain("renderInspectorBody={renderInspectorBody}");
    const declared = new Set(declaredMembers(typesSource, "NetworkGraphSelectionInfo"));
    for (const found of code.matchAll(/info\.([A-Za-z][A-Za-z0-9_]*)/g)) {
      expect(declared.has(found[1]), `info.${found[1]} is not on the selection info`).toBe(true);
    }
  });

  it("wires the three callbacks only when the reader is asked to watch them", () => {
    const quiet = snippet();
    expect(quiet).not.toContain("onNodeSelect");
    expect(quiet).not.toContain("onViewportChange");
    const loud = snippet({ report: true });
    for (const name of [
      "onNodeSelect={(node) => setSelected(node?.id ?? null)}",
      "onVisibleCommunitiesChange={setVisible}",
      "onViewportChange={setViewport}",
    ]) {
      expect(loud, name).toContain(name);
    }
  });

  it("keeps its own comments free of source citations", () => {
    for (const changes of [
      {},
      { path: true },
      { empty: true },
      { customBody: true, inspector: true },
      { report: true, gridOn: false },
      { variant: "glass", tone: "rose" },
    ]) {
      for (const comment of commentsOf(snippet(changes))) {
        expect(hasCitation(comment), comment.slice(0, 60)).toBe(false);
      }
    }
  });

  it("prints nothing at the defaults the props already carry", () => {
    const tag = tagOf();
    for (const absent of [
      "variant=",
      "showLabels",
      "showControls",
      "hoverHighlight",
      "fullHeight",
      "height=",
      "grid=",
      "inspector=",
    ]) {
      expect(tag, absent).not.toContain(absent);
    }
  });

  it("prints attributes the component actually accepts, and every prop the stage is handed", () => {
    const real = realProps();
    for (const changes of [
      {},
      { path: true, report: true },
      { variant: "glass", tone: "rose", inspector: true, customBody: true },
      { empty: true, loading: true },
    ]) {
      for (const name of attrNames(tagOf(changes))) {
        expect(real.has(name), `${name} is not a prop of NetworkGraph`).toBe(true);
      }
    }
  });

  it("hands the component nothing the component does not accept", () => {
    /*
      The stage renders whatever this builder assembles, so an invented prop would
      reach the component long before a reader saw it in the Code view. The check is
      one-directional on purpose: the snippet may stay quiet about a value the
      component already defaults to, and it does.
    */
    const real = realProps();
    for (const changes of [
      {},
      { path: true, report: true },
      { variant: "glass", tone: "rose", inspector: true, customBody: true },
      { empty: true, loading: true, disabled: true },
    ]) {
      for (const name of Object.keys(networkGraphPropsOf(seeds(changes)))) {
        expect(real.has(name), `${name} is rendered but not declared`).toBe(true);
      }
    }
  });
});

/* ------------------------------------------------ the tables against source */

describe("the prop tables", { timeout: 60000 }, () => {
  it("names only props and fields the source really declares", () => {
    const known = new Set<string>([
      ...realProps(),
      ...declaredMembers(typesSource, "NetworkGraphNode"),
      ...declaredMembers(typesSource, "NetworkGraphEdge"),
      ...declaredMembers(typesSource, "NetworkGraphCommunity"),
      ...declaredMembers(typesSource, "NetworkGraphViewport"),
      ...declaredMembers(typesSource, "NetworkGraphSelectionInfo"),
      ...declaredMembers(typesSource, "NetworkGraphInspectorHelpers"),
      // The page documents the helper the model exports, and nothing else by that name.
      ...Array.from(modelSource.matchAll(/export (?:const|function) ([A-Za-z][A-Za-z0-9_]*)/g)).map(
        (found) => found[1],
      ),
      "…",
    ]);
    for (const table of NETWORK_TABLES) {
      for (const row of table) {
        for (const head of heads(row.name)) {
          expect(known.has(head), `${row.name} is not declared`).toBe(true);
        }
      }
    }
  });

  it("leaves no declared prop of the component out of the first table", () => {
    const printed = new Set(NETWORK_TABLES[0].flatMap((row) => heads(row.name)));
    for (const prop of realProps()) {
      expect(printed.has(prop), `${prop} is undocumented`).toBe(true);
    }
  });

  it("documents every field of the data types it describes", () => {
    const documented = new Set(NETWORK_TABLES.flatMap((table) => table.flatMap((row) => heads(row.name))));
    for (const name of [
      "NetworkGraphNode",
      "NetworkGraphEdge",
      "NetworkGraphCommunity",
      "NetworkGraphViewport",
      "NetworkGraphSelectionInfo",
      "NetworkGraphInspectorHelpers",
    ]) {
      for (const member of declaredMembers(typesSource, name)) {
        expect(documented.has(member), `${name}.${member} is undocumented`).toBe(true);
      }
    }
  });

  it("states the defaults the component's own destructuring carries", () => {
    const rows = new Map<string, (typeof NETWORK_TABLES)[0][0]>();
    for (const row of NETWORK_TABLES[0]) {
      for (const head of heads(row.name)) rows.set(head, row);
    }
    for (const [name, source] of [
      ["height", "height = 480"],
      ["variant", 'variant = "elevated"'],
      ["showCommunities", "showCommunities = true"],
      ["showLabels", "showLabels = false"],
      ["showControls", "showControls = true"],
      ["hoverHighlight", "hoverHighlight = true"],
      ["grid", "grid = true"],
      ["fullWidth", "fullWidth = true"],
      ["fullHeight", "fullHeight = false"],
      ["inspector", "inspector = false"],
      ["legendPosition", 'legendPosition = "auto"'],
      ["inspectorButtonVariant", 'inspectorButtonVariant = "ghost"'],
      ["defaultSelectedNodeId", "defaultSelectedNodeId = null"],
    ] as const) {
      expect(componentSource, source).toContain(source);
      expect(rows.get(name)?.default, name).not.toBeUndefined();
    }
    // The surface tone is renamed on the way in, which the table has to admit.
    expect(componentSource).toContain('tone: surfaceTone = "none"');
  });

  it("keeps the three tables distinct and the titles uncited", () => {
    expect(NETWORK_TABLES).toHaveLength(3);
    expect(NETWORK_TABLE_TITLES).toHaveLength(3);
    for (const title of NETWORK_TABLE_TITLES) expect(hasCitation(title)).toBe(false);
    for (const table of NETWORK_TABLES) {
      expect(new Set(table.map((row) => row.name)).size).toBe(table.length);
      for (const row of table) {
        expect(String(row.description).trim().length, String(row.name)).toBeGreaterThan(0);
        expect(hasCitation(String(row.name)), String(row.name)).toBe(false);
      }
    }
  });
});

/* ------------------------------------------------------ the keyboard tables */

describe("the keyboard tables", { timeout: 60000 }, () => {
  /*
    The handler is the whole authority here: a binding may sit in the table only
    while the component compares `event.key` to it, and the one key the table
    spells "Space" the source spells `" "`.
  */
  const handled = new Set<string>([
    ...Array.from(componentSource.matchAll(/(?:event\.)?key\s*===\s*"([^"]*)"/g)).map(
      (found) => found[1],
    ),
    // The arrows are tested as members of a list rather than one by one, so the list
    // is read too: a binding the handler only walks is still a binding.
    ...Array.from(
      componentSource.matchAll(/\[([^\]]*)\]\.includes\(\s*event\.key\s*\)/g),
    ).flatMap((found) => Array.from(found[1].matchAll(/"([^"]*)"/g)).map((each) => each[1])),
  ]);

  it("claims no binding the handler does not compare against", () => {
    expect([...handled].sort()).toEqual(
      [" ", "+", "-", "=", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowUp", "Escape", "Enter", "Home"].sort(),
    );
    expect(componentSource).toContain('event.key === " "');
    expect(componentSource).toContain('["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]');
    for (const binding of NETWORK_KEYS) {
      for (const key of binding.keys) {
        /*
          Tab is the browser's own: it is in the table because the canvas is a stop in
          the focus order, not because the handler compares against it — a handler that
          did would be fighting the page. The stop itself is checked below.
        */
        if (key === "Tab") continue;
        const written = key === "Space" ? " " : key;
        expect(handled.has(written), `${key} is not bound`).toBe(true);
      }
    }
  });

  it("says the walk wraps, starts from the selection, and follows the visible graph", () => {
    expect(componentSource).toContain("(index + step + visibleNodes.length) % visibleNodes.length");
    expect(componentSource).toContain("n.id === (activeFocus ?? selected)");
    const row = NETWORK_KEYS.find((binding) => binding.keys.includes("ArrowLeft"));
    expect(String(row?.action)).toContain("wraps");
    expect(String(row?.action)).toContain("selected node");
  });

  it("keeps its promise that no branch acts without taking the keystroke first", () => {
    /*
      The page tells a reader the page will not scroll out from under them, which is a
      claim about every branch, not about one — so the handler is read whole and counted.
    */
    const handler = /const keyboard = \(event[\s\S]*?\n  \};/.exec(componentSource)?.[0] ?? "";
    expect(handler, "the component has no keyboard handler to count").toContain(
      "const keyboard = (event",
    );
    expect(handler).toContain("if (locked || event.altKey || event.ctrlKey || event.metaKey) return;");
    // Six acting branches: the arrows, Enter and Space, Escape, Home, and the two zoom keys.
    expect(handler.match(/event\.preventDefault\(\)/g)?.length).toBe(6);
    expect(handler.match(/event\.key === /g)?.length).toBe(9);
    expect(componentSource).toContain("const locked = disabled || loading;");
  });

  it("backs the keys it disclaims with the handler's own early return", () => {
    expect(componentSource).toContain(
      "if (locked || event.altKey || event.ctrlKey || event.metaKey) return;",
    );
    expect(componentSource).toContain("if (!event.ctrlKey) return;");
    expect(componentSource).toMatch(/preventDefault\(\)/);
    const disclaimed = NETWORK_KEYLESS.flatMap((binding) => binding.keys).join(" ");
    expect(disclaimed).toContain("disabled or loading");
    expect(disclaimed).toContain("Letter keys");
    for (const binding of NETWORK_KEYLESS) {
      for (const key of binding.keys) {
        expect(handled.has(key), `${key} is disclaimed but bound`).toBe(false);
      }
    }
  });

  it("grounds the zoom numbers the table quotes in the buttons and the model", () => {
    expect(componentSource).toContain("canvas.zoomBy(1.25)");
    expect(componentSource).toContain("canvas.zoomBy(0.8)");
    expect(componentSource).toContain("disabled={locked || canvas.zoom <= 0.05}");
    expect(componentSource).toContain("disabled={locked || canvas.zoom >= 8}");
    expect(modelSource).toContain("export const clampZoom = (zoom: number) => Math.max(0.05, Math.min(8, zoom));");
    const row = NETWORK_KEYS.find((binding) => binding.keys.includes("-"));
    expect(String(row?.action)).toContain("5% and 800%");
  });

  it("keeps the focus promise the table makes about the canvas", () => {
    expect(componentSource).toContain("tabIndex={locked ? -1 : 0}");
    expect(componentSource).toContain('role="application"');
    const row = NETWORK_KEYS.find((binding) => binding.keys.includes("Tab"));
    expect(String(row?.action)).toContain("tabindex=-1");
  });
});

/* ------------------------------------------------------------- the i18n story */

describe("the internationalization claims", { timeout: 60000 }, () => {
  it("quotes the English catalog's own words, and every one of them exists in five languages", () => {
    for (const [language, catalog] of CATALOGS) {
      for (const row of TRANSLATED) {
        expect(catalogEntry(catalog, row.owner), `${row.owner} in ${language}`).toBeTypeOf(
          "string",
        );
      }
    }
    for (const row of TRANSLATED) {
      expect(catalogEntry(EN_KIT_CATALOG, row.owner), row.owner).toBe(row.text);
    }
  });

  it("lists exactly the strings the namespace holds, so nothing is missing or invented", () => {
    const namespace = catalogEntry(EN_KIT_CATALOG, "kit.networkGraph");
    const keys = Object.keys(namespace as Record<string, unknown>).sort();
    expect(keys).toEqual(TRANSLATED.map((row) => row.owner.split(".").pop()).sort());
    expect(keys).toHaveLength(21);
    for (const [, catalog] of CATALOGS) {
      expect(Object.keys(catalogEntry(catalog, "kit.networkGraph") as object).sort()).toEqual(keys);
    }
  });

  it("keeps the keys a translator might hunt for absent, in every language", () => {
    for (const [language, catalog] of CATALOGS) {
      for (const key of NEVER_TRANSLATED) {
        expect(catalogEntry(catalog, key), `${key} in ${language}`).toBeUndefined();
      }
    }
  });

  it("proves each piece of copy the component writes itself", () => {
    expect(componentSource).toContain("{Math.round(canvas.zoom * 100)}%");
    expect(componentSource).toContain("<code>{selectedNode.id}</code>");
    expect(componentSource).toContain("tabular-nums");
    for (const file of [componentSource, modelSource, canvasSource]) {
      expect(file).not.toMatch(/\bIntl\b/);
    }
    expect(ENGLISH_ONLY.map((row) => row.key)).toEqual([
      "the zoom percentage",
      "the node id",
      "the neighbour and legend counts",
    ]);
  });

  it("lets the caller's words name the graph without moving the role it is given", () => {
    expect(componentSource).toContain('aria-roledescription={t("kit.networkGraph.name")}');
    expect(componentSource).toContain('aria-label={ariaLabel ?? t("kit.networkGraph.name")}');
    const rows = new Map<string, (typeof NETWORK_TABLES)[0][0]>();
    for (const row of NETWORK_TABLES[0]) {
      for (const head of heads(row.name)) rows.set(head, row);
    }
    const described = String(rows.get("ariaLabel")?.description ?? "");
    expect(described).toContain("role description");
    expect(described).not.toContain("sets the role");
  });

  it("has the instructions sentence a reader is pointed at, in the catalog and in the box", () => {
    const instructions = String(catalogEntry(EN_KIT_CATALOG, "kit.networkGraph.instructions"));
    expect(instructions).toContain("Arrow keys browse nodes");
    expect(componentSource).toContain('id={helpId}');
    expect(componentSource).toContain("aria-describedby={helpId}");
    // A German reader gets the same sentence with the German name for the Home key.
    const de = catalogEntry(DE_KIT_CATALOG, "kit.networkGraph.instructions") as string;
    expect(de).toContain("Pos1");
  });

  it("tells which boxes follow the page's direction and which stay put", () => {
    /*
      The paragraph above promises the panels follow the page and the pinned pieces do
      not, so the pinning is read out of the source rather than assumed from Tailwind.
    */
    expect(componentSource).toContain("absolute bottom-3 right-3");
    expect(componentSource).toContain("cj-network-graph__legend-absolute absolute right-0 top-0");
    expect(componentSource).toContain("cj-network-graph__layout relative flex min-w-0 gap-4");
    expect(pageCode).toContain("physical right");
    expect(pageCode).toContain("coordinate system with no");
  });
});

/* ------------------------------------------------------------------ excerpts */

describe("the quotations", { timeout: 60000 }, () => {
  const byName: Record<string, string> = {
    [QUOTE_FILES.component]: componentSource,
    [QUOTE_FILES.model]: modelSource,
    [QUOTE_FILES.canvas]: canvasSource,
    [QUOTE_FILES.types]: typesSource,
    [QUOTE_FILES.catalog]: read(FILES.catalog),
  };

  it("quotes lines the named file still contains, every one of them", () => {
    for (const [title, lines, file] of EXCERPT_GROUPS) {
      const source = byName[file];
      expect(source, `no such quoted file: ${file}`).toBeDefined();
      for (const line of lines) {
        const quoted = line.trim();
        if (!quoted) continue;
        expect(source.includes(quoted), `${title}: ${line}`).toBe(true);
      }
    }
  });

  it("quotes at least one block from every file it names", () => {
    const files = new Set(EXCERPT_GROUPS.map(([, , file]) => file));
    for (const file of Object.values(QUOTE_FILES)) {
      expect(files.has(file), file).toBe(true);
    }
  });

  it("titles its blocks for what they settle, never for a line number", () => {
    expect(EXCERPT_GROUPS.length).toBeGreaterThanOrEqual(10);
    for (const [title, , file] of EXCERPT_GROUPS) {
      expect(hasCitation(title), title).toBe(false);
      expect(hasCitation(file), file).toBe(false);
    }
  });
});

/* ---------------------------------------------------------- the fixture data */

describe("the fixture's own claims", { timeout: 60000 }, () => {
  const READERS = new Set([
    "on", "str", "numOf", "shown", "countOf", "emptyOf", "loadingOf", "selectedOf",
    "pathOnOf", "inspectorOnOf", "customBodyOf", "reportingOf", "gridOnOf",
    "gridPatternOf", "gridShimmerOf", "gridOf", "isGlass", "hasNodes", "reachable",
  ]);

  /** Every state worth asking a predicate about: the defaults and one knob moved. */
  const sweep = (): PlaygroundState[] => {
    const states: PlaygroundState[] = [seeds()];
    for (const field of FIELDS) {
      if (field.kind === "toggle") states.push(seeds({ [field.id]: field.default !== true }));
      if (field.kind === "choice") {
        for (const option of field.options ?? []) {
          states.push(seeds({ [field.id]: option.value }));
        }
      }
      if (field.kind === "number") states.push(seeds({ [field.id]: field.min ?? 0 }));
    }
    return states;
  };

  it("files every lever under a group that is used and cited nowhere", () => {
    expect(new Set(GROUPS.map((group) => group.id)).size).toBe(GROUPS.length);
    const used = new Set(FIELDS.map((field) => field.group).filter(Boolean));
    for (const group of GROUPS) {
      expect(group.title.trim().length, group.id).toBeGreaterThan(0);
      expect(hasCitation(group.title), group.title).toBe(false);
      expect(used.has(group.id), `${group.id} holds nothing`).toBe(true);
    }
  });

  it("keeps all forty-four levers addressable, grouped and cited nowhere", () => {
    expect(FIELDS).toHaveLength(44);
    expect(new Set(FIELDS.map((field) => field.id)).size).toBe(FIELDS.length);
    const groups = new Set(GROUPS.map((group) => group.id));
    const real = realProps();
    for (const field of FIELDS) {
      expect(groups.has(field.group ?? ""), `${field.id} is orphaned`).toBe(true);
      expect(hasCitation(field.label), field.label).toBe(false);
      if (field.kind === "text" && field.placeholder !== undefined) {
        expect(hasCitation(field.placeholder), field.placeholder).toBe(false);
      }
      if (field.prop !== null && field.prop !== undefined) {
        expect(real.has(field.prop), `${field.id} writes a prop that does not exist`).toBe(true);
      }
    }
  });

  it("gives every choice two answers at least, and never cites an option", () => {
    for (const field of FIELDS) {
      if (field.kind !== "choice") continue;
      expect((field.options ?? []).length, field.id).toBeGreaterThanOrEqual(2);
      for (const option of field.options ?? []) {
        expect(hasCitation(option.label), option.label).toBe(false);
        expect(option.label.trim().length, field.id).toBeGreaterThan(0);
      }
    }
  });

  it("lets no lever hide forever, and lets none of them show unconditionally", () => {
    const states = sweep();
    for (const field of FIELDS) {
      if (!field.when) continue;
      const outcomes = states.map((state) => field.when?.(state));
      expect(outcomes.includes(true), `${field.id} can never be reached`).toBe(true);
      expect(outcomes.includes(false), `${field.id} never retires`).toBe(true);
      const written = String(field.when);
      for (const found of written.matchAll(/([A-Za-z][A-Za-z0-9_]*)\s*\(/g)) {
        const name = found[1];
        if (name === "Number" || name === "String") continue;
        expect(READERS.has(name), `${field.id} calls an unknown reader: ${name}`).toBe(true);
      }
    }
  });

  it("offers node counts the generator really builds, with a route through each", () => {
    expect([...NODE_COUNTS]).toEqual([60, 180, 2000]);
    for (const count of NODE_COUNTS) {
      const built = networkOf(count);
      expect(built.nodes).toHaveLength(count);
      expect(new Set(built.nodes.map((node) => node.id)).size).toBe(count);
      const ids = new Set(built.nodes.map((node) => node.id));
      for (const edge of built.edges) {
        expect(ids.has(edge.source), edge.id).toBe(true);
        expect(ids.has(edge.target), edge.id).toBe(true);
      }
      expect(pathEdgesOf(count).length).toBeGreaterThan(0);
      expect(pathEdgesOf(count)).toEqual(
        findNetworkPath(built.edges, PATH_FROM, pathTarget(count)),
      );
      expect(nodeLabel(built.nodes[count - 1].id)).toBe(built.nodes[count - 1].label);
    }
  });

  it("hands the model a graph whose every edge the model can walk", () => {
    const built = networkOf(60);
    expect(findNetworkPath(built.edges, "node-0", "node-0")).toEqual([]);
    expect(
      findNetworkPath([{ id: "a", source: "node-0", target: "node-1" }], "node-0", "node-59"),
    ).toEqual([]);
    for (const id of SELECTABLE_IDS) {
      expect(built.nodes.some((node) => node.id === id), id).toBe(true);
    }
  });

  it("keeps the stage's sentence and the shell's sentence free of citations", () => {
    expect(hasCitation(STAGE_HINT)).toBe(false);
    for (const changes of [
      {},
      { loading: true },
      { empty: true },
      { path: true },
      { inspector: true, customBody: true },
      { ariaLabel: "Service topology" },
      { showControls: false },
    ]) {
      expect(hasCitation(networkGraphHintFor(seeds(changes)))).toBe(false);
    }
  });
});

/* ------------------------------------------------------- the model and canvas */

describe("the model and the canvas", { timeout: 60000 }, () => {
  it("places what the caller did not place, and honours what they did", () => {
    expect(modelSource).toContain("Number.isFinite(node.x) && Number.isFinite(node.y)");
    expect(modelSource).toContain("Number.isFinite(node.radius)");
    expect(modelSource).toContain("Math.max(1, Math.min(40, node.radius!))");
    // A node with no radius is four world units across, whatever the caller meant.
    expect(modelSource).toMatch(/:\s*4,\n/);
  });

  it("bounds the zoom and the hit test the way the page says", () => {
    expect(modelSource).toContain("const reach = Math.max(40, 8 / zoom);");
    expect(modelSource).toContain("const CELL = 64;");
    expect(modelSource).toContain("Math.max(1, width - 64)");
  });

  it("caps a fit at two times, which is the zoom the page says it refuses to pass", () => {
    const fit = /export function fitNetwork[\s\S]*?\n}\n/.exec(modelSource)?.[0] ?? "";
    expect(fit, "the model has no fitNetwork to quote").toContain("export function fitNetwork");
    // The third argument of that Math.min is the cap; without it a wide graph fits past 1.
    expect(fit).toMatch(/,\s*2,\s*\n\s*\),\n\s*\);/);
  });

  it("lets exactly one of the model's exported functions reach the kit's users", () => {
    const kit = read("../../../../../src/index.ts");
    expect(kit).toContain(
      'export { NetworkGraph, findNetworkPath } from "./components/NetworkGraph";',
    );
    for (const internal of ["buildNetwork", "clampZoom", "zoomAt", "fitNetwork", "pickNode"]) {
      expect(kit, `${internal} escapes the model`).not.toContain(internal);
    }
  });

  it("draws labels only where they are legible, and paints the lattice at device density", () => {
    expect(canvasSource).toContain("(showLabels && v.zoom >= 0.8 && nodes.length <= 250)");
    expect(canvasSource).toContain("const dpr = Math.min(window.devicePixelRatio || 1, 2);");
    expect(canvasSource).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
    expect(componentSource).toContain('window.matchMedia("(prefers-reduced-motion: reduce)")');
  });

  it("keeps a hover a hover, and a drag a drag past four pixels", () => {
    expect(componentSource).toContain("if (!hoverHighlight || locked) return;");
    expect(componentSource).toContain("setHovered(node?.id ?? null);");
    expect(componentSource).toMatch(/\) > 4;/);
    expect(componentSource).toContain("data-hovered={");
  });
});

/* --------------------------------------------------------------- the prose */

describe("the page and its examples", { timeout: 60000 }, () => {
  const examples: [string, string][] = [
    ["Basics.tsx", basicsCode],
    ["Communities.tsx", communitiesCode],
    ["Paths.tsx", pathsCode],
    ["Variants.tsx", variantsCode],
    ["Inspector.tsx", inspectorCode],
    ["LargeNetwork.tsx", largeCode],
    ["Announce.tsx", announceCode],
  ];

  it("puts the playground on the page once, and cites the tables by name", () => {
    expect(pageCode).toContain("<NetworkGraphPlayground />");
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("KeyboardSupportTable");
    expect(pageCode).toContain("NETWORK_KEYS");
    expect(pageCode).toContain("NETWORK_KEYLESS");
    expect(pageCode).toContain("NETWORK_TABLES");
    expect(pageCode).toContain("Internationalization");
    expect(pageCode).not.toContain('import React from "react"');
  });

  it("says in its own words that the role description is the kit's", () => {
    expect(pageCode).toContain("no prop moves it");
    expect(pageCode).toContain("<C>aria-roledescription</C> is the catalog string and nothing else");
  });

  it("keeps every citation out of the prose it writes", () => {
    for (const code of [pageCode, stageCode, fixtureCode, schemaCode, ...examples.map(([, code]) => code)]) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), comment.slice(0, 60)).toBe(false);
      }
    }
  });

  it("shows every example as a real graph the kit can render", () => {
    expect(examples).toHaveLength(7);
    for (const [name, code] of examples) {
      expect(code, name).toContain("<NetworkGraph");
      expect(code, name).toContain('from "@cjlapao/ui-kit"');
      expect(code, name).not.toContain('import React from "react"');
      for (const found of code.matchAll(/<NetworkGraph(?=[\s/>])/g)) {
        for (const attr of attrNames(tagAt(code, found.index))) {
          if (attr === "key") continue; // React's own, consumed before the component sees it
          expect(realProps().has(attr), `${name}: ${attr} is not a prop`).toBe(true);
        }
      }
    }
    expect(announceCode).toContain('ariaLabel="Service topology"');
    expect(largeCode).toContain("2000");
    expect(pathsCode).toContain("findNetworkPath");
  });

  it("keeps the stage honest about what it measured", () => {
    expect(stageCode).toContain("factsOf");
    expect(stageCode).toContain("factRowsOf");
    expect(stageCode).toContain("captionOf");
    expect(stageCode).toContain("EventLogControl");
    expect(stageCode).toContain("networkGraphPropsOf");
  });
});
