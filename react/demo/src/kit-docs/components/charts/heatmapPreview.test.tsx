/**
 * The Heatmap page's preview tests. Everything asserted here is read out of what the kit put in the
 * document — the cell rects, the painted words, the gradient's own stops, the chip and the card — or
 * out of the stage's sentences, which are held to the same standard: a claim the stage cannot measure
 * is worth as much as one the page cannot measure, and a claim the document contradicts is the failure
 * these tests exist to catch.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import type { PlaygroundState } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { HeatmapChartPlayground } from "./HeatmapChartPlayground";
import {
  HEATMAP_FIELDS,
  HEATMAP_GROUPS,
  HEATMAP_LEVER_IDS,
  gridOf,
  mountedCellsOf,
  replayKeyOf,
} from "./heatmapPlayground";
import {
  ARRIVAL_SCALE,
  attrOf,
  CARD_REPORT_ATTR,
  cellGroupsOf,
  CHART_ARIA,
  CHART_TITLE,
  COL_LABEL_HEIGHT,
  cardFigureOf,
  cardOf,
  chipOf,
  chipsOf,
  COL_WORD_SELECTOR,
  contrastWord,
  EMPTY_SLOT_FILL,
  ENTRANCE_REPORT_ATTR,
  fillForOf,
  gutterOf,
  GRID_REPORT_ATTR,
  HEATMAP_KEYBOARD,
  HINT_LEAD,
  HOVER_STROKE,
  KIT_STOPS,
  LEGEND_HEIGHT,
  LEGEND_REPORT_ATTR,
  LOADER_REPORT_ATTR,
  LOADER_SELECTOR,
  MATRIX_SETS,
  NO_DATA_TEXT,
  NOTHING_PAINTED,
  numberAttrOf,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  PANEL_HINT_ATTR,
  PILL_AMBER,
  PILL_REPORT_ATTR,
  PILL_HEIGHT,
  PILL_RADIUS,
  PILL_RED,
  pillGroupsOf,
  pillWidthOf,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  RAMP_REPORT_ATTR,
  RAMP_STOP_SELECTOR,
  rectOfCell,
  ROW_WORD_SELECTOR,
  SENSOR_COLS,
  SENSOR_ROWS,
  SERIES_NAME,
  seriesGroupOf,
  SKELETON_SELECTOR,
  STAGE_ATTR,
  TIER_WORD_SELECTOR,
  WORDS_REPORT_ATTR,
  VALUE_WORD_SELECTOR,
  bareWordOf,
  formattedWordOf,
  opacityOf,
  sampleStops,
} from "./heatmapFixture";

beforeAll(() => {
  // jsdom knows nothing about canvas: the canvas branch is exercised against a recorder-free stub so
  // the painter lever can be flipped without the kit throwing.
  class StubPath {
    rect(): void {}
    moveTo(): void {}
    lineTo(): void {}
    closePath(): void {}
    arc(): void {}
    quadraticCurveTo(): void {}
  }
  (globalThis as Record<string, unknown>).Path2D = StubPath;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      new Proxy(
        {},
        {
          get: (target, prop) =>
            prop in target
              ? Reflect.get(target, prop)
              : prop === "measureText"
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
  for (let round = 0; round < rounds; round++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  }
};

/** The panel keeps its groups folded, so opening means clicking until the last lever has arrived. */
const open = async (): Promise<View> => {
  const view = render(<HeatmapChartPlayground />);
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

/** The stage with the root's own clock switched off — the only way to measure a settled grid. */
const still = async (): Promise<View> => {
  const view = await open();
  flip(view, "animate");
  await settle();
  return view;
};

/** A settled grid cut from one of the fixture's own matrices. */
const setOf = async (id: string): Promise<View> => {
  const view = await still();
  choose(view, "cells", id);
  await settle();
  return view;
};

/** A settled grid with one lever moved. */
const withToggled = async (id: string): Promise<View> => {
  const view = await still();
  flip(view, id);
  await settle();
  return view;
};

const withChosen = async (id: string, wanted: string): Promise<View> => {
  const view = await still();
  choose(view, id, wanted);
  await settle();
  return view;
};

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
const gridReport = (view: View): string => report(view, GRID_REPORT_ATTR);
const rampReport = (view: View): string => report(view, RAMP_REPORT_ATTR);
const wordsReport = (view: View): string => report(view, WORDS_REPORT_ATTR);
const cardReport = (view: View): string => report(view, CARD_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, POINTER_REPORT_ATTR);
const pillReport = (view: View): string => report(view, PILL_REPORT_ATTR);
const entranceReport = (view: View): string => report(view, ENTRANCE_REPORT_ATTR);
const loaderReport = (view: View): string => report(view, LOADER_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

const cells = (view: View): Element[] => cellGroupsOf(stage(view));

const rects = (view: View): Element[] =>
  cells(view)
    .map((cell) => rectOfCell(cell))
    .filter((rect): rect is Element => rect !== null);

const chips = (view: View) => chipsOf(stage(view));

const rampStops = (view: View): string[] =>
  Array.from(stage(view).querySelectorAll(RAMP_STOP_SELECTOR)).map(
    (stop) => (stop.getAttribute("stop-color") ?? "").toLowerCase(),
  );

const words = (view: View, selector: string): string[] =>
  Array.from(stage(view).querySelectorAll(selector)).map(
    (node) => (node.textContent ?? "").trim(),
  );

const centreWords = (view: View): string[] => words(view, VALUE_WORD_SELECTOR);
const tierWords = (view: View): string[] => words(view, TIER_WORD_SELECTOR);
const rowWords = (view: View): string[] => words(view, ROW_WORD_SELECTOR);
const colWords = (view: View): string[] => words(view, COL_WORD_SELECTOR);
const tickWords = (view: View): string[] =>
  Array.from(
    stage(view).querySelectorAll("text[dominant-baseline='hanging'][font-size='10']"),
  ).map((node) => (node.textContent ?? "").trim());

const pillGroups = (view: View): Element[] => pillGroupsOf(stage(view));

/** The strip itself: the one rect filled from the gradient the painter always writes. */
const stripRects = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll("rect")).filter((rect) =>
    (rect.getAttribute("fill") ?? "").startsWith("url(#hm"),
  );

const hoverRect = (view: View): Element | null =>
  Array.from(stage(view).querySelectorAll("rect[fill='transparent']")).find(
    (rect) => rect.closest("g[data-chart-series]") === null,
  ) ?? null;

/**
 * Put the pointer at a point of the kit's own space. The image is handed a rectangle first because the
 * root measures the pointer against it and jsdom gives every element a zero one.
 */
const aimAt = async (view: View, x: number, y: number): Promise<void> => {
  const image = plot(view);
  const rect = hoverRect(view);
  if (!image || !rect) throw new Error("nothing to catch the pointer");
  Object.defineProperty(image, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      right: 800,
      bottom: 520,
      width: 800,
      height: 520,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }),
  });
  fireEvent.pointerMove(rect, { clientX: x, clientY: y });
  await settle(1);
};

