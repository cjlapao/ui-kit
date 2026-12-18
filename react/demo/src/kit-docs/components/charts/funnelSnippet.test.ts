/**
 * The Funnel page's snippet tests. These read the kit's own source from disk and the playground's
 * printer, and hold the page to both: every attribute the Code view prints is one the kit declares
 * and does not already apply by default; the per-stage colours print as an array expression and the
 * entrance as an object; every row of the four prop tables is a member of the interface it claims,
 * with the default the kit really applies — including the two places where `props.ts` documents a
 * default the code does not honour; every quoted line is byte-identical to the file it says it came
 * from; the three rows of the keyboard table are the only three the chart can answer, because the
 * chart tree has no key handling at all; and the strings the kit writes itself are English with no
 * dictionary behind them, the loading word excepted, which belongs to a component three levels up.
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
  FUNNEL_CONFIG,
  FUNNEL_FIELDS,
  FUNNEL_FIELD_IDS,
  FUNNEL_FILENAME,
  FUNNEL_GROUPS,
  FUNNEL_LEVER_IDS,
  animateOf,
  animationOf,
  animTypeOf,
  baseColourOf,
  callerFigureOf,
  cardFormatOnOf,
  cardOnOf,
  colourOf,
  colourSetIdOf,
  coloursOf,
  durationOf,
  easingOf,
  figureFormatIdOf,
  floorOf,
  funnelCode,
  heightOf,
  hoverDimOf,
  hoverOnOf,
  legendOnOf,
  loaderTypeOf,
  loadingOf,
  nameOf,
  replayKeyOf,
  rendererOf,
  rowsIdOf,
  rowsOf,
  rowsLiteral,
  scaleOf,
  secondFunnelOf,
  titleOnOf,
  withBarOf,
} from "./funnelPlayground";
import {
  CALLER_COLOUR,
  CHART_SUBTITLE,
  CHART_TITLE,
  DARK_TARGET,
  EMPTY_TEXT,
  FUNNEL_ENGLISH_ONLY,
  FUNNEL_ENGINE_EXCERPTS,
  FUNNEL_FEATURES_TABLE,
  FUNNEL_NEVER_IN_CATALOG,
  FUNNEL_ROOT_EXCERPTS,
  FUNNEL_ROOT_TABLE,
  FUNNEL_SERIES_EXCERPTS,
  FUNNEL_SERIES_TABLE,
  FUNNEL_TRANSLATED_BY_CALLER,
  HIT_GREY,
  PALE_COLOUR,
  PALETTE_FIRST,
  ROW_SET_IDS,
  ROW_SET_LABELS,
  ROW_SETS,
  MAX_STAGES,
  MIN_WIDTH_RATIO,
  TAPER,
  LAST_TAPER,
  GAP_SHARE,
  ARROW_SHARE,
  COLUMN_WITH_LABELS,
  COLUMN_WITHOUT_LABELS,
  RISE,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  STAGE_ARIA_LABEL,
  darkenOf,
  conversionTextsOf,
  endToEndOf,
  kitSiOf,
  mixHex,
  ratioOf,
  stageColoursOf,
  stageShapesOf,
  visibleRowsOf,
  widestShareOf,
} from "./funnelFixture";
import {
  HINT_ARROW_TALLER,
  HINT_CARD,
  HINT_CARD_DOT,
  HINT_CARD_NAMED,
  HINT_CARD_NO_HOVER,
  HINT_CARD_SECOND,
  HINT_CARD_SILENT,
  HINT_CANVAS,
  HINT_DIM,
  HINT_DROPPED,
  HINT_EMPTY,
  HINT_ENTRANCE,
  HINT_ENTRANCE_OFF,
  HINT_FLOOR,
  HINT_GAP,
  HINT_HIDDEN,
  HINT_LABELS_WIDER,
  HINT_LEAD,
  HINT_LEGEND,
  HINT_LINEAR,
  HINT_LOADING,
  HINT_LOG,
  HINT_NO_FLOOR,
  HINT_TAPER,
  HINT_WHITE_FIGURES,
  HINT_ZERO_NOT_EMPTY,
} from "./funnelFixture";

// ── Reading the kit ──────────────────────────────────────────────────────────

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const CHART_DIR = "../../../../../../react/src/components/chart";
const chartFile = (name: string): string => read(`${CHART_DIR}/${name}`);

/**
 * `new URL("../../…", import.meta.url)` written inline is rewritten by Vite in a test, so the
 * directory is asked for through a function whose argument the bundler cannot fold into a literal.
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

const engineSource = chartFile("engine/series/funnel.ts");
const seriesSource = chartFile("react/series/FunnelSeries.tsx");
const propsSource = chartFile("react/props.ts");
const utilsSource = chartFile("react/series-utils.ts");
const chartRootSource = chartFile("react/ChartRoot.tsx");
const legendSource = chartFile("react/features/Legend.tsx");
const tooltipSource = chartFile("react/features/Tooltip.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const scalesSource = chartFile("engine/scales.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./FunnelChartPage.tsx");
const stageSource = read("./FunnelChartPlayground.tsx");
const fixtureSource = read("./funnelFixture.ts");
const playgroundSource = read("./funnelPlayground.ts");
const dataSource = read("./data.ts");
const multiSource = read("./examples/FunnelMulti.tsx");
const basicSource = read("./examples/FunnelBasic.tsx");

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

const countOf = (haystack: string, needle: string): number =>
  haystack.split(needle).length - 1;

const flat = (source: string): string => source.replace(/\s+/g, " ");

// ── Printing ─────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of FUNNEL_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return funnelCode({
    state,
    data: {},
    h: createEmitter(FUNNEL_CONFIG, state),
  });
};

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

const choiceField = (id: string) => {
  const found = FUNNEL_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

const numberField = (id: string) => {
  const found = FUNNEL_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "number") throw new Error(`no number field "${id}"`);
  return found;
};

const toggleField = (id: string) => {
  const found = FUNNEL_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "toggle") throw new Error(`no toggle field "${id}"`);
  return found;
};

/** The stage's own seed sentences, which are the only ones it shows before measuring. */
const stageSeeds = (): string[] => {
  const found: string[] = [];
  const pattern = /REPORT_ATTR\]: "true" \}\} ref={\w+}>\s*\n?\s*([^<{]+?)\s*\n/g;
  for (const match of stageSource.matchAll(pattern)) found.push(match[1].trim());
  return found;
};

