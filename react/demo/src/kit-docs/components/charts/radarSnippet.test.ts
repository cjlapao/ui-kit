/**
 * The Radar page's snippet tests. These read the kit's own source from disk and the
 * playground's printer, and hold the page to both: every attribute the Code view prints is
 * one the kit declares and does not already have by default; every row of the three prop
 * tables is a member of the interface it claims, with the default the kit really applies;
 * every quoted line is byte-identical to the file it says it came from; the three keys in
 * the keyboard table are the only three the chart can answer, because the chart tree has no
 * key handling at all; and the strings the kit writes itself are English with no dictionary
 * behind them, except the spinner's, which belongs to a component three levels up.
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
  RADAR_CONFIG,
  RADAR_FIELD_IDS,
  RADAR_FIELDS,
  RADAR_FILENAME,
  RADAR_GROUPS,
  RADAR_LEVER_IDS,
  RADAR_SERIES_SCENARIO,
  animationOf,
  dashedOf,
  dataIdOf,
  goalValueOf,
  radarCode,
  replayKeyOf,
  rowsOf,
  washOpacityOf,
} from "./radarPlayground";
import {
  AMBER_HEX,
  AXIS_NAMES,
  BENCHMARK_NAME,
  CHART_TITLE,
  EXTRA_AXIS_ROW,
  EXTRA_READINESS,
  GOAL,
  GOAL_LABEL,
  HINT_ACCESSORS,
  HINT_AXES,
  HINT_CANVAS,
  HINT_EXTRA,
  HINT_GAP,
  HINT_GOAL,
  HINT_GRADIENT,
  HINT_GRID,
  HINT_LEAD,
  HINT_LOADING,
  HINT_LONE,
  HINT_MARKERS,
  HINT_NOFILL,
  HINT_OVER,
  HINT_POLY,
  HINT_TWO,
  HOLED_READINESS,
  HOLE_AXIS,
  LONE_AXIS,
  LONE_READINESS,
  OVER_AXIS,
  OVER_READINESS,
  OVER_VALUE,
  OVER_VALUE as OVER_ANSWER,
  READINESS,
  RADAR_AXIS_TABLE,
  RADAR_ENGLISH_ONLY,
  RADAR_ENGINE_EXCERPTS,
  RADAR_NEVER_IN_CATALOG,
  RADAR_ROOT_EXCERPTS,
  RADAR_ROOT_TABLE,
  RADAR_SERIES_EXCERPTS,
  RADAR_SERIES_TABLE,
  RADAR_TRANSLATED_BY_CALLER,
  SHORT_EXTRA_READINESS,
  SHORT_READINESS,
  SPINNER_LOADING_KEY,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  TARGET_NAME,
  TEAL,
  TEAL_HEX,
  TWO_AXIS_READINESS,
  UNKNOWN_TONE,
  VIOLET,
  VIOLET_HEX,
  axisOf,
  answersOf,
  axesReportLine,
  benchmarkOf,
  dayNamed,
  highestAnswer,
  launchOf,
  niceRadarMaxOf,
  ringTicksOf,
  targetOf,
  weakestLaunchAxis,
  widestGapAxis,
  widestGapValue,
} from "./radarFixture";

// ── Reading the kit ─────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

/**
 * `new URL("../../…", import.meta.url)` written inline is rewritten by Vite in a test, so
 * the directory is asked for through a function whose argument the bundler cannot fold
 * into a literal.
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
const utilsSource = chartFile("react/series-utils.ts");
const legendSource = chartFile("react/features/Legend.tsx");
const tooltipSource = chartFile("react/features/Tooltip.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const radarAxisSource = chartFile("react/features/RadarAxis.tsx");
const seriesSource = chartFile("react/series/RadarSeries.tsx");
const skeletonSource = chartFile("react/series/ChartSkeleton.tsx");
const loaderSource = chartFile("../Loader.tsx");
const spinnerSource = chartFile("../Spinner.tsx");
const seriesCommonSource = chartFile("react/series-common.ts");
const engineSource = chartFile("engine/series/radar.ts");
const gridSource = chartFile("engine/grid.ts");
const themeSource = chartFile("engine/theme.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./RadarChartPage.tsx");
const stageSource = read("./RadarChartPlayground.tsx");
const exampleSource = read("./examples/Radar.tsx");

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
  for (const field of RADAR_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return radarCode({
    state,
    data: {},
    h: createEmitter(RADAR_CONFIG, state),
  });
};

const countOf = (text: string, needle: string): number =>
  text.split(needle).length - 1;

/** JSX wraps its prose, so sentences are matched with the whitespace flattened out. */
const flat = (text: string): string => text.replace(/\s+/g, " ");

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

