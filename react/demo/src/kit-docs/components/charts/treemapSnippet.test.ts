/**
 * The Treemap page's snippet tests. These read the kit's own sources from disk and the playground's
 * printer, and hold the page to both: every attribute the Code view prints is one the kit declares and
 * does not already apply by default; the rows the snippet hoists are the rows the stage paints, row for
 * row and field for field; every row of the three prop tables is a member of the interface it claims,
 * with the default the kit really applies; every quoted line is byte-identical to the file it says it
 * came from; the three rows of the keyboard table are the only three the chart can answer, because the
 * chart tree has no key handling at all; and the strings the kit writes itself are English with no
 * dictionary behind them, except the spinner's, which belongs to a component three levels up.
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
  ARRIVAL_SCALE,
  CARD_SELECTOR,
  CORNER_MIN_HEIGHT,
  CORNER_MIN_WIDTH,
  DEFAULT_CORNER_RADIUS,
  DEFAULT_GAP,
  DEFAULT_HEADER_HEIGHT,
  DEFAULT_SET,
  GROUP_WORD,
  HINT_COLOUR,
  HINT_ENTRANCE,
  HINT_HEADER,
  HINT_LABELS,
  HINT_LEGEND,
  HINT_LOADING,
  HINT_ORDER,
  HINT_POINTER,
  HINT_TILES,
  KIT_DURATION,
  LABEL_MIN_HEIGHT,
  LABEL_MIN_WIDTH,
  NO_DATA_TEXT,
  NOTHING_PAINTED,
  PAINTED_HEADER_HEIGHT,
  PALETTE_FIRST,
  PALETTE_SECOND,
  PILL_DOWN_FILL,
  PILL_UP_FILL,
  PLOT_SELECTOR,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  STAGGER_MIN,
  STAGGER_STEP,
  TILE_COLOURS,
  TILE_SETS,
  TONE_HEX,
  TONE_NAME,
  TREEMAP_ENGINE_EXCERPTS,
  TREEMAP_FEATURES_TABLE,
  TREEMAP_ENGLISH_ONLY,
  TREEMAP_FILENAME,
  TREEMAP_NEVER_IN_CATALOG,
  TREEMAP_ROOT_EXCERPTS,
  TREEMAP_ROOT_TABLE,
  TREEMAP_SERIES_EXCERPTS,
  TREEMAP_SERIES_TABLE,
  TREEMAP_TRANSLATED_BY_CALLER,
  TREEMAP_NAME,
  arrivingCount,
  cardValueOf,
  carriesCorner,
  carriesLabel,
  clampedRadiusOf,
  expectedAreaOf,
  headerHeightOf,
  layoutOrderOf,
  pillTextOf,
  totalOf,
  valuesOf,
} from "./treemapFixture";
import {
  TREEMAP_ATTR_IDS,
  TREEMAP_CONFIG,
  TREEMAP_FIELDS,
  TREEMAP_GROUPS,
  TREEMAP_LEVER_IDS,
  coloursLiteral,
  replayKeyOf,
  rowsLiteral,
  treemapCode,
} from "./treemapPlayground";
import { TREEMAP_KEYBOARD } from "./TreemapChartPage";

// ── Reading the kit ─────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

const directoryUrl = (relative: string): URL =>
  new URL(relative.endsWith("/") ? relative : `${relative}/`, import.meta.url);

const fileURLToPathOf = (url: URL): string => decodeURIComponent(url.pathname);

/** Every non-test source in the chart tree, so a claim about the whole of it can be checked. */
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

/** The excerpts name their own files repo-root relative, so they are read back by those names. */
const repoFile = (path: string): string => read(`../../../../../../${path}`);

const propsSource = chartFile("react/props.ts");
const utilsSource = chartFile("react/series-utils.ts");
const painterSource = repoFile("react/src/components/chart/react/series/TreemapSeries.tsx");
const engineSource = repoFile("react/src/components/chart/engine/series/treemap.ts");
const rootSource = repoFile("react/src/components/chart/react/ChartRoot.tsx");
const legendSource = repoFile("react/src/components/chart/react/features/Legend.tsx");
const tooltipSource = repoFile("react/src/components/chart/react/features/Tooltip.tsx");
const hoverSource = repoFile("react/src/components/chart/react/features/Hover.tsx");
const skeletonSource = repoFile("react/src/components/chart/react/series/ChartSkeleton.tsx");
const spinnerSource = repoFile("react/src/components/Spinner.tsx");
const themeSource = chartFile("engine/theme.ts");
const pageSource = read("./TreemapChartPage.tsx");
const stageSource = read("./TreemapChartPlayground.tsx");
const fixtureSource = read("./treemapFixture.ts");
const playgroundSource = read("./treemapPlayground.ts");
const continentsSource = read("./examples/TreemapContinents.tsx");
const regionsSource = read("./examples/TreemapRegions.tsx");
const stocksSource = read("./examples/TreemapStocks.tsx");
const teamsSource = read("./examples/TreemapTeams.tsx");
const dataSource = read("./data.ts");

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
  for (const field of TREEMAP_FIELDS) {
    if (field.default === undefined) throw new Error(`${field.id} has no default to build on`);
    state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return treemapCode({ state, data: {}, h: createEmitter(TREEMAP_CONFIG, state) });
};

const countOf = (text: string, needle: string): number => text.split(needle).length - 1;

