import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import type { PlaygroundState } from "../../shared/playground/schema";
import { AgentMapPlayground } from "./AgentMapPlayground";
import { agentMapConfig } from "./agentMapPlayground";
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
  caption,
  headerCounts,
} from "./agentMapFixture";

/**
 * The stage is this page's claim about what the card does to the document, so every test below
 * asks the DOM instead of the props: what the header's tally line really reads, which hub wears
 * `aria-expanded="true"`, whether the shut inspector is genuinely `aria-hidden` *and* `inert`,
 * how many orbs a ring carries and what each one announces, whether the lattice in the document
 * is dots or lines at the step the control names, and which of the two loading treatments is
 * pinned where the map should be.
 *
 * Four of those could not be read off a prop list and are why this file exists. The dock is
 * *measured*, so a headless renderer has to be told what the card measures or the inspector can
 * never be seen to move. `loading` swaps one treatment for another rather than adding to the
 * map. The compact list replaces the canvas entirely, from width alone. And the inspector keeps
 * its own column in the document while shut, holding nothing a screen reader can reach.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

/**
 * The card decides its dock and its compact break from a `ResizeObserver`, so those land one
 * task after the click that caused them. Reports read before that flush are stale.
 */
const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

const open = (): View => {
  const view = render(<AgentMapPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[data-stage="${STAGE_CLASS}"]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const card = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`.${CLASSES.root}`);
  if (!node) throw new Error("the stage drew no map");
  return node;
};

const report = (view: View, which: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${which}"]`);
  if (!node) throw new Error(`no ${which} report`);
  return node.textContent ?? "";
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const textOf = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").replace(/\s+/g, " ").trim();

const classes = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

// ── The controls, driven by the label the config gives them. ─────────────────────────

const labelOf = (id: string): string => {
  const field = agentMapConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const control = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const seen: HTMLElement[] = [];
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const holder = node.parentElement;
    if (holder) seen.push(holder);
  }
  const node = seen.find((each) => each.querySelector(CONTROL_ROW)) ?? seen[0];
  if (!node) throw new Error(`no control labelled "${label}"`);
  return node;
};

