import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { AGENT_MAP_FIELDS, agentMapCode, agentMapConfig } from "./agentMapPlayground";
import { KIT, STATUS_LABELS, caption } from "./agentMapFixture";
import fleetCode from "./examples/Fleet.tsx?raw";
import latticeCode from "./examples/Lattice.tsx?raw";
import loadingCode from "./examples/LoadingAndEmpty.tsx?raw";
import selectionCode from "./examples/Selection.tsx?raw";
import zoomCode from "./examples/ZoomAndDock.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels. What a
 * loose Agent Map page gets wrong, in five ways:
 *
 *   • the fleet is the component's whole input, so it prints in full — every project, every
 *     agent, with the statuses and activities the preview is actually drawing;
 *   • which project is open and whose inspector is showing are *page* state, so they appear
 *     as the `useState` seeds and the callbacks that maintain them, never as stray
 *     `defaultExpandedProjectId="…"` attributes on the tag;
 *   • a control the reader cannot see — a dot size behind a lines lattice, a progress value
 *     while the spinner is showing, the empty-state copy while projects exist — prints
 *     nothing, however full the playground state is;
 *   • the lattice is one prop, `grid`, so every lattice control folds into a single object
 *     literal rather than a scatter of unrelated attributes;
 *   • what the component owns — the tally line, the legend, the hub `aria-label`s, the zoom
 *     pill, the inspector's own panel — never appears, because no caller can pass one.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of AGENT_MAP_FIELDS) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  return agentMapCode({ state, h: createEmitter(agentMapConfig, state) });
};

/** Anchored on the element, not on `AgentMapProject` in the type annotation. */
const tagStart = (text: string): number => {
  const start = text.search(/<AgentMap[\s/>]/);
  if (start === -1) throw new Error(`no element printed:\n${text}`);
  return start;
};

const openEnd = (text: string): number => {
  const start = tagStart(text);
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0 && text.slice(i, i + 2) === "/>") return i + 2;
    if (depth === 0 && text[i] === ">") return i + 1;
  }
  throw new Error(`the field tag never closes:\n${text}`);
};

const tagText = (text: string): string => text.slice(tagStart(text), openEnd(text));

/** The attributes printed on the field, as `name` strings. */
const attributesOf = (text: string): string[] => {
  const tag = tagText(text);
  return (tag.match(/(?:^|\s)([A-Za-z][A-Za-z0-9_]*)=/g) ?? []).map((match) =>
    match.trim().replace(/=$/, ""),
  );
};

/**
 * Like `attributesOf`, but only the attributes sitting on the element itself: a nested
 * `<EmptyState title="…">` belongs to the page, and its props are not the component's.
 */
const topLevelAttributesOf = (text: string): string[] => {
  const tag = tagText(text);
  const names: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let i = 0;
  while (i < tag.length) {
    const char = tag[i];
    if (quote) {
      if (char === quote) quote = null;
      i += 1;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      i += 1;
      continue;
    }
    if (char === "{" || char === "(") {
      depth += 1;
      i += 1;
      continue;
    }
    if (char === "}" || char === ")") {
      depth -= 1;
      i += 1;
      continue;
    }
    if (depth === 0) {
      const match = /^([A-Za-z][A-Za-z0-9_]*)=/.exec(tag.slice(i));
      if (match) {
        names.push(match[1]);
        i += match[0].length;
        continue;
      }
    }
    i += 1;
  }
  return names;
};

