/**
 * Guards for the Range Area playground's Code view and for every claim the page makes.
 *
 * Three sources of truth, none of them memory: what `rangeAreaCode` really prints, what
 * the interfaces, the engine and the two renderers really say under
 * `react/src/components/chart/`, and what the built-in catalog really contains. The
 * findings worth guarding are that the snippet never prints an attribute the interface of
 * the element it is printed on does not declare; that the band is the only shape the fill
 * opacity gates, so the answer called `Off` prints the opacity of nothing and not a style;
 * that the two edge strokes survive it; that a missing edge breaks the band, both edges
 * and the pointer together, and cannot be bridged by either of the two other `connectNulls`
 * answers; that the point budget can come out one point over what was asked for; that a
 * corridor moved to the right-hand axis leaves the left one labelling the fallback domain;
 * that the three keys in the keyboard table are the only ones the chart can answer because
 * the chart tree has no key handling at all; that the kit writes two English lines itself,
 * with no dictionary behind them; and that the one translated word the chart can be made to
 * speak is the loading spinner's, which belongs to a component three levels up.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  RANGE_AREA_CONFIG,
  RANGE_AREA_FIELDS,
  RANGE_AREA_FIELD_IDS,
  RANGE_AREA_GROUPS,
  RANGE_AREA_LEVER_IDS,
  rangeAreaCode,
} from "./rangeAreaPlayground";
import {
  AMBER,
  AMBER_HEX,
  AXIS_LABEL,
  BAND_NAME,
  CHART_TITLE,
  DAYS,
  HOLED_DAY,
  HOLED_DAYS,
  HOLED_LOW,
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
  LOWEST_LOW,
  NARROWEST_DAY,
  RANGE_AXIS_TABLE,
  RANGE_ENGLISH_ONLY,
  RANGE_NEVER_IN_CATALOG,
  RANGE_ROOT_EXCERPTS,
  RANGE_ROOT_TABLE,
  RANGE_SERIES_EXCERPTS,
  RANGE_SERIES_TABLE,
  RANGE_TRANSLATED_BY_CALLER,
  SHORT_DAYS,
  SHORT_HOLED_DAYS,
  SKY,
  SKY_HEX,
  SPINNER_LOADING_KEY,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  UNKNOWN_TONE,
  VIOLET_HEX,
  WIDEST_DAY,
  highestHigh,
  lowestLow,
  narrowestSpread,
  widestSpread,
} from "./rangeAreaFixture";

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
const tooltipSource = chartFile("react/features/Tooltip.tsx");
const xAxisSource = chartFile("react/features/XAxis.tsx");
const yAxisSource = chartFile("react/features/YAxis.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const seriesSource = chartFile("react/series/RangeAreaSeries.tsx");
const fillSource = chartFile("react/series/AreaFill.tsx");
const skeletonSource = chartFile("react/series/ChartSkeleton.tsx");
const loaderSource = chartFile("../Loader.tsx");
const spinnerSource = chartFile("../Spinner.tsx");
const seriesCommonSource = chartFile("react/series-common.ts");
const engineSource = chartFile("engine/series/rangeArea.ts");
const decimationSource = chartFile("engine/decimation.ts");
const scalesSource = chartFile("engine/scales.ts");
const themeSource = chartFile("engine/theme.ts");
const animationSource = chartFile("engine/animation.ts");
const typesSource = chartFile("engine/types.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./RangeAreaChartPage.tsx");
const stageSource = read("./RangeAreaChartPlayground.tsx");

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
  for (const field of RANGE_AREA_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return rangeAreaCode({
    state,
    data: {},
    h: createEmitter(RANGE_AREA_CONFIG, state),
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

/** The printed lines that are comments, with the leading slashes taken off. */
const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

