import { createElement } from "react";
import type { TrueColor } from "@cjlapao/ui-kit";
import { HueSwatches } from "../../shared/HueControl";
import { surfaceVariantOptions } from "../../shared/options";
import type {
  EmitHelpers,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  ACTIVITY,
  FLEET_SPECS,
  ROLES,
  ALWAYS_STACK_BELOW,
  agentCount,
  agentIconOf,
  caption,
  customEmptyOf,
  emptySubtitleOf,
  emptyTitleOf,
  fadeOf,
  firstAgentId,
  firstProjectId,
  fleetOf,
  gridPatternOf,
  gridSettings,
  gridShownOf,
  loadingOf,
  loaderTypeOf,
  modeForCount,
  startExpandedOf,
  startSelectedOf,
  withDetailsOf,
  workingCount,
  type FleetId,
} from "./agentMapFixture";

/**
 * The one description of this page's levers: the controls column, what the
 * preview renders and what the Code view prints all come from this list, in this
 * order. A control the reader cannot see prints nothing; a control they can see
 * cannot be left out of the snippet.
 */

/** A hue picker that prints nothing while it sits on its own default. */
const hueField = (
  id: string,
  label: string,
  group: string,
  prop: string | null,
  autoLabel: string,
  when?: (state: PlaygroundState) => boolean,
): PlaygroundField => ({
  id,
  label,
  group,
  prop,
  kind: "custom",
  default: "",
  when,
  emit: (value) => {
    if (!prop) return null;
    const tone = String(value ?? "").trim();
    return tone === "" || tone === "none" ? null : `${prop}="${tone}"`;
  },
  render: ({ state, set }) =>
    createElement(HueSwatches, {
      value: (String(state[id] ?? "").trim() || undefined) as TrueColor | undefined,
      autoLabel,
      onSelect: (tone?: TrueColor) => set(id, tone ?? ""),
    }),
});

/**
 * The lattice is one prop carrying seven settings, so one control owns the line
 * and the others are levers into it. Hiding the group hides the object:
 * `showGrid` is what decides whether the map gets a lattice at all.
 */
const gridAttribute = (_value: PlaygroundValue, state: PlaygroundState): string | null => {
  const grid = gridSettings(state);
  if (grid === false) return "grid={false}";
  const entries = [
    `pattern: ${JSON.stringify(grid.pattern)}`,
    `size: ${grid.size}`,
    ...(grid.dotSize === undefined ? [] : [`dotSize: ${grid.dotSize}`]),
    ...(grid.shimmer ? ["shimmer: true"] : []),
    `opacity: ${grid.opacity}`,
    `fade: ${JSON.stringify(grid.fade)}`,
    ...(grid.fadeStart === undefined ? [] : [`fadeStart: ${grid.fadeStart}`]),
  ];
  return `grid={{\n${entries.map((entry) => `  ${entry},`).join("\n")}\n}}`;
};

/** The dock/stack decision: one prop, three shapes. */
const dockAttribute = (_value: PlaygroundValue, state: PlaygroundState): string | null => {
  switch (String(state.dock ?? "auto")) {
    case "always-dock":
      // A threshold of nothing can never be undercut, so the dock always wins.
      return "inspectorStackBelow={0}";
    case "always-stack":
      // The rule stacks once the map column is narrower than this, so "always" means a
      // threshold no real card column ever reaches — not a value tuned to this preview.
      return `inspectorStackBelow={${ALWAYS_STACK_BELOW}}`;
    default:
      return null;
  }
};

const lattice = (state: PlaygroundState): boolean => gridShownOf(state);
const dots = (state: PlaygroundState): boolean => lattice(state) && gridPatternOf(state) !== "grid";
const faded = (state: PlaygroundState): boolean => lattice(state) && fadeOf(state) !== "none";
const mapIsDrawn = (state: PlaygroundState): boolean => !loadingOf(state);

