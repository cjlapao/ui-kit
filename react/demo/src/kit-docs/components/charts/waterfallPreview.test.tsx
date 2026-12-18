/**
 * Guards for the Waterfall stage.
 *
 * Every claim here is read out of what the kit painted into jsdom — the `g[data-chart-series]` groups,
 * the rects and lines and texts inside them, the HTML the legend and the card put over the plot, and the
 * nine sentences the stage writes after measuring those and nothing else — or out of the fixture's
 * restatement of the kit's own engine. The arithmetic is therefore checked twice: against the document
 * and against the mirror of `computeWaterfallSteps`, so a change to the kit's maths fails here instead of
 * quietly making a caption wrong.
 *
 * jsdom shapes the rest: no layout, so the plot keeps the kit's 800-px fallback width and only the height
 * the caller named moves; the pointer is put on the plot by handing the image a rectangle; and the
 * entrance runs on a clock jsdom does not advance far, which is why nearly every test starts from
 * `still()` — the stage with `animation={false}` — and the entrance tests are the deliberate exception.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { WaterfallChartPlayground } from "./WaterfallChartPlayground";
import type { PlaygroundState } from "../../shared/playground/schema";
import {
  WATERFALL_CONFIG,
  WATERFALL_FIELDS,
  WATERFALL_FIELD_IDS,
  WATERFALL_FILENAME,
  WATERFALL_GROUPS,
  bridgeOptionsOf,
  paintedRowsOf,
} from "./waterfallPlayground";
import {
  ACCESSOR_COLOUR,
  BAR_NAME,
  BAR_REPORT_ATTR,
  BRIDGE_REPORT_ATTR,
  CALLER_DOWN,
  CALLER_TOTAL,
  CALLER_UP,
  CARD_REPORT_ATTR,
  CHART_SUBTITLE,
  CHART_TITLE,
  CONNECTOR_DASH,
  CONNECTOR_REPORT_ATTR,
  DEFAULT_DOWN,
  DEFAULT_TOTAL,
  DEFAULT_UP,
  EMPTY_TEXT,
  ENTRANCE_REPORT_ATTR,
  HINT_ARIA,
  HINT_AXES_OFF,
  HINT_CONNECTORS,
  HINT_EMPTY,
  HINT_GUEST,
  HINT_HORIZONTAL,
  HINT_LEAD,
  HINT_LOADER,
  HINT_NO_LABELS,
  HINT_SECOND,
  HINT_STATIC_COLOUR,
  HINT_UNNAMED,
  HINT_ZERO,
  LABEL_REPORT_ATTR,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  LOADER_REPORT_ATTR,
  PALETTE_FIRST,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  SERIES_GROUP_SELECTOR,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  STATIC_COLOUR,
  barColourOf,
  barsOf,
  cardReading,
  chipsOf,
  connectorsOf,
  defaultLabelOf,
  fitOf,
  groupOpacityOf,
  groupPointerEventsOf,
  kindsOf,
  labelsOf,
  layerRectsOf,
  pixelOfValue,
  rowsOf,
  runningLevelOf,
  stepsOf,
  type PaintedBar,
} from "./waterfallFixture";

afterEach(cleanup);

beforeAll(() => {
  globalThis.Path2D = class {
    constructor(public d?: string) {}
  } as unknown as typeof Path2D;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy(
      {},
      {
        get: (_target, prop) =>
          prop === "measureText"
            ? () => ({ width: 10 })
            : prop === "createLinearGradient"
              ? () => ({ addColorStop: () => {} })
              : () => {},
        set: () => true,
      },
    ) as unknown as CanvasRenderingContext2D,
  );
  const error = console.error;
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const text = String(args[0] ?? "");
    if (text.includes("series-") || text.includes("render method")) return;
    error(...args);
  });
});

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 30));
    });
  }
};

/** The panel keeps two groups collapsed, so opening means clicking until the last control arrives. */
const open = async (): Promise<View> => {
  const view = render(<WaterfallChartPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "duration")) break;
  }
  return view;
};

/** The stage with the kit's own entrance switched off: the only way to measure a finished bar. */
const still = async (): Promise<View> => {
  const view = await open();
  flip(view, "animate");
  await settle();
  return view;
};

/** The stage as it arrives, with the clock running. */
const arriving = async (): Promise<View> => open();

// ── Pieces of the stage ──────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const plot = (view: View): Element | null => stage(view).querySelector(PLOT_SELECTOR);