const allHints = (): string[] => [
  HINT_LEAD,
  HINT_LOG,
  HINT_LINEAR,
  HINT_FLOOR("3 of the 6 stages"),
  HINT_NO_FLOOR,
  HINT_TAPER,
  HINT_GAP("5"),
  HINT_ARROW_TALLER,
  HINT_LABELS_WIDER,
  HINT_WHITE_FIGURES,
  HINT_DROPPED("2"),
  HINT_EMPTY,
  HINT_ZERO_NOT_EMPTY,
  HINT_CARD,
  HINT_CARD_NAMED,
  HINT_CARD_DOT,
  HINT_CARD_SILENT,
  HINT_CARD_SECOND,
  HINT_CARD_NO_HOVER,
  HINT_LEGEND,
  HINT_HIDDEN,
  HINT_LOADING,
  HINT_ENTRANCE,
  HINT_ENTRANCE_OFF,
  HINT_CANVAS,
  HINT_DIM,
];

// ── The shape of the snippet ─────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
    expect(countOf(code, 'from "@cjlapao/ui-kit"')).toBe(1);
  });

  it("names the file the Code view shows after the example it stands for", () => {
    expect(FUNNEL_FILENAME).toBe("FunnelChart.tsx");
    expect(stageSource).toContain(`filename={FUNNEL_FILENAME}`);
    expect(stageSource).toContain("code={funnelCode}");
  });

  it("hoists the rows as one array and hands the series the array, not literals", () => {
    const code = printed();
    expect(code).toContain("const stages = [");
    expect(code).toContain("data={stages}");
    expect(code).not.toContain("data={[");
    expect(countOf(code, "const stages")).toBe(1);
    for (const entry of ROW_SETS.marketing) {
      expect(code).toContain(`{ name: "${entry.name}", value: ${entry.value} },`);
    }
  });

  it("prints the rows as they were handed, zeros and all", () => {
    const code = printed({ rows: "dropped" });
    const rows = ROW_SETS.dropped;
    for (const entry of rows) {
      expect(code).toContain(`{ name: "${entry.name}", value: ${entry.value} },`);
    }
    expect(visibleRowsOf(rows).length).toBe(rows.length - 2);
  });

  it("prints all seven rows even though the kit will only ever look at six", () => {
    const code = printed({ rows: "seven" });
    expect(countOf(code, "{ name:")).toBe(ROW_SETS.seven.length);
    expect(visibleRowsOf(ROW_SETS.seven).length).toBe(6);
  });

  it("prints an empty set as an empty array rather than as nothing", () => {
    expect(rowsLiteral([])).toBe("[]");
    expect(printed({ rows: "empty" })).toContain("const stages = [];");
  });

  it("keeps the scale the kit already assumes out of the code, and prints the other", () => {
    expect(printed()).not.toContain("scale=");
    expect(printed({ scale: "linear" })).toContain('scale="linear"');
  });

  it("keeps the floor the kit sets out of the code and prints the others unquoted", () => {
    expect(printed()).not.toContain("minWidthRatio=");
    expect(printed({ floor: "1" })).toContain("minWidthRatio={1}");
    expect(printed({ floor: "0" })).toContain("minWidthRatio={0}");
    expect(printed({ floor: "0.45" })).toContain("minWidthRatio={0.45}");
    expect(printed({ floor: "0.45" })).not.toContain('minWidthRatio="0.45"');
  });

  it("prints a colour only when the caller named one", () => {
    expect(printed()).not.toContain("color=");
    expect(printed({ colour: "pale" })).toContain(`color="${PALE_COLOUR}"`);
    expect(printed({ colour: "caller" })).toContain(`color="${CALLER_COLOUR}"`);
  });

  it("prints a colour the kit will not understand, because the caller was allowed to", () => {
    const code = printed({ colour: "unknown" });
    expect(code).toContain('color="not-a-colour-at-all"');
    expect(playgroundSource).toContain("UNNAMED_COLOUR");
    expect(seriesSource).toContain("d.funnelColor ??");
    expect(seriesSource).toContain(
      "DEFAULT_SERIES_PALETTE[d.paletteIndex % DEFAULT_SERIES_PALETTE.length];",
    );
    expect(chartRootSource).toContain(
      "DEFAULT_SERIES_PALETTE[me.paletteIndex % DEFAULT_SERIES_PALETTE.length];",
    );
  });

  it("prints the per-stage colours as an expression and not as a quoted list", () => {
    const code = printed({ colourSet: "six" });
    expect(code).toContain("colors={[");
    for (const colour of coloursOf({ ...defaultState(), colourSet: "six" }) ?? []) {
      if (colour === undefined) throw new Error("no colours");
      expect(code).toContain(`"${colour}"`);
    }
    expect(printed()).not.toContain("colors=");
    expect(countOf(printed({ colourSet: "two" }), '"#')).toBe(2);
  });

  it("keeps the series name in the code even when it is the one the stage ships with", () => {
    expect(printed()).toContain('name="Sign-up pipeline"');
    expect(printed({ name: "" })).toContain('name=""');
  });

  it("prints the caller's formatter as a hoisted function when it is asked for", () => {
    const code = printed({ figureFormat: "caller" });
    expect(code).toContain("valueFormat={compact}");
    expect(code).toContain("const compact = (v: number) =>");
    expect(code).toContain("${(v / 1e3).toFixed(1)}K");
    expect(printed()).not.toContain("valueFormat=");
    expect(printed()).not.toContain("const compact");
  });

  it("prints the four switches only once they have been switched off", () => {
    for (const id of ["showLabels", "showValues", "showConversion", "arrow"] as const) {
      expect(printed()).not.toContain(`${id}=`);
      expect(printed({ [id]: false })).toContain(`${id}={false}`);
    }
  });

  it("prints the entrance only once it has been moved or switched off", () => {
    expect(printed()).not.toContain("animation=");
    expect(printed({ animType: "sweep" })).toContain('animation={{ type: "sweep" }}');
    expect(printed({ easing: "linear" })).toContain('animation={{ easing: "linear" }}');
    expect(printed({ duration: 2500 })).toContain("animation={{ duration: 2500 }}");
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ animate: false, animType: "fade" })).toContain("animation={false}");
  });

  it("names an entrance the funnel never reads, and the code says so without editorialising", () => {
    const code = printed({ animType: "radial" });
    expect(code).toContain('type: "radial"');
    expect(animationOf({ ...defaultState(), animType: "radial" })).toEqual({
      type: "radial",
    });
    expect(/type/.test(seriesSource)).toBe(true);
    expect(seriesSource).not.toContain('"radial"');
  });

  it("prints the painter that was asked for and not the other", () => {
    expect(printed()).toContain("<Chart.Svg");
    expect(printed()).not.toContain("Chart.Canvas");
    expect(printed({ renderer: "canvas" })).toContain("<Chart.Canvas");
    expect(printed({ renderer: "canvas" })).not.toContain("<Chart.Svg");
  });

  it("prints the loader only with the loading flag, and names its kind", () => {
    expect(printed()).not.toContain("loading");
    const code = printed({ loading: true, loaderType: "spinner" });
    expect(code).toContain("loading");
    expect(code).toContain('loaderType="spinner"');
    expect(printed({ loading: true })).toContain('loaderType="skeleton"');
  });

  it("prints the height the reader asked for and the one the stage opens on", () => {
    expect(printed()).toContain("height={420}");
    expect(printed({ height: 300 })).toContain("height={300}");
    expect(heightOf({ ...defaultState(), height: 160 })).toBe(160);
  });

  it("prints the dimming the root was asked for only once it is not the root's own answer", () => {
    expect(printed()).not.toContain("hoverDim=");
    expect(printed({ hoverDim: "0.4" })).toContain("hoverDim={0.4}");
  });

  it("prints the chrome only when it was asked for", () => {
    const code = printed();
    expect(code).toContain("<Chart.Title");
    expect(code).toContain("title=");
    expect(code).toContain("<Chart.Legend");
    expect(code).toContain("<Chart.Tooltip");
    expect(code).toContain("<Chart.Hover");
    expect(printed({ title: false })).not.toContain("Chart.Title");
    expect(printed({ legend: false })).not.toContain("Chart.Legend");
    expect(printed({ card: false })).not.toContain("Chart.Tooltip");
    expect(printed({ hover: false })).not.toContain("Chart.Hover");
  });

  it("prints the card row's formatter with the two arguments the kit hands it", () => {
    const code = printed({ cardFormat: true });
    expect(code).toContain("itemFormat={describe}");
    expect(code).toContain("const describe = (value: number, name: string) =>");
    expect(code).toContain("${name} · ${value}");
    expect(printed()).not.toContain("itemFormat");
  });

  it("mounts a second funnel and a bar as children of the same root", () => {
    expect(countOf(printed({ secondFunnel: true }), "<Chart.Funnel")).toBe(2);
    expect(printed({ secondFunnel: true })).toContain("repeat visitors");
    expect(printed()).toContain("Sign-up pipeline");
    const code = printed({ withBar: true });
    expect(code).toContain("<Chart.Bar");
    expect(code).toContain('name="Sessions behind the funnel"');
    expect(printed()).not.toContain("Chart.Bar");
  });

  it("prints every tag it uses as something the kit actually exports", () => {
    const code = printed({ withBar: true, secondFunnel: true, renderer: "canvas" });
    const tags = [...code.matchAll(/<(Chart\.\w+)/g)].map((match) => match[1]);
    expect(new Set(tags).size).toBeGreaterThan(5);
    for (const tag of new Set(tags)) {
      expect(barrelSource).toContain(tag.replace("Chart.", ""));
    }
  });

  it("prints no attribute the kit does not declare or read", () => {
    const funnelProps = membersOf("FunnelSeriesProps");
    const rootAttrs = new Set([
      "height",
      "animation",
      "loading",
      "loaderType",
      "hoverDim",
      "ariaLabel",
      "className",
    ]);
    const probeSets: Changes[] = [
      {},
      { scale: "linear", floor: "0.05", colour: "caller", colourSet: "six" },
      { figureFormat: "caller", cardFormat: true, loading: true, secondFunnel: true },
    ];
    for (const changes of probeSets) {
      const code = printed(changes);
      for (const match of code.matchAll(/<Chart\.Funnel\b([^>]*)>/gs)) {
        for (const attr of match[1].matchAll(/(\w+)=/g)) {
          expect(funnelProps.has(attr[1])).toBe(true);
        }
      }
      for (const match of code.matchAll(/<Chart\.(?:Svg|Canvas)\b([^>]*)>/gs)) {
        for (const attr of match[1].matchAll(/(\w+)=/g)) {
          expect(rootAttrs.has(attr[1])).toBe(true);
        }
      }
    }
  });

  it("keeps the readers and the printer answering the same flags", () => {
    const state = { ...defaultState() };
    expect(rendererOf(state)).toBe("svg");
    expect(printed()).toContain("<Chart.Svg");
    expect(loadingOf({ ...state, loading: true })).toBe(true);
    expect(printed({ loading: true })).toContain("loading");
    expect(cardOnOf({ ...state, card: false })).toBe(false);
    expect(printed({ card: false })).not.toContain("Chart.Tooltip");
    expect(hoverOnOf({ ...state, hover: false })).toBe(false);
    expect(printed({ hover: false })).not.toContain("Chart.Hover");
    expect(legendOnOf({ ...state, legend: false })).toBe(false);
    expect(titleOnOf({ ...state, title: false })).toBe(false);
    expect(cardFormatOnOf({ ...state, cardFormat: true })).toBe(true);
  });

  it("hands the reader the same words the stage writes under the chart", () => {
    expect(stageSource).toContain("CHART_TITLE");
    expect(stageSource).toContain("subtitleOf(state)");
    expect(pageSource).toContain("<C>{CHART_TITLE}</C>");
    expect(CHART_SUBTITLE.length > 10).toBe(true);
  });

  it("says something beside every hoisted list, and nothing that cites source", () => {
    const sources = FUNNEL_CONFIG.data ?? [];
    expect(sources.length).toBe(1);
    for (const source of sources) {
      expect(source.label.length > 8).toBe(true);
      expect(source.note).not.toBe(undefined);
      expect(source.note!.length > 8).toBe(true);
    }
  });
});

