/**
 * The Polar page's snippet tests. These read the kit's own source from disk and the
 * playground's printer, and hold the page to both: every attribute the Code view prints is
 * one the kit declares and does not already have by default; every row of the four prop
 * tables is a member of the interface it claims, with the default the kit really applies;
 * every quoted line is byte-identical to the file it says it came from; the two rows in the
 * keyboard table are the only two the chart can answer, because the chart tree has no key
 * handling at all; and the strings the kit writes itself are English with no dictionary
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
  POLAR_CONFIG,
  POLAR_FIELDS,
  POLAR_FIELD_IDS,
  POLAR_FILENAME,
  POLAR_GROUPS,
  POLAR_LEVER_IDS,
  POLAR_SERIES_SCENARIO,
  animationOf,
  centerOf,
  centerValueOf,
  colorModeOf,
  compactOf,
  dataIdOf,
  domainMaxOf,
  gridColorOf,
  gridShapeOf,
  holeOf,
  legendOf,
  loaderTypeOf,
  modeOf,
  othersDataIdOf,
  othersDifferOf,
  polarCode,
  replayKeyOf,
  rendererOf,
  ringsOf,
  rowLeverOf,
  rowsOf,
  sortOf,
  subtitleOf,
  tickFormatOf,
  voiceRingOf,
} from "./polarPlayground";
import {
  AMBER,
  AMBER_HEX,
  AUTONOMOUS_NAME,
  BAND_GAP,
  BELOW_ZERO_SECTOR,
  BELOW_ZERO_VALUE,
  BLANK_SECTOR,
  CENTER_RUNS_SUFFIX,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  CYAN,
  CYAN_HEX,
  EXTRA_OTHERS_SECTOR,
  EXTRA_SECTOR,
  HEAVIEST_SECTOR,
  HINT_BLANK,
  HINT_CANVAS,
  HINT_CENTER,
  HINT_CENTER_HOVER,
  HINT_EXTRA,
  HINT_GRID,
  HINT_GROUP,
  HINT_HOLE,
  HINT_LABELS,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_NEGATIVE,
  HINT_POINTER,
  HINT_SORT,
  HINT_STACK,
  HINT_TICKS,
  HINT_TWO,
  HINT_ZERO,
  LIGHTEST_SECTOR,
  PALETTE_FIRST,
  POLAR_AXIS_TABLE,
  POLAR_CENTER_TABLE,
  POLAR_ENGLISH_ONLY,
  POLAR_ENGINE_EXCERPTS,
  POLAR_NEVER_IN_CATALOG,
  POLAR_ROOT_EXCERPTS,
  POLAR_ROOT_TABLE,
  POLAR_SERIES_EXCERPTS,
  POLAR_SERIES_TABLE,
  POLAR_TRANSLATED_BY_CALLER,
  PURPLE,
  SHORT_AUTONOMOUS,
  SHORT_SECTOR,
  SIX_WORKFLOW,
  SPINNER_LOADING_KEY,
  SUBTITLE_GROUP,
  SUBTITLE_STACK,
  UNKNOWN_TONE,
  WORKFLOW,
  autonomousRuns,
  autonomousShare,
  gapAngleOf,
  heaviestSector,
  highestAnswer,
  highestTotal,
  lightestSector,
  NEGATIVE_WORKFLOW,
  niceMaxOf,
  pileScaleOf,
  ringTicksOf,
  sectorCount,
  sharedScaleOf,
  slotSpanOf,
  totalOf,
} from "./polarFixture";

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
const polarAxisSource = chartFile("react/features/PolarAxis.tsx");
const polarCenterSource = chartFile("react/features/PolarCenter.tsx");
const seriesSource = chartFile("react/series/PolarSeries.tsx");
const skeletonSource = chartFile("react/series/ChartSkeleton.tsx");
const spinnerSource = chartFile("../Spinner.tsx");
const seriesCommonSource = chartFile("react/series-common.ts");
const engineSource = chartFile("engine/series/polar.ts");
const radarEngineSource = chartFile("engine/series/radar.ts");
const gridSource = chartFile("engine/grid.ts");
const themeSource = chartFile("engine/theme.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./PolarChartPage.tsx");
const stageSource = read("./PolarChartPlayground.tsx");
const stackedSource = read("./examples/PolarStacked.tsx");
const groupedSource = read("./examples/PolarGrouped.tsx");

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
  for (const field of POLAR_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return polarCode({
    state,
    data: {},
    h: createEmitter(POLAR_CONFIG, state),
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
  const found = POLAR_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

const optionsIn = (id: string): string[] =>
  choiceField(id).options.map((option) => option.value);

/** The fixture's own restatement of the engine's rounding, as written in the file. */
const niceMaxOfSource = read("./polarFixture.ts");

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("hoists the twelve sectors the three rings are drawn from", () => {
    const code = printed();
    expect(code).toContain("const workflow = [");
    for (const row of WORKFLOW) {
      expect(code).toContain(
        `{ sector: "${row.sector}", autonomous: ${row.autonomous}, assisted: ${row.assisted}, manual: ${row.manual} },`,
      );
    }
    expect(countOf(code, "data={workflow}")).toBe(3);
    expect(countOf(code, "const workflow")).toBe(1);
  });

  it("prints the rows as an array, never as an attribute", () => {
    const code = printed();
    expect(code).not.toContain("data={[");
    expect(countOf(code, "sector:")).toBe(WORKFLOW.length);
    expect(countOf(code, "data={")).toBe(3);
  });

  it("names the three rings the scenario ships", () => {
    const code = printed();
    for (const series of POLAR_SERIES_SCENARIO) {
      expect(code).toContain(`name="${series.name}"`);
      expect(code).toContain(`valueYField="${series.field}"`);
      expect(code).toContain(`color="${series.color}"`);
    }
    expect(countOf(code, "categoryField=")).toBe(3);
    expect(code).not.toContain(CYAN_HEX);
  });

  it("always names the two accessors, because the rows carry neither default name", () => {
    const code = printed();
    expect(countOf(code, 'categoryField="sector"')).toBe(3);
    expect(code).not.toContain('categoryField="category"');
    expect(code).not.toContain('valueYField="value"');
    const compact = printed({ accessors: true });
    expect(countOf(compact, `categoryField="${SHORT_SECTOR}"`)).toBe(3);
    expect(compact).toContain(`valueYField="${SHORT_AUTONOMOUS}"`);
    expect(compact).not.toContain('categoryField="sector"');
    // The two-letter set is the same data under other names: three rings, same sectors.
    expect(countOf(compact, "data={shortWorkflow}")).toBe(3);
    expect(compact).toContain(`"${WORKFLOW[0].sector}"`);
  });

  it("keeps the pile and the hole on the ring that was asked for", () => {
    const code = printed();
    expect(countOf(code, 'mode="stack"')).toBe(1);
    expect(countOf(code, "innerRadius={0.45}")).toBe(1);
    const ring = code.slice(code.indexOf("<Chart.Polar") + "<Chart.Polar".length);
    const second = ring.slice(ring.indexOf("<Chart.Polar") + "<Chart.Polar".length);
    expect(second).not.toContain("mode=");
    expect(second).not.toContain("innerRadius=");
  });

  it("leaves out the mode the kit already defaults to", () => {
    const grouped = printed({ mode: "group" });
    expect(grouped).not.toContain("mode=");
    expect(grouped).toContain("innerRadius={0.45}");
    expect(modeOf(defaultState())).toBe("stack");
  });

  it("paints every ring the same colour only when somebody asks for one", () => {
    const code = printed();
    for (const series of POLAR_SERIES_SCENARIO) {
      expect(countOf(code, `color="${series.color}"`)).toBe(1);
    }
    const one = printed({ colorMode: AMBER });
    expect(countOf(one, `color="${AMBER}"`)).toBe(3);
    expect(one).not.toContain(`color="${CYAN}"`);
    expect(one).not.toContain(`color="${PURPLE}"`);
    expect(colorModeOf(defaultState())).toBe("");
  });

  it("prints the wedge spacing on the ring that was asked, the outline on all three", () => {
    const gap = printed({ segmentGap: 1, segmentRadius: 6 });
    expect(countOf(gap, "segmentGap={1}")).toBe(1);
    expect(countOf(gap, "segmentRadius={6}")).toBe(1);
    const border = printed({ borderWidth: 2 });
    expect(countOf(border, "borderWidth={2}")).toBe(3);
    expect(printed()).not.toContain("segmentGap");
    expect(printed()).not.toContain("borderWidth");
  });

  it("prints the asking on the last ring when the reader moves it there", () => {
    const last = printed({ lastAsk: true });
    const first = printed();
    expect(last).not.toBe(first);
    const voice = voiceRingOf({ ...defaultState(), lastAsk: true });
    expect(voice).toBe(2);
    expect(voiceRingOf(defaultState())).toBe(0);
  });

  it("prints the centre readout's three lines and the figure it counts", () => {
    const code = printed();
    expect(code).toContain(`title="${CENTER_TITLE}"`);
    expect(code).toContain(`subtitle="${CENTER_SUBTITLE}"`);
    expect(code).toContain("value={share}");
    expect(code).toContain(`const share = "${autonomousShare(WORKFLOW)}"`);
    const counted = printed({ centerValue: "count" });
    expect(counted).toContain("value={autonomousRuns}");
    expect(counted).toContain(`const autonomousRuns = ${autonomousRuns(WORKFLOW)}`);
    expect(counted).not.toContain("valueFormatter");
    const formatted = printed({ centerValue: "formatted" });
    expect(formatted).toContain('valueFormatter={(runs) => `${runs} runs`}');
    expect(formatted).toContain(CENTER_RUNS_SUFFIX.trim());
    const bare = printed({ centerSubtitle: false });
    expect(bare).not.toContain(`subtitle="${CENTER_SUBTITLE}"`);
    const off = printed({ center: false });
    expect(off).not.toContain("Chart.PolarCenter");
    expect(off).not.toContain("const share");
    expect(centerOf(defaultState())).toBe(true);
  });

  it("prints the axis element empty until somebody moves one of its knobs", () => {
    const code = printed();
    expect(code).toContain("<Chart.PolarAxis");
    expect(countOf(code, "<Chart.PolarAxis")).toBe(1);
    const moved = printed({
      gridStyle: "dashed",
      gridWidth: 2,
      gridOpacity: 0.5,
      gridColor: AMBER_HEX,
      domainMax: "200",
      sort: "desc",
      gridShape: "polygon",
      rings: "3",
    });
    expect(moved).toContain('gridStyle="dashed"');
    expect(moved).toContain("gridWidth={2}");
    expect(moved).toContain("gridOpacity={0.5}");
    expect(moved).toContain(`gridColor="${AMBER_HEX}"`);
    expect(moved).toContain("domainMax={200}");
    expect(moved).toContain('sort="desc"');
    expect(moved).toContain('gridShape="polygon"');
    expect(moved).toContain("gridLines={3}");
    expect(printed({ gridColor: UNKNOWN_TONE })).toContain(`gridColor="${UNKNOWN_TONE}"`);
  });

  it("prints a ring label formatter only when the reader picks one", () => {
    expect(printed()).not.toContain("tickFormat");
    expect(printed({ tickFormat: "runs" })).toContain(
      "tickFormat={(tick) => `${tick} runs`}",
    );
    expect(printed({ tickFormat: "thousands" })).toContain(
      "tickFormat={(tick) => `${(tick / 1000).toFixed(1)}k`}",
    );
    expect(tickFormatOf(defaultState())).toBe("");
  });

  it("swaps the rows for the set each lever asks for", () => {
    expect(printed({ rows: "six" })).toContain("const busyHalf = [");
    const blank = printed({ rows: "blank" });
    expect(blank).toContain("const workflowWithGap = [");
    expect(blank).toContain("assisted: null");
    expect(blank).toContain(`"${BLANK_SECTOR}"`);
    expect(printed({ rows: "two" })).toContain("const twoSectorsOnly = [");
    expect(printed({ rows: "lone" })).toContain("const oneSectorOnly = [");
    const negative = printed({ rows: "negative" });
    expect(negative).toContain("const workflowBelowZero = [");
    expect(negative).toContain(`manual: ${BELOW_ZERO_VALUE}`);
    expect(negative).toContain(`"${BELOW_ZERO_SECTOR}"`);
    expect(printed({ rows: "zero" })).toContain("const workflowAllZero = [");
    const extra = printed({ rows: "extra" });
    expect(extra).toContain("const workflowWithExtraSector = [");
    expect(extra).toContain(`"${EXTRA_SECTOR}"`);
    expect(extra).toContain("const workflowWithExtraSectorWithoutTheExtra = [");
    expect(extra).toContain(`"${EXTRA_OTHERS_SECTOR}"`);
    expect(countOf(extra, "data={workflowWithExtraSector}")).toBe(1);
    expect(countOf(extra, "data={workflowWithExtraSectorWithoutTheExtra}")).toBe(2);
  });

  it("prints one set of rows, and two only where the rings disagree", () => {
    expect(othersDifferOf(defaultState())).toBe(false);
    expect(countOf(printed(), "const ")).toBe(2);
    const extra = printed({ rows: "extra" });
    expect(othersDifferOf({ ...defaultState(), rows: "extra" })).toBe(true);
    expect(countOf(extra, "const ")).toBe(3);
    expect(othersDataIdOf({ ...defaultState(), rows: "extra" })).toBe("extraOthers");
    expect(othersDataIdOf(defaultState())).toBe(dataIdOf(defaultState()));
  });

  it("prints one comment per set of rows, and never two", () => {
    const comments = printedComments(printed({ rows: "extra" }));
    expect(comments.filter((line) => line.startsWith("const ")).length).toBe(0);
    expect(printedComments(printed()).length).toBeGreaterThanOrEqual(2);
    for (const line of printedComments(printed({ rows: "extra" }))) {
      expect(line.length).toBeGreaterThan(8);
    }
  });

  it("prints the title the stage shows, and a different subtitle per painter", () => {
    const code = printed();
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(code).toContain(`subtitle="${SUBTITLE_STACK}"`);
    expect(code).toContain("<Chart.Title");
    expect(printed({ mode: "group" })).toContain(`subtitle="${SUBTITLE_GROUP}"`);
    expect(printed({ renderer: "canvas" })).toContain("painted on a canvas");
    expect(subtitleOf(defaultState())).toBe(SUBTITLE_STACK);
  });

  it("switches the painter by changing the tag, not by adding a prop", () => {
    expect(printed()).toContain("<Chart.Svg");
    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).not.toContain("<Chart.Svg");
    expect(countOf(canvas, "renderer=")).toBe(0);
    expect(rendererOf(defaultState())).toBe("svg");
  });

  it("keeps the chrome it was asked for and drops the card it was not", () => {
    const code = printed();
    expect(countOf(code, "<Chart.Legend")).toBe(1);
    expect(countOf(code, "<Chart.Tooltip")).toBe(1);
    expect(countOf(code, "<Chart.Hover")).toBe(1);
    expect(printed({ popup: false })).not.toContain("Chart.Tooltip");
    expect(printed({ legend: "bottom" })).toContain('<Chart.Legend position="bottom"');
    expect(printed({ legend: "top" })).not.toContain("position=");
    expect(legendOf(defaultState())).toBe("top");
  });

  it("moves only the entrance keys that left the kit's defaults", () => {
    // The entrance is on by default and every key sits at the kit's own answer, so the
    // default snippet says nothing about it at all.
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    const still = printed({ animate: true });
    expect(still).not.toContain("animation");
    expect(printed({ animate: true, animType: "fade" })).toContain(
      'animation={{ type: "fade" }}',
    );
    const all = printed({
      animate: true,
      animType: "sweep",
      easing: "easeInQuart",
      duration: 400,
    });
    expect(all).toContain(
      'animation={{ type: "sweep", easing: "easeInQuart", duration: 400 }}',
    );
    expect(printed({ animate: false, animType: "fade", duration: 400 })).toBe(
      printed({ animate: false }),
    );
    expect(animationOf(defaultState())).toBeUndefined();
    expect(animationOf({ ...defaultState(), animate: false })).toBe(false);
  });

  it("prints a height that is not the kit's own", () => {
    expect(printed()).toContain("height={520}");
    expect(printed({ height: 400 })).not.toContain("height=");
    expect(printed({ height: 640 })).toContain("height={640}");
    expect(chartRoot).toContain("const height = heightProp ?? 400;");
  });

  it("prints the dimming the root was asked for, not the one it already does", () => {
    expect(printed()).not.toContain("hoverDim");
    expect(printed({ hoverDim: 0.4 })).toContain("hoverDim={0.4}");
    expect(chartRoot).toContain(
      "const hoverDimValue = Math.max(0, Math.min(1, hoverDim ?? 1));",
    );
  });

  it("prints the loading props only while somebody is loading", () => {
    expect(printed()).not.toContain("loading");
    expect(printed({ loading: true })).toContain("loading");
    expect(printed({ loading: true, loaderType: "spinner" })).toContain(
      'loaderType="spinner"',
    );
    expect(printed({ loading: true, loaderType: "progress" })).toContain(
      'loaderType="progress"',
    );
    expect(loaderTypeOf(defaultState())).toBe("skeleton");
  });

  it("wraps the chart the way a page would", () => {
    const code = printed();
    expect(code).toContain('<div className="w-full max-w-4xl">');
    expect(code).toContain("export default function Demo()");
  });

  it("names the file the Code view is offering", () => {
    expect(POLAR_FILENAME).toBe("PolarChart.tsx");
    expect(stageSource).toContain("filename={POLAR_FILENAME}");
    expect(stageSource).toContain("code={polarCode}");
  });

  it("keeps source line numbers out of the code the reader copies", () => {
    for (const line of printedComments(printed({ rows: "extra", accessors: true }))) {
      expect(hasCitation(line)).toBe(false);
    }
    for (const line of printedComments(printed({ center: true, centerValue: "count" }))) {
      expect(hasCitation(line)).toBe(false);
    }
  });
});

