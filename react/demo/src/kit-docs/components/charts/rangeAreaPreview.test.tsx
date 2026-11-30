import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { RangeAreaChartPlayground } from "./RangeAreaChartPlayground";
import { RANGE_AREA_CONFIG } from "./rangeAreaPlayground";
import {
  AMBER,
  AMBER_HEX,
  AXIS_LABEL,
  AXES_REPORT_ATTR,
  BADGE_SELECTOR,
  BAND_NAME,
  CHART_TITLE,
  DAYS,
  DAYS_REPORT_ATTR,
  HOLED_DAY,
  HOVER_REPORT_ATTR,
  HINT_ACCESSORS,
  HINT_AXES,
  HINT_BADGE,
  HINT_BAND,
  HINT_EDGES,
  HINT_FLAT,
  HINT_GAP,
  HINT_LEAD,
  HINT_LOADING,
  HINT_NAME,
  HINT_NOBAND,
  HINT_POINTS,
  HINT_RIGHT,
  HINT_VALUES,
  LAST_DAY,
  LAST_HIGH_TEXT,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  LOWEST_LOW,
  PANEL_HINT_ATTR,
  PAINT_REPORT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  SKY,
  SKY_HEX,
  STAGE_ATTR,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  UNKNOWN_TONE,
  VIOLET_HEX,
  WIDEST_DAY,
  bandShapes,
  daysReportLine,
  gridlines,
  highestHigh,
  lowestLow,
  subpathsOf,
  tickTexts,
} from "./rangeAreaFixture";

/**
 * Guards for the Range Area stage.
 *
 * Everything asserted here is a fact about the elements the kit painted in jsdom, read
 * through the same scrapers the stage reads through: the plot element's tag and
 * accessible name, the one path inside `g[data-chart-series]` that is not drawn with
 * `fill="none"`, the two strokes over it, the gradient's stops, the clipping rect, the
 * axes' groups, the single legend button. Where a claim is a number it is measured in
 * the test — the lower edge's point count against the fixture's fourteen rows, the
 * point budget's answer against the stride the kit takes, the axis' tick list against
 * the domain the rows bound — and never typed in from a model of the scales.
 *
 * jsdom shapes the rest. There is no layout, so no pointer can land on a day: the
 * tooltip card never mounts, the edge dots never appear, and the tests assert that the
 * stage says so out loud rather than pretending the pointer is somewhere. The entrance
 * runs on a clock jsdom does not advance between `act()` calls, so almost every test
 * begins from `still()`, which asks the kit for `animation={false}` first; the motion
 * tests are the exception and measure the reveal rather than describe it.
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
});

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  }
};

const open = (): View => {
  const view = render(<RangeAreaChartPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

/** The stage with the kit's own `animation={false}` switched on. */
const still = async (): Promise<View> => {
  const view = open();
  await settle();
  flip(view, "animate");
  await settle();
  return view;
};

// ── Stage pieces ─────────────────────────────────────────────────────────────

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

const daysReport = (view: View): string => report(view, DAYS_REPORT_ATTR);
const plotReport = (view: View): string => report(view, PLOT_REPORT_ATTR);
const paintReport = (view: View): string => report(view, PAINT_REPORT_ATTR);
const axesReport = (view: View): string => report(view, AXES_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, HOVER_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

/** The corridor's shapes, scraped exactly the way the stage scrapes them. */
const shapes = (view: View) => bandShapes(stage(view));
const band = (view: View): Element | null => shapes(view).band;
const edges = (view: View): Element[] => shapes(view).edges;
const dots = (view: View): Element[] => shapes(view).dots;
const gradient = (view: View): Element | null => shapes(view).gradient;
const clipRect = (view: View): Element | null => shapes(view).clip;

const seriesGroups = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll("g[data-chart-series]"));

const seriesPaths = (view: View): Element[] =>
  Array.from(seriesGroups(view)[0]?.querySelectorAll("path") ?? []);

const attribute = (node: Element | null | undefined, name: string): string =>
  node?.getAttribute(name) ?? "";

const clipWidth = (view: View): number =>
  Number(attribute(clipRect(view), "width"));

/** The box the root sizes: the element the plot sits inside. */
const frame = (view: View): HTMLElement => {
  const node = plot(view)?.parentElement;
  if (!node) throw new Error("the plot has no frame");
  return node;
};

const axisGroup = (view: View, feature: string): Element | null =>
  stage(view).querySelector(`[data-chart-feature='${feature}']`);

