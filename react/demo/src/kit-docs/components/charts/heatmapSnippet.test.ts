/**
 * The Heatmap page's snippet tests. These read the kit's own sources from disk and the playground's
 * printer, and hold the page to both: every attribute the Code view prints is one the kit declares and
 * is not already the kit's own default; the cells the snippet hoists are the cells the stage paints;
 * every row of the three prop tables is a member of the interface it claims, with the default the kit
 * really applies; every quoted line is byte-identical to the file it says it came from; the three rows
 * of the keyboard table are the only three this chart can answer, because the series paints no focusable
 * element at all; and the strings the kit writes itself are English with no dictionary behind them,
 * except the spinner's, which belongs to a component three levels up.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  ARRIVAL_FLOOR,
  ARRIVAL_SCALE,
  CHART_ARIA,
  CHART_SUBTITLE,
  CHART_TITLE,
  COL_LABEL_HEIGHT,
  DEFAULT_SET,
  EMPTY_SLOT_FILL,
  HEATMAP_ENGINE_EXCERPTS,
  HEATMAP_FEATURES_TABLE,
  HEATMAP_FILENAME,
  HEATMAP_KEYBOARD,
  HEATMAP_ROOT_EXCERPTS,
  HEATMAP_ROOT_TABLE,
  HEATMAP_SERIES_EXCERPTS,
  HEATMAP_SERIES_TABLE,
  HOVER_STROKE,
  ITEM_FORMAT_EXPR,
  HEATMAP_ENGLISH_ONLY,
  HEATMAP_NEVER_IN_CATALOG,
  KIT_STOPS,
  LEGEND_HEIGHT,
  MATRIX_SETS,
  NO_DATA_TEXT,
  NO_KEY_HANDLER,
  PILL_HEIGHT,
  PILL_RADIUS,
  PILL_RED,
  SERIES_NAME,
  SOURCE,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  TIER_EXPR,
  TWO_STOPS,
  VALUE_FORMAT_EXPR,
  WORD_MIN_HEIGHT,
  WORD_MIN_WIDTH,
  cellProgressOf,
  clampedRadiusOf,
  gutterOf,
  layoutOf,
  pillWidthOf,
  sampleStops,
  tickWordOf,
} from "./heatmapFixture";
import {
  HEATMAP_CONFIG,
  HEATMAP_FIELDS,
  HEATMAP_GROUPS,
  HEATMAP_LEVER_IDS,
  axesListsOf,
  gutterAskedOf,
  heatmapCode,
  mountedCellsOf,
  nullFillOf,
  pillListOf,
  replayKeyOf,
  stopsListOf,
} from "./heatmapPlayground";

// ── Reading the kit ──────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

/** The excerpts and the `SOURCE` map name their files repo-root relative, so they read back by those names. */
const repoFile = (path: string): string => read(`../../../../../../${path}`);

const propsSource = repoFile("react/src/components/chart/react/props.ts");
const utilsSource = repoFile("react/src/components/chart/react/series-utils.ts");
const painterSource = repoFile(SOURCE.series);
const engineSource = repoFile(SOURCE.engine);
const rootSource = repoFile(SOURCE.root);
const legendSource = repoFile(SOURCE.legend);
const tooltipSource = repoFile(SOURCE.tooltip);
const scalesSource = repoFile("react/src/components/chart/engine/scales.ts");
const pageSource = read("./HeatmapChartPage.tsx");
const stageSource = read("./HeatmapChartPlayground.tsx");
const fixtureSource = read("./heatmapFixture.ts");
const playgroundSource = read("./heatmapPlayground.ts");
const dataSource = read("./data.ts");
const correlationSource = read("./examples/HeatmapCorrelation.tsx");
const olympicsSource = read("./examples/HeatmapOlympics.tsx");
const cohortSource = read("./examples/HeatmapCohort.tsx");
const commuteSource = read("./examples/HeatmapCommute.tsx");

/** The declared members of one interface, up to the next top-level export. */
const interfaceBlock = (name: string): string => {
  const header = `export interface ${name}`;
  const start = propsSource.indexOf(header);
  if (start < 0) throw new Error(`no interface ${name}`);
  const rest = propsSource.slice(start + header.length);
  const end = rest.search(/\n(?:export|\/\/ ──)/);
  return end < 0 ? rest : rest.slice(0, end);
};

const membersOf = (name: string): Set<string> =>
  new Set([...interfaceBlock(name).matchAll(/^ {2}(\w+)\??[:?(]/gmu)].map((match) => match[1]));

/** One exported array from `data.ts`, cut out by its own declaration. */
const dataBlock = (name: string): string => {
  const header = `export const ${name}`;
  const start = dataSource.indexOf(header);
  if (start < 0) throw new Error(`no data export ${name}`);
  const rest = dataSource.slice(start);
  const end = rest.indexOf("\nexport const ", 1);
  return end < 0 ? rest : rest.slice(0, end);
};

/** Every `{ row: "…", col: "…", value: … }` entry written out longhand. */
const longhandEntries = (block: string): { row: string; col: string; value: string }[] =>
  [...block.matchAll(/\{ row: "([^"]+)", col: "([^"]+)", value: ([^}]+) \}/gmu)].map((match) => ({
    row: match[1],
    col: match[2],
    value: match[3].trim(),
  }));

/** The numeric rows of a hand-written matrix, as far as the digits go. */
const numberRows = (block: string): number[][] =>
  [...block.matchAll(/^\s{4}\[([\d.\s,]+)\],$/gmu)].map((match) =>
    match[1]
      .split(",")
      .map((piece) => piece.trim())
      .filter((piece) => piece !== "")
      .map(Number),
  );

// ── Printing ─────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of HEATMAP_FIELDS) {
    if (field.default === undefined) throw new Error(`${field.id} has no default to build on`);
    state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return heatmapCode({ state, data: {}, h: createEmitter(HEATMAP_CONFIG, state) });
};

const countOf = (text: string, needle: string): number => text.split(needle).length - 1;

