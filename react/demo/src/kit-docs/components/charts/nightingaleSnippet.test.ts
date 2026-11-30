/**
 * The Nightingale page's snippet tests. These read the kit's own source from disk and the
 * playground's printer, and hold the page to both: every attribute the Code view prints is one the
 * kit declares and does not already apply by default; the rose prints as a rose — equal wedges with
 * the number on the radius; every row of the four prop tables is a member of the interface it
 * claims, with the default the kit really applies; every quoted line is byte-identical to the file
 * it says it came from; the three rows of the keyboard table are the only three the chart can
 * answer, because the chart tree has no key handling at all; and the strings the kit writes itself
 * are English with no dictionary behind them, except the spinner's, which belongs to a component
 * three levels up.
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
  BAND_SETS,
  CENTER_TITLE,
  CHART_ARIA,
  CHART_TITLE,
  CENTER_VALUE,
  NIGHTINGALE_CENTER_TABLE,
  NIGHTINGALE_ENGLISH_ONLY,
  NIGHTINGALE_ENGINE_EXCERPTS,
  NIGHTINGALE_FEATURES_TABLE,
  NIGHTINGALE_FILENAME,
  NIGHTINGALE_NEVER_IN_CATALOG,
  NIGHTINGALE_ROOT_EXCERPTS,
  NIGHTINGALE_ROOT_TABLE,
  NIGHTINGALE_SERIES_EXCERPTS,
  NIGHTINGALE_SERIES_TABLE,
  NIGHTINGALE_TRANSLATED_BY_CALLER,
  NOTHING_PAINTED,
  ROSE_SETS,
  HINT_LOADING,
  HINT_MOTION,
  radiusTOf,
  petalRadiusOf,
  equalAngleOf,
  valueShareOf,
  tickRimOf,
  labelRadiusOf,
  bandRadiusOf,
  largeArcOf,
  percentTextOf,
  siTextOf,
  centerBoxWidthOf,
  clampedCornerOf,
  plotRadiusOf,
  KIT_ANIM_TYPE,
  KIT_DURATION,
  KIT_OBJECT_EASING,
  KIT_UNSET_EASING,
  PEAK_WORD,
  SEASON_COLOURS,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  UNKNOWN_TONE,
} from "./nightingaleFixture";
import {
  NIGHTINGALE_GROUPS,
  NIGHTINGALE_CONFIG,
  NIGHTINGALE_FIELDS,
  NIGHTINGALE_FIELD_IDS,
  NIGHTINGALE_LEVER_IDS,
  bandSetOf,
  centerModeOf,
  durationOf,
  easingOf,
  heightOf,
  holeOf,
  labelsAskedOf,
  nightingaleCode,
  peakWordOf,
  percentOnOf,
  rendererOf,
  ringOf,
  startValueOf,
  sweepValueOf,
  SEASONAL_COLOURS,
  replayKeyOf,
  rowsOf,
  setIdOf,
  startExprOf,
  sweepExprOf,
} from "./nightingalePlayground";
import { NIGHTINGALE_KEYBOARD } from "./NightingaleChartPage";

// ── Reading the kit ─────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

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

/** The excerpt sets name their own files, repo-root relative, so the sources are read back
 * through the names the page itself prints. */
const repoFile = (path: string): string => read(`../../../../../../${path}`);

const seriesFile = NIGHTINGALE_SERIES_EXCERPTS[0]?.filename ?? "";
const engineFile = NIGHTINGALE_ENGINE_EXCERPTS[0]?.filename ?? "";
const rootFile = NIGHTINGALE_ROOT_EXCERPTS[0]?.filename ?? "";
const legendFile = NIGHTINGALE_FEATURES_TABLE.length > 0 ? "react/src/components/chart/react/features/Legend.tsx" : "";
const centerFile = "react/src/components/chart/react/features/PieCenter.tsx";

const seriesSource = repoFile(seriesFile);
const engineSource = repoFile(engineFile);
const rootSource = repoFile(rootFile);
const propsSource = chartFile("react/props.ts");
const utilsSource = chartFile("react/series-utils.ts");
const legendSource = repoFile(legendFile);
const centerSource = repoFile(centerFile);
const pageSource = read("./NightingaleChartPage.tsx");
const stageSource = read("./NightingaleChartPlayground.tsx");
const fixtureSource = read("./nightingaleFixture.ts");
const tornadoSource = read("./examples/NightingaleTornado.tsx");
const precipSource = read("./examples/NightingalePrecipitation.tsx");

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
  for (const field of NIGHTINGALE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return nightingaleCode({
    state,
    data: {},
    h: createEmitter(NIGHTINGALE_CONFIG, state),
  });
};

const countOf = (text: string, needle: string): number =>
  text.split(needle).length - 1;

const flat = (text: string): string => text.replace(/\s+/g, " ");

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

