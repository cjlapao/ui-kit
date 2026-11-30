/**
 * Guards for the Candlestick playground's Code view and for every claim the page
 * makes.
 *
 * Three sources of truth, none of them memory: what `candlestickCode` really prints,
 * what the interfaces, the engine and the two renderers really say under
 * `react/src/components/chart/`, and what the built-in catalog really contains. The
 * findings worth guarding are that the snippet never prints an attribute the interface
 * of the element it is printed on does not declare; that the width nobody passes is
 * sixty per cent of the step and then capped at fourteen pixels while a width somebody
 * passes is drawn as written; that the close, and only the close, decides the colour,
 * the pointer's number and the pill above the wick; that a flat session is raised to
 * one pixel and coloured as though it had risen; that the three keys in the keyboard
 * table are the only ones the chart can answer because the chart tree has no key
 * handling at all; and that the kit writes two English lines itself, with no
 * dictionary behind them, while its loader writes none whatever.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  CANDLESTICK_CHART_CONFIG,
  CANDLESTICK_CHART_FIELDS,
  CANDLESTICK_CHART_GROUPS,
  CANDLESTICK_CHART_FIELD_IDS,
  CANDLESTICK_CHART_LEVER_IDS,
  candlestickCode,
} from "./candlestickChartPlayground";
import {
  AMBER_HEX,
  AXIS_LABEL,
  BAND_PADDING,
  BODY_CAP_PX,
  CANDLE_AXIS_TABLE,
  CANDLE_ENGLISH_ONLY,
  CANDLE_NAME,
  CANDLE_NEVER_IN_CATALOG,
  CANDLE_ROOT_EXCERPTS,
  CANDLE_ROOT_TABLE,
  CANDLE_SERIES_EXCERPTS,
  CANDLE_SERIES_TABLE,
  CANDLE_TRANSLATED_BY_CALLER,
  CHART_TITLE,
  COMPACT_SESSIONS,
  DOJI_PRICE,
  DOWN_HEX,
  HIGH_WATER,
  HINT_ACCESSORS,
  HINT_AXES,
  HINT_BODY,
  HINT_CANDLE,
  HINT_DOJI,
  HINT_HOLLOW,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_OHLC,
  HINT_PILL,
  HINT_VALUES,
  LOW_WATER,
  MIN_BODY_PX,
  SESSIONS,
  SKY_HEX,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  SWATCH_HEX,
  UP_HEX,
  WIDEST_SESSION,
  sessionAt,
  widestRange,
} from "./candlestickFixture";

// ── Reading the kit ─────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

/**
 * `new URL("../../…", import.meta.url)` written inline is rewritten by Vite in a
 * test, so the directory is asked for through a function whose argument the
 * bundler cannot fold into a literal.
 */
const directoryUrl = (relative: string): URL =>
  new URL(relative.endsWith("/") ? relative : `${relative}/`, import.meta.url);

const fileURLToPathOf = (url: URL): string => decodeURIComponent(url.pathname);

const chartSources = (): { file: string; text: string }[] => {
  const walk = (directory: string): string[] => {
    const out: string[] = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = join(directory, entry.name);
      if (entry.isDirectory()) out.push(...walk(full));
      else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
        if (entry.name.includes(".test.")) continue;
        out.push(full);
      }
    }
    return out;
  };
  return walk(fileURLToPathOf(directoryUrl(CHART_DIR))).map((file) => ({
    file,
    text: readFileSync(file, "utf8"),
  }));
};

const chartRoot = chartFile("react/ChartRoot.tsx");
const propsSource = chartFile("react/props.ts");
const legendSource = chartFile("react/features/Legend.tsx");
const badgesSource = chartFile("react/features/AxisBadges.tsx");
const xAxisSource = chartFile("react/features/XAxis.tsx");
const yAxisSource = chartFile("react/features/YAxis.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const seriesSource = chartFile("react/series/CandlestickSeries.tsx");
const engineSource = chartFile("engine/series/candlestick.ts");
const skeletonSource = chartFile("react/series/ChartSkeleton.tsx");
const loaderSource = chartFile("../Loader.tsx");
const seriesUtilsSource = chartFile("react/series-utils.ts");
const scalesSource = chartFile("engine/scales.ts");
const themeSource = chartFile("engine/theme.ts");
const animationSource = chartFile("engine/animation.ts");
const typesSource = chartFile("engine/types.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./CandlestickChartPage.tsx");
const stageSource = read("./CandlestickChartPlayground.tsx");

/** The declared members of one interface, up to the next top-level export. */
const interfaceBlock = (name: string): string => {
  const start = propsSource.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const rest = propsSource.slice(start + `export interface ${name}`.length);
  const end = rest.search(/\n(?:export|\/\/ ──)/);
  return end < 0 ? rest : rest.slice(0, end);
};

const membersOf = (name: string): Set<string> =>
  new Set([...interfaceBlock(name).matchAll(/^ {2}(\w+)\??[:?(]/gm)].map((m) => m[1]));

// ── Printing ────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of CANDLESTICK_CHART_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return candlestickCode({
    state,
    data: {},
    h: createEmitter(CANDLESTICK_CHART_CONFIG, state),
  });
};

const countOf = (text: string, needle: string): number =>
  text.split(needle).length - 1;

/**
 * The attributes printed on one element, by tag. The tag is matched with a boundary
 * so that a shorter tag cannot swallow a longer one printed beside it.
 */
const attributesOf = (code: string, tag: string): string[] => {
  const out: string[] = [];
  for (const match of code.matchAll(new RegExp(`<${tag}(?=[\\s/>])([^>]*)>`, "g"))) {
    for (const attribute of (match[1] ?? "").matchAll(/([A-Za-z][\w]*)=(?![=>])/g)) {
      out.push(attribute[1]);
    }
  }
  return out;
};

const allAttributes = (code: string): string[] => {
  const out: string[] = [];
  for (const match of code.matchAll(/<([\w.]+)([^>]*)>/g)) {
    for (const attribute of (match[2] ?? "").matchAll(/([A-Za-z][\w]*)=(?![=>])/g)) {
      out.push(attribute[1]);
    }
  }
  return out;
};

/** The printed lines that are comments, with the leading slashes taken off. */
const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

