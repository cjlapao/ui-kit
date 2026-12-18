/**
 * The Gauge page's snippet tests. These read the kit's own source from disk and the
 * playground's printer, and hold the page to both: every attribute the Code view prints is
 * one the kit declares and does not already apply by default; the rail prints as a real JSX
 * object and not as a bare brace; every row of the four prop tables is a member of the
 * interface it claims, with the default the kit really applies; every quoted line is
 * byte-identical to the file it says it came from; the three rows of the keyboard table are
 * the only three the chart can answer, because the chart tree has no key handling at all; and
 * the strings the kit writes itself are English with no dictionary behind them, except the
 * spinner's, which belongs to a component three levels up.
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
  GAUGE_CONFIG,
  GAUGE_FIELDS,
  GAUGE_FIELD_IDS,
  GAUGE_FILENAME,
  GAUGE_GROUPS,
  GAUGE_LEVER_IDS,
  animateOf,
  animationOf,
  arcSpanIdOf,
  arcSpanValueOf,
  colorOf,
  durationOf,
  easingOf,
  fallbackOf,
  heightOf,
  holeIdOf,
  holeOf,
  hoverDimOf,
  legendOnOf,
  loaderTypeOf,
  nameOf,
  popupOnOf,
  readingIdOf,
  readingLiteral,
  readingOf,
  rendererOf,
  replayKeyOf,
  startAngleIdOf,
  tickSettingsOf,
  targetLabelOf,
  targetOnOf,
  targetValueOf,
  tickSetIdOf,
  writtenOf,
  zoneSetIdOf,
  zonesLiteral,
  zonesOf,
  gaugeCode,
} from "./gaugePlayground";
import {
  ARC_SPAN_DEFAULT,
  ARC_SPAN_IDS,
  ARC_SPANS,
  CENTER_SUBTITLE,
  CENTER_TITLE,
  CHART_TITLE,
  COLOR_MODES,
  COLOR_MODE_IDS,
  FALLBACK_HEX,
  GAUGE_CENTER_TABLE,
  GAUGE_ENGLISH_ONLY,
  GAUGE_ENGINE_EXCERPTS,
  GAUGE_FEATURES_TABLE,
  GAUGE_NEVER_IN_CATALOG,
  GAUGE_ROOT_EXCERPTS,
  GAUGE_ROOT_TABLE,
  GAUGE_SERIES_EXCERPTS,
  GAUGE_SERIES_TABLE,
  GAUGE_TRANSLATED_BY_CALLER,
  GAP_VALUE,
  HOLE_DEFAULT,
  HOLE_IDS,
  HOLES,
  NAN_VALUE,
  OVERLAP_VALUE,
  PALETTE_FIRST,
  READING_IDS,
  READINGS,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  TARGET_HEX,
  TICK_DEFAULTS,
  TICK_SET_IDS,
  TICK_SETTINGS,
  TONE_HEX,
  TONE_NAME,
  ZONE_SET_IDS,
  ZONE_SETS,
  ZONE_SUBDIVISIONS,
  clampedValueOf,
  coverageOf,
  fractionOf,
  gaugePointOf,
  innerRadiusOf,
  lerpHex,
  segmentColorsOf,
  segmentCountOf,
  siOf,
  spanOf,
  spanUsable,
  startOf,
  tickShape,
  ticksOf,
  trackExpected,
  subtitleFor,
  written,
} from "./gaugeFixture";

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

const engineSource = chartFile("engine/series/gauge.ts");
const seriesSource = chartFile("react/series/GaugeSeries.tsx");
const propsSource = chartFile("react/props.ts");
const utilsSource = chartFile("react/series-utils.ts");
const chartRootSource = chartFile("react/ChartRoot.tsx");
const centerSource = chartFile("react/features/PieCenter.tsx");
const legendSource = chartFile("react/features/Legend.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const themeSource = chartFile("engine/theme.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./GaugeChartPage.tsx");
const stageSource = read("./GaugeChartPlayground.tsx");
const fixtureSource = read("./gaugeFixture.ts");
const sloSource = read("./examples/GaugeSloBurn.tsx");
const tempSource = read("./examples/GaugeTemperature.tsx");
const co2Source = read("./examples/GaugeCo2.tsx");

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
  for (const field of GAUGE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return gaugeCode({
    state,
    data: {},
    h: createEmitter(GAUGE_CONFIG, state),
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

const choiceField = (id: string) => {
  const found = GAUGE_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

const optionsIn = (id: string): string[] =>
  choiceField(id).options.map((option) => option.value);

/** Every hint the fixture exports as a one-line string, scraped from its own source. */
const hintStrings = (): string[] =>
  [...fixtureSource.matchAll(/export const (HINT_[A-Z_]+) =\s*"([^"]+)";/g)].map(
    (match) => match[2],
  );