const choiceField = (id: string) => {
  const found = NIGHTINGALE_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

const optionsIn = (id: string): string[] =>
  choiceField(id).options.map((option) => option.value);

const hintStrings = (): string[] =>
  [...fixtureSource.matchAll(/export const (HINT_[A-Z_]+) =\s*"([^"]+)";/g)].map(
    (match) => match[2],
  );

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(countOf(code, "import ")).toBe(1);
    expect(code).toContain('import { Chart } from "@cjlapao/ui-kit";');
    expect(code).not.toContain('from "react"');
    expect(code).not.toContain("useState");
  });

  it("names the file the Code view shows after the example it stands for", () => {
    expect(NIGHTINGALE_FILENAME).toBe("NightingaleChart.tsx");
    expect(stageSource).toContain(`filename={NIGHTINGALE_FILENAME}`);
  });

  it("hoists the twelve readings as one array the reader can edit", () => {
    const code = printed();
    expect(countOf(code, "const readings = [")).toBe(1);
    expect(code).toContain('data={readings}');
    expect(countOf(code, "value:")).toBe(12);
    expect(code).toContain('{ name: "Jan", value: 14.9 }');
    expect(code).toContain('{ name: "Dec", value: 8.5 }');
  });

  it("keeps the readings out of the attribute, where a reader could not reach them", () => {
    expect(printed()).not.toContain("data={[");
    expect(printed()).not.toContain("data={readings.map");
  });

  it("prints the rose, and the pie when the reader asks for the pie", () => {
    const bare = (code: string): boolean => /\n\s{6,}nightingale\n/u.test(code);
    expect(bare(printed())).toBe(true);
    expect(bare(printed({ mode: false }))).toBe(false);
    // The kit's own answer for the flag is false, so a pie prints nothing and gets what it asks.
    expect(utilsSource).toContain("pieNightingale: pp.nightingale ?? false");
  });

  it("prints the hub the caller asked for and keeps the one the kit assumes out", () => {
    expect(printed()).toContain("innerRadius={0.32}");
    expect(printed({ hole: "0" })).not.toContain("innerRadius");
    expect(printed({ hole: "0.62" })).toContain("innerRadius={0.62}");
  });

  it("prints the ring as a share of the plot, and leaves a whole ring unprinted", () => {
    expect(printed()).toContain("outerRadius={0.78}");
    expect(printed({ ring: "1" })).not.toContain("outerRadius");
    // A share above one is printed as it is written: the kit clamps only the radius, never the ratio.
    expect(printed({ ring: "1.2" })).toContain("outerRadius={1.2}");
  });

  it("writes the opening angle as an angle a reader can check, never as a decimal", () => {
    expect(printed()).toContain("startAngle={-Math.PI / 12}");
    expect(printed()).not.toContain("-0.2618");
    expect(printed({ startAngle: "bottom" })).toContain("startAngle={Math.PI}");
    expect(printed({ startAngle: "kit" })).not.toContain("startAngle");
    expect(startExprOf({ ...defaultState(), startAngle: "kit" })).toBeNull();
  });

  it("keeps a whole turn out of the code and writes the others as expressions", () => {
    expect(printed()).not.toContain("sweepAngle");
    expect(printed({ sweep: "half" })).toContain("sweepAngle={Math.PI}");
    expect(printed({ sweep: "threeQuarter" })).toContain("sweepAngle={Math.PI * 1.5}");
    expect(sweepExprOf({ ...defaultState(), sweep: "kit" })).toBeNull();
  });

  it("prints the gap and the corner only when they are not the kit's nought", () => {
    expect(printed()).toContain("padAngle={0.02}");
    expect(printed({ gap: "0" })).not.toContain("padAngle");
    expect(printed()).toContain("cornerRadius={5}");
    expect(printed({ corner: "0" })).not.toContain("cornerRadius");
  });

  it("prints the ticks, because the kit is the one that leaves them out", () => {
    expect(printed()).toContain("nightingaleTicks");
    expect(printed({ ticks: false })).not.toContain("nightingaleTicks");
    // There is no default behind this one: the flag reaches the painter exactly as written.
    expect(utilsSource).toContain("pieNightingaleTicks: pp.nightingaleTicks");
  });

  it("prints the names only when the caller overrules what a rose does by default", () => {
    // `showLabels ?? nightingale` means a rose is named unless somebody says otherwise, so the
    // untouched control prints nothing and the reader is left with the kit's own behaviour.
    expect(utilsSource).toContain("pieShowLabels: pp.showLabels ?? pp.nightingale ?? false");
    expect(printed()).not.toContain("showLabels");
    expect(printed({ labels: "on" })).toContain("showLabels");
    expect(printed({ labels: "off" })).toContain("showLabels={false}");
    expect(labelsAskedOf(defaultState())).toBeNull();
    expect(labelsAskedOf({ ...defaultState(), labels: "off" })).toBe(false);
  });

  it("prints the share inside the petal only with its floor, and never the floor alone", () => {
    expect(printed()).not.toContain("showPercentLabels");
    expect(printed({ percentLabels: true })).toContain("showPercentLabels");
    expect(printed({ percentLabels: true, minPercent: 20 })).toContain("minPercentLabel={20}");
    // The floor on its own is a number the kit never sees, because the pills are off.
    expect(printed({ minPercent: 20 })).not.toContain("minPercentLabel");
    expect(utilsSource).toContain("pieMinPercentLabel: pp.minPercentLabel ?? 5");
    expect(percentOnOf(defaultState())).toBe(false);
  });

  it("prints the peak word only with the mark that carries it", () => {
    expect(printed()).toContain('peakLabel="PEAK"');
    expect(printed({ peak: false })).not.toContain("peakLabel");
    expect(printed({ peak: false, peakLabel: "MAX" })).not.toContain("MAX");
    expect(printed({ peak: true, peakLabel: "MAX" })).toContain('peakLabel="MAX"');
    // There is no default word: leave the prop out and nothing marks the tallest petal.
    expect(utilsSource).toContain("piePeakLabel: pp.peakLabel");
    expect(peakWordOf(defaultState())).toBe(PEAK_WORD);
  });

  it("prints twelve seasonal colours, or one colour, or a tone the theme has never heard of", () => {
    const code = printed();
    expect(code).toContain("colors={colors}");
    expect(countOf(code, '"#')).toBeGreaterThanOrEqual(12);
    expect(code).toContain(SEASON_COLOURS[0] ?? "");
    expect(printed({ colors: "kit" })).not.toContain("colors");
    expect(printed({ colors: "kit" })).not.toContain("color=");
    expect(printed({ colors: "single" })).toContain('color="#0ea5e9"');
    expect(printed({ colors: "unknown" })).toContain(`color="${UNKNOWN_TONE}"`);
    expect(SEASONAL_COLOURS.length).toBe(12);
  });

  it("prints the group arcs as the array it just named", () => {
    const code = printed();
    expect(code).toContain("nightingaleBands={bands}");
    expect(code).toContain('const bands = [{ from: 10, to: 1, color: "#5daeea" }');
    expect(printed({ bands: "none" })).not.toContain("nightingaleBands");
    expect(printed({ bands: "none" })).not.toContain("const bands");
    expect(bandSetOf(defaultState())).toBe("seasons");
  });

  it("prints the middle in each of its three shapes", () => {
    expect(printed()).toContain('<Chart.PieCenter title="Total" subtitle="across the year" />');
    expect(printed()).not.toContain("value=");
    const value = printed({ center: "value" });
    expect(value).toContain(`value="${CENTER_VALUE}"`);
    const rendered = printed({ center: "render" });
    expect(rendered).toContain("render={");
    expect(rendered).not.toContain(`title="${CENTER_TITLE}"`);
    expect(centerModeOf(defaultState())).toBe("readout");
  });

  it("prints the chrome only when it was asked for", () => {
    const code = printed();
    expect(code).toContain("<Chart.Legend");
    expect(code).toContain("<Chart.Tooltip");
    expect(code).toContain("<Chart.Hover");
    expect(printed({ legend: false })).not.toContain("<Chart.Legend");
    expect(printed({ popup: false })).not.toContain("<Chart.Tooltip");
    expect(printed({ hover: false })).not.toContain("<Chart.Hover");
  });

  it("prints the loader only with the loading flag, and names its kind", () => {
    expect(printed()).not.toContain("loading");
    expect(printed({ loading: true })).toContain("loading");
    // A skeleton is the kit's own answer, so it is the one kind the code does not print; naming a
    // different loader is what makes the attribute appear.
    expect(printed({ loading: true })).toContain('loaderType="spinner"');
    expect(printed({ loading: true, loaderType: "skeleton" })).not.toContain("loaderType");
    expect(printed({ loading: true, loaderType: "progress" })).toContain('loaderType="progress"');
    // The kind is meaningless without the flag, so it must not be printed beside it.
    expect(printed({ loaderType: "progress" })).not.toContain("loaderType");
  });

  it("prints the painter that was asked for and not the other", () => {
    expect(printed()).toContain("<Chart.Svg");
    expect(printed()).not.toContain("<Chart.Canvas");
    expect(printed({ renderer: "canvas" })).toContain("<Chart.Canvas");
    expect(printed({ renderer: "canvas" })).not.toContain("<Chart.Svg");
    expect(rendererOf(defaultState())).toBe("svg");
  });

  it("prints the entrance only once it has been moved or switched off", () => {
    // Handed no `animation` at all the kit grows every wedge over a second, linearly — which is
    // what the controls show untouched, so the code has nothing to say about it.
    expect(rootSource).toContain('animation ? (animation.duration ?? 1000) : 1000');
    expect(rootSource).toContain('animation ? (animation.easing ?? "easeOutQuart") : "linear"');
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ animType: "radial" })).toContain('animation={{ type: "radial" }}');
    expect(printed({ easing: "easeOutQuart" })).toContain('animation={{ easing: "easeOutQuart" }}');
    expect(printed({ duration: 200 })).toContain("animation={{ duration: 200 }}");
  });

  it("keeps the readers and the printer answering the same flags", () => {
    const state = { ...defaultState(), rows: "precip", center: "value", renderer: "canvas" };
    const code = printed({ rows: "precip", center: "value", renderer: "canvas" });
    expect(setIdOf(state)).toBe("precip");
    expect(rowsOf(state).length).toBe(12);
    expect(rowsOf(state)[0]?.value).toBe(2.31);
    expect(code).toContain("<Chart.Canvas");
    expect(code).toContain(`value="${CENTER_VALUE}"`);
    expect(code).toContain("2.31");
  });

  it("prints every tag it uses as something the kit actually exports", () => {
    const tags = [...printed({ center: "render", loading: true }).matchAll(/<(Chart\.\w+)/g)].map(
      (match) => (match[1] ?? "").split(".").pop() ?? "",
    );
    const barrel = chartFile("index.ts");
    for (const tag of new Set(tags)) {
      expect(barrel.includes(tag) || chartFile("react/Chart.tsx").includes(tag)).toBe(true);
    }
    expect(tags.length).toBeGreaterThan(5);
  });

  it("prints no attribute the kit does not declare or read", () => {
    const seriesMembers = membersOf("PieSeriesProps");
    const rootMembers = membersOf("ChartRootProps");
    const code = printed({ center: "render", loading: true, renderer: "canvas" });
    const seriesBlock = code.slice(code.indexOf("<Chart.Pie"), code.indexOf("/>\n"));
    const rootBlock = code.slice(code.indexOf("<Chart."), code.indexOf("<Chart.Title"));
    const attributes = (block: string): string[] =>
      [...block.matchAll(/^\s{4,}([A-Za-z][\w]*)(?:=|\s|$)/gm)].map((match) => match[1] ?? "");
    const unknownSeries = attributes(seriesBlock).filter(
      (name) => name !== "data" && !seriesMembers.has(name),
    );
    const unknownRoot = attributes(rootBlock).filter(
      (name) => !rootMembers.has(name) && name !== "ariaLabel" && name !== "children",
    );
    expect(unknownSeries).toEqual([]);
    expect(unknownRoot).toEqual([]);
  });

  it("hands the reader the same words the stage writes under the chart", () => {
    const code = printed();
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(code).toContain(`ariaLabel="${CHART_ARIA}"`);
    expect(stageSource).toContain("CHART_TITLE");
    expect(stageSource).toContain("CHART_ARIA");
  });

  it("says something beside every hoisted list, and nothing that cites source", () => {
    const comments = printedComments(printed({ bands: "seasons", colors: "seasonal" }));
    expect(comments.length).toBeGreaterThanOrEqual(3);
    for (const comment of comments) {
      expect(hasCitation(comment)).toBe(false);
      expect(comment.length).toBeGreaterThan(20);
    }
  });
});