export const AGENT_MAP_FIELDS: PlaygroundField[] = [
  // ── The fleet ────────────────────────────────────────────────────────────────────────
  {
    id: "fleet",
    label: "Fleet",
    group: "fleet",
    prop: null,
    kind: "choice",
    default: "three",
    options: [
      { label: "Three projects", value: "three" },
      { label: "Busy fleet", value: "busy" },
      { label: "Long project titles", value: "long" },
      { label: "No agents assigned", value: "unassigned" },
      { label: "Nobody working", value: "inactive" },
      { label: "No projects", value: "empty" },
    ],
  },
  { id: "singleProject", label: "Show only the first project", group: "fleet", prop: null, kind: "toggle", default: false, emit: (_value, state) => state.singleProject === true && firstProjectId(state) ? `singleProjectId=${JSON.stringify(firstProjectId(state))}` : null },
  {
    // Printed as the `useState` seed the page opens on, never as an attribute: the tag
    // itself is bound to the state variables the stage owns.
    id: "startExpanded",
    label: "Open one project",
    group: "fleet",
    prop: null,
    kind: "toggle",
    default: true,
    when: mapIsDrawn,
  },
  {
    id: "startSelected",
    label: "One agent chosen",
    group: "fleet",
    prop: null,
    kind: "toggle",
    default: false,
    when: mapIsDrawn,
  },
  { id: "scattered", label: "Scattered hubs", group: "fleet", kind: "toggle", default: false },
  { id: "live", label: "Live indicator", group: "fleet", kind: "toggle", default: false },
  {
    id: "robotVariant",
    label: "Robot style",
    group: "fleet",
    kind: "choice",
    default: "solid",
    options: [
      { label: "Solid", value: "solid" },
      { label: "Outline", value: "outline" },
    ],
  },
  {
    id: "agentIcon",
    label: "Agent glyph",
    group: "fleet",
    kind: "choice",
    default: "robots",
    options: [
      { label: "Robots (default)", value: "robots" },
      { label: "Robot", value: "Robot" },
      { label: "Rocket", value: "Rocket" },
      { label: "AiBrain", value: "AiBrain" },
      { label: "Bug", value: "Bug" },
    ],
  },
  { id: "zoomable", label: "Zoom controls", group: "fleet", kind: "toggle", default: true },
  { id: "fullHeight", label: "Full height", group: "fleet", kind: "toggle", default: false },
  { id: "minHeight", label: "Floor the height at (px, 0 off)", group: "fleet", kind: "number", default: 0, min: 0, max: 1200, step: 20 },
  { id: "fullWidth", label: "Full width", group: "fleet", kind: "toggle", default: true },
  { id: "inspectorWidth", label: "Inspector width", group: "fleet", kind: "number", default: 280, min: 180, max: 900, step: 20 },
  { id: "inspectorResizable", label: "Resize inspector", group: "fleet", kind: "toggle", default: false },
  {
    id: "inspectorPadding",
    label: "Inspector inset",
    group: "fleet",
    kind: "choice",
    default: "auto",
    options: [
      { label: "Auto — the kit's sm", value: "auto" },
      { label: "None", value: "none" },
      { label: "xs", value: "xs" },
      { label: "sm", value: "sm" },
      { label: "md", value: "md" },
      { label: "lg", value: "lg" },
      { label: "xl", value: "xl" },
    ],
  },
  {
    id: "narrowBelow",
    label: "Break to a list below",
    group: "fleet",
    kind: "number",
    default: 400,
    min: 280,
    max: 1000,
    step: 20,
  },
  {
    id: "inspectorMinMainWidth",
    label: "Keep the map at least",
    group: "fleet",
    kind: "number",
    default: 360,
    min: 240,
    max: 720,
    step: 20,
  },
  {
    id: "dock",
    label: "Inspector placement",
    group: "fleet",
    prop: null,
    kind: "choice",
    default: "auto",
    emit: dockAttribute,
    options: [
      { label: "Fit-derived", value: "auto" },
      { label: "Always beside", value: "always-dock" },
      { label: "Always under", value: "always-stack" },
    ],
  },
  {
    id: "ariaLabel",
    label: "Map heading",
    group: "fleet",
    kind: "text",
    default: "",
    placeholder: "Agent activity",
  },
  {
    id: "inspectorTitle",
    label: "Inspector heading",
    group: "fleet",
    kind: "text",
    default: "",
    placeholder: "Inspector",
  },
  {
    // The builder prints the callback next to the state it reads; an emit here would
    // print the same line twice.
    id: "withDetails",
    label: "Consumer rows in the inspector",
    group: "fleet",
    prop: null,
    kind: "toggle",
    default: false,
  },

  // ── The three cards ──────────────────────────────────────────────────────────────────
  {
    id: "panelVariant",
    label: "Map surface",
    group: "cards",
    kind: "choice",
    default: "elevated",
    options: surfaceVariantOptions,
  },
  hueField("panelTone", "Map tint", "cards", "panelTone", "None — untinted"),
  {
    id: "detailsVariant",
    label: "Inspector surface",
    group: "cards",
    kind: "choice",
    default: "elevated",
    options: surfaceVariantOptions,
  },
  hueField("detailsTone", "Inspector tint", "cards", "detailsTone", "None — untinted"),
  {
    id: "listVariant",
    label: "List surface",
    group: "cards",
    kind: "choice",
    default: "subtle",
    options: surfaceVariantOptions,
  },
  hueField("listTone", "List tint", "cards", "listTone", "None — untinted"),
  { id: "raisedSurface", label: "Raised surface", group: "cards", kind: "toggle", default: false },

  // ── The lattice ──────────────────────────────────────────────────────────────────────
  {
    id: "showGrid",
    label: "Lattice behind the map",
    group: "lattice",
    prop: null,
    kind: "toggle",
    default: true,
    emit: gridAttribute,
  },
  {
    id: "gridPattern",
    label: "Lattice marks",
    group: "lattice",
    prop: null,
    kind: "choice",
    default: "dots",
    when: lattice,
    options: [
      { label: "Dots on the crossings", value: "dots" },
      { label: "Crossing lines", value: "grid" },
    ],
  },
  {
    id: "gridSize",
    label: "Grid step",
    group: "lattice",
    prop: null,
    kind: "number",
    default: 32,
    min: 12,
    max: 80,
    step: 1,
    when: lattice,
  },
  {
    id: "gridDotSize",
    label: "Dot size",
    group: "lattice",
    prop: null,
    kind: "number",
    default: 1.5,
    min: 0.5,
    max: 8,
    step: 0.25,
    when: dots,
  },
  {
    id: "gridShimmer",
    label: "Shimmer the dots",
    group: "lattice",
    prop: null,
    kind: "toggle",
    default: false,
    when: dots,
  },
  {
    id: "gridOpacity",
    label: "Lattice opacity",
    group: "lattice",
    prop: null,
    kind: "number",
    default: 35,
    min: 0,
    max: 100,
    step: 5,
    when: lattice,
  },
  {
    id: "gridFade",
    label: "Fade the lattice",
    group: "lattice",
    prop: null,
    kind: "choice",
    default: "radial",
    when: lattice,
    options: [
      { label: "Nowhere", value: "none" },
      { label: "From the centre", value: "radial" },
      { label: "From the top", value: "vertical" },
    ],
  },
  {
    id: "gridFadeStart",
    label: "Fade starts at",
    group: "lattice",
    prop: null,
    kind: "number",
    default: 15,
    min: 0,
    max: 85,
    step: 5,
    when: faded,
  },
  hueField("gridTone", "Lattice hue", "lattice", "gridTone", "Auto — the card's tone", lattice),
  {
    id: "glowTone", label: "Halo hue", group: "lattice", kind: "custom", default: "",
    emit: (value) => value ? `glowTone=${JSON.stringify(value)}` : null,
    render: ({ state, set }) => createElement("div", { className: "space-y-3" },
      createElement("button", {
        type: "button", "aria-pressed": state.glowTone === "none", onClick: () => set("glowTone", "none"),
        className: `rounded-md border px-3 py-1 text-xs ${state.glowTone === "none" ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800" : "border-neutral-300 dark:border-neutral-700"}`,
      }, "None — no glow"),
      createElement(HueSwatches, {
        value: state.glowTone && state.glowTone !== "none" ? state.glowTone as TrueColor : undefined,
        autoLabel: "Default — kit blue",
        autoSelected: !state.glowTone,
        onSelect: (tone?: TrueColor) => set("glowTone", tone ?? ""),
      }),
    ),
  },

  // ── The states that stand in for the map ─────────────────────────────────────────────
  { id: "loading", label: "Loading", group: "states", kind: "toggle", default: false },
  {
    id: "loaderType",
    label: "Loader",
    group: "states",
    kind: "choice",
    default: "spinner",
    when: loadingOf,
    options: [
      { label: "Spinner", value: "spinner" },
      { label: "Progress", value: "progress" },
      { label: "Skeleton", value: "skeleton" },
    ],
  },
  {
    id: "loaderProgress",
    label: "Progress",
    group: "states",
    kind: "number",
    default: 50,
    min: 0,
    max: 100,
    step: 5,
    when: (state) => loadingOf(state) && loaderTypeOf(state) === "progress",
  },
  {
    id: "skeletonProjects",
    label: "Placeholder hubs",
    group: "states",
    kind: "number",
    default: 3,
    min: 1,
    max: 8,
    step: 1,
    when: (state) => loadingOf(state) && loaderTypeOf(state) === "skeleton",
  },
  {
    id: "loadingMessage",
    label: "Loading copy",
    group: "states",
    kind: "text",
    default: "",
    placeholder: "Loading the fleet…",
    when: loadingOf,
  },
  {
    id: "noActiveAgentsMessage",
    label: "Nobody-working copy",
    group: "states",
    kind: "text",
    default: "",
    placeholder: "No agents are currently working.",
  },
  {
    id: "customEmpty",
    label: "Your own empty view",
    group: "states",
    prop: null,
    kind: "toggle",
    default: false,
    when: mapIsDrawn,
  },
  {
    id: "emptyTitle",
    label: "Empty title",
    group: "states",
    prop: null,
    kind: "text",
    default: "",
    placeholder: "No projects to display",
    when: (state) => mapIsDrawn(state) && customEmptyOf(state),
  },
  {
    id: "emptySubtitle",
    label: "Empty subtitle",
    group: "states",
    prop: null,
    kind: "text",
    default: "",
    placeholder: "Agent activity will appear here when projects are available.",
    when: (state) => mapIsDrawn(state) && customEmptyOf(state),
  },
];