const report = (view: View, attribute: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no report under ${attribute}`);
  return (node.textContent ?? "").trim();
};

const plotReport = (view: View): string => report(view, PLOT_REPORT_ATTR);
const bridgeReport = (view: View): string => report(view, BRIDGE_REPORT_ATTR);
const barReport = (view: View): string => report(view, BAR_REPORT_ATTR);
const labelReport = (view: View): string => report(view, LABEL_REPORT_ATTR);
const connectorReport = (view: View): string => report(view, CONNECTOR_REPORT_ATTR);
const cardReport = (view: View): string => report(view, CARD_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const entranceReport = (view: View): string => report(view, ENTRANCE_REPORT_ATTR);
const loaderReport = (view: View): string => report(view, LOADER_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

/**
 * The panel has two faces and only one of them is live at a time, so reading the source means asking for
 * it by name and asking for the picture back afterwards.
 */
const face = async (view: View, wanted: "Code" | "Preview"): Promise<string> => {
  const toggle = view.container.querySelector('[aria-label="Playground view"]');
  const button = Array.from(toggle?.querySelectorAll("button") ?? []).find(
    (each) => (each.textContent ?? "").trim() === wanted,
  );
  if (!button) throw new Error(`no "${wanted}" face to switch to`);
  fireEvent.click(button);
  await settle(1);
  if (wanted === "Preview") return "";
  return Array.from(view.container.querySelectorAll("pre, code"))
    .map((node) => node.textContent ?? "")
    .join("\n");
};

const group = (view: View): Element | null =>
  stage(view).querySelector(SERIES_GROUP_SELECTOR);

const groups = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll(SERIES_GROUP_SELECTOR));

const bars = (view: View): PaintedBar[] => barsOf(group(view));

const connectors = (view: View) => connectorsOf(group(view));

const figures = (view: View) => labelsOf(group(view));

const layersPainted = (view: View) => layerRectsOf(group(view));

const chips = (view: View) => chipsOf(stage(view));

const card = (view: View) => cardReading(stage(view));

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

const hoverRect = (view: View): Element | null =>
  stage(view).querySelector("rect[fill='transparent']");

const skeleton = (view: View): Element | null =>
  stage(view).querySelector(SKELETON_SELECTOR);

const overlay = (view: View): Element | null => stage(view).querySelector("[role='status']");

const axesPainted = (view: View): Element[] =>
  Array.from(
    stage(view).querySelectorAll(
      '[data-chart-feature="xaxis"], [data-chart-feature^="yaxis"]',
    ),
  );

const wordsIn = (view: View, wanted: string): boolean =>
  Array.from(stage(view).querySelectorAll("p, div, span, text")).some(
    (node) => (node.textContent ?? "").trim() === wanted && node.children.length === 0,
  );

const busy = (view: View): string =>
  stage(view)
    .querySelector("[aria-busy]")
    ?.getAttribute("aria-busy") ?? "";

/** What the panel holds before a test moves a lever. */
const baseState = (): PlaygroundState =>
  Object.fromEntries(WATERFALL_FIELDS.map((field) => [field.id, field.default])) as PlaygroundState;

/**
 * The engine's own answer for the bridge a test says it is looking at. The test names what it changed
 * and the assertions then check the painted document against this mirror, so a change to the kit's
 * arithmetic fails here rather than quietly making a caption wrong.
 */
const mirror = (changes: Record<string, string | number | boolean> = {}) => {
  const state = { ...baseState(), ...changes } as PlaygroundState;
  const rows = paintedRowsOf(state);
  const steps = stepsOf(rows, bridgeOptionsOf(state));
  return { rows, steps, kinds: kindsOf(steps) };
};

const fitFor = (view: View, changes: Record<string, string | number | boolean> = {}): ReturnType<
  typeof fitOf
> => fitOf(bars(view), mirror(changes).steps, false);

/**
 * Put the pointer at a point of the kit's own space. The image is handed a rectangle first because the
 * root measures the pointer against it and jsdom gives every element a zero one.
 */
const aimAt = async (view: View, x: number, y: number): Promise<void> => {
  const image = plot(view);
  const rect = hoverRect(view);
  if (!image || !rect) throw new Error("nothing to catch the pointer");
  const width = Number(image.getAttribute("width") ?? "800");
  const height = Number(image.getAttribute("height") ?? "400");
  Object.defineProperty(image, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      right: width,
      bottom: height,
      width,
      height,
      x: 0,
      y: 0,
    }),
  });
  fireEvent.pointerMove(rect, { clientX: x, clientY: y });
  await settle(1);
};

const aimAtBar = async (view: View, index: number): Promise<void> => {
  const bar = bars(view)[index];
  if (!bar) throw new Error(`no bar at ${index}`);
  await aimAt(view, bar.x + bar.width / 2, bar.y + Math.max(bar.height / 2, 1));
};

// ── The controls ─────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = WATERFALL_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const numberFieldOf = (id: string) => {
  const field = fieldOf(id);
  if (field.kind !== "number") throw new Error(`"${id}" is not a number field`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const candidate = node.parentElement;
    if (candidate) seen.add(candidate);
  }
  return Array.from(seen);
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const candidate = labelBoxes(view, fieldOf(id).label).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!candidate) throw new Error(`no control labelled "${fieldOf(id).label}"`);
  return candidate;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  const option =
    field.kind === "choice"
      ? (field.options ?? []).find((each) => each.value === wanted)
      : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted ||
        (each.textContent ?? "").trim() === option.label,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: found.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === String(option.label ?? option.value),
  );
  if (!button) throw new Error(`"${wanted}" is not a button of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id);
  const toggle =
    node.querySelector<HTMLElement>('[role="switch"]') ??
    node.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id).querySelector("input");
  if (!node) throw new Error(`"${id}" has no box to type into`);
  fireEvent.change(node, { target: { value } });
};

const written = async (view: View, id: string, value: string): Promise<void> => {
  typeInto(view, id, value);
  await settle();
};

