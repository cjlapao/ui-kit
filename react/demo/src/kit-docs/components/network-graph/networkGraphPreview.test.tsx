/**
 * The Network Graph playground's stage, driven the way a reader drives it: the
 * knobs in the control column, the keyboard on the canvas, a legend row, the four
 * buttons in the zoom pill.
 *
 * Three rules hold here. Every sentence under the frame comes from the same
 * `factsOf` the stage calls, so a readout row cannot repeat a knob back to the
 * reader — what a canvas draws is invisible in a headless browser, and everything
 * this file asserts is DOM the component put around it. The words the chrome
 * prints are compared against the English catalog rather than retyped, so a copy
 * change in `common/i18n` fails this file instead of quietly agreeing with a stale
 * string. And the hint paragraph is compared against `networkGraphHintFor` for the
 * state the knobs actually hold, so the sentence under the controls cannot drift
 * from the knobs while the tests still pass.
 *
 * What this file deliberately does not claim: that a pointer hovering over the
 * canvas lights a node up. Hit-testing needs a box with a size in it, and jsdom
 * gives every element a zero-sized one, so the only honest hover assertions here
 * are the negative ones — and the `data-hovered` attribute itself is guarded in
 * `networkGraphSnippet.test.ts`, where the source is the thing under test.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import NetworkGraphPlayground from "./NetworkGraphPlayground";
import {
  CAPTION_ATTR,
  DEFAULT_COUNT,
  FACT_ATTR,
  HINT_ATTR,
  PANEL_HINT_ATTR,
  NETWORK_KEYLESS,
  NETWORK_KEYS,
  ROOT_ATTR,
  SELECTABLE_IDS,
  STAGE_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  captionOf,
  factRowsOf,
  factsOf,
  nodeLabel,
  type NetworkFacts,
} from "./networkGraphFixture";
import {
  FIELDS,
  GROUPS,
  NETWORK_GRAPH_CONFIG,
  defaultsOf,
  networkGraphCode,
  networkGraphHintFor,
  pathEdgesOf,
} from "./networkGraphPlayground";
import { createEmitter } from "../../shared/playground";
import type {
  PlaygroundField,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { communities } from "./data";
import { networkOf } from "./networkGraphFixture";

afterEach(cleanup);

/*
  The canvas hook asks for a 2D context, a `requestAnimationFrame` and a
  `ResizeObserver`. None of the three matters to what this file reads — all of it
  is DOM around the drawing — so the first is refused, the second is a no-op, and
  the third never fires: the layout stays at the automatic dock side, which is
  what the component itself decides when it cannot measure anything.

  The same hook also re-reads the theme whenever an ancestor's `class` or `style`
  changes, and reads it with `getComputedStyle`. In a browser that is free; in
  jsdom it walks every rule in the document, and inside a playground holding forty
  controls that is the whole cost of mounting the graph. Nothing here asserts a
  colour — the canvas is not even painted — so only the canvas's own computed
  style is answered cheaply; every other element still gets the real thing.
*/
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const realGetComputedStyle = window.getComputedStyle.bind(window);
  const themeStyle = {
    getPropertyValue: () => "",
    color: "rgb(0, 0, 0)",
  } as unknown as CSSStyleDeclaration;
  vi.spyOn(window, "getComputedStyle").mockImplementation((element) =>
    element instanceof HTMLCanvasElement ? themeStyle : realGetComputedStyle(element),
  );
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});

type View = ReturnType<typeof render>;

const settle = async (ms = 20): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

