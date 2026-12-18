import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { CandlestickChartPlayground } from "./CandlestickChartPlayground";
import { CANDLESTICK_CHART_CONFIG } from "./candlestickChartPlayground";
import {
  AMBER_HEX,
  AXIS_LABEL,
  AXES_REPORT_ATTR,
  BODY_CAP_PX,
  CANDLE_NAME,
  CHART_TITLE,
  DOWN_HEX,
  GEOMETRY_REPORT_ATTR,
  HINT_ACCESSORS,
  HINT_BODY,
  HINT_CANDLE,
  HINT_HOLLOW,
  HINT_LEAD,
  HINT_OHLC,
  HINT_VALUES,
  HOVER_REPORT_ATTR,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  MIN_BODY_PX,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  ROWS_REPORT_ATTR,
  SESSIONS,
  SKELETON_SELECTOR,
  SKY_HEX,
  STAGE_ATTR,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  SWATCH_HEX,
  UP_HEX,
  countByDirection,
  directionOf,
  gridlines,
  highestHigh,
  lowestLow,
  seriesShapes,
  tickTexts,
} from "./candlestickFixture";

/**
 * Guards for the Candlestick stage.
 *
 * Everything asserted here was read off the elements the kit painted in jsdom: the
 * plot's tag and accessible name, the rects and lines inside the group that carries
 * `data-chart-series`, the `<text>` nodes each axis drew, the one legend button and
 * the inline styles the root put on the boxes around them. Where a claim is a number,
 * the number is measured in the same test — the hollow count is compared with the
 * fixture's own direction tally, a wider body with the default one — and never typed
 * in from a model of how the scales work.
 *
 * Two things jsdom cannot do shape the rest. There is no layout, so a pointer event
 * cannot land on a session: the pointer readout is asserted to say exactly that, and
 * the pill, the card and the axis badges are therefore out of reach of this file
 * (the snippet test guards what the printed example claims about them). And the
 * entrance animation runs on a clock jsdom does not advance between `act()` calls, so
 * nearly every test starts from `still()`, which switches the kit's own
 * `animation={false}` on first. The motion tests are the exception and assert that
 * the picture survives each entrance, not what it looks like mid-flight.
 *
 * Canvas needs the two stubs the kit's own chart tests use: `Path2D` and a
 * `getContext` that answers anything.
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
  const view = render(<CandlestickChartPlayground />);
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
const plotReport = (view: View): string => report(view, PLOT_REPORT_ATTR);
const geometryReport = (view: View): string => report(view, GEOMETRY_REPORT_ATTR);
const axesReport = (view: View): string => report(view, AXES_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, HOVER_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

/**
 * The candle groups, and the two shapes inside each of them, scraped exactly the way
 * the stage's own readouts scrape them: the pill and the wipe's clipping rect are
 * shapes too, and neither one is a session.
 */
const candleGroups = (view: View): number => seriesShapes(stage(view)).candles;
const bodies = (view: View): Element[] => seriesShapes(stage(view)).bodies;
const wicks = (view: View): Element[] => seriesShapes(stage(view)).wicks;

const seriesGroups = (view: View): Element[] =>
  Array.from(stage(view).querySelectorAll("g[data-chart-series]"));

const attributeSet = (nodes: Element[], name: string): string[] => [
  ...new Set(nodes.map((node) => node.getAttribute(name) ?? "").filter(Boolean)),
];

/** The body of the session at `index`, in the order the rows were handed over. */
const bodyAt = (view: View, index: number): Element => {
  const node = bodies(view)[index];
  if (!node) throw new Error(`no body at index ${index}`);
  return node;
};

const group = (view: View, feature: string): Element | null =>
  stage(view).querySelector(`[data-chart-feature='${feature}']`);

const axisLines = (view: View, feature: string): Element[] =>
  Array.from(group(view, feature)?.querySelectorAll("line") ?? []);

const axisTexts = (view: View, feature: string): string[] =>
  Array.from(group(view, feature)?.querySelectorAll("text") ?? []).map((node) =>
    (node.textContent ?? "").trim(),
  );

