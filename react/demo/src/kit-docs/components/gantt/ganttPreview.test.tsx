import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import GanttPlayground from "./GanttPlayground";
import {
  BARS_REPORT,
  CATALOG_COPY,
  CAPTION_ATTR,
  CHROME_ATTR,
  FRAME_ATTR,
  HEAD_REPORT,
  LAST_REPORT,
  LINKS_REPORT,
  LOG_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS,
  STAGE_CLASS,
  STATES_REPORT,
  TODAY_REPORT,
  factsOf,
  nodesIn,
  stageFactsOf,
  tasksOf,
} from "./ganttFixture";
import { GANTT_FIELDS, GANTT_GROUPS, OWN_WORDS, ganttConfig } from "./ganttPlayground";

/* ------------------------------------------------------------------------- *
 * The preview, driven the way a reader drives it: a preset is picked, a switch
 * flipped, a bar focused and its arrow keys pressed — and the seven lines beside
 * the chart are read back. Every claim below is something the rendered chart
 * itself says, through the same helpers the stage measures with.
 *
 * What jsdom cannot do is lay the chart out: every offsetWidth and offsetHeight
 * is 0, so the bars have no measurable geometry and the today line is positioned
 * at a pixel nobody can see. Counts, attributes, aria and class names are the
 * truth here; pixels are not.
 * ------------------------------------------------------------------------- */

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 5));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
};

