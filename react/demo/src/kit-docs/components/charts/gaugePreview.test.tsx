import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { GaugeChartPlayground } from "./GaugeChartPlayground";
import { GAUGE_KEYBOARD } from "./GaugeChartPage";
import {
  GAUGE_CONFIG,
  GAUGE_FIELDS,
  GAUGE_FIELD_IDS,
  GAUGE_GROUPS,
  GAUGE_LEVER_IDS,
  gaugeCode,
} from "./gaugePlayground";
import * as HINTS from "./gaugeFixture";
import {
  ARC_REPORT_ATTR,
  ARC_SPANS,
  CENTER_REPORT_ATTR,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  CARD_SELECTOR,
  COLOR_MODES,
  COLOR_MODE_IDS,
  FALLBACK_HEX,
  GAUGE_CENTER_TABLE,
  GAUGE_ENGINE_EXCERPTS,
  GAUGE_FEATURES_TABLE,
  GAUGE_NAME,
  GAUGE_ROOT_EXCERPTS,
  GAUGE_ROOT_TABLE,
  GAUGE_SERIES_EXCERPTS,
  GAUGE_SERIES_TABLE,
  HOLES,
  HOVER_RECT_SELECTOR,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  NAN_VALUE,
  PALETTE_FIRST,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  POINTER_REPORT_ATTR,
  READINGS,
  READING_IDS,
  SKELETON_SELECTOR,
  STAGE_ARIA_LABEL,
  STAGE_ATTR,
  START_ANGLES,
  TARGET_DOT_SELECTOR,
  TARGET_HEX,
  TARGET_LABEL,
  TARGET_REPORT_ATTR,
  TARGET_TEXT_SELECTOR,
  TICKS_REPORT_ATTR,
  TICK_SETTINGS,
  TONE_HEX,
  ZONES_REPORT_ATTR,
  ZONE_SETS,
  ZONE_SUBDIVISIONS,
  bandOf,
  centreOf,
  centerReadout,
  clampedValueOf,
  fillsOf,
  kitAngleOf,
  lerpHex,
  pointsOf,
  radiiOf,
  segmentColorsOf,
  segmentCountOf,
  segmentPathsOf,
  seriesGroupOf,
  siOf,
  spanOf,
  spanUsable,
  startOf,
  swatchOf,
  tickAngleOf,
  tickLinesOf,
  tickRadii,
  tickShape,
  ticksOf,
  trackExpected,
  trackPathOf,
  type GaugeReading,
} from "./gaugeFixture";

/**
 * Guards for the Gauge stage.
 *
 * Every assertion here is about elements the kit painted in jsdom, read through the same scrapers
 * the stage reads through: the one `g[data-chart-series]`, the group inside it the kit moved to the
 * middle of the box, the `<path>`s in that group, the `<line>`s standing outside it, the
 * `<circle>` and `<text>` of the target, the HTML the legend and the centre readout put over the
 * chart, and the card the pointer raises. Nothing is typed in from a model of what a gauge looks
 * like — the middle comes out of the group's own `transform`, a segment's rim and hole out of the
 * two arcs that close it, a rail mark's reach out of its two endpoints.
 *
 * Where a claim is arithmetic it is checked twice: against the DOM, and against the fixture's
 * restatements of the kit's engine (`segmentColorsOf`, `ticksOf`, `spanOf`, `startOf`), so a change
 * to the kit's maths fails here instead of quietly making the page wrong. The blocks deciding those
 * numbers are read out of the kit's own files at run time, and the keyboard table is guarded by a
 * scan of the chart sources for key handling of any kind.
 *
 * jsdom shapes the rest. There is no layout, so the plot keeps the kit's own 800-px fallback width
 * and only its height moves; a pointer is put on the plot by handing the image a rectangle; and the
 * entrance runs on a clock jsdom does not advance between `act()` calls, so nearly every test starts
 * from `still()`, which asks the kit for `animation={false}` first. The entrance test is the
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
  const view = render(<GaugeChartPlayground />);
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

const box = (view: View): HTMLElement | null => plot(view)?.parentElement ?? null;

const report = (view: View, attribute: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no report under ${attribute}`);
  return (node.textContent ?? "").trim();
};

const arcReport = (view: View): string => report(view, ARC_REPORT_ATTR);
const zonesReport = (view: View): string => report(view, ZONES_REPORT_ATTR);
const ticksReport = (view: View): string => report(view, TICKS_REPORT_ATTR);
const targetReport = (view: View): string => report(view, TARGET_REPORT_ATTR);
const centerReport = (view: View): string => report(view, CENTER_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const pointerReport = (view: View): string => report(view, POINTER_REPORT_ATTR);
const plotReport = (view: View): string => report(view, PLOT_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").trim();
};

const group = (view: View): Element | null => seriesGroupOf(stage(view));

const arcLayer = (view: View): Element | null => {
  const layer = stage(view).querySelector("g[data-chart-series] > g[transform]");
  return layer;
};

const segments = (view: View): Element[] => segmentPathsOf(arcLayer(view));

const track = (view: View): Element | null => trackPathOf(arcLayer(view));

const attribute = (node: Element | null | undefined, name: string): string =>
  node?.getAttribute(name) ?? "";

const card = (view: View): Element | null => stage(view).querySelector(CARD_SELECTOR);

const hoverRect = (view: View): Element | null => stage(view).querySelector(HOVER_RECT_SELECTOR);

const legendButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

const readout = (view: View) => centerReadout(stage(view));

/** The middle the kit moved the band to, out of the group's own `transform`. */
function middle(view: View): { cx: number; cy: number } {
  const found = centreOf(arcLayer(view));
  if (!found) throw new Error("no moved group to measure against");
  return found;
}

/** The rim and the hole the first painted segment was cut between. */
function band(view: View): { outer: number; inner: number } {
  const found = radiiOf(segments(view)[0] ?? null);
  if (!found) throw new Error("no segment to measure");
  return found;
}

/** The angle one segment's own sweep covers, from its two pen-downs. */
function segmentSweep(view: View, index: number): number {
  const path = segments(view)[index];
  if (!path) throw new Error(`no segment at ${index}`);
  const points = pointsOf(path);
  const opening = points[0];
  const closing = points[points.length - 1];
  if (!opening || !closing) throw new Error("that segment has no pen-downs to measure");
  // An arc is cut around its own origin and the group's `translate` is what moves it to the middle
  // of the box, so the angles between its pen-downs are measured about nought, nought.
  const start = kitAngleOf(0, 0, opening);
  let end = kitAngleOf(0, 0, closing);
  while (end < start) end += Math.PI * 2;
  return end - start;
}

const groupOpacity = (node: Element | null): string => {
  const written = node?.getAttribute("style") ?? "";
  const found = /opacity:\s*([^;]+)/.exec(written);
  return found ? found[1].trim() : "";
};

/** What a `div` written with `color: something` ended up carrying. */
const colourWritten = (node: Element | null | undefined): string => {
  const written = node?.getAttribute("style") ?? "";
  const found = /(^|[;\s])color:\s*([^;]+)/.exec(written);
  return (found?.[2] ?? "").trim();
};

const rgbOf = (hex: string): string => {
  const body = hex.replace("#", "");
  const parts = [0, 2, 4].map((at) => parseInt(body.slice(at, at + 2), 16));
  return `rgb(${parts.join(", ")})`;
};