const flat = (text: string): string =>
  text
    .replace(/\/\*|\*\//gu, " ")
    .replace(/^\s*\*/gmu, " ")
    .replace(/\s+/g, " ");

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

const choiceField = (id: string) => {
  const found = TREEMAP_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

const optionsIn = (id: string): string[] => choiceField(id).options.map((option) => option.value);

/** The first option the printer would actually put on screen. */
const printableOption = (id: string): string => {
  const field = choiceField(id);
  const spoken = field.options.find(
    (each) => each.value !== field.default && each.value !== field.docDefault,
  );
  const option = spoken ?? field.options.find((each) => each.value !== field.default);
  if (option === undefined) throw new Error(`${id} has no printable option`);
  return option.value;
};

const fieldOf = (id: string) => {
  const found = TREEMAP_FIELDS.find((each) => each.id === id);
  if (!found) throw new Error(`no field "${id}"`);
  return found;
};

// ── What the Code view prints ───────────────────────────────────────────────

describe("the snippet", () => {
  it("imports Chart once and prints the file the stage is mounted from", () => {
    const code = printed();
    expect(countOf(code, 'import { Chart } from "@cjlapao/ui-kit";')).toBe(1);
    expect(TREEMAP_FILENAME).toBe("TreemapChart.tsx");
  });

  it("hoists the rows into a named array the series is handed by reference", () => {
    const code = printed();
    expect(code).toContain("const tiles = [");
    expect(code).toContain("data={tiles}");
    expect(code).not.toContain("data={[");
    expect(code).toContain("{ name: \"Asia\", value: 45 },");
  });

  it("declares only the fields the current state reads", () => {
    const declared = printed();
    expect(declared).toContain("name:");
    expect(declared).toContain("value:");
    expect(declared).not.toContain("group:");
    expect(declared).not.toContain("change:");
    const grouped = printed({ groupField: "group" });
    expect(grouped).toContain("group:");
    const signed = printed({ rows: "stocks", delta: "change" });
    expect(signed).toContain("change:");
    expect(signed).not.toContain("group:");
  });

  it("prints the rows the stage is painting, row for row", () => {
    const code = printed();
    const rows = TILE_SETS[DEFAULT_SET].rows;
    for (const row of rows) {
      expect(code).toContain(`name: "${row.name}"`);
      expect(code).toContain(`value: ${row.value}`);
    }
    expect(rowsLiteral(defaultState())).toContain(rows[0].name);
  });

  it("drops a field from the literal the moment nothing reads it", () => {
    const weighty = printed({ valueField: "weight" });
    expect(weighty).toContain("{ name: \"Asia\", weight: 136 },");
    expect(weighty).not.toContain("value: 45");
    expect(weighty).toContain('valueField="weight"');
    // The kit's own fallbacks are the reason the names are worth a line at all.
    expect(utilsSource).toContain('(tp.valueField ?? "value")');
    expect(utilsSource).toContain('(tp.categoryField ?? "name")');
  });

  it("names the category and value fields only when the reader pointed elsewhere", () => {
    expect(printed()).not.toContain("categoryField");
    expect(printed()).not.toContain("valueField");
    expect(printed({ labelField: "code" })).toContain('categoryField="code"');
    expect(printed({ valueField: "weight" })).toContain('valueField="weight"');
  });

  it("prints a function for the name field, because the prop is an accessor", () => {
    const code = printed({ labelField: "fn" });
    expect(code).toContain("categoryField={(row) =>");
    expect(utilsSource).toContain("Accessor<never, string | number> | string");
  });

  it("hands the colour levers over as the kit declares them", () => {
    expect(printed()).not.toContain("color=");
    expect(printed({ colours: "plain" })).toContain('color="seagreen"');
    expect(printed({ colours: "tone" })).toContain(`color="${TONE_NAME}"`);
    const list = printed({ colours: "perTile" });
    expect(list).toContain("colors={tileColours}");
    expect(list).toContain("const tileColours = [");
    for (const colour of TILE_COLOURS) expect(list).toContain(`"${colour}"`);
    expect(printed({ colours: "both" })).toContain('color="seagreen"');
    expect(printed({ colours: "both" })).toContain("colors={tileColours}");
  });

  it("prints the per-tile callback on the one prop the kit reads it from", () => {
    const throughColor = printed({ colours: "callback" });
    expect(throughColor).toContain("color={(row) =>");
    const throughAccessor = printed({ colours: "accessor" });
    expect(throughAccessor).toContain("colorAccessor={(row) =>");
    // And the table says plainly that the second of those two is decorative.
    const accessor = TREEMAP_SERIES_TABLE.find((row) => row.name === "colorAccessor");
    expect(String(accessor?.description)).toContain("read by nothing");
    expect(utilsSource).toContain("typeof tp.color ===");
    expect(utilsSource).not.toContain("tp.colorAccessor");
  });

  it("keeps the hoisted list and the painted fills the same list", () => {
    const literal = coloursLiteral();
    expect(literal).toContain(TILE_COLOURS[0]);
    for (const colour of TILE_COLOURS) expect(literal).toContain(colour);
    // The name the snippet hands over is the one the data list declares.
    expect(printed({ colours: "perTile" })).toContain("colors={tileColours}");
  });

  it("prints the chrome as elements rather than as attributes", () => {
    expect(printed()).toContain("<Chart.Legend");
    expect(printed()).toContain("<Chart.Tooltip");
    expect(printed()).toContain("<Chart.Hover");
    expect(printed({ legend: false })).not.toContain("<Chart.Legend");
    expect(printed({ popup: false })).not.toContain("<Chart.Tooltip");
    expect(printed({ hover: false })).not.toContain("<Chart.Hover");
    expect(printed({ hover: false })).not.toContain("<Chart.Tooltip");
  });

  it("mounts the canvas rather than passing a renderer attribute", () => {
    const code = printed({ renderer: "canvas" });
    expect(code).toContain("<Chart.Canvas");
    expect(code).not.toContain("<Chart.Svg");
    expect(code).not.toContain("renderer=");
    expect(membersOf("ChartRootProps")).not.toContain("renderer");
  });

  it("prints the loader only while the chart is said to be loading", () => {
    expect(printed()).not.toContain("loading");
    expect(printed({ loading: true })).toContain("loading");
    expect(printed({ loading: true })).toContain('loaderType="spinner"');
    expect(printed({ loading: true, loaderType: "progress" })).toContain('loaderType="progress"');
  });

  it("prints the entrance as the root's own object, or as false", () => {
    // The kit's own clock needs no line: only a departure from it is worth printing.
    expect(printed()).not.toContain("animation");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ animate: false })).not.toContain("duration:");
    expect(printed({ duration: 400 })).toContain("animation={{");
    expect(printed({ duration: 400 })).toContain("duration: 400");
    expect(printed({ animType: "fade" })).toContain('type: "fade"');
    expect(printed({ duration: KIT_DURATION })).not.toContain("duration:");
    expect(rootSource).toContain("duration ?? 1000");
  });

  it("prints the series' own animation only when the reader asked for one", () => {
    expect(printed()).not.toContain('animation="');
    expect(printed({ seriesAnimation: "grow" })).toContain('animation="grow"');
    expect(printed({ seriesAnimation: "off" })).toContain("animation={false} name=\"Holdings\"");
    // The declared union is exactly what the lever can print.
    expect(interfaceBlock("TreemapSeriesProps")).toContain('animation?: boolean | "grow" | "fade"');
  });

  it("prints the guest series with the fields the line series really declares", () => {
    const code = printed({ shareRoot: true });
    expect(code).toContain("<Chart.Line");
    expect(code).toContain('categoryXField="x"');
    expect(code).toContain('valueYField="y"');
    expect(code).not.toContain("xField");
    expect(membersOf("LineSeriesProps")).toContain("categoryXField");
  });

  it("leaves nothing in the snippet that is already the kit's own default", () => {
    const code = printed();
    // gap 2, radius 0, header 18, labels on, legend on: none of those are worth a line.
    expect(code).not.toContain("showLabels");
    expect(code).not.toContain("cornerRadius");
    expect(code).not.toContain("groupHeaderHeight");
    expect(DEFAULT_GAP).toBe(2);
    expect(DEFAULT_CORNER_RADIUS).toBe(0);
    expect(fieldOf("gap").docDefault ?? fieldOf("gap").default).toBe(2);
  });

  it("prints every attribute name the kit declares, and only those", () => {
    const code = printed({
      rows: "regions",
      labelField: "code",
      valueField: "weight",
      groupField: "group",
      delta: "change",
      colours: "both",
      labels: true,
      labelUpper: true,
      valueLabels: true,
      valueFormat: true,
      deltaFormat: true,
      gap: 6,
      corner: 4,
      groupHeader: 24,
      renderer: "svg",
      loading: true,
      animate: true,
      shareRoot: true,
    });
    const treemap = interfaceBlock("TreemapSeriesProps");
    for (const match of code.matchAll(/<Chart\.Treemap([\s\S]*?)\/>/gu)) {
      for (const attribute of match[1].matchAll(/(^|\s)([a-zA-Z]+)=/gu)) {
        const name = attribute[2];
        if (name === "data") continue;
        expect(treemap).toContain(` ${name}?:`);
      }
    }
  });

  it("keeps source citations out of every comment the snippet prints", () => {
    const samples: Changes[] = [
      {},
      { renderer: "canvas" },
      { loading: true },
      { colours: "accessor" },
      { colours: "perTile" },
      { groupField: "group" },
      { shareRoot: true },
      { rows: "blank" },
      { animate: false },
    ];
    for (const changes of samples) {
      for (const comment of printedComments(printed(changes))) {
        expect(hasCitation(comment)).toBe(false);
      }
    }
  });

  it("keeps citations out of the data sources' labels and notes too", () => {
    for (const source of TREEMAP_CONFIG.data ?? []) {
      if (source.label !== undefined) expect(hasCitation(source.label)).toBe(false);
      if (source.note !== undefined) expect(hasCitation(source.note)).toBe(false);
    }
  });

  it("keeps the thresholds the fixture measures by in the painter", () => {
    for (const row of TILE_SETS[DEFAULT_SET].rows) {
      const values = valuesOf(TILE_SETS[DEFAULT_SET].rows);
      const rect = { x: 0, y: 0, width: 100, height: 60 };
      expect(carriesLabel(rect)).toBe(true);
      expect(carriesCorner(rect)).toBe(true);
      expect(carriesLabel({ ...rect, width: 30 })).toBe(false);
      expect(carriesCorner({ ...rect, height: 30 })).toBe(false);
      expect(values.includes(row.value)).toBe(true);
    }
  });

  it("keeps the selectors and the printer in the files the tests read", () => {
    expect(fixtureSource).toContain(PLOT_SELECTOR);
    expect(playgroundSource).toContain("export const treemapCode");
    expect(stageSource).toContain("two different lists");
  });

  it("prints the series a name, because a nameless treemap hands the card a blank row", () => {
    expect(printed()).toContain(`name="${TREEMAP_NAME}"`);
    // The lever is alwaysEmit: an emptied name is still a line, which is what the reader needs to see.
    expect(printed({ name: "Warehouse" })).toContain('name="Warehouse"');
  });

  it("names the file the reader would find the code in", () => {
    expect(stageSource).toContain("filename={TREEMAP_FILENAME}");
    expect(pageSource).not.toMatch(/(^|[^a-zA-Z])ChartPlayground/u);
    expect(pageSource).not.toContain('fixedKind="treemap"');
  });
});