/** Aim at the middle of one painted cell, as the kit's own layout put it there. */
const aimAtCell = async (view: View, index: number): Promise<void> => {
  const rect = rects(view)[index];
  if (!rect) throw new Error(`no cell ${index} to aim at`);
  const x = (numberAttrOf(rect, "x") ?? 0) + (numberAttrOf(rect, "width") ?? 0) / 2;
  const y = (numberAttrOf(rect, "y") ?? 0) + (numberAttrOf(rect, "height") ?? 0) / 2;
  await aimAt(view, x, y);
};

// ── The panel ────────────────────────────────────────────────────────────────

const fieldOf = (id: string) => {
  const field = HEATMAP_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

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
    field.kind === "choice" ? field.options.find((each) => each.value === wanted) : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted || (each.textContent ?? "").trim() === option.label,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, { target: { value: found.getAttribute("value") ?? wanted } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`"${wanted}" is not an option of "${id}"`);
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
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    // The kit's own `Input` leaves the attribute off unless it wants a spinner, so a word field is a
    // bare `<input>` in the document.
    "input[type='number'], input[type='text'], input:not([type])",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

const fillOf = (view: View, index: number): string =>
  (rects(view)[index] ? (attrOf(rects(view)[index], "fill") ?? "") : "").toLowerCase();

const fills = (view: View): string[] =>
  rects(view).map((rect) => (attrOf(rect, "fill") ?? "").toLowerCase());

const wordOfCell = (view: View, index: number): string | null => {
  const cell = cells(view)[index];
  if (!cell) return null;
  const word = cell.querySelector(VALUE_WORD_SELECTOR);
  return word ? (word.textContent ?? "").trim() : null;
};

const boxOf = (view: View): { x: number; y: number; width: number; height: number } => {
  const rect = hoverRect(view);
  if (!rect) throw new Error("no box to measure");
  return {
    x: numberAttrOf(rect, "x") ?? 0,
    y: numberAttrOf(rect, "y") ?? 0,
    width: numberAttrOf(rect, "width") ?? 0,
    height: numberAttrOf(rect, "height") ?? 0,
  };
};

/** jsdom serialises a colour written into an inline style as rgb(); attributes keep the hex. */
const rgb = (colour: string): string => {
  const value = colour.trim().toLowerCase();
  const hex = /^#([0-9a-f]{6})$/.exec(value);
  if (!hex) return value.replace(/\s+/g, "");
  const n = parseInt(hex[1], 16);
  return `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})`.replace(/\s+/g, "");
};

const baseState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of HEATMAP_FIELDS) {
    if (field.default === undefined) throw new Error(`${field.id} has no default to build on`);
    state[field.id] = field.default;
  }
  return state;
};

afterEach(cleanup);

describe("the panel's own shape", () => {
  it("carries one lever per field, dumped from the field list", () => {
    expect(HEATMAP_LEVER_IDS.length).toBe(HEATMAP_FIELDS.length);
    expect(HEATMAP_LEVER_IDS.length).toBe(37);
    expect(new Set(HEATMAP_LEVER_IDS).size).toBe(HEATMAP_FIELDS.length);
    const grouped = HEATMAP_FIELDS.map((field) => field.group);
    for (const group of HEATMAP_GROUPS) {
      expect(grouped.filter((id) => id === group.id).length > 0).toBe(true);
    }
  });

  it("keeps every reader-facing word free of a source citation", () => {
    for (const field of HEATMAP_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
      if ("placeholder" in field && field.placeholder !== undefined) {
        expect(hasCitation(field.placeholder)).toBe(false);
      }
      if (field.kind !== "text") {
        expect("placeholder" in field ? field.placeholder : undefined).toBeUndefined();
      }
      const options = "options" in field ? field.options : [];
      for (const option of options) expect(hasCitation(option.label)).toBe(false);
    }
    for (const group of HEATMAP_GROUPS) expect(hasCitation(group.title)).toBe(false);
    for (const set of Object.values(MATRIX_SETS)) {
      expect(hasCitation(set.label)).toBe(false);
      expect(hasCitation(set.note)).toBe(false);
    }
  });

  it("hides the levers that only mean something beside another one", async () => {
    const view = await open();
    expect(has(view, "valueFormat")).toBe(false);
    expect(has(view, "cardFormat")).toBe(true);
    expect(has(view, "loaderType")).toBe(false);
    expect(has(view, "animType")).toBe(true);
    flip(view, "valueLabels");
    await settle(1);
    expect(has(view, "valueFormat")).toBe(true);
    flip(view, "card");
    await settle(1);
    expect(has(view, "cardFormat")).toBe(false);
    flip(view, "loading");
    await settle(1);
    expect(has(view, "loaderType")).toBe(true);
    flip(view, "animate");
    await settle(1);
    expect(has(view, "animType")).toBe(false);
  });

  it("says what the grid is made of, in the panel's own words", async () => {
    const view = await still();
    const text = hint(view);
    expect(text).toContain(HINT_LEAD);
    expect(text).toContain("4 rows by 5 columns");
    expect(text).toContain("first seen");
    expect(text).toContain("runs to 94");
    expect(text).toContain("eleven samples");
    expect(hasCitation(text)).toBe(false);
  });
});