/** A control that offers a list of choices, narrowed from the schema's union. */
const choiceField = (id: string) => {
  const found = RANGE_AREA_FIELDS.find((each) => each.id === id);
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

  it("hoists the fourteen days the corridor is drawn from", () => {
    const code = printed();
    expect(code).toContain("const days = [");
    for (const row of DAYS) {
      expect(code).toContain(
        `{ category: "${row.category}", min: ${row.min}, max: ${row.max} },`,
      );
    }
    expect(code).not.toContain("const days = const");
    expect(countOf(code, "data={days}")).toBe(1);
  });

  it("prints the rows as an array, not as a prop of the element", () => {
    const code = printed();
    // The `prop: null` on the data source means the array is never an attribute.
    expect(code).not.toContain("days:");
    expect(code).not.toContain("data={[");
    expect(countOf(code, "min:")).toBe(DAYS.length);
    expect(countOf(code, "max:")).toBe(DAYS.length);
  });

  it("prints the temperatures the fixture was built from, not a paraphrase", () => {
    const code = printed();
    expect(code).toContain(`"${DAYS[0].category}"`);
    expect(code).toContain(`"${DAYS[DAYS.length - 1].category}"`);
    expect(code).toContain(String(LOWEST_LOW));
    expect(code).toContain(String(highestHigh()));
    expect([lowestLow(), highestHigh()]).toEqual([
      Math.min(...DAYS.map((row) => row.min)),
      Math.max(...DAYS.map((row) => row.max)),
    ]);
  });

  it("draws one corridor, named", () => {
    const code = printed();
    expect(countOf(code, "<Chart.RangeArea")).toBe(1);
    expect(countOf(code, `name="${BAND_NAME}"`)).toBe(1);
    expect(countOf(code, "data=")).toBe(1);
    expect(code).not.toContain("<Chart.Line");
    expect(code).not.toContain("<Chart.Area");
  });

  it("says which renderer is painting, on the tag and in the subtitle", () => {
    const svg = printed();
    expect(countOf(svg, "<Chart.Svg")).toBe(1);
    expect(svg).not.toContain("<Chart.Canvas");
    expect(svg).toContain(`subtitle="${SUBTITLE_SVG}"`);
    const canvas = printed({ renderer: "canvas" });
    expect(countOf(canvas, "<Chart.Canvas")).toBe(1);
    expect(canvas).not.toContain("<Chart.Svg");
    expect(canvas).toContain(`subtitle="${SUBTITLE_CANVAS}"`);
    expect(canvas).not.toContain("renderer=");
  });

  it("titles the chart with the words the page passes", () => {
    const code = printed();
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(countOf(code, "<Chart.Title")).toBe(1);
  });

  it("prints nothing about the band while it is the band the kit draws", () => {
    const code = printed();
    expect(code).not.toContain("fillStyle");
    expect(code).not.toContain("fillOpacity");
    expect(code).not.toContain("fillDirection");
    expect(code).not.toContain("fillColor");
  });

  it("prints a flat band as the style, never as an opacity", () => {
    const flat = printed({ fill: "flat" });
    expect(countOf(flat, 'fillStyle="flat"')).toBe(1);
    expect(flat).not.toContain("fillOpacity");
    // Gradient is the documented answer, so it is the one that writes nothing.
    expect(printed({ fill: "gradient" })).not.toContain("fillStyle");
  });

  it("prints the answer called Off as the opacity of nothing, not as a style", () => {
    const off = printed({ fill: "off" });
    expect(countOf(off, "fillOpacity={0}")).toBe(1);
    // `flat` would keep the band: only a zero opacity takes the shape away.
    expect(off).not.toContain("fillStyle");
    expect(attributesOf(off, "Chart.RangeArea")).toContain("fillOpacity");
  });

  it("prints the band's opacity only when it is not the kit's own", () => {
    expect(printed({ fillOpacity: "1" })).toContain("fillOpacity={1}");
    expect(printed({ fillOpacity: "0.12" })).toContain("fillOpacity={0.12}");
    expect(printed({ fillOpacity: "0.4" })).not.toContain("fillOpacity");
    // The opacity is asked for only while a band is being painted at all.
    expect(printed({ fill: "off", fillOpacity: "1" })).toBe(printed({ fill: "off" }));
  });

  it("prints which way the gradient fades only for a gradient", () => {
    expect(printed()).not.toContain("fillDirection");
    expect(printed({ fill: "gradient", fillDirection: "horizontal" })).toContain(
      'fillDirection="horizontal"',
    );
    expect(printed({ fill: "flat", fillDirection: "horizontal" })).not.toContain(
      "fillDirection",
    );
    expect(printed({ fill: "off", fillDirection: "horizontal" })).not.toContain(
      "fillDirection",
    );
  });

  it("prints the two edge strokes as strokes, and only what leaves the defaults", () => {
    const code = printed();
    expect(code).not.toContain("showEdges");
    expect(code).not.toContain("edgeStrokeWidth");
    expect(printed({ showEdges: false })).toContain("showEdges={false}");
    // A width of nothing is still a width: the paths stay, with no stroke on them.
    expect(printed({ edgeStrokeWidth: "0" })).toContain("edgeStrokeWidth={0}");
    expect(printed({ edgeStrokeWidth: "5" })).toContain("edgeStrokeWidth={5}");
    // With the edges off, their width is a question nobody is asking.
    expect(printed({ showEdges: false, edgeStrokeWidth: "5" })).not.toContain(
      "edgeStrokeWidth",
    );
  });

  it("swaps the rows and prints the missing low when the night is lost", () => {
    const holed = printed({ hole: true });
    expect(countOf(holed, "const daysWithHole = [")).toBe(1);
    expect(countOf(holed, "data={daysWithHole}")).toBe(1);
    expect(holed).not.toContain("const days = [");
    expect(holed).toContain(`{ category: "${HOLED_DAY}", min: null, max:`);
    for (const row of HOLED_DAYS) {
      expect(holed).toContain(
        `{ category: "${row.category}", min: ${row.min === null ? "null" : row.min}, max: ${row.max} },`,
      );
    }
  });

  it("prints the answer for a missing edge only when there is one to answer", () => {
    expect(printed()).not.toContain("connectNulls");
    expect(printed({ hole: true })).not.toContain("connectNulls");
    expect(printed({ hole: true, connectNulls: "connect" })).toContain(
      'connectNulls="connect"',
    );
    expect(printed({ hole: true, connectNulls: "zero" })).toContain('connectNulls="zero"');
    expect(printed({ connectNulls: "connect" })).not.toContain("connectNulls");
  });

  it("swaps the rows and names the two edge columns for short field names", () => {
    const code = printed({ accessors: true });
    expect(countOf(code, "const shortDays = [")).toBe(1);
    expect(countOf(code, "data={shortDays}")).toBe(1);
    expect(code).toContain('minYField="lo"');
    expect(code).toContain('maxYField="hi"');
    for (const row of SHORT_DAYS) {
      expect(code).toContain(
        `{ category: "${row.category}", lo: ${row.lo}, hi: ${row.hi} },`,
      );
    }
    expect(printed()).not.toContain("minYField");
    expect(printed()).not.toContain("categoryXField");
    expect(printed()).not.toContain("maxYField");
  });

  it("prints both levers at once when the short rows lose their low", () => {
    const code = printed({ accessors: true, hole: true });
    expect(countOf(code, "const shortDaysWithHole = [")).toBe(1);
    expect(countOf(code, "data={shortDaysWithHole}")).toBe(1);
    expect(code).toContain('minYField="lo"');
    expect(code).toContain(`lo: null,`);
    for (const row of SHORT_HOLED_DAYS) {
      expect(code).toContain(
        `{ category: "${row.category}", lo: ${row.lo === null ? "null" : row.lo}, hi: ${row.hi} },`,
      );
    }
  });

  it("moves the corridor to the right axis and prints the axis that reads it", () => {
    const right = printed({ measure: "right" });
    expect(countOf(right, 'yFieldAxis="right"')).toBe(1);
    expect(countOf(right, "<Chart.YAxis")).toBe(2);
    expect(right).toContain('axis="right"');
    expect(printed()).not.toContain("yFieldAxis");
    expect(countOf(printed(), "<Chart.YAxis")).toBe(1);
  });

  it("asks for the right scale without asking for the axis that prints it", () => {
    const orphan = printed({ measure: "orphan" });
    expect(countOf(orphan, 'yFieldAxis="right"')).toBe(1);
    expect(countOf(orphan, "<Chart.YAxis")).toBe(1);
    expect(orphan).not.toContain('axis="right"');
    // The prop alone is what registers the scale; the child only prints it.
    expect(attributesOf(orphan, "Chart.YAxis")).not.toContain("axis");
  });

  it("prints the point budget only when days are being left out", () => {
    expect(printed()).not.toContain("maxDataPoints");
    expect(printed({ maxDataPoints: "6" })).toContain("maxDataPoints={6}");
    expect(printed({ maxDataPoints: "7" })).toContain("maxDataPoints={7}");
  });

  it("keeps both axes in the example when the chrome is turned off", () => {
    const code = printed({ axes: "none" });
    expect(countOf(code, "axes={false}")).toBe(1);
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
    // The unit belongs to the value axis; the day labels have nothing to name.
    expect(attributesOf(printed(), "Chart.XAxis")).not.toContain("label");
    expect(attributesOf(printed(), "Chart.YAxis")).toContain("label");
    expect(printed({ axisLabel: false })).not.toContain("label=");
  });

  it("prints the grid's fade only when it is not opaque", () => {
    expect(printed({ gridFade: "0.55" })).toContain("gridOpacity={0.55}");
    expect(countOf(printed({ gridFade: "0.25" }), "gridOpacity={0.25}")).toBe(2);
    expect(printed()).not.toContain("gridOpacity");
  });

  it("prints the tick count on both axes, and none at the kit's own five", () => {
    expect(countOf(printed({ ticks: "3" }), "tickCount={3}")).toBe(2);
    expect(countOf(printed({ ticks: "8" }), "tickCount={8}")).toBe(2);
    expect(printed()).not.toContain("tickCount");
  });

  it("prints the labels-only setting as the axis line going away", () => {
    const code = printed({ axes: "labels" });
    expect(countOf(code, "axisLine={false}")).toBe(2);
    expect(code).not.toContain("axes={false}");
    expect(printed()).not.toContain("axisLine");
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
    const axis = printed({ values: "y-axis" });
    expect(countOf(axis, "<Chart.Tooltip")).toBe(0);
    expect(countOf(axis, "<Chart.AxisBadges")).toBe(1);
    const both = printed({ values: "both" });
    expect(countOf(both, "<Chart.Tooltip")).toBe(1);
    expect(countOf(both, "<Chart.AxisBadges")).toBe(1);
    for (const changes of [{}, { values: "y-axis" }, { values: "both" }] as Changes[]) {
      expect(countOf(printed(changes), "<Chart.Hover")).toBe(1);
    }
  });

  it("prints the popup mode only when it is not the shared one", () => {
    expect(printed()).not.toContain("mode=");
    expect(printed({ tooltipMode: "follow" })).toContain('mode="follow"');
    expect(printed({ tooltipMode: "crosshair" })).toContain('mode="crosshair"');
  });

  it("prints the badges' mode only when it is not what the stage opens on", () => {
    // The kit's own mode shows the pills only under the pointer; the stage opens on
    // the answer that is visible without one, so the attribute is printed whenever
    // there are badges at all — and never when there are none.
    expect(printed({ values: "y-axis" })).toContain('mode="endpoints"');
    // Asking for the documented answer prints nothing: `hover` is what the component
    // does when nobody writes the prop.
    expect(printed({ values: "y-axis", badgeMode: "hover" })).not.toContain("mode=");
    expect(printed({ values: "both", badgeMode: "both" })).toContain('mode="both"');
    expect(printed()).not.toContain("mode=");
    expect(printed({ badgeMode: "hover" })).not.toContain("mode=");
    expect(printed()).not.toContain("<Chart.AxisBadges");
  });

  it("prints the loader kind only when it is not the kit's own", () => {
    expect(printed({ loading: true })).toContain("loading");
    expect(printed({ loading: true })).not.toContain("loaderType");
    expect(printed({ loading: true, loaderType: "spinner" })).toContain(
      'loaderType="spinner"',
    );
    expect(printed({ loading: true, loaderType: "progress" })).toContain(
      'loaderType="progress"',
    );
    expect(printed()).not.toContain("loading");
  });

  it("prints the dimming only when there is a number to print", () => {
    expect(printed()).not.toContain("hoverDim");
    expect(printed({ hoverDim: "0.4" })).toContain("hoverDim={0.4}");
    expect(printed({ hoverDim: "0.7" })).toContain("hoverDim={0.7}");
  });

  it("prints an entrance only when the stage would pass one", () => {
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ animType: "fade" })).toContain('animation={{ type: "fade" }}');
    expect(printed({ easing: "linear" })).toContain('animation={{ easing: "linear" }}');
    expect(printed({ duration: 2000 })).toContain("animation={{ duration: 2000 }}");
    expect(printed({ animType: "sweep", easing: "easeInQuart", duration: 400 })).toContain(
      'animation={{ type: "sweep", easing: "easeInQuart", duration: 400 }}',
    );
    // With the entrance off the keys under it are not asked for.
    expect(printed({ animate: false, animType: "fade", duration: 400 })).toBe(
      printed({ animate: false }),
    );
  });

  it("moves only the keys that left the kit's defaults", () => {
    const code = printed({ animType: "fade" });
    expect(countOf(code, "type:")).toBe(1);
    expect(code).not.toContain("easing:");
    expect(code).not.toContain("duration:");
  });

  it("prints a height that is not the kit's own, and none at the kit's own", () => {
    expect(printed()).toContain("height={380}");
    expect(printed({ height: 400 })).not.toContain("height=");
    expect(printed({ height: 640 })).toContain("height={640}");
  });

  it("wraps the chart the way a page would", () => {
    const code = printed();
    expect(code).toContain('<div className="w-full max-w-4xl">');
    expect(code).toContain("export default function Demo()");
  });

  it("keeps the fixture's numbers out of the comments", () => {
    const comments = printedComments(printed({ hole: true, maxDataPoints: "7" }));
    expect(comments.length).toBeGreaterThan(0);
    for (const comment of comments) {
      expect(comment).not.toContain(String(HOLED_LOW));
      expect(comment).not.toContain("10.6");
    }
  });
});

