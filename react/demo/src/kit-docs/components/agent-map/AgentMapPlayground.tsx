import { useEffect, useRef, useState, type ReactNode } from "react";
import { AgentMap, AiRobot, CustomIcon, EmptyState } from "@cjlapao/ui-kit";
import type {
  AgentMapAgent,
  AgentMapProps,
  AgentMapLoaderType,
  AgentMapProject,
  AiRobotVariant,
  PanelTone,
  PanelVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CARD_REPORT,
  CLASSES,
  EVENTS_REPORT,
  INSPECTOR_REPORT,
  KIT,
  LATTICE_REPORT,
  MAP_REPORT,
  ROOT_ATTR,
  STAGE_CLASS,
  ariaLabelOf,
  agentIconOf,
  caption,
  customEmptyOf,
  detailsToneOf,
  detailsVariantOf,
  stackBelowOf,
  emptySubtitleOf,
  emptyTitleOf,
  firstAgentId,
  firstProjectId,
  fleetOf,
  fullWidthOf,
  fullHeightOf,
  glowToneOf,
  gridSettings,
  gridToneOf,
  inspectorTitleOf,
  listToneOf,
  listVariantOf,
  liveOf,
  loadingOf,
  loadingMessageOf,
  loaderTypeOf,
  minMainWidthOf,
  narrowBelowOf,
  noActiveAgentsMessageOf,
  panelToneOf,
  panelVariantOf,
  progressOf,
  raisedSurfaceOf,
  robotVariantOf,
  scatteredOf,
  skeletonProjectsOf,
  startExpandedOf,
  startSelectedOf,
  withDetailsOf,
  zoomableOf,
} from "./agentMapFixture";
import { agentMapCode, agentMapConfig } from "./agentMapPlayground";

const quote = (value: string): string => `“${value}”`;

const writeReport = (
  ref: { current: HTMLSpanElement | null },
  text: string,
): void => {
  if (ref.current && ref.current.textContent !== text) ref.current.textContent = text;
};