const changed = async (view: View, id: string, wanted: string): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const thrown = async (view: View, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

// ── The panel ────────────────────────────────────────────────────────────────

describe("the panel", () => {
  it("mounts a stage the tests can find and a plot the kit painted itself", async () => {
    const view = await still();
    expect(stage(view).getAttribute(STAGE_ATTR)).toBe("true");
    expect(plot(view)?.tagName.toLowerCase()).toBe("svg");
    expect(bars(view)).toHaveLength(8);
    expect(groups(view)).toHaveLength(1);
  });

  it("writes all nine sentences from what it found rather than from what was asked for", async () => {
    const view = await still();
    const sentences = [
      plotReport,
      bridgeReport,
      barReport,
      labelReport,
      connectorReport,
      cardReport,
      legendReport,
      entranceReport,
      loaderReport,
    ].map((read) => read(view));
    for (const sentence of sentences) expect(sentence.length).toBeGreaterThan(20);
    for (const seed of [
      "what the box is",
      "how the steps add up",
      "what was painted",
      "what the figures say",
      "what joins the steps",
      "what the card says",
      "what the chips are",
      "how the bridge arrived",
      "what the loader does",
    ]) {
      expect(sentences.some((sentence) => sentence === seed)).toBe(false);
    }
  });

  it("offers every one of the thirty levers once the collapsed groups are opened", async () => {
    const view = await open();
    // One lever only exists while the loader is on, so the switch goes before the sweep.
    await thrown(view, "loading");
    expect(WATERFALL_FIELD_IDS.length).toBe(29);
    for (const id of WATERFALL_FIELD_IDS) expect(has(view, id)).toBe(true);
  });

  it("opens the two groups about the bridge and the box and leaves the rest to be asked for", async () => {
    const view = render(<WaterfallChartPlayground />);
    await settle(2);
    const headers = Array.from(
      view.container.querySelectorAll('[role="group"][aria-label="Playground options"] [role="button"]'),
    );
    const openOf = (title: string): boolean => {
      const header = headers.find((node) => (node.textContent ?? "").includes(title));
      if (!header) throw new Error(`no header titled "${title}"`);
      return header.getAttribute("aria-expanded") === "true";
    };
    // A closed group keeps its controls in the document, so only the header says which is which.
    expect(WATERFALL_GROUPS).toHaveLength(4);
    for (const group of WATERFALL_GROUPS) {
      expect(openOf(group.title)).toBe(group.defaultOpen === true);
    }
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (!expand) throw new Error("the controls column has no way to open everything");
    fireEvent.click(expand);
    await settle(2);
    for (const group of WATERFALL_GROUPS) expect(openOf(group.title)).toBe(true);
    expect(has(view, "duration")).toBe(true);
  });

  it("keeps citations and line numbers out of everything the reader is asked to read", async () => {
    const view = await still();
    await thrown(view, "loading");
    const read = [
      hint(view),
      plotReport(view),
      bridgeReport(view),
      barReport(view),
      labelReport(view),
      connectorReport(view),
      cardReport(view),
      legendReport(view),
      entranceReport(view),
      loaderReport(view),
      ...chips(view).map((chip) => chip.name),
      ...WATERFALL_FIELDS.map((field) => field.label),
      ...WATERFALL_GROUPS.map((group) => group.title),
      ...WATERFALL_FIELDS.flatMap((field) =>
        field.kind === "choice" ? (field.options ?? []).map((option) => option.label) : [],
      ),
      ...WATERFALL_FIELDS.map((field) =>
        field.kind === "text" ? field.placeholder ?? "" : "",
      ),
    ];
    for (const line of read) expect(hasCitation(line)).toBe(false);
  });

  it("says what a bridge is before it says anything about a control", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_LEAD);
    expect(hint(view)).toContain("running total");
  });

  it("switches to the source and back without losing the bridge it was painting", async () => {
    const view = await still();
    const code = await face(view, "Code");
    expect(view.container.textContent ?? "").toContain(WATERFALL_FILENAME);
    expect(code).toContain("<Chart.Waterfall");
    expect(code).toContain('data={rows}');
    expect(code.startsWith('import { Chart } from "@cjlapao/ui-kit";')).toBe(true);
    await face(view, "Preview");
    expect(bars(view)).toHaveLength(8);
  });
});

// ── The bridge, from the rows ────────────────────────────────────────────────