const commentLines = (source: string): string[] =>
  source
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//") || line.startsWith("*"))
    .map((line) => line.replace(/^\/\//, "").replace(/^\*/, "").trim());

const choiceField = (id: string) => {
  const found = RADAR_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

const optionsIn = (id: string): string[] =>
  choiceField(id).options.map((option) => option.value);

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("hoists the audit the three polygons are drawn from", () => {
    const code = printed();
    expect(code).toContain("const readiness = [");
    for (const row of READINESS) {
      expect(code).toContain(
        `{ axis: "${row.axis}", launch: ${row.launch}, target: ${row.target}, benchmark: ${row.benchmark} },`,
      );
    }
    expect(countOf(code, "data={readiness}")).toBe(3);
    expect(countOf(code, "const readiness")).toBe(1);
  });

  it("prints the rows as an array, never as an attribute", () => {
    const code = printed();
    expect(code).not.toContain("data={[");
    expect(code).not.toContain("readiness:");
    expect(countOf(code, "benchmark:")).toBe(READINESS.length);
  });

  it("names the three polygons the scenario ships", () => {
    const code = printed();
    for (const series of RADAR_SERIES_SCENARIO) {
      expect(code).toContain(`name="${series.name}"`);
      expect(code).toContain(`valueYField="${series.field}"`);
      expect(code).toContain(`color="${series.color}"`);
      expect(code).toContain(`fillOpacity={${series.fillOpacity}}`);
    }
    expect(code).not.toContain(VIOLET_HEX);
    expect(countOf(code, "axisField=")).toBe(0);
  });

  it("keeps the reader's copy identical to the stage's numbers", () => {
    const code = printed();
    for (const series of RADAR_SERIES_SCENARIO) {
      expect(code).toContain(
        `fillOpacity={${washOpacityOf(defaultState(), series.fillOpacity)}}`,
      );
    }
    expect(printed({ fillOpacity: "0.5" })).toContain("fillOpacity={0.5}");
    expect(countOf(printed({ fillOpacity: "0.5" }), "fillOpacity={0.5}")).toBe(3);
  });

  it("switches the wash off rather than thinning it", () => {
    const code = printed({ fill: "off" });
    expect(countOf(code, "fillOpacity={0}")).toBe(3);
    expect(code).not.toContain('fillStyle="flat"');
    expect(code).not.toContain("0.22");
  });

  it("names the wash when it is not the flat one", () => {
    expect(printed({ fill: "gradient" })).toContain('fillStyle="gradient"');
    expect(printed()).toContain('fillStyle="flat"');
  });

  it("prints the dash on the polygon the scenario dashes", () => {
    expect(countOf(printed(), "lineDash={[6, 4]}")).toBe(1);
    expect(printed().indexOf("lineDash")).toBeGreaterThan(
      printed().indexOf(`name="${TARGET_NAME}"`),
    );
    expect(printed().indexOf("lineDash")).toBeLessThan(
      printed().indexOf(`name="${BENCHMARK_NAME}"`),
    );
    expect(countOf(printed({ dashMode: "all" }), "lineDash={[6, 4]}")).toBe(3);
    expect(printed({ dashMode: "none" })).not.toContain("lineDash");
    for (const series of RADAR_SERIES_SCENARIO) {
      expect(dashedOf(defaultState(), series.name)).toBe(series.name === TARGET_NAME);
    }
  });

  it("prints the goal on the target bar alone, with its word", () => {
    const code = printed();
    expect(countOf(code, `goal={${GOAL}}`)).toBe(1);
    expect(countOf(code, `goalLabel="${GOAL_LABEL}"`)).toBe(1);
    expect(printed({ goalLabelShown: false })).toContain(`goal={${GOAL}}`);
    expect(printed({ goalLabelShown: false })).not.toContain("goalLabel");
    expect(printed({ goalMode: "off" })).not.toContain("goal");
    expect(printed({ goalMode: "over" })).toContain(`goal={${OVER_VALUE}}`);
    expect(goalValueOf(defaultState())).toBe(GOAL);
  });

  it("paints every polygon the same colour only when asked to", () => {
    expect(printed({ colorMode: TEAL })).toContain(`color="${TEAL}"`);
    expect(countOf(printed({ colorMode: TEAL }), "color=")).toBe(3);
    expect(printed({ colorMode: TEAL })).not.toContain(`color="${VIOLET}"`);
    expect(printed()).not.toContain(TEAL_HEX);
    expect(printed({ colorMode: UNKNOWN_TONE })).toContain(`color="${UNKNOWN_TONE}"`);
  });

  it("leaves out what the kit already does, and moves what it does not", () => {
    const plain = printed();
    for (const attribute of [
      "rings",
      "domainMax",
      "showAxisLabels",
      "gridStyle",
      "gridWidth",
      "gridOpacity",
      "gridColor",
      "lineStrokeWidth",
      "markerSize",
    ]) {
      expect(plain).not.toContain(`${attribute}=`);
    }
    expect(printed({ rings: "3" })).toContain("rings={3}");
    expect(printed({ gridStyle: "dotted" })).toContain('gridStyle="dotted"');
    expect(printed({ gridColor: AMBER_HEX })).toContain(`gridColor="${AMBER_HEX}"`);
    expect(printed({ lineStrokeWidth: "4" })).toContain("lineStrokeWidth={4}");
    expect(printed({ markerSize: "1.5" })).toContain("markerSize={1.5}");
    expect(printed({ showMarkers: false })).toContain("showMarkers={false}");
  });

  it("prints the axis names only when somebody asks for a unit", () => {
    expect(printed()).not.toContain("tickFormat");
    const pts = printed({ tickFormat: "pts" });
    expect(pts).toContain("tickFormat={(tick) => `${tick} pts`}");
    expect(pts).toContain(`${GOAL} pts`);
    const thousands = printed({ tickFormat: "thousands" });
    expect(thousands).toContain("(tick / 1000).toFixed(1)");
    expect(thousands).not.toContain("${tick} pts");
  });

  it("prints the two accessors only under the caller's own field names", () => {
    const code = printed({ accessors: true });
    expect(countOf(code, 'axisField="a"')).toBe(3);
    expect(countOf(code, 'valueYField="l"')).toBe(1);
    expect(countOf(code, 'valueYField="t"')).toBe(1);
    expect(countOf(code, 'valueYField="b"')).toBe(1);
    expect(code).toContain("const shortReadiness = [");
    for (const row of SHORT_READINESS) {
      expect(code).toContain(`{ a: "${row.a}", l: ${row.l}, t: ${row.t}, b: ${row.b} },`);
    }
    expect(dataIdOf({ ...defaultState(), accessors: true })).toBe("rowsShort");
  });

  it("swaps the rows for the set each lever asks for", () => {
    const hole = printed({ rows: "hole" });
    expect(hole).toContain("const readinessWithHole = [");
    expect(hole).toContain("launch: null");
    expect(hole).toContain(`"${HOLE_AXIS}"`);
    const lone = printed({ rows: "lone" });
    expect(lone).toContain("const readinessOneAnswer = [");
    expect(lone).toContain(`"${LONE_AXIS}"`);
    expect(printed({ rows: "two" })).toContain("const twoAxesOnly = [");
    expect(printed({ rows: "over" })).toContain("const readinessPastTheRing = [");
    expect(printed({ rows: "over" })).toContain(`benchmark: ${OVER_ANSWER}`);
    const extra = printed({ rows: "extra" });
    expect(extra).toContain("const readinessWithExtraAxis = [");
    expect(extra).toContain(`"${EXTRA_AXIS_ROW.axis}"`);
    expect(countOf(extra, "axis:")).toBe(EXTRA_READINESS.length);
  });

  it("prints one comment per set of rows, and never two", () => {
    const code = printed({ rows: "extra", accessors: true });
    const comments = printedComments(code);
    expect(comments.length).toBeGreaterThan(0);
    expect(countOf(code, "const ")).toBe(1);
    for (const comment of comments) expect(hasCitation(comment)).toBe(false);
  });

  it("prints the title the stage shows, in both renderers", () => {
    const code = printed();
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(code).toContain(`subtitle="${SUBTITLE_SVG}"`);
    expect(code).toContain('<Chart.Title');
    expect(printed({ renderer: "canvas" })).toContain(`subtitle="${SUBTITLE_CANVAS}"`);
  });

  it("switches the painter by changing the tag, not by adding a prop", () => {
    expect(printed()).toContain("<Chart.Svg");
    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).not.toContain("<Chart.Svg");
    expect(countOf(canvas, "renderer=")).toBe(0);
  });

  it("keeps the chrome it was asked for and drops the card it was not", () => {
    const code = printed();
    expect(countOf(code, "<Chart.Legend")).toBe(1);
    expect(countOf(code, "<Chart.Tooltip")).toBe(1);
    expect(countOf(code, "<Chart.Hover")).toBe(1);
    expect(printed({ popup: false })).not.toContain("Chart.Tooltip");
    expect(printed({ legend: "bottom" })).toContain('<Chart.Legend position="bottom"');
    expect(printed({ legend: "top" })).not.toContain("position=");
  });

  it("reclaims the axes a radar never had, and says so", () => {
    expect(printed()).not.toContain("axes=");
    expect(printed({ tileMode: "none" })).toContain("axes={false}");
  });

  it("moves only the entrance keys that left the kit's defaults", () => {
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ animType: "fade" })).toContain('animation={{ type: "fade" }}');
    const all = printed({ animType: "sweep", easing: "easeInQuart", duration: 400 });
    expect(all).toContain(
      'animation={{ type: "sweep", easing: "easeInQuart", duration: 400 }}',
    );
    expect(printed({ animate: false, animType: "fade", duration: 400 })).toBe(
      printed({ animate: false }),
    );
    expect(animationOf(defaultState())).toBeUndefined();
  });

  it("prints a height that is not the kit's own", () => {
    expect(printed()).toContain("height={480}");
    expect(printed({ height: 400 })).not.toContain("height=");
    expect(printed({ height: 640 })).toContain("height={640}");
  });

  it("wraps the chart the way a page would", () => {
    const code = printed();
    expect(code).toContain('<div className="w-full max-w-4xl">');
    expect(code).toContain("export default function Demo()");
  });

  it("names the file the Code view is offering", () => {
    expect(RADAR_FILENAME).toBe("RadarChart.tsx");
  });
});