// ── The shape of the snippet ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("names the file the Code view shows after the example it stands for", () => {
    expect(GAUGE_FILENAME).toBe("GaugeChart.tsx");
    expect(stageSource).toContain(`filename={GAUGE_FILENAME}`);
    expect(stageSource).toContain("code={gaugeCode}");
  });

  it("hoists the reading as one object and reads all three numbers off it", () => {
    const code = printed();
    expect(code).toContain("const reading = { value: 62, min: 0, max: 100 };");
    expect(code).toContain("value={reading.value}");
    expect(code).toContain("min={reading.min}");
    expect(code).toContain("max={reading.max}");
    expect(countOf(code, "const reading")).toBe(1);
  });

  it("hoists the bands as an array and never as an attribute of literals", () => {
    const code = printed();
    expect(code).toContain("const zones = [");
    expect(code).toContain("zones={zones}");
    expect(code).not.toContain("zones={[");
    for (const zone of ZONE_SETS[zoneSetIdOf(defaultState())]) {
      expect(code).toContain(
        `{ from: ${zone.from}, to: ${zone.to}, color: "${zone.color}" },`,
      );
    }
    expect(countOf(code, "const zones")).toBe(1);
  });

  it("prints the rail as a JSX object, not as a bare brace", () => {
    const code = printed();
    expect(code).toContain("ticks={{ count: 20 }}");
    expect(code).not.toContain("ticks={ count");
    expect(code).not.toContain("ticks={{count");
  });

  it("prints every rail key the caller named, and only those", () => {
    expect(printed({ ticks: "dense" })).toContain(
      "ticks={{ count: 40, majorEvery: 5, length: 9 }}",
    );
    expect(printed({ ticks: "sparse" })).toContain(
      "ticks={{ count: 20, majorEvery: 10, length: 4 }}",
    );
    const coarse = printed({ ticks: "coarse" });
    expect(coarse).toContain("ticks={{ count: 8 }}");
    expect(coarse).not.toContain("majorEvery");
    expect(coarse).not.toContain("length:");
  });

  it("prints no rail at all when the rail was refused", () => {
    const code = printed({ ticks: "off" });
    expect(code).not.toContain("ticks=");
    expect(tickSettingsOf({ ...defaultState(), ticks: "off" })).toBe(null);
  });

  it("keeps the sweep the engine already knows out of the code", () => {
    const code = printed();
    expect(code).not.toContain("arcSpan");
    expect(code).not.toContain("startAngle");
    expect(printed({ arcSpan: "half" })).toContain("arcSpan={Math.PI}");
    expect(printed({ arcSpan: "full" })).toContain("arcSpan={Math.PI * 2}");
    expect(printed({ startAngle: "top" })).toContain("startAngle={0}");
    expect(printed({ startAngle: "bottom" })).toContain("startAngle={Math.PI}");
  });

  it("writes a sweep as an expression, never as a decimal", () => {
    for (const id of ARC_SPAN_IDS) {
      const code = printed({ arcSpan: id });
      const expr = ARC_SPANS[id].expr;
      if (expr === "1.5 * Math.PI") {
        expect(code).not.toContain("arcSpan");
        continue;
      }
      expect(code).toContain(`arcSpan={${expr}}`);
      if (expr !== String(ARC_SPANS[id].value)) {
        expect(code).not.toContain(String(ARC_SPANS[id].value));
      }
    }
    expect(printed()).not.toContain("4.712");
  });

  it("prints a sweep the engine is going to clamp, and says nothing about the clamp", () => {
    const code = printed({ arcSpan: "sliver" });
    expect(code).toContain("arcSpan={0.02}");
    expect(arcSpanValueOf({ ...defaultState(), arcSpan: "sliver" })).toBe(0.02);
    expect(spanOf(0.02)).toBe(0.05);
    expect(spanOf(undefined)).toBe(ARC_SPAN_DEFAULT);
    expect(spanOf(99)).toBe(Math.PI * 2);
  });

  it("keeps the hole the engine assumes out of the code, and prints the others", () => {
    expect(printed()).not.toContain("innerRadius");
    expect(printed({ hole: "0.9" })).toContain("innerRadius={0.9}");
    expect(printed({ hole: "0.6" })).toContain("innerRadius={0.6}");
    expect(printed({ hole: "0" })).toContain("innerRadius={0}");
    expect(printed({ hole: "1" })).toContain("innerRadius={1}");
    expect(HOLES[HOLE_IDS[0]]).toBe(HOLE_DEFAULT);
  });

  it("prints the centre readout without a value, which is the trap", () => {
    const code = printed();
    expect(countOf(code, "<Chart.PieCenter")).toBe(1);
    const open = code.indexOf("<Chart.PieCenter");
    const body = code.slice(open, code.indexOf("/>", open));
    expect(body).toContain(`title="${CENTER_TITLE}"`);
    expect(body).toContain(`subtitle="${CENTER_SUBTITLE}"`);
    expect(body).not.toContain("value=");
    expect(centerSource).toContain("pres.total > 0");
    expect(seriesSource).toContain("total: max > min ? max : 0,");
  });

  it("prints the entrance only once it has been moved or switched off", () => {
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ duration: 400 })).toContain("animation={{ duration: 400 }}");
    expect(printed({ animType: "sweep" })).toContain('animation={{ type: "sweep" }}');
    expect(printed({ easing: "easeInOutCubic" })).toContain(
      'animation={{ easing: "easeInOutCubic" }}',
    );
    expect(printed({ animate: false, duration: 400, animType: "sweep" })).toContain(
      "animation={false}",
    );
    expect(printed({ animate: false, duration: 400, animType: "sweep" })).not.toContain(
      "duration: 400",
    );
  });

  it("prints the painter that was asked for and not the other", () => {
    expect(printed()).toContain("<Chart.Svg");
    expect(printed()).not.toContain("<Chart.Canvas");
    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).not.toContain("<Chart.Svg");
    expect(rendererOf({ ...defaultState(), renderer: "canvas" })).toBe("canvas");
  });

  it("prints the chrome only when it was asked for", () => {
    expect(countOf(printed(), "<Chart.Legend")).toBe(1);
    expect(countOf(printed(), "<Chart.Tooltip")).toBe(1);
    expect(countOf(printed(), "<Chart.Hover")).toBe(1);
    expect(printed({ legend: false })).not.toContain("<Chart.Legend");
    expect(printed({ popup: false })).not.toContain("<Chart.Tooltip");
    const noHover = printed({ hover: false });
    expect(noHover).not.toContain("<Chart.Hover");
    expect(noHover).not.toContain("<Chart.Tooltip");
    expect(printed({ popup: false, hover: false })).not.toContain("<Chart.Tooltip");
  });

  it("keeps the readers and the printer answering the same flags", () => {
    const state = defaultState();
    expect(legendOnOf(state)).toBe(true);
    expect(popupOnOf(state)).toBe(true);
    expect(legendOnOf({ ...state, legend: false })).toBe(false);
    expect(popupOnOf({ ...state, popup: false })).toBe(false);
    // The reader only answers its own lever, while the printer drops the card along with the
    // hover element: without that element the kit never answers the pointer, so a card with
    // no hover beside it would be a promise the snippet could not keep.
    expect(popupOnOf({ ...state, hover: false })).toBe(true);
    expect(printed({ hover: false })).not.toContain("<Chart.Tooltip");
  });

  it("prints the loader only with the loading flag, and names its kind", () => {
    expect(printed()).not.toContain("loading");
    expect(printed()).not.toContain("loaderType");
    const spinner = printed({ loading: true, loaderType: "spinner" });
    expect(countOf(spinner, " loading")).toBe(1);
    expect(spinner).toContain('loaderType="spinner"');
    expect(printed({ loading: true })).toContain('loaderType="skeleton"');
    expect(loaderTypeOf({ ...defaultState(), loading: true, loaderType: "nonsense" })).toBe(
      "skeleton",
    );
  });

  it("prints the root levers that are not the kit's own answer", () => {
    expect(printed()).toContain("height={380}");
    expect(printed()).not.toContain("hoverDim");
    expect(printed({ hoverDim: "0.4" })).toContain("hoverDim={0.4}");
    expect(printed({ height: 400 })).not.toContain("height={400}");
    expect(heightOf({ ...defaultState(), height: 400 })).toBe(400);
    expect(heightOf(defaultState())).toBe(380);
  });

  it("keeps the series name in the code even when it is the one the stage ships with", () => {
    expect(printed()).toContain('name="Burn rate"');
    expect(printed({ name: "Queue depth" })).toContain('name="Queue depth"');
    // Clearing the box is an answer, not an unanswered question: the reader keeps the word the
    // kit ships with, the stage keeps nothing, and the two agree on the emptiness. The kit puts
    // the series id on a chip whose name is missing, and an empty string is not missing — so the
    // chip the stage paints beside this snippet carries no word at all, exactly as printed.
    expect(nameOf({ ...defaultState(), name: "" })).toBe("");
    const cleared = printed({ name: "" });
    expect(cleared).toContain('name=""');
    expect(cleared).not.toContain('name="Burn rate"');
  });

  it("prints the target only while it is asked for, and its words only with it", () => {
    expect(printed()).toContain("target={90}");
    expect(printed()).toContain('targetLabel="Freeze line"');
    const noTarget = printed({ target: false });
    expect(noTarget).not.toContain("target=");
    expect(noTarget).not.toContain("targetLabel");
    expect(targetOnOf({ ...defaultState(), target: false })).toBe(false);
    expect(targetValueOf({ ...defaultState(), target: false })).toBe(undefined);
    expect(targetLabelOf({ ...defaultState(), target: false })).toBe(undefined);
    // Clearing the words does take them away: the dot stays and its words go, which is the only
    // way the reader can ask for a marker with no sentence beside it.
    expect(targetLabelOf({ ...defaultState(), targetLabel: "" })).toBe(undefined);
    const quiet = printed({ target: true, targetLabel: "" });
    expect(quiet).not.toContain("targetLabel");
    expect(quiet).toContain("target={90}");
    expect(printed({ targetValue: 100 })).toContain("target={100}");
  });

  it("prints a colour only when the caller named one", () => {
    expect(printed()).not.toContain("color=");
    expect(printed({ colorMode: "tone" })).toContain(`color="${TONE_NAME}"`);
    expect(printed({ colorMode: "unknown" })).toContain('color="chartreuse"');
    expect(printed({ colorMode: "literal" })).toContain('color="#7c3aed"');
    expect(colorOf(defaultState())).toBe(undefined);
    expect(colorOf({ ...defaultState(), colorMode: "nonsense" })).toBe(undefined);
  });

  it("prints a reading that is not a number as the kit will be handed it", () => {
    const code = printed({ nonFinite: true });
    expect(code).toContain("const reading = { value: Number.NaN, min: 0, max: 100 };");
    expect(readingOf({ ...defaultState(), nonFinite: true }).value).toBe(NAN_VALUE);
    expect(code).not.toContain("NaN on");
    expect(writtenOf({ ...defaultState(), nonFinite: true })).toContain("not a number at all");
  });

  it("prints every tag it uses as something the kit actually exports", () => {
    const code = printed({ renderer: "canvas", loading: true });
    const tags = [
      "Svg",
      "Canvas",
      "Title",
      "Gauge",
      "PieCenter",
      "Legend",
      "Tooltip",
      "Hover",
    ];
    for (const tag of tags) {
      const declared =
        barrelSource.includes(`${tag}: `) || barrelSource.includes(`\n  ${tag},`);
      expect(declared).toBe(true);
      expect(code.includes(`<Chart.${tag}`) || tag === "Svg" || tag === "Legend").toBe(true);
    }
    expect(barrelSource).toContain("Gauge: GaugeSeries,");
    expect(countOf(code, "<Chart.")).toBe(7);
  });

  it("prints no attribute the kit does not declare or read", () => {
    const code = printed({ renderer: "canvas", loading: true, hoverDim: "0.4", hole: "wide" });
    const declared = membersOf("GaugeSeriesProps");
    const gaugeBlock = code.slice(
      code.indexOf("<Chart.Gauge"),
      code.indexOf("/>", code.indexOf("<Chart.Gauge")),
    );
    const seriesAttrs = [...gaugeBlock.matchAll(/\n\s{10}([A-Za-z]+)[= ]/g)].map(
      (match) => match[1],
    );
    expect(seriesAttrs.length > 4).toBe(true);
    for (const attr of seriesAttrs) {
      expect(declared.has(attr)).toBe(true);
    }
    const rootRead: Record<string, string> = {
      height: "const height = heightProp ?? 400;",
      hoverDim: "const hoverDimValue = Math.max(0, Math.min(1, hoverDim ?? 1));",
      loaderType: 'loaderType = "skeleton",',
    };
    for (const [attr, line] of Object.entries(rootRead)) {
      expect(chartRootSource).toContain(line);
      expect(code).toContain(attr);
    }
    expect(chartRootSource).toContain(
      'const showSkeleton = boolLoading && loaderType === "skeleton";',
    );
    expect(propsSource).toContain("animation");
  });

  it("hands the reader the same words the stage writes under the chart", () => {
    const code = printed();
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(code).toContain(flat(writtenOf(defaultState())).replace(/\s+/g, " "));
    expect(code).toContain(readingLiteral(defaultState()));
    expect(code).toContain(zonesLiteral(defaultState()).split("\n")[1].trim());
    expect(printed({ reading: "co2" })).toContain("const reading = { value: 422.8, min: 280, max: 450 };");
  });

  it("says something beside every hoisted list, and nothing that cites source", () => {
    const comments = printedComments(printed());
    expect(comments.length).toBe(2);
    for (const comment of comments) {
      expect(hasCitation(comment)).toBe(false);
      expect(comment.length > 40).toBe(true);
    }
    expect(printed().split("\n").some((line) => line.includes("//"))).toBe(true);
  });
});