const open = async (): Promise<View> => {
  const view = render(<NetworkGraphPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  await settle();
  return view;
};

const root = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

const stage = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const facts = (view: View): NetworkFacts => factsOf(root(view));

const canvasOf = (view: View): HTMLCanvasElement => {
  const node = stage(view).querySelector<HTMLCanvasElement>("canvas");
  if (!node) throw new Error("the stage has no canvas");
  return node;
};

const row = (view: View, which: string): string =>
  root(view)
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  root(view).querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const hint = (view: View): string =>
  root(view).querySelector<HTMLElement>(`[${HINT_ATTR}]`)?.textContent?.trim() ?? "";

/*
  Two sentences live near the graph and this file keeps them apart: the stage
  prints one fixed line about what a reader is given, and the shell prints the
  page's own sentence under the controls, which has to answer for the knobs the
  reader actually moved. Each is read from the mark its author put on it.
*/
const panelHint = (view: View): string =>
  view.container
    .querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`)
    ?.textContent?.trim() ?? "";

/** The percentage the zoom pill prints, as a number this file can compare. */
const zoomPercent = (view: View): number => {
  const shown = facts(view).zoom;
  if (!/%$/.test(shown)) throw new Error("the pill prints no zoom");
  return Number(shown.replace("%", ""));
};

const logLines = (view: View): string[] =>
  Array.from(root(view).querySelectorAll("li")).map((node) =>
    (node.textContent ?? "").trim(),
  );

const NG = (
  (EN_KIT_CATALOG as unknown as Record<string, unknown>).kit as Record<string, unknown>
).networkGraph as Record<string, string>;

/** The catalog's own sentence, with the kit's own `{params}` filled in. */
const t = (key: string, params?: Record<string, string | number>): string => {
  const template = NG[key];
  if (typeof template !== "string") throw new Error(`no kit.networkGraph.${key}`);
  return Object.entries(params ?? {}).reduce<string>(
    (text, [name, value]) => text.split(`{${name}}`).join(String(value)),
    template,
  );
};

/** Undirected neighbour count, the way the model builds it: known ends, deduped. */
const degreeOf = (count: number, id: string): number => {
  const { nodes, edges } = networkOf(count);
  const known = new Set(nodes.map((node) => node.id));
  const neighbours = new Set<string>();
  for (const edge of edges) {
    if (!known.has(edge.source) || !known.has(edge.target)) continue;
    if (edge.source === id) neighbours.add(edge.target);
    if (edge.target === id) neighbours.add(edge.source);
  }
  return neighbours.size;
};

const nodesVisibleIn = (line: string): number => {
  const match = /^(\d+) nodes/.exec(line);
  return match ? Number(match[1]) : NaN;
};

/* ------------------------------------------------------------------ controls */

const field = (id: string): PlaygroundField => {
  const found = NETWORK_GRAPH_CONFIG.fields.find((each) => each.id === id);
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

const flip = async (view: View, id: string): Promise<void> => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
  await settle();
};

const chooseTo = async (view: View, id: string, value: string): Promise<void> => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value } });
    await settle();
    return;
  }
  const option = optionsOf(picked).find((each) => each.value === value);
  if (!option) throw new Error(`no option ${value} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
  await settle();
};

const typeInto = async (view: View, id: string, value: string): Promise<void> => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!input) throw new Error(`${id} has no input`);
  fireEvent.change(input, { target: { value } });
  await settle();
};

