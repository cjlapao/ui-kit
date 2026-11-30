import { readdirSync, readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { Chart } from "@cjlapao/ui-kit";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState } from "../../shared/playground/schema";
import { ComboChartPlayground } from "./ComboChartPlayground";
import { COMBO_KEYBOARD } from "./ComboChartPage";
import { DE_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/de";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  COMBO_CONFIG,
  COMBO_FIELDS,
  COMBO_FIELD_IDS,
  COMBO_GROUPS,
  COMBO_LEVER_IDS,
  comboCode,
} from "./comboPlayground";
import {
  CARD_REPORT_ATTR,
  CARD_SELECTOR,
  cardOf,
  CATEGORY_REPORT_ATTR,
  CHART_ARIA,
  CHART_TITLE,
  chipsOf,
  COMBO_FILENAME,
  COMBO_RECIPE_IDS,
  CROSSHAIR_SELECTOR,
  SPINNER_LOADING_DE,
  SPINNER_LOADING_EN,
  DIM_REPORT_ATTR,
  ENTRANCE_REPORT_ATTR,
  GAP_INDEX,
  KIT_DURATION,
  HINT_LEAD,
  HOVER_RECT_SELECTOR,
  KIT_TICK_COUNT,
  LEGEND_BUTTON_SELECTOR,
  LEGEND_REPORT_ATTR,
  MARK_REPORT_ATTR,
  MONTHS,
  PANEL_HINT_ATTR,
  PLOT_REPORT_ATTR,
  PLOT_SELECTOR,
  SCALE_REPORT_ATTR,
  SKELETON_SELECTOR,
  STAGE_ATTR,
  PALETTE_FIRST,
  PALETTE_SECOND,
  barRectsOf,
  lineVerticesOf,
  groupOpacityOf,
  seriesGroupsOf,
  seriesIdsOf,
  type ComboRow,
} from "./comboFixture";

/**
 * Guards for the Combo stage.
 *
 * Every assertion is about what the kit painted in jsdom, read through the same scrapers the stage
 * reads through: the `g[data-chart-series]` groups in declaration order, the `<rect>`s and `<path>`s
 * inside them, the text the three axis groups carry, the chip buttons outside the image and the card
 * the pointer raises. Nothing here is typed in from a model of what a combo looks like — a column's
 * box comes out of its own attributes, a vertex out of the `d` of the stroked path, a chip's colour
 * out of its swatch's `fill`.
 *
 * The stage's own sentences are the second witness: each report span quotes the document back, so the
 * tests read those sentences too and a claim the page makes has to survive the same reading.
 *
 * jsdom shapes the rest. There is no layout, so the plot keeps the kit's own fallback width and only
 * its height moves; a pointer is put on the plot by handing the image a rectangle; and the entrance
 * runs on a clock jsdom does not advance between `act()` calls, so nearly every test starts from
 * `still()`, which asks the kit for `animation={false}` first.
 */

afterEach(cleanup);

beforeAll(() => {
  globalThis.Path2D = class {
    constructor(public d?: string) {}
  } as unknown as typeof Path2D;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    new Proxy(
      {},
      {
        get: (_target, prop) =>
          prop === "measureText"
            ? () => ({ width: 10 })
            : prop === "createLinearGradient"
              ? () => ({ addColorStop: () => {} })
              : () => {},
        set: () => true,
      },
    ) as unknown as CanvasRenderingContext2D,
  );
  const error = console.error;
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const text = String(args[0] ?? "");
    if (text.includes("series-") || text.includes("render method")) return;
    error(...args);
  });
});

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 30));
    });
  }
};

/** The panel keeps groups collapsed, so opening means clicking until the last control arrives. */
const open = async (changes: Record<string, string | number | boolean> = {}): Promise<View> => {
  const view = render(<ComboChartPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "ariaLabel")) break;
  }
  for (const [id, value] of Object.entries(changes)) {
    if (typeof value === "boolean") flip(view, id);
    else if (typeof value === "number") typeInto(view, id, String(value));
    else if (COMBO_FIELDS.find((field) => field.id === id)?.kind === "text") {
      typeInto(view, id, value);
    } else choose(view, id, value);
  }
  await settle();
  return view;
};

/** The stage with the kit's own `animation={false}` switched off: the way to measure anything. */
const still = async (changes: Record<string, string | number | boolean> = {}): Promise<View> => {
  const view = await open({ ...changes, animate: false });
  return view;
};

// ── Pieces of the stage ──────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const flat = (value: string): string => value.replace(/\s+/g, " ").trim();

/** A short list of rows in the fixture's own shape, for the mounts that skip the playground. */
const rowsOf = (count: number): ComboRow[] =>
  MONTHS.slice(0, count).map((month, index) => ({
    category: month,
    revenue: 100 + index * 10,
    budget: 120 + index * 5,
  }));

const plot = (view: View): Element | null => stage(view).querySelector(PLOT_SELECTOR);

