/**
 * The Scatter & Bubble page's snippet tests. These read the kit's own source from disk and the
 * playground's printer, and hold the page to both: every attribute the Code view prints is one the kit
 * declares, and the ones the kit already assumes stay out; the rows print as they were handed, with the
 * dead values still in them, and only the clusters that exist get a series; the rule prints as the one
 * element the reader chose, with a dash array the kit can actually parse; the guest bar keeps the colour
 * the picture has rather than the palette slot it would have been given; the duplicate cluster is called
 * what the stage calls it; every row of the three prop tables is a member of the interface it claims and
 * carries the default the kit really applies; every quoted line is byte-identical to the file it says it
 * came from; the three rows of the keyboard table are the only three the chart can answer, because the
 * chart tree has no key handling at all; and the words the kit writes itself are English with no
 * dictionary behind them, the loading word excepted, which belongs to a component three levels up.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  SCATTER_CONFIG,
  SCATTER_FIELDS,
  SCATTER_FIELD_IDS,
  SCATTER_FILENAME,
  SCATTER_GROUPS,
  SCATTER_LEVER_IDS,
  animTypeOf,
  animateOf,
  ariaLabelOf,
  axesOnOf,
  borderOf,
  brightenOf,
  bubbleOnOf,
  cardOnOf,
  cardRowsOf,
  clusterColourOf,
  colourModeOf,
  durationOf,
  easingOf,
  fillOf,
  guestOf,
  heightOf,
  hitRadiusOf,
  hoverDimOf,
  hoverFillOf,
  hoverMultiplierOf,
  hoverOnOf,
  hoverSizeOf,
  legendOnOf,
  loaderTypeOf,
  loadingOf,
  markerOf,
  maxSizeOf,
  minSizeOf,
  nameOf,
  opacityOf,
  paintedClustersOf,
  rendererOf,
  replayKeyOf,
  rightAxisOnOf,
  rowsIdOf,
  ruleOf,
  sameOnOf,
  scatterCode,
  seriesClockOf,
  sizeFieldOf,
  tickWriterOf,
  titleOnOf,
  xFieldOf,
  xKindOf,
  xTicksOf,
  yFieldOf,
  yLogOnOf,
  yTicksOf,
} from "./scatterPlayground";
import {
  BROKEN_ROWS,
  CLUSTER_NAMES,
  EMPTY_TEXT,
  GUEST_BAR_COLOUR,
  GUEST_BAR_NAME,
  GUEST_BAR_ROWS,
  HINT_LEAD,
  HINT_LOG,
  HINT_WORDS,
  KIT_MAX_SIZE,
  KIT_MIN_SIZE,
  PALETTE,
  PALETTE_FIRST,
  PALETTE_SECOND,
  RULE_DASH,
  RULE_DASH_ARRAY,
  RULE_IDS,
  RULE_LABELS,
  ROW_SET_IDS,
  ROW_SET_LABELS,
  SAME_CLUSTER_NAME,
  SCATTER_ENGLISH_ONLY,
  SCATTER_ENGINE_EXCERPTS,
  SCATTER_FEATURE_TABLE,
  SCATTER_KEYBOARD,
  SCATTER_NEVER_IN_CATALOG,
  SCATTER_ROOT_EXCERPTS,
  SCATTER_ROOT_TABLE,
  SCATTER_SERIES_EXCERPTS,
  SCATTER_SERIES_TABLE,
  SCATTER_TRANSLATED_BY_CALLER,
  SHIPPED_COLOURS,
  SIZE_FIELD_IDS,
  SIZE_FIELD_LABELS,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  TOKEN_COLOUR,
  TOKEN_COLOUR_HEX,
  UNKNOWN_COLOUR,
  X_KIND_IDS,
  areaFaithfulness,
  clustersOf,
  expectedBandX,
  expectedLogX,
  expectedX,
  formatSI,
  fullDateOf,
  headerOfNumber,
  plottableRows,
  radiusOf,
  rowsLiteral,
} from "./scatterFixture";

// ── Reading the kit ──────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

/**
 * `new URL("../../…", import.meta.url)` written inline is rewritten by Vite in a test, so the directory
 * is asked for through a function whose argument the bundler cannot fold into a literal.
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

const propsSource = chartFile("react/props.ts");
const seriesSource = chartFile("react/series/ScatterSeries.tsx");
const lineSource = chartFile("react/series/LineSeries.tsx");
const utilsSource = chartFile("react/series-utils.ts");
const chartRootSource = chartFile("react/ChartRoot.tsx");
const legendSource = chartFile("react/features/Legend.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const themeSource = chartFile("engine/theme.ts");
const scalesSource = chartFile("engine/scales.ts");
const engineSource = chartFile("engine/series/scatter.ts");
const barrelSource = chartFile("index.ts");
const spinnerSource = read("../../../../../../react/src/components/Spinner.tsx");
const enCatalogSource = read("../../../../../../common/i18n/builtIn/en.ts");
const deCatalogSource = read("../../../../../../common/i18n/builtIn/de.ts");
const panelSource = read("../../shared/PlaygroundPanel.tsx");
const pageSource = read("./ScatterChartPage.tsx");
const stageSource = read("./ScatterChartPlayground.tsx");
const fixtureSource = read("./scatterFixture.ts");
const playgroundSource = read("./scatterPlayground.ts");
const riskSource = read("./examples/ScatterRiskPortfolio.tsx");
const mooreSource = read("./examples/ScatterMoore.tsx");
const roiSource = read("./examples/ScatterRoi.tsx");
const techSource = read("./examples/ScatterTech.tsx");

/** The declared members of one interface, up to the next top-level export. */
const interfaceBlock = (name: string): string => {
  const head = `export interface ${name}`;
  const start = propsSource.indexOf(head);
  if (start < 0) throw new Error(`no interface ${name}`);
  const rest = propsSource.slice(start + head.length);
  const end = rest.search(/\n(?:export|\/\/ ──)/);
  return end < 0 ? rest : rest.slice(0, end);
};

const membersOf = (name: string): Set<string> =>
  new Set([...interfaceBlock(name).matchAll(/^ {2}(\w+)\??[:?(]/gm)].map((m) => m[1]));

const countOf = (haystack: string, needle: string): number =>
  haystack.split(needle).length - 1;

const flat = (source: string): string => source.replace(/\s+/g, " ");

/**
 * The parser the repo builds with, asked only whether the printed snippet is legal. Nothing is
 * resolved or emitted: a snippet that will not parse is a snippet a reader cannot paste.
 */
const parseErrors = (code: string): string[] => {
  const { diagnostics } = ts.transpileModule(code, {
    compilerOptions: {
      jsx: ts.JsxEmit.Preserve,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      noResolve: true,
    },
    reportDiagnostics: true,
  });
  return (diagnostics ?? [])
    .filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error)
    .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, " "));
};

// ── Printing ─────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const fieldOf = (id: string) => {
  const found = SCATTER_FIELDS.find((each) => each.id === id);
  if (!found) throw new Error(`no field "${id}"`);
  return found;
};

const choiceOf = (id: string) => {
  const found = fieldOf(id);
  if (found.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  return found;
};

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of SCATTER_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return scatterCode({ state, data: {}, h: createEmitter(SCATTER_CONFIG, state) });
};

const commentsOf = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

/** One entry per hoisted list, as the panel's data sources describe them. */
const dataSourceNotes = (): { name: string; label: string; note?: string }[] =>
  (SCATTER_CONFIG.data ?? []).map((source) => ({
    name: String(source.id),
    label: String(source.label),
    note: source.note === undefined ? undefined : String(source.note),
  }));

/**
 * The attributes of every element the printer emitted, with the values taken out first so that a word
 * inside a quoted string cannot be mistaken for an attribute name.
 */
