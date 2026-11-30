/**
 * The Stat Tiles playground's preview, driven the way a reader drives it: the
 * picker that chooses the member, the switches under it, the card's own click,
 * Enter and Space aimed at the element the member renders, and the rows the
 * donut draws once the app has given them something to do.
 *
 * Three things shape what may be claimed here.
 *
 * Every line in the report is read out of the rendered document by the same
 * `tileFactsOf` the stage uses, so a row can disagree with the knobs and be wrong
 * about the knobs rather than about the code. jsdom lays nothing out —
 * `getBoundingClientRect` is zero and `ResizeObserver` is a no-op — so the chart's
 * width is asserted as a class on the frame and recharts is only ever claimed to
 * have *requested* one. And the seven members are the same card with a different
 * body: where a member's own type takes a prop away, the test asks that the
 * control has left the list, not merely that the frame looks different.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import StatTilePlayground from "./StatTilePlayground";
import {
  APP_COPY,
  BREAKDOWN,
  CAPTION_ATTR,
  CHART_DATA,
  FACT_ATTR,
  GOALS,
  GRAPH_SERIES,
  HINT_ATTR,
  MEMBER_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  TILE_SELECTORS,
  tileFactsOf,
} from "./statTileFixture";
import { TILE_CONFIG, tilePropsOf } from "./statTilePlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

afterEach(cleanup);

type View = ReturnType<typeof render>;

/** The playground's starting state, read off the schema rather than retyped. */
const seed = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TILE_CONFIG.fields) {
    state[field.id] = field.default as PlaygroundState[string];
  }
  return state;
};

/** Recharts' fetch simulation plus a couple of React commits. */
const settle = async (ms = 60): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground and every collapsed control group with it. */
const open = (): View => {
  const view = render(<StatTilePlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

const frame = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview frame");
  return node;
};

const slot = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${MEMBER_ATTR}]`);
  if (!node) throw new Error("no member slot");
  return node;
};

/** The Panel the member renders inside its slot. */
const card = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(TILE_SELECTORS.card);
  if (!node) throw new Error("no member panel");
  return node;
};

const report = (view: View, which: string): string =>
  view.container
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const hintText = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${HINT_ATTR}]`)?.textContent ?? "";

const field = (id: string): PlaygroundField => {
  const found = TILE_CONFIG.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const holder = (view: View, id: string): HTMLElement => {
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

const hasControl = (view: View, id: string): boolean => {
  try {
    return !!holder(view, id);
  } catch {
    return false;
  }
};

const flip = (view: View, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const chooseTo = async (view: View, id: string, value: string): Promise<void> => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value } });
    await settle(10);
    return;
  }
  const option = picked.options?.find((each) => each.value === value);
  if (!option) throw new Error(`no option ${value} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
  await settle(10);
};

const typeInto = async (view: View, id: string, value: string): Promise<void> => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input");
  if (!input) throw new Error(`${id} has no input`);
  fireEvent.change(input, { target: { value } });
  await settle(10);
};

/** Pick the member and let its body settle — charts mount asynchronously. */
const mount = async (view: View, member: string): Promise<void> => {
  await chooseTo(view, "member", member);
  await settle();
};

const titleOf = (view: View): string | null =>
  card(view).querySelector<HTMLElement>(TILE_SELECTORS.title)?.textContent?.trim() ?? null;

const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');

const rows = (): HTMLElement[] => [
  ...(dialog()?.querySelectorAll<HTMLElement>(".stat-drilldown-row") ?? []),
];

/* ------------------------------------------------------------------- the frame */

describe("the frame the seven are previewed in", () => {
  it("keeps the narrow slot the text-shaped members are sized in", { timeout: 30000 }, async () => {
    const view = open();
    expect(frame(view).className).toContain("max-w-xs");
    expect(root(view).className).toContain(STAGE_CLASS);
    await settle();
    expect(card(view).textContent).toContain(APP_COPY.label);
    expect(card(view).textContent).toContain(String(APP_COPY.value));
  });

  it("widens the slot only for the donut and the chart", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "chart");
    expect(frame(view).className).toContain("max-w-md");
    await mount(view, "graph");
    expect(frame(view).className).toContain("max-w-md");
    await mount(view, "goal");
    expect(frame(view).className).toContain("max-w-xs");
  });

  it("opens the slot to the panel's width when the menu is asked to fill it", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "drilldownOn");
    await settle();
    flip(view, "ddFill");
    await settle();
    expect(frame(view).className).toContain("w-full");
    expect(frame(view).className).not.toContain("max-w-xs");
    expect(slot(view).className).toContain("max-w-xs");
  });

  it("names the member it mounted in the line above the frame", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(caption(view)).toContain("StatCard");
    expect(caption(view)).toContain("the figure itself");
    await mount(view, "goal");
    expect(caption(view)).toContain("StatGoalTile");
    expect(caption(view)).toContain("the slot the number would take belongs to the body");
  });

  it("prints one reading per fact, none of them empty", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    const list = view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}]`);
    if (!list) throw new Error("no fact list under the frame");
    expect(list.tagName).toBe("DL");
    const cells = Array.from(list.querySelectorAll<HTMLElement>(`[${FACT_ATTR}]`));
    expect(cells.length).toBe(14);
    for (const cell of cells) {
      expect(cell.querySelector("dt")?.textContent?.trim()).toBeTruthy();
      expect(cell.querySelector("dd")?.textContent?.trim()).toBeTruthy();
    }
  });

  it("says what the document is, not what the knobs say", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    const read = tileFactsOf(root(view));
    expect(report(view, "The card itself")).toBe("one div, no role");
    expect(read.role).toBeNull();
    expect(report(view, "What the title says")).toBe(APP_COPY.label);
    expect(report(view, "The figure reads")).toBe(String(APP_COPY.value));
  });

  it("keeps the stage's own explanation of what the picker changes", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(hintText(view)).toBe(STAGE_HINT);
  });

  it("puts no source citation in anything the reader reads", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "chart");
    const spoken = [
      caption(view),
      hintText(view),
      ...Array.from(view.container.querySelectorAll<HTMLElement>(`[${FACT_ATTR}]`)).map(
        (cell) => `${cell.querySelector("dt")?.textContent} ${cell.querySelector("dd")?.textContent}`,
      ),
      ...Array.from(view.container.querySelectorAll("span, legend, p")).map(
        (node) => node.textContent ?? "",
      ),
    ];
    expect(spoken.length).toBeGreaterThan(10);
    for (const line of spoken) expect(hasCitation(line)).toBe(false);
  });
});