const saysColour = (node: Element | null | undefined, hex: string): boolean => {
  const written = colourWritten(node);
  return written === hex || written === rgbOf(hex);
};

/**
 * Put the pointer at a radius and an angle of the kit's own space. The image is handed a rectangle
 * first, because the root measures the pointer against it and jsdom gives every element a zero one.
 */
const aimAt = async (view: View, radius: number, angle: number): Promise<void> => {
  const node = plot(view);
  const rect = hoverRect(view);
  if (!node || !rect) throw new Error("nothing to catch the pointer");
  const { cx, cy } = middle(view);
  Object.defineProperty(node, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      width: 800,
      height: 400,
      right: 800,
      bottom: 400,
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

/** Three o'clock: inside the sweep, and level with the middle so only the radius decides. */
const SIDE = Math.PI / 2;

/** Six o'clock, where the sweep leaves its gap. */
const BELOW = Math.PI;

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = GAUGE_CONFIG.fields.find((each) => each.id === id);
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
    // field is a bare `<input>` in the document — matching only the typed variants would
    // make the two word controls untypeable.
    "input[type='number'], input[type='text'], input:not([type])",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

const defaultOf = (id: string): string | number | boolean => {
  const value = fieldOf(id).default;
  if (value === undefined) throw new Error(`"${id}" has no default`);
  return value;
};

// ── What the kit really says, read at run time ───────────────────────────────

/** The repository root, resolved from this file rather than from the runner's directory. */
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../../../");

const repoFile = (relative: string): string => readFileSync(resolve(REPO, relative), "utf8");

const PROPS_SOURCE = repoFile("react/src/components/chart/react/props.ts");
const SERIES_SOURCE = repoFile("react/src/components/chart/react/series/GaugeSeries.tsx");
const ENGINE_SOURCE = repoFile("react/src/components/chart/engine/series/gauge.ts");
const ROOT_SOURCE = repoFile("react/src/components/chart/react/ChartRoot.tsx");
const LEGEND_SOURCE = repoFile("react/src/components/chart/react/features/Legend.tsx");
const CENTER_SOURCE = repoFile("react/src/components/chart/react/features/PieCenter.tsx");
const SERIES_UTILS_SOURCE = repoFile("react/src/components/chart/react/series-utils.ts");

const EXAMPLES = {
  burn: "react/demo/src/kit-docs/components/charts/examples/GaugeSloBurn.tsx",
  co2: "react/demo/src/kit-docs/components/charts/examples/GaugeCo2.tsx",
  temp: "react/demo/src/kit-docs/components/charts/examples/GaugeTemperature.tsx",
};

/** The declared keys of one interface in `props.ts`. */
function interfaceKeys(name: string): string[] {
  const start = PROPS_SOURCE.indexOf(`export interface ${name} {`);
  if (start < 0) throw new Error(`props.ts declares no interface ${name}`);
  const body = PROPS_SOURCE.slice(start, PROPS_SOURCE.indexOf("\n}", start));
  return Array.from(body.matchAll(/^ {2}([A-Za-z][\w]*)\??:/gm)).map((found) => found[1] ?? "");
}

/** The attributes the Code view printed on one tag. */
function printedAttributes(code: string, tag: string): string[] {
  const out: string[] = [];
  for (const match of code.matchAll(new RegExp(`<${tag}(?=[\\s/>])([^>]*)>`, "g"))) {
    for (const found of (match[1] ?? "").matchAll(/([A-Za-z][\w]*)=(?![=>])/g)) {
      out.push(found[1] ?? "");
    }
  }
  return out;
}

const printed = (changes: Record<string, string | number | boolean | undefined> = {}): string => {
  const state: PlaygroundState = {};
  for (const field of GAUGE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  const next: PlaygroundState = { ...state };
  // Written key by key rather than by spreading, so a caller that names a lever it does not want to
  // move leaves the default standing instead of writing an absent value into the state.
  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) next[key] = value;
  }
  return gaugeCode({ state: next, data: {}, h: createEmitter(GAUGE_CONFIG, next) });
};

const clamped = (reading: GaugeReading): number => clampedValueOf(reading);

const kitRail = tickShape(TICK_SETTINGS.kit);

// ── The picture the stage opens with ─────────────────────────────────────────

describe("the stage opens on one dial", () => {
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

  it("sizes the plot box by the height it was handed", async () => {
    const view = await still();
    expect(box(view)?.style.height).toBe(`${defaultOf("height")}px`);
  });

  it("paints one group for the dial, and says so where the readers can see it", async () => {
    const view = await still();
    expect(group(view)?.getAttribute("data-chart-series")).toBe("series-0");
    expect(stage(view).querySelectorAll("g[data-chart-series]").length).toBe(1);
    expect(arcReport(view)).toContain("coloured segments");
    expect(hint(view)).toContain(HINTS.HINT_LEAD.replace(".", ""));
  });

  it("quotes the ceiling of the span in the middle, not the reading", async () => {
    const view = await still();
    const lines = readout(view);
    expect(lines.present).toBe(true);
    expect(lines.title).toBe(CENTER_TITLE);
    expect(lines.value).toBe(siOf(READINGS.kit.max));
    expect(lines.value).not.toBe(siOf(READINGS.kit.value));
    expect(lines.subtitle).toBe(CENTER_SUBTITLE);
    expect(centerReport(view)).toContain(CENTER_TITLE);
  });

  it("stands the middle outside the image the screen reader is told to trust", async () => {
    const view = await still();
    expect(readout(view).insideImage).toBe(false);
    expect(centerReport(view)).toContain("standing over the chart rather than inside the image");
  });

  it("gives the dial one chip, in the series colour, with the line-and-dot swatch", async () => {
    const view = await still();
    const chips = legendButtons(view);
    expect(chips.length).toBe(1);
    expect(chips[0]?.textContent?.trim()).toBe(GAUGE_NAME);
    expect(chips[0]?.getAttribute("aria-pressed")).toBe("true");
    const swatch = swatchOf(chips[0] ?? null);
    expect(swatch.shape).toBe("line");
    expect(swatch.color).toBe(PALETTE_FIRST);
    expect(legendReport(view)).toContain("a line in");
  });

  it("paints the target in the kit's own red, mid-thickness, beside its words", async () => {
    const view = await still();
    const dot = stage(view).querySelector(TARGET_DOT_SELECTOR);
    expect(dot).not.toBeNull();
    expect(attribute(dot, "fill")).toBe(TARGET_HEX);
    expect(attribute(dot, "stroke")).toBe("#fff");
    expect(attribute(dot, "r")).toBe("5");
    const { cx, cy } = middle(view);
    const reach = Math.hypot(
      Number(attribute(dot, "cx")) - cx,
      Number(attribute(dot, "cy")) - cy,
    );
    const size = band(view);
    expect(reach).toBeGreaterThan(size.inner);
    expect(reach).toBeLessThan(size.outer);
    expect(targetReport(view)).toContain(TARGET_LABEL);
  });

  it("keeps the rail outside the band it was cut for", async () => {
    const view = await still();
    const lines = tickLinesOf(stage(view));
    expect(lines.length).toBe(kitRail.count + 1);
    const size = band(view);
    const { cx, cy } = middle(view);
    const reaches = lines
      .map((line) => tickRadii(line, cx, cy))
      .filter((found): found is { near: number; far: number } => found !== null);
    expect(Math.min(...reaches.map((found) => found.near))).toBeGreaterThan(size.outer);
    expect(ticksReport(view)).toContain(`${kitRail.count} intervals`);
  });
});

// ── The fills are the engine's own answers ───────────────────────────────────

describe("the fills are the engine's own answers", () => {
  const dialWith = async (zones: string, reading: string): Promise<View> => {
    const view = await still();
    if (zones !== "ramp") choose(view, "zones", zones);
    if (reading !== "kit") choose(view, "reading", reading);
    await settle();
    return view;
  };

  it("cuts every covered stretch into sixteen segments, as the engine blends them", async () => {
    const view = await still();
    const painted = fillsOf(segments(view));
    expect(painted.length).toBe(segmentCountOf(ZONE_SETS.ramp, READINGS.kit));
    expect(painted.length).toBe(ZONE_SUBDIVISIONS * 3);
    expect(painted).toEqual(segmentColorsOf(ZONE_SETS.ramp, READINGS.kit));
  });

  it("blends each stretch towards the one that follows it, across its own whole width", async () => {
    const view = await still();
    const painted = fillsOf(segments(view));
    const amber = ZONE_SETS.ramp[1]?.color ?? "";
    const red = ZONE_SETS.ramp[2]?.color ?? "";
    expect(painted[ZONE_SUBDIVISIONS]).toBe(
      lerpHex(amber, red, 1 - 1 / ZONE_SUBDIVISIONS),
    );
    expect(painted[ZONE_SUBDIVISIONS * 2 - 1]).toBe(amber);
    expect(hint(view)).toContain("towards that follower");
  });

  it("keeps its own grey for the stretches nobody covered, unblended", async () => {
    const view = await dialWith("gap", "kit");
    const painted = fillsOf(segments(view));
    expect(painted).toEqual(segmentColorsOf(ZONE_SETS.gap, READINGS.kit));
    expect(painted.filter((fill) => fill === FALLBACK_HEX).length).toBe(ZONE_SUBDIVISIONS * 3);
    expect(hint(view)).toContain("never towards the grey");
  });

  it("greys both sides of a lone stretch", async () => {
    const view = await dialWith("single", "kit");
    const painted = fillsOf(segments(view));
    expect(painted).toEqual(segmentColorsOf(ZONE_SETS.single, READINGS.kit));
    expect(painted.slice(0, ZONE_SUBDIVISIONS)).toEqual(
      new Array(ZONE_SUBDIVISIONS).fill(FALLBACK_HEX),
    );
    expect(painted.slice(-ZONE_SUBDIVISIONS)).toEqual(
      new Array(ZONE_SUBDIVISIONS).fill(FALLBACK_HEX),
    );
  });

  it("paints the later of two overlapping stretches over the earlier, and tells nobody", async () => {
    const view = await dialWith("overlap", "kit");
    const painted = fillsOf(segments(view));
    expect(painted.length).toBe(ZONE_SUBDIVISIONS * 4);
    expect(painted).toEqual(segmentColorsOf(ZONE_SETS.overlap, READINGS.kit));
    expect(hint(view)).toContain("drawn over the earlier");
  });

  it("refuses stretches nobody would type and paints the whole dial grey", async () => {
    const view = await dialWith("broken", "kit");
    const painted = fillsOf(segments(view));
    expect(painted.length).toBe(ZONE_SUBDIVISIONS);
    expect(painted.every((fill) => fill === FALLBACK_HEX)).toBe(true);
    expect(zonesReport(view)).toContain("3 bands asked for");
    expect(zonesReport(view)).toContain("1 distinct fill");
  });

  it("paints grey when no stretches were asked for at all", async () => {
    const view = await dialWith("none", "kit");
    const painted = fillsOf(segments(view));
    expect(painted.length).toBe(ZONE_SUBDIVISIONS);
    expect(painted.every((fill) => fill === FALLBACK_HEX)).toBe(true);
    expect(zonesReport(view)).toContain("0 bands asked for");
  });

  it("paints the carbon scale with the shipped page's own stretches", async () => {
    const view = await dialWith("co2", "co2");
    expect(fillsOf(segments(view))).toEqual(segmentColorsOf(ZONE_SETS.co2, READINGS.co2));
  });

  it("never paints the series colour into the band, whatever the caller called it", async () => {
    for (const mode of COLOR_MODE_IDS) {
      const view = await still();
      choose(view, "colorMode", mode);
      await settle();
      const wanted = COLOR_MODES[mode];
      const painted = fillsOf(segments(view));
      if (wanted !== "") expect(painted).not.toContain(wanted);
      expect(painted).toEqual(segmentColorsOf(ZONE_SETS.ramp, READINGS.kit));
    }
  });

  it("lays the stand-in under the colours at the very same radii", async () => {
    const view = await still();
    const stand = track(view);
    expect(stand).not.toBeNull();
    expect(attribute(stand, "opacity")).toBe(HINTS.TRACK_OPACITY);
    const size = band(view);
    const others = radiiOf(stand);
    expect(others?.outer).toBe(size.outer);
    expect(others?.inner).toBe(size.inner);
    expect(arcReport(view)).toContain("laid over a stand-in filled");
  });

  it("leaves no stand-in in the document once the reading touches the ceiling", async () => {
    const view = await still();
    expect(track(view)).not.toBeNull();
    expect(trackExpected(READINGS.kit)).toBe(true);
    choose(view, "reading", "full");
    await settle();
    expect(track(view)).toBeNull();
    expect(trackExpected(READINGS.full)).toBe(false);
    expect(arcReport(view)).toContain("with no stand-in in the document at all");
    expect(hint(view)).toContain("it is not in the document at all");
  });
});

// ── The rail outside the band ────────────────────────────────────────────────

describe("the rail outside the band", () => {
  it("puts one mark more than the count, the first and last on the ends of the sweep", async () => {
    const view = await still();
    const { cx, cy } = middle(view);
    const lines = tickLinesOf(stage(view));
    const expected = ticksOf(TICK_SETTINGS.kit, READINGS.kit, spanOf(), startOf(spanOf()));
    expect(lines.length).toBe(kitRail.count + 1);
    expect(lines.length).toBe(expected.length);
    const measured = lines.map((line) => tickAngleOf(line, cx, cy));
    expected.forEach((tick, index) => {
      const got = measured[index];
      expect(got === null).toBe(false);
      const wanted = ((tick.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const at = got ?? 0;
      // Compared as an angle, not as a number: nought radians and a full turn are the same place.
      const difference = Math.abs(Math.atan2(Math.sin(at - wanted), Math.cos(at - wanted)));
      expect(difference).toBeLessThan(0.001);
    });
  });

  it("strokes every fifth mark heavier than the ones between", async () => {
    const view = await still();
    const widths = tickLinesOf(stage(view)).map((line) => attribute(line, "stroke-width"));
    expect(widths[0]).toBe("1.5");
    expect(widths[1]).toBe("1");
    expect(widths[kitRail.majorEvery]).toBe("1.5");
    expect(widths.filter((width) => width === "1.5").length).toBe(
      Math.floor(kitRail.count / kitRail.majorEvery) + 1,
    );
  });

  it("stands each mark four pixels off the rim, and out by half its length between the big ones", async () => {
    const view = await still();
    const { cx, cy } = middle(view);
    const size = band(view);
    const lines = tickLinesOf(stage(view));
    const first = lines[0] ? tickRadii(lines[0], cx, cy) : null;
    const second = lines[1] ? tickRadii(lines[1], cx, cy) : null;
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(first?.near).toBeCloseTo(size.outer + 4, 1);
    expect(first?.far).toBeCloseTo(size.outer + 4 + kitRail.length, 1);
    expect(second?.far).toBeCloseTo(size.outer + 4 + kitRail.length / 2, 1);
  });

  it("shortens the rail and grows the rim when a shorter one is asked for", async () => {
    const view = await still();
    const kit = band(view).outer;
    choose(view, "ticks", "sparse");
    await settle();
    expect(band(view).outer).toBeCloseTo(kit + 4, 1);
    choose(view, "ticks", "dense");
    await settle();
    expect(band(view).outer).toBeCloseTo(kit - 1, 1);
    expect(tickLinesOf(stage(view)).length).toBe(tickShape(TICK_SETTINGS.dense).count + 1);
  });

  it("keeps the very same rim when no rail was asked for at all", async () => {
    const view = await still();
    const kit = band(view).outer;
    expect(tickLinesOf(stage(view)).length).toBe(kitRail.count + 1);
    choose(view, "ticks", "off");
    await settle();
    expect(tickLinesOf(stage(view)).length).toBe(0);
    expect(band(view).outer).toBeCloseTo(kit, 1);
    expect(ticksReport(view)).toContain("no marks at all");
    expect(hint(view)).toContain("the reservation is made from the kit's own length");
  });

  it("draws no marks on a span whose two ends are the same number", async () => {
    const view = await still();
    choose(view, "reading", "flat");
    await settle();
    expect(tickLinesOf(stage(view)).length).toBe(0);
    expect(ticksOf(TICK_SETTINGS.kit, READINGS.flat, spanOf(), startOf(spanOf()))).toEqual([]);
  });
});

// ── The sweep and the start ──────────────────────────────────────────────────

describe("the sweep the engine settles", () => {
  const dialSweep = async (span: string, start: string): Promise<{ start: number; sweep: number }> => {
    const view = await still();
    if (span !== "kit") choose(view, "arcSpan", span);
    if (start !== "kit") choose(view, "startAngle", start);
    await settle();
    // The arcs live around their own origin; the group's translate does the moving.
    const found = bandOf(segments(view), 0, 0);
    if (!found) throw new Error("no band to measure");
    return { start: found.start, sweep: found.sweep };
  };

  const wrap = (angle: number): number => ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  it("covers three quarters of a turn, centring the gap at six o'clock", async () => {
    const seen = await dialSweep("kit", "kit");
    expect(seen.sweep).toBeCloseTo(spanOf(), 2);
    expect(Math.abs(seen.start - wrap(startOf(spanOf())))).toBeLessThan(0.02);
  });

  it("closes to half a turn when half a turn is asked for", async () => {
    const seen = await dialSweep("half", "kit");
    expect(seen.sweep).toBeCloseTo(Math.PI, 2);
  });

  it("holds a sliver up at the engine's own floor", async () => {
    const seen = await dialSweep("sliver", "kit");
    expect(seen.sweep).toBeCloseTo(spanOf(ARC_SPANS.sliver?.value), 3);
    expect(ARC_SPANS.sliver.value).toBeLessThan(spanOf(ARC_SPANS.sliver.value));
  });

  it("moves where the band starts when the caller names a start", async () => {
    const bottom = await dialSweep("kit", "bottom");
    expect(Math.abs(bottom.start - wrap(START_ANGLES.bottom?.value ?? 0))).toBeLessThan(0.02);
    const top = await dialSweep("kit", "top");
    expect(Math.min(top.start, Math.PI * 2 - top.start)).toBeLessThan(0.02);
  });

  it("leaves nothing to hit in the gap the sweep gives up", async () => {
    const view = await still();
    const size = band(view);
    await aimAt(view, size.outer + 5, SIDE);
    expect(card(view)).not.toBeNull();
    await aimAt(view, size.outer + 5, BELOW);
    expect(card(view)).toBeNull();
    expect(readout(view).title).toBe(CENTER_TITLE);
    expect(hint(view)).toContain("the gap at the bottom of a dial");
  });

  it("refuses the pointer over the hole it was cut with", async () => {
    const view = await still();
    const size = band(view);
    await aimAt(view, size.inner * 0.5, SIDE);
    expect(card(view)).toBeNull();
  });
});

// ── What the engine does to figures it cannot draw ───────────────────────────

describe("what the engine does to figures it cannot draw", () => {
  it("raises a reading below the floor to the floor, and paints from there", async () => {
    const view = await still();
    choose(view, "reading", "floor");
    await settle();
    expect(READINGS.floor.value).toBeLessThan(READINGS.floor.min);
    expect(clamped(READINGS.floor)).toBe(READINGS.floor.min);
    expect(track(view)).not.toBeNull();
    expect(fillsOf(segments(view))).toEqual(segmentColorsOf(ZONE_SETS.ramp, READINGS.kit));
    expect(hint(view)).toContain("raised to it rather than refused");
  });

  it("quotes a reading outside the span as the caller wrote it, and paints the clamped one", async () => {
    const view = await still();
    choose(view, "reading", "floor");
    await settle();
    const size = band(view);
    await aimAt(view, size.outer + 5, SIDE);
    const blocks = Array.from(card(view)?.querySelectorAll("div") ?? []);
    expect(blocks.length).toBeGreaterThan(1);
    expect(card(view)?.textContent).toContain(String(READINGS.floor.value));
    expect(clamped(READINGS.floor)).not.toBe(READINGS.floor.value);
  });

  it("draws the arc from the floor on a reading that is not a number, and says so", async () => {
    const view = await still();
    flip(view, "nonFinite");
    await settle();
    expect(Number.isNaN(NAN_VALUE)).toBe(true);
    expect(hint(view)).toContain("not a number");
    expect(fillsOf(segments(view))).toEqual(segmentColorsOf(ZONE_SETS.ramp, READINGS.kit));
    expect(track(view)).not.toBeNull();
  });

  it("refuses arithmetic on a span whose two ends are the same number", async () => {
    const view = await still();
    choose(view, "reading", "flat");
    await settle();
    expect(spanUsable(READINGS.flat.min, READINGS.flat.max)).toBe(false);
    const painted = fillsOf(segments(view));
    expect(painted.length).toBe(ZONE_SUBDIVISIONS);
    expect(painted.every((fill) => fill === FALLBACK_HEX)).toBe(true);
    expect(stage(view).querySelector(TARGET_DOT_SELECTOR)).toBeNull();
    expect(stage(view).querySelector(TARGET_TEXT_SELECTOR)).toBeNull();
    expect(targetReport(view)).toContain("is not in the document");
    expect(readout(view).value).toBe(siOf(0));
    expect(stage(view).textContent).not.toContain("No data");
  });

  it("quotes the ceiling of whatever span it was given", async () => {
    const view = await still();
    choose(view, "reading", "co2");
    await settle();
    expect(readout(view).value).toBe(siOf(READINGS.co2.max));
    choose(view, "reading", "flat");
    await settle();
    expect(readout(view).value).toBe(siOf(0));
  });
});

// ── The hole ─────────────────────────────────────────────────────────────────

describe("the hole", () => {
  it("unmounts the middle readout when the geometry is given no hole at all", async () => {
    const view = await still();
    expect(readout(view).present).toBe(true);
    choose(view, "hole", "0");
    await settle();
    expect(readout(view).present).toBe(false);
    expect(centerReport(view)).toContain("a hole of zero");
    expect(segments(view).length).toBeGreaterThan(0);
  });

  it("leaves the band with no thickness when the hole is the whole rim", async () => {
    const view = await still();
    choose(view, "hole", "1");
    await settle();
    const size = band(view);
    expect(size.inner).toBe(size.outer);
    expect(HOLES.flat).toBe(1);
    expect(readout(view).present).toBe(true);
  });

  it("cuts the hole as the ratio it was handed", async () => {
    const view = await still();
    const kit = band(view);
    expect(kit.inner / kit.outer).toBeCloseTo(HOLES.kit, 4);
    choose(view, "hole", "0.9");
    await settle();
    const thin = band(view);
    expect(thin.outer).toBeCloseTo(kit.outer, 1);
    expect(thin.inner / thin.outer).toBeCloseTo(HOLES.thin, 4);
  });

  it("sizes the readout's box off the hole, with the kit's own floor", async () => {
    const view = await still();
    const size = band(view);
    const expected = Math.max(80, size.inner * 1.7);
    expect(Number(readout(view).boxWidth)).toBeCloseTo(expected, 1);
  });
});

// ── The pointer ──────────────────────────────────────────────────────────────

describe("the pointer", () => {
  it("never answers at all without the element that switches it on", async () => {
    const view = await still();
    expect(hoverRect(view)).not.toBeNull();
    flip(view, "hover");
    await settle();
    expect(hoverRect(view)).toBeNull();
    expect(card(view)).toBeNull();
    expect(pointerReport(view)).toContain("the element that switches the pointer on is missing");
    expect(hint(view)).not.toContain("hit as one thing");
  });

  it("raises a card naming the dial and quoting the reading, opened on the title", async () => {
    const view = await still();
    const size = band(view);
    await aimAt(view, size.outer + 5, SIDE);
    const node = card(view);
    expect(node).not.toBeNull();
    const blocks = Array.from(node?.querySelectorAll("div") ?? []);
    expect(blocks.length).toBe(2);
    expect(blocks[0]?.textContent?.trim()).toBe(CHART_TITLE);
    expect(node?.textContent).toContain(GAUGE_NAME);
    expect(node?.textContent).toContain(siOf(READINGS.kit.value));
    expect(pointerReport(view)).toContain("the card is up");
  });

  it("turns the middle over to the series name, the reading and a share of the ceiling", async () => {
    const view = await still();
    expect(readout(view).title).toBe(CENTER_TITLE);
    const size = band(view);
    await aimAt(view, size.outer + 5, SIDE);
    const after = readout(view);
    expect(after.title).toBe(GAUGE_NAME);
    expect(after.value).toBe(siOf(READINGS.kit.value));
    expect(after.subtitle).toContain("% of total");
    expect(Number.parseInt(after.subtitle, 10)).toBe(
      Math.round((READINGS.kit.value / READINGS.kit.max) * 100),
    );
    expect(hint(view)).toContain("a share of the ceiling");
  });

  it("answers out beyond the painted rim, which is where the two rims disagree", async () => {
    const view = await still();
    const size = band(view);
    expect(size.outer + 5).toBeGreaterThan(size.outer);
    await aimAt(view, size.outer + 5, SIDE);
    expect(card(view)).not.toBeNull();
    await aimAt(view, size.outer + 30, SIDE);
    expect(card(view)).not.toBeNull();
    await aimAt(view, size.outer + 60, SIDE);
    expect(card(view)).toBeNull();
  });

  it("stops answering once the chip has taken the dial out", async () => {
    const view = await still();
    const size = band(view);
    const chip = legendButtons(view)[0];
    expect(chip).toBeDefined();
    fireEvent.click(chip ?? new HTMLElement());
    await settle();
    expect(groupOpacity(group(view))).toBe("0");
    expect(legendButtons(view)[0]?.getAttribute("aria-pressed")).toBe("false");
    await aimAt(view, size.outer + 5, SIDE);
    expect(card(view)).toBeNull();
    expect(hint(view)).toContain("opacity to nought");
  });

  it("paints the card's line and the hovered figure with the resolved colour", async () => {
    const view = await still();
    choose(view, "colorMode", "tone");
    await settle();
    expect(swatchOf(legendButtons(view)[0] ?? null).color).toBe(TONE_HEX);
    const size = band(view);
    await aimAt(view, size.outer + 5, SIDE);
    // The card's own dot carries the same colour and cannot be read back here: the kit writes it
    // with the `background` shorthand, which jsdom drops from the style attribute. The last block
    // of this file guards that line from the source instead.
    expect(card(view)?.textContent).toContain(GAUGE_NAME);
    const figure = Array.from(stage(view).querySelectorAll<HTMLElement>("div")).find(
      (node) => (node.textContent ?? "").trim() === siOf(READINGS.kit.value),
    );
    expect(saysColour(figure, TONE_HEX)).toBe(true);
    expect(fillsOf(segments(view))).toEqual(segmentColorsOf(ZONE_SETS.ramp, READINGS.kit));
  });

  it("falls back to the palette for a tone nobody has heard of, without an error", async () => {
    const view = await still();
    choose(view, "colorMode", "unknown");
    await settle();
    expect(swatchOf(legendButtons(view)[0] ?? null).color).toBe(PALETTE_FIRST);
    expect(stage(view).textContent).not.toContain("Chart failed to render");
  });
});

// ── The painter, the loader and the box ──────────────────────────────────────

describe("the painter, the loader and the box", () => {
  it("keeps no shape in the document when the canvas painter is asked for", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    const node = plot(view);
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(node?.getAttribute("aria-label")).toBe(CHART_TITLE);
    expect(group(view)).toBeNull();
    expect(stage(view).querySelectorAll("path").length).toBe(0);
    expect(legendButtons(view).length).toBe(1);
    expect(readout(view).present).toBe(true);
    expect(arcReport(view)).toContain("keeps no band, segments, rail or dot in the document");
    expect(hint(view)).toContain("the series registers a draw function and returns nothing");
  });

  it("replaces the dial with the skeleton and takes the chrome with it", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).not.toBeNull();
    expect(plot(view)).toBeNull();
    expect(legendButtons(view).length).toBe(0);
    expect(readout(view).present).toBe(false);
    expect(stage(view).querySelector("[aria-busy='true']")).not.toBeNull();
    expect(arcReport(view)).toContain("skeleton stands in for the whole dial");
    expect(plotReport(view)).toContain("the loading skeleton replaced it");
  });

  it("arrives at the shared loader, with its own status region, for the spinner kind", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "spinner");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).toBeNull();
    const status = stage(view).querySelector('[role="status"]');
    expect(status).not.toBeNull();
    expect(status?.textContent).toContain(HINTS.SPINNER_LOADING_EN);
    expect(plot(view)).not.toBeNull();
  });

  it("leaves the progress loader at nought, because the dial's own fraction is never asked for", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "progress");
    await settle();
    const bar = stage(view).querySelector('[role="progressbar"]');
    expect(bar).not.toBeNull();
    expect(bar?.getAttribute("aria-valuenow")).toBe("0");
    expect(bar?.getAttribute("aria-valuenow")).not.toBe(String(READINGS.kit.value));
    expect(ROOT_SOURCE).toContain("progress={loaderProgress}");
  });

  it("shrinks the band when the chart is given a shorter box, and only by the short side", async () => {
    const view = await still();
    const before = band(view).outer;
    typeInto(view, "height", "240");
    await settle();
    expect(band(view).outer).toBeLessThan(before);
    expect(box(view)?.style.height).toBe("240px");
  });

  it("leaves the dimming to the series that consult the context for it", async () => {
    const view = await still();
    choose(view, "hoverDim", "0.05");
    await settle();
    const size = band(view);
    await aimAt(view, size.outer + 5, SIDE);
    expect(groupOpacity(group(view))).toBe("1");
    expect(pointerReport(view)).toContain("reaches nothing");
    expect(SERIES_SOURCE).not.toContain("hoverDim");
  });
});