/** Driven by the option's *value*, so a relabelled option cannot silently move another. */
const choose = (view: View, id: string, wanted: string): void => {
  const field = agentMapConfig.fields.find((each) => each.id === id);
  if (!field || field.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  const index = field.options.findIndex((option) => option.value === wanted);
  if (index === -1) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = control(view, id);
  const select = node.querySelector("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const btn = Array.from(node.querySelectorAll("button"))[index];
  if (!btn) throw new Error(`"${wanted}" has no button under "${id}"`);
  fireEvent.click(btn);
};

const flip = (view: View, id: string): void => {
  const node = control(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = control(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

/** A hue swatch, found by the name the kit gives that tone. */
const swatch = (view: View, id: string, tone: string): void => {
  const node = Array.from(control(view, id).querySelectorAll("button")).find(
    (each) =>
      each.getAttribute("aria-label")?.toLowerCase() === tone.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === tone.toLowerCase(),
  );
  if (!node) throw new Error(`no ${tone} swatch for "${id}"`);
  fireEvent.click(node);
};

// ── The card's own parts. ────────────────────────────────────────────────────────────

const hubs = (view: View): HTMLButtonElement[] =>
  Array.from(card(view).querySelectorAll<HTMLButtonElement>(`.${CLASSES.hub}`));

const hubNamed = (view: View, words: string): HTMLButtonElement => {
  const node = hubs(view).find((hub) => (hub.getAttribute("aria-label") ?? "").includes(words));
  if (!node) throw new Error(`no hub announcing ${words}`);
  return node;
};

const orbs = (view: View): HTMLButtonElement[] =>
  Array.from(card(view).querySelectorAll<HTMLButtonElement>(`.${CLASSES.agent}`));

const zoomButton = (view: View, name: string): HTMLButtonElement => {
  const node = Array.from(
    card(view).querySelectorAll<HTMLButtonElement>(`.${CLASSES.zoom} button`),
  ).find((button) => button.getAttribute("aria-label") === name);
  if (!node) throw new Error(`no ${name} button in the zoom pill`);
  return node;
};

const inspect = (view: View): HTMLElement | null =>
  card(view).querySelector<HTMLElement>(`.${CLASSES.inspector}`);

// ── The board everyone starts from: two projects, Atlas open, nobody chosen. ─────────

describe("the Agent Map stage", () => {
  it("draws the card the controls describe", async () => {
    const view = open();
    await settle();
    expect(stage(view).querySelector(`[${ROOT_ATTR}]`)).not.toBeNull();
    expect(classes(card(view))).toContain(CLASSES.root);
    // A real board, not a picture of one: two hubs, both real buttons.
    expect(hubs(view)).toHaveLength(2);
    for (const hub of hubs(view)) expect(hub.tagName).toBe("BUTTON");
  });

  it("reads the header off the document, not off the props", async () => {
    const view = open();
    await settle();
    expect(report(view, CARD_REPORT)).toContain("the card is headed");
    // The tally is the component's own sentence about the fleet the fixture hands it.
    expect(report(view, CARD_REPORT)).toContain(
      `its tally line reads “${headerCounts({ fleet: "three" })}”`,
    );
    expect(report(view, CARD_REPORT)).toContain("it wears no live chip");
    expect(report(view, CARD_REPORT)).toContain(
      "the legend names Working, Needs attention, Blocked, Idle, Completed",
    );
    expect(report(view, CARD_REPORT)).toContain("the inspector sits beside the map");
  });

  it("puts the live chip on the header when the reader asks for one", async () => {
    const view = open();
    await settle();
    expect(report(view, CARD_REPORT)).toContain("it wears no live chip");
    flip(view, "live");
    await settle();
    expect(report(view, CARD_REPORT)).toContain(`it wears the “${KIT.live}” chip`);
    expect(card(view).querySelector(`.${CLASSES.live}`)).not.toBeNull();
  });

  it("announces the open hub, its orbs and the pill that scales them", async () => {
    const view = open();
    await settle();
    const map = report(view, MAP_REPORT);
    expect(map).toContain('2 project hubs: “Atlas, 8 agents, 1 blocked” open');
    expect(map).toContain('8 orbs on the ring, the first announcing “Builder, Atlas, Working: Implementing checkout”');
    expect(map).toContain(
      'the zoom pill offers “Fit map to view”, “Zoom out”, “Zoom in” at “100%”',
    );
  });

  it("scales the canvas inside a frame that keeps its size", async () => {
    const view = open();
    await settle();
    fireEvent.click(zoomButton(view, "Zoom in"));
    await settle();
    expect(report(view, MAP_REPORT)).toContain('at “125%”');
    // The pill is a control over the map, not a row of the map.
    expect(card(view).querySelector(`.${CLASSES.zoom}`)).not.toBeNull();
  });

  it("takes the zoom pill away when the reader says the map may not zoom", async () => {
    const view = open();
    await settle();
    flip(view, "zoomable");
    await settle();
    expect(report(view, MAP_REPORT)).toContain("no zoom pill is in the document");
    expect(card(view).querySelector(`.${CLASSES.zoom}`)).toBeNull();
  });

  it("opens a hub on a click and tells the page which one it opened", async () => {
    const view = open();
    await settle();
    fireEvent.click(hubNamed(view, "Orbit"));
    await settle();
    expect(report(view, EVENTS_REPORT)).toContain("onExpandedProjectChange → orbit");
    const opened = hubs(view).filter((hub) => hub.getAttribute("aria-expanded") === "true");
    expect(opened).toHaveLength(1);
    expect(opened[0].getAttribute("aria-label") ?? "").toContain("Orbit");
    expect(report(view, MAP_REPORT)).toContain("3 orbs on the ring");
  });

  it("asks the page to clear the inspector when a press lands elsewhere in the card", async () => {
    const view = open();
    flip(view, "startSelected");
    await settle();
    expect(report(view, INSPECTOR_REPORT)).toContain("the inspector is open");
    const board = stage(view).querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
    if (!board) throw new Error("no board wrapper");
    fireEvent.pointerDown(board);
    fireEvent.pointerUp(board);
    await settle();
    expect(report(view, EVENTS_REPORT)).toContain("onSelectionClear");
    expect(report(view, INSPECTOR_REPORT)).toContain(
      "the inspector is shut — aria-hidden and inert, with nothing to read inside it",
    );
  });

  it("keeps a shut inspector out of a screen reader's way without removing its column", async () => {
    const view = open();
    await settle();
    const inspector = inspect(view);
    if (!inspector) throw new Error("the inspector column was never drawn");
    expect(inspector.getAttribute("aria-hidden")).toBe("true");
    expect(inspector.hasAttribute("inert")).toBe(true);
    expect(textOf(inspector)).toBe("");
    expect(report(view, INSPECTOR_REPORT)).toContain(
      "the inspector is shut — aria-hidden and inert, with nothing to read inside it",
    );
  });

  it("opens the inspector around the agent a click chose, with the page's own rows", async () => {
    const view = open();
    flip(view, "withDetails");
    await settle();
    const orb = orbs(view)[1];
    if (!orb) throw new Error("the open hub drew no orbs");
    fireEvent.click(orb);
    await settle();
    expect(report(view, EVENTS_REPORT)).toContain("onAgentSelect → Reviewer in Atlas");
    const inspector = report(view, INSPECTOR_REPORT);
    expect(inspector).toContain(`the inspector is open under “${KIT.inspector}”`);
    expect(inspector).toContain("“Reviewer” of “Atlas”");
    expect(inspector).toContain("wearing “Needs attention”");
    expect(inspector).toContain(`reading “Waiting for approval” against a “${KIT.currentActivity}” label`);
    expect(inspector).toContain("with the consumer's own “Open the project chat for Reviewer” underneath");
  });

  it("calls the inspector's heading whatever the page calls it", async () => {
    const view = open();
    flip(view, "startSelected");
    await settle();
    write(view, "inspectorTitle", "The detail pane");
    await settle();
    expect(report(view, INSPECTOR_REPORT)).toContain("the inspector is open under “The detail pane”");
  });

  it("heads the card with the page's own words, which is what ariaLabel is", async () => {
    const view = open();
    await settle();
    // The prop is the visible heading, not an aria-label — so it is read where it is printed.
    expect(textOf(card(view).querySelector(`.${CLASSES.header} strong`))).toBe(KIT.ariaLabel);
    expect(report(view, CARD_REPORT)).toContain(`the card is headed “${KIT.ariaLabel}”`);
    write(view, "ariaLabel", "Release fleet");
    await settle();
    expect(textOf(card(view).querySelector(`.${CLASSES.header} strong`))).toBe("Release fleet");
    expect(report(view, CARD_REPORT)).toContain('the card is headed “Release fleet”');
    // And the map is still named for a reader by the scroll area, whatever the heading says.
    expect(card(view).querySelector('[aria-label="Project map"]')).not.toBeNull();
  });

  it("paints the lattice the controls set, in the document rather than in a story", async () => {
    const view = open();
    await settle();
    const lattice = report(view, LATTICE_REPORT);
    expect(lattice).toContain("a dots lattice on a 32px 32px step");
    expect(lattice).toContain("at 0.35 opacity");
    expect(lattice).toContain("faded in from the centre at 15%");
    expect(lattice).toContain("its marks are painted in the “blue” hue");
    expect(lattice).toContain("the halo behind the card is blue");
  });

  it("changes the lattice the way each control says it will", async () => {
    const view = open();
    await settle();
    choose(view, "gridPattern", "grid");
    await settle();
    expect(report(view, LATTICE_REPORT)).toContain("a lattice of crossing lines on a 32px 32px step");
    // The dot controls belong to dots alone.
    expect(report(view, LATTICE_REPORT)).not.toContain("shimmering");

    choose(view, "gridPattern", "dots");
    flip(view, "gridShimmer");
    await settle();
    expect(report(view, LATTICE_REPORT)).toContain("with the dots shimmering");

    choose(view, "gridFade", "none");
    await settle();
    expect(report(view, LATTICE_REPORT)).toContain("fading nowhere");

    swatch(view, "gridTone", "rose");
    await settle();
    expect(report(view, LATTICE_REPORT)).toContain("its marks are painted in the “rose” hue");
  });

  it("turns the background glow off and restores it", async () => {
    const view = open();
    const buttons = Array.from(control(view, "glowTone").querySelectorAll("button"));
    const none = buttons.find(button => button.textContent === "None — no glow")!;
    const defaults = buttons.find(button => button.textContent === "Default — kit blue")!;
    fireEvent.click(none);
    await settle();
    expect(none).toHaveAttribute("aria-pressed", "true");
    expect(defaults).toHaveAttribute("aria-pressed", "false");
    expect(report(view, LATTICE_REPORT)).toContain("the halo behind the card is off");
    expect(card(view).querySelector<HTMLElement>(".cj-agent-map__viewport")?.style.background).toBe("none");
    fireEvent.click(defaults);
    await settle();
    expect(report(view, LATTICE_REPORT)).toContain("the halo behind the card is blue");
  });

  it("removes the whole lattice with one switch", async () => {
    const view = open();
    await settle();
    flip(view, "showGrid");
    await settle();
    expect(report(view, LATTICE_REPORT)).toContain("no lattice is in the document");
    // And it takes the hue claims with it — nothing is painted, so nothing is painted blue.
    expect(report(view, LATTICE_REPORT)).not.toContain("its marks are painted");
  });

  it("lays the inspector under the map when the map cannot keep its floor", async () => {
    const view = open();
    await settle();
    expect(classes(card(view))).not.toContain(CLASSES.stacked);
    choose(view, "dock", "always-stack");
    await settle();
    expect(classes(card(view))).toContain(CLASSES.stacked);
    expect(report(view, CARD_REPORT)).toContain("the inspector is stacked under the map");
    choose(view, "dock", "always-dock");
    await settle();
    expect(classes(card(view))).not.toContain(CLASSES.stacked);
    expect(report(view, CARD_REPORT)).toContain("the inspector sits beside the map");
  });

  it("breaks into the compact list on width alone, and back", async () => {
    const view = open();
    await settle();
    write(view, "narrowBelow", "800");
    await settle();
    expect(report(view, MAP_REPORT)).toContain(
      "the map has broken into the compact list — 2 project rows under “Projects” (2 total)",
    );
    expect(card(view).querySelector(`.${CLASSES.projectList}`)).not.toBeNull();
    expect(hubs(view)).toHaveLength(0);
    // No pill over a list that cannot be zoomed.
    expect(report(view, MAP_REPORT)).toContain("no zoom pill is in the document");

    // An emptied number box holds the last real value rather than becoming 0 mid-edit.
    write(view, "narrowBelow", "");
    await settle();
    expect(report(view, MAP_REPORT)).toContain("the map has broken into the compact list");

    write(view, "narrowBelow", "400");
    await settle();
    expect(report(view, MAP_REPORT)).toContain("project hubs");
    expect(hubs(view)).toHaveLength(2);
  });

  it("moves the compact threshold by the number the reader typed", async () => {
    const view = open();
    await settle();
    // The measured board is 720 wide, so a floor above it is the compact list.
    write(view, "narrowBelow", "721");
    await settle();
    expect(report(view, MAP_REPORT)).toContain("the map has broken into the compact list");
  });

  it("shows the focused layer when a project has more agents than a ring can hold", async () => {
    const view = open();
    await settle();
    choose(view, "fleet", "busy");
    await settle();
    expect(hubs(view)).toHaveLength(4);
    fireEvent.click(hubNamed(view, "Meridian"));
    await settle();
    const map = report(view, MAP_REPORT);
    expect(map).toContain("3 hubs sit behind the focused layer, hidden from a screen reader");
    expect(map).toContain(`“${KIT.exitFocus}” takes the reader back to every project`);
    expect(card(view).querySelector(`.${CLASSES.projectBackground}[aria-hidden="true"]`)).not.toBeNull();
  });

  it("hands a roster to the list when the agents will not fit at all", async () => {
    const view = open();
    await settle();
    choose(view, "fleet", "busy");
    await settle();
    fireEvent.click(hubNamed(view, "Beacon"));
    await settle();
    expect(report(view, MAP_REPORT)).toContain(
      "the roster is a column of 24 agent buttons, the first named “Planner 1” saying “Work complete”",
    );
    const rows = card(view).querySelectorAll<HTMLButtonElement>(`.${CLASSES.listAgent}`);
    expect(rows).toHaveLength(24);
    // Rows are buttons a Tab can reach, not clickable rows.
    for (const row of Array.from(rows).slice(0, 3)) expect(row.tagName).toBe("BUTTON");
  });

  it("pins a spinner over the map while the fleet is out", async () => {
    const view = open();
    await settle();
    flip(view, "loading");
    await settle();
    expect(report(view, MAP_REPORT)).toContain("a spinner overlay is pinned over the map");
    expect(card(view).querySelector('[role="status"]')).not.toBeNull();
    // The inspector is not worth reading while there is nothing to inspect.
    expect(report(view, CARD_REPORT)).toContain("no inspector column is drawn at all");
    expect(inspect(view)).toBeNull();
  });

  it("names the overlay for assistive technology with the page's own words", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    write(view, "loadingMessage", "Fetching the fleet");
    await settle();
    expect(report(view, MAP_REPORT)).toContain("named “Fetching the fleet”");
  });

  it("trades the spinner for a bar the moment the loader style says progress", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "progress");
    await settle();
    expect(report(view, MAP_REPORT)).toContain("a progress bar at 50% is pinned over the map");
    expect(card(view).querySelector('[role="progressbar"]')).not.toBeNull();
  });

  it("draws placeholders instead of a map, and hides them from a screen reader", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "skeleton");
    await settle();
    expect(report(view, MAP_REPORT)).toContain(
      "3 hub-shaped placeholders stand where the map will be, and the whole plate is hidden from a screen reader",
    );
    const plate = card(view).querySelector<HTMLElement>(`.${CLASSES.skeleton}`);
    if (!plate) throw new Error("no skeleton plate");
    expect(plate.getAttribute("aria-hidden")).toBe("true");
    expect(plate.querySelectorAll(`.${CLASSES.skeletonProject}`)).toHaveLength(3);
    // A skeleton is the overlay's alternative, not an addition to it.
    expect(report(view, MAP_REPORT)).not.toContain("pinned over the map");
  });

  it("answers an empty fleet with its own empty view", async () => {
    const view = open();
    choose(view, "fleet", "empty");
    await settle();
    expect(report(view, MAP_REPORT)).toContain(
      `the empty view reads “${KIT.noProjectsTitle}” over “${KIT.noProjectsSubtitle}” in place of a map`,
    );
    expect(report(view, INSPECTOR_REPORT)).toContain(
      "there is no inspector while the card has nothing to inspect",
    );
    // With nothing to count, the legend and tally say nothing rather than zero everything.
    expect(report(view, CARD_REPORT)).toContain("the status legend is not drawn");
  });

  it("hands the empty card a whole EmptyState of the page's own", async () => {
    const view = open();
    choose(view, "fleet", "empty");
    flip(view, "customEmpty");
    await settle();
    write(view, "emptyTitle", "Nothing booked yet");
    write(view, "emptySubtitle", "Send a fleet over and it will show up here.");
    await settle();
    expect(textOf(card(view).querySelector(`.${CLASSES.empty}`))).toContain("Nothing booked yet");
    expect(textOf(card(view).querySelector(`.${CLASSES.empty}`))).toContain(
      "Send a fleet over and it will show up here.",
    );
  });

  it("says out loud that a fleet has nobody working", async () => {
    const view = open();
    choose(view, "fleet", "inactive");
    await settle();
    expect(report(view, MAP_REPORT)).toContain(
      `a “status” region reads “${KIT.nobodyWorking}”`,
    );
    write(view, "noActiveAgentsMessage", "Every agent is parked.");
    await settle();
    expect(report(view, MAP_REPORT)).toContain('a “status” region reads “Every agent is parked.”');
    expect(report(view, CARD_REPORT)).toContain(
      `its tally line reads “${headerCounts({ fleet: "inactive" })}”`,
    );
    expect(headerCounts({ fleet: "inactive" })).toMatch(/^0 active/);
  });

  it("reports a project with nobody assigned to it in its own words", async () => {
    const view = open();
    choose(view, "fleet", "unassigned");
    await settle();
    expect(report(view, MAP_REPORT)).toContain(
      `a “status” region reads “${KIT.nobodyAssigned}”`,
    );
  });

  it("writes the tally as a placeholder while the fleet is still arriving", async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    expect(report(view, CARD_REPORT)).toContain(
      "its tally line is a pulsing placeholder while the fleet loads",
    );
  });

  it("asks for no keys the component does not answer", async () => {
    const view = open();
    await settle();
    // Everything the reader can operate is a real button, which is what makes Tab enough.
    const operable = Array.from(card(view).querySelectorAll<HTMLElement>("button, a[href]"));
    expect(operable.length).toBeGreaterThan(10);
    // The card itself is a landmark, not an application a page has to drive.
    const root = card(view);
    expect(root.hasAttribute("tabindex")).toBe(false);
    expect(root.getAttribute("role") ?? "").not.toBe("application");
    expect(card(view).querySelector("[role=\"application\"]")).toBeNull();
  });

  it("keeps source citations out of everything the reader reads", async () => {
    const view = open();
    await settle();
    for (const which of [CARD_REPORT, LATTICE_REPORT, MAP_REPORT, INSPECTOR_REPORT, EVENTS_REPORT]) {
      const line = report(view, which);
      expect(line, `${which} is empty`).not.toBe("");
      expect(hasCitation(line), `${which}: ${line}`).toBe(false);
    }
    const shown = captionOf(view);
    expect(shown.length).toBeGreaterThan(40);
    expect(hasCitation(shown), shown).toBe(false);
    // The stage prints the one caption the fixture and the snippet tests read.
    const seeds: PlaygroundState = {};
    for (const field of agentMapConfig.fields) {
      if (field.default !== undefined) seeds[field.id] = field.default;
    }
    expect(shown).toBe(caption(seeds));
  });
});