/* ------------------------------------------------------------------- the picker */

describe("the picker that chooses the member", () => {
  it("keeps the row the page has always labelled Stat variant", { timeout: 30000 }, async () => {
    open();
    expect(field("member").label).toBe("Stat variant");
    expect(optionsOf(field("member")).map((option) => option.value)).toEqual([
      "card",
      "tile",
      "count",
      "goal",
      "chart",
      "graph",
      "health",
    ]);
  });

  it("mounts the component the row names, for all seven", { timeout: 30000 }, async () => {
    const view = open();
    for (const member of ["card", "tile", "count", "goal", "chart", "graph", "health"]) {
      await mount(view, member);
      expect(caption(view)).toContain(member === "card" ? "StatCard" : `Stat${
        member === "tile" ? "Tile" : member.charAt(0).toUpperCase() + member.slice(1)
      }`);
      expect(slot(view).querySelector(TILE_SELECTORS.card)).not.toBeNull();
    }
  });

  it("leaves the list the controls are built from in one place", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    // The picker is the only control in its own group; the rest are the base card's.
    expect(hasControl(view, "variant")).toBe(true);
    expect(hasControl(view, "label")).toBe(true);
    expect(hasControl(view, "size")).toBe(true);
  });

  it("drops the controls whose props the member's type omits", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(hasControl(view, "value")).toBe(true);
    await mount(view, "goal");
    expect(hasControl(view, "value")).toBe(false);
    expect(hasControl(view, "subtitle")).toBe(false);
    expect(hasControl(view, "valueSize")).toBe(false);
    await mount(view, "chart");
    expect(hasControl(view, "value")).toBe(false);
    await mount(view, "count");
    expect(hasControl(view, "value")).toBe(true);
  });

  it("shows a member's own controls only while that member is mounted", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(hasControl(view, "breakdownOn")).toBe(false);
    expect(hasControl(view, "ringSize")).toBe(false);
    await mount(view, "count");
    expect(hasControl(view, "breakdownOn")).toBe(true);
    await mount(view, "goal");
    expect(hasControl(view, "ringSize")).toBe(true);
    expect(hasControl(view, "chartSize")).toBe(false);
    await mount(view, "chart");
    expect(hasControl(view, "chartSize")).toBe(true);
    await mount(view, "health");
    expect(hasControl(view, "bpm")).toBe(true);
    expect(hasControl(view, "healthState")).toBe(true);
    expect(hasControl(view, "chartType")).toBe(false);
  });

  it("hands the axes, grid and legend back to the bar chart only", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "graph");
    expect(hasControl(view, "showAxes")).toBe(true);
    expect(hasControl(view, "showGrid")).toBe(true);
    expect(hasControl(view, "showLegend")).toBe(true);
    await chooseTo(view, "chartType", "sparkline");
    await settle();
    expect(hasControl(view, "showAxes")).toBe(false);
    expect(hasControl(view, "showGrid")).toBe(false);
    expect(hasControl(view, "showLegend")).toBe(false);
    expect(hasControl(view, "chartAnimation")).toBe(true);
  });
});

