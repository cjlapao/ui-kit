/**
 * Guards for the Connection Flow playground's Code view, and for every claim this
 * page makes about the component.
 *
 * Three sources of truth, none of them memory: what `connectionFlowCode` really
 * prints, what `ConnectionFlowProps` and the model interfaces really declare in
 * `react/src/components/ConnectionFlow` and `common/connectionFlow`, and what the
 * painter, the editor, the header, the skeleton and the five catalogs really do.
 * The findings worth guarding are that the flow asks the dictionary for nine keys
 * and hardcodes the other sixteen strings it prints; that its keyboard story is
 * five comparisons on `event.key` in three files, so a table claiming an Arrow
 * binding would be a lie; that `renderNode` is one decision for the whole graph;
 * and that two of the props readers reach for do less than their names say.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PropDoc } from "../../shared/A11ySections";
import type {
  PlaygroundField,
  PlaygroundOption,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { ES_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/es";
import { FR_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/fr";
import { PT_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/pt";
import {
  CONNECTIONS,
  DATA,
  FIELDS,
  FLOW_CONFIG,
  GROUPS,
  connectionFlowCode,
  flowPropsOf,
  hintFor,
} from "./connectionFlowPlayground";
import {
  APP_COPY,
  CARDS_ON_STAGE,
  CONNECTION_TABLE_TITLES,
  FLOW_COPY,
  FLOW_KEYS,
  FLOW_KEYLESS,
  FLOW_TABLES,
  NEVER_TRANSLATED,
  SNIPPET_CARD_IDS,
  SPINNER_CATALOG_KEY,
  STAGE_CAPTION,
  STAGE_HINT,
  TRANSLATED_KEYS,
  TRANSLATED_ELSEWHERE,
} from "./connectionFlowFixture";

import captionsCode from "./examples/Captions.tsx?raw";
import connectionTonesCode from "./examples/ConnectionTones.tsx?raw";
import connectorsCode from "./examples/Connectors.tsx?raw";
import customBodyCode from "./examples/CustomBody.tsx?raw";
import edgeStylesCode from "./examples/EdgeStyles.tsx?raw";
import editModeCode from "./examples/EditMode.tsx?raw";
import emptyCode from "./examples/Empty.tsx?raw";
import followActiveCode from "./examples/FollowActive.tsx?raw";
import handleCode from "./examples/Handle.tsx?raw";
import itemsCode from "./examples/Items.tsx?raw";
import liveReleaseCode from "./examples/LiveRelease.tsx?raw";
import loadingCode from "./examples/Loading.tsx?raw";
import pathHighlightCode from "./examples/PathHighlight.tsx?raw";
import pipelineCode from "./examples/Pipeline.tsx?raw";
import progressCode from "./examples/Progress.tsx?raw";
import retryPathsCode from "./examples/RetryPaths.tsx?raw";
import skippedCode from "./examples/Skipped.tsx?raw";
import statusCode from "./examples/Status.tsx?raw";
import structureCode from "./examples/Structure.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import pageCode from "./ConnectionFlowPage.tsx?raw";
import stageCode from "./ConnectionFlowPlayground.tsx?raw";
import schemaCode from "./connectionFlowPlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

/** The same resolution `usePlayground` hands the preview and the Code view. */
const dataOf = (state: PlaygroundState): Record<string, unknown> => {
  const data: Record<string, unknown> = {};
  for (const source of DATA) {
    data[source.id] =
      typeof source.value === "function"
        ? (source.value as (state: PlaygroundState) => unknown)(state)
        : source.value;
  }
  return data;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return connectionFlowCode({
    state,
    data: dataOf(state),
    h: createEmitter(FLOW_CONFIG, state),
  });
};

/** The element itself, from `<ConnectionFlow` to its closing bracket. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<ConnectionFlow[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no flow");
  let depth = 0;
  let quote = "";
  for (let index = match.index; index < code.length; index += 1) {
    const char = code[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0 && code.startsWith("/>", index)) return code.slice(match.index, index + 2);
    if (depth === 0 && code.startsWith(">", index)) return code.slice(match.index, index + 1);
  }
  throw new Error("the printed flow never closes");
};

/** The attribute names a printed tag carries, braces, strings and comments emptied. */
const attrNames = (raw: string): string[] => {
  const tag = raw.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ");
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) {
        quote = "";
        flat += char;
      }
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      flat += char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    flat += depth === 0 ? char : " ";
  }
  const names: string[] = [];
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9]*)(?:=|(?=\s)|(?=\/\>))/g;
  let found: RegExpExecArray | null;
  while ((found = pattern.exec(flat.slice(flat.search(/\s/)))) !== null) names.push(found[1]);
  return names.filter((name, index) => names.indexOf(name) === index);
};