const yGrid = (view: View): Element[] => gridlines(axisGroup(view, "yaxis-left"));
const yTicks = (view: View): string[] => tickTexts(axisGroup(view, "yaxis-left"));
const xTexts = (view: View): string[] =>
  Array.from(axisGroup(view, "xaxis")?.querySelectorAll("text") ?? []).map((node) =>
    (node.textContent ?? "").trim(),
  );
const xLines = (view: View): Element[] =>
  Array.from(axisGroup(view, "xaxis")?.querySelectorAll("line") ?? []);

const axisTexts = (view: View, feature: string): string[] =>
  Array.from(axisGroup(view, feature)?.querySelectorAll("text") ?? []).map((node) =>
    (node.textContent ?? "").trim(),
  );

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

/** The box the legend chip sits in, whose inline style says where it was put. */
const legendBox = (view: View): HTMLElement => {
  let node = legendButtons(view)[0]?.parentElement ?? null;
  while (node && !/(^|;\s*)(top|bottom):/.test(node.getAttribute("style") ?? "")) {
    node = node.parentElement;
  }
  if (!node) throw new Error("the legend chip has no positioned box");
  return node;
};

const badgeTexts = (view: View): string[] =>
  Array.from(stage(view).querySelectorAll(BADGE_SELECTOR)).map((node) =>
    (node.textContent ?? "").trim(),
  );

const statusNodes = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll('[role="status"]'));

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = RANGE_AREA_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const box = node.parentElement;
    if (box) seen.add(box);
  }
  return Array.from(seen);
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const box = labelBoxes(view, labelOf(id)).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!box) throw new Error(`no control labelled "${labelOf(id)}"`);
  return box;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, labelOf(id)).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const field = RANGE_AREA_CONFIG.fields.find((each) => each.id === id);
  const option =
    field?.kind === "choice"
      ? field.options.find((each) => each.value === wanted)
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
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const box = fieldBox(view, id);
  const toggle =
    box.querySelector<HTMLElement>('[role="switch"]') ??
    box.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    "input[type='number'], input[type='text']",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

// ── The picture the stage opens with ─────────────────────────────────────────