describe("the bridge", () => {
  it("lays one bar per step, in the order the rows were handed", async () => {
    const view = await still();
    const { steps } = mirror();
    expect(steps).toHaveLength(8);
    const painted = bars(view);
    expect(painted).toHaveLength(steps.length);
    const lefts = painted.map((bar) => bar.x);
    expect([...lefts].sort((left, right) => left - right)).toEqual(lefts);
    expect(bridgeReport(view)).toContain("8 steps in the order they were handed");
    expect(bridgeReport(view)).toContain("Open ARR anchors at zero 0→+420");
    expect(bridgeReport(view)).toContain("Expansion floats +420→+482");
    expect(bridgeReport(view)).toContain("Closing ARR anchors at zero 0→+448");
  });

  it("stands the named totals on the ground and every other step on the previous far edge", async () => {
    const view = await still();
    const fit = fitFor(view);
    expect(fit).not.toBeNull();
    const scale = fit as NonNullable<typeof fit>;
    const painted = bars(view);
    // The opening total is drawn from the zero line; the step after it is drawn from 420.
    expect(Math.abs(painted[0].y + painted[0].height - pixelOfValue(scale, 0))).toBeLessThan(1);
    expect(Math.abs(painted[1].y + painted[1].height - pixelOfValue(scale, 420))).toBeLessThan(1);
    expect(Math.abs(painted[1].y - pixelOfValue(scale, 482))).toBeLessThan(1);
    expect(Math.abs(painted[7].y + painted[7].height - pixelOfValue(scale, 0))).toBeLessThan(1);
    expect(bridgeReport(view)).toContain("each step's base is the previous step's far edge — true");
  });

  it("builds the domain out of the running spans, not out of the step values", async () => {
    const view = await still();
    await changed(view, "rows", "rising");
    const painted = bars(view);
    // The widest span belongs to the closing total (110), while the biggest single value belongs
    // to the step before it (90): a domain built from the values would make the second bar tallest.
    const heights = painted.map((bar) => bar.height);
    expect(heights[3]).toBeGreaterThan(heights[1]);
    expect(barReport(view)).toContain("each painted edge sits within");
    expect(bridgeReport(view)).toContain("the widest span belongs to Close");
    const fit = fitFor(view, { rows: "rising" });
    const scale = fit as NonNullable<typeof fit>;
    // The domain was pushed to the ground because a bridge counts as a bar.
    expect(Math.abs(painted[3].y + painted[3].height - pixelOfValue(scale, 0))).toBeLessThan(1);
  });

  it("floats the first step from zero and never resets when no total is named", async () => {
    const view = await still();
    const grounded = bars(view)[7];
    await changed(view, "totalRule", "none");
    const adrift = bars(view)[7];
    expect(bridgeReport(view)).toContain("Closing ARR floats +448→+896");
    // The bottom of the closing bar left the ground: it now hangs where the bridge stood.
    expect(adrift.y + adrift.height).toBeLessThan(grounded.y + grounded.height);
    expect(adrift.y).toBeLessThan(grounded.y);
    expect(bridgeReport(view)).not.toContain("anchors at zero");
  });

  it("counts a step as total on truthiness, not on the word true", async () => {
    const view = await still();
    await changed(view, "rows", "falsy");
    const { kinds } = mirror({ rows: "falsy" });
    expect(kinds).toEqual(["total", "up", "up", "total"]);
    const painted = bars(view);
    expect(painted.map((bar) => bar.fill)).toEqual([
      DEFAULT_TOTAL,
      DEFAULT_UP,
      DEFAULT_UP,
      DEFAULT_TOTAL,
    ]);
    expect(barReport(view)).toContain("1 bar has no height at all");
  });

  it("keeps a step of no value as a bar, a figure and a hit, which is not the empty state", async () => {
    const view = await still();
    await changed(view, "rows", "zero");
    const painted = bars(view);
    expect(painted).toHaveLength(2);
    expect(painted.every((bar) => bar.height <= 0.5)).toBe(true);
    expect(figures(view)).toHaveLength(2);
    expect(wordsIn(view, EMPTY_TEXT)).toBe(false);
    expect(barReport(view)).toContain("2 bars have no height at all");
    expect(hint(view)).toContain(HINT_ZERO);
    await aimAtBar(view, 0);
    expect(card(view).rows.length).toBe(1);
    expect(card(view).header).toBe("One");
  });

  it("hands the box its own English and no geometry at all when there are no rows", async () => {
    const view = await still();
    await changed(view, "rows", "empty");
    expect(groups(view)).toHaveLength(0);
    expect(wordsIn(view, EMPTY_TEXT)).toBe(true);
    expect(plotReport(view)).toContain(`the root has settled on the words “${EMPTY_TEXT}”`);
    expect(bridgeReport(view)).toBe("no steps were handed the kit, so there is no running total");
    expect(labelReport(view)).toBe("nothing was painted, so there is no figure to write");
    expect(hint(view)).toContain(HINT_EMPTY);
  });

  it("reads a layered step as the sum of its layers and leaves the value field unread", async () => {
    const view = await still();
    await changed(view, "rows", "ebitda");
    // Without layers the kit reads a `value` the rows never carried, so every figure is a zero.
    expect(figures(view).map((label) => label.text)).toEqual(["0", "0", "0", "0", "0", "0", "0"]);
    await thrown(view, "layers");
    const split = layersPainted(view);
    expect(split).toHaveLength(7);
    expect(split.every((segments) => segments.length === 2)).toBe(true);
    const sums = figures(view).map((label) => label.text);
    expect(sums.every((text) => text !== "0")).toBe(true);
    expect(sums[0]).toBe(defaultLabelOf(rowsOf("ebitda")[0].core as number + (rowsOf("ebitda")[0].incr as number)));
    expect(labelReport(view)).toContain("the figure is the sum of them, not the field the box still names");
  });

  it("turns the whole cartesian root sideways rather than the series alone", async () => {
    const view = await still();
    await changed(view, "orientation", "horizontal");
    const painted = bars(view);
    const tops = painted.map((bar) => bar.y);
    expect([...tops].sort((left, right) => left - right)).toEqual(tops);
    expect(painted.some((bar) => Math.abs(bar.width - painted[0].width) > 1)).toBe(true);
    expect(hint(view)).toContain(HINT_HORIZONTAL);
    // A sideways bridge is transposed, so the figures hang at the end of the run rather than above it.
    expect(figures(view)).toHaveLength(8);
  });

  it("keeps every bar inside the box it was given", async () => {
    const view = await still();
    const image = plot(view);
    const height = Number(image?.getAttribute("height") ?? "0");
    expect(height).toBeGreaterThan(100);
    for (const bar of bars(view)) {
      expect(bar.y).toBeGreaterThanOrEqual(-1);
      expect(bar.y + bar.height).toBeLessThanOrEqual(height + 1);
      expect(bar.width).toBeGreaterThan(0);
    }
  });
});

// ── What got painted ─────────────────────────────────────────────────────────

describe("the bars", () => {
  it("routes every bar's colour by the kind the engine settled on", async () => {
    const view = await still();
    const { steps, kinds } = mirror();
    const want = kinds.map((kind, index) =>
      barColourOf(kind, "kit", steps[index] ? { name: steps[index].category } : { name: "" }),
    );
    expect(bars(view).map((bar) => bar.fill)).toEqual(want);
    expect(want).toEqual([
      DEFAULT_TOTAL,
      DEFAULT_UP,
      DEFAULT_UP,
      DEFAULT_UP,
      DEFAULT_DOWN,
      DEFAULT_DOWN,
      DEFAULT_DOWN,
      DEFAULT_TOTAL,
    ]);
    expect(barReport(view)).toContain("every bar wears the colour its kind routes it to");
  });

  it("lets the caller name the three roles and nothing but the three roles", async () => {
    const view = await still();
    await changed(view, "colour", "trio");
    expect(bars(view).map((bar) => bar.fill)).toEqual([
      CALLER_TOTAL,
      CALLER_UP,
      CALLER_UP,
      CALLER_UP,
      CALLER_DOWN,
      CALLER_DOWN,
      CALLER_DOWN,
      CALLER_TOTAL,
    ]);
    expect(barReport(view)).toContain("every bar wears the colour its kind routes it to");
  });

  it("writes a plain colour into the box where no bar can read it", async () => {
    const view = await still();
    await changed(view, "colour", "static");
    const fills = bars(view).map((bar) => bar.fill);
    expect(fills).toContain(DEFAULT_UP);
    expect(fills).not.toContain(STATIC_COLOUR);
    expect(chips(view)[0].colour).toBe(STATIC_COLOUR);
    expect(hint(view)).toContain(HINT_STATIC_COLOUR);
    expect(legendReport(view)).toContain("a colour no bar in the box wears");
  });

  it("asks the accessor per row, which is the only route to a colour no role owns", async () => {
    const view = await still();
    await changed(view, "colour", "accessor");
    expect(bars(view).every((bar) => bar.fill === ACCESSOR_COLOUR)).toBe(true);
    await changed(view, "rows", "carbon");
    const own = rowsOf("carbon").map((row) => row.color ?? ACCESSOR_COLOUR);
    expect(bars(view).map((bar) => bar.fill)).toEqual(own);
  });

  it("rounds the corners it is asked for and caps the radius at half the bar", async () => {
    const view = await still();
    const field = numberFieldOf("corner");
    expect(field.kind).toBe("number");
    const corner = Number(field.max ?? 8);
    const node = fieldBox(view, "corner").querySelector("input");
    if (!node) throw new Error("the corner radius has no box");
    fireEvent.change(node, { target: { value: String(corner) } });
    await settle();
    const painted = bars(view).filter((bar) => (bar.rx ?? 0) > 0);
    expect(painted.length).toBeGreaterThan(0);
    for (const bar of bars(view)) {
      expect(bar.rx ?? 0).toBeLessThanOrEqual(
        Math.min(bar.width, bar.height) / 2 + 0.5,
      );
    }
    expect(barReport(view)).toContain("carry a corner radius of");
  });

  it("leaves a layered step square however high the radius is wound", async () => {
    const view = await still();
    await changed(view, "rows", "ebitda");
    await thrown(view, "layers");
    const node = fieldBox(view, "corner").querySelector("input");
    if (!node) throw new Error("the corner radius has no box");
    fireEvent.change(node, { target: { value: "12" } });
    await settle();
    const segments = layersPainted(view).flat();
    expect(segments.length).toBe(14);
    expect(segments.every((segment) => (segment.rx ?? 0) === 0)).toBe(true);
    expect(barReport(view)).toContain("each of them square whatever the corner radius says");
  });

  it("hands the whole picture to a canvas that paints nothing jsdom can read", async () => {
    const view = await still();
    await changed(view, "renderer", "canvas");
    expect(plot(view)?.tagName.toLowerCase()).toBe("canvas");
    expect(groups(view)).toHaveLength(0);
    expect(bars(view)).toHaveLength(0);
    expect(plotReport(view)).toContain("canvas box");
    expect(barReport(view)).toContain("0 rects in 0 painted groups");
  });

  it("gives the bridge the height the caller named and no more", async () => {
    const view = await still();
    const before = Number(plot(view)?.getAttribute("height") ?? "0");
    const node = fieldBox(view, "height").querySelector("input");
    if (!node) throw new Error("the height has no box");
    fireEvent.change(node, { target: { value: "640" } });
    await settle();
    const after = Number(plot(view)?.getAttribute("height") ?? "0");
    expect(after).toBeGreaterThan(before);
    const tallest = Math.max(...bars(view).map((bar) => bar.height));
    expect(tallest / after).toBeGreaterThan(0.3);
  });
});