/** A control that offers a list of choices, narrowed from the schema's union. */
const choiceField = (id: string) => {
  const found = CANDLESTICK_CHART_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

/** The values one control offers, in the order the reader meets them. */
const optionsIn = (id: string): string[] =>
  choiceField(id).options.map((option) => option.value);

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("hoists the twelve sessions the chart is drawn from", () => {
    const code = printed();
    expect(code).toContain("const sessions = [");
    for (const row of SESSIONS) {
      expect(code).toContain(
        `{ category: "${row.category}", open: ${row.open}, high: ${row.high}, low: ${row.low}, close: ${row.close} },`,
      );
    }
    expect(code).not.toContain("const sessions = const");
    expect(countOf(code, "data={sessions}")).toBe(1);
  });

  it("prints the rows as an array, not as a prop of the element", () => {
    const code = printed();
    // The `prop: null` on the data source means the array is never an attribute.
    expect(code).not.toContain("sessions:");
    expect(code).not.toContain("data={[");
    expect(countOf(code, "open:")).toBe(SESSIONS.length);
    expect(countOf(code, "close:")).toBe(SESSIONS.length);
  });

  it("prints the prices the fixture was built from, not a paraphrase", () => {
    const code = printed();
    expect(code).toContain(`"${SESSIONS[0].category}"`);
    expect(code).toContain(`"${SESSIONS[SESSIONS.length - 1].category}"`);
    expect(code).toContain(String(HIGH_WATER));
    expect(code).toContain(String(LOW_WATER));
    expect(highestAndLowest()).toEqual([LOW_WATER, HIGH_WATER]);
  });

  const highestAndLowest = (): [number, number] => [
    Math.min(...SESSIONS.map((row) => row.low)),
    Math.max(...SESSIONS.map((row) => row.high)),
  ];

  it("draws one candlestick series, named", () => {
    const code = printed();
    expect([...code.matchAll(/<Chart\.Candlestick(?=[\s/>])/g)].length).toBe(1);
    expect(code).toContain(
      `<Chart.Candlestick data={sessions} name="${CANDLE_NAME}"`,
    );
    // No colour is asked for: the two directions wear the kit's own pair.
    expect(code).not.toContain("color=");
    expect(code).not.toContain("variant=");
  });

  it("says which renderer is painting, on the tag and in the subtitle", () => {
    const svg = printed();
    expect(svg).toContain("<Chart.Svg");
    expect(svg).not.toContain("<Chart.Canvas");
    expect(svg).toContain(`subtitle="${SUBTITLE_SVG}"`);
    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).not.toContain("<Chart.Svg");
    expect(canvas).toContain(`subtitle="${SUBTITLE_CANVAS}"`);
  });

  it("titles the chart with the words the page passes", () => {
    const code = printed();
    expect(countOf(code, "<Chart.Title")).toBe(1);
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(code).toContain(`label="${AXIS_LABEL}"`);
  });

  it("prints the body width only when somebody asks for one", () => {
    expect(printed()).not.toContain("bodyWidth");
    expect(printed({ body: "0" })).toContain("bodyWidth={0}");
    expect(printed({ body: "6" })).toContain("bodyWidth={6}");
    expect(printed({ body: "22" })).toContain("bodyWidth={22}");
    // The component's own arithmetic stays inside the component.
    for (const code of [printed(), printed({ body: "22" })]) {
      expect(code).not.toContain("step * 0.6");
      expect(code).not.toContain(", 14)");
    }
  });

  it("prints the two direction colours as one object, or not at all", () => {
    expect(printed()).not.toContain("color=");
    const inverted = printed({ colors: "inverted" });
    expect(inverted).toContain('color={{ up: "red", down: "emerald" }}');
    const other = printed({ colors: "skyAmber" });
    expect(other).toContain('color={{ up: "sky", down: "amber" }}');
    expect(other).not.toContain(UP_HEX);
  });

  it("prints the highlight only when it is taken away", () => {
    expect(printed()).not.toContain("highlightSelected");
    expect(printed({ highlight: false })).toContain("highlightSelected={false}");
  });

  it("swaps the rows and names the four columns for short field names", () => {
    const compact = printed({ accessors: true });
    expect(compact).toContain("const shortSessions = [");
    expect(compact).toContain("data={shortSessions}");
    expect(compact).not.toContain("data={sessions}");
    expect(countOf(compact, "const sessions = [")).toBe(0);
    for (const field of ['openField="o"', 'highField="h"', 'lowField="l"', 'closeField="c"']) {
      expect(compact).toContain(field);
    }
    for (const row of COMPACT_SESSIONS) {
      expect(compact).toContain(
        `{ category: "${row.category}", o: ${row.o}, h: ${row.h}, l: ${row.l}, c: ${row.c} },`,
      );
    }
    expect(printed()).not.toContain("openField");
  });

  it("keeps both axes in the example when the chrome is turned off", () => {
    const code = printed({ axes: "none" });
    expect(code).toContain("axes={false}");
    // `axes` is a root prop: the children stay written and bail out themselves.
    expect(countOf(code, "<Chart.XAxis")).toBe(1);
    expect(countOf(code, "<Chart.YAxis")).toBe(1);
    expect(printed()).not.toContain("axes=");
  });

  it("prints the gridlines' state on both axes, and the unit on one", () => {
    const off = printed({ grid: "off" });
    expect(countOf(off, "grid={false}")).toBe(2);
    expect(off).not.toContain("gridDash");
    const dashed = printed({ grid: "dashed" });
    expect(countOf(dashed, 'gridDash="dashed"')).toBe(2);
    expect(dashed).not.toContain("grid={false}");
    expect(printed()).not.toContain("grid=");
    expect(printed()).not.toContain("gridDash");
    // The unit belongs to the value axis; the category axis has nothing to name.
    expect(attributesOf(printed(), "Chart.XAxis")).not.toContain("label");
    expect(attributesOf(printed(), "Chart.YAxis")).toContain("label");
    expect(printed({ axisLabel: false })).not.toContain(`label="${AXIS_LABEL}"`);
  });

  it("prints the grid's fade only when it is not opaque", () => {
    expect(printed()).not.toContain("gridOpacity");
    expect(printed({ gridFade: "0.55" })).toContain("gridOpacity={0.55}");
    expect(countOf(printed({ gridFade: "0.25" }), "gridOpacity={0.25}")).toBe(2);
  });

  it("prints the tick count on both axes, and none at the kit's own five", () => {
    expect(printed()).not.toContain("tickCount");
    expect(countOf(printed({ ticks: "3" }), "tickCount={3}")).toBe(2);
    expect(countOf(printed({ ticks: "8" }), "tickCount={8}")).toBe(2);
    expect(printed({ ticks: "5" })).not.toContain("tickCount");
  });

  it("prints the labels-only setting as the axis line going away", () => {
    const code = printed({ axes: "labels" });
    expect(countOf(code, "axisLine={false}")).toBe(2);
    expect(code).not.toContain("axes={false}");
  });

  it("prints the legend always and its position only when it leaves the top", () => {
    expect(countOf(printed(), "<Chart.Legend")).toBe(1);
    expect(printed()).not.toContain("position=");
    expect(printed({ legend: "bottom" })).toContain('position="bottom"');
  });

  it("prints the popup, the badges, or both, and always arms the pointer", () => {
    const popup = printed();
    expect(countOf(popup, "<Chart.Tooltip")).toBe(1);
    expect(countOf(popup, "<Chart.AxisBadges")).toBe(0);
    const badges = printed({ values: "y-axis" });
    expect(countOf(badges, "<Chart.Tooltip")).toBe(0);
    expect(countOf(badges, "<Chart.AxisBadges")).toBe(1);
    const both = printed({ values: "both" });
    expect(countOf(both, "<Chart.Tooltip")).toBe(1);
    expect(countOf(both, "<Chart.AxisBadges")).toBe(1);
    // The shared list offers no "neither": the control is a choice of what the
    // pointer shows, not a switch for whether the pointer exists.
    expect(optionsIn("values")).toEqual(["popup", "y-axis", "both"]);
    for (const values of ["popup", "y-axis", "both"]) {
      expect(countOf(printed({ values }), "<Chart.Hover")).toBe(1);
    }
  });

  it("prints the popup mode only when it is not the shared one", () => {
    expect(printed()).toContain("<Chart.Tooltip />");
    expect(printed()).not.toContain("mode=");
    expect(printed({ tooltipMode: "follow" })).toContain('mode="follow"');
    expect(printed({ tooltipMode: "crosshair" })).toContain('mode="crosshair"');
  });

  it("prints the loader kind only when it is not the kit's own", () => {
    expect(printed()).not.toContain("loading");
    expect(printed()).not.toContain("loaderType");
    const skeleton = printed({ loading: true });
    expect(skeleton).toContain("<Chart.Svg loading");
    expect(skeleton).not.toContain("loaderType");
    expect(printed({ loaderType: "spinner" })).toContain('loaderType="spinner"');
    expect(printed({ loading: true, loaderType: "progress" })).toContain(
      'loaderType="progress"',
    );
  });

  it("prints the dimming only when there is something to dim", () => {
    expect(printed()).not.toContain("hoverDim");
    expect(printed({ hoverDim: "0.7" })).toContain("hoverDim={0.7}");
    expect(printed({ hoverDim: "0.4" })).toContain("hoverDim={0.4}");
  });

  it("prints an entrance only when the stage would pass one", () => {
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    const object = printed({
      animType: "fade",
      easing: "linear",
      duration: 2000,
    });
    expect(object).toContain('animation={{ type: "fade", easing: "linear", duration: 2000 }}');
    expect(object).not.toContain("animation={false}");
  });

  it("moves only the keys that left the kit's defaults", () => {
    const one = printed({ animType: "sweep" });
    expect(one).toContain('animation={{ type: "sweep" }}');
    expect(one).not.toContain("easing");
    expect(one).not.toContain("duration");
    const slow = printed({ duration: 2500 });
    expect(slow).toContain("animation={{ duration: 2500 }}");
    expect(slow).not.toContain("type:");
    // The default name is the kit's own, so it is never written.
    expect(printed({ easing: "easeOutBounce" })).not.toContain("grow");
  });

  it("prints a height that is not the kit's own, and none at the kit's own", () => {
    expect(printed()).toContain("height={380}");
    expect(printed({ height: 300 })).toContain("height={300}");
    expect(printed({ height: 400 })).not.toContain("height");
  });

  it("wraps the chart the way a page would", () => {
    const code = printed();
    expect(code).toContain("export default function Demo()");
    expect(code).toContain('<div className="w-full max-w-4xl">');
    expect(countOf(code, "</Chart.Svg>")).toBe(1);
  });

  it("keeps the fixture's numbers to themselves", () => {
    const body = printed().replace(/const sessions = \[[\s\S]*?\];/, "");
    expect(/\d{4,}/.test(body)).toBe(false);
  });
});