export const agentMapConfig: PlaygroundConfig = {
  groups: [
    { id: "fleet", title: "The fleet", defaultOpen: true },
    { id: "cards", title: "The three cards", defaultOpen: true },
    { id: "lattice", title: "The lattice behind the map" },
    { id: "states", title: "Loading, empty and the compact list" },
  ],
  fields: AGENT_MAP_FIELDS,
};

// ── The Code view ────────────────────────────────────────────────────────────────────

/** The roster helper, printed as the fixture's own source so the sample runs. */
const ROSTER_SOURCE = [
  `const ROLES = ${JSON.stringify(ROLES)};`,
  "const ACTIVITY: Record<AgentMapStatus, string> = {",
  ...Object.entries(ACTIVITY).map(([status, line]) => `  ${status}: ${JSON.stringify(line)},`),
  "};",
  "const roster = (project: string, count: number, status: AgentMapStatus): AgentMapAgent[] =>",
  "  Array.from({ length: count }, (_, index) => ({",
  "    id: `${project}-${index + 1}`,",
  "    name: `${ROLES[index % ROLES.length]} ${Math.floor(index / ROLES.length) + 1}`,",
  "    status,",
  "    activity: ACTIVITY[status],",
  "  }));",
].join("\n");

const usesRoster = (state: PlaygroundState): boolean => {
  const id = String(state.fleet ?? "three") as FleetId;
  return (FLEET_SPECS[id] ?? []).some((spec) => "roster" in spec);
};