// ── The figures beside the bars ──────────────────────────────────────────────

describe("the figures", () => {
  it("writes one figure per bar in the kit's own signed form", async () => {
    const view = await still();
    const { steps } = mirror();
    expect(figures(view).map((label) => label.text)).toEqual(
      steps.map((step) => defaultLabelOf(step.delta)),
    );
    expect(figures(view)[0].text).toBe("+420");
    expect(figures(view)[4].text).toBe("-44");
    expect(labelReport(view)).toContain("8 figures written in the form the caller asked for");
    expect(labelReport(view)).toContain('the first reads “+420” for a step of +420');
  });

  it("hands the caller's formatter the move, never the level the bar stands on", async () => {
    const view = await still();
    await changed(view, "labelFormat", "currency");
    const texts = figures(view).map((label) => label.text);
    expect(texts[0]).toBe("+$420M");
    expect(texts[4]).toBe("$-44M");
    // The sentence is about the first bar: the figure quotes the move and the level it stands on, and
    // only the move reaches the caller's formatter.
    expect(labelReport(view)).toContain(
      'the first reads “+$420M” for a step of +420 while the bar stands on 0',
    );
    const fifth = figures(view)[4];
    expect(fifth.text).toBe("$-44M");
    await changed(view, "labelFormat", "signed");
    expect(figures(view)[0].text).toBe("+$420M");
    expect(figures(view)[7].text).toBe("+$448M");
  });

  it("takes the figures away and moves not one bar", async () => {
    const view = await still();
    const before = bars(view).map((bar) => `${bar.x}:${bar.y}:${bar.height}`);
    await thrown(view, "labels");
    expect(figures(view)).toHaveLength(0);
    expect(bars(view).map((bar) => `${bar.x}:${bar.y}:${bar.height}`)).toEqual(before);
    expect(labelReport(view)).toBe(
      "no figures were asked for, so the axis ticks are the only numbers in the box",
    );
    expect(hint(view)).toContain(HINT_NO_LABELS);
  });

  it("puts the figure above a rise and below a fall", async () => {
    const view = await still();
    const painted = bars(view);
    const texts = figures(view);
    // A rising step's figure hangs above its top edge; a falling step's sits under its bottom edge.
    expect(texts[1].y).toBeLessThan(painted[1].y);
    expect(texts[4].y).toBeGreaterThan(painted[4].y + painted[4].height);
    expect(texts.every((label) => label.anchor === "middle")).toBe(true);
  });

  it("says so when there is a bar and no figure to write", async () => {
    const view = await still();
    await changed(view, "rows", "zero");
    expect(labelReport(view)).toContain("2 figures written");
    await thrown(view, "labels");
    expect(labelReport(view)).toContain(
      "no figures were asked for, so the axis ticks are the only numbers in the box",
    );
  });
});

// ── The connectors ───────────────────────────────────────────────────────────

