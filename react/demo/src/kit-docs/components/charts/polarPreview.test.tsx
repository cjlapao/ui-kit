import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { PolarChartPlayground } from "./PolarChartPlayground";
import { POLAR_CONFIG } from "./polarPlayground";
import {
  ASSISTED_NAME,
  AUTONOMOUS_NAME,
  BELOW_ZERO_SECTOR,
  BLANK_SECTOR,
  CENTER_REPORT_ATTR,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  CARD_SELECTOR,
  CENTER_SELECTOR,
  CYAN_HEX,
  EXTRA_OTHERS_SECTOR,
  EXTRA_SECTOR,
  GRID_LAYER_SELECTOR,
  GRID_REPORT_ATTR,
  HEAVIEST_SECTOR,
  HOVER_RECT_SELECTOR,
  LABELS_REPORT_ATTR,
  LEGEND_REPORT_ATTR,
  MANUAL_NAME,
  PANEL_HINT_ATTR,
  POINTER_REPORT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  PURPLE_HEX,
  SEGMENTS_REPORT_ATTR,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  SUBTITLE_STACK,
  TWO_WORKFLOW,
  WORKFLOW,
  arcRadii,
  autonomousRuns,
  autonomousShare,
  centreOf,
  centerReadout,
  centerRunsLabel,
  extentOf,
  gridShapes,
  heaviestSector,
  highestAnswer,
  highestTotal,
  niceMaxOf,
  pileScaleOf,
  ringTicksOf,
  sharedScaleOf,
  slotSpanOf,
  spanOf,
  startAngleOf,
  visibleRingsOf,
  wedgeShapes,
  type WedgeShapes,
  type WorkflowRow,
} from "./polarFixture";

/**
 * Guards for the Polar stage.
 *
 * Every assertion below is a fact about elements the kit painted in jsdom, read through the
 * same scrapers the stage reads through: the plot element and its accessible name, the one
 * `[data-chart-layer='polar-grid']` (paths for rings, lines for spokes, text for both sets of
 * labels), one `g[data-chart-series]` per ring with its wedges, the HTML readout the root
 * positions over the middle, and the legend's buttons. Where a claim is a number it is
 * measured here — the centre of the chart comes out of the spokes' shared origin, a wedge's
 * reach out of the arcs in its own `d`, the readout's box out of the style the kit wrote —
 * and never typed in from a model of the polar scales. Where a figure is compared against
 * arithmetic, the ring labels and the number of rings a hole leaves standing go through the
 * fixture's restatements of the kit's own maths, so a change in the kit can make this fail.
 *
 * jsdom shapes the rest. There is no layout, so the plot is laid out at the kit's 800-px
 * fallback and only the chart's own height moves it; a pointer can be put on the plot by
 * giving the image a rectangle, which is how the hover claims are measured rather than
 * assumed. The entrance runs on a clock jsdom does not advance between `act()` calls, so
 * nearly every test starts from `still()`, which asks the kit for `animation={false}` first;
 * the motion test is the exception and measures the reveal.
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
 * The panel keeps its groups collapsed, and the kit's accordion mounts the content of a group
 * only once it is open — so opening means clicking until the last group's control has actually
 * arrived, not clicking once and hoping.
 */
const open = async (): Promise<View> => {
  const view = render(<PolarChartPlayground />);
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

const gridReport = (view: View): string => report(view, GRID_REPORT_ATTR);
const wedgeReport = (view: View): string => report(view, SEGMENTS_REPORT_ATTR);
const labelReport = (view: View): string => report(view, LABELS_REPORT_ATTR);
const centerReport = (view: View): string => report(view, CENTER_REPORT_ATTR);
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

const grid = (view: View) => gridShapes(stage(view));

const attribute = (node: Element | null | undefined, name: string): string =>
  node?.getAttribute(name) ?? "";

const number = (node: Element | null | undefined, name: string): number =>
  Number(attribute(node, name));

const card = (view: View): Element | null =>
  stage(view).querySelector(CARD_SELECTOR);

const hoverRect = (view: View): Element | null =>
  stage(view).querySelector(HOVER_RECT_SELECTOR);

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>("button[aria-pressed]"));

const readout = (view: View) => centerReadout(stage(view));