// ── The controls themselves ─────────────────────────────────────────────────

describe("the controls", () => {
  it("puts every field in a group that exists", () => {
    const groups = POLAR_GROUPS.map((group) => group.id);
    for (const field of POLAR_FIELDS) {
      expect(groups).toContain(field.group);
    }
    expect(new Set(groups).size).toBe(groups.length);
    expect(POLAR_FIELDS.length).toBe(POLAR_FIELD_IDS.length);
    expect(new Set(POLAR_FIELD_IDS).size).toBe(POLAR_FIELD_IDS.length);
  });

  it("says nothing about source lines where a reader is choosing", () => {
    const said: string[] = [];
    for (const group of POLAR_GROUPS) said.push(group.title);
    for (const field of POLAR_FIELDS) {
      said.push(field.label);
      if (field.kind === "text" && field.placeholder) said.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options) said.push(option.label);
      }
    }
    for (const source of POLAR_CONFIG.data ?? []) {
      said.push(source.label);
      if (source.note) said.push(source.note);
    }
    for (const line of [
      HINT_LEAD,
      HINT_GRID,
      HINT_STACK,
      HINT_GROUP,
      HINT_HOLE,
      HINT_BLANK,
      HINT_NEGATIVE,
      HINT_ZERO,
      HINT_TWO,
      HINT_EXTRA,
      HINT_LABELS,
      HINT_TICKS,
      HINT_SORT,
      HINT_CENTER,
      HINT_CENTER_HOVER,
      HINT_LEGEND,
      HINT_LOADING,
      HINT_CANVAS,
      HINT_POINTER,
    ]) {
      said.push(line);
    }
    for (const table of [
      POLAR_ROOT_TABLE,
      POLAR_SERIES_TABLE,
      POLAR_AXIS_TABLE,
      POLAR_CENTER_TABLE,
    ]) {
      for (const row of table) {
        if (typeof row.description === "string") said.push(row.description);
      }
    }
    for (const line of [
      ...POLAR_TRANSLATED_BY_CALLER,
      ...POLAR_ENGLISH_ONLY,
      ...POLAR_NEVER_IN_CATALOG,
    ]) {
      said.push(line);
    }
    for (const line of commentLines(stackedSource)) said.push(line);
    for (const line of commentLines(groupedSource)) said.push(line);
    for (const line of said) {
      expect(hasCitation(line)).toBe(false);
    }
    expect(said.length).toBeGreaterThan(60);
  });

  it("gives every choice control a set of answers that differs", () => {
    for (const field of POLAR_FIELDS) {
      if (field.kind !== "choice") continue;
      const values = field.options.map((option) => option.value);
      expect(values.length).toBeGreaterThan(1);
      expect(new Set(values).size).toBe(values.length);
      for (const option of field.options) {
        expect(option.label.length).toBeGreaterThan(1);
        expect(typeof option.value).toBe("string");
      }
    }
    expect(optionsIn("rows")).toEqual([
      "rows",
      "six",
      "blank",
      "two",
      "lone",
      "negative",
      "extra",
      "zero",
    ]);
    expect(optionsIn("renderer")).toEqual(["svg", "canvas"]);
    expect(optionsIn("mode")).toEqual(["group", "stack"]);
    expect(optionsIn("centerValue")).toEqual(["share", "count", "formatted"]);
  });

  it("keeps every number control inside the range the kit can draw with", () => {
    for (const field of POLAR_FIELDS) {
      if (field.kind !== "number") continue;
      expect(typeof field.min).toBe("number");
      expect(typeof field.max).toBe("number");
      expect(field.max as number).toBeGreaterThan(field.min as number);
      expect(field.default).toBeTypeOf("number");
      expect(field.default as number).toBeGreaterThanOrEqual(field.min as number);
      expect(field.default as number).toBeLessThanOrEqual(field.max as number);
    }
  });

  it("makes every lever move the printed code", () => {
    const base: Changes = { animate: true };
    const plain = printed(base);
    const moved: Changes = {
      ...base,
      renderer: "canvas",
      mode: "group",
      popup: false,
      tickFormat: "runs",
      lastAsk: true,
      rows: "six",
      accessors: true,
      center: false,
      centerValue: "count",
      centerSubtitle: false,
      hole: "0.25",
      colorMode: AMBER,
      legend: "bottom",
      animate: false,
      animType: "sweep",
      easing: "easeInQuad",
      duration: 250,
    };
    expect([...POLAR_LEVER_IDS].sort()).toEqual(
      Object.keys(moved)
        .filter((id) => POLAR_LEVER_IDS.includes(id))
        .sort(),
    );
    for (const id of POLAR_LEVER_IDS) {
      const changes: Changes = { ...base, [id]: moved[id] };
      expect(printed(changes)).not.toBe(plain);
    }
  });

  it("keys the stage on what changes the drawing", () => {
    const plain = replayKeyOf(defaultState());
    const movedKeys: Changes = {
      renderer: "canvas",
      mode: "group",
      rows: "six",
      accessors: true,
      hole: "0.25",
      lastAsk: true,
      gridShape: "polygon",
      sort: "desc",
      colorMode: AMBER,
      center: false,
      centerValue: "count",
      centerSubtitle: false,
      animate: false,
      animType: "sweep",
      easing: "easeInQuad",
      duration: 250,
      height: 560,
    };
    for (const id of Object.keys(movedKeys)) {
      expect(replayKeyOf({ ...defaultState(), [id]: movedKeys[id] })).not.toBe(plain);
    }
    // A stroke colour is a colour: the geometry did not move, so the stage does not replay.
    expect(replayKeyOf({ ...defaultState(), gridColor: AMBER_HEX })).toBe(plain);
    expect(replayKeyOf({ ...defaultState(), loading: true })).toBe(plain);
  });

  it("falls back to the kit's own answers when a control holds nonsense", () => {
    expect(ringsOf({ rings: "9" })).toBe(9);
    expect(ringsOf({ rings: "nonsense" })).toBe(4);
    expect(ringsOf({})).toBe(4);
    expect(holeOf({ hole: "nonsense" })).toBeNull();
    expect(holeOf({ hole: "" })).toBeNull();
    expect(holeOf({ hole: "-1" })).toBeNull();
    expect(holeOf({ hole: "0.99" })).toBeLessThanOrEqual(0.95);
    expect(domainMaxOf({ domainMax: "" })).toBeNull();
    expect(domainMaxOf({ domainMax: "nonsense" })).toBeNull();
    expect(sortOf({ sort: "sideways" })).toBe("none");
    expect(modeOf({ mode: "spiral" })).toBe("stack");
    expect(rowLeverOf({ rows: "nonsense" })).toBe("rows");
    expect(dataIdOf({ rows: "nonsense" })).toBe("rows");
    expect(printed({ rows: "nonsense" })).toContain("const workflow = [");
    // The control hands the string straight through; the engine decides that anything
    // which is not "circle" is drawn as a polygon.
    expect(gridShapeOf({ gridShape: "hexagon" })).toBe("hexagon");
    expect(gridShapeOf({})).toBe("circle");
    expect(engineSource).toContain('if (shape === "circle") {');
    expect(gridColorOf({ gridColor: "nonsense" })).toBe("nonsense");
    expect(compactOf({ accessors: "yes" })).toBe(false);
  });

  it("hands the stage and the Code view the same rows", () => {
    for (const variant of optionsIn("rows")) {
      const state = { ...defaultState(), rows: variant };
      const rows = rowsOf(state);
      expect(rows.length).toBeGreaterThan(0);
      const code = printed({ rows: variant });
      for (const row of rows) {
        expect(code).toContain(`"${row.sector}"`);
      }
    }
    expect(sectorCount(WORKFLOW)).toBe(12);
    expect(totalOf(WORKFLOW)).toBe(639);
  });
});