const open = (): ReturnType<typeof render> => {
  const view = render(<GanttPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

const chart = (view: ReturnType<typeof render>): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>("[data-gantt]");
  if (!node) throw new Error("no rendered chart");
  return node;
};

/**
 * What the chart painted. The word the today chip should carry is passed in,
 * because in another language the chip carries another word — the one the
 * caller just asked for.
 */
const facts = (
  view: ReturnType<typeof render>,
  todayWord: string = CATALOG_COPY.en.today,
) => stageFactsOf(root(view), todayWord);

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const rowsSaid = (view: ReturnType<typeof render>): string => report(view, ROWS_REPORT);
const barsSaid = (view: ReturnType<typeof render>): string => report(view, BARS_REPORT);
const linksSaid = (view: ReturnType<typeof render>): string => report(view, LINKS_REPORT);
const headSaid = (view: ReturnType<typeof render>): string => report(view, HEAD_REPORT);
const statesSaid = (view: ReturnType<typeof render>): string => report(view, STATES_REPORT);
const todaySaid = (view: ReturnType<typeof render>): string => report(view, TODAY_REPORT);
const lastSaid = (view: ReturnType<typeof render>): string => report(view, LAST_REPORT);

const caption = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const logLines = (view: ReturnType<typeof render>): string[] => {
  const list = view.container.querySelector<HTMLElement>(`[${LOG_ATTR}]`);
  if (!list) return [];
  return Array.from(list.querySelectorAll("li")).map((li) => li.textContent ?? "");
};

const field = (id: string) => {
  const found = ganttConfig.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const holder = (view: ReturnType<typeof render>, id: string): HTMLElement => {
  const label = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${label}`);
};

const onStage = (view: ReturnType<typeof render>, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const flip = (view: ReturnType<typeof render>, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const choose = (view: ReturnType<typeof render>, id: string, wanted: string): void => {
  const picked = field(id);
  const options = picked.kind === "choice" ? picked.options : [];
  if (options.length === 0) throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const index = options.findIndex((option) => option.value === wanted);
  const button = Array.from(node.querySelectorAll("button"))[index];
  if (!button) throw new Error(`${id} has no option ${wanted}`);
  fireEvent.click(button);
};

const chooseTo = async (
  view: ReturnType<typeof render>,
  id: string,
  wanted: string,
): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const flipTo = async (view: ReturnType<typeof render>, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const type = (view: ReturnType<typeof render>, id: string, value: string): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!node) throw new Error(`${id} is not a box`);
  fireEvent.change(node, { target: { value } });
};

const barsIn = (view: ReturnType<typeof render>): HTMLElement[] =>
  nodesIn(root(view), SELECTORS.bar);

const barOf = (view: ReturnType<typeof render>, id: string): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[data-gantt-bar="${id}"]`);
  if (!node) throw new Error(`no bar for ${id}`);
  return node;
};

const classOf = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

/* ------------------------------------------------- the chart as it arrives */

describe("the chart as it arrives", () => {
  it("draws the fourteen tasks it was handed, keyed by id", async () => {
    const view = open();
    await settle();
    const keys = nodesIn(root(view), SELECTORS.taskRow).map(
      (row) => row.getAttribute("data-row-key") ?? "",
    );
    expect(keys).toEqual(tasksOf("release").map((task) => `task:${task.id}`));
  });

  it("bands the rows into the three swimlanes the plan names", async () => {
    const view = open();
    await settle();
    expect(nodesIn(root(view), SELECTORS.laneRow).map((row) => row.getAttribute("data-row-key")))
      .toEqual(["lane:design", "lane:eng", "lane:launch"]);
  });

  it("draws one bar per task and the milestone as a diamond", async () => {
    const view = open();
    await settle();
    expect(barsIn(view)).toHaveLength(14);
    const ship = barOf(view, "ship");
    expect(/rotate-45/.test(classOf(ship.querySelector("span")))).toBe(true);
  });

  it("routes one clickable stroke per dependency", async () => {
    const view = open();
    await settle();
    expect(nodesIn(root(view), SELECTORS.linkHit)).toHaveLength(8);
    expect(root(view).querySelector("[data-gantt-link-layer]")).not.toBe(null);
  });

  it("prints the three built-in columns in the chart's own language", async () => {
    const view = open();
    await settle();
    expect(facts(view).columnTitles).toEqual(["Task", "Owner", "Progress"]);
  });

  it("keeps the zoom pill alive with six presets and two steppers", async () => {
    const view = open();
    await settle();
    const buttons = nodesIn(root(view), SELECTORS.toolbarButton) as HTMLButtonElement[];
    expect(buttons).toHaveLength(8);
    expect(buttons.every((button) => !button.disabled)).toBe(true);
  });

  it("fills the header's slots the way the page filled them", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    expect(seen.headerIcon).toBe(true);
    expect(seen.headerPill).toContain("LIVE");
    expect(seen.headerButtons).toBe(2);
  });

  it("marks the day the page pinned as today", async () => {
    const view = open();
    await settle();
    expect(facts(view).todayChip).toBe("Today");
    expect(todaySaid(view)).toContain("Today");
  });

  it("hands the chart to a screen reader as a focusable chart, not busy", async () => {
    const view = open();
    await settle();
    const panel = chart(view);
    expect(panel.tagName).toBe("SECTION");
    expect(panel.getAttribute("tabindex")).toBe("0");
    expect(panel.getAttribute("aria-label")).toBe(CATALOG_COPY.en.root);
    expect(panel.getAttribute("aria-busy")).toBe(null);
  });

  it("names each bar with its own sentence", async () => {
    const view = open();
    await settle();
    const named = tasksOf("release").find((task) => task.id === "api");
    const api = barOf(view, "api").getAttribute("aria-label") ?? "";
    expect(api).toContain((named ?? { name: "" }).name);
    expect(api).toContain("% complete");
    expect(barOf(view, "ship").getAttribute("aria-label")).toContain("milestone");
  });

  it("says in the caption what it counted, not what it hoped", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    const line = caption(view);
    expect(line).toContain(`${seen.taskRows} rows drawn`);
    expect(line).toContain(`${seen.arrows} dependency arrows`);
    // The page opens at the month rung — wide enough to show the whole plan.
    expect(line).toContain("month");
  });

  it("reports the same numbers it painted", async () => {
    const view = open();
    await settle();
    expect(rowsSaid(view)).toContain(`${facts(view).taskRows} rows`);
    expect(barsSaid(view)).toContain(`${facts(view).bars} bars`);
    expect(linksSaid(view)).toContain(`${facts(view).arrows} dependency arrows`);
  });

  it("sits on a page of its own, which is chrome and not the component", async () => {
    const view = open();
    await settle();
    expect(view.container.querySelector(`[${CHROME_ATTR}]`)).not.toBe(null);
    expect(view.container.querySelector(`[${FRAME_ATTR}]`)).not.toBe(null);
    expect(root(view).getAttribute("class")).toContain(STAGE_CLASS);
  });

  it("has heard nothing yet, and says so", async () => {
    const view = open();
    await settle();
    expect(lastSaid(view)).toBe("the chart has told the page nothing yet");
    expect(logLines(view)[0]).toContain("Drag a bar");
  });
});