describe("the connectors", () => {
  it("keeps the steps apart until the caller asks", async () => {
    const view = await still();
    expect(connectors(view)).toHaveLength(0);
    expect(connectorReport(view)).toBe(
      "no connectors were asked for, so the steps stand apart with nothing joining them",
    );
  });

  it("strikes one line between each pair of steps, in the kit's own dash", async () => {
    const view = await still();
    await thrown(view, "connectors");
    const lines = connectors(view);
    expect(lines).toHaveLength(7);
    expect(lines.every((line) => line.dash === CONNECTOR_DASH)).toBe(true);
    // A standing bridge joins the two bars along one level, so the pair of ends share a height.
    expect(lines.every((line) => line.y1 === line.y2)).toBe(true);
    expect(lines.every((line) => line.x1 < line.x2)).toBe(true);
    expect(connectorReport(view)).toContain("7 dashed lines, struck 3 3");
    expect(connectorReport(view)).toContain("not one of them out of place");
    expect(hint(view)).toContain(HINT_CONNECTORS);
  });

  it("puts each line at the level the step before left the running total at", async () => {
    const view = await still();
    await thrown(view, "connectors");
    const fit = fitFor(view);
    const scale = fit as NonNullable<typeof fit>;
    const { steps } = mirror();
    const lines = connectors(view);
    steps.slice(0, -1).forEach((_, index) => {
      const want = pixelOfValue(scale, runningLevelOf(steps, index));
      expect(Math.abs((lines[index]?.y1 ?? 0) - want)).toBeLessThan(1);
    });
  });

  it("gives a single step no neighbour to join", async () => {
    const view = await still();
    await thrown(view, "connectors");
    await changed(view, "rows", "one");
    expect(connectors(view)).toHaveLength(0);
    expect(connectorReport(view)).toBe(
      "a single step has no neighbour to join, so there is no connector to draw",
    );
  });

  it("stands the lines up when the bridge lies down", async () => {
    const view = await still();
    await thrown(view, "connectors");
    await changed(view, "orientation", "horizontal");
    const lines = connectors(view);
    expect(lines).toHaveLength(7);
    // Lying down, the line runs along one x and travels in y between the bands.
    expect(lines.every((line) => line.x1 === line.x2)).toBe(true);
    expect(lines.some((line) => Math.abs(line.y1 - line.y2) > 1)).toBe(true);
  });
});

// ── The chips ────────────────────────────────────────────────────────────────

describe("the chips", () => {
  it("speaks for the series rather than for the steps it drew", async () => {
    const view = await still();
    const chipsPainted = chips(view);
    expect(chipsPainted).toHaveLength(1);
    expect(chipsPainted[0].name).toBe("ARR bridge");
    expect(chipsPainted[0].pressed).toBe("true");
    // One chip for eight steps, and the glyph is the one a line series gets.
    expect(chipsPainted[0].shapes).toEqual(["circle", "line"]);
    expect(legendReport(view)).toContain("1 chip — ARR bridge — pressed true");
  });

  it("carries the colour the root resolved for the series, which no bar wears", async () => {
    const view = await still();
    expect(chips(view)[0].colour).toBe(PALETTE_FIRST);
    expect(bars(view).map((bar) => bar.fill)).not.toContain(PALETTE_FIRST);
    expect(legendReport(view)).toContain(
      "the chip speaks for the series, and its #818cf8, #10b981, #f43f5e belong to the steps",
    );
  });

  it("takes the group out of the picture when pressed and puts it back on a second press", async () => {
    const view = await still();
    const [chip] = legendButtons(view);
    fireEvent.click(chip);
    await settle();
    expect(groupOpacityOf(group(view))).toBe("0");
    expect(groupPointerEventsOf(group(view))).toBe("none");
    expect(legendButtons(view)[0].getAttribute("aria-pressed")).toBe("false");
    // The bars are still in the tree: hiding a series is an opacity, not a removal.
    expect(bars(view)).toHaveLength(8);
    fireEvent.click(legendButtons(view)[0]);
    await settle();
    expect(groupOpacityOf(group(view))).toBe("1");
    expect(groupPointerEventsOf(group(view))).toBe("");
  });

  it("says nothing about chips when none are mounted", async () => {
    const view = await still();
    await thrown(view, "legend");
    expect(legendButtons(view)).toHaveLength(0);
    expect(legendReport(view)).toBe("no chips, so nothing on the page names the series");
  });

  it("names both bridges the same when neither was given an id", async () => {
    const view = await still();
    await thrown(view, "guest");
    const painted = chips(view);
    expect(painted).toHaveLength(2);
    expect(painted.map((chip) => chip.name)).toEqual(["ARR bridge", "ARR bridge"]);
    expect(seriesIds(view)).toEqual(["series-0", "series-0"]);
    expect(groups(view)).toHaveLength(2);
    expect(hint(view)).toContain(HINT_SECOND);
  });

  it("hides both bridges at once, because there was only ever one series to hide", async () => {
    const view = await still();
    await thrown(view, "guest");
    fireEvent.click(legendButtons(view)[1]);
    await settle();
    // The second chip addresses a descriptor the box never painted, so pressing it changes nothing.
    expect(groups(view).map((node) => groupOpacityOf(node))).toEqual(["1", "1"]);
    fireEvent.click(legendButtons(view)[0]);
    await settle();
    expect(groups(view).map((node) => groupOpacityOf(node))).toEqual(["0", "0"]);
  });

  it("cannot tell two unaddressed bridges apart when the pointer is put on one", async () => {
    const view = await still();
    await thrown(view, "guest");
    await changed(view, "hoverDim", "0.35");
    const bar = bars(view)[2];
    await aimAt(view, bar.x + bar.width / 2, bar.y + bar.height / 2);
    // Both groups answer to `series-0`, so the hit names a series both of them belong to.
    expect(groups(view).map((node) => groupOpacityOf(node))).toEqual(["1", "1"]);
    expect(cardReport(view)).toContain("the box dims by id");
    expect(card(view).rows.map((row) => row.name)).toEqual(["ARR bridge", "ARR bridge"]);
  });

  it("paints a differently named guest bar under the bridge's own id, so nothing dims", async () => {
    const view = await still();
    await thrown(view, "guestBar");
    await changed(view, "hoverDim", "0.35");
    expect(chips(view).map((chip) => chip.name)).toEqual(["ARR bridge", BAR_NAME]);
    expect(hint(view)).toContain(HINT_GUEST);
    expect(seriesIds(view)).toEqual(["series-0", "series-0"]);
    const bar = bars(view)[2];
    await aimAt(view, bar.x + bar.width / 2, bar.y + bar.height / 2);
    const painted = groups(view).map((node) => groupOpacityOf(node));
    expect(painted).toEqual(["1", "1"]);
    expect(cardReport(view)).toContain("the box dims by id");
    // The hit test resolves by category, so the card answers for both painted groups at once.
    expect(card(view).rows.map((row) => row.name)).toEqual(["ARR bridge", BAR_NAME]);
  });

  it("falls back to the automatic id on the chip and to nothing at all in the card", async () => {
    const view = await still();
    await written(view, "name", "");
    expect(chips(view)[0].name).toBe("series-0");
    expect(legendReport(view)).toContain("— series-0 —");
    expect(hint(view)).toContain(HINT_UNNAMED);
    await aimAtBar(view, 1);
    expect(card(view).rows[0].name).toBe("");
    expect(cardReport(view)).toContain(
      "which is blank because no series name was passed, so the chip carries the automatic id and the card carries nothing",
    );
  });
});