// ── Levers, and what a field on its default prints ──────────────────────────

describe("the levers and the defaults", () => {
  /** `grid` is a lever, but the axes really do have a `grid` prop of their own. */
  /**
   * Two levers are also honest attribute names, because the kit gives the prop to the
   * element the lever writes it on: `axes` belongs to the root and `grid` to the axes.
   * Everything else a lever is called must never appear as an attribute at all.
   */
  const allowed: Record<string, string[]> = {
    "Chart.Svg": ["axes"],
    "Chart.Canvas": ["axes"],
    "Chart.XAxis": ["grid"],
    "Chart.YAxis": ["grid"],
  };

  const elements: [string, string][] = [
    ["Chart.Svg", "ChartRootProps"],
    ["Chart.Canvas", "ChartRootProps"],
    ["Chart.Title", "TitleProps"],
    ["Chart.Candlestick", "CandlestickSeriesProps"],
    ["Chart.XAxis", "XAxisProps"],
    ["Chart.YAxis", "YAxisProps"],
    ["Chart.Legend", "LegendProps"],
    ["Chart.Tooltip", "TooltipProps"],
    ["Chart.AxisBadges", "AxisBadgesProps"],
    ["Chart.Hover", "HoverProps"],
  ];

  const cases: Changes[] = [
    {},
    { renderer: "canvas" },
    { values: "y-axis" },
    { values: "both" },
    { tooltipMode: "crosshair" },
    { hoverDim: "0.4" },
    { loading: true, loaderType: "progress" },
    { variant: "hollow", body: "22", colors: "skyAmber", highlight: false },
    { variant: "ohlc", accessors: true },
    { axes: "none", grid: "off", gridFade: "0.25", ticks: "3", axisLabel: false },
    { axes: "labels", grid: "dashed" },
    { legend: "bottom", height: 640 },
    { animate: false },
    { animType: "radial", easing: "easeOutElastic", duration: 3000 },
  ];

  it("never prints a lever as an attribute", () => {
    const levers = new Set(CANDLESTICK_CHART_LEVER_IDS);
    for (const id of [
      "renderer",
      "values",
      "colors",
      "accessors",
      "axes",
      "grid",
      "axisLabel",
      "legend",
      "animate",
      "animType",
      "easing",
      "duration",
    ]) {
      expect(levers.has(id)).toBe(true);
    }
    expect(levers.size).toBe(12);
    for (const changes of cases) {
      const code = printed(changes);
      for (const [tag] of elements) {
        for (const attribute of attributesOf(code, tag)) {
          const forbidden = [...levers].filter(
            (lever) => !(allowed[tag] ?? []).includes(lever),
          );
          expect(forbidden).not.toContain(attribute);
        }
      }
    }
  });

  it("keeps the motion words out of the attribute list", () => {
    const object = printed({ animType: "radial", easing: "linear", duration: 2000 });
    const attributes = allAttributes(object);
    expect(attributes).toContain("animation");
    expect(attributes).not.toContain("animType");
    expect(attributes).not.toContain("easing");
    expect(attributes).not.toContain("duration");
    expect(attributes).not.toContain("type");
  });

  it("omits the props the stage leaves at their defaults", () => {
    const code = printed();
    for (const prop of [
      "variant",
      "bodyWidth",
      "highlightSelected",
      "openField",
      "highField",
      "lowField",
      "closeField",
      "hoverDim",
      "loading",
      "loaderType",
      "axes",
      "grid",
      "gridDash",
      "gridOpacity",
      "axisLine",
      "tickCount",
      "mode",
      "position",
      "animation",
      "id",
    ]) {
      expect(code).not.toContain(`${prop}=`);
    }
  });

  it("never prints the values control, whose words belong to no union", () => {
    for (const values of ["popup", "y-axis", "both"]) {
      const code = printed({ values });
      expect(code).not.toContain("values=");
      expect(code).not.toContain(`"${values}"`);
    }
    expect(propsSource).not.toContain('"popup"');
    expect(propsSource).not.toContain('"y-axis"');
  });

  it("keeps the accessible name out of the example, though the stage passes one", () => {
    // The stage sets `ariaLabel` beside its title so a chart printed without a title
    // still has a name; the Code view leaves the prop out, which is what the root's
    // own precedence makes of the two.
    expect(printed()).not.toContain("ariaLabel");
    expect(stageSource).toContain('ariaLabel="Playground chart"');
  });

  it("prints what the widest session and the doji are there to show", () => {
    // Both rows are in the hoisted array, so the reader can check the two claims the
    // panel makes about them against their own numbers.
    const widest = sessionAt(WIDEST_SESSION);
    expect(widest.close < widest.open).toBe(true);
    expect(widestRange()).toBeCloseTo(7.9, 10);
    const doji = sessionAt("Mar 07");
    expect(doji.open).toBe(DOJI_PRICE);
    expect(doji.close).toBe(DOJI_PRICE);
    expect(printed()).toContain(`open: ${DOJI_PRICE}, high: ${doji.high}, low: ${doji.low}, close: ${DOJI_PRICE}`);
  });
});