const hasControl = (view: View, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

/** The state the knobs hold, for comparing the hint against the builder's own. */
const mirror = (overrides: PlaygroundState = {}): PlaygroundState => ({
  ...defaultsOf(),
  ...overrides,
});

const press = async (view: View, key: string): Promise<void> => {
  fireEvent.keyDown(canvasOf(view), { key });
  await settle();
};

const legendBoxes = (view: View): HTMLInputElement[] => {
  const boxes = Array.from(
    stage(view).querySelectorAll<HTMLInputElement>('fieldset input[type="checkbox"]'),
  );
  if (boxes.length < 2) throw new Error("the legend has no rows");
  return boxes;
};

const pillButtons = (view: View): HTMLButtonElement[] => {
  const pill = stage(view).querySelector<HTMLDivElement>(
    "div.absolute.bottom-3.right-3",
  );
  if (!pill) throw new Error("no zoom pill");
  return Array.from(pill.querySelectorAll("button"));
};

/* -------------------------------------------------------------------- facts */

describe("network graph stage facts", () => {
  it("keeps the frame the page has always given the graph", async () => {
    const view = await open();
    expect(stage(view).className).toContain(STAGE_CLASS);
    expect(stage(view).className).toContain("min-h-[36rem]");
    // The component's own canvas, not a skeleton and not a placeholder.
    expect(canvasOf(view)).toBeTruthy();
    expect(root(view).textContent).toContain(STAGE_HINT);
  });

  it("makes the canvas a tab stop named by the catalog, twice", async () => {
    const view = await open();
    const next = facts(view);
    expect(next.canvas).toBe(true);
    expect(next.role).toBe("application");
    expect(next.tabIndex).toBe("0");
    expect(next.name).toBe(t("name"));
    expect(next.roleDescription).toBe(next.name);
  });

  it("names the canvas with the caller's words, but not its role", async () => {
    const view = await open();
    await typeInto(view, "ariaLabel", "Service topology");
    const next = facts(view);
    expect(next.name).toBe("Service topology");
    // The role description is the kit's own line, printed whatever the caller
    // says: no prop reaches it, so a rename stops at the label.
    expect(next.roleDescription).toBe(t("name"));
  });

  it("points the canvas at the instruction sentence it renders itself", async () => {
    const view = await open();
    const next = facts(view);
    expect(next.describedBy).not.toBe("");
    expect(next.description).toBe(t("instructions"));
    expect(row(view, "Described by")).toBe(next.description);
    // The id the canvas points at is a paragraph the component rendered itself.
    const target = root(view).querySelector<HTMLElement>(
      `#${CSS.escape(next.describedBy.split(/\s+/)[0] ?? "")}`,
    );
    expect(target?.tagName).toBe("P");
    expect(target?.textContent ?? "").toBe(t("instructions"));
  });

  it("says the totals in the one polite line while nothing is focused", async () => {
    const view = await open();
    const edges = networkOf(DEFAULT_COUNT).edges.length;
    expect(facts(view).live).toBe(t("summary", { nodes: DEFAULT_COUNT, edges }));
    expect(row(view, "Announced")).toBe(t("summary", { nodes: DEFAULT_COUNT, edges }));
  });

  it("announces the node and its degree once an arrow focuses it", async () => {
    const view = await open();
    await press(view, "ArrowRight");
    expect(facts(view).live).toBe(
      t("nodeStatus", {
        label: nodeLabel("node-0"),
        count: degreeOf(DEFAULT_COUNT, "node-0"),
      }),
    );
  });

  it("walks the declared order and wraps at the end", async () => {
    const view = await open();
    await press(view, "ArrowRight");
    await press(view, "ArrowRight");
    expect(facts(view).live).toContain(nodeLabel("node-1"));
    await press(view, "ArrowLeft");
    expect(facts(view).live).toContain(nodeLabel("node-0"));
  });

  it("leaves the announcement alone while the graph is locked", async () => {
    const view = await open();
    await flip(view, "disabled");
    const next = facts(view);
    expect(next.tabIndex).toBe("-1");
    expect(next.disabled).toBe("true");
    await press(view, "ArrowRight");
    expect(facts(view).live).toBe(next.live);
  });

  it("hides the chrome behind the skeleton while it loads", async () => {
    const view = await open();
    await flip(view, "loading");
    const next = facts(view);
    expect(next.skeleton).toBe(true);
    expect(next.loading).toBe(t("loading"));
    expect(next.canvas).toBe(false);
    expect(next.controls).toEqual([]);
    expect(caption(view)).toBe(captionOf(next));
  });

  it("refuses the keyboard while it loads", async () => {
    const view = await open();
    await flip(view, "loading");
    expect(facts(view).busy).toBe("true");
  });
});

/* ------------------------------------------------------------------- legend */

describe("network graph legend", () => {
  it("is a real fieldset whose rows are the declared communities", async () => {
    const view = await open();
    const next = facts(view);
    expect(next.legendTitle).toBe(t("communities"));
    expect(next.legendRows.map((each) => each.label)).toEqual(
      communities.map((each) => each.label),
    );
    const perGroup = communities.map(
      (each) => networkOf(DEFAULT_COUNT).nodes.filter((n) => n.community === each.id).length,
    );
    expect(next.legendRows.map((each) => each.count)).toEqual(
      perGroup.map((count) => String(count)),
    );
    for (const each of next.legendRows) {
      expect(each.checked).toBe(true);
      expect(each.mixed).toBe(false);
    }
  });

  it("keeps the count out of the checkbox's name", async () => {
    const view = await open();
    const boxes = legendBoxes(view);
    const named = (boxes[1].closest("label")?.textContent ?? "").replace(/\s+/g, " ").trim();
    expect(named).toBe(communities[0].label);
    expect(named).not.toMatch(/\d/);
  });

  it("takes a community out of the graph and calls the callback", async () => {
    const view = await open();
    const before = facts(view).live;
    const hidden = communities[0];
    const removed = networkOf(DEFAULT_COUNT).nodes.filter(
      (node) => node.community === hidden.id,
    ).length;
    fireEvent.click(legendBoxes(view)[1]);
    await settle();
    const next = facts(view);
    expect(next.legendRows[0].checked).toBe(false);
    expect(nodesVisibleIn(next.live)).toBe(DEFAULT_COUNT - removed);
    expect(next.live).not.toBe(before);
    expect(next.selectAll.mixed).toBe(true);
    expect(logLines(view)).toContain(`Communities: ${communities.length - 1}`);
  });

  it("mixes the head checkbox, then offers Select all from the empty state", async () => {
    const view = await open();
    const boxes = legendBoxes(view);
    for (let index = 1; index < boxes.length; index += 1) {
      fireEvent.click(boxes[index]);
      await settle();
    }
    const next = facts(view);
    expect(next.empty.shown).toBe(true);
    expect(next.empty.title).toBe(t("empty"));
    expect(next.empty.subtitle).toBe(t("emptySubtitle"));
    expect(next.empty.action).toBe(t("selectAll"));
    // Nothing visible means no legend at all — which is why the empty state
    // carries the only way back.
    expect(next.legendTitle).toBe("");
    const again = Array.from(root(view).querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === t("selectAll"),
    );
    if (!again) throw new Error("the empty state has no Select all");
    fireEvent.click(again);
    await settle();
    expect(facts(view).empty.shown).toBe(false);
    expect(facts(view).legendRows.length).toBe(communities.length);
  });

  it("draws no legend at all when the legend knob is off", async () => {
    const view = await open();
    await flip(view, "legend");
    const next = facts(view);
    expect(next.legendTitle).toBe("");
    expect(next.legendRows).toEqual([]);
  });
});

/* -------------------------------------------------------------------- dock */

describe("network graph inspector dock", () => {
  it("is present but unreachable until something is selected", async () => {
    const view = await open();
    await flip(view, "inspector");
    const next = facts(view);
    expect(next.inspector.present).toBe(true);
    expect(next.inspector.hidden).toBe("true");
    expect(next.inspector.inert).toBe("inert");
    expect(next.inspector.name).toBe("");
  });

  it("opens on the selection the canvas itself made", async () => {
    const view = await open();
    await flip(view, "inspector");
    await press(view, "ArrowRight");
    await press(view, "Enter");
    const next = facts(view);
    expect(next.inspector.hidden).toBe("");
    expect(next.inspector.inert).toBe("");
    expect(next.inspector.name).toBe(nodeLabel("node-0"));
    expect(next.inspector.eyebrow).toBe(t("inspector"));
    expect(next.inspector.rows.map((each) => each.term)).toContain(t("nodeId"));
    expect(next.inspector.rows.find((each) => each.term === t("nodeId"))?.value).toBe(
      "node-0",
    );
    expect(next.inspector.rows.map((each) => each.term)).toContain(t("connections"));
    expect(next.inspector.rows.find((each) => each.term === t("connections"))?.value).toBe(
      String(degreeOf(DEFAULT_COUNT, "node-0")),
    );
    expect(next.inspector.actions).toEqual([t("centerOnNode"), t("close")]);
    expect(logLines(view)[0]).toBe(`Selected: ${nodeLabel("node-0")}`);
  });

  it("escapes out of the dock and back to the totals", async () => {
    const view = await open();
    await flip(view, "inspector");
    await press(view, "ArrowRight");
    await press(view, "Enter");
    expect(facts(view).inspector.inert).toBe("");
    await press(view, "Escape");
    const next = facts(view);
    expect(next.inspector.inert).toBe("inert");
    expect(next.inspector.hidden).toBe("true");
    expect(next.live).toBe(t("summary", { nodes: DEFAULT_COUNT, edges: networkOf(DEFAULT_COUNT).edges.length }));
  });

  it("names the neighbours it lists, and the scroll area holding them", async () => {
    const view = await open();
    await flip(view, "inspector");
    await chooseTo(view, "selected", SELECTABLE_IDS[1]);
    const next = facts(view);
    expect(next.inspector.name).toBe(nodeLabel(SELECTABLE_IDS[1]));
    const { edges } = networkOf(DEFAULT_COUNT);
    const expected = edges
      .filter(
        (edge) =>
          edge.source === SELECTABLE_IDS[1] || edge.target === SELECTABLE_IDS[1],
      )
      .map((edge) =>
        edge.source === SELECTABLE_IDS[1] ? edge.target : edge.source,
      )
      .map((id) => nodeLabel(id))
      .sort();
    expect(next.inspector.neighbours.slice().sort()).toEqual(expected);
    // One scroll area for the whole dock — the neighbour rows live inside it.
    expect(
      stage(view).querySelector('[data-slot="scrollarea-viewport"] .cj-network-graph__neighbors'),
    ).toBeTruthy();
  });

  it("swaps the dock's body for the page's own when asked", async () => {
    const view = await open();
    await flip(view, "inspector");
    await flip(view, "customBody");
    await chooseTo(view, "selected", SELECTABLE_IDS[2]);
    const text = stage(view).textContent ?? "";
    expect(text).toContain("Custom body");
    expect(text).toContain(SELECTABLE_IDS[2]);
  });

  it("retitles the dock without touching the node's own name", async () => {
    const view = await open();
    await flip(view, "inspector");
    await chooseTo(view, "selected", SELECTABLE_IDS[0]);
    await typeInto(view, "inspectorTitle", "Selected service");
    const next = facts(view);
    expect(next.inspector.eyebrow).toBe("Selected service");
    expect(next.inspector.name).toBe(nodeLabel(SELECTABLE_IDS[0]));
  });
});

/* -------------------------------------------------------------------- pill */

describe("network graph zoom pill", () => {
  it("names its four buttons and prints the zoom beside them", async () => {
    const view = await open();
    const next = facts(view);
    // Four buttons, in the order the component lays them out. The zoom itself is
    // not a fifth button but a labelled span, which is why it is missing here and
    // read on its own below.
    expect(next.controls).toEqual([t("fit"), t("zoomOut"), t("zoomIn"), t("reset")]);
    const pill = stage(view).querySelector<HTMLDivElement>(
      "div.absolute.bottom-3.right-3",
    );
    if (!pill) throw new Error("no zoom pill");
    const readout = pill.querySelector<HTMLElement>(`[aria-label="${t("zoom")}"]`);
    if (!readout) throw new Error("the pill prints no zoom");
    expect(readout.textContent?.trim()).toBe(next.zoom);
    expect(next.zoom).toMatch(/^\d+%$/);
  });

  /*
    A canvas jsdom never laid out has no size, so `fit` lands the view on the
    model's own floor and the absolute percentage means nothing here. What those
    two buttons owe the reader is a direction and a callback that agrees with the
    pill, and that is what is checked.
  */
  it("moves the zoom out and back from the two buttons", async () => {
    const view = await open();
    const before = zoomPercent(view);
    fireEvent.click(pillButtons(view)[2]);
    await settle();
    const wider = zoomPercent(view);
    expect(wider).toBeGreaterThan(before);
    expect(logLines(view)).toContain(`Viewport: ${wider}%`);
    fireEvent.click(pillButtons(view)[1]);
    await settle();
    const narrower = zoomPercent(view);
    expect(narrower).toBeLessThan(wider);
    expect(logLines(view)).toContain(`Viewport: ${narrower}%`);
  });

  it("clears the selection when Reset is pressed", async () => {
    const view = await open();
    await flip(view, "inspector");
    await press(view, "ArrowRight");
    await press(view, "Enter");
    expect(facts(view).inspector.inert).toBe("");
    const reset = pillButtons(view).find(
      (node) => (node.querySelector(".sr-only")?.textContent ?? "").trim() === t("reset"),
    );
    if (!reset) throw new Error("no reset button");
    fireEvent.click(reset);
    await settle();
    expect(facts(view).inspector.inert).toBe("inert");
    expect(facts(view).live).toBe(
      t("summary", { nodes: DEFAULT_COUNT, edges: networkOf(DEFAULT_COUNT).edges.length }),
    );
  });

  it("takes the whole pill away with the controls knob", async () => {
    const view = await open();
    await flip(view, "showControls");
    const next = facts(view);
    expect(next.controls).toEqual([]);
    expect(next.zoom).toBe("");
    expect(next.search.label).toBe("");
  });

  it("labels the find-a-node field with the catalog, as both label and placeholder", async () => {
    const view = await open();
    const next = facts(view);
    expect(next.search.label).toBe(t("findNode"));
    expect(next.search.placeholder).toBe(t("findNode"));
  });
});

/* ------------------------------------------------------------------ states */

describe("network graph knobs", () => {
  it("hands the empty state over to the caller's own sentence", async () => {
    const view = await open();
    await flip(view, "empty");
    let next = facts(view);
    expect(next.empty.shown).toBe(true);
    expect(next.empty.title).toBe(t("empty"));
    // A graph with no nodes at all has nothing to bring back, so no button.
    expect(next.empty.action).toBe("");
    await typeInto(view, "emptyMessage", "Nothing to plot here");
    next = facts(view);
    expect(next.empty.title).toBe("");
    expect(next.empty.subtitle).toBe("");
    expect(next.empty.action).toBe("");
    expect(stage(view).textContent).toContain("Nothing to plot here");
  });

  it("keeps the empty state's button when communities are hidden instead", async () => {
    const view = await open();
    const boxes = legendBoxes(view);
    for (let index = 1; index < boxes.length; index += 1) fireEvent.click(boxes[index]);
    await settle();
    expect(facts(view).empty.action).toBe(t("selectAll"));
  });

  it("mirrors the hint paragraph against the builder's own sentence", async () => {
    const view = await open();
    // Two sentences, two authors: the stage's own line never moves, the shell's
    // under the controls answers for whatever the knobs hold.
    expect(hint(view)).toBe(STAGE_HINT);
    expect(panelHint(view)).toBe(networkGraphHintFor(mirror()));
    await flip(view, "loading");
    expect(panelHint(view)).toBe(networkGraphHintFor(mirror({ loading: true })));
    await flip(view, "loading");
    await flip(view, "showControls");
    expect(panelHint(view)).toBe(networkGraphHintFor(mirror({ showControls: false })));
    await flip(view, "showControls");
    await flip(view, "hoverHighlight");
    expect(panelHint(view)).toBe(networkGraphHintFor(mirror({ hoverHighlight: false })));
    await flip(view, "hoverHighlight");
    await typeInto(view, "ariaLabel", "Service topology");
    expect(panelHint(view)).toBe(
      networkGraphHintFor(mirror({ ariaLabel: "Service topology" })),
    );
  });

  it("shows the graph's own totals to the reader in the readout", async () => {
    const view = await open();
    const next = facts(view);
    const rows = factRowsOf(next).map((each) => each.label);
    expect(rows).toEqual([
      "Tab stop",
      "Named as",
      "Role it is given",
      "Described by",
      "Announced",
      "Legend",
      "Zoom pill",
      "Find a node",
      "Inspector",
    ]);
    expect(row(view, "Legend")).toBe(
      `${t("communities")}: all on, ${communities.length} of ${communities.length} visible`,
    );
    expect(row(view, "Inspector")).toBe("not asked for");
    expect(row(view, "Zoom pill")).toBe(
      `${next.controls.join(", ")} — at ${next.zoom}`,
    );
  });

  it("hands the model's own bounds to the number fields", async () => {
    const view = await open();
    await flip(view, "inspector");
    const height = holder(view, "height").querySelector<HTMLInputElement>("input");
    if (!height) throw new Error("height has no input");
    // The component clamps the height to at least 160 and the dock column to
    // 180–480; the controls refuse the numbers outside those bounds instead of
    // letting a reader set a knob the component would silently ignore.
    expect(height.getAttribute("min")).toBe("160");
    const width = holder(view, "inspectorWidth").querySelector<HTMLInputElement>("input");
    if (!width) throw new Error("inspectorWidth has no input");
    expect(width.getAttribute("min")).toBe("180");
    expect(width.getAttribute("max")).toBe("900");
  });

  it("hides the knobs that have nothing to change", async () => {
    const view = await open();
    expect(hasControl(view, "glassOpacity")).toBe(false);
    await chooseTo(view, "variant", "glass");
    expect(hasControl(view, "glassOpacity")).toBe(true);
    expect(hasControl(view, "vibrancy")).toBe(true);

    expect(hasControl(view, "emptyMessage")).toBe(false);
    await flip(view, "loading");
    expect(hasControl(view, "empty")).toBe(false);
    await flip(view, "loading");
    await flip(view, "empty");
    expect(hasControl(view, "emptyMessage")).toBe(true);
    await flip(view, "empty");

    // The trace knob retires only when there is no graph to trace. Every size the
    // page offers has a real route from the first node it can name to the last,
    // so the knob is never offering a highlight that comes out empty — checked
    // against the generator, not against a cutoff this file invented.
    for (const size of ["60", "180", "2000"]) {
      await chooseTo(view, "count", size);
      expect(hasControl(view, "path")).toBe(true);
      expect(pathEdgesOf(Number(size)).length).toBeGreaterThan(0);
    }
    await chooseTo(view, "count", String(DEFAULT_COUNT));
    await flip(view, "empty");
    expect(hasControl(view, "path")).toBe(false);
    await flip(view, "empty");

    expect(hasControl(view, "autoCenterSelected")).toBe(true);
    await flip(view, "autoRevealSelected");
    expect(hasControl(view, "autoCenterSelected")).toBe(false);

    expect(hasControl(view, "gridShimmer")).toBe(true);
    await chooseTo(view, "gridPattern", "grid");
    expect(hasControl(view, "gridShimmer")).toBe(false);
  });

  it("prints the grid the way the model reads it", async () => {
    // The Code view is an editor, not a block this file can scrape, so the
    // printed source is asked of the builder the pane itself calls — with the
    // state a knob leaves behind, which is what the pane would print.
    const printed = (overrides: PlaygroundState): string => {
      const next = mirror(overrides);
      return networkGraphCode({
        state: next,
        h: createEmitter(NETWORK_GRAPH_CONFIG, next),
      });
    };
    // The component's own lattice is a dot grid with no sweep, so a snippet at the
    // defaults says nothing about it: the attribute appears only once a knob asks
    // for something the component would not have done.
    expect(printed({})).not.toContain("grid=");
    expect(printed({ gridOn: false })).toContain("grid={false}");
    expect(printed({ gridPattern: "grid" })).toContain(
      'grid={{ pattern: "grid", shimmer: false }}',
    );
    expect(printed({ gridShimmer: true })).toContain(
      'grid={{ pattern: "dots", shimmer: true }}',
    );
  });

  it("says nothing in the control column that cites a file", async () => {
    const view = await open();
    for (const each of FIELDS) {
      expect(hasCitation(each.label)).toBe(false);
      if (each.kind === "text" && each.placeholder !== undefined) {
        expect(hasCitation(each.placeholder)).toBe(false);
      }
      for (const option of optionsOf(each)) {
        expect(hasCitation(option.label)).toBe(false);
      }
    }
    for (const group of GROUPS) expect(hasCitation(group.title)).toBe(false);
    expect(hasCitation(STAGE_HINT)).toBe(false);
    for (const each of factRowsOf(facts(view))) {
      expect(hasCitation(each.label)).toBe(false);
    }
    for (const binding of [...NETWORK_KEYS, ...NETWORK_KEYLESS]) {
      expect(hasCitation(binding.keys.join(" "))).toBe(false);
    }
  });
});