// ── The controls ────────────────────────────────────────────────────────────

describe("the controls", () => {
  it("groups the levers under four titles a reader can act on", () => {
    const titles = GAUGE_GROUPS.map((group) => group.title);
    expect(titles).toEqual(["The reading", "The shape of the sweep", "Chart chrome", "Entrance"]);
    const groups = new Set(GAUGE_FIELDS.map((field) => field.group));
    for (const group of groups) {
      const found = GAUGE_GROUPS.find((each) => each.id === group);
      expect(found).not.toBe(undefined);
      expect(titles).toContain(String(found?.title));
    }
  });

  it("keeps every source citation out of everything a reader reads", () => {
    const said: string[] = [];
    for (const group of GAUGE_GROUPS) said.push(group.title);
    for (const field of GAUGE_FIELDS) {
      said.push(field.label);
      if (field.kind === "text" && field.placeholder !== undefined) said.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options) {
          said.push(String(option.label ?? option.value ?? ""));
        }
      }
    }
    for (const source of GAUGE_CONFIG.data ?? []) {
      said.push(source.label);
      if (source.note !== undefined) said.push(source.note);
    }
    said.push(...hintStrings());
    said.push(...printedComments(printed()));
    said.push(...printedComments(printed({ renderer: "canvas", animate: false })));
    said.push(GAUGE_FILENAME, CHART_TITLE, CENTER_TITLE, CENTER_SUBTITLE);
    said.push(subtitleProbe(), writtenProbe());
    for (const line of said) expect(hasCitation(line)).toBe(false);
    expect(said.length > 60).toBe(true);
  });

  it("keeps citations out of the tables' prose too", () => {
    const rows = [
      ...GAUGE_ROOT_TABLE,
      ...GAUGE_SERIES_TABLE,
      ...GAUGE_CENTER_TABLE,
      ...GAUGE_FEATURES_TABLE,
    ];
    let checked = 0;
    for (const row of rows) {
      if (typeof row.description === "string") {
        expect(hasCitation(row.description)).toBe(false);
        checked += 1;
      }
    }
    expect(checked).toBe(rows.length);
  });

  it("offers every reading the fixture holds, and no others", () => {
    expect(optionsIn("reading")).toEqual([...READING_IDS]);
    for (const id of READING_IDS) {
      const reading = READINGS[id];
      expect(printed({ reading: id })).toContain(
        `const reading = { value: ${reading.value}, min: ${reading.min}, max: ${reading.max} };`,
      );
    }
  });

  it("offers seven band sets, each of which reaches the code", () => {
    expect(optionsIn("zones")).toEqual([...ZONE_SET_IDS]);
    for (const id of ZONE_SET_IDS) {
      const code = printed({ zones: id });
      const set = ZONE_SETS[id];
      if (set.length === 0) {
        expect(code).toContain("const zones = [];");
        continue;
      }
      for (const zone of set) {
        expect(code).toContain(
          `{ from: ${Number.isFinite(zone.from) ? zone.from : "Number.NaN"}, to: ${zone.to}, color: "${zone.color}" },`,
        );
      }
    }
    expect(ZONE_SET_IDS.length).toBe(7);
  });

  it("offers five rails whose printed keys are exactly the keys held", () => {
    expect(optionsIn("ticks")).toEqual([...TICK_SET_IDS]);
    for (const id of TICK_SET_IDS) {
      const settings = TICK_SETTINGS[id];
      const code = printed({ ticks: id });
      if (settings === null) {
        expect(code).not.toContain("ticks=");
        continue;
      }
      const parts: string[] = [];
      if (settings.count !== undefined) parts.push(`count: ${settings.count}`);
      if (settings.majorEvery !== undefined) parts.push(`majorEvery: ${settings.majorEvery}`);
      if (settings.length !== undefined) parts.push(`length: ${settings.length}`);
      expect(code).toContain(`ticks={{ ${parts.join(", ")} }}`);
    }
  });

  it("offers the sweeps, holes, starts, colours and loaders the fixture holds", () => {
    expect(optionsIn("arcSpan")).toEqual([...ARC_SPAN_IDS]);
    expect(optionsIn("hole")).toEqual(["0.78", "0.9", "0.6", "0", "1"]);
    expect(HOLE_IDS.length).toBe(optionsIn("hole").length);
    expect(optionsIn("startAngle")).toEqual(["kit", "bottom", "top"]);
    expect(optionsIn("colorMode")).toEqual([...COLOR_MODE_IDS]);
    expect(optionsIn("loaderType")).toEqual(["skeleton", "spinner", "progress"]);
    expect(optionsIn("renderer")).toEqual(["svg", "canvas"]);
    for (const mode of COLOR_MODE_IDS) {
      const value = COLOR_MODES[mode];
      const colour = colorOf({ ...defaultState(), colorMode: mode });
      expect(colour).toBe(value === "" ? undefined : value);
    }
  });

  it("holds every number inside the range it was given", () => {
    const numbers = GAUGE_FIELDS.filter((field) => field.kind === "number");
    expect(numbers.length).toBe(3);
    for (const field of numbers) {
      expect(typeof field.default).toBe("number");
      // A number field prints its value as a number; ``valueType`` belongs to choice fields,
      // which carry numeric strings, and putting it here would print ``{value}`` as a string.
      const typed = field as unknown as { valueType?: string };
      expect(typed.valueType).toBe(undefined);
      const min = field.min ?? -Infinity;
      const max = field.max ?? Infinity;
      expect(field.default >= min).toBe(true);
      expect(field.default <= max).toBe(true);
      expect(field.step === undefined || field.step > 0).toBe(true);
    }
  });

  it("keeps a numeric default off the two choices that hold numbers as text", () => {
    for (const id of ["hole", "hoverDim"]) {
      const field = choiceField(id);
      expect(field.valueType).toBe("number");
      expect(typeof field.default).toBe("string");
      expect(typeof field.docDefault).toBe("string");
    }
    expect(choiceField("hole").docDefault).toBe("0.78");
    expect(choiceField("hoverDim").docDefault).toBe("1");
  });

  it("falls back to the kit's own answer for nonsense from a control", () => {
    const state = defaultState();
    expect(readingIdOf({ ...state, reading: "sideways" })).toBe("kit");
    expect(zoneSetIdOf({ ...state, zones: "sideways" })).toBe("ramp");
    expect(tickSetIdOf({ ...state, ticks: "sideways" })).toBe("kit");
    expect(arcSpanIdOf({ ...state, arcSpan: "sideways" })).toBe("kit");
    expect(startAngleIdOf({ ...state, startAngle: "sideways" })).toBe("kit");
    expect(holeIdOf({ ...state, hole: "sideways" })).toBe("kit");
    expect(holeOf({ ...state, hole: "sideways" })).toBe(HOLE_DEFAULT);
    expect(holeOf({ ...state, hole: "0.5" })).toBe(0.5);
    expect(holeOf({ ...state, hole: "3" })).toBe(1);
    expect(holeOf({ ...state, hole: "-3" })).toBe(0);
    expect(hoverDimOf({ ...state, hoverDim: "sideways" })).toBe(1);
    expect(heightOf({ ...state, height: "sideways" })).toBe(380);
    expect(durationOf({ ...state, duration: "sideways" })).toBe(1000);
    expect(easingOf({ ...state, easing: 12 })).toBe("easeOutQuart");
    expect(loaderTypeOf({ ...state, loading: true, loaderType: 3 })).toBe("skeleton");
  });

  it("settles the animation the way the root would read it", () => {
    expect(animationOf(defaultState())).toBe(undefined);
    expect(animateOf(defaultState())).toBe(true);
    expect(animationOf({ ...defaultState(), animate: false })).toBe(false);
    expect(animationOf({ ...defaultState(), duration: 250 })).toEqual({ duration: 250 });
    expect(animationOf({ ...defaultState(), animType: "wipe", easing: "linear" })).toEqual({
      type: "wipe",
      easing: "linear",
    });
    expect(printed({ duration: 0 })).toContain("animation={{ duration: 0 }}");
  });

  it("makes every lever move the printed code", () => {
    const moved: Record<string, Changes> = {
      reading: { reading: "co2" },
      nonFinite: { nonFinite: true },
      zones: { zones: "gap" },
      ticks: { ticks: "dense" },
      colorMode: { colorMode: "tone" },
      arcSpan: { arcSpan: "half" },
      startAngle: { startAngle: "top" },
      target: { target: false },
      targetLabel: { targetLabel: "Ceiling" },
      renderer: { renderer: "canvas" },
      legend: { legend: false },
      popup: { popup: false },
      hover: { hover: false },
      loading: { loading: true },
      loaderType: { loading: true, loaderType: "spinner" },
      animate: { animate: false },
      animType: { animType: "sweep" },
      easing: { easing: "easeInOutCubic" },
      duration: { duration: 400 },
    };
    const base = printed();
    expect(Object.keys(moved).sort()).toEqual([...GAUGE_LEVER_IDS].sort());
    for (const [id, changes] of Object.entries(moved)) {
      expect(printed(changes) !== base).toBe(true);
      expect(GAUGE_LEVER_IDS.includes(id)).toBe(true);
    }
  });

  it("holds the prop-carrying fields to one attribute each", () => {
    const props = GAUGE_FIELDS.filter((field) => field.prop !== null).map((field) => field.id);
    expect(props.sort()).toEqual(["height", "hole", "hoverDim", "name", "targetValue"]);
    expect(GAUGE_FIELD_IDS.length).toBe(GAUGE_FIELDS.length);
    expect(new Set(GAUGE_FIELD_IDS).size).toBe(GAUGE_FIELDS.length);
    expect(GAUGE_FIELDS.length).toBe(24);
  });

  it("gives the Code view and the stage the same rows to choose from", () => {
    for (const id of ["reading", "zones", "ticks", "arcSpan", "hole", "startAngle", "colorMode"]) {
      const values = optionsIn(id);
      expect(values.length > 1).toBe(true);
      const seen = new Set(values);
      expect(seen.size).toBe(values.length);
      expect(values.includes(choiceField(id).default as string)).toBe(true);
    }
  });
});