// ── The controls themselves ─────────────────────────────────────────────────

describe("the controls", () => {
  it("puts every field in a group that exists", () => {
    const groups = RADAR_GROUPS.map((group) => group.id);
    for (const field of RADAR_FIELDS) {
      expect(groups).toContain(field.group);
    }
    expect(new Set(groups).size).toBe(groups.length);
    expect(RADAR_FIELDS.length).toBe(RADAR_FIELD_IDS.length);
    expect(new Set(RADAR_FIELD_IDS).size).toBe(RADAR_FIELD_IDS.length);
  });

  it("says nothing about source lines where a reader is choosing", () => {
    const said: string[] = [];
    for (const group of RADAR_GROUPS) said.push(group.title);
    for (const field of RADAR_FIELDS) {
      said.push(field.label);
      if (field.kind === "text" && field.placeholder) said.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options) said.push(option.label);
      }
    }
    for (const source of RADAR_CONFIG.data ?? []) {
      said.push(source.label);
      if (source.note) said.push(source.note);
    }
    for (const line of [
      HINT_LEAD,
      HINT_GRID,
      HINT_AXES,
      HINT_POLY,
      HINT_NOFILL,
      HINT_GRADIENT,
      HINT_MARKERS,
      HINT_GOAL,
      HINT_GAP,
      HINT_LONE,
      HINT_TWO,
      HINT_OVER,
      HINT_EXTRA,
      HINT_ACCESSORS,
      HINT_LOADING,
      HINT_CANVAS,
    ]) {
      said.push(line);
    }
    for (const table of [RADAR_ROOT_TABLE, RADAR_SERIES_TABLE, RADAR_AXIS_TABLE]) {
      for (const row of table) {
        if (typeof row.description === "string") said.push(row.description);
      }
    }
    for (const line of [
      ...RADAR_TRANSLATED_BY_CALLER,
      ...RADAR_ENGLISH_ONLY,
      RADAR_NEVER_IN_CATALOG,
    ]) {
      said.push(line);
    }
    for (const line of commentLines(exampleSource)) said.push(line);
    for (const line of said) {
      expect(hasCitation(line)).toBe(false);
    }
    expect(said.length).toBeGreaterThan(60);
  });

  it("keeps source line numbers out of the code the reader copies", () => {
    for (const line of printedComments(printed({ rows: "over", accessors: true }))) {
      expect(hasCitation(line)).toBe(false);
    }
    for (const line of commentLines(exampleSource)) expect(hasCitation(line)).toBe(false);
  });

  it("gives every choice control a set of answers that differs", () => {
    for (const field of RADAR_FIELDS) {
      if (field.kind !== "choice") continue;
      const values = field.options.map((option) => option.value);
      expect(values.length).toBeGreaterThan(1);
      expect(new Set(values).size).toBe(values.length);
      for (const option of field.options) {
        expect(option.label.length).toBeGreaterThan(1);
        expect(typeof option.value).toBe("string");
      }
    }
    expect(optionsIn("rows")).toEqual(["rows", "hole", "lone", "two", "over", "extra"]);
    expect(optionsIn("renderer")).toEqual(["svg", "canvas"]);
    expect(optionsIn("animType")).toHaveLength(4);
  });

  it("makes every lever move the printed code", () => {
    const plain = printed();
    const moved: Changes = {
      renderer: "canvas",
      popup: false,
      tickFormat: "pts",
      fill: "gradient",
      fillOpacity: "0.5",
      dashMode: "all",
      colorMode: TEAL,
      goalMode: "over",
      goalLabelShown: false,
      rows: "hole",
      accessors: true,
      tileMode: "none",
      legend: "bottom",
      animate: false,
      animType: "sweep",
      easing: "easeInQuad",
      duration: 250,
    };
    expect([...RADAR_LEVER_IDS].sort()).toEqual(Object.keys(moved).sort());
    for (const id of RADAR_LEVER_IDS) {
      const changes: Changes = { [id]: moved[id] };
      expect(printed(changes)).not.toBe(plain);
    }
  });

  it("keys the stage on what changes the drawing", () => {
    const plain = replayKeyOf(defaultState());
    const movedKeys: Changes = {
      renderer: "canvas",
      rows: "hole",
      accessors: true,
      fill: "gradient",
      fillOpacity: "0.5",
      dashMode: "all",
      colorMode: TEAL,
      goalMode: "over",
      goalLabelShown: false,
      tileMode: "none",
      animate: false,
      animType: "sweep",
      easing: "easeInQuad",
      duration: 250,
      height: 560,
    };
    for (const id of Object.keys(movedKeys)) {
      expect(replayKeyOf({ ...defaultState(), [id]: movedKeys[id] })).not.toBe(plain);
    }
  });

  it("falls back to the kit's own answers when a control holds nonsense", () => {
    expect(printed({ rings: "9" })).toContain("rings={9}");
    expect(printed({ rows: "nonsense" })).toContain("const readiness = [");
    expect(printed({ fill: "shaded" })).toContain('fillStyle="flat"');
    expect(printed({ goalMode: "nonsense" })).toContain(`goal={${GOAL}}`);
    expect(printed({ loading: true, loaderType: "progress" })).toContain(
      'loaderType="progress"',
    );
  });

  it("prints the loading props only while somebody is loading", () => {
    expect(printed()).not.toContain("loading");
    expect(printed({ loading: true })).toContain("loading");
    expect(printed({ loading: true, loaderType: "spinner" })).toContain(
      'loaderType="spinner"',
    );
    expect(printed({ loading: true, hoverDim: "0.25" })).toContain("hoverDim={0.25}");
  });
});

