import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { RadarChartPlayground } from "./RadarChartPlayground";
import { RADAR_CONFIG } from "./radarPlayground";
import {
  AXES_REPORT_ATTR,
  AXIS_NAMES,
  CHART_TITLE,
  GOAL,
  GOAL_LABEL,
  GRID_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  MARKER_REPORT_ATTR,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  POLY_REPORT_ATTR,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  TEAL_HEX,
  VIOLET_HEX,
  gridShapes,
  polygonShapes,
} from "./radarFixture";

/**
 * Guards for the Radar stage.
 *
 * Every assertion below is a fact about elements the kit painted in jsdom, read through
 * the same scrapers the stage reads through: the plot element and its accessible name, the
 * one shared `[data-chart-layer='radar-grid']` (paths for rings, lines for spokes, text for
 * labels, and no circles anywhere), one `g[data-chart-series]` per polygon with its filled
 * path, its unfilled outline, its vertex dots and its goal dot wrapped in a group that
 * ignores the pointer, and the legend's buttons. Where a claim is a number it is measured
 * here — the radius comes out of the outer ring's own top against the spokes' shared
 * origin, the goal's distance is compared against that radius, the ring labels are read
 * back as text — and never typed in from a model of the polar scales.
 *
 * jsdom shapes the rest. There is no layout, so the plot is laid out at the kit's 800-px
 * fallback and only the chart's own height moves it; a pointer can be put on the plot by
 * giving the svg a rectangle, which is how the hover claims are measured rather than
 * assumed. The entrance runs on a clock jsdom does not advance between `act()` calls, so
 * nearly every test starts from `still()`, which asks the kit for `animation={false}`
 * first; the motion test is the exception and measures the reveal.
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

/**
 * The panel keeps its groups collapsed, and the kit's accordion mounts the content of a
 * group only once it is open — so opening means clicking until the last group's control
 * has actually arrived, not clicking once and hoping.
 */
const open = async (): Promise<View> => {
  const view = render(<RadarChartPlayground />);
  for (let round = 0; round < 6; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "animate")) break;
  }
  return view;
};

/** The stage with the kit's own `animation={false}` switched on. */
const still = async (): Promise<View> => {
  const view = await open();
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

const axesReport = (view: View): string => report(view, AXES_REPORT_ATTR);
const gridReport = (view: View): string => report(view, GRID_REPORT_ATTR);
const polyReport = (view: View): string => report(view, POLY_REPORT_ATTR);
const markerReport = (view: View): string => report(view, MARKER_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, POINTER_REPORT_ATTR);
const plotReport = (view: View): string => report(view, PLOT_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

const groups = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll("g[data-chart-series]"));

const groupIds = (view: View): string[] =>
  groups(view).map((group) => group.getAttribute("data-chart-series") ?? "");

const shapesOf = (view: View, index: number) => {
  const group = groups(view)[index];
  if (!group) throw new Error(`no polygon group at ${index}`);
  return polygonShapes(group);
};

const grid = (view: View) => gridShapes(stage(view));

const attribute = (node: Element | null | undefined, name: string): string =>
  node?.getAttribute(name) ?? "";

const number = (node: Element | null | undefined, name: string): number =>
  Number(attribute(node, name));

const card = (view: View): Element | null =>
  stage(view).querySelector("[data-chart-feature='tooltip']");

const hoverRect = (view: View): Element | null =>
  stage(view).querySelector("rect[fill='transparent']");

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>("button[aria-pressed]"));

/** The plot box the root sizes, which is what the height prop actually moves. */
const frame = (view: View): HTMLElement => {
  const node = plot(view)?.parentElement;
  if (!node) throw new Error("the plot has no frame");
  return node;
};

/**
 * The polar space, measured rather than assumed: the spokes all start at the centre, and
 * the outermost ring starts straight up from it, so their difference is the radius.
 */
function polar(view: View): { cx: number; cy: number; R: number; rimTop: number } {
  const spokes = grid(view).spokes;
  if (spokes.length === 0) throw new Error("no spokes to measure");
  const cx = number(spokes[0], "x1");
  const cy = number(spokes[0], "y1");
  const outer = grid(view).rings[grid(view).rings.length - 1];
  const d = attribute(outer, "d");
  const match = /^M([\d.]+),([\d.]+)/.exec(d);
  if (!match) throw new Error(`the outer ring does not start with a moveto: ${d}`);
  const rimTop = Number(match[2]);
  return { cx, cy, R: cy - rimTop, rimTop };
}