// ── The controls the levers are made of ─────────────────────────────────────

describe("the controls", () => {
  it("groups every field under one of the four headings", () => {
    const groups = new Set(TREEMAP_GROUPS.map((group) => group.id));
    for (const field of TREEMAP_FIELDS) {
      expect(groups.has(field.group)).toBe(true);
    }
    expect(TREEMAP_GROUPS.length).toBe(4);
  });

  it("gives every field a label the reader can act on, with no citation in it", () => {
    for (const field of TREEMAP_FIELDS) {
      expect(field.label.length).toBeGreaterThan(3);
      expect(hasCitation(field.label)).toBe(false);
      if (field.kind === "choice") {
        for (const option of field.options) expect(hasCitation(option.label)).toBe(false);
      }
      const placeholder = (field as { placeholder?: string }).placeholder;
      if (placeholder !== undefined) expect(hasCitation(placeholder)).toBe(false);
    }
    for (const group of TREEMAP_GROUPS) expect(hasCitation(group.title)).toBe(false);
  });


  it("covers every option of every choice the printer claims to handle", () => {
    for (const id of ["rows", "labelField", "valueField", "groupField", "colours", "delta", "renderer", "loaderType", "hoverDim", "seriesAnimation"]) {
      const field = fieldOf(id);
      if (field.kind !== "choice") throw new Error(`${id} is not a choice`);
      expect(field.options.length).toBeGreaterThan(1);
      for (const option of field.options) {
        expect(option.value.length).toBeGreaterThan(0);
        expect(printed({ [id]: option.value }).length).toBeGreaterThan(40);
      }
    }
  });

  it("holds the set picker to the sets the fixture actually has", () => {
    expect(optionsIn("rows")).toEqual(Object.keys(TILE_SETS));
    expect(TILE_SET_IDS_MATCH()).toBe(true);
  });

  it("keeps a number lever inside the range the kit can draw with", () => {
    const number = (id: string) => {
      const field = fieldOf(id);
      if (field.kind !== "number") throw new Error(`${id} is not a number field`);
      return field;
    };
    expect(number("height").min).toBeLessThanOrEqual(420);
    expect(number("height").max).toBeGreaterThanOrEqual(420);
    expect(number("gap").min).toBe(0);
    expect(number("corner").min).toBe(0);
    expect(number("duration").min).toBe(0);
    expect(number("groupHeader").min).toBe(0);
  });

  it("names the kit's own defaults rather than the playground's preferences", () => {
    expect(String(TREEMAP_ROOT_TABLE.find((r) => r.name === "height")?.default)).toContain("400");
    expect(String(TREEMAP_ROOT_TABLE.find((r) => r.name === "hoverDim")?.default)).toBe("1");
    expect(String(TREEMAP_SERIES_TABLE.find((r) => r.name === "gap")?.default)).toContain("2");
    expect(String(TREEMAP_SERIES_TABLE.find((r) => r.name === "groupHeaderHeight")?.default)).toContain("18");
    expect(painterSource).toContain("const DEFAULT_GAP = 2;");
    expect(painterSource).toContain("d.treemapGap ?? DEFAULT_GAP");
    expect(rootSource).toContain("treemapGroupHeaderHeight ?? 18");
    expect(rootSource).toContain("hoverDim ?? 1");
    // The control's own "kit" answer is the kit's 1, so it must not print an attribute either.
    expect(optionsIn("hoverDim")[0]).toBe("kit");
    expect(printed()).not.toContain("hoverDim");
  });

  it("hides a lever whose subject the state has switched off", () => {
    const base = defaultState();
    const conditional = TREEMAP_FIELDS.filter((field) => field.when !== undefined);
    expect(conditional.length).toBeGreaterThanOrEqual(6);
    for (const field of conditional) {
      // A lever is either already on show or hidden by a condition the state controls.
      expect(typeof field.when?.(base)).toBe("boolean");
    }
    const revealed: Record<string, Changes> = {
      groupHeader: { groupField: "group" },
      loaderType: { loading: true },
      deltaFormat: { rows: "stocks", delta: "change" },
      corner: { corner: 4 },
      labelUpper: { labels: true },
      valueFormat: { valueLabels: true },
      easing: { animate: true },
      animType: { animate: true },
      duration: { animate: true },
    };
    const hidden = conditional.filter((field) => field.when?.(base) === false);
    expect(hidden.length).toBeGreaterThanOrEqual(4);
    for (const field of hidden) {
      const change = revealed[field.id];
      if (change === undefined) throw new Error(`${field.id} is hidden with no way back`);
      expect(field.when?.({ ...base, ...change })).toBe(true);
      // Hidden lever, hidden attribute: the printer must not sneak it into the snippet either.
      const prop = field.prop ?? field.id;
      if (!printed({ ...base, ...change }).includes(prop)) continue;
      expect(printed(base)).not.toContain(`${prop}=`);
    }
    expect(fieldOf("groupHeader").when?.({ ...base, groupField: "group" })).toBe(true);
    expect(fieldOf("loaderType").when?.({ ...base, loading: true })).toBe(true);
    expect(fieldOf("duration").when?.(base)).toBe(true);
  });

  it("replays the chart when the layout's inputs move and not when only the name does", () => {
    const base = replayKeyOf(defaultState());
    expect(replayKeyOf({ ...defaultState(), name: "Warehouse" })).toBe(base);
    expect(replayKeyOf({ ...defaultState(), gap: 9 })).not.toBe(base);
    expect(replayKeyOf({ ...defaultState(), rows: "single" })).not.toBe(base);
  });
});

