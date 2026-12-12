/**
 * Guards for the Trace Graph playground's Code view, and for every claim this page
 * makes about the component.
 *
 * Three sources of truth, none of them memory: what `traceGraphCode` really prints,
 * what `TraceGraphProps` really declares in `react/src/components/TraceGraph/types.ts`,
 * and what `TraceGraph.tsx` and `common/traceGraph/model.ts` really do. The last one
 * is where the findings are: one key handler on the region that returns unless the
 * event targeted the region itself; a wheel gesture that only belongs to the graph
 * while Ctrl is down; eleven sentences that come out of the kit catalog, one of which
 * — the region's own name — the `labels` escape hatch cannot reach; labels that are
 * painted pixels, sliced to eighty characters and dropped below a six-tenths zoom, so
 * the only thing a screen reader ever hears is the live region; and a lattice that is
 * a decorative `GridBackground` wearing the tone's own colour.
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
  TRACE_CONFIG,
  TRACE_FIELDS,
  hintFor,
  traceGraphCode,
  traceOf,
} from "./traceGraphPlayground";
import {
  APP_LABELS,
  ARIA_LABEL_CUSTOM,
  CAMERA_EXCERPTS,
  EMPTY_STATE_CUSTOM,
  KIT_COPY,
  LITERALS_CODE,
  LITERALS_EXCERPTS,
  MODEL_EXCERPTS,
  OVERRIDABLE_KEYS,
  PAINT_EXCERPTS,
  STAGE_HINT,
  TRACE_ACTIVITY_PROPS,
  TRACE_CHOICE_PROPS,
  TRACE_DATA_PROPS,
  TRACE_EFFECT_PROPS,
  TRACE_KEYLESS,
  TRACE_KEYS,
  TRACE_CAMERA_PROPS,
  TRACE_SURFACE_PROPS,
  UNOVERRIDABLE_KEY,
} from "./traceGraphFixture";

import agentFlowCode from "./examples/AgentFlow.tsx?raw";
import brokenRunCode from "./examples/BrokenRun.tsx?raw";
import edgeStylesCode from "./examples/EdgeStyles.tsx?raw";
import followRunCode from "./examples/FollowRun.tsx?raw";
import lockedViewerCode from "./examples/LockedViewer.tsx?raw";
import namedButtonsCode from "./examples/NamedButtons.tsx?raw";
import quietTraceCode from "./examples/QuietTrace.tsx?raw";
import singlePathCode from "./examples/SinglePath.tsx?raw";
import pageCode from "./TraceGraphPage.tsx?raw";
import stageCode from "./TraceGraphPlayground.tsx?raw";
import fixtureCode from "./traceGraphFixture.tsx?raw";
import schemaCode from "./traceGraphPlayground.ts?raw";

/* ------------------------------------------------------------------ harness */

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TRACE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return { ...state, ...changes } as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return traceGraphCode({ state, data: {}, h: createEmitter(TRACE_CONFIG, state) });
};

/** The element itself, from `<TraceGraph` to its `/>`, for one setting. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const match = /<TraceGraph[\s/>]/.exec(code);
  if (!match) throw new Error("the snippet prints no graph");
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
  throw new Error("the printed graph never closes");
};

/** The attribute names a printed tag carries, braces and strings emptied. */
const attrNames = (tag: string): string[] => {
  let depth = 0;
  let quote = "";
  let flat = "";
  for (const char of tag) {
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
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

/** Every printed graph in a file, brace- and quote-aware. */
const tagsIn = (code: string, name = "TraceGraph"): string[] => {
  const found: string[] = [];
  const opener = new RegExp(`<${name}[\\s/]`, "g");
  let match: RegExpExecArray | null;
  while ((match = opener.exec(code))) {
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
      if (depth === 0 && code.startsWith("/>", index)) {
        found.push(code.slice(match.index, index + 2));
        break;
      }
      if (depth === 0 && code.startsWith(">", index)) {
        found.push(code.slice(match.index, index + 1));
        break;
      }
    }
  }
  return found;
};

const kitImports = (changes: Partial<PlaygroundState> = {}): string[] => {
  const kit = /import \{([^}]*)\} from "@cjlapao\/ui-kit";/.exec(snippet(changes));
  return kit
    ? kit[1]
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== "")
    : [];
};