// ── The box, the painter and the loader ─────────────────────────────────────

describe("the box, the painter and the loader", () => {
  it("names the image after the title, and only after the announced name once the title is gone", async () => {
    const view = await still();
    const image = plot(view);
    expect(image?.tagName.toLowerCase()).toBe("svg");
    expect(image?.getAttribute("role")).toBe("img");
    // The title mounted above the plot wins the name; `ariaLabel` is what is left when there is none.
    expect(image?.getAttribute("aria-label")).toBe(CHART_TITLE);
    flip(view, "titleOn");
    await settle(2);
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_ARIA);
    typeInto(view, "ariaLabel", "drift, by hall and by hour");
    await settle(2);
    expect(plot(view)?.getAttribute("aria-label")).toBe("drift, by hall and by hour");
    expect(cells(view).length).toBe(20);
  });

  it("paints one rect per distinct pair, whatever the array's length", async () => {
    // The animation has to be off: a cell that has not arrived yet is not in the document at all.
    const view = await still();
    // The fixture's set carries twenty-one entries over twenty pairs: the repeat is indexed, not appended.
    expect(cells(view).length).toBe(20);
    // Twenty-one entries were handed for twenty pairs: the repeat is indexed into its pair, not appended beside it.
    expect(mountedCellsOf(baseState()).length).toBe(21);
    const grid = gridOf(baseState());
    expect(grid.cells.length).toBe(20);
    expect(grid.cells.filter((cell) => cell.hasDatum).length).toBe(20);
    // And no pair is painted twice: twenty distinct corners, one rect each.
    const boxes = rects(view).map((rect) => `${attrOf(rect, "x")}|${attrOf(rect, "y")}`);
    expect(new Set(boxes).size).toBe(20);
  });

  it("gives the rows whatever height the box is handed", async () => {
    const view = await still();
    const before = boxOf(view).height;
    const firstRow = numberAttrOf(rects(view)[0], "height") ?? 0;
    typeInto(view, "height", "640");
    await settle(2);
    // The box is handed 240 more pixels and the rows are the only thing that can take them.
    expect(boxOf(view).height).toBeGreaterThanOrEqual(before + 200);
    expect(numberAttrOf(rects(view)[0], "height") ?? 0).toBeGreaterThanOrEqual(
      firstRow + 50,
    );
  });

  it("lays the spinner over a grid that carries on painting", async () => {
    const view = await withToggled("loading");
    expect(stage(view).querySelector(LOADER_SELECTOR)).not.toBeNull();
    expect(cells(view).length).toBe(20);
    expect(loaderReport(view)).toContain("lies over the chart while the chart keeps painting");
  });

  it("takes the whole root out of the tree for the skeleton", async () => {
    const view = await still();
    flip(view, "loading");
    await settle(1);
    choose(view, "loaderType", "skeleton");
    await settle(2);
    expect(stage(view).querySelector(SKELETON_SELECTOR)).not.toBeNull();
    expect(plot(view)).toBeNull();
    expect(cells(view).length).toBe(0);
    expect(stage(view).querySelectorAll(RAMP_STOP_SELECTOR).length).toBe(0);
    expect(rowWords(view).length).toBe(0);
    expect(loaderReport(view)).toContain("the root is replaced");
    expect(plotReport(view)).toContain("never rendered while the flag is up");
  });

  it("leaves nothing in the document for a reader to measure on the canvas", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle(3);
    expect(stage(view).querySelector("canvas")).not.toBeNull();
    expect(cells(view).length).toBe(0);
    expect(rampStops(view).length).toBe(0);
    expect(centreWords(view).length).toBe(0);
    expect(rowWords(view).length).toBe(0);
    expect(plotReport(view)).toContain("no box, no cell and no word in the document at all");
    expect(wordsReport(view)).toContain("the canvas branch writes no words at all");
    expect(rampReport(view)).toContain("there is no <linearGradient> in the document to sample");
    expect(gridReport(view)).toContain("the canvas painter keeps no cell in the document");
  });
});

// ── The grid ─────────────────────────────────────────────────────────────────

