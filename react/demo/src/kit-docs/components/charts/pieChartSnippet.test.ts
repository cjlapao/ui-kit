/**
 * Guards for the Pie playground's Code view and for every claim the page makes.
 *
 * Three sources of truth, none of them memory: what `pieChartCode` really prints,
 * what the interfaces, the engine and the renderers really say under
 * `react/src/components/chart/`, and what the built-in catalog really contains. The
 * findings worth guarding are that the snippet never prints an attribute the
 * interface of the element it is printed on does not declare, that the rose ring the
 * engine computes is arced per tier while the ring on the stage is arced at the
 * ring's one outer radius, that the `<Chart.Hover>` child the snippet prints is never
 * mounted so its callback is never called, that the three keys in the keyboard table
 * are the only ones the chart can respond to because the chart tree has no key
 * handling at all, and that the percent signs, the empty state and the error line are
 * written by the kit in English with no dictionary and no `Intl` behind them.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  PIE_CHART_CONFIG,
  PIE_CHART_FIELDS,
  PIE_CHART_GROUPS,
  PIE_FIELD_IDS,
  PIE_LEVER_IDS,
  pieChartCode,
} from "./pieChartPlayground";
import {
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  DONUT_INNER,
  HINT_DONUT,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_NIGHT,
  HINT_PERCENT,
  HINT_PIE,
  HINT_VALUES,
  PEAK_WORD,
  PERCENT_FLOOR,
  PIE_CENTER_TABLE,
  PIE_ENGLISH_ONLY,
  PIE_EXCERPTS,
  PIE_NAME,
  PIE_NEVER_IN_CATALOG,
  PIE_ROOT_EXCERPTS,
  PIE_ROOT_TABLE,
  PIE_SERIES_TABLE,
  PIE_TIERS,
  PIE_TRANSLATED_BY_CALLER,
  SUBTITLE_CANVAS,
  SUBTITLE_SVG,
  pieTotal,
} from "./pieChartFixture";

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
const badgesSource = chartFile("react/features/AxisBadges.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const pieCenterSource = chartFile("react/features/PieCenter.tsx");
const pieSeriesSource = chartFile("react/series/PieSeries.tsx");
const pieEngineSource = chartFile("engine/series/pie.ts");
const seriesUtilsSource = chartFile("react/series-utils.ts");
const typesSource = chartFile("engine/types.ts");
const animationSource = chartFile("engine/animation.ts");
const themeSource = chartFile("engine/theme.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./PieChartPage.tsx");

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
  for (const field of PIE_CHART_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return pieChartCode({ state, data: {}, h: createEmitter(PIE_CHART_CONFIG, state) });
};

const countOf = (text: string, needle: string): number =>
  text.split(needle).length - 1;

/**
 * The attributes printed on one element, by tag. The tag is matched with a
 * boundary: `Chart.Pie` must not swallow the element `Chart.PieCenter` that is
 * printed a few lines below it.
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

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("hoists the five slices the ring is drawn from", () => {
    const code = printed();
    expect(code).toContain("const tiers = [");
    for (const tier of PIE_TIERS) {
      expect(code).toContain(`{ name: "${tier.name}", value: ${tier.value} },`);
    }
    expect(code).not.toContain("const tiers = const");
    expect(countOf(code, "data={tiers}")).toBe(1);
  });

  it("prints the numbers the fixture was built from, not a paraphrase", () => {
    const code = printed();
    for (const tier of PIE_TIERS) expect(code).toContain(`${tier.value}`);
    // The total belongs to the centre readout's own arithmetic, not to the snippet.
    expect(pieTotal()).toBe(1000);
  });

  it("draws one pie, named", () => {
    const code = printed();
    // The boundary matters: `<Chart.PieCenter` starts with the same characters.
    expect([...code.matchAll(/<Chart\.Pie(?=[\s/>])/g)].length).toBe(1);
    expect(code).toContain(`name="${PIE_NAME}"`);
    // No colour is asked for: the ring wears the theme's palette in tier order.
    expect(code).not.toContain("color=");
    expect(code).not.toContain("colors=");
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
  });

  it("keeps the hole in the donut and takes it out of the pie", () => {
    expect(printed()).toContain(`innerRadius={${DONUT_INNER}}`);
    const solid = printed({ cutout: "0" });
    expect(solid).not.toContain("innerRadius");
  });

  it("sizes the ring only when the ring is not the whole plot", () => {
    expect(printed()).not.toContain("outerRadius");
    expect(printed({ ring: "0.8" })).toContain("outerRadius={0.8}");
    expect(printed({ ring: "0.65" })).toContain("outerRadius={0.65}");
  });

  it("prints the slice gap and the corner radius only when they are asked for", () => {
    expect(printed()).not.toContain("padAngle");
    expect(printed()).not.toContain("cornerRadius");
    const shaped = printed({ gap: "0.02", corner: "6" });
    expect(shaped).toContain("padAngle={0.02}");
    expect(shaped).toContain("cornerRadius={6}");
  });

  it("leaves the full circle alone and prints the two arc props together", () => {
    expect(printed()).not.toContain("startAngle");
    expect(printed()).not.toContain("sweepAngle");
    const threeQuarters = printed({ sweep: "270" });
    expect(threeQuarters).toContain("startAngle={Math.PI / 4}");
    expect(threeQuarters).toContain("sweepAngle={Math.PI * 1.5}");
    const half = printed({ sweep: "180" });
    expect(half).toContain("startAngle={(Math.PI * 3) / 2}");
    expect(half).toContain("sweepAngle={Math.PI}");
    // One prop per line, like every other attribute of a broken element.
    const lines = half.split("\n");
    expect(lines.some((line) => line.trim() === "startAngle={(Math.PI * 3) / 2}")).toBe(true);
    expect(lines.some((line) => line.trim() === "sweepAngle={Math.PI}")).toBe(true);
  });

  it("arms the pointer whatever the values control says", () => {
    for (const values of ["popup", "y-axis", "both"]) {
      expect(printed({ values })).toContain("<Chart.Hover");
    }
  });

  it("prints the tooltip for the popup and not for the axis", () => {
    expect(printed()).toContain("<Chart.Tooltip />");
    expect(printed({ values: "y-axis" })).not.toContain("<Chart.Tooltip");
    expect(printed({ values: "both" })).toContain("<Chart.Tooltip");
  });

  it("prints the tooltip mode only when it is not the shared one", () => {
    expect(printed()).not.toContain("mode=");
    expect(printed({ tooltipMode: "follow" })).toContain('<Chart.Tooltip mode="follow"');
    expect(printed({ tooltipMode: "crosshair" })).toContain(
      '<Chart.Tooltip mode="crosshair"',
    );
  });

  it("prints the badges and the pills with the values that ask for them", () => {
    for (const state of [{}, { values: "popup" }] as Changes[]) {
      expect(printed(state)).not.toContain("<Chart.AxisBadges");
      expect(printed(state)).not.toContain("<Chart.DataLabels");
    }
    const axis = printed({ values: "y-axis" });
    expect(axis).toContain("<Chart.AxisBadges />");
    expect(axis).toContain('<Chart.DataLabels position="all" />');
    const both = printed({ values: "both" });
    expect(both).toContain("<Chart.AxisBadges />");
    expect(both).toContain('<Chart.DataLabels position="all" />');
  });

  it("prints the dimming only when there is something to dim", () => {
    expect(printed()).not.toContain("hoverDim");
    expect(printed({ hoverDim: "0.7" })).toContain("hoverDim={0.7}");
  });

  it("prints the centre readout only while there is a hole to put it in", () => {
    const donut = printed();
    expect(donut).toContain("<Chart.PieCenter");
    expect(donut).toContain(`title="${CENTER_TITLE}"`);
    expect(donut).toContain(`subtitle="${CENTER_SUBTITLE}"`);
    expect(printed({ center: false })).not.toContain("<Chart.PieCenter");
    expect(printed({ cutout: "0" })).not.toContain("<Chart.PieCenter");
  });

  it("prints the percent pills' switch only when it is off, and the floor only when it moves", () => {
    expect(printed()).not.toContain("showPercentLabels");
    expect(printed()).not.toContain("minPercentLabel");
    expect(printed({ percent: false })).toContain("showPercentLabels={false}");
    // With the pills off, the floor they would have obeyed is not printed either.
    const pillsOff = printed({ percent: false, minPercent: "10" });
    expect(pillsOff).not.toContain("minPercentLabel");
    expect(printed({ minPercent: "10" })).toContain("minPercentLabel={10}");
    expect(printed({ minPercent: "0" })).toContain("minPercentLabel={0}");
  });

  it("prints the rose props together, and the peak word once", () => {
    expect(printed()).not.toContain("nightingale");
    expect(printed()).not.toContain("peakLabel");
    expect(printed()).not.toContain("showLabels");
    const rose = printed({ night: true, nightTicks: true, peak: PEAK_WORD });
    expect(rose).toContain("nightingale\n");
    expect(rose).toContain("nightingaleTicks");
    expect(countOf(rose, `peakLabel="${PEAK_WORD}"`)).toBe(1);
    // Rose mode does bring the outside labels with it, but that is the kit's doing in
    // the descriptor builder, not something the controls add: the `Outside labels`
    // control prints `showLabels` on its own, and on its own only.
    expect(printed({ night: true })).not.toContain("showLabels");
    expect(seriesUtilsSource).toContain(
      "pieShowLabels: pp.showLabels ?? pp.nightingale ?? false",
    );
    expect(printed({ outside: true })).toContain("showLabels");
  });

  it("prints the legend's position only when it leaves the top", () => {
    expect(printed()).toContain("<Chart.Legend />");
    expect(printed()).not.toContain("position=");
    expect(printed({ legend: "bottom" })).toContain('<Chart.Legend position="bottom" />');
  });

  it("prints the loader kind only while something is loading", () => {
    expect(printed()).not.toContain("loading");
    expect(printed()).not.toContain("loaderType");
    const skeleton = printed({ loading: true });
    expect(skeleton).toContain("<Chart.Svg loading");
    expect(skeleton).not.toContain("loaderType");
    const spinner = printed({ loading: true, loaderType: "spinner" });
    expect(spinner).toContain('loaderType="spinner"');
    expect(printed({ loading: true, loaderType: "progress" })).toContain(
      'loaderType="progress"',
    );
  });

  it("prints an entrance only when the stage would pass one", () => {
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    const object = printed({
      animate: true,
      animType: "radial",
      easing: "linear",
      duration: 2000,
    });
    expect(object).toContain('type: "radial"');
    expect(object).toContain('easing: "linear"');
    expect(object).toContain("duration: 2000");
    expect(object).not.toContain("animation={false}");
  });

  it("prints a height that is not the kit's own, and none at the kit's own", () => {
    expect(printed()).toContain("height={380}");
    expect(printed({ height: 400 })).not.toContain("height");
  });

  it("wraps the chart the way a page would", () => {
    const code = printed();
    expect(code).toContain("export default function Demo()");
    expect(code).toContain('<div className="w-full max-w-4xl">');
    expect(countOf(code, "</Chart.Svg>")).toBe(1);
  });

  it("keeps the fixture's numbers to themselves", () => {
    const body = printed().replace(/const tiers = \[[\s\S]*?\];/, "");
    expect(/\d{4,}/.test(body)).toBe(false);
  });
});

// ── What the snippet leaves out, and why ─────────────────────────────────────

describe("the levers and the defaults", () => {
  it("never prints a lever as an attribute", () => {
    const cases: Changes[] = [
      {},
      { renderer: "canvas" },
      { values: "y-axis" },
      { values: "both" },
      { sweep: "180" },
      { center: false },
      { legend: "bottom" },
      { animate: false },
    ];
    const levers = new Set(PIE_LEVER_IDS);
    for (const id of ["renderer", "values", "sweep", "center", "legend", "animate"]) {
      expect(levers.has(id)).toBe(true);
    }
    for (const changes of cases) {
      for (const attribute of allAttributes(printed(changes))) {
        expect(levers.has(attribute)).toBe(false);
      }
    }
  });

  it("keeps the motion words out of the attribute list", () => {
    const object = printed({
      animate: true,
      animType: "radial",
      easing: "linear",
      duration: 2000,
    });
    // The three motion controls are levers: their words travel inside the one
    // `animation` object, and none of them becomes an attribute of its own.
    const attributes = allAttributes(object);
    expect(attributes).toContain("animation");
    expect(attributes).not.toContain("animType");
    expect(attributes).not.toContain("easing");
    expect(attributes).not.toContain("duration");
  });

  it("omits the props the stage leaves at their defaults", () => {
    const code = printed();
    for (const prop of [
      "outerRadius",
      "padAngle",
      "cornerRadius",
      "startAngle",
      "sweepAngle",
      "minPercentLabel",
      "showPercentLabels",
      "nightingale",
      "nightingaleTicks",
      "nightingaleBands",
      "peakLabel",
      "showLabels",
      "hoverDim",
      "loaderType",
      "loading",
      "animation",
      "valueField",
      "categoryField",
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
    // The stage sets `ariaLabel` beside its title so that a chart printed without a
    // title still has a name; the Code view leaves the prop out, which is what the
    // page says it does, and what the root's own precedence makes of the two.
    expect(printed()).not.toContain("ariaLabel");
    expect(read("./PieChartPlayground.tsx")).toContain('ariaLabel="Playground chart"');
  });
});

// ── Every printed prop is a real prop ────────────────────────────────────────

describe("every printed attribute is one the element declares", () => {
  const elements: [string, string][] = [
    ["Chart.Svg", "ChartRootProps"],
    ["Chart.Canvas", "ChartRootProps"],
    ["Chart.Title", "TitleProps"],
    ["Chart.Pie", "PieSeriesProps"],
    ["Chart.Legend", "LegendProps"],
    ["Chart.Tooltip", "TooltipProps"],
    ["Chart.AxisBadges", "AxisBadgesProps"],
    ["Chart.DataLabels", "DataLabelsProps"],
    ["Chart.PieCenter", "PieCenterProps"],
    ["Chart.Hover", "HoverProps"],
  ];

  const cases: Changes[] = [
    {},
    { renderer: "canvas" },
    { cutout: "0" },
    { cutout: "0.75", ring: "0.8", gap: "0.02", corner: "6" },
    { sweep: "270" },
    { sweep: "180" },
    { values: "y-axis" },
    { values: "both" },
    { tooltipMode: "follow" },
    { tooltipMode: "crosshair" },
    { hoverDim: "0.4" },
    { loading: true, loaderType: "spinner" },
    { percent: false, minPercent: "10" },
    { night: true, nightTicks: true, peak: PEAK_WORD },
    { outside: true },
    { legend: "bottom" },
    { animate: true, animType: "radial", easing: "linear", duration: 2000 },
    { center: false },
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

  it("declares the props the pie series actually reads", () => {
    const declared = membersOf("PieSeriesProps");
    for (const prop of [
      "data",
      "name",
      "color",
      "colors",
      "valueField",
      "categoryField",
      "innerRadius",
      "outerRadius",
      "padAngle",
      "cornerRadius",
      "startAngle",
      "sweepAngle",
      "showPercentLabels",
      "minPercentLabel",
      "nightingale",
      "nightingaleTicks",
      "nightingaleBands",
      "peakLabel",
      "showLabels",
      "animation",
      "children",
    ]) {
      expect([...declared]).toContain(prop);
    }
  });

  it("declares the props the root and the overlays are printed with", () => {
    const root = membersOf("ChartRootProps");
    for (const prop of ["height", "animation", "loading", "loaderType", "hoverDim", "ariaLabel"]) {
      expect([...root]).toContain(prop);
    }
    const centre = membersOf("PieCenterProps");
    for (const prop of ["title", "value", "subtitle", "valueFormatter", "hoverSubtitle", "render"]) {
      expect([...centre]).toContain(prop);
    }
    expect([...membersOf("HoverProps")]).toContain("onHover");
    expect([...membersOf("LegendProps")]).toContain("position");
    expect([...membersOf("DataLabelsProps")]).toContain("position");
    expect([...membersOf("TooltipProps")]).toContain("mode");
  });

  it("keeps the centre's own props off the pie and the pie's off the centre", () => {
    const pie = attributesOf(printed({ night: true, peak: PEAK_WORD }), "Chart.Pie");
    const centre = attributesOf(printed(), "Chart.PieCenter");
    expect(pie).not.toContain("hoverSubtitle");
    expect(pie).not.toContain("valueFormatter");
    expect(centre).not.toContain("nightingale");
    expect(centre).not.toContain("peakLabel");
  });

  it("keeps the peak word to one attribute, whatever the controls say", () => {
    // The peak word used to be printed by the field list and again by the code
    // function, which put `peakLabel="PEAK"` on the element twice.
    const rose = printed({ night: true, nightTicks: true, peak: PEAK_WORD });
    expect(countOf(rose, "peakLabel=")).toBe(1);
    expect(attributesOf(rose, "Chart.Pie").filter((name) => name === "peakLabel")).toEqual([
      "peakLabel",
    ]);
  });

  it("does not print the props the stage never reaches for", () => {
    const cases: Changes[] = [{}, { night: true, peak: PEAK_WORD }, { values: "both" }];
    for (const changes of cases) {
      const code = printed(changes);
      // `valueField` and `categoryField` are how a pie reads rows by name; the demo's
      // rows are already shaped `name`/`value`, which are the kit's own defaults.
      expect(code).not.toContain("valueField");
      expect(code).not.toContain("categoryField");
      expect(code).not.toContain("nightingaleBands");
      expect(code).not.toContain("sync=");
      expect(code).not.toContain("error=");
    }
  });
});

// ── The config itself ────────────────────────────────────────────────────────

describe("the field list", () => {
  it("covers every field id and names no lever twice", () => {
    expect(PIE_FIELD_IDS.length).toBe(PIE_CHART_FIELDS.length);
    expect(new Set(PIE_FIELD_IDS).size).toBe(PIE_FIELD_IDS.length);
    expect(new Set(PIE_LEVER_IDS).size).toBe(PIE_LEVER_IDS.length);
    for (const id of PIE_LEVER_IDS) expect(PIE_FIELD_IDS).toContain(id);
  });

  it("puts every field in a group that exists", () => {
    const groups = new Set(PIE_CHART_GROUPS.map((group) => group.id));
    for (const field of PIE_CHART_FIELDS) {
      expect(groups.has(field.group)).toBe(true);
    }
  });

  it("gives every field a default the control can open on", () => {
    for (const field of PIE_CHART_FIELDS) {
      expect(field.default === undefined).toBe(false);
    }
  });

  it("gives every choice options with words on them", () => {
    for (const field of PIE_CHART_FIELDS) {
      if (field.kind !== "choice") continue;
      expect(field.options.length).toBeGreaterThan(1);
      for (const option of field.options) {
        expect(option.label.length).toBeGreaterThan(0);
        expect(hasCitation(option.label)).toBe(false);
      }
      expect(new Set(field.options.map((option) => option.value)).size).toBe(
        field.options.length,
      );
    }
  });

  it("keeps the source out of the reader's face", () => {
    for (const field of PIE_CHART_FIELDS) {
      expect(hasCitation(field.label)).toBe(false);
    }
    for (const group of PIE_CHART_GROUPS) {
      expect(hasCitation(group.title)).toBe(false);
    }
    for (const source of PIE_CHART_CONFIG.data ?? []) {
      expect(hasCitation(source.label)).toBe(false);
      if (source.note) expect(hasCitation(source.note)).toBe(false);
    }
    for (const hint of [
      HINT_LEAD,
      HINT_DONUT,
      HINT_PIE,
      HINT_NIGHT,
      HINT_PERCENT,
      HINT_LEGEND,
      HINT_VALUES,
      HINT_LOADING,
    ]) {
      expect(hint.length).toBeGreaterThan(40);
      expect(hasCitation(hint)).toBe(false);
    }
  });

  it("prints no citation in the example file the code view writes", () => {
    const cases: Changes[] = [{}, { cutout: "0" }, { night: true, peak: PEAK_WORD }];
    for (const changes of cases) {
      for (const comment of printedComments(printed(changes))) {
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

  it("says what the chart says when there is nothing to draw", () => {
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
  });

  it("keeps the canvas a canvas and the svg an svg", () => {
    expect(chartRoot).toContain("<canvas");
    expect(chartRoot).toContain("<svg");
  });

  it("credits the child that arms the pointer, and says it never mounts", () => {
    // The stage prints `<Chart.Hover />` because the root reads the child's
    // presence; the child itself renders nothing and is kept out of every layer,
    // so the effect that would call `onHover` belongs to a component that mounts
    // nowhere. Both halves of that claim come from the two files.
    expect(hoverSource).toContain("declarative flag enabling pointer hover");
    expect(hoverSource).toContain("return null;");
    expect(hoverSource).toContain("onHover");
    expect(chartRoot).toContain("Hover renders null");
    expect(chartRoot).toContain("reg?.Hover");
  });

  it("says where the wedges on the stage are built, and where the stepped ones are", () => {
    // The reveal builder arcs at the ring's single outer radius; the stepped
    // per-tier paths belong to the engine and to the two entrances that read them.
    const sweep = pieSeriesSource.slice(
      pieSeriesSource.indexOf("function sweepPaths"),
      pieSeriesSource.indexOf("function radialPaths"),
    );
    expect(sweep.length).toBeGreaterThan(40);
    expect(sweep).toContain("geometry.outerRadius");
    expect(sweep).toContain("geometry.innerRadius");
    expect(sweep).not.toContain("sliceRadius");
    const radial = pieSeriesSource.slice(
      pieSeriesSource.indexOf("function radialPaths"),
      pieSeriesSource.indexOf("function sliceRevealFractions"),
    );
    expect(radial).toContain("geometry.slices.map");
    expect(radial).toContain("sl.path");
    expect(pieEngineSource).toContain("sliceRadius");
  });

  it("says how the percent pills are rounded, from the line that rounds them", () => {
    expect(pieSeriesSource).toContain("v >= 10 ? String(Math.round(v))");
    expect(pieSeriesSource).toContain('String(Math.round(v * 10) / 10)');
    expect(pieSeriesSource).toContain('+ "%"');
  });

  it("says how the series reads its own props, which is not directly", () => {
    // A pie's props become descriptor fields once, in the series-utils builder, and
    // the series reads those: the floor and the peak word arrive under a `pie`
    // prefix, and the floor's default is written twice — once per hop.
    expect(seriesUtilsSource).toContain("pieMinPercentLabel: pp.minPercentLabel ?? 5");
    expect(seriesUtilsSource).toContain("piePeakLabel: pp.peakLabel,");
    expect(pieSeriesSource).toContain("d.pieMinPercentLabel ?? 5");
    expect(pieSeriesSource).toContain("d?.piePeakLabel");
  });

  it("says which slices the pills are drawn for, and who draws nothing on a pie", () => {
    expect(dataLabelsSource).toContain('position === "all"');
    expect(dataLabelsSource).toContain(">= 0.06");
    expect(badgesSource).toContain("if (!xScale || !yScale) return null;");
  });

  it("says what the centre reads while the pointer is on the ring", () => {
    expect(pieCenterSource).toContain("% of total");
    expect(pieCenterSource).toContain("props.hoverSubtitle");
    expect(pieCenterSource).toContain('pointerEvents: "none"');
  });

  it("says how a rose slice is hit, from the hit test itself", () => {
    // A petal is a wedge of the ring: its angle, not its radius, decides who is
    // under the pointer, which is why the fractions come from the count.
    expect(chartRoot).toContain("1 / values.length");
    expect(chartRoot).toContain("pieNightingale");
  });

  it("dresses the ring in colours the theme really holds", () => {
    const start = themeSource.indexOf("DEFAULT_SERIES_PALETTE");
    // The declaration reads `: string[] = [`, so the closing bracket is searched for
    // after the assignment sign rather than after the name.
    const palette = themeSource.slice(
      start,
      themeSource.indexOf("]", themeSource.indexOf("=", start)),
    );
    expect(palette.length).toBeGreaterThan(40);
    for (const hex of ["#8b5cf6", "#60a5fa", "#34d399", "#f87171", "#fbbf24"]) {
      expect(palette).toContain(hex);
    }
  });

  it("sends out of the barrel the names the page points at", () => {
    const block = barrelSource.slice(barrelSource.indexOf("export type {"));
    const names = block.slice(0, block.indexOf("} from")).match(/^ {2}(\w+),$/gm) ?? [];
    expect(names.length).toBe(35);
    for (const name of [
      "ChartRootProps",
      "PieSeriesProps",
      "PieCenterProps",
      "ChartHandle",
      "LegendProps",
      "TooltipProps",
      "AxisBadgesProps",
      "DataLabelsProps",
      "HoverProps",
      "TitleProps",
    ]) {
      expect(names).toContain(`  ${name},`);
    }
  });

  it("keeps every excerpt in the file it is quoted from", () => {
    for (const excerpt of [...PIE_EXCERPTS, ...PIE_ROOT_EXCERPTS]) {
      const relative = excerpt.filename.replace(/^react\/src\/components\/chart\//, "");
      const source = read(`${CHART_DIR}/${relative}`);
      for (const line of excerpt.code.split("\n")) {
        const needle = line.replace(/^··\s*/, "").trim();
        if (needle === "") continue;
        expect(source.split("\n").some((each) => each.trim() === needle)).toBe(true);
      }
    }
  });
});