/* ---------------------------------------------------------- what the members draw */

describe("the bodies the members bring", () => {
  it("gives the count tile its rows, and takes them away when the switch says so", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "count");
    expect(report(view, "Rows under the count")).toContain("3 rows");
    for (const row of BREAKDOWN) expect(card(view).textContent).toContain(row.label);
    flip(view, "breakdownOn");
    await settle();
    expect(report(view, "Rows under the count")).toBe("none");
    expect(report(view, "The body is")).toBe("the figure itself");
  });

  it("gives the goal tile its rings, each with a name to be read by", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "goal");
    expect(report(view, "The body is")).toContain("3 named graphics");
    for (const goal of GOALS) expect(report(view, "Named by")).toContain(`${goal.label}: ${goal.value}%`);
  });

  it("sizes the rings from the card's size until the ladder says otherwise", { timeout: 30000 }, async () => {
    const props = tilePropsOf({ ...seed(), member: "goal" }, { goals: GOALS });
    expect(props.ringSize).toBeUndefined();
    const sized = tilePropsOf({ ...seed(), member: "goal", ringSize: "88" }, { goals: GOALS });
    expect(sized.ringSize).toBe(88);
  });

  it("makes the donut's legend rows buttons only when the app gives them an action", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "chart");
    expect(report(view, "Legend you can press")).toContain("with a button role");
    flip(view, "legendActions");
    await settle();
    expect(report(view, "Legend you can press")).toBe("no legend rows act");
    expect(card(view).querySelectorAll(TILE_SELECTORS.legendRow)).toHaveLength(0);
  });

  it("lets a legend row be pressed, and says which one", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "chart");
    const row = card(view).querySelector<HTMLElement>(TILE_SELECTORS.legendRow);
    if (!row) throw new Error("no legend row to press");
    fireEvent.keyDown(row, { key: "Enter" });
    await settle();
    expect(report(view, "Last activation")).toContain(CHART_DATA[0].items[0].label);
  });

  it("names the donut with the dataset and every slice it holds", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "chart");
    expect(report(view, "Named by")).toContain(`${CHART_DATA[0].label}: `);
    for (const item of CHART_DATA[0].items) expect(report(view, "Named by")).toContain(item.label);
  });

  it("shrinks the donut to one dataset, and its counter with it", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "chart");
    expect(report(view, "Live counter")).toContain("/ 2");
    flip(view, "twoDatasets");
    await settle();
    expect(report(view, "Live counter")).not.toContain("/ 2");
    expect(report(view, "Named by")).not.toContain(CHART_DATA[1].label);
  });

  it("mounts the chart's data and series, and asks the browser for a width", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "graph");
    expect(card(view).querySelector(TILE_SELECTORS.chart)).not.toBeNull();
    expect(report(view, "The body is")).toContain("has not measured");
    expect(report(view, "The chart's own legend")).toContain("2 series swatches");
    for (const series of GRAPH_SERIES) expect(card(view).textContent).toContain(series.label);
  });

  it("takes the swatches away with the legend switch", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "graph");
    flip(view, "showLegend");
    await settle();
    expect(report(view, "The chart's own legend")).toBe("no swatches");
    for (const series of GRAPH_SERIES) expect(card(view).textContent).not.toContain(series.label);
  });

  it("trades the axis box for the shorter strip on a sparkline", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "graph");
    const barBox = card(view).querySelector<HTMLElement>(TILE_SELECTORS.chart);
    if (!barBox) throw new Error("no chart box");
    expect(barBox.getAttribute("style") ?? "").toContain("200px");
    await chooseTo(view, "chartType", "sparkline");
    await settle();
    const spark = card(view).querySelector<HTMLElement>(TILE_SELECTORS.chart);
    if (!spark) throw new Error("no sparkline box");
    expect(spark.getAttribute("style") ?? "").toContain("80px");
  });

  it("draws the trace on a canvas and names the state it is showing", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "health");
    expect(card(view).querySelector(TILE_SELECTORS.canvas)).not.toBeNull();
    expect(report(view, "Named by")).toContain("healthy");
    await chooseTo(view, "healthState", "unhealthy");
    await settle();
    expect(report(view, "Named by")).toContain("unhealthy");
  });
});

/* --------------------------------------------------------- the older prop names */