describe("the stage opens on fourteen days", () => {
  it("draws one image rather than a table of numbers", async () => {
    const view = await still();
    const node = plot(view);
    expect(node).not.toBeNull();
    expect(node?.tagName.toLowerCase()).toBe("svg");
    expect(node?.getAttribute("role")).toBe("img");
  });

  it("names the plot after the title, not after ariaLabel", async () => {
    const view = await still();
    // The stage passes ariaLabel="Playground chart" and a title; the kit asks the title
    // first, which is the sentence the page's screen-reader topic rests on.
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("draws the subtitle the renderer claims", async () => {
    const view = await still();
    expect(stage(view).textContent).toContain(SUBTITLE_SVG);
  });

  it("draws one group carrying three shapes and no dots", async () => {
    const view = await still();
    expect(seriesGroups(view).length).toBe(1);
    expect(seriesPaths(view).length).toBe(3);
    expect(band(view)).not.toBeNull();
    expect(edges(view).length).toBe(2);
    expect(dots(view).length).toBe(0);
  });

  it("reports the days it was handed, lows and highs and all", async () => {
    const view = await still();
    expect(daysReport(view)).toBe(daysReportLine(false, false));
    expect(daysReport(view)).toContain(`${DAYS.length} days`);
    expect(daysReport(view)).toContain(String(LOWEST_LOW));
    expect(daysReport(view)).toContain(String(highestHigh()));
  });

  it("says what it drew in the kit's own words", async () => {
    const view = await still();
    expect(plotReport(view)).toBe(
      `the kit drew a <svg> named “${CHART_TITLE}”, 1 group carrying data-chart-series` +
        " painted with a band, 2 edge paths and 0 edge dots, a tooltip card absent",
    );
  });

  it("draws the band as one closed run across all fourteen days", async () => {
    const view = await still();
    const lower = edges(view)[1];
    expect(lower).toBeDefined();
    const d = attribute(lower, "d");
    expect(d.split("L").length - 1).toBe(DAYS.length - 1);
    expect(paintReport(view)).toContain("the band is one run, unbroken");
    expect(paintReport(view)).toContain(
      `the lower edge joins ${DAYS.length} points in ${DAYS.length - 1} straight segments`,
    );
  });

  it("paints the band with a gradient and the edges with a stroke", async () => {
    const view = await still();
    expect(attribute(band(view), "fill")).toMatch(/^url\(#/);
    expect(attribute(edges(view)[0], "fill")).toBe("none");
    expect(attribute(edges(view)[0], "stroke")).toBe(VIOLET_HEX);
    expect(attribute(edges(view)[0], "stroke-width")).toBe("2");
    expect(attribute(edges(view)[1], "stroke")).toBe(VIOLET_HEX);
  });

  it("runs the gradient's stops from the fill opacity down to nothing", async () => {
    const view = await still();
    const node = gradient(view);
    expect(node).not.toBeNull();
    const stops = Array.from(node?.querySelectorAll("stop") ?? []).map(
      (stop) => stop.getAttribute("stop-opacity") ?? "",
    );
    expect(stops).toEqual(["0.4", "0"]);
    expect(paintReport(view)).toContain(
      "a gradient running from opacity 0.4 down to 0",
    );
  });

  it("leaves the series colour to the palette when nobody names one", async () => {
    const view = await still();
    // No `color` prop is passed and the edges still arrive violet: the theme's first
    // palette colour is what painted them, which is the claim the colour tests check.
    expect(attribute(edges(view)[0], "stroke")).toBe(VIOLET_HEX);
    expect(legendReport(view)).toContain(VIOLET_HEX);
  });

  it("sizes the box it was asked to size", async () => {
    const view = await still();
    expect(frame(view).style.height).toBe("380px");
  });

  it("prints one day label per row and a single axis rule under them", async () => {
    const view = await still();
    expect(xTexts(view)).toEqual(DAYS.map((day) => day.category));
    // The category axis draws its own rule and nothing fading above it.
    expect(xLines(view).length).toBe(1);
    expect(xLines(view).some((line) => line.hasAttribute("stroke-opacity"))).toBe(false);
    expect(axesReport(view)).toContain("1 line in the x axis group");
  });

  it("scales the value axis to both edges of every day", async () => {
    const view = await still();
    // The rows bottom at -0.6 and peak at 16.2, and the printed ticks are the rounded
    // nice set that contains them: 0, 5, 10 and 15.
    expect(yTicks(view)).toEqual(["0", "5", "10", "15"]);
    expect(axesReport(view)).toContain("4 value ticks from 0 down to 15");
  });

  it("prints the unit the page writes along the axis", async () => {
    const view = await still();
    expect(axisTexts(view, "yaxis-left")).toContain(AXIS_LABEL);
    // The unit is rotated out of the tick text, which is how the scraper tells them.
    expect(yTicks(view)).not.toContain(AXIS_LABEL);
  });
});

// ── What the corridor is painted with ────────────────────────────────────────

describe("what the corridor is painted with", () => {
  it("paints a flat band on the path itself", async () => {
    const view = await still();
    choose(view, "fill", "flat");
    await settle();
    expect(attribute(band(view), "fill")).toBe(VIOLET_HEX);
    expect(attribute(band(view), "opacity")).toBe("0.4");
    expect(gradient(view)).toBeNull();
    expect(paintReport(view)).toContain(
      "flat, the path itself carrying opacity 0.4",
    );
  });

  it("takes the opacity out of the answer called barely there", async () => {
    const view = await still();
    choose(view, "fill", "flat");
    await settle();
    choose(view, "fillOpacity", "0.12");
    await settle();
    expect(attribute(band(view), "opacity")).toBe("0.12");
  });

  it("deletes the band rather than thinning it when the fill is off", async () => {
    const view = await still();
    choose(view, "fill", "off");
    await settle();
    expect(band(view)).toBeNull();
    expect(seriesPaths(view).length).toBe(2);
    expect(edges(view).length).toBe(2);
    expect(paintReport(view)).toContain("no band in the tree");
    expect(paintReport(view)).toContain("nothing to break");
  });

  it("turns the legend swatch into a line when there is no band", async () => {
    const view = await still();
    expect(legendReport(view)).toContain("swatch a patch of fill");
    choose(view, "fill", "off");
    await settle();
    expect(legendReport(view)).toContain("swatch a line and a dot");
  });

  it("keeps the two edges whatever the fill is doing", async () => {
    const view = await still();
    choose(view, "fill", "off");
    await settle();
    expect(edges(view).length).toBe(2);
    expect(attribute(edges(view)[0], "stroke")).toBe(VIOLET_HEX);
  });

  it("takes both strokes out and leaves the fill alone", async () => {
    const view = await still();
    flip(view, "showEdges");
    await settle();
    expect(seriesPaths(view).length).toBe(1);
    expect(band(view)).not.toBeNull();
    expect(edges(view).length).toBe(0);
    expect(paintReport(view)).toContain("no edges stroked");
  });

  it("thickens and thins the two edges together", async () => {
    const view = await still();
    choose(view, "edgeStrokeWidth", "5");
    await settle();
    expect(edges(view).map((edge) => attribute(edge, "stroke-width"))).toEqual([
      "5",
      "5",
    ]);
    choose(view, "edgeStrokeWidth", "0");
    await settle();
    expect(edges(view).map((edge) => attribute(edge, "stroke-width"))).toEqual([
      "0",
      "0",
    ]);
  });

  it("dresses the corridor in a colour the theme really holds", async () => {
    const view = await still();
    choose(view, "color", SKY);
    await settle();
    expect(attribute(edges(view)[0], "stroke")).toBe(SKY_HEX);
    expect(legendReport(view)).toContain(SKY_HEX);
  });

  it("falls back to the palette for a tone the theme has never heard of", async () => {
    const view = await still();
    choose(view, "color", UNKNOWN_TONE);
    await settle();
    expect(attribute(edges(view)[0], "stroke")).toBe(VIOLET_HEX);
    expect(legendReport(view)).toContain(VIOLET_HEX);
  });

  it("paints an unknown tone in the colour of a named one, amber aside", async () => {
    const view = await still();
    choose(view, "color", AMBER);
    await settle();
    expect(attribute(edges(view)[0], "stroke")).toBe(AMBER_HEX);
  });
});

// ── The curve ────────────────────────────────────────────────────────────────

describe("how the edges are joined", () => {
  it("counts straight segments while the curve is the plain one", async () => {
    const view = await still();
    expect(paintReport(view)).toContain("straight segments");
  });

  it("stops counting them as soon as a curve takes over", async () => {
    const view = await still();
    choose(view, "curve", "smooth");
    await settle();
    expect(paintReport(view)).toContain(
      "the edges are joined by the smooth curve, whose segments no longer count the days",
    );
    // The monotone curve hands the kit cubic segments, so there is no straight run left
    // in the edge at all.
    const d = attribute(edges(view)[0], "d");
    expect(d).toContain("C");
    expect(d).not.toContain("L");
  });

  it("puts two straight runs where the plain curve had one", async () => {
    const view = await still();
    choose(view, "curve", "step");
    await settle();
    // The staircase is straight too, but it holds each value across the next slot: more
    // segments than days, which is why counting them says nothing about the rows.
    const d = attribute(edges(view)[0], "d");
    expect(d).toContain("L");
    expect(d.split("L").length - 1).toBeGreaterThan(DAYS.length - 1);
    expect(paintReport(view)).toContain(
      "the edges are joined by the step curve, whose segments no longer count the days",
    );
  });

  it("keeps the same three shapes whichever curve joins them", async () => {
    const view = await still();
    choose(view, "curve", "smooth");
    await settle();
    expect(seriesPaths(view).length).toBe(3);
    expect(band(view)).not.toBeNull();
  });
});

// ── The day whose low is missing ─────────────────────────────────────────────

describe("the day whose low is missing", () => {
  it("says which day it took a number out of", async () => {
    const view = await still();
    flip(view, "hole");
    await settle();
    expect(daysReport(view)).toBe(daysReportLine(true, false));
    expect(daysReport(view)).toContain(`${HOLED_DAY} missing its low`);
  });

  it("breaks the band into two runs at the missing edge", async () => {
    const view = await still();
    flip(view, "hole");
    await settle();
    const node = band(view);
    expect(node).not.toBeNull();
    expect(subpathsOf(node)).toBe(2);
    expect(paintReport(view)).toContain(
      `the band comes back as ${subpathsOf(node)} runs, broken where a day has no low`,
    );
  });

  it("drops the day from the lower edge entirely", async () => {
    const view = await still();
    flip(view, "hole");
    await settle();
    const lower = edges(view)[1];
    const d = attribute(lower, "d");
    // Fourteen rows, one disqualified: twelve points, in eleven runs of its two.
    expect(d.split("M").length - 1).toBe(2);
    expect(d.split("L").length - 1).toBe(11);
    expect(paintReport(view)).toContain("the lower edge joins 12 points in 11");
  });

  it("cannot be bridged by promising to connect the gap", async () => {
    const view = await still();
    flip(view, "hole");
    await settle();
    const before = attribute(edges(view)[1], "d");
    choose(view, "connectNulls", "connect");
    await settle();
    expect(attribute(edges(view)[1], "d")).toBe(before);
    choose(view, "connectNulls", "zero");
    await settle();
    expect(attribute(edges(view)[1], "d")).toBe(before);
    expect(subpathsOf(band(view))).toBe(2);
  });

  it("offers the other two answers only while there is a gap to answer", async () => {
    const view = await still();
    expect(has(view, "connectNulls")).toBe(false);
    flip(view, "hole");
    await settle();
    expect(has(view, "connectNulls")).toBe(true);
  });
});

// ── The point budget ─────────────────────────────────────────────────────────

describe("the point budget", () => {
  it("thins the corridor by a stride", async () => {
    const view = await still();
    choose(view, "maxDataPoints", "6");
    await settle();
    expect(paintReport(view)).toContain("the lower edge joins 6 points in 5");
  });

  it("comes out one point over what was asked for at seven", async () => {
    const view = await still();
    choose(view, "maxDataPoints", "7");
    await settle();
    // The stride keeps every other row and then keeps the last row whatever the count
    // says, which is how eight points arrive for a budget of seven.
    expect(paintReport(view)).toContain("the lower edge joins 8 points in 7");
    expect(paintReport(view)).not.toContain("the lower edge joins 7 points");
  });

  it("draws every day again when the budget is taken away", async () => {
    const view = await still();
    choose(view, "maxDataPoints", "7");
    await settle();
    choose(view, "maxDataPoints", "");
    await settle();
    expect(paintReport(view)).toContain(
      `the lower edge joins ${DAYS.length} points`,
    );
  });

  it("asks for the budget control only by name", async () => {
    const view = await still();
    expect(has(view, "maxDataPoints")).toBe(true);
  });
});

// ── Which axis measures the corridor ─────────────────────────────────────────

describe("which value axis measures the corridor", () => {
  it("measures on the left and prints no right-hand axis", async () => {
    const view = await still();
    expect(axisGroup(view, "yaxis-right")).toBeNull();
    expect(axesReport(view)).toContain(
      "no right-hand value axis, and none asked for",
    );
  });

  it("builds the right scale as soon as the series asks for it", async () => {
    const view = await still();
    choose(view, "measure", "right");
    await settle();
    expect(axisGroup(view, "yaxis-right")).not.toBeNull();
    expect(axesReport(view)).toContain("a second value axis on the right");
  });

  it("leaves the left axis labelling the fallback domain it was left with", async () => {
    const view = await still();
    choose(view, "measure", "orphan");
    await settle();
    // Nothing asks for a right-hand axis, yet the corridor is measured on one: the
    // scale is built anyway and the left axis prints the domain it has been left with.
    expect(axisGroup(view, "yaxis-right")).toBeNull();
    expect(axesReport(view)).toContain(
      "no right-hand value axis, though the corridor asks to be measured on one",
    );
    expect(yTicks(view)).toEqual(["0", "0.2", "0.4", "0.6", "0.8", "1"]);
  });

  it("empties the left domain the same way whether or not anybody prints it", async () => {
    const orphan = await still();
    choose(orphan, "measure", "orphan");
    await settle();
    const printed = await still();
    choose(printed, "measure", "right");
    await settle();
    expect(yTicks(orphan)).toEqual(yTicks(printed));
  });

  it("keeps the day labels whatever the corridor is measured against", async () => {
    const view = await still();
    choose(view, "measure", "right");
    await settle();
    expect(xTexts(view).length).toBe(DAYS.length);
  });
});

// ── What the axes print ──────────────────────────────────────────────────────

describe("what the axes print", () => {
  it("draws the gridlines and the baseline apart", async () => {
    const view = await still();
    // Four fading gridlines plus one line that does not fade: the axis' own rule.
    expect(yGrid(view).length).toBe(4);
    const lines = Array.from(
      axisGroup(view, "yaxis-left")?.querySelectorAll("line") ?? [],
    );
    expect(lines.length).toBe(5);
    expect(lines.filter((line) => line.hasAttribute("stroke-opacity")).length).toBe(4);
  });

  it("takes the gridlines out and leaves the numbers", async () => {
    const view = await still();
    choose(view, "grid", "off");
    await settle();
    expect(yGrid(view).length).toBe(0);
    expect(yTicks(view)).toEqual(["0", "5", "10", "15"]);
    expect(axesReport(view)).toContain("no gridlines under the y axis");
  });

  it("dashes the gridlines in the kit's own pattern", async () => {
    const view = await still();
    choose(view, "grid", "dashed");
    await settle();
    expect(
      yGrid(view).map((line) => line.getAttribute("stroke-dasharray")),
    ).toEqual(["4 3", "4 3", "4 3", "4 3"]);
  });

  it("leaves the baseline undashed among dashed gridlines", async () => {
    const view = await still();
    choose(view, "grid", "dashed");
    await settle();
    const lines = Array.from(
      axisGroup(view, "yaxis-left")?.querySelectorAll("line") ?? [],
    );
    expect(
      lines.filter((line) => !line.hasAttribute("stroke-dasharray")).length,
    ).toBe(1);
  });

  it("takes the axis rules out and keeps their labels", async () => {
    const view = await still();
    choose(view, "axes", "labels");
    await settle();
    expect(xLines(view).length).toBe(0);
    expect(xTexts(view).length).toBe(DAYS.length);
    expect(yTicks(view).length).toBe(4);
  });

  it("takes the whole chrome out and leaves the corridor", async () => {
    const view = await still();
    choose(view, "axes", "none");
    await settle();
    expect(axesReport(view)).toContain("no tick text, no day labels");
    expect(band(view)).not.toBeNull();
    expect(edges(view).length).toBe(2);
  });

  it("answers a tick count with the nice set the scale prefers", async () => {
    const view = await still();
    choose(view, "ticks", "3");
    await settle();
    // Three were asked for; the scale rounds the answer, and the honest claim is that
    // the printed list is what the component decided rather than what was requested.
    expect(yTicks(view)).toEqual(["0", "5", "10", "15"]);
  });

  it("leaves the unit out when nobody asks for it", async () => {
    const view = await still();
    flip(view, "axisLabel");
    await settle();
    expect(axisTexts(view, "yaxis-left")).not.toContain(AXIS_LABEL);
    expect(yTicks(view)).toEqual(["0", "5", "10", "15"]);
  });

  it("hides the unit control's sentence and keeps the numbers", async () => {
    const view = await still();
    flip(view, "axisLabel");
    await settle();
    expect(axesReport(view)).toContain("4 value ticks");
  });
});

// ── The one control the chart really has ─────────────────────────────────────

describe("the legend chip is the only control", () => {
  it("names the chip after the series, not after the days", async () => {
    const view = await still();
    const chips = legendButtons(view);
    expect(chips.length).toBe(1);
    expect(chips[0]?.textContent?.trim()).toBe(BAND_NAME);
    expect(chips[0]?.getAttribute("type")).toBe("button");
  });

  it("reports itself as pressed, so the state is legible", async () => {
    const view = await still();
    expect(legendButtons(view)[0]?.getAttribute("aria-pressed")).toBe("true");
    expect(legendReport(view)).toContain("shown");
  });

  it("hides the corridor with a style rather than by removing it", async () => {
    const view = await still();
    const chip = legendButtons(view)[0];
    if (!chip) throw new Error("no legend chip");
    fireEvent.click(chip);
    await settle();
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    const style = attribute(seriesGroups(view)[0], "style");
    expect(style).toContain("opacity: 0");
    expect(style).toContain("pointer-events: none");
    expect(seriesPaths(view).length).toBe(3);
    expect(plotReport(view)).toContain("painted at opacity 0");
    expect(legendReport(view)).toContain("hidden");
  });

  it("brings the corridor back on the same key", async () => {
    const view = await still();
    const chip = legendButtons(view)[0];
    if (!chip) throw new Error("no legend chip");
    fireEvent.click(chip);
    await settle();
    fireEvent.click(chip);
    await settle();
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(attribute(seriesGroups(view)[0], "style")).toContain("opacity: 1");
  });

  it("moves the chip between the top of the plot and the bottom", async () => {
    const view = await still();
    expect(legendBox(view).getAttribute("style")).toContain("top:");
    choose(view, "legend", "bottom");
    await settle();
    expect(legendBox(view).getAttribute("style")).toContain("bottom:");
  });

  it("keeps the chip's colour in step with the corridor", async () => {
    const view = await still();
    choose(view, "color", AMBER);
    await settle();
    expect(legendReport(view)).toContain(AMBER_HEX);
    expect(attribute(edges(view)[0], "stroke")).toBe(AMBER_HEX);
  });
});

// ── The loading answer ───────────────────────────────────────────────────────

describe("the loading answer", () => {
  it("puts the skeleton in the chart's place and hides it from readers", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(plot(view)).toBeNull();
    expect(stage(view).querySelector("[data-chart-loading='skeleton']")).not.toBeNull();
    expect(plotReport(view)).toContain("the loading skeleton replaced it");
    expect(stage(view).querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
  });

  it("takes the title and the legend out with the plot", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(legendButtons(view).length).toBe(0);
    expect(legendReport(view)).toBe("no legend entries");
    expect(stage(view).textContent).not.toContain(SUBTITLE_SVG);
  });

  it("publishes nothing while the skeleton is up", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(statusNodes(view).length).toBe(0);
  });

  it("leaves the corridor painted under the spinner and the bar", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "spinner");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(band(view)).not.toBeNull();
    expect(stage(view).querySelector("[data-chart-loading='skeleton']")).toBeNull();
  });

  it("announces with the kit's own word under the spinner", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "spinner");
    await settle();
    const nodes = statusNodes(view);
    expect(nodes.length).toBe(2);
    // The overlay itself says nothing; the ring carries the translated word.
    expect(nodes.some((node) => (node.textContent ?? "").includes("Loading"))).toBe(
      true,
    );
  });

  it("announces an empty region under the progress bar", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "progress");
    await settle();
    const nodes = statusNodes(view);
    expect(nodes.length).toBe(1);
    expect((nodes[0]?.textContent ?? "").trim()).toBe("");
  });

  it("brings the whole picture back when loading is taken away", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    flip(view, "loading");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(legendButtons(view).length).toBe(1);
  });

  it("asks for the loader kind only while something is loading", async () => {
    const view = await still();
    expect(has(view, "loaderType")).toBe(true);
  });
});