// ── The code and the painting agree ─────────────────────────────────────────

describe("the code the Code view prints is the code the stage paints", () => {
  it("reads the reading off one object for both", () => {
    const state = { ...defaultState(), reading: "co2" };
    const code = printed({ reading: "co2" });
    const reading = readingOf(state);
    expect(reading.value).toBe(422.8);
    expect(code).toContain(`{ value: ${reading.value}, min: ${reading.min}, max: ${reading.max} }`);
    expect(readingOf({ ...defaultState(), reading: "floor" }).value).toBe(-12);
    expect(clampedValueOf(READINGS.floor)).toBe(0);
  });

  it("paints the bands the code names, in the order the code names them", () => {
    const zones = zonesOf({ ...defaultState(), zones: "ramp" });
    expect(zones.length).toBe(3);
    expect(printed({ zones: "ramp" })).toContain(
      `{ from: ${zones[0].from}, to: ${zones[0].to}, color: "${zones[0].color}" },`,
    );
    expect(zonesOf({ ...defaultState(), zones: "none" })).toEqual([]);
  });

  it("replays the entrance for what redraws and stays put for what is only a colour", () => {
    const base = replayKeyOf(defaultState());
    expect(replayKeyOf({ ...defaultState(), name: "Queue depth" })).toBe(base);
    // The colour is keyed in on purpose: the swatch and the centre's hovered figure are
    // memoised off the descriptor, so a remount is the only way they follow the lever.
    expect(replayKeyOf({ ...defaultState(), colorMode: "tone" })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), reading: "full" })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), zones: "gap" })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), ticks: "dense" })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), arcSpan: "half" })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), hole: "wide" })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), renderer: "canvas" })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), target: false })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), loading: true })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), height: 500 })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), duration: 200 })).not.toBe(base);
  });

  it("moves the replay key with the rail, because the rim is measured from it", () => {
    const withRail = replayKeyOf(defaultState());
    expect(withRail).toContain(tickSetIdOf(defaultState()));
    expect(replayKeyOf({ ...defaultState(), ticks: "off" })).not.toBe(withRail);
    expect(tickShape(TICK_SETTINGS.kit)).toEqual({
      count: TICK_DEFAULTS.count,
      majorEvery: TICK_DEFAULTS.majorEvery,
      length: TICK_DEFAULTS.length,
    });
  });

  it("keeps the two painters apart in code and in key", () => {
    expect(printed({ renderer: "canvas" })).toContain("<Chart.Canvas");
    expect(replayKeyOf({ ...defaultState(), renderer: "canvas" })).not.toBe(
      replayKeyOf(defaultState()),
    );
    expect(seriesSource).toContain('if (renderer !== "svg") return null;');
  });

  it("names the fallback grey once, in the fixture that paints with it", () => {
    expect(fallbackOf()).toBe(FALLBACK_HEX);
    expect(engineSource).toContain(`const fallbackColor = "${FALLBACK_HEX}";`);
    expect(printed().includes(FALLBACK_HEX)).toBe(false);
  });
});