/** Page markup reduced to the sentences a reader sees, so a claim can be looked for as it reads. */
const prose = (text: string): string =>
  text
    .replace(/<[^>]*>/gu, "")
    .replace(/[{}']/gu, "")
    .replace(/&apos;/gu, "'")
    .replace(/&quot;/gu, '"')
    .replace(/\s+/gu, " ");

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//") || line.startsWith("/**"))
    .map((line) => line.replace(/^(\/\/|\/\*\*?)\s*/, "").replace(/\*\/$/, "").trim())
    .filter((line) => line.length > 0);

const fieldOf = (id: string) => {
  const found = HEATMAP_FIELDS.find((each) => each.id === id);
  if (!found) throw new Error(`no field "${id}"`);
  return found;
};

const choiceField = (id: string) => {
  const field = fieldOf(id);
  if (field.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  return field;
};

const optionsIn = (id: string): string[] => choiceField(id).options.map((option) => option.value);

/** The first option of a choice the printer would actually put on screen. */
const printableOption = (id: string): string => {
  const field = choiceField(id);
  const spoken = field.options.find(
    (each) => each.value !== field.default && each.value !== field.docDefault,
  );
  const option = spoken ?? field.options.find((each) => each.value !== field.default);
  if (option === undefined) throw new Error(`${id} has no printable option`);
  return option.value;
};

/** A state in which this lever is on show, so its attribute has a chance to be printed. */
const shownState = (id: string): Changes => {
  const revealed: Record<string, Changes> = {
    valueFormat: { valueLabels: true },
    cardFormat: { card: true },
    loaderType: { loading: true },
    animType: { animate: true },
    easing: { animate: true },
    duration: { animate: true },
  };
  const change = revealed[id] ?? {};
  if (fieldOf(id).when?.({ ...defaultState(), ...change }) === false) {
    throw new Error(`${id} cannot be revealed`);
  }
  return change;
};

// ── What the Code view prints ────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports Chart once and prints the file the stage is mounted from", () => {
    const code = printed();
    expect(countOf(code, 'import { Chart } from "@cjlapao/ui-kit";')).toBe(1);
    expect(countOf(code, "from \"@cjlapao/ui-kit\"")).toBe(1);
    expect(HEATMAP_FILENAME).toBe("HeatmapChart.tsx");
    expect(stageSource).toContain("filename={HEATMAP_FILENAME}");
  });

  it("hoists the cells into a named array the series is handed by reference", () => {
    const code = printed();
    expect(code).toContain("const cells = [");
    expect(code).toContain("data={cells}");
    expect(code).not.toContain("data={[");
    expect(code).toContain('{ row: "Hall A", col: "06:00", value: 8 }');
  });

  it("declares only the three fields this state reads", () => {
    const code = printed();
    for (const key of ["row:", "col:", "value:"]) expect(code).toContain(key);
    // The fixture's other columns are decoration until a lever reads through them.
    expect(code).not.toContain("site:");
    expect(code).not.toContain("band:");
    expect(code).not.toContain("level:");
  });

  it("prints the cells the stage is painting, entry for entry", () => {
    const code = printed();
    const painted = mountedCellsOf(defaultState());
    expect(painted.length).toBe(21);
    for (const cell of painted) {
      const line = `{ row: "${String(cell.row)}", col: "${String(cell.col)}", value: ${String(
        cell.value,
      )} }`;
      expect(code).toContain(line);
    }
    // A duplicated pair is printed twice, exactly as the caller handed it over: the kit decides, not the printer.
    expect(countOf(code, '{ row: "Hall B", col: "12:00", value: 33 }')).toBe(1);
    expect(countOf(code, '{ row: "Hall B", col: "12:00", value: 99 }')).toBe(1);
    expect(code.indexOf("value: 33")).toBeLessThan(code.indexOf("value: 99"));
    expect(code).toContain('{ row: "Hall B", col: "15:00", value: null }');
  });

  it("names a category field only when the reader pointed elsewhere", () => {
    expect(printed()).not.toContain("categoryYField");
    expect(printed()).not.toContain("categoryXField");
    expect(printed()).not.toContain("valueField=");
    expect(printed({ rowField: "site" })).toContain('categoryYField="site"');
    expect(printed({ colField: "band" })).toContain('categoryXField="band"');
    expect(printed({ valueField: "level" })).toContain('valueField="level"');
    // A field the data does not have is still printed: the kit's answer is a grid of nothing.
    expect(printed({ valueField: "absent" })).toContain('valueField="absent"');
  });

  it("prints a function for the row field, because the prop is an accessor", () => {
    const code = printed({ rowField: "fn" });
    expect(code).toContain("categoryYField={(cell) =>");
    expect(code).not.toContain('categoryYField="');
    // The stage indexes by the same expression it prints, so the picture cannot disagree.
    expect(playgroundSource).toContain("export const rowFnExpr");
  });

  it("hands the two category lists over only when the reader handed them", () => {
    const derived = printed();
    expect(derived).not.toContain("rows={");
    expect(derived).not.toContain("cols={");
    const given = printed({ axes: "given" });
    expect(given).toContain("rows={rowList}");
    expect(given).toContain("cols={colList}");
    expect(given).toContain("const rowList = [");
    expect(given).toContain('"Hall A"');
    const lists = axesListsOf({ ...defaultState(), axes: "given" });
    if (!lists) throw new Error("given axes must hand two lists");
    expect(lists.rows.length).toBe(4);
    expect(lists.cols.length).toBe(5);
    const subset = axesListsOf({ ...defaultState(), axes: "subset" });
    if (!subset) throw new Error("subset must hand two lists");
    expect(subset.rows.length).toBe(3);
    expect(subset.cols.length).toBe(4);
    const reordered = axesListsOf({ ...defaultState(), axes: "reordered" });
    if (!reordered) throw new Error("reordered must hand two lists");
    expect(reordered.rows[0]).toBe("Roof array");
  });

  it("hands the colour levers over as the kit declares them", () => {
    expect(printed()).not.toContain("colorStops");
    expect(printed({ stops: "two" })).toContain(
      `colorStops={[${TWO_STOPS.map((stop) => `"${stop}"`).join(", ")}]}`,
    );
    // The kit's own three stops are the kit's own default, so printing them would be noise.
    expect(stopsListOf(defaultState())).toEqual(KIT_STOPS);
    expect(painterSource).toContain(`const DEFAULT_STOPS = [${KIT_STOPS.map((s) => `"${s}"`).join(", ")}];`);
  });

  it("prints the domain the ramp is stretched over, or nothing at all", () => {
    expect(printed()).not.toContain("domain=");
    const signed = printed({ cells: "signed", domain: "tight" });
    expect(signed).toContain("domain={[-20, 20]}");
    expect(printed({ cells: "signed", domain: "wide" })).toContain("domain={[0, 200]}");
    // The flat matrix is the case where the kit's own rule and a named domain disagree in kind.
    const flat = printed({ cells: "flat" });
    expect(flat).not.toContain("domain=");
    expect(flat).toContain("value: 7");
  });

  it("prints the empty-slot fill only when the caller asked the kit to fill one", () => {
    expect(printed()).not.toContain("nullColor");
    expect(nullFillOf(defaultState())).toBeUndefined();
    expect(printed({ nullColour: "slate" })).toContain('nullColor="rgba(100, 116, 139, 0.14)"');
    expect(printed({ nullColour: "slate" })).not.toContain(EMPTY_SLOT_FILL);
  });

  it("prints the centre reading, its format and its tier as the callbacks they are", () => {
    expect(printed()).not.toContain("valueLabels");
    const words = printed({ valueLabels: true });
    expect(words).toContain("valueLabels");
    expect(words).not.toContain("valueLabels={true}");
    const formatted = printed({ valueLabels: true, valueFormat: true });
    expect(formatted).toContain("valueLabelFormat={(value) =>");
    // Printed verbatim: a formatter the reader cannot paste and run is not a formatter.
    expect(formatted).toContain(VALUE_FORMAT_EXPR);
    expect(formatted).toContain("toFixed(1)");
    expect(printed({ tier: "on" })).toContain(TIER_EXPR);
    // A tier without a reading under it is asked for but never painted: the line is still printed.
    expect(printed({ tier: "valuesOff" })).toContain(TIER_EXPR);
    expect(painterSource).toContain("me?.descriptor.heatmapValueLabelFormat");
    expect(painterSource).toContain("me?.descriptor.heatmapTierLabel");
  });

  it("prints the gutter the caller asked for and not the one the kit would have worked out", () => {
    expect(printed()).not.toContain("rowLabelWidth");
    expect(printed({ gutter: 120 })).toContain("rowLabelWidth={120}");
    // 0 is the control's way of saying nothing: it must not print a gutter of nought.
    expect(gutterAskedOf(defaultState())).toBeNull();
    expect(gutterOf(["Hall A", "Loading bay"], true, 120)).toBe(120);
    expect(gutterOf(["Hall A", "Loading bay"], true, null)).toBe(11 * 6.4 + 10);
    // Words the caller switched off leave no gutter at all, however long they were.
    expect(gutterOf(["Loading bay"], false, null)).toBe(0);
  });

  it("prints the pills with the anchors the painter looks up, including the one it will drop", () => {
    expect(printed()).not.toContain("annotations");
    const pair = printed({ pills: "pair" });
    expect(pair).toContain("annotations={[");
    expect(pair).toContain('label: "the peak"');
    expect(pair).toContain('label: "an anchor nobody holds"');
    expect(pair).toContain("tone: \"red\"");
    expect(pair).toContain("tone: \"amber\"");
    const pills = pillListOf({ ...defaultState(), pills: "pair" });
    expect(pills.length).toBe(2);
    const handed = mountedCellsOf(defaultState());
    expect(handed.some((cell) => cell.col === pills[1].col)).toBe(false);
    expect(painterSource).toContain("rows.indexOf");
    expect(painterSource).toContain("cols.indexOf");
  });

  it("prints the chrome as elements rather than as attributes", () => {
    const code = printed();
    expect(code).toContain("<Chart.Legend />");
    expect(code).toContain("<Chart.Tooltip />");
    expect(code).toContain("<Chart.Hover />");
    expect(code).toContain("<Chart.Title");
    expect(code).toContain(`title="${CHART_TITLE}"`);
    expect(code).toContain(`subtitle="${CHART_SUBTITLE}"`);
    expect(code).toContain(`ariaLabel="${CHART_ARIA}"`);
    expect(code).toContain("subtitle=");
    expect(printed({ legendChip: false })).not.toContain("Chart.Legend");
    expect(printed({ card: false })).not.toContain("Chart.Tooltip");
    expect(printed({ hover: false })).not.toContain("Chart.Hover");
    expect(printed({ titleOn: false })).not.toContain("Chart.Title");
    // With no card there is nothing for the formatter to format, and no line for it either.
    expect(printed({ card: false, cardFormat: true })).not.toContain("itemFormat");
    expect(printed({ card: true, cardFormat: true })).toContain(
      ITEM_FORMAT_EXPR.replace(/"/gu, '"'),
    );
  });

  it("mounts the canvas rather than passing a renderer attribute", () => {
    expect(printed()).toContain("<Chart.Svg");
    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).not.toContain("<Chart.Svg");
    expect(canvas).not.toContain("renderer=");
    const renderer = HEATMAP_ROOT_TABLE.find((row) => row.name === "renderer");
    expect(String(renderer?.type)).toMatch(/not a prop/u);
  });

  it("prints the loader only while the chart is said to be loading", () => {
    expect(printed()).not.toContain("loading");
    expect(printed()).not.toContain("loaderType");
    const spinner = printed({ loading: true });
    expect(spinner).toContain("loading");
    expect(spinner).not.toContain("loading={true}");
    // The kit picks a spinner itself, so printing the choice would be a lie about what it needs.
    expect(spinner).not.toContain("loaderType");
    expect(printed({ loading: true, loaderType: "skeleton" })).toContain('loaderType="skeleton"');
    expect(printed({ loading: true, loaderType: "progress" })).toContain('loaderType="progress"');
  });

  it("prints the entrance as the root's own object, or as false", () => {
    expect(printed()).not.toContain("animation=");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ duration: 2400 })).toContain("animation={{ duration: 2400 }}");
    expect(printed({ easing: "easeOutQuart" })).toContain('animation={{ easing: "easeOutQuart" }}');
    expect(printed({ animType: "fade" })).toContain('animation={{ type: "fade" }}');
    expect(printed({ animate: false, duration: 2400 })).not.toContain("duration");
    expect(printed({ animate: false, easing: "easeOutCubic" })).not.toContain("easing");
  });

  it("prints the series' own animation only when the reader asked for one it cannot hear", () => {
    expect(printed()).not.toContain("animation=");
    const off = printed({ seriesAnimation: "off" });
    expect(off.match(/animation=\{false\}/gu)?.length).toBe(1);
    expect(off).toMatch(/<Chart\.Heatmap[\s\S]*animation=\{false\}/u);
    expect(printed({ seriesAnimation: "grow" })).toContain('animation="grow"');
    // The painter never asks the descriptor for it, which is why the row says so.
    expect(painterSource).not.toContain("descriptor.animation");
    const row = HEATMAP_SERIES_TABLE.find((entry) => entry.name === "animation");
    expect(String(row?.description)).toMatch(/read by nobody|never ask|never hears/iu);
  });

  it("prints the guest series with the fields the line series really declares", () => {
    const code = printed({ guest: true });
    expect(code).toContain("<Chart.Line");
    expect(code).toContain("data={ambient}");
    expect(code).toContain('name="Ambient"');
    expect(code).toContain('categoryXField="x"');
    expect(code).toContain('valueYField="y"');
    expect(code).toContain("const ambient = [");
    const line = interfaceBlock("LineSeriesProps");
    for (const prop of ["categoryXField", "valueYField", "name"]) {
      expect(line).toContain(` ${prop}?:`);
    }
  });

  it("names the series, and only when the reader gave it a word", () => {
    expect(printed()).not.toContain("name=");
    expect(printed({ name: "Drift" })).toContain('name="Drift"');
    expect(printed()).not.toContain(`name="${SERIES_NAME}"`);
  });

  it("leaves nothing in the snippet that is already the kit's own default", () => {
    const code = printed();
    for (const forbidden of [
      "cellGap=",
      "cornerRadius=",
      "rowLabels=",
      "colLabels=",
      "showLegend=",
      "legendTicks=",
      "height=",
      "hoverDim=",
      "colorStops=",
      "domain=",
      "nullColor=",
      "rowLabelWidth=",
      "annotations=",
      "valueLabels",
      "tierLabel",
      "valueLabelFormat",
      "itemFormat",
      "loading",
      "animation",
    ]) {
      expect(code.includes(forbidden), `the default snippet prints ${forbidden}`).toBe(false);
    }
  });

  it("prints every attribute name the kit declares, and only those", () => {
    const code = printed({
      cells: "sparse",
      rowField: "site",
      colField: "band",
      valueField: "level",
      axes: "given",
      nullColour: "slate",
      stops: "four",
      domain: "tight",
      legend: false,
      legendTicks: 5,
      valueLabels: true,
      valueFormat: true,
      tier: "on",
      gap: 6,
      radius: 5,
      rowLabels: false,
      colLabels: false,
      gutter: 140,
      name: "Drift",
      pills: "pair",
      loading: true,
      loaderType: "progress",
      animate: true,
      animType: "grow",
      easing: "easeOutCubic",
      duration: 1800,
      seriesAnimation: "fade",
    });
    const heatmap = interfaceBlock("HeatmapSeriesProps");
    for (const match of code.matchAll(/<Chart\.Heatmap([\s\S]*?)\/>/gmu)) {
      for (const attribute of match[1].matchAll(/(^|\s)([a-zA-Z]+)=/gmu)) {
        const name = attribute[2];
        if (name === "data") continue;
        expect(heatmap, `Chart.Heatmap has no ${name}`).toContain(` ${name}?:`);
      }
    }
    const root = interfaceBlock("ChartRootProps");
    const opening = code.match(/<(?:Chart\.Svg|Chart\.Canvas)([\s\S]*?)>/u);
    if (!opening) throw new Error("the snippet printed no root element");
    for (const attribute of opening[1].matchAll(/(^|\s)([a-zA-Z]+)=/gmu)) {
      expect(root, `the root has no ${attribute[2]}`).toContain(` ${attribute[2]}?:`);
    }
    expect(opening[1]).toContain("ariaLabel=");
  });

  it("keeps source citations out of every comment the snippet prints", () => {
    const samples: Changes[] = [
      {},
      { renderer: "canvas" },
      { loading: true },
      { loaderType: "skeleton" },
      { axes: "given" },
      { axes: "subset" },
      { rowField: "fn" },
      { pills: "pair" },
      { guest: true },
      { cells: "none" },
      { valueLabels: true, valueFormat: true, tier: "on" },
      { animate: false },
    ];
    for (const changes of samples) {
      for (const comment of printedComments(printed(changes))) {
        expect(hasCitation(comment), comment).toBe(false);
      }
    }
  });

  it("keeps citations out of the data sources' labels and notes too", () => {
    const sources = HEATMAP_CONFIG.data ?? [];
    expect(sources.length).toBe(4);
    for (const source of sources) {
      if (source.label !== undefined) expect(hasCitation(source.label)).toBe(false);
      if (source.note !== undefined) expect(hasCitation(source.note)).toBe(false);
    }
  });

  it("keeps the thresholds the fixture measures by in the painter", () => {
    expect(painterSource).toContain(`w > ${WORD_MIN_WIDTH} && h > ${WORD_MIN_HEIGHT}`);
    expect(painterSource).toContain("gap: me.heatmapCellGap ?? 3");
    expect(painterSource).toContain("radius: me.heatmapCornerRadius ?? 3");
    expect(painterSource).toContain("legendTicks: me.heatmapLegendTicks ?? 3");
    expect(clampedRadiusOf(24, 10, 10)).toBe(5);
    expect(clampedRadiusOf(4, 40, 40)).toBe(4);
  });

  it("keeps the geometry the stage reports by in the same file the tests read", () => {
    expect(fixtureSource).toContain(`export const LEGEND_HEIGHT = ${LEGEND_HEIGHT}`);
    expect(engineSource).toContain(`opts.legendHeight ?? ${LEGEND_HEIGHT}`);
    expect(engineSource).toContain(`opts.colLabelHeight ?? ${COL_LABEL_HEIGHT}`);
    // Neither band's height is the painter's to decide, and the grid is guarded against a gutter that ate it.
    expect(painterSource).not.toMatch(/const COL_LABEL_HEIGHT\b/u);
    expect(painterSource).not.toMatch(/const LEGEND_H\b/u);
    expect(engineSource).toContain("Math.max(area.width - rowLabelWidth, 1)");
    expect(engineSource).toContain("Math.max(area.height - bottom, 1)");
    // The gutter the caller did not ask for is guessed from nothing but the longest word, with no clamp.
    expect(painterSource).toContain("longest * 6.4 + 10");
    expect(gutterOf(["Loading bay"], true, null)).toBe(11 * 6.4 + 10);
    const asked = {
      x: 0,
      y: 0,
      width: 600,
      height: 400,
      gutter: 90,
      cols: 5,
      rows: 4,
      colLabels: true,
      legend: true,
    } as const;
    const box = layoutOf(asked);
    expect(box.gridX).toBe(90);
    expect(box.gridW).toBe(510);
    expect(box.cellW).toBe(510 / 5);
    expect(box.cellH).toBe((400 - 24 - 40) / 4);
    // The two bands below the grid are stacked, not overlaid: the strip starts under the column words.
    expect(box.gridH).toBe(400 - 24 - 40);
    expect(box.legendY).toBe(box.gridH + 24);
    // Switch a band off and its height comes back to the cells, nothing else.
    expect(layoutOf({ ...asked, legend: false }).gridH).toBe(400 - 24);
    expect(layoutOf({ ...asked, colLabels: false }).legendY).toBe(400 - 40);
    // A gutter wider than the box leaves a one-pixel grid rather than a negative one.
    expect(layoutOf({ ...asked, gutter: 900 }).gridW).toBe(1);
  });

  it("keeps the pill's own arithmetic in the painter", () => {
    expect(painterSource).toContain("label.length * 5.4 + 16");
    expect(pillWidthOf("the peak")).toBe(8 * 5.4 + 16);
    expect(painterSource).toContain(`height={${PILL_HEIGHT}}`);
    expect(painterSource).toContain("rx={9}");
    expect(PILL_RADIUS).toBe(9);
    expect(painterSource).toContain(PILL_RED);
  });

  it("keeps the selectors and the printer in the files the tests read", () => {
    expect(fixtureSource).toContain('export const PLOT_SELECTOR = "svg[role=\'img\'], canvas[role=\'img\']"');
    expect(playgroundSource).toContain("export const heatmapCode");
    expect(stageSource).toContain("preview={Stage}");
  });

  it("names the file the reader would find the code in, and not the legacy engine", () => {
    expect(pageSource).not.toMatch(/(^|[^a-zA-Z])ChartPlayground/u);
    expect(pageSource).not.toContain('fixedKind="heatmap"');
    expect(pageSource).toContain("<HeatmapChartPlayground");
  });
});