/** The value axis' gridlines and tick text, scraped the way the stage scrapes them. */
const gridLines = (view: View): Element[] => gridlines(group(view, "yaxis-left"));
const yTicks = (view: View): string[] => tickTexts(group(view, "yaxis-left"));

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

/** The box the root sizes: the element the plot sits inside. */
const frame = (view: View): HTMLElement => {
  const node = plot(view)?.parentElement;
  if (!node) throw new Error("the plot has no frame");
  return node;
};

/** The box the legend chips sit in, whose inline style says where they were put. */
const legendBox = (view: View): HTMLElement => {
  let node = legendButtons(view)[0]?.parentElement ?? null;
  while (node && !/(^|;\s*)(top|bottom):/.test(node.getAttribute("style") ?? "")) {
    node = node.parentElement;
  }
  if (!node) throw new Error("the legend chip has no positioned box");
  return node;
};

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = CANDLESTICK_CHART_CONFIG.fields.find((each) => each.id === id);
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

describe("the stage opens on twelve trading days", () => {
  it("draws one image rather than a table of numbers", async () => {
    const view = await still();
    const node = plot(view);
    expect(node).not.toBeNull();
    expect(node?.tagName.toLowerCase()).toBe("svg");
    expect(node?.getAttribute("role")).toBe("img");
  });

  it("names the plot after the title, not after ariaLabel", async () => {
    const view = await still();
    // The stage passes ariaLabel="Playground chart" and a title, and the kit asks the
    // title first — the page says so, and this is that sentence tested.
    expect(plot(view)?.getAttribute("aria-label")).toBe(CHART_TITLE);
  });

  it("draws the subtitle the renderer claims", async () => {
    const view = await still();
    expect(stage(view).textContent).toContain(SUBTITLE_SVG);
  });

  it("draws one series group holding twelve sessions", async () => {
    const view = await still();
    expect(seriesGroups(view).length).toBe(1);
    expect(candleGroups(view)).toBe(SESSIONS.length);
    expect(bodies(view).length).toBe(SESSIONS.length);
    expect(wicks(view).length).toBe(SESSIONS.length);
  });

  it("reports the sessions it was handed, lows and highs and all", async () => {
    const view = await still();
    expect(rowsReport(view)).toBe(
      `${SESSIONS.length} sessions, ${SESSIONS[0].category} to ${
        SESSIONS[SESSIONS.length - 1].category
      }: the lows bottom at ${lowestLow()} and the highs peak at ${highestHigh()}`,
    );
  });

  it("says what it drew, in its own words", async () => {
    const view = await still();
    expect(plotReport(view)).toBe(
      `the kit drew a <svg> named “${CHART_TITLE}”, 1 group carrying data-chart-series ` +
        `painted with ${SESSIONS.length} candle groups, ${SESSIONS.length} bodies and ` +
        `${SESSIONS.length} wicks, a tooltip card absent`,
    );
  });

  it("paints the up sessions emerald and the down sessions red", async () => {
    const view = await still();
    expect(attributeSet(bodies(view), "fill").sort()).toEqual(
      [DOWN_HEX, UP_HEX].sort(),
    );
    const fills = bodies(view).map((node) => node.getAttribute("fill"));
    const up = SESSIONS.map((row) =>
      directionOf(row) === "down" ? DOWN_HEX : UP_HEX,
    );
    expect(fills).toEqual(up);
    // …and the tally the stage prints is the tally the fixture really holds.
    expect(fills.filter((fill) => fill === UP_HEX)).toHaveLength(
      countByDirection("up") + countByDirection("flat"),
    );
    expect(fills.filter((fill) => fill === DOWN_HEX)).toHaveLength(
      countByDirection("down"),
    );
  });

  it("keeps a session that closed where it opened one pixel tall", async () => {
    const view = await still();
    const doji = SESSIONS.findIndex((row) => directionOf(row) === "flat");
    expect(doji).toBeGreaterThan(-1);
    const flat = bodyAt(view, doji);
    expect(flat.getAttribute("height")).toBe(String(MIN_BODY_PX));
    // Raised, and coloured as an up session, because only "down" is asked.
    expect(flat.getAttribute("fill")).toBe(UP_HEX);
    expect(flat.getAttribute("width")).toBe(bodyAt(view, 0).getAttribute("width"));
  });

  it("leaves the bodies to the kit's own rule when nothing asks for a width", async () => {
    const view = await still();
    // Sixty per cent of a twelve-way step in an 800px box is wider than the cap, so
    // what arrives in the DOM is the cap — which is the number a reader meets.
    expect(attributeSet(bodies(view), "width")).toEqual([String(BODY_CAP_PX)]);
    expect(geometryReport(view)).toContain(`${BODY_CAP_PX} px`);
  });

  it("puts the value axis under gridlines and a domain line", async () => {
    const view = await still();
    expect(axisLines(view, "yaxis-left").length).toBeGreaterThan(1);
    expect(axisLines(view, "yaxis-left")[0]?.getAttribute("stroke-dasharray")).toBeNull();
  });

  it("draws day labels but no vertical gridlines, because the field is categorical", async () => {
    const view = await still();
    const labels = axisTexts(view, "xaxis");
    expect(labels).toHaveLength(SESSIONS.length);
    expect(labels[0]).toBe(SESSIONS[0].category);
    // The one line in the x group is the domain line, not a gridline.
    expect(axisLines(view, "xaxis")).toHaveLength(1);
    expect(axesReport(view)).toContain("1 line in the x axis group");
  });

  it("prints the wicks left of the labels that name them", async () => {
    const view = await still();
    const match = geometryReport(view).match(/the wicks sit ([\d.]+) px left/);
    expect(match).not.toBeNull();
    const offset = Number(match?.[1]);
    // A band's candle sits at its left edge and its label in the middle, so the
    // distance is half a band: positive, and less than a whole band's worth.
    expect(offset).toBeGreaterThan(0);
    expect(offset).toBeLessThan(800 / SESSIONS.length);
  });

  it("writes the unit on the value axis, rotated out of the tick values", async () => {
    const view = await still();
    const texts = Array.from(
      group(view, "yaxis-left")?.querySelectorAll("text") ?? [],
    );
    const label = texts.find((node) => (node.textContent ?? "").trim() === AXIS_LABEL);
    expect(label).toBeDefined();
    expect(label?.getAttribute("transform") ?? "").toContain("rotate(-90");
  });

  it("lists the series in one chip that reports itself shown", async () => {
    const view = await still();
    const buttons = legendButtons(view);
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.textContent).toContain(CANDLE_NAME);
    expect(buttons[0]?.getAttribute("aria-pressed")).toBe("true");
    expect(legendReport(view)).toContain(SWATCH_HEX);
  });

  it("says plainly that no pointer is over the plot", async () => {
    const view = await still();
    expect(pointerReport(view)).toBe(
      "the pointer is not over the plot; no pill — nothing is hovered; " +
        "no axis badges asked for",
    );
  });

  it("leads the panel with what the picture is about", async () => {
    const view = await still();
    expect(hint(view)).toContain(HINT_LEAD);
    expect(hint(view)).toContain(HINT_CANDLE);
  });
});