describe("the grid the series indexes", () => {
  it("cuts twenty cells the arithmetic agrees with", async () => {
    const view = await still();
    expect(cells(view).length).toBe(20);
    expect(gridReport(view)).toContain("which every one of them agrees with");
    expect(gridReport(view)).not.toContain("does not agree with the arithmetic above");
  });

  it("keeps the first reading it met when a pair is handed over twice", async () => {
    const view = await withToggled("valueLabels");
    expect(wordOfCell(view, 7)).toBe(bareWordOf(33));
    expect(fillOf(view, 7)).toBe(fillForOf(33, 0, 94, KIT_STOPS).toLowerCase());
  });

  it("paints a slot the datum left empty with nothing at all", async () => {
    const view = await still();
    expect(fillOf(view, 8)).toBe(EMPTY_SLOT_FILL);
    expect(fillOf(view, 16)).toBe(EMPTY_SLOT_FILL);
    expect(pointerReport(view)).toContain("answer nothing whatever the pointer does over them");
  });

  it("fills a slot the caller named with the colour the caller named", async () => {
    const view = await withChosen("nullColour", "slate");
    expect(fillOf(view, 8)).toBe("rgba(100, 116, 139, 0.14)");
    expect(fillOf(view, 16)).toBe("rgba(100, 116, 139, 0.14)");
  });

  it("cannot tell a slot nobody mentioned from one written empty", async () => {
    const view = await setOf("sparse");
    expect(cells(view).length).toBe(24);
    expect(fills(view).filter((fill) => fill === EMPTY_SLOT_FILL).length).toBe(12);
  });

  it("derives the columns in the order the data met them, not in any order of its own", async () => {
    const view = await setOf("sparse");
    expect(colWords(view)).toEqual([
      "00-04",
      "08-12",
      "16-20",
      "12-16",
      "20-24",
      "04-08",
    ]);
    expect(hint(view)).toContain("first seen");
  });

  it("draws the grid the reader handed rather than the one the data implies", async () => {
    const view = await withChosen("axes", "subset");
    expect(cells(view).length).toBe(12);
    expect(rowWords(view)).toEqual(["Hall A", "Hall B", "Loading bay"]);
    expect(colWords(view)).toEqual(["06:00", "09:00", "12:00", "15:00"]);
    expect(plotReport(view)).toContain("the categories were handed rather than derived");
  });

  it("walks the grid in whatever order the two lists were handed", async () => {
    const view = await withChosen("axes", "reordered");
    expect(rowWords(view)).toEqual([...SENSOR_ROWS].reverse());
    expect(colWords(view)).toEqual([...SENSOR_COLS].reverse());
    expect(fillOf(view, 0)).toBe(fillForOf(5, 0, 94, KIT_STOPS).toLowerCase());
  });

  it("shaves the gap off the rect and hands the radius to the shorter side", async () => {
    const view = await still();
    const gutter = gutterOf([...SENSOR_ROWS], true, null);
    const cellW = (boxOf(view).width - gutter) / SENSOR_COLS.length;
    expect(numberAttrOf(rects(view)[0], "width")).toBeCloseTo(cellW - 3, 1);
    expect(numberAttrOf(rects(view)[0], "x")).toBeCloseTo(boxOf(view).x + gutter + 1.5, 1);
    typeInto(view, "gap", "0");
    await settle(2);
    expect(numberAttrOf(rects(view)[0], "width")).toBeCloseTo(cellW, 1);
    typeInto(view, "radius", "14");
    await settle(2);
    expect(numberAttrOf(rects(view)[0], "rx")).toBeCloseTo(14, 1);
  });

  it("leaves a cell too small for its reading without one", async () => {
    const view = await setOf("crowded");
    flip(view, "valueLabels");
    await settle(2);
    expect(cells(view).length).toBe(108);
    expect(centreWords(view).length).toBe(0);
    expect(wordsReport(view)).toContain("would be left silent rather than shrunk");
  });
});

// ── The ramp and its ends ────────────────────────────────────────────────────

describe("the ramp and what it is stretched over", () => {
  it("writes eleven samples of the stops it was handed", async () => {
    const view = await still();
    expect(rampStops(view).length).toBe(11);
    expect(rampStops(view)).toEqual(
      Array.from({ length: 11 }, (_, i) => sampleStops(KIT_STOPS, i / 10).toLowerCase()),
    );
    expect(rampReport(view)).toContain("each one");
    expect(rampReport(view)).not.toContain("do not match");
  });

  it("words the strip with the kit's own ruler, at the ends it settled on", async () => {
    const view = await still();
    expect(tickWords(view)).toEqual(["0", "47", "94"]);
    typeInto(view, "legendTicks", "1");
    await settle(2);
    expect(tickWords(view)).toEqual(["47"]);
    typeInto(view, "legendTicks", "7");
    await settle(2);
    expect(tickWords(view).length).toBe(7);
    expect(tickWords(view)[0]).toBe("0");
    expect(tickWords(view)[6]).toBe("94");
  });

  it("pins the low end to nought when every reading sits above it", async () => {
    const view = await setOf("positive");
    const palest = sampleStops(KIT_STOPS, 0).toLowerCase();
    expect(fills(view)).not.toContain(palest);
    expect(rampReport(view)).toContain("is worn by no cell in this grid");
    choose(view, "domain", "tight");
    await settle(2);
    expect(fills(view)).toContain(palest);
  });

  it("puts a matrix of one repeated reading at the very top of the ramp", async () => {
    const view = await setOf("flat");
    const top = sampleStops(KIT_STOPS, 1).toLowerCase();
    expect(fills(view).every((fill) => fill === top)).toBe(true);
    expect(tickWords(view)).toEqual(["0", "3.5", "7"]);
    expect(hint(view)).toContain("every reading the grid kept is the same number above nought");
  });

  it("keeps a low end below nought when the matrix has one", async () => {
    const view = await setOf("signed");
    expect(tickWords(view)).toEqual(["-20", "0", "20"]);
    expect(fillOf(view, 5)).toBe(fillForOf(0, -20, 20, KIT_STOPS).toLowerCase());
    expect(hint(view)).toContain("the spread of the cells the grid kept");
  });

  it("says nothing at all when the ramp is a single colour", async () => {
    const view = await withChosen("stops", "one");
    expect(new Set(fills(view).filter((fill) => fill !== EMPTY_SLOT_FILL)).size).toBe(1);
    expect(rampStops(view)).toEqual(new Array(11).fill(rampStops(view)[0] ?? ""));
    expect(rampReport(view)).toContain("the whole strip is one flat colour");
  });

  it("hands the strip's forty pixels back to the rows", async () => {
    const view = await still();
    const before = numberAttrOf(rects(view)[0], "height") ?? 0;
    flip(view, "legend");
    await settle(2);
    const after = numberAttrOf(rects(view)[0], "height") ?? 0;
    expect(after).toBeCloseTo(before + LEGEND_HEIGHT / SENSOR_ROWS.length, 1);
    // The gradient is written whether or not the strip is asked for; only the strip is taken away.
    expect(stage(view).querySelectorAll(RAMP_STOP_SELECTOR).length).toBe(11);
    expect(stripRects(view).length).toBe(0);
    expect(tickWords(view).length).toBe(0);
    expect(rampReport(view)).toContain("no ramp was asked for");
    expect(rampReport(view)).toContain("still written into the document, unused");
  });
});