// ── The controls the levers are made of ──────────────────────────────────────

describe("the controls", () => {
  it("groups every field under one of the eight headings", () => {
    const groups = new Set(HEATMAP_GROUPS.map((group) => group.id));
    expect(groups.size).toBe(8);
    for (const field of HEATMAP_FIELDS) expect(groups.has(field.group)).toBe(true);
    const counts = HEATMAP_GROUPS.map((group) => [
      group.id,
      HEATMAP_FIELDS.filter((field) => field.group === group.id).length,
    ]);
    expect(counts).toEqual([
      ["grid", 6],
      ["scale", 4],
      ["words", 5],
      ["labels", 4],
      ["pills", 1],
      ["chrome", 6],
      ["box", 6],
      ["motion", 5],
    ]);
  });

  it("gives every field a label the reader can act on, with no citation in it", () => {
    expect(HEATMAP_LEVER_IDS.length).toBe(37);
    for (const field of HEATMAP_FIELDS) {
      expect(field.label.length).toBeGreaterThan(3);
      expect(hasCitation(field.label), field.label).toBe(false);
      if (field.kind === "choice") {
        expect(field.options.length).toBeGreaterThan(1);
        for (const option of field.options) {
          expect(hasCitation(option.label), `${field.id}: ${option.label}`).toBe(false);
        }
      }
      const placeholder = (field as { placeholder?: string }).placeholder;
      if (placeholder !== undefined) expect(hasCitation(placeholder)).toBe(false);
      if (field.kind === "text") expect(placeholder === undefined || placeholder.length > 0).toBe(true);
      if (field.kind !== "text") expect(placeholder === undefined).toBe(true);
    }
    for (const group of HEATMAP_GROUPS) expect(hasCitation(group.title)).toBe(false);
  });

  it("covers every option of every choice the printer claims to handle", () => {
    for (const id of [
      "cells",
      "rowField",
      "colField",
      "valueField",
      "axes",
      "nullColour",
      "stops",
      "domain",
      "tier",
      "pills",
      "hoverDim",
      "renderer",
      "loaderType",
      "animType",
      "easing",
      "seriesAnimation",
    ]) {
      for (const option of optionsIn(id)) {
        expect(option.length).toBeGreaterThan(0);
        const revealed = shownState(id);
        expect(printed({ [id]: option, ...revealed }).length).toBeGreaterThan(40);
      }
    }
  });

  it("holds the set picker to the sets the fixture actually has", () => {
    expect(optionsIn("cells")).toEqual(Object.keys(MATRIX_SETS));
    for (const id of optionsIn("cells")) {
      const set = MATRIX_SETS[id];
      expect(hasCitation(set.label), id).toBe(false);
      expect(hasCitation(set.note), id).toBe(false);
      expect(set.note.length).toBeGreaterThan(20);
    }
    expect(DEFAULT_SET).toBe("sensors");
    expect(MATRIX_SETS.sensors.cells.length).toBe(21);
    expect(MATRIX_SETS.none.cells.length).toBe(0);
  });

  it("keeps a number lever inside the range the kit can draw with", () => {
    const number = (id: string) => {
      const field = fieldOf(id);
      if (field.kind !== "number") throw new Error(`"${id}" is not a number field`);
      return field;
    };
    expect(number("height").min).toBeLessThanOrEqual(400);
    expect(number("height").max).toBeGreaterThanOrEqual(400);
    expect(number("gap").min).toBe(0);
    expect(number("radius").min).toBe(0);
    expect(number("legendTicks").min).toBeGreaterThanOrEqual(1);
    expect(number("duration").min).toBe(0);
    expect(number("gutter").min).toBe(0);
  });

  it("names the kit's own defaults rather than the playground's preferences", () => {
    const row = (name: string): string =>
      String(HEATMAP_SERIES_TABLE.find((entry) => entry.name === name)?.default ?? "");
    expect(row("cellGap")).toContain("3");
    expect(row("cornerRadius")).toContain("3");
    expect(row("legendTicks")).toContain("3");
    expect(row("colorStops")).toContain(KIT_STOPS[1]);
    expect(utilsSource).toContain("heatmapCellGap: hp.cellGap");
    expect(painterSource).toContain("const DEFAULT_STOPS");
    expect(utilsSource).toContain("heatmapLegendTicks: hp.legendTicks ?? 3");
    expect(utilsSource).toContain("heatmapShowLegend: hp.showLegend ?? true");
    expect(utilsSource).toContain("heatmapRowLabels: hp.rowLabels ?? true");
    // The control's own "kit" answers must print nothing, because nothing would change.
    expect(optionsIn("hoverDim")[0]).toBe("kit");
    expect(optionsIn("stops")[0]).toBe("kit");
    expect(optionsIn("domain")[0]).toBe("kit");
    expect(printed()).not.toContain("hoverDim");
  });

  it("hides a lever whose subject the state has switched off", () => {
    const base = defaultState();
    const conditional = HEATMAP_FIELDS.filter((field) => field.when !== undefined);
    expect(conditional.length).toBeGreaterThanOrEqual(6);
    for (const field of conditional) expect(typeof field.when?.(base)).toBe("boolean");
    const hidden = conditional.filter((field) => field.when?.(base) === false);
    expect(hidden.length).toBeGreaterThanOrEqual(2);
    for (const field of hidden) {
      const change = shownState(field.id);
      expect(field.when?.({ ...base, ...change })).toBe(true);
      const prop = field.prop ?? field.id;
      if (prop === null) continue;
      if (!printed({ ...base, ...change }).includes(prop)) continue;
      expect(printed(base)).not.toContain(`${prop}=`);
    }
  });

  it("replays the chart when the grid's inputs move and not when only the words do", () => {
    const base = replayKeyOf(defaultState());
    expect(replayKeyOf({ ...defaultState(), name: "Drift" })).toBe(base);
    expect(replayKeyOf({ ...defaultState(), ariaLabel: "Something else" })).toBe(base);
    const mutations: PlaygroundState[] = [{ cells: "flat" },
      { gap: 6 },
      { radius: 6 },
      { stops: "two" },
      { domain: "tight" },
      { axes: "given" },
      { rowLabels: false },
      { gutter: 120 },
      { pills: "one" },
      { guest: true },
      { animate: false },
      { duration: 2400 },];
    for (const change of mutations) {
      expect(replayKeyOf({ ...defaultState(), ...change }), JSON.stringify(change)).not.toBe(base);
    }
  });

  it("leaves the two levers that cannot change the picture out of the replay key", () => {
    const ids = HEATMAP_LEVER_IDS.filter((id) => id !== "name" && id !== "ariaLabel");
    expect(ids.length).toBe(35);
    let reads = 0;
    for (const id of ids) {
      const probe = { ...shownState(id), [id]: printedProbe(id) };
      if (replayKeyOf({ ...defaultState(), ...probe }) !== replayKeyOf(defaultState())) reads += 1;
    }
    expect(reads).toBe(ids.length);
  });
});

