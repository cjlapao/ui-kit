import type { AgentMapAgent, AgentMapProject, AgentMapStatus } from "@cjlapao/ui-kit";

/**
 * The facts this page states about `AgentMap`, in one place, so the stage, the
 * code the playground prints and the tests all read the same copy — and so a
 * claim can be checked against `react/src/components/AgentMap/AgentMap.tsx`
 * without hunting through three files.
 */

export const STAGE_CLASS = "kit-docs-agent-map-stage";
/** The wrapper the stage puts around the component, so reports never leak into it. */
export const ROOT_ATTR = "data-agent-map-root";

export const CARD_REPORT = "card";
export const LATTICE_REPORT = "lattice";
export const MAP_REPORT = "map";
export const INSPECTOR_REPORT = "inspector";
export const EVENTS_REPORT = "events";

/**
 * The class hooks the component itself writes (`AgentMap.tsx:331-360`). Read
 * from the DOM, never guessed.
 */
export const CLASSES = {
  root: "cj-agent-map",
  stacked: "cj-agent-map--stacked",
  inspectorOpen: "cj-agent-map--inspector-open",
  fullHeight: "cj-agent-map--full-height",
  fullWidth: "cj-agent-map--full-width",
  intrinsicWidth: "cj-agent-map--intrinsic-width",
  panel: "cj-agent-map__panel",
  header: "cj-agent-map__header",
  live: "cj-agent-map__live",
  counts: "cj-agent-map__counts",
  viewport: "cj-agent-map__viewport",
  inactive: "cj-agent-map__inactive",
  empty: "cj-agent-map__empty",
  skeleton: "cj-agent-map__skeleton",
  skeletonProject: "cj-agent-map__skeleton-project",
  list: "cj-agent-map__list",
  projectList: "cj-agent-map__project-list",
  projectRows: "cj-agent-map__project-rows",
  listProject: "cj-agent-map__list-project",
  agentList: "cj-agent-map__agent-list",
  listHeading: "cj-agent-map__list-heading",
  listRows: "cj-agent-map__list-rows",
  listAgent: "cj-agent-map__list-agent",
  listEmpty: "cj-agent-map__list-empty",
  listStatus: "cj-agent-map__list-status",
  project: "cj-agent-map__project",
  projectBackground: "cj-agent-map__project--background",
  projectFocused: "cj-agent-map__project--focused",
  hub: "cj-agent-map__hub",
  hubAttention: "cj-agent-map__hub--attention",
  overflow: "cj-agent-map__overflow",
  agent: "cj-agent-map__agent",
  orb: "cj-agent-map__orb",
  lines: "cj-agent-map__lines",
  attentionRing: "cj-agent-map__attention-ring",
  exitFocus: "cj-agent-map__exit-focus",
  zoom: "cj-agent-map__zoom",
  legend: "cj-agent-map__legend",
  inspector: "cj-agent-map__inspector",
  details: "cj-agent-map__details",
  eyebrow: "cj-inspector-dock__eyebrow",
  detailsName: "cj-agent-map__details-name",
  status: "cj-agent-map__status",
  activity: "cj-agent-map__activity",
} as const;

/** The words the component paints for each status (`AgentMap.tsx:130`). */
export const STATUS_LABELS: Record<AgentMapStatus, string> = {
  working: "Working",
  attention: "Needs attention",
  blocked: "Blocked",
  idle: "Idle",
  completed: "Completed",
};

/**
 * The copy the component hard-codes, so a test can name it exactly. Every entry
 * is a string that exists in `AgentMap.tsx`; nothing here is invented.
 */
export const KIT = {
  ariaLabel: "Agent activity",
  live: "● Live",
  inspector: "Inspector",
  currentActivity: "Current activity",
  noProjectsTitle: "No projects to display",
  noProjectsSubtitle: "Agent activity will appear here when projects are available.",
  nobodyWorking: "No agents are currently working.",
  nobodyAssigned: "No agents are assigned to these projects yet.",
  noAgentsInProject: "No agents are assigned to this project.",
  selectToExpand: "Select to expand",
  seeBelow: "See agents below",
  exitFocus: "← All projects",
  projectsHeading: "Projects",
  zoomGroup: "Map zoom controls",
  zoomLevel: "Zoom level",
  fit: "Fit map to view",
  zoomOut: "Zoom out",
  zoomIn: "Zoom in",
} as const;

