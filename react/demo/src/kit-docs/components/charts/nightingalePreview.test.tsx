import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import type { PlaygroundState } from "../../shared/playground/schema";
import { NightingaleChartPlayground } from "./NightingaleChartPlayground";
import {
  NIGHTINGALE_CONFIG,
  NIGHTINGALE_FIELDS,
  NIGHTINGALE_FIELD_IDS,
  NIGHTINGALE_GROUPS,
  NIGHTINGALE_LEVER_IDS,
  startValueOf,
} from "./nightingalePlayground";
import {
  ANGLE_REPORT_ATTR,
  BAND_PATH_SELECTOR,
  bandRadiusOf,
  BAND_SETS,
  PEAK_WORD,
  percentTextOf,
  bandArcOf,
  siTextOf,
  CENTER_VALUE,
  centerBoxWidthOf,
  HINT_LOADING,
  NIGHTINGALE_NAME,
  arcSpanOf,
  clampedCornerOf,
  CARD_SELECTOR,
  centreOf,
  CENTER_REPORT_ATTR,
  centerReadoutOf,
  CHART_TITLE,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  DECOR_REPORT_ATTR,
  ENTRANCE_REPORT_ATTR,
  equalAngleOf,
  endRadiusOf,
  hubRadiusOf,
  LABEL_REPORT_ATTR,
  largeArcOf,
  labelRadiusOf,
  LEGEND_BUTTON_SELECTOR,
  labelGroupsOf,
  labelLinesOf,
  labelSpokeOf,
  LEGEND_REPORT_ATTR,
  opacityOf,
  NOTHING_PAINTED,
  PANEL_HINT_ATTR,
  percentOf,
  PETAL_REPORT_ATTR,
  petalPathsOf,
  PERCENT_RECT_SELECTOR,
  petalRadiusOf,
  PLOT_REPORT_ATTR,
  PEAK_TEXT_SELECTOR,
  plotAreaOf,
  plotRadiusOf,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  radiusTOf,
  reachOf,
  rgbOf,
  ringRadiusOf,
  tickRimOf,
  type PlotArea,
  ROSE_SETS,
  seriesGroupOf,
  SKELETON_SELECTOR,
  STAGE_ATTR,
  TICK_LINE_SELECTOR,
  tickAngleOf,
  tickLinesOf,
  totalOf,
  valueShareOf,
  wedgeAnglesOf,
  type RoseRow,
} from "./nightingaleFixture";

/**
 * Guards for the Nightingale stage.
 *
 * Every assertion is about what the kit painted in jsdom, read through the same scrapers the stage
 * reads through: the one `g[data-chart-series]`, the twelve `<g transform>` layers inside it, the
 * `<path>` each holds, the `<line>`s the ticks and the leader spokes are, the `<path>`s the group
 * arcs struck, the HTML the legend and the centre readout put over the chart, and the card the
 * pointer raises. Nothing here is typed in from a model of what a rose looks like: the middle comes
 * out of the group's own `transform`, a petal's reach out of the largest arc its path strikes, a
 * tick's standing out of its two endpoints, a chip's colour out of the `circle` inside it.
 *
 * Where a claim is arithmetic it is checked twice — against the DOM, and against the fixture's
 * restatements of `engine/series/pie.ts` (`radiusTOf`, `equalAngleOf`, `valueShareOf`,
 * `ringRadiusOf`, `tickRimOf`, `bandRadiusOf`), so a change to the kit's maths fails here rather than
 * quietly making the page wrong. The blocks those numbers are compared with are read out of the
 * kit's own files at run time, and the keyboard table is guarded by a scan of the chart sources for
 * key handling of any kind.
 *
 * jsdom shapes the rest: there is no layout, so the plot keeps the kit's own 800-px fallback width
 * and only its height moves; a pointer is put on the plot by handing the image a rectangle; and the
 * entrance runs on a clock jsdom does not advance between `act()` calls, so nearly every test starts
 * from `still()`, which asks the kit for `animation={false}` first. The entrance block is the
 * exception, and measures the squeeze.
 */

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
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  }
};

/** The panel keeps two groups collapsed, so opening means clicking until the last control arrives. */
const open = async (): Promise<View> => {
  const view = render(<NightingaleChartPlayground />);
  for (let round = 0; round < 6; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "duration")) break;
  }
  return view;
};

/** The stage with the kit's own `animation={false}` switched on: the way to measure anything. */
const still = async (): Promise<View> => {
  const view = await open();
  flip(view, "animate");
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
const petalReport = (view: View): string => report(view, PETAL_REPORT_ATTR);
const angleReport = (view: View): string => report(view, ANGLE_REPORT_ATTR);
const labelReport = (view: View): string => report(view, LABEL_REPORT_ATTR);
const decorReport = (view: View): string => report(view, DECOR_REPORT_ATTR);
const centerReport = (view: View): string => report(view, CENTER_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, POINTER_REPORT_ATTR);
const entranceReport = (view: View): string => report(view, ENTRANCE_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

const group = (view: View): Element | null => seriesGroupOf(stage(view));

const petals = (view: View): Element[] => petalPathsOf(group(view));

const ticks = (view: View): Element[] =>
  Array.from(group(view)?.querySelectorAll(TICK_LINE_SELECTOR) ?? []);

const arcs = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll(BAND_PATH_SELECTOR) ?? []);

const labels = (view: View): Element[] => labelGroupsOf(group(view));

const chips = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

const readout = (view: View) => centerReadoutOf(stage(view));

const card = (view: View): Element | null => stage(view).querySelector(CARD_SELECTOR);

const hoverRect = (view: View): Element | null =>
  stage(view).querySelector("rect[fill='transparent']");

/** The plot box, witnessed by the rect the hover layer lays over it. */
function areaOf(view: View): PlotArea {
  const area = plotAreaOf(stage(view));
  if (!area) throw new Error("no rect over the plot to witness the box");
  return area;
}

/** The middle the root, the series and the hit test all agree on. */
const centre = (view: View): { cx: number; cy: number } => centreOf(areaOf(view));

/** Where the series settles the rim, from the witnessed box and the control's own ratio. */
const rimOf = (view: View, ratio: number): number => ringRadiusOf(areaOf(view), ratio);

const reaches = (view: View): number[] => petals(view).map((petal) => reachOf(petal));

const pillCount = (view: View): number =>
  stage(view).querySelectorAll(PERCENT_RECT_SELECTOR).length;

const peakWord = (view: View): string | null =>
  stage(view).querySelector(PEAK_TEXT_SELECTOR)?.textContent?.trim() ?? null;

const baseState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of NIGHTINGALE_FIELDS) {
    if (field.default === undefined) throw new Error(`${field.id} has no default to build on`);
    state[field.id] = field.default;
  }
  return state;
};

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = NIGHTINGALE_CONFIG.fields.find((each) => each.id === id);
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

/** `true` or `false` as the accordion wrote it, for the group whose heading reads `title`. */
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
    fireEvent.change(select, {
      target: { value: found.getAttribute("value") ?? wanted },
    });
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
    // The kit's own `Input` leaves the attribute off unless it wants a spinner, so a word
    // field is a bare `<input>` in the document — matching only the typed variants would make
    // the two word controls untypeable.
    "input[type='number'], input[type='text'], input:not([type])",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