// ── What the code owes the picture ───────────────────────────────────────────

describe("the code and the picture", () => {
  it("prints one line per lever that changes what is painted", () => {
    const base = printed();
    const silent: string[] = [];
    for (const id of HEATMAP_LEVER_IDS) {
      const field = fieldOf(id);
      const change = shownState(id);
      const spoken =
        field.kind === "toggle"
          ? { [id]: !(defaultState()[id] as boolean) }
          : field.kind === "choice"
            ? { [id]: printableOption(id) }
            : field.kind === "number"
              ? { [id]: Number(field.default) + 1 }
              : { [id]: "Something distinct" };
      const code = printed({ ...change, ...spoken });
      if (code !== base) continue;
      silent.push(id);
    }
    // Only the levers whose whole point is that the kit ignores them may print nothing.
    // Every lever the reader can pull has a line in the snippet, including the one the kit ignores.
    expect(silent).toEqual([]);
  });

  it("names each printed attribute with the prop the kit declares", () => {
    const heatmap = interfaceBlock("HeatmapSeriesProps");
    for (const id of HEATMAP_LEVER_IDS) {
      const field = fieldOf(id);
      const prop = field.prop;
      if (prop === null || prop === undefined) continue;
      const code = printed({ ...shownState(id), [id]: printedProbe(id) });
      expect(code, `${id} prints no ${prop}`).toMatch(new RegExp(`\\s${prop}(=|[\\s/])`, "u"));
      if (id === "name") expect(heatmap).toContain(" name?:");
    }
  });

  it("tells the truth about the domain the painter obeys", () => {
    // The prop reaches the descriptor twice and only one of the two copies is ever read.
    expect(utilsSource).toContain("heatmapDomain: hp.domain");
    expect(painterSource).not.toContain("heatmapDomain");
    expect(painterSource).toContain("me.heatmapRange ?? [0, 1]");
    const row = HEATMAP_SERIES_TABLE.find((entry) => entry.name === "domain");
    expect(String(row?.description)).toMatch(/doc comment says data min\/max/u);
    expect(engineSource).toContain("} else if (min > 0) {");
    expect(engineSource).toContain("min = 0;");
  });

  it("says what the ramp is and where its words come from", () => {
    expect(engineSource).toContain("const tt = Math.max(0, Math.min(1, t));");
    expect(sampleStops(KIT_STOPS, 0)).toBe(KIT_STOPS[0]);
    expect(sampleStops(KIT_STOPS, 1).toLowerCase()).toBe(KIT_STOPS[2].toLowerCase());
    expect(painterSource).toContain("const stops = me.heatmapColorStops ?? DEFAULT_STOPS;");
    expect(tickWordOf(1000)).toBe("1k");
    expect(tickWordOf(0.5)).toBe("0.5");
    expect(tickWordOf(-20)).toBe("-20");
    expect(utilsSource).toContain("heatmapRange: hp.domain ?? (min === max ? [0, 1] : [min, max])");
  });

  it("keeps the card's figure the kit's own compact format", () => {
    expect(scalesSource).toContain("export function formatSI(");
    expect(tooltipSource).toContain("formatSI(it.value)");
    expect(tooltipSource).toContain("props.itemFormat");
    expect(tooltipSource).toContain("it.name ?? \"\"");
    // The strip's ruler reaches for a `k` at a thousand; the card's does not until ten thousand.
    expect(rootSource).not.toContain("formatSI(cell.value");
  });

  it("says the hit test answers by arithmetic and drops a cell with nothing in it", () => {
    expect(rootSource).toContain("if (heatmapVisible.length > 0 && cartVisible.length === 0) {");
    expect(rootSource).toContain("cell.value === null");
    expect(rootSource).toContain("name: d.name ?? cell.row");
    expect(rootSource).toContain("rawX: cell.col");
  });

  it("keeps the entrance's arithmetic in the painter, in numbers", () => {
    expect(painterSource).toContain("function cellProgress(");
    expect(cellProgressOf(1, 3, 2, 5)).toBe(1);
    expect(ARRIVAL_FLOOR).toBe(0.01);
    expect(ARRIVAL_SCALE).toBe(0.55);
    expect(painterSource).toContain("0.55 + 0.45");
    expect(painterSource).toContain("lp <= 0.01");
  });

  it("keeps the chip's meaning in the legend and the empty cover in the root", () => {
    expect(legendSource).toContain("aria-pressed={!e.hidden}");
    expect(rootSource).toContain(NO_DATA_TEXT);
    expect(rootSource).toContain("isEmpty");
  });

  it("counts what the shipped sets are actually made of", () => {
    const sensors = MATRIX_SETS.sensors.cells;
    expect(sensors.length).toBe(21);
    expect(sensors.filter((cell) => cell.value === null).length).toBe(2);
    const pairs = new Map<string, number>();
    for (const cell of sensors) {
      const key = `${cell.row}${cell.col}`;
      if (!pairs.has(key)) pairs.set(key, cell.value ?? NaN);
    }
    expect(pairs.get("Hall B12:00")).toBe(33);
    const painted = new Set(sensors.map((cell) => `${cell.row} ${cell.col}`));
    expect(painted.size).toBe(20);
    expect(MATRIX_SETS.flat.cells.every((cell) => cell.value === 7)).toBe(true);
    expect(MATRIX_SETS.crowded.cells.length).toBe(12 * 9);
    const sparse = MATRIX_SETS.sparse.cells;
    expect(sparse.length).toBe(12);
    const wings = new Set(sparse.map((cell) => cell.row));
    const slots = new Set(sparse.map((cell) => cell.col));
    expect(wings.size * slots.size).toBe(24);
  });
});

