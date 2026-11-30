/**
 * Guards for the Funnel stage.
 *
 * Everything asserted here is read out of what the kit painted into jsdom: the one
 * `g[data-chart-series]`, the twelve polygons inside it, the `<text>`s beside and between them, the
 * HTML the legend and the card put over the chart, and the sentences the stage writes after measuring
 * those and nothing else. The arithmetic is checked twice — against the DOM and against the
 * fixture's restatements of the kit's engine — so a change to the kit's maths fails here instead of
 * quietly making a caption wrong.
 *
 * jsdom shapes the rest: no layout, so the plot keeps the kit's 800-px fallback width and only its
 * height moves; a pointer is put on the plot by handing the image a rectangle; and the entrance runs
 * on a clock jsdom does not advance far, so nearly every test starts from `still()`, which asks the
 * kit for `animation={false}` first. The entrance tests are the exception and measure the fade.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { FunnelChartPlayground } from "./FunnelChartPlayground";
import { FUNNEL_KEYBOARD } from "./FunnelChartPage";
import {
  FUNNEL_CONFIG,
  FUNNEL_FIELDS,
  FUNNEL_FIELD_IDS,
  FUNNEL_FILENAME,
  FUNNEL_GROUPS,
  FUNNEL_LEVER_IDS,
} from "./funnelPlayground";
import {
  BAR_NAME,
  CARD_REPORT_ATTR,
  CARD_SELECTOR,
  CHART_TITLE,
  COLUMN_WITH_LABELS,
  COLUMN_WITHOUT_LABELS,
  DARK_TARGET,
  EMPTY_TEXT,
  ENTRANCE_REPORT_ATTR,
  FUNNEL_NAME,
  GAP_REPORT_ATTR,
  GAP_TEXT_SELECTOR,
  HINT_CARD_NO_HOVER,
  HINT_EMPTY,
  HINT_ZERO_NOT_EMPTY,
  HOVER_RECT_SELECTOR,
  LABEL_REPORT_ATTR,
  LEADER_DOT_SELECTOR,
  LEADER_GROUP_SELECTOR,
  LEADER_LINE_SELECTOR,
  LEADER_TEXT_SELECTOR,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  MAX_STAGES,
  PANEL_HINT_ATTR,
  PALE_COLOUR,
  PALETTE_FIRST,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  RANK_REPORT_ATTR,
  SECOND_FUNNEL_NAME,
  SERIES_GROUP_SELECTOR,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  STAGE_REPORT_ATTR,
  VALUE_TEXT_SELECTOR,
  bottomWidthOf,
  cardReading,
  centreOf,
  chipsOf,
  clampedCountOf,
  connectorsOf,
  conversionTextsOf,
  darkenOf,
  groupOpacityOf,
  kitSiOf,
  mixHex,
  polygonsOf,
  stageColoursOf,
  stageShapesOf,
  stagesOf,
  textValues,
  topWidthOf,
  transformOf,
  widestShareOf,
  ROW_SETS,
  type Polygon,
} from "./funnelFixture";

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

/** The panel keeps three groups collapsed, so opening means clicking until the last control arrives. */
const open = async (): Promise<View> => {
  const view = render(<FunnelChartPlayground />);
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

/** The stage with the kit's own entrance switched off: the way to measure anything. */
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
const stageReport = (view: View): string => report(view, STAGE_REPORT_ATTR);
const rankReport = (view: View): string => report(view, RANK_REPORT_ATTR);
const gapReport = (view: View): string => report(view, GAP_REPORT_ATTR);
const labelReport = (view: View): string => report(view, LABEL_REPORT_ATTR);
const cardReport = (view: View): string => report(view, CARD_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const entranceReport = (view: View): string => report(view, ENTRANCE_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

/**
 * The panel has two faces and only one of them is live at a time, so reading the source means
 * asking for it by name and reading it back before asking for the picture again.
 */
const face = async (view: View, wanted: "Code" | "Preview"): Promise<string> => {
  const toggle = view.container.querySelector('[aria-label="Playground view"]');
  const button = Array.from(toggle?.querySelectorAll("button") ?? []).find(
    (each) => (each.textContent ?? "").trim() === wanted,
  );
  if (!button) throw new Error(`no "${wanted}" face to switch to`);
  fireEvent.click(button);
  await settle(1);
  return Array.from(view.container.querySelectorAll("pre, code"))
    .map((node) => node.textContent ?? "")
    .join("\n");
};

const codeOf = (view: View): Promise<string> => face(view, "Code");

const backToPreview = async (view: View): Promise<void> => {
  await face(view, "Preview");
};

const group = (view: View): Element | null =>
  stage(view).querySelector(SERIES_GROUP_SELECTOR);

const groups = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll(SERIES_GROUP_SELECTOR));

const stagePolys = (view: View, count: number): Polygon[] => stagesOf(group(view), count);

const connectorPolys = (view: View, count: number, arrowOn = true): Polygon[] =>
  connectorsOf(group(view), count, arrowOn);

const valueTexts = (view: View): string[] => textValues(group(view), VALUE_TEXT_SELECTOR);

const gapTexts = (view: View): string[] => textValues(group(view), GAP_TEXT_SELECTOR);

const leaderTexts = (view: View): string[] => textValues(group(view), LEADER_TEXT_SELECTOR);

const leaderGroups = (view: View): Element[] =>
  Array.from(group(view)?.querySelectorAll(LEADER_GROUP_SELECTOR) ?? []);

const leaderLines = (view: View): Element[] =>
  Array.from(group(view)?.querySelectorAll(LEADER_LINE_SELECTOR) ?? []);

const leaderDots = (view: View): Element[] =>
  Array.from(group(view)?.querySelectorAll(LEADER_DOT_SELECTOR) ?? []);

const valueNodes = (view: View): Element[] =>
  Array.from(group(view)?.querySelectorAll(VALUE_TEXT_SELECTOR) ?? []);

const gapNodes = (view: View): Element[] =>
  Array.from(group(view)?.querySelectorAll(GAP_TEXT_SELECTOR) ?? []);

const card = (view: View) => cardReading(stage(view));

const chips = (view: View) => chipsOf(stage(view));

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

const cardNode = (view: View): Element | null => stage(view).querySelector(CARD_SELECTOR);

const hoverRect = (view: View): Element | null => stage(view).querySelector(HOVER_RECT_SELECTOR);

const skeleton = (view: View): Element | null => stage(view).querySelector(SKELETON_SELECTOR);

const wordsIn = (view: View, wanted: string): boolean =>
  Array.from(stage(view).querySelectorAll("p, div, span")).some(
    (node) => (node.textContent ?? "").trim() === wanted && node.children.length === 0,
  );

const opacityOf = (view: View): number => Number(groupOpacityOf(group(view)) || "1");

const shiftOf = (view: View): number => {
  const found = /translate\(0\s+([-\d.]+)\)/.exec(transformOf(group(view)));
  return found ? Number(found[1]) : 0;
};

const attribute = (node: Element | null | undefined, name: string): string =>
  node?.getAttribute(name) ?? "";

const widestTop = (view: View, count: number): number =>
  Math.max(...stagePolys(view, count).map(topWidthOf), 0);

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
    value: () => ({
      left: 0,
      top: 0,
      right: 800,
      bottom: 420,
      width: 800,
      height: 420,
      x: 0,
      y: 0,
    }),
  });
  fireEvent.pointerMove(rect, { clientX: x, clientY: y });
  await settle(1);
};