// ── The controls, one at a time ──────────────────────────────────────────────

describe("the renderer control", () => {
  it("hands the plot to a canvas and stops drawing shapes", async () => {
    const view = await still();
    choose(view, "renderer", "Canvas");
    await settle();
    const node = plot(view);
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(stage(view).textContent).toContain(SUBTITLE_CANVAS);
    expect(stage(view).textContent).not.toContain(SUBTITLE_SVG);
    // Everything the canvas draws lives outside the DOM, so the readouts say so.
    expect(bodies(view)).toHaveLength(0);
    expect(geometryReport(view)).toContain("no bodies at all in the tree");
    expect(plotReport(view)).toContain("<canvas>");
  });

  it("comes back to svg when the control comes back", async () => {
    const view = await still();
    choose(view, "renderer", "Canvas");
    await settle();
    choose(view, "renderer", "SVG");
    await settle();
    expect(plot(view)?.tagName.toLowerCase()).toBe("svg");
    expect(bodies(view)).toHaveLength(SESSIONS.length);
  });
});

describe("the variant control", () => {
  it("hollows the up sessions and leaves the down ones filled", async () => {
    const view = await still();
    choose(view, "variant", "Hollow");
    await settle();
    const outlines = bodies(view).filter(
      (node) => node.getAttribute("fill") === "none",
    );
    expect(outlines).toHaveLength(countByDirection("up"));
    // A session that closed where it opened is neither, so it keeps its fill.
    expect(outlines).toHaveLength(
      SESSIONS.filter((row) => directionOf(row) === "up").length,
    );
    expect(geometryReport(view)).toContain(
      `${countByDirection("up")} drawn as an outline only`,
    );
    const doji = SESSIONS.findIndex((row) => directionOf(row) === "flat");
    expect(bodyAt(view, doji).getAttribute("fill")).toBe(UP_HEX);
  });

  it("turns every body into three price ticks under OHLC", async () => {
    const view = await still();
    choose(view, "variant", "OHLC");
    await settle();
    expect(bodies(view)).toHaveLength(0);
    expect(candleGroups(view)).toBe(SESSIONS.length);
    expect(wicks(view)).toHaveLength(SESSIONS.length * 3);
    expect(geometryReport(view)).toContain("no bodies at all in the tree");
  });

  it("names the variant in the panel hint", async () => {
    const view = await still();
    choose(view, "variant", "OHLC");
    await settle();
    expect(hint(view)).toContain(HINT_OHLC);
    expect(hint(view)).not.toContain(HINT_CANDLE);
    choose(view, "variant", "Hollow");
    await settle();
    expect(hint(view)).toContain(HINT_HOLLOW);
  });
});