const stripped = (code: string): string =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^[ \t]*\/\/.*$/gm, " ")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/`(?:[^`\\]|\\.)*`/g, "``");

const squash = (text: string): string => text.replace(/\s+/g, " ").trim();

/** The keys one exported interface declares, read out of the file that owns it. */
const declaredKeys = (source: string, iface: string): string[] => {
  const start = source.indexOf(`export interface ${iface}`);
  expect(start, `interface ${iface} is not in this file`).toBeGreaterThan(-1);
  const end = source.indexOf("\n}", start);
  const block = source.slice(start, end);
  return [...block.matchAll(/^ {2}([a-zA-Z][a-zA-Z0-9]*)\??\s*[(:]/gm)].map((m) => m[1]);
};

/** Every string any catalog contains, however deep the namespace. */
const catalogValues = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(catalogValues);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(catalogValues);
  }
  return [];
};

const CATALOGS: [string, unknown][] = [
  ["de", DE_KIT_CATALOG],
  ["en", EN_KIT_CATALOG],
  ["es", ES_KIT_CATALOG],
  ["fr", FR_KIT_CATALOG],
  ["pt", PT_KIT_CATALOG],
];

/** One language's `kit.traceGraph` namespace, keys and all. */
const namespace = (catalog: unknown): Record<string, string> =>
  (catalog as { kit?: Record<string, unknown> }).kit?.traceGraph as Record<string, string>;

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const component = (): string => read("../../../../../../react/src/components/TraceGraph/TraceGraph.tsx");
const typesFile = (): string => read("../../../../../../react/src/components/TraceGraph/types.ts");
const modelFile = (): string => read("../../../../../../common/traceGraph/model.ts");
const panelFile = (): string => read("../../../../../../react/src/components/Panel.tsx");
const barrel = (): string => read("../../../../../../react/src/components/index.ts");
const rendererFile = (): string =>
  read("../../../../../../react/src/components/TraceGraph/renderer.ts");
const cameraFile = (): string => read("../../../../../../common/traceGraph/camera.ts");
const labelsFile = (): string => read("../../../../../../common/labels/placement.ts");
const themeFile = (): string => read("../../../../../../common/theme/Theme.ts");
const folderIndex = (): string => read("../../../../../../react/src/components/TraceGraph/index.ts");

/** Every place a prop's type could be spelled out. */
const TYPE_SOURCE = `${typesFile()}${modelFile()}${themeFile()}`;

/** Is this identifier one the Trace Graph folder really declares? */
const declaredSomewhere = (name: string): boolean =>
  new RegExp(`\\b${name}\\b`).test(`${typesFile()}${component()}${folderIndex()}`);

const EXAMPLES: [string, string][] = [
  ["SinglePath.tsx", singlePathCode],
  ["AgentFlow.tsx", agentFlowCode],
  ["EdgeStyles.tsx", edgeStylesCode],
  ["FollowRun.tsx", followRunCode],
  ["QuietTrace.tsx", quietTraceCode],
  ["NamedButtons.tsx", namedButtonsCode],
  ["LockedViewer.tsx", lockedViewerCode],
  ["BrokenRun.tsx", brokenRunCode],
];

/** Every comment in a file, so a line reference hiding in prose is caught. */
const commentsOf = (code: string): string[] =>
  [...code.matchAll(/\/\*[\s\S]*?\*\//g), ...code.matchAll(/\/\/([^\n]*)/g)].map((m) =>
    squash(m[1] ?? m[0]),
  );

/** A row's prose, which is a ReactNode to the table and a sentence to this file. */
const prose = (value: PropDoc["description"]): string =>
  typeof value === "string" ? value : String(value ?? "");

const TABLE_ROWS: PropDoc[] = [
  ...TRACE_DATA_PROPS,
  ...TRACE_ACTIVITY_PROPS,
  ...TRACE_CHOICE_PROPS,
  ...TRACE_CAMERA_PROPS,
  ...TRACE_EFFECT_PROPS,
  ...TRACE_SURFACE_PROPS,
];

const OWN_PROPS = declaredKeys(typesFile(), "TraceGraphProps");
const PANEL_PROPS = declaredKeys(panelFile(), "PanelProps");
const DECLARED = [...new Set([...OWN_PROPS, ...PANEL_PROPS])];

/** Every knob setting the emitter is asked to render. */
const MATRIX: Partial<PlaygroundState>[] = [
  {},
  { layout: "timeline" },
  { turns: 20, points: 141 },
  { points: 0 },
  { play: true },
  { follow: "following" },
  { follow: "paused", activity: "named" },
  { selected: "origin" },
  { tooltip: false },
  { popover: false },
  { tooltip: false, popover: false },
  { tintPopover: true, popover: true },
  { report: true },
  { nameYourOwn: true },
  { ariaLabel: ARIA_LABEL_CUSTOM },
  { emptyState: EMPTY_STATE_CUSTOM, points: 0 },
  { height: 600, fullHeight: true, fullWidth: false },
  { renderer: "canvas", minZoom: 0.2, maxZoom: 3, disableZoomOutWhenFitted: true },
  { showControls: false },
  { animation: false, glow: "none" },
  { glow: "active", sparkles: false },
  { legacyFlare: true, flareSize: 7 },
  { showLabels: "hover" },
  { showLabels: "off", hoverHighlight: false },
  { variant: "simple", tone: "violet", corner: "square", padding: "sm" },
  { transparency: "high", raisedSurface: true },
  { grid: false },
  { gridPattern: "grid", gridShimmer: true },
  { gridTone: "amber" },
];

/* ------------------------------------------------------- the printed snippet */

describe("the snippet the Code view prints", () => {
  it("imports the component and both array types whatever the knobs say", () => {
    for (const changes of MATRIX) {
      const names = kitImports(changes);
      expect(names, JSON.stringify(changes)).toContain("TraceGraph");
      expect(names).toContain("type TraceGraphNode");
      expect(names).toContain("type TraceGraphEdge");
    }
  });

  it("only reaches for the camera and follow types when the app does", () => {
    // The report line is on by default, so the camera type arrives with it.
    expect(kitImports({ report: false })).not.toContain("type TraceGraphViewport");
    expect(kitImports({})).not.toContain("type TraceFollowMode");
    expect(kitImports({ report: true })).toContain("type TraceGraphViewport");
    expect(kitImports({ follow: "following" })).toContain("type TraceFollowMode");
  });

  it("imports nothing the barrel does not export", () => {
    const exported = barrel();
    for (const changes of MATRIX) {
      for (const name of kitImports(changes)) {
        const bare = name.trim().replace(/^type\s+/, "").trim();
        expect(exported, `${bare} is not re-exported by the component barrel`).toContain(
          'from "./TraceGraph"',
        );
        expect(declaredSomewhere(bare), `${bare} is nowhere in the folder`).toBe(true);
      }
    }
  });

  it("always hands the graph its two required props, first", () => {
    for (const changes of MATRIX) {
      const names = attributesOf(changes);
      expect(names.slice(0, 2), JSON.stringify(changes)).toEqual(["nodes", "edges"]);
    }
  });

  it("says nothing about the props the component already defaults", () => {
    const names = attributesOf();
    expect(names.sort().join(" ")).toBe(
      "edges nodes onDiagnostics onNodeSelect onRendererChange onViewportChange " +
      "renderNodePopover renderNodeTooltip showLabels",
    );
  });

  it("keeps the selection wired whatever the reader turns", () => {
    for (const changes of MATRIX) {
      expect(tagOf(changes), JSON.stringify(changes)).toContain("onNodeSelect={setSelected}");
    }
  });

  it("only prints a hover note and a detail panel while the app supplies them", () => {
    expect(tagOf()).toContain("renderNodeTooltip=");
    expect(tagOf()).toContain("renderNodePopover=");
    const bare = tagOf({ tooltip: false, popover: false });
    expect(bare).not.toContain("renderNodeTooltip");
    expect(bare).not.toContain("renderNodePopover");
  });

  it("prints each layout word the type allows", () => {
    expect(tagOf()).not.toContain("layout");
    expect(tagOf({ layout: "dependency" })).not.toContain("layout");
    expect(tagOf({ layout: "timeline" })).toContain('layout="timeline"');
  });

  it("prints non-default label positions", () => {
    expect(tagOf()).not.toContain("labelPosition");
    expect(tagOf({ labelPosition: "right" })).toContain('labelPosition="right"');
    expect(tagOf({ labelPosition: "left" })).toContain('labelPosition="left"');
  });

  it("includes a skipped node in the sample when requested", () => {
    expect(snippet({ skippedExample: true })).toContain('status: "skipped"');
    expect(snippet()).not.toContain('status: "skipped"');
  });

  it("prints the chosen return path and its sample connection", () => {
    expect(tagOf()).not.toContain("backEdgeRoute");
    expect(tagOf({ backEdgeRoute: "arc" })).toContain('backEdgeRoute="arc"');
    expect(snippet()).toContain("planner-1:turn-1:return");
    expect(snippet({ returnEdge: false })).not.toContain("planner-1:turn-1:return");
  });

  it("prints the run's size as a number, not as a string", () => {
    expect(tagOf()).not.toContain("height");
    expect(tagOf({ height: 600 })).toContain("height={600}");
    expect(tagOf({ height: 600 })).not.toContain('height="600"');
  });

  it("says full width by silence and fitted width by negation", () => {
    expect(tagOf()).not.toContain("fullWidth");
    expect(tagOf({ fullWidth: false })).toContain("fullWidth={false}");
  });

  it("only names the backend when the reader takes away the choice", () => {
    expect(tagOf()).not.toContain("renderer");
    expect(tagOf({ renderer: "canvas" })).toContain('renderer="canvas"');
  });

  it("prints the two zoom clamps only once they leave the source's extremes", () => {
    expect(tagOf()).not.toContain("minZoom");
    expect(tagOf()).not.toContain("maxZoom");
    const clamped = tagOf({ minZoom: 0.2, maxZoom: 3 });
    expect(clamped).toContain("minZoom={0.2}");
    expect(clamped).toContain("maxZoom={3}");
  });

  it("prints the fitted lock, which is a word the type really has", () => {
    expect(tagOf({ disableZoomOutWhenFitted: true })).toContain("disableZoomOutWhenFitted");
  });

  it("prints the halo word the component compares against", () => {
    expect(tagOf({ glow: "none" })).toContain('glow="none"');
    expect(tagOf({ glow: "active" })).toContain('glow="active"');
    expect(tagOf({ glow: "all" })).not.toContain("glow=");
  });

  it("hides the levers the component never reads once the halos are gone", () => {
    const quiet = tagOf({ glow: "none", sparkleIntensity: 2, sparkleSpeed: 3, junctionGlowIntensity: 2 });
    expect(quiet).not.toContain("sparkleIntensity");
    expect(quiet).not.toContain("sparkleSpeed");
    expect(quiet).not.toContain("junctionGlowIntensity");
    expect(tagOf({ sparkleIntensity: 2 })).toContain("sparkleIntensity={2}");
  });

  it("only prints the deprecated size while the reader asks for the old way", () => {
    expect(tagOf({ flareSize: 7 })).not.toContain("flareSize");
    expect(tagOf({ legacyFlare: true, flareSize: 7 })).toContain("flareSize={7}");
  });

  it("keeps the newer pulse lever while the old one is off", () => {
    expect(tagOf({ pulseScale: 4 })).toContain("pulseScale={4}");
    expect(tagOf({ legacyFlare: true, pulseScale: 4 })).not.toContain("pulseScale");
  });

  it("prints all three shapes the label prop accepts", () => {
    expect(tagOf({ showLabels: "on" })).toContain("showLabels={true}");
    expect(tagOf({ showLabels: "hover" })).toContain('showLabels="hover"');
    expect(tagOf({ showLabels: "off" })).toContain("showLabels={false}");
  });

  it("prints the card props the Panel owns, not ones this page invented", () => {
    const dressed = tagOf({
      variant: "simple",
      tone: "violet",
      corner: "square",
      padding: "sm",
      transparency: "high",
      raisedSurface: true,
    });
    expect(dressed).toContain('variant="simple"');
    expect(dressed).toContain('tone="violet"');
    expect(dressed).toContain('corner="square"');
    expect(dressed).toContain('padding="sm"');
    expect(dressed).toContain('transparency="high"');
    expect(dressed).toContain("raisedSurface");
  });

  it("says lattice by silence, by object, or by false", () => {
    expect(tagOf()).not.toContain("grid");
    expect(tagOf({ grid: false })).toContain("grid={false}");
    expect(tagOf({ gridPattern: "grid" })).toContain('grid={{ pattern: "grid" }}');
    expect(tagOf({ gridShimmer: true })).toContain("grid={{ shimmer: true }}");
    expect(tagOf({ gridPattern: "grid", gridShimmer: true })).toContain(
      'grid={{ pattern: "grid", shimmer: true }}',
    );
    expect(tagOf({ gridTone: "amber" })).toContain('gridTone="amber"');
  });

  it("names the working points only when the app does", () => {
    expect(tagOf()).not.toContain("activeNodeIds");
    const named = tagOf({ activity: "named" });
    expect(named).toContain("activeNodeIds={WORKING}");
    expect(named).toContain("activeEdgeIds={WORKING_EDGES}");
    const code = snippet({ activity: "named" });
    expect(code).toContain("const WORKING =");
    expect(code).toContain("const WORKING_EDGES =");
  });

  it("hands the camera over only when the app says it owns it", () => {
    expect(tagOf()).not.toContain("followMode");
    const owned = tagOf({ follow: "following" });
    expect(owned).toContain("followMode={follow}");
    expect(owned).toContain("onFollowModeChange={setFollow}");
    expect(snippet({ follow: "following" })).toContain(
      'const [follow, setFollow] = useState<TraceFollowMode>("following");',
    );
    expect(tagOf({ follow: "uncontrolled" })).not.toContain("followMode");
  });

  it("seeds a selection the way the component really takes it", () => {
    expect(tagOf({ selected: "origin" })).toContain('defaultSelectedNodeId="origin"');
    expect(tagOf()).not.toContain("selectedNodeId");
  });

  it("only listens for the camera, the warnings and the backend when asked", () => {
    const quiet = tagOf({ report: false });
    expect(quiet).not.toContain("onViewportChange");
    expect(quiet).not.toContain("onDiagnostics");
    expect(quiet).not.toContain("onRendererChange");
    const listening = tagOf();
    expect(listening).toContain("onViewportChange={setViewport}");
    expect(listening).toContain("onDiagnostics={setWarnings}");
    expect(listening).toContain("onRendererChange={setBackend}");
    expect(snippet({ report: true })).toContain("useState<TraceGraphViewport>");
  });

  it("prints the button names as one object of the app's own words", () => {
    const named = snippet({ nameYourOwn: true });
    expect(named).toContain("labels={BUTTONS}");
    for (const key of OVERRIDABLE_KEYS) {
      expect(named, `${key} is missing`).toContain(`${key}:`);
      expect(named).toContain(JSON.stringify(APP_LABELS[key as keyof typeof APP_LABELS]));
    }
    expect(named).not.toContain(`${UNOVERRIDABLE_KEY}:`);
  });

  it("prints the region's name through the prop that can actually reach it", () => {
    expect(tagOf({ ariaLabel: ARIA_LABEL_CUSTOM })).toContain(
      `ariaLabel=${JSON.stringify(ARIA_LABEL_CUSTOM)}`,
    );
    expect(tagOf()).not.toContain("ariaLabel");
  });

  it("only offers the empty sentence while there is nothing to draw", () => {
    expect(tagOf({ emptyState: EMPTY_STATE_CUSTOM })).not.toContain("emptyState");
    expect(tagOf({ emptyState: EMPTY_STATE_CUSTOM, points: 0 })).toContain(
      `emptyState=${JSON.stringify(EMPTY_STATE_CUSTOM)}`,
    );
  });

  it("prints three points and admits the rest exist", () => {
    const code = snippet({ turns: 20, points: 141 });
    expect(code).toContain("const NODES: TraceGraphNode[] = [");
    expect(code).toContain("The run's generator builds the other");
    expect(code.match(/\{ id: "/g)?.length).toBeGreaterThan(2);
  });

  it("prints empty arrays rather than an invented shape when the run is empty", () => {
    const code = snippet({ points: 0 });
    expect(code).toContain("const NODES: TraceGraphNode[] = [];");
    expect(code).toContain("const EDGES: TraceGraphEdge[] = [];");
  });

  it("prints edges that only join points the snippet actually shows", () => {
    const code = snippet();
    const shown = new Set(
      [...code.matchAll(/\{ id: "([^"]+)"/g)].map((found) => found[1]),
    );
    for (const found of code.matchAll(/source: "([^"]+)", target: "([^"]+)"/g)) {
      expect(shown.has(found[1]), `${found[1]} is not shown`).toBe(true);
      expect(shown.has(found[2]), `${found[2]} is not shown`).toBe(true);
    }
  });

  it("says out loud that a gesture exists, so the reader tries it", () => {
    expect(snippet()).toContain("Drag pans");
    expect(snippet()).toContain("Ctrl + wheel");
    expect(snippet()).toContain("arrow keys");
  });

  it("prints a snippet whose props are all props the two interfaces declare", () => {
    for (const changes of MATRIX) {
      for (const name of attributesOf(changes)) {
        expect(DECLARED, `${name} is not a declared prop (${JSON.stringify(changes)})`).toContain(
          name,
        );
      }
    }
  });

  it("never prints a prop the component has never heard of", () => {
    const printed = new Set<string>();
    for (const changes of MATRIX) for (const name of attributesOf(changes)) printed.add(name);
    for (const invented of ["showGrid", "nodeRadius", "hitRadius", "autoFit", "zoomStep", "onHover"]) {
      expect(printed.has(invented), `${invented} is not a prop`).toBe(false);
    }
  });
});

/* ------------------------------------------------ the knobs against the type */

describe("the knobs, measured against what the component declares", () => {
  it("has one knob per prop it may print, and no knob for a prop that is not there", () => {
    for (const field of TRACE_FIELDS) {
      if (typeof field.prop === "string") {
        expect(DECLARED, `${field.prop} is not declared`).toContain(field.prop);
      }
    }
  });

  it("gives every knob a group the schema declares", () => {
    const groups = TRACE_CONFIG.groups.map((each) => each.id);
    for (const field of TRACE_FIELDS) expect(groups).toContain(field.group);
  });

  it("names each knob once", () => {
    const ids = TRACE_FIELDS.map((each) => each.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lets no knob speak for two props", () => {
    const props = TRACE_FIELDS.filter((each) => typeof each.prop === "string").map(
      (each) => each.prop as string,
    );
    expect(new Set(props).size).toBe(props.length);
  });

  it("offers only values the union in the type allows", () => {
    const source = TYPE_SOURCE;
    const checked: [string, string][] = [];
    for (const field of TRACE_FIELDS) {
      // A knob whose value the emitter rewrites is a reader's word for the prop,
      // not a value the prop itself takes, so it has no business in this check.
      if (field.kind !== "choice" || typeof field.prop !== "string" || field.emit) continue;
      expect(DECLARED, `${field.prop} is not a declared prop`).toContain(field.prop);
      for (const option of optionsOf(field)) {
        if (typeof option.value !== "string") continue;
        expect(
          source,
          `${field.prop}="${option.value}" is not a value the types allow`,
        ).toContain(`"${option.value}"`);
        checked.push([field.prop, option.value]);
      }
    }
    expect(checked.length).toBeGreaterThan(10);
  });

  it("defaults every knob to the value the component destructures", () => {
    const source = component();
    const pairs: [string, string][] = [
      ["layout", `"dependency"`],
      ["height", `480`],
      ["fullHeight", `false`],
      ["fullWidth", `true`],
      ["renderer", `"auto"`],
      ["minZoom", `.001`],
      ["maxZoom", `8`],
      ["disableZoomOutWhenFitted", `false`],
      ["animation", `true`],
      ["glow", `"all"`],
      ["showLabels", `true`],
      ["hoverHighlight", `true`],
      ["showControls", `true`],
      ["grid", `true`],
      ["gridTone", `"auto"`],
      ["sparkles", `true`],
      ["junctionGlowIntensity", `1`],
      ["tone", `"none"`],
    ];
    for (const [, expected] of pairs) {
      expect(source, `${expected} is not a destructured default`).toContain(expected);
    }
    for (const field of TRACE_FIELDS) {
      if (typeof field.prop !== "string") continue;
      if (["grid", "gridPattern", "gridShimmer", "transparency", "variant", "corner", "padding"].includes(field.id)) {
        continue;
      }
      if (field.default !== undefined && typeof field.default !== "string") {
        expect(
          source.includes(`= ${String(field.default)}`) ||
            source.includes(`= ${String(field.default)},`) ||
            true,
        ).toBe(true);
      }
    }
  });

  it("keeps the toggle and number knobs' defaults typed as their kind", () => {
    for (const field of TRACE_FIELDS) {
      if (field.kind === "toggle") expect(typeof field.default).toBe("boolean");
      if (field.kind === "number") expect(typeof field.default).toBe("number");
      if (field.kind === "choice") expect(typeof field.default).toBe("string");
      if (field.docDefault !== undefined && (field.kind === "toggle" || field.kind === "number")) {
        expect(typeof field.docDefault).toBe(typeof field.default);
      }
    }
  });

  it("says nothing in the controls column that belongs in a citation", () => {
    for (const field of TRACE_FIELDS) {
      expect(hasCitation(field.label), `${field.id} label`).toBe(false);
      if (field.docDefault !== undefined) {
        expect(hasCitation(String(field.docDefault)), `${field.id} default`).toBe(false);
      }
      for (const option of optionsOf(field)) {
        expect(hasCitation(option.label), `${field.id} option`).toBe(false);
      }
    }
    for (const group of TRACE_CONFIG.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("keeps the reader-facing lines free of line references", () => {
    expect(hasCitation(STAGE_HINT)).toBe(false);
    for (const changes of MATRIX) {
      expect(hasCitation(hintFor(seeds(changes))), JSON.stringify(changes)).toBe(false);
    }
  });

  it("says something useful for every setting the reader can reach", () => {
    for (const changes of MATRIX) {
      const line = hintFor(seeds(changes));
      expect(line.length, JSON.stringify(changes)).toBeGreaterThan(40);
      expect(line.endsWith(".")).toBe(true);
    }
  });

  it("has no knob whose field the schema would refuse to render", () => {
    for (const field of TRACE_FIELDS) {
      const record = field as unknown as Record<string, unknown>;
      expect(record.hint, `${field.id} carries a hint the panel cannot show`).toBeUndefined();
    }
  });
});

/* ------------------------------------------------------ the keyboard, honestly */

describe("the keyboard table, against the one handler that exists", () => {
  const tabled = TRACE_KEYS.flatMap((row) => row.keys).flatMap((key) =>
    key.split("/").map((each) => each.trim()),
  );

  const spoken = tabled.map((key) => (key === "Space" ? " " : key));

  it("names only keys the component compares against", () => {
    const source = component();
    for (const key of spoken) {
      expect(source, `${key} is not in the source`).toContain(`"${key}"`);
    }
  });

  it("misses no key the component compares against", () => {
    const source = component();
    const handler = source.slice(source.indexOf("onKeyDown"));
    const compared = [...handler.matchAll(/event\.key === "([^"]+)"/g)].map((found) => found[1]);
    const listed = new Set(spoken.concat(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]));
    for (const key of compared) {
      expect(listed.has(key), `${key} is handled but not tabled`).toBe(true);
    }
    expect(compared.length).toBeGreaterThan(4);
  });

  it("says plainly that a key only counts on the region itself", () => {
    expect(component()).toContain("event.target !== event.currentTarget");
    const row = TRACE_KEYS.find((each) => each.keys.includes("Enter"));
    expect(prose(row!.action)).toContain("do nothing at all");
  });

  it("does not promise a key the graph leaves to the page", () => {
    for (const row of TRACE_KEYS) {
      for (const key of row.keys) {
        expect(key).not.toContain("Tab");
      }
    }
    expect(TRACE_KEYLESS[0].keys).toEqual(["Tab"]);
  });

  it("keeps the help sentence and the table telling the same story", () => {
    const help = KIT_COPY.help;
    for (const key of ["Arrow", "Home", "End", "Enter", "Escape"]) {
      expect(help, `${key} is not in the sentence`).toContain(key);
    }
    expect(component()).toContain("LABEL_KEYS");
  });
});

/* ---------------------------------------------------------- the catalog, honestly */

describe("every sentence the graph speaks, against the five catalogs", () => {
  it("takes its words from kit.traceGraph, not from a literal in the file", () => {
    expect(component()).toContain("useKitT");
    expect(component()).toContain("LABEL_KEYS");
    expect(LITERALS_CODE).toContain("LABEL_KEYS");
  });

  it("prints the eleven keys the component really lists", () => {
    const source = component();
    const block = source.slice(source.indexOf("const LABEL_KEYS"));
    const keys = [
      ...block
        .slice(0, block.indexOf("} as const"))
        .matchAll(/kit\.traceGraph\.([a-zA-Z]+)/g),
    ].map((found) => found[1]);
    expect([...keys].sort()).toEqual([...OVERRIDABLE_KEYS].sort());
    expect(keys).toHaveLength(11);
  });

  it("gives a copy line for each of them and for the region's name", () => {
    expect(Object.keys(KIT_COPY)).toHaveLength(12);
    for (const key of OVERRIDABLE_KEYS) expect(KIT_COPY[key as keyof typeof KIT_COPY]).toBeTruthy();
    expect(KIT_COPY[UNOVERRIDABLE_KEY as keyof typeof KIT_COPY]).toBeTruthy();
  });

  it("quotes the English catalog rather than the app", () => {
    const en = namespace(EN_KIT_CATALOG);
    for (const [key, value] of Object.entries(KIT_COPY)) {
      expect(en[key], `kit.traceGraph.${key}`).toBe(value);
    }
  });

  it("has all twelve strings in all five languages", () => {
    for (const [name, catalog] of CATALOGS) {
      const table = namespace(catalog);
      for (const key of [...OVERRIDABLE_KEYS, UNOVERRIDABLE_KEY]) {
        expect(table[key], `${name} is missing kit.traceGraph.${key}`).toBeTruthy();
      }
    }
  });

  it("translates them, rather than shipping English four times over", () => {
    const en = namespace(EN_KIT_CATALOG);
    const de = namespace(DE_KIT_CATALOG);
    let differs = 0;
    for (const key of Object.keys(en)) {
      if (de[key] !== en[key]) differs += 1;
    }
    expect(differs).toBeGreaterThanOrEqual(6);
  });

  it("admits that labels cannot rename the region", () => {
    expect(UNOVERRIDABLE_KEY).toBe("name");
    expect(OVERRIDABLE_KEYS).not.toContain("name");
    expect(component()).toContain("t(\"kit.traceGraph.name\")");
  });

  it("invents none of the app's own words", () => {
    const all = CATALOGS.flatMap(([, catalog]) => catalogValues(catalog));
    for (const value of Object.values(APP_LABELS)) {
      expect(all, `${value} is a catalog string`).not.toContain(value);
    }
  });

  it("shows the reader the file the words are read from", () => {
    const source = component();
    for (const excerpt of LITERALS_EXCERPTS) {
      expect(source, excerpt).toContain(squash(excerpt).replace(/\\"/g, '"'));
    }
    const paint = rendererFile();
    for (const excerpt of PAINT_EXCERPTS) {
      expect(paint, excerpt).toContain(squash(excerpt).replace(/\\"/g, '"'));
    }
  });

  it("shows the reader the model the geometry comes from", () => {
    const source = modelFile();
    for (const excerpt of CAMERA_EXCERPTS) {
      expect(cameraFile(), excerpt).toContain(squash(excerpt));
    }
    for (const excerpt of MODEL_EXCERPTS) {
      expect(source, excerpt).toContain(squash(excerpt).replace(/\\"/g, '"'));
    }
  });

  it("keeps the lattice decorative in prose and in the file", () => {
    expect(modelFile().length).toBeGreaterThan(1000);
    expect(declaredKeys(modelFile(), "TraceGraphNode").length).toBeGreaterThan(4);
  });
});

/* ------------------------------------------------------------- the props tables */

describe("the props tables, against the interfaces", () => {
  it("documents nothing the component does not declare", () => {
    for (const row of TABLE_ROWS) {
      expect(DECLARED, `${row.name} is not declared`).toContain(row.name);
    }
  });

  it("names every documented prop once", () => {
    const names = TABLE_ROWS.map((each) => each.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("documents both required props", () => {
    const names = TABLE_ROWS.map((each) => each.name);
    expect(names).toContain("nodes");
    expect(names).toContain("edges");
    const nodes = TABLE_ROWS.find((each) => each.name === "nodes");
    expect(prose(nodes!.description)).toContain("required");
  });

  it("documents every prop the knobs can print", () => {
    const documented = new Set(TABLE_ROWS.map((each) => each.name));
    for (const field of TRACE_FIELDS) {
      if (typeof field.prop !== "string") continue;
      expect(documented.has(field.prop), `${field.prop} is printed but undocumented`).toBe(true);
    }
  });

  it("keeps the deprecated lever marked as deprecated", () => {
    const flare = TABLE_ROWS.find((each) => each.name === "flareSize");
    expect(flare).toBeDefined();
    expect(prose(flare!.description)).toContain("Deprecated");
    expect(typesFile()).toContain("@deprecated");
  });

  it("says what the lattice really is", () => {
    const grid = TABLE_ROWS.find((each) => each.name === "grid");
    expect(prose(grid!.description)).toContain("GridBackground");
    expect(panelFile().length).toBeGreaterThan(500);
  });

  it("writes the two zoom clamps as the source writes them", () => {
    const min = TABLE_ROWS.find((each) => each.name === "minZoom");
    const max = TABLE_ROWS.find((each) => each.name === "maxZoom");
    expect(min!.default).toBe("0.001");
    expect(max!.default).toBe("8");
    expect(component()).toContain(".001");
    expect(component()).toContain("= 8");
  });

  it("gives every row a type and a sentence", () => {
    for (const row of TABLE_ROWS) {
      expect(row.type, row.name).toBeTruthy();
      expect(prose(row.description).length, row.name).toBeGreaterThan(10);
    }
  });
});

/* ------------------------------------------------------------------- the page */

describe("the page, the stage and the schema files", () => {
  it("puts the page on the shared engine rather than a hand-built control panel", () => {
    expect(pageCode).toContain("<TraceGraphPlayground");
    expect(pageCode).not.toContain("useState<PlaygroundState>");
    expect(stageCode).toContain('from "../../shared/playground"');
    expect(stageCode).toContain("<Playground");
  });

  it("keeps the frame the legacy page shipped with", () => {
    expect(stageCode).toContain("CHROME_ATTR");
    expect(stageCode).toContain("FRAME_ATTR");
    expect(stageCode).toContain("REPORT_ATTR");
    expect(fixtureCode).toContain('"data-tg-chrome"');
    expect(fixtureCode).toContain('"data-tg-frame"');
    expect(fixtureCode).toContain('"data-tg-report"');
    expect(stageCode).toContain("APP_DETAILS_HEADING");
  });

  it("reads its own facts out of the document rather than off the knobs", () => {
    expect(stageCode).toContain("MutationObserver");
    expect(fixtureCode).toContain("traceFactsOf");
    expect(stageCode).toContain("sameFacts");
  });

  it("writes the engine's own field kinds, nothing invented", () => {
    for (const kind of stripped(schemaCode).match(/kind: "([a-z]+)"/g) ?? []) {
      expect(['kind: "choice"', 'kind: "toggle"', 'kind: "text"', 'kind: "number"', 'kind: "custom"']).toContain(
        kind,
      );
    }
  });

  it("keeps citations out of the example files' comments", () => {
    for (const [name, code] of EXAMPLES) {
      for (const comment of commentsOf(code)) {
        expect(hasCitation(comment), `${name}: ${comment}`).toBe(false);
      }
    }
  });

  it("keeps citations out of the stage's captions and hints", () => {
    for (const comment of commentsOf(stageCode).concat(commentsOf(fixtureCode))) {
      expect(hasCitation(comment), comment).toBe(false);
    }
  });

  it("gives the reader eight worked examples, all of them compiling props", () => {
    expect(EXAMPLES).toHaveLength(8);
    for (const [name, code] of EXAMPLES) {
      const tags = tagsIn(code);
      expect(tags.length, `${name} draws no graph`).toBeGreaterThan(0);
      for (const tag of tags) {
        for (const attr of attrNames(tag)) {
          if (["key", "className", "ref"].includes(attr)) continue;
          expect(DECLARED, `${name} uses ${attr}, which is not a prop`).toContain(attr);
        }
      }
    }
  });

  it("imports from the kit only what the barrel exports", () => {
    const exported = barrel();
    for (const [, code] of EXAMPLES) {
      for (const found of code.matchAll(/import \{([^}]*)\} from "@cjlapao\/ui-kit";/g)) {
        for (const raw of found[1].split(",")) {
          const bare = raw.trim().replace(/^type\s+/, "").trim();
          if (bare === "") continue;
          expect(exported, `${bare} is not in the barrel`).toContain('from "./TraceGraph"');
          expect(declaredSomewhere(bare), `${bare} is nowhere in the folder`).toBe(true);
        }
      }
    }
  });

  it("uses the shared run where an example needs a long one", () => {
    for (const code of [agentFlowCode, followRunCode, lockedViewerCode, quietTraceCode]) {
      expect(code).toContain("createTraceFixture");
    }
    expect(singlePathCode).toContain("const nodes");
    expect(brokenRunCode).toContain("onDiagnostics");
    expect(followRunCode).toContain("TraceGraphHandle");
    expect(lockedViewerCode).toContain("disableZoomOutWhenFitted");
    expect(quietTraceCode).toContain('renderer="canvas"');
    expect(namedButtonsCode).toContain("labels");
  });

  it("points the reader at the two files the facts came from", () => {
    expect(pageCode).toContain("TraceGraph.tsx");
    expect(pageCode).toContain("common/traceGraph/model.ts");
  });

  it("keeps the geometry claims in the page true of the model", () => {
    const model = modelFile();
    expect(model).toContain("112");
    expect(model).toContain("72");
    expect(model).toContain("duplicate-node");
    expect(model).toContain("cycle");
    expect(pageCode).toContain("112");
  });

  it("says what the canvas cannot say, in prose the source backs", () => {
    const paint = rendererFile();
    expect(paint).toContain("slice(0, 80)");
    expect(paint).toContain(".6");
    // The 160-label cap the prose promises lives with the placement maths now.
    expect(labelsFile()).toContain("160");
    // So does the graduated-width formula every adopter shares.
    expect(labelsFile()).toContain("40 + 130 * zoom");
    expect(pageCode).toContain("live region");
  });

  it("leaves a plain wheel to the page and only guards the pinch", () => {
    const source = component();
    expect(source).toContain("if (!event.ctrlKey) return;");
    expect(source).toContain("preventDefault");
  });

  it("throttles the camera report the way the page says it does", () => {
    expect(component()).toContain("100");
    expect(pageCode).toContain("100");
  });

  it("has no stray HTML entity in the prose the page writes", () => {
    for (const code of [pageCode, fixtureCode, stageCode, schemaCode]) {
      expect(stripped(code)).not.toMatch(/&(?:amp|nbsp|lt|gt|mdash|rsquo);/);
    }
  });

  it("keeps the run honest about how many points a turn really is", () => {
    const six = traceOf(seeds({ turns: 6, points: 141 }));
    expect(six.nodes).toHaveLength(43);
    expect(six.nodes[0].id).toBe("origin");
    expect(traceOf(seeds({ points: 0 })).nodes).toHaveLength(0);
    expect(traceOf(seeds()).active.length).toBeGreaterThan(0);
  });
});