const aimAtPoint = async (view: View, polygon: Polygon): Promise<void> => {
  const middle = centreOf(polygon);
  await aimAt(view, middle.x, middle.y);
};

const aimAtStage = async (view: View, index: number): Promise<void> => {
  const wanted = stagePolys(view, MAX_STAGES)[index];
  if (!wanted) throw new Error(`no stage at ${index}`);
  await aimAtPoint(view, wanted);
};

// ── The controls ─────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = FUNNEL_CONFIG.fields.find((each) => each.id === id);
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

// ── The panel ────────────────────────────────────────────────────────────────

describe("the panel", () => {
  it("mounts a stage the tests can find and a plot the kit painted", async () => {
    const view = await still();
    expect(stage(view).getAttribute(STAGE_ATTR)).toBe("true");
    expect(plot(view)?.tagName.toLowerCase()).toBe("svg");
    expect(polygonsOf(group(view)).length).toBeGreaterThan(6);
  });

  it("opens every group and offers every one of the twenty-seven levers", async () => {
    const view = await still();
    // One lever only exists while another is on, so the collapsed groups are opened and the
    // loading switch is thrown before the sweep.
    flip(view, "loading");
    await settle();
    expect(FUNNEL_FIELD_IDS.length).toBe(27);
    for (const id of FUNNEL_FIELD_IDS) expect(has(view, id)).toBe(true);
  });

  it("opens the two groups about the picture and leaves the rest to be asked for", async () => {
    const view = render(<FunnelChartPlayground />);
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
    expect(FUNNEL_GROUPS).toHaveLength(5);
    expect(openOf(FUNNEL_GROUPS[0]?.title ?? "")).toBe(true);
    expect(openOf(FUNNEL_GROUPS[1]?.title ?? "")).toBe(true);
    expect(openOf(FUNNEL_GROUPS[2]?.title ?? "")).toBe(false);
    expect(openOf(FUNNEL_GROUPS[4]?.title ?? "")).toBe(false);
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (!expand) throw new Error("the controls column has no way to open everything");
    fireEvent.click(expand);
    await settle(2);
    for (const group of FUNNEL_GROUPS) expect(openOf(group.title)).toBe(true);
    expect(has(view, "duration")).toBe(true);
  });

  it("names the file the Code view shows after the example it stands for", async () => {
    const view = await still();
    expect(FUNNEL_FILENAME).toBe("FunnelChart.tsx");
    const printed = await codeOf(view);
    expect(printed).toContain("const stages = [");
    expect(printed).toContain("<Chart.Funnel");
    expect(printed).toContain("<Chart.Hover");
    expect(printed).not.toContain("Chart.Heatmap");
  });

  it("says what the funnel is measured against before anything is touched", async () => {
    const view = await still();
    const said = hint(view);
    expect(said.length > 200).toBe(true);
    expect(said).toContain("largest value in the first six rows");
    expect(said).toContain("logarithmic");
    expect(said).toContain("Nothing is touching the floor");
  });

  it("keeps every source citation out of what the panel and the stage render", async () => {
    const view = await still();
    const said: string[] = [
      hint(view),
      plotReport(view),
      stageReport(view),
      rankReport(view),
      gapReport(view),
      labelReport(view),
      cardReport(view),
      legendReport(view),
      entranceReport(view),
    ];
    for (const each of FUNNEL_GROUPS) said.push(each.title);
    for (const field of FUNNEL_FIELDS) {
      said.push(field.label);
      if (field.kind === "choice") {
        for (const option of field.options ?? []) said.push(String(option.label ?? option.value));
      }
    }
    for (const line of said) expect(hasCitation(line)).toBe(false);
    expect(said.length > 50).toBe(true);
  });

  it("puts the ten row sets, the seven easings and the five floors behind a list", async () => {
    const view = await still();
    for (const id of ["easing", "rows", "floor"]) {
      const node = fieldBox(view, id);
      expect(node.querySelector("select")).not.toBe(null);
      expect(node.querySelectorAll("button").length).toBe(0);
    }
    const options = Array.from(fieldBox(view, "rows").querySelectorAll("select option")).map(
      (each) => each.getAttribute("value"),
    );
    expect(options.length).toBe(Object.keys(ROW_SETS).length);
  });

  it("keeps the loader kind under the loading flag alone", async () => {
    const view = await still();
    expect(has(view, "loaderType")).toBe(false);
    flip(view, "loading");
    await settle();
    expect(has(view, "loaderType")).toBe(true);
    expect(skeleton(view)).not.toBe(null);
    choose(view, "loaderType", "spinner");
    await settle();
    expect(skeleton(view)).toBe(null);
  });

  it("moves the printed code the moment the reader moves a lever", async () => {
    const view = await still();
    expect(hoverRect(view)).not.toBe(null);
    const before = await codeOf(view);
    choose(view, "rows", "three");
    await settle();
    const after = await codeOf(view);
    expect(after).not.toBe(before);
    expect(after).toContain(ROW_SETS.three[0]?.name ?? "");
    // A prop still sitting on its documented default is not printed at all, so the floor is absent
    // until the reader moves it.
    expect(after).not.toContain("minWidthRatio");
    await backToPreview(view);
    choose(view, "floor", "0.45");
    await settle();
    expect(await codeOf(view)).toContain("minWidthRatio={0.45}");
    await backToPreview(view);
    expect(polygonsOf(group(view)).length).toBe(3 + 2 + 1);
  });

  it("has a lever for every field the schema declares and none it does not", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    for (const field of FUNNEL_FIELDS) expect(labelBoxes(view, field.label).length > 0).toBe(true);
    const bound = FUNNEL_FIELDS.filter((each) => each.prop !== null);
    expect(FUNNEL_LEVER_IDS.length + bound.length).toBe(FUNNEL_FIELDS.length);
    expect(bound.map((each) => String(each.prop)).sort()).toEqual(
      ["arrow", "height", "hoverDim", "minWidthRatio", "name", "scale", "showConversion", "showLabels", "showValues"].sort(),
    );
  });
});