describe("the body width control", () => {
  it("puts an explicit width in, whatever the cap says", async () => {
    const view = await still();
    choose(view, "body", "22");
    await settle();
    expect(attributeSet(bodies(view), "width")).toEqual(["22"]);
    expect(geometryReport(view)).toContain("1 body width (22 px)");
  });

  it("escapes the fourteen pixels the kit's own rule stops at", async () => {
    const view = await still();
    const capped = Number(attributeSet(bodies(view), "width")[0]);
    choose(view, "body", "22");
    await settle();
    expect(Number(attributeSet(bodies(view), "width")[0])).toBeGreaterThan(capped);
    expect(capped).toBe(BODY_CAP_PX);
  });

  it("honours a width of nothing at all, wicks and all", async () => {
    const view = await still();
    choose(view, "body", "0");
    await settle();
    expect(attributeSet(bodies(view), "width")).toEqual(["0"]);
    expect(bodies(view)).toHaveLength(SESSIONS.length);
    expect(wicks(view)).toHaveLength(SESSIONS.length);
    expect(geometryReport(view)).toContain(`${SESSIONS.length} raised to a hairline`);
  });

  it("goes back to the kit's rule when the control goes back", async () => {
    const view = await still();
    choose(view, "body", "6");
    await settle();
    expect(attributeSet(bodies(view), "width")).toEqual(["6"]);
    choose(view, "body", "");
    await settle();
    expect(attributeSet(bodies(view), "width")).toEqual([String(BODY_CAP_PX)]);
    // The panel goes back to explaining the kit's own rule, which is what the
    // stage is now using again.
    expect(hint(view)).toContain(HINT_BODY);
  });
});

describe("the direction colours control", () => {
  it("swaps the two paints when the pair is inverted", async () => {
    const view = await still();
    choose(view, "colors", "Up red, down emerald");
    await settle();
    const fills = bodies(view).map((node) => node.getAttribute("fill"));
    expect(fills).toEqual(
      SESSIONS.map((row) => (directionOf(row) === "down" ? UP_HEX : DOWN_HEX)),
    );
  });

  it("paints a pair the theme also knows when sky and amber are asked for", async () => {
    const view = await still();
    choose(view, "colors", "Up sky, down amber");
    await settle();
    expect(attributeSet(bodies(view), "fill").sort()).toEqual(
      [AMBER_HEX, SKY_HEX].sort(),
    );
  });

  it("leaves the legend chip alone, whichever pair the bodies wear", async () => {
    const view = await still();
    choose(view, "colors", "Up sky, down amber");
    await settle();
    expect(legendReport(view)).toContain(SWATCH_HEX);
    expect(legendReport(view)).not.toContain(SKY_HEX);
  });
});

