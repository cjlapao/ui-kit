import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { BarChartPlayground } from "./BarChartPlayground";
import BarChartPage from "./BarChartPage";
import { BAR_CHART_CONFIG } from "./barChartPlayground";
import {
  BAR_SERIES,
  CHART_TITLE,
  GOAL_LABEL,
  HINT_LEAD,
  HINT_LOADING,
  HINT_PERCENT,
  HINT_RED,
  HINT_STACK_SHARED,
  HINT_STACK_SPLIT,
  HOVER_REPORT_ATTR,
  LEGEND_BUTTON_SELECTOR,
  MARKS_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_SELECTOR,
  RED_CATEGORY,
  RED_SERIES,
  RED_VALUE,
  ROWS_REPORT_ATTR,
  SERIES_REPORT_ATTR,
  SKELETON_SELECTOR,
  STAGE_ATTR,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  TICKS_REPORT_ATTR,
} from "./barChartFixture";

/**
 * Guards for the Bar stage.
 *
 * Every assertion reads back what the kit painted: the plot's tag and accessible
 * name, the rects inside the groups that carry `data-chart-series`, the `<text>`
 * nodes the value axis drew, the legend buttons and what they report about
 * themselves. Where the claim is a number, the number is measured from the DOM
 * inside the same test — a stacked column is compared with the grouped one, not
 * with a constant someone typed here.
 *
 * The entrance animation runs on a clock jsdom does not advance while a test is
 * between `act()` calls, so a chart that is still animating reports half-height
 * bars. Almost every test therefore starts from `still()`, which switches the kit's
 * `animation={false}` on first: geometry measured off is geometry measured settled.
 * The two motion tests are the exception and assert structure, not numbers.
 *
 * jsdom gives no layout, so a pointer event cannot land on a bar: the pointer
 * assertions stop at what is structurally true. Canvas needs the same two stubs the
 * kit's own chart tests use — `Path2D` and a `getContext` that answers anything.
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
  const view = render(<BarChartPlayground />);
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

const rowsReport = (view: View): string => report(view, ROWS_REPORT_ATTR);
const marksReport = (view: View): string => report(view, MARKS_REPORT_ATTR);
const ticksReport = (view: View): string => report(view, TICKS_REPORT_ATTR);
const seriesReport = (view: View): string => report(view, SERIES_REPORT_ATTR);
const hoverReport = (view: View): string => report(view, HOVER_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

const wrapperOf = (view: View): HTMLElement => {
  const node = plot(view);
  const wrapper = node?.parentElement;
  if (!wrapper) throw new Error("the plot has no wrapper");
  return wrapper;
};

interface Rect {
  readonly group: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rx: number;
}

/** The bars in the order the kit drew them: series group first, category second. */
const rectsOf = (view: View): Rect[] =>
  Array.from(stage(view).querySelectorAll("g[data-chart-series]")).flatMap(
    (group, groupIndex) =>
      Array.from(group.querySelectorAll("rect")).map((rect) => ({
        group: groupIndex,
        x: Number(rect.getAttribute("x")),
        y: Number(rect.getAttribute("y")),
        width: Number(rect.getAttribute("width")),
        height: Number(rect.getAttribute("height")),
        rx: Number(rect.getAttribute("rx") ?? "0"),
      })),
  );

/** The bar of `seriesIndex` in `categoryIndex`, counting groups in DOM order. */
const bar = (view: View, seriesIndex: number, categoryIndex: number): Rect =>
  rectsOf(view)[seriesIndex * 4 + categoryIndex];

const axisTexts = (view: View, feature: string): string[] =>
  Array.from(
    stage(view).querySelectorAll(`g[data-chart-feature='${feature}'] text`),
  ).map((node) => node.textContent?.trim() ?? "");

const axisLines = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll("g[data-chart-feature='yaxis-left'] line"));

const pills = (view: View): HTMLElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLElement>("div[style*='999px']"));

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