// ── The controls ────────────────────────────────────────────────────────────

describe("the controls", () => {
  it("groups the levers under four titles a reader can act on", () => {
    expect(NIGHTINGALE_GROUPS.map((group) => group.title)).toEqual([
      "The petals",
      "The shape of the ring",
      "Chart chrome",
      "Entrance",
    ]);
    expect(NIGHTINGALE_CONFIG.groups).toBe(NIGHTINGALE_GROUPS);
  });

  it("holds thirty fields, every one of them in a group the page names", () => {
    expect(NIGHTINGALE_FIELDS.length).toBe(30);
    expect([...NIGHTINGALE_FIELD_IDS].sort()).toEqual(
      NIGHTINGALE_FIELDS.map((field) => field.id).sort(),
    );
    const titled = new Set(NIGHTINGALE_CONFIG.groups.map((group) => group.id));
    for (const field of NIGHTINGALE_FIELDS) {
      expect(titled.has(field.group)).toBe(true);
    }
  });

  it("keeps every source citation out of everything a reader reads", () => {
    const cited: string[] = [];
    for (const field of NIGHTINGALE_FIELDS) {
      if (hasCitation(field.label)) cited.push(`${field.id} label`);
      for (const option of field.kind === "choice" ? field.options : []) {
        if (hasCitation(option.label)) cited.push(`${field.id} option ${option.value}`);
      }
      const placeholder = (field as { placeholder?: string }).placeholder;
      if (placeholder && hasCitation(placeholder)) {
        cited.push(`${field.id} placeholder`);
      }
    }
    for (const group of NIGHTINGALE_CONFIG.groups) {
      if (hasCitation(group.title)) cited.push(`group ${group.title}`);
    }
    for (const entry of NIGHTINGALE_CONFIG.data ?? []) {
      if (hasCitation(entry.label)) cited.push(`data ${entry.id} label`);
      if (typeof entry.note !== "string") cited.push(`data ${entry.id} note is not a string`);
      else if (hasCitation(entry.note)) cited.push(`data ${entry.id} note`);
    }
    for (const hint of hintStrings()) {
      if (hasCitation(hint)) cited.push("hint");
    }
    for (const comment of printedComments(printed({ colors: "seasonal", bands: "seasons" }))) {
      if (hasCitation(comment)) cited.push(`comment ${comment.slice(0, 20)}`);
    }
    expect(cited).toEqual([]);
  });

  it("keeps citations out of the tables' prose too", () => {
    const rows = [
      ...NIGHTINGALE_ROOT_TABLE,
      ...NIGHTINGALE_SERIES_TABLE,
      ...NIGHTINGALE_CENTER_TABLE,
      ...NIGHTINGALE_FEATURES_TABLE,
    ];
    const cited: string[] = [];
    for (const row of rows) {
      if (typeof row.description === "string" && hasCitation(row.description)) {
        // A citation is allowed here and nowhere else — but it must still be a real one.
        expect(row.description).toMatch(/[A-Za-z]+\.tsx?:\d+/u);
      }
      if (row.default !== undefined && hasCitation(row.default)) cited.push(row.name);
    }
    expect(cited).toEqual([]);
  });

  it("offers every reading set the fixture holds, and no others", () => {
    const offered = optionsIn("rows");
    const held = Object.keys(ROSE_SETS);
    expect(offered.sort()).toEqual(held.sort());
  });

  it("offers the band sets whose arcs the series actually paints", () => {
    expect(optionsIn("bands").sort()).toEqual(Object.keys(BAND_SETS).sort());
    expect(BAND_SETS.seasons?.bands.length).toBe(4);
    expect(BAND_SETS.none?.bands).toEqual([]);
    // The two sets the kit refuses part of are here so the reader can watch it refuse.
    expect(BAND_SETS.outofrange?.bands.some((band) => band.to >= 12)).toBe(true);
    expect(BAND_SETS.negative?.bands.some((band) => band.from < 0)).toBe(true);
  });

  it("holds every number inside the range it was given", () => {
    for (const field of NIGHTINGALE_FIELDS) {
      if (field.kind !== "number") continue;
      const value = field.default;
      expect(typeof value).toBe("number");
      expect((value as number) >= (field.min ?? -Infinity)).toBe(true);
      expect((value as number) <= (field.max ?? Infinity)).toBe(true);
    }
    expect(heightOf(defaultState())).toBeGreaterThanOrEqual(200);
    expect(durationOf(defaultState())).toBe(KIT_DURATION);
  });

  it("keeps the kit's own answers as the untouched value of what it can only overrule", () => {
    const untouched = (id: string): string | number | boolean | undefined =>
      NIGHTINGALE_FIELDS.find((field) => field.id === id)?.default;
    expect(untouched("startAngle")).toBe("january");
    expect(untouched("sweep")).toBe("kit");
    expect(untouched("labels")).toBe("kit");
    expect(untouched("renderer")).toBe("svg");
    expect(untouched("hoverDim")).toBe("kit");
    expect(untouched("animType")).toBe(KIT_ANIM_TYPE);
    expect(untouched("easing")).toBe(KIT_UNSET_EASING);
    expect(untouched("duration")).toBe(KIT_DURATION);
    expect(untouched("ticks")).toBe(true);
    expect(untouched("percentLabels")).toBe(false);
  });

  it("hides a lever whose parent is off, and shows it again when it is not", () => {
    const conditional = NIGHTINGALE_FIELDS.filter((field) => field.when !== undefined);
    expect(conditional.length).toBeGreaterThanOrEqual(6);
    for (const field of conditional) {
      expect(field.when?.(defaultState())).not.toBe(undefined);
    }
    const guards = new Set(conditional.map((field) => field.id));
    expect(guards.has("minPercent")).toBe(true);
    expect(guards.has("loaderType")).toBe(true);
    expect(guards.has("peakLabel")).toBe(true);
  });
});

// ── What the code owes the picture ──────────────────────────────────────────

/** A value that is not the field's own, chosen by kind. */
const movedValue = (field: (typeof NIGHTINGALE_FIELDS)[number]): string | number | boolean => {
  if (field.kind === "toggle") return !field.default;
  if (field.kind === "number") {
    const min = field.min ?? 0;
    const max = field.max ?? 100;
    const base = typeof field.default === "number" ? field.default : min;
    return base === max ? min : Math.min(max, base + 1);
  }
  if (field.kind === "choice") {
    const options = field.options ?? [];
    const wanted = options.find((option) => option.value !== field.default) ?? options[0];
    return wanted?.value ?? "";
  }
  return `${String(field.default ?? "")}x`;
};