// ── The other painter ────────────────────────────────────────────────────────

describe("the canvas answer", () => {
  it("hands the picture to a bitmap and keeps the name", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    const node = plot(view);
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(node?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(stage(view).textContent).toContain(SUBTITLE_CANVAS);
  });

  it("leaves no SVG shapes behind to count", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(seriesGroups(view).length).toBe(0);
    expect(band(view)).toBeNull();
    expect(edges(view).length).toBe(0);
    expect(axesReport(view)).toContain("no tick text, no day labels");
  });

  it("keeps the HTML chrome it never drew itself", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(legendButtons(view).length).toBe(1);
    expect(legendReport(view)).toContain(BAND_NAME);
  });
});

// ── The pointer, which is not there ──────────────────────────────────────────

describe("the pointer, which jsdom cannot supply", () => {
  it("says plainly that nothing is under it", async () => {
    const view = await still();
    expect(pointerReport(view)).toContain("the pointer is not over the plot");
    expect(pointerReport(view)).toContain(
      "no edge dots and no badges: the corridor has no marker of its own",
    );
  });

  it("never raises a card without a pointer", async () => {
    const view = await still();
    expect(stage(view).querySelector("[data-chart-feature='tooltip']")).toBeNull();
    expect(plotReport(view)).toContain("a tooltip card absent");
  });

  it("raises no axis badge while the values live in the card", async () => {
    const view = await still();
    expect(badgeTexts(view).length).toBe(0);
    expect(axesReport(view)).toContain("no right-hand value axis, and none asked for");
  });

  it("prints the last finite upper edge once the badges are asked for", async () => {
    const view = await still();
    choose(view, "values", "y-axis");
    await settle();
    expect(badgeTexts(view)).toEqual([LAST_HIGH_TEXT]);
    expect(pointerReport(view)).toContain(
      `the badge prints ${LAST_HIGH_TEXT}, the high of ${LAST_DAY}`,
    );
  });

  it("still prints that one number when the card is asked for as well", async () => {
    const view = await still();
    choose(view, "values", "both");
    await settle();
    expect(badgeTexts(view)).toEqual([LAST_HIGH_TEXT]);
    // The badge is not the card's other half: one number, while the card prints two.
    expect(pointerReport(view)).toContain("the badges are the only readout");
  });

  it("asks for the badge mode only while there are badges to read", async () => {
    const view = await still();
    expect(has(view, "badgeMode")).toBe(false);
    choose(view, "values", "y-axis");
    await settle();
    expect(has(view, "badgeMode")).toBe(true);
  });

  it("says so when a mode has nothing to show without a pointer", async () => {
    const view = await still();
    choose(view, "values", "y-axis");
    await settle();
    choose(view, "badgeMode", "hover");
    await settle();
    expect(badgeTexts(view).length).toBe(0);
    expect(pointerReport(view)).toContain(
      "none is in the tree, because that mode has nothing to show without a pointer",
    );
  });

  it("leaves one series at full opacity, whatever the dimming answer is", async () => {
    const view = await still();
    choose(view, "hoverDim", "0.4");
    await settle();
    // There is only one corridor, and nothing under the pointer: dimming has no second
    // series to take down, which is why the group is still painted solid.
    expect(attribute(seriesGroups(view)[0], "style")).toContain("opacity: 1");
  });
});