// ── The printed code against the DOM the stage paints ───────────────────────

describe("the code the Code view prints is the code the stage paints", () => {
  const printedLines = (changes: Changes = {}): string[] => {
    const state: PlaygroundState = { ...defaultState(), ...changes };
    expect(polarCode({ state, data: {}, h: createEmitter(POLAR_CONFIG, state) })).toBe(
      printed(changes),
    );
    return printed(changes)
      .split("\n")
      .map((line) => line.trim());
  };

  it("prints the three rings, the axis and the readout the stage mounts", () => {
    const lines = printedLines();
    for (const series of POLAR_SERIES_SCENARIO) {
      expect(lines).toContain(`name="${series.name}"`);
      expect(lines).toContain(`color="${series.color}"`);
    }
    const ring = (line: string): boolean =>
      line.startsWith("<Chart.Polar") &&
      !line.startsWith("<Chart.PolarAxis") &&
      !line.startsWith("<Chart.PolarCenter");
    expect(lines.filter(ring).length).toBe(3);
    for (const name of [
      "<Chart.PolarAxis",
      "<Chart.PolarCenter",
      "<Chart.Legend",
      "<Chart.Tooltip",
      "<Chart.Hover",
    ]) {
      expect(lines.filter((line) => line.startsWith(name)).length).toBe(1);
    }
  });

  it("prints no attribute the stage does not also set", () => {
    const lines = printedLines({
      rows: "extra",
      gridStyle: "dashed",
      gridWidth: 2,
      borderWidth: 2,
      hoverBrightness: 1.6,
      hoverOffset: 12,
    });
    const attribute = /^([A-Za-z]+)=/;
    for (const line of lines) {
      const match = line.match(attribute);
      if (!match) continue;
      const name = match[1];
      if (name === "key" || name === "className") continue;
      expect(stageSource).toContain(name);
    }
    for (const name of ["categoryField", "valueYField", "segmentGap", "gridStyle"]) {
      expect(stageSource).toContain(name);
    }
  });
});