/** The box the root sizes, which is what the height prop actually moves. */
const frame = (view: View): HTMLElement => {
  const node = plot(view)?.parentElement;
  if (!node) throw new Error("the plot has no frame");
  return node;
};

/**
 * The middle of the rose, measured: every spoke starts on it, so the first spoke's own start
 * is the centre, and no radius in the file is taken on trust.
 */
function middle(view: View): { cx: number; cy: number; inner: number; outer: number } {
  const spokes = grid(view).spokes;
  const found = centreOf(spokes);
  if (!found) throw new Error("no spokes to measure against");
  const first = spokes[0];
  const inner = Math.hypot(
    number(first, "x1") - found.cx,
    number(first, "y1") - found.cy,
  );
  const rings = grid(view).rings;
  const outer = extentOf(rings[rings.length - 1], found.cx, found.cy) ?? 0;
  return { cx: found.cx, cy: found.cy, inner, outer };
}

/** The opacity a ring group is sitting at, read out of the style the kit wrote. */
const groupOpacity = (group: Element): string => {
  const written = group.getAttribute("style") ?? "";
  const match = /opacity:\s*([^;]+)/.exec(written);
  return match ? match[1].trim() : "";
};

const shapesOf = (view: View, index: number): WedgeShapes => {
  const { cx, cy } = middle(view);
  const group = groups(view)[index];
  if (!group) throw new Error(`no ring group at ${index}`);
  return wedgeShapes(group, cx, cy);
};

/**
 * How far the tallest wedge of one ring reaches for each unit of its tallest figure — the
 * ruler that ring was drawn on, measured rather than assumed.
 */
const perFigure = (view: View, ring: number, figures: number[]): number => {
  const { inner } = middle(view);
  const reaches = shapesOf(view, ring).reaches.filter(
    (reach): reach is number => reach !== null,
  );
  return (Math.max(...reaches) - inner) / Math.max(...figures);
};

const figuresOf = (rows: WorkflowRow[], pick: (row: WorkflowRow) => number | null): number[] =>
  rows.map((row) => Number(pick(row)));

/** How wide a wedge is, in radians, from the angles its own corners sit at. */
const wedgeSpan = (view: View, path: Element): number => {
  const { cx, cy } = middle(view);
  return spanOf(path, cx, cy) ?? 0;
};

/**
 * Put the pointer on one wedge: the middle of its own band, at the middle of its own angle,
 * all of it read out of the path the kit painted. jsdom gives every element a zero-sized
 * rectangle, so the image is handed one first.
 */
const aimAt = async (view: View, ring: number, wedge: number): Promise<void> => {
  const node = plot(view);
  const rect = hoverRect(view);
  if (!node || !rect) throw new Error("nothing to catch the pointer");
  const { cx, cy } = middle(view);
  const shape = shapesOf(view, ring);
  const path = shape.paths[wedge];
  if (!path) throw new Error(`no wedge at ${ring}/${wedge}`);
  const radii = arcRadii(path);
  if (radii.length === 0) throw new Error("that wedge was never drawn");
  const reach = radii.length > 1 ? (radii[0] + radii[radii.length - 1]) / 2 : radii[0];
  const start = startAngleOf(path, cx, cy);
  const angle = start === null ? null : start + (wedgeSpan(view, path) / 2);
  if (angle === null) throw new Error("that wedge has no angle to aim at");
  Object.defineProperty(node, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      width: 800,
      height: 520,
      right: 800,
      bottom: 520,
      x: 0,
      y: 0,
    }),
  });
  fireEvent.pointerMove(rect, {
    clientX: cx + reach * Math.cos(angle),
    clientY: cy + reach * Math.sin(angle),
  });
  await settle();
};

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = POLAR_CONFIG.fields.find((each) => each.id === id);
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
  const field = POLAR_CONFIG.fields.find((each) => each.id === id);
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