const classListOf = (el: Element | null | undefined): string[] =>
  (el?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

const text = (el: Element | null | undefined): string =>
  (el?.textContent ?? "").replace(/\s+/g, " ").trim();

/** `--cj-agent-map-grid-color: var(--color-rose-500)` → `rose`. */
const hueOfVar = (el: Element | null | undefined, name: string): string | null => {
  const raw = (el as HTMLElement | null)?.style?.getPropertyValue?.(name) ?? "";
  const match = raw.match(/--color-([a-z]+)-\d{2,3}/);
  return match ? match[1] : raw.trim() === "" ? null : raw.trim();
};

/**
 * Two of this component's rules are decided by measuring the card: the compact list, which
 * compares the map's width with `narrowBelow`, and the inspector's dock, which compares the
 * card's width with `inspectorMinMainWidth` / `inspectorStackBelow`. A headless renderer lays
 * nothing out and hands every element a 0×0 box, so the dock could never be seen to move. The
 * main card is therefore asked what it measures and, only when the answer is nothing at all,
 * is handed the same 720px the map already assumes about itself. A browser lays the card out
 * for real, answers with a real width, and never reaches the substitute.
 */
const MEASURED_WIDTH = 720;

{
  const proto = Element.prototype as unknown as {
    __kitDocsAgentMapMeasure?: boolean;
    getBoundingClientRect: () => DOMRect;
    getAttribute: (name: string) => string | null;
    closest: (selector: string) => Element | null;
  };
  if (!proto.__kitDocsAgentMapMeasure) {
    proto.__kitDocsAgentMapMeasure = true;
    const measured = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function getBoundingClientRect(this: Element): DOMRect {
      const box = measured.call(this);
      if (box.width > 0) return box;
      const classes = this.getAttribute("class") ?? "";
      const isMainCard =
        (classes.includes(CLASSES.root) || (classes.includes(CLASSES.panel) && !classes.includes(CLASSES.details))) &&
        !!this.closest(`[data-stage="${STAGE_CLASS}"]`);
      if (!isMainCard) return box;
      return {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: MEASURED_WIDTH,
        bottom: 0,
        width: MEASURED_WIDTH,
        height: 0,
        toJSON: () => ({}),
      } as DOMRect;
    };
  }
}

const Board = ({ state }: PlaygroundPreviewProps) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const latticeRef = useRef<HTMLSpanElement | null>(null);
  const mapRef = useRef<HTMLSpanElement | null>(null);
  const inspectorRef = useRef<HTMLSpanElement | null>(null);

  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);

  // What the map opened on comes from the controls; the reader's own clicks are the
  // page's state, so a new fleet re-seeds it and a click never does.
  const [expanded, setExpanded] = useState<string | null>(() =>
    startExpandedOf(state) ? firstProjectId(state) : null,
  );
  const [selected, setSelected] = useState<string | null>(() =>
    startSelectedOf(state) ? firstAgentId(state) : null,
  );
  const [told, setTold] = useState("Nothing reported yet");

  const stackBelow = stackBelowOf(state);
  const grid = gridSettings(state);
  const skeleton = loadingOf(state) && loaderTypeOf(state) === "skeleton";

  const props = {
    projects: fleetOf(state) as AgentMapProject[],
    singleProjectId: state.singleProject === true ? firstProjectId(state) ?? undefined : undefined,
    scattered: scatteredOf(state),
    live: liveOf(state),
    robotVariant: robotVariantOf(state) as AiRobotVariant,
    agentIcon: agentIconOf(state) as AgentMapProps["agentIcon"],
    zoomable: zoomableOf(state),
    fullHeight: fullHeightOf(state),
    minHeight: typeof state.minHeight === "number" && state.minHeight > 0 ? state.minHeight : undefined,
    fullWidth: fullWidthOf(state),
    inspectorWidth: typeof state.inspectorWidth === "number" ? state.inspectorWidth : 280,
    inspectorResizable: state.inspectorResizable === true,
    inspectorPadding: (typeof state.inspectorPadding === "string" ? state.inspectorPadding : "auto") as AgentMapProps["inspectorPadding"],
    narrowBelow: narrowBelowOf(state),
    inspectorMinMainWidth: minMainWidthOf(state),
    inspectorStackBelow: stackBelow,
    ariaLabel: ariaLabelOf(state),
    inspectorTitle: inspectorTitleOf(state),
    panelVariant: panelVariantOf(state) as PanelVariant,
    panelTone: (panelToneOf(state) || undefined) as PanelTone | undefined,
    detailsVariant: detailsVariantOf(state) as PanelVariant,
    detailsTone: (detailsToneOf(state) || undefined) as PanelTone | undefined,
    listVariant: listVariantOf(state) as PanelVariant,
    listTone: (listToneOf(state) || undefined) as PanelTone | undefined,
    raisedSurface: raisedSurfaceOf(state),
    grid,
    gridTone: (gridToneOf(state) || undefined) as TrueColor | undefined,
    glowTone: (glowToneOf(state) || undefined) as TrueColor | "none" | undefined,
    loading: loadingOf(state),
    loaderType: loaderTypeOf(state) as AgentMapLoaderType,
    loaderProgress: progressOf(state),
    skeletonProjects: skeleton ? skeletonProjectsOf(state) : undefined,
    loadingMessage: loadingMessageOf(state),
    noActiveAgentsMessage: noActiveAgentsMessageOf(state),
  };

  // Consumer-owned pieces, only handed over when the reader asked for them.
  const extras: {
    emptyProjects?: ReactNode;
    renderAgentDetails?: (agent: AgentMapAgent, project: AgentMapProject) => ReactNode;
  } = {};
  if (customEmptyOf(state)) {
    const glyph = agentIconOf(state);
    extras.emptyProjects = (
      <EmptyState
        variant="plain"
        dashed={false}
        iconBackground={false}
        icon={glyph ? <CustomIcon icon={glyph} customSize={64} tone="blue" /> : <AiRobot size="md" variant={robotVariantOf(state)} paused />}
        title={emptyTitleOf(state)}
        subtitle={emptySubtitleOf(state)}
      />
    );
  }
  if (withDetailsOf(state)) {
    extras.renderAgentDetails = (agent: AgentMapAgent, project: AgentMapProject) => (
      <a className="text-xs text-blue-600 underline" href={`/chat/${project.id}/${agent.id}`}>
        Open the project chat for {agent.name}
      </a>
    );
  }

  // ── The reading, from the document the browser is holding ────────────────────────────
  useEffect(() => {
    const host = hostRef.current;
    const root = host?.querySelector<HTMLElement>(`.${CLASSES.root}`) ?? null;
    const header = host?.querySelector<HTMLElement>(`.${CLASSES.header}`) ?? null;
    const viewport = host?.querySelector<HTMLElement>(`.${CLASSES.viewport}`) ?? null;

    // The card: its heading, its tally, the chips it wears and how it is laid out.
    const cardParts: string[] = [];
    cardParts.push(
      header
        ? `the card is headed ${quote(text(header.querySelector("strong")))}`
        : "no header is in the document",
    );
    const counts = header?.querySelector<HTMLElement>(`.${CLASSES.counts}`) ?? null;
    cardParts.push(
      counts === null
        ? "its tally line is gone"
        : counts.querySelector('[class*="animate-pulse"]')
          ? "its tally line is a pulsing placeholder while the fleet loads"
          : `its tally line reads ${quote(text(counts))}`,
    );
    cardParts.push(
      header?.querySelector(`.${CLASSES.live}`)
        ? `it wears the ${quote(KIT.live)} chip`
        : "it wears no live chip",
    );
    const legend = host?.querySelector<HTMLElement>(`.${CLASSES.legend}`) ?? null;
    cardParts.push(
      legend === null
        ? "the status legend is not drawn"
        : `the legend names ${Array.from(legend.querySelectorAll("span"))
            .map((chip) => text(chip))
            .filter(Boolean)
            .join(", ")}`,
    );
    const classes = classListOf(root);
    cardParts.push(
      classes.includes(CLASSES.fullWidth)
        ? "the map fills the width it is given"
        : classes.includes(CLASSES.intrinsicWidth)
          ? "the map keeps its own width"
          : "the map says nothing about its width",
    );
    if (classes.includes(CLASSES.fullHeight)) cardParts.push("and stretches to the height it is given");
    const inspectorDrawn = !!host?.querySelector(`.${CLASSES.inspector}`);
    cardParts.push(
      root === null
        ? "there is no map in the document"
        : !inspectorDrawn
          ? "no inspector column is drawn at all"
          : classes.includes(CLASSES.stacked)
            ? "the inspector is stacked under the map"
            : "the inspector sits beside the map",
    );
    writeReport(cardRef, `${cardParts.join("; ")}.`);

    // The lattice: whatever the document actually holds behind the map.
    const latticeEl = Array.from(viewport?.querySelectorAll<HTMLElement>('[aria-hidden="true"]') ?? []).find(
      (el) => (el.getAttribute("style") ?? "").includes("background-size"),
    );
    const latticeParts: string[] = [];
    if (!latticeEl) {
      latticeParts.push("no lattice is in the document");
    } else {
      const style = latticeEl.getAttribute("style") ?? "";
      const image = /background-image:\s*([^;]+)/.exec(style)?.[1] ?? "";
      const size = /background-size:\s*([^;]+)/.exec(style)?.[1] ?? "";
      const opacity = /opacity:\s*([^;]+)/.exec(style)?.[1];
      const mask = /mask-image:\s*([^;]+)/.exec(style)?.[1] ?? "";
      latticeParts.push(
        image.includes("radial-gradient")
          ? `a dots lattice on a ${size || "?"} step`
          : image.includes("linear-gradient")
            ? `a lattice of crossing lines on a ${size || "?"} step`
            : "a lattice whose marks the document does not describe",
      );
      latticeParts.push(opacity === undefined ? "at full opacity" : `at ${opacity} opacity`);
      latticeParts.push(
        mask === ""
          ? "fading nowhere"
          : mask.includes("radial-gradient")
            ? `faded in from the centre${/black (\d+%)/.exec(mask) ? ` at ${/black (\d+%)/.exec(mask)?.[1]}` : ""}`
            : `faded in from the top${/black (\d+%)/.exec(mask) ? ` at ${/black (\d+%)/.exec(mask)?.[1]}` : ""}`,
      );
      if (latticeEl.getAttribute("class")?.includes("shimmer")) latticeParts.push("with the dots shimmering");
      latticeParts.push(
        `its marks are painted in the ${quote(hueOfVar(viewport, "--cj-agent-map-grid-color") ?? "kit's blue")} hue`,
      );
    }
    const glow = hueOfVar(viewport, "--cj-agent-map-glow-color");
    latticeParts.push(viewport?.classList.contains("cj-agent-map__viewport--no-glow") ? "the halo behind the card is off" : `the halo behind the card is ${glow ?? "the kit's blue"}`);
    writeReport(latticeRef, `${latticeParts.join("; ")}.`);

    // The map itself: hubs, orbs, the list, the pill and whatever stands in for it.
    const mapParts: string[] = [];
    const skeletonEl = host?.querySelector<HTMLElement>(`.${CLASSES.skeleton}`) ?? null;
    if (skeletonEl) {
      mapParts.push(
        `${skeletonEl.querySelectorAll(`.${CLASSES.skeletonProject}`).length} hub-shaped placeholders stand where the map will be, and the whole plate is hidden from a screen reader`,
      );
    }
    const notices = Array.from(viewport?.querySelectorAll<HTMLElement>('[role="status"]') ?? []);
    const inactive =
      notices.find((el) => classListOf(el).includes(CLASSES.inactive)) ?? null;
    const overlay = notices.find((el) => !classListOf(el).includes(CLASSES.inactive)) ?? null;
    // The overlay's own copy is the Loader's `label` div; the ring inside the same region
    // contributes its announced "Loading", which is the fallback when nothing was named.
    const overlayCopy = overlay
      ? text(Array.from(overlay.querySelectorAll("div")).pop() ?? overlay) || text(overlay)
      : "";
    const bar = viewport?.querySelector<HTMLElement>('[role="progressbar"]') ?? null;
    if (bar) {
      mapParts.push(
        `a progress bar at ${bar.getAttribute("aria-valuenow") ?? "?"}% is pinned over the map${
          overlayCopy ? `, named ${quote(overlayCopy)}` : ""
        }`,
      );
    } else if (overlay) {
      mapParts.push(
        `a spinner overlay is pinned over the map${
          overlayCopy ? `, named ${quote(overlayCopy)}` : ""
        }`,
      );
    } else if (viewport?.getAttribute("aria-busy") === "true") {
      mapParts.push("the viewport says aria-busy while the fleet is out");
    }
    const empty = host?.querySelector<HTMLElement>(`.${CLASSES.empty}`) ?? null;
    if (empty) {
      const lines = Array.from(empty.querySelectorAll("p")).map((p) => text(p));
      mapParts.push(
        lines.length >= 2
          ? `the empty view reads ${quote(lines[0])} over ${quote(lines[1])} in place of a map`
          : `the empty view reads ${quote(text(empty))} in place of a map`,
      );
    }
    if (inactive) {
      mapParts.push(
        `a ${quote(inactive.getAttribute("role") ?? "")} region reads ${quote(text(inactive))}`,
      );
    }

    const compact = host?.querySelector<HTMLElement>(`.${CLASSES.projectList}`) ?? null;
    const hubs = Array.from(host?.querySelectorAll<HTMLButtonElement>(`.${CLASSES.hub}`) ?? []);
    const orbs = Array.from(host?.querySelectorAll<HTMLButtonElement>(`.${CLASSES.agent}`) ?? []);
    const rosterRows = Array.from(
      host?.querySelectorAll<HTMLButtonElement>(`.${CLASSES.listAgent}`) ?? [],
    );
    if (compact) {
      const rows = compact.querySelectorAll(`.${CLASSES.listProject}`);
      const heading = compact.querySelector<HTMLElement>(`.${CLASSES.listHeading}`);
      mapParts.push(
        `the map has broken into the compact list — ${rows.length} project row${
          rows.length === 1 ? "" : "s"
        } under ${quote(text(heading?.querySelector("strong")))} (${text(
          heading?.querySelector("span"),
        )})`,
      );
    } else if (hubs.length > 0) {
      const open = hubs.filter((hub) => hub.getAttribute("aria-expanded") === "true");
      const hints = Array.from(
        new Set(
          Array.from(host?.querySelectorAll<HTMLElement>(`.${CLASSES.overflow}`) ?? [])
            .map((chip) => text(chip))
            .filter(Boolean),
        ),
      );
      mapParts.push(
        `${hubs.length} project hub${hubs.length === 1 ? "" : "s"}: ${open
          .map((hub) => `${quote(hub.getAttribute("aria-label") ?? "")} open`)
          .join(", ") || "none open"}${
          open.length === 0 && hints.length > 0
            ? `, every one advertising ${hints.map((hint) => quote(hint)).join(" or ")}`
            : ""
        }`,
      );
      const muted = Array.from(
        host?.querySelectorAll<HTMLElement>(`.${CLASSES.projectBackground}`) ?? [],
      );
      if (muted.length > 0) {
        mapParts.push(
          `${muted.length} hub${muted.length === 1 ? " sits" : "s sit"} behind the focused layer, hidden from a screen reader`,
        );
      }
      if (orbs.length > 0) {
        mapParts.push(
          `${orbs.length} orb${orbs.length === 1 ? "" : "s"} on the ring, the first announcing ${quote(
            orbs[0].getAttribute("aria-label") ?? "",
          )}`,
        );
      }
      if (rosterRows.length > 0) {
        const first = rosterRows[0];
        mapParts.push(
          `the roster is a column of ${rosterRows.length} agent button${
            rosterRows.length === 1 ? "" : "s"
          }, the first named ${quote(text(first.querySelector("strong")))} saying ${quote(
            text(first.querySelector("small")),
          )}`,
        );
      }
      const exit = host?.querySelector<HTMLButtonElement>(`.${CLASSES.exitFocus}`) ?? null;
      if (exit) mapParts.push(`${quote(text(exit))} takes the reader back to every project`);
    }

    const pill = host?.querySelector<HTMLElement>(`.${CLASSES.zoom}`) ?? null;
    mapParts.push(
      pill === null
        ? "no zoom pill is in the document"
        : `the zoom pill offers ${Array.from(pill.querySelectorAll("button"))
            .map((button) => quote(button.getAttribute("aria-label") ?? ""))
            .join(", ")} at ${quote(text(pill.querySelector('[aria-label="Zoom level"]')))}`,
    );
    writeReport(mapRef, `${mapParts.join("; ")}.`);

    // The inspector: shut, open, or not drawn at all.
    const inspector = host?.querySelector<HTMLElement>(`.${CLASSES.inspector}`) ?? null;
    if (inspector === null) {
      writeReport(
        inspectorRef,
        loadingOf(state)
          ? "there is no inspector while the fleet is still arriving"
          : "there is no inspector while the card has nothing to inspect",
      );
    } else if (inspector.getAttribute("aria-hidden") === "true") {
      writeReport(
        inspectorRef,
        "the inspector is shut — aria-hidden and inert, with nothing to read inside it",
      );
    } else {
      const details = inspector.querySelector<HTMLElement>(`.${CLASSES.details}`);
      // The robot avatar paints its own <style> inside the heading, so only the text
      // nodes of the heading are the agent's name.
      const name = Array.from(
        details?.querySelector<HTMLElement>(`.${CLASSES.detailsName}`)?.childNodes ?? [],
      )
        .filter((node) => node.nodeType === 3)
        .map((node) => node.textContent ?? "")
        .join("")
        .trim();
      const projectLine = Array.from(details?.querySelectorAll("p") ?? []).find(
        (p) => !p.closest(`.${CLASSES.activity}`),
      );
      const activityLine = details?.querySelector<HTMLElement>(
        `.${CLASSES.activity} p`,
      );
      const parts = [
        `the inspector is open under ${quote(text(inspector.querySelector(`.${CLASSES.eyebrow}`)))}`,
        `${quote(name)} of ${quote(text(projectLine))}`,
        `wearing ${quote(text(inspector.querySelector(`.${CLASSES.status}`)))}`,
        `reading ${quote(text(activityLine))} against a ${quote(
          text(details?.querySelector(`.${CLASSES.activity} small`)),
        )} label`,
      ];
      const link = inspector.querySelector<HTMLAnchorElement>("a[href]") ?? null;
      writeReport(
        inspectorRef,
        `${parts.join(", ")}${
          link ? `, with the consumer's own ${quote(text(link))} underneath` : ""
        }`,
      );
    }
  });

  // The map mounts, opens and closes panels without a single control changing, so an
  // observer over the document keeps every report current.
  useEffect(() => {
    const observer = new MutationObserver(() => remeasure());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributeFilter: ["class", "style", "aria-expanded", "aria-pressed", "aria-hidden", "inert"],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      className="flex w-full flex-col gap-3"
      data-stage={STAGE_CLASS}
      onClick={remeasure}
      onKeyUp={remeasure}
      onKeyDown={remeasure}
    >
      <div className="w-full" {...{ [ROOT_ATTR]: "" }}>
        <AgentMap
          {...props}
          {...extras}
          expandedProjectId={expanded}
          onExpandedProjectChange={(id) => {
            setExpanded(id);
            setTold(
              id === null
                ? "onExpandedProjectChange → nothing is open"
                : `onExpandedProjectChange → ${id}`,
            );
            remeasure();
          }}
          selectedAgentId={selected}
          onAgentSelect={(agent, project) => {
            setSelected(agent.id);
            setTold(`onAgentSelect → ${agent.name} in ${project.name}`);
            remeasure();
          }}
          onSelectionClear={() => {
            setSelected(null);
            setTold("onSelectionClear → the inspector is shut");
            remeasure();
          }}
        />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {caption(state)}
      </p>

      <dl className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
        {(
          [
            ["the card", CARD_REPORT, cardRef],
            ["the lattice", LATTICE_REPORT, latticeRef],
            ["the map", MAP_REPORT, mapRef],
            ["the inspector", INSPECTOR_REPORT, inspectorRef],
          ] as const
        ).map(([label, which, ref]) => (
          <div key={which}>
            <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
              {label}:{" "}
            </dt>
            <dd className="inline">
              <span data-report={which} ref={ref} />
            </dd>
          </div>
        ))}
        <div>
          <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
            what the page was told:{" "}
          </dt>
          <dd className="inline">
            <span data-report={EVENTS_REPORT}>{told}</span>
          </dd>
        </div>
      </dl>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Every hub, orb and list row is a real <C>button</C>: <C>Tab</C> walks them and{" "}
        <C>Enter</C> activates the one under focus. The map adds no keys of its own, and a
        press elsewhere in the card shuts the inspector.
      </p>
    </div>
  );
};

/* A new fleet or a new seed is a new board: the reader's clicks own the state in between. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Board
    key={`${props.state.fleet}:${props.state.startExpanded}:${props.state.startSelected}`}
    {...props}
  />
);

export function AgentMapPlayground() {
  const playground = usePlayground(agentMapConfig);
  return (
    <Playground
      playground={playground}
      code={agentMapCode}
      preview={Stage}
      filename="FleetBoard.tsx"
      hint={
        <p>
          One <C>Panel</C> holds the header, the lattice and the legend; the inspector is a
          second column that docks beside the map while the map keeps its floor and stacks under
          it when it does not. Hubs, orbs and list rows are all real <C>button</C> elements, so a
          hub opens with a click and an orb chooses an agent — the map never invents its own keys.
        </p>
      }
    />
  );
}

export default AgentMapPlayground;