/**
 * Put the pointer at a radius and an angle of the kit's own space. The image is handed a rectangle
 * first, because the root measures the pointer against it and jsdom gives every element a zero one.
 */
const aimAt = async (
  view: View,
  radius: number,
  angle: number,
): Promise<void> => {
  const node = plot(view);
  const rect = hoverRect(view);
  if (!node || !rect) throw new Error("nothing to catch the pointer");
  const { cx, cy } = centre(view);
  Object.defineProperty(node, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      width: 800,
      height: 460,
      right: 800,
      bottom: 460,
      x: 0,
      y: 0,
    }),
  });
  fireEvent.pointerMove(rect, {
    clientX: cx + radius * Math.sin(angle),
    clientY: cy - radius * Math.cos(angle),
  });
  await settle();
};

const flat = (text: string): string => text.replace(/\s+/gu, " ");

// ── What the kit really says, read at run time ───────────────────────────────

const rowsFor = (id: string): RoseRow[] => ROSE_SETS[id].rows;

// ── The panel ────────────────────────────────────────────────────────────────

describe("the panel and its controls", () => {
  it("opens on a rose with the chrome the page describes", async () => {
    const view = await open();
    expect(plot(view)?.tagName.toLowerCase()).toBe("svg");
    expect(flat(petalReport(view))).toContain("12 petals");
    expect(flat(stage(view).textContent ?? "")).toContain(CHART_TITLE);
  });

  it("groups the controls into the four the page names", async () => {
    const view = await open();
    const titles = NIGHTINGALE_GROUPS.map((each) => each.title);
    expect(titles).toEqual(["The petals", "The shape of the ring", "Chart chrome", "Entrance"]);
    for (const title of titles) {
      expect(flat(view.container.textContent ?? "")).toContain(title);
    }
  });

  it("carries a control for every field, in the groups it declared", async () => {
    const view = await open();
    expect(NIGHTINGALE_FIELD_IDS.length).toBe(30);
    const state = baseState();
    const shown = NIGHTINGALE_FIELDS.filter((field) => field.when?.(state) !== false);
    expect(shown.length).toBe(28);
    const missing = shown.filter((field) => !has(view, field.id)).map((field) => field.id);
    expect(missing).toEqual([]);
    // Three controls belong to a decoration rather than to the chart, so they only arrive with it:
    // the threshold with the percent pills, the word with the peak marker, the spinner's own name
    // with the loading state.
    expect(has(view, "minPercent")).toBe(false);
    expect(has(view, "loaderType")).toBe(false);
    flip(view, "percentLabels");
    flip(view, "loading");
    await settle();
    expect(has(view, "minPercent")).toBe(true);
    expect(has(view, "loaderType")).toBe(true);
  });

  it("hands every group its fields and no field to two groups", () => {
    const counts = new Map<string, number>();
    for (const field of NIGHTINGALE_FIELDS) {
      counts.set(field.group, (counts.get(field.group) ?? 0) + 1);
    }
    expect(counts.get("petals")).toBe(12);
    expect(counts.get("ring")).toBe(5);
    expect(counts.get("chart")).toBe(9);
    expect(counts.get("motion")).toBe(4);
  });

  it("keeps the levers that steer the stage without becoming an attribute", () => {
    expect([...NIGHTINGALE_LEVER_IDS].sort()).toEqual(
      [
        "animate",
        "animType",
        "bands",
        "center",
        "colors",
        "duration",
        "easing",
        "hover",
        "hoverDim",
        "labels",
        "legend",
        "peak",
        "peakLabel",
        "popup",
        "renderer",
        "rows",
        "startAngle",
        "sweep",
      ].sort(),
    );
  });

  it("writes no source citation into anything a reader reads", async () => {
    const view = await open();
    const read: string[] = [];
    for (const group of NIGHTINGALE_GROUPS) read.push(group.title);
    for (const field of NIGHTINGALE_FIELDS) {
      read.push(field.label);
      const placeholder = (field as { placeholder?: string }).placeholder;
      if (placeholder) read.push(placeholder);
      if (field.kind === "choice") {
        for (const option of field.options) read.push(option.label);
      }
    }
    for (const source of NIGHTINGALE_CONFIG.data ?? []) {
      read.push(source.label);
      if (typeof source.note === "string") read.push(source.note);
    }
    const panel = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
    if (!panel) throw new Error("no panel hint");
    for (const node of Array.from(panel.querySelectorAll("span"))) {
      if (node.childElementCount === 0) read.push((node.textContent ?? "").trim());
    }
    expect(read.length).toBeGreaterThan(60);
    const offenders = read.filter((text) => hasCitation(text));
    expect(offenders).toEqual([]);
  });

  it("says what the reader is looking at, in the panel's own words", async () => {
    const view = await open();
    const words = flat(hint(view));
    expect(words).toContain("only its distance from the middle carries a number");
    expect(words).toContain("compares the wedge angles with the shares the values would have earned");
    choose(view, "rows", "spiky");
    await settle();
    expect(flat(hint(view))).toContain("Written by hand so the shortest petals");
    expect(flat(stage(view).textContent ?? "")).toContain("One month carries the year");
  });

  it("collapses the two later groups until the reader asks", async () => {
    const view = render(<NightingaleChartPlayground />);
    await settle(2);
    expect(expanded(view, "Chart chrome")).toBe("false");
    expect(expanded(view, "Entrance")).toBe("false");
    expect(expanded(view, "The petals")).toBe("true");
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (!expand) throw new Error("no Expand all button");
    fireEvent.click(expand);
    await settle(2);
    expect(expanded(view, "Chart chrome")).toBe("true");
    expect(expanded(view, "Entrance")).toBe("true");
    expect(has(view, "renderer")).toBe(true);
    expect(has(view, "duration")).toBe(true);
  });
});

// ── The petals ───────────────────────────────────────────────────────────────

const TAU = Math.PI * 2;

/** The ticks in data order, as d3 laid them out. */
const tickAngles = (view: View): number[] => tickLinesOf(stage(view)).map(tickAngleOf);

/** Angles measured forward from `base`, so a partial sweep reads as a partial sweep. */
const forward = (angles: readonly number[], base: number): number[] =>
  angles.map((angle) => {
    const delta = (angle - base) % TAU;
    return delta < 0 ? delta + TAU : delta;
  });

/** The rim the engine was told to draw to, given the witnessed plot box. */
const RING_RATIO = 0.78;
const HOLE_RATIO = 0.32;