/** Put the pointer somewhere on the plot, which jsdom cannot otherwise do. */
const pointerTo = async (view: View, x: number, y: number): Promise<void> => {
  const node = plot(view);
  const rect = hoverRect(view);
  if (!node || !rect) throw new Error("nothing to catch the pointer");
  Object.defineProperty(node, "getBoundingClientRect", {
    configurable: true,
    value: () => ({ left: 0, top: 0, width: 800, height: 480 }),
  });
  fireEvent.pointerMove(rect, { clientX: x, clientY: y });
  await settle();
};

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = RADAR_CONFIG.fields.find((each) => each.id === id);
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

const has = (view: View, id: string): boolean =>
  labelBoxes(view, labelOf(id)).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const field = RADAR_CONFIG.fields.find((each) => each.id === id);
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

describe("the stage opens on eight axes", () => {
  it("draws one image, named after the title and not after the aria label", async () => {
    const view = await still();
    const node = plot(view);
    expect(node).not.toBeNull();
    expect(node?.tagName.toLowerCase()).toBe("svg");
    expect(node?.getAttribute("role")).toBe("img");
    expect(node?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(STAGE_ARIA_LABEL).not.toBe(CHART_TITLE);
  });

  it("says what it drew, including who ended up naming it", async () => {
    const view = await still();
    expect(plotReport(view)).toContain("<svg>");
    expect(plotReport(view)).toContain(CHART_TITLE);
    expect(stage(view).textContent).toContain(SUBTITLE_SVG);
  });

  it("sizes the plot box by the height it was handed", async () => {
    const view = await still();
    expect(frame(view).style.height).toBe("480px");
  });

  it("draws one group per polygon and calls them by their ids", async () => {
    const view = await still();
    expect(groupIds(view)).toEqual(["series-0", "series-1", "series-2"]);
  });

  it("fills each polygon with its own colour at its own opacity", async () => {
    const view = await still();
    const washes = groups(view).map((group) => {
      const shape = polygonShapes(group);
      return shape.polygon
        ? `${shape.polygon.getAttribute("fill")}@${shape.polygon.getAttribute("opacity")}`
        : "nothing";
    });
    expect(washes).toEqual([`${VIOLET_HEX}@0.22`, `${TEAL_HEX}@0.1`, `#f59e0b@0.14`]);
  });

  it("puts the dashes on the middle polygon only", async () => {
    const view = await still();
    expect(attribute(shapesOf(view, 0).outline, "stroke-dasharray")).toBe("");
    expect(attribute(shapesOf(view, 1).outline, "stroke-dasharray")).toBe("6 4");
    expect(attribute(shapesOf(view, 2).outline, "stroke-dasharray")).toBe("");
    expect(shapesOf(view, 1).outline?.getAttribute("stroke")).toBe(TEAL_HEX);
  });

  it("plots a vertex dot on every answered axis", async () => {
    const view = await still();
    const sizes = groups(view).flatMap((group) =>
      polygonShapes(group).markers.map((dot) => dot.getAttribute("r")),
    );
    expect(sizes.length).toBe(24);
    expect(sizes.every((size) => size === "3")).toBe(true);
    expect(markerReport(view)).toContain("24 vertex dots at r=3");
  });

  it("keeps the grid in one shared layer of paths and lines, with no circles", async () => {
    const view = await still();
    const layer = stage(view).querySelector("[data-chart-layer='radar-grid']");
    expect(layer).not.toBeNull();
    const grid1 = grid(view);
    expect(grid1.rings.length).toBe(4);
    expect(grid1.spokes.length).toBe(8);
    expect(layer?.querySelectorAll("circle").length).toBe(0);
    expect(gridReport(view)).toContain("4 rings");
  });

  it("labels every ring at a fifth, a half, three quarters and the whole of the domain", async () => {
    const view = await still();
    expect(grid(view).ringTicks).toEqual(["25", "50", "75", "100"]);
  });

  it("writes the axis names in the order the first polygon's rows go", async () => {
    const view = await still();
    expect(grid(view).axisNames).toEqual(AXIS_NAMES);
    expect(axesReport(view)).toContain(`first “${AXIS_NAMES[0]}”`);
  });

  it("puts the goal dot four fifths of the way up the twelve o'clock spoke", async () => {
    const view = await still();
    const { cx, cy, R } = polar(view);
    const shape = shapesOf(view, 1);
    expect(shape.goal).not.toBeNull();
    expect(shape.goalWrapped).toBe(true);
    expect(number(shape.goal, "cx")).toBeCloseTo(cx, 3);
    expect(cy - number(shape.goal, "cy")).toBeCloseTo((R * GOAL) / 100, 2);
    expect(shape.goalText).toBe(GOAL_LABEL);
    expect(markerReport(view)).toContain("twelve o'clock spoke");
  });

  it("gives each chip a patch of colour, because a chip asks the fill and not the chart", async () => {
    const view = await still();
    expect(legendButtons(view).map((button) => button.getAttribute("aria-pressed"))).toEqual([
      "true",
      "true",
      "true",
    ]);
    expect(legendReport(view)).toContain("a patch of fill");
    expect(legendReport(view)).toContain(VIOLET_HEX);
  });

  it("waits for a pointer that is not there", async () => {
    const view = await still();
    expect(card(view)).toBeNull();
    expect(hoverRect(view)).not.toBeNull();
    expect(groups(view).reduce((total, group) => total + polygonShapes(group).hoverDots.length, 0)).toBe(
      0,
    );
    expect(pointerReport(view)).toContain("not touched");
  });

  it("quotes the audit it is about back to the reader", async () => {
    const view = await still();
    expect(hint(view)).toContain("RPO drills");
    expect(hint(view)).toContain("drawn once for the whole chart");
  });
});

// ── The grid belongs to the root ─────────────────────────────────────────────

describe("the grid is the root's, painted once for everyone", () => {
  it("strokes every ring with the dash it was asked for, spokes aside", async () => {
    const view = await still();
    choose(view, "gridStyle", "dashed");
    await settle();
    const rings = grid(view).rings;
    expect(rings.every((ring) => ring.getAttribute("stroke-dasharray") === "4 3")).toBe(true);
    expect(gridReport(view)).toContain("with a dash of 4 3");
  });

  it("counts the rings it was told to and re-reads the labels off the new domain", async () => {
    const view = await still();
    choose(view, "rings", "3");
    await settle();
    expect(grid(view).rings.length).toBe(3);
    expect(grid(view).ringTicks).toEqual(["50", "100", "150"]);
    expect(groups(view).length).toBe(3);
    expect(polygonShapes(groups(view)[0]).markers.length).toBe(8);
  });

  it("draws rings as straight-sided polygons rather than as circles", async () => {
    const view = await still();
    const outer = grid(view).rings[grid(view).rings.length - 1];
    const d = attribute(outer, "d");
    expect(d).not.toContain("A");
    expect(d.endsWith("Z")).toBe(true);
    expect((d.match(/L/g) ?? []).length).toBe(7);
  });

  it("leaves the spokes pointing at nothing labelled when the names are switched off", async () => {
    const view = await still();
    flip(view, "showAxisLabels");
    await settle();
    expect(grid(view).axisNames.length).toBe(0);
    expect(grid(view).spokes.length).toBe(8);
    expect(axesReport(view)).toContain("no names round the rim");
  });

  it("folds a fixed fraction into the spokes, whatever the rings were given", async () => {
    const view = await still();
    choose(view, "gridOpacity", "0.25");
    await settle();
    const ringOpacity = number(grid(view).rings[0], "opacity");
    const spokeOpacity = number(grid(view).spokes[0], "opacity");
    expect(ringOpacity).toBeCloseTo(0.25, 3);
    expect(spokeOpacity).toBeCloseTo(ringOpacity * 0.55, 4);
  });

  it("strokes the rings with the colour it is handed and the theme's own by default", async () => {
    const view = await still();
    expect(attribute(grid(view).rings[0], "stroke")).toBe("#e5e7eb");
    choose(view, "gridColor", "#f59e0b");
    await settle();
    const rings = grid(view).rings;
    expect(rings.every((ring) => ring.getAttribute("stroke") === "#f59e0b")).toBe(true);
  });

  it("prints a unit on the rings when the caller asks for one", async () => {
    const view = await still();
    choose(view, "tickFormat", "pts");
    await settle();
    expect(grid(view).ringTicks).toEqual(["25 pts", "50 pts", "75 pts", "100 pts"]);
  });

  it("repeats itself when the caller puts a thousands formatter on a scale of tens", async () => {
    const view = await still();
    choose(view, "tickFormat", "thousands");
    await settle();
    const labels = grid(view).ringTicks;
    expect(labels).toEqual(["0.0k", "0.1k", "0.1k", "0.1k"]);
    expect(new Set(labels).size).toBe(2);
  });

  it("lets the caller pin the outer ring and takes the whole scale with it", async () => {
    const view = await still();
    choose(view, "domainMax", "200");
    await settle();
    expect(grid(view).ringTicks).toEqual(["50", "100", "150", "200"]);
  });
});

// ── What the kit refuses to draw ─────────────────────────────────────────────

describe("what the kit declines to draw, silently", () => {
  it("draws no chart at all on two axes, and says nothing about it", async () => {
    const view = await still();
    choose(view, "rows", "two");
    await settle();
    expect(groups(view).length).toBe(0);
    expect(stage(view).querySelector("[data-chart-layer='radar-grid']")).toBeNull();
    expect(axesReport(view)).toContain("2 axes");
    expect(axesReport(view)).toContain("do not reach three");
    expect(hoverRect(view)).not.toBeNull();
    expect(stage(view).textContent).not.toContain("No data");
    expect(stage(view).textContent).not.toContain("Chart failed to render");
  });

  it("plots a lone answer as a dot and closes nothing around it", async () => {
    const view = await still();
    choose(view, "rows", "lone");
    await settle();
    const lone = shapesOf(view, 0);
    expect(lone.markers.length).toBe(1);
    expect(lone.polygon).toBeNull();
    expect(shapesOf(view, 1).markers.length).toBe(7);
    expect(shapesOf(view, 2).markers.length).toBe(7);
    expect(polyReport(view)).toContain("0 of them closed");
  });

  it("lifts every ring for the one oversized answer, and takes the other two polygons with it", async () => {
    const view = await still();
    choose(view, "rows", "over");
    await settle();
    expect(grid(view).ringTicks).toEqual(["50", "100", "150", "200"]);
    const { cy, R } = polar(view);
    expect(cy - number(shapesOf(view, 1).goal, "cy")).toBeCloseTo((R * GOAL) / 200, 2);
  });

  it("pins a goal nobody can reach to the rim of the outer ring", async () => {
    const view = await still();
    choose(view, "goalMode", "over");
    await settle();
    const { rimTop } = polar(view);
    expect(number(shapesOf(view, 1).goal, "cy")).toBe(rimTop);
  });

  it("leaves two polygons open when a row answers only one of them", async () => {
    const view = await still();
    choose(view, "rows", "extra");
    await settle();
    expect(grid(view).spokes.length).toBe(9);
    expect(grid(view).axisNames).toContain("Escrow");
    expect(polyReport(view)).toContain("1 of them closed");
    expect(shapesOf(view, 0).markers.length).toBe(9);
    expect(shapesOf(view, 1).markers.length).toBe(8);
  });

  it("takes the gate away without taking the polygon with it", async () => {
    const view = await still();
    choose(view, "goalMode", "off");
    await settle();
    expect(shapesOf(view, 1).goal).toBeNull();
    expect(groups(view).length).toBe(3);
    expect(markerReport(view)).toContain("no goal dot in the tree");
  });
});

// ── Chips, washes and the pointer ────────────────────────────────────────────

describe("the chips, the wash and the pointer", () => {
  it("hides a polygon by fading it, not by removing it", async () => {
    const view = await still();
    const chip = legendButtons(view)[1];
    fireEvent.click(chip);
    await settle();
    const group = groups(view)[1] as HTMLElement;
    expect(group.style.opacity).toBe("0");
    expect(group.style.pointerEvents).toBe("none");
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    const shape = polygonShapes(group);
    expect(shape.markers.length).toBe(8);
    expect(shape.goal).not.toBeNull();
  });

  it("keeps a hidden polygon's answers in the scale the rings are drawn against", async () => {
    const view = await still();
    for (const chip of legendButtons(view)) fireEvent.click(chip);
    await settle();
    expect(legendButtons(view).every((chip) => chip.getAttribute("aria-pressed") === "false")).toBe(
      true,
    );
    expect(grid(view).ringTicks).toEqual(["25", "50", "75", "100"]);
  });

  it("takes the wash away, and the chip's swatch changes with it", async () => {
    const view = await still();
    choose(view, "fill", "off");
    await settle();
    expect(groups(view).every((group) => polygonShapes(group).polygon === null)).toBe(true);
    expect(legendReport(view)).toContain("a line and a dot");
  });

  it("keeps the outlines when the vertex dots are switched off", async () => {
    const view = await still();
    flip(view, "showMarkers");
    await settle();
    expect(groups(view).every((group) => polygonShapes(group).markers.length === 0)).toBe(true);
    expect(groups(view).every((group) => polygonShapes(group).outline !== null)).toBe(true);
  });

  it("shows every polygon in the hover, so the dimming has nothing to dim", async () => {
    const view = await still();
    choose(view, "hoverDim", "0.25");
    await settle();
    const { cx, cy } = polar(view);
    await pointerTo(view, cx, cy - 60);
    expect(card(view)).not.toBeNull();
    expect(pointerReport(view)).toContain(AXIS_NAMES[0]);
    expect(groups(view).map((group) => (group as HTMLElement).style.opacity)).toEqual([
      "1",
      "1",
      "1",
    ]);
    expect(groups(view).reduce((total, group) => total + polygonShapes(group).hoverDots.length, 0)).toBe(
      3,
    );
    expect(pointerReport(view)).toContain("0 of 3 polygons stepped back");
  });

  it("does not offer a readout nobody asked for", async () => {
    const view = await still();
    flip(view, "popup");
    await settle();
    expect(card(view)).toBeNull();
    expect(pointerReport(view)).toContain("no card was asked for");
  });

  it("keeps the chip's own patch opacity whatever the polygon's wash was given", async () => {
    const view = await still();
    choose(view, "fillOpacity", "0.5");
    await settle();
    expect(attribute(shapesOf(view, 0).polygon, "opacity")).toBe("0.5");
    expect(legendReport(view)).toContain("at opacity 0.5");
  });
});

// ── The canvas, the skeleton and the entrance ────────────────────────────────

describe("the canvas painter, the skeleton and the entrance", () => {
  it("keeps no shapes in the document once the canvas painter takes over", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    const node = plot(view);
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(node?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(groups(view).length).toBe(0);
    expect(stage(view).querySelector("[data-chart-layer='radar-grid']")).toBeNull();
    expect(stage(view).textContent).toContain(SUBTITLE_CANVAS);
    expect(legendButtons(view).length).toBe(3);
    expect(polyReport(view)).toContain("keeps no polygon in the document");
    expect(axesReport(view)).toContain("strokes the grid onto the canvas");
  });

  it("replaces the whole chart with a skeleton the screen reader never hears", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    const skeleton = stage(view).querySelector(SKELETON_SELECTOR);
    expect(skeleton).not.toBeNull();
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");
    expect(plot(view)).toBeNull();
    expect(groups(view).length).toBe(0);
    expect(legendButtons(view).length).toBe(0);
    expect(polyReport(view)).toContain("hidden from the screen reader");
    expect(axesReport(view)).toContain("loading skeleton");
  });

  it("is caught mid-reveal with the dots already placed and the wash still arriving", async () => {
    const view = await open();
    await settle();
    const shape = shapesOf(view, 0);
    const arriving = Number(attribute(shape.polygon, "opacity"));
    expect(arriving).toBeGreaterThan(0);
    expect(arriving).toBeLessThan(0.22);
    expect(shape.markers.length).toBe(8);
  });

  it("turns a tone the theme does not know into the palette entry for its place", async () => {
    const view = await still();
    choose(view, "colorMode", "periwinkle");
    await settle();
    const strokes = groups(view).map((group) =>
      attribute(polygonShapes(group).outline, "stroke"),
    );
    expect(strokes).toEqual(["#8b5cf6", "#60a5fa", "#34d399"]);
    expect(strokes[0]).toBe(VIOLET_HEX);
  });

  it("draws the same chart through two-letter fields", async () => {
    const view = await still();
    flip(view, "accessors");
    await settle();
    expect(grid(view).axisNames).toEqual(AXIS_NAMES);
    expect(groups(view).reduce((total, group) => total + polygonShapes(group).markers.length, 0)).toBe(
      24,
    );
    expect(hint(view)).toContain("two shorter names");
  });

  it("grows the polar space with the height and nothing else", async () => {
    const view = await still();
    const before = polar(view);
    expect(before.R).toBeCloseTo(149, 1);
    typeInto(view, "height", "560");
    await settle();
    expect(frame(view).style.height).toBe("560px");
    const after = polar(view);
    expect(after.R - before.R).toBeCloseTo(40, 1);
  });
});