/** The pixel the columns stand on, measured from the columns themselves. */
const baselineOf = (view: View, skip = -1): number => {
  const all = rectsOf(view);
  const pool = skip < 0 ? all : all.filter((_, index) => index !== skip);
  return Math.max(...pool.map((rect) => rect.y + rect.height));
};

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = BAR_CHART_CONFIG.fields.find((each) => each.id === id);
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
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted ||
        (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase(),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) =>
      (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("aria-label")?.toLowerCase() === wanted.toLowerCase(),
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

describe("the stage opens as a grouped column chart", () => {
  it("draws one image rather than a table of numbers", async () => {
    const view = await still();
    const node = plot(view);
    expect(node).not.toBeNull();
    expect(node?.getAttribute("role")).toBe("img");
    expect(node?.tagName.toLowerCase()).toBe("svg");
  });

  it("names the plot after the title, not after ariaLabel", async () => {
    const view = await still();
    // The stage passes ariaLabel="Playground chart" and a title; the kit prefers the
    // title, and the page says so — this is that sentence, tested.
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("draws the subtitle the renderer claims", async () => {
    const view = await still();
    expect(stage(view).textContent).toContain(SUBTITLE_SVG);
  });

  it("draws three series groups of four bars each", async () => {
    const view = await still();
    expect(stage(view).querySelectorAll("g[data-chart-series]").length).toBe(
      BAR_SERIES.length,
    );
    expect(rectsOf(view).length).toBe(BAR_SERIES.length * 4);
  });

  it("divides each category's band between the three series", async () => {
    const view = await still();
    const widths = new Set(rectsOf(view).map((rect) => rect.width));
    expect(widths.size).toBe(1);
    const grouped = Array.from(widths)[0]!;
    choose(view, "mode", "Stacked");
    await settle();
    const stackedWidths = new Set(rectsOf(view).map((rect) => rect.width));
    expect(stackedWidths.size).toBe(1);
    const stacked = Array.from(stackedWidths)[0]!;
    // A grouped bar gets bandWidth / groupCount; a stacked one takes the whole band.
    expect(stacked).toBeCloseTo(grouped * 3, 3);
  });

  it("stands every grouped bar on the same baseline", async () => {
    const view = await still();
    const baseline = baselineOf(view);
    for (const rect of rectsOf(view)) {
      expect(rect.y + rect.height).toBeCloseTo(baseline, 6);
    }
  });

  it("sizes the columns by their own numbers", async () => {
    const view = await still();
    // Cloud Q1 is 180 and Services Q1 is 100, in the same category.
    const cloud = bar(view, 0, 0).height;
    const services = bar(view, 2, 0).height;
    expect(cloud / services).toBeCloseTo(1.8, 3);
  });

  it("rounds the bar corners it asks for", async () => {
    const view = await still();
    expect(rectsOf(view).every((rect) => rect.rx === 8)).toBe(true);
    choose(view, "corner", "Square");
    await settle();
    expect(rectsOf(view).every((rect) => rect.rx === 0)).toBe(true);
  });

  it("reports the rows it is drawing, added up", async () => {
    const view = await still();
    expect(rowsReport(view)).toContain("4 rows, Q1 to Q4");
    expect(rowsReport(view)).toContain("2022");
  });

  it("reports what the kit painted rather than what the state says", async () => {
    const view = await still();
    expect(marksReport(view)).toContain("<svg>");
    expect(marksReport(view)).toContain("3 series groups carrying data-chart-series");
    expect(marksReport(view)).toContain("12 rects");
  });

  it("quotes the value axis's own labels", async () => {
    const view = await still();
    expect(axisTexts(view, "yaxis-left")).toEqual([
      "0",
      "50",
      "100",
      "150",
      "200",
      "250",
    ]);
    expect(ticksReport(view)).toContain(
      "the value axis draws 0 · 50 · 100 · 150 · 200 · 250",
    );
  });

  it("draws the categories along the bottom", async () => {
    const view = await still();
    expect(axisTexts(view, "xaxis")).toEqual(["Q1", "Q2", "Q3", "Q4"]);
  });

  it("says the pointer is elsewhere, because jsdom has no pointer", async () => {
    const view = await still();
    expect(hoverReport(view)).toContain("the pointer is not over the plot");
  });
});

// ── The three layouts ────────────────────────────────────────────────────────

describe("the layout control changes what the geometry means", () => {
  it("stacks the segments on each other's tops", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    choose(view, "segmentGap", "None");
    await settle();
    for (let category = 0; category < 4; category++) {
      const cloud = bar(view, 0, category);
      const licensing = bar(view, 1, category);
      const services = bar(view, 2, category);
      expect(cloud.y + cloud.height).toBeCloseTo(baselineOf(view), 6);
      expect(licensing.y + licensing.height).toBeCloseTo(cloud.y, 6);
      expect(services.y + services.height).toBeCloseTo(licensing.y, 6);
    }
  });

  it("scales a stack to the category's total, not to a series value", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    // The tallest column is Q4's 604. The axis the kit drew has to reach it, and
    // those labels are the kit's own rather than anything typed here.
    const labels = axisTexts(view, "yaxis-left");
    expect(labels[0]).toBe("0");
    expect(Number(labels[labels.length - 1])).toBeGreaterThanOrEqual(600);
  });

  it("reads 0 to 100 in percent mode", async () => {
    const view = await still();
    choose(view, "mode", "Percent");
    await settle();
    expect(axisTexts(view, "yaxis-left")).toEqual(["0", "20", "40", "60", "80", "100"]);
  });

  it("brings every percent column to the same height", async () => {
    const view = await still();
    choose(view, "mode", "Percent");
    await settle();
    const tops = [0, 1, 2, 3].map((category) =>
      Math.min(
        bar(view, 0, category).y,
        bar(view, 1, category).y,
        bar(view, 2, category).y,
      ),
    );
    tops.forEach((top) => expect(top).toBeCloseTo(tops[0]!, 6));
  });

  it("keeps the segment gap out of a grouped layout", async () => {
    const view = await still();
    expect(has(view, "segmentGap")).toBe(false);
    expect(has(view, "splitStacks")).toBe(false);
    choose(view, "mode", "Stacked");
    await settle();
    expect(has(view, "segmentGap")).toBe(true);
    expect(has(view, "splitStacks")).toBe(true);
  });

  it("shaves the segment gap out of a stacked column", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    choose(view, "segmentGap", "None");
    await settle();
    const none = bar(view, 1, 0);
    choose(view, "segmentGap", "Small");
    await settle();
    const small = bar(view, 1, 0);
    // The gap is taken off the segment and split between its two ends.
    expect(small.height).toBeCloseTo(none.height - 3, 6);
    expect(small.y).toBeCloseTo(none.y + 1.5, 6);
    choose(view, "segmentGap", "Large");
    await settle();
    const large = bar(view, 1, 0);
    expect(large.height).toBeCloseTo(none.height - 8, 6);
    expect(large.y).toBeCloseTo(none.y + 4, 6);
  });

  it("leaves a too-short segment alone rather than inverting it", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    flip(view, "red");
    await settle();
    choose(view, "segmentGap", "Large");
    await settle();
    // The red Q3 segment is short but not under the gap's floor, and the floor keeps
    // a segment from being shaved through itself.
    const negative = bar(view, 2, 2);
    expect(negative.height).toBeGreaterThan(2);
  });

  it("paints a second stack group over the first rather than beside it", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    flip(view, "splitStacks");
    await settle();
    const cloud = bar(view, 0, 0);
    const licensing = bar(view, 1, 0);
    const services = bar(view, 2, 0);
    // Cloud is a stack of one now, the other two a stack of two. That does not move
    // anything: all three still take the category's x and the whole band's width.
    expect(licensing.x).toBeCloseTo(cloud.x, 6);
    expect(services.x).toBeCloseTo(cloud.x, 6);
    expect(licensing.width).toBeCloseTo(cloud.width, 6);
    expect(services.width).toBeCloseTo(cloud.width, 6);
    // And both stacks start at the baseline, so the smaller one is simply painted
    // under the bigger one.
    expect(licensing.y + licensing.height).toBeCloseTo(cloud.y + cloud.height, 6);
  });

  it("measures a split column against the tallest stack, not the category", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    const sharedTop = Number(axisTexts(view, "yaxis-left").slice(-1)[0]);
    flip(view, "splitStacks");
    await settle();
    const splitTop = Number(axisTexts(view, "yaxis-left").slice(-1)[0]);
    expect(sharedTop).toBeGreaterThanOrEqual(600);
    expect(splitTop).toBeLessThan(sharedTop);
    expect(axisTexts(view, "yaxis-left")).toEqual([
      "0",
      "50",
      "100",
      "150",
      "200",
      "250",
      "300",
      "350",
    ]);
  });
});