const visibleLevers = (): typeof NIGHTINGALE_FIELDS =>
  NIGHTINGALE_FIELDS.filter(
    (field) => field.when === undefined || field.when(defaultState()),
  );

/**
 * The printed angle is written the way a reader checks it — `Math.PI * 1.5`, not `4.712388980384690`
 * — so the only way to compare it with what the stage paints is to work the arithmetic out here.
 * Nothing but numbers, `Math.PI` and `+ - * / ( )` is allowed, and anything else is a failure.
 */
const numberOfExpression = (source: string): number => {
  let at = 0;
  const skip = (): void => {
    while (at < source.length && source[at] === " ") at += 1;
  };
  const parseTerm = (): number => {
    let value = parseFactor();
    for (;;) {
      skip();
      const sign = source[at];
      if (sign !== "*" && sign !== "/") return value;
      at += 1;
      const next = parseFactor();
      value = sign === "*" ? value * next : value / next;
    }
  };
  const parseSum = (): number => {
    let value = parseTerm();
    for (;;) {
      skip();
      const sign = source[at];
      if (sign !== "+" && sign !== "-") return value;
      at += 1;
      const next = parseTerm();
      value = sign === "+" ? value + next : value - next;
    }
  };
  const parseFactor = (): number => {
    skip();
    if (source[at] === "(") {
      at += 1;
      const inner = parseSum();
      skip();
      if (source[at] !== ")") throw new Error(`unbalanced brackets in ${source}`);
      at += 1;
      return inner;
    }
    if (source[at] === "-" || source[at] === "+") {
      const sign = source[at];
      at += 1;
      const magnitude = parseFactor();
      return sign === "-" ? -magnitude : magnitude;
    }
    if (source.startsWith("Math.PI", at)) {
      at += "Math.PI".length;
      return Math.PI;
    }
    const match = /^[-+]?[\d.]+(?:e[-+]?\d+)?/iu.exec(source.slice(at));
    if (!match) throw new Error(`${source} says something the stage cannot paint`);
    at += (match[0] ?? "").length;
    return Number(match[0]);
  };
  const value = parseSum();
  skip();
  if (at !== source.length) throw new Error(`${source} has text left over`);
  return value;
};

/** The identifier the printed `data` points at, which must be a list the snippet declares. */
const rowsRef = (code: string): string => {
  const match = /data=\{(\w+)\}/u.exec(code);
  const name = match?.[1] ?? "";
  expect(name.length > 0).toBe(true);
  expect(code.includes(`const ${name} = [`)).toBe(true);
  return name;
};

const attributeIn = (code: string, name: string): string | null => {
  // A boundary, not a non-space: an attribute is usually the first thing on its own indented line.
  const before = "(?:^|[^A-Za-z0-9_])";
  const quoted = new RegExp(`${before}${name}="([^"]*)"`, "mu").exec(code);
  if (quoted) return (quoted[1] ?? "").trim();
  const braced = new RegExp(`${before}${name}=\\{([^}]*)\\}`, "mu").exec(code);
  return braced ? (braced[1] ?? "").trim() : null;
};