// ── The entrance ─────────────────────────────────────────────────────────────

describe("the entrance", () => {
  it("squeezes every segment along its own sweep rather than revealing a finished dial", async () => {
    const view = render(<GaugeChartPlayground />);
    await settle(1);
    expect(fillsOf(segments(view)).length).toBe(segmentCountOf(ZONE_SETS.ramp, READINGS.kit));
    const early = [0, 8, 24, 47].map((index) => segmentSweep(view, index));
    expect(Math.max(...early)).toBeLessThan(0.02);
    await settle(45);
    const grown = [0, 8, 24, 47].map((index) => segmentSweep(view, index));
    const quiet = await still();
    const resting = [0, 8, 24, 47].map((index) => segmentSweep(quiet, index));
    grown.forEach((sweep, index) => {
      expect(sweep).toBeGreaterThan(0.02);
      expect(Math.abs(sweep - (resting[index] ?? 0))).toBeLessThan(0.02);
    });
    expect(hint(view)).toContain("a whole band drawn thin");
  });

  it("is skipped outright when the caller says no motion", async () => {
    const view = await still();
    expect([0, 8, 24, 47].every((index) => segmentSweep(view, index) > 0.02)).toBe(true);
  });

  it("never asks the entrance what kind it was, which is why the kind changes nothing", async () => {
    const early = await open();
    choose(early, "animType", "fade");
    choose(early, "easing", "linear");
    choose(early, "animType", "radial");
    await settle(1);
    expect(fillsOf(segments(early)).length).toBe(segmentCountOf(ZONE_SETS.ramp, READINGS.kit));
    expect(SERIES_SOURCE).not.toContain("animType");
    expect(SERIES_SOURCE).not.toContain("easing");
    expect(SERIES_SOURCE).toContain("const p = animationsDisabled ? 1 : progress;");
  });
});