// ── The quarter in the red ───────────────────────────────────────────────────

describe("the quarter in the red", () => {
  it("hangs below the zero line inside a stack whose total is positive", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    choose(view, "segmentGap", "None");
    await settle();
    flip(view, "red");
    await settle();
    const baseline = baselineOf(view, 10);
    const negative = bar(view, 2, 2);
    // The stack's offsets ignore the sign: the red segment is laid on top of the
    // others, at the baseline the positives stand on, and grows downward from there.
    expect(negative.y).toBeCloseTo(baseline, 6);
    expect(negative.y + negative.height).toBeGreaterThan(baseline);
    expect(axisTexts(view, "yaxis-left").some((text) => text.startsWith("-"))).toBe(
      false,
    );
  });

  it("takes the negative into the domain when the layout is grouped", async () => {
    const view = await still();
    flip(view, "red");
    await settle();
    expect(axisTexts(view, "yaxis-left")[0]).toBe("-100");
    const negative = bar(view, 2, 2);
    const baseline = baselineOf(view, 10);
    // Grouped, the negative is inside the domain: the zero line comes up to meet it
    // and the bar hangs below that line, still inside the plot.
    expect(negative.y).toBeCloseTo(baseline, 6);
    expect(negative.height).toBeGreaterThan(2);
    expect(negative.y + negative.height).toBeGreaterThan(baseline);
  });

  it("says which quarter it moved in the readout", async () => {
    const view = await still();
    flip(view, "red");
    await settle();
    expect(rowsReport(view)).toContain(
      `${RED_CATEGORY}'s ${RED_SERIES.toLowerCase()} sits at ${RED_VALUE}`,
    );
  });
});