// ── The controls ─────────────────────────────────────────────────────────────

describe("the controls", () => {
  it("groups the levers under five titles a reader can act on", () => {
    const titles = FUNNEL_GROUPS.map((group) => group.title);
    expect(titles).toEqual([
      "The rows the funnel is handed",
      "What gets painted",
      "The pointer",
      "The box and its name",
      "The entrance",
    ]);
    const groups = new Set(FUNNEL_FIELDS.map((field) => field.group));
    for (const group of groups) {
      const found = FUNNEL_GROUPS.find((each) => each.id === group);
      expect(found).not.toBe(undefined);
      expect(titles).toContain(String(found?.title));
    }
  });

  it("keeps every source citation out of everything a reader reads", () => {
    const said: string[] = [];
    for (const group of FUNNEL_GROUPS) said.push(group.title);
    for (const field of FUNNEL_FIELDS) {
      said.push(field.label);
      if (field.kind === "text" && field.placeholder !== undefined) said.push(field.placeholder);
      if (field.kind === "choice") {
        for (const option of field.options ?? []) {
          said.push(String(option.label ?? option.value ?? ""));
        }
      }
    }
    for (const source of FUNNEL_CONFIG.data ?? []) {
      said.push(source.label);
      if (source.note !== undefined) said.push(source.note);
    }
    said.push(...allHints());
    said.push(...stageSeeds());
    said.push(...printedComments(printed()));
    said.push(
      ...printedComments(
        printed({
          renderer: "canvas",
          animate: false,
          figureFormat: "caller",
          cardFormat: true,
          colourSet: "six",
        }),
      ),
    );
    said.push(FUNNEL_FILENAME, CHART_TITLE, CHART_SUBTITLE, STAGE_ARIA_LABEL);
    for (const line of said) expect(hasCitation(line)).toBe(false);
    expect(said.length > 70).toBe(true);
  });

  it("keeps citations out of the tables' prose too", () => {
    const rows = [
      ...FUNNEL_ROOT_TABLE,
      ...FUNNEL_SERIES_TABLE,
      ...FUNNEL_FEATURES_TABLE,
    ];
    expect(rows.length > 20).toBe(true);
    for (const row of rows) {
      expect(hasCitation(row.name)).toBe(false);
      expect(hasCitation(row.type)).toBe(false);
      expect(hasCitation(String(row.description))).toBe(false);
    }
  });

  it("offers every row set the fixture holds, and no others", () => {
    const options = choiceField("rows").options ?? [];
    expect(options.map((option) => option.value)).toEqual([...ROW_SET_IDS]);
    for (const id of ROW_SET_IDS) {
      expect(ROW_SETS[id]).not.toBe(undefined);
      expect(ROW_SET_LABELS[id].length > 6).toBe(true);
      expect(hasCitation(ROW_SET_LABELS[id])).toBe(false);
    }
    expect(options.length > 8).toBe(true);
  });

  it("gives the Code view and the stage the same rows to choose from", () => {
    for (const id of ROW_SET_IDS) {
      const state = { ...defaultState(), rows: id };
      expect(rowsOf(state, ROW_SETS)).toEqual(ROW_SETS[id]);
      const code = printed({ rows: id });
      for (const entry of ROW_SETS[id]) {
        expect(code).toContain(`"${entry.name}"`);
      }
    }
  });

  it("holds the sets that make their claims, and proves them", () => {
    expect(visibleRowsOf(ROW_SETS.dropped).length).toBe(4);
    expect(visibleRowsOf(ROW_SETS.seven).length).toBe(6);
    expect(visibleRowsOf(ROW_SETS.allZero).length).toBe(0);
    expect(visibleRowsOf(ROW_SETS.one).length).toBe(1);
    const shapes = stageShapesOf(ROW_SETS.rising, "log", 0.22);
    expect(shapes[1].share).toBeGreaterThan(shapes[0].share);
    const flatShapes = stageShapesOf(ROW_SETS.flat, "log", 0.22);
    expect(new Set(flatShapes.map((shape) => shape.share)).size).toBe(1);
  });

  it("offers the scales, floors, colours, formatters and loaders the fixture holds", () => {
    expect(choiceField("scale").options?.map((option) => option.value)).toEqual([
      "linear",
      "log",
    ]);
    expect(choiceField("floor").options?.map((option) => option.value)).toEqual([
      "0.22",
      "0.05",
      "0.45",
      "1",
      "0",
    ]);
    expect(choiceField("colour").options?.map((option) => option.value)).toEqual([
      "kit",
      "pale",
      "caller",
      "unknown",
    ]);
    expect(choiceField("figureFormat").options?.map((option) => option.value)).toEqual([
      "kit",
      "caller",
    ]);
    expect(choiceField("loaderType").options?.map((option) => option.value)).toEqual([
      "skeleton",
      "spinner",
      "progress",
    ]);
    expect(choiceField("animType").options?.map((option) => option.value)).toEqual([
      "grow",
      "fade",
      "sweep",
      "radial",
    ]);
  });

  it("keeps the four-option ceiling off the choices a segment control cannot hold", () => {
    for (const id of FUNNEL_FIELDS.filter((field) => field.kind === "choice")) {
      const count = (id.options ?? []).length;
      if (count > 4) expect(id.control).toBe("select");
    }
    expect((choiceField("rows").options ?? []).length).toBeGreaterThan(4);
    expect(choiceField("rows").control).toBe("select");
  });

  it("holds every number inside the range it was given", () => {
    for (const id of ["height", "duration"] as const) {
      const field = numberField(id);
      const start = Number(field.default);
      expect(start).not.toBe(Number.NaN);
      expect(start >= (field.min ?? -Infinity)).toBe(true);
      expect(start <= (field.max ?? Infinity)).toBe(true);
      expect(Number(field.step)).toBeGreaterThan(0);
    }
  });

  it("keeps a numeric default off the two choices that hold numbers as text", () => {
    for (const id of ["floor", "hoverDim"] as const) {
      const field = choiceField(id);
      expect(typeof field.default).toBe("string");
      expect(field.valueType).toBe("number");
    }
    const height = numberField("height");
    expect(height.default).toBe(420);
    expect(height.min).toBe(160);
    expect(height.max).toBe(720);
    expect(height.step).toBe(20);
  });

  it("falls back to the kit's own answer for nonsense from a control", () => {
    const state = defaultState();
    expect(floorOf({ ...state, floor: "nonsense" })).toBe(0.22);
    expect(durationOf({ ...state, duration: "nonsense" })).toBe(1000);
    expect(heightOf({ ...state, height: "nonsense" })).toBe(420);
    expect(hoverDimOf({ ...state, hoverDim: "9" })).toBe(1);
    expect(hoverDimOf({ ...state, hoverDim: "-3" })).toBe(0);
    expect(loaderTypeOf({ ...state, loaderType: "confetti" })).toBe("skeleton");
    expect(rendererOf({ ...state, renderer: "webgl" })).toBe("svg");
  });

  it("settles the animation the way the root would read it", () => {
    const state = defaultState();
    expect(animationOf(state)).toBe(undefined);
    expect(animationOf({ ...state, animate: false })).toBe(false);
    expect(animationOf({ ...state, animType: "fade", duration: 250 })).toEqual({
      type: "fade",
      duration: 250,
    });
    expect(animateOf({ ...state, animate: false })).toBe(false);
    expect(animTypeOf({ ...state, animType: "sweep" })).toBe("sweep");
    expect(easingOf({ ...state, easing: "linear" })).toBe("linear");
  });

  it("makes every lever move the printed code", () => {
    const quiet = printed();
    const probes: Record<string, Changes> = {
      rows: { rows: "three" },
      colour: { colour: "pale" },
      colourSet: { colourSet: "six" },
      figureFormat: { figureFormat: "caller" },
      hover: { hover: false },
      card: { card: false },
      cardFormat: { cardFormat: true },
      withBar: { withBar: true },
      secondFunnel: { secondFunnel: true },
      legend: { legend: false },
      title: { title: false },
      renderer: { renderer: "canvas" },
      loading: { loading: true },
      loaderType: { loading: true, loaderType: "spinner" },
      animate: { animate: false },
      animType: { animType: "sweep" },
      easing: { easing: "linear" },
      duration: { duration: 2500 },
    };
    expect(new Set(FUNNEL_LEVER_IDS).size).toBe(Object.keys(probes).length);
    expect([...new Set(FUNNEL_LEVER_IDS)].sort()).toEqual(Object.keys(probes).sort());
    const boundIds = FUNNEL_FIELDS.filter((field) => field.prop !== null).map((field) => field.id);
    expect(FUNNEL_LEVER_IDS.filter((id) => boundIds.includes(id))).toEqual([]);
    expect(FUNNEL_LEVER_IDS.length + boundIds.length).toBe(FUNNEL_FIELDS.length);
    for (const id of FUNNEL_LEVER_IDS) {
      const probe = probes[id];
      expect(probe).not.toBe(undefined);
      expect(printed(probe)).not.toBe(quiet);
    }
  });

  it("holds the prop-carrying fields to one attribute each", () => {
    const bound = FUNNEL_FIELDS.filter((field) => field.prop !== null);
    expect(bound.map((field) => String(field.prop)).sort()).toEqual(
      [
        "arrow",
        "height",
        "hoverDim",
        "minWidthRatio",
        "name",
        "scale",
        "showConversion",
        "showLabels",
        "showValues",
      ].sort(),
    );
    for (const field of bound) {
      expect(typeof field.prop).toBe("string");
      expect(String(field.prop).length > 1).toBe(true);
    }
    expect(bound.length).toBe(9);
    expect(FUNNEL_FIELD_IDS.length).toBe(FUNNEL_FIELDS.length);
  });

  it("moves the replay key with everything that redraws and nothing else", () => {
    const state = defaultState();
    const before = replayKeyOf(state);
    const probes: Record<string, Changes> = {
      rows: { rows: "three" },
      scale: { scale: "linear" },
      floor: { floor: "1" },
      colour: { colour: "pale" },
      colourSet: { colourSet: "six" },
      name: { name: "Renewals only" },
      figureFormat: { figureFormat: "caller" },
      showLabels: { showLabels: false },
      showValues: { showValues: false },
      showConversion: { showConversion: false },
      arrow: { arrow: false },
      hover: { hover: false },
      card: { card: false },
      cardFormat: { cardFormat: true },
      hoverDim: { hoverDim: "0.15" },
      withBar: { withBar: true },
      secondFunnel: { secondFunnel: true },
      legend: { legend: false },
      title: { title: false },
      renderer: { renderer: "canvas" },
      height: { height: 440 },
      loading: { loading: true },
      loaderType: { loaderType: "spinner" },
      animate: { animate: false },
      animType: { animType: "sweep" },
      easing: { easing: "linear" },
      duration: { duration: 2500 },
    };
    expect(Object.keys(probes).sort()).toEqual([...FUNNEL_FIELD_IDS].sort());
    for (const id of Object.keys(probes)) {
      expect(replayKeyOf({ ...state, ...probes[id] }), id).not.toBe(before);
    }
    expect(replayKeyOf(state)).toBe(before);
  });

  it("keeps the readers answering the same control the printer reads", () => {
    const state = defaultState();
    expect(rowsIdOf(state)).toBe("marketing");
    expect(scaleOf(state)).toBe("log");
    expect(scaleOf({ ...state, scale: "linear" })).toBe("linear");
    expect(colourOf(state)).toBe(undefined);
    expect(colourOf({ ...state, colour: "pale" })).toBe(PALE_COLOUR);
    expect(colourSetIdOf(state)).toBe("none");
    expect(coloursOf({ ...state, colourSet: "two" })?.length).toBe(2);
    expect(figureFormatIdOf(state)).toBe("kit");
    expect(nameOf(state)).toBe("Sign-up pipeline");
    expect(nameOf({ ...state, name: "  " })).toBe("  ");
    expect(secondFunnelOf({ ...state, secondFunnel: true })).toBe(true);
    expect(withBarOf({ ...state, withBar: true })).toBe(true);
    expect(legendOnOf({ ...state, legend: false })).toBe(false);
    expect(titleOnOf({ ...state, title: false })).toBe(false);
    expect(animateOf({ ...state, animate: false })).toBe(false);
    expect(animTypeOf({ ...state, animType: "fade" })).toBe("fade");
    expect(easingOf({ ...state, easing: "easeInOutQuart" })).toBe("easeInOutQuart");
  });

  it("keeps the stage's own sentences in the file the page mounts", () => {
    const seeds = stageSeeds();
    expect(seeds.length).toBe(8);
    for (const seed of seeds) {
      expect(seed.length > 8).toBe(true);
      expect(hasCitation(seed)).toBe(false);
    }
    expect(stageSource).toContain("<Playground");
    expect(stageSource).toContain("preview={Stage}");
    expect(fixtureSource).toContain("export const FUNNEL_SERIES_TABLE");
    expect(fixtureSource).toContain("export const FUNNEL_FEATURES_TABLE");
    expect(pageSource).toContain("<FunnelChartPlayground />");
  });

  it("switches on the four things the kit switches on by itself", () => {
    // The descriptor reads each of these as `?? true`, so a playground whose switch starts off would
    // be showing the reader a picture the kit does not paint by default.
    for (const id of ["showLabels", "showValues", "showConversion", "arrow"] as const) {
      const field = toggleField(id);
      expect(field.default).toBe(true);
      expect(String(field.docDefault)).toBe("true");
      expect(field.prop).toBe(id);
    }
    expect(utilsSource).toContain("funnelShowLabels: fp.showLabels ?? true");
    expect(utilsSource).toContain("funnelArrow: fp.arrow ?? true");
  });
});