// ── What the cells are allowed to say ────────────────────────────────────────

describe("what the cells are allowed to say", () => {
  it("leaves every cell silent until the reader asks for readings", async () => {
    const view = await still();
    expect(centreWords(view).length).toBe(0);
    expect(tierWords(view).length).toBe(0);
    expect(wordsReport(view)).toContain("0 centre readings over 20 cells");
    expect(wordsReport(view)).toContain("no tier was asked for");
  });

  it("prints the reading at two decimals, in ink chosen against the cell it sits on", async () => {
    const view = await withToggled("valueLabels");
    expect(centreWords(view).length).toBe(18);
    expect(wordOfCell(view, 0)).toBe(bareWordOf(8));
    expect(wordOfCell(view, 12)).toBe(bareWordOf(94));
    const word = cells(view)[0].querySelector(VALUE_WORD_SELECTOR);
    expect(word ? attrOf(word, "fill") : null).toBe(contrastWord(fillOf(view, 0)));
    expect(wordsReport(view)).toContain("the kit's own default");
    expect(wordsReport(view)).not.toContain("the caller's formatter");
  });

  it("hands the reading to the caller's formatter when one is mounted", async () => {
    const view = await withToggled("valueLabels");
    flip(view, "valueFormat");
    await settle(2);
    expect(wordOfCell(view, 0)).toBe(formattedWordOf(8));
    expect(wordsReport(view)).toContain("the caller's formatter");
  });

  it("paints a tier only under a reading it already painted", async () => {
    const view = await withToggled("valueLabels");
    choose(view, "tier", "on");
    await settle(2);
    expect(tierWords(view).length).toBe(18);
    expect(cells(view)[0].textContent).toContain("low");
    expect(cells(view)[12].textContent).toContain("high");
    expect(wordsReport(view)).toContain("with the readings on, the tier follows them cell for cell");

    flip(view, "valueLabels");
    await settle(2);
    expect(centreWords(view).length).toBe(0);
    expect(tierWords(view).length).toBe(0);
    expect(wordsReport(view)).toContain(
      "asking for tiers with the readings switched off buys nothing at all",
    );
  });

  it("takes the gutter away with the row words and gives the width to the grid", async () => {
    const view = await still();
    const before = numberAttrOf(rects(view)[0], "x") ?? 0;
    const wide = numberAttrOf(rects(view)[0], "width") ?? 0;
    flip(view, "rowLabels");
    await settle(2);
    expect(rowWords(view).length).toBe(0);
    const after = numberAttrOf(rects(view)[0], "x") ?? 0;
    expect(after).toBeCloseTo(before - gutterOf([...SENSOR_ROWS], true, null), 1);
    expect((numberAttrOf(rects(view)[0], "width") ?? 0) > wide).toBe(true);
  });

  it("pays the gutter the caller asks for, however long the row words are", async () => {
    const view = await still();
    const asked = 120;
    const before = numberAttrOf(rects(view)[0], "x") ?? 0;
    typeInto(view, "gutter", String(asked));
    await settle(2);
    expect(numberAttrOf(rects(view)[0], "x") ?? 0).toBeCloseTo(
      before + asked - gutterOf([...SENSOR_ROWS], true, null),
      1,
    );
    const longest = SENSOR_ROWS.reduce((best, row) => Math.max(best, row.length), 0);
    expect(hint(view)).toContain(`the gutter was given 120`);
    expect(hint(view)).toContain(`${longest} characters`);
    expect(hint(view)).toContain("nothing clamps a gutter the caller wrote");
  });

  it("hands the column band's height back to the rows", async () => {
    const view = await still();
    const before = numberAttrOf(rects(view)[0], "height") ?? 0;
    flip(view, "colLabels");
    await settle(2);
    expect(colWords(view).length).toBe(0);
    expect(numberAttrOf(rects(view)[0], "height") ?? 0).toBeCloseTo(
      before + COL_LABEL_HEIGHT / SENSOR_ROWS.length,
      1,
    );
  });
});

// ── What the pointer gets back ───────────────────────────────────────────────