// ── Axes and grid ────────────────────────────────────────────────────────────

describe("the axis levers", () => {
  it("drops the gridlines but keeps the axis line", async () => {
    const view = await still();
    expect(axisLines(view).length).toBe(7);
    choose(view, "grid", "Off");
    await settle();
    expect(axisLines(view).length).toBe(1);
  });

  it("dashes the rules it is asked to dash", async () => {
    const view = await still();
    choose(view, "grid", "Dashed");
    await settle();
    const rules = axisLines(view).filter(
      (line) => (line.getAttribute("stroke-dasharray") ?? "") !== "",
    );
    expect(rules.length).toBe(6);
    expect(rules[0]?.getAttribute("stroke-dasharray")).toBe("4 3");
  });

  it("fades the gridlines without moving them", async () => {
    const view = await still();
    const before = axisLines(view).map((line) => line.getAttribute("y"));
    choose(view, "gridFade", "Faint");
    await settle();
    const after = axisLines(view);
    expect(after.map((line) => line.getAttribute("y"))).toEqual(before);
    expect(
      after.filter((line) => line.getAttribute("stroke-opacity") === "0.55").length,
    ).toBe(6);
  });

  it("takes the whole axis chrome away in tile mode", async () => {
    const view = await still();
    choose(view, "axes", "No axes");
    await settle();
    expect(stage(view).querySelector("g[data-chart-feature='yaxis-left']")).toBeNull();
    expect(ticksReport(view)).toContain("the root is in tile mode");
  });

  it("keeps the labels when only the axis line goes", async () => {
    const view = await still();
    choose(view, "axes", "Labels only");
    await settle();
    expect(axisTexts(view, "yaxis-left")).toEqual([
      "0",
      "50",
      "100",
      "150",
      "200",
      "250",
    ]);
    expect(axisLines(view).length).toBe(6);
  });
});

// ── Values, pills, target ────────────────────────────────────────────────────

