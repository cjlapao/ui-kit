/**
 * The Waterfall page's snippet tests. These read the kit's own source from disk and the playground's
 * printer, and hold the page to both: every attribute the Code view prints is one the kit declares and
 * does not already apply by default; the total rule prints as a column name or as the predicate the
 * reader chose, never as both; the trio prints as an object and the caller's colour as a string the
 * painter will never look at; every row of the three prop tables is a member of the interface it
 * claims, with the default the kit really applies — including the two places where `props.ts` says
 * nothing and the descriptor does; every quoted line is byte-identical to the file it says it came
 * from; the three rows of the keyboard table are the only three the chart can answer, because the
 * chart tree has no key handling at all; and the words the kit writes itself are English with no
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
  WATERFALL_CONFIG,
  WATERFALL_FIELDS,
  WATERFALL_FIELD_IDS,
  WATERFALL_FILENAME,
  WATERFALL_GROUPS,
  WATERFALL_LEVER_IDS,
  animateOf,
  animTypeOf,
  ariaLabelOf,
  axesOnOf,
  bridgeOptionsOf,
  cardOnOf,
  cardRowsOf,
  colourModeOf,
  connectorsOnOf,
  cornerOf,
  durationOf,
  easingOf,
  guestBarOnOf,
  guestOnOf,
  heightOf,
  hoverDimOf,
  hoverOnOf,
  labelFormatOf,
  layersReadOf,
  legendOnOf,
  loaderTypeOf,
  loadingOf,
  nameOf,
  orientationOf,
  paintedRowsOf,
  replayKeyOf,
  rendererOf,
  rowsIdOf,
  rowsLiteral,
  seriesAnimationOf,
  titleOnOf,
  totalRuleOf,
  valueFieldOf,
  waterfallCode,
} from "./waterfallPlayground";
import {
  ACCESSOR_COLOUR,
  BAR_NAME,
  BRIDGE_NAME,
  CALLER_DOWN,
  CALLER_TOTAL,
  CALLER_UP,
  CHART_SUBTITLE,
  CHART_TITLE,
  CONNECTOR_DASH,
  DEFAULT_DOWN,
  DEFAULT_TOTAL,
  DEFAULT_UP,
  EMPTY_TEXT,
  HINT_ACCESSOR_COLOUR,
  HINT_AXES_OFF,
  HINT_CONNECTORS,
  HINT_DEFAULT,
  HINT_EMPTY,
  HINT_GUEST,
  HINT_HORIZONTAL,
  HINT_LAYERS,
  HINT_LEAD,
  HINT_LOADER,
  HINT_MOTION,
  HINT_NO_LABELS,
  HINT_NO_TOTALS,
  HINT_REDUCED,
  HINT_SECOND,
  HINT_STATIC_COLOUR,
  HINT_TOTALS,
  HINT_TRIO,
  HINT_UNNAMED,
  HINT_ZERO,
  PALETTE,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  SPINNER_LOADING_KEY,
  STAGE_ARIA_LABEL,
  STATIC_COLOUR,
  WATERFALL_ENGLISH_ONLY,
  WATERFALL_ENGINE_EXCERPTS,
  WATERFALL_FEATURE_TABLE,
  WATERFALL_KEYBOARD,
  WATERFALL_NEVER_IN_CATALOG,
  WATERFALL_ROOT_EXCERPTS,
  WATERFALL_ROOT_TABLE,
  WATERFALL_SERIES_EXCERPTS,
  WATERFALL_SERIES_TABLE,
  WATERFALL_TRANSLATED_BY_CALLER,
  BROKEN_ROW,
  barColourOf,
  defaultLabelOf,
  kindsOf,
  rowsOf as fixtureRowsOf,
  runningLevelOf,
  stepsOf,
  ROW_SETS,
  ROW_SET_IDS,
  ROW_SET_LABELS,
} from "./waterfallFixture";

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

const seriesSource = chartFile("react/series/WaterfallSeries.tsx");
const propsSource = chartFile("react/props.ts");
const utilsSource = chartFile("react/series-utils.ts");
const chartRootSource = chartFile("react/ChartRoot.tsx");
const legendSource = chartFile("react/features/Legend.tsx");
const hoverSource = chartFile("react/features/Hover.tsx");
const themeSource = chartFile("engine/theme.ts");
const barrelSource = chartFile("index.ts");
const pageSource = read("./WaterfallChartPage.tsx");
const stageSource = read("./WaterfallChartPlayground.tsx");
const fixtureSource = read("./waterfallFixture.ts");
const playgroundSource = read("./waterfallPlayground.ts");
const dataSource = read("./data.ts");
const arrSource = read("./examples/WaterfallArr.tsx");
const euSource = read("./examples/WaterfallEu.tsx");
const carbonSource = read("./examples/WaterfallCarbon.tsx");
const ebitdaSource = read("./examples/WaterfallEbitda.tsx");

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

/** Every double-quoted literal in a file, which is where reader-facing prose lives. */
const literals = (source: string): string[] =>
  [...source.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]);

// ── Printing ─────────────────────────────────────────────────────────────────

type Changes = Record<string, string | number | boolean>;

const defaultState = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of WATERFALL_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  return state;
};

const printed = (changes: Changes = {}): string => {
  const state: PlaygroundState = { ...defaultState(), ...changes };
  return waterfallCode({
    state,
    data: {},
    h: createEmitter(WATERFALL_CONFIG, state),
  });
};

const printedComments = (code: string): string[] =>
  code
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("//"))
    .map((line) => line.replace(/^\/\/\s*/, ""));

const seriesTags = (code: string): string[] =>
  [...code.matchAll(/<Chart\.Waterfall\b/g)].map(() => "waterfall");

const choiceField = (id: string) => {
  const found = WATERFALL_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "choice") throw new Error(`no choice field "${id}"`);
  return found;
};

const numberField = (id: string) => {
  const found = WATERFALL_FIELDS.find((each) => each.id === id);
  if (!found || found.kind !== "number") throw new Error(`no number field "${id}"`);
  return found;
};

const toggleField = (id: string) => {
  const found = WATERFALL_FIELDS.find((each) => each.id === id);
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
  HINT_NO_TOTALS,
  HINT_TOTALS,
  HINT_LAYERS,
  HINT_HORIZONTAL,
  HINT_STATIC_COLOUR,
  HINT_ACCESSOR_COLOUR,
  HINT_TRIO,
  HINT_CONNECTORS,
  HINT_NO_LABELS,
  HINT_UNNAMED,
  HINT_SECOND,
  HINT_GUEST,
  HINT_EMPTY,
  HINT_ZERO,
  HINT_LOADER,
  HINT_MOTION,
  HINT_REDUCED,
  HINT_AXES_OFF,
  HINT_DEFAULT,
];