// ── The prop tables ──────────────────────────────────────────────────────────

describe("the prop tables", () => {
  it("declares exactly the members of FunnelSeriesProps", () => {
    const declared = membersOf("FunnelSeriesProps");
    const named = FUNNEL_SERIES_TABLE.map((row) => row.name);
    expect(named.sort()).toEqual([...declared].sort());
    expect(declared.has("scale")).toBe(true);
    expect(declared.has("minWidthRatio")).toBe(true);
    expect(declared.has("valueFormat")).toBe(true);
    expect(named.some((name) => name.includes("()"))).toBe(false);
  });

  it("splits compound rows and skips the tag rows", () => {
    const legendMembers = membersOf("LegendProps");
    const tooltipMembers = membersOf("TooltipProps");
    let tagged = 0;
    for (const row of FUNNEL_FEATURES_TABLE) {
      const [head, member] = row.name.split(" ");
      if (member === undefined) {
        expect(head.startsWith("Chart.")).toBe(true);
        continue;
      }
      tagged += 1;
      if (head.endsWith("Legend")) expect(legendMembers.has(member)).toBe(true);
      if (head.endsWith("Tooltip")) expect(tooltipMembers.has(member)).toBe(true);
    }
    expect(tagged).toBeGreaterThan(2);
  });

  it("documents the root's defaults as the root applies them", () => {
    const named = FUNNEL_ROOT_TABLE.map((row) => row.name);
    expect(named).toContain("loaderType");
    expect(named).toContain("hoverDim");
    expect(named).toContain("animation");
    expect(chartRootSource).toContain('loaderType = "skeleton"');
    const row = FUNNEL_ROOT_TABLE.find((each) => each.name === "loaderType");
    expect(String(row?.default)).toContain("skeleton");
  });

  it("tells the truth about the floor where the kit's own comment does not", () => {
    expect(propsSource).toContain("Min stage width as a fraction of the widest");
    expect(engineSource).toContain(
      "Math.max(funnelMaxW * ratio(it.value), funnelMaxW * minWidthRatio)",
    );
    const row = FUNNEL_SERIES_TABLE.find((each) => each.name === "minWidthRatio");
    expect(String(row?.description)).toContain("funnel column");
    expect(String(row?.default)).toBe("0.22");
  });

  it("tells the truth about the compact figure where the kit's own comment does not", () => {
    expect(propsSource).toContain("SI format (3.6M, 83.1K)");
    expect(scalesSource).toContain("10_000");
    expect(kitSiOf(83_100)).toBe("83.1k");
    expect(kitSiOf(3_600_000)).toBe("3.6M");
    expect(kitSiOf(871)).toBe("871");
    const row = FUNNEL_SERIES_TABLE.find((each) => each.name === "valueFormat");
    expect(String(row?.description)).toContain("lowercase k");
  });

  it("states the scale's default as the series applies it, not as the option list says", () => {
    expect(seriesSource).toContain('d.funnelScale ?? "log"');
    expect(chartRootSource).toContain('me.funnelScale ?? "log"');
    const row = FUNNEL_SERIES_TABLE.find((each) => each.name === "scale");
    expect(String(row?.default)).toBe('"log"');
  });

  it("keeps the four tables four, and each one titled", () => {
    expect(pageSource).toContain('title="Chart.Svg / Chart.Canvas"');
    expect(pageSource).toContain('title="Chart.Funnel"');
    expect(pageSource).toContain('title="Chart.Legend / Chart.Tooltip / Chart.Hover"');
    expect(FUNNEL_ROOT_TABLE.length > 4).toBe(true);
    expect(FUNNEL_SERIES_TABLE.length > 12).toBe(true);
    expect(FUNNEL_FEATURES_TABLE.length > 3).toBe(true);
  });
});