// ── The prop tables ─────────────────────────────────────────────────────────

describe("the prop tables", () => {
  it("declares exactly the members of GaugeSeriesProps", () => {
    const declared = membersOf("GaugeSeriesProps");
    const named = GAUGE_SERIES_TABLE.map((row) => row.name);
    expect(named.sort()).toEqual([...declared].sort());
    expect(declared.has("value")).toBe(true);
    expect(declared.has("targetLabel")).toBe(true);
    expect(named.some((name) => name.includes("()"))).toBe(false);
  });

  it("splits compound rows and skips the tag rows", () => {
    const names = GAUGE_FEATURES_TABLE.map((row) => row.name);
    for (const name of names) expect(name.includes("()")).toBe(false);
    const members = names
      .flatMap((name) => name.split(" · ").map((part) => part.trim()))
      .filter((part) => !part.includes("."));
    expect(members.length > 3).toBe(true);
    const legend = membersOf("LegendProps");
    const tooltip = membersOf("TooltipProps");
    for (const member of members) {
      expect(legend.has(member) || tooltip.has(member)).toBe(true);
    }
  });

  it("states the centre's members as the kit declares them", () => {
    const declared = membersOf("PieCenterProps");
    const named = GAUGE_CENTER_TABLE.map((row) => row.name);
    expect(named.sort()).toEqual([...declared].sort());
    expect(declared.has("render")).toBe(true);
    expect(centerSource).toContain("if (!pres || pres.innerRadius <= 0) return null;");
    expect(centerSource).toContain("const boxW = Math.max(80, pres.innerRadius * 1.7);");
  });

  it("gives each documented default as the line that applies it", () => {
    const byName = new Map(GAUGE_SERIES_TABLE.map((row) => [row.name, row]));
    expect(byName.get("min")?.default).toBe("0");
    expect(byName.get("max")?.default).toBe("100");
    expect(byName.get("innerRadius")?.default).toBe("0.78");
    expect(utilsSource).toContain("gaugeMin: gp.min ?? 0,");
    expect(utilsSource).toContain("gaugeMax: gp.max ?? 100,");
    expect(utilsSource).toContain("gaugeInnerRadius: gp.innerRadius ?? 0.78,");
    expect(byName.get("id")?.default).toContain("series-${index}");
    expect(utilsSource).toContain("series-${index}");
    expect(byName.get("arcSpan")?.default).toBe("1.5 * Math.PI");
    expect(engineSource).toContain("input.arcSpan ?? 1.5 * Math.PI");
    expect(engineSource).toContain("input.innerRadiusRatio ?? 0.78");
  });

  it("tells the truth about color where the kit's own comment does not", () => {
    const row = GAUGE_SERIES_TABLE.find((each) => each.name === "color");
    expect(row).not.toBe(undefined);
    const description = String(row?.description ?? "");
    expect(description).toContain("doc comment");
    expect(description).toContain("constant in the engine");
    expect(description).toContain("legend swatch");
    expect(engineSource).toContain(`const fallbackColor = "${FALLBACK_HEX}";`);
    expect(pageSource).toContain("{FALLBACK_HEX}");
    expect(pageSource).toContain("the grey the engine keeps for itself");
    expect(interfaceBlock("GaugeSeriesProps")).toContain(
      "Fallback color when no zones cover a span.",
    );
    expect(seriesSource).toContain('const baseColor = state?.color ?? "#8b5cf6";');
    expect(pageSource).toContain("PALETTE_FIRST");
    expect(pageSource).toContain("{TONE_NAME}");
    expect(pageSource).toContain("while every fill stays put");
  });

  it("documents the root's defaults as the root applies them", () => {
    const byName = new Map(GAUGE_ROOT_TABLE.map((row) => [row.name, row]));
    expect(byName.get("height")?.default).toBe("400");
    expect(byName.get("loaderType")?.default).toBe('"skeleton"');
    expect(byName.get("hoverDim")?.default).toBe("1");
    expect(byName.get("loading")?.default).toBe("false");
    expect(chartRootSource).toContain("const height = heightProp ?? 400;");
    expect(chartRootSource).toContain('loaderType = "skeleton",');
    expect(chartRootSource).toContain("Math.max(0, Math.min(1, hoverDim ?? 1))");
    const described = String(byName.get("hoverDim")?.description ?? "");
    expect(described).toContain("never looked at");
  });

  it("keeps the four tables four, and each one titled", () => {
    expect(GAUGE_ROOT_TABLE.length).toBe(8);
    expect(GAUGE_SERIES_TABLE.length).toBe(14);
    expect(GAUGE_CENTER_TABLE.length).toBe(6);
    expect(GAUGE_FEATURES_TABLE.length).toBe(6);
    for (const row of [...GAUGE_ROOT_TABLE, ...GAUGE_SERIES_TABLE]) {
      expect(row.type.length > 0).toBe(true);
      expect(String(row.description).length > 30).toBe(true);
    }
    for (const title of ["Chart.Svg / Chart.Canvas", "Chart.Gauge", "Chart.PieCenter"]) {
      expect(pageSource).toContain(`title="${title}"`);
    }
  });
});

// ── The excerpts ────────────────────────────────────────────────────────────