// ── The Code view ────────────────────────────────────────────────────────────

describe("the Code view prints what the stage paints", () => {
  it("imports the kit and hoists the two things the dial is written from", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(code).toContain("const reading = { value: 62, min: 0, max: 100 };");
    expect(code).toContain("const zones = [");
    expect(code).toContain('{ from: 0, to: 70, color: "#10b981" },');
    expect(code).toContain("value={reading.value}");
    expect(code).toContain("min={reading.min}");
    expect(code).toContain("max={reading.max}");
    expect(code).toContain("zones={zones}");
    expect(code).toContain('name="Burn rate"');
  });

  it("moves the reading and the bands together when the levers move them", () => {
    const code = printed({ reading: "co2", zones: "single" });
    expect(code).toContain("const reading = { value: 422.8, min: 280, max: 450 };");
    expect(code).toContain('{ from: 30, to: 70, color: "#f97316" },');
    expect(code).not.toContain("min: 0, max: 100");
  });

  it("prints the rail it paints, and prints nothing when no rail was asked for", () => {
    expect(printed()).toContain("ticks={{ count: 20 }}");
    expect(printed({ ticks: "off" })).not.toContain("ticks=");
    expect(printed({ ticks: "dense" })).toContain(
      "ticks={{ count: 40, majorEvery: 5, length: 9 }}",
    );
  });

  it("keeps what the engine already assumes out of the snippet", () => {
    expect(printed()).not.toContain("arcSpan=");
    expect(printed()).not.toContain("startAngle=");
    expect(printed()).not.toContain("innerRadius=");
    expect(printed({ arcSpan: "half" })).toContain("arcSpan={Math.PI}");
    expect(printed({ arcSpan: "full" })).toContain("arcSpan={Math.PI * 2}");
    expect(printed({ startAngle: "bottom" })).toContain("startAngle={Math.PI}");
    expect(printed({ hole: "0.6" })).toContain("innerRadius={0.6}");
  });

  it("prints the target only while it is asked for, and its words with it", () => {
    expect(printed()).toContain("target={90}");
    expect(printed()).toContain('targetLabel="Freeze line"');
    const off = printed({ target: false });
    expect(off).not.toContain("target=");
    expect(off).not.toContain("targetLabel=");
  });

  it("prints the colour it was given and nothing when nobody chose one", () => {
    expect(printed()).not.toContain("color=");
    expect(printed({ colorMode: "tone" })).toContain('color="fuchsia"');
    expect(printed({ colorMode: "literal" })).toContain('color="#7c3aed"');
  });

  it("prints the animation the way the root will read it", () => {
    expect(printed()).not.toContain("animation=");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ easing: "linear" })).toContain('animation={{ easing: "linear" }}');
    expect(printed({ animType: "sweep", duration: 2000 })).toContain(
      'animation={{ type: "sweep", duration: 2000 }}',
    );
  });

  it("prints the chrome the stage mounts, and only that", () => {
    expect(printed()).toContain("<Chart.Legend");
    expect(printed()).toContain("<Chart.Tooltip");
    expect(printed()).toContain("<Chart.Hover");
    expect(printed({ legend: false })).not.toContain("<Chart.Legend");
    expect(printed({ hover: false })).not.toContain("<Chart.Hover");
    expect(printed({ hover: false })).not.toContain("<Chart.Tooltip");
    expect(printed({ popup: false })).not.toContain("<Chart.Tooltip");
    expect(printed({ loading: true, loaderType: "spinner" })).toContain('loaderType="spinner"');
    expect(printed({ loading: true })).toContain("loading");
    expect(printed()).not.toContain("loaderType=");
    expect(printed({ renderer: "canvas" })).toContain("<Chart.Canvas");
    expect(printed({ renderer: "canvas" })).not.toContain("<Chart.Svg");
  });

  it("prints no attribute the element it is printed on does not declare", () => {
    const code = printed({ loading: true, hover: true, popup: true, legend: true });
    const cases: [string, string][] = [
      ["Chart.Svg", "ChartRootProps"],
      ["Chart.Gauge", "GaugeSeriesProps"],
      ["Chart.PieCenter", "PieCenterProps"],
      ["Chart.Title", "TitleProps"],
    ];
    for (const [tag, iface] of cases) {
      const declared = interfaceKeys(iface);
      const names = printedAttributes(code, tag);
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) expect(declared).toContain(name);
    }
  });

  it("keeps the source out of the reader's face", () => {
    for (const field of GAUGE_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
      if (field.kind === "choice") {
        for (const option of field.options) expect(hasCitation(option.label)).toBe(false);
      }
    }
    for (const one of GAUGE_GROUPS) expect(hasCitation(one.title)).toBe(false);
    for (const source of GAUGE_CONFIG.data ?? []) {
      expect(hasCitation(source.label)).toBe(false);
      if (source.note) expect(hasCitation(source.note)).toBe(false);
    }
    for (const [name, value] of Object.entries(HINTS)) {
      if (!name.startsWith("HINT_") || typeof value !== "string") continue;
      expect(hasCitation(value)).toBe(false);
    }
  });

  it("prints no citation in the example file the code view writes", () => {
    for (const changes of [
      {},
      { reading: "co2", zones: "broken", ticks: "off" },
      { renderer: "canvas", loading: true, loaderType: "progress" },
      { arcSpan: "sliver", startAngle: "top", hole: "0" },
    ]) {
      const comments = printed(changes)
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.startsWith("//"))
        .map((line) => line.replace(/^\/\/\s*/, ""));
      expect(comments.length).toBeGreaterThan(0);
      for (const comment of comments) expect(hasCitation(comment)).toBe(false);
    }
  });
});

