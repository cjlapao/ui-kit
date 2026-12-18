/**
 * Guards for the Scatter & Bubble stage.
 *
 * Every claim here is read out of what the kit painted into jsdom — the `g[data-chart-series]` groups,
 * the `path` strings inside them, the HTML the legend and the card put over the plot, the tick labels the
 * axes wrote — or out of the fixture's restatement of the kit's own engine. The arithmetic is therefore
 * checked twice: against the document, and against the mirror of `computeScatterGeometry`, so a change to
 * the kit's maths fails here instead of quietly making a caption wrong.
 *
 * jsdom shapes the rest: no layout, so the plot keeps the kit's 800-px fallback width and only the height
 * the caller named moves; the pointer is put on the plot by handing the image a rectangle; and the
 * entrance runs on a clock jsdom does not advance far, which is why nearly every test starts from
 * `still()` — the stage with `animation={false}` — and the entrance tests are the deliberate exception.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { ScatterChartPlayground } from "./ScatterChartPlayground";
import type { PlaygroundState } from "../../shared/playground/schema";
import {
  SCATTER_CONFIG,
  SCATTER_FIELDS,
  SCATTER_FIELD_IDS,
  SCATTER_FILENAME,
  SCATTER_GROUPS,
  SCATTER_LEVER_IDS,
  clusterColourOf,
  maxSizeOf,
  minSizeOf,
  paintedClustersOf,
  sizeFieldOf,
  xTicksOf,
  yTicksOf,
} from "./scatterPlayground";
import {
  AXIS_REPORT_ATTR,
  BAND_FILL,
  BAND_FROM,
  BAND_LABEL,
  BAND_TO,
  CANVAS_SUBTITLE,
  CARD_REPORT_ATTR,
  CHART_TITLE,
  CLUSTER_NAMES,
  EMPTY_TEXT,
  ENTRANCE_REPORT_ATTR,
  FLAT_ROWS,
  GUEST_BAR_NAME,
  HINT_AXES_OFF,
  HINT_BROKEN,
  HINT_DIMMED,
  HINT_DOTS,
  HINT_EMPTY,
  HINT_FLAT,
  HINT_GUEST_NUMBERS,
  HINT_GUEST_OFF,
  HINT_GUEST_WORDS,
  HINT_LEAD,
  HINT_LOADER,
  HINT_MISSING_SIZE,
  HINT_NO_CARD,
  HINT_POISON,
  HINT_REDUCED,
  HINT_SERIES_CLOCK,
  HINT_SINGLE,
  HINT_SINGLE_CLUSTER,
  HINT_TIME,
  HINT_TOKEN_COLOUR,
  HINT_UNKNOWN_COLOUR,
  HINT_WIDE,
  HINT_WORDS,
  HOVER_FILL,
  KIT_HIT_RADIUS,
  KIT_HOVER_BRIGHTNESS,
  KIT_HOVER_MULTIPLIER,
  KIT_MAX_SIZE,
  KIT_MIN_SIZE,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  LEVEL_LABEL,
  LOADER_REPORT_ATTR,
  MARKER_SELECTOR,
  MARK_REPORT_ATTR,
  OVERLAY_SELECTOR,
  PALETTE_FIRST,
  PALETTE_SECOND,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  PaintedMarker,
  REFBAND_SELECTOR,
  RULE_COLOUR,
  RULE_DASH,
  RULE_REPORT_ATTR,
  SERIES_GROUP_SELECTOR,
  SHIPPED_COLOURS,
  SIZE_REPORT_ATTR,
  SKELETON_SELECTOR,
  SLOPED_LABEL,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  SUBTLE_TEXT,
  SVG_SUBTITLE,
  TOKEN_COLOUR_HEX,
  UNKNOWN_COLOUR,
  WIDE_SOURCE,
  XAXIS_SELECTOR,
  X_AXIS_LABEL,
  X_AXIS_LABEL_WORDS,
  YAXIS_SELECTOR,
  YRIGHTAXIS_SELECTOR,
  Y_AXIS_LABEL,
  areaFaithfulness,
  areaOf,
  bandFillOf,
  cardReading,
  chipsOf,
  clustersOf,
  finiteSizes,
  formatSI,
  fullDateOf,
  groupOpacityOf,
  headerOfNumber,
  markerCountIn,
  markersOf,
  normaliseColour,
  plottableRows,
  radiusOf,
  ruleLabelOf,
  rulesOf,
  seriesIdsOf,
  ticksOf,
} from "./scatterFixture";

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

/** The accordion keeps four groups collapsed, so opening means clicking until the last control arrives. */
const open = async (): Promise<View> => {
  const view = render(<ScatterChartPlayground />);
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

/** The stage with the kit's own entrance switched off: the only way to measure a finished bubble. */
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
const markReport = (view: View): string => report(view, MARK_REPORT_ATTR);
const sizeReport = (view: View): string => report(view, SIZE_REPORT_ATTR);
const axisReport = (view: View): string => report(view, AXIS_REPORT_ATTR);
const cardReport = (view: View): string => report(view, CARD_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, POINTER_REPORT_ATTR);
const ruleReport = (view: View): string => report(view, RULE_REPORT_ATTR);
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

const groups = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll(SERIES_GROUP_SELECTOR));

const group = (view: View, index = 0): Element | null => groups(view)[index] ?? null;

const markers = (view: View, index = 0): PaintedMarker[] => markersOf(group(view, index));

const allMarkers = (view: View): PaintedMarker[] =>
  groups(view).flatMap((node) => markersOf(node));

const xTicks = (view: View) => ticksOf(stage(view), XAXIS_SELECTOR);

const yTicks = (view: View) => ticksOf(stage(view), YAXIS_SELECTOR);

const chips = (view: View) => chipsOf(stage(view));