// ── The prop tables against the declarations ────────────────────────────────

const tableNames = (rows: { name: string }[]): string[] =>
  rows.flatMap((row) => row.name.split(" · ")).flatMap((part) => part.split(" / "));

describe("the prop tables", () => {
  it("documents every member PolarSeriesProps declares, and no other", () => {
    const declared = membersOf("PolarSeriesProps");
    const listed = tableNames(POLAR_SERIES_TABLE);
    for (const name of listed) expect(declared.has(name)).toBe(true);
    for (const name of declared) expect(listed).toContain(name);
    expect(listed.length).toBe(declared.size);
  });

  it("documents every member PolarAxisProps declares, and no other", () => {
    const declared = membersOf("PolarAxisProps");
    const listed = tableNames(POLAR_AXIS_TABLE);
    for (const name of listed) expect(declared.has(name)).toBe(true);
    for (const name of declared) expect(listed).toContain(name);
    expect(listed.length).toBe(declared.size);
  });

  it("documents every member PolarCenterProps declares, and no other", () => {
    const declared = membersOf("PolarCenterProps");
    const listed = tableNames(POLAR_CENTER_TABLE);
    for (const name of listed) expect(declared.has(name)).toBe(true);
    for (const name of declared) expect(listed).toContain(name);
    expect(listed.length).toBe(declared.size);
  });

  it("names the root props the playground really reaches for", () => {
    const declared = membersOf("ChartRootProps");
    const names = tableNames(POLAR_ROOT_TABLE);
    for (const name of [
      "height",
      "loading",
      "loaderType",
      "hoverDim",
      "ariaLabel",
      "animation",
      "error",
      "Chart.Svg",
      "Chart.Canvas",
    ]) {
      expect(names).toContain(name);
    }
    for (const name of names) {
      const isTag = name.startsWith("Chart.");
      expect(isTag || declared.has(name)).toBe(true);
    }
    for (const row of POLAR_ROOT_TABLE) expect(row.type.length).toBeGreaterThan(0);
    for (const row of [...POLAR_SERIES_TABLE, ...POLAR_AXIS_TABLE, ...POLAR_CENTER_TABLE]) {
      expect(row.name).not.toContain("()");
      expect(row.type.length).toBeGreaterThan(0);
    }
  });

  it("states the default the kit applies, not the one a docstring remembers", () => {
    expect(utilsSource).toContain('const catField = pp.categoryField ?? "category";');
    expect(utilsSource).toContain('const valField = pp.valueYField ?? "value";');
    expect(utilsSource).toContain("const id = (p.id as string | undefined) ?? `series-${index}`;");
    expect(utilsSource).toContain("polarInnerRadius: pp.innerRadius ?? 0,");
    expect(utilsSource).toContain("polarSegmentRadius: pp.segmentRadius ?? 0,");
    expect(utilsSource).toContain("polarBorderWidth: pp.borderWidth ?? 0,");
    expect(utilsSource).toContain("polarShowLabels: pp.showLabels ?? true,");
    expect(utilsSource).toContain("polarHoverBrightness: pp.hoverBrightness ?? 1.1,");
    expect(utilsSource).toContain("polarHoverOffset: pp.hoverOffset ?? 4,");
    expect(utilsSource).toContain('polarMode: pp.mode ?? "group",');
    expect(chartRoot).toContain("const rings = cfg?.gridLines ?? 4;");
    expect(chartRoot).toContain("rings: summary.polarAxis?.gridLines ?? 4,");
    expect(gridSource).toContain("width: opts.gridWidth ?? 1,");
    expect(gridSource).toContain("opacity: opts.gridOpacity ?? 1,");
    expect(gridSource).toContain("color: opts.gridColor ?? themeColor,");
    expect(gridSource).toContain('opts.gridStyle ?? (opts.gridDash === "dashed" ? "dashed" : "solid");');
    expect(chartRoot).toContain("summary.polarAxis?.showTickLabels === true");
    const defaults = new Map(
      [...POLAR_SERIES_TABLE, ...POLAR_AXIS_TABLE, ...POLAR_CENTER_TABLE].map((row) => [
        row.name,
        row.default,
      ]),
    );
    expect(defaults.get("innerRadius")).toBe("0");
    expect(defaults.get("segmentRadius")).toBe("0");
    expect(defaults.get("borderWidth")).toBe("0");
    expect(defaults.get("showLabels")).toBe("true");
    expect(defaults.get("hoverBrightness")).toBe("1.1");
    expect(defaults.get("hoverOffset")).toBe("4");
    expect(defaults.get("id")).toBe("`series-${index}`");
    expect(defaults.get("gridLines")).toBe("4");
    expect(defaults.get("gridWidth")).toBe("1");
    expect(defaults.get("gridOpacity")).toBe("1");
    expect(defaults.get("showTickLabels")).toBe("false");
  });

  it("says what the docs declare when the code does something else", () => {
    // The gap is documented as defaulting to three; the registry reads it with no fallback
    // of its own and the root is the only place that supplies one.
    expect(utilsSource).toContain("polarSegmentGap: pp.segmentGap,");
    expect(utilsSource).not.toContain("polarSegmentGap: pp.segmentGap ?? 3");
    expect(chartRoot).toContain("const gapPx = first.polarSegmentGap ?? 3;");
    expect(engineSource).toContain("bandGap = 3,");
    const gap = POLAR_SERIES_TABLE.find((row) => row.name === "segmentGap");
    expect(gap?.default).toBe("3");
    // And the page says so too, in its own words.
    expect(flat(pageSource)).toContain("documented as auto-defaulting to three");
    expect(flat(pageSource)).toContain("carries no fallback of its own");
  });

  it("quotes the two elements that paint nothing at all", () => {
    expect(polarAxisSource).toContain("export function PolarAxis(");
    expect(polarAxisSource).toContain("return null;");
    expect(flat(pageSource)).toContain("paints nothing");
    expect(barrelSource).toContain("Polar: PolarSeries,");
    expect(barrelSource).toContain("PolarAxis,");
    expect(barrelSource).toContain("PolarCenter,");
    expect(barrelSource).toContain("PolarSeriesProps,");
    expect(barrelSource).toContain("PolarAxisProps,");
    expect(barrelSource).toContain("PolarCenterProps,");
  });

  it("credits the centre with the arithmetic it never does itself", () => {
    expect(polarCenterSource).toContain(
      "const fmt = props.valueFormatter ?? ((v: number) => formatSI(v));",
    );
    expect(polarCenterSource).toContain("const hole = Math.max(polar.innerR, 0);");
    expect(polarCenterSource).toContain(
      "const boxW = Math.max(160, (hole > 4 ? hole : polar.R * 0.55) * 1.9);",
    );
    expect(polarCenterSource).toContain("if (!polar) return null;");
    expect(flat(pageSource)).toContain("one and nine tenths times");
    expect(flat(pageSource)).toContain("<C>160</C>");
  });
});