describe("the names StatTile exists to keep working", () => {
  it("offers the older names only for the member that takes them", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    // The base card has no deprecated names to speak of, so the ladder is the
    // tile's own control and appears only while it is mounted.
    expect(hasControl(view, "aliasMode")).toBe(false);
    await mount(view, "tile");
    expect(hasControl(view, "aliasMode")).toBe(true);
    await mount(view, "goal");
    expect(hasControl(view, "aliasMode")).toBe(false);
    await mount(view, "tile");
    expect(hasControl(view, "aliasMode")).toBe(true);
  });

  it("prints the title the deprecated prop carries when only the old names are passed", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "tile");
    await chooseTo(view, "aliasMode", "old");
    await settle();
    expect(hasControl(view, "label")).toBe(false);
    expect(hasControl(view, "oldTitle")).toBe(true);
    await typeInto(view, "oldTitle", "Pods live");
    expect(titleOf(view)).toBe("Pods live");
    expect(report(view, "What the title says")).toBe("Pods live");
  });

  it("lets the modern name win while both are passed", { timeout: 30000 }, async () => {
    const view = open();
    await mount(view, "tile");
    await chooseTo(view, "aliasMode", "both");
    await settle();
    expect(hasControl(view, "label")).toBe(true);
    expect(hasControl(view, "oldTitle")).toBe(true);
    await typeInto(view, "oldTitle", "An older name");
    expect(titleOf(view)).toBe(APP_COPY.label);
  });

  it("leaves the modern controls alone on the base card", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(hasControl(view, "aliasMode")).toBe(false);
    expect(hasControl(view, "oldTitle")).toBe(false);
    expect(hasControl(view, "label")).toBe(true);
  });
});

/* ---------------------------------------------------------------- what it answers */

describe("what the mounted member answers to", () => {
  it("is not a button and not a tab stop until the knobs say so", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(report(view, "In the tab order")).toBe("no");
    expect(card(view).getAttribute("tabindex")).toBeNull();
    fireEvent.keyDown(card(view), { key: "Enter" });
    await settle();
    expect(report(view, "Last activation")).toBe("nothing yet");
  });

  it("makes a clickable one answer Enter and Space the same way it answers a click", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "clickable");
    await settle();
    expect(report(view, "In the tab order")).toContain("Enter and Space");
    fireEvent.keyDown(card(view), { key: "Enter" });
    await settle();
    expect(report(view, "Last activation")).toBe("the tile itself");
    fireEvent.click(card(view));
    await settle();
    expect(report(view, "Last activation")).toBe("the tile itself");
  });

  it("announces the row of the list that was pressed", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "drilldownOn");
    await settle();
    expect(report(view, "The overlay")).toContain("says it can open a dialog");
    fireEvent.click(card(view));
    await waitFor(() => expect(rows().length).toBeGreaterThan(0), { timeout: 4000 });
    expect(report(view, "The overlay")).toContain("it is open");
    // The row wrapper is the animated div; the thing that answers is the button
    // the stage's `onItemClick` put inside it.
    const button = rows()[0]?.querySelector("button");
    if (!button) throw new Error("no row button to press");
    fireEvent.click(button);
    await settle();
    expect(report(view, "Last activation")).toContain("the row");
  });

  it("closes the list on Escape and says it is closed", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "drilldownOn");
    await settle();
    fireEvent.click(card(view));
    await waitFor(() => expect(rows().length).toBeGreaterThan(0), { timeout: 4000 });
    fireEvent.keyDown(document, { key: "Escape" });
    // The card keeps saying it can open a dialog once it has been given one;
    // what changes is that it is no longer saying the dialog is open.
    await waitFor(() => expect(card(view).getAttribute("aria-expanded")).toBe("false"), {
      timeout: 4000,
    });
    await settle();
    expect(report(view, "The overlay")).toContain("says it can open a dialog");
    expect(report(view, "The overlay")).not.toContain("it is open");
  });

  it("puts a progress bar in the tree when the switch asks for one", { timeout: 30000 }, async () => {
    const view = open();
    expect(report(view, "Progress")).toBe("no progress bar in the tree");
    flip(view, "progressOn");
    await settle();
    expect(report(view, "Progress")).toContain("progress bar");
    expect(card(view).querySelector(TILE_SELECTORS.progressbar)).not.toBeNull();
  });

  it("hides the copy behind placeholders while it is loading", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    expect(report(view, "Loader")).toBe("placeholders, hidden from the tree");
    expect(card(view).querySelectorAll(TILE_SELECTORS.pulse).length).toBeGreaterThan(0);
    expect(report(view, "What the title says")).not.toBe(APP_COPY.label);
  });

  it("shows the error the knobs were given instead of the body", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "errorOn");
    await settle();
    expect(card(view).textContent).toBeTruthy();
    expect(report(view, "The figure reads")).not.toBe(String(APP_COPY.value));
  });

  it("reads the same document for the member as for the base card", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    const fromKnobs = tilePropsOf(seed(), {});
    const fromDom = tileFactsOf(root(view));
    expect(fromKnobs.label).toBe(fromDom.title);
    expect(String(fromKnobs.value)).toBe(fromDom.figure);
  });
});