// ── The prop tables against the declarations ────────────────────────────────

const tableNames = (rows: { name: string }[]): string[] =>
  rows.flatMap((row) => row.name.split(" · ")).flatMap((part) => part.split(" / "));

describe("the prop tables", () => {
  it("documents every member RadarSeriesProps declares, and no other", () => {
    const declared = membersOf("RadarSeriesProps");
    const printedNames = tableNames(RADAR_SERIES_TABLE);
    for (const name of printedNames) expect(declared.has(name)).toBe(true);
    for (const name of declared) expect(printedNames).toContain(name);
    expect(printedNames.length).toBe(declared.size);
  });

  it("documents every member RadarAxisProps declares, and no other", () => {
    const declared = membersOf("RadarAxisProps");
    const printedNames = tableNames(RADAR_AXIS_TABLE);
    for (const name of printedNames) expect(declared.has(name)).toBe(true);
    for (const name of declared) expect(printedNames).toContain(name);
    expect(printedNames.length).toBe(declared.size);
  });

  it("names the root props the playground really reaches for", () => {
    const names = tableNames(RADAR_ROOT_TABLE);
    for (const name of [
      "height",
      "loading",
      "loaderType",
      "hoverDim",
      "ariaLabel",
      "axes",
      "animation",
      "Chart.Svg",
      "Chart.Canvas",
    ]) {
      expect(names).toContain(name);
    }
    for (const row of RADAR_ROOT_TABLE) expect(row.type.length).toBeGreaterThan(0);
  });

  it("states the default the kit applies, not the one a docstring remembers", () => {
    expect(seriesSource).toContain("fillOpacity = d.fillOpacity ?? 0.18;");
    expect(seriesSource).toContain("fillStyle = d.fillStyle ?? \"flat\";");
    expect(seriesSource).toContain("lineWidth = d.lineStrokeWidth ?? 2;");
    expect(seriesSource).toContain("markerSize = d.markerSize ?? 3;");
    expect(utilsSource).toContain("radarShowMarkers: rp.showMarkers ?? true,");
    expect(gridSource).toContain("width: opts.gridWidth ?? 1,");
    expect(gridSource).toContain("opacity: opts.gridOpacity ?? 1,");
    expect(chartRoot).toContain("rings = cfg?.rings ?? 4");
    const defaults = new Map(
      [...RADAR_SERIES_TABLE, ...RADAR_AXIS_TABLE].map((row) => [row.name, row.default]),
    );
    expect(defaults.get("fillOpacity")).toBe("0.18");
    expect(defaults.get("fillStyle")).toBe('"flat"');
    expect(defaults.get("lineStrokeWidth")).toBe("2");
    expect(defaults.get("markerSize")).toBe("3");
    expect(defaults.get("showMarkers")).toBe("true");
    expect(defaults.get("rings")).toBe("4");
    expect(defaults.get("gridWidth")).toBe("1");
    expect(defaults.get("gridOpacity")).toBe("1");
    expect(defaults.get("gridStyle")).toBe('"solid"');
    expect(defaults.get("showAxisLabels")).toBe("true");
  });

  it("says what the docs declare when the code does something else", () => {
    // props.ts calls valueYField required; the registry reads a column called value.
    expect(interfaceBlock("RadarSeriesProps")).toMatch(/valueYField\??/);
    expect(propsSource).toMatch(
      /Value field for this series\. Required\.[\s\S]{0,12}valueYField\??:/,
    );
    expect(utilsSource).toContain('const valueField = rp.valueYField ?? "value";');
    expect(utilsSource).toContain('const axisField = rp.axisField ?? "axis";');
    expect(seriesSource).toContain('if (final === null) return null;');
    // And the page says so too, in its own words.
    expect(flat(pageSource)).toContain("calls <C>valueYField</C> required");
    expect(flat(pageSource)).toContain("a column called");
  });

  it("quotes the element that paints nothing at all", () => {
    expect(radarAxisSource).toContain("export function RadarAxis(");
    expect(radarAxisSource).toContain("return null;");
    expect(flat(pageSource)).toContain("renders nothing");
    expect(barrelSource).toContain("Radar: RadarSeries,");
    expect(barrelSource).toContain("RadarAxis,");
    expect(barrelSource).toContain("RadarSeriesProps,");
  });
});