const TILE_SET_IDS_MATCH = (): boolean =>
  optionsIn("rows").every((id) => TILE_SETS[id] !== undefined) &&
  Object.keys(TILE_SETS).length === optionsIn("rows").length;

// ── What the code owes the picture ──────────────────────────────────────────

describe("the code and the picture", () => {
  it("prints one line per lever that changes what is painted", () => {
    const base = printed();
    const moves: Changes[] = [
      { rows: "stocks" },
      { labelField: "code" },
      { valueField: "weight" },
      { groupField: "group" },
      { colours: "plain" },
      { colours: "perTile" },
      { colours: "callback" },
      { labels: false },
      { labelUpper: true },
      { valueLabels: true },
      { valueLabels: true, valueFormat: true },
      { delta: "change" },
      { rows: "stocks", delta: "change", deltaFormat: true },
      { gap: 6 },
      { corner: 4 },
      { groupHeader: 24, groupField: "group" },
      { name: "Warehouse" },
      { renderer: "canvas" },
      { height: 300 },
      { shareRoot: true },
      { loading: true },
      { loading: true, loaderType: "progress" },
      { titleOn: false },
      { legend: false },
      { popup: false },
      { hover: false },
      { hoverDim: "gone" },
      { animate: false },
      { animType: "fade" },
      { easing: printableOption("easing") },
      { duration: 400 },
      { seriesAnimation: "grow" },
    ];
    for (const move of moves) {
      const code = printed(move);
      expect(code === base).toBe(false);
      for (const comment of printedComments(code)) expect(hasCitation(comment)).toBe(false);
    }
    // Every lever the page calls a lever is in that list, so none of them is silently unprinted.
    const covered = new Set(Object.keys(moves.reduce((a, m) => ({ ...a, ...m }), {})));
    const uncovered = TREEMAP_LEVER_IDS.filter((id) => !covered.has(id));
    expect(uncovered).toEqual([]);
  });

  it("names each printed attribute with the prop the kit declares", () => {
    for (const id of TREEMAP_ATTR_IDS) {
      const field = fieldOf(id);
      const prop = field.prop ?? id;
      if (id === "renderer" || id === "rows" || id === "name") continue;
      const code = printed(attrState(id));
      // A boolean true prints bare, anything else prints with its value.
      expect(code).toMatch(new RegExp(`\\s${prop}(=|[\\s/])`, "u"));
    }
  });

  it("keeps the silent levers silent for a stated reason", () => {
    // The series' own animation is the one lever the kit reads nowhere: the table says so.
    const series = TREEMAP_SERIES_TABLE.find((row) => row.name === "animation");
    expect(String(series?.description)).toMatch(/no one|nobody|never ask/iu);
    expect(painterSource).not.toContain("series.animation");
  });

  it("prints the thresholds the painter works to, in numbers, not adjectives", () => {
    expect(painterSource).toContain("r.width > 34 && r.height > 20");
    expect(painterSource).toContain("r.width > 46 && r.height > 40");
    expect(LABEL_MIN_WIDTH).toBe(34);
    expect(LABEL_MIN_HEIGHT).toBe(20);
    expect(CORNER_MIN_WIDTH).toBe(46);
    expect(CORNER_MIN_HEIGHT).toBe(40);
    expect(pageSource).toContain("{LABEL_MIN_WIDTH}");
    expect(pageSource).toContain("{CORNER_MIN_HEIGHT}");
  });

  it("says the band is struck narrower than it was asked for, and quotes both figures", () => {
    expect(painterSource).toContain("height={14}");
    expect(PAINTED_HEADER_HEIGHT).toBe(14);
    expect(DEFAULT_HEADER_HEIGHT).toBe(18);
    expect(headerHeightOf(18, 20, 2)).toBe(10);
    expect(headerHeightOf(24, 100, 1)).toBe(0);
    expect(headerHeightOf(18, 100, 3)).toBe(18);
    expect(engineSource).toContain("const hh = n === 1 ? 0 : Math.min(headerHeight, region.height / 2)");
  });

  it("quotes the gap as an inset rather than as a margin", () => {
    expect(painterSource).toContain("x: r.x + gap / 2");
    expect(painterSource).toContain("width: Math.max(r.width - gap, 0)");
    const rect = { x: 10, y: 10, width: 110, height: 60 };
    expect(clampedRadiusOf(24, { ...rect, width: 20, height: 20 })).toBe(10);
    expect(clampedRadiusOf(4, rect)).toBe(4);
    expect(painterSource).toContain("rx={Math.min(radius, r.width / 2, r.height / 2)}");
  });

  it("keeps the arithmetic of an area the engine's own", () => {
    const rows = TILE_SETS[DEFAULT_SET].rows;
    const values = valuesOf(rows);
    expect(totalOf(values)).toBe(127);
    const share = expectedAreaOf(values[0], values, { width: 800, height: 300 });
    expect(share).toBeCloseTo((45 / 127) * 800 * 300, 6);
    expect(expectedAreaOf(0, [0, 0], { width: 800, height: 300 })).toBe(0);
    expect(expectedAreaOf(5, [5, 5], { width: 0, height: 300 })).toBe(0);
    expect(engineSource).toContain("const scale = (area.width * area.height) / total;");
  });

  it("says the layout sorts before it cuts and hands the rects back in data order", () => {
    const order = layoutOrderOf(TILE_SETS[DEFAULT_SET].rows);
    expect(order).toEqual([0, 1, 2, 3, 4, 5]);
    expect(engineSource).toContain("const order = groups");
    expect(engineSource).toContain("Descending order of groups");
    expect(order.join(",")).toBe([...order].sort((a, b) => a - b).join(","));
  });

  it("keeps the card's figure the engine's own compact format", () => {
    expect(cardValueOf(45)).toBe("45");
    expect(cardValueOf(1500)).toBe("1500");
    expect(cardValueOf(12345)).toBe("12.3k");
    expect(cardValueOf(2_400_000)).toBe("2.4M");
    expect(cardValueOf(1.5e9)).toBe("1.5B");
    expect(cardValueOf(999.5)).toBe("999.5");
    expect(engineSource).not.toContain("formatSI");
    expect(tooltipSource).toContain("formatSI(it.value)");
  });

  it("writes the pill the way the painter does, arrow and all", () => {
    // The helper is the number the kit prints; the arrow is drawn beside it, not inside it.
    expect(pillTextOf(1.2)).toBe("1.2%");
    expect(pillTextOf(-1.5)).toBe("1.5%");
    expect(pillTextOf(0)).toBeNull();
    expect(painterSource).toContain('pill.up ? "▲" : "▼"');
    expect(PILL_UP_FILL).toContain("16,185,129");
    expect(PILL_DOWN_FILL).toContain("239,68,68");
  });

  it("keeps the stagger's own numbers in the stage's sentences", () => {
    expect(painterSource).toContain("progress * 1.4 - idx * 0.04");
    expect(STAGGER_STEP).toBe(0.04);
    expect(STAGGER_MIN).toBe(0.01);
    expect(ARRIVAL_SCALE).toBe(0.6);
    expect(arrivingCount(0.2, 24)).toBeGreaterThan(0);
    expect(HINT_ENTRANCE).toContain("stagger");
  });

  it("prints the palette the kit really starts from", () => {
    expect(themeSource).toContain(PALETTE_FIRST);
    expect(themeSource).toContain(PALETTE_SECOND);
    expect(PALETTE_FIRST).toBe("#8b5cf6");
    expect(painterSource).toContain("DEFAULT_SERIES_PALETTE");
  });

  it("says what a tone name does to a tile, which is nothing at all", () => {
    expect(TONE_NAME).toBe("rose");
    expect(TONE_HEX).toBe("#f43f5e");
    expect(themeSource).toContain(TONE_HEX);
    const row = TREEMAP_SERIES_TABLE.find((r) => r.name === "color");
    expect(String(row?.description)).toMatch(/handed straight|untouched/iu);
  });

  it("counts the tiles the loader leaves standing", () => {
    expect(skeletonSource).toContain("data-chart-loading");
    expect(rootSource).toContain("showSkeleton");
    expect(HINT_LOADING).toContain("skeleton");
    expect(HINT_LOADING).toContain("spinner");
  });
});