// ── Every attribute the snippet prints is one the element declares ───────────

describe("every printed attribute is one the element declares", () => {
  const elements: [string, string][] = [
    ["Chart.Svg", "ChartRootProps"],
    ["Chart.Canvas", "ChartRootProps"],
    ["Chart.Title", "TitleProps"],
    ["Chart.Candlestick", "CandlestickSeriesProps"],
    ["Chart.XAxis", "XAxisProps"],
    ["Chart.YAxis", "YAxisProps"],
    ["Chart.Legend", "LegendProps"],
    ["Chart.Tooltip", "TooltipProps"],
    ["Chart.AxisBadges", "AxisBadgesProps"],
    ["Chart.Hover", "HoverProps"],
  ];

  const cases: Changes[] = [
    {},
    { renderer: "canvas" },
    { values: "y-axis" },
    { values: "both" },
    { tooltipMode: "follow" },
    { tooltipMode: "crosshair" },
    { hoverDim: "0.4" },
    { loading: true, loaderType: "spinner" },
    { loading: true, loaderType: "progress" },
    { variant: "hollow" },
    { variant: "ohlc" },
    { body: "0" },
    { body: "6" },
    { body: "22" },
    { colors: "inverted" },
    { colors: "skyAmber" },
    { highlight: false },
    { accessors: true },
    { axes: "labels" },
    { axes: "none" },
    { grid: "off" },
    { grid: "dashed" },
    { gridFade: "0.55" },
    { ticks: "3" },
    { ticks: "8" },
    { axisLabel: false },
    { legend: "bottom" },
    { height: 640 },
    { animate: false },
    { animType: "fade", easing: "linear", duration: 2000 },
  ];

  it("finds the members in each interface", () => {
    for (const [, name] of elements) {
      expect(membersOf(name).size).toBeGreaterThan(0);
    }
  });

  it("prints nothing the interface of that element does not name", () => {
    for (const changes of cases) {
      const code = printed(changes);
      for (const [tag, name] of elements) {
        const declared = membersOf(name);
        for (const attribute of attributesOf(code, tag)) {
          expect([...declared]).toContain(attribute);
        }
      }
    }
  });

  it("declares the props the candlestick series actually reads", () => {
    const declared = membersOf("CandlestickSeriesProps");
    for (const prop of [
      "data",
      "name",
      "id",
      "variant",
      "bodyWidth",
      "highlightSelected",
      "openField",
      "highField",
      "lowField",
      "closeField",
      "categoryXField",
      "color",
      "animation",
    ]) {
      expect([...declared]).toContain(prop);
    }
  });

  it("declares the props the root and the overlays are printed with", () => {
    const root = membersOf("ChartRootProps");
    for (const prop of [
      "height",
      "loading",
      "loaderType",
      "loaderTitle",
      "loaderMessage",
      "hoverDim",
      "axes",
      "animation",
      "ariaLabel",
    ]) {
      expect([...root]).toContain(prop);
    }
    expect([...membersOf("TooltipProps")]).toContain("mode");
    expect([...membersOf("LegendProps")]).toContain("position");
    const title = membersOf("TitleProps");
    expect([...title]).toContain("title");
    expect([...title]).toContain("subtitle");
  });

  it("declares the axis props both axes are printed with", () => {
    const x = membersOf("XAxisProps");
    const y = membersOf("YAxisProps");
    for (const prop of ["grid", "gridDash", "gridOpacity", "axisLine", "tickCount"]) {
      expect([...x]).toContain(prop);
      expect([...y]).toContain(prop);
    }
    expect([...y]).toContain("label");
    expect([...y]).toContain("format");
  });

  it("keeps the axis props off the series and the series' props off the axes", () => {
    const code = printed({
      axes: "labels",
      grid: "dashed",
      gridFade: "0.55",
      ticks: "8",
      variant: "hollow",
      body: "22",
      accessors: true,
    });
    const series = attributesOf(code, "Chart.Candlestick");
    for (const prop of ["grid", "gridDash", "gridOpacity", "axisLine", "tickCount", "label", "position", "mode"]) {
      expect(series).not.toContain(prop);
    }
    const axes = [...attributesOf(code, "Chart.XAxis"), ...attributesOf(code, "Chart.YAxis")];
    for (const prop of ["variant", "data", "name", "bodyWidth", "highlightSelected", "openField"]) {
      expect(axes).not.toContain(prop);
    }
  });

  it("does not print the props the stage never reaches for", () => {
    for (const changes of cases) {
      const code = printed(changes);
      for (const prop of [
        "ariaLabel",
        "aria-labelled",
        "renderer=",
        "palette",
        "theme",
        "onHover",
        "itemFormat",
        "summary",
      ]) {
        expect(code).not.toContain(prop);
      }
    }
  });
});