describe("the short field names control", () => {
  it("draws the same twelve sessions from rows named o, h, l and c", async () => {
    const view = await still();
    flip(view, "accessors");
    await settle();
    expect(candleGroups(view)).toBe(SESSIONS.length);
    expect(bodies(view)).toHaveLength(SESSIONS.length);
    expect(wicks(view)).toHaveLength(SESSIONS.length);
    expect(rowsReport(view)).toContain("under single-letter field names");
    expect(hint(view)).toContain(HINT_ACCESSORS);
  });

  it("keeps the same paints, which is how the accessors are seen to read the right columns", async () => {
    const view = await still();
    const before = bodies(view).map((node) => node.getAttribute("fill"));
    flip(view, "accessors");
    await settle();
    expect(bodies(view).map((node) => node.getAttribute("fill"))).toEqual(before);
  });
});

describe("the highlight control", () => {
  it("takes the pill away without taking anything else away", async () => {
    const view = await still();
    flip(view, "highlight");
    await settle();
    expect(bodies(view)).toHaveLength(SESSIONS.length);
    expect(pointerReport(view)).toBe(
      "the pointer is not over the plot; the highlight control is off, so no pill is " +
        "drawn whatever the pointer does; no axis badges asked for",
    );
  });
});

describe("the axis chrome control", () => {
  it("keeps the labels and drops the two domain lines when told to", async () => {
    const view = await still();
    const before = {
      x: axisLines(view, "xaxis").length,
      y: axisLines(view, "yaxis-left").length,
    };
    choose(view, "axes", "Labels only");
    await settle();
    expect(axisLines(view, "xaxis")).toHaveLength(0);
    expect(axisLines(view, "yaxis-left")).toHaveLength(before.y - 1);
    expect(axisLines(view, "xaxis").length).toBeLessThan(before.x);
    expect(axisTexts(view, "xaxis")).toHaveLength(SESSIONS.length);
  });

  it("takes both axes out of the tree, and says so", async () => {
    const view = await still();
    choose(view, "axes", "No axes");
    await settle();
    expect(group(view, "yaxis-left")).toBeNull();
    expect(group(view, "xaxis")).toBeNull();
    expect(axesReport(view)).toBe(
      "no gridlines under the y axis, no line at all in the x axis group, " +
        "no tick text, no day labels",
    );
    // The candles are nobody's business but the series', so they stay.
    expect(bodies(view)).toHaveLength(SESSIONS.length);
  });

  it("brings the chrome back when the control comes back", async () => {
    const view = await still();
    choose(view, "axes", "No axes");
    await settle();
    choose(view, "axes", "Full axes");
    await settle();
    expect(group(view, "xaxis")).not.toBeNull();
    expect(axisTexts(view, "xaxis")).toHaveLength(SESSIONS.length);
  });
});

describe("the gridline controls", () => {
  it("takes the gridlines out and leaves the axis line standing", async () => {
    const view = await still();
    choose(view, "grid", "Off");
    await settle();
    expect(axisLines(view, "yaxis-left")).toHaveLength(1);
    expect(axesReport(view)).toContain("no gridlines under the y axis");
    expect(yTicks(view).length).toBeGreaterThan(1);
  });

  it("dashes the gridlines with the kit's own four-three pattern", async () => {
    const view = await still();
    choose(view, "grid", "Dashed");
    await settle();
    expect(attributeSet(gridLines(view), "stroke-dasharray")).toEqual(["4 3"]);
  });

  it("fades the gridlines to the number the control names", async () => {
    const view = await still();
    choose(view, "gridFade", "Faint");
    await settle();
    expect(attributeSet(gridLines(view), "stroke-opacity")).toEqual(["0.55"]);
    choose(view, "gridFade", "Very faint");
    await settle();
    expect(attributeSet(gridLines(view), "stroke-opacity")).toEqual(["0.25"]);
  });

  it("leaves the gridlines opaque at the kit's own opacity", async () => {
    const view = await still();
    const opaque = gridLines(view).map((node) => node.getAttribute("stroke-opacity"));
    expect(opaque.length).toBeGreaterThan(0);
    expect(opaque.every((value) => value === "1")).toBe(true);
  });
});