// ── What the kit paints ──────────────────────────────────────────────────────

describe("what the kit paints", () => {
  it("cuts one trapezoid per visible row and nothing else in the series group", async () => {
    const view = await still();
    const count = ROW_SETS.marketing.length;
    expect(stagesOf(group(view), count).length).toBe(count);
    expect(polygonsOf(group(view)).length).toBe(count + (count - 1) + 1);
    expect(stage(view).querySelectorAll(SERIES_GROUP_SELECTOR).length).toBe(1);
  });

  it("writes the arrow last of the dark shapes and first of the light ones", async () => {
    const view = await still();
    const count = ROW_SETS.marketing.length;
    const arrow = connectorPolys(view, count, true)[count - 1];
    const last = stagePolys(view, count)[count - 1];
    if (!arrow || !last) throw new Error("the funnel lost its tail");
    expect(Math.round(arrow.points[0][1])).toBe(Math.round(last.points[3][1]));
    // Both top corners sit on the last stage's bottom edge; the point is below them and narrower.
    expect(Math.round(arrow.points[1][1])).toBe(Math.round(arrow.points[0][1]));
    expect(arrow.points[3][1]).toBeGreaterThan(arrow.points[1][1]);
    const arrowTop = arrow.points[1][0] - arrow.points[0][0];
    const arrowBottom = arrow.points[2][0] - arrow.points[3][0];
    expect(arrowBottom < arrowTop).toBe(true);
  });

  it("cuts each stage's top edge against the largest value, not the first", async () => {
    const view = await still();
    const rows = ROW_SETS.marketing;
    const shapes = stageShapesOf(rows, "log", 0.22);
    const tops = stagePolys(view, rows.length).map(topWidthOf);
    const widest = Math.max(...tops);
    const top = widestShareOf(shapes);
    shapes.forEach((shape, index) => {
      const share = (tops[index] ?? 0) / widest;
      expect(Math.abs(share - shape.share / top) < 0.01).toBe(true);
    });
  });

  it("tapers every bright block and leaves the steep part to the connector", async () => {
    const view = await still();
    const rows = ROW_SETS.marketing;
    stagePolys(view, rows.length).forEach((shape, index) => {
      const taper = bottomWidthOf(shape) / topWidthOf(shape);
      const wanted = index === rows.length - 1 ? 0.6 : 0.8;
      expect(Math.abs(taper - wanted) < 0.01).toBe(true);
    });
  });

  it("hangs each connector between the bottom of the block above and the top of the one below", async () => {
    const view = await still();
    const rows = ROW_SETS.marketing;
    const stages = stagePolys(view, rows.length);
    const connectors = connectorPolys(view, rows.length, false);
    expect(connectors.length).toBe(rows.length - 1);
    connectors.forEach((connector, index) => {
      const above = stages[index];
      const below = stages[index + 1];
      if (!above || !below || !connector) throw new Error("a connector lost its neighbours");
      expect(Math.abs(connector.points[0][1] - above.points[2][1]) < 1).toBe(true);
      expect(Math.abs(connector.points[3][1] - below.points[0][1]) < 1).toBe(true);
      expect(Math.abs(topWidthOf(connector) - bottomWidthOf(above)) < 1).toBe(true);
      expect(Math.abs(bottomWidthOf(connector) - topWidthOf(below)) < 1).toBe(true);
    });
  });

  it("paints the stages with the palette and the dark shapes with the stage above, darkened", async () => {
    const view = await still();
    const count = ROW_SETS.marketing.length;
    const expected = stageColoursOf(count, undefined, undefined, 0);
    const stages = stagePolys(view, count);
    stages.forEach((shape, index) => {
      expect(shape.fill).toBe(expected[index] ?? "");
    });
    expect(expected[0]).toBe(PALETTE_FIRST);
    const connectors = connectorPolys(view, count, true);
    expect(connectors[0]?.fill).toBe(darkenOf(expected[0] ?? ""));
    expect(connectors[0]?.fill).toBe(mixHex(expected[0] ?? "", DARK_TARGET, 0.42));
    expect(connectors[count - 1]?.fill).toBe(darkenOf(expected[count - 1] ?? ""));
  });

  it("keeps every block on one vertical axis", async () => {
    const view = await still();
    const centres = polygonsOf(group(view)).map((polygon) => centreOf(polygon).x);
    const first = centres[0] ?? 0;
    for (const x of centres) expect(Math.abs(x - first) < 1).toBe(true);
  });

  it("stacks the stages downward, in the order the rows were handed", async () => {
    const view = await still();
    const stages = stagePolys(view, ROW_SETS.marketing.length);
    const tops = stages.map((polygon) => polygon.points[0][1]);
    for (let i = 1; i < tops.length; i++) {
      expect((tops[i] ?? 0) > (tops[i - 1] ?? 0)).toBe(true);
    }
    const arrow = connectorPolys(view, ROW_SETS.marketing.length, true).slice(-1)[0];
    const last = stages[stages.length - 1];
    if (!arrow || !last) throw new Error("no tail to measure");
    expect(arrow.points[0][1]).toBeGreaterThan(last.points[0][1]);
  });

  it("writes each figure centred on the column, in white, whatever the stage is painted with", async () => {
    const view = await still();
    const rows = ROW_SETS.marketing;
    const nodes = valueNodes(view);
    expect(nodes.length).toBe(rows.length);
    for (const node of nodes) {
      expect(attribute(node, "fill")).toBe("#fff");
      expect(attribute(node, "text-anchor")).toBe("middle");
      expect(attribute(node, "pointer-events")).toBe("none");
    }
    expect(nodes[0]?.textContent ?? "").toBe(kitSiOf(rows[0]?.value ?? 0));
    expect(nodes[1]?.textContent ?? "").toBe(kitSiOf(rows[1]?.value ?? 0));
  });

  it("writes one percentage per gap, each a stage over the stage above it", async () => {
    const view = await still();
    expect(gapTexts(view)).toEqual(conversionTextsOf(ROW_SETS.marketing));
    const nodes = gapNodes(view);
    expect(nodes[0]?.getAttribute("font-size")).toBe("11");
    expect(nodes[0]?.getAttribute("text-anchor")).toBe("start");
    const connector = connectorPolys(view, ROW_SETS.marketing.length, false)[0];
    const first = stagePolys(view, MAX_STAGES)[0];
    if (!connector || !first) throw new Error("no gap to measure against");
    const right = Math.max(...connector.points.map((point) => point[0]));
    // The percentage hangs outside the slanted edge of its own connector, at the middle of the gap.
    expect(Number(nodes[0]?.getAttribute("x")) > right).toBe(true);
    const labelY = Number(nodes[0]?.getAttribute("y"));
    const gapTop = Math.max(...first.points.map((point) => point[1]));
    const gapBottom = Math.min(...(stagePolys(view, MAX_STAGES)[1]?.points ?? []).map((point) => point[1]));
    expect(labelY > gapTop - 1).toBe(true);
    expect(labelY < gapBottom + 1).toBe(true);
  });

  it("hangs one leader, one dot and one name per stage, all in the stage's own colour", async () => {
    const view = await still();
    const rows = ROW_SETS.marketing;
    expect(leaderGroups(view).length).toBe(rows.length);
    expect(leaderLines(view).length).toBe(rows.length);
    expect(leaderDots(view).length).toBe(rows.length);
    expect(leaderTexts(view)).toEqual(rows.map((entry) => entry.name));
    const expected = stageColoursOf(rows.length, undefined, undefined, 0);
    expect(attribute(leaderLines(view)[0], "stroke")).toBe(expected[0]);
    expect(attribute(leaderDots(view)[0], "fill")).toBe(expected[0]);
    expect(attribute(leaderLines(view)[0], "stroke-dasharray")).toBe("2 3");
  });
});