// ── Unions the options must sit inside ───────────────────────────────────────

describe("the options sit inside the kit's unions", () => {
  const field = (id: string) => {
    const found = PIE_CHART_FIELDS.find((each) => each.id === id);
    if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
    return found;
  };

  it("entrances, which a pie reads by name", () => {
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
    const block = interfaceBlock("LegendProps");
    expect(block).toContain("position?");
    for (const option of field("legend").options) {
      expect(block).toContain(`"${option.value}"`);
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
    const union = /export type DataLabelPosition = [^;]+;/.exec(propsSource)?.[0] ?? "";
    expect(union).toContain('"all"');
    expect(union).toContain('"none"');
  });

  it("keeps the arc control a lever over two real props", () => {
    const sweep = PIE_CHART_FIELDS.find((each) => each.id === "sweep");
    expect(sweep?.prop).toBe(null);
    expect(printed({ sweep: "270" })).not.toContain("sweep=");
    expect(propsSource).toContain("startAngle?");
    expect(propsSource).toContain("sweepAngle?");
  });

  it("keeps the cutout, the ring, the gap and the corner numbers, not words", () => {
    for (const id of ["cutout", "ring", "gap", "corner", "height", "duration"]) {
      const found = PIE_CHART_FIELDS.find((each) => each.id === id);
      expect(found === undefined).toBe(false);
      expect(["number", "choice"]).toContain(found!.kind);
    }
    expect(interfaceBlock("PieSeriesProps")).toContain("innerRadius?");
    expect(interfaceBlock("PieSeriesProps")).toContain("outerRadius?");
    expect(interfaceBlock("PieSeriesProps")).toContain("padAngle?");
    expect(interfaceBlock("PieSeriesProps")).toContain("cornerRadius?");
  });

  it("keeps the percent floor a number the engine compares against", () => {
    const floor = field("minPercent");
    expect(floor.valueType).toBe("number");
    expect(interfaceBlock("PieSeriesProps")).toContain("minPercentLabel?");
    expect(seriesUtilsSource).toContain("pieMinPercentLabel: pp.minPercentLabel ?? 5");
    expect(PERCENT_FLOOR).toBe("5");
  });

  it("keeps the centre and the legend levers off the pie", () => {
    const centre = PIE_CHART_FIELDS.find((each) => each.id === "center");
    const legend = PIE_CHART_FIELDS.find((each) => each.id === "legend");
    expect(centre?.prop).toBe(null);
    expect(legend?.prop).toBe(null);
    expect(interfaceBlock("PieCenterProps")).toContain("title?");
    expect(interfaceBlock("LegendProps")).toContain("orientation?");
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
    expect(pieCenterSource).toContain("% of total");
    expect(pieSeriesSource).toContain('+ "%"');
    expect(chartRoot).toContain("No data");
    expect(chartRoot).toContain("Chart failed to render");
    for (const line of PIE_ENGLISH_ONLY) expect(line.length).toBeGreaterThan(10);
  });

  it("has no pie words in the catalog to point at", () => {
    const flat = JSON.stringify(EN_KIT_CATALOG).toLowerCase();
    expect(flat).not.toMatch(/\bdonut\b/);
    expect(flat).not.toMatch(/\bpie\b/);
    expect(PIE_NEVER_IN_CATALOG).toContain("pie");
    expect(PIE_NEVER_IN_CATALOG).toContain("catalog");
    expect(hasCitation(PIE_NEVER_IN_CATALOG)).toBe(false);
  });

  it("says which strings belong to the caller, and cites none of them", () => {
    for (const item of PIE_TRANSLATED_BY_CALLER) {
      expect(item.length).toBeGreaterThan(10);
      expect(hasCitation(item)).toBe(false);
    }
    for (const item of PIE_ENGLISH_ONLY) expect(hasCitation(item)).toBe(false);
    expect(pageSource).toContain("PIE_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("PIE_ENGLISH_ONLY");
  });
});

// ── The prop tables ──────────────────────────────────────────────────────────

/** Every prop name a row mentions: `Chart.PieCenter · value` → `value`. */
const namesOf = (name: string): string[] => {
  const tail = name.split(" · ").pop() ?? name;
  return tail
    .split("/")
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && !token.startsWith("Chart."));
};

describe("the prop tables", () => {
  const tables = [
    ["root", PIE_ROOT_TABLE],
    ["series", PIE_SERIES_TABLE],
    ["overlays", PIE_CENTER_TABLE],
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
      [...PIE_ROOT_TABLE, ...PIE_SERIES_TABLE, ...PIE_CENTER_TABLE].flatMap((row) =>
        namesOf(row.name),
      ),
    );
    for (const prop of [
      "height",
      "animation",
      "loading",
      "loaderType",
      "hoverDim",
      "ariaLabel",
      "data",
      "name",
      "innerRadius",
      "outerRadius",
      "padAngle",
      "cornerRadius",
      "startAngle",
      "sweepAngle",
      "showPercentLabels",
      "minPercentLabel",
      "nightingale",
      "nightingaleTicks",
      "peakLabel",
      "showLabels",
      "position",
      "mode",
      "title",
      "subtitle",
    ]) {
      expect(documented.has(prop)).toBe(true);
    }
  });

  it("keeps the two tables the page shows apart", () => {
    const seriesNames = new Set(PIE_SERIES_TABLE.flatMap((row) => namesOf(row.name)));
    const centreNames = new Set(PIE_CENTER_TABLE.flatMap((row) => namesOf(row.name)));
    expect(seriesNames.has("innerRadius")).toBe(true);
    expect(seriesNames.has("nightingale")).toBe(true);
    expect(centreNames.has("hoverSubtitle")).toBe(true);
    expect(centreNames.has("innerRadius")).toBe(false);
    expect(seriesNames.has("hoverSubtitle")).toBe(false);
  });
});