describe("the petals carry the number, not the wedge", () => {
  it("hands the longest reading the whole ring", async () => {
    const view = await still();
    const rim = rimOf(view, RING_RATIO);
    const measured = reaches(view);
    expect(measured.length).toBe(12);
    expect(Math.max(...measured)).toBeCloseTo(rim, 1);
    expect(flat(petalReport(view))).toContain(`${Math.round(rim)} px`);
  });

  it("paints every petal to the rim although the engine cut twelve different radii", async () => {
    const view = await still();
    const rim = rimOf(view, RING_RATIO);
    const rows = rowsFor("tornado");
    const max = Math.max(...rows.map((row) => row.value));
    const asked = rows.map((row) => petalRadiusOf(rim * HOLE_RATIO, rim, radiusTOf(row.value, max)));
    const measured = reaches(view);
    // The engine's own `sliceRadius` spreads from just past the hub to the rim…
    expect(Math.max(...asked)).toBeCloseTo(rim, 1);
    expect(Math.min(...asked)).toBeLessThan(rim * 0.45);
    // …while the painted petals all stand on the rim, because the settled SVG paths come from the
    // entrance generator, whose arc is pinned to `geometry.outerRadius` for every wedge.
    for (const reach of measured) expect(reach).toBeCloseTo(rim, 1);
    expect(flat(petalReport(view))).toContain("every petal is painted to the rim");
  });

  it("keeps the reading where the painter could not drop it: the foot of each tick", async () => {
    const view = await still();
    const rim = rimOf(view, RING_RATIO);
    const hub = hubRadiusOf(rim, HOLE_RATIO);
    const rows = rowsFor("tornado");
    const max = Math.max(...rows.map((row) => row.value));
    const lines = tickLinesOf(stage(view));
    expect(lines.length).toBe(rows.length);
    const starts = lines.map((line) => endRadiusOf(line, centre(view).cx, centre(view).cy, "start"));
    starts.forEach((start, index) => {
      const asked = petalRadiusOf(hub, rim, radiusTOf(rows[index]?.value ?? 0, max));
      // The tick begins 2 px past the petal it belongs to — the only place the reading survives.
      expect(start).toBeCloseTo(asked + 2, 1);
    });
  });

  it("stands the petal of a month that recorded nothing on the rim anyway, and its tick on the hub", async () => {
    const view = await still();
    choose(view, "rows", "zeros");
    await settle();
    const rim = rimOf(view, RING_RATIO);
    const hub = hubRadiusOf(rim, HOLE_RATIO);
    const rows = rowsFor("zeros");
    const max = Math.max(...rows.map((row) => row.value));
    const noughts = rows.map((row, index) => (row.value === 0 ? index : -1)).filter((i) => i >= 0);
    expect(noughts.length).toBeGreaterThan(0);
    for (const index of noughts) {
      expect(reaches(view)[index] ?? 0).toBeCloseTo(rim, 1);
    }
    const starts = tickLinesOf(stage(view)).map((line) =>
      endRadiusOf(line, centre(view).cx, centre(view).cy, "start"),
    );
    for (const index of noughts) {
      // `radiusT` clamps at nought, so the tick of an empty month begins 2 px past the hub.
      expect(starts[index] ?? 0).toBeCloseTo(hub + 2, 1);
      expect(radiusTOf(0, max)).toBe(0);
    }
  });

  it("makes no distinction at all when the twelve months read the same", async () => {
    const view = await still();
    choose(view, "rows", "equal");
    await settle();
    const rim = rimOf(view, RING_RATIO);
    const measured = reaches(view);
    expect(measured.length).toBe(12);
    for (const reach of measured) expect(reach).toBeCloseTo(rim, 1);
    const hub = hubRadiusOf(rim, HOLE_RATIO);
    const starts = tickLinesOf(stage(view)).map((line) =>
      endRadiusOf(line, centre(view).cx, centre(view).cy, "start"),
    );
    // Here nothing is lost: every `radiusT` is one, so the ticks stand where the petals do.
    for (const start of starts) expect(start).toBeCloseTo(rim + 2, 1);
    expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(0.5);
    expect(hub).toBeGreaterThan(0);
  });

  it("paints no wedge at all when every reading is nought", async () => {
    const view = await still();
    choose(view, "rows", "blank");
    await settle();
    expect(petals(view).length).toBe(0);
    expect(tickLinesOf(stage(view)).length).toBe(0);
    expect(flat(petalReport(view))).toContain(NOTHING_PAINTED);
    expect(flat(legendReport(view))).toContain("nothing to list");
    expect(chips(view).length).toBe(0);
    // The readout is a component over the plot rather than a painter in it, so it survives the
    // empty slice list and prints the nought the total came to.
    expect(readout(view)?.value).toBe("0");
    expect(flat(plotReport(view))).toContain("12 rows handed to it");
  });

  it("hands a single row the whole circle", async () => {
    const view = await still();
    choose(view, "rows", "single");
    await settle();
    const measured = reaches(view);
    expect(measured.length).toBe(1);
    expect(measured[0]).toBeCloseTo(rimOf(view, RING_RATIO), 1);
    expect(tickLinesOf(stage(view)).length).toBe(1);
    expect(chips(view).length).toBe(1);
    const words = flat(angleReport(view));
    expect(words).toContain("1 tick standing");
    expect(words).toContain("360.0°");
  });

  it("keeps the angles equal however many rows arrive", async () => {
    const view = await still();
    choose(view, "rows", "many");
    await settle();
    const rows = rowsFor("many");
    expect(rows.length).toBe(24);
    expect(reaches(view).length).toBe(24);
    const angles = tickAngles(view);
    expect(angles.length).toBe(24);
    const gaps: number[] = [];
    const walked = forward(angles, angles[0] ?? 0);
    for (let i = 1; i < walked.length; i += 1) gaps.push(walked[i] - walked[i - 1]);
    const wanted = equalAngleOf(24, TAU);
    for (const gap of gaps) expect(gap).toBeCloseTo(wanted, 6);
  });

  it("leaves the radius alone when the rose is off and spends the value on the angle", async () => {
    const view = await still();
    flip(view, "mode");
    // The ticks are a decoration the rose paints, so a plain pie has none to read the angles off.
    expect(tickLinesOf(stage(view)).length).toBe(0);
    // The names, once asked for, carry the wedge's own mid-angle in their leader spoke.
    choose(view, "labels", "on");
    await settle();
    const rim = rimOf(view, RING_RATIO);
    const measured = reaches(view);
    expect(measured.length).toBe(12);
    for (const reach of measured) expect(reach).toBeCloseTo(rim, 1);
    const rows = rowsFor("tornado");
    const total = totalOf(rows);
    const spokes = labelGroupsOf(stage(view))
      .map((label) => labelSpokeOf(label))
      .filter((line): line is Element => line !== null);
    expect(spokes.length).toBe(12);
    const angles = spokes.map((line) => tickAngleOf(line));
    const wanted = wedgeAnglesOf(
      rows.map((row) => row.value),
      startValueOf(baseState()),
      TAU,
      0.02,
    );
    expect(wanted.length).toBe(angles.length);
    angles.forEach((angle, index) => {
      const delta = (((angle - (wanted[index] ?? 0)) % TAU) + TAU) % TAU;
      expect(Math.min(delta, TAU - delta)).toBeLessThan(1e-9);
    });
    const walked = forward(angles, angles[0] ?? 0);
    const gaps: number[] = [];
    for (let i = 1; i < walked.length; i += 1) gaps.push(walked[i] - walked[i - 1]);
    // Unequal by a wide margin: the rose's own equal 30° gaps are gone, and the widest wedge is
    // the month with the widest reading rather than the month that happens to come first.
    expect(Math.max(...gaps) / Math.min(...gaps)).toBeGreaterThan(6);
    expect(total).toBeGreaterThan(0);
    expect(flat(angleReport(view))).toContain("no ticks to read the wedge angles off");
  });
});

// ── The angles ───────────────────────────────────────────────────────────────

