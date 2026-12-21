import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import type { PlaygroundState } from "../../shared/playground/schema";
import { KnowledgeExplorerPlayground } from "./KnowledgeExplorerPlayground";
import { knowledgeExplorerConfig } from "./knowledgeExplorerPlayground";
import {
  CAPTION_ATTR,
  CLASSES,
  COPY,
  EVENTS_REPORT,
  INSPECTOR_REPORT,
  LIBRARY_REPORT,
  MAP_REPORT,
  ROOT_ATTR,
  STAGE_CLASS,
  fleet,
  memoryOf,
} from "./knowledgeExplorerFixture";

/**
 * The stage is this page's claim about what the workspace does to the document, so every test
 * below asks the DOM instead of the prop list: what the results readout really reads, whether the
 * shut inspector is genuinely `inert`, which lattice is actually painted, whether the dock really
 * moves when the width the browser reports drops below the floor.
 *
 * Four of those could not be read off a prop list and are why this file exists. The dock is
 * *measured*, so a headless renderer has to be told what the grid measures or the inspector can
 * never be seen to move. `loading` removes the inspector column outright rather than emptying it.
 * The library's readout counts what is *shown*, not what was handed in — a limit or a filter
 * rewrites it. And the map's relationship list is not a list of the edges the page passed: only
 * the ones touching the chosen memory appear.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

/**
 * The workspace answers a measurement one task after the change that caused it — the dock, the
 * published column height, the canvas being sized. Assertions made before that flush are stale.
 */
const settle = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

const open = (): View => {
  const view = render(<KnowledgeExplorerPlayground />);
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

const root = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`.${CLASSES.root}`);
  if (!node) throw new Error("the stage drew no workspace");
  return node;
};

const report = (view: View, which: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${which}"]`);
  if (!node) throw new Error(`no ${which} report`);
  return node.textContent ?? "";
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

/** The playground's hint: the paragraph sitting under the control column. */
const hintOf = (view: View): string => {
  const column = Array.from(view.container.querySelectorAll("div.space-y-3")).find(
    (node) => node.querySelector('[role="radio"], [role="switch"]') !== null,
  );
  if (!column) throw new Error("no control column to carry the hint");
  const hint = (column.lastChild?.textContent ?? "").replace(/\s+/g, " ").trim();
  if (!hint) throw new Error("the control column has no hint");
  return hint;
};

const textOf = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").replace(/\s+/g, " ").trim();

const classes = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

const library = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`.${CLASSES.library}`);
  if (!node) throw new Error("no library in this view");
  return node;
};

const map = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`.${CLASSES.map}`);
  if (!node) throw new Error("no map in this view");
  return node;
};

const inspector = (view: View): HTMLElement | null =>
  root(view).querySelector<HTMLElement>(`.${CLASSES.inspector}`);

const grid = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`.${CLASSES.grid}`);
  if (!node) throw new Error("no grid in this workspace");
  return node;
};

const cards = (view: View): HTMLElement[] =>
  Array.from(library(view).querySelectorAll<HTMLElement>(`.${CLASSES.card}`));

const cardTitled = (view: View, title: string): HTMLElement => {
  const node = cards(view).find((each) => textOf(each.querySelector(`.${CLASSES.memoryTitle}`)) === title);
  if (!node) throw new Error(`no card titled ${title}`);
  return node;
};

const canvasOf = (view: View): HTMLCanvasElement => {
  const node = map(view).querySelector<HTMLCanvasElement>("canvas");
  if (!node) throw new Error("no canvas in this view");
  return node;
};

/** The camera pill's readout, which is the only visible proof the camera moved. */
const percent = (view: View): string =>
  textOf(map(view).querySelector(`[aria-label="${COPY.zoom}"]`));

const toolButton = (view: View, name: string): HTMLButtonElement => {
  const node = Array.from(root(view).querySelectorAll<HTMLButtonElement>("button")).find(
    (button) => button.getAttribute("aria-label") === name,
  );
  if (!node) throw new Error(`no button announced ${name}`);
  return node;
};

/**
 * Open the map through the control, not a click in the preview: the map's own
 * controls are hidden while the page is on the library, so a test that needs
 * them has to move the page itself.
 */