const report = (view: View, attribute: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no report under ${attribute}`);
  return flat(node.textContent ?? "");
};

const plotReport = (view: View): string => report(view, PLOT_REPORT_ATTR);
const categoryReport = (view: View): string => report(view, CATEGORY_REPORT_ATTR);
const scaleReport = (view: View): string => report(view, SCALE_REPORT_ATTR);
const markReport = (view: View): string => report(view, MARK_REPORT_ATTR);
const cardReport = (view: View): string => report(view, CARD_REPORT_ATTR);
const legendReport = (view: View): string => report(view, LEGEND_REPORT_ATTR);
const dimReport = (view: View): string => report(view, DIM_REPORT_ATTR);
const entranceReport = (view: View): string => report(view, ENTRANCE_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return flat(node.textContent ?? "");
};

const groups = (view: View): Element[] => seriesGroupsOf(stage(view));

const ids = (view: View): string[] => seriesIdsOf(stage(view));

const chips = (view: View) => chipsOf(stage(view));

const chipButtons = (view: View): HTMLButtonElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLButtonElement>(LEGEND_BUTTON_SELECTOR));

const hoverRect = (view: View): Element | null => stage(view).querySelector(HOVER_RECT_SELECTOR);

const card = (view: View): Element | null =>
  stage(view).querySelector("[data-chart-feature='tooltip']");

/** The same card, taken apart: the heading it was given and one row per series that answered. */
const parsedCard = (view: View) => cardOf(stage(view));

const crosshair = (view: View): Element | null => stage(view).querySelector(CROSSHAIR_SELECTOR);

const attribute = (node: Element | null | undefined, name: string): string =>
  node?.getAttribute(name) ?? "";

/**
 * Put the pointer at an x of the kit's own space. The image is handed a rectangle first, because the
 * root measures the pointer against it and jsdom gives every element a zero one.
 */
const aimAt = async (view: View, x: number, atY?: number): Promise<void> => {
  const node = plot(view);
  const rect = hoverRect(view);
  if (!node || !rect) throw new Error("nothing to catch the pointer");
  Object.defineProperty(node, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      width: 800,
      height: 440,
      right: 800,
      bottom: 440,
      x: 0,
      y: 0,
    }),
  });
  const box = rect.getBoundingClientRect();
  // The root measures the pointer against the image and drops anything outside the plot area, so the
  // vertical is taken from the hover layer's own box rather than from the top of the drawing.
  const layerY = Number(rect.getAttribute("y") ?? 0);
  const layerH = Number(rect.getAttribute("height") ?? 100);
  const y = atY ?? layerY + layerH / 2;
  await act(async () => {
    rect.dispatchEvent(
      new window.PointerEvent("pointermove", {
        bubbles: true,
        pointerId: 5,
        pointerType: "mouse",
        button: 0,
        clientX: box.left + x,
        clientY: box.top + y,
      }),
    );
    await new Promise((done) => setTimeout(done, 20));
  });
  await settle(1);
};

/** Hover the middle of the first column, wherever the kit put it. */
const aimAtFirstColumn = async (view: View): Promise<number> => {
  const rects = barRectsOf(groups(view)[0] ?? null);
  const first = rects[0];
  if (!first) throw new Error("no column to hover");
  const centre = first.x + first.width / 2;
  await aimAt(view, centre);
  return centre;
};

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = COMBO_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const candidate = node.parentElement;
    if (candidate) seen.add(candidate);
  }
  return Array.from(seen);
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const candidate = labelBoxes(view, fieldOf(id).label).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!candidate) throw new Error(`no control labelled "${fieldOf(id).label}"`);
  return candidate;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  const option =
    field.kind === "choice" ? field.options.find((each) => each.value === wanted) : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted || (each.textContent ?? "").trim() === option.label,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, { target: { value: found.getAttribute("value") ?? wanted } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id);
  const toggle =
    node.querySelector<HTMLElement>('[role="switch"]') ??
    node.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    // The kit's own `Input` leaves the attribute off unless it wants a spinner, so a word field is a
    // bare `<input>` in the document — matching only the typed variants makes them untypeable.
    "input[type='number'], input[type='text'], input:not([type])",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

const defaultOf = (id: string): string | number | boolean => {
  const value = fieldOf(id).default;
  if (value === undefined) throw new Error(`"${id}" has no default`);
  return value;
};

// ── What the kit really says, read at run time ───────────────────────────────

/** The repository root, resolved from this file rather than from the runner's directory. */
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../../../");

const repoFile = (relative: string): string => readFileSync(resolve(REPO, relative), "utf8");

const CHART_DIR = resolve(REPO, "react/src/components/chart");

/** Every non-test source file under the chart directory, with its path. */
function chartSources(): { path: string; body: string }[] {
  // Walked rather than listed, so the scan cannot quietly shrink when a file is renamed or added.
  const out: { path: string; body: string }[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.tsx?$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name)) {
        out.push({ path: relative(REPO, full), body: readFileSync(full, "utf8") });
      }
    }
  };
  walk(CHART_DIR);
  expect(out.length).toBeGreaterThan(20);
  return out;
}

const PROPS_SOURCE = repoFile("react/src/components/chart/react/props.ts");

/** The declared keys of one interface in `props.ts`. */
function interfaceKeys(name: string): string[] {
  const start = PROPS_SOURCE.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`props.ts declares no interface ${name}`);
  const open = PROPS_SOURCE.indexOf("{", start);
  const body = PROPS_SOURCE.slice(start, PROPS_SOURCE.indexOf("\n}", open));
  return Array.from(body.matchAll(/^ {2}([A-Za-z][\w]*)\??:/gm)).map((found) => found[1] ?? "");
}

const printed = (changes: Record<string, string | number | boolean | undefined> = {}): string => {
  const state: PlaygroundState = {};
  for (const field of COMBO_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  const next: PlaygroundState = { ...state };
  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) next[key] = value;
  }
  return comboCode({ state: next, data: {}, h: createEmitter(COMBO_CONFIG, next) });
};

describe("the panel is the schema's own", () => {
  it("prints every field the state allows and hides only the ones its `when` excludes", async () => {
    const view = await open();
    const base: PlaygroundState = {};
    for (const field of COMBO_FIELDS) {
      if (field.default !== undefined) base[field.id] = field.default;
    }
    const hidden = COMBO_FIELDS.filter((field) => field.when && !field.when(base)).map(
      (field) => field.id,
    );
    const missing = COMBO_FIELD_IDS.filter(
      (id) => !hidden.includes(id) && !has(view, id),
    ).join(", ");
    const extra = hidden.filter((id) => has(view, id)).join(", ");
    expect(missing).toBe("");
    expect(extra).toBe("");
    // A page whose levers are all always-on would be a page that cannot say no.
    expect(hidden.length).toBeGreaterThan(4);
  });

  it("keeps every control label free of source scaffolding", async () => {
    const swept: string[] = [];
    for (const field of COMBO_FIELDS) {
      swept.push(field.label);
      if (field.kind === "choice") {
        for (const option of field.options) swept.push(option.label);
      }
      if (field.kind === "text" && field.placeholder) swept.push(field.placeholder);
    }
    for (const group of COMBO_GROUPS) swept.push(group.title);
    for (const source of COMBO_CONFIG.data ?? []) {
      swept.push(source.label);
      if (source.note) swept.push(source.note);
    }
    const dirty = swept.filter((text) => hasCitation(text));
    expect(swept.length).toBeGreaterThan(60);
    expect(dirty.join(" | ")).toBe("");
  });

  it("never asks for a number twice", () => {
    const wrong = COMBO_FIELDS.filter(
      (field) => field.kind === "number" && (field as { valueType?: string }).valueType === "number",
    ).map((field) => field.id);
    expect(wrong.join(", ")).toBe("");
  });

  it("hands choice controls strings, so the reader never sees a boolean in a value", () => {
    const wrong = COMBO_FIELDS.flatMap((field) =>
      field.kind === "choice"
        ? field.options.filter((option) => typeof option.value !== "string").map((option) => option.value)
        : [],
    );
    expect(wrong.join(", ")).toBe("");
  });

  it("says out loud that no combo component is involved", async () => {
    const view = await open();
    expect(hint(view)).toContain(flat(HINT_LEAD));
    expect(hint(view)).toContain("Nothing here is a combo component");
  });

  it("prints the file it claims to be printing, under the Code tab", async () => {
    const view = await still();
    const tab = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Code",
    );
    if (!tab) throw new Error("no Code tab to open");
    fireEvent.click(tab);
    await settle(2);
    const block = view.container.querySelector("pre.kit-codeblock");
    if (!block) throw new Error("the Code tab printed nothing");
    const text = flat(block.textContent ?? "");
    expect(text).toContain(`const mainRows`);
    expect(text).toContain("<Chart.Bar");
    expect(text).toContain("<Chart.Line");
    expect(flat(view.container.textContent ?? "")).toContain(COMBO_FILENAME);
    // The same state painted the preview above: the entrance is off there, so it is off here too.
    expect(text).toContain(flat(printed({ animate: false })).replace(/^ /gm, ""));
  });
});

describe("the twelve months one chart shares", () => {
  it("names the image after the title and counts the groups inside it", async () => {
    const view = await still();
    const name = plotReport(view);
    expect(name).toContain('it carries role="img"');
    expect(name).toContain(`the name "${CHART_TITLE}"`);
    expect(name).toContain('named "series-0", "series-1" in the order the series are written');
    expect(name).toContain("measured off the rect the hover layer brings");
    const image = plot(view);
    expect(attribute(image, "role")).toBe("img");
    expect(attribute(image, "aria-label")).toBe(CHART_TITLE);
    expect(groups(view)).toHaveLength(2);
  });

  it("builds the positions once, from every series, in first-seen order", async () => {
    const view = await still();
    const said = categoryReport(view);
    expect(said).toContain("the strip holds 12 positions");
    expect(said).toContain('"Jan", "Feb", "Mar", "Apr" and 8 more');
    expect(said).toContain("in first-seen order");
    expect(said).toContain("the longest series was handed 12 rows");
    const labels = Array.from(
      stage(view).querySelectorAll("g[data-chart-feature='xaxis'] text"),
    ).map((node) => (node.textContent ?? "").trim());
    expect(labels.slice(0, 3).join(", ")).toBe("Jan, Feb, Mar");
    expect(labels).toHaveLength(MONTHS.length);
  });

  it("lets the longer list rule the axis, whichever series it belongs to", async () => {
    const view = await still({ shape: "extended" });
    const said = categoryReport(view);
    expect(said).toContain("the strip holds 14 positions");
    expect(said).toContain("the longest series was handed 14 rows");
    const labels = Array.from(
      stage(view).querySelectorAll("g[data-chart-feature='xaxis'] text"),
    ).map((node) => (node.textContent ?? "").trim());
    expect(labels.slice(-2).join(", ")).toBe("Jan 25, Feb 25");
    // The shorter series still has twelve columns; it simply has no mark at the two new positions.
    const rects = barRectsOf(groups(view)[0] ?? null);
    expect(rects).toHaveLength(12);
  });

  it("keeps a missing answer on the axis and out of the list that answers", async () => {
    const view = await still({ shape: "gap" });
    const said = categoryReport(view);
    expect(said).toContain("the strip holds 12 positions");
    // A hole is a null in one list: the position stands, the series has nothing to say there.
    expect(said).toContain("a series with fewer simply has no mark at the positions it never named");
    const columns = barRectsOf(groups(view)[0] ?? null);
    expect(columns).toHaveLength(12);
  });
});

describe("the scales, and who is measured against which", () => {
  it("strikes the left ticks the axis element asked for and floors them at nought for a column", async () => {
    const view = await still();
    const said = scaleReport(view);
    expect(said).toContain("a column is on the chart, so the left domain is pulled down to include nought");
    expect(said).toContain("no second scale exists, because no series asked to be measured against one");
    const ticks = Array.from(
      stage(view).querySelectorAll("g[data-chart-feature='yaxis-left'] text"),
    ).map((node) => (node.textContent ?? "").trim());
    expect(said).toContain(`the left scale struck ${ticks.length} ticks`);
    // The lever asks for five; the numbers are struck on a rounded domain, which is what the document
    // carries, and the floor the column pulled in stands at the bottom of them.
    expect(defaultOf("leftTickCount")).toBe(KIT_TICK_COUNT);
    expect(ticks.join(", ")).toBe("0, 100, 200, 300, 400, 500, 600");
    const numbers = ticks.map(Number);
    const step = numbers[1] - numbers[0];
    expect(numbers.every((value, index) => Math.abs(value - (numbers[0] ?? 0) - step * index) < 1e-6)).toBe(true);
  });

  it("makes the second scale exist by moving a series, not by writing an element", async () => {
    const view = await still({ axisSide: "right" });
    const said = scaleReport(view);
    expect(said).toContain("the second scale struck");
    expect(said).toContain("and never a gridline, because the gridlines are asked for on the left alone");
    const right = stage(view).querySelector("g[data-chart-feature='yaxis-right']");
    expect(right).not.toBeNull();
  });

  it("keeps the scale of a series moved across even when its element is not written", async () => {
    const view = await still({ axisSide: "right" });
    flip(view, "rightAxisEl");
    await settle();
    const said = scaleReport(view);
    expect(said).toContain("no second axis element was written, yet the series moved across is measured against a second scale");
    expect(stage(view).querySelector("g[data-chart-feature='yaxis-right']")).toBeNull();
  });

  it("switches both value axes off from the root and keeps the room they stood in", async () => {
    const view = await still();
    flip(view, "axesEnabled");
    await settle();
    const said = scaleReport(view);
    expect(said).toContain("both value axes are switched off at the root");
    expect(stage(view).querySelector("g[data-chart-feature='yaxis-left']")).toBeNull();
    expect(categoryReport(view)).toContain(
      "the strip writes no labels, because the root has the axis chrome switched off",
    );
  });

  it("lifts the floor when the only column series is hidden from the chips", async () => {
    const view = await still();
    const before = scaleReport(view);
    expect(before).toContain("a column is on the chart, so the left domain is pulled down");
    const first = chipButtons(view)[0];
    if (!first) throw new Error("no chip to press");
    fireEvent.click(first);
    await settle();
    const after = scaleReport(view);
    expect(after).toContain("no column is on the chart, so the left domain is the values with room above and below");
    expect(after).not.toContain("pulled down to include nought");
  });
});

describe("what each kind of mark struck", () => {
  it("gives every column a slot of the band and puts the stroke's vertex over the middle", async () => {
    const view = await still();
    const said = markReport(view);
    expect(said).toContain('the columns named "Revenue" are 12 rects');
    expect(said).toContain('the stroke named "Budget" carries 12 vertices');
    expect(said).toContain("the centre of each column and the vertex over it are the same x");
    const rects = barRectsOf(groups(view)[0] ?? null);
    const vertices = lineVerticesOf(groups(view)[1] ?? null);
    expect(rects).toHaveLength(12);
    expect(vertices).toHaveLength(12);
    const centres = rects.map((rect) => rect.x + rect.width / 2);
    expect(
      centres.every((centre, index) => Math.abs(centre - (vertices[index]?.x ?? NaN)) < 1.5),
    ).toBe(true);
  });

  it("divides one band between the columns written for it, whatever the recipe calls them", async () => {
    const view = await still({ recipe: "cloud" });
    const said = markReport(view);
    expect(said).toContain('the columns named "Compute" are 12 rects');
    expect(said).toContain("divided into 3 slots");
    expect(groups(view)).toHaveLength(4);
    expect(ids(view).join(", ")).toBe("series-0, series-1, series-2, series-3");
    // Three columns written for the same month are laid out side by side, so the first stands left of
    // the band centre the total line is drawn over — the report says so out loud.
    expect(said).toContain("do not agree");
  });

  it("piles the same three columns into one slot once the mode asks for a stack", async () => {
    const view = await still({ recipe: "cloud" });
    choose(view, "barMode", "stack");
    await settle();
    const said = markReport(view);
    expect(said).toContain(
      "divided whole, with 3 columns for the same month standing on that one x, one above the next",
    );
  });

  it("puts a marker on the middle a band owns when its x names a month", async () => {
    const view = await still({ recipe: "target" });
    const said = markReport(view);
    expect(said).toContain('the markers named "Actual" are 12 paths');
    expect(said).toContain("all of them at the kit's smallest radius");
    expect(said).toContain("the stroke named \"Target\" carries 12 vertices");
  });

  it("grows a marker off its own value once a size column is named", async () => {
    const view = await still({ recipe: "target" });
    flip(view, "bubble");
    await settle();
    expect(markReport(view)).toContain("its radius taken from its own value");
  });

  it("puts every marker on the scale of a number when the chart has only numbers", async () => {
    const view = await still({ recipe: "campaigns" });
    const said = categoryReport(view);
    expect(said).toContain("numeric");
    expect(markReport(view)).toContain('the markers named "Campaigns" are 12 paths');
    const labels = Array.from(
      stage(view).querySelectorAll("g[data-chart-feature='xaxis'] text"),
    ).map((node) => (node.textContent ?? "").trim());
    expect(labels.length).toBeGreaterThan(1);
    expect(labels.every((label) => !MONTHS.includes(label))).toBe(true);
  });

  it("paints nothing at all when one series is plotted by a number and another by a name", async () => {
    const view = await still({ recipe: "mixed" });
    // The shared x scale is built from every cartesian series at once, so a numeric column beside a
    // month column leaves it a range of neither kind — and it takes the markers down with the columns.
    const said = categoryReport(view);
    expect(said).toContain("the strip kept its line and lost every label");
    expect(said).toContain("built out of both kinds at once");
    const marks = markReport(view);
    // Two different kinds of nothing: the columns never reach the tree, the markers' group arrives and
    // strikes no path, because both are placed by a scale that is neither bands nor numbers.
    expect(marks).toContain('the columns named "Signups" never reached the document at all');
    expect(marks).toContain('the markers named "Ad spend" are 0 paths, struck as nothing');
    expect(ids(view).join(", ")).toBe("series-1");
    expect(stage(view).querySelectorAll("g[data-chart-series] rect")).toHaveLength(0);
    expect(stage(view).querySelectorAll("g[data-chart-series] path")).toHaveLength(0);
    expect(dimReport(view)).toContain('"Signups" is not in the document at all');
  });
});

describe("the chips, which are the only thing in the chart you can reach", () => {
  it("gives one button per series, named, coloured and saying whether it is showing", async () => {
    const view = await still();
    const seen = chips(view);
    expect(seen.map((chip) => chip.name).join(", ")).toBe("Revenue, Budget");
    expect(seen.map((chip) => chip.color).join(", ")).toBe(`${PALETTE_FIRST}, ${PALETTE_SECOND}`);
    expect(seen.every((chip) => chip.pressed)).toBe(true);
    expect(legendReport(view)).toContain("2 chips, one per series");
    expect(legendReport(view)).toContain(`"Revenue" (patch in ${PALETTE_FIRST}, showing)`);
    expect(legendReport(view)).toContain(`"Budget" (line in ${PALETTE_SECOND}, showing)`);
    const buttons = chipButtons(view);
    expect(buttons.map((node) => attribute(node, "aria-pressed")).join(", ")).toBe("true, true");
    expect(buttons.map((node) => attribute(node, "type")).join(", ")).toBe("button, button");
  });

  it("takes the series out of the document, not just out of the chip", async () => {
    const view = await still();
    const buttons = chipButtons(view);
    if (!buttons[1]) throw new Error("no chip for the second series");
    fireEvent.click(buttons[1]);
    await settle();
    expect(chips(view)[1]?.pressed).toBe(false);
    expect(attribute(buttons[1], "aria-pressed")).toBe("false");
    expect(/opacity:\s*0\.55/.test(buttons[1].getAttribute("style") ?? "")).toBe(true);
    const name = buttons[1].querySelector("span");
    expect(/line-through/.test(name?.getAttribute("style") ?? "")).toBe(true);
    expect(entranceReport(view)).toContain("1 hidden");
    // A chip does not unmount anything: the group is still in the document with its twelve vertices,
    // put out of sight and out of reach by opacity and pointer-events, and out of the scales by a flag.
    expect(ids(view).join(", ")).toBe("series-0, series-1");
    const hiddenGroup = groups(view)[1];
    expect(groupOpacityOf(hiddenGroup ?? null)).toBe("0");
    expect(/pointer-events:\s*none/.test(hiddenGroup?.getAttribute("style") ?? "")).toBe(true);
    expect(hiddenGroup?.querySelectorAll("path")).toHaveLength(1);
    expect(scaleReport(view)).toContain("a column is on the chart");
  });

  it("leaves nothing in the document to address a series by when the chips are switched off", async () => {
    const view = await still();
    flip(view, "legendOn");
    await settle();
    expect(chipButtons(view)).toHaveLength(0);
    expect(legendReport(view)).toContain("no chips at all, with 2 series on the chart");
    expect(legendReport(view)).toContain("nothing in the document to address one of them by");
  });

  it("stands the chips in a column against the far edge, not beside the plot", async () => {
    const view = await still();
    const row = chipButtons(view)[0]?.parentElement;
    if (!row) throw new Error("no row of chips");
    expect(/flex-direction:\s*row/.test(row.getAttribute("style") ?? "")).toBe(true);
    choose(view, "legendOrientation", "vertical");
    await settle();
    // The whole chart is remounted when this lever moves, so the row has to be read again.
    const standing = chipButtons(view)[0]?.parentElement;
    if (!standing) throw new Error("no row of chips after the move");
    expect(/flex-direction:\s*column/.test(standing.getAttribute("style") ?? "")).toBe(true);
    expect(/align-items:\s*flex-end/.test(standing.getAttribute("style") ?? "")).toBe(true);
  });
});

describe("the card the pointer summons", () => {
  it("heads the card with the hovered position and answers once per series, in the order written", async () => {
    const view = await still();
    await aimAtFirstColumn(view);
    const seen = parsedCard(view);
    if (!seen) throw new Error("no card came up");
    expect(seen.header).toBe("Jan");
    expect(seen.rows.map((row) => row.name).join(", ")).toBe("Revenue, Budget");
    expect(cardReport(view)).toContain('the card is headed "Jan"');
    expect(cardReport(view)).toContain("holds 2 rows in the order the series are written");
    expect(cardReport(view)).toContain('"Revenue" at 282');
    expect(cardReport(view)).toContain('"Budget" at 310');
  });

  it("strikes the dashed vertical for any hover, whether or not the card was asked for", async () => {
    const view = await still();
    await aimAtFirstColumn(view);
    expect(crosshair(view)).not.toBeNull();
    expect(cardReport(view)).toContain("struck for any hover in any mode");
    flip(view, "cardOn");
    await settle();
    await aimAtFirstColumn(view);
    expect(card(view)).toBeNull();
    // The card is not what makes the chart answer to the pointer: with the card gone the crosshair
    // still stands where the pointer was put.
    expect(crosshair(view)).not.toBeNull();
    expect(cardReport(view)).toContain("no card element is mounted");
  });

  it("keeps only the row nearest the pointer when the card is told to follow it", async () => {
    const view = await still();
    choose(view, "cardMode", "follow");
    await settle();
    // The kit cannot mount this mode: the card reduces the empty list of hovered rows before it asks
    // whether anything is hovered, so the preview leaves it out and says so rather than crashing.
    expect(stage(view).querySelector(CARD_SELECTOR)).toBeNull();
    expect(cardReport(view)).toContain("this mode cannot be mounted at all");
    expect(printed({ cardMode: "follow" })).toContain('mode="follow"');
  });

  it("throws when the card is asked to follow a pointer that has not arrived", () => {
    // The same thing, mounted straight, without the preview's guard in the way.
    let thrown: unknown = null;
    try {
      render(
        <Chart.Svg height={200} animation={false}>
          <Chart.Bar data={rowsOf(1)} categoryXField="category" valueYField="revenue" />
          <Chart.Tooltip mode="follow" />
        </Chart.Svg>,
      );
    } catch (error) {
      thrown = error;
    }
    expect(String(thrown)).toContain("Reduce of empty array with no initial value");
  });

  it("writes the figure the card's formatter was handed", async () => {
    const view = await still();
    await aimAtFirstColumn(view);
    expect(parsedCard(view)?.rows[0]?.value ?? "").toBe("282");
    choose(view, "cardFormat", "named");
    await settle();
    await aimAtFirstColumn(view);
    expect(parsedCard(view)?.rows[0]?.value ?? "").toBe("Revenue: 282");
    choose(view, "cardFormat", "rounded");
    await settle();
    await aimAtFirstColumn(view);
    expect(parsedCard(view)?.rows[0]?.value ?? "").toBe("282");
    expect(printed({ cardFormat: "named" })).toContain("itemFormat={(value, name) =>");
  });

  it("refuses the pointer entirely when the hover element is not written", async () => {
    const view = await still();
    flip(view, "hoverOn");
    await settle();
    expect(card(view)).toBeNull();
    expect(crosshair(view)).toBeNull();
    expect(hoverRect(view)).toBeNull();
    expect(cardReport(view)).toContain("nothing can summon the card");
  });
});

describe("what the pointer leaves in the dark", () => {
  it("dims nothing while every series answers at the hovered position", async () => {
    const view = await still({ hoverDim: "0.15" });
    await aimAtFirstColumn(view);
    expect(groups(view).every((group) => groupOpacityOf(group) === "1")).toBe(true);
    expect(dimReport(view)).toContain("dimming is set to 0.15");
    expect(dimReport(view)).toContain("(in the card)");
    expect(dimReport(view)).toContain("every series in it is lit by definition");
  });

  it("dims the whole series that has no answer there, and only that one", async () => {
    const view = await still({ shape: "extended", hoverDim: "0.15" });
    const vertices = lineVerticesOf(groups(view)[1] ?? null);
    const extra = vertices[12];
    if (!extra) throw new Error("the longer series did not reach a thirteenth position");
    await aimAt(view, extra.x);
    const seen = parsedCard(view);
    if (!seen) throw new Error("no card came up");
    expect(seen.rows.map((row) => row.name).join(", ")).toBe("Budget");
    expect(groupOpacityOf(groups(view)[0] ?? null)).toBe("0.15");
    expect(groupOpacityOf(groups(view)[1] ?? null)).toBe("1");
    expect(dimReport(view)).toContain('"Revenue" at 0.15 (out of the card)');
    expect(dimReport(view)).toContain('"Budget" at 1 (in the card)');
  });

  it("takes the series with a hole at the hovered position out of the card and into the dark", async () => {
    // The month itself survives — the other series names it, so the position stands — but a null where
    // the pointer landed is no answer, so that series is not in the card and is a candidate for `hoverDim`.
    const view = await still({ shape: "gap", hoverDim: "0.15" });
    const rects = barRectsOf(groups(view)[0] ?? null);
    const hole = rects[GAP_INDEX];
    if (!hole) throw new Error("no column at the gap");
    await aimAt(view, hole.x + hole.width / 2);
    const seen = parsedCard(view);
    if (!seen) throw new Error("no card came up");
    expect(seen.header).toBe(MONTHS[GAP_INDEX]);
    expect(seen.rows.map((row) => row.name).join(", ")).toBe("Revenue");
    expect(groupOpacityOf(groups(view)[0] ?? null)).toBe("1");
    expect(groupOpacityOf(groups(view)[1] ?? null)).toBe("0.15");
    expect(dimReport(view)).toContain('"Revenue" at 1 (in the card)');
    expect(dimReport(view)).toContain('"Budget" at 0.15 (out of the card)');
    // And the position the hole sits in is still on the strip.
    expect(categoryReport(view)).toContain("the strip holds 12 positions");
  });
});

describe("the clock the entrance is keyed on", () => {
  it("restates the signature from the rows, the count and the pressed chips", async () => {
    const view = await still();
    const said = entranceReport(view);
    expect(said).toContain("2 series, 24 rows between them, 0 hidden");
    expect(said).toContain("series-0:12:");
    expect(said).toContain('"category":"Jan","revenue":282');
    expect(said).toContain('"revenue":554');
    expect(said).toContain("series-1:1");
    expect(said).toContain("Nothing a middle row holds is in it");
  });

  it("keeps the signature still while a lever that only moves geometry is pulled", async () => {
    const view = await still();
    const before = entranceReport(view);
    choose(view, "lineStyle", "dashed");
    await settle();
    typeInto(view, "cornerRadius", "8");
    await settle();
    expect(entranceReport(view)).toBe(before);
  });

  it("has to be mounted again for a longer clock to be seen at all", async () => {
    // The kit's trigger is the row signature, never the clock, so the stage remounts the chart for a
    // change to the duration — and says so under the plot rather than pretending the lever is live.
    const view = await open();
    expect(entranceReport(view)).toContain(`runs on the caller's own ${KIT_DURATION} ms`);
    expect(entranceReport(view)).toContain("never the clock");
    typeInto(view, "animDuration", "2000");
    await settle();
    expect(entranceReport(view)).toContain("runs on the caller's own 2000 ms");
    expect(printed({ animDuration: 2000 })).toContain("duration: 2000");
    flip(view, "animate");
    await settle();
    expect(entranceReport(view)).toContain("there is no clock and the chart arrived finished");
    expect(printed({ animate: false })).toContain("animation={false}");
  });

  it("moves the signature when a row appears at the end, and when a chip is pressed", async () => {
    const view = await still();
    const before = entranceReport(view);
    choose(view, "shape", "extended");
    await settle();
    expect(entranceReport(view)).not.toBe(before);
    expect(entranceReport(view)).toContain("26 rows between them");
    const buttons = chipButtons(view);
    if (!buttons[0]) throw new Error("no chip to press");
    fireEvent.click(buttons[0]);
    await settle();
    expect(entranceReport(view)).toContain("1 hidden");
  });
});