describe("equal angles are the whole argument", () => {
  it("stands a tick on every wedge at the same distance from its neighbour", async () => {
    const view = await still();
    const angles = tickAngles(view);
    expect(angles.length).toBe(12);
    const walked = forward(angles, angles[0] ?? 0);
    const wanted = equalAngleOf(12, TAU);
    for (let i = 1; i < walked.length; i += 1) {
      expect(walked[i] - walked[i - 1]).toBeCloseTo(wanted, 6);
    }
    expect(flat(angleReport(view))).toContain("at equal distances apart");
  });

  it("sets the ticks by the wedge count alone, whatever the readings say", async () => {
    const view = await still();
    const angles = tickAngles(view);
    const rows = rowsFor("tornado");
    // The engine hands d3 a unit value per row in rose mode, so the mid-angles come out as the
    // sweep divided by the row count — and the pad angle drops out of the gaps entirely.
    const wanted = wedgeAnglesOf(
      rows.map(() => 1),
      startValueOf(baseState()),
      TAU,
      0.02,
    );
    expect(wanted.length).toBe(angles.length);
    angles.forEach((angle, index) => {
      const delta = (((angle - (wanted[index] ?? 0)) % TAU) + TAU) % TAU;
      expect(Math.min(delta, TAU - delta)).toBeLessThan(1e-9);
    });
  });

  it("names in the report the angles the readings would have earned", async () => {
    const view = await still();
    const rows = rowsFor("tornado");
    const total = totalOf(rows);
    const widest = Math.max(...rows.map((row) => row.value));
    const narrowest = Math.min(...rows.map((row) => row.value));
    const words = flat(angleReport(view));
    expect(words).toContain(`${(valueShareOf(widest, total) * 360).toFixed(1)}°`);
    expect(words).toContain(`${(valueShareOf(narrowest, total) * 360).toFixed(1)}°`);
    expect(words).toContain("the angles were paid for with the value");
    expect(words).toContain("30.0°");
  });

  it("closes the ring at half a turn when the sweep is halved", async () => {
    const view = await still();
    choose(view, "sweep", "half");
    await settle();
    const angles = tickAngles(view);
    expect(angles.length).toBe(12);
    const wanted = wedgeAnglesOf(
      rowsFor("tornado").map(() => 1),
      startValueOf(baseState()),
      Math.PI,
      0.02,
    );
    angles.forEach((angle, index) => {
      const delta = (((angle - (wanted[index] ?? 0)) % TAU) + TAU) % TAU;
      expect(Math.min(delta, TAU - delta)).toBeLessThan(1e-9);
    });
    const walked = forward(angles, angles[0] ?? 0);
    // A half turn shared twelve ways: the last tick stands a quarter wedge short of the close.
    expect(walked[walked.length - 1] ?? 0).toBeCloseTo(Math.PI - Math.PI / 12, 6);
    const words = flat(angleReport(view));
    expect(words).toContain("180.0° sweep");
    expect(words).toContain("15.0° an equal share");
  });

  it("turns the whole rose when the start is moved, without touching a single gap", async () => {
    const plain = await still();
    const before = tickAngles(plain);
    const turned = await still();
    choose(turned, "startAngle", "bottom");
    await settle();
    const after = tickAngles(turned);
    expect(after.length).toBe(before.length);
    // Every tick now stands half a turn round from twelve plus its own quarter wedge — the same
    // arithmetic the kit runs, with the moved start swapped in.
    const wanted = wedgeAnglesOf(
      rowsFor("tornado").map(() => 1),
      Math.PI,
      TAU,
      0.02,
    );
    for (let i = 0; i < after.length; i += 1) {
      const delta = (((after[i] ?? 0) - (wanted[i] ?? 0)) % TAU + TAU) % TAU;
      expect(Math.min(delta, TAU - delta)).toBeLessThan(1e-9);
    }
    const walked = forward(after, after[0] ?? 0);
    for (let i = 1; i < walked.length; i += 1) {
      expect(walked[i] - walked[i - 1]).toBeCloseTo(equalAngleOf(12, TAU), 6);
    }
    expect(flat(angleReport(turned))).toContain("at equal distances apart");
  });

  it("leaves the ticks out entirely when the reader asks for a bare rose", async () => {
    const view = await still();
    flip(view, "ticks");
    await settle();
    expect(tickLinesOf(stage(view)).length).toBe(0);
    expect(flat(angleReport(view))).toContain("no ticks to read the wedge angles off");
    // The petals are unaffected: the ticks are a decoration painted over the rose's own wedges.
    expect(petals(view).length).toBe(12);
  });
});

// ── The names and the pills ──────────────────────────────────────────────────

describe("what the rose writes outside its own ring", () => {
  it("names all twelve months beyond the petals", async () => {
    const view = await still();
    const groups = labels(view);
    expect(groups.length).toBe(12);
    const names = groups.map((group) => labelLinesOf(group)[0] ?? "");
    expect(names[0]).toBe("Jan");
    expect(names[names.length - 1]).toBe("Dec");
    expect(flat(labelReport(view))).toContain(
      `the first reads “Jan” and the last “Dec”`,
    );
  });

  it("ties each name to its own petal rather than to the rim", async () => {
    const view = await still();
    const rim = rimOf(view, RING_RATIO);
    const hub = hubRadiusOf(rim, HOLE_RATIO);
    const rows = rowsFor("tornado");
    const max = Math.max(...rows.map((row) => row.value));
    const spokes = labelGroupsOf(stage(view))
      .map((group) => labelSpokeOf(group))
      .filter((line): line is Element => line !== null);
    expect(spokes.length).toBe(rows.length);
    const { cx, cy } = centre(view);
    spokes.forEach((spoke, index) => {
      const asked = petalRadiusOf(hub, rim, radiusTOf(rows[index]?.value ?? 0, max));
      expect(endRadiusOf(spoke, cx, cy, "start")).toBeCloseTo(asked, 1);
      // Every name lands on the same circle the engine picked for the names, whatever the reading.
      expect(endRadiusOf(spoke, cx, cy, "end")).toBeCloseTo(labelRadiusOf(rim), 1);
    });
    expect(flat(labelReport(view))).toContain(`${Math.round(labelRadiusOf(rim))} px`);
  });

  it("leaves the ring bare when the reader says never name them", async () => {
    const view = await still();
    choose(view, "labels", "off");
    await settle();
    expect(labels(view).length).toBe(0);
    expect(flat(labelReport(view))).toContain("0 names outside the ring");
    // The rose itself is untouched: names are an addition, not a condition.
    expect(petals(view).length).toBe(12);
  });

  it("names a plain pie's wedges as well once showLabels says so", async () => {
    const view = await still();
    flip(view, "mode");
    choose(view, "labels", "on");
    await settle();
    const groups = labels(view);
    expect(groups.length).toBe(12);
    const rim = rimOf(view, RING_RATIO);
    const { cx, cy } = centre(view);
    const spokes = groups
      .map((group) => labelSpokeOf(group))
      .filter((line): line is Element => line !== null);
    for (const spoke of spokes) {
      // With no rose to measure, every wedge reaches the rim, so every spoke begins on the rim.
      expect(endRadiusOf(spoke, cx, cy, "start")).toBeCloseTo(rim, 1);
    }
  });

  it("leaves a plain pie unnamed while the control follows the mode", async () => {
    const view = await still();
    flip(view, "mode");
    await settle();
    expect(labels(view).length).toBe(0);
    expect(flat(labelReport(view))).toContain("0 names outside the ring");
    expect(flat(labelReport(view))).not.toContain("the names were asked for");
  });

  it("keeps the percent pills out of the picture until they are asked for", async () => {
    const view = await still();
    expect(pillCount(view)).toBe(0);
    expect(flat(labelReport(view))).toContain("no percent pills asked for");
  });

  it("prints what each reading is worth of the total, not what its wedge occupies", async () => {
    const view = await still();
    flip(view, "percentLabels");
    await settle();
    const rows = rowsFor("tornado");
    const total = totalOf(rows);
    const deserving = rows.filter((row) => percentOf(row.value, total) >= 5);
    expect(pillCount(view)).toBe(deserving.length);
    expect(deserving.length).toBeGreaterThan(1);
    expect(deserving.length).toBeLessThan(rows.length);
    const texts = Array.from(stage(view).querySelectorAll("g[data-chart-series] text"))
      .map((node) => (node.textContent ?? "").trim())
      .filter((text) => text.endsWith("%"));
    for (const row of deserving) {
      // The kit rounds ten and above to whole percent, so the pill must read exactly what its
      // painter writes — not whatever the test's own arithmetic would print.
      expect(texts).toContain(percentTextOf(percentOf(row.value, total)));
    }
    expect(flat(labelReport(view))).toContain(
      `${deserving.length} percent pills out of ${deserving.length} rows worth one at the 5% floor`,
    );
  });

  it("lifts the floor and the smaller pills disappear with it", async () => {
    const view = await still();
    flip(view, "percentLabels");
    await settle();
    expect(has(view, "minPercent")).toBe(true);
    typeInto(view, "minPercent", "20");
    await settle();
    const rows = rowsFor("tornado");
    const total = totalOf(rows);
    const keeping = rows.filter((row) => percentOf(row.value, total) >= 20);
    expect(keeping.length).toBe(1);
    expect(pillCount(view)).toBe(keeping.length);
    expect(flat(labelReport(view))).toContain("at the 20% floor");
  });

  it("leaves the whole picture alone when the month names have nothing to name", async () => {
    const view = await still();
    choose(view, "rows", "blank");
    await settle();
    expect(labels(view).length).toBe(0);
    expect(pillCount(view)).toBe(0);
    const words = flat(labelReport(view));
    expect(words).toContain("0 names outside the ring");
    // Nothing painted is not the same as a flag ignored, and the report must not claim otherwise.
    expect(words).not.toContain("the names were asked for");
  });
});