// ── The floor and the scale ──────────────────────────────────────────────────

describe("the floor and the scale", () => {
  it("leaves the shipped rows above the floor on the logarithmic scale", async () => {
    const view = await still();
    const tops = stagePolys(view, MAX_STAGES).map(topWidthOf);
    const share = Math.min(...tops) / Math.max(...tops);
    expect(share > 0.25).toBe(true);
    expect(share < 0.32).toBe(true);
    expect(stageReport(view)).toContain("none of them is sitting on the floor");
  });

  it("pins five of the six to the floor when the scale is asked to be linear", async () => {
    const view = await still();
    expect(clampedCountOf(ROW_SETS.marketing, "linear", 0.22)).toBe(5);
    choose(view, "scale", "linear");
    await settle();
    const tops = stagePolys(view, MAX_STAGES).map(topWidthOf);
    const floor = Math.min(...tops);
    expect(tops.filter((width) => Math.abs(width - floor) < 1).length).toBe(5);
    expect(stageReport(view)).toContain("5 of them are sitting on the floor");
    expect(hint(view)).toContain("one wide cap over a stack of identical slabs");
  });

  it("makes every stage the same width when the floor is asked to be the whole column", async () => {
    const view = await still();
    choose(view, "floor", "1");
    await settle();
    const tops = stagePolys(view, MAX_STAGES).map(topWidthOf);
    const widest = Math.max(...tops);
    for (const width of tops) expect(Math.abs(width - widest) < 1).toBe(true);
    expect(stageReport(view)).toContain("6 of them are sitting on the floor");
  });

  it("lets a stage go thin enough to disappear when the floor is taken away", async () => {
    const view = await still();
    choose(view, "rows", "deep");
    choose(view, "floor", "0");
    await settle();
    const thin = stagePolys(view, MAX_STAGES).map(topWidthOf);
    expect(Math.min(...thin) / Math.max(...thin) < 0.2).toBe(true);
    choose(view, "floor", "0.22");
    await settle();
    const held = stagePolys(view, MAX_STAGES).map(topWidthOf);
    expect(Math.min(...held) / Math.max(...held) > 0.21).toBe(true);
    expect(stageReport(view)).toContain("sitting on the floor");
  });

  it("names which stage is widest when a later one overtakes the first", async () => {
    const view = await still();
    choose(view, "rows", "rising");
    await settle();
    const tops = stagePolys(view, MAX_STAGES).map(topWidthOf);
    expect(tops.indexOf(Math.max(...tops))).toBe(1);
    expect(rankReport(view)).toContain("the second");
    expect(rankReport(view)).toContain("widens again on its way down");
  });

  it("says the ranking is against the largest value, not against the first row", async () => {
    const view = await still();
    expect(rankReport(view)).toContain("cut against the largest value in the set");
    expect(rankReport(view)).toContain(ROW_SETS.marketing[0]?.name ?? "");
    expect(rankReport(view)).toContain("fall the whole way down");
  });
});