describe("the loader, the painter and the name", () => {
  it("puts a skeleton in the chart's place rather than over it", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).not.toBeNull();
    expect(plot(view)).toBeNull();
    expect(chipButtons(view)).toHaveLength(0);
    expect(flat(view.container.textContent ?? "")).not.toContain(CHART_TITLE);
    expect(view.container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(plotReport(view)).toContain("the skeleton stands in the root's place");
    expect(printed({ loading: true })).toContain("loading");
  });

  it("lays a spinner over the chart and leaves every mark where it was", async () => {
    const view = await still();
    flip(view, "loading");
    await settle();
    choose(view, "loaderType", "spinner");
    await settle();
    expect(stage(view).querySelector(SKELETON_SELECTOR)).toBeNull();
    expect(plot(view)).not.toBeNull();
    expect(groups(view)).toHaveLength(2);
    expect(chipButtons(view)).toHaveLength(2);
    expect(stage(view).querySelector('[role="status"]')).not.toBeNull();
    // The one translated string in the whole loading path belongs to the shared spinner, not to a chart.
    expect(flat(stage(view).textContent ?? "")).toContain(SPINNER_LOADING_EN);
    expect(plotReport(view)).toContain("laid over it");
  });

  it("hands the whole drawing to the painter when the canvas is asked for", async () => {
    const view = await still();
    choose(view, "renderer", "canvas");
    await settle();
    const canvas = stage(view).querySelector("canvas[role='img']");
    expect(canvas).not.toBeNull();
    expect(attribute(canvas, "aria-label")).toBe(CHART_TITLE);
    expect(stage(view).querySelector("svg[role='img']")).toBeNull();
    expect(seriesGroupsOf(stage(view))).toHaveLength(0);
    expect(seriesIdsOf(stage(view))).toHaveLength(0);
    expect(scaleReport(view)).toContain("on canvas no value axis writes anything into the document");
    expect(markReport(view)).toContain("nothing in the document to measure");
    expect(printed({ renderer: "canvas" })).toContain("Chart.Canvas");
  });

  it("announces the image under the title while one is written and under the label once it is not", async () => {
    const view = await still();
    expect(attribute(plot(view), "aria-label")).toBe(CHART_TITLE);
    flip(view, "titleOn");
    await settle();
    expect(attribute(plot(view), "aria-label")).toBe(CHART_ARIA);
    typeInto(view, "ariaLabel", "Revenue against the plan, month by month");
    await settle();
    expect(attribute(plot(view), "aria-label")).toBe("Revenue against the plan, month by month");
    typeInto(view, "ariaLabel", " ");
    await settle();
    // A space counts as a name: the fallback word only arrives when nothing at all is written.
    expect(attribute(plot(view), "aria-label")).toBe(" ");
    typeInto(view, "ariaLabel", "");
    await settle();
    expect(attribute(plot(view), "aria-label")).toBe("Chart");
    expect(
      printed({ titleOn: false, ariaLabel: "Revenue against the plan, month by month" }),
    ).toContain('ariaLabel="Revenue against the plan, month by month"');
  });
});