describe("the excerpts", () => {
  const all = [...GAUGE_SERIES_EXCERPTS, ...GAUGE_ENGINE_EXCERPTS, ...GAUGE_ROOT_EXCERPTS];

  const chartFileOf = (filename: string): string =>
    chartFile(filename.split("chart/").pop() ?? filename);

  it("quotes at least twelve stretches of the kit", () => {
    expect(all.length >= 12).toBe(true);
    expect(GAUGE_SERIES_EXCERPTS.length >= 4).toBe(true);
    expect(GAUGE_ENGINE_EXCERPTS.length >= 4).toBe(true);
    expect(GAUGE_ROOT_EXCERPTS.length >= 3).toBe(true);
  });

  it("names a real file and a real stretch for every one", () => {
    for (const excerpt of all) {
      expect(excerpt.from.length > 12).toBe(true);
      expect(excerpt.code.length > 4).toBe(true);
      expect(excerpt.filename.startsWith("react/src/components/chart/")).toBe(true);
      expect(() => chartFileOf(excerpt.filename)).not.toThrow();
    }
  });

  it("quotes lines that are in the file it says they came from", () => {
    for (const excerpt of all) {
      const source = chartFileOf(excerpt.filename);
      const available = new Set(
        source
          .split("\n")
          .map((line) => line.trim())
          .filter((line) => line !== ""),
      );
      const body = excerpt.code
        .split("\n")
        .map((line) => line.replace(/^\s+/, "").split("…")[0].trim())
        .filter((line) => line !== "");
      expect(body.length > 1).toBe(true);
      for (const line of body) {
        expect(available.has(line)).toBe(true);
      }
    }
  });

  it("puts each excerpt on the page with its own attribution", () => {
    expect(countOf(pageSource, "<A11yCode")).toBe(3);
    expect(countOf(pageSource, "{excerpt.from}")).toBe(3);
    expect(countOf(pageSource, "{excerpt.code}")).toBe(3);
    expect(countOf(pageSource, ".map((excerpt) =>")).toBe(3);
    for (const list of ["GAUGE_SERIES_EXCERPTS", "GAUGE_ENGINE_EXCERPTS", "GAUGE_ROOT_EXCERPTS"]) {
      expect(pageSource).toContain(list);
    }
  });

  it("quotes the arithmetic the page says the engine does", () => {
    expect(engineSource).toContain("export const GAUGE_ZONE_SUBDIVISIONS = 16;");
    expect(engineSource).toContain("const ok = Number.isFinite(min) && Number.isFinite(max) && span > 0;");
    expect(engineSource).toContain("Number.isFinite(input.value) ? input.value : min");
    expect(engineSource).toContain("z.to > z.from");
    expect(engineSource).toContain("Math.max(min, z.from)");
    expect(engineSource).toContain(".sort((a, b) => a.from - b.from)");
    expect(engineSource).toContain("valueFraction >= 1");
    expect(engineSource).toContain("for (let i = 0; tickCount > 0 && i <= tickCount; i++)");
    expect(engineSource).toContain("major: i % majorEvery === 0,");
  });

  it("quotes the painting the page says the series does", () => {
    expect(seriesSource).toContain('const tone = resolveToneHex("red", 0);');
    expect(themeSource).toContain('red: "#ef4444",');
    expect(TARGET_HEX).toBe("#ef4444");
    expect(seriesSource).toContain("opacity={0.35}");
    expect(seriesSource).toContain("strokeWidth={t.major ? 1.5 : 1}");
    expect(seriesSource).toContain("strokeWidth={2}");
    expect(seriesSource).toContain("Math.max(0.0001, sweep)");
    expect(seriesSource).toContain("name: d.name ?? \"Gauge\",");
  });

  it("quotes the root about the dial it excuses", () => {
    expect(chartRootSource).toContain('d.type === "gauge" ? false');
    expect(chartRootSource).toContain("const outer = Math.min(area.width, area.height) / 2 - 8;");
    expect(chartRootSource).toContain("const inner = outer * (d.gaugeInnerRadius ?? 0.78);");
    expect(chartRootSource).toContain("if (dist < inner * 0.9 || dist > outer * 1.1) return null;");
    expect(chartRootSource).toContain("if (a > sweep) return null;");
  });
});

// ── Helpers the citation sweep uses, kept honest by their own shape ─────────

function subtitleProbe(): string {
  return flat(printed()).match(/subtitle="[^"]+"/)?.[0] ?? "";
}

function writtenProbe(): string {
  return writtenOf(defaultState());
}

/** The keyboard rows, read out of the page file that exports them. */
const keyboardRows = (): { keys: string[]; action: string }[] => {
  const start = pageSource.indexOf("export const GAUGE_KEYBOARD");
  if (start < 0) throw new Error("the page exports no keyboard table");
  const block = pageSource.slice(start, pageSource.indexOf("];", start));
  return [...block.matchAll(/keys: \[([^\]]*)\],\s*action:\s*"([^"]+)"/g)].map((match) => ({
    keys: match[1]
      .split(",")
      .map((piece) => piece.trim().replace(/^"|"$/g, ""))
      .filter((piece) => piece !== ""),
    action: match[2],
  }));
};

// ── The keyboard table ──────────────────────────────────────────────────────

