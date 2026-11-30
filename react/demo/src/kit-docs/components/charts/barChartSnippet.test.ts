/**
 * Guards for the Bar playground's Code view and for every claim the page makes.
 *
 * Three sources of truth, none of them memory: what `barChartCode` really prints,
 * what the interfaces, the engine and the renderers really say under
 * `react/src/components/chart/`, and what the built-in catalog really contains. The
 * findings worth guarding are that the snippet never prints an attribute the
 * interface of the element it is printed on does not declare, that `stackId` is a
 * stacking prop and nothing else, that the three keys in the keyboard table are the
 * only ones the chart can respond to because the chart tree has no key handling at
 * all, and that the tick numbers, the empty state and the error line are written by
 * the kit in English with no dictionary and no `Intl` behind them.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  BAR_CHART_CONFIG,
  BAR_CHART_FIELDS,
  BAR_CHART_GROUPS,
  BAR_FIELD_IDS,
  BAR_LEVER_IDS,
  barChartCode,
} from "./barChartPlayground";
import {
  BAR_CHROME_TABLE,
  BAR_ENGLISH_ONLY,
  BAR_EXCERPTS,
  BAR_NEVER_IN_CATALOG,
  BAR_RENDERER_EXCERPTS,
  BAR_ROOT_TABLE,
  BAR_SERIES,
  BAR_SERIES_TABLE,
  BAR_TRANSLATED_BY_CALLER,
  CHART_TITLE,
  GOAL_LABEL,
  GOAL_VALUE,
  HINT_LEAD,
  HINT_LOADING,
  HINT_PERCENT,
  HINT_RED,
  HINT_STACK_SHARED,
  HINT_STACK_SPLIT,
  RED_VALUE,
  SHARED_STACK_ID,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
} from "./barChartFixture";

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
const dataLabelsSource = chartFile("react/features/DataLabels.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const barSeriesSource = chartFile("react/series/BarSeries.tsx");
const barEngineSource = chartFile("engine/series/bar.ts");
const scalesSource = chartFile("engine/scales.ts");
const animationSource = chartFile("engine/animation.ts");
const themeSource = chartFile("engine/theme.ts");
const typesSource = chartFile("engine/types.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./BarChartPage.tsx");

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
  for (const field of BAR_CHART_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return barChartCode({ state, data: {}, h: createEmitter(BAR_CHART_CONFIG, state) });
};

const countOf = (text: string, needle: string): number =>
  text.split(needle).length - 1;

/** The attributes printed on one element, by tag. */
const attributesOf = (code: string, tag: string): string[] => {
  const out: string[] = [];
  for (const match of code.matchAll(new RegExp(`<${tag}([^>]*)>`, "g"))) {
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

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("hoists the rows the picture is drawn from", () => {
    const code = printed();
    expect(code).toContain("const quarters = [");
    expect(code).toContain('{ category: "Q1", cloud: 180, licensing: 140, services: 100 },');
    expect(code).not.toContain("const quarters = const");
    expect(countOf(code, "data={quarters}")).toBe(BAR_SERIES.length);
  });

  it("prints the numbers the fixture was built from, not a paraphrase", () => {
    const code = printed();
    for (const value of [180, 140, 100, 205, 150, 131, 231, 158, 123, 268, 165, 171]) {
      expect(code).toContain(`${value}`);
    }
  });

  it("prints the red row only when the red lever is on", () => {
    expect(printed()).not.toContain(String(RED_VALUE));
    const code = printed({ red: true });
    expect(code).toContain(`services: ${RED_VALUE}`);
    expect(countOf(code, "const quarters = [")).toBe(1);
  });

  it("names, colours and points every series the stage draws", () => {
    const code = printed();
    expect(countOf(code, "<Chart.Bar")).toBe(BAR_SERIES.length);
    for (const spec of BAR_SERIES) {
      expect(code).toContain(`name="${spec.name}"`);
      expect(code).toContain(`color="${spec.color}"`);
      expect(code).toContain(`valueYField="${spec.valueYField}"`);
    }
  });

  it("keeps the stack id off the bars until the layout stacks", () => {
    expect(printed()).not.toContain("stackId");
    const stacked = printed({ mode: "stack" });
    expect(countOf(stacked, `stackId="${SHARED_STACK_ID}"`)).toBe(BAR_SERIES.length);
  });

  it("gives the lone series its own stack id when the column is split", () => {
    const code = printed({ mode: "stack", splitStacks: true });
    const alone = BAR_SERIES.find((spec) => spec.alone);
    const shared = BAR_SERIES.filter((spec) => !spec.alone);
    expect(alone).toBeDefined();
    expect(countOf(code, `stackId="${alone!.stackId}"`)).toBe(1);
    for (const spec of shared) {
      expect(code).toContain(`name="${spec.name}"`);
    }
    expect(countOf(code, `stackId="${SHARED_STACK_ID}"`)).toBe(shared.length);
  });

  it("says which renderer is painting, on the tag and in the subtitle", () => {
    const svg = printed();
    expect(svg).toContain("<Chart.Svg");
    expect(svg).not.toContain("<Chart.Canvas");
    expect(svg).toContain(`subtitle="${SUBTITLE_SVG}"`);
    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).toContain(`subtitle="${SUBTITLE_CANVAS}"`);
  });

  it("titles the chart with the words the page passes", () => {
    const code = printed();
    expect(code).toContain("<Chart.Title");
    expect(code).toContain(`title="${CHART_TITLE}"`);
  });

  it("does not print an accessible name the title already supplies", () => {
    const code = printed();
    expect(code).not.toContain("ariaLabel");
    expect(code).not.toContain("role=");
    // The stage does pass one, beside its title: a chart printed without a title
    // should still have a name, which is exactly what the page says.
    expect(read("./BarChartPlayground.tsx")).toContain('ariaLabel="Playground chart"');
  });

  it("arms the pointer whatever the values control says", () => {
    for (const values of ["popup", "y-axis", "both", "none"]) {
      expect(printed({ values })).toContain("<Chart.Hover");
    }
  });

  it("prints the tooltip for the popup and not for the axis", () => {
    expect(printed()).toContain("<Chart.Tooltip");
    expect(printed({ values: "y-axis" })).not.toContain("<Chart.Tooltip");
    expect(printed({ values: "both" })).toContain("<Chart.Tooltip");
    expect(printed({ values: "none" })).not.toContain("<Chart.Tooltip");
  });

  it("prints the badges only when the values move to the axis", () => {
    expect(printed()).not.toContain("<Chart.AxisBadges");
    expect(printed({ values: "y-axis" })).toContain("<Chart.AxisBadges");
    expect(printed({ values: "both" })).toContain("<Chart.AxisBadges");
  });

  it("prints the pills with the position the control asks for", () => {
    expect(printed()).not.toContain("<Chart.DataLabels");
    expect(printed({ labels: "last" })).toContain('<Chart.DataLabels position="last"');
    expect(printed({ labels: "all" })).toContain('<Chart.DataLabels position="all"');
  });

  it("prints the target line with the value and the word the fixture chose", () => {
    expect(printed()).not.toContain("<Chart.ReferenceLine");
    const code = printed({ goal: true });
    expect(code).toContain(`y={${GOAL_VALUE}}`);
    expect(code).toContain(`label="${GOAL_LABEL}"`);
  });

  it("reaches both axes with the grid dials", () => {
    const off = printed({ grid: "off" });
    expect(countOf(off, "grid={false}")).toBe(2);
    const dashed = printed({ grid: "dashed", gridFade: "0.55" });
    expect(countOf(dashed, 'gridDash="dashed"')).toBe(2);
    expect(countOf(dashed, "gridOpacity={0.55}")).toBe(2);
  });

  it("takes the axis chrome away with the root's prop, not the axes' one", () => {
    const code = printed({ axes: "none" });
    expect(code).toContain("axes={false}");
    expect(code).not.toContain("axisLine={false}");
    const labels = printed({ axes: "labels" });
    expect(labels).toContain("axisLine={false}");
    expect(labels).not.toContain("axes={false}");
  });

  it("leaves the shape of the demo alone", () => {
    const code = printed();
    expect(code).toContain('<div className="w-full max-w-4xl">');
    expect(code).toContain("</Chart.Svg>");
    expect(code).toContain("export default function");
  });
});