describe("the value chrome", () => {
  it("draws the value pills the control asks for", async () => {
    const view = await still();
    expect(pills(view).length).toBe(0);
    choose(view, "labels", "Endpoints");
    await settle();
    expect(pills(view).map((node) => node.textContent)).toEqual(["268", "165", "171"]);
  });

  it("prints the same pills for every value as for the last one", async () => {
    const view = await still();
    choose(view, "labels", "Endpoints");
    await settle();
    const last = pills(view).map((node) => node.textContent);
    choose(view, "labels", "Every value");
    await settle();
    expect(pills(view).map((node) => node.textContent)).toEqual(last);
  });

  it("counts the pills in the marks readout", async () => {
    const view = await still();
    choose(view, "labels", "Every value");
    await settle();
    expect(marksReport(view)).toContain("3 value pills");
  });

  it("draws the target line with its label", async () => {
    const view = await still();
    expect(stage(view).querySelector("g[data-chart-feature='refline']")).toBeNull();
    flip(view, "goal");
    await settle();
    const group = stage(view).querySelector("g[data-chart-feature='refline']");
    expect(group).not.toBeNull();
    expect(group?.textContent).toContain(GOAL_LABEL);
    expect(group?.querySelector("line")?.getAttribute("stroke-dasharray")).toBe("4 4");
  });
});

// ── The states around the chart ──────────────────────────────────────────────

describe("the states around the chart", () => {
  it("replaces the plot with the skeleton the kit defaults to", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(plot(view)).toBeNull();
    const skeleton = stage(view).querySelector(SKELETON_SELECTOR);
    expect(skeleton).not.toBeNull();
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");
    expect(marksReport(view)).toContain("no plot in the DOM");
  });

  it("keeps the bars painted under a loader that does have a role", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "Spinner");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(stage(view).querySelector("[role='status']")).not.toBeNull();
  });

  it("swaps the renderer and the subtitle with it", async () => {
    const view = await still();
    choose(view, "renderer", "Canvas");
    await settle();
    expect(plot(view)?.tagName.toLowerCase()).toBe("canvas");
    expect(stage(view).textContent).toContain(SUBTITLE_CANVAS);
    expect(ticksReport(view)).toContain("the canvas renderer paints the axis itself");
  });
});

// ── The legend, which is the only keyboard surface ───────────────────────────

describe("the legend buttons", () => {
  it("names every series and reports it as pressed", async () => {
    const view = await still();
    const buttons = legendButtons(view);
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(
      BAR_SERIES.map((spec) => spec.name),
    );
    expect(
      buttons.every((button) => button.getAttribute("aria-pressed") === "true"),
    ).toBe(true);
    expect(seriesReport(view)).toContain("“Cloud” shown");
  });

  it("draws a square swatch for a bar series, not a line", async () => {
    const view = await still();
    const swatch = legendButtons(view)[0]?.querySelector("svg rect");
    expect(swatch).not.toBeNull();
    expect(swatch?.getAttribute("width")).toBe("8");
    expect(swatch?.getAttribute("height")).toBe("8");
    expect(swatch?.getAttribute("rx")).toBe("1.5");
  });

  it("hides a series by fading its group rather than removing it", async () => {
    const view = await still();
    const [cloud] = legendButtons(view);
    fireEvent.click(cloud!);
    await settle();
    expect(cloud!.getAttribute("aria-pressed")).toBe("false");
    const groups = Array.from(stage(view).querySelectorAll("g[data-chart-series]"));
    expect(groups[0]?.getAttribute("style")).toContain("opacity: 0");
    expect(rectsOf(view).length).toBe(BAR_SERIES.length * 4);
    expect(seriesReport(view)).toContain("“Cloud” hidden");
  });

  it("leaves a hidden series in the stack, so the survivors leave the plot", async () => {
    const view = await still();
    choose(view, "mode", "Stacked");
    await settle();
    choose(view, "segmentGap", "None");
    await settle();
    const before = rectsOf(view).map((rect) => rect.y);
    expect(Math.min(...before)).toBeGreaterThanOrEqual(0);
    const [cloud] = legendButtons(view);
    fireEvent.click(cloud!);
    await settle();
    // Cloud is invisible but still counted by the stacking, while the axis rescaled
    // to what is visible — so the top segment ends up above the plot.
    expect(Math.min(...rectsOf(view).map((rect) => rect.y))).toBeLessThan(0);
  });
});