const tagAttrs = (code: string): { tag: string; attrs: string[] }[] => {
  const out: { tag: string; attrs: string[] }[] = [];
  for (const match of code.matchAll(
    /<Chart\.(\w+)((?:[^>"']|\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|"[^"]*")*)>/g,
  )) {
    const body = match[2]
      .replace(/="[^"]*"/g, "=")
      .replace(/=\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, "=");
    const attrs = [...body.matchAll(/([A-Za-z]\w*)(?==)|(?<=\s)([A-Za-z]\w*)(?=\s|$)/g)]
      .map((each) => each[1] ?? each[2] ?? "")
      .filter((each) => each.length > 0);
    out.push({ tag: match[1], attrs });
  }
  return out;
};

const TAG_INTERFACES: Record<string, string[]> = {
  Svg: ["ChartRootProps"],
  Canvas: ["ChartRootProps"],
  Scatter: ["ScatterSeriesProps"],
  Bar: ["BarSeriesProps"],
  Title: ["TitleProps"],
  Legend: ["LegendProps"],
  XAxis: ["XAxisProps"],
  YAxis: ["YAxisProps"],
  Hover: ["HoverProps"],
  Tooltip: ["TooltipProps"],
  ReferenceLine: ["ReferenceLineProps"],
  ReferenceBand: ["ReferenceBandProps"],
};

/** A different value of every kind, so a sweep reaches every branch of the printer. */
const otherValueOf = (id: string): string | number | boolean => {
  const field = fieldOf(id);
  const value = defaultState()[id];
  if (field.kind === "toggle") return !(value as boolean);
  if (field.kind === "number") {
    const floor = field.min ?? 0;
    return Number(value) === floor ? (field.max ?? 10) : floor;
  }
  if (field.kind === "choice") {
    const values = (field.options ?? []).map((each) => each.value);
    const other = values.filter((each) => each !== value);
    return other[0] ?? values[0];
  }
  return `${String(value)}2`;
};

/** Every lever, every option of every choice and every row set, plus the shapes worth pinning. */
const sweep = (): Changes[] => {
  const cases: Changes[] = [
    {},
    { rule: "level" },
    { rule: "sloped" },
    { rule: "band" },
    { same: true },
    { same: true, minSize: 12, maxSize: 44, marker: "square" },
    { guest: "numbers" },
    { guest: "words" },
    { rightAxis: true },
    { rightAxis: true, tickWriter: "caller", cardRows: "caller" },
    { renderer: "canvas", loading: true, loaderType: "spinner", animate: false },
    { hover: false, card: false, legend: false, title: false, axes: false },
    { bubble: false, sizeField: "throughput" },
    { marker: "none" },
    { colour: "unknown" },
    { colour: "token" },
    { colour: "kit" },
    { name: "   " },
    { ariaLabel: "   " },
    { xType: "log", yLog: true },
    { xType: "time" },
    { xType: "words" },
  ];
  for (const id of SCATTER_LEVER_IDS) cases.push({ [id]: otherValueOf(id) });
  for (const field of SCATTER_FIELDS) {
    if (field.kind !== "choice") continue;
    for (const option of field.options ?? []) cases.push({ [field.id]: option.value });
  }
  for (const id of ROW_SET_IDS) cases.push({ rows: id });
  return cases;
};

// ── The printed snippet ──────────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    const imports = code.split("\n").filter((line) => line.startsWith("import "));
    expect(imports).toEqual(['import { Chart } from "@cjlapao/ui-kit";']);
    expect(countOf(code, 'from "react"')).toBe(0);
    expect(barrelSource).toContain("Svg: ChartSvg");
    expect(barrelSource).toContain("Canvas: ChartCanvas");
  });

  it("names the file the Code view shows after the bridge it stands for", () => {
    expect(SCATTER_FILENAME).toBe("SignalClusters.tsx");
    expect(stageSource).toContain("filename={SCATTER_FILENAME}");
    expect(stageSource).toContain("code={scatterCode}");
    expect(stageSource).toContain("preview={Stage}");
    expect(pageSource).toContain("<ScatterChartPlayground />");
  });

  it("hoists the clusters as lists and hands each series its own, never a literal", () => {
    const code = printed();
    expect(countOf(code, "const alpha = [")).toBe(1);
    expect(countOf(code, "const beta = [")).toBe(1);
    expect(countOf(code, "const gamma = [")).toBe(1);
    expect(code).toContain("data={alpha}");
    expect(code).toContain("data={beta}");
    expect(code).toContain("data={gamma}");
    expect(countOf(code, "<Chart.Scatter")).toBe(3);
    expect(code).not.toContain("data={[");
  });

  it("prints the rows as they were handed, dead values and all", () => {
    const broken = printed({ rows: "broken" });
    expect(broken).toContain("{ x: 26, y: undefined, size: 40 }");
    expect(broken).toContain("{ x: 38, y: 52, size: undefined }");
    expect(broken).toContain("{ x: 50, y: 44, size: 0 }");
    expect(broken).toContain("{ x: 62, y: 36, size: -12 }");
    expect(countOf(broken, "{ x:")).toBe(BROKEN_ROWS.length);
    // What the kit keeps is not what was handed over, and the page counts it the same way.
    expect(BROKEN_ROWS.length).toBe(6);
    expect(plottableRows(BROKEN_ROWS).length).toBe(5);
    expect(flat(pageSource)).toContain("cluster of six can paint five");

    const poisoned = printed({ rows: "poison" });
    expect(poisoned).toContain("{ x: Number.NaN, y: 60, size: 30 }");
    expect(countOf(poisoned, "{ x:")).toBe(BROKEN_ROWS.length + 1);

    const single = printed({ rows: "single" });
    expect(countOf(single, "<Chart.Scatter")).toBe(1);
    expect(countOf(single, "{ x:")).toBe(1);

    const empty = printed({ rows: "none" });
    expect(empty).toContain("const alpha = [];");
    expect(empty).not.toContain("<Chart.Scatter");
    expect(countOf(empty, "<Chart.Legend")).toBe(1);
    expect(empty).toContain("<Chart.Hover");
  });

  it("prints the rows the stage is painting, whatever the horizontal column holds", () => {
    for (const kind of X_KIND_IDS) {
      const code = printed({ xType: kind });
      const clusters = clustersOf("three", kind);
      expect(countOf(code, "<Chart.Scatter"), kind).toBe(clusters.length);
      clusters.forEach((cluster) => {
        expect(code, `${kind}/${cluster.name}`).toContain(rowsLiteral(cluster.rows));
      });
    }
    const words = printed({ xType: "words" });
    expect(words).toContain('x: "Near"');
    expect(words).not.toContain("x: 9.610537439584732");
    expect(words).toContain('label="Group"');
    expect(words).not.toContain('label="X"');
  });

  it("hands the guest bar its own list, its own column and the colour the picture has", () => {
    const off = printed();
    expect(off).not.toContain("const volume = [");
    expect(off).not.toContain("<Chart.Bar");

    const numbers = printed({ guest: "numbers" });
    expect(numbers).toContain("const volume = [");
    expect(numbers).toContain('categoryXField="x"');
    expect(numbers).toContain('valueYField="value"');
    expect(numbers).toContain(`name="${GUEST_BAR_NAME}"`);
    expect(numbers).toContain(`color="${GUEST_BAR_COLOUR}"`);
    expect(numbers).toContain(rowsLiteral(GUEST_BAR_ROWS));

    const words = printed({ guest: "words" });
    expect(words).toContain('categoryXField="label"');

    // The palette hands the fourth series its fourth tone; the bar is the fourth series, so the
    // colour has to be said or the picture and the code disagree about which tone the bar wears.
    expect(PALETTE.indexOf(GUEST_BAR_COLOUR)).toBe(4);
    expect(PALETTE[3]).not.toBe(GUEST_BAR_COLOUR);
    expect(stageSource).toContain(`color={GUEST_BAR_COLOUR}`);
  });

  it("calls the duplicate cluster what the stage calls it, and gives it the channels it was given", () => {
    expect(SAME_CLUSTER_NAME).toBe(`${CLUSTER_NAMES[0]} again`);
    expect(stageSource).toContain("name={SAME_CLUSTER_NAME}");

    const off = printed();
    expect(countOf(off, "<Chart.Scatter")).toBe(3);
    expect(off).not.toContain(SAME_CLUSTER_NAME);

    const plain = printed({ same: true });
    expect(countOf(plain, "<Chart.Scatter")).toBe(4);
    expect(plain).toContain(`name="${SAME_CLUSTER_NAME}"`);
    expect(plain).toContain('color="#f87171"');
    expect(plain).toContain("data={alpha}");
    expect(plain).toContain('xField="x"');
    expect(plain).toContain('yField="y"');
    expect(plain).toContain('sizeField="size"');
    // The kit already assumes these, so the duplicate leaves them out exactly as the clusters do.
    expect(plain).not.toContain("minSize=");
    expect(plain).not.toContain("markerShape=");

    const moved = printed({ same: true, minSize: 12, maxSize: 44, marker: "square" });
    expect(moved).toContain("minSize={12}");
    expect(moved).toContain("maxSize={44}");
    expect(moved).toContain('markerShape="square"');

    const flat2 = printed({ same: true, bubble: false });
    expect(flat2).not.toContain('sizeField="size"');

    const empty = printed({ same: true, rows: "none" });
    expect(countOf(empty, "<Chart.Scatter")).toBe(0);
  });

  it("prints the colours the reader chose, including the one the kit will not understand", () => {
    const trio = printed();
    for (const colour of SHIPPED_COLOURS) expect(trio).toContain(`color="${colour}"`);

    const kit = printed({ colour: "kit" });
    expect(kit).not.toContain("color=");
    expect(clusterColourOf({ ...defaultState(), colour: "kit" }, 0)).toBeUndefined();

    expect(printed({ colour: "token" })).toContain(`color="${TOKEN_COLOUR}"`);
    const unknown = printed({ colour: "unknown" });
    expect(unknown).toContain(`color="${UNKNOWN_COLOUR}"`);
    // The name is printed as it was asked for; the page is the one that says what paints instead.
    expect(unknown).not.toContain(`color="${PALETTE_FIRST}"`);
    expect(pageSource).toContain("{UNKNOWN_COLOUR}");
    expect(pageSource).toContain("{PALETTE_FIRST}");
    expect(TOKEN_COLOUR_HEX).toBe("#14b8a6");
  });

  it("prints one rule, the one the reader chose, with a dash the kit can parse", () => {
    const none = printed();
    expect(none).not.toContain("<Chart.ReferenceLine");
    expect(none).not.toContain("<Chart.ReferenceBand");

    const level = printed({ rule: "level" });
    expect(countOf(level, "<Chart.ReferenceLine")).toBe(1);
    expect(countOf(level, "<Chart.ReferenceBand")).toBe(0);
    expect(level).toContain("y={50}");
    expect(level).toContain('label="Benchmark"');
    expect(level).toContain("dash={[4, 4]}");

    const sloped = printed({ rule: "sloped" });
    expect(countOf(sloped, "<Chart.ReferenceLine")).toBe(1);
    expect(sloped).toContain("x={12}");
    expect(sloped).toContain("x2={82}");
    expect(sloped).toContain("y2={88}");
    expect(sloped).toContain('label="Trend"');
    expect(sloped).toContain("dash={[4, 4]}");

    const band = printed({ rule: "band" });
    expect(countOf(band, "<Chart.ReferenceBand")).toBe(1);
    expect(countOf(band, "<Chart.ReferenceLine")).toBe(0);
    expect(band).toContain("y1={62}");
    expect(band).toContain("y2={84}");
    expect(band).toContain('label="Comfort zone"');

    // One four-and-four in two spellings: the array the JSX wants, the pair the kit paints with.
    expect(RULE_DASH_ARRAY.join(" ")).toBe(RULE_DASH);
    expect(stageSource).toContain("dash={[4, 4]}");
    expect(RULE_IDS).toEqual(["off", "level", "sloped", "band"]);
    for (const id of RULE_IDS) expect(String(RULE_LABELS[id]).length > 8).toBe(true);
  });

  it("prints the axes with the labels chosen, the counts asked for and the scales asked for", () => {
    const plain = printed();
    expect(plain).toContain('label="X"');
    expect(plain).toContain("tickCount={8}");
    expect(plain).toContain('label="Y"');
    expect(plain).toContain("tickCount={6}");
    expect(plain).not.toContain('axis="right"');
    expect(plain).not.toContain("yFieldAxis=");
    expect(plain).not.toContain("format=");
    expect(countOf(plain, "<Chart.YAxis")).toBe(1);

    const logged = printed({ xType: "log", yLog: true });
    expect(logged).toMatch(/<Chart\.XAxis[^>]*\n?\s*log\s*\n?\s*\/>/);
    expect(printed({ yLog: true })).toMatch(/<Chart\.YAxis[^>]*log\s*\/>/);

    const right = printed({ rightAxis: true });
    expect(countOf(right, 'yFieldAxis="right"')).toBe(1);
    expect(right).toContain('axis="right"');
    expect(countOf(right, "<Chart.YAxis")).toBe(2);
  });

  it("prints the tick writer only when the caller takes it over, as the function the stage mounts", () => {
    expect(printed()).not.toContain("format={(tick)");
    const caller = printed({ tickWriter: "caller" });
    expect(caller).toContain("format={(tick) =>");
    expect(caller).toContain("units");
    expect(stageSource).toContain("units");
    expect(tickWriterOf(defaultState())).toBe("kit");
  });

  it("prints the card rows only when the caller writes them, as a function over the item", () => {
    expect(printed({ card: true })).toContain('mode="shared"');
    expect(printed()).not.toContain("rows={(item)");
    const caller = printed({ cardRows: "caller" });
    expect(caller).toContain("rows={(item) =>");
    expect(caller).toContain('"Across"');
    expect(caller).toContain('"Up"');
    expect(caller).toContain('"Size"');
    expect(caller).toContain("item.item ?? {}");
    // The same reading the stage mounts, spelled the same way in both files.
    expect(stageSource).toContain("item.item ?? {}");
    expect(stageSource).toContain('"Size"');
    expect(cardRowsOf(defaultState())).toBe("kit");
  });

  it("mounts the pointer, the chips and the card only when they were asked for", () => {
    const plain = printed();
    expect(plain).toContain("<Chart.Hover");
    expect(plain).toContain("<Chart.Tooltip");
    expect(plain).toContain("<Chart.Legend");
    expect(plain).toContain("<Chart.Title");

    expect(printed({ hover: false })).not.toContain("<Chart.Hover");
    expect(printed({ card: false })).not.toContain("<Chart.Tooltip");
    expect(printed({ legend: false })).not.toContain("<Chart.Legend");
    expect(printed({ title: false })).not.toContain("<Chart.Title");
    const bare = printed({ hover: false, card: false, legend: false, title: false });
    expect(bare).not.toContain("<Chart.Legend");
    expect(bare).toContain("<Chart.Svg");
  });

  it("prints the painter that was asked for and not the other", () => {
    const svg = printed();
    expect(svg).toContain("<Chart.Svg");
    expect(svg).not.toContain("<Chart.Canvas");
    expect(svg).toContain('subtitle="SVG renderer"');

    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).not.toContain("<Chart.Svg");
    expect(canvas).toContain('subtitle="Canvas renderer"');
    expect(rendererOf(defaultState())).toBe("svg");
  });

  it("prints the loader only with the loading flag, and its kind only when it is not the kit's own", () => {
    expect(printed()).not.toContain("loading");
    const skeleton = printed({ loading: true });
    expect(skeleton).toContain("loading");
    expect(skeleton).not.toContain("loaderType=");

    for (const kind of ["spinner", "progress"]) {
      expect(printed({ loading: true, loaderType: kind })).toContain(`loaderType="${kind}"`);
    }
    expect(loaderTypeOf(defaultState())).toBe("skeleton");
    expect(loadingOf(defaultState())).toBe(false);
  });

  it("prints the entrance the reader asked for, and its absence", () => {
    expect(printed()).toContain('animation={{ type: "grow", easing: "easeOutQuart", duration: 900 }}');
    expect(printed({ animType: "fade" })).toContain('type: "fade"');
    expect(printed({ easing: "linear" })).toContain('easing: "linear"');
    expect(printed({ duration: 0 })).toContain("duration: 0");
    const still = printed({ animate: false });
    expect(still).toContain("animation={false}");
    expect(still).not.toContain("easeOutQuart");
    expect(animateOf(defaultState())).toBe(true);
    expect(animTypeOf(defaultState())).toBe("grow");
    expect(easingOf(defaultState())).toBe("easeOutQuart");
    expect(durationOf(defaultState())).toBe(900);
  });

  it("prints the clock on the series and tells the reader where it stops", () => {
    const off = printed();
    expect(countOf(off, 'animation={{ duration: 2400, easing: "linear" }}')).toBe(0);
    const code = printed({ seriesClock: true });
    expect(countOf(code, 'animation={{ duration: 2400, easing: "linear" }}')).toBe(3);
    // Kept by the descriptor, read by nobody: the series take their clock from the root's context.
    expect(utilsSource).toContain("const animation = p.animation");
    expect(seriesSource).not.toContain("d.animation");
    expect(seriesSource).toContain("animationsDisabled");
    expect(flat(pageSource)).toContain("never read");
    expect(seriesClockOf(defaultState())).toBe(false);
  });

  it("prints the box the stage opens on, and the height the reader asked for", () => {
    const code = printed();
    expect(code).toContain("height={380}");
    expect(code).toContain('ariaLabel="Playground chart"');
    expect(code).toContain("hoverDim={0.35}");
    expect(code).not.toContain("axes=");
    expect(printed({ height: 200 })).toContain("height={200}");
    expect(printed({ axes: false })).toContain("axes={false}");
    // A cleared name is not a silent box: the stage keeps its own and so does the code.
    expect(printed({ ariaLabel: "   " })).toContain('ariaLabel="Playground chart"');
    expect(propsSource).toContain("Chart height in px. Default 400.");
    expect(heightOf(defaultState())).toBe(380);
    expect(ariaLabelOf(defaultState())).toBe("Playground chart");
    expect(axesOnOf(defaultState())).toBe(true);
    expect(hoverDimOf(defaultState())).toBe(0.35);
  });

  it("keeps the attributes the kit already assumes out of the code, and prints the other", () => {
    const plain = printed();
    for (const attribute of [
      "minSize=",
      "maxSize=",
      "markerShape=",
      "opacity=",
      "borderWidth=",
      "pointHitRadius=",
      "hoverBrightness=",
      "hoverSize=",
      "xField=",
      "yField=",
      "hoverBackgroundColor=",
    ]) {
      expect(plain, attribute).not.toContain(attribute);
    }
    expect(plain).toContain('sizeField="size"');
    expect(plain).toContain("fillOpacity={0.7}");
    expect(plain).toContain("hoverRadiusMultiplier={1.3}");

    expect(printed({ marker: "star" })).toContain('markerShape="star"');
    expect(printed({ opacity: 0.25 })).toContain("opacity={0.25}");
    expect(printed({ border: 3 })).toContain("borderWidth={3}");
    expect(printed({ hitRadius: 9 })).toContain("pointHitRadius={9}");
    expect(printed({ brighten: 1.6 })).toContain("hoverBrightness={1.6}");
    expect(printed({ xField: "throughput" })).toContain('xField="throughput"');
    expect(printed({ yField: "throughput" })).toContain('yField="throughput"');
    expect(printed({ bubble: false })).not.toContain("sizeField=");
  });

  it("prints the growth the reader asked for as one or the other, never both", () => {
    expect(hoverMultiplierOf(defaultState())).toBe(1.3);
    expect(hoverSizeOf(defaultState())).toBeUndefined();
    const fixed = printed({ grow: "fixed" });
    expect(fixed).toContain("hoverSize={24}");
    expect(fixed).not.toContain("hoverRadiusMultiplier=");
    const doubled = printed({ grow: "2" });
    expect(doubled).toContain("hoverRadiusMultiplier={2}");
    expect(doubled).not.toContain("hoverSize=");
    const still = printed({ grow: "1" });
    expect(still).toContain("hoverRadiusMultiplier={1}");
    expect(hoverSizeOf({ ...defaultState(), grow: "1" })).toBeUndefined();
  });

  it("names the documented default for every prop-carrying control", () => {
    const documented: Record<string, string> = {
      xField: 'Defaults to "x"',
      yField: 'Defaults to "y"',
      minSize: "Default 6.",
      maxSize: "Default 30.",
      marker: 'Default "circle"',
      fill: "Default 1.",
      opacity: "Default 1.",
      border: "Default 0.",
      hitRadius: "Default 2.",
      brighten: "Default 1.1.",
      hoverFill: 'Default "auto"',
      height: "Default 400.",
      axes: "Default true.",
      hoverDim: "Default 1 (off).",
      loaderType: "(default;",
    };
    for (const id of Object.keys(documented)) {
      const field = fieldOf(id);
      expect(field.docDefault, id).not.toBeUndefined();
      expect(propsSource, id).toContain(documented[id]);
    }
    // The two the interface leaves unstated are the ones the descriptor settles.
    expect(utilsSource).toContain("sp.pointHitRadius ?? 2");
    expect(engineSource).toContain("minSize ?? 6");
    expect(engineSource).toContain("maxSize ?? 30");
  });

  it("keeps the readers answering the flags the printer reads", () => {
    const state = defaultState();
    expect(bubbleOnOf(state)).toBe(true);
    expect(sizeFieldOf(state)).toBe("size");
    expect(sizeFieldOf({ ...state, bubble: false })).toBeUndefined();
    expect(sizeFieldOf({ ...state, sizeField: "nonsense" })).toBe("size");
    expect(minSizeOf(state)).toBe(KIT_MIN_SIZE);
    expect(maxSizeOf(state)).toBe(KIT_MAX_SIZE);
    expect(markerOf(state)).toBe("circle");
    expect(fillOf(state)).toBe(0.7);
    expect(opacityOf(state)).toBe(1);
    expect(borderOf(state)).toBe(0);
    expect(hitRadiusOf(state)).toBe(2);
    expect(brightenOf(state)).toBe(1.1);
    expect(hoverFillOf(state)).toBe("auto");
    expect(xTicksOf(state)).toBe(8);
    expect(yTicksOf(state)).toBe(6);
    expect(xTicksOf({})).toBe(6);
    expect(yTicksOf({})).toBe(5);
    expect(minSizeOf({ minSize: "not a number" })).toBe(KIT_MIN_SIZE);
    // A panel can hand a reader-cleared number over as anything at all, and the reader still has to
    // answer with the kit's own floor rather than with `undefined`.
    expect(maxSizeOf({ maxSize: null } as unknown as PlaygroundState)).toBe(KIT_MAX_SIZE);
    expect(heightOf({})).toBe(380);
    expect(hoverDimOf({})).toBe(0.35);
    expect(yLogOnOf(state)).toBe(false);
    expect(rightAxisOnOf(state)).toBe(false);
    expect(ruleOf(state)).toBe("off");
    expect(guestOf(state)).toBe("off");
    expect(sameOnOf(state)).toBe(false);
    expect(hoverOnOf(state)).toBe(true);
    expect(cardOnOf(state)).toBe(true);
    expect(legendOnOf(state)).toBe(true);
    expect(titleOnOf(state)).toBe(true);
    expect(rowsIdOf(state)).toBe("three");
    expect(xKindOf(state)).toBe("number");
    expect(xFieldOf(state)).toBe("x");
    expect(yFieldOf(state)).toBe("y");
    expect(nameOf(state)).toBe(CLUSTER_NAMES[0]);
    expect(nameOf({ ...state, name: "   " })).toBeUndefined();
    expect(colourModeOf(state)).toBe("trio");
    expect(clusterColourOf(state, 0)).toBe(SHIPPED_COLOURS[0]);
    expect(paintedClustersOf(state)).toHaveLength(3);
    // Nonsense can only arrive at a whitelist, and there it lands on the kit's own answer.
    expect(xKindOf({ ...state, xType: "roman" })).toBe("number");
    expect(ruleOf({ ...state, rule: "squiggle" })).toBe("off");
    expect(guestOf({ ...state, guest: "trapezium" })).toBe("off");
    expect(colourModeOf({ ...state, colour: "rainbow" })).toBe("trio");
    expect(rendererOf({ ...state, renderer: "webgl" })).toBe("svg");
    expect(loaderTypeOf({ ...state, loaderType: "confetti" })).toBe("skeleton");
    expect(hoverMultiplierOf({ ...state, grow: "spiral" })).toBe(1.3);
  });

  it("prints every tag it uses as something the kit actually exports", () => {
    const seen = new Set<string>();
    for (const changes of sweep()) {
      for (const entry of tagAttrs(printed(changes))) seen.add(entry.tag);
    }
    expect(seen.has("Scatter")).toBe(true);
    for (const tag of seen) {
      expect(TAG_INTERFACES[tag], tag).toBeDefined();
      const named = new RegExp(`^\\s{2}${tag}:`, "m").test(barrelSource);
      const shorthand = new RegExp(`^\\s{2}${tag},$`, "m").test(barrelSource);
      expect(named || shorthand, tag).toBe(true);
    }
  });

  it("prints code that compiles, for every lever, choice and row set the panel offers", () => {
    // The check itself answers: this is the shape the printer once emitted, and the parser sees it.
    expect(parseErrors("const a = <Chart.Scatter dash={[4 4]} />;").length > 0).toBe(true);
    const cases = sweep();
    expect(cases.length > 60).toBe(true);
    for (const changes of cases) {
      let code: string;
      try {
        code = printed(changes);
      } catch (error) {
        throw new Error(`${JSON.stringify(changes)} did not print: ${String(error)}`);
      }
      const errors = parseErrors(code);
      if (errors.length > 0) {
        throw new Error(
          `${JSON.stringify(changes)} printed code that will not parse: ${errors.join("; ")}\n${code}`,
        );
      }
    }
  });

  it("prints no attribute the kit does not declare", () => {
    const checked = new Set<string>();
    for (const changes of sweep()) {
      for (const entry of tagAttrs(printed(changes))) {
        const interfaces = TAG_INTERFACES[entry.tag];
        expect(interfaces, entry.tag).toBeDefined();
        const union = new Set<string>();
        for (const name of interfaces) for (const member of membersOf(name)) union.add(member);
        for (const attribute of entry.attrs) {
          const key = `${entry.tag}.${attribute}`;
          if (checked.has(key)) continue;
          checked.add(key);
          expect(union.has(attribute), key).toBe(true);
        }
      }
    }
    // Wide enough to be worth having: the root, both painters, the chrome and both rules.
    expect(checked.size > 25).toBe(true);
  });

  it("says something beside every hoisted list, and nothing that cites source", () => {
    const notes = dataSourceNotes();
    expect(notes.length).toBe(4);
    for (const source of notes) {
      const withGuest: Changes = source.name === "volume" ? { guest: "numbers" } : {};
      const code = printed(withGuest);
      const expected =
        source.note === undefined ? source.label : `${source.label} — ${source.note}`;
      expect(commentsOf(code), source.name).toContain(expected);
      expect(code, source.name).toContain(`const ${source.name} = [`);
    }
    for (const line of commentsOf(printed({ guest: "numbers", rule: "band" }))) {
      expect(hasCitation(line), line).toBe(false);
    }
  });

  it("hands the reader the same words the stage writes beside the chart", () => {
    expect(stageSource).toContain("HINT_LEAD");
    expect(stageSource).toContain("HINT_WORDS");
    expect(stageSource).toContain("HINT_LOG");
    expect(HINT_LEAD.length > 20).toBe(true);
    expect(hasCitation(HINT_LEAD)).toBe(false);
    expect(hasCitation(HINT_WORDS)).toBe(false);
    expect(hasCitation(HINT_LOG)).toBe(false);
    expect(stageSource).toContain("PANEL_HINT_ATTR");
    expect(stageSource).toContain("data-scatter-stage");
    expect(stageSource).toContain("data-scatter-plot-host");
    expect(countOf(stageSource, "REPORT_ATTR")).toBeGreaterThanOrEqual(20);
  });
});