describe("what the pointer gets back", () => {
  it("answers a point inside the grid with the column word, the row word and the reading", async () => {
    const view = await still();
    await aimAtCell(view, 7);
    expect(cardReport(view)).toContain("the card is standing");
    const card = cardOf(stage(view));
    expect(card?.header).toBe("12:00");
    expect(card?.rows.map((row) => row.name)).toEqual(["Hall B"]);
    expect(card?.rows[0]?.value).toBe(cardFigureOf(33, false));
    // The legend has no mark of its own for a heatmap, so the chip is the plain line swatch.
    expect(chips(view)[0]?.swatch).toBe("line");
    expect(rgb(card?.rows[0]?.colour ?? "")).toBe(rgb(chips(view)[0]?.colour ?? ""));
    expect(chips(view)[0]?.colour).not.toBe("");
    expect(card?.rows[0]?.colour).not.toBe(fillOf(view, 7));
    expect(cardReport(view)).toContain("never the colour of the cell being described");
  });

  it("lets the series name stand where the row word would", async () => {
    const view = await still();
    typeInto(view, "name", SERIES_NAME);
    await settle(2);
    await aimAtCell(view, 7);
    const card = cardOf(stage(view));
    expect(card?.rows.map((row) => row.name)).toEqual([SERIES_NAME]);
    expect(cardReport(view)).toContain("the row the cell sits in never reaches the card at all");
  });

  it("prints the figure the caller's formatter wrote", async () => {
    const view = await still();
    await aimAtCell(view, 7);
    expect(cardOf(stage(view))?.rows[0]?.value).toBe("33");
    flip(view, "cardFormat");
    await settle(2);
    await aimAtCell(view, 7);
    expect(cardOf(stage(view))?.rows[0]?.value).toBe(cardFigureOf(33, true));
    expect(cardReport(view)).toContain("the caller's formatter speaking");
  });

  it("rings the answered cell and no other", async () => {
    const view = await still();
    await aimAtCell(view, 12);
    const ringed = rects(view).filter((rect) => attrOf(rect, "stroke") === HOVER_STROKE);
    expect(ringed.length).toBe(1);
    expect(rects(view).indexOf(ringed[0] as Element)).toBe(12);
    expect(numberAttrOf(ringed[0] as Element, "stroke-width")).toBe(1.5);
    expect(pointerReport(view)).toContain("one is ringed right now");
  });

  it("belongs the gap between two cells to the cell on the left of it", async () => {
    const view = await still();
    const right = rects(view)[11];
    const next = rects(view)[12];
    const gap = (numberAttrOf(next, "x") ?? 0) - ((numberAttrOf(right, "x") ?? 0) + (numberAttrOf(right, "width") ?? 0));
    // The drawn gap is half of one cell's slot and half of the next, so a pixel left of the
    // slot's true edge answers the cell on the left.
    const boundary = (numberAttrOf(next, "x") ?? 0) - gap / 2 - 1;
    const y = (numberAttrOf(right, "y") ?? 0) + (numberAttrOf(right, "height") ?? 0) / 2;
    await aimAt(view, boundary, y);
    expect(cardOf(stage(view))?.rows[0]?.value).toBe(cardFigureOf(55, false));
  });

  it("answers nothing at all over a slot that holds no reading", async () => {
    const view = await still();
    await aimAtCell(view, 8);
    expect(cardOf(stage(view))).toBeNull();
    expect(rects(view).some((rect) => attrOf(rect, "stroke") === HOVER_STROKE)).toBe(false);
    expect(pointerReport(view)).toContain("answer nothing whatever the pointer does over them");
  });

  it("answers nothing at all outside the box the grid was cut in", async () => {
    const view = await still();
    const box = boxOf(view);
    await aimAt(view, box.x - 1, box.y + box.height / 2);
    expect(cardOf(stage(view))).toBeNull();
    await aimAt(view, box.x + box.width + 1, box.y + box.height / 2);
    expect(cardOf(stage(view))).toBeNull();
    expect(rects(view).some((rect) => attrOf(rect, "stroke") === HOVER_STROKE)).toBe(false);
    expect(pointerReport(view)).toContain(
      "the arithmetic asks whether the point lies inside the box before it rounds it",
    );
  });

  it("keeps the ring but loses every word when the card is switched off", async () => {
    const view = await still();
    flip(view, "card");
    await settle(2);
    await aimAtCell(view, 7);
    expect(cardOf(stage(view))).toBeNull();
    expect(rects(view).some((rect) => attrOf(rect, "stroke") === HOVER_STROKE)).toBe(true);
    expect(cardReport(view)).toContain("no card was asked for");
  });

  it("loses the pointer to a cartesian series sharing the root", async () => {
    const view = await still();
    flip(view, "guest");
    await settle(2);
    await aimAtCell(view, 7);
    const card = cardOf(stage(view));
    // The point answers, but with the line's own item: the grid's arithmetic is never consulted.
    expect(card?.rows.map((row) => row.name)).toEqual(["Ambient"]);
    expect(card?.rows[0]?.value).not.toBe(cardFigureOf(33, false));
    expect(pointerReport(view)).toContain("the cells cannot be reached at all until the line is taken out");
    expect(cardReport(view)).toContain("the card that stands belongs to the line rather than to the grid");
  });

  it("takes the catching rect away with the hover layer", async () => {
    const view = await still();
    flip(view, "hover");
    await settle(2);
    expect(hoverRect(view)).toBeNull();
    expect(cardReport(view)).toContain("there is no rect over the plot to catch a pointer");
    expect(pointerReport(view)).toContain("the root never mounts the rect that catches the pointer");
  });
});

// ── The chip, which is the whole of the keyboard ─────────────────────────────

describe("the chip, which is the whole of the keyboard", () => {
  it("hands the keyboard exactly one thing to press", async () => {
    const view = await still();
    const focusable = stage(view).querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    expect(focusable.length).toBe(1);
    expect(focusable[0]?.tagName.toLowerCase()).toBe("button");
    // The kit writes aria-pressed from the series being visible, so an unpressed chip is a hidden one.
    expect(chipOf(stage(view))?.getAttribute("aria-pressed")).toBe("true");
    expect(legendReport(view)).toContain("one for the series rather than one per row or column");
    expect(legendReport(view)).toContain("a raised chip is a showing one");
  });

  it("strikes the chip, and the cells go invisible without leaving the document", async () => {
    const view = await still();
    const chip = chipOf(stage(view));
    if (!chip) throw new Error("no chip to press");
    fireEvent.click(chip);
    await settle(3);
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    const group = seriesGroupOf(stage(view));
    expect(opacityOf(group)).toBe("0");
    expect(String(group?.getAttribute("style") ?? "")).toContain("pointer-events: none");
    expect(cells(view).length).toBe(20);
    expect(legendReport(view)).toContain("stay in the document to be measured");
    expect(legendReport(view)).toContain("0 of 1 still raised");
    fireEvent.click(chip);
    await settle(3);
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(opacityOf(seriesGroupOf(stage(view)))).not.toBe("0");
  });

  it("is the only keyboard thing there is, even with the card and the loader on", async () => {
    const view = await still();
    flip(view, "loading");
    await settle(2);
    const focusable = stage(view).querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    expect(focusable.length).toBe(1);
    expect(stage(view).querySelector(LOADER_SELECTOR)?.getAttribute("role")).toBe("status");
    expect(HEATMAP_KEYBOARD.length).toBe(3);
  });

  it("leaves nothing to press at all when the legend is switched off", async () => {
    const view = await still();
    flip(view, "legendChip");
    await settle(2);
    expect(chipOf(stage(view))).toBeNull();
    expect(legendReport(view)).toContain("nothing to press");
  });
});