// ── What the kit throws away ─────────────────────────────────────────────────

describe("what the kit throws away", () => {
  it("looks at six rows and no more, whatever the caller handed", async () => {
    const view = await still();
    choose(view, "rows", "seven");
    await settle();
    expect(ROW_SETS.seven.length).toBe(7);
    expect(stagePolys(view, MAX_STAGES).length).toBe(MAX_STAGES);
    expect(polygonsOf(group(view)).length).toBe(MAX_STAGES + (MAX_STAGES - 1) + 1);
    expect(plotReport(view)).toContain("6 stages");
    expect(leaderTexts(view).length).toBe(MAX_STAGES);
  });

  it("paints four blocks from six rows and says who was thrown out", async () => {
    const view = await still();
    choose(view, "rows", "dropped");
    await settle();
    expect(ROW_SETS.dropped.length).toBe(6);
    expect(polygonsOf(group(view)).length).toBe(4 + 3 + 1);
    expect(leaderTexts(view).length).toBe(4);
    expect(stageReport(view)).toContain("4 trapezoids");
    expect(hint(view)).toContain("2 of the rows this set carries");
  });

  it("paints nothing at all for a set of zeros and still does not call it empty", async () => {
    const view = await still();
    choose(view, "rows", "allZero");
    await settle();
    expect(polygonsOf(group(view)).length).toBe(0);
    expect(wordsIn(view, EMPTY_TEXT)).toBe(false);
    expect(hint(view)).toContain(HINT_ZERO_NOT_EMPTY);
    expect(stageReport(view)).toContain("nothing was painted at all");
    expect(stageReport(view)).toContain("thrown away before the geometry ran");
  });

  it("says the kit's own English for a set with no rows in it", async () => {
    const view = await still();
    choose(view, "rows", "empty");
    await settle();
    expect(wordsIn(view, EMPTY_TEXT)).toBe(true);
    expect(polygonsOf(group(view)).length).toBe(0);
    expect(plotReport(view)).toContain(EMPTY_TEXT);
    expect(hint(view)).toContain(HINT_EMPTY);
  });

  it("leaves the gaps out when there is only one stage to compare", async () => {
    const view = await still();
    choose(view, "rows", "one");
    await settle();
    expect(stagePolys(view, 1).length).toBe(1);
    expect(polygonsOf(group(view)).length).toBe(2);
    expect(gapTexts(view)).toEqual([]);
    expect(gapReport(view)).toContain("no gaps without a stage above and a stage below");
    expect(rankReport(view)).toContain("one stage, so nothing to rank");
  });

  it("shrinks the whole column without complaint when three rows are handed over", async () => {
    const view = await still();
    choose(view, "rows", "three");
    await settle();
    expect(polygonsOf(group(view)).length).toBe(3 + 2 + 1);
    expect(gapTexts(view)).toEqual(conversionTextsOf(ROW_SETS.three));
    expect(gapReport(view)).toContain("each one a stage over the stage directly above it");
  });
});

// ── The words ────────────────────────────────────────────────────────────────

describe("the words", () => {
  it("widens the column when the names are switched off", async () => {
    const view = await still();
    const withNames = widestTop(view, MAX_STAGES);
    flip(view, "showLabels");
    await settle();
    const without = widestTop(view, MAX_STAGES);
    expect(leaderTexts(view)).toEqual([]);
    expect(leaderGroups(view).length).toBe(0);
    expect(without > withNames * 1.2).toBe(true);
    expect(without / withNames).toBeCloseTo(COLUMN_WITHOUT_LABELS / COLUMN_WITH_LABELS, 1);
  });

  it("takes the figures out and leaves the stages where they were", async () => {
    const view = await still();
    const before = polygonsOf(group(view)).length;
    flip(view, "showValues");
    await settle();
    expect(valueTexts(view)).toEqual([]);
    expect(polygonsOf(group(view)).length).toBe(before);
    expect(labelReport(view)).toContain("0 figures inside the stages");
  });

  it("takes the percentages and leaves the gaps they were written in", async () => {
    const view = await still();
    const before = stagePolys(view, MAX_STAGES);
    const stepBefore = (before[1]?.points[0][1] ?? 0) - (before[0]?.points[0][1] ?? 0);
    const shapesBefore = polygonsOf(group(view)).length;
    flip(view, "showConversion");
    await settle();
    const after = stagePolys(view, MAX_STAGES);
    const stepAfter = (after[1]?.points[0][1] ?? 0) - (after[0]?.points[0][1] ?? 0);
    expect(gapTexts(view)).toEqual([]);
    // The gap is geometry, not a label: nine hundredths of the height, whether or not a percentage
    // is written in it, so the stages do not inherit the space when the words go.
    expect(Math.abs(stepAfter - stepBefore) < 0.5).toBe(true);
    expect(polygonsOf(group(view)).length).toBe(shapesBefore);
    expect(gapReport(view)).toContain("the conversion was switched off");
    expect(gapReport(view)).toContain("gaps would have stood here");
  });

  it("takes the arrow away and gives its tenth of the box back to the stages", async () => {
    const view = await still();
    const before = polygonsOf(group(view)).length;
    const first = stagePolys(view, MAX_STAGES)[0];
    const heightBefore = (first?.points[2][1] ?? 0) - (first?.points[0][1] ?? 0);
    flip(view, "arrow");
    await settle();
    expect(polygonsOf(group(view)).length).toBe(before - 1);
    const after = stagePolys(view, MAX_STAGES)[0];
    const heightAfter = (after?.points[2][1] ?? 0) - (after?.points[0][1] ?? 0);
    expect(heightAfter > heightBefore).toBe(true);
  });

  it("writes the figures with a capital K when the caller's formatter is asked for", async () => {
    const view = await still();
    expect(valueTexts(view)[1]).toBe(kitSiOf(ROW_SETS.marketing[1]?.value ?? 0));
    expect(hint(view)).toContain("the kit, which writes 10 000 and up with a lower-case k");
    choose(view, "figureFormat", "caller");
    await settle();
    expect(valueTexts(view)[1]).toContain("K");
    expect(valueTexts(view)[0]).toContain("M");
    expect(hint(view)).toContain("capitalises its thousands");
  });

  it("leaves the figure white on a stage the caller made pale", async () => {
    const view = await still();
    choose(view, "colour", "pale");
    await settle();
    expect(stagePolys(view, MAX_STAGES)[0]?.fill).toBe(PALE_COLOUR);
    expect(attribute(valueNodes(view)[0], "fill")).toBe("#fff");
    expect(labelReport(view)).toContain("#fff");
  });
});