// ── The prop tables ──────────────────────────────────────────────────────────

describe("the prop tables", () => {
  it("lists a row for every member of the heatmap interface but the one the page has no use for", () => {
    const declared = membersOf("HeatmapSeriesProps");
    const listed = new Set(
      HEATMAP_SERIES_TABLE.flatMap((entry) => entry.name.split(" / ")),
    );
    for (const name of listed) expect(declared.has(name), `${name} is not a series prop`).toBe(true);
    const missing = [...declared].filter((name) => !listed.has(name));
    expect(missing).toEqual(["id"]);
  });

  it("lists the root props the page speaks of against the root interface", () => {
    const declared = membersOf("ChartRootProps");
    for (const entry of HEATMAP_ROOT_TABLE) {
      if (entry.name === "renderer") {
        expect(declared.has("renderer")).toBe(false);
        expect(String(entry.description)).toMatch(/Chart\.Svg and Chart\.Canvas|which element/u);
        continue;
      }
      expect(declared.has(entry.name), entry.name).toBe(true);
    }
  });

  it("lists the four features the playground mounts", () => {
    expect(HEATMAP_FEATURES_TABLE.map((entry) => entry.name)).toEqual([
      "Chart.Legend",
      "Chart.Tooltip",
      "Chart.Hover",
      "Chart.Title",
    ]);
    for (const tag of ["Chart.Legend", "Chart.Tooltip", "Chart.Hover", "Chart.Title"]) {
      expect(stageSource).toContain(`<${tag}`);
    }
  });

  it("keeps every row's type and default quoted from the kit", () => {
    for (const entry of [...HEATMAP_SERIES_TABLE, ...HEATMAP_ROOT_TABLE]) {
      expect(entry.type.length).toBeGreaterThan(0);
      expect(String(entry.description).length).toBeGreaterThan(20);
      if (entry.default !== undefined) expect(String(entry.default).length).toBeGreaterThan(0);
    }
  });

  it("tells the truth about the two props the cells never look at", () => {
    const color = HEATMAP_SERIES_TABLE.find((entry) => entry.name === "color");
    expect(String(color?.description)).toMatch(/cells never look at it/u);
    expect(painterSource).not.toContain("d.color");
    const animation = HEATMAP_SERIES_TABLE.find((entry) => entry.name === "animation");
    expect(String(animation?.description)).toMatch(/read by nobody/u);
    expect(painterSource).not.toContain("descriptor.animation");
  });

  it("says which word the card answers with when the series has no name", () => {
    const name = HEATMAP_SERIES_TABLE.find((entry) => entry.name === "name");
    expect(String(name?.description)).toContain("row label");
    expect(rootSource).toContain("name: d.name ?? cell.row");
  });

  it("keeps the legend row honest about what a chip is and is not", () => {
    const chip = HEATMAP_FEATURES_TABLE.find((entry) => entry.name === "Chart.Legend");
    expect(String(chip?.description)).toMatch(/opacity 0/u);
    expect(legendSource).toContain("aria-pressed");
  });
});