// ── The pills ────────────────────────────────────────────────────────────────

describe("the pills the caller pins to the grid", () => {
  it("anchors a pill by a row word and a column word, at the width its own label needs", async () => {
    const view = await withChosen("pills", "one");
    const groups = pillGroups(view);
    expect(groups.length).toBe(1);
    const rect = groups[0]?.querySelector("rect");
    const label = groups[0]?.querySelector("text");
    expect((label?.textContent ?? "").trim()).toBe("the peak");
    expect(numberAttrOf(rect, "width")).toBeCloseTo(pillWidthOf("the peak"), 1);
    expect(numberAttrOf(rect, "height")).toBe(PILL_HEIGHT);
    expect(numberAttrOf(rect, "rx")).toBe(PILL_RADIUS);
    expect((attrOf(rect, "fill") ?? "").toLowerCase()).toBe(PILL_RED);
    expect(pillReport(view)).toContain("1 pill painted of 1 pill asked");
    expect(pillReport(view)).toContain("never the ramp's");
  });

  it("drops a pill whose anchor the grid does not hold, without a word about it", async () => {
    const view = await withChosen("pills", "pair");
    // Two pills were asked for by label; only the one whose column the grid really holds survives.
    expect(pillGroups(view).length).toBe(1);
    expect(pillReport(view)).toContain("dropped by the painter without a word about it");
    const rect = pillGroups(view)[0]?.querySelector("rect");
    expect((attrOf(rect, "fill") ?? "").toLowerCase()).toBe(PILL_RED);
    expect(stage(view).textContent ?? "").not.toContain("an anchor nobody holds");
    // The dropped pill's amber is nowhere either: not in a fill, not in the report's arithmetic.
    const said = pillReport(view);
    expect(said).toContain("1 pill painted of 2 pills asked");
    // The colour the caption names is the one the surviving rect wears, not the first asked pill's tone.
    expect(said).toContain(PILL_RED);
    expect(said).not.toContain(PILL_AMBER);
  });

  it("pushes a pill on the final row into the band under the grid", async () => {
    const view = await withChosen("pills", "one");
    choose(view, "axes", "reordered");
    await settle(2);
    const rect = pillGroups(view)[0]?.querySelector("rect");
    const y = numberAttrOf(rect, "y") ?? 0;
    const box = boxOf(view);
    const gridBottom = box.y + box.height - (COL_LABEL_HEIGHT + LEGEND_HEIGHT);
    expect(y).toBeGreaterThanOrEqual(gridBottom);
    // The words hang from 8 under the grid and the final row's pill starts at 22: they do not overlap.
    const word = stage(view).querySelector(COL_WORD_SELECTOR);
    const wordY = numberAttrOf(word, "y") ?? 0;
    expect(y).toBeGreaterThanOrEqual(wordY + 11);
    expect(pillReport(view)).toContain("clear of the column words rather than left where its cell would have been");
  });

  it("says so plainly when no pill was asked for", async () => {
    const view = await still();
    expect(pillGroups(view).length).toBe(0);
    expect(pillReport(view)).toContain("a pill is anchored by a row word and a column word, not by a coordinate");
  });
});

// ── The entrance ─────────────────────────────────────────────────────────────

describe("the entrance the clock drives", () => {
  it("writes every cell at once when the entrance is switched off at the root", async () => {
    const view = await still();
    expect(entranceReport(view)).toContain("the entrance was switched off at the root");
    expect(entranceReport(view)).toContain("the same picture the last frame holds");
    expect(entranceReport(view)).not.toContain("scaled from");
  });

  it("grows and fades the cells together, on one clock", async () => {
    const view = await open();
    expect(entranceReport(view)).toContain("the first frame held");
    expect(entranceReport(view)).toContain(
      `scaled from ${Math.round(ARRIVAL_SCALE * 100)}% about their own centre`,
    );
    expect(entranceReport(view)).toContain("one entrance, and it does both at once");
  });

  it("walks the grid rows first, with the columns trailing at a third the pace", async () => {
    const view = await open();
    await settle(8);
    const settled = rects(view);
    expect(settled.length).toBe(20);
    const indexOf = (rect: Element): number => {
      const x = numberAttrOf(rect, "x") ?? 0;
      const y = numberAttrOf(rect, "y") ?? 0;
      let best = -1;
      let bestDistance = Number.POSITIVE_INFINITY;
      settled.forEach((each, index) => {
        const distance =
          Math.abs((numberAttrOf(each, "x") ?? 0) - x) +
          Math.abs((numberAttrOf(each, "y") ?? 0) - y);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      });
      return best;
    };
    const orderOf = (index: number): number =>
      Math.floor(index / SENSOR_COLS.length) + (index % SENSOR_COLS.length) * 0.35;

    // Anything the chart is built from remounts it, and the entrance runs again from nought: not one
    // cell is in the document in the frame right after the flip.
    flip(view, "valueLabels");
    expect(cells(view).length).toBe(0);
    // A clock long enough to catch mid-flight, so the order the cells arrive in can be read off.
    typeInto(view, "duration", "4000");
    await settle(2);
    const early = cells(view);
    expect(early.length).toBeGreaterThan(0);
    expect(early.length).toBeLessThan(20);
    const present = early.map(indexOf);
    const absent = Array.from({ length: 20 }, (_, index) => index).filter(
      (index) => !present.includes(index),
    );
    expect(Math.max(...present.map(orderOf))).toBeLessThan(Math.min(...absent.map(orderOf)));
    expect(present).toContain(0);
    expect(present).not.toContain(19);

    typeInto(view, "duration", "1000");
    await settle(10);
    expect(cells(view).length).toBe(20);
  });

  it("leaves the entrance asked of the series itself to nobody", async () => {
    const view = await open();
    choose(view, "seriesAnimation", "grow");
    await settle(2);
    expect(entranceReport(view)).toContain(
      "the entrance asked of the series itself is read by nobody",
    );
    flip(view, "animate");
    await settle(2);
    expect(entranceReport(view)).toContain(
      "the prop the reader also asked the series for changes nothing either way",
    );
  });

  it("keys the replay to the picture and not to the announced name", () => {
    const base = replayKeyOf(baseState());
    expect(replayKeyOf({ ...baseState(), ariaLabel: "a different name" })).toBe(base);
    expect(replayKeyOf({ ...baseState(), valueLabels: true })).not.toBe(base);
    expect(replayKeyOf({ ...baseState(), name: "Drift" })).toBe(base);
  });
});