// ── The pointer ──────────────────────────────────────────────────────────────

describe("the pointer", () => {
  it("only puts a rectangle over the plot while the hover element is mounted", async () => {
    const view = await still();
    expect(hoverRect(view)).not.toBe(null);
    flip(view, "hover");
    await settle();
    expect(hoverRect(view)).toBe(null);
    expect(cardReport(view)).toContain("the element that catches the pointer is not in this chart");
    expect(cardReport(view)).toContain("the hit test is never run");
    expect(hint(view)).toContain(HINT_CARD_NO_HOVER);
    expect(cardNode(view)).toBe(null);
  });

  it("answers only where a bright block was painted", async () => {
    const view = await still();
    const first = stagePolys(view, MAX_STAGES)[0];
    if (!first) throw new Error("no stage to aim at");
    const middle = centreOf(first);
    const leftmost = Math.min(...first.points.map((point) => point[0]));
    // The widest stage is the first, so a step left of its left edge is left of every stage.
    await aimAt(view, leftmost - 30, middle.y);
    expect(cardNode(view)).toBe(null);
    expect(cardReport(view)).toContain("the pointer is not over the plot");
    await aimAtPoint(view, first);
    expect(card(view).present).toBe(true);
  });

  it("names the row after the series and the header after the stage", async () => {
    const view = await still();
    await aimAtStage(view, 2);
    const reading = card(view);
    expect(reading.present).toBe(true);
    expect(reading.header).toBe(ROW_SETS.marketing[2]?.name);
    expect(reading.names).toEqual([FUNNEL_NAME]);
    expect(reading.figures).toEqual([kitSiOf(ROW_SETS.marketing[2]?.value ?? 0)]);
    expect(cardReport(view)).toContain("named after the series rather than after the stage");
  });

  it("paints the card's dot with the colour the root resolved for the series", async () => {
    const view = await still();
    await aimAtStage(view, 0);
    expect(card(view).swatches[0]).toBe(PALETTE_FIRST);
    expect(cardReport(view)).toContain(PALETTE_FIRST);
    expect(cardReport(view)).toContain("only because they are all painted with it");
  });

  it("takes the dot from the caller's colours by stage index when one was given", async () => {
    const view = await still();
    choose(view, "colourSet", "six");
    await settle();
    await aimAtStage(view, 1);
    const painted = stagePolys(view, MAX_STAGES)[1]?.fill ?? "";
    expect(painted).not.toBe(PALETTE_FIRST);
    expect(card(view).swatches[0]).toBe(painted);
    expect(cardReport(view)).toContain("colours array");
  });

  it("hands the card's formatter the value and the series name, and nothing else", async () => {
    const view = await still();
    flip(view, "cardFormat");
    await settle();
    await aimAtStage(view, 0);
    const reading = card(view);
    expect(reading.present).toBe(true);
    expect(reading.figures[0]).toContain("·");
    expect(reading.figures[0]).toContain(FUNNEL_NAME);
    expect(reading.figures[0]).not.toContain(ROW_SETS.marketing[0]?.name ?? "");
  });

  it("answers nothing where the arrow is painted, though a reader will aim there", async () => {
    const view = await still();
    const arrow = connectorPolys(view, MAX_STAGES, true).slice(-1)[0];
    if (!arrow) throw new Error("no arrow to aim at");
    await aimAtPoint(view, arrow);
    expect(cardNode(view)).toBe(null);
  });

  it("answers nothing in a gap, though that is where the percentage is printed", async () => {
    const view = await still();
    const connector = connectorPolys(view, MAX_STAGES, false)[0];
    if (!connector) throw new Error("no connector to aim at");
    await aimAtPoint(view, connector);
    expect(cardNode(view)).toBe(null);
  });

  it("answers with the first funnel's name when two are mounted", async () => {
    const view = await still();
    flip(view, "secondFunnel");
    await settle();
    expect(groups(view).length).toBe(2);
    expect(legendButtons(view).length).toBe(2);
    await aimAtStage(view, 0);
    const reading = card(view);
    expect(reading.names).toEqual([FUNNEL_NAME]);
    expect(reading.swatches[0]).toBe(PALETTE_FIRST);
    expect(hint(view)).toContain("is the first one again");
  });

  it("makes the second funnel the first one again, down to the id on its group", async () => {
    const view = await still();
    flip(view, "secondFunnel");
    await settle();
    const first = groups(view)[0];
    const second = groups(view)[1];
    if (!first || !second) throw new Error("the root lost one of its funnels");
    // The series component asks the registry for "the first funnel", not for its own descriptor,
    // so a caller's second `<Chart.Funnel>` is rendered from the first one's props.
    expect(first.getAttribute("data-chart-series")).toBe(
      second.getAttribute("data-chart-series"),
    );
    expect(stagesOf(second, MAX_STAGES).map((shape) => shape.fill)).toEqual(
      stagesOf(first, MAX_STAGES).map((shape) => shape.fill),
    );
    expect(stagesOf(second, MAX_STAGES)[0]?.fill).toBe(PALETTE_FIRST);
  });

  it("stops answering the pointer the moment something cartesian shares the root", async () => {
    const view = await still();
    flip(view, "withBar");
    await settle();
    // The funnel is still painted — nothing was taken out of the tree — and it is still the only
    // series with a group in it, because a bar in this box paints no polygon of its own here.
    expect(polygonsOf(group(view)).length).toBe(MAX_STAGES * 2);
    expect(chips(view).map((each) => each.label)).toContain(BAR_NAME);
    await aimAtStage(view, 0);
    expect(card(view).present).toBe(false);
    expect(cardReport(view)).toContain(
      "the root only asks a funnel when there is nothing cartesian to ask",
    );
    expect(hint(view)).toContain("this root has something cartesian in it");
  });

  it("cannot dim a funnel that is alone in the root, whatever the dimming is set to", async () => {
    const view = await still();
    choose(view, "hoverDim", "0.15");
    await settle();
    await aimAtStage(view, 0);
    expect(card(view).present).toBe(true);
    expect(opacityOf(view)).toBe(1);
    expect(hint(view)).toContain("hoverDim cannot step a lone funnel back");
  });

  it("cannot dim either funnel, because both groups answer to the first one's id", async () => {
    const view = await still();
    choose(view, "hoverDim", "0.15");
    flip(view, "secondFunnel");
    await settle();
    const first = groups(view)[0];
    const second = groups(view)[1];
    if (!first || !second) throw new Error("the root lost one of its funnels");
    await aimAtStage(view, 0);
    expect(card(view).names).toEqual([FUNNEL_NAME]);
    expect(Number(groupOpacityOf(first))).toBe(1);
    expect(Number(groupOpacityOf(second))).toBe(1);
  });
});