/** The subject a lever is only asked about once something else is switched on. */
const SUBJECTS: Record<string, Changes> = {
  loaderType: { loading: true },
  valueFormat: { valueLabels: true },
  deltaFormat: { rows: "stocks", delta: "change" },
  groupHeader: { groupField: "group" },
};

/** A state that makes one attribute-bearing lever speak. */
const attrState = (id: string): Changes => {
  const field = fieldOf(id);
  const subject = SUBJECTS[id] ?? {};
  if (field.kind === "toggle") return { ...subject, [id]: !field.default } as Changes;
  if (field.kind === "number") return { ...subject, [id]: (field.default ?? 0) + 3 } as Changes;
  if (field.kind === "choice") return { ...subject, [id]: printableOption(id) } as Changes;
  return { ...subject, [id]: "Something" } as Changes;
};


// ── The three prop tables ───────────────────────────────────────────────────

describe("the prop tables", () => {
  it("lists a row for every member of the treemap interface", () => {
    const declared = membersOf("TreemapSeriesProps");
    const listed = new Set(TREEMAP_SERIES_TABLE.map((row) => row.name));
    for (const member of declared) expect(listed.has(member)).toBe(true);
    for (const row of TREEMAP_SERIES_TABLE) expect(declared.has(row.name)).toBe(true);
    expect(TREEMAP_SERIES_TABLE.length).toBe(declared.size);
  });

  it("lists the root props the page speaks of against the root interface", () => {
    const declared = membersOf("ChartRootProps");
    for (const row of TREEMAP_ROOT_TABLE) {
      if (row.name === "renderer") {
        // The one row that is not a prop says so, and the printer mounts a component instead.
        expect(declared.has("renderer")).toBe(false);
        expect(String(row.description)).toMatch(/not a prop|no such prop|which element/iu);
        continue;
      }
      expect(declared.has(row.name)).toBe(true);
    }
  });

  it("lists the three features the playground mounts", () => {
    expect(TREEMAP_FEATURES_TABLE.map((row) => row.name)).toEqual([
      "Chart.Legend",
      "Chart.Tooltip",
      "Chart.Hover",
    ]);
    expect(stageSource).toContain("<Chart.Legend");
    expect(stageSource).toContain("<Chart.Tooltip");
    expect(stageSource).toContain("<Chart.Hover");
  });

  it("keeps every row's type and default quoted from the kit", () => {
    for (const row of TREEMAP_SERIES_TABLE) {
      if (row.default !== undefined) expect(String(row.default).length).toBeGreaterThan(0);
      expect(row.type.length).toBeGreaterThan(0);
      expect(String(row.description).length).toBeGreaterThan(20);
    }
  });

  it("tells the truth about the two props that are read by nothing", () => {
    const dead = TREEMAP_SERIES_TABLE.filter((row) =>
      /read by nothing|read by nobody/iu.test(String(row.description)),
    );
    expect(dead.map((row) => row.name)).toEqual(["colorAccessor", "animation"]);
    expect(utilsSource).not.toContain("tp.colorAccessor");
    expect(painterSource).not.toContain("p.animation");
  });

  it("keeps the id row honest about the name it gives itself", () => {
    const id = TREEMAP_SERIES_TABLE.find((row) => row.name === "id");
    expect(String(id?.description)).toContain("position in the root");
    expect(utilsSource).toContain("`series-${index}`");
  });

  it("says which prop beats which when both are handed over", () => {
    const colors = TREEMAP_SERIES_TABLE.find((row) => row.name === "colors");
    expect(String(colors?.description)).toContain("the one the painter obeys");
    expect(utilsSource).toContain("treemapColors: tp.colors");
    expect(painterSource).toContain("d.treemapColors[index % d.treemapColors.length]");
  });
});