const card = (view: View) => cardReading(stage(view));

const rules = (view: View) => rulesOf(stage(view));

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

const hoverRect = (view: View): Element | null => stage(view).querySelector("rect[fill='transparent']");

const skeleton = (view: View): Element | null => stage(view).querySelector(SKELETON_SELECTOR);

const overlay = (view: View): Element | null => stage(view).querySelector(OVERLAY_SELECTOR);

const busy = (view: View): string =>
  stage(view)
    .querySelector("[aria-busy]")
    ?.getAttribute("aria-busy") ?? "";

const boxOf = (view: View): { x: number; y: number; width: number; height: number } => {
  const rect = hoverRect(view);
  if (!rect) throw new Error("no layer to read the box off");
  return {
    x: Number(rect.getAttribute("x") ?? "0"),
    y: Number(rect.getAttribute("y") ?? "0"),
    width: Number(rect.getAttribute("width") ?? "0"),
    height: Number(rect.getAttribute("height") ?? "0"),
  };
};

/** What the panel holds before a test moves a lever. */
const baseState = (): PlaygroundState =>
  Object.fromEntries(SCATTER_FIELDS.map((field) => [field.id, field.default])) as PlaygroundState;

/**
 * The engine's own answer for the cluster a test says it is looking at. The test names what it changed
 * and the assertions then check the painted document against this mirror, so a change to the kit's
 * arithmetic fails here rather than quietly making a caption wrong.
 */
const mirror = (changes: Record<string, string | number | boolean> = {}) => {
  const state = { ...baseState(), ...changes } as PlaygroundState;
  const clusters = paintedClustersOf(state);
  const sizeField = sizeFieldOf(state);
  const minSize = minSizeOf(state);
  const maxSize = maxSizeOf(state);
  const radii = clusters.map((cluster) => {
    const values = sizeField === undefined ? [] : sizeField === "y"
      ? cluster.rows.map((row) => row.y)
      : finiteSizes(cluster.rows);
    const finite = values.filter(
      (value): value is number => typeof value === "number" && Number.isFinite(value),
    );
    const lo = finite.length > 0 ? Math.min(...finite) : 0;
    const hi = finite.length > 0 ? Math.max(...finite) : 0;
    return cluster.rows.map((row) =>
      sizeField === undefined
        ? minSize
        : radiusOf(
            sizeField === "y" ? row.y : (row as { size?: number }).size,
            lo,
            hi,
            minSize,
            maxSize,
          ),
    );
  });
  return { clusters, radii, sizeField, minSize, maxSize };
};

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

/** Aim at the centre of one painted marker, which is the one point guaranteed to be inside it. */
const aimAtMarker = async (view: View, cluster = 0, index = 0): Promise<PaintedMarker> => {
  const painted = markers(view, cluster)[index];
  if (!painted) throw new Error(`no marker at ${cluster}/${index}`);
  await aimAt(view, painted.x, painted.y);
  return painted;
};

// ── The controls ─────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = SCATTER_CONFIG.fields.find((each) => each.id === id);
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

const numberInto = async (view: View, id: string, value: string): Promise<void> => {
  const node = fieldBox(view, id).querySelector("input");
  if (!node) throw new Error(`"${id}" has no box to type a number into`);
  fireEvent.change(node, { target: { value } });
  await settle();
};

// ── The panel ────────────────────────────────────────────────────────────────