// ── What the stage says about the picture ────────────────────────────────────

const REPORT_ATTRS = [
  PLOT_REPORT_ATTR,
  GRID_REPORT_ATTR,
  RAMP_REPORT_ATTR,
  WORDS_REPORT_ATTR,
  CARD_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  POINTER_REPORT_ATTR,
  PILL_REPORT_ATTR,
  ENTRANCE_REPORT_ATTR,
  LOADER_REPORT_ATTR,
];

/** Every caption the stage writes must say something measurable, in the reader's language. */
const sweep = (view: View, label: string): void => {
  for (const attr of REPORT_ATTRS) {
    const node = stage(view).querySelector(`[${attr}]`);
    expect(node, `${label}: no span for ${attr}`).not.toBeNull();
    const said = (node?.textContent ?? "").trim();
    expect(said.length > 24, `${label}: ${attr} says nothing`).toBe(true);
    expect(said, `${label}: ${attr}`).not.toMatch(/undefined|NaN|\[object/);
    expect(hasCitation(said), `${label}: ${attr} carries a source citation`).toBe(false);
  }
};

describe("what the stage says about the picture", () => {
  it("says something honest in all ten spans at the defaults", async () => {
    const view = await still();
    sweep(view, "defaults");
    // The panel writes its own sentences beside the controls, outside the stage.
    expect(view.container.querySelector(`[${PANEL_HINT_ATTR}]`)).not.toBeNull();
    expect(hasCitation(hint(view))).toBe(false);
  });

  it("keeps every span honest on the canvas", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle(3);
    sweep(view, "canvas");
  });

  it("keeps every span honest with everything hanging off the chart", async () => {
    const view = await open();
    flip(view, "animate");
    await settle();
    flip(view, "valueLabels");
    flip(view, "valueFormat");
    flip(view, "cardFormat");
    choose(view, "tier", "on");
    choose(view, "pills", "pair");
    flip(view, "guest");
    flip(view, "loading");
    choose(view, "loaderType", "spinner");
    await settle(2);
    sweep(view, "everything");
  });

  it("keeps every span honest when the array came back empty", async () => {
    const view = await setOf("none");
    sweep(view, "empty");
    expect(cells(view).length).toBe(0);
    expect(hint(view)).toContain("Nothing was indexed");
    // The grid span says the same thing in the kit's own terms: the series returns null for the whole grid.
    expect(gridReport(view)).toContain(NOTHING_PAINTED);
    expect(rampReport(view)).toContain("there is no gradient in the document at all");
  });
});

// ── What the kit says, and in which language ─────────────────────────────────

describe("what a reader with another language is handed", () => {
  it("takes the loading word from the catalogue and the empty cover from nowhere", async () => {
    const english = JSON.stringify(EN_KIT_CATALOG);
    const german = JSON.stringify(DE_KIT_CATALOG);
    expect(english).toContain(`"spinner":{"loading":"${SPINNER_LOADING_EN}"`);
    expect(german).toContain(`"loading":"${SPINNER_LOADING_DE}"`);
    expect(english).not.toContain(`"${NO_DATA_TEXT}"`);
    expect(german).not.toContain(`"${NO_DATA_TEXT}"`);
    const view = await withToggled("loading");
    expect(stage(view).querySelector(LOADER_SELECTOR)?.textContent).toContain(SPINNER_LOADING_EN);
  });

  it("gives the skeleton no word to translate, and the empty cover belongs to the data array", async () => {
    const view = await still();
    flip(view, "loading");
    await settle(1);
    choose(view, "loaderType", "skeleton");
    await settle(2);
    expect((stage(view).querySelector(SKELETON_SELECTOR)?.textContent ?? "").trim()).toBe("");

    const bare = await setOf("none");
    // The cover is keyed to the array the series was handed, and the kit writes it in English itself.
    expect(cells(bare).length).toBe(0);
    expect(stage(bare).textContent).toContain(NO_DATA_TEXT);
  });

  it("hands the grid the caller's words untouched and its numbers in one format", async () => {
    const view = await setOf("signed");
    expect(rowWords(view)).toEqual(["Drift", "Slip", "Grip"]);
    expect(colWords(view)).toEqual(["Mon", "Tue", "Wed", "Thu"]);
    flip(view, "valueLabels");
    await settle(2);
    const words = centreWords(view);
    expect(words.length).toBe(12);
    expect(words.every((word) => /^-?\d+\.\d{2}$/.test(word))).toBe(true);
    expect(words).toContain("-20.00");
    expect(tickWords(view)).toEqual(["-20", "0", "20"]);
  });
});

// ── What the kit says about a pair handed over twice ─────────────────────────

describe("what the kit says about a pair handed over twice", () => {
  it("keeps the first of the two and does not mention the second", async () => {
    const warnings: string[] = [];
    const warn = console.warn;
    console.warn = (...args: unknown[]): void => {
      warnings.push(args.map(String).join(" "));
    };
    try {
      render(<HeatmapChartPlayground />);
      await settle(4);
    } finally {
      console.warn = warn;
    }
    expect(warnings.filter((line) => /duplicate|second|ignored|overwritten/i.test(line))).toEqual(
      [],
    );
  });
});