// ── The levers ───────────────────────────────────────────────────────────────

describe("the levers all move something a reader can see", () => {
  it("groups every field once, under a group that exists", () => {
    const seen = new Set<string>();
    for (const field of GAUGE_FIELDS) {
      expect(GAUGE_GROUPS.some((one) => one.id === field.group)).toBe(true);
      expect(seen.has(field.id)).toBe(false);
      seen.add(field.id);
      expect(field.label.length).toBeGreaterThan(0);
    }
    expect(GAUGE_FIELD_IDS.length).toBe(GAUGE_FIELDS.length);
  });

  it("gives every choice a label and a value nobody else uses", () => {
    for (const field of GAUGE_FIELDS) {
      if (field.kind !== "choice") continue;
      const values = new Set<string>();
      for (const option of field.options) {
        expect(option.label.length).toBeGreaterThan(0);
        expect(values.has(option.value)).toBe(false);
        values.add(option.value);
      }
      expect(field.default === undefined || values.has(field.default)).toBe(true);
    }
  });

  it("keeps every lever a field, and every lever out of the snippet", () => {
    for (const id of GAUGE_LEVER_IDS) {
      expect(GAUGE_FIELD_IDS).toContain(id);
      expect(fieldOf(id).prop).toBeNull();
    }
    expect(GAUGE_LEVER_IDS.length).toBeGreaterThan(10);
    for (const id of ["reading", "zones", "ticks", "arcSpan", "startAngle", "nonFinite"]) {
      expect(GAUGE_LEVER_IDS).toContain(id);
    }
  });

  it("moves the painted document, not just the printed code, for every lever at once", async () => {
    const view = await still();
    const before = [
      arcReport(view),
      zonesReport(view),
      ticksReport(view),
      targetReport(view),
      centerReport(view),
      legendReport(view),
    ].join("\n");
    choose(view, "reading", "co2");
    choose(view, "zones", "none");
    choose(view, "ticks", "off");
    choose(view, "hole", "0.6");
    choose(view, "arcSpan", "half");
    choose(view, "colorMode", "tone");
    flip(view, "target");
    flip(view, "legend");
    flip(view, "popup");
    await settle(2);
    const after = [
      arcReport(view),
      zonesReport(view),
      ticksReport(view),
      targetReport(view),
      centerReport(view),
      legendReport(view),
    ].join("\n");
    expect(after).not.toBe(before);
    expect(tickLinesOf(stage(view)).length).toBe(0);
    expect(stage(view).querySelector(TARGET_DOT_SELECTOR)).toBeNull();
    expect(legendButtons(view).length).toBe(0);
    expect(fillsOf(segments(view)).every((fill) => fill === FALLBACK_HEX)).toBe(true);
    expect(swatchOf(legendButtons(view)[0] ?? null).shape).toBe("nothing");
  });
});