/* ---------------------------------------------------------- the plan sways */

describe("what the chart has been handed", () => {
  it("narrows to one lane's six tasks without losing the arrows inside it", async () => {
    const view = open();
    await chooseTo(view, "preset", "sprint");
    const seen = facts(view);
    expect(seen.taskRows).toBe(factsOf("sprint").tasks);
    expect(seen.laneRows).toBe(1);
    expect(seen.arrows).toBe(factsOf("sprint").links);
  });

  it("is the lanes prop that names the bands, not the tasks", async () => {
    const view = open();
    await settle();
    const declared = facts(view).laneLabels.join(" | ");
    expect(declared).toContain("Engineering");
    expect(declared).toContain("Build & QA");
    await flipTo(view, "swimlanes");
    const bare = facts(view);
    /* The bands stay — the tasks still say which lane they belong to — but with
     * no lane declarations the chart prints the bare id it was handed. */
    expect(bare.laneRows).toBe(3);
    expect(bare.laneLabels.join(" | ")).not.toContain("Engineering");
    expect(bare.laneLabels.join(" | ")).not.toContain("Build & QA");
  });

  it("leaves no arrow behind when the dependencies go", async () => {
    const view = open();
    await flipTo(view, "dependencies");
    expect(facts(view).arrows).toBe(0);
    expect(linksSaid(view)).toContain("no dependency arrows");
  });

  it("draws the leanest chart it can: three tasks and one milestone", async () => {
    const view = open();
    await chooseTo(view, "preset", "single");
    const seen = facts(view);
    expect(seen.taskRows).toBe(3);
    expect(seen.milestones).toBe(1);
    expect(seen.laneRows).toBe(0);
    expect(seen.arrows).toBe(0);
  });

  it("prints the empty line, and withholds the today line with it", async () => {
    const view = open();
    await chooseTo(view, "preset", "empty");
    const seen = facts(view);
    expect(seen.emptyText).toBe(CATALOG_COPY.en.empty);
    expect(seen.todayChip).toBe(null);
    expect(seen.bars).toBe(0);
    expect(statesSaid(view)).toContain("No tasks to display");
    expect(todaySaid(view)).toContain("no today line");
  });

  it("lets the page write its own empty line", async () => {
    const view = open();
    await chooseTo(view, "preset", "empty");
    expect(onStage(view, "emptyWords")).toBe(true);
    type(view, "emptyWords", "The board is clear");
    await settle();
    expect(facts(view).emptyText).toBe("The board is clear");
  });

  it("hides the empty message control while a plan is loaded", async () => {
    const view = open();
    expect(onStage(view, "emptyWords")).toBe(false);
  });

  it("adds a badge column, then strips the table to one column", async () => {
    const view = open();
    await chooseTo(view, "columns", "badge");
    expect(facts(view).columnTitles).toEqual(["Task", "Owner", "Badge", "Progress"]);
    await chooseTo(view, "columns", "lean");
    expect(facts(view).columnTitles).toEqual(["Task"]);
  });

  it("only offers the levers that the chosen plan can answer to", async () => {
    const view = open();
    expect(onStage(view, "swimlanes")).toBe(true);
    await chooseTo(view, "preset", "single");
    expect(onStage(view, "swimlanes")).toBe(false);
    expect(onStage(view, "dependencies")).toBe(false);
  });
});

/* -------------------------------------------------------------- interaction */