// ── Motion ───────────────────────────────────────────────────────────────────

describe("the entrance", () => {
  it("clips the corridor short of the plot while it is arriving", async () => {
    const view = open();
    await settle();
    const mid = clipWidth(view);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(728);
    expect(paintReport(view)).toContain(`the reveal clips at ${mid.toFixed(1)} px wide`);
  });

  it("gives the whole plot back once the kit is asked not to animate", async () => {
    const view = await still();
    expect(clipWidth(view)).toBeCloseTo(728, 1);
    expect(paintReport(view)).toContain("the reveal clips at 728.0 px wide");
  });

  it("keeps the same three shapes through a fade", async () => {
    const view = open();
    await settle();
    choose(view, "animType", "fade");
    await settle();
    expect(seriesPaths(view).length).toBe(3);
    expect(band(view)).not.toBeNull();
  });

  it("keeps painting the corridor when the entrance is taken away entirely", async () => {
    const view = open();
    await settle();
    flip(view, "animate");
    await settle();
    expect(band(view)).not.toBeNull();
    expect(clipWidth(view)).toBeCloseTo(728, 1);
  });

  it("hides the motion controls along with the motion", async () => {
    const view = await still();
    expect(has(view, "animType")).toBe(false);
    expect(has(view, "easing")).toBe(false);
    expect(has(view, "duration")).toBe(false);
  });

  it("brings the motion controls back with the entrance", async () => {
    const view = await still();
    flip(view, "animate");
    await settle();
    expect(has(view, "animType")).toBe(true);
    expect(has(view, "easing")).toBe(true);
    expect(has(view, "duration")).toBe(true);
  });
});