// ── The excerpts ─────────────────────────────────────────────────────────────

describe("the excerpts", () => {
  const all = [
    ...FUNNEL_SERIES_EXCERPTS,
    ...FUNNEL_ENGINE_EXCERPTS,
    ...FUNNEL_ROOT_EXCERPTS,
  ];

  const chartFileOf = (filename: string): string => {
    const relative = filename.replace("react/src/components/chart/", "");
    return chartFile(relative);
  };

  it("quotes at least eleven stretches of the kit", () => {
    expect(all.length).toBeGreaterThanOrEqual(11);
  });

  it("names a real file and a real stretch for every one", () => {
    for (const excerpt of all) {
      expect(excerpt.filename.startsWith("react/src/components/chart/")).toBe(true);
      expect(excerpt.from.length > 20).toBe(true);
      expect(excerpt.from).toContain(excerpt.filename);
      expect(excerpt.code.length > 10).toBe(true);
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
      expect(body.length > 1, `${excerpt.filename}: ${excerpt.code}`).toBe(true);
      for (const line of body) {
        expect(available.has(line), `${excerpt.filename}: ${line}`).toBe(true);
      }
    }
  });

  it("puts each excerpt on the page with its own attribution", () => {
    expect(pageSource).toContain("FUNNEL_SERIES_EXCERPTS.map");
    expect(pageSource).toContain("FUNNEL_ENGINE_EXCERPTS.map");
    expect(pageSource).toContain("FUNNEL_ROOT_EXCERPTS.map");
    expect(pageSource).toContain("A11yCode");
  });

  it("quotes the arithmetic the page says the engine does", () => {
    expect(engineSource).toContain("const bw = w * (i < n - 1 ? 0.8 : 0.6)");
    expect(engineSource).toContain("opts.scale === \"linear\"");
    expect(engineSource).toContain("showLabels ? 0.62 : 0.86");
    expect(engineSource).toContain("const gap = H * 0.09");
    expect(engineSource).toContain("const arrowH = showArrow ? H * 0.1 : 0");
    expect(engineSource).toContain("opts.minWidthRatio ?? 0.22");
    expect(engineSource).toContain("items.slice(0, maxStages).filter((it) => it.value > 0)");
    expect(engineSource).toContain("stages[i + 1].value / stages[i].value");
    expect(engineSource).toContain("0.42");
  });

  it("quotes the painting the page says the series does", () => {
    expect(seriesSource).toContain('fill="#fff"');
    expect(seriesSource).toContain("fontSize={13}");
    expect(seriesSource).toContain("fontSize={11}");
    expect(seriesSource).toContain("const rise = (1 - p) * 10;");
    expect(seriesSource).toContain("translate(0 ${rise})");
    expect(seriesSource).toContain('strokeDasharray="2 3"');
    expect(seriesSource).toContain("d.funnelColors?.length");
  });

  it("quotes the root about the funnel it consults once and the shapes it never asks about", () => {
    expect(chartRootSource).toContain("funnelVisible.length > 0 && cartVisible.length === 0");
    expect(chartRootSource).toContain("pointInPolygon(px, py, stg.points)");
    expect(chartRootSource).toContain('s.descriptor.funnelColors?.[stg.index] ?? s.color ?? "#888888"');
    expect(chartRootSource).toContain("s.descriptor.name ?? stg.label");
    expect(chartRootSource).toContain("d.data.length === 0");
    expect(legendSource).toContain('else if (d.type === "candlestick") swatch = "candle";');
    expect(legendSource).toContain('else swatch = "line";');
    expect(chartRootSource).not.toContain('d.type === "funnel" ? "bar"');
  });
});