describe("the panel", () => {
  it("mounts a stage the tests can find and a plot the kit painted itself", async () => {
    const view = await still();
    expect(stage(view).getAttribute(STAGE_ATTR)).toBe("true");
    expect(plot(view)?.tagName.toLowerCase()).toBe("svg");
    expect(groups(view)).toHaveLength(3);
    expect(seriesIdsOf(stage(view))).toEqual(["series-0", "series-1", "series-2"]);
    for (const node of groups(view)) {
      expect(node.querySelectorAll(MARKER_SELECTOR).length).toBeGreaterThan(0);
    }
  });

  it("writes all ten sentences from what it found rather than from what was asked for", async () => {
    const view = await still();
    const sentences = [
      plotReport,
      markReport,
      sizeReport,
      axisReport,
      cardReport,
      legendReport,
      pointerReport,
      ruleReport,
      entranceReport,
      loaderReport,
    ].map((read) => read(view));
    for (const sentence of sentences) expect(sentence.length).toBeGreaterThan(20);
    expect(new Set(sentences).size).toBe(10);
    for (const sentence of sentences) expect(sentence.length).toBeGreaterThan(20);
    // Every one of them carries a figure it could only have taken from the document.
    for (const sentence of sentences) expect(/\d|nothing|no |—/.test(sentence)).toBe(true);
  });

  it("keeps the levers in five named groups and covers every one of them with a field", () => {
    expect(SCATTER_GROUPS.map((each) => each.id)).toEqual([
      "points",
      "axes",
      "pointer",
      "box",
      "motion",
    ]);
    const groupIds = new Set(SCATTER_GROUPS.map((each) => each.id));
    for (const field of SCATTER_FIELDS) expect(groupIds.has(field.group)).toBe(true);
    for (const id of SCATTER_LEVER_IDS) expect(SCATTER_FIELD_IDS).toContain(id);
    expect(SCATTER_LEVER_IDS).toContain("rows");
    expect(SCATTER_LEVER_IDS).toContain("renderer");
    expect(SCATTER_LEVER_IDS).toContain("seriesClock");
  });

  it("never puts a source citation on a control, a group or an option", () => {
    for (const group of SCATTER_GROUPS) expect(hasCitation(group.title)).toBe(false);
    for (const field of SCATTER_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
      if (field.kind === "choice") {
        for (const option of field.options) expect(hasCitation(option.label)).toBe(false);
      }
      if ("placeholder" in field && field.placeholder !== undefined) {
        expect(hasCitation(field.placeholder)).toBe(false);
      }
    }
    for (const source of SCATTER_CONFIG.data ?? []) {
      expect(hasCitation(source.label)).toBe(false);
      if (source.note) expect(hasCitation(source.note)).toBe(false);
    }
  });

  it("keeps the sentences under the picture and beside it free of citations too", async () => {
    const view = await still();
    const sentences = [
      plotReport,
      markReport,
      sizeReport,
      axisReport,
      cardReport,
      legendReport,
      pointerReport,
      ruleReport,
      entranceReport,
      loaderReport,
      hint,
    ].map((read) => read(view));
    for (const sentence of sentences) expect(hasCitation(sentence)).toBe(false);
  });

  it("names the file it is showing and shows the kit's own component in it", async () => {
    const view = await still();
    const source = await face(view, "Code");
    expect(view.container.textContent ?? "").toContain(SCATTER_FILENAME);
    expect(source).toContain("<Chart.Scatter");
    expect(source).toContain("<Chart.Svg");
    // The Code face is the same picture the preview is painting, not a second story about it.
    expect(source).toContain("data={alpha}");
    expect(source).toContain(`color="${SHIPPED_COLOURS[0]}"`);
    expect(source).toContain('sizeField="size"');
    expect(source).toContain(`label="${X_AXIS_LABEL}"`);
    expect(source).toContain(`label="${Y_AXIS_LABEL}"`);
    expect(source).toContain("tickCount={8}");
    expect(source).toContain("<Chart.Legend");
    expect(source).toContain("<Chart.Tooltip");
    expect(source).toContain("<Chart.Hover");
    await face(view, "Preview");
  });

  it("announces one box, named by the title while a title is mounted", async () => {
    const view = await still();
    expect(stage(view).querySelectorAll(PLOT_SELECTOR)).toHaveLength(1);
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
    await thrown(view, "title");
    expect(plot(view)?.getAttribute("aria-label")).toBe(STAGE_ARIA_LABEL);
    await written(view, "ariaLabel", "Clusters of signal");
    expect(plot(view)?.getAttribute("aria-label")).toBe("Clusters of signal");
  });

  it("starts where the shipped panel started, prop for prop", () => {
    expect(minSizeOf(baseState())).toBe(KIT_MIN_SIZE);
    expect(maxSizeOf(baseState())).toBe(KIT_MAX_SIZE);
    expect(xTicksOf(baseState())).toBe(8);
    expect(yTicksOf(baseState())).toBe(6);
    expect(sizeFieldOf(baseState())).toBe("size");
    expect(fieldOf("height").default).toBe(380);
    expect(fieldOf("fill").default).toBe(0.7);
    expect(fieldOf("hitRadius").default).toBe(KIT_HIT_RADIUS);
    expect(fieldOf("hoverDim").default).toBe("0.35");
    expect(fieldOf("grow").default).toBe(String(KIT_HOVER_MULTIPLIER));
    expect(fieldOf("brighten").default).toBe(KIT_HOVER_BRIGHTNESS);
    expect(clusterColourOf(baseState(), 1)).toBe(SHIPPED_COLOURS[1]);
  });

  it("says what it is holding in the sentences beside the picture", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_LEAD);
    expect(hint(view)).toContain(HINT_GUEST_OFF);
    expect(hint(view)).toContain(HINT_DIMMED);
    await changed(view, "rows", "none");
    expect(hint(view)).toContain(HINT_EMPTY);
    await changed(view, "rows", "broken");
    expect(hint(view)).toContain(HINT_BROKEN);
    await changed(view, "rows", "flat");
    expect(hint(view)).toContain(HINT_FLAT);
    await changed(view, "rows", "wide");
    expect(hint(view)).toContain(HINT_WIDE);
    await changed(view, "rows", "single");
    expect(hint(view)).toContain(HINT_SINGLE);
    expect(hint(view)).toContain(HINT_SINGLE_CLUSTER);
  });

  it("puts the renderer's own word in the subtitle and the tag in the document", async () => {
    const view = await still();
    expect(stage(view).textContent).toContain(SVG_SUBTITLE);
    await changed(view, "renderer", "canvas");
    expect(stage(view).textContent).toContain(CANVAS_SUBTITLE);
    expect(plot(view)?.tagName.toLowerCase()).toBe("canvas");
    expect(groups(view)).toHaveLength(0);
  });
});

// ── The markers ──────────────────────────────────────────────────────────────