describe("the keyboard table", () => {
  it("has three rows, and they are Tab, Enter and Space", () => {
    const rows = keyboardRows();
    expect(rows.length).toBe(3);
    expect(rows.map((row) => row.keys.join("+"))).toEqual(["Tab", "Enter", "Space"]);
    for (const row of rows) expect(row.keys.length).toBe(1);
  });

  it("says what each row does, and cites no source while doing it", () => {
    for (const row of keyboardRows()) {
      expect(row.action.length > 30).toBe(true);
      expect(hasCitation(row.action)).toBe(false);
    }
    expect(pageSource).toContain("<KeyboardSupportTable bindings={GAUGE_KEYBOARD} />");
  });

  it("invents no binding, because the chart tree has no key handling at all", () => {
    const all = chartSources()
      .map((source) => source.text)
      .join("\n");
    expect(/onKeyDown|onKeyUp|onKeyPress|e\.key|tabIndex|\.focus\(/.test(all)).toBe(false);
  });

  it("credits the browser for the chip it makes focusable", () => {
    expect(legendSource).toContain("type=\"button\"");
    expect(legendSource).toContain("aria-pressed={!e.hidden}");
    expect(legendSource).toContain("line-through");
    expect(keyboardRows()[2].action).toContain("because a chip is a button");
  });
});

// ── The claims the page makes ───────────────────────────────────────────────

describe("the claims on the page", () => {
  const page = flat(pageSource);

  it("says the engine, not the caller, owns the grey", () => {
    expect(engineSource).toContain('const fallbackColor = "#e5e7eb";');
    expect(page).toContain("paints the stretches nobody covered in its own grey");
    expect(page).toContain("the grey the engine keeps for itself");
  });

  it("says the answered band is wider than the painted rim", () => {
    expect(chartRootSource).toContain("const outer = Math.min(area.width, area.height) / 2 - 8;");
    expect(seriesSource).toContain(
      "Math.min(area.width, area.height) / 2 - 8 - ((d?.gaugeTicks?.length ?? 8) + 10),",
    );
    expect(page).toContain("measures a band the painted arc was never given");
    expect(page).toContain("subtracts a whole rail&apos;s worth of room first");
  });

  it("says a rail of n paints n plus one marks", () => {
    expect(engineSource).toContain("for (let i = 0; tickCount > 0 && i <= tickCount; i++)");
    expect(page).toContain("one mark more than the count");
    expect(page).toContain("majors stroked at");
  });

  it("says the readout leaves when the hole leaves", () => {
    expect(centerSource).toContain("if (!pres || pres.innerRadius <= 0) return null;");
    expect(page).toContain("the readout unmounts itself when the geometry hands it a hole of zero");
  });

  it("says the unhovered figure is the ceiling of the span", () => {
    expect(seriesSource).toContain("total: max > min ? max : 0,");
    expect(page).toContain("the ceiling of the span");
  });

  it("says which levers the dial never reads", () => {
    expect(seriesSource).not.toContain("hoverDim");
    expect(seriesSource).not.toContain("animType");
    expect(seriesSource).not.toContain("easing");
    expect(page).toContain("the prop this page has a control for and no use for");
  });

  it("says the dial is excused from the emptiness test by name", () => {
    expect(chartRootSource).toContain('d.type === "gauge" ? false');
    expect(page).toContain("excused from the emptiness test, by name");
    expect(page).toContain(
      "to see this chart without its dial, since a gauge is excused from the emptiness test by name",
    );
  });

  it("says a live reading snaps rather than sweeping", () => {
    expect(chartRootSource).toContain("const dataSig = useMemo(");
    expect(chartRootSource).toContain("${a.length}");
    expect(utilsSource).toContain("data: [],");
    expect(page).toContain("snaps to the new reading rather than sweeping to it");
    expect(pageSource).toContain("morphs smoothly between readings");
  });

  it("says the pointer is answered only with the hover element", () => {
    expect(chartRootSource).toContain("const hoverEnabled = summary.hoverEnabled;");
    expect(chartRootSource).toContain("if (!hoverEnabled) return;");
    expect(hoverSource).toContain("return null;");
    expect(page).toContain("The pointer is answered only if the chart contains");
  });

  it("says the target is red whatever the colour prop says", () => {
    expect(seriesSource).toContain('const tone = resolveToneHex("red", 0);');
    expect(themeSource).toContain('red: "#ef4444",');
    expect(pageSource).toContain("{TARGET_HEX}");
    expect(pageSource).toContain("{TONE_HEX}");
    expect(TONE_NAME).toBe("fuchsia");
    expect(themeSource).toContain(`fuchsia: "${TONE_HEX}",`);
    expect(TONE_HEX).not.toBe(PALETTE_FIRST);
    expect(TARGET_HEX).toBe("#ef4444");
    expect(page).toContain(
      "is painted <C>{TARGET_HEX}</C> whatever <C>color</C> says, at the middle of the band&apos;s thickness",
    );
  });

  it("says the canvas painter leaves nothing in the document", () => {
    expect(seriesSource).toContain('if (renderer !== "svg") return null;');
    expect(page).toContain("keeps no band, segments, rail or dot in the tree");
  });

  it("says a reading is clamped for the arc and quoted as typed for the card", () => {
    expect(engineSource).toContain(
      "Math.max(min, Math.min(max, Number.isFinite(input.value) ? input.value : min))",
    );
    expect(chartRootSource).toContain("d.gaugeValue ?? 0");
    expect(page).toContain("while the arc was drawn from the clamped one");
    expect(page).toContain("over an arc sitting on the floor");
  });

  it("says the band is cut into sixteen pieces per stretch", () => {
    expect(engineSource).toContain("export const GAUGE_ZONE_SUBDIVISIONS = 16;");
    expect(ZONE_SUBDIVISIONS).toBe(16);
    expect(page).toContain("sixteen segments per colour");
  });

  it("says an unknown tone is a fall-through, not an error", () => {
    expect(page).toContain("it is a fall-through");
    expect(page).toContain("{PALETTE_FIRST}");
    expect(seriesSource).toContain('const baseColor = state?.color ?? "#8b5cf6";');
    expect(PALETTE_FIRST).toBe("#8b5cf6");
  });

  it("says the entrance squeezes each segment rather than sweeping round", () => {
    expect(seriesSource).toContain("Math.max(0.0001, sweep)");
    expect(page).toContain("endAngle = startAngle + max(0.0001, full * p)");
  });

  it("says nothing about a dial can be steered from the keyboard", () => {
    expect(page).toContain("The rail is not a slider and the dot is not a handle");
    expect(page).toContain("no element in this chart carries a tabindex");
  });
});

// ── The shipped examples stay shipped ───────────────────────────────────────

describe("the shipped examples", () => {
  it("keeps all three cards and their raw sources on the page", () => {
    for (const file of ["GaugeSloBurn", "GaugeTemperature", "GaugeCo2"]) {
      expect(pageSource).toContain(`./examples/${file}`);
      expect(pageSource).toContain(`./examples/${file}.tsx?raw`);
    }
    expect(countOf(pageSource, "<ExampleCard")).toBe(3);
    expect(pageSource).toContain('title="Edge SLO burn guardrail"');
    expect(pageSource).toContain("Atmospheric CO");
    expect(pageSource).toContain('title="Global temperature anomaly"');
  });

  it("keeps the burn-rate example on a rail and a target, with no sweep of its own", () => {
    expect(sloSource).toContain("ticks={{ count: 40, majorEvery: 5, length: 9 }}");
    expect(sloSource).toContain("target={90}");
    expect(sloSource).not.toContain("arcSpan");
    expect(sloSource).not.toContain("innerRadius");
    expect(sloSource).not.toContain("targetLabel");
    expect(sloSource).toContain('title="Burn rate"');
  });

  it("keeps the temperature example as the one that moves the sweep and the start", () => {
    expect(tempSource).toContain("arcSpan={Math.PI}");
    expect(tempSource).toContain("startAngle={Math.PI}");
    expect(tempSource).toContain("innerRadius={0.62}");
    expect(tempSource).toContain("target={target}");
    expect(tempSource).toContain("targetLabel={targetLabel}");
    expect(tempSource).not.toContain("ticks=");
  });

  it("keeps the CO2 example as the one with the render prop and no rail", () => {
    expect(co2Source).toContain("arcSpan={(290 / 360) * Math.PI * 2}");
    expect(co2Source).toContain("innerRadius={0.8}");
    expect(co2Source).toContain("render={");
    expect(co2Source).not.toContain("ticks=");
    expect(co2Source).not.toContain("target=");
  });

  it("takes the two live figures from the data file the page also quotes", () => {
    const data = read("./data.ts");
    expect(data).toContain("export const gaugeCo2 = {");
    expect(data).toContain("export const gaugeTemp = {");
    expect(data).toContain("422.8");
    expect(data).toContain("value: 1.47");
    expect(data).toContain("Paris 1.5");
    expect(tempSource).toContain("gaugeTemp");
    expect(co2Source).toContain("gaugeCo2");
  });

  it("uses the same three tags the snippet uses", () => {
    for (const source of [sloSource, tempSource, co2Source]) {
      expect(source).toContain("<Chart.Gauge");
      expect(source).toContain("<Chart.PieCenter");
    }
    expect(sloSource).toContain("useState");
    expect(sloSource).toContain("setInterval");
  });
});

// ── Internationalisation ────────────────────────────────────────────────────

describe("the internationalization claims", () => {
  const allSources = chartSources()
    .map((source) => source.text)
    .join("\n");
  const page = flat(pageSource);

  it("uses no translation machinery anywhere in the chart tree", () => {
    expect(/useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./.test(allSources)).toBe(false);
  });

  it("finds the one translated word three levels up, not here", () => {
    expect(SPINNER_LOADING_KEY).toBe("kit.spinner.loading");
    expect(read("../../../../../../react/src/components/Spinner.tsx")).toContain(
      't("kit.spinner.loading")',
    );
    expect(JSON.stringify(EN_KIT_CATALOG)).toContain(
      `"spinner":{"loading":"${SPINNER_LOADING_EN}"}`,
    );
    expect(SPINNER_LOADING_EN).toBe("Loading");
    expect(SPINNER_LOADING_DE).toBe("Wird geladen");
    expect(JSON.stringify(DE_KIT_CATALOG)).toContain(`"Wird geladen"`);
  });

  it("holds no key a chart could ask for", () => {
    const keys: string[] = [];
    for (const catalogue of [
      read("../../../../../../common/i18n/builtIn/en.ts"),
      read("../../../../../../common/i18n/builtIn/de.ts"),
    ]) {
      for (const match of catalogue.matchAll(/^ {2,6}([A-Za-z][A-Za-z0-9_]*): /gm)) {
        keys.push(match[1]);
      }
    }
    expect(keys.length > 40).toBe(true);
    for (const key of keys) {
      expect(["gauge", "pie", "piecenter", "gaugeseries", "chart", "chartgauge"]).not.toContain(
        key.toLowerCase(),
      );
    }
    expect(keys.filter((key) => /^(gauge|pie)/i.test(key))).toEqual([]);
    expect(keys).not.toContain("chart");
  });

  it("names siblings that really do carry keys, in both catalogues", () => {
    const sentence = GAUGE_NEVER_IN_CATALOG[1];
    for (const name of ["taskboard", "gantt", "table", "picker"]) {
      expect(sentence).toContain(name.replace("taskboard", "task board"));
      for (const both of [JSON.stringify(EN_KIT_CATALOG), JSON.stringify(DE_KIT_CATALOG)]) {
        expect(both).toContain(`"${name}"`);
      }
    }
  });

  it("shows that the English-only strings are typed, not looked up", () => {
    for (const line of GAUGE_ENGLISH_ONLY) expect(hasCitation(line)).toBe(false);
    expect(chartRootSource).toContain("No data");
    expect(chartRootSource).toContain("Chart failed to render");
    expect(GAUGE_ENGLISH_ONLY.length).toBe(3);
    for (const line of GAUGE_TRANSLATED_BY_CALLER) expect(hasCitation(line)).toBe(false);
    expect(GAUGE_TRANSLATED_BY_CALLER.length).toBe(2);
  });

  it("says so on the page, with the strings the page prints", () => {
    expect(pageSource).toContain("GAUGE_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("GAUGE_ENGLISH_ONLY");
    expect(pageSource).toContain("{SPINNER_LOADING_KEY}");
    expect(pageSource).toContain("{SPINNER_LOADING_EN}");
    expect(pageSource).toContain("{SPINNER_LOADING_DE}");
    expect(page).toContain("Nothing is written for RTL");
  });
});

// ── The fixture's arithmetic ────────────────────────────────────────────────

describe("the fixture's numbers", () => {
  const kit = READINGS.kit;

  it("clamps the span the way the engine clamps it", () => {
    expect(spanOf(undefined)).toBe(1.5 * Math.PI);
    expect(spanOf(0.02)).toBe(0.05);
    expect(spanOf(Math.PI * 4)).toBe(Math.PI * 2);
    expect(startOf(Math.PI * 1.5)).toBeCloseTo(Math.PI + (Math.PI * 2 - Math.PI * 1.5) / 2, 10);
    expect(startOf(Math.PI, 0)).toBe(0);
    expect(spanUsable(40, 40)).toBe(false);
    expect(spanUsable(0, 100)).toBe(true);
    expect(spanUsable(Number.NaN, 100)).toBe(false);
  });

  it("holds each reading where the engine will put it", () => {
    for (const id of READING_IDS) {
      const reading = READINGS[id];
      const clamped = clampedValueOf(reading);
      expect(clamped >= reading.min).toBe(true);
      expect(clamped <= reading.max).toBe(true);
      expect(fractionOf(reading) >= 0).toBe(true);
      expect(fractionOf(reading) <= 1).toBe(true);
    }
    expect(clampedValueOf(READINGS.floor)).toBe(0);
    expect(fractionOf(READINGS.floor)).toBe(0);
    expect(fractionOf(READINGS.full)).toBe(1);
    expect(trackExpected(READINGS.full)).toBe(false);
    expect(trackExpected(kit)).toBe(true);
    expect(clampedValueOf({ ...kit, value: Number.NaN })).toBe(0);
    expect(fractionOf(READINGS.flat)).toBe(0);
    expect(trackExpected(READINGS.flat)).toBe(true);
  });

  it("puts a point where the kit's own gaugePoint puts it", () => {
    expect(gaugePointOf(0, 0, 10, 0)).toEqual({ x: 0, y: -10 });
    const quarter = gaugePointOf(0, 0, 10, Math.PI / 2);
    expect(quarter.x).toBeCloseTo(10, 10);
    expect(quarter.y).toBeCloseTo(0, 10);
    expect(innerRadiusOf(100, 0.78)).toBeCloseTo(78, 10);
    expect(innerRadiusOf(100, 3)).toBeCloseTo(100, 10);
    expect(innerRadiusOf(100, -1)).toBe(0);
  });

  it("mixes two colours the way the engine mixes them", () => {
    expect(lerpHex("#000000", "#ffffff", 0)).toBe("#000000");
    expect(lerpHex("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(lerpHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(engineSource).toContain(
      "const c = pa.map((av, i) => Math.round(av + (pb[i] - av) * t));",
    );
  });

  it("keeps each zone set to the stretches the engine would paint", () => {
    expect(coverageOf(ZONE_SETS.ramp, kit).length).toBe(3);
    expect(coverageOf(ZONE_SETS.ramp, kit).every((run) => run.color !== FALLBACK_HEX)).toBe(true);
    const gap = coverageOf(ZONE_SETS.gap, kit);
    expect(gap.length).toBe(5);
    expect(gap.filter((run) => run.color === FALLBACK_HEX).length).toBe(3);
    expect(coverageOf(ZONE_SETS.none, kit)).toEqual([
      { from: 0, to: 100, color: FALLBACK_HEX },
    ]);
    expect(coverageOf(ZONE_SETS.broken, kit).length).toBe(1);
    expect(coverageOf(ZONE_SETS.single, kit).filter((r) => r.color === FALLBACK_HEX).length).toBe(2);
    expect(coverageOf(ZONE_SETS.overlap, kit).length).toBe(4);
  });

  it("paints sixteen segments for every stretch, blended only towards a zone", () => {
    for (const id of ZONE_SET_IDS) {
      const colours = segmentColorsOf(ZONE_SETS[id], kit);
      expect(colours.length).toBe(segmentCountOf(ZONE_SETS[id], kit));
      expect(colours.length % ZONE_SUBDIVISIONS).toBe(0);
    }
    const gap = segmentColorsOf(ZONE_SETS.gap, kit);
    expect(gap[0]).toBe(FALLBACK_HEX);
    expect(new Set(gap.slice(0, 16)).size).toBe(1);
    const ramp = segmentColorsOf(ZONE_SETS.ramp, kit);
    expect(new Set(ramp.slice(0, 16)).size > 1).toBe(true);
    expect(ramp[0]).not.toBe(ZONE_SETS.ramp[0].color);
  });

  it("counts the marks the engine counts, and majors the ones it majors", () => {
    const marks = ticksOf(TICK_SETTINGS.kit, kit, spanOf(undefined), startOf(spanOf(undefined)));
    expect(marks.length).toBe(TICK_DEFAULTS.count + 1);
    expect(marks.filter((mark) => mark.major).length).toBe(5);
    expect(marks[0].major).toBe(true);
    expect(marks[1].major).toBe(false);
    expect(ticksOf(TICK_SETTINGS.off, kit, 1, 0)).toEqual([]);
    expect(ticksOf(TICK_SETTINGS.dense, READINGS.flat, 1, 0)).toEqual([]);
    const coarse = ticksOf(TICK_SETTINGS.coarse, kit, Math.PI, 0);
    expect(coarse.length).toBe(9);
    expect(coarse[8].angle).toBeCloseTo(Math.PI, 10);
    expect(GAP_VALUE > 45 && GAP_VALUE < 65).toBe(true);
    expect(OVERLAP_VALUE > 40 && OVERLAP_VALUE < 60).toBe(true);
  });

  it("writes a compact figure with the kit's own thresholds", () => {
    const scales = chartFile("engine/scales.ts");
    expect(scales).toContain("export function formatSI(value: number): string {");
    expect(scales).toContain("if (abs >= 1_000_000_000)");
    expect(scales).toContain("if (abs >= 1_000_000)");
    expect(scales).toContain("if (abs >= 10_000)");
    expect(siOf(1000)).toBe("1000");
    expect(siOf(12345)).toBe("12.3k");
    expect(siOf(1500000)).toBe("1.5M");
    expect(siOf(2.004)).toBe("2");
    expect(siOf(2.5)).toBe("2.5");
    expect(siOf(Number.NaN)).toBe("NaN");
    expect(centerSource).toContain("formatSI(v)");
  });

  it("leaves the tables, the hints and the reading copy free of citations", () => {
    const said = [
      ...GAUGE_TRANSLATED_BY_CALLER,
      ...GAUGE_ENGLISH_ONLY,
      ...GAUGE_NEVER_IN_CATALOG,
      ...hintStrings(),
      ...[...GAUGE_SERIES_TABLE, ...GAUGE_CENTER_TABLE].map((row) => String(row.description)),
      written(READINGS.kit),
      written(READINGS.flat),
      subtitleFor(READINGS.kit, "svg"),
      subtitleFor(READINGS.co2, "canvas"),
    ];
    for (const line of said) expect(hasCitation(line)).toBe(false);
    expect(said.length > 30).toBe(true);
    expect(hintStrings().length > 20).toBe(true);
    expect(written(READINGS.flat)).toContain("40 on a span of 40 to 40");
    expect(subtitleFor(READINGS.co2, "canvas")).toContain("canvas painter keeps no paths");
  });
});