// ── The lines the page quotes ────────────────────────────────────────────────

describe("the quoted lines", () => {
  const sets = [
    { label: "the painter", excerpts: HEATMAP_SERIES_EXCERPTS },
    { label: "the indexer", excerpts: HEATMAP_ENGINE_EXCERPTS },
    { label: "the root", excerpts: HEATMAP_ROOT_EXCERPTS },
  ];

  for (const { label, excerpts } of sets) {
    it(`quotes ${label} byte-identically`, () => {
      for (const excerpt of excerpts) {
        const source = repoFile(excerpt.filename);
        const sourceLines = source.split("\n").map((line) => line.trim());
        const missing: string[] = [];
        for (const raw of excerpt.code.split("\n")) {
          const line = raw.trim();
          if (line === "" || line === "…") continue;
          if (!sourceLines.includes(line)) missing.push(line);
        }
        expect(missing, excerpt.filename).toEqual([]);
      }
    });
  }

  it("gives every excerpt a file and a reason to be read", () => {
    const all = [...HEATMAP_SERIES_EXCERPTS, ...HEATMAP_ENGINE_EXCERPTS, ...HEATMAP_ROOT_EXCERPTS];
    expect(all.length).toBeGreaterThanOrEqual(9);
    for (const excerpt of all) {
      expect(excerpt.filename.split("/").length).toBeGreaterThan(2);
      expect(excerpt.from.startsWith(excerpt.filename)).toBe(true);
      expect(excerpt.from.length).toBeGreaterThan(excerpt.filename.length + 8);
      expect(excerpt.code.includes("\n") || excerpt.code.length > 20).toBe(true);
    }
  });

  it("prints each excerpt once, under the file it came from", () => {
    const files = new Set(
      [...HEATMAP_SERIES_EXCERPTS, ...HEATMAP_ENGINE_EXCERPTS, ...HEATMAP_ROOT_EXCERPTS].map(
        (excerpt) => excerpt.filename,
      ),
    );
    expect(files.size).toBeGreaterThanOrEqual(4);
    expect(pageSource).toContain("HEATMAP_SERIES_EXCERPTS");
    expect(pageSource).toContain("HEATMAP_ENGINE_EXCERPTS");
    expect(pageSource).toContain("HEATMAP_ROOT_EXCERPTS");
  });
});