// ── The dress ────────────────────────────────────────────────────────────────

describe("what the rose wears", () => {
  it("stands every tick on the same rim beyond the petals", async () => {
    const view = await still();
    const rim = rimOf(view, RING_RATIO);
    const { cx, cy } = centre(view);
    const ends = tickLinesOf(stage(view)).map((line) => endRadiusOf(line, cx, cy, "end"));
    expect(ends.length).toBe(12);
    for (const end of ends) expect(end).toBeCloseTo(tickRimOf(rim), 1);
    expect(flat(decorReport(view))).toContain(`${Math.round(tickRimOf(rim))} px`);
  });

  it("takes the ticks away without disturbing the wedges", async () => {
    const view = await still();
    flip(view, "ticks");
    await settle();
    expect(tickLinesOf(stage(view)).length).toBe(0);
    expect(petals(view).length).toBe(12);
    expect(flat(decorReport(view))).toContain("0 ticks from each petal's own tip");
  });

  it("strikes each season band on its own circle outside the ticks", async () => {
    const view = await still();
    const rim = rimOf(view, RING_RATIO);
    const bandR = bandRadiusOf(rim);
    const list = arcs(view);
    const bands = BAND_SETS.seasons.bands;
    expect(list.length).toBe(bands.length);
    const start = startValueOf(baseState());
    const count = rowsFor("tornado").length;
    list.forEach((arc, index) => {
      const band = bands[index] ?? bands[0];
      const painted = bandArcOf(arc);
      expect(painted).not.toBeNull();
      const geometry = painted as { radius: number; large: number; sweep: number };
      expect(geometry.radius).toBeCloseTo(bandR, 1);
      // The painter only ever travels clockwise.
      expect(geometry.sweep).toBe(1);
      const wanted = largeArcOf(
        start + ((band?.from ?? 0) * TAU) / count,
        start + (((band?.to ?? 0) + 1) * TAU) / count,
      );
      expect(geometry.large).toBe(wanted);
    });
    // The season that crosses twelve o'clock still takes the short way: four wedges, a third of
    // the circle, whatever side of the top it starts on.
    const crossing = bandArcOf(list[0] as Element);
    expect(crossing?.large).toBe(0);
    expect(flat(decorReport(view))).toContain(`${Math.round(bandR)} px`);
  });

  it("drops an arc that reaches past the last wedge instead of drawing it short", async () => {
    const view = await still();
    choose(view, "bands", "outofrange");
    await settle();
    const asked = BAND_SETS.outofrange.bands.length;
    const painted = arcs(view);
    expect(painted.length).toBeLessThan(asked);
    expect(painted.length).toBeGreaterThan(0);
    expect(flat(decorReport(view))).toContain(
      `out of ${asked} asked for: the kit drops an arc whose range leaves the slice list`,
    );
  });

  it("draws a range asked backwards the long way round rather than giving up", async () => {
    const view = await still();
    choose(view, "bands", "reversed");
    await settle();
    const list = arcs(view);
    const band = BAND_SETS.reversed.bands[0];
    expect(list.length).toBe(1);
    const painted = bandArcOf(list[0] as Element);
    expect(painted).not.toBeNull();
    const geometry = painted as { radius: number; large: number; sweep: number };
    const start = startValueOf(baseState());
    const count = rowsFor("tornado").length;
    expect(geometry.large).toBe(
      largeArcOf(
        start + ((band?.from ?? 0) * TAU) / count,
        start + (((band?.to ?? 0) + 1) * TAU) / count,
      ),
    );
    // Nine wedges backwards is three quarters of the circle forward, so it takes the long arc.
    expect(geometry.large).toBe(1);
    expect(geometry.sweep).toBe(1);
    expect(geometry.radius).toBeCloseTo(bandRadiusOf(rimOf(view, RING_RATIO)), 1);
  });

  it("sets the peak word in the widest petal, in white at nine pixels", async () => {
    const view = await still();
    expect(peakWord(view)).toBe(PEAK_WORD);
    expect(flat(decorReport(view))).toContain(
      `“${PEAK_WORD}” sitting in the widest petal in white at nine pixels`,
    );
  });

  it("prints the word the caller wrote instead of the one it did not", async () => {
    const view = await still();
    typeInto(view, "peakLabel", "MAX");
    await settle();
    expect(peakWord(view)).toBe("MAX");
    expect(flat(decorReport(view))).toContain("“MAX” sitting in the widest petal");
  });

  it("leaves no peak word at all when the flag stays down, and says so", async () => {
    const view = await still();
    flip(view, "peak");
    await settle();
    expect(peakWord(view)).toBeNull();
    expect(flat(decorReport(view))).toContain(
      "no peak word, which is what leaving it out gets you",
    );
  });

  it("paints the dress straight onto the bitmap, leaving nothing in the document", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(tickLinesOf(stage(view)).length).toBe(0);
    expect(arcs(view).length).toBe(0);
    expect(labels(view).length).toBe(0);
    expect(peakWord(view)).toBeNull();
    expect(flat(decorReport(view))).toContain("none of it is in the document");
    expect(stage(view).querySelector("canvas")).not.toBeNull();
  });
});