describe("what the chart lets a reader do", () => {
  it("selects a bar on click and says which one through its own callback", async () => {
    const view = open();
    await settle();
    fireEvent.click(barOf(view, "wireframes"));
    await settle();
    expect(facts(view).selectedBar).toBe("wireframes");
    expect(lastSaid(view)).toContain("wireframes");
  });

  it("builds the dependency handles only for an editable chart", async () => {
    const view = open();
    await settle();
    const withHandles = root(view).querySelectorAll(
      '[aria-label^="Create dependency from"]',
    ).length;
    expect(withHandles).toBeGreaterThan(0);
    await flipTo(view, "editable");
    expect(root(view).querySelectorAll('[aria-label^="Create dependency from"]').length).toBe(0);
  });

  it("moves a focused bar with the right arrow and reports the edit", async () => {
    const view = open();
    await settle();
    const before = barOf(view, "api").getAttribute("aria-label") ?? "";
    barOf(view, "api").focus();
    fireEvent.keyDown(barOf(view, "api"), { key: "ArrowRight" });
    await settle();
    expect(barOf(view, "api").getAttribute("aria-label")).not.toBe(before);
    expect(lastSaid(view)).toContain("edited");
  });

  it("refuses to steal the vertical keys from a focused bar", async () => {
    const view = open();
    await settle();
    const before = barOf(view, "qa").getAttribute("aria-label") ?? "";
    barOf(view, "qa").focus();
    fireEvent.keyDown(barOf(view, "qa"), { key: "ArrowDown" });
    await settle();
    /* The bar does not move — its handler leaves these two keys alone and lets
     * them bubble, so the chart walks its selection instead. */
    expect(barOf(view, "qa").getAttribute("aria-label")).toBe(before);
    expect(lastSaid(view)).toContain("selected");
  });

  it("walks the selection down the rows from the chart itself", async () => {
    const view = open();
    await settle();
    const panel = chart(view);
    panel.focus();
    fireEvent.keyDown(panel, { key: "ArrowDown" });
    await settle();
    fireEvent.keyDown(panel, { key: "ArrowDown" });
    await settle();
    const seen = facts(view);
    expect(seen.selectedBar).toBe(tasksOf("release")[0].id);
    expect(lastSaid(view)).toContain("selected");
  });

  it("does nothing at all on the keyboard once editing is off", async () => {
    const view = open();
    await flipTo(view, "editable");
    const before = barOf(view, "api").getAttribute("aria-label") ?? "";
    barOf(view, "api").focus();
    fireEvent.keyDown(barOf(view, "api"), { key: "ArrowRight" });
    await settle();
    expect(barOf(view, "api").getAttribute("aria-label")).toBe(before);
    expect(lastSaid(view)).toContain("nothing yet");
  });

  it("hides what a read-only chart cannot honour", async () => {
    const view = open();
    await flipTo(view, "editable");
    expect(onStage(view, "snap")).toBe(false);
  });

  it("puts a resize handle on the columns that allow one, and not on the progress column", async () => {
    const view = open();
    await flipTo(view, "resizableColumns");
    const handles = nodesIn(root(view), SELECTORS.colResize);
    expect(handles).toHaveLength(2);
    expect(handles.map((node) => node.getAttribute("data-gantt-col-resize"))).toEqual([
      "name",
      "owner",
    ]);
    expect(handles.every((node) => node.getAttribute("role") === "separator")).toBe(true);
  });

  it("hands the resized widths to the page, which is the only place they can be saved", async () => {
    const view = open();
    await flipTo(view, "resizableColumns");
    const handle = nodesIn(root(view), SELECTORS.colResize)[0];
    fireEvent.pointerDown(handle, { button: 0, clientX: 120 });
    fireEvent.pointerMove(window, { clientX: 190 });
    fireEvent.pointerUp(window, {});
    await settle();
    expect(logLines(view)[0]).toContain("columns resized");
    expect(logLines(view).join(" | ")).toContain("columns resized");
  });
});

/* ---------------------------------------------------------------- surfaces */