// ── What the page says about the kit ─────────────────────────────────────────

describe("what the page says about the kit", () => {
  it("writes no key handling anywhere in the chart, which is why the table has three rows", () => {
    const files = [
      "react/src/components/chart/react/ChartRoot.tsx",
      "react/src/components/chart/react/ChartGroup.tsx",
      "react/src/components/chart/react/features/Legend.tsx",
      "react/src/components/chart/react/features/Tooltip.tsx",
      "react/src/components/chart/react/features/PieCenter.tsx",
      "react/src/components/chart/react/series/GaugeSeries.tsx",
    ];
    for (const file of files) {
      const text = repoFile(file);
      expect(/onKeyDown|onKeyUp|onKeyPress|tabIndex/.test(text)).toBe(false);
    }
    expect(GAUGE_KEYBOARD.flatMap((binding) => binding.keys).sort()).toEqual([
      "Enter",
      "Space",
      "Tab",
    ]);
    for (const binding of GAUGE_KEYBOARD) {
      expect(binding.keys.length).toBeGreaterThan(0);
      // Read as the sentence it has to be: the row type allows markup here, and markup would make
      // the length and the citation check below meaningless rather than true.
      const action = typeof binding.action === "string" ? binding.action : "";
      expect(action.length).toBeGreaterThan(0);
      expect(hasCitation(action)).toBe(false);
    }
    expect(LEGEND_SOURCE).toContain("aria-pressed");
  });

  it("paints the uncovered span with the engine's own grey, not with the colour it was given", () => {
    expect(ENGINE_SOURCE).toContain('const fallbackColor = "#e5e7eb";');
    expect(SERIES_SOURCE).not.toContain("fallbackColor");
    expect(FALLBACK_HEX).toBe("#e5e7eb");
    expect(PROPS_SOURCE).toContain("Fallback color when no zones cover a span");
  });

  it("paints the stand-in at the band's own radii, faint, and not shrunk by anything", () => {
    const block = SERIES_SOURCE.slice(
      SERIES_SOURCE.indexOf("{/* Track (remaining span) */}"),
      SERIES_SOURCE.indexOf("{/* Value arc zones */}"),
    );
    expect(block.length).toBeGreaterThan(0);
    expect(block).toContain("final.innerRadius");
    expect(block).toContain("final.outerRadius");
    expect(block).toContain("opacity={0.35}");
    expect(block).toContain("fill={trackColor}");
    expect(block).not.toContain("0.92");
    expect(block).not.toContain("0.96");
  });

  it("paints the card's dot from the series colour, which jsdom cannot show", () => {
    const tooltip = repoFile("react/src/components/chart/react/features/Tooltip.tsx");
    expect(tooltip).toContain("background: it.color");
    expect(ROOT_SOURCE).toContain("color: s.color");
  });

  it("describes the three shipped dials as they are actually written", () => {
    const burn = repoFile(EXAMPLES.burn);
    const co2 = repoFile(EXAMPLES.co2);
    const temp = repoFile(EXAMPLES.temp);
    // The guardrail leans on the engine for its shape and asks only for the rail and the line.
    expect(burn).not.toContain("arcSpan");
    expect(burn).not.toContain("innerRadius");
    expect(burn).toContain("ticks={");
    expect(burn).toContain("target=");
    expect(burn).not.toContain("targetLabel");
    // The other two write their shape out and ask for no rail at all.
    for (const example of [co2, temp]) {
      expect(example).toContain("arcSpan=");
      expect(example).toContain("innerRadius=");
      expect(example).not.toContain("ticks=");
    }
    expect(co2).not.toContain("targetLabel");
    expect(temp).toContain("targetLabel=");
    expect(co2).toContain("render={");
    expect(temp).not.toContain("render={");
    // And the promise none of them can keep: the clock is gated on a signature built out of rows the
    // dial does not have.
    expect(SERIES_UTILS_SOURCE).toContain("data: [],");
    expect(ROOT_SOURCE).toContain("const a = d.data;");
  });

  it("measures the hit band off a rim the series never paints", () => {
    expect(ROOT_SOURCE).toContain("const outer = Math.min(area.width, area.height) / 2 - 8;");
    expect(ROOT_SOURCE).toContain("if (dist < inner * 0.9 || dist > outer * 1.1) return null;");
    expect(ROOT_SOURCE).toContain("if (a > sweep) return null;");
    expect(SERIES_SOURCE).toContain(
      "Math.min(area.width, area.height) / 2 - 8 - ((d?.gaugeTicks?.length ?? 8) + 10),",
    );
  });

  it("settles the entrance kind for the dial, which never asks what it was", () => {
    for (const name of ["renderer", "area", "progress", "theme", "animationsDisabled"]) {
      expect(SERIES_SOURCE).toContain(name);
    }
    expect(SERIES_SOURCE).not.toContain("hoverDim");
    expect(SERIES_SOURCE).not.toContain("animType");
  });

  it("excuses the dial from emptiness by name, so its own two English lines are unreachable", () => {
    expect(ROOT_SOURCE).toContain('=== "gauge"');
    expect(ROOT_SOURCE).toMatch(/>\s*No data\s*</);
    expect(ROOT_SOURCE).toContain("Chart failed to render");
    expect(SERIES_SOURCE).not.toContain("No data");
  });

  it("writes the three lines of the middle from the hole it was handed", () => {
    expect(CENTER_SOURCE).toContain("if (!pres || pres.innerRadius <= 0) return null;");
    expect(CENTER_SOURCE).toContain("Math.max(80, pres.innerRadius * 1.7)");
    expect(CENTER_SOURCE).toContain("props.value ?? fmt(state.total)");
    expect(SERIES_SOURCE).toContain("total: max > min ? max : 0");
  });

  it("prints the API tables the page renders, with something to say about every prop", () => {
    for (const table of [
      GAUGE_ROOT_TABLE,
      GAUGE_SERIES_TABLE,
      GAUGE_CENTER_TABLE,
      GAUGE_FEATURES_TABLE,
    ]) {
      expect(table.length).toBeGreaterThan(3);
      for (const row of table) {
        expect(row.name.length).toBeGreaterThan(0);
        // The row type allows markup in a description; these tables hold plain sentences, and a
        // non-string would read as the empty one and fail the length below.
        const said = typeof row.description === "string" ? row.description : "";
        expect(said.length).toBeGreaterThan(20);
        expect(hasCitation(said)).toBe(false);
      }
    }
  });

  it("quotes lines the kit really wrote, one after another, at the line it says", () => {
    const sets = [GAUGE_SERIES_EXCERPTS, GAUGE_ENGINE_EXCERPTS, GAUGE_ROOT_EXCERPTS];
    let blocks = 0;
    for (const set of sets) {
      for (const excerpt of set) {
        expect(excerpt.from.length).toBeGreaterThan(0);
        const lines = repoFile(excerpt.filename).split("\n");
        const body = excerpt.code
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line !== "");
        expect(body.length).toBeGreaterThan(1);
        // Sought as a whole block rather than by its first line, which for one excerpt is a lone
        // brace. Blank lines the excerpt leaves out are stepped over, so what is quoted still
        // stands in the file in order with nothing else written between it.
        const walksFrom = (at: number): boolean => {
          let cursor = at;
          for (const want of body) {
            while (cursor < lines.length && (lines[cursor] ?? "").trim() === "") cursor += 1;
            if ((lines[cursor] ?? "").trim() !== want) return false;
            cursor += 1;
          }
          return true;
        };
        const starts = lines
          .map((line, index) => (line.trim() === (body[0] ?? "") ? index : -1))
          .filter((index) => index >= 0);
        expect(starts.length).toBeGreaterThan(0);
        expect(starts.some(walksFrom)).toBe(true);
        expect(excerpt.from.startsWith(`${excerpt.filename} — `)).toBe(true);
        blocks += 1;
      }
    }
    expect(blocks).toBe(14);
  });

  it("names the one string near this chart that a catalogue holds", () => {
    const spinner = repoFile("react/src/components/Spinner.tsx");
    expect(spinner).toContain('t("kit.spinner.loading")');
    expect(HINTS.SPINNER_LOADING_KEY).toBe("kit.spinner.loading");
    const en = repoFile("common/i18n/builtIn/en.ts");
    const de = repoFile("common/i18n/builtIn/de.ts");
    expect(en).toContain(`loading: "${HINTS.SPINNER_LOADING_EN}"`);
    expect(de).toContain(`loading: "${HINTS.SPINNER_LOADING_DE}"`);
    expect(en).not.toContain("chart.");
    // Nothing the dial paints reaches a translation table: none of the files behind it imports the
    // kit's hook, and none of them writes a kit key.
    for (const source of [
      ROOT_SOURCE,
      SERIES_SOURCE,
      PROPS_SOURCE,
      ENGINE_SOURCE,
      LEGEND_SOURCE,
      CENTER_SOURCE,
    ]) {
      expect(source).not.toMatch(/useTranslation|from "\.\.?\/+i18n|t\("kit\./);
    }
  });

  it("keeps every reading and band set the stage can be shown", () => {
    for (const id of READING_IDS) {
      expect(READINGS[id]).toBeDefined();
      expect(Number.isFinite(READINGS[id]?.min ?? NaN)).toBe(true);
    }
    expect(Object.keys(ZONE_SETS).length).toBe(7);
    expect(ZONE_SETS.none).toEqual([]);
    expect(ZONE_SETS.overlap.length).toBe(2);
  });
});