// ── The shape of the snippet ─────────────────────────────────────────────────

describe("the snippet", () => {
  it("imports the compound once, from the kit", () => {
    const code = printed();
    expect(countOf(code, 'import { Chart } from "@cjlapao/ui-kit";')).toBe(1);
    expect(code).not.toContain("from \"react\"");
    expect(code.split("\n")[0]).toBe('import { Chart } from "@cjlapao/ui-kit";');
  });

  it("names the file the Code view shows after the bridge it stands for", () => {
    expect(WATERFALL_FILENAME).toBe("WaterfallBridge.tsx");
    expect(WATERFALL_FILENAME.endsWith(".tsx")).toBe(true);
    for (const example of ["WaterfallArr.tsx", "WaterfallEu.tsx", "WaterfallCarbon.tsx", "WaterfallEbitda.tsx"]) {
      expect(WATERFALL_FILENAME).not.toBe(example);
    }
  });

  it("hoists the rows as one array and hands the series the array, not literals", () => {
    const code = printed();
    expect(countOf(code, "const rows = [")).toBe(1);
    expect(countOf(code, "data={rows}")).toBe(1);
    expect(code).not.toMatch(/data=\[\s*\{/);
    expect(code).toContain("export default function Demo()");
  });

  it("prints the rows as they were handed, zeros, totals and layers alike", () => {
    const arr = printed();
    expect(arr).toContain('name: "Open ARR"');
    expect(arr).toContain("isTotal: true");
    expect(printed({ rows: "zero" })).toContain("value: 0");
    const ebitda = printed({ rows: "ebitda" });
    expect(ebitda).toContain("core: ");
    expect(ebitda).toContain("incr: ");
    expect(ebitda).not.toContain("value: ");
    const falsy = printed({ rows: "falsy" });
    expect(falsy).toContain('isTotal: "false"');
    expect(falsy).toContain("isTotal: 0");
    expect(falsy).toContain("isTotal: 1");
  });

  it("prints an empty set as an empty array rather than as nothing", () => {
    const code = printed({ rows: "empty" });
    expect(code).toContain("const rows = [];");
    expect(code).toContain("data={rows}");
  });

  it("prints a step the kit cannot read as the number it is", () => {
    expect(rowsLiteral([BROKEN_ROW])).toContain("Number.NaN");
    const steps = stepsOf([BROKEN_ROW], { totalRule: "none", layers: false, valueField: "value" });
    expect(steps[0]?.delta).toBe(0);
  });

  it("keeps the props the kit already assumes out of the code, and prints the other", () => {
    const quiet = printed();
    expect(quiet).not.toContain("orientation=");
    expect(quiet).not.toContain("valueLabels");
    expect(quiet).not.toContain("connectors");
    expect(quiet).not.toContain("cornerRadius");
    expect(quiet).not.toContain("axes");
    expect(quiet).not.toContain("loaderType");
    expect(quiet).not.toContain("hoverDim");
    expect(printed({ orientation: "horizontal" })).toContain('orientation="horizontal"');
    expect(printed({ labels: false })).toContain("valueLabels={false}");
    expect(printed({ connectors: true })).toContain(" connectors");
    expect(printed({ corner: 8 })).toContain("cornerRadius={8}");
    expect(printed({ axes: false })).toContain("axes={false}");
    expect(printed({ hoverDim: "0.35" })).toContain("hoverDim={0.35}");
  });

  it("prints the total rule the reader chose, and only that one", () => {
    expect(printed()).toContain('totalField="isTotal"');
    const predicate = printed({ totalRule: "predicate" });
    expect(predicate).toContain("totalField={(row) => Boolean(");
    expect(predicate).not.toContain('totalField="isTotal"');
    const none = printed({ totalRule: "none" });
    expect(none).not.toContain("totalField");
    expect(totalRuleOf({ ...defaultState(), totalRule: "none" })).toBe("none");
  });

  it("prints the layers only when they were asked for, with the two names the segments wear", () => {
    const quiet = printed();
    expect(quiet).not.toContain("layersField");
    expect(quiet).toContain('valueYField="value"');
    const layered = printed({ rows: "ebitda", layers: true });
    expect(layered).toContain("layersField={(row) => {");
    expect(layered).toContain('{ name: "Core", value: step.core }');
    expect(layered).toContain('{ name: "Incremental", value: step.incr }');
    expect(layered).toContain('valueYField="core"');
    expect(valueFieldOf({ ...defaultState(), rows: "ebitda", layers: true })).toBe("core");
    // With the layers switched off the same rows carry no `value`, and the kit reads zero.
    const bare = stepsOf(fixtureRowsOf("ebitda"), {
      totalRule: "field",
      layers: false,
      valueField: "value",
    });
    expect(bare.every((step) => step.delta === 0)).toBe(true);
  });

  it("prints the trio as an expression and not as a quoted list", () => {
    const code = printed({ colour: "trio" });
    expect(code).toContain(`colors={{ up: "${CALLER_UP}", down: "${CALLER_DOWN}", total: "${CALLER_TOTAL}" }}`);
    expect(code).not.toContain("colors=&quot;");
    expect(code).not.toContain("color=");
  });

  it("prints a colour the kit will not understand, because the caller was allowed to ask", () => {
    const code = printed({ colour: "static" });
    expect(code).toContain(`color="${STATIC_COLOUR}"`);
    expect(code).not.toContain("colors={{");
    expect(printed()).not.toContain(`color="${STATIC_COLOUR}"`);
  });

  it("prints the accessor route as the function it is", () => {
    const code = printed({ colour: "accessor" });
    expect(code).toContain("color={(row) =>");
    expect(code).toContain(ACCESSOR_COLOUR);
    expect(code).not.toContain("colors={{");
  });

  it("prints a figure formatter only when the reader chose one", () => {
    expect(printed()).not.toContain("valueLabelFormat");
    const currency = printed({ labelFormat: "currency" });
    expect(currency).toContain("valueLabelFormat={(delta) =>");
    expect(currency).toContain("$${delta}M");
    const signed = printed({ labelFormat: "signed" });
    expect(signed).toContain("Math.abs(delta)");
    expect(labelFormatOf({ ...defaultState(), labelFormat: "signed" })).toBe("signed");
  });

  it("prints the card's rows only for the caller's own reading", () => {
    expect(printed()).toContain("<Chart.Tooltip />");
    expect(printed()).not.toContain("rows={(item) =>");
    const caller = printed({ cardRows: "caller" });
    expect(caller).toContain("rows={(item) => {");
    expect(caller).toContain('{ label: "Step", value: String(step.name ?? "") }');
    expect(caller).toContain('{ label: "Move", value:');
    // The number the card is handed is the engine's own delta: the descriptor's `yAccessor` points
    // at the running steps, so a caller reading `item.value` gets the move the bar was drawn from
    // — the sum of the layers for a layered step — and not the row's own field.
    expect(caller).toContain("const delta = Number(item.value ?? 0);");
    expect(caller).not.toContain("item.valueMax");
    expect(utilsSource).toContain("steps[i]?.delta ?? 0");
    expect(caller).toContain("as { name?: string }");
    expect(cardRowsOf({ ...defaultState(), cardRows: "caller" })).toBe("caller");
  });

  it("mounts the pointer and the chrome only when they were asked for", () => {
    const quiet = printed();
    expect(quiet).toContain("<Chart.Title");
    expect(quiet).toContain("<Chart.Legend />");
    expect(quiet).toContain("<Chart.Hover />");
    expect(quiet).toContain("<Chart.XAxis");
    expect(quiet).toContain("<Chart.YAxis");
    expect(printed({ title: false })).not.toContain("<Chart.Title");
    expect(printed({ legend: false })).not.toContain("<Chart.Legend");
    expect(printed({ hover: false })).not.toContain("<Chart.Hover");
    expect(printed({ card: false })).not.toContain("<Chart.Tooltip");
    expect(titleOnOf({ ...defaultState(), title: false })).toBe(false);
    expect(hoverOnOf({ ...defaultState(), hover: false })).toBe(false);
    expect(cardOnOf({ ...defaultState(), card: false })).toBe(false);
    expect(legendOnOf({ ...defaultState(), legend: false })).toBe(false);
  });

  it("mounts a second bridge and a bar as children of the same root", () => {
    expect(seriesTags(printed())).toHaveLength(1);
    expect(seriesTags(printed({ guest: true }))).toHaveLength(2);
    const guest = printed({ guestBar: true });
    expect(guest).toContain("<Chart.Bar");
    expect(guest).toContain(`name="${BAR_NAME}"`);
    const both = printed({ guest: true, guestBar: true });
    expect(seriesTags(both)).toHaveLength(2);
    expect(countOf(both, "<Chart.Bar")).toBe(1);
    expect(both.indexOf("<Chart.Bar")).toBeLessThan(both.indexOf("<Chart.Legend"));
    expect(guestOnOf({ ...defaultState(), guest: true })).toBe(true);
    expect(guestBarOnOf({ ...defaultState(), guestBar: true })).toBe(true);
  });

  it("prints the painter that was asked for and not the other", () => {
    expect(printed()).toContain("<Chart.Svg");
    expect(printed()).not.toContain("<Chart.Canvas");
    const canvas = printed({ renderer: "canvas" });
    expect(canvas).toContain("<Chart.Canvas");
    expect(canvas).not.toContain("<Chart.Svg");
    expect(rendererOf({ ...defaultState(), renderer: "canvas" })).toBe("canvas");
    expect(rendererOf({ ...defaultState(), renderer: "nonsense" })).toBe("svg");
  });

  it("prints the loader only with the loading flag, and names its kind", () => {
    expect(printed()).not.toContain("loading");
    expect(printed({ loading: true })).toContain("loading");
    expect(printed({ loading: true })).not.toContain("loaderType");
    expect(printed({ loading: true, loaderType: "spinner" })).toContain('loaderType="spinner"');
    expect(printed({ loaderType: "spinner" })).not.toContain("loaderType");
    expect(loadingOf({ ...defaultState(), loading: true })).toBe(true);
    expect(loaderTypeOf({ ...defaultState(), loaderType: "progress" })).toBe("progress");
    expect(loaderTypeOf({ ...defaultState(), loaderType: "nonsense" })).toBe("skeleton");
  });

  it("prints the height the reader asked for and the one the stage opens on", () => {
    expect(printed()).toContain("height={420}");
    expect(printed({ height: 640 })).toContain("height={640}");
    expect(heightOf({ ...defaultState(), height: 10 })).toBe(10);
    expect(numberField("height").min).toBe(240);
    expect(numberField("height").max).toBe(720);
  });

  it("prints the entrance the reader asked for, and its absence", () => {
    expect(printed()).toContain(
      'animation={{ type: "grow", easing: "easeOutQuart", duration: 900 }}',
    );
    expect(printed({ animate: false })).toContain("animation={false}");
    expect(printed({ animType: "fade" })).toContain('type: "fade"');
    expect(printed({ easing: "linear" })).toContain('easing: "linear"');
    expect(printed({ duration: 2500 })).toContain("duration: 2500");
    expect(animateOf({ ...defaultState(), animate: false })).toBe(false);
    expect(animTypeOf({ ...defaultState(), animType: "fade" })).toBe("fade");
    expect(easingOf({ ...defaultState(), easing: "linear" })).toBe("linear");
    expect(durationOf({ ...defaultState(), duration: 0 })).toBe(0);
  });

  it("prints the clock on the series and says plainly what it does", () => {
    expect(printed()).not.toContain("duration: 2400");
    const guest = printed({ seriesAnimation: true });
    expect(guest).toContain('animation={{ duration: 2400, easing: "linear" }}');
    expect(seriesAnimationOf({ ...defaultState(), seriesAnimation: true })).toBe(true);
    expect(HINT_MOTION.length > 40).toBe(true);
    expect(seriesSource).not.toContain("props.animation");
    expect(stageSource).toContain("seriesAnimationOf(state)");
  });

  it("prints every tag it uses as something the kit actually exports", () => {
    const code = printed({ guest: true, guestBar: true, renderer: "canvas" });
    const tags = [...code.matchAll(/<Chart\.(\w+)/g)].map((m) => m[1]);
    expect(new Set(tags).size > 7).toBe(true);
    for (const tag of new Set(tags)) {
      const declared = barrelSource.includes(`  ${tag},`) || barrelSource.includes(`${tag}: `);
      expect(declared, tag).toBe(true);
    }
    expect(barrelSource).toContain("Waterfall: WaterfallSeries");
  });

  it("prints code whose brackets all close", () => {
    for (const changes of [
      {},
      { rows: "empty" },
      { rows: "ebitda", layers: true },
      { totalRule: "predicate", colour: "accessor", cardRows: "caller" },
    ] as Changes[]) {
      const code = printed(changes);
      expect(countOf(code, "{")).toBe(countOf(code, "}"));
      expect(countOf(code, "[")).toBe(countOf(code, "]"));
      expect(countOf(code, "(")).toBe(countOf(code, ")"));
      expect(code.startsWith('import { Chart } from "@cjlapao/ui-kit";')).toBe(true);
    }
    expect(printed({ rows: "empty" })).toContain("const rows = [];");
    expect(printed()).toContain("const rows = [\n  { name: \"Open ARR\"");
  });

  it("prints no attribute the kit does not declare or read", () => {
    const waterfallProps = membersOf("WaterfallSeriesProps");
    const barProps = membersOf("BarSeriesProps");
    const rootAttrs = membersOf("ChartRootProps");
    const probes: Changes[] = [
      {},
      { rows: "ebitda", layers: true, colour: "trio", labelFormat: "currency" },
      { totalRule: "predicate", loading: true, loaderType: "spinner", guest: true },
      { renderer: "canvas", hoverDim: "0", cardRows: "caller", seriesAnimation: true },
    ];
    for (const changes of probes) {
      const code = printed(changes);
      for (const match of code.matchAll(/<Chart\.Waterfall\b([^>]*)>/gs)) {
        for (const attr of match[1].matchAll(/(\w+)=/g)) {
          expect(waterfallProps.has(attr[1]), attr[1]).toBe(true);
        }
      }
      for (const match of code.matchAll(/<Chart\.Bar\b([^>]*)>/gs)) {
        for (const attr of match[1].matchAll(/(\w+)=/g)) {
          expect(barProps.has(attr[1]), attr[1]).toBe(true);
        }
      }
      for (const match of code.matchAll(/<Chart\.(?:Svg|Canvas)\b([^>]*)>/gs)) {
        for (const attr of match[1].matchAll(/(\w+)=/g)) {
          expect(rootAttrs.has(attr[1]), attr[1]).toBe(true);
        }
      }
    }
  });

  it("keeps the readers and the printer answering the same flags", () => {
    const state = defaultState();
    expect(rowsIdOf(state)).toBe("arr");
    expect(paintedRowsOf(state)).toBe(fixtureRowsOf("arr"));
    expect(bridgeOptionsOf(state)).toEqual({ totalRule: "field", layers: false, valueField: "value" });
    expect(layersReadOf({ ...state, layers: true })).toBe(true);
    expect(printed({ layers: true })).toContain("layersField=");
    expect(connectorsOnOf({ ...state, connectors: true })).toBe(true);
    expect(printed({ connectors: true })).toContain("connectors");
    expect(cornerOf({ ...state, corner: 12 })).toBe(12);
    expect(nameOf(state)).toBe(BRIDGE_NAME);
    expect(printed()).toContain(`name="${BRIDGE_NAME}"`);
    expect(ariaLabelOf({ ...state, ariaLabel: "" })).toBe(STAGE_ARIA_LABEL);
    expect(printed({ ariaLabel: "An eight-step bridge" })).toContain(
      'ariaLabel="An eight-step bridge"',
    );
  });

  it("hands the reader the same words the stage writes beside the chart", () => {
    expect(stageSource).toContain("CHART_TITLE");
    expect(stageSource).toContain("CHART_SUBTITLE");
    expect(printed()).toContain(`title="${CHART_TITLE}"`);
    expect(printed()).toContain(`subtitle="${CHART_SUBTITLE}"`);
    expect(CHART_SUBTITLE.length > 10).toBe(true);
    expect(pageSource).toContain("<WaterfallChartPlayground />");
  });

  it("says something beside every hoisted list, and nothing that cites source", () => {
    const sources = WATERFALL_CONFIG.data ?? [];
    expect(sources.length).toBe(1);
    for (const source of sources) {
      expect(source.label.length > 8).toBe(true);
      expect(source.note).not.toBe(undefined);
      expect(source.note!.length > 8).toBe(true);
      expect(hasCitation(`${source.label} ${source.note}`)).toBe(false);
    }
    for (const comment of printedComments(printed())) {
      expect(hasCitation(comment)).toBe(false);
    }
  });
});

// ── The controls ─────────────────────────────────────────────────────────────

describe("the controls", () => {
  it("groups the levers under four titles a reader can act on", () => {
    expect(WATERFALL_GROUPS.map((group) => group.id).sort()).toEqual([
      "box",
      "bridge",
      "motion",
      "pointer",
    ]);
    for (const group of WATERFALL_GROUPS) {
      expect(group.title.split(" ").length >= 2).toBe(true);
      expect(hasCitation(group.title)).toBe(false);
      expect(WATERFALL_FIELDS.some((field) => field.group === group.id)).toBe(true);
    }
    expect(WATERFALL_GROUPS.filter((group) => group.defaultOpen).length).toBe(2);
  });

  it("keeps every source citation out of everything a reader reads", () => {
    for (const field of WATERFALL_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      expect(field.label.length > 3).toBe(true);
      if (field.kind === "choice") {
        for (const option of field.options ?? []) {
          expect(hasCitation(option.label), `${field.id}/${option.value}`).toBe(false);
          expect(option.label.length > 0).toBe(true);
        }
      }
      if (field.kind === "text" && field.placeholder !== undefined) {
        expect(hasCitation(field.placeholder), field.id).toBe(false);
      }
    }
    for (const hint of allHints()) expect(hasCitation(hint)).toBe(false);
    for (const seed of stageSeeds()) expect(hasCitation(seed)).toBe(false);
    for (const source of [playgroundSource, fixtureSource, stageSource]) {
      for (const literal of literals(source)) {
        // Quoted source code is not reader-facing prose; skip anything that reads as code.
        const prose = literal.length > 40 && !literal.includes("${") &&
          !/[{}=<]/.test(literal) && !literal.includes("=>");
        if (prose) {
          expect(hasCitation(literal), literal.slice(0, 60)).toBe(false);
        }
      }
    }
  });

  it("offers every row set the fixture holds, and no others", () => {
    const options = choiceField("rows").options ?? [];
    expect(options.map((option) => option.value)).toEqual([...ROW_SET_IDS]);
    for (const option of options) {
      expect(option.label).toBe(ROW_SET_LABELS[option.value]);
      expect(option.label.length > 3).toBe(true);
    }
    expect(ROW_SETS.length > 8).toBe(true);
  });

  it("gives the Code view and the stage the same rows to choose from", () => {
    for (const id of ROW_SET_IDS) {
      expect(paintedRowsOf({ ...defaultState(), rows: id })).toBe(fixtureRowsOf(id));
      expect(printed({ rows: id })).toContain("const rows = [");
    }
    expect(paintedRowsOf({ ...defaultState(), rows: "carbon" })).toBe(fixtureRowsOf("carbon"));
  });

  it("holds the sets that make their claims, and proves them", () => {
    const byId = (id: string) => ROW_SETS.find((set) => set.id === id);
    expect(byId("arr")?.rows.filter((row) => row.isTotal === true)).toHaveLength(2);
    expect(byId("one")?.rows).toHaveLength(1);
    expect(byId("empty")?.rows).toHaveLength(0);
    expect(byId("zero")?.rows.every((row) => row.value === 0)).toBe(true);
    expect(byId("ebitda")?.layered).toBe(true);
    expect(byId("ebitda")?.rows.every((row) => row.value === undefined)).toBe(true);
    expect(byId("carbon")?.rows.some((row) => typeof row.color === "string")).toBe(true);
    const falsy = byId("falsy")?.rows ?? [];
    expect(falsy.some((row) => row.isTotal === "false")).toBe(true);
    expect(falsy.some((row) => row.isTotal === 0)).toBe(true);
    const steps = stepsOf(falsy, { totalRule: "field", layers: false, valueField: "value" });
    expect(steps[0]?.total).toBe(true);
    expect(steps[2]?.total).toBe(false);
    expect(steps[3]?.total).toBe(true);
    for (const set of ROW_SETS) expect(set.note.length > 8).toBe(true);
  });

  it("keeps the four-option ceiling off the choices a segment control cannot hold", () => {
    for (const field of WATERFALL_FIELDS.filter((each) => each.kind === "choice")) {
      const options = field.options ?? [];
      expect(options.length > 1).toBe(true);
      if (options.length > 4) expect(field.control, field.id).toBe("select");
    }
    expect(choiceField("rows").control).toBe("select");
    expect(choiceField("hoverDim").control).toBe("select");
  });

  it("holds every number inside the range it was given", () => {
    for (const id of ["corner", "height", "duration"] as const) {
      const field = numberField(id);
      const value = field.default;
      expect(typeof value).toBe("number");
      expect(field.min).not.toBe(undefined);
      expect(field.max).not.toBe(undefined);
      expect(value >= (field.min ?? -Infinity)).toBe(true);
      expect(value <= (field.max ?? Infinity)).toBe(true);
      expect(field.step).not.toBe(undefined);
      // A number field prints itself as an expression; `valueType` belongs to the text choices.
      expect("valueType" in field).toBe(false);
    }
    expect(choiceField("hoverDim").valueType).toBe("number");
  });

  it("keeps the kit's own answer off the code by naming it as the documented default", () => {
    expect(choiceField("orientation").docDefault).toBe("vertical");
    expect(toggleField("labels").docDefault).toBe(true);
    expect(toggleField("connectors").docDefault).toBe(false);
    expect(choiceField("hoverDim").docDefault).toBe("1");
    expect(choiceField("loaderType").docDefault).toBe("skeleton");
    expect(numberField("height").docDefault).toBe(400);
    expect(numberField("corner").default).toBe(0);
  });

  it("falls back to the kit's own answer for nonsense from a control", () => {
    const state = defaultState();
    expect(totalRuleOf({ ...state, totalRule: 7 })).toBe("field");
    expect(orientationOf({ ...state, orientation: "sideways" })).toBe("vertical");
    expect(colourModeOf({ ...state, colour: "rainbow" })).toBe("kit");
    expect(labelFormatOf({ ...state, labelFormat: "roman" })).toBe("kit");
    expect(cardRowsOf({ ...state, cardRows: 1 })).toBe("kit");
    expect(hoverDimOf({ ...state, hoverDim: "no" })).toBe(1);
    expect(hoverDimOf({ ...state, hoverDim: "0.35" })).toBe(0.35);
    expect(animTypeOf({ ...state, animType: 3 })).toBe("grow");
    expect(cornerOf({ ...state, corner: "round" })).toBe(0);
  });

  it("makes every lever move the printed code", () => {
    const quiet = printed();
    const probes: Record<string, Changes> = {
      rows: { rows: "carbon" },
      totalRule: { totalRule: "none" },
      layers: { rows: "ebitda", layers: true },
      colour: { colour: "trio" },
      labelFormat: { labelFormat: "currency" },
      guest: { guest: true },
      guestBar: { guestBar: true },
      hover: { hover: false },
      card: { card: false },
      cardRows: { cardRows: "caller" },
      legend: { legend: false },
      renderer: { renderer: "canvas" },
      title: { title: false },
      animate: { animate: false },
      animType: { animType: "fade" },
      easing: { easing: "linear" },
      duration: { duration: 2500 },
      seriesAnimation: { seriesAnimation: true },
    };
    expect(new Set(WATERFALL_LEVER_IDS).size).toBe(Object.keys(probes).length);
    expect([...new Set(WATERFALL_LEVER_IDS)].sort()).toEqual(Object.keys(probes).sort());
    const boundIds = WATERFALL_FIELDS.filter((field) => field.prop !== null).map((field) => field.id);
    expect(WATERFALL_LEVER_IDS.filter((id) => boundIds.includes(id))).toEqual([]);
    expect(WATERFALL_LEVER_IDS.length + boundIds.length).toBe(WATERFALL_FIELDS.length);
    for (const id of WATERFALL_LEVER_IDS) {
      const probe = probes[id];
      expect(probe, id).not.toBe(undefined);
      expect(printed(probe), id).not.toBe(quiet);
    }
  });

  it("holds the prop-carrying fields to one attribute each", () => {
    const bound = WATERFALL_FIELDS.filter((field) => field.prop !== null);
    expect(bound.map((field) => String(field.prop)).sort()).toEqual(
      [
        "ariaLabel",
        "axes",
        "connectors",
        "cornerRadius",
        "height",
        "hoverDim",
        "loading",
        "loaderType",
        "name",
        "orientation",
        "valueLabels",
      ].sort(),
    );
    for (const field of bound) {
      expect(typeof field.prop).toBe("string");
      expect(String(field.prop).length > 1).toBe(true);
    }
    expect(bound.length).toBe(11);
    expect(WATERFALL_FIELD_IDS.length).toBe(WATERFALL_FIELDS.length);
    expect(new Set(WATERFALL_FIELD_IDS).size).toBe(WATERFALL_FIELDS.length);
  });

  it("moves the replay key with everything that redraws and nothing that is only painted", () => {
    const state = defaultState();
    const before = replayKeyOf(state);
    const probes: Record<string, Changes> = {
      rows: { rows: "carbon" },
      totalRule: { totalRule: "none" },
      layers: { layers: true },
      orientation: { orientation: "horizontal" },
      colour: { colour: "trio" },
      name: { name: "Renewals only" },
      labels: { labels: false },
      labelFormat: { labelFormat: "currency" },
      connectors: { connectors: true },
      corner: { corner: 6 },
      guest: { guest: true },
      guestBar: { guestBar: true },
      hover: { hover: false },
      card: { card: false },
      cardRows: { cardRows: "caller" },
      legend: { legend: false },
      hoverDim: { hoverDim: "0.35" },
      renderer: { renderer: "canvas" },
      height: { height: 440 },
      axes: { axes: false },
      title: { title: false },
      ariaLabel: { ariaLabel: "A bridge with a name" },
      loading: { loading: true },
      loaderType: { loaderType: "spinner" },
      animate: { animate: false },
      animType: { animType: "fade" },
      easing: { easing: "linear" },
      duration: { duration: 2500 },
      seriesAnimation: { seriesAnimation: true },
    };
    expect(Object.keys(probes).sort()).toEqual([...WATERFALL_FIELD_IDS].sort());
    for (const id of Object.keys(probes)) {
      // The two words the kit paints into text are left out of the key on purpose.
      if (id === "name" || id === "ariaLabel") {
        expect(replayKeyOf({ ...state, ...probes[id] }), id).toBe(before);
      } else {
        expect(replayKeyOf({ ...state, ...probes[id] }), id).not.toBe(before);
      }
    }
    expect(replayKeyOf(state)).toBe(before);
  });

  it("keeps a word the kit paints unchanged out of the thing that remounts it", () => {
    const state = defaultState();
    const key = replayKeyOf(state);
    expect(replayKeyOf({ ...state, name: "Renewals only" })).toBe(key);
    expect(replayKeyOf({ ...state, ariaLabel: "A bridge with a name" })).toBe(key);
    expect(stageSource).toContain("key={replayKeyOf(state)}");
  });

  it("keeps the readers answering the same control the printer reads", () => {
    const state = defaultState();
    const pairs: [string, (state: PlaygroundState) => unknown, Changes][] = [
      ["orientation", orientationOf, { orientation: "horizontal" }],
      ["colour", colourModeOf, { colour: "accessor" }],
      ["connectors", connectorsOnOf, { connectors: true }],
      ["corner", cornerOf, { corner: 9 }],
      ["hoverDim", hoverDimOf, { hoverDim: "0" }],
      ["axes", axesOnOf, { axes: false }],
      ["title", titleOnOf, { title: false }],
      ["cardRows", cardRowsOf, { cardRows: "caller" }],
      ["renderer", rendererOf, { renderer: "canvas" }],
      ["loading", loadingOf, { loading: true }],
      ["animate", animateOf, { animate: false }],
    ];
    for (const [id, reader, change] of pairs) {
      expect(reader({ ...state, ...change }), id).not.toBe(reader(state));
    }
  });

  it("keeps the stage's own sentences in the file the page mounts", () => {
    expect(stageSource).toContain("PANEL_HINT_ATTR");
    expect(stageSource).toContain("HINT_LEAD");
    expect(stageSource).toContain("HINT_SECOND");
    expect(stageSource).toContain("HINT_LOADER");
    expect(stageSource).toContain("HINT_AXES_OFF");
    expect(stageSeeds().length >= 9).toBe(true);
    for (const seed of stageSeeds()) expect(seed.length > 8).toBe(true);
  });
});

// ── The prop tables ──────────────────────────────────────────────────────────

describe("the prop tables", () => {
  const rowNames = (rows: { name: string }[]): string[] =>
    rows.flatMap((row) => row.name.split(" · ").flatMap((part) => part.split(" / ")).map((p) => p.trim()));

  it("declares exactly the members of WaterfallSeriesProps", () => {
    const declared = membersOf("WaterfallSeriesProps");
    const listed = rowNames(WATERFALL_SERIES_TABLE);
    expect(listed.sort()).toEqual([...declared].sort());
    expect(listed.length).toBe(15);
  });

  it("keeps the root rows and the feature rows inside the interfaces they claim", () => {
    const rootProps = membersOf("ChartRootProps");
    for (const name of rowNames(WATERFALL_ROOT_TABLE)) {
      expect(rootProps.has(name), name).toBe(true);
    }
    const legendProps = membersOf("LegendProps");
    const tooltipProps = membersOf("TooltipProps");
    const xAxisProps = membersOf("XAxisProps");
    const yAxisProps = membersOf("YAxisProps");
    for (const row of WATERFALL_FEATURE_TABLE) {
      const [tag, member] = row.name.split(" · ");
      expect(["Chart.Legend", "Chart.Tooltip", "Chart.Hover", "Chart.XAxis", "Chart.YAxis"]).toContain(tag);
      if (member === undefined) continue;
      const pool =
        tag === "Chart.Legend"
          ? legendProps
          : tag === "Chart.Tooltip"
            ? tooltipProps
            : tag === "Chart.XAxis"
              ? xAxisProps
              : yAxisProps;
      expect(pool.has(member), row.name).toBe(true);
    }
  });

  it("splits compound rows and keeps the shapes out of the names", () => {
    for (const table of [WATERFALL_ROOT_TABLE, WATERFALL_SERIES_TABLE, WATERFALL_FEATURE_TABLE]) {
      for (const row of table) {
        expect(row.name.includes("()")).toBe(false);
        expect(row.type.length > 1).toBe(true);
        expect(typeof row.description).toBe("string");
        expect((row.description as string).length > 20).toBe(true);
        expect(hasCitation(`${row.name} ${row.type} ${row.description}`)).toBe(false);
      }
    }
    for (const row of WATERFALL_ROOT_TABLE) {
      if (row.default !== undefined) expect(row.default.length > 0).toBe(true);
    }
  });

  it("documents the defaults as the kit applies them, not as the comments leave them", () => {
    const byName = new Map(WATERFALL_SERIES_TABLE.map((row) => [row.name, row]));
    expect(byName.get("orientation")?.default).toBe("'vertical'");
    expect(byName.get("valueLabels")?.default).toBe("true");
    expect(byName.get("categoryXField")?.default).toBe('"category"');
    expect(byName.get("valueYField")?.default).toBe('"value"');
    // The two the interface documents with no default at all:
    expect(byName.get("connectors")?.default).toBe("false");
    expect(utilsSource).toContain("waterfallConnectors: wp.connectors ?? false");
    expect(byName.get("cornerRadius")?.default).toBe("0");
    expect(utilsSource).toContain("waterfallCornerRadius: wp.cornerRadius,");
    expect(seriesSource).toContain("d?.waterfallCornerRadius ?? 0");
    // Where the code has no answer, the table says so instead of inventing one.
    expect(byName.get("totalField")?.default).toBe(undefined);
    expect(byName.get("layersField")?.default).toBe(undefined);
    expect(byName.get("color")?.default).toBe(undefined);
    expect(byName.get("animation")?.default).toBe(undefined);
  });

  it("tells the truth about the colour the string never delivers", () => {
    const colour = WATERFALL_SERIES_TABLE.find((row) => row.name === "color");
    expect(colour).not.toBe(undefined);
    const description = String(colour?.description);
    expect(description).toContain("string");
    expect(description).toContain("never reaches a bar");
    expect(seriesSource).toContain("d.waterfallColorAccessor");
    expect(utilsSource).toContain('color: typeof wp.color === "function" ? undefined : wp.color');
    expect(description).toContain("legend");
  });

  it("tells the truth about the clock nobody on the series reads", () => {
    const animation = WATERFALL_SERIES_TABLE.find((row) => row.name === "animation");
    expect(String(animation?.description).toLowerCase()).toContain("nobody");
    expect(seriesSource).not.toContain("props.animation");
    const series = WATERFALL_SERIES_TABLE.find((row) => row.name === "id");
    expect(String(series?.description)).toContain("series-0");
    expect(utilsSource).toContain("`series-${index}`");
  });

  it("hands the entrance to each painted node as an attribute, and half of it to the connector", () => {
    // The stage measures the entrance off the nodes themselves rather than off the group, so these
    // lines are what every sentence about an arriving bar or a half-struck connector rests on.
    expect(seriesSource).toContain("opacity={entranceOp}");
    expect(seriesSource).toContain("opacity={entranceOp * 0.5}");
    expect(fixtureSource).toContain('node.getAttribute("opacity")');
  });

  it("paints a group under the descriptor's id, which is why two of them can wear one", () => {
    const barSource = chartFile("react/series/BarSeries.tsx");
    expect(barSource).toContain("seriesId = d.id");
    expect(utilsSource).toContain("(p.id as string | undefined) ?? `series-${index}`");
    // The guest bar is handed the very rows the bridge is drawn from, which is the reading the
    // stage reports: one box, two painted groups, and one name to hide them by.
    expect(stageSource).toContain("<Chart.Bar");
    expect(stageSource).toContain("data={rows}");
    expect(stageSource).toContain("name={BAR_NAME}");
  });

  it("keeps the three tables three, and each one titled on the page", () => {
    expect(WATERFALL_ROOT_TABLE.length).toBe(6);
    expect(WATERFALL_SERIES_TABLE.length).toBe(15);
    expect(WATERFALL_FEATURE_TABLE.length).toBe(6);
    expect(pageSource).toContain('title="Chart.Svg / Chart.Canvas"');
    expect(pageSource).toContain('title="Chart.Waterfall"');
    expect(pageSource).toContain("props={WATERFALL_ROOT_TABLE}");
    expect(pageSource).toContain("props={WATERFALL_SERIES_TABLE}");
    expect(pageSource).toContain("props={WATERFALL_FEATURE_TABLE}");
  });
});

// ── The excerpts ─────────────────────────────────────────────────────────────

describe("the excerpts", () => {
  const all = [...WATERFALL_SERIES_EXCERPTS, ...WATERFALL_ENGINE_EXCERPTS, ...WATERFALL_ROOT_EXCERPTS];

  it("quotes at least eleven stretches of the kit", () => {
    expect(all.length >= 11).toBe(true);
    expect(WATERFALL_ENGINE_EXCERPTS.length >= 3).toBe(true);
    expect(WATERFALL_ROOT_EXCERPTS.length >= 3).toBe(true);
  });

  it("names a real file and a real stretch for every one", () => {
    for (const excerpt of all) {
      expect(excerpt.filename.startsWith("react/src/components/chart/")).toBe(true);
      expect(excerpt.from).toContain(excerpt.filename);
      const relative = excerpt.filename.replace(/^react\/src\/components\/chart\//, "");
      const text = chartFile(relative);
      const body = excerpt.code.split("\n");
      expect(body.length >= 3).toBe(true);
      for (const line of body) {
        expect(line.startsWith("  ")).toBe(true);
        const trimmed = line.slice(2);
        if (trimmed.length === 0) continue;
        const needle = trimmed.split("…")[0].trim();
        if (needle.length < 3) continue;
        expect(text.includes(needle), `${excerpt.filename}: ${needle}`).toBe(true);
      }
    }
  });

  it("quotes the arithmetic the page leans on, in the words the kit uses", () => {
    const engine = WATERFALL_ENGINE_EXCERPTS.map((excerpt) => excerpt.code).join("\n");
    expect(engine).toContain("let running = 0;");
    expect(engine).toContain("running = hi;");
    expect(engine).toContain("hi = running + d;");
    expect(engine).toContain("spans: steps.map((s) => [s.lo, s.hi])");
    expect(engine).toContain("feed the spans (and the zero baseline) into the domain");
    const series = WATERFALL_SERIES_EXCERPTS.map((excerpt) => excerpt.code).join("\n");
    expect(series).toContain("yAccessor: (_item, i) => steps[i]?.delta ?? 0");
    expect(series).toContain("waterfallCornerRadius: wp.cornerRadius,");
    const root = WATERFALL_ROOT_EXCERPTS.map((excerpt) => excerpt.code).join("\n");
    expect(root).toContain("value: v as number,");
    expect(root).toContain("if (bestCat === null || bestDist > bandY.bandWidth) return null;");
  });

  it("keeps the palette the kit resolves, rather than one the page invented", () => {
    const declared = themeSource.match(/DEFAULT_SERIES_PALETTE[^=]*=\s*\[([\s\S]*?)\]/);
    expect(declared).not.toBe(null);
    const kit = [...(declared?.[1].matchAll(/"#([0-9a-f]{6})"/gi) ?? [])].map((m) => `#${m[1]}`);
    expect(PALETTE).toEqual(kit);
    expect(PALETTE.length).toBe(8);
  });
});

// ── The keyboard ─────────────────────────────────────────────────────────────

describe("the keyboard", () => {
  it("offers three rows, each with keys and an action", () => {
    expect(WATERFALL_KEYBOARD.length).toBe(3);
    for (const binding of WATERFALL_KEYBOARD) {
      expect(binding.keys.length > 0).toBe(true);
      for (const key of binding.keys) expect(key.length > 0).toBe(true);
      expect(binding.action.length > 8).toBe(true);
      expect(hasCitation(binding.action)).toBe(false);
    }
    expect(WATERFALL_KEYBOARD.map((binding) => binding.keys[0])).toEqual(["Tab", "Enter", "Space"]);
    expect(pageSource).toContain("<KeyboardSupportTable bindings={WATERFALL_KEYBOARD} />");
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
    expect(flat(pageSource)).toContain("no key handler at all");
    expect(flat(pageSource)).toContain("three rows and all three of them belong to one button");
    expect(legendSource).toContain('type="button"');
    expect(legendSource).toContain("aria-pressed");
    expect(hoverSource).not.toContain("tabIndex");
  });
});

// ── The words ────────────────────────────────────────────────────────────────

describe("the words", () => {
  it("finds no translation anywhere under the chart directory", () => {
    const sources = chartSources();
    expect(sources.length > 20).toBe(true);
    for (const { file, text } of sources) {
      const translated = text.match(
        /useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./,
      );
      expect(translated, file).toBe(null);
    }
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

  it("holds no key a bridge could ask for", () => {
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
    const names = new Set(keys);
    for (const word of ["waterfall", "bridge", "step", "connector", "total", "running"]) {
      expect(names.has(word), word).toBe(false);
    }
    for (const catalogue of [
      read("../../../../../../common/i18n/builtIn/en.ts"),
      read("../../../../../../common/i18n/builtIn/de.ts"),
    ]) {
      expect(/waterfall|bridge/i.test(catalogue)).toBe(false);
    }
  });

  it("shows that the English-only strings are typed, not looked up", () => {
    const catalogue = JSON.stringify(EN_KIT_CATALOG);
    for (const line of WATERFALL_NEVER_IN_CATALOG) {
      expect(catalogue).not.toContain(`"${line}"`);
    }
    expect(catalogue).toContain(EMPTY_TEXT);
    expect(chartRootSource).toContain(`\n            ${EMPTY_TEXT}\n`);
    for (const line of WATERFALL_ENGLISH_ONLY) expect(hasCitation(line)).toBe(false);
    expect(WATERFALL_ENGLISH_ONLY.length).toBe(3);
    for (const line of WATERFALL_TRANSLATED_BY_CALLER) expect(hasCitation(line)).toBe(false);
    expect(WATERFALL_TRANSLATED_BY_CALLER.length).toBe(4);
  });

  it("proves the two figures the page says the kit writes itself", () => {
    expect(defaultLabelOf(448)).toBe("+448");
    expect(defaultLabelOf(-3.4)).toBe("-3.40");
    expect(defaultLabelOf(0)).toBe("0");
    expect(seriesSource).toContain('v > 0 ? "+" : ""');
    expect(seriesSource).toContain("toFixed(2)");
    expect(WATERFALL_ENGLISH_ONLY.some((line) => line.includes("plus sign"))).toBe(true);
  });

  it("says so on the page, with the strings the page prints", () => {
    expect(pageSource).toContain("WATERFALL_TRANSLATED_BY_CALLER");
    expect(pageSource).toContain("WATERFALL_ENGLISH_ONLY");
    expect(pageSource).toContain("WATERFALL_NEVER_IN_CATALOG");
    expect(pageSource).toContain("{SPINNER_LOADING_KEY}");
    expect(pageSource).toContain("{SPINNER_LOADING_EN}");
    expect(pageSource).toContain("{SPINNER_LOADING_DE}");
    expect(flat(pageSource)).toContain("does not respond to it");
  });

  it("keeps the four shipped examples telling the truth about what they mount", () => {
    expect(arrSource).toContain("connectors");
    expect(arrSource).toContain("cornerRadius={4}");
    expect(arrSource).toContain('totalField="isTotal"');
    expect(carbonSource).toContain('orientation="horizontal"');
    expect(carbonSource).toContain('color={(r) => (r as { color?: string }).color ?? "#fb7185"}');
    expect(ebitdaSource).toContain("layersField=");
    expect(euSource).toContain("KIND_COLORS");
    expect(EMPTY_TEXT.length > 0).toBe(true);
    expect(dataSource).toContain("waterfallArr");
  });
});

// ── The arithmetic the page leans on ─────────────────────────────────────────

describe("the bridge the mirror computes", () => {
  const arr = fixtureRowsOf("arr");
  const steps = stepsOf(arr, { totalRule: "field", layers: false, valueField: "value" });

  it("accumulates in data order and resets only at the named totals", () => {
    expect(steps.map((step) => step.running)).toEqual([420, 482, 516, 544, 500, 478, 448, 448]);
    expect(steps[0]?.lo).toBe(0);
    expect(steps[1]?.lo).toBe(420);
    expect(steps[1]?.hi).toBe(482);
    expect(steps[7]?.total).toBe(true);
    expect(steps[7]?.lo).toBe(0);
    expect(steps[7]?.hi).toBe(448);
  });

  it("makes the first step float once nothing is named", () => {
    const floats = stepsOf(arr, { totalRule: "none", layers: false, valueField: "value" });
    expect(floats[0]?.lo).toBe(0);
    expect(floats[0]?.hi).toBe(420);
    expect(floats[0]?.total).toBe(false);
    expect(floats[7]?.lo).not.toBe(0);
  });

  it("routes colour by the three roles and nothing else", () => {
    const kinds = kindsOf(steps);
    expect(kinds[0]).toBe("total");
    expect(kinds[1]).toBe("up");
    expect(kinds[4]).toBe("down");
    expect(barColourOf("up", "kit", { name: "Expansion" })).toBe(DEFAULT_UP);
    expect(barColourOf("down", "kit", { name: "Churn" })).toBe(DEFAULT_DOWN);
    expect(barColourOf("total", "kit", { name: "Open ARR" })).toBe(DEFAULT_TOTAL);
    expect(barColourOf("up", "trio", { name: "Expansion" })).toBe(CALLER_UP);
    expect(barColourOf("total", "trio", { name: "Open ARR" })).toBe(CALLER_TOTAL);
    expect(barColourOf("up", "accessor", { name: "Expansion", color: "#123456" })).toBe("#123456");
    expect(barColourOf("up", "static", { name: "Expansion" })).toBe(DEFAULT_UP);
  });

  it("leaves the connectors at the settled running total", () => {
    expect(runningLevelOf(steps, 0)).toBe(420);
    expect(runningLevelOf(steps, 1)).toBe(482);
    expect(runningLevelOf(steps, steps.length - 1)).toBe(448);
    expect(CONNECTOR_DASH).toBe("3 3");
    expect(seriesSource).toContain('"3 3"');
  });
});