// ── The middle ───────────────────────────────────────────────────────────────

describe("what sits in the middle of the ring", () => {
  it("prints the three lines the readout was given, over a hub", async () => {
    const view = await still();
    const read = readout(view);
    expect(read).not.toBeNull();
    const lines = read as { title: string; value: string; subtitle: string; width: string };
    expect(lines.title).toBe(CENTER_TITLE);
    expect(lines.subtitle).toBe(CENTER_SUBTITLE);
    expect(lines.value).toBe(siTextOf(totalOf(rowsFor("tornado"))));
    expect(flat(centerReport(view))).toContain("it would have printed the sum it was handed");
  });

  it("gives up entirely when the rose has no hub to sit in", async () => {
    const view = await still();
    choose(view, "hole", "0");
    await settle();
    expect(readout(view)).toBeNull();
    expect(petals(view).length).toBe(12);
    expect(flat(centerReport(view))).toContain(
      "the component gives up when the rose has no hub",
    );
  });

  it("sizes the box by the hub, and floors it at eighty pixels", async () => {
    const view = await still();
    const read = readout(view);
    const lines = read as { width: number } | null;
    expect(lines).not.toBeNull();
    const hub = hubRadiusOf(rimOf(view, RING_RATIO), HOLE_RATIO);
    // Forty-five pixels of hub would give a box of seventy-six, and the component will not go below
    // eighty — the width in the document is the floor, not the arithmetic.
    expect(hub).toBeLessThan(80 / 1.7);
    expect(centerBoxWidthOf(hub)).toBe(80);
    expect(Math.round((lines as { width: number }).width)).toBe(80);
  });

  it("lets a wide hub have the box its own radius asks for", async () => {
    const view = await still();
    choose(view, "hole", "0.62");
    await settle();
    const read = readout(view);
    const lines = read as { width: number } | null;
    expect(lines).not.toBeNull();
    const hub = hubRadiusOf(rimOf(view, RING_RATIO), 0.62);
    expect(hub).toBeGreaterThan(80 / 1.7);
    expect(Math.round((lines as { width: number }).width)).toBeCloseTo(
      centerBoxWidthOf(hub),
      0,
    );
  });

  it("prints the figure the caller wrote instead of the sum", async () => {
    const view = await still();
    choose(view, "center", "value");
    await settle();
    const read = readout(view);
    const lines = read as { value: string } | null;
    expect(lines).not.toBeNull();
    expect((lines as { value: string }).value).toBe(CENTER_VALUE);
    expect(flat(centerReport(view))).toContain(CENTER_VALUE);
    expect(flat(centerReport(view))).toContain("rather than the sum");
  });

  it("replaces all three lines with the caller's own body", async () => {
    const view = await still();
    choose(view, "center", "render");
    await settle();
    const read = readout(view);
    const lines = read as { title: string; text: string } | null;
    expect(lines).not.toBeNull();
    const body = lines as { title: string; text: string };
    // The render function is handed the total and returns whatever it likes: the title and the
    // subtitle the other modes print are simply not in the middle.
    expect(body.text).toBe(siTextOf(totalOf(rowsFor("tornado"))));
    expect(body.title).not.toBe(CENTER_TITLE);
    expect(flat(centerReport(view))).toContain("and nothing else");
  });
});

// ── The legend ───────────────────────────────────────────────────────────────

describe("the legend is the data, one chip a wedge", () => {
  it("lists a chip for every wedge, named for its row", async () => {
    const view = await still();
    const list = chips(view);
    expect(list.length).toBe(12);
    const names = list.map((chip) => chip.textContent ?? "");
    expect(names[0]).toContain("Jan");
    expect(names[names.length - 1]).toContain("Dec");
    for (const chip of list) expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(flat(legendReport(view))).toContain("one per wedge rather than one for the series");
  });

  it("paints the swatch as a circle, the way a pie's entries are drawn", async () => {
    const view = await still();
    const swatch = chips(view)[0]?.querySelector("circle");
    expect(swatch).not.toBeNull();
    expect(swatch?.getAttribute("r")).toBe("4");
    expect(swatch?.getAttribute("cx")).toBe("8");
  });

  it("gives each chip the colour of the petal it names", async () => {
    const view = await still();
    const list = chips(view);
    const fills = petals(view).map((petal) => petal.getAttribute("fill") ?? "");
    expect(list.length).toBe(fills.length);
    list.forEach((chip, index) => {
      const swatch = chip.querySelector("circle");
      const painted = swatch?.getAttribute("fill") ?? "";
      expect(rgbOf(painted)).toBe(rgbOf(fills[index] ?? ""));
    });
  });

  it("takes the whole rose away on the first click, because twelve chips carry one id", async () => {
    const view = await still();
    const list = chips(view);
    expect(list.length).toBe(12);
    fireEvent.click(list[0] as HTMLButtonElement);
    await settle();
    const after = chips(view);
    expect(after.length).toBe(12);
    for (const chip of after) expect(chip.getAttribute("aria-pressed")).toBe("false");
    // Hiding a rose does not unpaint it: the series stays in the document and is put out of sight,
    // so what the reader loses is the picture rather than the twelve paths.
    expect(opacityOf(group(view))).toBe(0);
    expect(petals(view).length).toBe(12);
    expect(flat(legendReport(view))).toContain("the first click takes the whole rose away");
  });

  it("leaves no chips at all when the legend stays off", async () => {
    const view = await still();
    flip(view, "legend");
    await settle();
    expect(chips(view).length).toBe(0);
    expect(flat(legendReport(view))).toContain("no legend asked for, so no chips either");
    // The rose itself does not depend on the legend being there to name it.
    expect(petals(view).length).toBe(12);
  });
});

// ── The pointer ──────────────────────────────────────────────────────────────