describe("the markers", () => {
  it("paints one path per placeable row at the radius the two bounds promise", async () => {
    const view = await still();
    const { clusters, radii } = mirror();
    expect(groups(view)).toHaveLength(clusters.length);
    groups(view).forEach((node, index) => {
      expect(markersOf(node)).toHaveLength(clusters[index].rows.length);
    });
    const painted = markers(view, 0).map((mark) => mark.r);
    radii[0].forEach((want, index) => expect(painted[index]).toBeCloseTo(want, 1));
    expect(Math.min(...painted)).toBeCloseTo(KIT_MIN_SIZE, 1);
    expect(Math.max(...painted)).toBeCloseTo(KIT_MAX_SIZE, 1);
  });

  it("grows the radius by the square root, so the areas answer to the bounds and not to the values", async () => {
    const view = await still();
    const { clusters } = mirror();
    const faith = areaFaithfulness(clusters[0].rows, "size", KIT_MIN_SIZE, KIT_MAX_SIZE);
    if (faith.valueRatio === null || faith.areaRatio === null) {
      throw new Error("this data set holds one distinct size, so no ratio of areas can be taken from it");
    }
    // The area between the smallest and the largest painted bubble is the two bounds squared, in
    // every data set, because the ramp ends where the caller said it ends. The values themselves
    // have no say in it, which is what makes "the area is proportional to the value" untrue.
    expect(faith.areaRatio).toBeCloseTo((KIT_MAX_SIZE / KIT_MIN_SIZE) ** 2, 6);
    expect(Math.abs(faith.valueRatio - faith.areaRatio)).toBeGreaterThan(1);
    expect(areaOf(KIT_MAX_SIZE) / areaOf(KIT_MIN_SIZE)).toBeCloseTo(25, 6);
    expect(sizeReport(view)).toContain("the square of the two bounds and not of the values");

    // Move the bounds and the ratio moves with them while the data stands still.
    await numberInto(view, "minSize", "2");
    await numberInto(view, "maxSize", "9");
    expect(sizeReport(view)).toContain("between the bounds 2 and 9");
    const moved = areaFaithfulness(clusters[0].rows, "size", 2, 9);
    if (moved.areaRatio === null) {
      throw new Error("the same rows under new bounds still hold one distinct size");
    }
    expect(moved.areaRatio).toBeCloseTo((9 / 2) ** 2, 6);
    expect(moved.areaRatio).not.toBeCloseTo(faith.areaRatio, 6);
  });

  it("drops a row with nothing to plot and counts it in the open", async () => {
    const view = await still();
    await changed(view, "rows", "broken");
    const rows = clustersOf("broken", "number")[0].rows;
    const kept = plottableRows(rows).length;
    expect(kept).toBeLessThan(rows.length);
    expect(markers(view, 0)).toHaveLength(kept);
    expect(markReport(view)).toContain(`${rows.length} rows, ${kept} with both coordinates`);
    expect(markReport(view)).toContain("with nothing to place");
    expect(markReport(view)).not.toContain("takes the whole group's axis with it");
  });

  it("takes the whole group off the plot when one row holds an x the scale cannot read", async () => {
    const view = await still();
    await changed(view, "rows", "poison");
    const rows = clustersOf("poison", "number")[0].rows;
    const kept = plottableRows(rows).length;
    expect(kept).toBeGreaterThan(1);
    // The one bad row is not the loss: the linear domain is min/max of the column as it arrives,
    // so the NaN takes the group's whole horizontal scale with it and paints nothing.
    expect(markers(view, 0)).toHaveLength(0);
    expect(markReport(view)).toContain("takes the whole group's axis with it");
    expect(hint(view)).toContain(HINT_POISON);
  });

  it("leaves a row with no size at the floor rather than shrinking it away", async () => {
    const view = await still();
    await changed(view, "rows", "broken");
    const painted = markers(view, 0).map((mark) => mark.r);
    for (const r of painted) expect(r).toBeGreaterThanOrEqual(KIT_MIN_SIZE - 0.05);
    expect(Math.min(...painted)).toBeCloseTo(KIT_MIN_SIZE, 1);
    // A zero and a negative size are not smaller than the floor, they are the floor.
    expect(new Set(painted.map((r) => r.toFixed(1))).has(KIT_MIN_SIZE.toFixed(1))).toBe(true);
  });

  it("flattens every bubble to the floor when the column holds one distinct value", async () => {
    const view = await still();
    await changed(view, "rows", "flat");
    const painted = markers(view, 0).map((mark) => mark.r);
    expect(painted.length).toBe(FLAT_ROWS.length);
    for (const r of painted) expect(r).toBeCloseTo(KIT_MIN_SIZE, 1);
    expect(sizeReport(view)).toContain("every one of them the same number");
  });

  it("spans only the two bounds however far the values run", async () => {
    const view = await still();
    await changed(view, "rows", "wide");
    const painted = markers(view, 0).map((mark) => mark.r);
    expect(painted.length).toBe(WIDE_SOURCE.length);
    expect(Math.min(...painted)).toBeCloseTo(KIT_MIN_SIZE, 1);
    expect(Math.max(...painted)).toBeCloseTo(KIT_MAX_SIZE, 1);
    const faith = areaFaithfulness(
      clustersOf("wide", "number")[0].rows,
      "size",
      KIT_MIN_SIZE,
      KIT_MAX_SIZE,
    );
    expect(faith.valueRatio).toBeGreaterThan(1000);
    expect(faith.areaRatio).toBeCloseTo((KIT_MAX_SIZE / KIT_MIN_SIZE) ** 2, 6);
    expect(hint(view)).toContain(HINT_WIDE);
  });

  it("paints the shape it was handed, and the circle when the shape is one the kit has not met", async () => {
    const view = await still();
    const circle = markers(view, 0)[0];
    expect(circle.d).toContain("a");
    expect(circle.r).toBeGreaterThan(0);

    await changed(view, "marker", "square");
    const square = markers(view, 0)[0];
    expect(square.d).toContain("h");
    expect(square.d).toContain("v");

    await changed(view, "marker", "cross");
    const cross = markers(view, 0)[0];
    expect(cross.d.split("M").length - 1).toBeGreaterThan(1);

    await changed(view, "marker", "none");
    const unknown = markers(view, 0)[0];
    // An unrecognised shape name is not an empty plot: the painter's own default answers for it.
    expect(unknown.d).toBe(circle.d);
    expect(markers(view, 0).length).toBeGreaterThan(0);
  });

  it("leaves the cross with nothing to fill and gives it a stroke only when a border is asked for", async () => {
    const view = await still();
    await changed(view, "marker", "cross");
    const cross = markers(view, 0)[0];
    // Two `M` commands, no closing one: the path is two straight lines and nothing else.
    expect(cross.strokes).toBe(2);
    expect(cross.d.toUpperCase()).not.toContain("Z");
    // The painter fills the cross the way it fills every other shape, and a straight line encloses no
    // area, so what the fill paints is nothing. The only way to see it is the border.
    expect(normaliseColour(cross.fill)).toBe(normaliseColour(SHIPPED_COLOURS[0]));
    expect(cross.stroke).toBeNull();
    expect(cross.strokeWidth).toBeNull();

    await numberInto(view, "border", "2");
    const bordered = markers(view, 0)[0];
    expect(bordered.stroke).not.toBeNull();
    expect(bordered.strokeWidth).toBe("2");
  });

  it("paints the colour it was handed and the palette when the name is one the kit does not know", async () => {
    const view = await still();
    expect(normaliseColour(markers(view, 0)[0].fill)).toBe(normaliseColour(SHIPPED_COLOURS[0]));
    expect(normaliseColour(markers(view, 1)[0].fill)).toBe(normaliseColour(SHIPPED_COLOURS[1]));

    await changed(view, "colour", "kit");
    expect(normaliseColour(markers(view, 0)[0].fill)).toBe(normaliseColour(PALETTE_FIRST));
    expect(normaliseColour(markers(view, 1)[0].fill)).toBe(normaliseColour(PALETTE_SECOND));

    await changed(view, "colour", "token");
    expect(normaliseColour(markers(view, 0)[0].fill)).toBe(normaliseColour(TOKEN_COLOUR_HEX));

    await changed(view, "colour", "unknown");
    // A name the resolver has never heard degrades to exactly the palette answer, so the picture
    // cannot tell a typo from a choice — only the sentence beside it can say which happened.
    expect(normaliseColour(markers(view, 0)[0].fill)).toBe(normaliseColour(PALETTE_FIRST));
    expect(markReport(view)).toContain(`not the ${UNKNOWN_COLOUR} that was asked for`);
  });

  it("keeps the marker's own opacity and the group's opacity in different places", async () => {
    const view = await still();
    await numberInto(view, "opacity", "0.5");
    await numberInto(view, "fill", "1");
    const mark = markers(view, 0)[0];
    expect(Number(mark.fillOpacity)).toBeCloseTo(0.5, 2);
    expect(groupOpacityOf(group(view, 0)!)).toBe("1");
  });
});