/** The fleet as the literal — or the roster calls — that built it. */
function fleetLiteral(state: PlaygroundState): string {
  const id = String(state.fleet ?? "three") as FleetId;
  const specs = FLEET_SPECS[id] ?? [];
  if (specs.length === 0) return "[]";
  const projects = specs.map((spec) => {
    const head = `  { id: ${JSON.stringify(spec.id)}, name: ${JSON.stringify(spec.name)}, agents: `;
    if ("roster" in spec) {
      const { project, count, status } = spec.roster;
      return `${head}roster(${JSON.stringify(project)}, ${count}, ${JSON.stringify(status)}) },`;
    }
    if (spec.agents.length === 0) return `${head}[] },`;
    const rows = spec.agents.map((agent) => {
      const entries = [
        `id: ${JSON.stringify(agent.id)}`,
        `name: ${JSON.stringify(agent.name)}`,
        `status: ${JSON.stringify(agent.status)}`,
        `activity: ${JSON.stringify(agent.activity)}`,
        ...(agent.identity ? [`identity: ${JSON.stringify(agent.identity)}`] : []),
        ...(typeof agent.icon === "string" ? [`icon: ${JSON.stringify(agent.icon)}`] : []),
      ];
      return `    { ${entries.join(", ")} },`;
    });
    return `${head}[\n${rows.join("\n")}\n  ] },`;
  });
  return `[\n${projects.join("\n")}\n]`;
}