// ── Defaults are the kit's defaults, not the demo's ──────────────────────────

describe("what the snippet leaves out, and why", () => {
  it("prints no animation object while nothing deviates", () => {
    expect(printed()).not.toContain("animation");
    expect(printed({ animType: "grow", easing: "easeOutQuart", duration: 1000 })).not.toContain(
      "animation",
    );
  });

  it("prints false when animation is turned off", () => {
    expect(printed({ animate: false })).toContain("animation={false}");
  });

  it("prints one key for one deviation", () => {
    const code = printed({ animType: "sweep" });
    expect(code).toContain("animation={{ type: \"sweep\" }}");
    expect(code).not.toContain("easing");
    expect(code).not.toContain("duration");
  });

  it("prints the two keys that moved and stays quiet about the one that did not", () => {
    const code = printed({ easing: "linear", duration: 2000 });
    expect(code).toContain('easing: "linear"');
    expect(code).toContain("duration: 2000");
    expect(code).not.toContain("type:");
  });

  it("prints a height that is not the kit's own, and none at the kit's own", () => {
    expect(printed()).toContain("height={380}");
    expect(printed({ height: 400 })).not.toContain("height");
  });

  it("prints the corners and the gap only as deviations", () => {
    expect(printed()).toContain("cornerRadius={8}");
    expect(printed({ corner: "0" })).not.toContain("cornerRadius");
    expect(printed()).not.toContain("segmentGap");
    expect(printed({ mode: "stack", segmentGap: "3" })).toContain("segmentGap={3}");
  });

  it("prints no legend position for the position the legend already has", () => {
    expect(printed({ legend: "top" })).not.toContain("position=");
    expect(printed({ legend: "bottom" })).toContain('<Chart.Legend position="bottom"');
  });

  it("prints no tooltip mode while the mode is the kit's own", () => {
    expect(printed({ tooltipMode: "shared" })).not.toContain("mode=");
    expect(printed({ tooltipMode: "follow" })).toContain('mode="follow"');
  });

  it("prints no dimming until something is asked of it", () => {
    expect(printed({ hoverDim: "1" })).not.toContain("hoverDim");
    expect(printed({ hoverDim: "0.4" })).toContain("hoverDim={0.4}");
  });

  it("prints no loader kind while nothing is loading", () => {
    expect(printed({ loading: false, loaderType: "spinner" })).not.toContain("loaderType");
    expect(printed({ loading: true })).not.toContain("loaderType");
    expect(printed({ loading: true, loaderType: "progress" })).toContain(
      'loaderType="progress"',
    );
  });

  it("prints the loading flag the moment the chart is loading", () => {
    expect(printed()).not.toContain("loading");
    expect(printed({ loading: true })).toContain("loading");
  });

  it("never prints a lever as though it were a prop", () => {
    const code = printed({
      renderer: "canvas",
      mode: "percent",
      splitStacks: true,
      values: "both",
      labels: "all",
      red: true,
      goal: true,
      axes: "labels",
      grid: "dashed",
      legend: "bottom",
      animate: false,
    });
    const attributes = new Set(allAttributes(code));
    for (const lever of BAR_LEVER_IDS) {
      expect(attributes.has(lever)).toBe(false);
    }
  });
});