/** The prose an example carries, which is the only place a citation could hide. */
const commentsOf = (code: string): string =>
  [
    ...code.matchAll(/\/\*\*?[\s\S]*?\*\//g),
    ...code.matchAll(/^\s*\/\/.*$/gm),
  ]
    .map((match) => match[0])
    .join("\n");

/** Every name in `AgentMapProps` — the only attributes the tag may carry. */
const REAL_PROPS = [
  "projects",
  "expandedProjectId",
  "defaultExpandedProjectId",
  "onExpandedProjectChange",
  "selectedAgentId",
  "defaultSelectedAgentId",
  "onAgentSelect",
  "onSelectionClear",
  "renderAgentDetails",
  "ariaLabel",
  "live",
  "scattered",
  "grid",
  "panelVariant",
  "detailsVariant",
  "listVariant",
  "panelTone",
  "detailsTone",
  "listTone",
  "raisedSurface",
  "gridTone",
  "glowTone",
  "emptyProjects",
  "noActiveAgentsMessage",
  "robotVariant",
  "agentIcon",
  "loading",
  "loaderType",
  "loadingMessage",
  "loaderProgress",
  "skeletonProjects",
  "inspectorTitle",
  "inspectorMinMainWidth",
  "inspectorStackBelow",
  "narrowBelow",
  "zoomable",
  "fullHeight",
  "minHeight",
  "fullWidth",
  "className",
  "style",
];

/** What the component builds itself; no caller may pass any of it. */
const FORBIDDEN = [
  "role=",
  "aria-",
  "inert",
  "onKeyDown",
  "onWheel",
  "onPointerDown",
  "onPointerUp",
  "tabIndex",
  "zoom=",
  "fitToView",
  "zoomBy",
  "layoutProjectsHorizontally",
  "agentPositions",
  "MAX_ORBIT_AGENTS",
  "MAX_FOCUS_AGENTS",
  "COLORS",
  "LABELS",
  "TONES",
  "--cj-agent-map",
  "cj-agent-map__",
  "<Panel",
  "<GridBackground",
  "<ScrollArea",
  "<Loader",
  "<Progress",
  "<AiRobot",
  "<EmptyState",
];

const EXAMPLES: Array<[string, string]> = [
  ["Fleet", fleetCode],
  ["Selection", selectionCode],
  ["LoadingAndEmpty", loadingCode],
  ["Lattice", latticeCode],
  ["ZoomAndDock", zoomCode],
];

describe("the Agent Map snippet", () => {
  it("emits the single project chosen by the playground", () => {
    expect(tagText(snippet({ singleProject: true }))).toContain('singleProjectId="atlas"');
    expect(tagText(snippet({ singleProject: false }))).not.toContain("singleProjectId");
  });
  it("asks for the fleet and the two pieces of page state, and nothing else", () => {
    const text = snippet();
    expect(attributesOf(text)).toEqual([
      "projects",
      "expandedProjectId",
      "onExpandedProjectChange",
      "selectedAgentId",
      "onAgentSelect",
      "onSelectionClear",
      "grid",
    ]);
    expect(tagText(text)).toContain("projects={FLEET}");
    expect(tagText(text)).toContain("expandedProjectId={expanded}");
    expect(tagText(text)).toContain("onExpandedProjectChange={setExpanded}");
    expect(tagText(text)).toContain("onSelectionClear={() => setSelected(null)}");
  });

  it("stays silent about everything that sits at its documented default", () => {
    const text = tagText(snippet());
    for (const silent of [
      "live",
      "scattered",
      "zoomable",
      "fullHeight",
      "fullWidth",
      "panelVariant",
      "panelTone",
      "ariaLabel",
      "inspectorTitle",
      "narrowBelow",
      "inspectorMinMainWidth",
      "robotVariant",
      "agentIcon",
      "loading",
      "loaderType",
    ]) {
      expect(text, `${silent} printed while untouched`).not.toContain(silent);
    }
  });

  it("prints the whole fleet, with the statuses the preview is drawing", () => {
    const text = snippet();
    expect(text).toContain("const FLEET: AgentMapProject[] = [");
    expect(text).toContain('{ id: "atlas", name: "Atlas", agents: [');
    expect(text).toContain('status: "attention"');
    expect(text).toContain('status: "blocked"');
    expect(text).toContain('activity: "Blocked on failing CI"');
    // Two projects, eleven agents, none of them hidden behind an ellipsis.
    expect(text.split("{ id:").length - 1).toBe(13);
  });

  it("keeps a big fleet readable by generating the roster it really uses", () => {
    const text = snippet({ fleet: "busy" });
    expect(text).toContain("const ROLES = ");
    expect(text).toContain("const roster = (project: string, count: number, status: AgentMapStatus)");
    expect(text).toContain('roster("meridian", 16, "working")');
    expect(text).toContain("import type { AgentMapAgent, AgentMapProject, AgentMapStatus }");
    // And the hand-written fleet still prints in full beside it.
    expect(text).toContain('{ id: "atlas", name: "Atlas", agents: [');
  });

  it("says what the fleet is before it prints it", () => {
    expect(snippet()).toMatch(/\/\/ 2 projects, 11 agents, 4 working\./);
    expect(snippet({ fleet: "empty" })).toMatch(/\/\/ No projects at all/);
  });

  it("seeds the page's state instead of printing an attribute for it", () => {
    const opened = snippet({ startExpanded: true, startSelected: false });
    expect(opened).toContain('const [expanded, setExpanded] = useState<string | null>("atlas");');
    expect(tagText(opened)).not.toContain("defaultExpandedProjectId");
    expect(tagText(opened)).not.toContain("defaultSelectedAgentId");

    const chosen = snippet({ startSelected: true });
    expect(chosen).toContain('const [selected, setSelected] = useState<string | null>("atlas-1");');
    expect(tagText(chosen)).toContain("selectedAgentId={selected}");
    expect(tagText(chosen)).not.toContain('selectedAgentId="atlas-1"');
  });

  it("hands the reader's click back as the component's real callback signature", () => {
    expect(tagText(snippet())).toContain("onAgentSelect={(agent) => setSelected(agent.id)}");
    expect(snippet()).toContain("onSelectionClear={() => setSelected(null)}");
  });

  it("folds every lattice control into the one grid object the component reads", () => {
    const text = tagText(snippet());
    expect(text).toContain("grid={{");
    expect(text).toContain('pattern: "dots"');
    expect(text).toContain("size: 32");
    expect(text).toContain("dotSize: 1.5");
    expect(text).toContain("opacity: 0.35");
    expect(text).toContain('fade: "radial"');
    expect(text).toContain("fadeStart: 15");
    // A percentage on the control, a fraction on the prop.
    expect(text).not.toContain("opacity: 35");
  });

  it("drops the dot fields when the lattice is lines, and the fade when there is none", () => {
    const lines = tagText(snippet({ gridPattern: "grid", gridShimmer: true }));
    expect(lines).toContain('pattern: "grid"');
    expect(lines).not.toContain("dotSize");
    expect(lines).not.toContain("shimmer");

    const flat = tagText(snippet({ gridFade: "none" }));
    expect(flat).toContain('fade: "none"');
    expect(flat).not.toContain("fadeStart");
  });

  it("switches the whole lattice off with one expression", () => {
    const text = tagText(snippet({ showGrid: false, gridSize: 96, gridOpacity: 90 }));
    expect(text).toContain("grid={false}");
    expect(text).not.toContain("pattern:");
    expect(text).not.toContain("size: 96");
    expect(text).not.toContain("opacity:");
  });

  it("swaps every robot for the chosen glyph only when one is chosen", () => {
    expect(tagText(snippet())).not.toContain("agentIcon");
    expect(tagText(snippet({ agentIcon: "Robot" }))).toContain('agentIcon="Robot"');
    // The per-agent overrides ride inside the fleet literal, where they belong.
    expect(snippet()).toContain('icon: "Rocket"');
    expect(snippet()).toContain('icon: "Bug"');
  });

  it("draws the custom empty card with the glyph when the map is in icon mode", () => {
    const text = snippet({ fleet: "empty", customEmpty: true, agentIcon: "Rocket" });
    expect(text).toContain('import { AgentMap, CustomIcon, EmptyState } from "@cjlapao/ui-kit";');
    expect(text).toContain('icon={<CustomIcon icon="Rocket" customSize={64} tone="blue" />}');
    expect(text).not.toContain("<AiRobot");
  });

  it("names a hue only when the reader picked one", () => {
    expect(tagText(snippet())).not.toContain("gridTone");
    expect(tagText(snippet())).not.toContain("glowTone");
    expect(tagText(snippet({ gridTone: "emerald" }))).toContain('gridTone="emerald"');
    expect(tagText(snippet({ glowTone: "violet" }))).toContain('glowTone="violet"');
    expect(tagText(snippet({ glowTone: "none" }))).toContain('glowTone="none"');
    // A card tint is a prop of its own, and an untinted card says nothing.
    expect(tagText(snippet())).not.toContain("panelTone");
    expect(tagText(snippet({ panelTone: "rose" }))).toContain('panelTone="rose"');
  });

  it("prints the loading props the chosen loader actually uses", () => {
    const spinner = tagText(snippet({ loading: true, loadingMessage: "Fetching the fleet" }));
    expect(spinner).toMatch(/\bloading\b(?!=)/);
    // The component's own default for `loaderType`, so the snippet stays quiet about it.
    expect(spinner).not.toContain("loaderType");
    expect(spinner).toContain('loadingMessage="Fetching the fleet"');
    expect(spinner).not.toContain("loaderProgress");
    expect(spinner).not.toContain("skeletonProjects");

    const progress = tagText(snippet({ loading: true, loaderType: "progress" }));
    expect(progress).toContain('loaderType="progress"');
    // The control's own starting value is its documented default, so it stays quiet.
    expect(progress).not.toContain("loaderProgress");
    const moving = tagText(
      snippet({ loading: true, loaderType: "progress", loaderProgress: 65 }),
    );
    expect(moving).toContain("loaderProgress={65}");
    expect(moving).not.toContain('loaderProgress="65"');
    expect(moving).not.toContain("skeletonProjects");

    const skeleton = tagText(
      snippet({ loading: true, loaderType: "skeleton", skeletonProjects: 5 }),
    );
    expect(skeleton).toContain('loaderType="skeleton"');
    expect(skeleton).toContain("skeletonProjects={5}");
    expect(skeleton).not.toContain("loaderProgress");
  });

  it("keeps the copy for a state that is not showing out of the code", () => {
    expect(snippet({ loadingMessage: "Fetching the fleet" })).not.toContain("loadingMessage");
    expect(snippet({ emptyTitle: "Nothing at all" })).not.toContain("Nothing at all");
    // Nothing is drawn while the fleet is still arriving, so there is no empty card to write.
    const loading = snippet({ loading: true, customEmpty: true, emptyTitle: "Nothing at all" });
    expect(loading).not.toContain("emptyProjects");
    expect(loading).not.toContain("Nothing at all");
    // And a board that opens shut seeds its state with null instead.
    expect(snippet({ startExpanded: false })).toContain(
      'const [expanded, setExpanded] = useState<string | null>(null);',
    );
  });

  it("hands the empty card a whole EmptyState of the page's own", () => {
    const text = snippet({
      fleet: "empty",
      customEmpty: true,
      emptyTitle: "No projects yet",
      emptySubtitle: "Send a fleet over and it will show up here.",
    });
    expect(text).toContain("import { AgentMap, AiRobot, EmptyState } from \"@cjlapao/ui-kit\";");
    expect(text).toContain("emptyProjects={<EmptyState");
    expect(text).toContain('title="No projects yet"');
    expect(text).toContain('subtitle="Send a fleet over and it will show up here."');
    expect(text).toContain("<AiRobot size=\"md\" variant=\"solid\" paused />");
    // The fleet the preview is drawing is genuinely empty, not merely small.
    expect(text).toContain("const FLEET: AgentMapProject[] = [];");
  });

  it("keeps the built-in empty copy out of the code while the component's own is in use", () => {
    const text = snippet({ fleet: "empty" });
    expect(text).not.toContain("emptyProjects");
    expect(text).not.toContain("EmptyState");
    expect(text).not.toContain("No projects to display");
  });

  it("writes the notice for a fleet with nobody working only when there is one", () => {
    expect(snippet({ fleet: "inactive", noActiveAgentsMessage: "Every agent is parked." })).toContain(
      'noActiveAgentsMessage="Every agent is parked."',
    );
    expect(snippet({ fleet: "three", noActiveAgentsMessage: "" })).not.toContain(
      "noActiveAgentsMessage",
    );
  });

  it("adds the consumer's rows under the inspector's own, with both arguments", () => {
    const text = snippet({ withDetails: true });
    expect(text).toContain(
      "const renderAgentDetails = (agent: AgentMapAgent, project: AgentMapProject) => (",
    );
    expect(text).toContain("renderAgentDetails={renderAgentDetails}");
    expect(text).toContain("Open the project chat");
    expect(text).toContain("import type { AgentMapAgent, AgentMapProject }");
    expect(snippet({ withDetails: false })).not.toContain("renderAgentDetails");
  });

  it("writes booleans bare, their opt-outs as expressions and numbers unquoted", () => {
    expect(tagText(snippet({ live: true }))).toMatch(/\blive\b(?!=)/);
    expect(tagText(snippet({ scattered: true }))).toMatch(/\bscattered\b(?!=)/);
    expect(tagText(snippet({ raisedSurface: true }))).toMatch(/\braisedSurface\b(?!=)/);
    expect(tagText(snippet({ zoomable: false }))).toContain("zoomable={false}");
    expect(tagText(snippet({ fullWidth: false }))).toContain("fullWidth={false}");
    expect(tagText(snippet({ narrowBelow: 640 }))).toContain("narrowBelow={640}");
    expect(tagText(snippet({ narrowBelow: 640 }))).not.toContain('narrowBelow="640"');
    expect(tagText(snippet({ inspectorMinMainWidth: 480 }))).toContain(
      "inspectorMinMainWidth={480}",
    );
  });

  it("maps the placement control onto the one prop that decides it", () => {
    expect(tagText(snippet({ dock: "auto" }))).not.toContain("inspectorStackBelow");
    expect(tagText(snippet({ dock: "always-dock" }))).toContain("inspectorStackBelow={0}");
    expect(tagText(snippet({ dock: "always-stack" }))).toContain("inspectorStackBelow={1200}");
  });

  it("keeps what the component builds for itself out of the caller's hands", () => {
    const text = snippet({ fleet: "three" });
    for (const own of FORBIDDEN) {
      expect(text, `${own} printed as though a caller could pass it`).not.toContain(own);
    }
  });

  it("prints only props the component really has", () => {
    for (const changes of [
      {},
      { live: true, scattered: true, loading: true, loaderType: "skeleton" },
      { panelTone: "rose", detailsTone: "sky", listTone: "amber", raisedSurface: true },
      { customEmpty: true, withDetails: true, dock: "always-stack", fleet: "empty" },
    ] as Array<Partial<PlaygroundState>>) {
      for (const name of topLevelAttributesOf(snippet(changes))) {
        expect(REAL_PROPS, `${name} is not an AgentMap prop`).toContain(name);
      }
    }
  });

  it("keeps the reader-facing copy free of source citations", () => {
    for (const field of AGENT_MAP_FIELDS) {
      expect(hasCitation(field.label), `${field.id} label carries a citation`).toBe(false);
    }
    for (const group of agentMapConfig.groups ?? []) {
      expect(hasCitation(group.title), `${group.id} group title carries a citation`).toBe(false);
    }
    for (const state of [
      {},
      { fleet: "busy" },
      { fleet: "empty" },
      { fleet: "inactive" },
      { loading: true, loaderType: "progress" },
      { startExpanded: false, startSelected: true, zoomable: false },
    ] as Array<Partial<PlaygroundState>>) {
      const text = caption(Object.assign(seeds(), state) as PlaygroundState);
      expect(hasCitation(text), `caption cites source: ${text}`).toBe(false);
      expect(text.endsWith(".")).toBe(true);
    }
  });

  it("names the same copy in the code, the caption and the component", () => {
    // The caption and the preview quote the card; both must be reading the component's words.
    expect(KIT.ariaLabel).toBe("Agent activity");
    expect(KIT.inspector).toBe("Inspector");
    expect(KIT.noProjectsTitle).toBe("No projects to display");
    expect(Object.values(STATUS_LABELS).join(" ")).toContain("Needs attention");
    expect(caption(Object.assign(seeds(), { startSelected: true }) as PlaygroundState)).toContain(
      "inspector is open",
    );
  });

  it("ships examples that use real props, real values and no citations", () => {
    for (const [name, code] of EXAMPLES) {
      expect(code, `${name} prints nothing but the component`).toContain("<AgentMap");
      const prose = commentsOf(code);
      expect(prose.length, `${name} says nothing about itself`).toBeGreaterThan(40);
      expect(hasCitation(prose), `${name} cites source in its prose`).toBe(false);
      for (const attr of topLevelAttributesOf(code)) {
        expect(REAL_PROPS, `${name} passes ${attr}`).toContain(attr);
      }
    }
  });

  it("has an example for every state the page promises to explain", () => {
    const all = EXAMPLES.map(([, code]) => code).join("\n");
    expect(all).toContain("renderAgentDetails");
    expect(all).toContain("loaderType");
    expect(all).toContain("skeletonProjects");
    expect(all).toContain("emptyProjects");
    expect(all).toContain("noActiveAgentsMessage");
    expect(all).toContain("grid=");
    expect(all).toContain("glowTone");
    expect(all).toContain("zoomable");
    expect(all).toContain("narrowBelow");
    expect(all).toContain("inspectorMinMainWidth");
    expect(all).toContain("onSelectionClear");
    expect(all).toContain("live");
  });
});