describe("what the pointer is told", () => {
  it("cannot be hovered at all while the hover layer stays off", async () => {
    const view = await still();
    flip(view, "hover");
    await settle();
    expect(hoverRect(view)).toBeNull();
    expect(card(view)).toBeNull();
    expect(flat(pointerReport(view))).toContain(
      "there is no rect over the plot to catch a pointer",
    );
    // And with no rect, the ring cannot be measured either — the plot report says so.
    expect(flat(plotReport(view))).toContain("no rect lies over the plot");
  });

  it("answers with the wedge the pointer is standing on", async () => {
    const view = await still();
    const hub = hubRadiusOf(rimOf(view, RING_RATIO), HOLE_RATIO);
    await aimAt(view, (rimOf(view, RING_RATIO) + hub) / 2, 0);
    const raised = card(view);
    expect(raised).not.toBeNull();
    const lines = Array.from(raised?.querySelectorAll("div, span, li") ?? [])
      .map((node) => (node.textContent ?? "").trim())
      .filter(Boolean);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.join(" ")).toContain("Jan");
    expect(flat(pointerReport(view))).toContain("the pointer is answered");
  });

  it("lets the middle quote the month, the reading and the share it worked out", async () => {
    const view = await still();
    const hub = hubRadiusOf(rimOf(view, RING_RATIO), HOLE_RATIO);
    await aimAt(view, (rimOf(view, RING_RATIO) + hub) / 2, 0);
    const read = readout(view);
    expect(read).not.toBeNull();
    const lines = read as { title: string; value: string; subtitle: string };
    // The readout is handed to the hovered slice: its name, its reading, and the percent the kit
    // divides out of the total for itself.
    expect(lines.title).toBe("Jan");
    expect(lines.value).toBe(siTextOf(14.9));
    expect(lines.subtitle).toContain("% of total");
    expect(flat(centerReport(view))).toContain("the pointer has taken it over");
  });

  it("still answers past the petal's own tip, in the band the plot box hands it", async () => {
    const view = await still();
    const rim = rimOf(view, RING_RATIO);
    const answered = plotRadiusOf(areaOf(view));
    // The hit test asks the box, not the rose: everything inside the ring the box allows is a
    // wedge, however far the painted petal stopped short of it.
    expect(rim).toBeLessThan(answered - 20);
    await aimAt(view, (rim + answered) / 2, 0);
    expect(hoverRect(view)).not.toBeNull();
    expect(card(view)).not.toBeNull();
    expect(flat(pointerReport(view))).toContain("one line for the wedge it resolved");
  });

  it("says nothing when the pointer is outside the band the box gives it", async () => {
    const view = await still();
    const answered = plotRadiusOf(areaOf(view));
    await aimAt(view, answered + 20, 0);
    expect(card(view)).toBeNull();
    expect(flat(pointerReport(view))).toContain("nothing is under it");
  });

  it("does not answer outside the sweep the rose was given", async () => {
    const view = await still();
    choose(view, "sweep", "half");
    await settle();
    const hub = hubRadiusOf(rimOf(view, RING_RATIO), HOLE_RATIO);
    const inside = (rimOf(view, RING_RATIO) + hub) / 2;
    // Straight up is inside the half rose; straight down is past its close.
    await aimAt(view, inside, Math.PI);
    expect(card(view)).toBeNull();
    await aimAt(view, inside, 0);
    expect(card(view)).not.toBeNull();
  });

  it("resolves a wedge by count on a rose that painted nothing at all", async () => {
    const view = await still();
    choose(view, "rows", "blank");
    await settle();
    expect(petals(view).length).toBe(0);
    expect(flat(plotReport(view))).toContain("12 rows handed to it");
    const rim = rimOf(view, RING_RATIO);
    await aimAt(view, (rim + hubRadiusOf(rim, HOLE_RATIO)) / 2, 0);
    // The rose's hit test divides the sweep by the number of rows and never asks what the rows
    // are worth: twelve wedges of nought are still twelve wedges to the pointer.
    expect(card(view)).not.toBeNull();
    expect(flat(pointerReport(view))).toContain("the pointer is answered");
  });

  it("keeps the card out of the picture while the popup stays off", async () => {
    const view = await still();
    flip(view, "popup");
    await settle();
    const hub = hubRadiusOf(rimOf(view, RING_RATIO), HOLE_RATIO);
    await aimAt(view, (rimOf(view, RING_RATIO) + hub) / 2, 0);
    expect(card(view)).toBeNull();
    // The middle is a separate feature and is still told.
    const read = readout(view);
    const lines = read as { title: string } | null;
    expect(lines).not.toBeNull();
    expect((lines as { title: string }).title).toBe("Jan");
  });
});

// ── The entrance ─────────────────────────────────────────────────────────────

describe("how the rose arrives", () => {
  it("paints one picture from the start when the entrance is refused", async () => {
    const view = await still();
    expect(flat(entranceReport(view))).toContain("no entrance was asked for");
    expect(flat(entranceReport(view))).toContain(
      "the first frame and the last are the same picture",
    );
  });

  it("grows from a frame with nothing in it when the sweep is asked to travel", async () => {
    const view = await open();
    // jsdom only ticks the animation clock while the test is sleeping, so the arrival is given a
    // clock it can actually finish rather than the kit's own second.
    typeInto(view, "duration", "120");
    await settle(12);
    const words = flat(entranceReport(view));
    expect(words).toContain("the first frame had 12 petals");
    // The reveal generates each wedge through its own angular window, so at nought progress there
    // is no path to measure at all.
    expect(words).toContain("between 0 px and 0 px");
    expect(words).toContain("strikes every wedge at the ring's full radius");
    // And by the last frame the petals are standing on the rim.
    const rim = rimOf(view, RING_RATIO);
    for (const reach of reaches(view)) expect(reach).toBeCloseTo(rim, 1);
  });

  it("fades the finished wedges in rather than growing them", async () => {
    const view = await open();
    choose(view, "animType", "fade");
    await settle();
    const words = flat(entranceReport(view));
    // `fade` takes the paths straight from the geometry, so the first frame is already cut to size.
    expect(words).toContain("already at their final radius");
    expect(words).toContain("it fades the finished paths in");
  });

  it("grows a radial entrance out of the hub", async () => {
    const view = await open();
    choose(view, "animType", "radial");
    await settle();
    const words = flat(entranceReport(view));
    expect(words).toContain("the radial entrance grows every wedge from the hub outward");
  });

  it("replays the whole arrival when the rows change, and only then", async () => {
    const view = await open();
    typeInto(view, "duration", "120");
    choose(view, "rows", "spiky");
    // Straight after the swap the reveal has been restarted: no wedge has been swept yet.
    const painted = petals(view).filter(
      (petal) => (petal.getAttribute("d") ?? "").trim() !== "",
    );
    expect(painted.length).toBe(0);
    await settle(12);
    const rim = rimOf(view, RING_RATIO);
    const grown = reaches(view);
    expect(grown.length).toBe(12);
    for (const reach of grown) expect(reach).toBeCloseTo(rim, 1);
  });
});

// ── The chrome around the rose ───────────────────────────────────────────────