// ── The quoted lines, checked against the files they claim ──────────────────

describe("the excerpts", () => {
  const all = [
    ...RADAR_SERIES_EXCERPTS,
    ...RADAR_ENGINE_EXCERPTS,
    ...RADAR_ROOT_EXCERPTS,
  ];

  it("quotes real lines out of real files", () => {
    expect(all.length).toBeGreaterThanOrEqual(15);
    for (const excerpt of all) {
      const tail = excerpt.filename.split("chart/").pop();
      if (!tail) throw new Error(`bad filename ${excerpt.filename}`);
      const source = chartFile(tail);
      expect(excerpt.from.length).toBeGreaterThan(12);
      expect(excerpt.code.length).toBeGreaterThan(4);
      for (const raw of excerpt.code.split("\n")) {
        const body = raw.replace(/^··\s*/, "").split("…")[0].trim();
        if (!body) continue;
        expect(
          source
            .split("\n")
            .some((line) => line.trim() === body),
        ).toBe(true);
      }
    }
  });

  it("is quoted on the page, with what it settles said above it", () => {
    expect(countOf(pageSource, "<A11yCode")).toBe(3);
    expect(countOf(pageSource, "{excerpt.from}")).toBe(3);
    expect(countOf(pageSource, "{excerpt.code}")).toBe(3);
    expect(flat(pageSource)).toContain("RADAR_SERIES_EXCERPTS.map");
    expect(flat(pageSource)).toContain("RADAR_ENGINE_EXCERPTS.map");
    expect(flat(pageSource)).toContain("RADAR_ROOT_EXCERPTS.map");
  });

  it("quotes the rule the kit enforces by saying nothing", () => {
    expect(chartRoot).toContain("if (axes.length < 3) return null;");
    expect(seriesSource).not.toMatch(/console\.(warn|error)/);
    expect(chartRoot).not.toMatch(/console\.(warn|error)/);
    expect(flat(pageSource)).toContain("two axes");
  });
});