// ── The levers, and what the printer is not allowed to do with them ─────────

describe("the levers and the defaults", () => {
  it("never prints a lever as an attribute", () => {
    const cases: Changes[] = [
      {},
      { renderer: "canvas" },
      { values: "both", badgeMode: "both" },
      { fill: "flat" },
      { hole: true, connectNulls: "connect" },
      { measure: "right" },
      { accessors: true },
      { axes: "none" },
      { grid: "dashed" },
      { axisLabel: false },
      { legend: "bottom" },
      { animate: false },
      { animType: "radial", easing: "linear", duration: 300 },
    ];
    for (const changes of cases) {
      const code = printed(changes);
      for (const lever of RANGE_AREA_LEVER_IDS) {
        // Two levers steer props that carry their own names, printed by hand: the
        // axis chrome is the root's `axes` and the gridline answer is the axes'
        // `grid`. Both are checked for what they print in the snippet tests above.
        if (lever === "axes" || lever === "grid") continue;
        expect(code).not.toContain(`${lever}=`);
      }
    }
  });

  it("keeps the motion words out of the attribute list", () => {
    for (const changes of [
      {},
      { animType: "fade" },
      { animType: "sweep" },
      { animType: "radial" },
      { easing: "easeOutBounce" },
      { duration: 250 },
    ] as Changes[]) {
      const code = printed(changes);
      for (const word of ["easing=", "duration=", "type=", "animate="]) {
        // Only inside the one `animation` object, never as an attribute of an element.
        for (const attribute of allAttributes(code)) {
          expect(attribute).not.toBe(word.replace("=", ""));
        }
      }
    }
  });

  it("omits the props the stage leaves at their defaults", () => {
    const code = printed();
    for (const prop of [
      "curve",
      "color",
      "showEdges",
      "edgeStrokeWidth",
      "connectNulls",
      "maxDataPoints",
      "fillStyle",
      "fillOpacity",
      "fillDirection",
      "yFieldAxis",
      "hoverDim",
      "loaderType",
      "gridOpacity",
      "tickCount",
      "axisLine",
      "position",
      "mode",
      "animation",
      "axes",
      "loading",
    ]) {
      expect(code).not.toContain(`${prop}=`);
    }
  });

  it("never prints the values control, whose words belong to no union", () => {
    for (const changes of [
      {},
      { values: "popup" },
      { values: "y-axis" },
      { values: "both" },
    ] as Changes[]) {
      const code = printed(changes);
      expect(code).not.toContain("values=");
      expect(code).not.toContain('"popup"');
      expect(code).not.toContain('"y-axis"');
    }
  });

  it("keeps the accessible name out of the example, though the stage passes one", () => {
    expect(stageSource).toContain('ariaLabel="Playground chart"');
    for (const changes of [{}, { renderer: "canvas" }, { axes: "none" }] as Changes[]) {
      expect(printed(changes)).not.toContain("ariaLabel");
    }
  });

  it("prints what the widest corridor and the lost night are there to show", () => {
    expect(WIDEST_DAY).toBe(HOLED_DAY);
    expect(widestSpread()).toBeCloseTo(
      Math.max(...DAYS.map((day) => day.max - day.min)),
      10,
    );
    expect(narrowestSpread()).toBeCloseTo(
      Math.min(...DAYS.map((day) => day.max - day.min)),
      10,
    );
    expect(DAYS.find((day) => day.category === NARROWEST_DAY)).toBeDefined();
    expect(HOLED_DAYS.find((day) => day.category === HOLED_DAY)?.min).toBeNull();
    expect(LAST_HIGH_TEXT).toBe(String(DAYS[DAYS.length - 1].max));
    expect(LAST_DAY).toBe(DAYS[DAYS.length - 1].category);
  });
});