// ── The keyboard table ───────────────────────────────────────────────────────

describe("the keyboard table", () => {
  it("has three rows, and they are Tab, Enter and Space", async () => {
    const { FUNNEL_KEYBOARD } = await import("./FunnelChartPage");
    expect(FUNNEL_KEYBOARD.map((row) => row.keys.join("+"))).toEqual([
      "Tab",
      "Enter",
      "Space",
    ]);
    for (const row of FUNNEL_KEYBOARD) expect(String(row.action ?? "").length > 30).toBe(true);
  });

  it("says what each row does, and cites no source while doing it", async () => {
    const { FUNNEL_KEYBOARD } = await import("./FunnelChartPage");
    for (const row of FUNNEL_KEYBOARD) expect(hasCitation(String(row.action ?? ""))).toBe(false);
  });

  it("invents no binding, because the chart tree has no key handling at all", () => {
    const all = chartSources()
      .map((source) => source.text)
      .join("\n");
    expect(
      /onKeyDown|onKeyUp|onKeyPress|e\.key|tabIndex|\.focus\(/.test(all),
    ).toBe(false);
  });

  it("credits the browser for the chip it makes focusable", () => {
    expect(legendSource).toContain("aria-pressed={!e.hidden}");
    expect(legendSource).toContain("<button");
    expect(chartRootSource).toContain('fill="transparent"');
    expect(hoverSource).toContain("  return null;");
    expect(hoverSource).toContain("props.onHover?.(ctx.hover)");
    expect(pageSource).toContain("<KeyboardSupportTable bindings={FUNNEL_KEYBOARD} />");
  });
});

// ── The claims on the page ───────────────────────────────────────────────────

describe("the claims on the page", () => {
  const page = flat(pageSource);

  it("says the widths are logarithmic unless a caller says otherwise", () => {
    expect(page).toContain("logarithmic scale unless a caller asks for a linear one");
    expect(engineSource).toContain("Math.log10(1 + v) / (logMax > 0 ? logMax : 1)");
    const ratios = ROW_SETS.marketing.map((entry) =>
      ratioOf(entry.value, ROW_SETS.marketing.map((each) => each.value), "log"),
    );
    expect(Math.round(Math.min(...ratios) * 1000) / 1000).toBeCloseTo(0.283, 2);
    const linear = ROW_SETS.marketing.map((entry) =>
      ratioOf(entry.value, ROW_SETS.marketing.map((each) => each.value), "linear"),
    );
    expect(Math.max(...linear)).toBe(1);
    expect(Math.min(...linear)).toBeLessThan(0.0001);
  });

  it("says the shipped example's clamp claim is its own comment's, and measures it", () => {
    expect(multiSource).toContain("hit the min-width clamp");
    expect(page).toContain("hit the min-width clamp so their labels stay legible");
    expect(page).toContain("They do not.");
    const shapes = stageShapesOf(ROW_SETS.marketing, "log", 0.22);
    for (const shape of shapes) expect(shape.share).toBeGreaterThan(0.22);
    expect(widestShareOf(shapes)).toBe(1);
    const deep = stageShapesOf(ROW_SETS.deep, "log", 0.22);
    expect(deep.filter((shape) => shape.share === 0.22).length > 0).toBe(true);
  });

  it("says the tail collapses onto the floor under a linear scale", () => {
    const shapes = stageShapesOf(ROW_SETS.marketing, "linear", 0.22);
    expect(shapes.filter((shape) => shape.share === 0.22).length).toBe(5);
    expect(page).toContain("identical slabs");
  });

  it("says a later stage can be the widest thing on the column", () => {
    const shapes = stageShapesOf(ROW_SETS.rising, "log", 0.22);
    expect(shapes[1].share).toBeGreaterThan(shapes[0].share);
    expect(page).toContain("cut against the largest value in the set");
  });

  it("says the gaps compare neighbours and never the ends", () => {
    expect(conversionTextsOf(ROW_SETS.marketing)).toEqual([
      "2.3%",
      "1.0%",
      "39.3%",
      "28.1%",
      "74.0%",
    ]);
    expect(endToEndOf(ROW_SETS.marketing)).toBe("0.0%");
    expect(page).toContain("never the first stage over the last");
    expect(seriesSource).toContain("(cn.conversion * 100).toFixed(1)");
  });

  it("says the figures inside the stages are white whatever stands under them", () => {
    expect(page).toContain("in white with no test of whether it fits");
    expect(seriesSource).toContain('fill="#fff"');
    expect(seriesSource).toContain("pointerEvents=\"none\"");
    expect(pageSource).toContain("PALE_COLOUR");
    expect(PALE_COLOUR).toBe("#fde68a");
  });

  it("says the pointer is answered only by the bright stages, and only alone", () => {
    expect(page).toContain("The pointer is answered by containment, and by containment alone");
    expect(page).toContain("is not really a second funnel");
    expect(page).toContain("the only thing that makes a second");
    expect(page).toContain("the root only asks a funnel when there is nothing cartesian to ask");
    expect(HIT_GREY).toBe("#888888");
    // The claim the sentence rests on, in the series' own words.
    expect(seriesSource).toContain('s.descriptor.type === "funnel" &&');
    expect(seriesSource).toContain("(props.id === undefined || s.descriptor.id === props.id)");
    expect(seriesSource).toContain('const seriesId = me?.descriptor.id ?? "funnel";');
  });

  it("says the arrow is painted where a reader will aim and answers nothing", () => {
    expect(page).toContain("painted under the last stage where a reader will aim");
    expect(engineSource).toContain("let arrow: FunnelArrow | null = null;");
    expect(engineSource).toContain("color: darkenStage(last.color)");
  });

  it("says the entrance is one fade and one rise that no type can change", () => {
    expect(page).toContain("is not read by this series at all");
    expect(seriesSource).toContain("style={{ opacity: groupOpacity * p }}");
    expect(seriesSource).not.toContain("animation?.type");
    expect(page).toContain("There is one entrance, and one only");
    expect(page).toContain("standing ten pixels under");
    expect(chartRootSource).toContain("animation === false || prefersReducedMotion()");
  });

  it("says a funnel of nothing is not the same as no funnel at all", () => {
    expect(EMPTY_TEXT).toBe("No data");
    expect(chartRootSource).toContain("d.data.length === 0");
    expect(page).toContain("whether the arrays are empty");
    expect(visibleRowsOf(ROW_SETS.allZero).length).toBe(0);
  });

  it("says the legend chip is the series' colour while a colors array paints none of it", () => {
    expect(stageColoursOf(3, undefined, ["#aaaaaa", "#bbbbbb"], 0)).toEqual([
      "#aaaaaa",
      "#bbbbbb",
      "#aaaaaa",
    ]);
    expect(stageColoursOf(2, undefined, undefined, 1)).toEqual(["#60a5fa", "#60a5fa"]);
    expect(baseColourOf({ ...defaultState() })).toBe(PALETTE_FIRST);
    const chip = FUNNEL_FEATURES_TABLE.find((row) => row.name === "Chart.Legend orientation");
    expect(String(chip?.description)).toContain("the line-and-dot one a line chart gets");
    expect(page).toContain("it gets the line-and-dot one a line chart gets");
  });

  it("says the card's row is named after the series and its dot is not read off the stage", () => {
    expect(page).toContain("the name is the");
    expect(page).toContain("the fallback written into the hit test");
    expect(chartRootSource).toContain("s.descriptor.name ?? stg.label");
  });

  it("says the two formatters disagree about the case of a thousand", () => {
    expect(kitSiOf(83_100)).toBe("83.1k");
    expect(callerFigureOf({ ...defaultState(), figureFormat: "caller" })).toBe(true);
    expect(page).toContain("lower-case");
    expect(multiSource).toContain("${(v / 1e3).toFixed(1)}K");
  });

  it("says the colour between two stages is the stage above, darkened", () => {
    expect(mixHex("#7c5cf0", DARK_TARGET, 0.42)).toBe(darkenOf("#7c5cf0"));
    expect(darkenOf("#7c5cf0")).not.toBe("#7c5cf0");
    expect(darkenOf("not-a-colour")).toBe("not-a-colour");
    expect(page).toContain("mixed forty-two percent toward");
    expect(engineSource).toContain("return mixHex(hex, DARK_TARGET, 0.42);");
    expect(engineSource).toContain("color: darkenStage(stages[i].color)");
  });

  it("says the loader that replaces the plot is the one the root defaults to", () => {
    expect(page).toContain("replaces the plot entirely");
    expect(chartRootSource).toContain('const showSkeleton = boolLoading && loaderType === "skeleton"');
  });

  it("says nothing about a funnel can be steered from the keyboard", () => {
    expect(page).toContain("cannot be raised without a mouse");
    expect(page).toContain("no handler of any kind, for a pointer or for a key");
  });

  it("names the cap the kit applies before it looks at any value", () => {
    expect(MAX_STAGES).toBe(6);
    expect(engineSource).toContain("export const FUNNEL_MAX_STAGES = 6");
    expect(utilsSource).toContain(".slice(0, 6)");
    expect(engineSource).toContain("if (n === 0 || area.width <= 0 || area.height <= 0) return null");
  });

  it("keeps the shares the page quotes in numbers the engine agrees with", () => {
    expect(MIN_WIDTH_RATIO).toBe(0.22);
    expect(TAPER).toBe(0.8);
    expect(LAST_TAPER).toBe(0.6);
    expect(GAP_SHARE).toBe(0.09);
    expect(ARROW_SHARE).toBe(0.1);
    expect(COLUMN_WITH_LABELS).toBe(0.62);
    expect(COLUMN_WITHOUT_LABELS).toBe(0.86);
    expect(RISE).toBe(10);
    expect(engineSource).toContain("const stageH = (H - (n - 1) * gap - arrowH) / n;");
    expect(page).toContain("less a tenth for the arrow and nine hundredths per gap");
    expect(page).toContain("widens the column from 62 to 86 percent of the plot");
  });

  it("writes the card's row from the item the hit test chose, not from the stage", () => {
    // The card is built from the hovered item alone: the name and the colour the hit test put on it,
    // and a figure produced from the number, so a caller's `itemFormat` never sees which stage it is.
    expect(tooltipSource).toContain('{it.name ?? ""}');
    expect(tooltipSource).toContain("background: it.color");
    expect(tooltipSource).toContain("props.itemFormat");
    expect(tooltipSource).toContain("formatSI(it.value)");
    expect(propsSource).toContain("itemFormat?: (value: number, name: string) => string");
    expect(page).toContain("is handed the value and the series name and nothing else");
  });
});

// ── The shipped examples ─────────────────────────────────────────────────────

describe("the shipped examples", () => {
  it("keeps both cards and their raw sources on the page", () => {
    expect(pageSource).toContain('title="Performance funnel"');
    expect(pageSource).toContain('filename="FunnelMulti.tsx"');
    expect(pageSource).toContain('title="Single color"');
    expect(pageSource).toContain('filename="FunnelBasic.tsx"');
    expect(pageSource).toContain('import multiCode from "./examples/FunnelMulti.tsx?raw"');
    expect(pageSource).toContain('import basicCode from "./examples/FunnelBasic.tsx?raw"');
    expect(pageSource).toContain("<FunnelMulti />");
    expect(pageSource).toContain("<FunnelBasic />");
  });

  it("keeps the multi-colour example on six named stage colours and no scale of its own", () => {
    expect(multiSource).toContain('colors={["#7c5cf0", "#2f6fd0", "#12a5b8", "#0e9f6e", "#e0a520", "#e05252"]}');
    expect(multiSource).not.toContain("scale=");
    expect(multiSource).not.toContain("minWidthRatio=");
    expect(multiSource).toContain("data={funnelMarketing}");
  });

  it("keeps the single-colour example on five rows, one colour and its own formatter", () => {
    expect(basicSource).toContain("data={funnelMarketing.slice(0, 5)}");
    expect(basicSource).toContain('color="#2f6fd0"');
    expect(basicSource).toContain("valueFormat={si}");
    expect(basicSource).not.toContain("colors=");
  });

  it("keeps both examples mounted on a hover element and a card together", () => {
    for (const source of [multiSource, basicSource]) {
      expect(source).toContain("<Chart.Tooltip mode=\"shared\" />");
      expect(source).toContain("<Chart.Hover />");
      expect(source).toContain("<Chart.Svg height={420}");
    }
  });

  it("takes the rows from the data file the page also quotes", () => {
    expect(dataSource).toContain("funnelMarketing");
    for (const entry of ROW_SETS.marketing) {
      expect(dataSource).toContain(`${entry.name}`.replace(/ /g, ""));
    }
  });

  it("uses the same tags the snippet uses", () => {
    const code = printed({ withBar: false });
    for (const tag of ["Chart.Svg", "Chart.Title", "Chart.Funnel", "Chart.Tooltip", "Chart.Hover"]) {
      expect(code).toContain(tag);
      expect(multiSource).toContain(tag);
    }
  });
});

// ── The internationalization claims ──────────────────────────────────────────

describe("the internationalization claims", () => {
  const allSources = chartSources()
    .map((source) => source.text)
    .join("\n");

  it("uses no translation machinery anywhere in the chart tree", () => {
    expect(
      /useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./.test(allSources),
    ).toBe(false);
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

  it("holds no key a funnel could ask for", () => {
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
    expect(keys.filter((key) => /^(funnel|chart|stage|conversion)/i.test(key))).toEqual([]);
  });

  it("shows that the English-only strings are typed, not looked up", () => {
    const catalogue = JSON.stringify(EN_KIT_CATALOG);
    for (const line of FUNNEL_NEVER_IN_CATALOG) {
      expect(catalogue).not.toContain(`"${line}"`);
    }
    expect(catalogue).toContain(EMPTY_TEXT);
    expect(chartRootSource).toContain(`>\n            ${EMPTY_TEXT}\n          </div>`);
    for (const line of FUNNEL_ENGLISH_ONLY) expect(hasCitation(line)).toBe(false);
    expect(FUNNEL_ENGLISH_ONLY.length).toBe(3);
    for (const line of FUNNEL_TRANSLATED_BY_CALLER) expect(hasCitation(line)).toBe(false);
    expect(FUNNEL_TRANSLATED_BY_CALLER.length).toBe(4);
  });

  it("says so on the page, with the strings the page prints", () => {
    expect(pageSource).toContain("FUNNEL_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("FUNNEL_ENGLISH_ONLY");
    expect(pageSource).toContain("FUNNEL_NEVER_IN_CATALOG");
    expect(pageSource).toContain("{SPINNER_LOADING_KEY}");
    expect(pageSource).toContain("{SPINNER_LOADING_EN}");
    expect(pageSource).toContain("{SPINNER_LOADING_DE}");
    expect(flat(pageSource)).toContain("does not respond to it at all");
  });
});