describe("the value ticks control", () => {
  it("moves the number of printed ticks with the control", async () => {
    const view = await still();
    const five = yTicks(view).length;
    choose(view, "ticks", "Many");
    await settle();
    const eight = yTicks(view).length;
    choose(view, "ticks", "Few");
    await settle();
    const three = yTicks(view).length;
    // The axis asks its scale for a nice-number set, so more asks cannot mean less
    // ink but the same ask twice is allowed: a round domain answers "3" to 3 and to 5.
    expect(three).toBeLessThanOrEqual(five);
    expect(five).toBeLessThan(eight);
    expect(axesReport(view)).toContain(`${three} value ticks`);
  });

  it("names the first and last tick it printed, from the ticks themselves", async () => {
    const view = await still();
    const texts = yTicks(view);
    expect(texts.length).toBeGreaterThan(1);
    expect(axesReport(view)).toContain(
      `from ${texts[0]} down to ${texts[texts.length - 1]}`,
    );
  });
});

describe("the unit label control", () => {
  it("takes the unit out of the value axis without disturbing the ticks", async () => {
    const view = await still();
    const ticks = yTicks(view);
    expect(axisTexts(view, "yaxis-left")).toContain(AXIS_LABEL);
    flip(view, "axisLabel");
    await settle();
    expect(axisTexts(view, "yaxis-left")).not.toContain(AXIS_LABEL);
    // The unit is a text of that group too; taking it out leaves the ticks alone.
    expect(yTicks(view)).toEqual(ticks);
    expect(stage(view).textContent).not.toContain(AXIS_LABEL);
  });
});

describe("the legend control", () => {
  it("moves the chip by pinning its box to the other edge", async () => {
    const view = await still();
    const top = legendBox(view).getAttribute("style") ?? "";
    expect(top).toContain("top:");
    expect(top).not.toContain("bottom:");
    choose(view, "legend", "Bottom");
    await settle();
    const bottom = legendBox(view).getAttribute("style") ?? "";
    expect(bottom).toContain("bottom:");
    expect(bottom).not.toContain("top:");
  });

  it("hides the series on a click and reports it hidden, without removing anything", async () => {
    const view = await still();
    const button = legendButtons(view)[0];
    if (!button) throw new Error("no legend chip");
    fireEvent.click(button);
    await settle();
    expect(legendButtons(view)[0]?.getAttribute("aria-pressed")).toBe("false");
    expect(legendReport(view)).toContain("hidden");
    expect(seriesGroups(view)).toHaveLength(1);
    expect(candleGroups(view)).toBe(SESSIONS.length);
    expect(seriesGroups(view)[0]?.getAttribute("style") ?? "").toMatch(
      /opacity:\s*0(?:\.0+)?\s*(?:;|$)/,
    );
    expect(plotReport(view)).toContain("painted at opacity 0");
  });

  it("shows the series again on a second click", async () => {
    const view = await still();
    const button = legendButtons(view)[0];
    if (!button) throw new Error("no legend chip");
    fireEvent.click(button);
    await settle();
    fireEvent.click(legendButtons(view)[0] as HTMLButtonElement);
    await settle();
    expect(legendButtons(view)[0]?.getAttribute("aria-pressed")).toBe("true");
    expect(plotReport(view)).not.toContain("painted at opacity 0");
  });
});

describe("the height control", () => {
  it("sizes the box the plot sits in", async () => {
    const view = await still();
    expect(frame(view).style.height).toBe("380px");
    typeInto(view, "height", "300");
    await settle();
    expect(frame(view).style.height).toBe("300px");
    expect(bodies(view)).toHaveLength(SESSIONS.length);
  });

  it("keeps the kit's own height when the control is set to it", async () => {
    const view = await still();
    typeInto(view, "height", "400");
    await settle();
    expect(frame(view).style.height).toBe("400px");
  });
});