describe("the surface under the chart", () => {
  it("frames the table itself once the card is switched off", async () => {
    const view = open();
    await settle();
    expect(root(view).querySelector(SELECTORS.frame)).toBe(null);
    await chooseTo(view, "variant", "none");
    expect(root(view).querySelector(SELECTORS.frame)).not.toBe(null);
  });

  it("puts the corner step on the table it is asked to round", async () => {
    const view = open();
    await chooseTo(view, "variant", "none");
    /* The step is an inline `border-radius` in rem, not a utility class — the
     * scale is shared with Panel, so it is measured, not named. */
    const flat = root(view).querySelector<HTMLElement>(SELECTORS.frame);
    expect(flat?.style.borderRadius).toContain("rem");
    const before = flat?.style.borderRadius ?? "";
    await chooseTo(view, "corner", "rounded-xl");
    const stepped = root(view).querySelector<HTMLElement>(SELECTORS.frame);
    expect(stepped?.style.borderRadius).not.toBe(before);
  });

  it("boxes the fixed table when asked, and only then", async () => {
    const view = open();
    await settle();
    const columns = root(view).querySelector<HTMLElement>(SELECTORS.columns);
    const before = classOf(columns);
    await flipTo(view, "columnEdges");
    expect(classOf(root(view).querySelector(SELECTORS.columns))).not.toBe(before);
  });

  it("hides the tint and the raise from a chart that paints no card", async () => {
    const view = open();
    await chooseTo(view, "variant", "none");
    expect(onStage(view, "tone")).toBe(false);
    expect(onStage(view, "raisedSurface")).toBe(false);
  });

  it("only offers the glass knobs to a glass surface", async () => {
    const view = open();
    expect(onStage(view, "vibrancy")).toBe(false);
    await chooseTo(view, "variant", "liquid-glass");
    expect(onStage(view, "vibrancy")).toBe(true);
    expect(onStage(view, "glassOpacity")).toBe(true);
  });

  it("pins the zoom pill to a surface of its own", async () => {
    const view = open();
    await chooseTo(view, "variant", "none");
    const bare = classOf(root(view).querySelector(SELECTORS.toolbar));
    await chooseTo(view, "controlsVariant", "elevated");
    expect(classOf(root(view).querySelector(SELECTORS.toolbar))).not.toBe(bare);
  });
});

/* ------------------------------------------------------------------ states */

describe("while the plan is still arriving", () => {
  it("replaces the rows with a skeleton and freezes the zoom pill", async () => {
    const view = open();
    await flipTo(view, "loading");
    const seen = facts(view);
    expect(seen.skeleton).toBe(true);
    expect(seen.bars).toBe(0);
    expect(seen.zoomFrozen).toBe(true);
    expect(rowsSaid(view)).toContain("skeleton row");
  });

  it("has the header put its pill and its buttons away", async () => {
    const view = open();
    await flipTo(view, "loading");
    const seen = facts(view);
    expect(seen.headerPill).toBe(null);
    expect(seen.headerButtons).toBe(0);
    expect(headSaid(view)).toContain("put the pill and the buttons away");
  });

  it("withholds the today line from a chart with nothing to cut", async () => {
    const view = open();
    await flipTo(view, "loading");
    expect(facts(view).todayChip).toBe(null);
  });

  it("floats a loader over the rows instead, when that is the treatment", async () => {
    const view = open();
    await flipTo(view, "loading");
    await chooseTo(view, "loaderType", "spinner");
    const seen = facts(view);
    expect(seen.skeleton).toBe(false);
    expect(seen.loader === null).toBe(false);
    expect(statesSaid(view)).toContain("a loader floats over the rows");
  });

  it("shows loading rather than empty when both are true", async () => {
    const view = open();
    await chooseTo(view, "preset", "empty");
    await flipTo(view, "loading");
    const seen = facts(view);
    expect(seen.skeleton).toBe(true);
    expect(seen.emptyText).toBe(null);
  });

  it("only shows the treatment control once the chart is loading", async () => {
    const view = open();
    expect(onStage(view, "loaderType")).toBe(false);
    await flipTo(view, "loading");
    expect(onStage(view, "loaderType")).toBe(true);
  });
});

/* -------------------------------------------------------------- the header */