// ── The field list is the contract the controls, the stage and the code share ─

describe("the field list", () => {
  it("covers every field id and names no lever twice", () => {
    expect(CANDLESTICK_CHART_FIELD_IDS.length).toBe(CANDLESTICK_CHART_FIELDS.length);
    expect(new Set(CANDLESTICK_CHART_FIELD_IDS).size).toBe(
      CANDLESTICK_CHART_FIELD_IDS.length,
    );
    expect(CANDLESTICK_CHART_FIELD_IDS.length).toBe(22);
    const levers = CANDLESTICK_CHART_FIELDS.filter((field) => field.prop === null).map(
      (field) => field.id,
    );
    expect([...CANDLESTICK_CHART_LEVER_IDS].sort()).toEqual(levers.sort());
  });

  it("puts every field in a group that exists", () => {
    const groups = new Set(CANDLESTICK_CHART_GROUPS.map((group) => group.id));
    for (const field of CANDLESTICK_CHART_FIELDS) {
      expect([...groups]).toContain(field.group);
    }
    expect([...groups].sort()).toEqual(
      ["axes", "chart", "layout", "motion", "series"],
    );
  });

  it("gives every field a default the control can open on", () => {
    for (const field of CANDLESTICK_CHART_FIELDS) {
      expect(field.default).not.toBeUndefined();
    }
    // The three fields the page calls teaching props are on their documented values.
    const byId = new Map(CANDLESTICK_CHART_FIELDS.map((field) => [field.id, field]));
    expect(byId.get("hoverDim")?.default).toBe("1");
    expect(byId.get("hoverDim")?.docDefault).toBe("1");
    expect(byId.get("ticks")?.docDefault).toBe("5");
    expect(byId.get("loaderType")?.docDefault).toBe("skeleton");
    // And the one field the stage deliberately does not leave alone prints itself.
    expect(byId.get("height")?.default).toBe(380);
    expect(byId.get("height")?.docDefault).toBe(400);
  });

  it("gives every choice options with words on them", () => {
    for (const field of CANDLESTICK_CHART_FIELDS) {
      if (field.kind !== "choice") continue;
      expect((field.options ?? []).length).toBeGreaterThan(1);
      const values = new Set<string>();
      for (const option of field.options ?? []) {
        expect(option.label.length).toBeGreaterThan(0);
        expect(hasCitation(option.label)).toBe(false);
        expect(values.has(option.value)).toBe(false);
        values.add(option.value);
      }
    }
  });

  it("keeps the source out of the reader's face", () => {
    for (const field of CANDLESTICK_CHART_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
    }
    for (const group of CANDLESTICK_CHART_GROUPS) {
      expect(hasCitation(group.title)).toBe(false);
    }
    for (const source of CANDLESTICK_CHART_CONFIG.data ?? []) {
      expect(hasCitation(source.label)).toBe(false);
      if (source.note) expect(hasCitation(source.note)).toBe(false);
    }
    for (const hint of [
      HINT_LEAD,
      HINT_CANDLE,
      HINT_HOLLOW,
      HINT_OHLC,
      HINT_DOJI,
      HINT_BODY,
      HINT_PILL,
      HINT_LEGEND,
      HINT_VALUES,
      HINT_AXES,
      HINT_LOADING,
      HINT_ACCESSORS,
    ]) {
      expect(hint.length).toBeGreaterThan(40);
      expect(hasCitation(hint)).toBe(false);
    }
  });

  it("prints no citation in the example file the code view writes", () => {
    const cases: Changes[] = [
      {},
      { renderer: "canvas", accessors: true },
      { axes: "none", grid: "off", values: "both" },
    ];
    for (const changes of cases) {
      const comments = printedComments(printed(changes));
      expect(comments.length).toBeGreaterThan(0);
      for (const comment of comments) {
        expect(hasCitation(comment)).toBe(false);
      }
    }
  });
});

// ── The keyboard table is the surface the chart has ──────────────────────────

describe("the keyboard table", () => {
  const bindings = [...pageSource.matchAll(/keys:\s*\[([^\]]*)\]/g)].map((match) =>
    [...match[1].matchAll(/"([^"]+)"/g)].map((key) => key[1]),
  );

  it("lists the bindings the chart really has", () => {
    expect(bindings.length).toBe(3);
  });

  it("lists no key the chart could respond to", () => {
    const allowed = new Set(["Tab", "Enter", "Space"]);
    for (const keys of bindings) {
      expect(keys.length).toBeGreaterThan(0);
      for (const key of keys) expect(allowed.has(key)).toBe(true);
    }
  });

  it("does not claim a key the chart has no handler for", () => {
    const invented = /Arrow|Home|End|Escape|PageUp|PageDown|Delete/i;
    for (const keys of bindings) {
      expect(invented.test(keys.join(" "))).toBe(false);
    }
    for (const { text } of chartSources()) {
      expect(text).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|e\.key|tabIndex|\.focus\(/);
    }
  });

  it("credits the legend for what the browser gives it", () => {
    expect(legendSource).toContain("aria-pressed={!e.hidden}");
    expect(legendSource).toContain("onClick={() => toggleSeries(e.id)}");
    expect(seriesSource).toContain("transition: \"opacity 250ms ease\"");
    expect(seriesSource).toContain('pointerEvents: hidden ? "none" : undefined');
  });
});

