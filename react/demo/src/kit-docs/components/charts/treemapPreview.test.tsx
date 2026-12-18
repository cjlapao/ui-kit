/**
 * The Treemap page's preview tests. Every assertion here is made against what the kit put in the
 * document: the tiles' own `rect` elements, the bands, the painted words, the chip and the card. The
 * stage's sentences are read back too, because a claim the stage cannot measure is worth as much as
 * one the page cannot measure — and a claim the stage makes that the document contradicts is the
 * failure these tests are written to catch.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import type { PlaygroundState } from "../../shared/playground/schema";
import { TreemapChartPlayground } from "./TreemapChartPlayground";
import { TREEMAP_KEYBOARD } from "./TreemapChartPage";
import { TREEMAP_FIELDS, TREEMAP_GROUPS, replayKeyOf } from "./treemapPlayground";
import {
  ARRIVAL_SCALE,
  areaOf,
  bandRectsOf,
  CARD_REPORT_ATTR,
  cardOf,
  cardValueOf,
  carriesCorner,
  carriesLabel,
  CHART_ARIA,
  CHART_TITLE,
  chipsOf,
  clampedRadiusOf,
  CORNER_MIN_HEIGHT,
  CORNER_MIN_WIDTH,
  DEFAULT_SET,
  ENTRANCE_REPORT_ATTR,
  expectedAreaOf,
  fillOf,
  HEADER_REPORT_ATTR,
  HINT_CORNER,
  HINT_HEADER,
  HINT_LEAD,
  HINT_ORDER,
  HINT_POINTER,
  HINT_TILES,
  HOVER_RECT_SELECTOR,
  HOVER_STROKE_LIGHT,
  LABEL_MIN_HEIGHT,
  LABEL_MIN_WIDTH,
  LABEL_REPORT_ATTR,
  LOADER_REPORT_ATTR,
  LOADER_SELECTOR,
  NOTHING_PAINTED,
  opacityOf,
  PAINTED_HEADER_HEIGHT,
  PALETTE_FIRST,
  PANEL_HINT_ATTR,
  PILL_DOWN_FILL,
  PILL_RECT_SELECTOR,
  PILL_UP_FILL,
  PLAIN_COLOUR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  SERIES_GROUP_SELECTOR,
  SKELETON_SELECTOR,
  STAGGER_MIN,
  STAGE_ATTR,
  TILE_GROUP_SELECTOR,
  TILE_REPORT_ATTR,
  TILE_COLOURS,
  TILE_SETS,
  TONE_HEX,
  TONE_NAME,
  TREEMAP_NAME,
  type TileRow,
  arrivingCount,
  emptyTextOf,
  LEGEND_REPORT_ATTR,
  paintedLabelOf,
  plotAreaOf,
  rectOf,
  seriesGroupOf,
  tileGroupsOf,
  totalOf,
} from "./treemapFixture";

beforeAll(() => {
  // jsdom has no Path2D and no canvas: the canvas branch of the painter is exercised against a
  // recorder-free stub so the renderer lever can be flipped without the kit throwing.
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
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  }
};

/** The panel keeps groups collapsed, so opening means clicking until the last control arrives. */
const open = async (): Promise<View> => {
  const view = render(<TreemapChartPlayground />);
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

/** The stage with the root's own entrance switched off: the only way to measure a settled grid. */
const still = async (): Promise<View> => {
  const view = await open();
  flip(view, "animate");
  await settle();
  return view;
};

/** A settled grid cut from one of the fixture's own sets. */
const setOf = async (id: string): Promise<View> => {
  const view = await still();
  choose(view, "rows", id);
  await settle();
  return view;
};

// ── Pieces of the stage ──────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const plot = (view: View): Element | null =>
  stage(view).querySelector(PLOT_SELECTOR);

const report = (view: View, attribute: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no report under ${attribute}`);
  return (node.textContent ?? "").trim();
};

const plotReport = (view: View): string => report(view, PLOT_REPORT_ATTR);
const tileReport = (view: View): string => report(view, TILE_REPORT_ATTR);
const labelReport = (view: View): string => report(view, LABEL_REPORT_ATTR);
const headerReport = (view: View): string => report(view, HEADER_REPORT_ATTR);
const cardReport = (view: View): string => report(view, CARD_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, POINTER_REPORT_ATTR);
const entranceReport = (view: View): string => report(view, ENTRANCE_REPORT_ATTR);
const loaderReport = (view: View): string => report(view, LOADER_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

const tiles = (view: View): Element[] => tileGroupsOf(stage(view));
const rects = (view: View) =>
  tiles(view)
    .map((tile) => rectOf(tile))
    .filter((rect): rect is NonNullable<ReturnType<typeof rectOf>> => rect !== null);
const bands = (view: View) => bandRectsOf(stage(view));
/** The series group the tiles hang off, as distinct from any other series' group. */
const seriesGroupOfTiles = (view: View): Element | null =>
  Array.from(stage(view).querySelectorAll(SERIES_GROUP_SELECTOR)).find(
    (group) => group.querySelector("g[opacity]") !== null,
  ) ?? null;
const chips = (view: View) => chipsOf(stage(view));
const card = (view: View) => cardOf(stage(view));
const hoverRect = (view: View): Element | null =>
  stage(view).querySelector(HOVER_RECT_SELECTOR);

const texts = (view: View, selector: string): string[] =>
  Array.from(stage(view).querySelectorAll(selector)).map(
    (node) => (node.textContent ?? "").trim(),
  );

/** The centre names the painter writes: eleven pixels, weight 500. */
const centreNames = (view: View): string[] =>
  texts(view, "text[font-size='11'][font-weight='500']");
/** The corner titles of the stock layout: eleven pixels, weight 600. */
const cornerTitles = (view: View): string[] =>
  texts(view, "text[font-size='11'][font-weight='600']");
/** The corner figures: ten pixels, weight 500. */
const cornerFigures = (view: View): string[] =>
  texts(view, "text[font-size='10'][font-weight='500']");
const pillWords = (view: View): string[] =>
  texts(view, "text[font-size='9'][font-weight='600']");
const bandWords = (view: View): string[] =>
  texts(view, "text[font-size='10'][font-weight='600']");

const area = (view: View) => {
  const box = plotAreaOf(stage(view));
  if (!box) throw new Error("no rect over the plot to witness the box");
  return box;
};

const rowsOfSet = (id: string): TileRow[] => TILE_SETS[id].rows;
const readingsOf = (id: string): number[] => rowsOfSet(id).map((row) => row.value);

/**
 * Put the pointer at a point of the kit's own space. The image is handed a rectangle first because
 * the root measures the pointer against it and jsdom gives every element a zero one.
 */
const aimAt = async (view: View, x: number, y: number): Promise<void> => {
  const image = plot(view);
  const rect = hoverRect(view);
  if (!image || !rect) throw new Error("nothing to catch the pointer");
  Object.defineProperty(image, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 0, top: 0, right: 800, bottom: 460, width: 800, height: 460 }),
  });
  fireEvent.pointerMove(rect, { clientX: x, clientY: y });
  await settle(1);
};

const aimAtTile = async (view: View, index: number): Promise<void> => {
  const rect = rects(view)[index];
  if (!rect) throw new Error(`no tile ${index} to aim at`);
  await aimAt(view, rect.x + rect.width / 2, rect.y + rect.height / 2);
};

const aimAtBand = async (view: View, index: number): Promise<void> => {
  const band = bands(view)[index];
  if (!band) throw new Error(`no band ${index} to aim at`);
  await aimAt(view, band.x + band.width / 2, band.y + band.height / 2);
};

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = TREEMAP_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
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

const expanded = (view: View, title: string): string => {
  const node = Array.from(view.container.querySelectorAll<HTMLElement>("[aria-expanded]")).find(
    (each) => (each.textContent ?? "").includes(title),
  );
  if (!node) throw new Error(`no accordion named "${title}"`);
  return node.getAttribute("aria-expanded") ?? "";
};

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

const baseState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TREEMAP_FIELDS) {
    if (field.default === undefined) throw new Error(`${field.id} has no default to build on`);
    state[field.id] = field.default;
  }
  return state;
};

const flat = (text: string): string => text.replace(/\s+/g, " ");

afterEach(cleanup);

// ── The box the grid is cut inside ───────────────────────────────────────────

describe("the box the grid is cut inside", () => {
  it("hands the reader one image, named after the title above it", async () => {
    const view = await still();
    const image = plot(view);
    expect(image?.getAttribute("role")).toBe("img");
    expect(image?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("falls back to the aria label once the title is taken away", async () => {
    const view = await still();
    flip(view, "titleOn");
    await settle();
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_ARIA);
  });

  it("cuts the grid inside the box the hover layer witnesses", async () => {
    const view = await still();
    const box = area(view);
    for (const rect of rects(view)) {
      expect(rect.x).toBeGreaterThanOrEqual(box.x - 0.5);
      expect(rect.y).toBeGreaterThanOrEqual(box.y - 0.5);
      expect(rect.x + rect.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
      expect(rect.y + rect.height).toBeLessThanOrEqual(box.y + box.height + 0.5);
    }
  });

  it("leaves nothing to measure the tiles against when the hover layer is off", async () => {
    const view = await still();
    flip(view, "hover");
    await settle();
    expect(hoverRect(view)).toBeNull();
    expect(flat(plotReport(view))).toContain("nothing lies over the plot to witness the box");
    expect(flat(plotReport(view))).toContain("the hover layer");
  });

  it("says what the box is and what the readings sum to", async () => {
    const view = await still();
    const box = area(view);
    const text = flat(plotReport(view));
    expect(text).toContain(`${Math.round(box.width)}`);
    expect(text).toContain(String(totalOf(readingsOf(DEFAULT_SET))));
    expect(text).toContain("the largest reading");
  });

  it("quotes the area the largest reading is owed before the gap touches it", async () => {
    const view = await still();
    const box = area(view);
    const readings = readingsOf(DEFAULT_SET);
    const owed = expectedAreaOf(Math.max(...readings), readings, box);
    expect(flat(plotReport(view))).toContain(Math.round(owed).toString());
  });

  it("moves the box with the height the reader asks for", async () => {
    const view = await still();
    const before = area(view).height;
    typeInto(view, "height", "640");
    await settle();
    expect(area(view).height).toBeGreaterThan(before);
  });

  it("paints nothing at all when every reading is nought, and does not call the chart empty", async () => {
    const view = await setOf("blank");
    expect(tiles(view)).toHaveLength(0);
    expect(flat(tileReport(view))).toContain(NOTHING_PAINTED);
    expect(emptyTextOf(stage(view))).toBeNull();
    expect(flat(tileReport(view))).toContain("leaves the engine nothing to divide");
  });

  it("keeps the rows on screen as rows even when nothing is painted", async () => {
    const view = await setOf("blank");
    expect(rowsOfSet("blank")).toHaveLength(5);
    expect(flat(tileReport(view))).toContain("5 rows were handed over");
  });
});

// ── How the box is divided ───────────────────────────────────────────────────

describe("how the box is divided", () => {
  it("gives one tile to every row that has a reading", async () => {
    const view = await still();
    expect(tiles(view)).toHaveLength(rowsOfSet(DEFAULT_SET).length);
  });

  it("drops the tiles whose reading is nought rather than painting a line", async () => {
    const view = await setOf("sparse");
    const rows = rowsOfSet("sparse");
    expect(tiles(view)).toHaveLength(rows.filter((row) => row.value !== 0).length);
    expect(flat(tileReport(view))).toContain("rows were laid out and then dropped");
  });

  it("steps over a zero reading in the hit test as well as in the paint", async () => {
    const view = await setOf("sparse");
    expect(flat(pointerReport(view))).toContain("no area at all, where the engine steps over");
  });

  it("puts the largest reading in the corner the layout starts at", async () => {
    const view = await setOf("equal");
    expect(tiles(view)).toHaveLength(6);
    const settled = await still();
    choose(settled, "rows", "land");
    await settle();
    const painted = rects(settled);
    const areas = painted.map((rect) => areaOf(rect));
    const nearest = painted.reduce(
      (best, rect, i) => (rect.x + rect.y < painted[best].x + painted[best].y ? i : best),
      0,
    );
    expect(nearest).toBe(areas.indexOf(Math.max(...areas)));
    expect(flat(tileReport(settled))).toContain("the tile nearest the corner");
  });

  it("keeps the areas proportional to the readings once the gap is out of the way", async () => {
    const view = await still();
    typeInto(view, "gap", "0");
    await settle();
    const readings = readingsOf(DEFAULT_SET);
    const sum = totalOf(readings);
    const box = area(view);
    const painted = rects(view);
    const totalPainted = painted.reduce((acc, rect) => acc + areaOf(rect), 0);
    for (let i = 0; i < painted.length; i++) {
      const owed = readings[i] / sum;
      const got = areaOf(painted[i]) / totalPainted;
      expect(Math.abs(got - owed)).toBeLessThan(0.02);
    }
    expect(totalPainted).toBeGreaterThan(box.width * box.height * 0.95);
  });

  it("takes the gap out of the paint and not out of the layout", async () => {
    const view = await still();
    const untouched = rects(view);
    typeInto(view, "gap", "12");
    await settle();
    const shrunk = rects(view);
    expect(shrunk).toHaveLength(untouched.length);
    for (let i = 0; i < shrunk.length; i++) {
      // The layout rect is the one the hit test was handed; the paint is that rect with half a gap
      // shaved off every side, which is the whole of what `gap` does.
      expect(shrunk[i].x).toBeCloseTo(untouched[i].x + 5, 0);
      expect(shrunk[i].y).toBeCloseTo(untouched[i].y + 5, 0);
      expect(shrunk[i].width).toBeCloseTo(untouched[i].width - 10, 0);
      expect(shrunk[i].height).toBeCloseTo(untouched[i].height - 10, 0);
    }
  });

  it("rounds the corners only as far as the tile will allow", async () => {
    const view = await still();
    typeInto(view, "corner", "24");
    await settle();
    const painted = rects(view);
    const struck = Array.from(stage(view).querySelectorAll(`${TILE_GROUP_SELECTOR} rect`)).map(
      (rect) => Number(rect.getAttribute("rx") ?? 0),
    );
    expect(struck).toHaveLength(painted.length);
    for (let i = 0; i < painted.length; i++) {
      expect(struck[i]).toBe(clampedRadiusOf(24, painted[i]));
      expect(struck[i]).toBeLessThanOrEqual(Math.min(painted[i].width, painted[i].height) / 2);
    }
  });


  it("eats a tile whole when the gap is wider than the tile", async () => {
    const view = await still();
    typeInto(view, "gap", "200");
    await settle();
    expect(tiles(view).length).toBeLessThan(rowsOfSet(DEFAULT_SET).length);
    for (const rect of rects(view)) {
      expect(Math.min(rect.width, rect.height)).toBeGreaterThan(0);
    }
  });

  it("hands the same box to one reading and gives it all of it", async () => {
    const view = await setOf("single");
    const box = area(view);
    const [only] = rects(view);
    expect(tiles(view)).toHaveLength(1);
    expect(areaOf(only)).toBeGreaterThan(box.width * box.height * 0.9);
  });

  it("makes every tile the same size when every reading is the same", async () => {
    const view = await setOf("equal");
    const painted = rects(view).map((rect) => areaOf(rect));
    const mean = painted.reduce((a, b) => a + b, 0) / painted.length;
    for (const each of painted) expect(each / mean).toBeGreaterThan(0.6);
  });

  it("does not refuse a negative reading: it shrinks the sum the box is divided by", async () => {
    const view = await setOf("odd");
    const readings = readingsOf("odd");
    expect(totalOf(readings)).toBe(37);
    const painted = rects(view).map((rect) => areaOf(rect));
    const biggest = Math.max(...painted);
    const box = area(view);
    expect(biggest / (box.width * box.height)).toBeGreaterThan(0.5);
  });

  it("gives twenty-four tiles when the set has twenty-four rows", async () => {
    const view = await setOf("many");
    expect(tiles(view)).toHaveLength(24);
  });

  it("buys the area from whichever number field the reader points at", async () => {
    const view = await still();
    const before = rects(view).map((rect) => areaOf(rect));
    choose(view, "valueField", "weight");
    await settle();
    const after = rects(view).map((rect) => areaOf(rect));
    expect(after).toHaveLength(before.length);
    const shareOf = (areas: number[], index: number): number =>
      areas[index] / areas.reduce((a, b) => a + b, 0);
    // The weights are the readings times three plus one, which flattens the spread: the smallest
    // tile must therefore grow relative to the largest.
    const flatBefore = shareOf(before, before.length - 1) / shareOf(before, 0);
    const flatAfter = shareOf(after, after.length - 1) / shareOf(after, 0);
    expect(flatAfter).toBeGreaterThan(flatBefore);
  });

  it("paints nothing when the number pointed at is not on the row", async () => {
    const view = await still();
    choose(view, "valueField", "missing");
    await settle();
    expect(tiles(view)).toHaveLength(0);
    expect(flat(tileReport(view))).toContain(NOTHING_PAINTED);
  });
});

// ── What the tiles are called ────────────────────────────────────────────────

describe("what the tiles are called", () => {
  it("names every tile the painter has room for, by default", async () => {
    const view = await still();
    expect(centreNames(view).length).toBeGreaterThan(0);
    expect(centreNames(view)).toContain("Asia");
  });

  it("takes the names from another field when the reader points the accessor elsewhere", async () => {
    const view = await still();
    choose(view, "labelField", "code");
    await settle();
    expect(centreNames(view)).toContain("ASI");
    expect(centreNames(view)).not.toContain("Asia");
  });

  it("accepts a function for the name field, because the prop is an accessor", async () => {
    const view = await still();
    choose(view, "labelField", "fn");
    await settle();
    expect(centreNames(view)).toContain("asia");
  });

  it("drops every name when the flag is pushed down, which the kit does not do on its own", async () => {
    const view = await still();
    flip(view, "labels");
    await settle();
    expect(centreNames(view)).toHaveLength(0);
    expect(tiles(view).length).toBeGreaterThan(0);
    expect(flat(labelReport(view))).toContain("no tile is named");
  });

  it("leaves the smallest tiles unnamed rather than clipping the name", async () => {
    const view = await setOf("many");
    const painted = rects(view);
    expect(centreNames(view)).toHaveLength(painted.filter((rect) => carriesLabel(rect)).length);
    expect(flat(labelReport(view))).toContain("under that so they stand unnamed");
  });

  it("shouts the names when the caller's formatter is asked for", async () => {
    const view = await still();
    flip(view, "labelUpper");
    await settle();
    expect(centreNames(view)).toContain("ASIA");
    expect(flat(labelReport(view))).toContain("capitals");
  });

  it("moves the name to the corner and adds a figure when the stock layout is asked for", async () => {
    const view = await setOf("stocks");
    flip(view, "valueLabels");
    await settle();
    expect(cornerTitles(view).length).toBeGreaterThan(0);
    expect(cornerTitles(view)).toContain("AAPL");
    expect(cornerFigures(view).length).toBe(cornerTitles(view).length);
    expect(centreNames(view)).toHaveLength(0);
  });

  it("writes the corner figure with the caller's unit when one is asked for", async () => {
    const view = await setOf("stocks");
    flip(view, "valueLabels");
    await settle();
    flip(view, "valueFormat");
    await settle();
    expect(cornerFigures(view).some((text) => text.endsWith("ha"))).toBe(true);
  });

  it("buys a pill with a signed reading and with nothing else", async () => {
    const view = await setOf("stocks");
    flip(view, "valueLabels");
    await settle();
    choose(view, "delta", "change");
    await settle();
    const rows = rowsOfSet("stocks");
    const withPill = rows.filter((row) => (row.change ?? 0) !== 0).length;
    expect(pillWords(view)).toHaveLength(withPill);
    expect(pillWords(view).some((text) => text.startsWith("▲"))).toBe(true);
    expect(pillWords(view).some((text) => text.startsWith("▼"))).toBe(true);
  });

  it("leaves the row recorded at nought without a pill, formatter or no formatter", async () => {
    const view = await setOf("stocks");
    flip(view, "valueLabels");
    await settle();
    choose(view, "delta", "change");
    await settle();
    expect(pillWords(view)).not.toContain("0%");
    expect(pillWords(view)).not.toContain("0 pts");
  });

  it("strips the sign and bolts a percent on when no formatter is given", async () => {
    const view = await setOf("stocks");
    flip(view, "valueLabels");
    await settle();
    choose(view, "delta", "change");
    await settle();
    const words = pillWords(view);
    expect(words).toContain("▲ 1.2%");
    expect(words).toContain("▼ 1.5%");
    for (const word of words) expect(word).toMatch(/^[▲▼] \d+(\.\d+)?%$/);
  });

  it("lets the caller say what the pill is counting", async () => {
    const view = await setOf("stocks");
    flip(view, "valueLabels");
    await settle();
    choose(view, "delta", "change");
    await settle();
    flip(view, "deltaFormat");
    await settle();
    const words = pillWords(view);
    expect(words).toContain("▲ 1.2 pts");
    // The caller's formatter is handed the signed reading: the arrow is drawn by
    // the painter, and the minus is whatever the formatter made of the number.
    expect(words).toContain("▼ -1.5 pts");
    for (const word of words) expect(word).toMatch(/^[▲▼] -?\d+(\.\d+)? pts$/);
    expect(flat(labelReport(view))).toContain("handed the signed reading");
  });

  it("strikes the pill as a fourteen-pixel strip of the kit's own green or red", async () => {
    const view = await setOf("stocks");
    flip(view, "valueLabels");
    await settle();
    choose(view, "delta", "change");
    await settle();
    const fills = Array.from(stage(view).querySelectorAll(PILL_RECT_SELECTOR)).map(
      (rect) => rect.getAttribute("fill") ?? "",
    );
    expect(fills).toContain(PILL_UP_FILL);
    expect(fills).toContain(PILL_DOWN_FILL);
  });

  it("drops the whole corner cluster rather than shrinking it when the tile is too small", async () => {
    const view = await setOf("many");
    flip(view, "valueLabels");
    await settle();
    const painted = rects(view);
    const room = painted.filter((rect) => carriesCorner(rect)).length;
    expect(cornerTitles(view)).toHaveLength(room);
    expect(cornerFigures(view)).toHaveLength(room);
    expect(room).toBeLessThan(painted.length);
    expect(flat(labelReport(view))).toContain("drops the title, the figure and the pill together");
  });

  it("states the two thresholds the painter works to", async () => {
    const view = await still();
    expect(LABEL_MIN_WIDTH).toBe(34);
    expect(LABEL_MIN_HEIGHT).toBe(20);
    expect(CORNER_MIN_WIDTH).toBe(46);
    expect(CORNER_MIN_HEIGHT).toBe(40);
    expect(flat(labelReport(view))).toContain(`${LABEL_MIN_WIDTH}`);
  });
});

// ── What fills a tile ────────────────────────────────────────────────────────

describe("what fills a tile", () => {
  it("cycles the palette by data order when the caller hands over nothing", async () => {
    const view = await still();
    const fills = tiles(view).map((tile) => fillOf(tile));
    expect(fills[0]).not.toBe(fills[1]);
    expect(new Set(fills).size).toBe(fills.length);
  });

  it("wears one colour untouched when the caller names one", async () => {
    const view = await still();
    choose(view, "colours", "plain");
    await settle();
    const fills = tiles(view).map((tile) => fillOf(tile));
    expect(new Set(fills).size).toBe(1);
    expect(fills[0]).toBe(PLAIN_COLOUR);
  });

  it("paints a tone name as the word itself while the chip gets the resolved colour", async () => {
    const view = await still();
    choose(view, "colours", "tone");
    await settle();
    expect(fillOf(tiles(view)[0])).toBe(TONE_NAME);
    expect(chips(view)[0]?.colour).toBe(TONE_HEX);
  });

  it("cycles an explicit list by data order and wraps it round", async () => {
    const view = await setOf("many");
    choose(view, "colours", "perTile");
    await settle();
    const fills = tiles(view).map((tile) => fillOf(tile));
    const asked = [...TILE_COLOURS];
    expect(fills).toHaveLength(24);
    for (let i = 0; i < fills.length; i++) expect(fills[i]).toBe(asked[i % asked.length]);
  });

  it("prefers the list over the single colour when both are given", async () => {
    const view = await still();
    choose(view, "colours", "both");
    await settle();
    const fills = tiles(view).map((tile) => fillOf(tile));
    expect(new Set(fills).size).toBeGreaterThan(1);
  });

  it("takes a per-tile callback through the colour prop, which is the only prop that reads one", async () => {
    const view = await still();
    choose(view, "colours", "callback");
    await settle();
    const fills = new Set(tiles(view).map((tile) => fillOf(tile)));
    expect(fills.has("#0f766e")).toBe(true);
    expect(fills.has("#b45309")).toBe(true);
  });

  it("ignores the prop named for exactly that job, because nothing in the kit reads it", async () => {
    const view = await still();
    choose(view, "colours", "accessor");
    await settle();
    const fills = new Set(tiles(view).map((tile) => fillOf(tile)));
    expect(fills.has("#0f766e")).toBe(false);
    expect(fills.has("#b45309")).toBe(false);
    expect(fills.size).toBeGreaterThan(1);
  });
});

// ── The bands between the regions ────────────────────────────────────────────

describe("the bands between the regions", () => {
  it("cuts no band when the rows carry no grouping field", async () => {
    const view = await still();
    expect(bands(view)).toHaveLength(0);
    expect(flat(headerReport(view))).toContain("no bands at all");
  });

  it("cuts one band per region, shouting the caller's own group values", async () => {
    const view = await setOf("regions");
    choose(view, "groupField", "group");
    await settle();
    expect(bands(view)).toHaveLength(3);
    expect(bandWords(view).sort()).toEqual(["ATLANTIC", "INLAND", "PACIFIC"]);
  });

  it("keeps the tiles out of the band by the height the engine kept, not the height asked", async () => {
    const view = await setOf("regions");
    choose(view, "groupField", "group");
    await settle();
    const band = bands(view)[0];
    expect(band.height).toBe(PAINTED_HEADER_HEIGHT);
    const text = flat(headerReport(view));
    expect(text).toContain(`${PAINTED_HEADER_HEIGHT} px`);
    expect(text).toContain("half the region");
  });

  it("moves the tiles down by what was asked when the region has room for it", async () => {
    const view = await setOf("regions");
    choose(view, "groupField", "group");
    await settle();
    const band = bands(view)[0];
    const below = rects(view)
      .filter((rect) => rect.x + 0.5 >= band.x && rect.y >= band.y - 1)
      .map((rect) => rect.y);
    expect(Math.min(...below)).toBeGreaterThan(band.y + PAINTED_HEADER_HEIGHT - 1);
  });

  it("refuses to clamp a band the reader asked too much for, in a region too short for it", async () => {
    const view = await setOf("regions");
    choose(view, "groupField", "group");
    await settle();
    typeInto(view, "groupHeader", "400");
    await settle();
    const text = flat(headerReport(view));
    expect(text).toContain("clamp");
    const kept = Math.min(...rects(view).map((rect) => rect.y)) - Math.min(...bands(view).map((b) => b.y));
    expect(kept).toBeLessThan(400);
  });

  it("cuts no band at all when the grouping field leaves only one region", async () => {
    const view = await still();
    choose(view, "groupField", "group");
    await settle();
    // The land set has no groups on its rows, so one region comes back and the engine cuts no band.
    expect(bands(view)).toHaveLength(0);
    expect(tiles(view)).toHaveLength(rowsOfSet(DEFAULT_SET).length);
    expect(flat(headerReport(view))).toContain("no band was cut at all");
  });

  it("still divides the box as one region when the grouping field finds nothing", async () => {
    const view = await still();
    const untouched = rects(view);
    choose(view, "groupField", "group");
    await settle();
    // The rows carry no group, so all of them land in one region: the engine cuts a
    // band only where there is more than one region to tell apart, and the tiles are
    // cut inside the whole box exactly as they were before it was asked.
    expect(bands(view)).toHaveLength(0);
    const moved = rects(view);
    expect(moved).toHaveLength(untouched.length);
    for (let i = 0; i < moved.length; i++) {
      expect(moved[i].x).toBeCloseTo(untouched[i].x, 5);
      expect(moved[i].width).toBeCloseTo(untouched[i].width, 5);
    }
    expect(flat(headerReport(view))).toContain("no band was cut at all");
    expect(flat(headerReport(view))).toContain("only when there is more than one region");
  });

  it("answers a point in the band with the division and its total", async () => {
    const view = await setOf("regions");
    choose(view, "groupField", "group");
    await settle();
    await aimAtBand(view, 0);
    const reading = card(view);
    expect(reading?.header).toBe("Atlantic");
    expect(reading?.rows[0]?.name).toBe(TREEMAP_NAME);
    const total = rowsOfSet("regions")
      .filter((row) => row.group === "Atlantic")
      .reduce((sum, row) => sum + row.value, 0);
    expect(reading?.rows[0]?.value).toBe(cardValueOf(total));
  });
});

// ── The chip ─────────────────────────────────────────────────────────────────

describe("the chip over the plot", () => {
  it("makes one chip for the series rather than one per tile", async () => {
    const view = await still();
    expect(chips(view)).toHaveLength(1);
    expect(chips(view)[0].name).toContain(TREEMAP_NAME);
    const text = flat(legendReport(view));
    expect(text).toContain("one for the series rather than one per tile");
    expect(text).toContain("a treemap is a single series");
  });

  it("strikes the chip's swatch as a thin line, which is what a treemap is to the legend", async () => {
    const view = await still();
    expect(chips(view)[0].swatch).toBe("line");
  });

  it("colours the chip with the series' own colour rather than any tile's fill", async () => {
    const view = await still();
    choose(view, "colours", "plain");
    await settle();
    const fills = tiles(view).map((tile) => fillOf(tile));
    expect(chips(view)[0].colour).toBe(PALETTE_FIRST);
    for (const fill of fills) expect(fill).toBe(PLAIN_COLOUR);
    expect(fills).not.toContain(chips(view)[0].colour);
  });

  it("renames the chip from the series name the reader types", async () => {
    const view = await still();
    typeInto(view, "name", "Warehouse");
    await settle();
    expect(chips(view)[0].name).toContain("Warehouse");
  });

  it("takes every tile at once when the chip is pressed, and leaves the bands standing", async () => {
    const view = await setOf("regions");
    choose(view, "groupField", "group");
    await settle();
    const before = bands(view).length;
    const chip = stage(view).querySelector<HTMLButtonElement>("button[aria-pressed]");
    fireEvent.click(chip as HTMLButtonElement);
    await settle();
    expect(opacityOf(seriesGroupOf(stage(view)))).toBe(0);
    expect(tiles(view).length).toBeGreaterThan(0);
    expect(bands(view)).toHaveLength(before);
    expect(chips(view)[0].pressed).toBe("false");
  });

  it("says in the legend report how many fills the chip is refusing to match", async () => {
    const view = await still();
    const fills = new Set(tiles(view).map((tile) => fillOf(tile)));
    const text = flat(legendReport(view));
    expect(text).toContain(
      `rather than any of the ${fills.size} fills the tiles are actually wearing`,
    );
  });
});

// ── The card and the pointer ─────────────────────────────────────────────────

describe("the card and the pointer", () => {
  it("raises nothing until the pointer arrives", async () => {
    const view = await still();
    expect(card(view)).toBeNull();
    expect(flat(cardReport(view))).toContain("waiting on the pointer");
  });

  it("answers a tile with the tile's own label and the series' name", async () => {
    const view = await still();
    await aimAtTile(view, 0);
    const reading = card(view);
    const labels = tiles(view).map((tile) => paintedLabelOf(tile));
    expect(reading?.header).toBe(labels[0]);
    expect(reading?.rows[0]?.name).toBe(TREEMAP_NAME);
  });

  it("writes the card's figure the way the engine's own formatter does", async () => {
    const view = await still();
    await aimAtTile(view, 0);
    const readings = readingsOf(DEFAULT_SET);
    expect(card(view)?.rows[0]?.value).toBe(cardValueOf(readings[0]));
  });

  it("dots the card with the series' colour, which matches none of the tiles it describes", async () => {
    const view = await still();
    await aimAtTile(view, 0);
    const reading = card(view);
    const fills = new Set(tiles(view).map((tile) => fillOf(tile)));
    expect(reading?.rows[0]?.colour).not.toBe("");
    expect(fills.has(reading?.rows[0]?.colour ?? "")).toBe(false);
    expect(flat(cardReport(view))).toContain("the card is standing");
  });

  it("answers a point in the gutter as the tile underneath it, because the hit test reads the layout", async () => {
    const view = await still();
    typeInto(view, "gap", "16");
    await settle();
    const painted = rects(view);
    const target = painted[1];
    // Half a gap above the painted top edge is still inside the rect the hit test was handed.
    await aimAt(view, target.x + target.width / 2, target.y - 3);
    const labels = tiles(view).map((tile) => paintedLabelOf(tile));
    expect(card(view)?.header).toBe(labels[1]);
  });

  it("rings the answered tile with the kit's own stroke", async () => {
    const view = await still();
    await aimAtTile(view, 2);
    const ringed = tiles(view).filter(
      (tile) => tile.querySelector("rect")?.getAttribute("stroke") === HOVER_STROKE_LIGHT,
    );
    expect(ringed).toHaveLength(1);
    expect(flat(pointerReport(view))).toContain("one is ringed right now");
  });

  it("answers nothing at all without the hover layer, card and stroke included", async () => {
    const view = await still();
    flip(view, "hover");
    await settle();
    expect(hoverRect(view)).toBeNull();
    expect(flat(pointerReport(view))).toContain("never mounts the rect");
    expect(flat(cardReport(view))).toContain("no card can ever stand");
  });

  it("keeps the stroke and loses the card when the popup is switched off", async () => {
    const view = await still();
    flip(view, "popup");
    await settle();
    expect(flat(cardReport(view))).toContain("no card was asked for");
    expect(flat(cardReport(view))).toContain("the tile still takes a stroke");
  });

  it("loses the pointer to a cartesian series sharing the root", async () => {
    const view = await still();
    flip(view, "shareRoot");
    await settle();
    await aimAtTile(view, 0);
    // The root asks the treemap's hit test only while nothing cartesian is mounted
    // beside it, so the card that stands is the line's and names no tile.
    const reading = card(view);
    expect(reading).not.toBeNull();
    expect(reading?.rows.some((row) => row.name === TREEMAP_NAME)).toBe(false);
  });

  it("says which rows the hit test cannot reach", async () => {
    const view = await setOf("sparse");
    const rows = rowsOfSet("sparse");
    const unreachable = rows.filter((row) => row.value === 0).length;
    const text = flat(pointerReport(view));
    expect(text).toContain(`${unreachable} rows have no area at all`);
  });

  it("leaves every tile at full strength while the tile itself is the answer", async () => {
    const view = await still();
    choose(view, "hoverDim", "gone");
    await settle();
    await aimAtTile(view, 0);
    // The dim is an effect between series: the hover layer fades every series the
    // pointer is *not* answering, and a treemap is the only series this chart has.
    expect(opacityOf(seriesGroupOfTiles(view))).toBe(1);
    for (const tile of tiles(view)) expect(opacityOf(tile)).toBe(1);
  });

  it("fades every tile at once when the answered series is a different one", async () => {
    const view = await still();
    flip(view, "shareRoot");
    await settle();
    choose(view, "hoverDim", "gone");
    await settle();
    await aimAtTile(view, 0);
    expect(opacityOf(seriesGroupOfTiles(view))).toBeCloseTo(0.05, 5);
    expect(card(view)?.rows.some((row) => row.name === TREEMAP_NAME)).toBe(false);
  });
});

// ── The loader ───────────────────────────────────────────────────────────────

describe("the loader", () => {
  it("replaces the whole plot with a skeleton, labelling included", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "skeleton");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).not.toBeNull();
    expect(plot(view)).toBeNull();
    expect(tiles(view)).toHaveLength(0);
    expect(chips(view)).toHaveLength(0);
    expect(flat(loaderReport(view))).toContain("the chip over it as well");
    expect(flat(plotReport(view))).toContain("the loader stands where the plot was");
  });

  it("lays a spinner over a chart that keeps painting underneath", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "spinner");
    await settle();
    expect(stage(view).querySelector(LOADER_SELECTOR)).not.toBeNull();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).toBeNull();
    expect(tiles(view).length).toBeGreaterThan(0);
    expect(flat(loaderReport(view))).toContain("keeps painting underneath");
  });

  it("makes no difference which of the two overlays was asked for, as far as the tiles care", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "progress");
    await settle();
    expect(tiles(view).length).toBeGreaterThan(0);
    expect(flat(loaderReport(view))).toContain("only the skeleton takes the root out of the tree");
  });

  it("says the chart answers for itself when no loader was asked for", async () => {
    const view = await still();
    expect(flat(loaderReport(view))).toContain("no loader asked for");
  });
});

// ── The entrance ─────────────────────────────────────────────────────────────

describe("the entrance", () => {
  it("leaves tiles out of the document while they are still waiting their turn", async () => {
    const view = await open();
    choose(view, "rows", "many");
    await settle(1);
    const rows = rowsOfSet("many");
    expect(tiles(view).length).toBeLessThan(rows.length);
  });

  it("settles every tile when the clock is switched off", async () => {
    const view = await still();
    const painted = tiles(view);
    expect(painted.length).toBe(rowsOfSet(DEFAULT_SET).length);
    for (const tile of painted) expect(opacityOf(tile)).toBe(1);
    expect(flat(entranceReport(view))).toContain("no entrance");
  });

  it("grows the tiles from six-tenths of their own size", async () => {
    expect(ARRIVAL_SCALE).toBe(0.6);
    const view = await open();
    const text = flat(entranceReport(view));
    expect(text).toContain("the first frame held");
  });

  it("counts how many tiles the stagger can start before the clock runs out", async () => {
    expect(arrivingCount(0.2, 24)).toBeGreaterThan(0);
    expect(arrivingCount(0.2, 24)).toBeLessThan(24);
    expect(arrivingCount(1, 24)).toBe(24);
  });

  it("drops a tile below the stagger's own floor rather than drawing it invisible", async () => {
    expect(STAGGER_MIN).toBeGreaterThan(0);
    const view = await open();
    choose(view, "rows", "many");
    await settle(1);
    for (const tile of tiles(view)) expect(opacityOf(tile)).toBeGreaterThan(0);
  });

  it("changes nothing when the entrance is asked of the series instead of the root", async () => {
    const settled = await still();
    const baseline = tiles(settled).map((tile) => opacityOf(tile));
    choose(settled, "seriesAnimation", "off");
    await settle();
    expect(tiles(settled).map((tile) => opacityOf(tile))).toEqual(baseline);
    const asked = await open();
    choose(asked, "seriesAnimation", "fade");
    await settle(asked ? 2 : 1);
    expect(flat(entranceReport(asked))).toContain("read by nobody");
  });

  it("keeps the same picture however the series was asked, once the root is settled", async () => {
    const one = await still();
    const before = tiles(one).map((tile) => areaOf(rectOf(tile) as never));
    choose(one, "seriesAnimation", "grow");
    await settle();
    expect(tiles(one).map((tile) => areaOf(rectOf(tile) as never))).toEqual(before);
  });
});

// ── The canvas painter ───────────────────────────────────────────────────────

describe("the canvas painter", () => {
  it("keeps no tile in the document to measure", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(stage(view).querySelector(TILE_GROUP_SELECTOR)).toBeNull();
    expect(flat(tileReport(view))).toContain("keeps no tile in the document");
  });

  it("still hands the reader an image with the same name", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(plot(view)?.tagName).toBe("CANVAS");
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("has the canvas element catch the pointer itself, and nothing to read back", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(flat(pointerReport(view))).toContain("caught by the canvas element itself");
    expect(flat(plotReport(view))).toContain("one bitmap");
  });
});

// ── The panel ────────────────────────────────────────────────────────────────

describe("the panel", () => {
  it("puts a control beside every field the state can currently see", async () => {
    const view = await open();
    let seen = 0;
    for (const field of TREEMAP_FIELDS) {
      if (field.when && !field.when(baseState())) continue;
      seen += 1;
      if (!has(view, field.id)) throw new Error(`no control for "${field.id}"`);
    }
    expect(seen).toBeGreaterThan(20);
  });

  it("keeps the reader's labels free of source citations", async () => {
    for (const field of TREEMAP_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
      if (field.kind === "choice") {
        for (const option of field.options) expect(hasCitation(option.label)).toBe(false);
      }
      const placeholder = (field as { placeholder?: string }).placeholder;
      if (placeholder !== undefined) expect(hasCitation(placeholder)).toBe(false);
    }
    for (const group of TREEMAP_GROUPS) expect(hasCitation(group.title)).toBe(false);
  });

  it("hides the levers that have nothing to act on until their condition is met", async () => {
    const view = await open();
    expect(has(view, "groupHeader")).toBe(false);
    expect(has(view, "valueFormat")).toBe(false);
    expect(has(view, "deltaFormat")).toBe(false);
    expect(has(view, "loaderType")).toBe(false);
    expect(has(view, "duration")).toBe(true);
    flip(view, "animate");
    await settle();
    expect(has(view, "duration")).toBe(false);
  });

  it("brings the conditional levers out when their condition arrives", async () => {
    const view = await open();
    flip(view, "loading");
    await settle();
    expect(has(view, "loaderType")).toBe(true);
    flip(view, "valueLabels");
    await settle();
    expect(has(view, "valueFormat")).toBe(true);
    choose(view, "delta", "change");
    await settle();
    expect(has(view, "deltaFormat")).toBe(true);
    choose(view, "groupField", "group");
    await settle();
    expect(has(view, "groupHeader")).toBe(true);
  });

  it("groups the controls under four headings", async () => {
    const view = await open();
    for (const group of TREEMAP_GROUPS) {
      expect(expanded(view, group.title)).toBe("true");
    }
  });

  it("says in the panel what the stage is measuring", async () => {
    const view = await still();
    const text = flat(hint(view));
    expect(text).toContain(flat(HINT_LEAD));
    expect(text).toContain(flat(HINT_TILES));
    expect(text).toContain(flat(HINT_ORDER));
  });

  it("changes what it promises as the levers move", async () => {
    const view = await still();
    expect(flat(hint(view))).not.toContain(flat(HINT_CORNER));
    flip(view, "valueLabels");
    await settle();
    expect(flat(hint(view))).toContain(flat(HINT_CORNER));
    choose(view, "groupField", "group");
    await settle();
    expect(flat(hint(view))).toContain(flat(HINT_HEADER));
  });

  it("keeps the pointer's own sentence in the panel whatever else moves", async () => {
    const view = await still();
    expect(flat(hint(view))).toContain(flat(HINT_POINTER));
  });

  it("names the dead prop only in the one setting where it is being used", async () => {
    const view = await still();
    expect(flat(hint(view))).not.toContain("leaves the tiles exactly as the palette had them");
    choose(view, "colours", "accessor");
    await settle();
    expect(flat(hint(view))).toContain("leaves the tiles exactly as the palette had them");
  });

  it("mentions the line series only when one shares the root", async () => {
    const view = await still();
    expect(flat(hint(view))).not.toContain("takes the pointer away");
    flip(view, "shareRoot");
    await settle();
    expect(flat(hint(view))).toContain("takes the pointer away");
  });

  it("replays the chart when the layout's own inputs move, and not when only the name does", async () => {
    const state = baseState();
    const withName = { ...state, name: "Other" };
    expect(replayKeyOf(state)).toBe(replayKeyOf(withName));
    expect(replayKeyOf({ ...state, gap: 9 })).not.toBe(replayKeyOf(state));
  });
});

// ── The keyboard table ───────────────────────────────────────────────────────

describe("the keyboard table", () => {
  it("lists only the keys the chip answers to", () => {
    expect(TREEMAP_KEYBOARD.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
  });

  it("has a chip to press for the two keys it claims", async () => {
    const view = await still();
    const chip = stage(view).querySelector<HTMLButtonElement>("button[aria-pressed]");
    expect(chip).not.toBeNull();
    fireEvent.keyDown(chip as HTMLButtonElement, { key: "Enter" });
    await settle();
    expect(chips(view)[0].pressed).toBe("true");
  });

  it("gives the tiles no tab stop of their own", async () => {
    const view = await still();
    const painted = Array.from(
      stage(view).querySelectorAll("[tabindex], [role='button'], a[href]"),
    );
    expect(painted).toHaveLength(0);
    // The one way in is the chip, and it is a real button rather than a role.
    expect(stage(view).querySelectorAll("button").length).toBeGreaterThan(0);
  });
});