// ── The quoted lines, checked against the files they claim ──────────────────

describe("the excerpts", () => {
  const all = [
    ...POLAR_SERIES_EXCERPTS,
    ...POLAR_ENGINE_EXCERPTS,
    ...POLAR_ROOT_EXCERPTS,
  ];

  it("quotes real lines out of real files", () => {
    expect(all.length).toBeGreaterThanOrEqual(12);
    for (const excerpt of all) {
      const tail = excerpt.filename.split("chart/").pop();
      if (!tail) throw new Error(`bad filename ${excerpt.filename}`);
      const source = chartFile(tail);
      expect(excerpt.from.length).toBeGreaterThan(12);
      expect(excerpt.code.length).toBeGreaterThan(4);
      for (const raw of excerpt.code.split("\n")) {
        const body = raw.replace(/^ {2}/, "").split("…")[0].trim();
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
    expect(flat(pageSource)).toContain("POLAR_SERIES_EXCERPTS.map");
    expect(flat(pageSource)).toContain("POLAR_ENGINE_EXCERPTS.map");
    expect(flat(pageSource)).toContain("POLAR_ROOT_EXCERPTS.map");
  });

  it("quotes the rule the kit enforces by saying nothing", () => {
    expect(chartRoot).toContain("if (cats.length < 2) return null; // need ≥2 categories");
    expect(seriesSource).not.toMatch(/console\.(warn|error)/);
    expect(chartRoot).not.toMatch(/console\.(warn|error) on the polar path/);
    expect(flat(pageSource)).toContain("not drawn at all");
  });
});

// ── The keyboard table is the surface the chart has ─────────────────────────

describe("the keyboard table", () => {
  const bindings = [...pageSource.matchAll(/keys:\s*\[([^\]]*)\]/g)].map((match) =>
    [...match[1].matchAll(/"([^"]+)"/g)].map((key) => key[1]),
  );

  it("lists the bindings the chart really has", () => {
    expect(bindings.length).toBe(3);
    expect(bindings[0]).toEqual(["Tab"]);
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
    expect(legendSource).toContain("line-through");
    expect(legendSource).toContain('else if (d.type === "polar") swatch = "bar";');
    expect(hoverSource).toContain("return null");
  });
});

// ── What the page says the kit does, checked against the kit ────────────────

describe("the claims on the page", () => {
  it("names the accessible name the root actually computes", () => {
    expect(chartRoot).toContain('summary.title ?? ariaLabel ?? "Chart"');
    expect(flat(pageSource)).toContain("the title, failing that the");
    expect(flat(pageSource)).toContain("failing that the word <C>Chart</C>");
    expect(stageSource).toContain("ariaLabel={STAGE_ARIA_LABEL}");
  });

  it("says the grid is decoration and the chip is the only control", () => {
    expect(chartRoot).toContain('data-chart-layer="polar-grid"');
    expect(chartRoot).toContain("opacity={0.55 * polarGridSpec.opacity}");
    expect(chartRoot).toContain("fontSize={10}");
    expect(chartRoot).toContain("fontSize={11}");
    expect(flat(pageSource)).toContain("<C>line-through</C>");
  });

  it("says the layout belongs to the first ring and the wedges to each ring", () => {
    const block = chartRoot.slice(
      chartRoot.indexOf("const polarLayout = useMemo"),
      chartRoot.indexOf("const polarGrid = useMemo"),
    );
    expect(block).toContain("const mode = first.polarMode ?? \"group\";");
    expect(block).toContain("Math.min(0.95, d.polarInnerRadius ?? 0)");
    expect(block).not.toContain("polarSeries[1]");
    expect(flat(pageSource)).toContain("read off the <em>first</em>");
    expect(flat(pageSource)).toContain("draws its own wedges by its own answers");
  });

  it("says a hidden ring still feeds the scale it is not shown in", () => {
    expect(seriesCommonSource).toContain("if (!hover || hoverDim >= 1) return 1;");
    expect(chartRoot).toContain("seriesId: isHit ? d.id : `polar-dim:${d.id}`,");
    expect(flat(pageSource)).toContain("still feeds the scale");
  });

  it("says the rim is the first ring's rows and the rest are read by position", () => {
    const block = chartRoot.slice(
      chartRoot.indexOf("const polarLayout = useMemo"),
      chartRoot.indexOf("const polarGrid = useMemo"),
    );
    expect(block).toContain("d.polarAccessor?.(d.data[c.index], c.index)");
    expect(block).toContain("d.polarAccessor?.(d.data[dataIdx], dataIdx)");
    expect(flat(pageSource)).toContain("read <em>by position</em>");
    expect(flat(pageSource)).toContain("nobody compares names");
  });

  it("says a figure below zero becomes a sliver nobody refuses", () => {
    expect(engineSource).toContain('if (r1 <= r0 || span <= 0) return "";');
    expect(engineSource).toContain("if (radius > 0.5) {");
    expect(engineSource).toContain("const usable = R - innerR;");
    expect(flat(pageSource)).toContain("half-pixel sliver");
    expect(flat(pageSource)).toContain("still hit by the pointer");
  });

  it("says the pile and the row are measured on two different rulers", () => {
    expect(engineSource).toContain(
      "const kStack = (usable - Math.max(0, bands - 1) * bandGap) / maxTotal;",
    );
    expect(engineSource).toContain("const kGroup = usable / Math.max(1e-9, valueMax);");
    expect(chartRoot).toContain("max = Math.max(max, ...totals);");
    expect(flat(pageSource)).toContain("busiest sector");
    expect(flat(pageSource)).toContain("tallest single answer");
  });

  it("says the pointer is refused outside the rim and snaps to a wedge", () => {
    expect(chartRoot).toContain("if (Math.hypot(px - cx, py - cy) > R * 1.15) return null;");
    expect(seriesSource).toContain("if (!hit) return null;");
    expect(seriesSource).toContain("if (final === null) return null;");
    expect(flat(pageSource)).toContain("one and fifteen twentieths of the radius");
  });

  it("says the wedge under the pointer is brightened and nothing else is", () => {
    expect(seriesSource).toContain("filter: `brightness(${hoverBrightness})`");
    expect(seriesSource).toContain("popSegment(seg, hoverOffset)");
    expect(flat(pageSource)).toContain("<C>hoverBrightness</C>");
    expect(flat(pageSource)).toContain("<C>hoverOffset</C>");
  });

  it("says a tone the theme does not know becomes the palette entry for its place", () => {
    expect(themeSource).toContain("palette[index % palette.length]");
    expect(themeSource).not.toContain(UNKNOWN_TONE);
    expect(themeSource).toContain(PALETTE_FIRST);
    expect(flat(pageSource)).toContain("it becomes the palette entry for that");
  });

  it("says the empty and failed states are the kit's two English strings", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
    expect(skeletonSource).toContain('data-chart-loading="skeleton"');
    expect(skeletonSource).toContain('aria-hidden="true"');
    expect(flat(pageSource)).toContain("<C>No data</C>");
    // The page prints the fixture's list verbatim, so the list is the claim.
    expect(POLAR_ENGLISH_ONLY.join(" ")).toContain('"No data"');
    expect(POLAR_ENGLISH_ONLY.join(" ")).toContain('"Chart failed to render"');
  });

  it("says the ring labels are the kit's own numbers until someone formats them", () => {
    expect(engineSource).toContain(
      "text: format ? format(v) : String(Math.round(v * 10) / 10),",
    );
    expect(engineSource).toContain("if (r <= innerR + 0.5) continue;");
    expect(engineSource).toContain("x: cx - 7,");
    expect(flat(pageSource)).toContain("not drawn at all, its number going with it");
  });

  it("says the card is the kit's compact number and the caller's formatter", () => {
    expect(tooltipSource).toContain("formatSI(it.value)");
    expect(tooltipSource).toContain("props.itemFormat");
    expect(POLAR_TRANSLATED_BY_CALLER.join(" ")).toContain("compact number");
    expect(POLAR_TRANSLATED_BY_CALLER.join(" ")).toContain(
      "thousands separators follow neither locale nor language",
    );
  });

  it("keeps the shipped examples on the page, frame and all", () => {
    expect(pageSource).toContain("PolarStacked");
    expect(pageSource).toContain("PolarGrouped");
    expect(pageSource).toContain("polarStackedCode");
    expect(pageSource).toContain("polarGroupedCode");
    expect(stackedSource).toContain('mode="stack"');
    expect(stackedSource).toContain("innerRadius={0.45}");
    expect(stackedSource).toContain("Chart.PolarCenter");
    expect(groupedSource).toContain('mode="group"');
    expect(groupedSource).toContain("segmentRadius={4}");
    expect(groupedSource).toContain("borderWidth={1}");
    // Both shipped examples ask every ring, which is what the page tells the reader to do.
    for (const source of [stackedSource, groupedSource]) {
      expect(countOf(source, "mode=")).toBe(3);
      expect(countOf(source, "innerRadius=")).toBe(3);
    }
  });
});