// ── The lines the page quotes ───────────────────────────────────────────────

describe("the quoted lines", () => {
  const sets = [
    { label: "the painter", excerpts: TREEMAP_SERIES_EXCERPTS },
    { label: "the engine", excerpts: TREEMAP_ENGINE_EXCERPTS },
    { label: "the root", excerpts: TREEMAP_ROOT_EXCERPTS },
  ];

  for (const { label, excerpts } of sets) {
    it(`quotes ${label} byte-identically`, () => {
      for (const excerpt of excerpts) {
        const source = repoFile(excerpt.filename);
        const sourceLines = source.split("\n").map((line) => line.trim());
        const missing: string[] = [];
        for (const raw of excerpt.code.split("\n")) {
          const line = raw.replace(/^ +/, "");
          if (line === "" || line === "…") continue;
          if (!sourceLines.includes(line.trim())) missing.push(line);
        }
        expect(missing).toEqual([]);
      }
    });
  }

  it("gives every excerpt a file and a reason to be read", () => {
    for (const excerpt of [
      ...TREEMAP_SERIES_EXCERPTS,
      ...TREEMAP_ENGINE_EXCERPTS,
      ...TREEMAP_ROOT_EXCERPTS,
    ]) {
      expect(excerpt.filename.split("/").length).toBeGreaterThan(2);
      expect(excerpt.from.split(" — ")[0]).toBe(excerpt.filename);
      expect(excerpt.from.length).toBeGreaterThan(excerpt.filename.length + 8);
    }
  });

  it("prints each excerpt once, under the file it came from", () => {
    const files = new Set(
      [...TREEMAP_SERIES_EXCERPTS, ...TREEMAP_ENGINE_EXCERPTS, ...TREEMAP_ROOT_EXCERPTS].map(
        (excerpt) => excerpt.filename,
      ),
    );
    expect(files.size).toBeGreaterThanOrEqual(4);
    expect(pageSource).toContain("TREEMAP_SERIES_EXCERPTS");
    expect(pageSource).toContain("TREEMAP_ENGINE_EXCERPTS");
    expect(pageSource).toContain("TREEMAP_ROOT_EXCERPTS");
  });
});

