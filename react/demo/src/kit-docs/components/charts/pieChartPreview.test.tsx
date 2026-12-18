import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { PieChartPlayground } from "./PieChartPlayground";
import PieChartPage from "./PieChartPage";
import { PIE_CHART_CONFIG } from "./pieChartPlayground";
import {
  CENTER_HOVER_TEXT,
  CENTER_REPORT_ATTR,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CENTER_TOTAL_TEXT,
  CHART_TITLE,
  DONUT_INNER,
  HINT_DONUT,
  HINT_LEAD,
  HINT_LOADING,
  HINT_NIGHT,
  HINT_PERCENT,
  HINT_PIE,
  HINT_VALUES,
  HOVERED_TIER,
  HOVER_REPORT_ATTR,
  LABELS_REPORT_ATTR,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PEAK_WORD,
  PIE_ENGLISH_ONLY,
  PIE_GROUP_SELECTOR,
  PIE_NAME,
  PIE_NEVER_IN_CATALOG,
  PIE_TIERS,
  SERIES_REPORT_ATTR,
  SKELETON_SELECTOR,
  SLICE_REPORT_ATTR,
  SLICE_PATH_SELECTOR,
  STAGE_ATTR,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  pieShare,
  pieTotal,
} from "./pieChartFixture";

/**
 * Guards for the Pie & Donut stage.
 *
 * Nothing here recites the kit: each assertion reads back an element the kit painted
 * — the plot's tag and accessible name, the five arcs inside the group carrying
 * `data-chart-series`, the `<text>` nodes for the pills and the outside labels, the
 * centre overlay's own lines, what each legend button reports about itself. Where a
 * number appears it was measured in the same test or derived from an element it
 * belongs to: the ring's centre and radius come from the rect the kit put its hit test
 * on, and the hover coordinates are the ones the kit itself wrote on a percent pill.
 *
 * The entrance runs on a clock jsdom does not advance between `act()` calls, so a
 * chart left animating reports wedges that never got drawn. Nearly every test starts
 * from `still()`, which switches the kit's `animation={false}` on first; the motion
 * tests are the exception and assert structure only.
 *
 * jsdom lays nothing out, so a pointer cannot be aimed at a picture — except that the
 * pie's hit test reads `getBoundingClientRect` (all zeroes here) and subtracts it, so
 * the user-unit coordinates the kit wrote on its own labels land exactly where they
 * mean to. Canvas needs the two stubs the kit's own chart tests use.
 */

afterEach(cleanup);