// ── The internationalization topic against the catalogues ───────────────────

describe("the internationalization claims", () => {
  const enKeys = Object.keys(EN_KIT_CATALOG);
  const deKeys = Object.keys(DE_KIT_CATALOG);

  it("says the rose chart path reads no locale", () => {
    const polarFiles = chartSources().filter(
      ({ file }) =>
        /Polar|ChartRoot|Tooltip|Legend|Hover|series-utils|series-common/.test(file),
    );
    expect(polarFiles.length).toBeGreaterThan(8);
    for (const { text } of polarFiles) {
      expect(text).not.toMatch(/useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./);
    }
    for (const key of enKeys) expect(key).not.toMatch(/chart|polar|radar/);
  });

  it("says the values in the card are compact and unlocalised", () => {
    expect(tooltipSource).toContain("formatSI(it.value)");
    expect(engineSource).toContain("text: format ? format(v) : String(Math.round(v * 10) / 10),");
    expect(POLAR_TRANSLATED_BY_CALLER[1]).toContain("The kit never translates a number");
  });

  it("says which words are the caller's and which are the kit's", () => {
    for (const line of POLAR_TRANSLATED_BY_CALLER) expect(hasCitation(line)).toBe(false);
    for (const line of POLAR_ENGLISH_ONLY) {
      expect(hasCitation(line)).toBe(false);
      const quoted = line.match(/"([^"]+)"/);
      if (quoted) expect(chartRoot).toContain(quoted[1]);
    }
    for (const line of POLAR_NEVER_IN_CATALOG) expect(hasCitation(line)).toBe(false);
    // The page names three siblings that do carry keys; the catalogues are the witness.
    for (const both of [JSON.stringify(EN_KIT_CATALOG), JSON.stringify(DE_KIT_CATALOG)]) {
      expect(both).toContain('"taskboard"');
      expect(both).toContain('"networkGraph"');
      expect(both).toContain('"gantt"');
    }
    const chartKeys = Object.keys(EN_KIT_CATALOG).filter((key) => key !== "kit");
    expect(chartKeys.length).toBe(0);
    expect(spinnerSource).toContain(`t("${SPINNER_LOADING_KEY}")`);
    expect(JSON.stringify(EN_KIT_CATALOG)).toContain('"spinner":{"loading":');
    expect(JSON.stringify(DE_KIT_CATALOG)).toContain(
      '"spinner":{"loading":"Wird geladen"}',
    );
    expect(flat(pageSource)).toContain("Wird geladen");
  });

  it("keeps the words the stage shows out of both catalogues", () => {
    for (const words of [CHART_TITLE, CENTER_TITLE, CENTER_SUBTITLE, AUTONOMOUS_NAME]) {
      for (const key of enKeys) expect(key.toLowerCase()).not.toContain(words.toLowerCase());
      for (const key of deKeys) expect(key.toLowerCase()).not.toContain(words.toLowerCase());
    }
    expect(stageSource).toContain("ariaLabel={STAGE_ARIA_LABEL}");
  });
});