// ── The keyboard table is the surface the chart has ─────────────────────────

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
    expect(legendSource).toContain("line-through");
  });
});

// ── What the page says the kit does, checked against the kit ────────────────

describe("the claims on the page", () => {
  it("names the accessible name the root actually computes", () => {
    expect(chartRoot).toContain('summary.title ?? ariaLabel ?? "Chart"');
    expect(flat(pageSource)).toContain("summary.title ?? ariaLabel ?? &quot;Chart&quot;");
    expect(stageSource).toContain("ariaLabel={STAGE_ARIA_LABEL}");
  });

  it("says the grid is decoration and the chip is the only control", () => {
    expect(chartRoot).toContain('<g data-chart-layer="radar-grid" pointerEvents="none">');
    expect(chartRoot).toContain("radarGrid.ringPaths.map(");
    expect(flat(pageSource)).toContain("pointer-events: none");
    expect(flat(pageSource)).toContain("<C>line-through</C>");
  });

  it("says a hidden polygon is still there and still sets the scale", () => {
    expect(seriesSource).toMatch(/hidden\s*\n\s*\?\s*0/);
    // The scan for the outer ring walks every registered polygon, not the visible ones.
    expect(chartRoot).toContain("for (const d of radarSeries) {");
    expect(chartRoot).toContain("radarVisible.length > 0 &&");
    expect(chartRoot).toMatch(/for \(const d of radarSeries\) \{[\s\S]{0,300}domainMax/);
    expect(flat(pageSource)).toContain("hidden ones included");
    expect(flat(pageSource)).toContain("stays where it was");
  });

  it("says the axis list is the first polygon's and nobody else's", () => {
    const block = chartRoot.slice(
      chartRoot.indexOf("const radarLayout = useMemo"),
      chartRoot.indexOf("const radarGrid = useMemo"),
    );
    expect(block).toContain("radarSeries[0]");
    expect(block).not.toContain("radarSeries[1]");
    expect(flat(pageSource)).toContain("by index");
  });

  it("says a lone answer is a dot and no path", () => {
    expect(engineSource).toContain("if (run.length >= 2) {");
    expect(engineSource).toContain("if (byAxis.size === axisCount) {");
    expect(engineSource).toContain("hasGaps: points.length !== n,");
    expect(seriesSource).toContain("g.fillPath");
    expect(seriesSource).toContain("d={g.linePath}");
    expect(flat(pageSource)).toContain("draws no path");
  });

  it("says the goal is clamped, on the spoke at twelve o'clock", () => {
    expect(seriesSource).toContain(
      "const r = Math.max(0, Math.min(1, goal / radar.domainMax)) * radar.R;",
    );
    expect(seriesSource).toContain("const a = radarAngle(0, axisCount);");
    expect(engineSource).toContain("return -Math.PI / 2 + (i * 2 * Math.PI) / n;");
    expect(flat(pageSource)).toContain("twelve o&apos;clock");
  });

  it("says the ring labels are the kit's own numbers until someone formats them", () => {
    expect(engineSource).toContain(
      "text: format ? format(v) : String(Math.round(v * 10) / 10),",
    );
    expect(engineSource).toContain("x: cx - 7,");
    expect(chartRoot).toContain('textAnchor="end"');
    expect(chartRoot).toContain("fontSize={10}");
    expect(chartRoot).toContain("fontSize={11}");
    expect(chartRoot).toContain("const lx = radarGrid.cx + (radarGrid.R + 14) * cos;");
    expect(chartRoot).toContain("opacity={0.55 * radarGridSpec.opacity}");
    expect(chartRoot).toContain("summary.radarAxis?.showAxisLabels !== false");
  });

  it("says the rings are polygons, drawn from the same dash table as the spokes", () => {
    expect(gridSource).toContain('if (style === "dashed") return "4 3";');
    expect(gridSource).toContain('if (style === "dotted") return "1 3";');
    const layer = chartRoot.slice(
      chartRoot.indexOf('data-chart-layer="radar-grid"'),
      chartRoot.indexOf('data-chart-layer="polar-grid"'),
    );
    expect(layer.match(/<path/g)?.length).toBe(1);
    expect(layer.match(/<line/g)?.length).toBe(1);
    expect(layer.match(/<circle/g) ?? []).toHaveLength(0);
    expect(layer.match(/gridDashArray\(/g)?.length).toBe(2);
  });

  it("says the pointer snaps to an axis and is refused outside the rim", () => {
    expect(chartRoot).toContain("if (Math.hypot(dx, dy) > R * 1.15) return null;");
    expect(chartRoot).toContain("radarVisible.length > 0 &&");
    expect(chartRoot).toContain("cartVisible.length === 0 &&");
    expect(flat(pageSource)).toContain("R * 1.15");
  });

  it("says hoverDim has nothing to dim on a radar, and shows why", () => {
    expect(seriesCommonSource).toContain("if (hover.items.some((i) => i.seriesId === seriesId)) return 1;");
    expect(seriesSource).toContain("seriesDimStyle(hover, seriesId, hoverDim)");
    expect(flat(pageSource)).toContain("every series present in the hover");
  });

  it("credits the child that arms the pointer, and says it never mounts", () => {
    expect(hoverSource).toContain("return null");
    expect(seriesSource).not.toMatch(/addEventListener|onPointerMove=/);
    expect(chartRoot).toContain('fill="transparent"');
    expect(flat(pageSource)).toContain("renders nothing and installs nothing");
  });

  it("says a tone the theme does not know becomes the palette entry for its place", () => {
    expect(themeSource).toContain("palette[index % palette.length]");
    expect(themeSource).toContain('#8b5cf6');
    expect(flat(pageSource)).toContain("palette entry");
    expect(printed({ colorMode: UNKNOWN_TONE })).toContain(`color="${UNKNOWN_TONE}"`);
  });

  it("says the entrance scales the vertices and fade is the exception", () => {
    expect(seriesSource).toContain('entrance && animType === "fade"');
    expect(seriesSource).toContain("entranceFrame(");
    expect(chartRoot).toContain("prefersReducedMotion()");
    expect(flat(pageSource)).toContain("scales every vertex");
  });

  it("says which word the kit can be made to speak, and where it comes from", () => {
    expect(spinnerSource).toContain(`"${SPINNER_LOADING_KEY}"`);
    expect(JSON.stringify(EN_KIT_CATALOG)).toContain('"spinner":{"loading":"Loading"}');
    expect(JSON.stringify(DE_KIT_CATALOG)).toContain('"spinner":{"loading":"Wird geladen"}');
    expect(loaderSource).not.toMatch(/>\s*Loading\s*</);
    expect(flat(pageSource)).toContain("Wird geladen");
    expect(skeletonSource).toContain('aria-hidden="true"');
    expect(skeletonSource).toContain('data-chart-loading="skeleton"');
    expect(chartRoot).toContain('loaderType === "skeleton"');
  });

  it("keeps the shipped example on the page, frame and all", () => {
    expect(flat(pageSource)).toContain('import Radar from "./examples/Radar";');
    expect(flat(pageSource)).toContain('import radarCode from "./examples/Radar.tsx?raw";');
    expect(flat(pageSource)).toContain("code={radarCode}");
    expect(flat(pageSource)).toContain("<Radar />");
    expect(flat(pageSource)).toContain("Enterprise readiness gaps");
    expect(exampleSource).toContain("Chart.Radar");
    expect(exampleSource).toContain("readinessData");
    expect(exampleSource).toContain("readinessGoal");
  });
});

// ── Internationalization, held to the source ────────────────────────────────

describe("the internationalization claims", () => {
  it("says the radar path reads no locale", () => {
    for (const text of [seriesSource, engineSource, gridSource, radarAxisSource]) {
      expect(text).not.toMatch(/Intl\.|toLocaleString|toLocaleDateString|useLocale/);
    }
    expect(chartRoot).not.toMatch(/Intl\.|toLocaleString/);
  });

  it("says the values in the card are compact and unlocalised", () => {
    expect(tooltipSource).toContain("formatSI(it.value)");
    expect(tooltipSource).toContain("props.itemFormat");
    expect(flat(pageSource)).toContain("formatSI");
    expect(flat(pageSource)).toContain("itemFormat");
  });

  it("says nothing in this tree is written for a right-to-left page", () => {
    for (const text of [seriesSource, engineSource, gridSource, chartRoot]) {
      expect(text).not.toMatch(/\bdir=/);
    }
    expect(legendSource).toContain("flex");
    expect(flat(pageSource)).toContain("dir=&quot;rtl&quot;");
    expect(flat(pageSource)).toContain("clockwise");
  });

  it("says which words are the caller's and which are the kit's", () => {
    expect(RADAR_TRANSLATED_BY_CALLER.length).toBeGreaterThan(3);
    expect(RADAR_ENGLISH_ONLY.length).toBeGreaterThan(3);
    for (const line of RADAR_ENGLISH_ONLY) expect(line.length).toBeGreaterThan(10);
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
    expect(legendSource).toContain("name: d.name ?? d.id,");
    expect(utilsSource).toContain('?? `series-${index}`');
    expect(flat(pageSource)).toContain("series-0");
    expect(RADAR_NEVER_IN_CATALOG).toContain("locale");
  });
});

// ── The stage's own arithmetic, checked against the fixture ─────────────────

describe("the fixture's numbers", () => {
  it("settles the outer ring the way the engine settles it", () => {
    expect(niceRadarMaxOf(highestAnswer(READINESS), 4)).toBe(100);
    expect(niceRadarMaxOf(highestAnswer(READINESS), 3)).toBe(150);
    expect(niceRadarMaxOf(highestAnswer(OVER_READINESS), 4)).toBe(200);
    expect(ringTicksOf(100, 4)).toEqual(["25", "50", "75", "100"]);
    expect(ringTicksOf(150, 3)).toEqual(["50", "100", "150"]);
    expect(highestAnswer(OVER_READINESS)).toBe(OVER_ANSWER);
    expect(OVER_ANSWER).toBeGreaterThan(100);
  });

  it("keeps the audit it tells the reader about", () => {
    expect(READINESS).toHaveLength(AXIS_NAMES.length);
    expect(READINESS.map((row) => row.axis)).toEqual(AXIS_NAMES);
    expect(SHORT_READINESS.map((row) => row.a)).toEqual(AXIS_NAMES);
    expect(TWO_AXIS_READINESS.map((row) => row.axis)).toEqual(AXIS_NAMES.slice(0, 2));
    expect(HOLED_READINESS.every((row) => answersOf(row).length === 3)).toBe(true);
    expect(launchOf(dayNamed(HOLED_READINESS, HOLE_AXIS))).toBeNull();
    expect(targetOf(dayNamed(HOLED_READINESS, HOLE_AXIS))).toBe(90);
    expect(benchmarkOf(dayNamed(READINESS, OVER_AXIS))).not.toBe(OVER_ANSWER);
    expect(benchmarkOf(dayNamed(OVER_READINESS, OVER_AXIS))).toBe(OVER_ANSWER);
    expect(LONE_READINESS.filter((row) => launchOf(row) !== null)).toHaveLength(1);
    expect(EXTRA_READINESS).toHaveLength(READINESS.length + 1);
    expect(launchOf(EXTRA_AXIS_ROW)).not.toBeNull();
  });

  it("names the axes the stage points at, from the rows themselves", () => {
    expect(weakestLaunchAxis(READINESS)).toBe(AXIS_NAMES[4]);
    expect(weakestLaunchAxis(READINESS)).toBe("RPO drills");
    expect(widestGapAxis(READINESS)).toBe("RPO drills");
    expect(widestGapValue(READINESS)).toBe(42);
    expect(widestGapAxis(READINESS)).toBe(AXIS_NAMES[4]);
    expect(axesReportLine(READINESS)).toBe(
      "8 axes from SSO round to Support SLA",
    );
    expect(axesReportLine(TWO_AXIS_READINESS)).toBe("2 axes from SSO round to Data residency");
    expect(axesReportLine(SHORT_EXTRA_READINESS)).toContain("Escrow");
  });

  it("prints the same rows the stage draws, whichever lever moved", () => {
    for (const rows of ["rows", "hole", "lone", "two", "over", "extra"] as const) {
      const drawn = rowsOf({ ...defaultState(), rows });
      const code = printed({ rows });
      for (const row of drawn) expect(code).toContain(`"${axisOf(row)}"`);
      expect(printed({ rows, accessors: true })).toContain("a:");
    }
  });
});