describe("the stage opens on twelve sectors and three rings", () => {
  it("draws one image, named after the title and not after the stage", async () => {
    const view = await still();
    const node = plot(view);
    expect(node).not.toBeNull();
    expect(node?.tagName.toLowerCase()).toBe("svg");
    expect(node?.getAttribute("role")).toBe("img");
    expect(node?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(STAGE_ARIA_LABEL).not.toBe(CHART_TITLE);
    expect(plotReport(view)).toContain("<svg>");
    expect(plotReport(view)).toContain(CHART_TITLE);
  });

  it("says what it drew, and says where it got it from", async () => {
    const view = await still();
    expect(stage(view).textContent).toContain(SUBTITLE_STACK);
    expect(hint(view)).toContain("read out of the elements the kit painted");
  });

  it("sizes the plot box by the height it was handed", async () => {
    const view = await still();
    expect(frame(view).style.height).toBe("520px");
  });

  it("draws one group per ring and calls them by their ids", async () => {
    const view = await still();
    expect(groupIds(view)).toEqual(["series-0", "series-1", "series-2"]);
    expect(wedgeReport(view)).toContain("3 rings of wedges");
  });

  it("paints twelve wedges per ring, each in its ring's own colour", async () => {
    const view = await still();
    const counts = [0, 1, 2].map((index) => shapesOf(view, index).paths.length);
    expect(counts).toEqual([12, 12, 12]);
    expect([0, 1, 2].map((index) => shapesOf(view, index).fills[0])).toEqual([
      CYAN_HEX,
      PURPLE_HEX,
      "#f59e0b",
    ]);
  });

  it("leaves every wedge unoutlined until one is asked for", async () => {
    const view = await still();
    const shape = shapesOf(view, 0);
    expect(shape.strokes.every((stroke) => stroke === null)).toBe(true);
    expect(shape.rounded).toBe(0);
  });

  it("grows every ring out of the hole on its own ruler", async () => {
    const view = await still();
    const { inner, outer } = middle(view);
    const usable = outer - inner;
    const rulers = [
      [0, figuresOf(WORKFLOW, (row) => row.autonomous)],
      [1, figuresOf(WORKFLOW, (row) => row.assisted)],
      [2, figuresOf(WORKFLOW, (row) => row.manual)],
    ] as [number, number[]][];
    for (const [index, figures] of rulers) {
      const shape = shapesOf(view, index);
      expect(shape.paths.length).toBe(WORKFLOW.length);
      // No ring sits on top of another: every band starts at the hole's edge, whether it was
      // asked to pile or was left to stand on the ruler the tallest figure sets.
      const starts = shape.paths.map((path) => Math.min(...arcRadii(path)));
      expect(Math.max(...starts)).toBeCloseTo(inner, 0);
      const ruler =
        index === 0
          ? pileScaleOf(usable, highestTotal(WORKFLOW), 3)
          : sharedScaleOf(usable, niceMaxOf(highestAnswer(WORKFLOW), 4));
      expect(perFigure(view, index, figures)).toBeCloseTo(ruler, 2);
    }
    // The ring in front is measured against the busiest sector, so it reaches furthest.
    expect(perFigure(view, 0, rulers[0][1])).toBeGreaterThan(perFigure(view, 1, rulers[1][1]));
    expect(wedgeReport(view)).toContain("inside the outer ring");
  });

  it("piles the ring that was asked and leaves the other two to the kit's own answer", async () => {
    const view = await still();
    const { outer } = middle(view);
    const slot = slotSpanOf(WORKFLOW.length, outer);
    const widest = [0, 1, 2].map((index) =>
      Math.max(...shapesOf(view, index).paths.map((path) => wedgeSpan(view, path))),
    );
    // The mode is read per ring as well as per chart: the first ring was told to pile and owns
    // its whole sector, the two behind were never told and take a third of it each.
    expect(widest[0]).toBeCloseTo(slot, 2);
    expect(widest[1]).toBeCloseTo(slot / 3, 2);
    expect(widest[2]).toBeCloseTo(slot / 3, 2);
    expect(wedgeReport(view)).toContain("3 rings of wedges");
  });

  it("splits each sector between the rings the moment they are set side by side", async () => {
    const view = await still();
    const { inner, outer } = middle(view);
    choose(view, "mode", "group");
    await settle();
    const slot = slotSpanOf(WORKFLOW.length, outer);
    const ruler = sharedScaleOf(outer - inner, niceMaxOf(highestAnswer(WORKFLOW), 4));
    const rulers = [
      perFigure(view, 0, figuresOf(WORKFLOW, (row) => row.autonomous)),
      perFigure(view, 1, figuresOf(WORKFLOW, (row) => row.assisted)),
      perFigure(view, 2, figuresOf(WORKFLOW, (row) => row.manual)),
    ];
    for (const [index, each] of rulers.entries()) {
      const spans = shapesOf(view, index).paths.map((path) => wedgeSpan(view, path));
      expect(Math.max(...spans)).toBeCloseTo(slot / 3, 2);
      // Side by side, all three rings are measured on one ruler at once.
      expect(each).toBeCloseTo(ruler, 2);
    }
  });

  it("asks the kit's own question when the asking is moved to the last ring", async () => {
    const view = await still();
    const { outer } = middle(view);
    const slot = slotSpanOf(WORKFLOW.length, outer);
    const piled = Math.max(
      ...shapesOf(view, 0).paths.map((path) => wedgeSpan(view, path)),
    );
    expect(piled).toBeCloseTo(slot, 2);
    flip(view, "lastAsk");
    await settle();
    // The mode was asked of the third ring. The chart reads it off the first and never hears
    // the ask, so it falls back to its own answer: three wedges sharing each sector.
    expect(
      Math.max(...shapesOf(view, 0).paths.map((path) => wedgeSpan(view, path))),
    ).toBeCloseTo(slot / 3, 2);
  });

  it("keeps the grid in one shared layer, with rings, spokes and no ring labels", async () => {
    const view = await still();
    expect(stage(view).querySelectorAll(GRID_LAYER_SELECTOR).length).toBe(1);
    const seen = grid(view);
    expect(seen.rings.length).toBe(3);
    expect(seen.spokes.length).toBe(12);
    expect(seen.ringTicks).toEqual([]);
    expect(seen.circular).toBe(true);
    expect(gridReport(view)).toContain("3 rings");
    expect(gridReport(view)).toContain("no ring labels");
  });

  it("divides the outer ring evenly, and lets the hole swallow the innermost", async () => {
    const view = await still();
    const { outer } = middle(view);
    expect(outer).toBeGreaterThan(100);
    const radii = grid(view).rings.map((ring) => arcRadii(ring)[0] ?? 0);
    expect(radii[0]).toBeCloseTo((outer * 2) / 4, -1);
    expect(radii[radii.length - 1]).toBeCloseTo(outer, -1);
    expect(grid(view).rings.length).toBe(visibleRingsOf(4, 0.45, outer));
  });

  it("starts the spokes at the hole's edge and fades them against the rings", async () => {
    const view = await still();
    const { inner } = middle(view);
    expect(inner).toBeGreaterThan(30);
    const outer = grid(view).rings[grid(view).rings.length - 1];
    expect(attribute(outer, "stroke")).toBe("#e5e7eb");
    expect(attribute(outer, "opacity")).toBe("1");
    expect(attribute(outer, "stroke-dasharray")).toBe("");
    expect(attribute(grid(view).spokes[0], "opacity")).toBe("0.55");
    expect(groupOpacity(groups(view)[0])).toBe("1");
    expect(gridReport(view)).toContain(
      `starting ${Math.round(inner)} px out from the middle`,
    );
  });

  it("names the rim from the first ring's rows, in their own order", async () => {
    const view = await still();
    const names = grid(view).sectorNames;
    expect(names.length).toBe(WORKFLOW.length);
    expect(names[0]).toBe(WORKFLOW[0].sector);
    expect(names[names.length - 1]).toBe(WORKFLOW[WORKFLOW.length - 1].sector);
    expect(labelReport(view)).toContain(`beginning with “${WORKFLOW[0].sector}”`);
  });

  it("stands the readout over the middle as HTML, quoting the rows", async () => {
    const view = await still();
    const seen = readout(view);
    expect(seen.present).toBe(true);
    expect(seen.insideImage).toBe(false);
    expect(seen.title).toBe(CENTER_TITLE);
    expect(seen.value).toBe(autonomousShare(WORKFLOW));
    expect(seen.subtitle).toBe(CENTER_SUBTITLE);
    // The kit floors the readout's box rather than letting a small hole shrink it away.
    expect(Number.parseFloat(seen.boxWidth)).toBe(160);
    expect(centerReport(view)).toContain(
      "standing over the chart rather than inside the image",
    );
  });

  it("gives every chip a patch of colour, because a polar chip asks for the fill", async () => {
    const view = await still();
    const chips = legendButtons(view);
    expect(chips.length).toBe(3);
    expect(chips.map((chip) => chip.getAttribute("aria-pressed"))).toEqual([
      "true",
      "true",
      "true",
    ]);
    expect(chips.map((chip) => chip.textContent?.trim())).toEqual([
      AUTONOMOUS_NAME,
      ASSISTED_NAME,
      MANUAL_NAME,
    ]);
    expect(legendReport(view)).toContain("a patch of fill");
    expect(legendReport(view)).toContain(CYAN_HEX);
  });

  it("raises no card before the pointer arrives", async () => {
    const view = await still();
    expect(card(view)).toBeNull();
    expect(pointerReport(view)).toContain("the pointer is not over the plot");
  });
});

// ── The hole ─────────────────────────────────────────────────────────────────

describe("the hole decides how much of the chart is drawn", () => {
  it("hands back the innermost ring when the hole is asked to go away", async () => {
    const view = await still();
    choose(view, "hole", "");
    await settle();
    expect(grid(view).rings.length).toBe(4);
    expect(middle(view).inner).toBeCloseTo(0, 3);
    const { outer } = middle(view);
    expect(Number.parseFloat(readout(view).boxWidth)).toBeCloseTo(
      outer * 0.55 * 1.9,
      0,
    );
  });

  it("takes a ring, and its number, when the hole grows past it", async () => {
    const view = await still();
    choose(view, "hole", "0.9");
    flip(view, "showTickLabels");
    await settle();
    const seen = grid(view);
    expect(seen.rings.length).toBe(1);
    expect(seen.ringTicks.length).toBe(1);
    const { inner } = middle(view);
    expect(inner).toBeGreaterThan(140);
    expect(readout(view).present).toBe(true);
    expect(Number.parseFloat(readout(view).boxWidth)).toBeCloseTo(inner * 1.9, 0);
  });

  it("asks for three rings and draws the two that clear the hole", async () => {
    const view = await still();
    choose(view, "rings", "3");
    await settle();
    const { outer } = middle(view);
    const seen = grid(view);
    expect(seen.rings.length).toBe(visibleRingsOf(3, 0.45, outer));
    expect(arcRadii(seen.rings[0])[0]).toBeCloseTo((outer * 2) / 3, 0);
  });
});

// ── The numbers beside the rings ─────────────────────────────────────────────

describe("the numbers beside the rings", () => {
  it("writes them only when the caller asks, and writes the ring's own value", async () => {
    const view = await still();
    flip(view, "showTickLabels");
    await settle();
    // Four rings were asked for; the one inside the hole is not drawn, and neither is its
    // number, so the labels are the top three of the kit's own even divisions.
    expect(grid(view).ringTicks).toEqual(ringTicksOf(80, 4).slice(1));
    expect(gridReport(view)).toContain("3 ring labels from 40 up to 80");
  });

  it("settles the outer ring by the busiest sector while the rings are piled", async () => {
    const view = await still();
    flip(view, "showTickLabels");
    await settle();
    const seen = grid(view);
    expect(Number(seen.ringTicks[seen.ringTicks.length - 1])).toBe(
      niceMaxOf(highestTotal(WORKFLOW), 4),
    );
  });

  it("settles it by the tallest single answer once the rings share the sectors", async () => {
    const view = await still();
    choose(view, "mode", "group");
    flip(view, "showTickLabels");
    await settle();
    // The pile folds a sector's figures together; standing side by side, the tallest single
    // figure is what the outer ring is settled by — and this data gives the same answer both
    // ways only because both round to the same even division.
    expect(grid(view).ringTicks).toEqual(
      ringTicksOf(niceMaxOf(highestAnswer(WORKFLOW), 4), 4).slice(1),
    );
    const { inner, outer } = middle(view);
    const ruler = sharedScaleOf(outer - inner, niceMaxOf(highestAnswer(WORKFLOW), 4));
    expect(perFigure(view, 0, figuresOf(WORKFLOW, (row) => row.autonomous))).toBeCloseTo(ruler, 2);
  });

  it("lets the caller name the outer ring", async () => {
    const view = await still();
    choose(view, "domainMax", "60");
    flip(view, "showTickLabels");
    await settle();
    const seen = grid(view);
    expect(seen.ringTicks[seen.ringTicks.length - 1]).toBe("60");
  });

  it("hands the writing to whoever supplies the formatter", async () => {
    const view = await still();
    flip(view, "showTickLabels");
    choose(view, "tickFormat", "runs");
    await settle();
    const labels = grid(view).ringTicks;
    expect(labels.length).toBe(3);
    expect(labels.every((label) => label.endsWith(" runs"))).toBe(true);
  });
});

// ── What cannot be drawn ─────────────────────────────────────────────────────

describe("what the engine does to figures it cannot draw", () => {
  it("leaves no wedge where an answer is missing and widens its neighbours", async () => {
    const view = await still();
    choose(view, "mode", "group");
    choose(view, "rows", "blank");
    await settle();
    const shapes = [0, 1, 2].map((index) => shapesOf(view, index));
    expect(shapes.map((shape) => shape.paths.length)).toEqual([6, 5, 6]);
    const spans = shapes[1].paths.map((path) => wedgeSpan(view, path));
    const wide = Math.max(...spans);
    const usual = spans.filter((each) => each < wide - 0.05);
    expect(wide).toBeGreaterThan(Math.max(...usual) * 1.35);
    expect(grid(view).sectorNames).toContain(BLANK_SECTOR);
    expect(wedgeReport(view)).toContain("“series-1” 5 wedges");
  });

  it("turns a figure below zero into a sliver rather than a refusal", async () => {
    const view = await still();
    choose(view, "rows", "negative");
    await settle();
    const shapes = [0, 1, 2].map((index) => shapesOf(view, index));
    expect(shapes.map((shape) => shape.paths.length)).toEqual([6, 6, 6]);
    expect(shapes[2].thin).toBeGreaterThanOrEqual(1);
    expect(shapes[0].thin).toBe(0);
    expect(stage(view).textContent).toContain(BELOW_ZERO_SECTOR);
  });

  it("draws a chart nobody answered, numbering the rim by the ring count", async () => {
    const view = await still();
    choose(view, "rows", "zero");
    flip(view, "showTickLabels");
    await settle();
    const shapes = [0, 1, 2].map((index) => shapesOf(view, index));
    expect(shapes.map((shape) => shape.thin)).toEqual([6, 6, 6]);
    expect(grid(view).spokes.length).toBe(6);
    expect(grid(view).sectorNames.length).toBe(6);
    expect(grid(view).ringTicks).toEqual(["2", "3", "4"]);
    expect(stage(view).textContent).not.toContain("No data");
  });

  it("draws nothing at all for a single sector, and says nothing either", async () => {
    const view = await still();
    choose(view, "rows", "lone");
    await settle();
    expect(groups(view).length).toBe(0);
    expect(stage(view).querySelector(GRID_LAYER_SELECTOR)).toBeNull();
    expect(readout(view).present).toBe(false);
    expect(stage(view).textContent).not.toContain("No data");
    expect(wedgeReport(view)).toContain("one sector is not a chart");
    expect(centerReport(view)).toContain("the chart never got as far as a polar space");
  });

  it("draws the smallest chart it will draw, and rings two corners as a line", async () => {
    const view = await still();
    choose(view, "rows", "two");
    await settle();
    const seen = grid(view);
    expect(seen.spokes.length).toBe(2);
    expect(seen.sectorNames).toEqual(TWO_WORKFLOW.map((row) => row.sector));
    expect(readout(view).value).toBe(autonomousShare(TWO_WORKFLOW));
    expect(shapesOf(view, 0).paths.length).toBe(2);
  });

  it("names the rim from the first ring while the rings behind it answer by position", async () => {
    const view = await still();
    choose(view, "rows", "extra");
    await settle();
    const seen = grid(view);
    expect(seen.spokes.length).toBe(7);
    expect(seen.sectorNames.length).toBe(7);
    expect(seen.sectorNames[6]).toBe(EXTRA_SECTOR);
    expect(seen.sectorNames).not.toContain(EXTRA_OTHERS_SECTOR);
    expect([0, 1, 2].map((index) => shapesOf(view, index).paths.length)).toEqual([
      7, 7, 7,
    ]);
  });
});

// ── The rim, the order and the colour ────────────────────────────────────────

describe("the rim, the order and the colour", () => {
  it("takes the names away on the first ring's say-so and leaves every spoke", async () => {
    const view = await still();
    flip(view, "showLabels");
    await settle();
    const seen = grid(view);
    expect(seen.sectorNames).toEqual([]);
    expect(seen.spokes.length).toBe(12);
    expect(labelReport(view)).toContain("the first ring asked for none");
  });

  it("turns the sectors so the busiest stands at twelve o'clock", async () => {
    const view = await still();
    choose(view, "sort", "desc");
    await settle();
    expect(heaviestSector(WORKFLOW)).toBe(HEAVIEST_SECTOR);
    expect(grid(view).sectorNames[0]).toBe(HEAVIEST_SECTOR);
  });

  it("answers a tone the theme has never heard of with the palette, per ring", async () => {
    const view = await still();
    choose(view, "colorMode", "periwinkle");
    await settle();
    expect([0, 1, 2].map((index) => shapesOf(view, index).fills[0])).toEqual([
      "#8b5cf6",
      "#60a5fa",
      "#34d399",
    ]);
  });

  it("gives corners and an outline to the one ring the chart asks", async () => {
    const view = await still();
    typeInto(view, "borderWidth", "2");
    typeInto(view, "segmentRadius", "6");
    await settle();
    const shapes = [0, 1, 2].map((index) => shapesOf(view, index));
    expect(shapes.map((shape) => shape.widths[0])).toEqual(["2", "2", "2"]);
    expect(shapes.map((shape) => shape.strokes[0])).toEqual([
      CYAN_HEX,
      PURPLE_HEX,
      "#f59e0b",
    ]);
    // The corner radius is one of the asks the chart reads off the first ring only.
    expect(shapes.map((shape) => shape.rounded)).toEqual([12, 0, 0]);
    expect(wedgeReport(view)).toContain("12 with rounded corners");
  });

  it("draws straight sides when the rings are asked to be polygonal", async () => {
    const view = await still();
    choose(view, "gridShape", "polygon");
    await settle();
    expect(grid(view).circular).toBe(false);
    expect(gridReport(view)).toContain("drawn with straight sides");
  });
});

// ── The readout ──────────────────────────────────────────────────────────────

describe("the centre readout", () => {
  it("prints the plain figure when the caller asks for a number", async () => {
    const view = await still();
    choose(view, "centerValue", "count");
    await settle();
    expect(readout(view).value).toBe(String(autonomousRuns(WORKFLOW)));
  });

  it("prints the same figure with the caller's words after it", async () => {
    const view = await still();
    choose(view, "centerValue", "formatted");
    await settle();
    expect(readout(view).value).toBe(centerRunsLabel(WORKFLOW));
  });

  it("drops the footnote when the caller does not want it", async () => {
    const view = await still();
    flip(view, "centerSubtitle");
    await settle();
    expect(readout(view).subtitle).toBe("");
    expect(centerReport(view)).toContain("with no footnote");
  });

  it("leaves no trace behind when it was never asked for", async () => {
    const view = await still();
    flip(view, "center");
    await settle();
    expect(stage(view).querySelector(CENTER_SELECTOR)).toBeNull();
    expect(centerReport(view)).toBe("no readout was asked for");
  });
});

// ── The pointer ──────────────────────────────────────────────────────────────

describe("the pointer", () => {
  it("raises a card naming the sector and listing every ring that answered", async () => {
    const view = await still();
    await aimAt(view, 0, 0);
    const up = card(view);
    expect(up).not.toBeNull();
    expect(up?.querySelector("div")?.textContent?.trim()).toBe(WORKFLOW[0].sector);
    const rows = Math.max(0, (up?.querySelectorAll("div").length ?? 1) - 1);
    expect(rows).toBe(3);
    expect(pointerReport(view)).toContain("the card is up naming");
    expect(pointerReport(view)).toContain("3 figures");
  });

  it("slides the hovered wedge out by the offset it was given", async () => {
    const view = await still();
    typeInto(view, "hoverOffset", "12");
    await settle();
    const armed = shapesOf(view, 0).reaches[0] ?? 0;
    await aimAt(view, 0, 0);
    const after = shapesOf(view, 0).reaches[0] ?? 0;
    expect(after).toBeGreaterThan(armed + 10);
  });

  it("brightens the hovered wedge with the filter the ring was given", async () => {
    const view = await still();
    typeInto(view, "hoverBrightness", "1.6");
    await settle();
    await aimAt(view, 0, 0);
    const filters = shapesOf(view, 0).filters.filter(
      (filter): filter is string => typeof filter === "string" && filter !== "",
    );
    expect(filters.length).toBe(1);
    expect(filters[0]).toContain("brightness(1.6)");
    expect(pointerReport(view)).toContain("1 wedge carrying");
  });

  it("steps every other ring back to the dimming the root was given", async () => {
    const view = await still();
    choose(view, "hoverDim", "0.25");
    await settle();
    await aimAt(view, 0, 0);
    expect(groupOpacity(groups(view)[0])).toBe("1");
    expect(groupOpacity(groups(view)[1])).toBe("0.25");
    expect(groupOpacity(groups(view)[2])).toBe("0.25");
    expect(pointerReport(view)).toContain("2 of 3 rings stepped back while it is up");
    expect(pointerReport(view)).toContain("leaving “series-0” at full opacity");
  });

  it("makes the readout say who is under the pointer, and for how much", async () => {
    const view = await still();
    await aimAt(view, 0, 0);
    expect(readout(view).title).toBe(AUTONOMOUS_NAME);
    expect(readout(view).value).toBe(String(WORKFLOW[0].autonomous ?? 0));
    expect(readout(view).subtitle).toBe(CENTER_SUBTITLE);
  });

  it("raises nothing when no card was asked for", async () => {
    const view = await still();
    flip(view, "popup");
    await settle();
    expect(card(view)).toBeNull();
    expect(pointerReport(view)).toContain("no card was asked for, and none is in the tree");
  });
});

// ── The painter, the loading state and the size ──────────────────────────────

describe("the painter, the loading state and the size", () => {
  it("keeps no shape in the document when the canvas painter is asked for", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    const node = plot(view);
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(node?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(groups(view).length).toBe(0);
    expect(stage(view).querySelector(GRID_LAYER_SELECTOR)).toBeNull();
    expect(legendButtons(view).length).toBe(3);
    expect(readout(view).present).toBe(true);
    expect(wedgeReport(view)).toContain("keeps no wedge in the document");
  });

  it("replaces the whole chart with the skeleton and leaves the readout behind", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).not.toBeNull();
    expect(plot(view)).toBeNull();
    expect(groups(view).length).toBe(0);
    expect(stage(view).querySelector(GRID_LAYER_SELECTOR)).toBeNull();
    expect(legendButtons(view).length).toBe(0);
    expect(readout(view).present).toBe(true);
    expect(wedgeReport(view)).toContain("hidden from the screen reader");
    expect(labelReport(view)).toContain("the skeleton took the names with it");
  });

  it("shrinks the rose when the chart is given a shorter box", async () => {
    const view = await still();
    const before = middle(view).outer;
    expect(before).toBeGreaterThan(100);
    typeInto(view, "height", "320");
    await settle();
    const after = middle(view).outer;
    expect(after).toBeLessThan(before);
    expect(frame(view).style.height).toBe("320px");
    expect(grid(view).spokes.length).toBe(12);
  });
});

// ── The entrance ─────────────────────────────────────────────────────────────

describe("the entrance", () => {
  it("grows the wedges out of the hole instead of revealing a finished chart", async () => {
    const view = await open();
    choose(view, "easing", "easeInQuart");
    await settle();
    choose(view, "rows", "six");
    await settle(1);
    const early = [0, 1, 2].map((index) => shapesOf(view, index));
    const notYet = early.reduce((sum, shape) => sum + shape.thin + shape.undrawn, 0);
    expect(notYet).toBe(early.reduce((sum, shape) => sum + shape.paths.length, 0));
    await settle(45);
    const later = [0, 1, 2].map((index) => shapesOf(view, index));
    expect(later.every((shape) => shape.thin === 0 && shape.undrawn === 0)).toBe(true);
  });
});