describe("the loading control", () => {
  it("replaces the whole picture with an aria-hidden skeleton", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(plot(view)).toBeNull();
    const skeleton = stage(view).querySelector(SKELETON_SELECTOR);
    expect(skeleton).not.toBeNull();
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");
    expect(legendButtons(view)).toHaveLength(0);
    expect(legendReport(view)).toBe("no legend entries");
    expect(plotReport(view)).toBe(
      "no plot in the DOM — the loading skeleton replaced it, and the skeleton is aria-hidden",
    );
  });

  it("leaves the plot painted and puts a status over it for the spinner", async () => {
    const view = await still();
    choose(view, "loaderType", "Spinner");
    flip(view, "loading");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(bodies(view)).toHaveLength(SESSIONS.length);
    expect(stage(view).querySelector("[role='status']")).not.toBeNull();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).toBeNull();
  });

  it("brings the picture back when the flag comes off", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    flip(view, "loading");
    await settle();
    expect(plot(view)).not.toBeNull();
    expect(bodies(view)).toHaveLength(SESSIONS.length);
    expect(legendButtons(view)).toHaveLength(1);
  });
});

describe("the show values control", () => {
  it("promises the axis readout in the panel when the popup is set aside", async () => {
    const view = await still();
    expect(hint(view)).not.toContain(HINT_VALUES);
    choose(view, "values", "Y-axis");
    await settle();
    expect(hint(view)).toContain(HINT_VALUES);
    // With no pointer, the badges have nothing to say: they are not in the tree.
    expect(stage(view).querySelector("[data-chart-feature='axis-badges']")).toBeNull();
    expect(bodies(view)).toHaveLength(SESSIONS.length);
  });

  it("keeps the plot standing whatever the pointer is asked to show", async () => {
    const view = await still();
    for (const option of ["Popup", "Both", "Y-axis", "Popup"]) {
      choose(view, "values", option);
      await settle();
      expect(bodies(view)).toHaveLength(SESSIONS.length);
      expect(pointerReport(view)).toContain("the pointer is not over the plot");
    }
  });
});

describe("the dim-the-rest control", () => {
  it("has nothing to dim in a chart that holds one series", async () => {
    const view = await still();
    const before = seriesGroups(view)[0]?.getAttribute("style") ?? "";
    choose(view, "hoverDim", "Strong");
    await settle();
    expect(seriesGroups(view)[0]?.getAttribute("style") ?? "").toBe(before);
    expect(candleGroups(view)).toBe(SESSIONS.length);
  });
});

describe("the motion controls", () => {
  it("paints the same twelve sessions behind every entrance", async () => {
    const view = open();
    await settle();
    for (const entrance of ["Fade in", "Wipe in from the left", "Radial (grows like Grow)", "Grow from the baseline"]) {
      choose(view, "animType", entrance);
      await settle();
      expect(candleGroups(view)).toBe(SESSIONS.length);
    }
  });

  it("keeps the picture standing when the entrance is switched off", async () => {
    const view = open();
    await settle();
    flip(view, "animate");
    await settle();
    expect(bodies(view)).toHaveLength(SESSIONS.length);
    expect(
      bodies(view).every((node) => Number(node.getAttribute("height") ?? 0) >= 0),
    ).toBe(true);
  });

  it("moves the timing without moving the chart", async () => {
    const view = await still();
    const before = bodies(view).map((node) => node.getAttribute("height"));
    choose(view, "easing", "linear");
    typeInto(view, "duration", "2000");
    flip(view, "animate");
    await settle();
    flip(view, "animate");
    await settle();
    expect(bodies(view).map((node) => node.getAttribute("height"))).toEqual(before);
  });
});

describe("the controls column itself", () => {
  it("offers every field the schema declares", () => {
    const view = open();
    for (const field of CANDLESTICK_CHART_CONFIG.fields) {
      expect(has(view, field.id)).toBe(true);
    }
    cleanup();
  });
});