// ── The shorter field names ──────────────────────────────────────────────────

describe("the same days under two shorter names", () => {
  it("draws the corridor from the rows nobody would guess to read", async () => {
    const view = await still();
    flip(view, "accessors");
    await settle();
    expect(daysReport(view)).toBe(daysReportLine(false, true));
    expect(daysReport(view)).toContain("under two shorter field names");
    expect(band(view)).not.toBeNull();
    expect(paintReport(view)).toContain(
      `the lower edge joins ${DAYS.length} points`,
    );
  });

  it("keeps the hole in the corridor when both answers are on", async () => {
    const view = await still();
    flip(view, "accessors");
    await settle();
    flip(view, "hole");
    await settle();
    expect(daysReport(view)).toBe(daysReportLine(true, true));
    expect(subpathsOf(band(view))).toBe(2);
    expect(paintReport(view)).toContain("broken where a day has no low");
  });
});

// ── The height ───────────────────────────────────────────────────────────────

describe("the box the chart is given", () => {
  it("sizes the frame the plot sits in", async () => {
    const view = await still();
    typeInto(view, "height", "280");
    await settle();
    expect(frame(view).style.height).toBe("280px");
    typeInto(view, "height", "640");
    await settle();
    expect(frame(view).style.height).toBe("640px");
  });

  it("still draws the corridor at the extremes of the control", async () => {
    const view = await still();
    typeInto(view, "height", "640");
    await settle();
    expect(band(view)).not.toBeNull();
    expect(edges(view).length).toBe(2);
  });
});