describe("what the code owes the picture", () => {
  it("moves the code and the stage together, lever by lever", () => {
    const idle = printed();
    const idleKey = replayKeyOf(defaultState());
    const stuck: string[] = [];
    for (const field of visibleLevers()) {
      if (!NIGHTINGALE_LEVER_IDS.includes(field.id)) continue;
      const state = { ...defaultState(), [field.id]: movedValue(field) };
      if (printed({ [field.id]: movedValue(field) }) === idle) stuck.push(`${field.id} code`);
      if (replayKeyOf(state) === idleKey) stuck.push(`${field.id} stage`);
    }
    expect(stuck).toEqual([]);
  });

  it("has no lever that repaints without saying so in the code", () => {
    const silent: string[] = [];
    for (const field of NIGHTINGALE_FIELDS) {
      const value = movedValue(field);
      const state = { ...defaultState(), [field.id]: value };
      const codeMoves = printed({ [field.id]: value }) !== printed();
      const stageMoves = replayKeyOf(state) !== replayKeyOf(defaultState());
      if (stageMoves && !codeMoves && field.when === undefined) silent.push(field.id);
    }
    expect(silent).toEqual([]);
  });

  it("prints the numbers the stage hands the kit, unchanged", () => {
    for (const [id, read] of [
      ["hole", holeOf],
      ["ring", ringOf],
    ] as const) {
      const state = { ...defaultState(), [id]: "0.62" };
      const printedValue = attributeIn(printed({ [id]: "0.62" }), id === "hole" ? "innerRadius" : "outerRadius");
      expect(printedValue).not.toBeNull();
      expect(Number(printedValue)).toBe(read(state));
    }
    expect(Number(attributeIn(printed(), "height"))).toBe(heightOf(defaultState()));
    const gap = attributeIn(printed(), "padAngle");
    expect(Number(gap)).toBe(Number(defaultState().gap));
    const corner = attributeIn(printed(), "cornerRadius");
    expect(Number(corner)).toBe(Number(defaultState().corner));
  });

  it("writes angles as expressions that evaluate to what the stage paints", () => {
    // Where the control sits at the kit's own answer there is nothing to write, and the number the
    // stage hands the kit has to be that answer, or the two would be drawing different roses.
    for (const start of ["kit", "january", "bottom"] as const) {
      const state = { ...defaultState(), startAngle: start };
      const literal = attributeIn(printed({ startAngle: start }), "startAngle");
      if (startExprOf(state) === null) {
        expect(literal, `nothing printed for ${start}`).toBeNull();
        expect(startValueOf(state)).toBe(0);
        continue;
      }
      expect(literal, `an angle for ${start}`).not.toBeNull();
      expect(numberOfExpression(literal ?? "")).toBeCloseTo(startValueOf(state), 10);
    }
    for (const sweep of ["kit", "half", "threeQuarter", "sliver"] as const) {
      const state = { ...defaultState(), sweep };
      const literal = attributeIn(printed({ sweep }), "sweepAngle");
      if (sweepExprOf(state) === null) {
        expect(literal, `nothing printed for ${sweep}`).toBeNull();
        expect(sweepValueOf(state)).toBeCloseTo(Math.PI * 2, 10);
        continue;
      }
      expect(literal, `an angle for ${sweep}`).not.toBeNull();
      expect(numberOfExpression(literal ?? "")).toBeCloseTo(sweepValueOf(state), 10);
    }
  });

  it("hoists the readings the stage paints, row for row", () => {
    const state = { ...defaultState(), rows: "precip" };
    const code = printed({ rows: "precip" });
    const rows = rowsOf(state);
    expect(rows.length).toBe(12);
    for (const row of rows) {
      expect(code).toContain(`{ name: "${row.name}", value: ${row.value} }`);
    }
    expect(attributeIn(code, "data")).toBe(rowsRef(code));
  });

  it("hoists the twelve colours it paints, in the order it paints them", () => {
    const code = printed();
    const declared = /const colors = \[([^\]]*)\]/u.exec(code)?.[1] ?? "";
    const painted = [...declared.matchAll(/"(#[0-9a-f]+)"/giu)].map((found) => found[1] ?? "");
    expect(painted.map((colour) => colour.toLowerCase())).toEqual(
      SEASONAL_COLOURS.map((colour) => colour.toLowerCase()),
    );
    expect(attributeIn(code, "colors")).toBe("colors");
  });

  it("hoists the group arcs with the ranges the series is told to draw", () => {
    for (const band of ["seasons", "reversed", "outofrange", "negative"] as const) {
      const code = printed({ bands: band });
      const wanted = BAND_SETS[band].bands;
      expect(code).toContain(`const bands = [`);
      for (const arc of wanted) {
        expect(code).toContain(`from: ${arc.from}`);
        expect(code).toContain(`to: ${arc.to}`);
        expect(code).toContain(`color: "${arc.color}"`);
      }
      expect(attributeIn(code, "nightingaleBands")).toBe("bands");
    }
  });

  it("keeps the two painters as different elements in the code as they are on the stage", () => {
    expect(stageSource).toContain('renderer === "canvas" ? Chart.Canvas : Chart.Svg');
    expect(printed({ renderer: "canvas" })).toContain("<Chart.Canvas");
    expect(printed({ renderer: "svg" })).toContain("<Chart.Svg");
  });

  it("prints an entrance only where the stage hands the kit one", () => {
    // Both sides go through the same reader, so the only honest answer is that they agree.
    expect(stageSource).toContain("animationOf(state)");
    expect(printed()).not.toContain("animation");
    const moved = printed({ animType: "sweep", easing: "easeOutQuart", duration: 200 });
    expect(moved).toContain('animation={{ type: "sweep", easing: "easeOutQuart", duration: 200 }}');
    const off = printed({ animate: false, easing: "easeOutQuart", duration: 200 });
    expect(off).toContain("animation={false}");
    expect(off).not.toContain("easeOutQuart");
    expect(durationOf({ ...defaultState(), duration: 200 })).toBe(200);
    expect(easingOf(defaultState())).toBe(KIT_UNSET_EASING);
  });

  it("leaves a child lever unprinted while its parent is off, and prints it when it is not", () => {
    expect(printed({ minPercent: 20 })).not.toContain("minPercentLabel");
    expect(printed({ percentLabels: true, minPercent: 20 })).toContain("minPercentLabel={20}");
    expect(printed({ loaderType: "progress" })).not.toContain("loaderType");
    expect(printed({ loading: true, loaderType: "progress" })).toContain('loaderType="progress"');
    expect(printed({ peak: false, peakLabel: "MAX" })).not.toContain("MAX");
    expect(printed({ peak: true, peakLabel: "MAX" })).toContain('peakLabel="MAX"');
  });

  it("prints the chrome only as the same set of elements the stage mounts", () => {
    const tagsOf = (code: string): string[] =>
      [...code.matchAll(/<(Chart\.\w+)/gu)].map((match) => match[1] ?? "").sort();
    const code = printed();
    expect(tagsOf(code)).toEqual(
      ["Chart.Hover", "Chart.Legend", "Chart.Pie", "Chart.PieCenter", "Chart.Svg", "Chart.Title", "Chart.Tooltip"].sort(),
    );
    // A tooltip with nothing to catch the pointer is a card nobody raises, so it goes with the rect.
    expect(printed({ hover: false })).not.toContain("Chart.Tooltip");
    expect(stageSource).toContain("Chart.Hover");
  });

  it("names the chart with the words the stage paints", () => {
    const code = printed();
    expect(attributeIn(code, "ariaLabel")).toBe(CHART_ARIA);
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(stageSource).toContain("CHART_TITLE");
    expect(stageSource).toContain("CHART_ARIA");
    expect(NIGHTINGALE_NEVER_IN_CATALOG.length).toBeGreaterThan(1);
  });

  it("keeps the kit's two animation answers apart, which is a trap a caller can fall into", () => {
    const animationSource = repoFile("react/src/components/chart/engine/animation.ts");
    // Handed no `animation`, the root grows the rose linearly; handed an object, it grows it on the
    // kit's own ease-out quart. An untouched control therefore has to say linear, or the panel
    // would be describing a curve the stage is not painting.
    expect(rootSource).toContain('animation ? (animation.easing ?? "easeOutQuart") : "linear"');
    expect(animationSource).toContain('export const DEFAULT_EASING = "easeOutQuart"');
    expect(animationSource).toContain("export const DEFAULT_ANIMATION_DURATION = 1000");
    expect(KIT_UNSET_EASING).toBe("linear");
    expect(KIT_OBJECT_EASING).toBe("easeOutQuart");
    expect(KIT_DURATION).toBe(1000);
    expect(NIGHTINGALE_FIELDS.find((field) => field.id === "easing")?.default).toBe("linear");
    expect(NIGHTINGALE_FIELDS.find((field) => field.id === "duration")?.default).toBe(1000);
  });

  it("offers easing names and entrance styles the kit has table entries for", () => {
    const animationSource = repoFile("react/src/components/chart/engine/animation.ts");
    const presets = /export const EASING_PRESETS = \[([\s\S]*?)\]/u.exec(animationSource)?.[1] ?? "";
    const known = [...presets.matchAll(/"([A-Za-z]+)"/gu)].map((found) => found[1] ?? "");
    expect(known.length).toBeGreaterThanOrEqual(6);
    const offered = (optionsIn("easing") ?? []).map((value) => String(value));
    expect(offered.length).toBeGreaterThan(2);
    for (const easing of offered) {
      expect(known, easing).toContain(easing);
    }
    const types = repoFile("react/src/components/chart/engine/types.ts");
    for (const style of optionsIn("animType") ?? []) {
      expect(types, String(style)).toContain(`"${String(style)}"`);
    }
  });
});

// ── The API tables ──────────────────────────────────────────────────────────