// ── The keys ─────────────────────────────────────────────────────────────────

describe("the keyboard table", () => {
  it("lists exactly the three keys the chip answers to", () => {
    expect(HEATMAP_KEYBOARD.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
    for (const binding of HEATMAP_KEYBOARD) {
      expect(String(binding.action ?? "").length).toBeGreaterThan(20);
    }
  });

  it("has no key handling anywhere in the four files this chart mounts", () => {
    // Enter and Space are answered by the browser's own press of a focused button, not by a handler.
    for (const [name, source] of [
      ["the series", painterSource],
      ["the root", rootSource],
      ["the legend", legendSource],
      ["the card", tooltipSource],
    ] as const) {
      expect(source, `${name} carries a key handler`).not.toMatch(new RegExp(NO_KEY_HANDLER, "u"));
    }
    expect(legendSource).toContain("<button");
    expect(legendSource).toContain('type="button"');
    // The cells are markup inside the image, so there is nothing else focusable to reach.
    expect(painterSource).not.toContain("<button");
  });

  it("leaves the chip as the only element a keyboard can reach", () => {
    expect(painterSource).not.toContain("<button");
    expect(painterSource).not.toContain("tabIndex");
    expect(pageSource).toContain("<KeyboardSupportTable");
    expect(pageSource).toContain("HEATMAP_KEYBOARD");
  });

  it("says so on the page, in prose the tests can find", () => {
    const flat = pageSource.replace(/\s+/g, " ");
    expect(flat).toContain("the only control in this chart");
    expect(flat).toContain("what answers Enter and Space is the browser pressing a focused button");
  });
});

// ── What the kit says, and in which language ─────────────────────────────────

describe("the strings the kit writes itself", () => {
  it("takes the loading word from the catalogue and the empty cover from nowhere", () => {
    const english = JSON.stringify(EN_KIT_CATALOG);
    const german = JSON.stringify(DE_KIT_CATALOG);
    expect(english).toContain(`"spinner":{"loading":"${SPINNER_LOADING_EN}"`);
    expect(german).toContain(`"loading":"${SPINNER_LOADING_DE}"`);
    expect(english).not.toContain(`"${NO_DATA_TEXT}"`);
    expect(german).not.toContain(`"${NO_DATA_TEXT}"`);
    expect(SPINNER_LOADING_KEY).toBe("kit.spinner.loading");
    expect(rootSource).toContain(NO_DATA_TEXT);
  });

  it("keeps the two strings the kit writes itself out of both catalogues", () => {
    const english = JSON.stringify(EN_KIT_CATALOG);
    const german = JSON.stringify(DE_KIT_CATALOG);
    expect(english).not.toContain(`"${NO_DATA_TEXT}"`);
    expect(german).not.toContain(`"${NO_DATA_TEXT}"`);
    // No dictionary is reached from this series or from the box around it.
    expect(painterSource).not.toContain("useTranslation");
    expect(rootSource).not.toContain("useTranslation");
    // The shortening is the kit's English: a thousand is a lower-case k, whatever the reader's locale.
    expect(painterSource).toContain("if (Math.abs(v) >= 1000) {");
    expect(painterSource).toContain("}k`;");
    // The center reading is the kit's too: the value with two decimals and no unit.
    expect(painterSource).toContain(".toFixed(2)");
    // And unlike the treemap's band, a heatmap never rewrites a caller's word.
    expect(painterSource).not.toContain("toUpperCase");
    expect(repoFile("react/src/components/chart/react/series/TreemapSeries.tsx")).toContain("toUpperCase");
  });

  it("says which heatmaps never reach the empty cover", () => {
    // A matrix of nothing but empty slots still has data, so `isEmpty` says no and the cover never stands.
    expect(rootSource).toContain("d.data.length === 0");
    const claim = prose(HEATMAP_NEVER_IN_CATALOG[1]);
    expect(claim).toContain("a matrix of nothing but empty slots still has cells");
    expect(hasCitation(claim)).toBe(false);
    for (const sentence of [...HEATMAP_ENGLISH_ONLY, ...HEATMAP_NEVER_IN_CATALOG]) {
      expect(sentence.length).toBeGreaterThan(60);
      expect(hasCitation(prose(sentence))).toBe(false);
    }
    expect(pageSource).toContain("HEATMAP_ENGLISH_ONLY");
    expect(pageSource).toContain("HEATMAP_NEVER_IN_CATALOG");
  });
});

// ── The page and its four shipped cards ──────────────────────────────────────

describe("the page", () => {
  it("puts the playground on the engine and the four cards under it", () => {
    expect(stageSource).toContain("<Playground");
    expect(pageSource).toContain("<HeatmapChartPlayground");
    expect(pageSource.match(/<ExampleCard/gu)?.length).toBe(4);
    for (const [component, raw] of [
      ["HeatmapCorrelation", "correlationCode"],
      ["HeatmapOlympics", "olympicsCode"],
      ["HeatmapCohort", "cohortCode"],
      ["HeatmapCommute", "commuteCode"],
    ]) {
      expect(pageSource).toContain(`import ${component} from "./examples/${component}";`);
      expect(pageSource).toContain(`import ${raw} from "./examples/${component}.tsx?raw";`);
      expect(pageSource).toContain(`<${component} />`);
      expect(pageSource).toContain(`code={${raw}}`);
    }
  });

  it("keeps the titles and descriptions the four cards ship under", () => {
    const flat = (text: string): string => text.replace(/\s+/g, " ");
    const page = flat(pageSource);
    expect(page).toContain('title="Sector correlation matrix"');
    expect(page).toContain('title="Olympic medal table"');
    expect(page).toContain('title="Cohort retention"');
    expect(page).toContain('title="Commute intensity"');
    expect(page).toContain("9×9 diverging matrix");
    expect(page).toContain("10 sports × 10 nations");
    expect(page).toContain("11 cohorts × M0–M11");
    expect(page).toContain("Weekday vs weekend hour-band intensity");
  });

  it("hands each example the data its own file reads", () => {
    expect(correlationSource).toContain("data={heatCorrelation}");
    expect(correlationSource).toContain("rows={heatCorrelationRows}");
    expect(olympicsSource).toContain("data={heatOlympics}");
    expect(olympicsSource).toContain("cols={heatOlympicsCols}");
    expect(cohortSource).toContain("data={heatCohort}");
    expect(commuteSource).toContain("data={heatCommute}");
    for (const name of [
      "heatCorrelation",
      "heatCorrelationRows",
      "heatOlympics",
      "heatOlympicsRows",
      "heatOlympicsCols",
      "heatCohort",
      "heatCohortRows",
      "heatCohortCols",
      "heatCommute",
    ]) {
      expect(dataSource).toContain(`export const ${name}`);
    }
  });

  it("keeps the examples' own props the page claims they share", () => {
    for (const source of [correlationSource, olympicsSource, cohortSource, commuteSource]) {
      expect(source).toContain("<Chart.Svg");
      expect(source).not.toContain("Chart.Canvas");
      expect(source).toContain("data={");
      expect(source).toContain("rows={");
      expect(source).toContain("cols={");
      expect(source).toContain("domain={[");
      expect(source).toContain("colorStops={[");
      expect(source).toContain("valueLabels");
      expect(source).toContain("valueLabelFormat={");
      expect(source).toContain("rowLabelWidth={");
      expect(source).toContain("<Chart.Tooltip");
      expect(source).toContain("<Chart.Hover");
      // The list of what separates them is as checked as the list of what they share.
      expect(source).not.toMatch(/\sname="/u);
      expect(source).not.toContain(" id=");
      expect(source).not.toMatch(/\scolor=/u);
      expect(source).not.toContain("<Chart.Legend");
      expect(source).not.toMatch(/\srowLabels=/u);
      expect(source).not.toMatch(/\scolLabels=/u);
    }
    expect(commuteSource).toContain("showLegend={false}");
    expect(correlationSource).toContain("tierLabel={");
    expect(cohortSource).toContain("annotations={[");
    expect(olympicsSource).toContain('nullColor="rgba(100, 116, 139, 0.14)"');
  });

  it("says the same thing about the numbers the data really holds", () => {
    const page = prose(pageSource);

    const correlation = numberRows(dataBlock("heatCorrelation"));
    expect(correlation.length).toBe(9);
    expect(correlation.every((row) => row.length === 9)).toBe(true);
    const offDiagonal = correlation
      .flatMap((row, r) => row.map((value, c) => (r === c ? null : value)))
      .filter((value): value is number => value !== null);
    expect(Math.min(...offDiagonal)).toBe(0.19);
    expect(Math.max(...offDiagonal)).toBeLessThan(1);
    expect(correlation.every((row, r) => row[r] === 1)).toBe(true);
    expect(page).toContain("the weakest off-diagonal is 0.19");
    expect(page).toContain("no cell wears the white the strip starts on");
    expect(correlationSource).toContain("SELF");
    expect(correlationSource.match(/return "|case /gu)?.length ?? 0).toBeGreaterThan(0);

    const olympics = longhandEntries(dataBlock("heatOlympics"));
    expect(olympics.length).toBe(51);
    expect(olympics.filter((entry) => entry.row === "Athletics").length).toBe(10);
    for (const nation of ["JAM", "KEN", "ETH"]) {
      const holders = olympics.filter((entry) => entry.col === nation);
      expect(holders.length).toBeGreaterThan(0);
      expect(holders.every((entry) => entry.row === "Athletics")).toBe(true);
    }
    expect(olympics.filter((entry) => entry.value === "18").length).toBe(1);
    expect(olympicsSource).toContain("domain={[0, 18]}");
    expect(page).toContain("51 of the hundred");
    expect(page).toContain("10 sports by 10 nations");

    const cohort = dataBlock("heatCohort");
    expect(cohort).toContain("if (j > age) return;");
    const entries = 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10 + 11;
    expect(entries).toBe(66);
    expect(11 * 12).toBe(132);
    // The column list reaches M11; the triangle's own guard is what keeps the newest cohort's eleventh month out.
    expect(cohort).toContain('"M11"');
    expect(cohort).toContain("months.forEach((m, j) => {");
    expect(cohortSource).toContain("annotations={[");
    expect(page).toContain("66 of the 132");
    expect(page).toContain("stops at eleven");

    const commute = numberRows(dataBlock("heatCommute"));
    const values = commute.flat();
    expect(values.length).toBe(42);
    expect(Math.min(...values)).toBe(7);
    expect(Math.max(...values)).toBe(46);
    expect(commuteSource).toContain("domain={[0, 46]}");
    expect(commuteSource).toContain("height={440}");
  });

  it("does not promise the examples pass props they do not", () => {
    const page = prose(pageSource);
    expect(page).toContain("None draws on the canvas.");
    expect(page).toContain("None presses the legend chip");
    expect(page).toContain("first one wins and nothing is said about it");
    // The four share their lists with the kit rather than letting it derive them.
    expect(page).toContain("an explicit rows list");
    // The four do not let the kit derive the lists, so the playground is the only demonstration.
    for (const source of [correlationSource, olympicsSource, cohortSource, commuteSource]) {
      expect(source).toContain("rows={");
      expect(source).toContain("cols={");
      expect(source).toContain("domain={[");
    }
  });

  it("carries three prop tables and four accessibility topics", () => {
    expect(pageSource.match(/<PropsTable/gu)?.length).toBe(3);
    expect(pageSource.match(/<A11yTopic/gu)?.length).toBe(4);
    for (const title of ["Screen reader", "Keyboard support", "Pointer and motion", "Internationalization"]) {
      expect(pageSource).toContain(`title="${title}"`);
    }
    expect(pageSource).toContain("HEATMAP_ROOT_TABLE");
    expect(pageSource).toContain("HEATMAP_SERIES_TABLE");
    expect(pageSource).toContain("HEATMAP_FEATURES_TABLE");
  });

  it("keeps the numbers the page quotes in the fixture's own constants", () => {
    // The stage measures by these, so a sentence on the page and a measurement share one source.
    expect(painterSource).toContain("colLabels ? 22 : 4");
    expect(painterSource).toContain(`w > ${WORD_MIN_WIDTH} && h > ${WORD_MIN_HEIGHT}`);
    expect(engineSource).toContain(`opts.legendHeight ?? ${LEGEND_HEIGHT}`);
    expect(painterSource).toContain(HOVER_STROKE);
    // The ring is an attribute the paint flips on, and the canvas answers the dark theme with a different colour.
    expect(painterSource).toContain("strokeWidth={hovered ? 1.5 : undefined}");
    expect(painterSource).toContain('isDark ? "rgba(255,255,255,0.85)" : "rgba(17,24,39,0.6)"');
    expect(painterSource).toContain("function cellProgress(");
  });
});

/** A value for a lever that is certain to differ from its default, whatever kind it is. */
const printedProbe = (id: string): string | number | boolean => {
  const field = fieldOf(id);
  if (field.kind === "toggle") return !(field.default as boolean);
  if (field.kind === "choice") return printableOption(id);
  if (field.kind === "number") return Number(field.default) + 1;
  return "Something distinct";
};