const seriesIds = (view: View): string[] =>
  groups(view).map((node) => node.getAttribute("data-chart-series") ?? "");

// ── The pointer and the card ─────────────────────────────────────────────────

describe("the pointer and the card", () => {
  it("answers nothing at all while the pointer has nowhere to land", async () => {
    const view = await still();
    await thrown(view, "hover");
    expect(hoverRect(view)).toBeNull();
    expect(cardReport(view)).toBe("nothing catches the pointer, so no bar is ever named");
  });

  it("catches the pointer without a card to say what it found", async () => {
    const view = await still();
    expect(hoverRect(view)).not.toBeNull();
    await thrown(view, "card");
    expect(cardReport(view)).toBe(
      "no card is mounted, so the pointer finds a bar and says nothing about it",
    );
  });

  it("names the category the pointer snapped to and the series the bar belongs to", async () => {
    const view = await still();
    expect(cardReport(view)).toBe("the pointer is not over the plot");
    await aimAtBar(view, 1);
    const read = card(view);
    expect(read.header).toBe("Expansion");
    expect(read.rows).toHaveLength(1);
    expect(read.rows[0].name).toBe("ARR bridge");
    expect(read.rows[0].figure).toBe("62");
    expect(read.rows[0].dot).toBe(PALETTE_FIRST);
    expect(cardReport(view)).toContain("header “Expansion”");
    expect(cardReport(view)).toContain("the bar under the pointer stands on +420");
  });

  it("counts the move its own way in the card and the caller's way beside the bar", async () => {
    const view = await still();
    await aimAtBar(view, 4);
    expect(figures(view)[4].text).toBe("-44");
    expect(card(view).rows[0].figure).toBe("-44");
    await changed(view, "labelFormat", "currency");
    expect(figures(view)[4].text).toBe("$-44M");
    // The card never runs the caller's formatter: it prints the engine's own short form.
    // Changing the formatter remounts the box, so the pointer has to be put back on the bar first.
    await aimAtBar(view, 4);
    expect(card(view).rows[0].figure).toBe("-44");
  });

  it("paints the card's dot in the series colour even when every bar was coloured elsewhere", async () => {
    const view = await still();
    await changed(view, "colour", "trio");
    await aimAtBar(view, 0);
    expect(bars(view)[0].fill).toBe(CALLER_TOTAL);
    expect(card(view).rows[0].dot).toBe(PALETTE_FIRST);
  });

  it("resolves a bar by category, so the nearest band wins and a far throw answers nothing", async () => {
    const view = await still();
    await aimAtBar(view, 6);
    expect(card(view).header).toBe("Reserve");
    const width = Number(plot(view)?.getAttribute("width") ?? "800");
    await aimAt(view, width - 2, 10);
    expect(cardReport(view)).toBe("the pointer is not over the plot");
  });

  it("lets the caller write the card's rows from what the hit test hands over", async () => {
    const view = await still();
    await changed(view, "cardRows", "caller");
    await aimAtBar(view, 1);
    const read = card(view);
    expect(read.rows.map((row) => row.name)).toEqual(["Step", "Move"]);
    expect(read.rows.map((row) => row.figure)).toEqual(["Expansion", "+62"]);
    expect(cardReport(view)).toContain(
      "the caller's own labels read “Step” → “Expansion”, “Move” → “+62”",
    );
  });

  it("reports the move the engine took, which for layers is a sum and not the row's field", async () => {
    const view = await still();
    await changed(view, "cardRows", "caller");
    await changed(view, "rows", "ebitda");
    await thrown(view, "layers");
    // A layered step has no single rect to aim at, so the pointer goes to its first segment.
    const segment = layersPainted(view)[0]?.[0];
    if (!segment) throw new Error("the layered step painted no segment");
    await aimAt(view, segment.x + segment.width / 2, segment.y + Math.max(segment.height / 2, 1));
    const first = rowsOf("ebitda")[0];
    expect(card(view).rows[1].figure).toBe(
      `+${(first.core as number) + (first.incr as number)}`,
    );
  });

  it("answers for a bar the reader cannot see", async () => {
    const view = await still();
    await changed(view, "rows", "zero");
    await aimAtBar(view, 1);
    expect(card(view).header).toBe("Two");
    expect(card(view).rows[0].figure).toBe("0");
  });
});

// ── The entrance ─────────────────────────────────────────────────────────────