describe("every recipe the lever offers", () => {
  it("mounts the series it says it mounts and quotes what each struck", async () => {
    const seen: string[] = [];
    for (const id of COMBO_RECIPE_IDS) {
      const view = await still({ recipe: id });
      const mounted = ids(view);
      expect(mounted.length).toBeGreaterThan(0);
      // The ids are the kit's own: nobody on this page wrote one.
      expect(mounted.every((value) => /^series-\d+$/.test(value))).toBe(true);
      const said = markReport(view);
      expect(said).not.toBe("no series is mounted");
      expect(said).toContain("the");
      seen.push(id);
      cleanup();
    }
    expect(seen.join(", ")).toBe(COMBO_RECIPE_IDS.join(", "));
  });
});

describe("what the chart directory does not do", () => {
  it("has no key handler of any kind, which is why the table is about the chips", () => {
    // The page's keyboard table lists three bindings and nothing else. That is only honest because the
    // whole directory — root, features, series, engine — never touches a key event or a tab stop.
    const patterns = [/onKeyDown/, /onKeyUp/, /onKeyPress/, /tabIndex/, /\.focus\(/];
    for (const { path, body } of chartSources()) {
      for (const pattern of patterns) {
        expect(body, `${path} speaks ${pattern}`).not.toMatch(pattern);
      }
    }
    expect(COMBO_KEYBOARD.map((binding) => binding.keys.join("+")).join(", ")).toBe(
      "Tab, Enter, Space",
    );
    for (const binding of COMBO_KEYBOARD) {
      const said = String(binding.action);
      expect(binding.keys, said).toHaveLength(1);
      expect(said.length, "an action for every binding").toBeGreaterThan(4);
    }
  });

  it("leaves every translated word to the components it borrows", () => {
    for (const { path, body } of chartSources()) {
      expect(body, path).not.toMatch(/useTranslation|from "[^"]*i18n|formatMessage|useKitT|t\("kit\./);
    }
    // The one string on this page a reader hears in their own language is the spinner's, said elsewhere.
    expect(repoFile("react/src/components/Spinner.tsx")).toContain('t("kit.spinner.loading")');
    expect(JSON.stringify(EN_KIT_CATALOG)).toContain(`"spinner":{"loading":"${SPINNER_LOADING_EN}"`);
    expect(JSON.stringify(DE_KIT_CATALOG)).toContain(`"loading":"${SPINNER_LOADING_DE}"`);
    // And no chart word is filed anywhere, because nothing the chart says goes through that door.
    for (const catalogue of [JSON.stringify(EN_KIT_CATALOG), JSON.stringify(DE_KIT_CATALOG)]) {
      for (const word of ["chart", "charts", "legend", "tooltip", "axis", "No data"]) {
        expect(catalogue, word).not.toContain(`"${word}"`);
      }
    }
  });

  it("says the two words it has always said when there is nothing to draw", () => {
    const root = repoFile("react/src/components/chart/react/ChartRoot.tsx");
    expect(root).toMatch(/>\s*No data\s*</);
    // Written into the component, with no prop anywhere to say otherwise.
    for (const name of ["ChartRootProps"]) {
      const keys = interfaceKeys(name);
      expect(keys.length, name).toBeGreaterThan(4);
      for (const forbidden of ["emptyText", "emptyMessage", "noDataText", "emptyState"]) {
        expect(keys, `${name}.${forbidden}`).not.toContain(forbidden);
      }
    }
  });

  it("moves every lever the config itself says moves", () => {
    // Dumped from the config, not typed by hand: a lever is a field with no prop of its own.
    const levers = COMBO_FIELDS.filter((field) => field.prop === null).map((field) => field.id);
    expect(COMBO_LEVER_IDS.join(", ")).toBe(levers.join(", "));
    expect(COMBO_LEVER_IDS.length).toBeGreaterThan(15);
    for (const id of COMBO_LEVER_IDS) {
      expect(COMBO_FIELD_IDS, id).toContain(id);
    }
    // Nothing on the list is a prop the kit has never heard of.
    // Every attribute the printer puts on a tag must be a prop that tag actually declares — the page
    // prints a component list, not a wish list.
    const interfaces: [string, string][] = [
      ["Chart.Svg", "ChartRootProps"],
      ["Chart.Bar", "BarSeriesProps"],
      ["Chart.Line", "LineSeriesProps"],
      ["Chart.Scatter", "ScatterSeriesProps"],
      ["Chart.XAxis", "XAxisProps"],
      ["Chart.YAxis", "YAxisProps"],
      ["Chart.Legend", "LegendProps"],
      ["Chart.Tooltip", "TooltipProps"],
      ["Chart.Hover", "HoverProps"],
      ["Chart.ReferenceLine", "ReferenceLineProps"],
    ];
    for (const changes of [{}, { recipe: "cloud" }, { recipe: "target" }, { recipe: "campaigns" }]) {
      const code = printed(changes);
      let checked = 0;
      for (const [tag, interfaceName] of interfaces) {
        const keys = interfaceKeys(interfaceName);
        const tags = code.split(`<${tag}`).slice(1);
        for (const chunk of tags) {
          const head = chunk.slice(0, chunk.indexOf(">"));
          if (!head.includes("=")) continue;
          for (const found of head.matchAll(/\s([A-Za-z][\w]*)=/g)) {
            const name = found[1] ?? "";
            expect(keys, `${interfaceName}.${name}`).toContain(name);
            checked += 1;
          }
        }
      }
      expect(checked).toBeGreaterThan(6);
    }
  });
});