// ── The controls ─────────────────────────────────────────────────────────────

describe("the controls", () => {
  it("groups the levers under five titles a reader can act on", () => {
    expect(SCATTER_GROUPS.length).toBe(5);
    const ids = SCATTER_GROUPS.map((group) => group.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const group of SCATTER_GROUPS) {
      expect(group.title.length > 10).toBe(true);
      expect(hasCitation(group.title), group.title).toBe(false);
      const owned = SCATTER_FIELDS.filter((field) => field.group === group.id);
      expect(owned.length > 0, group.id).toBe(true);
    }
    for (const field of SCATTER_FIELDS) {
      expect(ids, field.id).toContain(field.group);
    }
    expect(SCATTER_FIELD_IDS.length).toBe(SCATTER_FIELDS.length);
  });

  it("keeps every source citation out of everything a reader reads", () => {
    const lines: string[] = [];
    for (const field of SCATTER_FIELDS) {
      lines.push(field.label);
      if ("placeholder" in field && field.placeholder !== undefined) lines.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options) lines.push(option.label);
      }
    }
    for (const group of SCATTER_GROUPS) lines.push(group.title);
    for (const source of dataSourceNotes()) {
      lines.push(source.label);
      if (source.note !== undefined) lines.push(source.note);
    }
    for (const value of Object.values(ROW_SET_LABELS)) lines.push(String(value));
    for (const value of Object.values(SIZE_FIELD_LABELS)) lines.push(String(value));
    for (const value of Object.values(RULE_LABELS)) lines.push(String(value));
    expect(lines.length > 90).toBe(true);
    for (const line of lines) expect(hasCitation(line), line).toBe(false);
    // Nothing the panel shows is a file, a line number or a component's own name.
    const joined = lines.join(" | ");
    expect(joined).not.toMatch(/\.tsx?/);
    expect(joined).not.toMatch(/:\d{2,}/);
    expect(joined).not.toContain("ChartRoot");
    expect(joined).not.toContain("ScatterSeries");
  });

  it("offers every row set the fixture holds, and no others", () => {
    const options = choiceOf("rows").options ?? [];
    expect(options.map((option) => option.value)).toEqual([...ROW_SET_IDS]);
    for (const option of options) {
      expect(option.label.length > 8).toBe(true);
      expect(hasCitation(option.label)).toBe(false);
    }
    for (const id of ROW_SET_IDS) {
      const clusters = clustersOf(id, "number");
      if (id === "none") {
        expect(clusters).toHaveLength(0);
        continue;
      }
      expect(clusters.length > 0, id).toBe(true);
      for (const cluster of clusters) {
        expect(cluster.name.length > 0, id).toBe(true);
        for (const row of cluster.rows) {
          expect(row.y === null || typeof row.y === "number", id).toBe(true);
        }
      }
    }
  });

  it("gives the Code view and the stage the same rows to choose from", () => {
    for (const id of ROW_SET_IDS) {
      for (const kind of X_KIND_IDS) {
        const code = printed({ rows: id, xType: kind });
        const clusters = clustersOf(id, kind);
        expect(countOf(code, "<Chart.Scatter"), `${id}/${kind}`).toBe(clusters.length);
        for (const cluster of clusters) {
          expect(code, `${id}/${kind}/${cluster.name}`).toContain(rowsLiteral(cluster.rows));
        }
      }
    }
  });

  it("offers the size column the panel says it offers, and only while the bubbles are on", () => {
    const options = choiceOf("sizeField").options;
    expect(options.map((option) => option.value)).toEqual([...SIZE_FIELD_IDS]);
    for (const id of SIZE_FIELD_IDS) {
      const option = options.find((each) => each.value === id);
      expect(option, id).toBeDefined();
      expect(option!.label, id).toBe(SIZE_FIELD_LABELS[id]);
      expect(option!.label.length > 8, id).toBe(true);
    }
    // It is the bubble switch that decides whether any column is read at all, and the panel hides the
    // control accordingly rather than leaving a dead choice on the panel.
    expect(fieldOf("sizeField").when).toBeDefined();
    expect(printed({ bubble: false, sizeField: "y" })).toBe(
      printed({ bubble: false, sizeField: "throughput" }),
    );
    expect(printed({ bubble: true, sizeField: "y" })).not.toBe(
      printed({ bubble: true, sizeField: "throughput" }),
    );
  });

  it("keeps the four-option ceiling off the choices a segment control cannot hold", () => {
    const ceiling = Number((panelSource.match(/CHOICE_CONTROL_MAX_SEGMENTS\s*=\s*(\d+)/) ?? [])[1]);
    expect(ceiling).toBe(4);
    const wide: string[] = [];
    for (const field of SCATTER_FIELDS) {
      if (field.kind !== "choice") continue;
      const options = field.options ?? [];
      expect(options.length > 0, field.id).toBe(true);
      if (options.length > ceiling) wide.push(field.id);
      const values = options.map((option) => option.value);
      expect(new Set(values).size, field.id).toBe(values.length);
      for (const option of options) expect(option.label.length > 0, field.id).toBe(true);
    }
    expect(wide).toEqual(["rows", "marker"]);
  });

  it("holds every number inside the range it was given", () => {
    for (const field of SCATTER_FIELDS) {
      if (field.kind !== "number") continue;
      const value = Number(defaultState()[field.id]);
      expect(Number.isFinite(value), field.id).toBe(true);
      if (field.min !== undefined) expect(value >= field.min, field.id).toBe(true);
      if (field.max !== undefined) expect(value <= field.max, field.id).toBe(true);
    }
  });

  it("makes every lever move the printed code", () => {
    const plain = printed();
    expect(SCATTER_LEVER_IDS.length >= 20).toBe(true);
    for (const id of SCATTER_LEVER_IDS) {
      expect(printed({ [id]: otherValueOf(id) }), id).not.toBe(plain);
    }
  });

  it("makes every prop-carrying control move the printed code", () => {
    const carrying = SCATTER_FIELDS.filter((field) => field.set !== undefined);
    expect(carrying.length >= 12).toBe(true);
    for (const field of carrying) {
      // Two of them are only read when the control above them is on: the size column belongs to the
      // bubble switch, the loader kind to the loading flag. Asked on their own they rightly print
      // nothing, so they are moved with their switch open.
      const opening: Changes =
        field.id === "sizeField" ? { bubble: true } : field.id === "loaderType" ? { loading: true } : {};
      const before = printed({ ...opening });
      const after = printed({ ...opening, [field.id]: otherValueOf(field.id) });
      expect(after, field.id).not.toBe(before);
    }
  });

  it("holds the prop-carrying fields to the one attribute each of them stands for", () => {
    const baseline = new Set<string>();
    for (const entry of tagAttrs(printed())) for (const attribute of entry.attrs) baseline.add(attribute);
    const expected: Record<string, string> = {
      marker: "markerShape",
      fill: "",
      opacity: "opacity",
      border: "borderWidth",
      hitRadius: "pointHitRadius",
      brighten: "hoverBrightness",
      hoverFill: "hoverBackgroundColor",
    };
    for (const id of Object.keys(expected)) {
      expect(fieldOf(id).docDefault, id).not.toBeUndefined();
      const added = new Set<string>();
      for (const entry of tagAttrs(printed({ [id]: otherValueOf(id) }))) {
        for (const attribute of entry.attrs) if (!baseline.has(attribute)) added.add(attribute);
      }
      expect([...added].sort().join(","), id).toBe(expected[id]);
    }
  });

  it("remounts the stage for everything the reader can change and nothing they cannot", () => {
    const state = defaultState();
    const key = replayKeyOf(state);
    for (const id of SCATTER_LEVER_IDS) {
      // Two levers are repainted rather than rebuilt, exactly as the key's own comment says: the
      // cluster's name is a label on a chip and the box's label is announced, neither redraws a point.
      if (id === "name") {
        expect(replayKeyOf({ ...state, name: "Renamed" }), id).toBe(key);
        continue;
      }
      expect(replayKeyOf({ ...state, [id]: otherValueOf(id) }), id).not.toBe(key);
    }
    // Naming the box is not redrawing it: the name is announced, not painted.
    expect(replayKeyOf({ ...state, ariaLabel: "Another name" })).toBe(key);
    expect(stageSource).toContain("key={replayKeyOf(state)}");
    expect(playgroundSource).toContain("own label are left out on purpose");
  });

  it("keeps every switch printing two different things", () => {
    for (const id of [
      "hover",
      "card",
      "legend",
      "title",
      "same",
      "bubble",
      "rightAxis",
      "axes",
      "loading",
      "animate",
      "seriesClock",
      "yLog",
    ]) {
      expect(fieldOf(id).kind, id).toBe("toggle");
      expect(printed({ [id]: false }) === printed({ [id]: true }), id).toBe(false);
    }
  });

  it("carries the report spans the preview reads back", () => {
    const spans = fixtureSource.match(/^export const [A-Z_]+_REPORT_ATTR/gm) ?? [];
    expect(spans.length).toBe(10);
    for (const span of spans) {
      expect(stageSource, span).toContain(span.replace("export const ", ""));
    }
  });
});