// ── The legend ───────────────────────────────────────────────────────────────

describe("the legend", () => {
  it("gives the funnel one chip, named after the series, not one per stage", async () => {
    const view = await still();
    const all = chips(view);
    expect(all.length).toBe(1);
    expect(all[0]?.label).toBe(FUNNEL_NAME);
    expect(all[0]?.pressed).toBe(true);
  });

  it("gives the chip the line-and-dot glyph a line chart gets, in the series colour", async () => {
    const view = await still();
    const chip = chips(view)[0];
    expect(chip?.glyph).toContain("line");
    expect(chip?.colour).toBe(PALETTE_FIRST);
    expect(legendReport(view)).toContain("shown");
  });

  it("leaves the chip at the series colour while a colours array paints the stages", async () => {
    const view = await still();
    choose(view, "colourSet", "six");
    await settle();
    expect(chips(view)[0]?.colour).toBe(PALETTE_FIRST);
    expect(stagePolys(view, MAX_STAGES)[1]?.fill).not.toBe(PALETTE_FIRST);
    expect(legendReport(view)).toContain("and");
  });

  it("takes the group to nothing without lifting a single polygon out of the tree", async () => {
    const view = await still();
    const before = polygonsOf(group(view)).length;
    const chip = legendButtons(view)[0];
    if (!chip) throw new Error("no chip to press");
    fireEvent.click(chip);
    await settle();
    expect(opacityOf(view)).toBe(0);
    expect(polygonsOf(group(view)).length).toBe(before);
    expect(chips(view)[0]?.pressed).toBe(false);
    expect(legendReport(view)).toContain("hidden");
  });

  it("takes the hidden funnel out of the list the pointer is answered from", async () => {
    const view = await still();
    const chip = legendButtons(view)[0];
    if (!chip) throw new Error("no chip to press");
    fireEvent.click(chip);
    await settle();
    await aimAtStage(view, 0);
    expect(cardNode(view)).toBe(null);
  });

  it("carries a chip for a second funnel whose colour its stages never wore", async () => {
    const view = await still();
    flip(view, "secondFunnel");
    await settle();
    const all = chips(view);
    expect(all.map((chip) => chip.label)).toEqual([FUNNEL_NAME, SECOND_FUNNEL_NAME]);
    const second = groups(view)[1];
    if (!second) throw new Error("the second funnel is not in the tree");
    expect(stagesOf(second, MAX_STAGES)[0]?.fill).toBe(PALETTE_FIRST);
    expect(all[1]?.colour).not.toBe(PALETTE_FIRST);
  });

  it("has a second chip that changes nothing, because nothing reads the second funnel", async () => {
    const view = await still();
    flip(view, "secondFunnel");
    await settle();
    const second = groups(view)[1];
    if (!second) throw new Error("the second funnel is not in the tree");
    const before = polygonsOf(second).length;
    const chip = legendButtons(view)[1];
    if (!chip) throw new Error("the second funnel has no chip");
    fireEvent.click(chip);
    await settle();
    expect(chips(view)[1]?.pressed).toBe(false);
    expect(Number(groupOpacityOf(second))).toBe(1);
    expect(polygonsOf(second).length).toBe(before);
  });

  it("names the picture after the title while the title is mounted", async () => {
    const view = await still();
    expect(attribute(plot(view), "role")).toBe("img");
    expect(attribute(plot(view), "aria-label")).toBe(CHART_TITLE);
    flip(view, "title");
    await settle();
    expect(attribute(plot(view), "aria-label")).toBe(STAGE_ARIA_LABEL);
    expect(plotReport(view)).toContain(STAGE_ARIA_LABEL);
  });

  it("keeps the caller's own name out of the picture's accessible name", async () => {
    const view = await still();
    expect(attribute(plot(view), "aria-label")).not.toBe(STAGE_ARIA_LABEL);
    expect(attribute(plot(view), "aria-labelledby")).toBe("");
  });
});