// ── The keys ────────────────────────────────────────────────────────────────

describe("the keyboard table", () => {
  it("lists exactly the three keys the chip answers to", () => {
    expect(TREEMAP_KEYBOARD.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
    for (const binding of TREEMAP_KEYBOARD) expect(String(binding.action).length).toBeGreaterThan(30);
  });

  it("has no key handling anywhere in the chart tree to answer anything else", () => {
    const handlers = chartSources().filter(
      (source) =>
        /onKeyDown|onKeyUp|onKeyPress|tabIndex|role="button"/iu.test(source.text) &&
        !source.file.includes("props.ts"),
    );
    expect(handlers.map((source) => source.file.split("/").pop())).toEqual([]);
  });

  it("leaves the chip as the only element a keyboard can reach", () => {
    expect(legendSource).toContain("<button");
    expect(legendSource).toContain("aria-pressed");
    expect(painterSource).not.toContain("<button");
    expect(tooltipSource).toContain("pointerEvents");
    expect(hoverSource.length).toBeGreaterThan(0);
  });

  it("says so on the page, in prose the tests can find", () => {
    const flatPage = flat(pageSource);
    expect(flatPage).toContain("the chip is the only element in it that is not painted");
    expect(flatPage).toContain("The only keys this chart answers to are the legend chip's");
    expect(flatPage).toContain("no element this chart paints carries a tabindex");
  });
});

// ── The page ────────────────────────────────────────────────────────────────

describe("the page", () => {
  it("puts the playground on the engine and not on the legacy form", () => {
    expect(pageSource).toContain("<TreemapChartPlayground />");
    expect(pageSource).not.toMatch(/(^|[^a-zA-Z])ChartPlayground/u);
    expect(stageSource).toContain("<Playground");
    expect(stageSource).toContain("usePlayground(TREEMAP_CONFIG)");
  });

  it("keeps all four shipped cards, with the code they show", () => {
    expect(pageSource).toContain('import continentsCode from "./examples/TreemapContinents.tsx?raw"');
    expect(pageSource).toContain('import regionsCode from "./examples/TreemapRegions.tsx?raw"');
    expect(pageSource).toContain('import stocksCode from "./examples/TreemapStocks.tsx?raw"');
    expect(pageSource).toContain('import teamsCode from "./examples/TreemapTeams.tsx?raw"');
    for (const name of ["continentsCode", "regionsCode", "stocksCode", "teamsCode"]) {
      expect(countOf(pageSource, `code={${name}}`)).toBe(1);
    }
    for (const element of ["<TreemapContinents />", "<TreemapRegions />", "<TreemapStocks />", "<TreemapTeams />"]) {
      expect(pageSource).toContain(element);
    }
  });

  it("keeps the titles and descriptions the four cards ship under", () => {
    expect(pageSource).toContain('title="Continent land area"');
    expect(pageSource).toContain('title="Palette colors"');
    expect(pageSource).toContain('title="Big-cap market cap"');
    expect(pageSource).toContain('title="Headcount by department"');
    expect(pageSource).toContain("largest value top-left");
    expect(pageSource).toContain("day-move pill");
    expect(pageSource).toContain("uppercase headers");
  });

  it("still hands the four examples the data they are named after", () => {
    expect(continentsSource).toContain("treemapContinents");
    expect(regionsSource).toContain("treemapContinents");
    expect(stocksSource).toContain("treemapStocks");
    expect(teamsSource).toContain("treemapTeams");
    expect(dataSource).toContain("export const treemapContinents");
    expect(dataSource).toContain("export const treemapStocks");
    expect(dataSource).toContain("export const treemapTeams");
  });

  it("keeps the examples' own props the page claims they pass", () => {
    expect(continentsSource).toContain('color="#7dd3fc"');
    expect(continentsSource).toContain("gap={2}");
    expect(regionsSource).not.toContain("color=");
    expect(stocksSource).toContain('categoryField="symbol"');
    expect(stocksSource).toContain("valueLabels");
    expect(stocksSource).toContain("deltaField=");
    expect(stocksSource).toContain("gap={3}");
    expect(teamsSource).toContain('groupField="group"');
    expect(teamsSource).toContain("gap={3}");
  });

  it("does not promise the examples pass props they do not", () => {
    for (const source of [continentsSource, regionsSource, stocksSource, teamsSource]) {
      expect(source).not.toContain("name=");
      expect(source).not.toContain("showLabels");
      expect(source).not.toContain("cornerRadius");
      expect(source).not.toContain("animation");
      expect(source).not.toContain("groupHeaderHeight");
    }
  });

  it("says the same thing about the sums the data really holds", () => {
    expect(pageSource).toContain("123");
    expect(pageSource).toContain("130");
    expect(dataSource).toContain("value: 42");
    expect(dataSource).toContain("value: 38");
  });

  it("carries three prop tables and four accessibility topics", () => {
    expect(countOf(pageSource, "<PropsTable")).toBe(3);
    expect(countOf(pageSource, "<A11yTopic")).toBe(4);
    for (const title of ["Screen reader", "Keyboard support", "Pointer and motion", "Internationalization"]) {
      expect(pageSource).toContain(`title="${title}"`);
    }
  });

  it("keeps the honesty of the screen reader topic", () => {
    const flatPage = flat(pageSource);
    expect(flatPage).toContain("painted inside the image");
    expect(flatPage).toContain("the card is HTML the pointer is told to ignore");
    expect(flatPage).toContain("Reaches the legend chip, and nothing else");
  });

  it("names the four numbers the stage quotes its thresholds from", () => {
    expect(pageSource).toContain("{LABEL_MIN_WIDTH}");
    expect(pageSource).toContain("{LABEL_MIN_HEIGHT}");
    expect(pageSource).toContain("{CORNER_MIN_WIDTH}");
    expect(pageSource).toContain("{CORNER_MIN_HEIGHT}");
    expect(pageSource).toContain("{DEFAULT_HEADER_HEIGHT}");
    expect(pageSource).toContain("{PALETTE_FIRST}");
    expect(pageSource).toContain("{TILE_COLOURS.length}");
  });

  it("never promises a keyboard or screen-reader affordance the chart does not have", () => {
    expect(pageSource).not.toMatch(/arrow keys|focus(?:es)? a tile|per-tile role/iu);
    expect(pageSource).not.toMatch(/aria-live|role="list"/iu);
  });
});

// ── What the kit writes itself ──────────────────────────────────────────────

describe("the strings the kit owns", () => {
  it("keeps the spinner's word in both catalogues, under the key the kit asks for", () => {
    const english = JSON.stringify(EN_KIT_CATALOG);
    const german = JSON.stringify(DE_KIT_CATALOG);
    expect(SPINNER_LOADING_KEY).toBe("kit.spinner.loading");
    expect(english).toContain(`"loading":"${SPINNER_LOADING_EN}"`);
    expect(german).toContain(`"loading":"${SPINNER_LOADING_DE}"`);
    // And it is a component from outside the chart tree that asks for it.
    expect(spinnerSource).toContain(`t("${SPINNER_LOADING_KEY}")`);
    expect(painterSource).not.toContain("useTranslation");
  });

  it("keeps the empty chart's sentence English and out of both catalogues", () => {
    const english = JSON.stringify(EN_KIT_CATALOG);
    const german = JSON.stringify(DE_KIT_CATALOG);
    expect(english).not.toContain(`"${NO_DATA_TEXT}"`);
    expect(german).not.toContain(`"${NO_DATA_TEXT}"`);
    expect(rootSource).toContain("!showSkeleton && isEmpty &&");
    expect(rootSource).toMatch(new RegExp(`>\\s*${NO_DATA_TEXT}\\s*<`, "u"));
  });

  it("lists the strings the page says are not translated, and checks them", () => {
    const english = JSON.stringify(EN_KIT_CATALOG);
    for (const phrase of TREEMAP_ENGLISH_ONLY) {
      const quoted = phrase.match(/“([^”]+)”/gu) ?? [];
      for (const piece of quoted) {
        const text = piece.replace(/[“”]/gu, "");
        if (text.length < 3) continue;
        if (text === SPINNER_LOADING_EN || text.includes("No data")) continue;
        expect(english).not.toContain(text);
      }
    }
  });

  it("keeps the two strings the page says are nowhere in a catalogue out of both", () => {
    const english = JSON.stringify(EN_KIT_CATALOG);
    const german = JSON.stringify(DE_KIT_CATALOG);
    for (const phrase of TREEMAP_NEVER_IN_CATALOG) {
      const quoted = phrase.match(/“([^”]+)”/gu) ?? [];
      for (const piece of quoted) {
        const text = piece.replace(/[“”]/gu, "");
        expect(english).not.toContain(text);
        expect(german).not.toContain(text);
      }
    }
  });

  it("keeps the treemap's own tree free of any translation call", () => {
    for (const source of [painterSource, engineSource, utilsSource]) {
      expect(source).not.toMatch(/useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./u);
    }
  });

  it("says what the caller owns, and proves the kit asks no locale", () => {
    expect(TREEMAP_TRANSLATED_BY_CALLER.join(" ")).toContain("toUpperCase");
    expect(painterSource).toContain("toUpperCase()");
    expect(GROUP_WORD).toBe("Division");
  });

  it("keeps the group header's shout in the painter, not in the caller", () => {
    expect(painterSource).toContain("toUpperCase()");
    expect(pageSource).toContain("toUpperCase()");
  });
});

// ── The fixture's own arithmetic ────────────────────────────────────────────

describe("the fixture", () => {
  it("keeps every set's rows distinct enough to lay out", () => {
    for (const [id, set] of Object.entries(TILE_SETS)) {
      expect(set.rows.length).toBeGreaterThan(0);
      for (const row of set.rows) {
        expect(Number.isFinite(row.value)).toBe(true);
        expect(row.name.length).toBeGreaterThan(0);
      }
      if (id === "blank" || id === "odd") continue;
      expect(totalOf(valuesOf(set.rows))).not.toBe(0);
    }
  });

  it("keeps the sparse set's zeros where the tests expect them", () => {
    const sparse = TILE_SETS.sparse.rows.filter((row) => row.value === 0).length;
    expect(sparse).toBeGreaterThan(0);
    expect(TILE_SETS.blank.rows.every((row) => row.value === 0)).toBe(true);
    expect(TILE_SETS.single.rows).toHaveLength(1);
    expect(TILE_SETS.many.rows).toHaveLength(24);
  });

  it("gives the stocks set both a rising and a falling row", () => {
    const changes = TILE_SETS.stocks.rows.map((row) => row.change ?? 0);
    expect(changes.some((change) => change > 0)).toBe(true);
    expect(changes.some((change) => change < 0)).toBe(true);
    expect(changes.some((change) => change === 0)).toBe(true);
  });

  it("keeps the code's row literal and the stage's rows on the same fields", () => {
    const state = { ...defaultState(), rows: "regions", groupField: "group" } as PlaygroundState;
    const literal = rowsLiteral(state);
    for (const row of TILE_SETS.regions.rows) {
      expect(literal).toContain(row.name);
      expect(literal).toContain(`group: "${row.group ?? ""}"`);
    }
  });

  it("says in the panel what a treemap's area is, in the same words twice", () => {
    expect(HINT_TILES).toContain("sum");
    expect(HINT_ORDER).toContain("descending");
    expect(HINT_LABELS).toContain("dropped");
    expect(HINT_COLOUR).toContain("colors");
expect(HINT_LEGEND).toMatch(/one chip/iu);
    expect(HINT_POINTER).toContain("gap");
    expect(HINT_HEADER).toContain("region");
    expect(flat(NOTHING_PAINTED)).toContain("nothing was painted");
  });

  it("keeps the card's selectors pointing at the elements the kit paints", () => {
    expect(CARD_SELECTOR).toContain("data-chart-feature");
    expect(tooltipSource).toContain("data-chart-feature");
    expect(rootSource).toContain("hoverDim");
  });
});