/** The header's tally, built the way `AgentMap.tsx:333` builds it. */
export const countsText = (
  activeCount: number,
  projectCount: number,
  attentionCount: number,
  blockedCount: number,
): string =>
  `${activeCount} active · ${projectCount} projects · ${attentionCount} need attention${
    blockedCount > 0 ? ` · ${blockedCount} blocked` : ""
  }`;

// ── The fleets. ──────────────────────────────────────────────────────────────────────

export const ROLES = ["Planner", "Builder", "Reviewer", "Tester"] as const;

export const ACTIVITY: Record<AgentMapStatus, string> = {
  working: "Implementing the release",
  attention: "Waiting for approval",
  blocked: "Blocked on failing CI",
  idle: "Waiting for capacity",
  completed: "Work complete",
};

/**
 * A roster of `count` agents for one project. The playground prints this very
 * function into the snippet, so what the stage renders is what the reader
 * copies — which is the whole point of generating the busy fleets rather than
 * typing 48 object literals.
 */
export const roster = (project: string, count: number, status: AgentMapStatus): AgentMapAgent[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${project}-${index + 1}`,
    name: `${ROLES[index % ROLES.length]} ${Math.floor(index / ROLES.length) + 1}`,
    status,
    activity: ACTIVITY[status],
  }));

/** Atlas, spelled out: the fleet that shows every status, identity and count clause. */
const ATLAS_AGENTS: readonly AgentMapAgent[] = [
  { id: "atlas-1", name: "Builder", status: "working", activity: "Implementing checkout" },
  { id: "atlas-2", name: "Reviewer", identity: "bip", icon: "Rocket", status: "attention", activity: "Waiting for approval" },
  { id: "atlas-3", name: "Researcher", identity: "bit", status: "working", activity: "Checking sources" },
  { id: "atlas-4", name: "Tester", identity: "hex", icon: "Bug", status: "blocked", activity: "Blocked on failing CI" },
  { id: "atlas-5", name: "Planner", identity: "io", status: "working", activity: "Planning the release" },
  { id: "atlas-6", name: "Analyst", status: "idle", activity: "Waiting for results" },
  { id: "atlas-7", name: "Writer", status: "completed", activity: "Documentation complete" },
  { id: "atlas-8", name: "Auditor", status: "working", activity: "Checking the diff" },
];

const ORBIT_AGENTS: readonly AgentMapAgent[] = [
  { id: "orbit-1", name: "Builder", status: "completed", activity: "Implementation complete" },
  { id: "orbit-2", name: "Reviewer", status: "completed", activity: "Review complete" },
  { id: "orbit-3", name: "Tester", status: "completed", activity: "Tests passed" },
];

export type FleetId = "three" | "busy" | "long" | "unassigned" | "inactive" | "empty";

/**
 * How one project was built. The playground prints the roster calls rather than
 * 48 object literals, so what the Code view shows is the code that produced the
 * map on screen — which is only honest because the fleets below are built from
 * these specs through the same `roster` the snippet prints.
 */
export type ProjectSpec =
  | {
      id: string;
      name: string;
      roster: { project: string; count: number; status: AgentMapStatus };
    }
  | { id: string; name: string; agents: readonly AgentMapAgent[] };

export const FLEET_SPECS: Record<FleetId, ProjectSpec[]> = {
  three: [
    { id: "atlas", name: "Atlas", agents: ATLAS_AGENTS },
    { id: "orbit", name: "Orbit", agents: ORBIT_AGENTS },
  ],
  busy: [
    { id: "atlas", name: "Atlas", agents: ATLAS_AGENTS },
    { id: "meridian", name: "Meridian", roster: { project: "meridian", count: 16, status: "working" } },
    { id: "beacon", name: "Beacon", roster: { project: "beacon", count: 24, status: "completed" } },
    { id: "orbit", name: "Orbit", agents: ORBIT_AGENTS },
  ],
  long: [
    {
      id: "greeting",
      name: "Add a small greeting package to the hello project",
      roster: { project: "greeting", count: 4, status: "working" },
    },
    {
      id: "cli",
      name: "Clarify Greeting CLI Requirements and acceptance criteria",
      roster: { project: "cli", count: 5, status: "attention" },
    },
    {
      id: "identifier",
      name: "ExtremelyLongUnbrokenProjectIdentifierForTestingOverflow",
      roster: { project: "identifier", count: 3, status: "completed" },
    },
  ],
  unassigned: [{ id: "new-project", name: "New project", agents: [] }],
  inactive: [
    { id: "atlas", name: "Atlas", roster: { project: "atlas", count: 6, status: "idle" } },
    { id: "horizon", name: "Horizon", roster: { project: "horizon", count: 3, status: "attention" } },
    { id: "orbit", name: "Orbit", roster: { project: "orbit", count: 2, status: "completed" } },
  ],
  empty: [],
};

const buildProject = (spec: ProjectSpec): AgentMapProject =>
  "roster" in spec
    ? {
        id: spec.id,
        name: spec.name,
        agents: roster(spec.roster.project, spec.roster.count, spec.roster.status),
      }
    : { id: spec.id, name: spec.name, agents: [...spec.agents] };

export const FLEETS: Record<FleetId, AgentMapProject[]> = Object.fromEntries(
  (Object.keys(FLEET_SPECS) as FleetId[]).map((id) => [id, FLEET_SPECS[id].map(buildProject)]),
) as Record<FleetId, AgentMapProject[]>;

export const fleetOf = (state: Record<string, unknown>): AgentMapProject[] =>
  FLEETS[(String(state.fleet) as FleetId) ?? "three"] ?? FLEETS.three;

/** Every agent in the fleet, in the order the component walks them. */
export const allAgents = (state: Record<string, unknown>): AgentMapAgent[] =>
  fleetOf(state).flatMap((project) => project.agents);

export const agentCount = (state: Record<string, unknown>): number => allAgents(state).length;

const tally = (state: Record<string, unknown>, status: AgentMapStatus): number =>
  allAgents(state).filter((agent) => agent.status === status).length;

export const workingCount = (state: Record<string, unknown>): number => tally(state, "working");
export const attentionCount = (state: Record<string, unknown>): number => tally(state, "attention");
export const blockedCount = (state: Record<string, unknown>): number => tally(state, "blocked");

/** The header's tally line for the current fleet, as the component prints it. */
export const headerCounts = (state: Record<string, unknown>): string =>
  countsText(
    workingCount(state),
    fleetOf(state).length,
    attentionCount(state),
    blockedCount(state),
  );

/** The id the map opens on when the page asks for one — the first project, as the stage does. */
export const firstProjectId = (state: Record<string, unknown>): string | null =>
  fleetOf(state)[0]?.id ?? null;

export const firstAgentId = (state: Record<string, unknown>): string | null =>
  fleetOf(state)[0]?.agents[0]?.id ?? null;

// ── Raw readers. An emptied control is `undefined`, which is how the kit default shows. ──

export const textOf = (state: Record<string, unknown>, id: string): string | undefined => {
  const raw = state[id];
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
};

export const boolOf = (state: Record<string, unknown>, id: string): boolean => Boolean(state[id]);

export const numOf = (state: Record<string, unknown>, id: string): number | undefined => {
  const raw = state[id];
  return typeof raw === "number" && Number.isFinite(raw) ? raw : undefined;
};

export const pickOf = (state: Record<string, unknown>, id: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : "";

// ── The fleet and its shape. ─────────────────────────────────────────────────────────

export const scatteredOf = (s: Record<string, unknown>): boolean => boolOf(s, "scattered");
export const liveOf = (s: Record<string, unknown>): boolean => boolOf(s, "live");
export const robotVariantOf = (s: Record<string, unknown>): "outline" | "solid" =>
  pickOf(s, "robotVariant") === "outline" ? "outline" : "solid";

/** The chosen map-wide glyph, or `undefined` — which is robot mode, the component's own default. */
export const agentIconOf = (s: Record<string, unknown>): string | undefined => {
  const value = pickOf(s, "agentIcon");
  return value === "" || value === "robots" ? undefined : value;
};
export const zoomableOf = (s: Record<string, unknown>): boolean => boolOf(s, "zoomable");
export const fullHeightOf = (s: Record<string, unknown>): boolean => boolOf(s, "fullHeight");
export const fullWidthOf = (s: Record<string, unknown>): boolean => boolOf(s, "fullWidth");
export const narrowBelowOf = (s: Record<string, unknown>): number | undefined =>
  numOf(s, "narrowBelow");
export const minMainWidthOf = (s: Record<string, unknown>): number | undefined =>
  numOf(s, "inspectorMinMainWidth");
export const dockOf = (s: Record<string, unknown>): string => pickOf(s, "dock") || "auto";

/**
 * What "Always under" really asks the component for. The rule stacks once the map column is
 * narrower than this number, so forcing it means a width no card column reaches — not a value
 * tuned to the width of this preview.
 */
export const ALWAYS_STACK_BELOW = 1200;

/** The prop the placement control stands for, as the component would receive it. */
export const stackBelowOf = (s: Record<string, unknown>): number | undefined => {
  const dock = dockOf(s);
  if (dock === "always-dock") return 0;
  if (dock === "always-stack") return ALWAYS_STACK_BELOW;
  return undefined;
};
export const inspectorTitleOf = (s: Record<string, unknown>): string | undefined =>
  textOf(s, "inspectorTitle");
export const ariaLabelOf = (s: Record<string, unknown>): string | undefined =>
  textOf(s, "ariaLabel");
export const startExpandedOf = (s: Record<string, unknown>): boolean => boolOf(s, "startExpanded");
export const startSelectedOf = (s: Record<string, unknown>): boolean => boolOf(s, "startSelected");
export const withDetailsOf = (s: Record<string, unknown>): boolean => boolOf(s, "withDetails");

/** The seed the stage opens the selection on — 0 or 1 agent, which is all the map allows. */
export const selectedSeed = (state: Record<string, unknown>): string | null =>
  startSelectedOf(state) ? firstAgentId(state) : null;

// ── The three cards. ─────────────────────────────────────────────────────────────────

export const panelVariantOf = (s: Record<string, unknown>): string => pickOf(s, "panelVariant");
export const panelToneOf = (s: Record<string, unknown>): string => pickOf(s, "panelTone");
export const detailsVariantOf = (s: Record<string, unknown>): string =>
  pickOf(s, "detailsVariant") || "elevated";
export const detailsToneOf = (s: Record<string, unknown>): string => pickOf(s, "detailsTone");
export const listVariantOf = (s: Record<string, unknown>): string => pickOf(s, "listVariant");
export const listToneOf = (s: Record<string, unknown>): string => pickOf(s, "listTone");
export const raisedSurfaceOf = (s: Record<string, unknown>): boolean => boolOf(s, "raisedSurface");

// ── The lattice. ─────────────────────────────────────────────────────────────────────

export const gridShownOf = (s: Record<string, unknown>): boolean => boolOf(s, "showGrid");
export const gridPatternOf = (s: Record<string, unknown>): string => pickOf(s, "gridPattern");
export const gridSizeOf = (s: Record<string, unknown>): number | undefined => numOf(s, "gridSize");
export const dotSizeOf = (s: Record<string, unknown>): number | undefined => numOf(s, "gridDotSize");
export const shimmerOf = (s: Record<string, unknown>): boolean => boolOf(s, "gridShimmer");
export const opacityPctOf = (s: Record<string, unknown>): number => numOf(s, "gridOpacity") ?? 35;
export const fadeOf = (s: Record<string, unknown>): string => pickOf(s, "gridFade") || "radial";
export const fadeStartOf = (s: Record<string, unknown>): number | undefined =>
  numOf(s, "gridFadeStart");
export const gridToneOf = (s: Record<string, unknown>): string => pickOf(s, "gridTone");
export const glowToneOf = (s: Record<string, unknown>): string => pickOf(s, "glowTone");

export type GridSettings = {
  pattern: "grid" | "dots";
  size: number;
  dotSize?: number;
  shimmer?: boolean;
  opacity: number;
  fade: "none" | "radial" | "vertical";
  fadeStart?: number;
};

/** The settings object the component receives, or `false`. Mirrors the props exactly. */
export const gridSettings = (s: Record<string, unknown>): false | GridSettings => {
  if (!gridShownOf(s)) return false;
  const pattern = gridPatternOf(s) === "grid" ? "grid" : "dots";
  const fade = fadeOf(s);
  return {
    pattern,
    size: gridSizeOf(s) ?? 32,
    ...(pattern === "dots" ? { dotSize: dotSizeOf(s) ?? 1.5 } : {}),
    ...(pattern === "dots" && shimmerOf(s) ? { shimmer: true } : {}),
    opacity: opacityPctOf(s) / 100,
    fade: fade === "none" ? "none" : fade === "vertical" ? "vertical" : "radial",
    ...(fade === "none" ? {} : { fadeStart: fadeStartOf(s) ?? 15 }),
  };
};

/** What the component resolves for `"auto"` (`AgentMap.tsx:165`). */
export const resolvedGridTone = (s: Record<string, unknown>): string => {
  const pinned = gridToneOf(s);
  if (pinned !== "") return pinned;
  const tone = panelToneOf(s);
  return tone === "" || tone === "none" ? "blue" : tone;
};

/** `glowTone` defaults to the kit's blue (`AgentMap.tsx:162`), which an empty control means. */
export const resolvedGlowTone = (s: Record<string, unknown>): string => glowToneOf(s) || "blue";

// ── The states that stand in for the map. ────────────────────────────────────────────

export const loadingOf = (s: Record<string, unknown>): boolean => boolOf(s, "loading");
export const loaderTypeOf = (s: Record<string, unknown>): string =>
  pickOf(s, "loaderType") || "spinner";
export const progressOf = (s: Record<string, unknown>): number | undefined =>
  loadingOf(s) && loaderTypeOf(s) === "progress" ? numOf(s, "loaderProgress") : undefined;
export const skeletonProjectsOf = (s: Record<string, unknown>): number =>
  Math.max(
    1,
    (loadingOf(s) && loaderTypeOf(s) === "skeleton" ? numOf(s, "skeletonProjects") : undefined) ?? 3,
  );
export const loadingMessageOf = (s: Record<string, unknown>): string | undefined =>
  loadingOf(s) ? textOf(s, "loadingMessage") : undefined;
export const noActiveAgentsMessageOf = (s: Record<string, unknown>): string | undefined =>
  textOf(s, "noActiveAgentsMessage");
export const customEmptyOf = (s: Record<string, unknown>): boolean => boolOf(s, "customEmpty");
export const emptyTitleOf = (s: Record<string, unknown>): string =>
  textOf(s, "emptyTitle") ?? KIT.noProjectsTitle;
export const emptySubtitleOf = (s: Record<string, unknown>): string =>
  textOf(s, "emptySubtitle") ?? KIT.noProjectsSubtitle;

/** The text the empty view owes the reader, given the current settings. */
export const emptyViewText = (s: Record<string, unknown>): { title: string; subtitle: string } =>
  customEmptyOf(s)
    ? { title: emptyTitleOf(s), subtitle: emptySubtitleOf(s) }
    : { title: KIT.noProjectsTitle, subtitle: KIT.noProjectsSubtitle };

/** The notice shown when a fleet is drawn and nobody is working (`AgentMap.tsx:330`). */
export const inactiveText = (s: Record<string, unknown>): string =>
  noActiveAgentsMessageOf(s) ??
  (agentCount(s) === 0 ? KIT.nobodyAssigned : KIT.nobodyWorking);

// ── Which of the three map regimes is on screen. ─────────────────────────────────────

/** The component's own thresholds (`AgentMap.tsx:131-132`). */
export const MAX_ORBIT_AGENTS = 12;
export const MAX_FOCUS_AGENTS = 20;

export type MapMode = "orbit" | "focused" | "list";

/**
 * How an expanded project of `count` agents is drawn: an orbit of orbs, a
 * focused layer, or the large list — the three regimes a reader needs to be
 * able to tell apart.
 */
export const modeForCount = (count: number): MapMode =>
  count > MAX_FOCUS_AGENTS ? "list" : count > MAX_ORBIT_AGENTS ? "focused" : "orbit";

// ── The caption, in the reader's language and free of source citations. ──────────────

/**
 * One sentence under the stage, in the same words the reports use so the two
 * cannot drift apart: it says what the props ask for, while the reports state
 * what the document actually holds.
 */
export const caption = (state: Record<string, unknown>): string => {
  const projects = fleetOf(state);
  const agents = agentCount(state);
  const working = workingCount(state);
  const kind = loaderTypeOf(state);
  const parts: string[] = [];

  if (projects.length === 0) {
    parts.push(
      loadingOf(state)
        ? kind === "skeleton"
          ? `nothing has arrived, so ${skeletonProjectsOf(state)} hub-shaped placeholders stand where the map will be`
          : `nothing has arrived, and a ${
              kind === "progress"
                ? `progress bar at ${progressOf(state) ?? 50}%`
                : "spinner"
            } is pinned over the empty view`
        : "there are no projects at all, and the card answers with its empty view",
    );
  } else if (loadingOf(state)) {
    parts.push(
      kind === "skeleton"
        ? `${projects.length} projects are on their way and ${skeletonProjectsOf(
            state,
          )} hub-shaped placeholders stand in for them`
        : `${projects.length} projects are on their way, with ${
            kind === "progress"
              ? `a progress bar at ${progressOf(state) ?? 50}%`
              : "a spinner"
          } pinned over the map`,
    );
  } else if (working === 0) {
    parts.push(
      `${projects.length} project${projects.length === 1 ? "" : "s"} hold${
        projects.length === 1 ? "s" : ""
      } ${agents} agent${agents === 1 ? "" : "s"} and none is working, so the map says so in a live region`,
    );
  } else {
    parts.push(
      `${projects.length} project${projects.length === 1 ? "" : "s"}, ${agents} agent${
        agents === 1 ? "" : "s"
      }, ${working} working`,
    );
    const opened = startExpandedOf(state) ? projects[0] : undefined;
    if (opened) {
      const mode = modeForCount(opened.agents.length);
      parts.push(
        opened.agents.length === 0
          ? `${opened.name} is open with an empty roster`
          : mode === "orbit"
            ? `${opened.name} is open with its ${opened.agents.length} orbs on the ring`
            : mode === "focused"
              ? `${opened.name} is open as a focused layer — ${opened.agents.length} agents will not sit on a ring`
              : `${opened.name} is open as a list — ${opened.agents.length} agents will not fit the map at all`,
      );
    } else {
      parts.push("no project is open, so every hub is a button waiting for a click");
    }
  }

  const grid = gridSettings(state);
  parts.push(
    grid === false
      ? "the lattice is off"
      : `the lattice is ${grid.pattern === "dots" ? "dots" : "lines"} on a ${
          grid.size
        }px step at ${Math.round(grid.opacity * 100)}% opacity${
          grid.fade === "none"
            ? ", fading nowhere"
            : `, faded in from ${grid.fade} at ${grid.fadeStart ?? 15}%`
        }`,
  );
  parts.push(
    `the card is ${panelVariantOf(state) || "elevated"}, ${
      panelToneOf(state) === "" || panelToneOf(state) === "none"
        ? "untinted"
        : `wearing ${panelToneOf(state)}`
    }, and the lattice wears ${
      gridToneOf(state) === "" ? `the card's tone (${resolvedGridTone(state)})` : gridToneOf(state)
    }`,
  );
  parts.push(zoomableOf(state) ? "the zoom pill is offered over the map" : "the zoom pill is switched off");
  const glyph = agentIconOf(state);
  if (glyph) parts.push(`every robot is drawn as the ${glyph} icon instead, at the same sizes — special agents with their own icon still draw that one`);
  else parts.push("the Reviewer and the Tester are special agents, drawn as their own icons while the rest of the fleet keeps its robots");
  parts.push(
    loadingOf(state)
      ? "the inspector is not drawn until the fleet arrives"
      : startSelectedOf(state)
        ? "one agent arrives already chosen, so the inspector is open"
        : "the inspector stays shut until an agent is chosen",
  );

  return `${parts.join("; ")}.`;
};