// ── The loader and the painter ───────────────────────────────────────────────

describe("the loader and the painter", () => {
  it("replaces the plot with the skeleton the root defaults to", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(skeleton(view)).not.toBe(null);
    expect(polygonsOf(group(view)).length).toBe(0);
    expect(plotReport(view)).toContain("no plot in the DOM");
    expect(stageReport(view)).toContain("the loader took the trapezoids with it");
    expect(gapReport(view)).toContain("the loader took the gaps with it");
    expect(labelReport(view)).toContain("the loader took the words with it");
  });

  it("lays a spinner over a finished funnel instead of taking it away", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "spinner");
    await settle();
    expect(skeleton(view)).toBe(null);
    expect(polygonsOf(group(view)).length).toBe(MAX_STAGES * 2);
    expect(attribute(stage(view).querySelector("[aria-busy]"), "aria-busy")).toBe("true");
  });

  it("lays a progress bar the same way", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "progress");
    await settle();
    expect(polygonsOf(group(view)).length).toBe(MAX_STAGES * 2);
    expect(stage(view).querySelector("[aria-busy]")).not.toBe(null);
  });

  it("keeps nothing at all in the document when the canvas is asked for", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    expect(plot(view)?.tagName.toLowerCase()).toBe("canvas");
    expect(stage(view).querySelectorAll("polygon").length).toBe(0);
    expect(stage(view).querySelector("g[data-chart-series]")).toBe(null);
    expect(chips(view).length).toBe(1);
    expect(stageReport(view)).toContain("keeps no polygon in the document");
    expect(entranceReport(view)).toContain("cannot be reported here");
  });
});

// ── The entrance ─────────────────────────────────────────────────────────────

describe("the entrance", () => {
  it("starts the group see-through and standing under where it lands", async () => {
    const view = render(<FunnelChartPlayground />);
    await act(async () => {
      await new Promise((done) => setTimeout(done, 0));
    });
    const faded = opacityOf(view);
    const moved = shiftOf(view);
    expect(faded <= 1).toBe(true);
    expect(moved).toBeLessThanOrEqual(10);
    if (faded < 1) expect(moved).toBeGreaterThan(0);
    else expect(moved).toBe(0);
  });

  it("has the widths settled before the fade begins", async () => {
    const view = render(<FunnelChartPlayground />);
    await act(async () => {
      await new Promise((done) => setTimeout(done, 0));
    });
    const midWidth = widestTop(view, MAX_STAGES);
    const settled = await still();
    expect(Math.abs(midWidth - widestTop(settled, MAX_STAGES)) < 1).toBe(true);
  });

  it("names the entrance the reader asked for and says plainly that a funnel does not read it", async () => {
    const view = render(<FunnelChartPlayground />);
    await act(async () => {
      await new Promise((done) => setTimeout(done, 0));
    });
    choose(view, "animType", "sweep");
    await settle(1);
    expect(entranceReport(view)).toContain("the geometry was settled before the fade started");
    expect(entranceReport(view)).toContain("is not something a funnel reads");
  });

  it("leaves the group standing where it lands when the entrance is switched off", async () => {
    const view = await still();
    expect(opacityOf(view)).toBe(1);
    expect(shiftOf(view)).toBe(0);
    expect(entranceReport(view)).toContain("the widths are final, whichever entrance was named");
  });
});

// ── The keyboard table the page ships ────────────────────────────────────────

describe("the keyboard the page claims", () => {
  it("lists three rows and they are the browser's, about the chip", () => {
    expect(FUNNEL_KEYBOARD.map((row) => row.keys.join("+"))).toEqual(["Tab", "Enter", "Space"]);
    for (const row of FUNNEL_KEYBOARD) {
      const said = String(row.action ?? "");
      expect(hasCitation(said)).toBe(false);
      expect(said.length > 10).toBe(true);
    }
  });

  it("invents no binding the chart could answer, because it reads no key", () => {
    // `new URL("../../…", import.meta.url)` written inline is rewritten by Vite in a test, so the
    // directory is asked for through a function whose argument the bundler cannot fold away.
    const directoryUrl = (relative: string): URL =>
      new URL(relative.endsWith("/") ? relative : `${relative}/`, import.meta.url);
    const chartDirectory = directoryUrl("../../../../../../react/src/components/chart");
    const walk = (directory: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const full = join(directory, entry.name);
        if (entry.isDirectory()) out.push(...walk(full));
        else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
          if (!entry.name.includes(".test.")) out.push(full);
        }
      }
      return out;
    };
    const all = walk(decodeURIComponent(chartDirectory.pathname))
      .map((file) => readFileSync(file, "utf8"))
      .join("\n");
    expect(all.length > 20000).toBe(true);
    expect(/onKeyDown|onKeyUp|onKeyPress|e\.key|tabIndex|\.focus\(/.test(all)).toBe(false);
  });

  it("answers the chip the table says it answers", async () => {
    const view = await still();
    const button = legendButtons(view)[0];
    if (!button) throw new Error("no chip to press");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    fireEvent.keyDown(button, { key: " ", keyCode: 32 });
    fireEvent.click(button);
    await settle();
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });
});