// ── Nothing the interfaces do not declare ────────────────────────────────────

describe("every printed attribute is declared by the element that carries it", () => {
  const cases: Changes[] = [
    {},
    { renderer: "canvas", loading: true, loaderType: "progress" },
    { mode: "stack", splitStacks: true, corner: "16", segmentGap: "8" },
    { mode: "percent", values: "both", labels: "all", tooltipMode: "crosshair" },
    { axes: "labels", grid: "dashed", gridFade: "0.25", legend: "bottom", goal: true },
    { animate: false },
    { animType: "sweep", easing: "linear", duration: 2000 },
  ];

  const elements: readonly [string, string][] = [
    ["Chart.Svg", "ChartRootProps"],
    ["Chart.Canvas", "ChartRootProps"],
    ["Chart.Title", "TitleProps"],
    ["Chart.Bar", "BarSeriesProps"],
    ["Chart.XAxis", "XAxisProps"],
    ["Chart.YAxis", "YAxisProps"],
    ["Chart.Legend", "LegendProps"],
    ["Chart.Tooltip", "TooltipProps"],
    ["Chart.AxisBadges", "AxisBadgesProps"],
    ["Chart.DataLabels", "DataLabelsProps"],
    ["Chart.ReferenceLine", "ReferenceLineProps"],
    ["Chart.Hover", "HoverProps"],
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

  it("declares the props the bar series actually reads", () => {
    const declared = membersOf("BarSeriesProps");
    for (const prop of [
      "data",
      "name",
      "color",
      "valueYField",
      "categoryXField",
      "stackId",
      "cornerRadius",
      "segmentGap",
      "orientation",
      "mode",
      "animation",
    ]) {
      expect([...declared]).toContain(prop);
    }
  });

  it("keeps the horizontal orientation out of the print, because the stage never sets it", () => {
    // The engine's `transposed` flag is set for a horizontal waterfall only, and the
    // page says what a horizontal bar really does; the snippet never prints it.
    expect(printed()).not.toContain("orientation");
    expect(barEngineSource).toContain("export type BarMode");
    expect(barEngineSource).toContain('export type BarOrientation = "vertical" | "horizontal"');
  });

  it("keeps the levers off the element they do not belong to", () => {
    const levers = new Set(BAR_LEVER_IDS);
    for (const id of [
      "renderer",
      "splitStacks",
      "values",
      "labels",
      "red",
      "goal",
      "axes",
      "grid",
      "legend",
      "animate",
    ]) {
      expect(levers.has(id)).toBe(true);
    }
    // The layout is the one of these three that is a real prop of the series, and it
    // reaches every bar; the values card's wording stays a lever.
    expect(countOf(printed({ mode: "stack" }), 'mode="stack"')).toBe(BAR_SERIES.length);
    expect(printed({ values: "y-axis" })).not.toContain("values");
  });
});

// ── The config itself ────────────────────────────────────────────────────────

describe("the field list", () => {
  it("covers every field id and names no lever twice", () => {
    expect(BAR_FIELD_IDS.length).toBe(BAR_CHART_FIELDS.length);
    expect(new Set(BAR_FIELD_IDS).size).toBe(BAR_FIELD_IDS.length);
  });

  it("puts every field in a group that exists", () => {
    const groups = new Set(BAR_CHART_GROUPS.map((group) => group.id));
    for (const field of BAR_CHART_FIELDS) {
      expect(groups.has(field.group)).toBe(true);
    }
  });

  it("gives every field a default the control can open on", () => {
    for (const field of BAR_CHART_FIELDS) {
      expect(field.default === undefined).toBe(false);
    }
  });

  it("gives every choice options with words on them", () => {
    for (const field of BAR_CHART_FIELDS) {
      if (field.kind !== "choice") continue;
      expect(field.options.length).toBeGreaterThan(1);
      for (const option of field.options) {
        expect(option.label.length).toBeGreaterThan(0);
        expect(option.value.length).toBeGreaterThan(0);
        expect(hasCitation(option.label)).toBe(false);
      }
      expect(new Set(field.options.map((option) => option.value)).size).toBe(
        field.options.length,
      );
    }
  });

  it("keeps the source out of the reader's face", () => {
    for (const field of BAR_CHART_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
    }
    for (const group of BAR_CHART_GROUPS) {
      expect(hasCitation(group.title)).toBe(false);
    }
    for (const source of BAR_CHART_CONFIG.data ?? []) {
      expect(hasCitation(source.label)).toBe(false);
      if (source.note) expect(hasCitation(source.note)).toBe(false);
    }
    for (const hint of [
      HINT_LEAD,
      HINT_STACK_SPLIT,
      HINT_STACK_SHARED,
      HINT_PERCENT,
      HINT_RED,
      HINT_LOADING,
    ]) {
      expect(hint.length).toBeGreaterThan(40);
      expect(hasCitation(hint)).toBe(false);
    }
  });

  it("prints no citation in the example file the code view writes", () => {
    const cases: Changes[] = [{}, { mode: "stack" }, { red: true, goal: true }];
    for (const changes of cases) {
      for (const line of printed(changes).split("\n")) {
        const comment = line.trim().replace(/^\/\/\s*/, "");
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

  it("lists three bindings", () => {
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
      expect(text).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|tabIndex|\.focus\(/);
    }
  });

  it("credits the legend for what the browser gives it", () => {
    expect(legendSource).toContain("aria-pressed={!e.hidden}");
    expect(legendSource).toContain("onClick={() => toggleSeries(e.id)}");
  });
});

// ── The claims about the renderer, from the renderer ────────────────────────

describe("the renderer claims", () => {
  it("names the accessible name the root actually computes", () => {
    expect(chartRoot).toContain('summary.title ?? ariaLabel ?? "Chart"');
  });

  it("keeps the crosshair line in the svg branch", () => {
    expect(chartRoot).toContain('strokeDasharray="3 3"');
    expect(chartRoot).toContain("<canvas");
  });

  it("says what the chart says when there is nothing to draw", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
  });

  it("credits the child that arms the pointer", () => {
    expect(hoverSource).toContain("declarative flag enabling pointer hover");
    expect(hoverSource).toContain("return null;");
  });

  it("says what a stacked bar really does with its band", () => {
    // The page's claim about `stackId` resting on the engine's groupCount, from the
    // engine and the series that read it.
    expect(barEngineSource).toContain("groupCount");
    expect(barSeriesSource).toContain("groupIndex");
    expect(barSeriesSource).toContain("segmentGap");
    expect(dataLabelsSource).toContain("seriesEndpoints");
  });

  it("sends out of the barrel the names the page points at", () => {
    const block = barrelSource.slice(barrelSource.indexOf("export type {"));
    const names = block.slice(0, block.indexOf("} from")).match(/^ {2}(\w+),$/gm) ?? [];
    expect(names.length).toBe(35);
    for (const name of [
      "ChartRootProps",
      "BarSeriesProps",
      "ChartHandle",
      "LegendProps",
      "XAxisProps",
      "YAxisProps",
      "TooltipProps",
      "DataLabelsProps",
      "ReferenceLineProps",
    ]) {
      expect(names).toContain(`  ${name},`);
    }
  });

  it("keeps every excerpt in the file it is quoted from", () => {
    for (const excerpt of [...BAR_EXCERPTS, ...BAR_RENDERER_EXCERPTS]) {
      const relative = excerpt.filename.replace(/^react\/src\/components\/chart\//, "");
      const source = read(`${CHART_DIR}/${relative}`);
      for (const line of excerpt.code.split("\n")) {
        const needle = line.trim();
        if (needle === "") continue;
        expect(source.split("\n").some((each) => each.trim() === needle)).toBe(true);
      }
    }
  });
});

// ── Unions the options must sit inside ───────────────────────────────────────

describe("the options sit inside the kit's unions", () => {
  const field = (id: string) => {
    const found = BAR_CHART_FIELDS.find((each) => each.id === id);
    if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
    return found;
  };

  it("layouts", () => {
    const union = barEngineSource.slice(
      barEngineSource.indexOf("export type BarMode"),
      barEngineSource.indexOf("export type BarOrientation"),
    );
    expect(union.length).toBeGreaterThan(20);
    for (const option of field("mode").options) {
      expect(union).toContain(`"${option.value}"`);
    }
  });

  it("entrances", () => {
    const union = typesSource.slice(
      typesSource.indexOf("export type ChartAnimationType"),
      typesSource.indexOf("export type ChartAnimation ="),
    );
    expect(union.length).toBeGreaterThan(20);
    for (const option of field("animType").options) {
      expect(union).toContain(`"${option.value}"`);
    }
  });

  it("easings, in the order the registry lists them", () => {
    const listed = [
      ...animationSource
        .slice(
          animationSource.indexOf("export const EASING_PRESETS"),
          animationSource.indexOf("] as const"),
        )
        .matchAll(/"(\w+)"/g),
    ].map((match) => match[1]);
    expect(listed.length).toBeGreaterThan(5);
    expect(field("easing").options.map((option) => option.value)).toEqual(listed);
  });

  it("loader kinds", () => {
    for (const option of field("loaderType").options) {
      expect(propsSource).toContain(`"${option.value}"`);
    }
  });

  it("legend positions", () => {
    for (const option of field("legend").options) {
      expect(propsSource).toContain(`"${option.value}"`);
    }
  });

  it("tooltip modes", () => {
    const modes = /export type TooltipMode = [^;]+;/.exec(propsSource)?.[0] ?? "";
    expect(modes.length).toBeGreaterThan(10);
    for (const option of field("tooltipMode").options) {
      expect(modes).toContain(`"${option.value}"`);
    }
  });

  it("value pills, which are the data labels' own positions", () => {
    const block = interfaceBlock("DataLabelsProps");
    const union = propsSource.slice(
      propsSource.indexOf("export type DataLabelPosition"),
      propsSource.indexOf("export interface DataLabelsProps"),
    );
    expect(block).toContain("position");
    expect(union.length).toBeGreaterThan(10);
    for (const option of field("labels").options) {
      expect(union).toContain(`"${option.value}"`);
    }
  });

  it("colours the series with names the theme resolves", () => {
    const table = themeSource.slice(
      themeSource.indexOf("TRUE_COLOR_HEX"),
      themeSource.indexOf("DEFAULT_SERIES_PALETTE"),
    );
    expect(table.length).toBeGreaterThan(40);
    for (const spec of BAR_SERIES) {
      expect(table).toContain(`${spec.color}:`);
    }
  });

  it("keeps the values control a lever, never a printed value", () => {
    const values = BAR_CHART_FIELDS.find((each) => each.id === "values");
    expect(values?.prop).toBe(null);
    // The control's words are the demo's, not the kit's: `popup` and `y-axis`
    // appear in no union. `both` belongs to the axis badges' own mode, not to the
    // card, whose modes the tooltip mode control offers under their real names.
    expect(propsSource).not.toContain('"popup"');
    expect(propsSource).not.toContain('"y-axis"');
    const badges = interfaceBlock("AxisBadgesProps");
    expect(badges).toContain('"both"');
  });
});

// ── Internationalization claims ──────────────────────────────────────────────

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
      // A local `const dir` and the candlestick's own `direction` prop are not
      // right-to-left handling; a `dir` attribute, a `"rtl"` string or a logical
      // property would be, and none of those exist in this tree.
      expect(text).not.toMatch(/(^|[^A-Za-z])dir\s*=\s*["']/);
      expect(text).not.toContain('"rtl"');
      expect(text).not.toContain("insetInline");
      expect(text).not.toContain("writingMode");
    }
  });

  it("owns the English it writes itself", () => {
    expect(scalesSource).toContain("MONTHS");
    expect(scalesSource).toContain("WEEKDAYS");
    expect(scalesSource).toContain("padStart(2, \"0\")");
    expect(scalesSource).toContain("k");
    for (const line of BAR_ENGLISH_ONLY) expect(line.length).toBeGreaterThan(10);
  });

  it("leaves the catalog to Gantt", () => {
    const values = Object.values(EN_KIT_CATALOG as Record<string, unknown>);
    const flat = JSON.stringify(values).toLowerCase();
    const chartHits = flat.split(",").filter((piece) => piece.includes("chart"));
    expect(chartHits.length).toBeGreaterThan(0);
    for (const hit of chartHits) expect(hit).toContain("gantt");
    expect(BAR_NEVER_IN_CATALOG).toContain("Gantt");
  });

  it("says which strings belong to the caller, and cites none of them", () => {
    for (const item of BAR_TRANSLATED_BY_CALLER) {
      expect(item.length).toBeGreaterThan(10);
      expect(hasCitation(item)).toBe(false);
    }
    for (const item of BAR_ENGLISH_ONLY) expect(hasCitation(item)).toBe(false);
    expect(pageSource).toContain("BAR_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("BAR_ENGLISH_ONLY");
  });
});

// ── The prop tables ──────────────────────────────────────────────────────────

/** Every prop name a row mentions: `Chart.YAxis · axis / domain / tickCount`. */
const namesOf = (name: string): string[] => {
  const tail = name.split(" · ").pop() ?? name;
  return tail
    .split("/")
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
};

describe("the prop tables", () => {
  const tables = [
    ["root", BAR_ROOT_TABLE],
    ["series", BAR_SERIES_TABLE],
    ["chrome", BAR_CHROME_TABLE],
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
        expect(String(row.description).length).toBeGreaterThan(10);
        expect(hasCitation(String(row.description))).toBe(false);
        expect(hasCitation(row.name)).toBe(false);
        if (row.default) expect(hasCitation(String(row.default))).toBe(false);
      }
    }
  });

  it("documents the props the snippet prints", () => {
    const documented = new Set(
      [...BAR_ROOT_TABLE, ...BAR_SERIES_TABLE, ...BAR_CHROME_TABLE].flatMap((row) =>
        namesOf(row.name),
      ),
    );
    for (const prop of [
      "height",
      "animation",
      "loading",
      "loaderType",
      "axes",
      "hoverDim",
      "ariaLabel",
      "data",
      "name",
      "color",
      "valueYField",
      "stackId",
      "cornerRadius",
      "segmentGap",
      "orientation",
      "tickCount",
      "grid",
      "gridDash",
      "gridOpacity",
      "axisLine",
      "position",
      "label",
    ]) {
      expect(documented.has(prop)).toBe(true);
    }
  });
});