// ── The three prop tables ────────────────────────────────────────────────────

describe("the prop tables", () => {
  it("declares no member of ScatterSeriesProps the kit does not have", () => {
    const members = membersOf("ScatterSeriesProps");
    const declared = new Set<string>();
    for (const row of SCATTER_SERIES_TABLE) {
      for (const part of row.name.split(" / ")) declared.add(part.trim());
    }
    for (const name of declared) expect(members.has(name), name).toBe(true);
    // The three the interface documents and the table leaves to the prose, named where they are read.
    for (const hidden of ["hoverBorderWidth", "hoverBorderColor", "animation"]) {
      expect(members.has(hidden), hidden).toBe(true);
      expect(SCATTER_SERIES_TABLE.some((row) => row.name.includes(hidden)), hidden).toBe(false);
    }
    expect(pageSource).toContain("hoverBorderWidth");
    expect(seriesSource).toContain("hoverBorderWidth");
    expect(membersOf("ChartRootProps").has("animation")).toBe(true);
  });

  it("keeps the root rows and the feature rows inside the interfaces they claim", () => {
    const rootMembers = membersOf("ChartRootProps");
    for (const row of SCATTER_ROOT_TABLE) {
      for (const part of row.name.split(" / ")) {
        expect(rootMembers.has(part.trim()), part).toBe(true);
      }
    }
    const featureMembers = new Set<string>();
    for (const name of [
      "XAxisProps",
      "YAxisProps",
      "TooltipProps",
      "HoverProps",
      "LegendProps",
      "ReferenceLineProps",
      "ReferenceBandProps",
      "TitleProps",
    ]) {
      for (const member of membersOf(name)) featureMembers.add(member);
    }
    for (const row of SCATTER_FEATURE_TABLE) {
      for (const part of row.name.split(" / ")) {
        expect(featureMembers.has(part.trim()), part).toBe(true);
      }
    }
    expect(SCATTER_ROOT_TABLE.length >= 5).toBe(true);
    expect(SCATTER_FEATURE_TABLE.length >= 8).toBe(true);
    expect(SCATTER_SERIES_TABLE.length >= 12).toBe(true);
  });

  it("splits compound rows and keeps the shapes out of the names", () => {
    for (const table of [SCATTER_SERIES_TABLE, SCATTER_ROOT_TABLE, SCATTER_FEATURE_TABLE]) {
      for (const row of table) {
        expect(row.name.startsWith("Chart."), row.name).toBe(false);
        expect(row.name.includes(" · "), row.name).toBe(false);
        expect(row.name.length > 0).toBe(true);
        expect(row.type.length > 0).toBe(true);
        // A description written as JSX would be handed to the reader undecoded by the shared table,
        // which only decodes entities for a plain string; every row here is one.
        if (typeof row.description !== "string") {
          throw new Error(`${row.name} writes its description as something other than a string`);
        }
        expect(row.description.length > 12).toBe(true);
        expect(hasCitation(row.description), row.name).toBe(false);
        for (const part of row.name.split(" / ")) expect(part.trim().length > 0).toBe(true);
      }
    }
    const compound = SCATTER_SERIES_TABLE.filter((row) => row.name.includes(" / "));
    expect(compound.length >= 4).toBe(true);
    for (const row of compound) {
      const parts = row.name.split(" / ").map((part) => part.trim());
      const defaults = String(row.default ?? "").split(" / ");
      expect(defaults.length === 1 || defaults.length === parts.length, row.name).toBe(true);
    }
  });

  it("documents the defaults as the kit applies them, not as the comments leave them", () => {
    const rowNamed = (name: string) => {
      const found = SCATTER_SERIES_TABLE.find((row) => row.name === name);
      if (!found) throw new Error(`no table row "${name}"`);
      return found;
    };
    expect(rowNamed("minSize / maxSize").default).toBe("6 / 30");
    expect(engineSource).toContain("minSize ?? 6");
    expect(engineSource).toContain("maxSize ?? 30");
    expect(rowNamed("pointHitRadius").default).toBe("2");
    expect(utilsSource).toContain("sp.pointHitRadius ?? 2");
    expect(rowNamed("hoverRadiusMultiplier / hoverSize").default).toBe("1.3 / undefined");
    expect(seriesSource).toContain("d.scatterHoverRadiusMultiplier ?? 1.3");
    expect(rowNamed("hoverBrightness").default).toBe("1.1");
    expect(seriesSource).toContain("d.scatterHoverBrightness ?? 1.1");
    expect(rowNamed("markerShape").default).toBe('"circle"');
    expect(seriesSource).toContain('d.markerShape ?? "circle"');
    expect(rowNamed("borderWidth / borderColor").default).toBe("0 / undefined");
    expect(seriesSource).toContain("d.scatterBorderWidth ?? 0");
    expect(rowNamed("hoverBackgroundColor").default).toBe('"auto"');
    expect(utilsSource).toContain('sp.hoverBackgroundColor ?? "auto"');
    expect(rowNamed("opacity / fillOpacity").default).toBe("1 / 1");
    expect(seriesSource).toContain("d.scatterOpacity ?? 1");
    expect(seriesSource).toContain("d.fillOpacity ?? 1");

    const height = SCATTER_ROOT_TABLE.find((row) => row.name === "height");
    expect(height?.default).toBe("400");
    const axes = SCATTER_ROOT_TABLE.find((row) => row.name === "axes");
    expect(axes?.default).toBe("true");
    const dim = SCATTER_ROOT_TABLE.find((row) => row.name === "hoverDim");
    expect(dim?.default).toBe("1");
    const mode = SCATTER_FEATURE_TABLE.find((row) => row.name === "mode");
    expect(mode?.default).toBe('"shared"');
  });

  it("tells the truth about the shape the painter has never met", () => {
    const shape = SCATTER_SERIES_TABLE.find((row) => row.name === "markerShape");
    expect(shape).toBeDefined();
    const said = shape?.description;
    if (typeof said !== "string") throw new Error("markerShape has no plain-string description to read");
    expect(said.length > 20).toBe(true);
    // The painter's own default answers for a name it does not know, so the page has to say so.
    expect(lineSource).toContain('case "cross":');
    expect(lineSource).toContain(
      "return `M${x - r},${y - r}L${x + r},${y + r}M${x + r},${y - r}L${x - r},${y + r}`;",
    );
    expect(seriesSource).toContain("markerPath(markerShape, pt.x, pt.y, r)");
    expect(seriesSource).toContain("fill={isHovered ? hoverFill : seriesColor}");
    expect(flat(pageSource)).toContain("nothing to fill is the cross");
    expect(flat(pageSource)).toContain("a straight line encloses none");
    expect(flat(pageSource)).toContain("answers the pointer either way");
  });

  it("tells the truth about the size channel, the hidden cluster and the hovered fill", () => {
    const size = SCATTER_SERIES_TABLE.find((row) => row.name === "sizeField");
    expect(size?.description ?? "").toContain("minSize");
    expect(propsSource).toContain("when omitted all dots render at");
    expect(printed({ bubble: false })).not.toContain("sizeField=");

    const hover = SCATTER_SERIES_TABLE.find((row) => row.name === "hoverBackgroundColor");
    expect(hover?.description ?? "").toContain("Auto means the series colour");
    expect(seriesSource).toContain('hoverBackground === "auto" ? seriesColor');

    // A hidden cluster is still in the document; the opacity and the pointer are what answer for it.
    expect(seriesSource).toContain("opacity: hidden ? 0 : groupOpacity");
    expect(seriesSource).toContain('pointerEvents: hidden ? "none" : undefined');
    expect(flat(pageSource)).toContain("opacity zero");
  });

  it("keeps the three tables three, and each one titled on the page", () => {
    expect(countOf(pageSource, "<PropsTable")).toBe(3);
    expect(pageSource).toContain('title="Chart.Svg / Chart.Canvas" props={SCATTER_ROOT_TABLE}');
    expect(pageSource).toContain('title="Chart.Scatter" props={SCATTER_SERIES_TABLE}');
    expect(pageSource).toContain("props={SCATTER_FEATURE_TABLE}");
    expect(countOf(pageSource, "<A11yCode")).toBe(3);
    expect(countOf(pageSource, "{excerpt.code}")).toBe(3);
    expect(countOf(pageSource, "{excerpt.from}")).toBe(3);
    expect(countOf(pageSource, "<A11ySection")).toBe(1);
    expect(countOf(pageSource, "<A11yTopic")).toBe(5);
    expect(countOf(pageSource, "<KeyboardSupportTable")).toBe(1);
    expect(countOf(pageSource, "<ExampleCard")).toBe(4);
    for (const table of [SCATTER_SERIES_TABLE, SCATTER_ROOT_TABLE, SCATTER_FEATURE_TABLE]) {
      for (const row of table) expect(row.name.includes("/")).toBe(row.name.includes(" / "));
    }
  });
});