describe("the entrance", () => {
  it("starts from the edge the bar stands on and grows toward the other end of its span", async () => {
    const settled = await still();
    const finished = bars(settled).map((bar) => bar.height);
    const view = await arriving();
    const painted = bars(view);
    expect(painted).toHaveLength(finished.length);
    // Growth is monotone from the edge it stands on, so the first frame is never bigger than the last.
    painted.forEach((bar, index) => {
      expect(bar.height).toBeLessThanOrEqual(finished[index] + 0.5);
    });
    expect(entranceReport(view)).toContain("first frame: opacity");
    expect(entranceReport(view)).toContain("the group itself stays at opacity");
  });

  it("leaves the connector at the level the step will finish at while the bar climbs", async () => {
    const settled = await still();
    await thrown(settled, "connectors");
    const resting = connectors(settled).map((line) => line.y1);
    const view = await open();
    await thrown(view, "connectors");
    const mid = connectors(view);
    expect(mid).toHaveLength(resting.length);
    mid.forEach((line, index) => {
      expect(Math.abs(line.y1 - (resting[index] ?? 0))).toBeLessThan(1);
    });
    // And it is painted at half the bar's alpha, which is what makes it read as a hint.
    const bar = bars(view)[0];
    const alpha = Number(bar.opacity ?? "1");
    expect(Number((mid[0]?.opacity ?? "0.5") as string)).toBeCloseTo(alpha / 2, 2);
  });

  it("fades the whole group only when the entrance type says so", async () => {
    const grow = await open();
    expect(entranceReport(grow)).toContain(
      "while the bars grow, so the entrance type decides only whether the fade is counted once or twice",
    );
    await changed(grow, "animType", "fade");
    expect(entranceReport(grow)).toContain("the whole group fades as well");
  });

  it("hands a reader who asked for no motion the finished frame", async () => {
    const view = await still();
    expect(entranceReport(view)).toContain(
      "with the clock switched off the first frame is already the finished one",
    );
    expect(bars(view).every((bar) => bar.opacity === "1")).toBe(true);
    expect(groupOpacityOf(group(view))).toBe("1");
    expect(hint(view)).not.toContain("Every bar grows from the edge");
  });

  it("keeps a hidden series hidden while the entrance runs", async () => {
    const view = await arriving();
    fireEvent.click(legendButtons(view)[0]);
    await settle();
    expect(groupOpacityOf(group(view))).toBe("0");
    expect(groupPointerEventsOf(group(view))).toBe("none");
  });

  it("grows from the base it was given rather than from the bottom of the box", async () => {
    const settled = await still();
    const before = bars(settled);
    const view = await open();
    const mid = bars(view);
    // A floating step keeps its base where the running total left it; only the far edge travels.
    const floating = before[1];
    const arrivingBar = mid[1];
    if (arrivingBar.height > 0.5) {
      expect(Math.abs(arrivingBar.y + arrivingBar.height - (floating.y + floating.height))).toBeLessThan(2);
    }
    expect(mid[0].y + mid[0].height).toBeLessThanOrEqual(
      before[0].y + before[0].height + 1,
    );
  });
});

// ── The box around it ────────────────────────────────────────────────────────

describe("the box", () => {
  it("takes the axes away and leaves every bar where the scales put it", async () => {
    const view = await still();
    expect(axesPainted(view).length).toBeGreaterThanOrEqual(2);
    const before = bars(view).map((bar) => `${bar.x}:${bar.y}:${bar.height}`);
    await thrown(view, "axes");
    expect(axesPainted(view)).toHaveLength(0);
    expect(bars(view).map((bar) => `${bar.x}:${bar.y}:${bar.height}`)).not.toEqual(before);
    expect(bars(view)).toHaveLength(8);
    expect(hint(view)).toContain(HINT_AXES_OFF);
  });

  it("names the box for a screen reader and falls back to the stage's own words", async () => {
    const view = await still();
    // A title over the plot outranks the name written for the box, which is what the stage says.
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(plotReport(view)).toContain(`announced as “${CHART_TITLE}”`);
    expect(hint(view)).toContain(HINT_ARIA);
    await written(view, "ariaLabel", "ARR bridge, quarterly");
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
    await thrown(view, "title");
    expect(plot(view)?.getAttribute("aria-label")).toBe("ARR bridge, quarterly");
    expect(plotReport(view)).toContain(`announced as “ARR bridge, quarterly”`);
    await written(view, "ariaLabel", "");
    expect(plot(view)?.getAttribute("aria-label")).toBe(STAGE_ARIA_LABEL);
  });

  it("prints its name above the plot and goes quiet when told to", async () => {
    const view = await still();
    expect(wordsIn(view, CHART_TITLE)).toBe(true);
    expect(wordsIn(view, CHART_SUBTITLE)).toBe(true);
    await thrown(view, "title");
    expect(wordsIn(view, CHART_TITLE)).toBe(false);
  });

  it("stands a skeleton in the bridge's place and says the box is busy", async () => {
    const view = await still();
    expect(skeleton(view)).toBeNull();
    expect(busy(view)).toBe("");
    await thrown(view, "loading");
    expect(skeleton(view)).not.toBeNull();
    expect(groups(view)).toHaveLength(0);
    expect(busy(view)).toBe("true");
    expect(loaderReport(view)).toContain("the loader is a skeleton");
    expect(loaderReport(view)).toContain("0 rects and 0 painted groups under it");
    expect(loaderReport(view)).toContain("the box announcing itself busy");
  });

  it("lays a spinner over a bridge that keeps every bar", async () => {
    const view = await still();
    await thrown(view, "loading");
    await changed(view, "loaderType", "spinner");
    expect(skeleton(view)).toBeNull();
    expect(overlay(view)).not.toBeNull();
    expect(bars(view)).toHaveLength(8);
    expect(busy(view)).toBe("true");
    expect(loaderReport(view)).toContain("the loader is a spinner laid over the plot");
    expect(loaderReport(view)).toContain("keeps its 8 bars underneath it");
    expect(hint(view)).toContain(HINT_LOADER);
  });

  it("lays a progress bar over the same bridge", async () => {
    const view = await still();
    await thrown(view, "loading");
    await changed(view, "loaderType", "progress");
    expect(overlay(view)).not.toBeNull();
    expect(bars(view)).toHaveLength(8);
    expect(loaderReport(view)).toContain("the loader is a progress laid over the plot");
  });

  it("says nothing is busy when nothing was asked to load", async () => {
    const view = await still();
    expect(loaderReport(view)).toBe("no loader: the bridge is the whole of the box");
    expect(busy(view)).toBe("");
  });

  it("keeps a card the reader never raised out of the sentence about it", async () => {
    const view = await still();
    expect(cardReport(view)).toBe("the pointer is not over the plot");
    await aimAtBar(view, 0);
    expect(cardReport(view)).toContain("Open ARR");
    await thrown(view, "card");
    expect(cardReport(view)).toBe(
      "no card is mounted, so the pointer finds a bar and says nothing about it",
    );
  });
});