// ── The axes ─────────────────────────────────────────────────────────────────

describe("the axes", () => {
  it("reports the number of ticks it asked for separately from the number it got", async () => {
    const view = await still();
    expect(axisReport(view)).toContain(`asked for 8 ticks and shows ${xTicks(view).length}`);
    expect(axisReport(view)).toContain(`asked for 6 and shows ${yTicks(view).length}`);
    expect(xTicks(view).length).toBeGreaterThan(1);

    await numberInto(view, "xTicks", "3");
    expect(axisReport(view)).toContain(`asked for 3 ticks and shows ${xTicks(view).length}`);
  });

  it("turns a column of words into one tick per word and says a band ignores the count", async () => {
    const view = await still();
    await changed(view, "xType", "words");
    const labels = xTicks(view).map((tick) => tick.label);
    expect(labels).toEqual(["Near", "Middle", "Far"]);
    expect(axisReport(view)).toContain("one per distinct word");
    expect(stage(view).textContent).toContain(X_AXIS_LABEL_WORDS);
  });

  it("writes the axis title in the theme's subtle colour, apart from the ticks", async () => {
    const view = await still();
    const titled = Array.from(stage(view).querySelectorAll(`${XAXIS_SELECTOR} text`)).find(
      (node) => (node.textContent ?? "").trim() === X_AXIS_LABEL,
    );
    expect(titled?.getAttribute("fill")).toBe(SUBTLE_TEXT);
  });

  it("lets the caller write the labels and says whose hand wrote them", async () => {
    const view = await still();
    expect(xTicks(view)[0].label).not.toContain("units");
    await changed(view, "tickWriter", "caller");
    expect(xTicks(view).length).toBeGreaterThan(0);
    for (const tick of xTicks(view)) expect(tick.label).toContain("units");
    expect(axisReport(view)).toContain("written by the caller's own function");
  });

  it("puts equal ratios the same distance apart once the column is read as powers of ten", async () => {
    const view = await still();
    const quotients = (
      ticks: { label: string; x: number }[],
      onto: (value: number) => number,
    ): number[] =>
      ticks
        .slice(1)
        .map((tick, index) => (tick.x - ticks[index]!.x) / (onto(Number(tick.label)) - onto(Number(ticks[index]!.label))));

    const linear = quotients(xTicks(view), (value) => value);
    expect(Math.max(...linear) / Math.min(...linear)).toBeLessThan(1.01);

    await changed(view, "xType", "log");
    const logged = xTicks(view);
    expect(logged.length).toBeGreaterThan(1);
    const ratios = quotients(logged, Math.log10);
    // One quotient across the whole axis is what a log scale is: distance measures the exponent.
    expect(Math.max(...ratios) / Math.min(...ratios)).toBeLessThan(1.01);
    expect(axisReport(view)).toContain(`asked for 8 ticks and shows ${logged.length}`);
  });

  it("leaves a vertical log axis almost unlabelled when the column does not span a decade", async () => {
    const view = await still();
    expect(yTicks(view).length).toBeGreaterThan(4);
    await thrown(view, "yLog");
    expect(axisReport(view)).toContain("on a log scale, where equal ratios stand the same distance apart");
    // Not a cosmetic switch: the kit's log axis only labels the round values it finds, and this
    // cluster lives inside one decade, so nearly all of them are gone.
    expect(yTicks(view).length).toBeLessThan(2);
  });

  it("mounts a second vertical axis and hands the last cluster to it", async () => {
    const view = await still();
    await thrown(view, "rightAxis");
    const right = ticksOf(stage(view), YRIGHTAXIS_SELECTOR);
    expect(right.length).toBeGreaterThan(1);
    for (const tick of right) expect(Number.isFinite(Number(tick.label))).toBe(true);
    const source = await face(view, "Code");
    expect(source).toContain('axis="right"');
    expect(source).toContain('yFieldAxis="right"');
    await face(view, "Preview");
  });
});