const fleetNote = (state: PlaygroundState): string => {
  const projects = fleetOf(state);
  if (projects.length === 0) {
    return "// No projects at all, which is the one case the card answers with its own empty view.";
  }
  const opened = startExpandedOf(state) ? projects[0] : undefined;
  const size = `// ${projects.length} projects, ${agentCount(state)} agents, ${workingCount(
    state,
  )} working.`;
  if (!opened) return `${size}\n// Nothing is open, so every hub waits for a click.`;
  if (opened.agents.length === 0) {
    return `${size}\n// ${opened.name} has no roster yet, which is what the map reports about it.`;
  }
  const mode = modeForCount(opened.agents.length);
  return `${size}\n// ${opened.name} opens as ${
    mode === "orbit"
      ? `a ring of ${opened.agents.length} orbs`
      : mode === "focused"
        ? `a focused layer — ${opened.agents.length} agents will not sit on a ring`
        : `a list — ${opened.agents.length} agents will not fit the map at all`
  }.`;
};

/**
 * Whether a control is in the reader's column at all. The pieces this builder writes by hand
 * consult the field's own `when` — a knob nobody can see never prints a line, however full
 * the playground state behind it is.
 */
const whenById = new Map(AGENT_MAP_FIELDS.map((field) => [field.id, field.when]));
const shown = (id: string, state: PlaygroundState): boolean => {
  const when = whenById.get(id);
  return when ? when(state) : true;
};

export function agentMapCode({ state, h }: { state: PlaygroundState; h: EmitHelpers }): string {
  const openedId = startExpandedOf(state) ? firstProjectId(state) : null;
  const chosenId = startSelectedOf(state) ? firstAgentId(state) : null;
  const wantsDetails = withDetailsOf(state) && shown("withDetails", state);
  const wantsEmpty = customEmptyOf(state) && shown("customEmpty", state);
  const glyph = agentIconOf(state);

  const emptyNode = h.element("EmptyState", [
    'variant="plain"',
    "dashed={false}",
    "iconBackground={false}",
    // The custom empty card mirrors what the built-in one draws: a robot in robot
    // mode, the chosen glyph at robot size in icon mode.
    `icon={${glyph ? `<CustomIcon icon=${JSON.stringify(glyph)} customSize={64} tone="blue" />` : `<AiRobot size="md" variant=${JSON.stringify(
      state.robotVariant === "outline" ? "outline" : "solid",
    )} paused />`}}`,
    `title=${JSON.stringify(emptyTitleOf(state))}`,
    `subtitle=${JSON.stringify(emptySubtitleOf(state))}`,
  ]);

  const attributes = [
    "projects={FLEET}",
    "expandedProjectId={expanded}",
    "onExpandedProjectChange={setExpanded}",
    "selectedAgentId={selected}",
    "onAgentSelect={(agent) => setSelected(agent.id)}",
    "onSelectionClear={() => setSelected(null)}",
    ...(wantsDetails ? ["renderAgentDetails={renderAgentDetails}"] : []),
    ...(wantsEmpty ? [`emptyProjects={${emptyNode}}`] : []),
    ...h.props({ fields: AGENT_MAP_FIELDS }),
  ];

  const component = [
    `const [expanded, setExpanded] = useState<string | null>(${JSON.stringify(openedId)});`,
    `const [selected, setSelected] = useState<string | null>(${JSON.stringify(chosenId)});`,
    ...(wantsDetails
      ? [
          "",
          "// Consumer-owned rows, added under the built-in ones.",
          "const renderAgentDetails = (agent: AgentMapAgent, project: AgentMapProject) => (",
          '  <a className="text-xs text-blue-600 underline" href={`/chat/${project.id}/${agent.id}`}>',
          "    Open the project chat",
          "  </a>",
          ");",
        ]
      : []),
    "",
    "return (",
    h.indent(h.element("AgentMap", attributes, 1), 2),
    ");",
  ];

  const imports = ["AgentMap"];
  if (wantsEmpty) { imports.push("EmptyState"); imports.push(glyph ? "CustomIcon" : "AiRobot"); }
  const typeImports = new Set<string>(["AgentMapProject"]);
  // Only the names that actually appear in the printed snippet.
  if (usesRoster(state) || wantsDetails) typeImports.add("AgentMapAgent");
  if (usesRoster(state)) typeImports.add("AgentMapStatus");

  return [
    `import { ${[...new Set(imports)].sort().join(", ")} } from "@cjlapao/ui-kit";`,
    `import type { ${[...typeImports].sort().join(", ")} } from "@cjlapao/ui-kit";`,
    'import { useState } from "react";',
    "",
    fleetNote(state),
    ...(usesRoster(state) ? [ROSTER_SOURCE, ""] : []),
    `const FLEET: AgentMapProject[] = ${fleetLiteral(state)};`,
    "",
    "export default function FleetBoard() {",
    h.indent(component.join("\n"), 2),
    "}",
  ].join("\n");
}

export { caption as agentMapCaption };