describe("the header strip", () => {
  it("always keeps the strip, because that is where the zoom pill lives", async () => {
    const view = open();
    await flipTo(view, "showTitle");
    await flipTo(view, "showIcon");
    await flipTo(view, "showPill");
    await flipTo(view, "showHeaderActions");
    await settle();
    expect(nodesIn(root(view), SELECTORS.toolbarButton).length).toBe(8);
    const seen = facts(view);
    expect(seen.headerIcon).toBe(false);
    expect(seen.headerPill).toBe(null);
    expect(seen.headerButtons).toBe(0);
  });

  it("moves the ad-hoc buttons to the left zone when asked", async () => {
    const view = open();
    await settle();
    expect(root(view).querySelector(SELECTORS.headerEnd)).not.toBe(null);
    expect(root(view).querySelector(SELECTORS.headerStart)).toBe(null);
    await chooseTo(view, "headerActionsAlign", "start");
    expect(root(view).querySelector(SELECTORS.headerEnd)).toBe(null);
    expect(root(view).querySelector(SELECTORS.headerStart)).not.toBe(null);
  });

  it("hides where the buttons ride while there are no buttons", async () => {
    const view = open();
    await flipTo(view, "showHeaderActions");
    expect(onStage(view, "headerActionsAlign")).toBe(false);
  });

  it("re-seeds the plan the reader dragged about", async () => {
    const view = open();
    await settle();
    barOf(view, "api").focus();
    fireEvent.keyDown(barOf(view, "api"), { key: "ArrowRight" });
    await settle();
    const moved = barOf(view, "api").getAttribute("aria-label") ?? "";
    const reset = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Re-seed the plan",
    );
    expect(reset ?? null).not.toBe(null);
    fireEvent.click(reset!);
    await settle();
    expect(barOf(view, "api").getAttribute("aria-label")).not.toBe(moved);
    expect(logLines(view).join(" | ")).not.toContain("edited");
  });
});

/* -------------------------------------------------------------- languages */

describe("another language", () => {
  it("translates the chrome the catalog owns, not just one line", async () => {
    const view = open();
    await chooseTo(view, "locale", "de");
    const seen = facts(view, CATALOG_COPY.de.today);
    const panel = chart(view);
    expect(panel.getAttribute("aria-label")).toBe(CATALOG_COPY.de.root);
    expect(seen.columnTitles).toEqual([
      CATALOG_COPY.de.colTask,
      CATALOG_COPY.de.colOwner,
      CATALOG_COPY.de.colProgress,
    ]);
    expect(seen.todayChip).toBe(CATALOG_COPY.de.today);
    expect(
      nodesIn(root(view), SELECTORS.toolbarButton).some(
        (button) => (button.textContent ?? "").trim() === CATALOG_COPY.de.zoomWeek,
      ),
    ).toBe(true);
  });

  it("renames the empty line and the milestone in the same breath", async () => {
    const view = open();
    await chooseTo(view, "locale", "fr");
    expect(barOf(view, "ship").getAttribute("aria-label")).toContain(
      CATALOG_COPY.fr.milestoneTail,
    );
    await chooseTo(view, "preset", "empty");
    expect(facts(view).emptyText).toBe(CATALOG_COPY.fr.empty);
  });

  it("keeps English chrome and dates on another calendar", async () => {
    const view = open();
    await settle();
    const english = barOf(view, "api").getAttribute("aria-label") ?? "";
    await chooseTo(view, "dateLocale", "fr-FR");
    expect(chart(view).getAttribute("aria-label")).toBe(CATALOG_COPY.en.root);
    expect(barOf(view, "api").getAttribute("aria-label")).not.toBe(english);
  });

  it("replaces the two strings the labels prop can reach", async () => {
    const view = open();
    await flipTo(view, "ownWords");
    expect(facts(view, OWN_WORDS.today).todayChip).toBe(OWN_WORDS.today);
  });

  it("leaves every other string to the catalog", async () => {
    const view = open();
    await flipTo(view, "ownWords");
    expect(facts(view).columnTitles).toEqual(["Task", "Owner", "Progress"]);
  });
});

/* ------------------------------------------------------- what it prints */

describe("the copy the controls speak", () => {
  it("keeps every source citation out of the labels and the group titles", () => {
    for (const field of GANTT_FIELDS) expect(hasCitation(field.label)).toBe(false);
    for (const group of GANTT_GROUPS) expect(hasCitation(group.title)).toBe(false);
  });

  it("keeps them out of the caption and the hint too", async () => {
    const view = open();
    await chooseTo(view, "preset", "empty");
    expect(hasCitation(caption(view))).toBe(false);
    expect(hasCitation(hint(view))).toBe(false);
  });

  it("explains the surface the chart is sitting on, in the hint", async () => {
    const view = open();
    await chooseTo(view, "variant", "none");
    expect(hint(view)).toContain("corner");
  });
});

/* ---------------------------------------------------------- the mobile rung */