// ── The fixture's own numbers, checked against the engine ───────────────────

describe("the fixture's numbers", () => {
  it("settles the outer ring the way the engine settles it", () => {
    expect(engineSource).toContain("return niceRadarMax(value, rings);");
    // The fixture restates the engine's rule rather than importing it, so both are quoted.
    for (const line of [
      "if (!Number.isFinite(value) || value <= 0) return rings;",
      "const raw = value / rings;",
      "const pow = 10 ** Math.floor(Math.log10(raw));",
      "for (const c of [1, 2, 2.5, 5, 10]) {",
      "if (step * rings >= value) return step * rings;",
      "return 10 * pow * rings;",
    ]) {
      expect(radarEngineSource).toContain(line);
      expect(niceMaxOfSource).toContain(line);
    }
    expect(niceMaxOf(highestAnswer(WORKFLOW), 4)).toBe(80);
    expect(niceMaxOf(highestTotal(WORKFLOW), 4)).toBe(80);
    expect(highestAnswer(WORKFLOW)).toBe(48);
    expect(highestTotal(WORKFLOW)).toBe(66);
    expect(heaviestSector(WORKFLOW)).toBe(HEAVIEST_SECTOR);
    expect(lightestSector(WORKFLOW)).toBe(LIGHTEST_SECTOR);
    expect(autonomousRuns(WORKFLOW)).toBe(376);
    expect(autonomousShare(WORKFLOW)).toBe("59%");
  });

  it("restates the gaps and the rulers the engine uses", () => {
    expect(chartRoot).toContain("gapAngle: Math.max(0.008, gapPx / R),");
    expect(chartRoot).toContain("bandGap: 3,");
    expect(BAND_GAP).toBe(3);
    const R = 161;
    expect(gapAngleOf(R, 3)).toBeCloseTo(Math.max(0.008, 3 / R), 12);
    expect(slotSpanOf(12, R)).toBeCloseTo((2 * Math.PI) / 12 - 3 / R, 6);
    expect(sharedScaleOf(88.55, 80)).toBeCloseTo(88.55 / 80, 12);
    expect(pileScaleOf(88.55, 66, 3)).toBeCloseTo((88.55 - 2 * 3) / 66, 12);
  });

  it("names the sectors the stage points at, from the rows themselves", () => {
    expect(SIX_WORKFLOW.length).toBe(6);
    expect(BLANK_SECTOR.length).toBeGreaterThan(3);
    expect(SIX_WORKFLOW.some((row) => row.sector === BLANK_SECTOR)).toBe(true);
    expect(SIX_WORKFLOW.some((row) => row.sector === BELOW_ZERO_SECTOR)).toBe(true);
    expect(belowZeroRow()?.manual).toBe(BELOW_ZERO_VALUE);
    expect(EXTRA_SECTOR.length).toBeGreaterThan(3);
    expect(EXTRA_OTHERS_SECTOR).not.toBe(EXTRA_SECTOR);
    expect(SHORT_SECTOR.length).toBe(1);
    expect(SHORT_AUTONOMOUS.length).toBe(2);
  });

  function belowZeroRow() {
    return NEGATIVE_WORKFLOW.find((each) => each.sector === BELOW_ZERO_SECTOR);
  }

  it("prints the same rows the stage draws, whichever lever moved", () => {
    for (const variant of optionsIn("rows")) {
      const state = { ...defaultState(), rows: variant };
      const drawn = rowsOf(state);
      const code = printed({ rows: variant });
      const first = drawn[0];
      if (!first) throw new Error(`${variant} prints no rows`);
      expect(code).toContain(`"${first.sector}"`);
      expect(code).toContain(`autonomous: ${first.autonomous}`);
      expect(countOf(code, "data={")).toBe(3);
    }
    expect(dataIdOf({ ...defaultState(), accessors: true })).toBe("rowsShort");
    expect(ringTicksOf(niceMaxOf(highestAnswer(WORKFLOW), 4), 4).slice(1)).toEqual([
      "40",
      "60",
      "80",
    ]);
    expect(centerValueOf(defaultState())).toBe("share");
  });
});