// The pie's own key warning is a kit quirk worth knowing about and not worth a wall
// of stderr: a pie's legend lists its slices, and all five entries are registered
// under the one series id, so they share a React key.
const realConsoleError = console.error;
beforeAll(() => {
  console.error = (...args: unknown[]) => {
    const first = String(args[0]);
    if (/series-0|render method of .?svg/.test(first)) return;
    realConsoleError(...args);
  };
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
afterAll(() => {
  console.error = realConsoleError;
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
  const view = render(<PieChartPlayground />);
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

const plot = (view: View): Element | null =>
  stage(view).querySelector("svg[role='img'], canvas[role='img']");

const report = (view: View, attribute: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no report under ${attribute}`);
  return (node.textContent ?? "").trim();
};

const seriesReport = (view: View): string => report(view, SERIES_REPORT_ATTR);
const slicesReport = (view: View): string => report(view, SLICE_REPORT_ATTR);
const labelsReport = (view: View): string => report(view, LABELS_REPORT_ATTR);
const centreReport = (view: View): string => report(view, CENTER_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const hoverReport = (view: View): string => report(view, HOVER_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

/** The box the plot sits in — the root's own height, in pixels. */
const wrapperOf = (view: View): HTMLElement => {
  const node = plot(view);
  const wrapper = node?.parentElement;
  if (!wrapper) throw new Error("the plot has no wrapper");
  return wrapper;
};

/** The transparent rect the pie's hit test lives on, once `<Chart.Hover>` is in. */
const hitRect = (view: View): SVGRectElement => {
  const rect = Array.from(stage(view).querySelectorAll("rect")).find(
    (node) => node.getAttribute("fill") === "transparent",
  );
  if (!rect) throw new Error("the plot has no hit-test rect");
  return rect as SVGRectElement;
};

/** The plot box, as the kit wrote it: the wedges are laid out inside this. */
const areaOf = (view: View) => {
  const rect = hitRect(view);
  return {
    x: Number(rect.getAttribute("x")),
    y: Number(rect.getAttribute("y")),
    width: Number(rect.getAttribute("width")),
    height: Number(rect.getAttribute("height")),
  };
};

/** The hub: the middle of the plot box, in the kit's own user units. */
const hubOfArea = (area: { x: number; y: number; width: number; height: number }) => ({
  x: area.x + area.width / 2,
  y: area.y + area.height / 2,
});

/** The ring's settled outer radius: half the short side of the box, less 8. */
const outerOfArea = (area: { width: number; height: number }): number =>
  Math.min(area.width, area.height) / 2 - 8;

/** Compare the arcs' radii element by element, without string-exact float noise. */
const expectRadii = (view: View, expected: number[]): void => {
  const arcs = radiiOf(view);
  expect(arcs.length).toBe(expected.length);
  expected.forEach((value, index) => expect(arcs[index]).toBeCloseTo(value, 2));
};

/** The series group's own style, which is where hiding a series shows up. */
const seriesStyle = (view: View): string =>
  stage(view).querySelector(PIE_GROUP_SELECTOR)?.getAttribute("style") ?? "";

/** The box the legend row sits in: the kit anchors it at top or at bottom. */
const legendAnchor = (view: View): string => {
  const row = stage(view).querySelector(LEGEND_BUTTON_SELECTOR)?.closest("div");
  return row?.parentElement?.getAttribute("style") ?? "";
};

const pathsOf = (view: View): SVGPathElement[] =>
  Array.from(stage(view).querySelectorAll<SVGPathElement>(SLICE_PATH_SELECTOR));

const dOf = (view: View): string[] =>
  pathsOf(view).map((node) => node.getAttribute("d") ?? "");

const hubTransform = (view: View): string =>
  stage(view).querySelector(`${PIE_GROUP_SELECTOR} > g`)?.getAttribute("transform") ?? "";

/** Every radius the wedges were arced at, in path order, de-duplicated. */
const radiiOf = (view: View): number[] => {
  const arcs: number[] = [];
  for (const d of dOf(view)) {
    for (const match of d.matchAll(/A(\d+(?:\.\d+)?),/g)) arcs.push(Number(match[1]));
  }
  return Array.from(new Set(arcs));
};

/** The angle each wedge starts at, in the kit's radians: 0 is twelve o'clock. */
const startAnglesOf = (view: View): number[] =>
  dOf(view).map((d) => {
    const m = /^M(-?[\d.]+),(-?[\d.]+)/.exec(d);
    if (!m) return Number.NaN;
    const x = Number(m[1]);
    const y = Number(m[2]);
    const angle = Math.atan2(x, -y);
    return angle < 0 ? angle + Math.PI * 2 : angle;
  });

/**
 * The points a wedge passes through, in the group's own space, where the hub is (0,0).
 * Only move/line targets and arc endpoints — an `A` group's first two numbers are its
 * radii, not a point, and counting those would say a wedge touched a place it did not.
 */
const pointsOf = (d: string): { x: number; y: number }[] => {
  const points: { x: number; y: number }[] = [];
  for (const match of d.matchAll(/(?:^|[ML])(-?[\d.]+),(-?[\d.]+)/g)) {
    points.push({ x: Number(match[1]), y: Number(match[2]) });
  }
  for (const match of d.matchAll(/A[^,]+,[^,]+,[^,]+,[^,]+,[^,]+,(-?[\d.]+),(-?[\d.]+)/g)) {
    points.push({ x: Number(match[1]), y: Number(match[2]) });
  }
  return points;
};

const pillTexts = (view: View): string[] =>
  Array.from(
    stage(view).querySelectorAll("g[data-chart-series] text[fill='#fff'][font-weight='600']"),
  ).map((node) => node.textContent?.trim() ?? "");

const pillNodes = (view: View): Element[] =>
  Array.from(
    stage(view).querySelectorAll("g[data-chart-series] text[fill='#fff'][font-weight='600']"),
  );

/** A pill's own coordinates: the kit's hit test accepts them as they are. */
const pillPoint = (view: View, index = 0): { x: number; y: number } => {
  const pill = pillNodes(view)[index];
  if (!pill) throw new Error("no percent pill to aim at");
  return {
    x: Number(pill.getAttribute("x")),
    y: Number(pill.getAttribute("y")),
  };
};

const outsideNames = (view: View): Element[] =>
  Array.from(
    stage(view).querySelectorAll(
      "g[data-chart-series] text[font-size='11']:not([fill='#fff'])",
    ),
  );

const spokes = (view: View): SVGLineElement[] =>
  Array.from(
    stage(view).querySelectorAll<SVGLineElement>("g[data-chart-series] line:not([opacity])"),
  );

const ticks = (view: View): SVGLineElement[] =>
  Array.from(
    stage(view).querySelectorAll<SVGLineElement>("g[data-chart-series] line[opacity='0.45']"),
  );

const textsInRing = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll("g[data-chart-series] text"));

const centreOf = (view: View): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>("div[style*='translate(-50%, -50%)']");

const centreLines = (view: View): string[] =>
  Array.from(centreOf(view)?.querySelectorAll("div") ?? []).map(
    (node) => node.textContent?.trim() ?? "",
  );

/** Where the kit says its own centre sits, read out of the overlay it drew. */
const centrePoint = (view: View): { x: number; y: number } => {
  const style = centreOf(view)?.getAttribute("style") ?? "";
  const left = /left: ([\d.]+)px/.exec(style)?.[1];
  const top = /top: ([\d.]+)px/.exec(style)?.[1];
  if (!left || !top) throw new Error("no centre readout to measure the hub from");
  return { x: Number(left), y: Number(top) };
};

const overlayPills = (view: View): HTMLElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLElement>("div[style*='999px']"));

const cardOf = (view: View): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>("[data-chart-feature='tooltip']");

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

/** Aim the pointer at a point of the ring, in the kit's own user units. */
const moveTo = async (view: View, x: number, y: number): Promise<void> => {
  await act(async () => {
    fireEvent.pointerMove(hitRect(view), { clientX: x, clientY: y });
  });
  await settle(1);
};

const leave = async (view: View): Promise<void> => {
  await act(async () => {
    fireEvent.pointerLeave(hitRect(view));
  });
  await settle(1);
};

const distance = (
  line: SVGLineElement,
  end: "x1" | "x2",
  hub: { x: number; y: number },
): number =>
  Math.hypot(
    Number(line.getAttribute(`${end}`)) - hub.x,
    Number(line.getAttribute(end === "x1" ? "y1" : "y2")) - hub.y,
  );

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = PIE_CHART_CONFIG.fields.find((each) => each.id === id);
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
  const box = labelBoxes(view, labelOf(id)).find((node) => node.querySelector(CONTROL_ROW));
  if (!box) throw new Error(`no control labelled "${labelOf(id)}"`);
  return box;
};

const has = (view: View, id: string): boolean => labelBoxes(view, labelOf(id)).length > 0;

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

describe("the stage opens as a donut of five tiers", () => {
  it("draws one image, not a table of numbers", async () => {
    const view = await still();
    const node = plot(view);
    expect(node).not.toBeNull();
    expect(node?.tagName.toLowerCase()).toBe("svg");
    expect(node?.getAttribute("role")).toBe("img");
    expect(stage(view).querySelector("table")).toBeNull();
  });

  it("names the plot after the title, not after ariaLabel", async () => {
    const view = await still();
    // The stage passes ariaLabel="Playground chart" and a title; the kit prefers the
    // title, which is what the page says in words.
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("writes the root's own box, not just the wrapper's height", async () => {
    const view = await still();
    const svg = plot(view);
    expect(svg?.getAttribute("width")).toBe("800");
    expect(svg?.getAttribute("height")).toBe("380");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 800 380");
    expect(wrapperOf(view).style.height).toBe("380px");
  });

  it("says which renderer is painting", async () => {
    const view = await still();
    expect(stage(view).textContent).toContain(SUBTITLE_SVG);
    expect(stage(view).textContent).not.toContain(SUBTITLE_CANVAS);
  });

  it("draws five wedges inside one series group", async () => {
    const view = await still();
    expect(stage(view).querySelectorAll(PIE_GROUP_SELECTOR).length).toBe(1);
    expect(pathsOf(view).length).toBe(PIE_TIERS.length);
  });

  it("hangs the wedges off the middle of the plot box", async () => {
    const view = await still();
    const hub = hubOfArea(areaOf(view));
    expect(hubTransform(view)).toBe(`translate(${hub.x} ${hub.y})`);
    expect(centrePoint(view)).toEqual(hub);
  });

  it("arcs every wedge between the ring's two radii", async () => {
    const view = await still();
    const outer = outerOfArea(areaOf(view));
    const arcs = radiiOf(view);
    expect(arcs).toHaveLength(2);
    expect(arcs[0]).toBeCloseTo(outer, 3);
    expect(arcs[1]).toBeCloseTo(outer * Number(DONUT_INNER), 3);
  });

  it("sweeps each wedge in proportion to its own value", async () => {
    const view = await still();
    const starts = startAnglesOf(view);
    const total = pieTotal();
    let cursor = 0;
    PIE_TIERS.forEach((tier, index) => {
      expect(starts[index]).toBeCloseTo(cursor, 3);
      cursor += (tier.value / total) * Math.PI * 2;
    });
  });

  it("paints each wedge in the colour its legend chip carries", async () => {
    const view = await still();
    const fills = pathsOf(view).map((node) => node.getAttribute("fill"));
    const swatches = legendButtons(view).map((button) =>
      button.querySelector("circle")?.getAttribute("fill") ?? null,
    );
    expect(fills).toEqual(swatches);
    expect(new Set(fills).size).toBe(PIE_TIERS.length);
  });

  it("counts every tier into the in-slice pills, decimals and all", async () => {
    const view = await still();
    expect(pillTexts(view)).toEqual(["34%", "27%", "20%", "14%", "5.4%"]);
  });

  it("writes the total out in full, not in a short form", async () => {
    const view = await still();
    expect(centreLines(view)).toEqual([CENTER_TITLE, CENTER_TOTAL_TEXT, CENTER_SUBTITLE]);
    expect(centreLines(view)[1]).toBe(String(pieTotal()));
  });

  it("centres the readout on the hub and takes it out of the pointer's way", async () => {
    const view = await still();
    const style = centreOf(view)?.getAttribute("style") ?? "";
    expect(style).toContain("pointer-events: none");
    expect(style).toContain("translate(-50%, -50%)");
  });

  it("reports what it drew in a sentence the reader can check", async () => {
    const view = await still();
    expect(slicesReport(view)).toContain(`<svg> named “${CHART_TITLE}”`);
    expect(slicesReport(view)).toContain("5 slice paths");
    expect(slicesReport(view)).toContain(hubTransform(view));
    expect(slicesReport(view)).toContain("a tooltip card absent");
  });

  it("reports the rows by adding them up rather than by reciting them", async () => {
    const view = await still();
    expect(seriesReport(view)).toContain(`add to ${pieTotal()}`);
    expect(seriesReport(view)).toContain(
      `the smallest at ${((PIE_TIERS[4]!.value / pieTotal()) * 100).toFixed(1)}%`,
    );
  });

  it("reports the pills it can see", async () => {
    const view = await still();
    expect(labelsReport(view)).toContain("34% · 27% · 20% · 14% · 5.4%");
    expect(labelsReport(view)).toContain("no outside labels");
  });

  it("keeps the pointer readout honest before anything is hovered", async () => {
    const view = await still();
    expect(hoverReport(view)).toContain("the pointer is not over the ring");
  });
});

// ── The hole ─────────────────────────────────────────────────────────────────

describe("the cutout is a ratio, not a drawing", () => {
  it("leaves no inner arc and no centre when the pie is solid", async () => {
    const view = await still();
    choose(view, "cutout", "Solid pie");
    await settle();
    const outer = outerOfArea(areaOf(view));
    expectRadii(view, [outer]);
    expect(centreOf(view)).toBeNull();
    expect(centreReport(view)).toContain("a full pie has no hole for one");
  });

  it("keeps the percent pills when the hole goes", async () => {
    const view = await still();
    choose(view, "cutout", "Solid pie");
    await settle();
    expect(pillTexts(view).length).toBe(PIE_TIERS.length);
  });

  it("widens the hole with the cutout ratio", async () => {
    const view = await still();
    const outer = outerOfArea(areaOf(view));
    choose(view, "cutout", "Wide ring");
    await settle();
    expectRadii(view, [outer, outer * 0.75]);
  });

  it("shrinks the whole ring with the outer ratio", async () => {
    const view = await still();
    const outer = outerOfArea(areaOf(view));
    choose(view, "ring", "Roomy");
    await settle();
    expectRadii(view, [outer * 0.8, outer * 0.8 * 0.6]);
    choose(view, "ring", "Small");
    await settle();
    expectRadii(view, [outer * 0.65, outer * 0.65 * 0.6]);
  });

  it("rounds the corners of every wedge", async () => {
    const view = await still();
    expect(dOf(view)[0]).not.toContain("A6,6");
    choose(view, "corner", "Rounded");
    await settle();
    expect(dOf(view).every((d) => d.includes("A6,6"))).toBe(true);
    choose(view, "corner", "Heavy");
    await settle();
    expect(dOf(view).every((d) => d.includes("A10,10"))).toBe(true);
  });

  it("pulls the wedges apart with a pad angle", async () => {
    const view = await still();
    const flush = dOf(view);
    choose(view, "gap", "Gapped");
    await settle();
    expect(dOf(view)).not.toEqual(flush);
    expect(pathsOf(view).length).toBe(flush.length);
  });
});

// ── The percent pills ────────────────────────────────────────────────────────

describe("the in-slice percent pills", () => {
  it("drop the tiers under the floor", async () => {
    const view = await still();
    choose(view, "minPercent", "≥10%");
    await settle();
    expect(pillTexts(view)).toEqual(["34%", "27%", "20%", "14%"]);
    expect(labelsReport(view)).toContain("the in-slice pills read 34% · 27% · 20% · 14%");
  });

  it("print every tier when the floor is off", async () => {
    const view = await still();
    choose(view, "minPercent", "Off");
    await settle();
    expect(pillTexts(view).length).toBe(PIE_TIERS.length);
  });

  it("round whole percents and keep one decimal below ten", async () => {
    const view = await still();
    const pills = pillTexts(view);
    expect(pills.filter((pill) => !pill.includes("."))).toEqual(["34%", "27%", "20%", "14%"]);
    expect(pills).toContain(`${Math.round(pieShare(PIE_TIERS[4]!) * 10) / 10}%`);
  });

  it("take the pills away with the switch and say so", async () => {
    const view = await still();
    flip(view, "percent");
    await settle();
    expect(pillTexts(view)).toEqual([]);
    expect(labelsReport(view)).toContain("no in-slice pills — the control is off");
  });

  it("hide the floor control with the pills", async () => {
    const view = await still();
    expect(has(view, "minPercent")).toBe(true);
    flip(view, "percent");
    await settle();
    expect(has(view, "minPercent")).toBe(false);
  });
});

// ── Rose mode ────────────────────────────────────────────────────────────────

describe("rose mode", () => {
  it("gives every wedge the same angle", async () => {
    const view = await still();
    flip(view, "night");
    await settle();
    const starts = startAnglesOf(view);
    const step = (Math.PI * 2) / PIE_TIERS.length;
    starts.forEach((angle, index) => {
      expect(angle).toBeCloseTo(index * step, 3);
    });
  });

  it("still arcs every wedge at the ring's one outer radius", async () => {
    // The honest half of rose mode: the geometry works out a radius per tier, but the
    // wedges here come from the reveal builder, which takes the outer radius once for
    // the whole ring — so the picture stays even and the value is told by the spokes.
    const view = await still();
    flip(view, "night");
    await settle();
    const outer = outerOfArea(areaOf(view));
    expectRadii(view, [outer, outer * Number(DONUT_INNER)]);
  });

  it("steps the spokes in toward the hub as the value falls", async () => {
    const view = await still();
    flip(view, "night");
    await settle();
    const area = areaOf(view);
    const hub = hubOfArea(area);
    const outer = outerOfArea(area);
    const inner = outer * Number(DONUT_INNER);
    const largest = Math.max(...PIE_TIERS.map((tier) => tier.value));
    const measured = spokes(view).map((line) => distance(line, "x1", hub));
    expect(measured).toHaveLength(PIE_TIERS.length);
    PIE_TIERS.forEach((tier, index) => {
      expect(measured[index]).toBeCloseTo(inner + (outer - inner) * (tier.value / largest), 1);
    });
    expect(Math.max(...measured)).toBeGreaterThan(Math.min(...measured) + 30);
  });

  it("turns the outside labels on by itself", async () => {
    const view = await still();
    expect(outsideNames(view).length).toBe(0);
    flip(view, "night");
    await settle();
    expect(outsideNames(view).length).toBe(PIE_TIERS.length);
    expect(labelsReport(view)).toContain(`${PIE_TIERS.length} outside labels`);
  });

  it("adds one hairline per slice, running past the ring", async () => {
    const view = await still();
    flip(view, "night");
    await settle();
    expect(ticks(view).length).toBe(0);
    flip(view, "nightTicks");
    await settle();
    expect(ticks(view).length).toBe(PIE_TIERS.length);
    const area = areaOf(view);
    const hub = hubOfArea(area);
    const outer = outerOfArea(area);
    ticks(view).forEach((line) => {
      expect(distance(line, "x2", hub)).toBeCloseTo(outer * 1.1, 1);
    });
    expect(slicesReport(view)).toContain(`${PIE_TIERS.length} radial ticks`);
  });

  it("prints the peak word the caller hands over", async () => {
    const view = await still();
    flip(view, "night");
    await settle();
    expect(textsInRing(view).some((node) => node.textContent === PEAK_WORD)).toBe(false);
    choose(view, "peak", "On the largest slice");
    await settle();
    const peak = textsInRing(view).find((node) => node.textContent === PEAK_WORD);
    expect(peak?.getAttribute("font-weight")).toBe("700");
    expect(peak?.getAttribute("fill")).toBe("#fff");
    expect(labelsReport(view)).toContain(`the peak word ${PEAK_WORD}`);
  });

  it("hides the peak word again when the control goes back to none", async () => {
    const view = await still();
    flip(view, "night");
    await settle();
    choose(view, "peak", "On the largest slice");
    await settle();
    choose(view, "peak", "No peak word");
    await settle();
    expect(textsInRing(view).some((node) => node.textContent === PEAK_WORD)).toBe(false);
  });

  it("keeps the tick and peak controls out until rose is on", async () => {
    const view = await still();
    expect(has(view, "nightTicks")).toBe(false);
    expect(has(view, "peak")).toBe(false);
    flip(view, "night");
    await settle();
    expect(has(view, "nightTicks")).toBe(true);
    expect(has(view, "peak")).toBe(true);
  });
});

// ── The outside labels ───────────────────────────────────────────────────────

describe("the outside labels", () => {
  it("name every tier and tie it to its wedge with a spoke", async () => {
    const view = await still();
    flip(view, "outside");
    await settle();
    expect(outsideNames(view).map((node) => node.textContent?.trim())).toEqual(
      PIE_TIERS.map((tier) => tier.name),
    );
    expect(spokes(view).length).toBe(PIE_TIERS.length);
    expect(ticks(view).length).toBe(0);
  });

  it("flip the anchor by whichever half of the circle the wedge sits in", async () => {
    const view = await still();
    flip(view, "outside");
    await settle();
    const hub = hubOfArea(areaOf(view));
    const anchors = outsideNames(view).map((node) => {
      const x = Number(node.getAttribute("x"));
      return `${node.getAttribute("text-anchor")}:${x >= hub.x ? "right" : "left"}`;
    });
    expect(anchors.every((entry) => (entry.startsWith("start") ? entry.endsWith("right") : entry.endsWith("left")))).toBe(true);
    expect(anchors.filter((entry) => entry.startsWith("start")).length).toBeGreaterThan(1);
    expect(anchors.filter((entry) => entry.startsWith("end")).length).toBeGreaterThan(1);
  });

  it("says what it drew", async () => {
    const view = await still();
    flip(view, "outside");
    await settle();
    expect(labelsReport(view)).toContain(`on ${PIE_TIERS.length} spokes`);
  });
});

// ── The legend ───────────────────────────────────────────────────────────────

describe("the legend lists the slices of one series", () => {
  it("puts one button per tier, in the tiers' own order", async () => {
    const view = await still();
    expect(legendButtons(view).map((button) => button.textContent?.trim())).toEqual(
      PIE_TIERS.map((tier) => tier.name),
    );
    expect(legendButtons(view).every((button) => button.getAttribute("aria-pressed") === "true")).toBe(
      true,
    );
  });

  it("reports itself as five shown chips", async () => {
    const view = await still();
    expect(legendReport(view)).toContain("5 buttons");
    expect(legendReport(view)).toContain(`\u201c${PIE_TIERS[0]!.name}\u201d shown`);
    expect(legendReport(view)).toContain(`\u201c${PIE_TIERS[4]!.name}\u201d shown`);
  });

  it("fades the whole ring when one chip is pressed, because all five are that one series", async () => {
    const view = await still();
    const [hot] = legendButtons(view);
    fireEvent.click(hot!);
    await settle();
    expect(hot!.getAttribute("aria-pressed")).toBe("false");
    // The wedges stay in the DOM and the group they live in is what goes: hiding a
    // pie's one series fades it out rather than removing it.
    expect(pathsOf(view).length).toBe(PIE_TIERS.length);
    expect(seriesStyle(view)).toContain("opacity: 0");
    expect(legendReport(view)).toContain(`\u201c${PIE_TIERS[0]!.name}\u201d hidden`);
  });

  it("brings the ring back when the same chip is pressed again", async () => {
    const view = await still();
    const [hot] = legendButtons(view);
    fireEvent.click(hot!);
    await settle();
    fireEvent.click(hot!);
    await settle();
    expect(hot!.getAttribute("aria-pressed")).toBe("true");
    expect(seriesStyle(view)).toContain("opacity: 1");
  });

  it("anchors the row at the top, and at the bottom when asked", async () => {
    const view = await still();
    expect(legendAnchor(view)).toContain("top:");
    expect(legendAnchor(view)).not.toContain("bottom:");
    choose(view, "legend", "Bottom");
    await settle();
    expect(legendAnchor(view)).toContain("bottom:");
    expect(legendAnchor(view)).not.toContain("top:");
  });
});

// ── Values ───────────────────────────────────────────────────────────────────

describe("what Show Values does to a pie", () => {
  it("prints nothing on the ring while the values live in a popup", async () => {
    const view = await still();
    expect(overlayPills(view).length).toBe(0);
  });

  it("pills the tiers above the six percent the overlay cuts off at", async () => {
    const view = await still();
    choose(view, "values", "Both");
    await settle();
    expect(overlayPills(view).map((pill) => pill.textContent?.trim())).toEqual([
      "342",
      "268",
      "195",
      "141",
    ]);
  });

  it("keeps the smallest tier out of the overlay and inside the ring", async () => {
    const view = await still();
    choose(view, "values", "Both");
    await settle();
    expect(overlayPills(view).map((pill) => pill.textContent?.trim())).not.toContain(
      String(PIE_TIERS[4]!.value),
    );
    expect(pillTexts(view)).toContain(`${Math.round(pieShare(PIE_TIERS[4]!) * 10) / 10}%`);
  });

  it("draws no badges on a value axis a pie does not have", async () => {
    const view = await still();
    choose(view, "values", "Y-axis");
    await settle();
    const badges = Array.from(stage(view).querySelectorAll("[data-chart-feature]")).filter(
      (node) => (node.getAttribute("data-chart-feature") ?? "").includes("badge"),
    );
    expect(badges).toEqual([]);
    // The pills are the pie branch of the labels child, which does not care which
    // of the two controls asked for them: the same four as in the Both position.
    expect(overlayPills(view).map((pill) => pill.textContent?.trim())).toEqual([
      "342",
      "268",
      "195",
      "141",
    ]);
  });
});

// ── The pointer ──────────────────────────────────────────────────────────────

describe("the pointer, read off what the kit paints", () => {
  it("arms a transparent crosshair rect for the hit test", async () => {
    const view = await still();
    const rect = hitRect(view);
    expect(rect.getAttribute("fill")).toBe("transparent");
    expect(rect.getAttribute("style") ?? "").toContain("crosshair");
  });

  it("says so plainly before anything is hovered", async () => {
    const view = await still();
    expect(hoverReport(view)).toContain("the pointer is not over the ring");
    expect(cardOf(view)).toBeNull();
  });

  it("reports the card the kit puts up, by name", async () => {
    const view = await still();
    const point = pillPoint(view);
    await moveTo(view, point.x, point.y);
    expect(hoverReport(view)).toContain(`the card is up naming ${HOVERED_TIER}`);
    expect(hoverReport(view)).toContain("1 wedge lifted out of the ring");
  });

  it("brings up a card naming the tier, its series and its value", async () => {
    const view = await still();
    const point = pillPoint(view);
    await moveTo(view, point.x, point.y);
    const card = cardOf(view);
    expect(card).not.toBeNull();
    const text = card?.textContent ?? "";
    expect(text).toContain(HOVERED_TIER);
    expect(text).toContain(PIE_NAME);
    expect(text).toContain(String(PIE_TIERS[0]!.value));
    expect(slicesReport(view)).toContain("a tooltip card present");
  });

  it("rewrites the centre with the hovered slice's share", async () => {
    const view = await still();
    const point = pillPoint(view);
    await moveTo(view, point.x, point.y);
    expect(centreLines(view)).toEqual([
      HOVERED_TIER,
      String(PIE_TIERS[0]!.value),
      CENTER_HOVER_TEXT,
    ]);
  });

  it("lifts only the hovered wedge out of the ring by four pixels", async () => {
    const view = await still();
    const point = pillPoint(view);
    await moveTo(view, point.x, point.y);
    const moved = pathsOf(view).filter(
      (node) => (node.getAttribute("transform") ?? "") !== "",
    );
    expect(moved.length).toBe(1);
    const lift = /translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(
      moved[0]!.getAttribute("transform") ?? "",
    );
    expect(lift).not.toBeNull();
    expect(Math.hypot(Number(lift![1]), Number(lift![2]))).toBeCloseTo(4, 1);
  });

  it("dims nothing, because there is only one series to dim", async () => {
    const view = await still();
    const before = pathsOf(view).map((node) => node.getAttribute("fill-opacity"));
    const point = pillPoint(view);
    await moveTo(view, point.x, point.y);
    choose(view, "hoverDim", "Strong");
    await settle();
    expect(pathsOf(view).map((node) => node.getAttribute("fill-opacity"))).toEqual(before);
  });

  it("forgets the pointer when it leaves", async () => {
    const view = await still();
    const point = pillPoint(view);
    await moveTo(view, point.x, point.y);
    await leave(view);
    expect(hoverReport(view)).toContain("the pointer is not over the ring");
    expect(cardOf(view)).toBeNull();
    expect(centreLines(view)).toEqual([CENTER_TITLE, CENTER_TOTAL_TEXT, CENTER_SUBTITLE]);
  });

  it("hovers nothing beyond the outer radius", async () => {
    const view = await still();
    const hub = hubOfArea(areaOf(view));
    await moveTo(view, hub.x + 200, hub.y);
    expect(cardOf(view)).toBeNull();
    expect(hoverReport(view)).toContain("the pointer is not over the ring");
  });

  it("does not exempt the hole: the centre belongs to an angle like anywhere else", async () => {
    // The hit test only rejects a distance past the outer radius, and at the exact
    // centre the angle the maths returns is π — a real angle inside the sweep. The
    // wedge owning it, here the second tier, takes the pointer.
    const view = await still();
    const hub = hubOfArea(areaOf(view));
    await moveTo(view, hub.x, hub.y);
    const card = cardOf(view);
    expect(card).not.toBeNull();
    expect(card?.children[0]?.textContent?.trim()).toBe(PIE_TIERS[1]!.name);
    expect(hoverReport(view)).toContain(`the card is up naming ${PIE_TIERS[1]!.name}`);
  });

  it("lifts a wedge even when no card is asked for", async () => {
    const view = await still();
    choose(view, "values", "Y-axis");
    await settle();
    const point = pillPoint(view);
    await moveTo(view, point.x, point.y);
    expect(cardOf(view)).toBeNull();
    expect(hoverReport(view)).toContain("no card asked for; 1 wedge lifted out of the ring");
  });
});

// ── The swept arc ────────────────────────────────────────────────────────────

describe("the arc", () => {
  it("leaves the empty half of the box dead at a half circle", async () => {
    const view = await still();
    choose(view, "sweep", "180°");
    await settle();
    const hub = hubOfArea(areaOf(view));
    for (const d of dOf(view)) {
      for (const point of pointsOf(d)) {
        expect(point.y).toBeLessThanOrEqual(0.001);
      }
    }
    await moveTo(view, hub.x, hub.y + 60);
    expect(hoverReport(view)).toContain("the pointer is not over the ring");
  });

  it("starts where the caller said and stops short of the circle", async () => {
    const view = await still();
    choose(view, "sweep", "180°");
    await settle();
    expect(startAnglesOf(view)[0]).toBeCloseTo((Math.PI * 3) / 2, 3);
    expect(pathsOf(view).length).toBe(PIE_TIERS.length);
  });

  it("opens the three-quarter arc at its own start and keeps all five wedges", async () => {
    const view = await still();
    choose(view, "sweep", "270°");
    await settle();
    expect(pathsOf(view).length).toBe(PIE_TIERS.length);
    expect(startAnglesOf(view)[0]).toBeCloseTo(Math.PI / 4, 3);
  });
});

// ── Loading ──────────────────────────────────────────────────────────────────

describe("loading", () => {
  it("takes the picture away and leaves an aria-hidden skeleton", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(plot(view)).toBeNull();
    const skeleton = stage(view).querySelector(SKELETON_SELECTOR);
    expect(skeleton).not.toBeNull();
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");
    expect(slicesReport(view)).toContain("no plot in the DOM");
  });

  it("keeps the ring under a spinner, which does announce itself", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "Spinner");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(stage(view).querySelector("[role='status']")).not.toBeNull();
  });

  it("keeps the ring under a progress bar too", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "Progress");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(stage(view).querySelector("[role='status']")).not.toBeNull();
  });

  it("hides the loader kind until loading is on", async () => {
    const view = await still();
    expect(has(view, "loaderType")).toBe(false);
    flip(view, "loading");
    await settle();
    expect(has(view, "loaderType")).toBe(true);
  });
});

// ── Canvas ───────────────────────────────────────────────────────────────────

describe("the canvas renderer", () => {
  it("paints the same chart into one canvas", async () => {
    const view = await still();
    choose(view, "renderer", "Canvas");
    await settle();
    const node = plot(view);
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(node?.getAttribute("role")).toBe("img");
    expect(node?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(stage(view).textContent).toContain(SUBTITLE_CANVAS);
  });

  it("leaves no wedges, pills or spokes in the DOM to measure", async () => {
    const view = await still();
    choose(view, "renderer", "Canvas");
    await settle();
    expect(stage(view).querySelectorAll(PIE_GROUP_SELECTOR).length).toBe(0);
    expect(pathsOf(view).length).toBe(0);
    expect(pillTexts(view)).toEqual([]);
    expect(slicesReport(view)).toContain("<canvas>");
    expect(slicesReport(view)).toContain("0 slice paths");
  });

  it("keeps the legend, which is DOM whatever the renderer", async () => {
    const view = await still();
    choose(view, "renderer", "Canvas");
    await settle();
    expect(legendButtons(view).length).toBe(PIE_TIERS.length);
  });
});

// ── Height and motion ────────────────────────────────────────────────────────

describe("height and motion", () => {
  it("writes the height on the wrapper and the ring grows with it", async () => {
    const view = await still();
    expect(wrapperOf(view).style.height).toBe("380px");
    const small = radiiOf(view)[0];
    typeInto(view, "height", "560");
    await settle();
    expect(wrapperOf(view).style.height).toBe("560px");
    expect(radiiOf(view)[0]).toBeCloseTo(outerOfArea(areaOf(view)), 3);
    expect(radiiOf(view)[0]!).toBeGreaterThan(small!);
  });

  it("keeps the motion dials out of the way when the entrance is off", async () => {
    const view = await still();
    expect(has(view, "animType")).toBe(false);
    expect(has(view, "easing")).toBe(false);
    expect(has(view, "duration")).toBe(false);
    flip(view, "animate");
    await settle();
    expect(has(view, "animType")).toBe(true);
    expect(has(view, "easing")).toBe(true);
    expect(has(view, "duration")).toBe(true);
  });

  it("still paints five wedges when the entrance is left running", async () => {
    const view = open();
    await settle();
    expect(pathsOf(view).length).toBe(PIE_TIERS.length);
    expect(plot(view)?.tagName.toLowerCase()).toBe("svg");
  });

  it("remounts the chart when the renderer changes", async () => {
    const view = await still();
    const first = plot(view);
    choose(view, "renderer", "Canvas");
    await settle();
    expect(plot(view)).not.toBe(first);
  });
});

// ── What the panel says ──────────────────────────────────────────────────────

describe("the panel hint keeps up with the controls", () => {
  it("leads with where the readouts come from", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_LEAD.slice(0, 40));
  });

  it("talks about the hole while there is one and about its absence after", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_DONUT);
    expect(hint(view)).not.toContain(HINT_PIE);
    choose(view, "cutout", "Solid pie");
    await settle();
    expect(hint(view)).toContain(HINT_PIE);
    expect(hint(view)).not.toContain(HINT_DONUT);
  });

  it("only explains rose mode once the ring is a rose", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_NIGHT);
    flip(view, "night");
    await settle();
    expect(hint(view)).toContain(HINT_NIGHT);
  });

  it("only explains the pills while they are asked for", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_PERCENT);
    flip(view, "percent");
    await settle();
    expect(hint(view)).not.toContain(HINT_PERCENT);
  });

  it("explains the overlay pills when the values ask for them", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_VALUES);
    choose(view, "values", "Both");
    await settle();
    expect(hint(view)).toContain(HINT_VALUES);
  });

  it("explains the loader when the chart is loading", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_LOADING);
    flip(view, "loading");
    await settle();
    expect(hint(view)).toContain(HINT_LOADING);
  });

  it("says what a pie's legend really is", async () => {
    const view = await still();
    expect(hint(view)).toContain("five buttons for one series");
  });
});

// ── The page around the playground ───────────────────────────────────────────

describe("the page keeps what it had", () => {
  it("still shows the example it shipped with", async () => {
    const view = render(<PieChartPage />);
    await settle();
    expect(view.container.textContent).toContain("Pie & donut");
    expect(view.container.textContent).toContain("PieDonut.tsx");
  });

  it("runs the playground in place of the old picker", async () => {
    const view = render(<PieChartPage />);
    await settle();
    expect(view.container.querySelector(`[${STAGE_ATTR}]`)).not.toBeNull();
    expect(view.container.textContent).toContain(CHART_TITLE);
  });

  it("prints the three prop tables it documents", async () => {
    const view = render(<PieChartPage />);
    await settle();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Chart.Svg / Chart.Canvas");
    expect(text).toContain("Chart.Pie");
    expect(text).toContain("Centre readout, legend, tooltip, pills");
  });

  it("keeps the keyboard table at the bindings the source has", async () => {
    const view = render(<PieChartPage />);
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
    const view = render(<PieChartPage />);
    await settle();
    const text = view.container.textContent ?? "";
    expect(text).toContain(PIE_NEVER_IN_CATALOG.slice(0, 48));
    expect(text).toContain(PIE_ENGLISH_ONLY[0]!.slice(0, 40));
    expect(text).toContain("Chart failed to render");
  });
});