// ── What the page says the kit does, checked against the kit ─────────────────

describe("the renderer claims", () => {
  it("names the accessible name the root actually computes", () => {
    expect(chartRoot).toContain('summary.title ?? ariaLabel ?? "Chart"');
    // The page's stage passes both, the printed example passes only the title.
    expect(stageSource).toContain("title={CHART_TITLE}");
    expect(stageSource).toContain("ariaLabel=\"Playground chart\"");
    expect(printed()).not.toContain("ariaLabel");
  });

  it("says what the chart says when there is nothing to draw", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
  });

  it("keeps the canvas a canvas and the svg an svg", () => {
    expect(yAxisSource).toMatch(/renderer !== "svg"/);
    expect(seriesSource).toMatch(/renderer !== "canvas"/);
  });

  it("credits the child that arms the pointer, and says it never mounts", () => {
    expect(chartRoot).toMatch(/\/\/ Hover renders null/);
    expect(hoverSource.length).toBeGreaterThan(0);
    // The pointer itself is the root's, and the printed example arms it with the child.
    expect(chartRoot).toMatch(/onPointerMove/);
    expect(printed()).toContain("<Chart.Hover />");
  });

  it("says which price the pointer reports, from the line that picks it", () => {
    expect(chartRoot).toContain("closeAccessor");
    expect(seriesSource).toContain(
      "const text = String(Math.round(hoverItem.value * 10) / 10);",
    );
    expect(badgesSource).toMatch(/Math\.round\(v \* 10\) \/ 10/);
  });

  it("says how the direction is decided, from the engine's own line", () => {
    expect(engineSource).toContain('d.close > d.open ? "up" : d.close < d.open ? "down" : "flat"');
    // A session that went sideways is not "down", so it is coloured as though it rose.
    expect(seriesSource).toMatch(/const up = k\.direction !== "down";/);
  });

  it("says what raises a flat body, and how high it is raised", () => {
    expect(engineSource).toContain("const MIN_BODY_PX = 1;");
    expect(engineSource).toContain("if (bodyHeight < MIN_BODY_PX) {");
    expect(engineSource).toContain("bodyTop = (openY + closeY) / 2 - bodyHeight / 2;");
    expect(MIN_BODY_PX).toBe(1);
    // The rect the component draws floors its height too, so a flat session is
    // visible whichever of the two rules reaches it first.
    expect(seriesSource).toContain("height={Math.max(k.bodyHeight, 1)}");
  });

  it("says where the fourteen pixels of the cap live", () => {
    expect(seriesSource).toContain("d.candleBodyWidth ?? Math.min(step * 0.6, 14)");
    expect(seriesSource).toContain("step = n > 1 ? area.width / n : area.width / 10");
    expect(BODY_CAP_PX).toBe(14);
    // Nothing in the engine clamps a width somebody passed.
    expect(engineSource).not.toMatch(/bodyWidth[^\n]*(48|Math\.max)/);
  });

  it("says where the highlight's colour and width come from", () => {
    expect(seriesSource).toContain("shadeColor(up ? upColor : downColor, 0.45)");
    expect(seriesSource).toContain("Math.min(k.bodyWidth * GROW_FACTOR, step * 0.9)");
    expect(seriesSource).toMatch(/const GROW_FACTOR = 1\.4;/);
  });

  it("dresses the candles in colours the theme really holds", () => {
    expect(seriesSource).toContain('const UP_DEFAULT = "emerald";');
    expect(seriesSource).toContain('const DOWN_DEFAULT = "red";');
    expect(themeSource).toMatch(/emerald:\s*"#10b981"/);
    expect(themeSource).toMatch(/red:\s*"#ef4444"/);
    expect(themeSource).toMatch(/sky:\s*"#0ea5e9"/);
    expect(themeSource).toMatch(/amber:\s*"#f59e0b"/);
    expect(UP_HEX).toBe("#10b981");
    expect(DOWN_HEX).toBe("#ef4444");
    expect(SKY_HEX).toBe("#0ea5e9");
    expect(AMBER_HEX).toBe("#f59e0b");
  });

  it("says the legend chip is a candle drawn in the palette, not the direction pair", () => {
    expect(legendSource).toContain('else if (d.type === "candlestick") swatch = "candle";');
    expect(legendSource).toContain('case "candle":');
    expect(seriesUtilsSource).toContain("color: undefined,");
    expect(seriesUtilsSource).toContain("resolveColor(d.color, d.paletteIndex, palette)");
    expect(themeSource).toMatch(/#8b5cf6/);
    expect(SWATCH_HEX).toBe("#8b5cf6");
  });

  it("says what hollow and OHLC really replace", () => {
    expect(seriesSource).toContain('fill="none"');
    expect(seriesSource).toMatch(/strokeWidth=\{1\.5\}/);
    expect(seriesSource).toMatch(/x1=\{k\.x - bw \/ 2\} y1=\{k\.openY\}/);
    expect(seriesSource).toMatch(/x2=\{k\.x \+ bw \/ 2\} y2=\{k\.closeY\}/);
    // The hollow treatment is decided session by session, not for the whole series.
    expect(seriesSource).toContain('variant === "hollow" && k.direction === "up"');
    // The pill is the one rounded shape the series draws, and its own words are white.
    expect(seriesSource).toContain("rx={8.5}");
    expect(seriesSource).toContain('fill="#fff"');
  });

  it("says hiding a series is not removing it", () => {
    expect(seriesSource).toMatch(/opacity:\s*hidden\s*\?\s*0/);
    expect(seriesSource).not.toContain("data-chart-hidden");
    // And a hidden series takes its lows and highs out of the domain with it.
    expect(chartRoot).toMatch(/!hidden\.has\(d\.id\)/);
    expect(chartRoot).toContain("return [0, 1];");
  });

  it("says a column the rows do not have is not read as zero", () => {
    // The `: 0` in the component is a fallback for a missing accessor, and the
    // descriptor never leaves one missing — so a row without the field reaches the
    // scale as undefined, and the scale answers NaN.
    expect(seriesSource).toContain("d.openAccessor ? d.openAccessor(item, i) : 0");
    expect(seriesUtilsSource).toMatch(/openAccessor: fieldAccessor/);
    expect(chartRoot).toMatch(/!Number\.isFinite\(v as number\)/);
  });

  it("says the skeleton takes the title and the legend out with the plot", () => {
    expect(chartRoot).toContain('const showSkeleton = boolLoading && loaderType === "skeleton";');
    expect(chartRoot).toMatch(/!showSkeleton && titleEl\.length > 0/);
    expect(chartRoot).toMatch(/!showSkeleton && legendEl\.length > 0/);
    expect(skeletonSource).toContain('data-chart-loading="skeleton"');
    expect(skeletonSource).toContain('aria-hidden="true"');
  });

  it("says the loader has no words of its own", () => {
    expect(loaderSource).toMatch(/\{title && /);
    expect(loaderSource).toMatch(/\{label && /);
    expect(loaderSource).toContain('role="status"');
    expect(chartRoot).toContain("loaderTitle");
    expect(chartRoot).toContain("loaderMessage");
  });

  it("says the band scale centres the labels and left-edges the candles", () => {
    expect(scalesSource).toContain(".paddingInner(options.paddingInner ?? 0.15)");
    expect(scalesSource).toContain("center: (category: string) => (inner(category) ?? 0) + bw / 2");
    expect(BAND_PADDING).toBe(0.15);
    // One label per row, and no vertical gridlines under a categorical axis.
    expect(xAxisSource).toMatch(/props\.grid !== false && !categorical/);
  });

  it("says the value-axis text is the kit's compact formatter unless replaced", () => {
    expect(yAxisSource).toContain(
      "const format = props.format ?? ((t: number) => formatSI(t));",
    );
    expect(yAxisSource).toMatch(/props\.tickCount \?\? 5/);
  });

  it("sends out of the barrel the names the page points at", () => {
    expect(barrelSource).toContain("Candlestick: CandlestickSeries");
    expect(barrelSource).toContain("CandlestickSeriesProps");
    expect(barrelSource).toContain("CandlestickVariant");
    // The children the reader is told to write: five of them are named in the page's
    // own prose, the rest in the tables it renders.
    const pointed = [
      pageSource,
      ...CANDLE_ROOT_TABLE.map((row) => row.name),
      ...CANDLE_SERIES_TABLE.map((row) => row.name),
      ...CANDLE_AXIS_TABLE.map((row) => row.name),
    ].join(" ");
    for (const name of [
      "Chart.Candlestick",
      "Chart.XAxis",
      "Chart.YAxis",
      "Chart.Legend",
      "Chart.Tooltip",
      "Chart.Title",
      "Chart.Hover",
    ]) {
      expect(pointed).toContain(name);
    }
  });

  it("keeps every excerpt in the file it is quoted from", () => {
    const all = [...CANDLE_SERIES_EXCERPTS, ...CANDLE_ROOT_EXCERPTS];
    expect(all.length).toBeGreaterThan(20);
    for (const excerpt of all) {
      const tail = excerpt.filename.split("chart/").pop() ?? "";
      const text = chartFile(tail);
      const body = excerpt.code.split("\n").map((line) => line.replace(/^··\s*/, "").trim());
      expect(body.filter((line) => line !== "").length).toBeGreaterThan(0);
      for (const line of body) {
        if (line === "") continue;
        // An elided stretch inside a quoted line is written as `…`; both sides of it
        // have to be in the file, and nothing else about the line is claimed.
        for (const part of line.split("…")) {
          const needle = part.trim();
          if (needle === "") continue;
          expect(text.split("\n").some((each) => each.trim() === needle)).toBe(true);
        }
      }
    }
  });
});

// ── Every option the controls offer is a value the kit accepts ────────────────

describe("the options sit inside the kit's unions", () => {
  it("variants, which the union and the component both list", () => {
    expect(optionsIn("variant")).toEqual(["candle", "hollow", "ohlc"]);
    expect(propsSource).toContain(
      'export type CandlestickVariant = "candle" | "hollow" | "ohlc";',
    );
  });

  it("popup modes, in the order the union declares them", () => {
    expect(optionsIn("tooltipMode")).toEqual(["shared", "follow", "crosshair"]);
    expect(propsSource).toContain(
      'export type TooltipMode = "shared" | "follow" | "crosshair";',
    );
  });

  it("loader kinds, which the root reads three ways", () => {
    expect(optionsIn("loaderType")).toEqual(["skeleton", "spinner", "progress"]);
    expect(propsSource).toContain(
      'loaderType?: "skeleton" | "spinner" | "progress";',
    );
  });

  it("legend positions, which the interface offers exactly two of", () => {
    expect(optionsIn("legend")).toEqual(["top", "bottom"]);
    expect(propsSource).toContain('position?: "top" | "bottom";');
  });

  it("entrances, two of which a candle series reads by name", () => {
    expect(optionsIn("animType").sort()).toEqual(
      ["fade", "grow", "radial", "sweep"].sort(),
    );
    expect(typesSource).toMatch(/export type ChartAnimationType =/);
    for (const name of ['| "grow"', '| "radial"', '| "sweep"', '| "fade"']) {
      expect(typesSource).toContain(name);
    }
    expect(seriesSource).toMatch(/animType === "fade"/);
    expect(seriesSource).toMatch(/animType === "sweep"/);
  });

  it("easings, in the order the registry lists them", () => {
    const listed = [...animationSource.matchAll(/^ {2}"(\w+)",$/gm)].map((m) => m[1]);
    expect(optionsIn("easing")).toEqual(listed);
    expect(listed.length).toBe(7);
    expect(animationSource).toContain('export const DEFAULT_EASING = "easeOutQuart";');
  });

  it("keeps the numbers numbers and the one empty choice honest", () => {
    for (const id of ["body", "ticks", "gridFade", "hoverDim"]) {
      const field = choiceField(id);
      expect(field.valueType).toBe("number");
      for (const option of field.options) {
        expect(option.value === "" || Number.isFinite(Number(option.value))).toBe(true);
      }
    }
    // Empty means "ask the kit", and it is the value the field opens on.
    expect(optionsIn("body")[0]).toBe("");
    expect(optionsIn("gridFade")).toEqual(["1", "0.55", "0.25"]);
    expect(optionsIn("ticks")).toContain("5");
  });

  it("keeps the two colours of each pair hue names the theme resolves", () => {
    const colors = optionsIn("colors");
    expect(colors).toEqual(["kit", "inverted", "skyAmber"]);
    for (const hue of ["emerald", "red", "sky", "amber"]) {
      expect(themeSource).toMatch(new RegExp(`${hue}:\\s*"#`));
    }
  });

  it("keeps the levers that stand for several props off the attribute list", () => {
    const byId = new Map(CANDLESTICK_CHART_FIELDS.map((field) => [field.id, field]));
    for (const id of ["colors", "accessors", "axes", "grid", "legend", "axisLabel"]) {
      expect(byId.get(id)?.prop).toBeNull();
    }
    // `values` is one control over two children, and `animate` over one object.
    expect(byId.get("values")?.prop).toBeNull();
    expect(byId.get("animate")?.prop).toBeNull();
    expect(byId.get("variant")?.prop).toBe("variant");
    expect(byId.get("body")?.prop).toBe("bodyWidth");
  });
});

// ── The internationalization topic ───────────────────────────────────────────

describe("the internationalization claims", () => {
  it("finds no locale API anywhere in the chart", () => {
    for (const { text } of chartSources()) {
      expect(text).not.toMatch(
        /\bIntl\b|toLocaleString|toLocaleDateString|useI18n|catalog/,
      );
    }
  });

  it("finds no right-to-left handling either", () => {
    for (const { text } of chartSources()) {
      // A local `const dir` and the candlestick's own `direction` field are not
      // right-to-left handling; a `dir` attribute, a `"rtl"` string or a logical
      // property would be, and none of those exist in this tree.
      expect(text).not.toMatch(/(^|[^A-Za-z])dir\s*=\s*["']/);
      expect(text).not.toContain('"rtl"');
      expect(text).not.toContain("insetInline");
      expect(text).not.toContain("writingMode");
    }
  });

  it("owns the English it writes itself", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
    for (const line of CANDLE_ENGLISH_ONLY) expect(line.length).toBeGreaterThan(10);
    // The pill and the badge are numbers, and the loader has no words at all.
    expect(seriesSource).not.toMatch(/textContent|innerText/);
  });

  it("has no candlestick words in the catalog to point at", () => {
    const flat = JSON.stringify(EN_KIT_CATALOG).toLowerCase();
    expect(flat).not.toMatch(/\bcandlestick\b/);
    expect(flat).not.toMatch(/\bohlc\b/);
    expect(flat).not.toMatch(/\btrading\b/);
    expect(CANDLE_NEVER_IN_CATALOG).toContain("candlestick");
    expect(CANDLE_NEVER_IN_CATALOG).toContain("catalog");
    expect(hasCitation(CANDLE_NEVER_IN_CATALOG)).toBe(false);
  });

  it("says which strings belong to the caller, and cites none of them", () => {
    for (const item of CANDLE_TRANSLATED_BY_CALLER) {
      expect(item.length).toBeGreaterThan(10);
      expect(hasCitation(item)).toBe(false);
    }
    for (const item of CANDLE_ENGLISH_ONLY) expect(hasCitation(item)).toBe(false);
    expect(pageSource).toContain("CANDLE_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("CANDLE_ENGLISH_ONLY");
  });
});

// ── The prop tables ──────────────────────────────────────────────────────────

/** Every prop name a row mentions: `Chart.YAxis · gridDash / gridOpacity` → both. */
const namesOf = (name: string): string[] => {
  const tail = name.split(" · ").pop() ?? name;
  return tail
    .split("/")
    .map((token) => token.trim())
    // `Chart.Svg / Chart.Canvas` names elements, not props: those say nothing the
    // interfaces would have to confirm.
    .filter((token) => /^[A-Za-z][A-Za-z0-9_]*$/.test(token));
};

describe("the prop tables", () => {
  const tables = [
    ["root", CANDLE_ROOT_TABLE],
    ["series", CANDLE_SERIES_TABLE],
    ["axes", CANDLE_AXIS_TABLE],
  ] as const;

  it("names props the interfaces declare", () => {
    for (const [, rows] of tables) {
      expect(rows.length).toBeGreaterThan(5);
      for (const row of rows) {
        for (const name of namesOf(row.name)) {
          expect(propsSource).toContain(name);
        }
      }
    }
  });

  it("says something about every row, and cites nothing", () => {
    for (const [, rows] of tables) {
      for (const row of rows) {
        expect(row.type.length).toBeGreaterThan(0);
        expect(hasCitation(row.type)).toBe(false);
        expect(String(row.description).length).toBeGreaterThan(10);
        expect(hasCitation(String(row.description))).toBe(false);
        expect(hasCitation(row.name)).toBe(false);
        if (row.default) expect(hasCitation(String(row.default))).toBe(false);
      }
    }
  });

  it("documents the props the snippet prints", () => {
    const documented = new Set(
      [...CANDLE_ROOT_TABLE, ...CANDLE_SERIES_TABLE, ...CANDLE_AXIS_TABLE].flatMap(
        (row) => namesOf(row.name),
      ),
    );
    for (const prop of [
      "height",
      "animation",
      "loading",
      "loaderType",
      "hoverDim",
      "axes",
      "ariaLabel",
      "data",
      "name",
      "id",
      "variant",
      "bodyWidth",
      "highlightSelected",
      "openField",
      "highField",
      "lowField",
      "closeField",
      "categoryXField",
      "color",
      "grid",
      "gridDash",
      "gridOpacity",
      "axisLine",
      "tickCount",
      "label",
      "format",
      "position",
      "mode",
      "title",
      "subtitle",
    ]) {
      expect(documented.has(prop)).toBe(true);
    }
  });

  it("keeps the three tables the page shows apart", () => {
    const root = new Set(CANDLE_ROOT_TABLE.flatMap((row) => namesOf(row.name)));
    const series = new Set(CANDLE_SERIES_TABLE.flatMap((row) => namesOf(row.name)));
    const axes = new Set(CANDLE_AXIS_TABLE.flatMap((row) => namesOf(row.name)));
    expect(root.has("loading")).toBe(true);
    expect(root.has("hoverDim")).toBe(true);
    expect(series.has("bodyWidth")).toBe(true);
    expect(series.has("closeField")).toBe(true);
    expect(axes.has("tickCount")).toBe(true);
    expect(axes.has("label")).toBe(true);
    expect(series.has("loading")).toBe(false);
    expect(root.has("bodyWidth")).toBe(false);
    expect(series.has("tickCount")).toBe(false);
  });
});