// ── The pointer, the card and the chips ──────────────────────────────────────

describe("the pointer", () => {
  it("lays one transparent sheet over the plot for the pointer to land on", async () => {
    const view = await still();
    const rect = hoverRect(view);
    expect(rect).not.toBeNull();
    expect(Number(rect!.getAttribute("width"))).toBeGreaterThan(0);
    expect(Number(rect!.getAttribute("height"))).toBeGreaterThan(0);
    expect(pointerReport(view)).toContain("the layer that catches the pointer covers");
  });

  it("raises a card that names the series, the figure the kit chose and the colour it was painted in", async () => {
    const view = await still();
    expect(card(view).rows).toHaveLength(0);
    const aimed = await aimAtMarker(view, 0, 0);
    const reading = card(view);
    expect(reading.rows.length).toBeGreaterThan(0);
    const mine = reading.rows.find((row) => row.name === CLUSTER_NAMES[0]);
    expect(mine).toBeDefined();
    expect(mine!.figure).toBe(formatSI(clustersOf("three", "number")[0].rows[0].y ?? 0));
    expect(mine!.dot).toBe(normaliseColour(SHIPPED_COLOURS[0]));
    expect(cardReport(view)).toContain(`“${CLUSTER_NAMES[0]}”`);
    // The bubble's own size is the one figure the card never repeats.
    expect(cardReport(view)).toContain("the size the bubble was drawn from is nowhere in it");
    expect(aimed.r).toBeGreaterThan(0);
  });

  it("heads the card with the number the kit rounded, in its own English", async () => {
    const view = await still();
    const row = clustersOf("three", "number")[0].rows[0];
    await aimAtMarker(view, 0, 0);
    expect(card(view).header).toBe(headerOfNumber(Number(row.x)));
    // Two decimals, no more: the kit rounds the header rather than printing the raw float.
    expect(card(view).header).toBe("9.61");
    expect(card(view).header).not.toContain(String(row.x));
  });

  it("heads the card with the weekday and month the kit spells itself, which no caller is asked to translate", async () => {
    const view = await still();
    await changed(view, "xType", "time");
    const row = clustersOf("three", "time")[0].rows[0];
    await aimAtMarker(view, 0, 0);
    const header = card(view).header;
    expect(header).toBe(fullDateOf(row.x as Date));
    expect(header).toMatch(/^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday), [A-Z][a-z]{2} \d{1,2}, 2024$/u);
  });

  it("prints the caller's own rows, in the caller's own words, when the caller supplies them", async () => {
    const view = await still();
    await changed(view, "cardRows", "caller");
    await aimAtMarker(view, 0, 0);
    const names = card(view).rows.map((row) => row.name);
    expect(names).toContain("Across");
    expect(names).toContain("Up");
    expect(names).toContain("Size");
  });

  it("grows the bubble it reached, brightens it, and dims the groups it did not", async () => {
    const view = await still();
    const before = markers(view, 0)[0];
    await aimAtMarker(view, 0, 0);
    let after = markers(view, 0)[0];
    expect(after.r).toBeCloseTo(before.r * KIT_HOVER_MULTIPLIER, 1);
    // Left on its own the hover answers with the series' own colour, not a new one.
    expect(after.fill).toBe(normaliseColour(SHIPPED_COLOURS[0]));
    expect(Number(after.fillOpacity)).toBeCloseTo(1, 2);
    expect(after.filter ?? "").toContain("brightness");
    expect(Number(groupOpacityOf(group(view, 1)!))).toBeCloseTo(0.35, 2);

    await changed(view, "hoverFill", HOVER_FILL);
    await aimAtMarker(view, 0, 0);
    after = markers(view, 0)[0];
    expect(after.fill).toBe(normaliseColour(HOVER_FILL));
  });

  it("leaves nothing to catch the pointer once hover is off", async () => {
    const view = await still();
    await thrown(view, "hover");
    expect(hoverRect(view)).toBeNull();
    expect(pointerReport(view)).toContain("there is no transparent layer to catch the pointer");
  });

  it("keeps the card off the screen when the caller takes the tooltip away", async () => {
    const view = await still();
    await thrown(view, "card");
    await aimAtMarker(view, 0, 0);
    expect(card(view).rows).toHaveLength(0);
    expect(cardReport(view)).toContain("no card is on the screen");
    expect(hint(view)).toContain(HINT_NO_CARD);
  });

  it("hides a cluster when its chip is pressed and says which one went", async () => {
    const view = await still();
    const chips = legendButtons(view);
    expect(chips).toHaveLength(3);
    fireEvent.click(chips[0]!);
    await settle();
    expect(chipsOf(stage(view))[0]?.pressed).toBe("false");
    expect(legendReport(view)).toContain("hidden");
  });

  it("says the same single thing about a cluster of dots and a cluster of bubbles", async () => {
    const view = await still();
    const bubbles = chips(view).map((chip) => `${chip.name}@${chip.colour}`);
    await thrown(view, "bubble");
    const dots = chips(view).map((chip) => `${chip.name}@${chip.colour}`);
    expect(dots).toEqual(bubbles);
    expect(legendReport(view)).toContain("one swatch");
    expect(hint(view)).toContain(HINT_DOTS);
  });

  it("treats a size column the rows do not have as no size column at all", async () => {
    const view = await still();
    await changed(view, "sizeField", "throughput");
    const painted = markers(view, 0).map((mark) => mark.r);
    for (const r of painted) expect(r).toBeCloseTo(KIT_MIN_SIZE, 1);
    expect(sizeReport(view)).toContain("these rows do not hold");
    expect(hint(view)).toContain(HINT_MISSING_SIZE);
  });

  it("keeps a hidden cluster's markers in the document and takes them out of the picture", async () => {
    const view = await still();
    const before = markerCountIn(stage(view));
    fireEvent.click(legendButtons(view)[1]!);
    await settle();
    expect(chipsOf(stage(view))[1]?.pressed).toBe("false");
    expect(legendReport(view)).toContain(`“${CLUSTER_NAMES[1]}”`);
    expect(legendReport(view)).toContain("hidden");
    // The kit does not unmount a hidden series: it paints the group at opacity 0 with the pointer
    // taken off it. The markers are still in the document, which is what a screen reader or a
    // screenshot-diff would see, so the claim here is about being out of the picture, not gone.
    expect(markerCountIn(stage(view))).toBe(before);
    expect(groupOpacityOf(group(view, 1)!)).toBe("0");
    expect(group(view, 1)!.getAttribute("style") ?? "").toContain("pointer-events: none");
    expect(markers(view, 1).length).toBeGreaterThan(0);
  });
});