const toMap = async (view: View): Promise<void> => {
  choose(view, "view", "map");
  await settle();
};

/** Open the map the way a reader does, from the library's own button. */
const clickToShowMap = async (view: View): Promise<void> => {
  fireEvent.click(toolButton(view, COPY.showMap));
  await settle();
};

const openLibrary = async (view: View): Promise<void> => {
  fireEvent.click(toolButton(view, COPY.showLibrary));
  await settle();
};

// ── The controls, driven by the label the config gives them. ─────────────────────────

const labelOf = (id: string): string => {
  const field = knowledgeExplorerConfig.fields.find((each) => each.id === id);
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
  const field = knowledgeExplorerConfig.fields.find((each) => each.id === id);
  if (!field || field.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  const index = field.options.findIndex((option) => option.value === wanted);
  if (index === -1) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = control(view, id);
  const select = node.querySelector("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button"))[index];
  if (!button) throw new Error(`"${wanted}" has no button under "${id}"`);
  fireEvent.click(button);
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

/** The seeded state, for the one page shape the snippet tests cannot see. */
const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of knowledgeExplorerConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const REFRESH = memoryOf(seeds(), "refresh")?.title ?? "";
const RETRY = memoryOf(seeds(), "retry")?.title ?? "";
const LOGOUT = memoryOf(seeds(), "logout")?.title ?? "";

// ── The library, as the document holds it. ───────────────────────────────────────────

describe("the library the workspace draws", () => {
  it("draws one workspace holding the library and an open inspector", async () => {
    const view = open();
    await settle();
    expect(classes(root(view))).toContain(CLASSES.root);
    expect(root(view).querySelector(`.${CLASSES.library}`) === null).toBe(false);
    expect(root(view).querySelector(`.${CLASSES.map}`) === null).toBe(true);
    expect(cards(view)).toHaveLength(8);
    expect(inspector(view) === null).toBe(false);
    expect(classes(library(view))).toContain(CLASSES.library);
  });

  it("counts what is shown, not what the page was handed", async () => {
    const view = open();
    await settle();
    const readout = library(view).querySelector(`.${CLASSES.viewCount}`);
    expect(textOf(readout)).toBe("8 / 8");
    expect(readout?.getAttribute("aria-live")).toBe("polite");
    expect(report(view, LIBRARY_REPORT)).toContain("the readout above the results says “8 / 8”");
  });

  it("groups the results under their topics with a count each", async () => {
    const view = open();
    await settle();
    const headings = Array.from(library(view).querySelectorAll(`.${CLASSES.groupTitle}`));
    expect(headings.map((heading) => textOf(heading))).toEqual([
      "Authentication3",
      "Transport3",
      "Testing2",
    ]);
    expect(report(view, LIBRARY_REPORT)).toContain("3 groups");
  });

  it("marks exactly the chosen memory pressed", async () => {
    const view = open();
    await settle();
    const pressed = library(view).querySelectorAll(`.${CLASSES.select}[aria-pressed="true"]`);
    expect(pressed).toHaveLength(1);
    expect(textOf(pressed[0]?.querySelector(`.${CLASSES.memoryTitle}`))).toBe(REFRESH);
  });

  it("moves the whole workspace when a card is clicked", async () => {
    const view = open();
    await settle();
    fireEvent.click(cardTitled(view, RETRY).querySelector(`.${CLASSES.select}`)!);
    await settle();
    expect(textOf(inspector(view)?.querySelector("h3"))).toBe(RETRY);
    expect(report(view, EVENTS_REPORT)).toContain(`Reading retry`);
    expect(
      textOf(library(view).querySelector(`.${CLASSES.select}[aria-pressed="true"] .${CLASSES.memoryTitle}`)),
    ).toBe(RETRY);
  });

  it("switches the results to a list from the toolbar", async () => {
    const view = open();
    await settle();
    fireEvent.click(toolButton(view, COPY.cards));
    fireEvent.click(toolButton(view, COPY.list));
    await settle();
    expect(library(view).querySelector(`.${CLASSES.memoryGrid}`)?.getAttribute("data-view")).toBe(
      "list",
    );
    expect(report(view, LIBRARY_REPORT)).toContain("over a list");
  });

  it("shows at most the chosen number and says so", async () => {
    const view = open();
    await settle();
    write(view, "limit", "4");
    await settle();
    expect(textOf(library(view).querySelector(`.${CLASSES.viewCount}`))).toBe("4 / 8");
    expect(cards(view)).toHaveLength(4);
    expect(textOf(library(view).querySelector(`.${CLASSES.limitNote}`))).toBe(
      "Showing at most 4 memories",
    );
    write(view, "limit", "0");
    await settle();
    expect(library(view).querySelector(`.${CLASSES.limitNote}`) === null).toBe(true);
    expect(cards(view)).toHaveLength(8);
  });

  it("caps the results in a scroller only when the page asks for one", async () => {
    const view = open();
    await settle();
    expect(library(view).querySelector('[style*="max-height"]') === null).toBe(true);
    write(view, "maxHeight", "320");
    await settle();
    const capped = library(view).querySelector<HTMLElement>('[style*="max-height"]');
    expect(capped?.style.maxHeight).toBe("320px");
  });

  it("seeds the search term into the field and narrows the results", async () => {
    const view = open();
    await settle();
    write(view, "query", "retry");
    await settle();
    expect(textOf(library(view).querySelector(`.${CLASSES.viewCount}`))).toBe("2 / 8");
    expect(library(view).querySelector<HTMLInputElement>(`input`)?.value).toBe("retry");
  });

  it("seeds a type filter and wears it as a chip", async () => {
    const view = open();
    await settle();
    choose(view, "filterKind", "pitfall");
    await settle();
    expect(textOf(library(view).querySelector(`.${CLASSES.viewCount}`))).toBe("1 / 8");
    expect(report(view, LIBRARY_REPORT)).toContain("carries the chips “Type: Pitfall”");
  });

  it("answers an empty fleet in its own words", async () => {
    const view = open();
    await settle();
    choose(view, "dataset", "empty");
    await settle();
    expect(textOf(library(view).querySelector(`.${CLASSES.viewCount}`))).toBe("0 / 0");
    expect(textOf(library(view).querySelector(`.${CLASSES.empty}`))).toBe(COPY.empty);
    expect(library(view).querySelector(`.${CLASSES.memoryGrid}`) === null).toBe(true);
    expect(inspector(view)?.hasAttribute("inert")).toBe(true);
  });

  it("takes the filter bar out, and the search field with it", async () => {
    const view = open();
    await settle();
    flip(view, "showFilterBar");
    await settle();
    expect(library(view).querySelector(`.${CLASSES.filterBar}`) === null).toBe(true);
    expect(library(view).querySelector("input") === null).toBe(true);
    expect(report(view, LIBRARY_REPORT)).toContain("the filter bar is off");
  });

  it("runs the results together when topics stop grouping them", async () => {
    const view = open();
    await settle();
    flip(view, "groupByTopic");
    await settle();
    expect(library(view).querySelector(`.${CLASSES.groupTitle}`) === null).toBe(true);
    expect(cards(view)).toHaveLength(8);
  });

  it("draws skeletons instead of results while loading", async () => {
    const view = open();
    await settle();
    flip(view, "loading");
    await settle();
    expect(library(view).querySelector(`.${CLASSES.skeleton}`) === null).toBe(false);
    expect(library(view).getAttribute("aria-busy")).toBe("true");
    expect(textOf(library(view).querySelector(`.${CLASSES.viewCount}`))).toBe(COPY.loading);
    expect(library(view).querySelector("[inert]") === null).toBe(false);
  });

  it("leaves a disabled workspace unable to answer a click", async () => {
    const view = open();
    await settle();
    flip(view, "disabled");
    await settle();
    const body = cardTitled(view, RETRY).querySelector(`.${CLASSES.select}`);
    expect(body?.tagName).toBe("DIV"); // the card gives up its button entirely
    fireEvent.click(body!);
    await settle();
    expect(textOf(inspector(view)?.querySelector("h3"))).toBe(REFRESH);
    expect(report(view, EVENTS_REPORT)).toContain("the whole workspace is disabled");
  });
});

// ── The inspector column. ────────────────────────────────────────────────────────────

describe("the inspector column", () => {
  it("reads the chosen memory in the kit's own order", async () => {
    const view = open();
    await settle();
    const column = inspector(view)!;
    expect(textOf(column.querySelector(`.${CLASSES.detailEyebrow}`))).toBe(COPY.inspector);
    expect(textOf(column.querySelector("h3"))).toBe(REFRESH);
    expect(textOf(column.querySelector(`.${CLASSES.detailBody} .${CLASSES.meta}`))).toContain(
      "packages/auth",
    );
    const sources = column.querySelectorAll(`.${CLASSES.detailBody} section li`);
    expect(sources.length).toBeGreaterThan(0);
    expect(textOf(column.querySelector(`.${CLASSES.note}`))).toBe(COPY.retrievalNote);
    expect(report(view, INSPECTOR_REPORT)).toContain("the eyebrow reads “Inspector”");
  });

  it("lists only the sources section's own lines", async () => {
    const view = open();
    await settle();
    const sections = Array.from(inspector(view)!.querySelectorAll(`.${CLASSES.detailBody} section`));
    const sources = sections.find((section) => textOf(section.querySelector("h4")) === COPY.sources);
    const related = sections.find((section) => textOf(section.querySelector("h4")) === COPY.related);
    expect(sources?.querySelectorAll("li")).toHaveLength(1);
    expect(related?.querySelectorAll("li")).toHaveLength(2);
    expect(report(view, INSPECTOR_REPORT)).toContain("1 source —");
  });

  it("selects a related memory from the inspector itself", async () => {
    const view = open();
    await settle();
    const section = Array.from(inspector(view)!.querySelectorAll(`.${CLASSES.detailBody} section`)).find(
      (each) => textOf(each.querySelector("h4")) === COPY.related,
    );
    expect(Array.from(section?.querySelectorAll("button") ?? []).map(textOf)).toEqual([RETRY, LOGOUT]);
    const related = Array.from(section?.querySelectorAll("button") ?? []).find(
      (button) => textOf(button) === RETRY,
    );
    expect(related === undefined).toBe(false);
    fireEvent.click(related!);
    await settle();
    expect(textOf(inspector(view)?.querySelector("h3"))).toBe(RETRY);
    expect(report(view, EVENTS_REPORT)).toContain("Reading retry");
  });

  it("keeps an unchosen inspector shut and unreachable", async () => {
    const view = open();
    await settle();
    choose(view, "selected", "none");
    await settle();
    const column = inspector(view)!;
    expect(column === null).toBe(false);
    expect(column.hasAttribute("inert")).toBe(true);
    expect(textOf(column.querySelector(`.${CLASSES.empty}`))).toBe(COPY.selectMemory);
    expect(report(view, INSPECTOR_REPORT)).toContain("the column is inert");
  });

  it("takes the column out of the document entirely", async () => {
    const view = open();
    await settle();
    flip(view, "inspector");
    await settle();
    expect(inspector(view) === null).toBe(true);
    expect(report(view, INSPECTOR_REPORT)).toContain("asked for no inspector column");
  });

  it("relabels the column and keeps a default label quiet", async () => {
    const view = open();
    await settle();
    write(view, "inspectorTitle", "Field notes");
    await settle();
    expect(textOf(inspector(view)?.querySelector(`.${CLASSES.detailEyebrow}`))).toBe("Field notes");
    write(view, "inspectorTitle", COPY.inspector);
    await settle();
    expect(textOf(inspector(view)?.querySelector(`.${CLASSES.detailEyebrow}`))).toBe(COPY.inspector);
  });

  it("publishes the chosen column width on the grid", async () => {
    const view = open();
    await settle();
    expect(grid(view).style.getPropertyValue("--kit-knowledge-inspector-width")).toBe("340px");
    write(view, "inspectorWidth", "200");
    await settle();
    expect(grid(view).style.getPropertyValue("--kit-knowledge-inspector-width")).toBe("200px");
  });

  it("docks beside the view while the browser reports enough width", async () => {
    const view = open();
    await settle();
    expect(classes(grid(view))).not.toContain(CLASSES.gridStacked);
    expect(classes(grid(view))).toContain(CLASSES.gridOpen);
    expect(grid(view).style.getPropertyValue("--kit-knowledge-inspector-height")).toBe("460px");
  });

  it("stacks when the browser reports a narrow workspace", async () => {
    const view = open();
    await settle();
    write(view, "stageWidth", "300");
    await settle();
    expect(classes(grid(view))).toContain(CLASSES.gridStacked);
    expect(report(view, INSPECTOR_REPORT)).toContain("stacked under the view");
  });

  it("obeys a forced stack and a forced dock over the measurement", async () => {
    const view = open();
    await settle();
    write(view, "stageWidth", "300"); // the floor only matters while the dock is automatic
    await settle();
    expect(classes(grid(view))).toContain(CLASSES.gridStacked);
    choose(view, "dock", "always-stack");
    await settle();
    expect(classes(grid(view))).toContain(CLASSES.gridStacked);
    choose(view, "dock", "always-dock");
    await settle();
    expect(classes(grid(view))).not.toContain(CLASSES.gridStacked);
    expect(report(view, INSPECTOR_REPORT)).toContain("docked beside the view");
  });

  it("adds the page's own action row and answers its buttons", async () => {
    const view = open();
    await settle();
    flip(view, "withActions");
    await settle();
    const row = inspector(view)!.querySelector(`.${CLASSES.actions}`);
    const labels = Array.from(row?.querySelectorAll("button") ?? []).map((button) => textOf(button));
    expect(labels).toEqual(["Unpin", "Archive"]);
    const archive = Array.from(row?.querySelectorAll("button") ?? []).find(
      (button) => textOf(button) === COPY.archive,
    );
    fireEvent.click(archive!);
    await settle();
    expect(report(view, EVENTS_REPORT)).toContain("Last action on refresh");
  });
});

// ── The map. ─────────────────────────────────────────────────────────────────────────

describe("the map view", () => {
  it("opens from the library's own button and hands the list back", async () => {
    const view = open();
    await settle();
    await clickToShowMap(view);
    expect(root(view).querySelector(`.${CLASSES.library}`) === null).toBe(true);
    expect(root(view).querySelector(`.${CLASSES.map}`) === null).toBe(false);
    expect(textOf(map(view).querySelector(`.${CLASSES.toolbar} strong`))).toBe(COPY.map);
    await openLibrary(view);
    expect(root(view).querySelector(`.${CLASSES.library}`) === null).toBe(false);
  });

  it("names the canvas and tells a screen reader how to drive it", async () => {
    const view = open();
    await settle();
    await toMap(view);
    const canvas = canvasOf(view);
    expect(canvas.getAttribute("role")).toBe("img");
    expect(canvas.getAttribute("aria-label")).toBe(COPY.map);
    expect(canvas.getAttribute("tabindex")).toBe("0");
    const described = document.getElementById(canvas.getAttribute("aria-describedby") ?? "");
    expect(textOf(described)).toBe(`${COPY.projectionNote} ${COPY.mapHelp}`);
  });

  it("keeps the canvas out of the tab order while it cannot answer", async () => {
    const view = open();
    await settle();
    await toMap(view);
    flip(view, "loading");
    await settle();
    expect(canvasOf(view).getAttribute("tabindex")).toBe("-1");
    expect(map(view).querySelector(`.${CLASSES.mapSkeleton}`) === null).toBe(false);
    expect(
      map(view).querySelector(`.${CLASSES.mapSkeleton}`)?.getAttribute("aria-label"),
    ).toBe(COPY.loading);
  });

  it("zooms from the keyboard and prevents the browser's own keys", async () => {
    const view = open();
    await settle();
    await toMap(view);
    const canvas = canvasOf(view);
    expect(percent(view)).toBe("100%");
    expect(fireEvent.keyDown(canvas, { key: "-" })).toBe(false);
    await settle();
    expect(percent(view)).toBe("77%");
    expect(fireEvent.keyDown(canvas, { key: "+" })).toBe(false);
    await settle();
    expect(percent(view)).toBe("100%");
    expect(fireEvent.keyDown(canvas, { key: "a" })).toBe(true);
  });

  it("clears the chosen memory on Escape", async () => {
    const view = open();
    await settle();
    await toMap(view);
    fireEvent.keyDown(canvasOf(view), { key: "Escape" });
    await settle();
    expect(inspector(view)?.hasAttribute("inert")).toBe(true);
    expect(report(view, EVENTS_REPORT)).toContain("Selection cleared");
  });

  it("moves the camera from the pill, not just the keys", async () => {
    const view = open();
    await settle();
    await toMap(view);
    fireEvent.click(toolButton(view, COPY.zoomIn));
    await settle();
    expect(percent(view)).toBe("130%");
    fireEvent.click(toolButton(view, COPY.fit));
    await settle();
    expect(percent(view)).toBe("100%");
  });

  it("leads the legend with a select-all box over one per topic", async () => {
    const view = open();
    await settle();
    await toMap(view);
    const boxes = Array.from(map(view).querySelectorAll<HTMLInputElement>("input[type=checkbox]"));
    expect(boxes.map((box) => box.checked)).toEqual([true, true, true, true]);
    expect(textOf(boxes[0]?.closest("label"))).toBe(COPY.selectAll);
    fireEvent.click(boxes[0]!);
    await settle();
    expect(boxes.map((box) => box.checked)).toEqual([false, false, false, false]);
    expect(report(view, MAP_REPORT)).toContain("the legend is a fieldset of 4 boxes");
  });

  it("drops the legend and moves it when told to", async () => {
    const view = open();
    await settle();
    await toMap(view);
    expect(map(view).querySelector("[data-legend-position]")?.getAttribute("data-legend-position")).toBe(
      "bottom",
    );
    choose(view, "legendPosition", "right");
    await settle();
    expect(map(view).querySelector("[data-legend-position]")?.getAttribute("data-legend-position")).toBe(
      "right",
    );
    flip(view, "showLegend");
    await settle();
    expect(map(view).querySelector("input[type=checkbox]") === null).toBe(true);
    expect(report(view, MAP_REPORT)).toContain("no legend is drawn");
  });

  it("hides the camera pill when the page asks for no controls", async () => {
    const view = open();
    await settle();
    await toMap(view);
    expect(textOf(map(view).querySelector(`[aria-label="${COPY.zoom}"]`))).toBe("100%");
    flip(view, "showControls");
    await settle();
    expect(map(view).querySelector(`[aria-label="${COPY.zoom}"]`) === null).toBe(true);
  });

  it("paints the lattice the control names, dots by default", async () => {
    const view = open();
    await settle();
    await toMap(view);
    const lattice = map(view).querySelector<HTMLElement>(`.${CLASSES.map} .kit-knowledge-map-grid`);
    expect(lattice === null).toBe(false);
    expect(lattice?.querySelector<HTMLElement>("div[aria-hidden]")?.style.backgroundImage).toContain(
      "radial-gradient",
    );
    choose(view, "gridPattern", "grid");
    await settle();
    expect(
      map(view)
        .querySelector<HTMLElement>(".kit-knowledge-map-grid")
        ?.querySelector<HTMLElement>("div[aria-hidden]")?.style.backgroundImage,
    ).toContain("linear-gradient");
  });

  it("only shimmers the dots, whatever the switch says", async () => {
    const view = open();
    await settle();
    await toMap(view);
    flip(view, "gridShimmer");
    await settle();
    expect(map(view).querySelector(".cj-grid-background-shimmer") === null).toBe(false);
    choose(view, "gridPattern", "grid");
    await settle();
    expect(map(view).querySelector(".cj-grid-background-shimmer") === null).toBe(true);
  });

  it("takes the lattice away and tints it when told to", async () => {
    const view = open();
    await settle();
    await toMap(view);
    choose(view, "gridTone", "violet");
    await settle();
    expect(
      map(view)
        .querySelector<HTMLElement>(`.${CLASSES.canvas}`)
        ?.style.getPropertyValue("--kit-knowledge-map-grid-color"),
    ).toBe("var(--color-violet-500)");
    choose(view, "gridPattern", "none");
    await settle();
    expect(map(view).querySelector(".kit-knowledge-map-grid") === null).toBe(true);
  });

  it("tunes the lattice step, dots, opacity and fade from its controls", async () => {
    const view = open();
    await settle();
    await toMap(view);
    const layer = () =>
      map(view).querySelector<HTMLElement>(".kit-knowledge-map-grid div[aria-hidden]");
    // The kit's own lattice: a 32px step of 1.5px dots at 35%, radially faded.
    expect(layer()?.style.backgroundSize).toBe("32px 32px");
    expect(layer()?.style.opacity).toBe("0.35");
    expect(layer()?.style.maskImage).toContain("radial-gradient");
    write(view, "gridSize", "48");
    await settle();
    expect(layer()?.style.backgroundSize).toBe("48px 48px");
    write(view, "gridDotSize", "4");
    await settle();
    expect(layer()?.style.backgroundImage).toContain("4px");
    write(view, "gridOpacity", "80");
    await settle();
    expect(layer()?.style.opacity).toBe("0.8");
    choose(view, "gridFade", "vertical");
    await settle();
    expect(layer()?.style.maskImage).toContain("linear-gradient");
    choose(view, "gridFade", "radial");
    write(view, "gridFadeStart", "40");
    await settle();
    expect(layer()?.style.maskImage).toContain("radial-gradient");
    expect(layer()?.style.maskImage).toContain("40%");
    choose(view, "gridFade", "none");
    await settle();
    expect(layer()?.style.maskImage ?? "").toBe("");
    expect(report(view, MAP_REPORT)).toContain("faded nowhere");
  });

  it("sizes the canvas box from the control, and fills the card when told to", async () => {
    const view = open();
    await settle();
    await toMap(view);
    expect(map(view).querySelector<HTMLElement>(`.${CLASSES.canvas}`)?.style.height).toBe("360px");
    write(view, "mapHeight", "480");
    await settle();
    expect(map(view).querySelector<HTMLElement>(`.${CLASSES.canvas}`)?.style.height).toBe("480px");
    flip(view, "fullHeight");
    await settle();
    expect(classes(map(view).querySelector(`.${CLASSES.canvas}`)!)).toContain(
      "kit-knowledge-canvas--fill",
    );
  });

  it("lists only the relationships that touch the chosen memory", async () => {
    const view = open();
    await settle();
    await toMap(view);
    const lines = Array.from(map(view).querySelectorAll(`.${CLASSES.relationships} li`));
    expect(lines).toHaveLength(1);
    expect(textOf(lines[0])).toContain("retries through");
    expect(report(view, MAP_REPORT)).toContain("1 line names");
    choose(view, "selected", "none");
    await settle();
    expect(map(view).querySelector(`.${CLASSES.relationships}`) === null).toBe(true);
  });

  it("says so when there is nothing to place", async () => {
    const view = open();
    await settle();
    choose(view, "view", "map");
    choose(view, "dataset", "empty");
    await settle();
    expect(textOf(map(view).querySelector(`.${CLASSES.mapEmpty}`))).toBe(COPY.empty);
    expect(map(view).querySelector("canvas")?.style.display).toBe("");
  });

  it("leaves the legend unusable while the workspace is disabled", async () => {
    const view = open();
    await settle();
    await toMap(view);
    flip(view, "disabled");
    await settle();
    expect(map(view).querySelector("fieldset")?.hasAttribute("disabled")).toBe(true);
    expect(canvasOf(view).getAttribute("tabindex")).toBe("-1");
  });
});

// ── The chrome around it. ────────────────────────────────────────────────────────────

describe("the map's format ladder", () => {
  it("keeps the docked legend on the desktop and tablet rungs", async () => {
    const view = open();
    await settle();
    await toMap(view);
    expect(map(view).querySelector(`.${CLASSES.mapStrip}`) === null).toBe(true);
    expect(map(view).querySelector("fieldset") === null).toBe(false);
    choose(view, "format", "tablet");
    await settle();
    // Tablet is the same composition dressed tighter — never the sheet.
    expect(map(view).querySelector(`.${CLASSES.mapStrip}`) === null).toBe(true);
    expect(map(view).querySelector("fieldset") === null).toBe(false);
    expect(map(view).querySelector("[data-legend-position]")?.getAttribute("data-legend-position"))
      .not.toBe("sheet");
  });
  it("hands the card to the map on the mobile rung — strip button, sheet on press", async () => {
    const view = open();
    await settle();
    await toMap(view);
    choose(view, "format", "mobile");
    await settle();
    const layout = map(view).querySelector<HTMLElement>("[data-legend-position]")!;
    expect(layout.getAttribute("data-legend-position")).toBe("sheet");
    expect(layout.hasAttribute("data-sheet-open")).toBe(false);
    const strip = map(view).querySelector<HTMLButtonElement>(`.${CLASSES.mapStrip}`)!;
    expect(strip.getAttribute("aria-expanded")).toBe("false");
    expect(strip.textContent).toBe(`${COPY.topic} · 3 tags`);
    // Until raised, no legend is drawn at all — the report says so too.
    expect(map(view).querySelector(`.${CLASSES.mapSheet}`) === null).toBe(true);
    expect(map(view).querySelector("fieldset") === null).toBe(true);
    expect(report(view, MAP_REPORT)).toContain("the topic legend waits in the bottom strip");
    expect(hintOf(view)).toContain("bottom strip");
    fireEvent.click(strip);
    await settle();
    expect(strip.getAttribute("aria-expanded")).toBe("true");
    expect(layout.getAttribute("data-sheet-open")).toBe("true");
    const sheet = map(view).querySelector<HTMLElement>(`.${CLASSES.mapSheet}`)!;
    // The sheet is inside the canvas box and carries the very fieldset.
    expect(sheet.closest(`.${CLASSES.canvas}`) === null).toBe(false);
    expect(sheet.querySelectorAll("input[type=checkbox]").length).toBe(4);
    expect(report(view, MAP_REPORT)).toContain("raised into a sheet over the canvas holding 4 boxes");
  });
  it("leaves the library untouched by the rung", async () => {
    const view = open();
    await settle();
    await toMap(view);
    choose(view, "format", "mobile");
    await settle();
    await openLibrary(view);
    await settle();
    // The library view never wears the rung: no strip anywhere in the card.
    expect(library(view).querySelector(`.${CLASSES.mapStrip}`) === null).toBe(true);
    // Back on the map, the strip is exactly where the reader left it.
    await clickToShowMap(view);
    await settle();
    expect(map(view).querySelector(`.${CLASSES.mapStrip}`) === null).toBe(false);
  });
});

describe("the page around the workspace", () => {
  it("fills its host only when the control says so", async () => {
    const view = open();
    await settle();
    expect(classes(root(view))).not.toContain(CLASSES.rootFullHeight);
    flip(view, "fullHeight");
    await settle();
    expect(classes(root(view))).toContain(CLASSES.rootFullHeight);
    expect(report(view, LIBRARY_REPORT)).toContain("the workspace fills its host's height");
  });

  it("keeps the root a plain container, not a widget", async () => {
    const view = open();
    await settle();
    const holder = stage(view).querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
    expect(holder?.getAttribute("role")).toBeNull();
    expect(holder?.hasAttribute("tabindex")).toBe(false);
    expect(holder?.getAttribute("aria-label")).toBeNull();
  });

  it("tells the reader what to try, in words free of source citations", async () => {
    const view = open();
    await settle();
    const caption = captionOf(view);
    expect(caption).toContain(`The library view — ${fleet("team").length} memories under their topics`);
    expect(hasCitation(caption), caption).toBe(false);
    const hint = hintOf(view);
    expect(hint.length).toBeGreaterThan(60);
    expect(hasCitation(hint), hint).toBe(false);
    for (const which of [LIBRARY_REPORT, MAP_REPORT, INSPECTOR_REPORT, EVENTS_REPORT]) {
      const line = report(view, which);
      expect(hasCitation(line), `${which}: ${line}`).toBe(false);
    }
  });

  it("describes the empty workspace instead of leaving the prose behind", async () => {
    const view = open();
    await settle();
    choose(view, "dataset", "empty");
    await settle();
    expect(captionOf(view)).toContain("nothing has arrived yet");
    expect(hintOf(view)).toContain("each region answers an empty workspace");
  });

  it("keeps every report a sentence the reader can check by eye", async () => {
    const view = open();
    await settle();
    const libraryLine = report(view, LIBRARY_REPORT);
    expect(libraryLine).toContain("the readout above the results says “8 / 8” over cards");
    expect(libraryLine).toContain("the results run to their full length with no scroller");
    expect(libraryLine).toContain("no limit note is shown");
    expect(report(view, INSPECTOR_REPORT)).toContain("340px wide");
    expect(report(view, EVENTS_REPORT)).toContain("Nothing actioned yet");
    expect(report(view, MAP_REPORT)).toBe("");
  });
});