// ── The quoted stretches ─────────────────────────────────────────────────────

describe("the excerpts", () => {
  const all = [...SCATTER_SERIES_EXCERPTS, ...SCATTER_ENGINE_EXCERPTS, ...SCATTER_ROOT_EXCERPTS];

  it("quotes at least eleven stretches of the kit", () => {
    expect(all.length >= 11).toBe(true);
    expect(SCATTER_ENGINE_EXCERPTS.length >= 3).toBe(true);
    expect(SCATTER_ROOT_EXCERPTS.length >= 3).toBe(true);
    expect(SCATTER_SERIES_EXCERPTS.length >= 3).toBe(true);
  });

  it("names a real file and a real stretch for every one", () => {
    for (const excerpt of all) {
      expect(excerpt.filename.startsWith("react/src/components/chart/"), excerpt.filename).toBe(true);
      expect(excerpt.from.startsWith(excerpt.filename), excerpt.from).toBe(true);
      const relative = excerpt.filename.replace(/^react\/src\/components\/chart\//, "");
      const text = chartFile(relative);
      const body = excerpt.code.split("\n");
      expect(body.length >= 3, excerpt.filename).toBe(true);
      for (const line of body) {
        expect(line.startsWith("  "), `${excerpt.filename}: ${line}`).toBe(true);
        const trimmed = line.slice(2);
        if (trimmed.length === 0) continue;
        const needle = trimmed.split("…")[0].trim();
        if (needle.length < 3) continue;
        expect(text.includes(needle), `${excerpt.filename}: ${needle}`).toBe(true);
      }
    }
  });

  it("quotes the arithmetic the page leans on, in the words the kit uses", () => {
    const engine = SCATTER_ENGINE_EXCERPTS.map((excerpt) => excerpt.code).join("\n");
    expect(engine).toContain("Math.sqrt(");
    expect(engine).toContain("maxSize - minSize");
    expect(engine).toContain("sizeMax > sizeMin");
    expect(engine).toContain("sizeMin");

    const series = SCATTER_SERIES_EXCERPTS.map((excerpt) => excerpt.code).join("\n");
    expect(series).toContain("const r = isHovered ? hoverR(pt.r) : pt.r;");
    expect(series).toContain("const hoverR = (r: number) => (hoverSize != null ? hoverSize : r * hoverRadiusMultiplier);");
    expect(series).toContain("fill={isHovered ? hoverFill : seriesColor}");
    expect(series).toContain("const dimmed =");
    expect(series).toContain("!hover.items.some((i) => i.seriesId === seriesId);");

    const root = SCATTER_ROOT_EXCERPTS.map((excerpt) => excerpt.code).join("\n");
    expect(root).toContain('if (xDomainValues.every((v) => typeof v === "string"))');
    expect(root).toContain("orderedCategories(xDomainValues)");
    expect(root).toContain("const pad = (max - min) * 0.05;");
    expect(root).toContain("if (min > 0) min = 0;");
    expect(root).toContain("cartVisible.length === scatterVisible.length");
    // And the same lines are still in the files they were taken from.
    expect(engineSource).toContain("Math.sqrt(Math.max(0, Math.min(1, t)))");
    expect(chartRootSource).toContain("Math.min(");
    expect(chartRootSource).toContain("Math.max(");
  });

  it("keeps the palette the kit resolves, rather than one the page invented", () => {
    const declared = themeSource.match(/DEFAULT_SERIES_PALETTE[^=]*=\s*\[([\s\S]*?)\]/);
    expect(declared).not.toBe(null);
    const kit = [...(declared?.[1].matchAll(/"#([0-9a-f]{6})"/gi) ?? [])].map((m) => `#${m[1]}`);
    expect(PALETTE).toEqual(kit);
    expect(PALETTE.length).toBe(8);
    expect(PALETTE_FIRST).toBe(PALETTE[0]);
    expect(PALETTE_SECOND).toBe(PALETTE[1]);
    // The shipped trio are kit tones in an order of their own, which is why the palette is a fact.
    expect(SHIPPED_COLOURS.length).toBe(3);
    for (const colour of SHIPPED_COLOURS) expect(PALETTE).toContain(colour);
    expect(SHIPPED_COLOURS[1]).not.toBe(PALETTE[1]);
  });

  it("keeps the radius the mirror computes the radius the engine computes", () => {
    expect(radiusOf(0, 0, 100, KIT_MIN_SIZE, KIT_MAX_SIZE)).toBe(KIT_MIN_SIZE);
    expect(radiusOf(100, 0, 100, KIT_MIN_SIZE, KIT_MAX_SIZE)).toBe(KIT_MAX_SIZE);
    expect(radiusOf(25, 0, 100, KIT_MIN_SIZE, KIT_MAX_SIZE)).toBeCloseTo(18, 6);
    expect(radiusOf(5, 5, 5, KIT_MIN_SIZE, KIT_MAX_SIZE)).toBe(KIT_MIN_SIZE);
    expect(radiusOf(Number.NaN, 0, 100, KIT_MIN_SIZE, KIT_MAX_SIZE)).toBe(KIT_MIN_SIZE);
    expect(radiusOf(null, 0, 100, KIT_MIN_SIZE, KIT_MAX_SIZE)).toBe(KIT_MIN_SIZE);
    const faith = areaFaithfulness(
      clustersOf("wide", "number")[0].rows,
      "size",
      KIT_MIN_SIZE,
      KIT_MAX_SIZE,
    );
    expect((faith.valueRatio ?? 0) > 1000).toBe(true);
    expect(faith.areaRatio ?? 0).toBeCloseTo((KIT_MAX_SIZE / KIT_MIN_SIZE) ** 2, 6);
    expect(engineSource).toContain("Math.sqrt(Math.max(0, Math.min(1, t)))");
  });

  it("keeps the scales the mirror expects the scales the kit builds", () => {
    const box = { x: 12, y: 4, width: 640, height: 320 };
    const xs = clustersOf("three", "number")[0].rows
      .map((row) => Number(row.x))
      .filter((value) => Number.isFinite(value));
    const linear: [number, number] = [Math.min(...xs), Math.max(...xs)];
    expect(expectedX(linear[0], linear, box)).toBeCloseTo(box.x, 6);
    expect(expectedX(linear[1], linear, box)).toBeCloseTo(box.x + box.width, 6);
    expect(expectedX((linear[0] + linear[1]) / 2, linear, box)).toBeCloseTo(box.x + box.width / 2, 6);
    // A degenerate domain has nowhere to put anything, and says so by staying at the left edge.
    expect(expectedX(3, [5, 5], box)).toBe(box.x);

    const decades = clustersOf("three", "log")[0].rows.map((row) => Number(row.x));
    const logged: [number, number] = [Math.min(...decades), Math.max(...decades)];
    expect(expectedLogX(logged[0], logged, box)).toBeCloseTo(box.x, 6);
    expect(expectedLogX(logged[1], logged, box)).toBeCloseTo(box.x + box.width, 6);
    // Equal ratios, equal distances: the geometric middle sits at the middle of the box.
    expect(expectedLogX(Math.sqrt(logged[0] * logged[1]), logged, box)).toBeCloseTo(
      box.x + box.width / 2,
      6,
    );

    const bands = clustersOf("three", "words")[0].rows.map((row) => String(row.x));
    const centres = bands.map((_, index) => expectedBandX(index, bands.length, box));
    for (const centre of centres) {
      expect(centre).toBeGreaterThanOrEqual(box.x);
      expect(centre).toBeLessThanOrEqual(box.x + box.width);
    }
    expect(centres[1]).toBeGreaterThan(centres[0]);
    const step = centres[1] - centres[0];
    expect(centres[2] - centres[1]).toBeCloseTo(step, 6);
    expect(scalesSource).toContain("scaleBand");
    expect(scalesSource).toContain("scaleLog");
    expect(chartRootSource).toContain("orderedCategories");
  });
});

// ── The keyboard ─────────────────────────────────────────────────────────────

describe("the keyboard", () => {
  it("offers three rows, each with keys and an action", () => {
    expect(SCATTER_KEYBOARD.length).toBe(3);
    for (const binding of SCATTER_KEYBOARD) {
      expect(binding.keys.length > 0).toBe(true);
      for (const key of binding.keys) expect(key.length > 0).toBe(true);
      expect(binding.action.length > 8).toBe(true);
      expect(hasCitation(binding.action)).toBe(false);
    }
    expect(SCATTER_KEYBOARD.map((binding) => binding.keys[0])).toEqual(["Tab", "Enter", "Space"]);
    expect(pageSource).toContain("<KeyboardSupportTable bindings={SCATTER_KEYBOARD} />");
  });

  it("holds the chart tree to having no key handling at all", () => {
    const sources = chartSources();
    expect(sources.length > 20).toBe(true);
    for (const { file, text } of sources) {
      const handler = text.match(/\bon(?:KeyDown|KeyUp|KeyPress)\b|\btabIndex\b|\.focus\(/);
      expect(handler, file).toBe(null);
    }
  });

  it("says so plainly on the page rather than leaving the reader to infer it", () => {
    const body = flat(pageSource);
    expect(body).toContain("Nothing about a cluster can be steered from the keyboard");
    expect(body).toContain("no key handler at all");
    expect(legendSource).toContain('type="button"');
    expect(legendSource).toContain("aria-pressed");
    expect(hoverSource).not.toContain("tabIndex");
    expect(seriesSource).not.toContain("tabIndex");
  });
});

// ── The words ────────────────────────────────────────────────────────────────

describe("the words", () => {
  it("finds no translation anywhere under the chart directory", () => {
    const sources = chartSources();
    expect(sources.length > 20).toBe(true);
    for (const { file, text } of sources) {
      const translated = text.match(/useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./);
      expect(translated, file).toBe(null);
    }
  });

  it("finds the one translated word three levels up, not here", () => {
    expect(SPINNER_LOADING_KEY).toBe("kit.spinner.loading");
    expect(spinnerSource).toContain('t("kit.spinner.loading")');
    expect(JSON.stringify(EN_KIT_CATALOG)).toContain(`"loading":"${SPINNER_LOADING_EN}"`);
    expect(SPINNER_LOADING_EN).toBe("Loading");
    expect(SPINNER_LOADING_DE).toBe("Wird geladen");
    expect(JSON.stringify(DE_KIT_CATALOG)).toContain('"Wird geladen"');
  });

  it("holds no key a cluster could ask for", () => {
    const catalogues = [enCatalogSource, deCatalogSource];
    const keys: string[] = [];
    for (const catalogue of catalogues) {
      for (const match of catalogue.matchAll(/^ {2,6}([A-Za-z][A-Za-z0-9_]*): /gm)) {
        keys.push(match[1]);
      }
    }
    expect(keys.length > 40).toBe(true);
    const names = new Set(keys);
    for (const word of ["scatter", "bubble", "cluster", "marker", "sizeField"]) {
      expect(names.has(word), word).toBe(false);
    }
    for (const catalogue of catalogues) {
      expect(/scatter|bubble|cluster/i.test(catalogue), "catalogue").toBe(false);
    }
  });

  it("shows that the English-only strings are typed, not looked up", () => {
    const catalogue = JSON.stringify(EN_KIT_CATALOG);
    for (const line of SCATTER_NEVER_IN_CATALOG) expect(catalogue, line).not.toContain(`"${line}"`);
    expect(catalogue).toContain(EMPTY_TEXT);
    expect(chartRootSource).toContain("\n            No data\n");
    expect(SCATTER_ENGLISH_ONLY.length).toBe(4);
    expect(SCATTER_TRANSLATED_BY_CALLER.length).toBe(4);
    for (const line of [...SCATTER_ENGLISH_ONLY, ...SCATTER_TRANSLATED_BY_CALLER]) {
      expect(hasCitation(line), line).toBe(false);
    }
    // The four the page says are English are written into the kit as words, not as keys.
    expect(scalesSource).toContain('const ampm = h >= 12 ? "PM" : "AM";');
    expect(scalesSource).toContain('"Sunday"');
    expect(scalesSource).toContain('"Jan",');
    expect(scalesSource).toContain("}k`;");
    expect(scalesSource).toContain("}M`;");
    expect(scalesSource).toContain("}B`;");
  });

  it("proves the three figures the page says the kit writes itself", () => {
    expect(formatSI(12400)).toBe("12.4k");
    expect(formatSI(10_000)).toBe("10k");
    // The thousand has no suffix at all: the kit's `k` only arrives at ten thousand.
    expect(formatSI(1240)).toBe("1240");
    expect(formatSI(2_400_000)).toBe("2.4M");
    expect(formatSI(3_500_000_000)).toBe("3.5B");
    expect(scalesSource).toContain("if (abs >= 10_000) return `${trimZero(value / 1_000)}k`;");
    expect(headerOfNumber(12.3456)).toBe("12.35");
    expect(headerOfNumber(7)).toBe("7");
    expect(fullDateOf(new Date(2024, 10, 1))).toBe("Friday, Nov 1, 2024");
    expect(scalesSource).toContain("Friday, Nov 1, 2024");
  });

  it("says so on the page, with the strings the page prints", () => {
    const body = flat(pageSource);
    expect(pageSource).toContain("SCATTER_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("SCATTER_ENGLISH_ONLY");
    expect(pageSource).toContain("SCATTER_NEVER_IN_CATALOG");
    expect(pageSource).toContain("{SPINNER_LOADING_KEY}");
    expect(pageSource).toContain("{SPINNER_LOADING_EN}");
    expect(pageSource).toContain("{SPINNER_LOADING_DE}");
    expect(body).toContain("does not respond to it");
    expect(body).toContain("first category still on the left");
  });

  it("keeps the four shipped examples telling the truth about what they mount", () => {
    const rawImports = pageSource.match(/import (scatter\w+Code) from "\.\/examples\/(\w+)\.tsx\?raw";/g) ?? [];
    expect(rawImports.length).toBe(4);
    for (const name of ["ScatterRiskPortfolio", "ScatterMoore", "ScatterRoi", "ScatterTech"]) {
      expect(pageSource).toContain(`filename="${name}.tsx"`);
      expect(pageSource).toContain(`import ${name} from "./examples/${name}";`);
      expect(
        rawImports.some((line) => line.includes(`"./examples/${name}.tsx?raw"`)),
        name,
      ).toBe(true);
      expect(pageSource).toContain(`<${name} />`);
    }
    expect(riskSource).toContain("Chart.Scatter");
    expect(riskSource).toContain("ReferenceBand");
    expect(mooreSource).toContain("log");
    expect(mooreSource).toContain("ReferenceLine");
    expect(roiSource).toContain("log");
    expect(techSource).toContain("ReferenceBand");
    expect(techSource).toContain("ReferenceLine");
    expect(flat(pageSource)).toContain("Revenue risk portfolio");
    expect(flat(pageSource)).toContain("Blockbuster ROI");
  });

  it("keeps the shipped card block exactly as it shipped", () => {
    const start = pageSource.indexOf("<ExampleCard");
    const end = pageSource.lastIndexOf("</ExampleCard>") + "</ExampleCard>".length;
    const cards = pageSource.slice(start, end);
    expect(countOf(cards, "<ExampleCard\n")).toBe(4);
    expect(cards).toContain("Moore's Law — transistor count, 1971–2024");
    expect(cards).toContain("US tech profitability by sub-industry");
    expect(cards).toContain("Adoption depth vs renewal pressure");
    expect(cards).toContain("Log-log axes collapse constant-ROI films");
    // The stage sits above the cards and the cards are the last thing on the page.
    expect(pageSource.indexOf("<ScatterChartPlayground />")).toBeLessThan(start);
    const tail = pageSource.slice(end);
    expect(tail).toContain("</div>");
    expect(tail.trimEnd().endsWith("export default ScatterChartPage;")).toBe(true);
  });
});