describe("the words a reader deletes", () => {
  it("takes the word off the chip when the name field is emptied", async () => {
    const view = await still();
    expect(legendButtons(view)[0]?.textContent?.trim()).toBe(GAUGE_NAME);
    typeInto(view, "name", "");
    await settle();
    const chips = legendButtons(view);
    expect(chips.length).toBe(1);
    // Whatever the kit falls back to for a name that is not there, it is no longer the word
    // the reader deleted — and the snippet beside the stage says `name=""`, so the two hold
    // the same answer.
    expect(chips[0]?.textContent?.trim()).not.toBe(GAUGE_NAME);
    // The report reads the chip rather than the state, so it quotes the nothing that is left.
    expect(legendReport(view)).toContain("“”");
    expect(legendReport(view)).toContain("swatch a line in");
  });

  it("keeps the marker and loses its sentence when the label field is emptied", async () => {
    const view = await still();
    expect(stage(view).querySelector(TARGET_DOT_SELECTOR)).not.toBeNull();
    expect(stage(view).querySelector(TARGET_TEXT_SELECTOR)).not.toBeNull();
    typeInto(view, "targetLabel", "");
    await settle();
    expect(stage(view).querySelector(TARGET_DOT_SELECTOR)).not.toBeNull();
    expect(stage(view).querySelector(TARGET_TEXT_SELECTOR)).toBeNull();
  });
});