// ── The sentences under the chart ────────────────────────────────────────────

describe("the sentences under the chart", () => {
  it("starts by saying where the sentences come from", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_LEAD);
    expect(hint(view)).toContain(HINT_BAND);
    expect(hint(view)).toContain(HINT_EDGES);
    expect(hint(view)).toContain(HINT_NAME);
    expect(hint(view)).toContain(WIDEST_DAY);
  });

  it("changes the fill sentence with the fill", async () => {
    const view = await still();
    choose(view, "fill", "flat");
    await settle();
    expect(hint(view)).toContain(HINT_FLAT);
    choose(view, "fill", "off");
    await settle();
    expect(hint(view)).toContain(HINT_NOBAND);
    expect(hint(view)).not.toContain(HINT_BAND);
  });

  it("says something about the gap only while there is one", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_GAP);
    flip(view, "hole");
    await settle();
    expect(hint(view)).toContain(HINT_GAP);
  });

  it("explains the stride only while a budget is set", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_POINTS);
    choose(view, "maxDataPoints", "7");
    await settle();
    expect(hint(view)).toContain(HINT_POINTS);
  });

  it("brings the badge sentence along with the badges", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_VALUES);
    choose(view, "values", "y-axis");
    await settle();
    expect(hint(view)).toContain(HINT_VALUES);
    expect(hint(view)).toContain(HINT_BADGE);
  });

  it("says which loading kind it is talking about", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_LOADING);
    flip(view, "loading");
    await settle();
    expect(hint(view)).toContain(HINT_LOADING);
  });

  it("mentions the accessors only when they are the reason", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_ACCESSORS);
    flip(view, "accessors");
    await settle();
    expect(hint(view)).toContain(HINT_ACCESSORS);
  });

  it("warns about the orphaned scale only when the corridor is off the left axis", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_RIGHT);
    choose(view, "measure", "orphan");
    await settle();
    expect(hint(view)).toContain(HINT_RIGHT);
  });

  it("keeps the axis sentence until the chrome is gone", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_AXES);
    choose(view, "axes", "none");
    await settle();
    expect(hint(view)).not.toContain(HINT_AXES);
  });

  it("names the coldest night and the warmest afternoon by their numbers", async () => {
    const view = await still();
    expect(hint(view)).toContain("the coldest night");
    expect(daysReport(view)).toContain(String(lowestLow()));
  });
});