const allAttributes = (code: string): string[] => {
  const out: string[] = [];
  for (const match of code.matchAll(/<([\w.]+)([^>]*)>/g)) {
    for (const attribute of (match[2] ?? "").matchAll(/([A-Za-z][\w]*)=(?![=>])/g)) {
      out.push(attribute[1]);
    }
  }
  return out;
};

// ── Every attribute the printer writes is one the element declares ───────────

describe("every printed attribute is one the element declares", () => {
  const elements: [string, string][] = [
    ["Chart.Svg", "ChartRootProps"],
    ["Chart.Canvas", "ChartRootProps"],
    ["Chart.Title", "TitleProps"],
    ["Chart.RangeArea", "RangeAreaSeriesProps"],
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
    { values: "both", badgeMode: "hover" },
    { tooltipMode: "follow" },
    { tooltipMode: "crosshair" },
    { hoverDim: "0.4" },
    { loading: true, loaderType: "spinner" },
    { loading: true, loaderType: "progress" },
    { fill: "flat" },
    { fill: "off" },
    { fill: "flat", fillDirection: "horizontal" },
    { fillOpacity: "1" },
    { fillOpacity: "0.12" },
    { showEdges: false },
    { edgeStrokeWidth: "0" },
    { edgeStrokeWidth: "5" },
    { hole: true },
    { hole: true, connectNulls: "connect" },
    { hole: true, connectNulls: "zero" },
    { measure: "right" },
    { measure: "orphan" },
    { maxDataPoints: "6" },
    { maxDataPoints: "7" },
    { accessors: true },
    { accessors: true, hole: true },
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
    { height: 400 },
    { animate: false },
    { animType: "radial", easing: "linear", duration: 2000 },
    { color: SKY },
    { color: UNKNOWN_TONE },
    { curve: "smooth" },
    { curve: "step" },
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

  it("declares the props the corridor actually reads", () => {
    const declared = membersOf("RangeAreaSeriesProps");
    for (const prop of [
      "data",
      "name",
      "id",
      "categoryXField",
      "minYField",
      "maxYField",
      "curve",
      "showEdges",
      "edgeStrokeWidth",
      "connectNulls",
      "yFieldAxis",
      "maxDataPoints",
      "fillStyle",
      "fillColor",
      "fillOpacity",
      "fillDirection",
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
    expect([...membersOf("TooltipProps")]).toContain("itemFormat");
    expect([...membersOf("LegendProps")]).toContain("position");
    expect([...membersOf("AxisBadgesProps")]).toContain("mode");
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
    expect([...y]).toContain("axis");
  });

  it("keeps the axis props off the series and the series' props off the axes", () => {
    const code = printed({
      axes: "labels",
      grid: "dashed",
      gridFade: "0.55",
      ticks: "8",
      accessors: true,
      maxDataPoints: "6",
      measure: "right",
    });
    const series = attributesOf(code, "Chart.RangeArea");
    for (const prop of [
      "grid",
      "gridDash",
      "gridOpacity",
      "axisLine",
      "tickCount",
      "label",
      "position",
      "mode",
      "axis",
    ]) {
      expect(series).not.toContain(prop);
    }
    const axes = [
      ...attributesOf(code, "Chart.XAxis"),
      ...attributesOf(code, "Chart.YAxis"),
    ];
    for (const prop of [
      "data",
      "name",
      "minYField",
      "maxYField",
      "fillStyle",
      "fillOpacity",
      "edgeStrokeWidth",
      "yFieldAxis",
    ]) {
      expect(axes).not.toContain(prop);
    }
  });

  it("does not print the props the stage never reaches for", () => {
    for (const changes of cases) {
      const code = printed(changes);
      for (const prop of [
        "ariaLabel",
        "renderer=",
        "palette",
        "theme",
        "onHover",
        "itemFormat",
        "summary",
        "fillColor",
        "categoryXField=",
      ]) {
        expect(code).not.toContain(prop);
      }
      // A series id is the kit's to invent, and `grid={false}` must not be read as
      // one: the check is for the attribute, not for the letters inside a word.
      expect(code).not.toMatch(/\bid=/);
    }
  });
});

// ── The field list is the contract the controls, the stage and the code share ─

describe("the field list", () => {
  it("covers every field id and names no lever twice", () => {
    expect(RANGE_AREA_FIELD_IDS.length).toBe(RANGE_AREA_FIELDS.length);
    expect(new Set(RANGE_AREA_FIELD_IDS).size).toBe(RANGE_AREA_FIELD_IDS.length);
    expect(RANGE_AREA_FIELD_IDS.length).toBe(30);
    const levers = RANGE_AREA_FIELDS.filter((field) => field.prop === null).map(
      (field) => field.id,
    );
    expect([...RANGE_AREA_LEVER_IDS].sort()).toEqual(levers.sort());
    expect(levers.length).toBeGreaterThan(10);
  });

  it("puts every field in a group that exists", () => {
    const groups = new Set(RANGE_AREA_GROUPS.map((group) => group.id));
    for (const field of RANGE_AREA_FIELDS) {
      expect([...groups]).toContain(field.group);
    }
    expect([...groups].sort()).toEqual([
      "axes",
      "chart",
      "layout",
      "motion",
      "series",
    ]);
  });

  it("gives every field a default the control can open on", () => {
    for (const field of RANGE_AREA_FIELDS) {
      expect(field.default).not.toBeUndefined();
    }
    const byId = new Map(RANGE_AREA_FIELDS.map((field) => [field.id, field]));
    // The fields the page calls teaching props sit on their documented values.
    expect(byId.get("badgeMode")?.default).toBe("endpoints");
    expect(byId.get("badgeMode")?.docDefault).toBe("hover");
    expect(byId.get("connectNulls")?.docDefault).toBe("gap");
    expect(byId.get("fillOpacity")?.docDefault).toBe("0.4");
    expect(byId.get("edgeStrokeWidth")?.docDefault).toBe("2");
    expect(byId.get("ticks")?.docDefault).toBe("5");
    expect(byId.get("loaderType")?.docDefault).toBe("skeleton");
    expect(byId.get("hoverDim")?.docDefault).toBe("1");
    // And the one field the stage deliberately does not leave alone prints itself.
    expect(byId.get("height")?.default).toBe(380);
    expect(byId.get("height")?.docDefault).toBe(400);
  });

  it("gives every choice options with words on them", () => {
    for (const field of RANGE_AREA_FIELDS) {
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
    for (const field of RANGE_AREA_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
    }
    for (const group of RANGE_AREA_GROUPS) {
      expect(hasCitation(group.title)).toBe(false);
    }
    for (const source of RANGE_AREA_CONFIG.data ?? []) {
      expect(hasCitation(source.label)).toBe(false);
      if (source.note) expect(hasCitation(source.note)).toBe(false);
    }
    for (const hint of [
      HINT_LEAD,
      HINT_BAND,
      HINT_FLAT,
      HINT_NOBAND,
      HINT_EDGES,
      HINT_GAP,
      HINT_POINTS,
      HINT_NAME,
      HINT_VALUES,
      HINT_BADGE,
      HINT_AXES,
      HINT_LOADING,
      HINT_ACCESSORS,
      HINT_RIGHT,
    ]) {
      expect(hint.length).toBeGreaterThan(40);
      expect(hasCitation(hint)).toBe(false);
    }
  });

  it("keeps the four shapes of the rows apart", () => {
    const sources = RANGE_AREA_CONFIG.data ?? [];
    expect(sources.length).toBe(4);
    for (const source of sources) {
      expect(source.emit).toBe("source");
      expect(source.prop).toBeNull();
      expect(source.when).toBeTypeOf("function");
      expect(source.constName).toBeTruthy();
    }
    const names = sources.map((source) => source.constName);
    expect(new Set(names).size).toBe(names.length);
  });

  it("prints no citation in the example file the code view writes", () => {
    const cases: Changes[] = [
      {},
      { renderer: "canvas", accessors: true },
      { axes: "none", grid: "off", values: "both" },
      { hole: true, connectNulls: "zero", measure: "orphan" },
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
    expect(legendSource).toContain('type="button"');
    expect(seriesSource).toContain('transition: "opacity 250ms ease"');
    expect(seriesSource).toContain('pointerEvents: hidden ? "none" : undefined');
  });
});

// ── What the page says the kit does, checked against the kit ─────────────────

describe("the renderer claims", () => {
  it("names the accessible name the root actually computes", () => {
    expect(chartRoot).toContain('summary.title ?? ariaLabel ?? "Chart"');
    expect(pageSource).toContain("summary.title ?? ariaLabel ?? &quot;Chart&quot;");
  });

  it("says what the chart says when there is nothing to draw", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
    for (const line of RANGE_ENGLISH_ONLY) expect(line.length).toBeGreaterThan(10);
  });

  it("keeps the canvas a canvas and the svg an svg", () => {
    expect(seriesSource).toContain('if (renderer !== "svg") return null;');
    expect(seriesSource).toContain('if (renderer !== "canvas"');
    expect(chartRoot).toContain('if (renderer !== "canvas") return;');
  });

  it("credits the child that arms the pointer, and says it never mounts", () => {
    expect(hoverSource).toBeDefined();
    expect(chartRoot).toContain("hover");
    // The corridor is painted by the root's own layer: the series reads `hover` and
    // draws from it, it never installs a listener of its own.
    expect(seriesSource).not.toMatch(/addEventListener|onPointerMove=/);
  });

  it("says which day the pointer reports, from the line that picks it", () => {
    expect(chartRoot).toContain("rangeMaxAccessor");
    expect(tooltipSource).toContain("it.valueMax !== undefined");
    expect(tooltipSource).toContain("${formatSI(it.value)}–${formatSI(it.valueMax)}");
    expect(tooltipSource).toContain("props.itemFormat");
  });

  it("says a day is drawn and snapped to only when both edges are numbers", () => {
    expect(engineSource).toContain("isMissing");
    expect(engineSource).toMatch(/Number\.isNaN|!Number\.isFinite|isFinite/);
    expect(chartRoot).toContain("rangeMaxAccessor");
  });

  it("says a gap is a gap whatever the prop asks for", () => {
    // The engine marks all three shapes at once, which is why neither other answer
    // can bridge a corridor.
    expect(engineSource).toContain("gap");
    expect(engineSource).toContain("defined");
    expect(typesSource).toContain('"gap"');
    expect(typesSource).toContain('"connect"');
    expect(typesSource).toContain('"zero"');
  });

  it("says the band is the only shape the opacity gates", () => {
    expect(seriesSource).toContain("fillSpec.opacity > 0");
    expect(seriesSource).toContain("{spec && g.bandPath && (");
    expect(seriesSource).toContain('fill="none"');
    expect(seriesSource).toContain("strokeWidth={edgeStrokeWidth}");
    expect(seriesSource).toContain("rangeEdgeStrokeWidth");
  });

  it("says the dots are painted on both edges and take no pointers", () => {
    expect(seriesSource).toContain("r={3.5}");
    expect(seriesSource).toContain("hoverDots.yHi");
    expect(seriesSource).toContain("<g pointerEvents=\"none\">");
    expect(seriesSource).not.toContain("showDots");
  });

  it("says the gradient fades to nothing, in the band's own colour", () => {
    expect(fillSource).toContain("stopOpacity");
    expect(fillSource).toContain("linearGradient");
    expect(fillSource).toContain("gradientUnits=\"userSpaceOnUse\"");
    expect(seriesSource).toContain("AreaFillGradientDef");
  });

  it("says hiding a series is not removing it", () => {
    expect(seriesSource).toContain("opacity:\n          hidden\n            ? 0");
    expect(legendSource).toContain("onClick={() => toggleSeries(e.id)}");
  });

  it("says the legend chip is dressed from the fill, not from the series", () => {
    expect(legendSource).toContain("d.fillOpacity");
    expect(legendSource).toContain('swatch = "area"');
    expect(legendSource).toContain('swatch = "line"');
  });

  it("says the badge is the upper edge, rounded by the component", () => {
    expect(badgesSource).toContain("if (mode === \"hover\" && !hovering) return null;");
    expect(badgesSource).toContain("String(Math.round(v * 10) / 10)");
    expect(badgesSource).not.toContain("format");
  });

  it("says which scale the corridor is measured on", () => {
    expect(seriesCommonSource).toContain('d.yFieldAxis === "right"');
    expect(seriesCommonSource).toContain("rightYScale");
    expect(chartRoot).toContain("needsRightYAxis");
    expect(chartRoot).toContain("leftYDomain");
    expect(chartRoot).toContain("if (visible.length === 0) return [0, 1];");
  });

  it("says how thinning picks its points, and why the count can overshoot", () => {
    expect(decimationSource).toContain("Math.ceil(items.length / maxPoints)");
    expect(decimationSource).toContain("out.push(last)");
    const stride = (n: number, maxPoints: number): number =>
      Math.ceil(n / maxPoints);
    const kept = (n: number, maxPoints: number): number => {
      const step = stride(n, maxPoints);
      const out: number[] = [];
      for (let i = 0; i < n; i += step) out.push(i);
      if (out[out.length - 1] !== n - 1) out.push(n - 1);
      return out.length;
    };
    expect(DAYS.length).toBe(14);
    expect(kept(DAYS.length, 6)).toBe(6);
    expect(kept(DAYS.length, 7)).toBe(8);
  });

  it("says the skeleton takes the title and the legend out with the plot", () => {
    expect(skeletonSource).toContain('aria-hidden="true"');
    expect(skeletonSource).toContain("data-chart-loading");
    // The root does not overlay the skeleton, it swaps the picture for it.
    expect(chartRoot).toContain("showSkeleton");
  });

  it("says the loader overlay speaks only when it is told to", () => {
    expect(loaderSource).toContain('role="status"');
    expect(loaderSource).toMatch(/title\s*&&/);
    expect(loaderSource).toMatch(/label\s*&&/);
    // Nothing in the overlay itself is a sentence: the words are the caller's props.
    expect(loaderSource).not.toMatch(/>\s*Loading\s*</);
  });

  it("says the value-axis text is the kit's compact formatter unless replaced", () => {
    expect(scalesSource).toContain("export function formatSI");
    expect(yAxisSource).toContain("format");
    expect(xAxisSource).toContain("format");
    expect(pageSource).toContain("formatSI");
  });

  it("dresses the corridor in a colour the theme really holds", () => {
    expect(themeSource).toContain(VIOLET_HEX);
    expect(themeSource).toContain(SKY_HEX);
    expect(themeSource).toContain(AMBER_HEX);
    expect(themeSource).toContain("DEFAULT_SERIES_PALETTE");
  });

  it("sends out of the barrel the names the page points at", () => {
    expect(barrelSource).toContain("RangeArea: RangeAreaSeries");
    expect(barrelSource).toContain("RangeAreaSeriesProps");
    const pointed = [
      pageSource,
      ...RANGE_ROOT_TABLE.map((row) => row.name),
      ...RANGE_SERIES_TABLE.map((row) => row.name),
      ...RANGE_AXIS_TABLE.map((row) => row.name),
    ].join(" ");
    for (const name of [
      "Chart.RangeArea",
      "Chart.XAxis",
      "Chart.YAxis",
      "Chart.Legend",
      "Chart.Tooltip",
      "Chart.AxisBadges",
      "Chart.Title",
      "Chart.Hover",
    ]) {
      expect(pointed).toContain(name);
    }
  });

  it("keeps every excerpt in the file it is quoted from", () => {
    const all = [...RANGE_SERIES_EXCERPTS, ...RANGE_ROOT_EXCERPTS];
    expect(all.length).toBeGreaterThan(15);
    for (const excerpt of all) {
      const tail = excerpt.filename.split("chart/").pop() ?? "";
      const text = chartFile(tail);
      const body = excerpt.code
        .split("\n")
        .map((line) => line.replace(/^··\s*/, "").trim());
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

// ── Every option the controls offer is a value the kit accepts ───────────────

describe("the options sit inside the kit's unions", () => {
  it("curves, which the union and the registry both list", () => {
    for (const value of optionsIn("curve")) {
      expect(typesSource).toContain(`"${value}"`);
    }
    expect(optionsIn("curve")).toEqual(["linear", "smooth", "step"]);
    // The union offers a fourth answer the shared list does not.
    expect(typesSource).toContain('"spline"');
  });

  it("fill styles, which the interface declares, plus the opacity of nothing", () => {
    expect(optionsIn("fill")).toEqual(["gradient", "flat", "off"]);
    // The union has two answers; the third one is the stage's own way of asking for
    // no band, and it prints `fillOpacity={0}` rather than a style.
    expect(propsSource).toContain('fillStyle?: "flat" | "gradient"');
    for (const value of ["gradient", "flat"]) expect(propsSource).toContain(`"${value}"`);
    expect(propsSource).not.toMatch(/fillStyle\?:[^|]*"off"/);
  });

  it("fill directions, in the order the union declares them", () => {
    expect(optionsIn("fillDirection")).toEqual(["vertical", "horizontal"]);
    for (const value of optionsIn("fillDirection")) {
      expect(propsSource).toContain(`"${value}"`);
    }
  });

  it("missing-edge answers, all three of which the type allows", () => {
    expect(optionsIn("connectNulls")).toEqual(["gap", "connect", "zero"]);
    for (const value of optionsIn("connectNulls")) {
      expect(typesSource).toContain(`"${value}"`);
    }
  });

  it("popup modes, in the order the union declares them", () => {
    expect(optionsIn("tooltipMode")).toEqual(["shared", "follow", "crosshair"]);
    for (const value of optionsIn("tooltipMode")) {
      expect(propsSource).toContain(`"${value}"`);
    }
  });

  it("badge modes, which the badges read by name", () => {
    expect(optionsIn("badgeMode")).toEqual(["endpoints", "hover", "both"]);
    for (const value of optionsIn("badgeMode")) {
      expect(badgesSource).toContain(`"${value}"`);
    }
  });

  it("loader kinds, which the root reads three ways", () => {
    expect(optionsIn("loaderType")).toEqual(["skeleton", "spinner", "progress"]);
    // The root reads the answer itself; the two overlay kinds belong to the loader.
    expect(chartRoot).toContain('loaderType = "skeleton"');
    expect(chartRoot).toContain('loaderType === "skeleton"');
    expect(loaderSource).toContain('["spinner", "progress"]');
  });

  it("legend positions, which the interface offers exactly two of", () => {
    expect(optionsIn("legend")).toEqual(["top", "bottom"]);
    expect(propsSource).toContain('"top" | "bottom"');
  });

  it("entrances, two of which a corridor reads by name", () => {
    expect(optionsIn("animType")).toEqual(["grow", "fade", "sweep", "radial"]);
    for (const value of optionsIn("animType")) expect(typesSource).toContain(`"${value}"`);
    expect(seriesSource).toContain('"fade"');
    expect(seriesSource).toContain('"sweep"');
    // `radial` is in the union but read by no series of this kind: the stage says so.
    expect(seriesSource).not.toContain('"radial"');
  });

  it("easings, in the order the registry lists them", () => {
    expect(optionsIn("easing")).toEqual([
      "easeOutQuart",
      "easeOutCubic",
      "easeInOutCubic",
      "easeInQuart",
      "easeOutBounce",
      "easeOutElastic",
      "linear",
    ]);
    // `EasingName` is only an alias for `string`: the registry is the list.
    expect(animationSource).toContain("export const EASING_PRESETS = [");
    for (const value of optionsIn("easing")) {
      expect(animationSource).toContain(`"${value}"`);
    }
    expect(typesSource).toContain("export type EasingName = string;");
  });

  it("keeps the numbers numbers and the one empty choice honest", () => {
    for (const id of ["fillOpacity", "edgeStrokeWidth", "maxDataPoints", "gridFade", "ticks", "hoverDim"]) {
      expect(choiceField(id).valueType).toBe("number");
      for (const option of choiceField(id).options ?? []) {
        if (option.value === "") continue;
        expect(Number.isFinite(Number(option.value))).toBe(true);
      }
    }
    // Every row is drawn at the empty answer; two of the three names are gaps.
    expect(optionsIn("maxDataPoints")[0]).toBe("");
    expect(optionsIn("connectNulls").slice(1)).toEqual(["connect", "zero"]);
  });

  it("keeps the colours to names the theme resolves, and one it does not", () => {
    expect(optionsIn("color")).toEqual(["", SKY, AMBER, UNKNOWN_TONE]);
    // The tones are keys of a table, not quoted strings.
    expect(themeSource).toMatch(new RegExp(`\\b${SKY}:`));
    expect(themeSource).toMatch(new RegExp(`\\b${AMBER}:`));
    expect(themeSource).not.toMatch(new RegExp(`\\b${UNKNOWN_TONE}:`));
    // The empty answer is no answer: the palette's first is what paints instead.
    expect(printed()).not.toContain("color=");
    expect(printed({ color: SKY })).toContain(`color="${SKY}"`);
    expect(printed({ color: UNKNOWN_TONE })).toContain(`color="${UNKNOWN_TONE}"`);
  });

  it("keeps the levers that stand for several props off the attribute list", () => {
    for (const id of ["fill", "measure", "axes", "grid", "values", "renderer"]) {
      expect(RANGE_AREA_LEVER_IDS).toContain(id);
      expect(RANGE_AREA_FIELDS.find((field) => field.id === id)?.prop).toBeNull();
    }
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
      // A local `const dir` naming a fill direction is not right-to-left handling;
      // a `dir` attribute, a `"rtl"` string or a logical property would be, and none
      // of those exist in this tree.
      expect(text).not.toMatch(/(^|[^A-Za-z])dir\s*=\s*["']/);
      expect(text).not.toContain('"rtl"');
      expect(text).not.toContain("insetInline");
      expect(text).not.toContain("writingMode");
    }
  });

  it("owns the English it writes itself", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
    for (const line of RANGE_ENGLISH_ONLY) expect(line.length).toBeGreaterThan(10);
    // The badge is a number, and the loader has no words at all.
    expect(seriesSource).not.toMatch(/textContent|innerText/);
  });

  it("names the one translated word the chart can be made to speak", () => {
    // The page says the spinner's ring carries the kit's own key, and that the German
    // build reads "Wird geladen": both are catalog facts, so both are checked against
    // the catalog rather than against memory.
    expect(JSON.stringify(EN_KIT_CATALOG)).toContain(
      '"spinner":{"loading":"Loading"}',
    );
    expect(JSON.stringify(DE_KIT_CATALOG)).toContain(
      '"spinner":{"loading":"Wird geladen"}',
    );
    expect(spinnerSource).toContain(`"${SPINNER_LOADING_KEY}"`);
    expect(pageSource).toContain("SPINNER_LOADING_KEY");
    expect(pageSource).toContain("Wird geladen");
    // The progress kind is the silent one: its text arrives only from the caller.
    expect(loaderSource).toContain("{title && (");
    expect(loaderSource).toContain("{label && (");
    expect(chartRoot).toContain("title={loaderTitle}");
    expect(chartRoot).toContain("label={loaderMessage}");
  });

  it("has no range-area words in the catalog to point at", () => {
    const flat = JSON.stringify(EN_KIT_CATALOG).toLowerCase();
    expect(flat).not.toMatch(/\brange area\b/);
    expect(flat).not.toMatch(/\bcold snap\b/);
    expect(flat).not.toMatch(/\bcelsius\b/);
    expect(RANGE_NEVER_IN_CATALOG).toContain("catalog");
    expect(hasCitation(RANGE_NEVER_IN_CATALOG)).toBe(false);
  });

  it("says which strings belong to the caller, and cites none of them", () => {
    for (const item of RANGE_TRANSLATED_BY_CALLER) {
      expect(item.length).toBeGreaterThan(10);
      expect(hasCitation(item)).toBe(false);
    }
    for (const item of RANGE_ENGLISH_ONLY) expect(hasCitation(item)).toBe(false);
    expect(pageSource).toContain("RANGE_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("RANGE_ENGLISH_ONLY");
    expect(pageSource).toContain("RANGE_NEVER_IN_CATALOG");
  });

  it("keeps the unit in the caller's hands, where the kit left it", () => {
    expect(printed()).toContain(`label="${AXIS_LABEL}"`);
    expect(printed({ axisLabel: false })).not.toContain(AXIS_LABEL);
    expect(yAxisSource).toContain("label");
    // The page never types the unit either: the stage and the snippet take it from
    // the same constant, so there is one sentence that can drift.
    expect(stageSource).toContain("AXIS_LABEL");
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
    ["root", RANGE_ROOT_TABLE],
    ["series", RANGE_SERIES_TABLE],
    ["axes", RANGE_AXIS_TABLE],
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
      [...RANGE_ROOT_TABLE, ...RANGE_SERIES_TABLE, ...RANGE_AXIS_TABLE].flatMap(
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
      "categoryXField",
      "minYField",
      "maxYField",
      "curve",
      "showEdges",
      "edgeStrokeWidth",
      "connectNulls",
      "yFieldAxis",
      "maxDataPoints",
      "fillStyle",
      "fillColor",
      "fillOpacity",
      "fillDirection",
      "color",
      "grid",
      "gridDash",
      "gridOpacity",
      "axisLine",
      "tickCount",
      "label",
      "axis",
      "format",
      "position",
      "mode",
      "itemFormat",
      "title",
      "subtitle",
    ]) {
      expect(documented.has(prop)).toBe(true);
    }
  });

  it("keeps the three tables the page shows apart", () => {
    const root = new Set(RANGE_ROOT_TABLE.flatMap((row) => namesOf(row.name)));
    const series = new Set(RANGE_SERIES_TABLE.flatMap((row) => namesOf(row.name)));
    const axes = new Set(RANGE_AXIS_TABLE.flatMap((row) => namesOf(row.name)));
    expect(root.has("loading")).toBe(true);
    expect(root.has("hoverDim")).toBe(true);
    expect(series.has("edgeStrokeWidth")).toBe(true);
    expect(series.has("minYField")).toBe(true);
    expect(series.has("fillOpacity")).toBe(true);
    expect(axes.has("tickCount")).toBe(true);
    expect(axes.has("label")).toBe(true);
    expect(series.has("loading")).toBe(false);
    expect(root.has("edgeStrokeWidth")).toBe(false);
    expect(series.has("tickCount")).toBe(false);
  });
});