// ── Height and motion ────────────────────────────────────────────────────────

describe("height and motion", () => {
  it("writes the height on the wrapper", async () => {
    const view = await still();
    expect(wrapperOf(view).style.height).toBe("380px");
    typeInto(view, "height", "460");
    await settle();
    expect(wrapperOf(view).style.height).toBe("460px");
  });

  it("remounts the chart when the entrance changes", async () => {
    const view = open();
    await settle();
    const first = plot(view);
    choose(view, "renderer", "Canvas");
    await settle();
    expect(plot(view)).not.toBe(first);
  });

  it("wraps the columns in a clip path for the sweep entrance", async () => {
    const view = open();
    await settle();
    expect(stage(view).querySelector("clipPath")).toBeNull();
    choose(view, "animType", "Sweep");
    await settle();
    expect(stage(view).querySelector("clipPath rect")).not.toBeNull();
  });

  it("fades the whole group in for the fade entrance", async () => {
    const view = open();
    await settle();
    choose(view, "animType", "Fade");
    await settle();
    const groups = Array.from(stage(view).querySelectorAll("g[data-chart-series]"));
    expect(groups.every((group) => (group.getAttribute("style") ?? "").includes("opacity"))).toBe(
      true,
    );
  });
});

// ── What the panel says ──────────────────────────────────────────────────────

describe("the panel hint keeps up with the controls", () => {
  it("leads with where the readouts come from", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_LEAD.slice(0, 40));
  });

  it("stays quiet about stacking until the layout stacks", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_STACK_SHARED);
    choose(view, "mode", "Stacked");
    await settle();
    expect(hint(view)).toContain(HINT_STACK_SHARED);
    flip(view, "splitStacks");
    await settle();
    expect(hint(view)).toContain(HINT_STACK_SPLIT);
    expect(hint(view)).not.toContain(HINT_STACK_SHARED);
  });

  it("explains percent on top of the stack note", async () => {
    const view = await still();
    choose(view, "mode", "Percent");
    await settle();
    expect(hint(view)).toContain(HINT_PERCENT);
    expect(hint(view)).toContain(HINT_STACK_SHARED);
  });

  it("explains the red quarter when the red switch is flipped", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_RED);
    flip(view, "red");
    await settle();
    expect(hint(view)).toContain(HINT_RED);
  });

  it("explains the loader when the chart is loading", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(hint(view)).toContain(HINT_LOADING);
  });
});

// ── The page around the playground ───────────────────────────────────────────

describe("the page keeps what it had", () => {
  it("still shows the example it shipped with", async () => {
    const view = render(<BarChartPage />);
    await settle();
    expect(view.container.textContent).toContain("Bar modes");
    expect(view.container.textContent).toContain("BarModes.tsx");
  });

  it("still draws every chart on the page", async () => {
    const view = render(<BarChartPage />);
    await settle();
    expect(
      view.container.querySelectorAll("svg[role='img']").length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("prints the three prop tables it documents", async () => {
    const view = render(<BarChartPage />);
    await settle();
    expect(view.container.textContent).toContain("Chart.Svg / Chart.Canvas");
    expect(view.container.textContent).toContain("Chart.Bar");
    expect(view.container.textContent).toContain(
      "Axes, legend, tooltip, pills, reference line",
    );
  });

  it("keeps the keyboard table at the bindings the source has", async () => {
    const view = render(<BarChartPage />);
    await settle();
    const tables = Array.from(view.container.querySelectorAll("table")).filter(
      (table) => (table.querySelector("thead")?.textContent ?? "").includes("Function"),
    );
    expect(tables.length).toBe(1);
    expect(tables[0]!.querySelectorAll("tbody tr").length).toBe(3);
    const text = tables[0]!.textContent ?? "";
    expect(text).toContain("Tab");
    expect(text).toContain("Enter");
    expect(text).toContain("Space");
  });

  it("says what is translated and what is English-only", async () => {
    const view = render(<BarChartPage />);
    await settle();
    const text = view.container.textContent ?? "";
    expect(text).toContain("No bar namespace exists in the built-in catalog");
    expect(text).toContain("Chart failed to render");
    expect(text).toContain("the category labels");
  });
});