const rowNames = (rows: readonly { name: string }[]): string[] =>
  rows
    .flatMap((row) => row.name.split(/ · |\//u))
    .map((name) => name.trim())
    .filter((name) => /^[a-z]/u.test(name));

describe("the prop tables", () => {
  it("lists the pie's props by name, and every one of them is declared", () => {
    const declared = membersOf("PieSeriesProps");
    expect(declared.size).toBeGreaterThan(15);
    const unknown = rowNames(NIGHTINGALE_SERIES_TABLE).filter((name) => !declared.has(name));
    expect(unknown).toEqual([]);
  });

  it("lists the root's props by name, and every one of them is declared", () => {
    const declared = membersOf("ChartRootProps");
    const unknown = rowNames(NIGHTINGALE_ROOT_TABLE).filter((name) => !declared.has(name));
    expect(unknown).toEqual([]);
  });

  it("lists the middle's props by name, and every one of them is declared", () => {
    const declared = membersOf("PieCenterProps");
    const unknown = rowNames(NIGHTINGALE_CENTER_TABLE).filter((name) => !declared.has(name));
    expect(unknown).toEqual([]);
  });

  it("covers the rose's four additions, which are the props this page exists to explain", () => {
    const listed = rowNames(NIGHTINGALE_SERIES_TABLE);
    for (const prop of ["nightingale", "nightingaleTicks", "nightingaleBands", "peakLabel"]) {
      expect(listed, prop).toContain(prop);
      expect(utilsSource, prop).toContain(`pp.${prop}`);
    }
  });

  it("quotes the defaults the kit really applies", () => {
    const byName = new Map(
      [...NIGHTINGALE_ROOT_TABLE, ...NIGHTINGALE_SERIES_TABLE].map((row) => [row.name, row]),
    );
    expect(byName.get("height")?.default).toBe("400");
    expect(rootSource).toContain("heightProp ?? 400");
    // The kit's own loader is the skeleton; naming a spinner is the caller's doing.
    expect(byName.get("loaderType")?.default?.replace(/"/gu, "")).toBe("skeleton");
    expect(rootSource).toContain('loaderType = "skeleton"');
    // And a table row for a prop with no default must not invent one.
    const ticks = NIGHTINGALE_SERIES_TABLE.find((row) => row.name === "nightingaleTicks");
    expect(ticks?.default, "the kit has no answer for this one").toBeUndefined();
    const peak = NIGHTINGALE_SERIES_TABLE.find((row) => row.name === "peakLabel");
    expect(peak?.default, "the kit has no default word").toBeUndefined();
  });

  it("says in the table what the source comment gets wrong", () => {
    // props.ts promises a default of "PEAK" for the peak word and half-a-ring for the corner.
    const documented = membersOf("PieSeriesProps");
    expect(documented.has("peakLabel")).toBe(true);
    expect(propsSource).toContain('(default "PEAK")');
    expect(utilsSource).toContain("piePeakLabel: pp.peakLabel");
    const peakRow = NIGHTINGALE_SERIES_TABLE.find((row) => row.name === "peakLabel");
    expect(String(peakRow?.description)).toContain("there is none");
  });

  it("writes the rows as API entries, not as sentences", () => {
    const rows = [
      ...NIGHTINGALE_ROOT_TABLE,
      ...NIGHTINGALE_SERIES_TABLE,
      ...NIGHTINGALE_CENTER_TABLE,
      ...NIGHTINGALE_FEATURES_TABLE,
    ];
    const complaints: string[] = [];
    for (const [, table] of [
      ["root", NIGHTINGALE_ROOT_TABLE],
      ["series", NIGHTINGALE_SERIES_TABLE],
      ["centre", NIGHTINGALE_CENTER_TABLE],
      ["features", NIGHTINGALE_FEATURES_TABLE],
    ] as const) {
      const seen = new Set<string>();
      for (const row of table) {
        if (seen.has(row.name)) complaints.push(`${table}: ${row.name} listed twice`);
        seen.add(row.name);
      }
    }
    for (const row of rows) {
      if (row.name.includes("()")) complaints.push(`${row.name}: a function call, not a prop`);
      if (row.name.length === 0) complaints.push("an unnamed row");
      if (typeof row.description === "string") {
        if (row.description.length < 30) complaints.push(`${row.name}: too short to help`);
        if (/TODO|TBD|FIXME|Lorem ipsum/u.test(row.description)) {
          complaints.push(`${row.name}: unfinished`);
        }
      }
      if (row.type !== undefined && row.type.length === 0) complaints.push(`${row.name}: no type`);
    }
    expect(complaints).toEqual([]);
    expect(rows.length).toBe(7 + 22 + 6 + 6);
  });

  it("keeps the legend's and the card's own props out of the pie's table", () => {
    const series = rowNames(NIGHTINGALE_SERIES_TABLE);
    for (const name of ["orientation", "position", "renderEntry", "itemFormat", "mode"]) {
      expect(series, name).not.toContain(name);
    }
    const features = rowNames(NIGHTINGALE_FEATURES_TABLE);
    for (const name of ["orientation", "position", "renderEntry", "itemFormat", "mode"]) {
      expect(features, name).toContain(name);
    }
    for (const name of ["Chart.Legend", "Chart.Tooltip", "Chart.Hover"]) {
      expect(chartFile("index.ts").includes(name.split(".").pop() ?? ""), name).toBe(true);
    }
  });
});

// ── The lines the page quotes ───────────────────────────────────────────────

const filesNamedIn = (from: string): string[] =>
  from
    .split(" — ")[0]
    .split(" and ")
    .map((path) => path.trim())
    .filter((path) => path.includes("/"));

describe("the lines the page quotes", () => {
  const sets = [
    ["series", NIGHTINGALE_SERIES_EXCERPTS],
    ["engine", NIGHTINGALE_ENGINE_EXCERPTS],
    ["root", NIGHTINGALE_ROOT_EXCERPTS],
  ] as const;

  it("has something to show from each of the three layers", () => {
    for (const [, excerpts] of sets) expect(excerpts.length).toBeGreaterThanOrEqual(2);
  });

  it("quotes lines that appear, character for character, in the file each one names", () => {
    for (const [, excerpts] of sets) {
      for (const excerpt of excerpts) {
        const sources = filesNamedIn(excerpt.from).map((path) => repoFile(path));
        expect(sources.length > 0, excerpt.from).toBe(true);
        const missing: string[] = [];
        for (const raw of excerpt.code.split("\n")) {
          const line = raw.replace(/^ +/u, "").trim();
          if (line.length === 0 || line === "…") continue;
          if (!sources.some((source) => source.split("\n").some((own) => own.trim() === line))) {
            missing.push(line);
          }
        }
        expect(missing, excerpt.from).toEqual([]);
      }
    }
  });

  it("names a file it really took the lines from", () => {
    for (const [, excerpts] of sets) {
      for (const excerpt of excerpts) {
        expect(excerpt.from.startsWith(excerpt.filename), excerpt.from).toBe(true);
        expect(excerpt.filename.startsWith("react/src/components/chart/"), excerpt.filename).toBe(
          true,
        );
        expect(repoFile(excerpt.filename).length).toBeGreaterThan(100);
      }
    }
  });

  it("writes the file names the way the repository holds them", () => {
    const named = [
      ...NIGHTINGALE_SERIES_EXCERPTS,
      ...NIGHTINGALE_ENGINE_EXCERPTS,
      ...NIGHTINGALE_ROOT_EXCERPTS,
    ].map((excerpt) => excerpt.filename);
    expect(new Set(named).size).toBeGreaterThanOrEqual(4);
    for (const name of new Set(named)) {
      expect(name, name).toMatch(/\.(tsx|ts)$/u);
    }
  });

  it("explains each quote in prose a reader can use, without citing a line", () => {
    for (const [, excerpts] of sets) {
      for (const excerpt of excerpts) {
        const note = excerpt.from.split(" — ")[1] ?? "";
        expect(note.length, excerpt.from).toBeGreaterThan(20);
        expect(hasCitation(note), excerpt.from).toBe(false);
        expect(excerpt.code.split("\n").length, excerpt.from).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

// ── The keys the page promises ──────────────────────────────────────────────

describe("the keys the page promises", () => {
  const noKeys = /onKeyDown|onKeyUp|onKeyPress|e\.key|tabIndex|\.focus\(/u;

  it("lists three bindings, which is everything the chart answers to", () => {
    expect(NIGHTINGALE_KEYBOARD.length).toBe(3);
    expect(NIGHTINGALE_KEYBOARD.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
  });

  it("explains each one instead of decorating the table", () => {
    for (const binding of NIGHTINGALE_KEYBOARD) {
      expect(binding.keys.length).toBeGreaterThan(0);
      const action = String(binding.action);
      expect(action.length).toBeGreaterThan(60);
      // The keyboard table is prose, not an API row: no line references here either.
      expect(action).not.toMatch(/[A-Za-z]+\.tsx?:\d+/u);
    }
  });

  it("finds no key handling anywhere in the chart tree to contradict the table", () => {
    const offenders = chartSources()
      .filter((source) => noKeys.test(source.text))
      .map((source) => source.file);
    expect(offenders).toEqual([]);
  });

  it("says the chips are buttons, which is where the three keys come from", () => {
    expect(legendSource).toContain("<button");
    expect(legendSource).toContain("aria-pressed");
    expect(legendSource).not.toMatch(noKeys);
  });

  it("says hiding the rose is absolute, which is what the kit does to the group", () => {
    expect(rootSource + seriesSource).toMatch(/hidden[\s\S]{0,200}opacity/u);
    const action = NIGHTINGALE_KEYBOARD[1]?.action ?? "";
    expect(action).toContain("hides");
    expect(action).toContain("twelve");
  });

  it("is rendered on the page, inside the topic that owns it", () => {
    expect(pageSource).toContain("<KeyboardSupportTable bindings={NIGHTINGALE_KEYBOARD} />");
    expect(pageSource).toContain('<A11yTopic title="Keyboard support">');
    expect(pageSource).toContain('<A11yTopic title="Screen reader">');
    expect(pageSource).toContain('<A11yTopic title="Pointer and motion">');
    expect(pageSource).toContain('<A11yTopic title="Internationalization">');
  });
});

// ── What the page says ──────────────────────────────────────────────────────

describe("what the page says", () => {
  const page = flat(pageSource);

  it("puts the engine, the two shipped cards, the topics and the tables on the page", () => {
    expect(pageSource).toContain("<NightingaleChartPlayground />");
    expect(countOf(pageSource, "<ExampleCard")).toBe(2);
    expect(countOf(pageSource, "<PropsTable")).toBe(4);
    expect(countOf(pageSource, "<A11yTopic")).toBe(4);
    expect(countOf(pageSource, "EXCERPTS.map(")).toBe(3);
  });

  it("quotes the numbers the shipped examples are written with", () => {
    expect(page).toContain("value={8.5}");
    expect(page).toContain("value={144.4}");
    expect(page).toContain("innerRadius={0.18}");
    expect(page).toContain("outerRadius={0.8}");
    expect(page).toContain("innerRadius={0.32}");
    expect(page).toContain("outerRadius={0.78}");
    expect(page).toContain("startAngle={-Math.PI / 12}");
    expect(page).toContain("2.07");
    expect(page).toContain("3.44");
  });

  it("says the tornado card has no pointer to answer and no centre to read", () => {
    expect(page).toContain("there is no <C>Chart.Hover</C> in the file");
    expect(tornadoSource).not.toContain("Chart.Hover");
    expect(tornadoSource).not.toContain("Chart.PieCenter");
    expect(tornadoSource).not.toContain("Chart.Tooltip");
  });

  it("gets the totals right, and does not repeat the one it used to print", () => {
    const total = rowsOf(defaultState()).reduce((sum, row) => sum + row.value, 0);
    expect(total).toBeCloseTo(584.9, 6);
    expect(page).toContain("584.9");
    expect(page).not.toContain("585.3");
    expect(siTextOf(total)).toBe("584.9");
  });

  it("explains the pointer with the expression the root actually runs", () => {
    expect(page).toContain("Math.min(width, height) / 2 - 8");
    expect(rootSource).toContain("Math.min(area.width, area.height) / 2 - 8");
    expect(page).toContain("pointerEvents: ");
    expect(centerSource).toContain('pointerEvents: "none"');
  });

  it("says the labels come from the mode, which is the one default worth naming", () => {
    expect(page).toContain("for a rose the React layer defaults it to the mode");
    expect(utilsSource).toContain("pieShowLabels: pp.showLabels ?? pp.nightingale ?? false");
    expect(tornadoSource).not.toContain("showLabels");
    expect(precipSource).not.toContain("showLabels");
  });

  it("tells the reader what a skeleton and a spinner each take away", () => {
    // The hint belongs to the stage, where a reader is looking at the loader; the table is where
    // the page states the cost, because that is the one place a citation is allowed.
    expect(stageSource).toContain("HINT_LOADING");
    expect(HINT_LOADING).toContain("spinner");
    expect(HINT_LOADING).toContain("skeleton");
    const loading = NIGHTINGALE_ROOT_TABLE.find((row) => row.name === "loading");
    expect(String(loading?.description)).toContain("placeholder");
    expect(String(loading?.description)).toContain("ticks");
    const loaderType = NIGHTINGALE_ROOT_TABLE.find((row) => row.name === "loaderType");
    expect(String(loaderType?.description)).toMatch(/overlay|over the top|laid over/iu);
    expect(NOTHING_PAINTED).toContain("empty slice list");
  });

  it("says the entrance is why the petals and the picture can disagree", () => {
    expect(HINT_MOTION).toContain("full radius");
    expect(stageSource).toContain("HINT_MOTION");
    for (const hint of hintStrings()) expect(hint.length).toBeGreaterThan(40);
  });

  it("never promises a keyboard or a screen-reader affordance the chart does not have", () => {
    expect(page).not.toMatch(/arrow keys|focus(?:es)? a wedge|per-wedge role/iu);
    expect(page).toContain("no way to move between wedges with the keyboard");
    expect(page).toContain("nothing in this directory reads a key");
  });
});

// ── The two shipped examples ────────────────────────────────────────────────

describe("the two shipped examples", () => {
  it("keeps both cards on the page, with the code they show", () => {
    expect(pageSource).toContain('import tornadoCode from "./examples/NightingaleTornado.tsx?raw"');
    expect(pageSource).toContain(
      'import precipCode from "./examples/NightingalePrecipitation.tsx?raw"',
    );
    expect(pageSource).toContain("code={tornadoCode}");
    expect(pageSource).toContain("code={precipCode}");
    expect(pageSource).toContain("<NightingaleTornado />");
    expect(pageSource).toContain("<NightingalePrecipitation />");
  });

  it("keeps the titles and descriptions the cards ship under", () => {
    expect(pageSource).toContain('title="US tornado climatology by month"');
    expect(pageSource).toContain("1991");
    expect(pageSource).toContain('title="US average monthly precipitation"');
  });

  it("still draws a rose in both of them", () => {
    for (const source of [tornadoSource, precipSource]) {
      expect(source).toContain("<Chart.Pie");
      expect(source).toContain("nightingale");
      expect(source).toContain("<Chart.Title");
      expect(source).not.toContain("PieSeries");
    }
  });

  it("hands each rose the twelve months it is named after", () => {
    expect(tornadoSource).toContain("nightingaleTornado");
    expect(precipSource).toContain("nightingalePrecip");
    const data = read("./data.ts");
    expect(data).toContain("export const nightingaleTornado");
    expect(data).toContain("export const nightingalePrecip");
    const months = [...data.matchAll(/\{ name: "(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)"/gu)];
    expect(months.length).toBeGreaterThanOrEqual(24);
  });

  it("paints the twelve colours it promises, in order, in each file", () => {
    const colours = (source: string): string[] =>
      [...source.matchAll(/"(#[0-9a-f]{6})"/giu)].map((found) => (found[1] ?? "").toLowerCase());
    expect(colours(tornadoSource).length).toBe(12);
    expect(colours(tornadoSource)).toEqual(SEASON_COLOURS.map((c) => c.toLowerCase()));
    expect(colours(precipSource).length).toBeGreaterThanOrEqual(12);
  });

  it("writes its own comments without a single line reference", () => {
    for (const source of [tornadoSource, precipSource]) {
      for (const raw of source.split("\n")) {
        const line = raw.trim();
        if (!line.startsWith("//") && !line.startsWith("*") && !line.startsWith("/*")) continue;
        expect(hasCitation(line), line).toBe(false);
      }
    }
  });

  it("marks the wet month in the one file that says it will", () => {
    expect(precipSource).toContain('peakLabel="PEAK"');
    expect(precipSource).toContain("nightingaleTicks");
    expect(precipSource).toContain("nightingaleBands={SEASON_BANDS}");
    // The other one never claims a peak, and the kit would not have given it one.
    expect(tornadoSource).not.toContain("peakLabel");
    expect(tornadoSource).not.toContain("nightingaleTicks");
    expect(utilsSource).toContain("piePeakLabel: pp.peakLabel");
  });
});

// ── The internationalization claims ─────────────────────────────────────────

describe("the internationalization claims", () => {
  const allSources = chartSources()
    .map((source) => source.text)
    .join("\n");
  it("uses no translation machinery anywhere in the chart tree", () => {
    expect(/useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./u.test(allSources)).toBe(false);
  });

  it("finds the one translated word three levels up, not here", () => {
    expect(SPINNER_LOADING_KEY).toBe("kit.spinner.loading");
    expect(read("../../../../../../react/src/components/Spinner.tsx")).toContain(
      't("kit.spinner.loading")',
    );
    expect(SPINNER_LOADING_EN).toBe("Loading");
    expect(SPINNER_LOADING_DE).toBe("Wird geladen");
    expect(JSON.stringify(EN_KIT_CATALOG)).toContain(
      `"spinner":{"loading":"${SPINNER_LOADING_EN}"`,
    );
    expect(JSON.stringify(DE_KIT_CATALOG)).toContain(`"loading":"${SPINNER_LOADING_DE}"`);
  });

  it("holds no key a rose could ask for", () => {
    const keys: string[] = [];
    for (const catalogue of [
      read("../../../../../../common/i18n/builtIn/en.ts"),
      read("../../../../../../common/i18n/builtIn/de.ts"),
    ]) {
      for (const match of catalogue.matchAll(/^ {2,6}([A-Za-z][A-Za-z0-9_]*): /gmu)) {
        keys.push(match[1] ?? "");
      }
    }
    expect(keys.length > 40).toBe(true);
    expect(keys.filter((key) => /^(rose|petal|wedge|peak|pie|piecenter|nightingale|chart)$/iu.test(key))).toEqual([]);
  });

  it("names siblings that really do carry keys, in both catalogues", () => {
    const sentence = NIGHTINGALE_NEVER_IN_CATALOG[1] ?? "";
    for (const name of ["task board", "network graph", "gantt"]) {
      expect(sentence).toContain(name);
    }
    for (const both of [JSON.stringify(EN_KIT_CATALOG), JSON.stringify(DE_KIT_CATALOG)]) {
      for (const namespace of ["taskboard", "networkGraph", "gantt"]) {
        expect(both, namespace).toContain(`"${namespace}"`);
      }
    }
  });

  it("quotes the percent line the kit writes itself, character for character", () => {
    expect(NIGHTINGALE_ENGLISH_ONLY.length).toBe(3);
    for (const line of NIGHTINGALE_ENGLISH_ONLY) expect(hasCitation(line)).toBe(false);
    expect(centerSource).toContain("${Math.round(h.percent)}% of total");
    expect(NIGHTINGALE_ENGLISH_ONLY[1]).toContain("% of total");
    for (const line of NIGHTINGALE_TRANSLATED_BY_CALLER) expect(hasCitation(line)).toBe(false);
    expect(NIGHTINGALE_TRANSLATED_BY_CALLER.length).toBe(2);
  });

  it("says on the page what the catalogues hold, with the strings themselves", () => {
    expect(pageSource).toContain("NIGHTINGALE_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("NIGHTINGALE_ENGLISH_ONLY");
    expect(pageSource).toContain("NIGHTINGALE_NEVER_IN_CATALOG");
    expect(pageSource).toContain("{SPINNER_LOADING_KEY}");
    expect(pageSource).toContain("{SPINNER_LOADING_EN}");
    expect(pageSource).toContain("{SPINNER_LOADING_DE}");
  });
});

// ── The fixture's arithmetic ────────────────────────────────────────────────

describe("the fixture's arithmetic", () => {
  it("grows a petal the way the engine grows one", () => {
    expect(engineSource).toContain("innerRadius + (outerRadius - innerRadius) * t");
    expect(engineSource).toContain("Math.min(1, (Number.isFinite(d.value) ? d.value : 0) / maxV)");
    expect(radiusTOf(144.4, 144.4)).toBe(1);
    expect(radiusTOf(8.5, 144.4)).toBeCloseTo(0.05886426592797784, 12);
    expect(radiusTOf(-5, 100)).toBe(0);
    expect(radiusTOf(500, 100)).toBe(1);
    expect(petalRadiusOf(0, 100, 0.5)).toBe(50);
    expect(petalRadiusOf(40, 100, 0)).toBe(40);
  });

  it("buys equal angles with a unit per datum", () => {
    expect(engineSource).toContain("value: nightingale ? 1 : d.value");
    expect(equalAngleOf(12, Math.PI * 2)).toBeCloseTo(Math.PI / 6, 12);
    expect(equalAngleOf(0, Math.PI * 2)).toBe(0);
    expect(valueShareOf(8.5, 584.9)).toBeLessThan(valueShareOf(144.4, 584.9));
    // The rose's whole argument: an equal angle where a pie would give a share.
    expect(equalAngleOf(12, Math.PI * 2)).not.toBeCloseTo(
      valueShareOf(144.4, 584.9) * Math.PI * 2,
      3,
    );
  });

  it("strikes the ring, the ticks, the arcs and the labels where the series strikes them", () => {
    expect(seriesSource).toContain("(Math.min(area.width, area.height) / 2 - 8) *");
    expect(seriesSource).toContain("(me.descriptor.pieOuterRadius ?? 1)");
    expect(seriesSource).toContain("const r1 = final.outerRadius * 1.1;");
    expect(seriesSource).toContain("final.outerRadius + 14");
    expect(seriesSource).toContain("final.outerRadius * 1.22");
    expect(seriesSource).toContain("const large = sweep > Math.PI ? 1 : 0;");
    expect(tickRimOf(100)).toBeCloseTo(110, 10);
    expect(labelRadiusOf(100)).toBeCloseTo(114, 10);
    expect(bandRadiusOf(100)).toBeCloseTo(122, 10);
    expect(largeArcOf(0, Math.PI * 1.5)).toBe(1);
    expect(largeArcOf(0, Math.PI / 2)).toBe(0);
  });

  it("rounds a share inside a petal the way the kit rounds one", () => {
    expect(seriesSource).toContain(
      "(v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10)) + \"%\"",
    );
    expect(percentTextOf(33.333)).toBe("33%");
    expect(percentTextOf(4.56)).toBe("4.6%");
    expect(percentTextOf(9.96)).toBe("10%");
    expect(percentTextOf(100)).toBe("100%");
  });

  it("compacts a number for the middle the way the kit compacts one for an axis", () => {
    expect(read("../../../../../../react/src/components/chart/engine/scales.ts")).toContain(
      "return String(Math.round(value * 100) / 100);",
    );
    expect(siTextOf(584.9)).toBe("584.9");
    expect(siTextOf(42)).toBe("42");
    expect(siTextOf(15000)).toBe("15k");
    expect(siTextOf(2_500_000)).toBe("2.5M");
    expect(siTextOf(1_000_000_000)).toBe("1B");
  });

  it("gives the middle a box in pixels, and never a share", () => {
    expect(centerSource).toContain("Math.max(80, pres.innerRadius * 1.7)");
    expect(centerSource).toContain("if (!pres || pres.innerRadius <= 0) return null;");
    expect(centerBoxWidthOf(20)).toBe(80);
    expect(centerBoxWidthOf(100)).toBe(170);
    expect(centerBoxWidthOf(0)).toBe(80);
  });

  it("clamps a corner to half the ring, which is not what the comment promises", () => {
    expect(engineSource).toContain("Math.min(input.cornerRadius ?? 0, outerRadius / 2)");
    expect(clampedCornerOf(5, 139.62)).toBe(5);
    expect(clampedCornerOf(60, 139.62)).toBe(60);
    expect(clampedCornerOf(90, 139.62)).toBeCloseTo(69.81, 2);
    expect(clampedCornerOf(-4, 100)).toBe(0);
  });

  it("drops a group arc whose range leaves the slice list, and draws a reversed one the long way", () => {
    expect(seriesSource).toContain("b.from >= 0 &&");
    expect(seriesSource).toContain("b.to < final.slices.length,");
    const kept = (BAND_SETS.seasons?.bands ?? []).filter(
      (band) => band.from >= 0 && band.to >= 0 && band.from < 12 && band.to < 12,
    );
    expect(kept.length).toBe(4);
    const outOfRange = (BAND_SETS.outofrange?.bands ?? []).filter(
      (band) => band.from >= 0 && band.to >= 0 && band.from < 12 && band.to < 12,
    );
    expect(outOfRange.length).toBe(1);
    const negative = (BAND_SETS.negative?.bands ?? []).filter(
      (band) => band.from >= 0 && band.to >= 0 && band.from < 12 && band.to < 12,
    );
    expect(negative.length).toBe(1);
    // A reversed arc still gets drawn — the wrap decides whether it goes the long way.
    expect(largeArcOf((8 / 12) * Math.PI * 2, (3 / 12) * Math.PI * 2)).toBe(1);
  });

  it("leaves the pointer's radius to the plot, not to the ring the series settled on", () => {
    expect(rootSource).toContain("const outer = Math.min(area.width, area.height) / 2 - 8;");
    expect(rootSource).toContain("if (dist > outer) return null;");
    expect(rootSource).toContain("? values.length");
    expect(plotRadiusOf({ x: 0, y: 0, width: 800, height: 460 })).toBeCloseTo(222, 6);
  });
});