// ── The rules ────────────────────────────────────────────────────────────────

describe("the rules", () => {
  it("draws nothing across the plot until a rule is asked for", async () => {
    const view = await still();
    expect(rules(view)).toHaveLength(0);
    expect(ruleReport(view)).toBe("nothing is drawn across the plot");
  });

  it("draws one dashed line across the plot at the level it was given, in the caller's colour", async () => {
    const view = await still();
    await changed(view, "rule", "level");
    const [line] = rules(view);
    expect(rules(view)).toHaveLength(1);
    expect(line!.y1).toBeCloseTo(line!.y2, 6);
    expect(line!.x1).toBeLessThan(line!.x2);
    expect(line!.dash).toBe(RULE_DASH);
    expect(normaliseColour(line!.stroke ?? "")).toBe(normaliseColour(RULE_COLOUR));
    expect(ruleLabelOf(stage(view))).toBe(LEVEL_LABEL);
    expect(ruleReport(view)).toContain("across the whole plot at one level");
    expect(ruleReport(view)).toContain(`“${LEVEL_LABEL}”`);
  });

  it("draws the sloped rule between two data points and not across the plot", async () => {
    const view = await still();
    await changed(view, "rule", "sloped");
    const [line] = rules(view);
    expect(line!.x1).not.toBeCloseTo(line!.x2, 3);
    expect(line!.y1).not.toBeCloseTo(line!.y2, 3);
    expect(ruleLabelOf(stage(view))).toBe(SLOPED_LABEL);
    expect(ruleReport(view)).toContain("between two data points");
  });

  it("fills a band between two levels in the caller's colour, which is not the kit's", async () => {
    const view = await still();
    await changed(view, "rule", "band");
    const rect = stage(view).querySelector(`${REFBAND_SELECTOR} > rect`);
    expect(rect).not.toBeNull();
    expect(Number(rect!.getAttribute("height"))).toBeGreaterThan(0);
    expect(normaliseColour(bandFillOf(stage(view)))).toBe(normaliseColour(BAND_FILL));
    expect(ruleReport(view)).toContain(`from ${BAND_FROM} to ${BAND_TO}`);
    expect(ruleReport(view)).toContain(BAND_FILL);
    // The band's own label is painted by the kit inside the band group, not spoken by the caption.
    expect((stage(view).querySelector(`${REFBAND_SELECTOR} text`)?.textContent ?? "").trim()).toBe(BAND_LABEL);
  });
});

// ── The entrance, the loader and the empty plot ──────────────────────────────

describe("the entrance", () => {
  it("starts the bubbles at nothing, which is what the first frame is for", async () => {
    const view = await arriving();
    // The clock is stretched to its longest setting first: a test that reads a frame of an entrance
    // cannot afford to arrive after it has finished, and on a loaded machine 900ms is not a guarantee.
    await numberInto(view, "duration", "4000");
    const { radii } = mirror();
    const painted = markers(view, 0)[0];
    expect(painted.r).toBeLessThan(radii[0][0]);
    expect(entranceReport(view)).toContain("the first frame measured");
    expect(hint(view)).not.toContain(HINT_REDUCED);
  });

  it("carries a fade on the group, where the marker itself is left alone", async () => {
    const view = await arriving();
    await numberInto(view, "duration", "4000");
    // What the marker is painted with while the grow is still running, so the fade can be compared
    // against it: the entrance moves the group, and the marker's own fill is written from the props.
    const paintedBefore = markers(view, 0)[0]!.fillOpacity;
    await changed(view, "animType", "fade");
    // A group with nothing written on it reads as an empty string and means 1; a group the fade has
    // not lifted off the floor yet reads as "0", which is a real answer and not a missing one.
    const written = groupOpacityOf(group(view, 0)!);
    const opacity = written === "" ? 1 : Number(written);
    expect(Number.isFinite(opacity), `the group carried "${written}"`).toBe(true);
    expect(opacity, `the group was found at "${written}" with four seconds of fade still to run`).toBeLessThan(1);
    expect(entranceReport(view)).toContain("the group, not the marker, carries the fade");
    const markerNode = groups(view)[0]?.querySelector(MARKER_SELECTOR);
    expect(markerNode).not.toBeUndefined();
    expect(markerNode!.getAttribute("style") ?? "").not.toMatch(/(^|;)\s*opacity\s*:/u);
    expect(markers(view, 0)[0]!.fillOpacity).toBe(paintedBefore);
  });

  it("hands the clock to the series when the caller asks it to", async () => {
    const view = await still();
    await thrown(view, "seriesClock");
    expect(hint(view)).toContain(HINT_SERIES_CLOCK);
    const source = await face(view, "Code");
    expect(source).toContain("2400");
    await face(view, "Preview");
  });

  it("stands a skeleton in the plot's place and marks the box busy", async () => {
    const view = await still();
    expect(skeleton(view)).toBeNull();
    expect(busy(view)).not.toBe("true");
    await thrown(view, "loading");
    // The skeleton is the kit's own and it is aria-hidden: the box carries aria-busy instead, and
    // there is no live region to announce it — the plot underneath is simply not painted at all.
    expect(skeleton(view)).not.toBeNull();
    expect(skeleton(view)!.getAttribute("aria-hidden")).toBe("true");
    expect(overlay(view)).toBeNull();
    expect(busy(view)).toBe("true");
    expect(plot(view)).toBeNull();
    expect(plotReport(view)).toContain("a skeleton standing in the plot's place");
    expect(loaderReport(view)).toContain("a skeleton replaced the plot");
    expect(hint(view)).toContain(HINT_LOADER);
  });

  it("lays a spinner over a plot that keeps painting when the caller asks for one", async () => {
    const view = await still();
    await thrown(view, "loading");
    await changed(view, "loaderType", "spinner");
    expect(skeleton(view)).toBeNull();
    expect(overlay(view)).not.toBeNull();
    expect(allMarkers(view).length).toBeGreaterThan(0);
    expect(loaderReport(view)).toContain("spinner asked for");
    expect(loaderReport(view)).toContain("the plot kept painting");
  });

  it("settles on the words No data when there is nothing to paint", async () => {
    const view = await still();
    await changed(view, "rows", "none");
    expect(stage(view).textContent).toContain(EMPTY_TEXT);
    expect(plotReport(view)).toContain(EMPTY_TEXT);
    expect(markReport(view)).toBe("no clusters were handed the kit");
    expect(sizeReport(view)).toContain("there is nothing for a ramp to work over");
    expect(legendReport(view)).toContain("no chips are mounted");
    expect(hint(view)).toContain(HINT_EMPTY);
    expect(hint(view)).toContain(HINT_SINGLE_CLUSTER);
  });
});