const attributesOf = (changes: Partial<PlaygroundState> = {}): string[] =>
  attrNames(tagOf(changes));

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return kit
    ? kit[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The keys one interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const found = new RegExp(`interface ${iface}(?![A-Za-z0-9_])`).exec(source);
  const start = found ? found.index : -1;
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((m) => m[1]);
};

/** A row name as the source spells it: `dismissGhost(ghostId)` is `dismissGhost`. */
const rowKey = (name: string): string =>
  (name.split(".").pop() ?? name).replace(/\(.*$/, "").trim();

/** Every string any catalog contains, however deep the namespace. */
const catalogValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(catalogValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(catalogValues);
  }
  return [];
};

/** One key, resolved through the dotted path a component asks for. */
const catalogValue = (catalog: unknown, dotted: string): string => {
  let node: unknown = catalog;
  const parts = dotted.split(".");
  const path = (catalog as Record<string, unknown>)[parts[0]] === undefined ? parts.slice(1) : parts;
  for (const part of path) {
    if (!node || typeof node !== "object") return "";
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : "";
};

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string =>
  read("../../../../../../react/src/components/ConnectionFlow/ConnectionFlow.tsx");
const svgFile = (): string =>
  read("../../../../../../react/src/components/ConnectionFlow/ConnectionFlowSvg.tsx");
const editorFile = (): string =>
  read("../../../../../../react/src/components/ConnectionFlow/ConnectionFlowEditor.tsx");
const bodyFile = (): string =>
  read("../../../../../../react/src/components/ConnectionFlow/ConnectionFlowNodeBody.tsx");
const headerFile = (): string =>
  read("../../../../../../react/src/components/ConnectionFlow/ConnectionFlowHeader.tsx");
const skeletonFile = (): string =>
  read("../../../../../../react/src/components/ConnectionFlow/ConnectionFlowSkeleton.tsx");
const typesFile = (): string => read("../../../../../../common/connectionFlow/types.ts");
const themeFile = (): string => read("../../../../../../common/theme/Theme.ts");

/** `DEFAULT_SURFACE_CORNER`, resolved to the string the theme gives it. */
const resolveConstant = (name: string): string => {
  const found = new RegExp(`export const ${name}(?::[^=]+)?=\\s*"([^"]+)"`).exec(themeFile());
  return found ? found[1] : "";
};

const CATALOGS: [string, unknown][] = [
  ["en", EN_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["de", DE_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

const DECLARED = new Set([
  ...declaredKeys(component(), "ConnectionFlowProps"),
  ...declaredKeys(component(), "ConnectionFlowHandle"),
  ...declaredKeys(typesFile(), "ConnectionFlowNode"),
  ...declaredKeys(typesFile(), "ConnectionFlowNodeItem"),
  ...declaredKeys(typesFile(), "ConnectionFlowConnection"),
  ...declaredKeys(typesFile(), "ConnectionFlowConnectorConfig"),
  ...declaredKeys(typesFile(), "ConnectionFlowBranch"),
]);

const TABLE_ROWS: PropDoc[] = FLOW_TABLES.flat();

/** Every key the source actually compares against `event.key`. */
const comparedKeys = (): string[] => {
  const text = `${component()}${svgFile()}${editorFile()}${bodyFile()}${headerFile()}${skeletonFile()}`;
  return [...text.matchAll(/event\.key === ["']([^"']+)["']/g)].map((match) => match[1]);
};

/* ------------------------------------------------------------------ matrix */

const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { loading: true },
  { loading: true, loaderType: "spinner" },
  { editMode: true },
  { ownedCamera: true, followMode: "following" },
  { autoState: false, flowState: "stopped" },
  { childLayout: "chain", chainFailed: false },
  { topology: "explicit" },
  { emptyGraph: true, emptyMessage: "No runs yet" },
  { showHeader: false, progressType: "none" },
  { animated: false },
  { variant: "plain", tone: "blue", raisedSurface: true },
  { showControls: false, interactive: false, fitOnLoad: true },
  { completion: "0.62", maxVisibleItems: "4", dotSpeed: 240, height: 700 },
];

/* ------------------------------------------------------------- the snippet */

describe("the snippet the Code view prints", () => {
  it("prints a flow, its cards, and the application's own readout", { timeout: 30000 }, () => {
    const code = snippet();
    expect(code).toContain('import { ConnectionFlow, type ConnectionFlowNode } from "@cjlapao/ui-kit";');
    expect(code).toContain("const NODES: ConnectionFlowNode[] = [");
    expect(tagOf()).toContain("nodes={NODES}");
    expect(code).toContain(
      "const [selected, setSelected] = useState<ConnectionFlowNode | null>(null);",
    );
    expect(code).toContain("onNodeClick={setSelected}");
    expect(code).toContain(`Selected: \${selected.id}`);
    expect(code).toContain(APP_COPY.unselected);
  });

  it("prints four of the run's cards and says that is what it is doing", { timeout: 30000 }, () => {
    const code = snippet();
    for (const id of SNIPPET_CARD_IDS) expect(code, `${id} is missing`).toContain(`"${id}"`);
    expect(code).toContain("four of the run’s eight cards");
    // The rest of the story stays off the page rather than being truncated.
    expect(code).not.toContain('"staging"');
    expect(code).not.toContain('"announce"');
    // And the stage really is showing more than the snippet prints.
    expect(CARDS_ON_STAGE).toBeGreaterThan(SNIPPET_CARD_IDS.length);
  });

  it("prints the app chrome with the header and drops it with the header", { timeout: 30000 }, () => {
    const code = snippet();
    expect(code).toContain(`eyebrow=${JSON.stringify(APP_COPY.eyebrow)}`);
    expect(code).toContain(`title=${JSON.stringify(APP_COPY.title)}`);
    expect(code).toContain(`subtitle=${JSON.stringify(APP_COPY.subtitle)}`);
    expect(code).toContain(`icon=${JSON.stringify(APP_COPY.icon)}`);
    expect(code).toContain(`tag=${JSON.stringify(APP_COPY.tag)}`);
    expect(code).toContain(`tagTone=${JSON.stringify(APP_COPY.tagTone)}`);
    const bare = snippet({ showHeader: false });
    expect(bare).not.toContain("eyebrow=");
    expect(bare).not.toContain("title=");
    expect(bare).not.toContain("icon=");
    expect(bare).toContain("showHeader={false}");
    // The pill is the header's own switch, not the header's.
    const untagged = snippet({ tagOn: false });
    expect(untagged).not.toContain(`tag=${JSON.stringify(APP_COPY.tag)}`);
    expect(untagged).toContain(`title=${JSON.stringify(APP_COPY.title)}`);
  });

  it("hands the topology over only when the reader takes it by hand", { timeout: 30000 }, () => {
    expect(snippet()).not.toContain("const CONNECTIONS");
    expect(snippet()).not.toContain("connections={CONNECTIONS}");
    const stated = snippet({ topology: "explicit" });
    expect(stated).toContain("connections={CONNECTIONS}");
    expect(stated).toContain("const CONNECTIONS: ConnectionFlowConnection[] = [");
    expect(stated).toContain("the kit infers nothing");
    expect(kitImports({ topology: "explicit" })).toContain("type ConnectionFlowConnection");
    // The array it prints is the array the stage mounts, not a copy of it.
    expect(stated).toContain(`fromId: "${CONNECTIONS[3].fromId}"`);
    expect(stated).toContain(CONNECTIONS[4].description ?? "");
  });

  it("declares the container's rows only when the container is walked", { timeout: 30000 }, () => {
    expect(snippet()).not.toContain("const ROWS");
    expect(snippet()).not.toContain('childLayout: "chain"');
    const walked = snippet({ childLayout: "chain" });
    expect(walked).toContain("const ROWS");
    expect(walked).toContain('childLayout: "chain"');
    expect(walked).toContain(APP_COPY.chainedTitle);
  });

  it("prints numbers as expressions, never as strings", { timeout: 30000 }, () => {
    const code = snippet({ maxVisibleItems: "4", dotSpeed: 240, height: 700, completion: "0.62" });
    expect(code).toContain("maxVisibleItems={4}");
    expect(code).not.toContain('maxVisibleItems="4"');
    expect(code).toContain("dotSpeed={240}");
    expect(code).toContain("height={700}");
    expect(code).toContain("progress={0.62}");
    // A completion figure left to the cards is no figure at all.
    expect(snippet()).not.toContain("progress={");
  });

  it("keeps the camera's own knobs out until the application claims them", { timeout: 30000 }, () => {
    const code = snippet();
    expect(code).not.toContain("followMode");
    expect(code).not.toContain("ConnectionFlowFollowMode");
    const owned = snippet({ ownedCamera: true });
    // `alwaysEmit` on purpose: a controlled camera at rest is still controlled.
    expect(owned).toContain('followMode="off"');
    expect(owned).toContain("followMode={follow}");
    expect(owned).toContain("onFollowModeChange={setFollow}");
    expect(owned).toContain('const [follow, setFollow] = useState<ConnectionFlowFollowMode>("off");');
    expect(kitImports({ ownedCamera: true })).toContain("type ConnectionFlowFollowMode");
  });

  it("asks for edits in the application's voice and never makes one", { timeout: 30000 }, () => {
    const code = snippet({ editMode: true });
    expect(code).toContain("editMode");
    expect(code).toContain("onNodeCreate={(ghostId, placement) => openConfigurator(ghostId, placement)}");
    expect(code).toContain("onConnect={handleRequest}");
    expect(code).toContain("onConnectionEdit={openEditor}");
    expect(code).toContain("onConnectionRemove={handleRequest}");
    expect(snippet()).not.toContain("onNodeCreate");
  });

  it("leaves the knobs it hid out of the code entirely", { timeout: 30000 }, () => {
    // Hidden by `when`, so never rendered and never printed.
    const still = snippet({ animated: false });
    expect(still).not.toContain("dotSpeed");
    expect(still).not.toContain("dotInterval");
    expect(still).toContain("animated={false}");
    const quiet = snippet({ autoState: false, flowState: "stopped" });
    expect(quiet).toContain("flowState=\"stopped\"");
    expect(snippet()).not.toContain("flowState");
    expect(snippet({ loading: false })).not.toContain("loaderType");
    expect(snippet({ loading: true, loaderType: "progress" })).toContain('loaderType="progress"');
    expect(snippet({ emptyGraph: false, emptyMessage: "hello" })).not.toContain("emptyMessage");
    expect(snippet({ emptyGraph: true })).not.toContain("emptyMessage=");
    expect(snippet({ emptyGraph: true, emptyMessage: "No runs yet" })).toContain(
      'emptyMessage="No runs yet"',
    );
  });

  it("prints the two settings the stage picked against the component's own defaults", { timeout: 30000 }, () => {
    const code = snippet();
    // The stage runs 520px tall and derives edge life; the component does neither.
    expect(code).toContain("height={520}");
    expect(code).toContain("autoState");
    // Everything else sits where the component would have put it, so it stays out.
    expect(code).not.toContain("edgeStyle");
    expect(code).not.toContain("ringSize");
    expect(code).not.toContain("dotSpeed");
    expect(code).not.toContain("variant=");
    expect(code).not.toContain("showControls");
  });
});

/* ----------------------------------------------- the stage and the printer */

describe("the stage and the printer agree", () => {
  it("only ever prints a prop the component declares", { timeout: 30000 }, () => {
    for (const changes of MATRIX) {
      for (const name of attributesOf(changes)) {
        expect(DECLARED.has(name), `${name} is printed but never declared`).toBe(true);
      }
    }
  });

  it("documents every prop it can print", { timeout: 30000 }, () => {
    const documented = new Set(TABLE_ROWS.map((row) => row.name));
    for (const changes of MATRIX) {
      for (const name of attributesOf(changes)) {
        expect(documented.has(name), `${name} is printed but never documented`).toBe(true);
      }
    }
  });

  it("mounts what it printed, from one state", { timeout: 30000 }, () => {
    for (const changes of MATRIX) {
      const state = seeds(changes);
      const mounted = flowPropsOf(state, {});
      for (const [key, value] of Object.entries(mounted)) {
        if (value === undefined) continue;
        expect(DECLARED.has(key), `the stage mounts an undeclared ${key}`).toBe(true);
      }
      // The scalars the Code view writes with h.props() are the ones mounted.
      const printed = tagOf(changes);
      for (const id of ["variant", "tone", "size", "corner", "edgeStyle", "ringSize"]) {
        const value = state[id];
        if (typeof value !== "string") continue;
        const expects = value !== (FIELDS.find((field) => field.id === id)?.docDefault ??
          FIELDS.find((field) => field.id === id)?.default);
        expect(
          printed.includes(`${id}="${value}"`),
          `${id}=${value} printed: ${expects}`,
        ).toBe(expects);
      }
    }
  });

  it("hands the whole graph to the canvas and a quarter of it to the page", { timeout: 30000 }, () => {
    const state = seeds();
    const mounted = flowPropsOf(state, {}) as { nodes: { id: string }[] };
    expect(mounted.nodes.length).toBe(CARDS_ON_STAGE);
    expect(snippet()).toContain("four of the run’s eight cards");
    const walked = flowPropsOf(seeds({ childLayout: "chain" }), {}) as {
      nodes: { id: string; childLayout?: string; rows?: unknown[] }[];
    };
    const docker = walked.nodes.find((node) => node.id === "docker");
    expect(docker?.childLayout).toBe("chain");
    expect((docker?.rows ?? []).length).toBeGreaterThan(0);
    expect(flowPropsOf(seeds({ emptyGraph: true }), {})).toMatchObject({ nodes: [] });
  });

  it("keeps the frame the flow has always been previewed in", { timeout: 30000 }, () => {
    // The app chrome is the stage's own, not a bordered box around a bare graph.
    for (const key of ["eyebrow", "title", "subtitle", "icon", "tag", "tagTone"]) {
      expect(schemaCode, `the header's ${key} went missing`).toContain(`APP_COPY.${key}`);
    }
    expect(schemaCode).toContain("520");
    expect(stageCode).toContain("APP_COPY.selected");
    expect(stageCode).toContain("APP_COPY.unselected");
    expect(stageCode).toContain("<ConnectionFlow");
  });
});

/* -------------------------------------------------------------------- hint */

describe("the hint under the controls", () => {
  it("says something true, and never cites a line", { timeout: 30000 }, () => {
    expect(hintFor(seeds())).not.toBe("");
    for (const changes of MATRIX) {
      const hint = hintFor(seeds(changes));
      expect(squash(hint).length).toBeGreaterThan(20);
      expect(hasCitation(hint), `${squash(hint).slice(0, 60)} carries a citation`).toBe(false);
    }
  });

  it("answers the state the reader is actually in", { timeout: 30000 }, () => {
    expect(hintFor(seeds({ emptyGraph: true }))).toContain("subtitle");
    expect(hintFor(seeds({ loading: true }))).toContain("header stays");
    expect(hintFor(seeds({ editMode: true }))).toContain("asks");
    expect(hintFor(seeds({ ownedCamera: true }))).toContain("camera");
    expect(hintFor(seeds({ autoState: false }))).toContain("fallback");
    expect(hintFor(seeds({ childLayout: "chain" }))).toContain("container");
    expect(hintFor(seeds({ topology: "explicit" }))).toContain("inferred");
  });
});

/* ------------------------------------------------- the labels readers choose */

describe("the controls a reader reads", () => {
  it("never puts a source citation in a control's own words", { timeout: 30000 }, () => {
    for (const field of FIELDS) {
      expect(hasCitation(field.label), `${field.id} is labelled with a citation`).toBe(false);
      for (const option of optionsOf(field)) {
        expect(
          hasCitation(option.label),
          `${field.id} offers ${option.value} under a citation`,
        ).toBe(false);
      }
    }
    for (const group of GROUPS) {
      expect(hasCitation(group.title), `${group.id} is titled with a citation`).toBe(false);
    }
  });

  it("keeps the stage's caption and hint free of citations too", { timeout: 30000 }, () => {
    expect(hasCitation(STAGE_CAPTION)).toBe(false);
    expect(hasCitation(STAGE_HINT)).toBe(false);
  });

  it("names every control after something the component really takes", { timeout: 30000 }, () => {
    for (const field of FIELDS) {
      const printsOwn = field.prop !== null && !field.emit;
      if (printsOwn) {
        expect(
          DECLARED.has(field.prop ?? field.id),
          `${field.id} prints an undeclared prop`,
        ).toBe(true);
      }
    }
    for (const source of DATA) {
      if (source.prop) expect(DECLARED.has(source.prop), `${source.id} writes an undeclared prop`).toBe(true);
    }
  });

  it("offers only values the type admits", { timeout: 30000 }, () => {
    // The scales the component's own unions do not spell out live in the theme.
    const source = `${component()}${typesFile()}${themeFile()}`;
    for (const field of FIELDS) {
      for (const option of optionsOf(field)) {
        if (/^-?\d+(\.\d+)?$/.test(option.value)) continue;
        expect(
          new RegExp(`["'\`]${option.value}["'\`]|\\b${option.value}\\b`).test(source),
          `${field.id} offers ${option.value}, which the source never mentions`,
        ).toBe(true);
      }
    }
  });
});

/* ----------------------------------------------------------- the props tables */

describe("the props tables", () => {
  it("is six tables, each with a title of its own", { timeout: 30000 }, () => {
    expect(FLOW_TABLES.length).toBe(6);
    expect(CONNECTION_TABLE_TITLES).toHaveLength(FLOW_TABLES.length);
    expect(new Set(CONNECTION_TABLE_TITLES).size).toBe(CONNECTION_TABLE_TITLES.length);
    for (const table of FLOW_TABLES) expect(table.length).toBeGreaterThan(4);
  });

  it("has one row per prop, and every row is a key the source declares", { timeout: 30000 }, () => {
    for (const row of TABLE_ROWS) {
      expect(row.name, "a row without a name").not.toBe("");
      expect(row.name, `${row.name} names two props at once`).not.toContain("/");
      expect(DECLARED.has(rowKey(row.name)), `${row.name} is declared nowhere`).toBe(true);
    }
  });

  it("types and describes every row it prints", { timeout: 30000 }, () => {
    for (const row of TABLE_ROWS) {
      expect(row.type, `${row.name} has no type`).toBeTruthy();
      expect(squash(String(row.description ?? "")).length, `${row.name} says nothing`).toBeGreaterThan(
        25,
      );
    }
  });

  it("reports the default the destructuring actually holds", { timeout: 30000 }, () => {
    const file = component();
    const from = file.indexOf("function ConnectionFlow(");
    const to = file.indexOf("\n  },\n  ref,", from);
    expect(from, "the component's opening is unrecognisable").toBeGreaterThan(-1);
    expect(to, "the props destructuring is unrecognisable").toBeGreaterThan(from);
    const destructure = file.slice(from, to);
    let checked = 0;
    // Only the component's own table is read against its destructuring; a node's
    // `tone` and the component's `tone` are different props with different defaults.
    for (const row of FLOW_TABLES[0]) {
      const name = rowKey(row.name);
      if (!DECLARED.has(name)) continue;
      if (!row.default) continue;
      const found = new RegExp(`^\\s+${name}(?:\\s*:\\s*[A-Za-z0-9_]+)?\\s*=\\s*([^,\\n]+)`, "m").exec(
        destructure,
      );
      if (!found) continue;
      const actual = found[1].trim().replace(/,$/, "");
      const claims = String(row.default ?? "").replace(/^"|"$/g, "").replace(/`/g, "");
      if (/^-?\d+(\.\d+)?$/.test(actual)) {
        expect(claims, `${name} claims a different default than ${actual}`).toContain(actual);
        checked += 1;
      } else if (/^"[^"]*"$/.test(actual)) {
        const literal = actual.replace(/^"|"$/g, "");
        expect(claims, `${name} claims a different default than ${actual}`).toContain(literal);
        checked += 1;
      } else if (/^[A-Z][A-Z0-9_]*$/.test(actual)) {
        // A named constant is only honest if the row says what it holds.
        const literal = resolveConstant(actual);
        expect(literal.length, `${actual} is not a string the theme defines`).toBeGreaterThan(0);
        expect(claims, `${name} claims a different default than ${actual} (${literal})`).toContain(literal);
        checked += 1;
      }
    }
    // Not a test that quietly checks nothing.
    expect(checked).toBeGreaterThan(10);
  });

  it("documents the whole component, not the parts that are easy", { timeout: 30000 }, () => {
    const own = declaredKeys(component(), "ConnectionFlowProps");
    const documented = new Set(TABLE_ROWS.map((row) => row.name));
    for (const name of own) {
      expect(documented.has(name), `${name} is a prop no table mentions`).toBe(true);
    }
    const named = new Set([...documented].map((row) => rowKey(row)));
    for (const name of declaredKeys(component(), "ConnectionFlowHandle")) {
      expect(named.has(name), `${name} is on the ref but nowhere in the docs`).toBe(true);
    }
  });
});

/* ------------------------------------------------------------- the keyboard */

describe("the keyboard, as the source really has it", () => {
  it("claims no binding the component never compares", { timeout: 30000 }, () => {
    const compared = new Set(comparedKeys());
    // Tab is the browser's, on elements the kit left as buttons.
    const BROWSERS = new Set(["Tab", "Space", "Enter"]);
    expect(compared.size).toBeGreaterThan(0);
    for (const binding of FLOW_KEYS) {
      for (const key of binding.keys) {
        const hit = compared.has(key) || (BROWSERS.has(key) && (compared.has("Enter") || compared.has(" ")));
        expect(hit, `${key} is claimed but never compared`).toBe(true);
      }
    }
  });

  it("lists as silent the keys the source never reads", { timeout: 30000 }, () => {
    const compared = comparedKeys();
    for (const binding of FLOW_KEYLESS) {
      for (const key of binding.keys) {
        // Only the real key names can be checked; a phrase describes a gesture.
        if (!/^(?:Arrow[A-Za-z]+|Home|End|Tab|Escape|Enter|Delete|Backspace)$/.test(key)) continue;
        expect(compared, `${key} is listed as silent but is compared somewhere`).not.toContain(key);
      }
    }
    // The one set the whole honesty of the table rests on.
    expect(compared).not.toContain("ArrowLeft");
    expect(compared).not.toContain("ArrowRight");
  });

  it("compares exactly the keys the two tables account for", { timeout: 30000 }, () => {
    const compared = new Set(comparedKeys());
    const claimed = new Set<string>();
    for (const binding of [...FLOW_KEYS]) for (const key of binding.keys) claimed.add(key);
    // The source spells Space as " ".
    claimed.add(" ");
    for (const key of compared) {
      expect(claimed.has(key), `${key} is compared but no row accounts for it`).toBe(true);
    }
    expect(compared.has("Escape")).toBe(true);
    expect(compared.has("Delete")).toBe(true);
    expect(compared.has("Backspace")).toBe(true);
  });

  it("puts the handlers where the table says they are", { timeout: 30000 }, () => {
    // Cards and lines are in the painter; Escape-during-drag is the editor's.
    expect(svgFile()).toContain("event.key === 'Enter'");
    expect(svgFile()).toContain("event.key === 'Delete'");
    expect(editorFile()).toContain("event.key === 'Escape'");
    // And nowhere else: the loader, the header and the body are keyboard-silent.
    expect(bodyFile()).not.toContain("event.key");
    expect(headerFile()).not.toContain("event.key");
    expect(skeletonFile()).not.toContain("event.key");
    expect(component()).not.toContain("event.key");
  });
});

/* ------------------------------------------------------------------- i18n */

describe("what the flow translates, and what it does not", () => {
  it("uses nine keys, and every one of them is in all five catalogs", { timeout: 30000 }, () => {
    expect(TRANSLATED_KEYS).toHaveLength(9);
    for (const entry of TRANSLATED_KEYS) {
      for (const [locale, catalog] of CATALOGS) {
        const value = catalogValue(catalog, entry.key);
        expect(value.length, `${entry.key} is missing from ${locale}`).toBeGreaterThan(0);
      }
    }
    // And the components that ask are the two the topic names.
    expect(svgFile()).toContain("useKitT");
    expect(editorFile()).toContain("useKitT");
    expect(component()).not.toContain("useKitT");
    expect(bodyFile()).not.toContain("useKitT");
    expect(headerFile()).not.toContain("useKitT");
  });

  it("leaves six strings in English that no catalog has, in any language", { timeout: 30000 }, () => {
    for (const [locale, catalog] of CATALOGS) {
      const values = catalogValues(catalog);
      for (const text of NEVER_TRANSLATED) {
        expect(
          values.some((value) => value.includes(text)),
          `“${text}” turned up translated in ${locale}`,
        ).toBe(false);
      }
    }
    // Those strings really are what the component prints.
    const file = `${component()}${bodyFile()}`;
    expect(file).toContain(`"${FLOW_COPY.emptyTitle}"`);
    expect(file).toContain(`"${FLOW_COPY.loading}"`);
    expect(file).toContain(FLOW_COPY.fit);
  });

  it("ships the same words elsewhere in the kit, which is the point", { timeout: 30000 }, () => {
    expect(TRANSLATED_ELSEWHERE.length).toBeGreaterThan(4);
    for (const row of TRANSLATED_ELSEWHERE) {
      const english = catalogValue(EN_KIT_CATALOG, row.owner);
      expect(
        english.toLowerCase().includes(row.text.toLowerCase()),
        `${row.text} is not what ${row.owner} says in English`,
      ).toBe(true);
      for (const [locale, catalog] of CATALOGS) {
        expect(
          catalogValue(catalog, row.owner).length,
          `${row.owner} is empty in ${locale}`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it("names the header's spinner from the catalog and the loader's from a literal", { timeout: 30000 }, () => {
    for (const [locale, catalog] of CATALOGS) {
      expect(catalogValue(catalog, SPINNER_CATALOG_KEY).length, `no spinner word in ${locale}`).toBeGreaterThan(
        0,
      );
    }
    // One is handed the English, the other is left to ask.
    expect(component()).toContain(`ariaLabel="${FLOW_COPY.loading}"`);
    expect(headerFile() + component()).toContain("ProgressSpinner");
    expect(bodyFile()).toContain("moreLabel");
    expect(bodyFile()).toContain("lessLabel");
    // And the flow never passes them, which is why no application can localise them.
    expect(component()).not.toContain("moreLabel=");
    expect(component()).not.toContain("lessLabel=");
  });

  it("keeps the physical directions physical", { timeout: 30000 }, () => {
    const files = `${component()}${svgFile()}${bodyFile()}${headerFile()}`;
    expect(files).not.toContain('dir=');
    expect(files).not.toMatch(/\brtl\b/i);
    const sides = `${typesFile()}${read("../../../../../../common/connectionFlow/anchors.ts")}${component()}`;
    for (const side of ["top", "right", "bottom", "left"]) {
      expect(sides.includes(`"${side}"`), `the side ${side} is spelled nowhere`).toBe(true);
    }
  });
});

/* ---------------------------------------------------------------- examples */

describe("the examples the page mounts", () => {
  const EXAMPLES: [string, string][] = [
    ["LiveRelease", liveReleaseCode],
    ["FollowActive", followActiveCode],
    ["EditMode", editModeCode],
    ["ConnectionTones", connectionTonesCode],
    ["Captions", captionsCode],
    ["RetryPaths", retryPathsCode],
    ["EdgeStyles", edgeStylesCode],
    ["Items", itemsCode],
    ["Status", statusCode],
    ["Variants", variantsCode],
    ["Connectors", connectorsCode],
    ["Structure", structureCode],
    ["Pipeline", pipelineCode],
    ["PathHighlight", pathHighlightCode],
    ["Progress", progressCode],
    ["Skipped", skippedCode],
    ["Loading", loadingCode],
    ["Empty", emptyCode],
    ["CustomBody", customBodyCode],
    ["Handle", handleCode],
  ];

  it("mounts every one of them, with its own source to read", { timeout: 30000 }, () => {
    for (const [name, code] of EXAMPLES) {
      expect(pageCode, `${name} is imported but never mounted`).toContain(`<${name}`);
      expect(pageCode, `${name} has no code shown`).toContain(`./examples/${name}.tsx?raw`);
      expect(code, `${name} paints no flow`).toContain("<ConnectionFlow");
      expect(code).toContain('from "@cjlapao/ui-kit"');
    }
  });

  it("keeps source citations out of the comments a reader copies", { timeout: 30000 }, () => {
    for (const [name, code] of EXAMPLES) {
      const comments = [...code.matchAll(/\/\*[\s\S]*?\*\/|(?:^|\s)\/\/[^\n]*/g)]
        .map((match) => match[0])
        .join("\n");
      expect(hasCitation(comments), `${name} annotates its code with a citation`).toBe(false);
    }
  });

  it("shows the loader as three treatments over an absent canvas", { timeout: 30000 }, () => {
    expect(loadingCode).toContain("CONNECTION_FLOW_LOADERS");
    expect(loadingCode).toContain("loaderType={loaderType}");
    expect(loadingCode).toContain("loading={loading}");
    expect(loadingCode).toContain("aria-pressed");
    expect(loadingCode).toContain("progressType");
  });

  it("shows the empty state's title as the only translatable half", { timeout: 30000 }, () => {
    expect(emptyCode).toContain("emptyMessage=");
    expect(emptyCode).toContain("const NOTHING: ConnectionFlowNode[] = []");
    expect(emptyCode).toContain(FLOW_COPY.emptyTitle);
    expect(emptyCode).toContain(FLOW_COPY.emptySubtitle);
  });

  it("hands the cards it does not customise back to the kit", { timeout: 30000 }, () => {
    expect(customBodyCode).toContain("renderNode={(laid) =>");
    expect(customBodyCode).toContain("ConnectionFlowNodeBody");
    expect(customBodyCode).toContain("metrics={");
    expect(customBodyCode).toContain("options={");
    expect(customBodyCode).toContain("expanded={");
    expect(customBodyCode).toContain("height: 132");
    expect(customBodyCode).toContain("event.stopPropagation()");
    expect(customBodyCode).toContain("aria-label=");
  });

  it("uses every command the ref exposes", { timeout: 30000 }, () => {
    expect(handleCode).toContain("useRef<ConnectionFlowHandle | null>(null)");
    for (const method of [
      "fit()",
      "zoomIn()",
      "zoomOut()",
      "setZoom(1)",
      "pauseFollowing()",
      "resumeFollowing()",
      "dismissGhost(",
    ]) {
      expect(handleCode, `the handle example never calls ${method}`).toContain(
        `flow.current?.${method}`,
      );
    }
    expect(handleCode).toContain("minZoom=");
    expect(handleCode).toContain("maxZoom=");
    expect(handleCode).toContain("onZoomChange=");
  });
});

/* ------------------------------------------------------------------- page */

describe("the page itself", () => {
  it("carries the four sections a docs page owes a reader", { timeout: 30000 }, () => {
    expect(pageCode).toContain("PropsTable");
    expect(pageCode).toContain("KeyboardSupportTable");
    expect(pageCode).toContain('title="Screen reader"');
    expect(pageCode).toContain('title="Keyboard support"');
    expect(pageCode).toContain('title="Internationalization"');
    expect(stageCode).toContain("<Playground");
    expect(stageCode).toContain("usePlayground(FLOW_CONFIG)");
    expect(stageCode).toContain("code={connectionFlowCode}");
  });

  it("says which props do less than their names promise", { timeout: 30000 }, () => {
    expect(pageCode).toContain("What the knobs cannot tell you");
    for (const claim of ["animated", "showControls", "followMode", "interactive"]) {
      expect(pageCode).toContain(claim);
    }
  });
});