describe("the mobile rung", () => {
  it("hands the plan to the list, not the chart", async () => {
    const view = open();
    await chooseTo(view, "format", "mobile");
    expect(root(view).querySelector("[data-gantt-mobile]")).toBeTruthy();
    expect(root(view).querySelector("[data-gantt-bar]")).toBeNull();
    expect(root(view).querySelector("[data-gantt-toolbar]")).toBeNull();
    expect(root(view).querySelector("[data-gantt-link-layer]")).toBeNull();
  });

  it("the format switch reveals the mobile knobs and hides them again", async () => {
    const view = open();
    expect(onStage(view, "mobileGrouping")).toBe(false);
    await chooseTo(view, "format", "mobile");
    expect(onStage(view, "mobileGrouping")).toBe(true);
    expect(onStage(view, "mobileTimes")).toBe(true);
    await chooseTo(view, "format", "desktop");
    expect(onStage(view, "mobileGrouping")).toBe(false);
  });

  it("flat grouping pages every task onto the page as the feed scrolls", async () => {
    // jsdom has no IntersectionObserver — this stub lets the test walk the
    // feed's sentinel (the InfiniteScrollPanel suite's idiom).
    const observers: Array<{ trigger: (isIntersecting: boolean) => void }> = [];
    class IO {
      constructor(callback: IntersectionObserverCallback) {
        observers.push({
          trigger: (isIntersecting) =>
            callback(
              [{ isIntersecting }] as unknown as IntersectionObserverEntry[],
              this as unknown as IntersectionObserver,
            ),
        });
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", IO);
    const view = open();
    await chooseTo(view, "format", "mobile");
    const mounted = () =>
      root(view).querySelectorAll('[data-row-key^="task:"]').length;
    // The lane view's row count is the yardstick: flat shows every task
    // once, so walking the flat feed to its end must mount exactly these.
    const laneRows = mounted();
    expect(laneRows).toBeGreaterThan(8);
    await chooseTo(view, "mobileGrouping", "flat");
    // The flat feed pages by card the way the lane feed pages by lane
    // card: a family — a row and the descendants nested in its panel —
    // is the unit, and a family is never split across pages. Flat never
    // hides a task behind a collapsed lane; it just does not mount every
    // card at once.
    const cards = () => root(view).querySelectorAll("[data-gantt-flat-card]");
    expect(cards().length).toBeLessThanOrEqual(8);
    act(() => {
      observers[observers.length - 1]?.trigger(true);
    });
    await waitFor(() =>
      expect(cards().length).toBeGreaterThan(8),
    );
    // Every task lands on the page once the feed has been walked.
    expect(mounted()).toBe(laneRows);
    vi.unstubAllGlobals();
  });

  it("says in the hint that the chart parts are never built", async () => {
    const view = open();
    await chooseTo(view, "format", "mobile");
    expect(hint(view)).toContain("never built");
  });

  it("keeps the tablet rung a chart", async () => {
    const view = open();
    await chooseTo(view, "format", "tablet");
    expect(root(view).querySelector("[data-gantt-bar]")).toBeTruthy();
    expect(root(view).querySelector("[data-gantt-mobile]")).toBeNull();
    expect(hint(view)).toContain("36px");
  });

  it("reads the list out as a list, not as a chart with no bars", async () => {
    const view = open();
    await chooseTo(view, "format", "mobile");
    expect(rowsSaid(view)).toContain("lane card");
    expect(barsSaid(view)).toContain("status pill");
    expect(barsSaid(view)).toContain("no bars");
    expect(headSaid(view)).toContain("switch");
    expect(statesSaid(view)).toContain("no fixed table");
    expect(todaySaid(view)).toContain("the rows speak their own dates");
  });

  it("says flat when the grouping switch flattens the cards away", async () => {
    const view = open();
    await chooseTo(view, "format", "mobile");
    expect(rowsSaid(view)).toContain("lane card");
    await chooseTo(view, "mobileGrouping", "flat");
    expect(rowsSaid(view)).toContain("one flat list");
  });

  it("takes the tap on a row and says where the press landed", async () => {
    const view = open();
    await chooseTo(view, "format", "mobile");
    const row = root(view).querySelector<HTMLElement>(
      '[data-gantt-mobile] [data-row-key^="task:"] button',
    );
    if (!row) throw new Error("no list row to tap");
    fireEvent.click(row);
    await settle();
    expect(caption(view)).toContain("The press is on");
    expect(logLines(view).length).toBeGreaterThan(0);
  });
});