// ── Guests, duplicates and chrome ────────────────────────────────────────────

describe("the guests and the chrome", () => {
  it("hands a guest bar a chip and nothing to paint with", async () => {
    const view = await still();
    await changed(view, "guest", "numbers");
    expect(chips(view).some((chip) => chip.name === GUEST_BAR_NAME)).toBe(true);
    expect(stage(view).querySelectorAll("g[data-chart-series] rect")).toHaveLength(0);
    expect(groups(view)).toHaveLength(3);
    expect(pointerReport(view)).toContain("paints no marks of its own");
    expect(hint(view)).toContain(HINT_GUEST_NUMBERS);
  });

  it("takes the clusters off the plot when the guest brings its own words to the shared column", async () => {
    const view = await still();
    expect(allMarkers(view).length).toBeGreaterThan(0);
    await changed(view, "guest", "words");
    // The guest's category column joins the shared x column, whose domain is the raw smallest and
    // largest of what arrives. Words are not numbers, so the domain is not a range and every marker
    // that could have been placed is gone with it.
    expect(allMarkers(view)).toHaveLength(0);
    expect(chips(view).some((chip) => chip.name === GUEST_BAR_NAME)).toBe(true);
    expect(markReport(view)).toContain("the rows that could have been placed are missing too");
    expect(hint(view)).toContain(HINT_GUEST_WORDS);
  });

  it("paints a duplicate cluster exactly on top of the one it was copied from", async () => {
    const view = await still();
    const where = (index: number): string[] =>
      markers(view, index).map((mark) => `${mark.x.toFixed(2)},${mark.y.toFixed(2)}`);
    const under = where(0);
    await thrown(view, "same");
    expect(groups(view)).toHaveLength(4);
    expect(where(3)).toEqual(under);
    expect(chips(view)).toHaveLength(4);
  });

  it("takes the legend out of the document, and with it the only thing that spoke", async () => {
    const view = await still();
    await thrown(view, "legend");
    expect(chips(view)).toHaveLength(0);
    expect(legendReport(view)).toContain("no chips are mounted");
  });

  it("gives the plot back the margins the axis chrome was standing in", async () => {
    const view = await still();
    const before = boxOf(view).width;
    await thrown(view, "axes");
    expect(xTicks(view)).toHaveLength(0);
    expect(yTicks(view)).toHaveLength(0);
    expect(boxOf(view).width).toBeGreaterThan(before);
    expect(hint(view)).toContain(HINT_AXES_OFF);
  });

  it("says which colour story it is telling", async () => {
    const view = await still();
    await changed(view, "colour", "token");
    expect(hint(view)).toContain(HINT_TOKEN_COLOUR);
    await changed(view, "colour", "unknown");
    expect(hint(view)).toContain(HINT_UNKNOWN_COLOUR);
  });

  it("names the column the x axis was handed, in the words beside the picture", async () => {
    const view = await still();
    await changed(view, "xType", "words");
    expect(hint(view)).toContain(HINT_WORDS);
    await changed(view, "xType", "time");
    expect(hint(view)).toContain(HINT_TIME);
    for (const tick of xTicks(view)) expect(Number.isNaN(Number(tick.label))).toBe(true);
    const rows = clustersOf("three", "time")[0].rows;
    expect(rows[0]!.x).toBeInstanceOf(Date);
    expect(fullDateOf(rows[0]!.x as Date)).toContain("2024");
  });

  it("mirrors the kit's own number writers, which is what a caption is checked against", () => {
    expect(headerOfNumber(12.3456)).toBe("12.35");
    expect(headerOfNumber(7)).toBe("7");
    expect(formatSI(12400)).toBe("12.4k");
    expect(formatSI(70)).toBe("70");
  });
});