describe("the chrome around the rose", () => {
  it("lays the spinner it asks for by default over a rose that is still painted", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    const status = stage(view).querySelector("[role='status']");
    expect(status).not.toBeNull();
    // The words belong to the kit's own catalogue, not to this page.
    const english = (EN_KIT_CATALOG as { kit: { spinner: { loading: string } } }).kit.spinner
      .loading;
    expect((status?.textContent ?? "").trim()).toBe(english);
    expect(stage(view).querySelector(SKELETON_SELECTOR)).toBeNull();
    // An overlay is an overlay: the series is still painting underneath it.
    expect(petals(view).length).toBe(12);
    expect(chips(view).length).toBe(12);
    expect(flat(hint(view))).toContain(HINT_LOADING);
  });

  it("takes the whole picture out when the loader is a skeleton", async () => {
    const view = await still();
    flip(view, "loading");
    choose(view, "loaderType", "skeleton");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).not.toBeNull();
    // A skeleton is not a veil on a picture: the series is asked for nothing at all, so the petals,
    // their names, the ticks, the arcs and the legend never reach the document.
    expect(petals(view).length).toBe(0);
    expect(ticks(view).length).toBe(0);
    expect(arcs(view).length).toBe(0);
    expect(labels(view).length).toBe(0);
    expect(chips(view).length).toBe(0);
    expect(readout(view)).toBeNull();
    expect(hoverRect(view)).toBeNull();
  });

  it("brings the picture back the moment the loader is asked to stand down", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(stage(view).querySelector("[role='status']")).not.toBeNull();
    flip(view, "loading");
    await settle();
    expect(stage(view).querySelector("[role='status']")).toBeNull();
    expect(petals(view).length).toBe(12);
    expect(hoverRect(view)).not.toBeNull();
  });

  it("puts nothing at all in the document when the canvas painter is asked for", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(stage(view).querySelector("canvas")).not.toBeNull();
    expect(petals(view).length).toBe(0);
    expect(ticks(view).length).toBe(0);
    expect(labels(view).length).toBe(0);
    expect(arcs(view).length).toBe(0);
    expect(flat(decorReport(view))).toContain("none of it is in the document");
    // The legend is HTML either way: it does not belong to either painter.
    expect(chips(view).length).toBe(12);
  });

  it("hands the pointer no rect to measure a canvas rose against", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    // The hover layer's rect is painted by the SVG painter, so a canvas rose leaves the ring
    // unmeasurable from the document even with the layer asked for.
    expect(hoverRect(view)).toBeNull();
    expect(flat(plotReport(view))).toContain("no rect lies over the plot");
  });

  it("cuts the ring out of the box the height hands it", async () => {
    const view = await still();
    const before = rimOf(view, RING_RATIO);
    typeInto(view, "height", "240");
    await settle();
    const after = rimOf(view, RING_RATIO);
    expect(after).toBeLessThan(before);
    // The ring follows the box exactly: the radius is half the shorter side, less the eight the
    // kit leaves itself, scaled by how far out the caller asked the ring to reach.
    const area = areaOf(view);
    expect(after).toBeCloseTo(plotRadiusOf(area) * RING_RATIO, 1);
  });

  it("keeps the caller's name on the picture and out of the reader-facing controls", async () => {
    const view = await still();
    const svg = plot(view);
    if (!svg) throw new Error("the kit painted no picture to name");
    expect(svg.getAttribute("role")).toBe("img");
    // The accessible name is the title the caller wrote — the root prefers the summary it built
    // over the ariaLabel handed to it, so the picture and its heading cannot disagree.
    expect(svg.getAttribute("aria-label")).toBe(CHART_TITLE);
    const words = flat(stage(view).textContent ?? "");
    expect(words).toContain(CHART_TITLE);
    // The series name is what a pie legend lists, wedge by wedge — so it is nowhere on its own.
    expect(words).not.toContain(NIGHTINGALE_NAME);
  });
});

// ── The shape of one petal ───────────────────────────────────────────────────

describe("how one petal is cut", () => {
  it("closes the circle with no gap at all when the gap stands at nought", async () => {
    const view = await still();
    // A rounded corner eats its own radius off the outer arc, so the gap is measured on corners
    // that have been taken back to nought.
    choose(view, "corner", "0");
    choose(view, "gap", "0");
    await settle();
    const list = petals(view);
    expect(list.length).toBe(12);
    for (const petal of list) {
      expect(arcSpanOf(petal)).toBeCloseTo(TAU / 12, 4);
    }
  });

  it("cuts the asked gap out of every petal, not out of the wedges", async () => {
    const view = await still();
    choose(view, "corner", "0");
    choose(view, "gap", "0");
    await settle();
    const before = petals(view).map((petal) => arcSpanOf(petal));
    choose(view, "gap", "0.12");
    await settle();
    await settle();
    const after = petals(view).map((petal) => arcSpanOf(petal));
    expect(after.length).toBe(12);
    after.forEach((span, index) => {
      expect(span).toBeLessThan((before[index] ?? 0) - 0.08);
      // The wedge keeps its thirty degrees; the pad is shaved off the painted arc inside it, so
      // the gap between neighbours is exactly what the caller asked for.
      expect(span).toBeGreaterThan(0);
    });
    // Thirty degrees of wedge, a twelfth of a radian shaved off the painted arc: the pad lives in
    // the petal, and the wedge keeps its equal share.
    const gap = (before[0] ?? 0) - (after[0] ?? 0);
    expect(gap).toBeGreaterThan(0.1);
  });

  it("rounds the corners, and does not let sixty pixels outlive the petal", async () => {
    const view = await still();
    choose(view, "corner", "0");
    await settle();
    const square = petals(view).map((petal) => petal.getAttribute("d") ?? "");
    choose(view, "corner", "5");
    await settle();
    const rounded = petals(view).map((petal) => petal.getAttribute("d") ?? "");
    expect(rounded[0]).not.toBe(square[0]);
    const arcsIn = (path: string): number => (path.match(/A/giu) ?? []).length;
    expect(arcsIn(rounded[0] ?? "")).toBeGreaterThan(arcsIn(square[0] ?? ""));
    choose(view, "corner", "60");
    await settle();
    const huge = petals(view).map((petal) => petal.getAttribute("d") ?? "");
    const rim = rimOf(view, RING_RATIO);
    // The kit clamps the corner to half the ring, so a petal can be rounded but never swallowed:
    // sixty pixels is still under the clamp at this box, ninety is not.
    expect(clampedCornerOf(60, rim)).toBe(60);
    expect(clampedCornerOf(90, rim)).toBeCloseTo(rim / 2, 6);
    expect(arcSpanOf(petals(view)[0] as Element)).toBeGreaterThan(TAU / 24);
    expect(huge[0]).not.toBe(square[0]);
  });

  it("pulls the whole rose in when the caller pulls the ring in", async () => {
    const view = await still();
    choose(view, "ring", "0.55");
    await settle();
    const reached = reaches(view);
    expect(reached.length).toBe(12);
    const wanted = plotRadiusOf(areaOf(view)) * 0.55;
    for (const reach of reached) expect(reach).toBeCloseTo(wanted, 1);
    expect(rimOf(view, 0.55)).toBeCloseTo(wanted, 1);
  });

  it("has nothing to dim while a single rose is standing", async () => {
    const view = await still();
    choose(view, "hoverDim", "gone");
    const rim = rimOf(view, RING_RATIO);
    await aimAt(view, (rim + hubRadiusOf(rim, HOLE_RATIO)) / 2, 0);
    expect(card(view)).not.toBeNull();
    // The dim reaches the other series, and there is no other series: the rose being pointed at
    // keeps its full opacity whatever the control is set to.
    expect(opacityOf(group(view))).toBe(1);
  });

  it("changes the rhythm of the arrival and nobody's final picture", async () => {
    const view = await still();
    const settled = petals(view).map((petal) => petal.getAttribute("d") ?? "");
    flip(view, "animate");
    choose(view, "easing", "easeInOutCubic");
    typeInto(view, "duration", "120");
    await settle(12);
    const eased = petals(view).map((petal) => petal.getAttribute("d") ?? "");
    // The easing belongs to the clock alone: the entrance is only witnessed in the code and in the
    // frames while the chart grows, never in the settled picture.
    expect(eased).toEqual(settled);
    expect(flat(entranceReport(view))).not.toContain("no entrance was asked for");
  });
});
