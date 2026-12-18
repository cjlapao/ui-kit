/**
 * Guards for the Progress stage.
 *
 * The two things a reader cannot see about this component are the ones the page
 * spends most of its care on: a bar that announces a *position* the eye is not
 * shown (the raw clamped value, not the percent), and a set of props that change
 * which element they decorate depending on whether a caption exists. Neither can
 * be asserted from the config, so the assertions here read the attributes off the
 * mounted node — and where the DOM cannot answer, the kit's own source is read
 * instead, which is the only way to know that a keyboard table listing two rows
 * is telling the truth and that a motion table listing six is.
 *
 * The stage's readout is guarded against a second, independently written read of
 * the same DOM rather than against the stage's own reader, because a readout that
 * agrees with itself proves nothing.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import {
  PROGRESS_CORNERS,
  PROGRESS_MOTIONS,
  PROGRESS_MOTION_DIRECTIONS,
  PROGRESS_MOTION_SPEEDS,
} from "@cjlapao/ui-kit";
import { ProgressPage, PROGRESS_PROPS, KEYBOARD_BINDINGS } from "./ProgressPage";
import { ProgressPlayground } from "./ProgressPlayground";
import pageSource from "./ProgressPage.tsx?raw";
import stageSource from "./ProgressPlayground.tsx?raw";
import configSource from "./progressPlayground.ts?raw";
import fixtureSource from "./progressFixture.ts?raw";
import everyMotion from "./examples/EveryMotion.tsx?raw";
import sizeLadder from "./examples/SizeLadder.tsx?raw";
import indeterminate from "./examples/Indeterminate.tsx?raw";
import customRange from "./examples/CustomRange.tsx?raw";
import {
  PROGRESS_CONFIG,
  PROGRESS_FIELDS,
  PROGRESS_GROUPS,
} from "./progressPlayground";
import {
  FORMAT_ID,
  SAMPLE_CAPACITY_GB,
  SAMPLE_LABEL,
  STAGE_CAPTION,
  formatStorage,
} from "./progressFixture";

const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const PROGRESS_SOURCE = kitSource("../../../../../src/components/Progress.tsx");
const STYLES_SOURCE = kitSource("../../../../../src/styles.css");

const EXAMPLES: readonly [string, string][] = [
  ["EveryMotion.tsx", everyMotion],
  ["SizeLadder.tsx", sizeLadder],
  ["Indeterminate.tsx", indeterminate],
  ["CustomRange.tsx", customRange],
];

afterEach(cleanup);

const error = console.error;
beforeAll(() => {
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    const text = String(args[0] ?? "");
    if (text.includes('unique "key"') || text.includes("not wrapped in act")) return;
    error(...args);
  });
});

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 20));
    });
  }
};

/** Four of the five groups start collapsed: open them until the last control lands. */
const expandAll = async (view: View, wanted: string): Promise<void> => {
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, wanted)) break;
  }
};

const open = async (): Promise<View> => {
  const view = render(<ProgressPlayground />);
  await expandAll(view, "onGlass");
  return view;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = PROGRESS_CONFIG.fields.find((each) => each.id === id);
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
  return [...seen];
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
    field.kind === "choice"
      ? (field.options ?? []).find((each) => each.value === wanted)
      : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === wanted,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: found.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === String(option.label ?? option.value),
  );
  if (!button) throw new Error(`"${wanted}" is not a button of "${id}"`);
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
    "input:not([type]), input[type='text'], textarea",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

const setNumber = (view: View, id: string, value: number): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    "input[type='number']",
  );
  if (!input) throw new Error(`"${id}" has no number input`);
  fireEvent.change(input, { target: { value: String(value) } });
};

// ── Reading the plate ────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>('[data-progress-stage="true"]');
  if (!node) throw new Error("the plate lost its stage handle");
  return node;
};

/** The bar the component publishes, which is the only element with a role. */
const bar = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>('[role="progressbar"]');
  if (!node) throw new Error("the plate lost its progress bar");
  return node;
};

/** The filled element inside the bar. */
const fill = (view: View): HTMLElement => {
  const node = bar(view).firstElementChild as HTMLElement | null;
  if (!node) throw new Error("the bar lost its fill");
  return node;
};

const plate = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(".max-w-md");
  if (!node) throw new Error("the plate lost the row it mounts the bar in");
  return node;
};

const readout = (view: View, row: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-readout="${row}"]`);
  if (!node) throw new Error(`the readout lost its "${row}" row`);
  return (node.textContent ?? "").trim();
};

/*
 * The second opinion. Everything here re-derives a readout row from the mounted
 * DOM by its own route to the kit's behaviour — the name through the id the bar
 * points at, the readout through the one span of the caption row that carries no
 * id, the overlays through the classes the component composes itself. It is
 * written beside the stage, not from it, so the pair can disagree.
 */
const truth = (view: View) => {
  const track = bar(view);
  const inner = fill(view);
  const fillClass = inner.getAttribute("class") ?? "";
  const labelledBy = track.getAttribute("aria-labelledby");
  const wrapper = track.parentElement;
  const header =
    wrapper && wrapper !== plate(view)
      ? (wrapper.firstElementChild as HTMLElement | null)
      : null;
  const valueSpan = header
    ? (Array.from(header.querySelectorAll("span")).find(
        (span) => !span.hasAttribute("id"),
      ) ?? null)
    : null;
  const marks: string[] = [];
  if (fillClass.includes("progress-indeterminate")) marks.push("sweep");
  if (fillClass.includes("animate-pulse")) marks.push("pulse");
  if (inner.querySelector('[class*="progress-shimmer"]')) marks.push("shimmer");
  if (inner.querySelector('[class*="progress-stripes"]')) marks.push("stripes");
  return {
    host: header ? "wrapper · row + bar" : "track only",
    role: track.getAttribute("role") ?? "missing",
    hasLabelledBy: labelledBy !== null,
    name: labelledBy === null ? "no name" : document.getElementById(labelledBy ?? "")?.textContent ?? "",
    now: track.hasAttribute("aria-valuenow") ? track.getAttribute("aria-valuenow") : "omitted",
    text: track.hasAttribute("aria-valuetext") ? track.getAttribute("aria-valuetext") : "omitted",
    range: `${track.getAttribute("aria-valuemin")} … ${track.getAttribute("aria-valuemax")}`,
    width: (inner.getAttribute("style") ?? "").match(/width:\s*([^;]+)/)?.[1] ?? "no width style",
    overlays: marks.length > 0 ? marks.join(" + ") : "none",
    readout: header === null ? "no header row" : valueSpan === null ? "no readout" : valueSpan.textContent ?? "",
    focusable: stage(view).querySelectorAll(
      "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])",
    ).length,
  };
};

// ── The frame the page has always had ────────────────────────────────────────

describe("the plate keeps its frame", () => {
  it("mounts the bar on a panel, inside the row it has always had", async () => {
    const view = await open();
    expect(stage(view).querySelector("section")).not.toBeNull();
    expect(plate(view).getAttribute("class")).toContain(
      "flex w-full max-w-md flex-col gap-4",
    );
    expect(plate(view).childElementCount).toBe(1);
  });

  it("says what the plate is, in words the guard checks", async () => {
    const view = await open();
    expect(stage(view).textContent).toContain(STAGE_CAPTION);
    expect(hasCitation(STAGE_CAPTION)).toBe(false);
  });

  it("reads the plate out row by row", async () => {
    const view = await open();
    const rows = Array.from(stage(view).querySelectorAll("[data-readout]")).map(
      (node) => node.getAttribute("data-readout"),
    );
    expect(rows).toEqual([
      "host",
      "role",
      "name",
      "now",
      "text",
      "range",
      "fill",
      "overlays",
      "readout",
      "duration",
      "direction",
    ]);
  });
});

// ── What the bar publishes ───────────────────────────────────────────────────

describe("what the bar announces", () => {
  it("opens on the component's own defaults: unnamed, at zero", async () => {
    const view = await open();
    await settle();
    expect(bar(view).getAttribute("aria-valuenow")).toBe("0");
    expect(bar(view).getAttribute("aria-valuetext")).toBe("0%");
    expect(bar(view).hasAttribute("aria-labelledby")).toBe(false);
    expect(readout(view, "name")).toBe("no name");
    expect(readout(view, "host")).toBe("track only");
    expect(readout(view, "readout")).toBe("no header row");
    expect(truth(view).host).toBe("track only");
  });

  it("announces the clamped value on a custom range, not the percent", async () => {
    const view = await open();
    setNumber(view, "max", 1024);
    setNumber(view, "value", 640);
    await settle();
    expect(bar(view).getAttribute("aria-valuenow")).toBe("640");
    expect(bar(view).getAttribute("aria-valuemax")).toBe("1024");
    expect(readout(view, "now")).toBe("640");
    // The eye gets a rounded percent; the reader gets the raw number. They are
    // different numbers by design, and the page says so.
    expect(readout(view, "text")).toBe("63%");
    expect(readout(view, "fill")).toBe("62.5%");
    expect(truth(view).width).toBe("62.5%");
  });

  it("empties the fill but not the announcement when the range is reversed", async () => {
    const view = await open();
    setNumber(view, "min", 80);
    setNumber(view, "max", 20);
    setNumber(view, "value", 50);
    await settle();
    // `span > 0` is what zeroes the percent; the clamp still lands on `max`.
    expect(readout(view, "fill")).toBe("0%");
    expect(readout(view, "now")).toBe("20");
    expect(readout(view, "range")).toBe("80 … 20");
    expect(truth(view).now).toBe("20");
  });

  it("drops the position and the text while indeterminate", async () => {
    const view = await open();
    flip(view, "showValue");
    flip(view, "indeterminate");
    await settle();
    expect(bar(view).hasAttribute("aria-valuenow")).toBe(false);
    expect(bar(view).hasAttribute("aria-valuetext")).toBe(false);
    expect(readout(view, "now")).toBe("omitted");
    expect(readout(view, "text")).toBe("omitted");
    // …while the bounds stay published, which is a range with no position in it.
    expect(readout(view, "range")).toBe("0 … 100");
  });

  it("paints an ellipsis the reader is never given", async () => {
    const view = await open();
    flip(view, "showValue");
    await settle();
    expect(readout(view, "readout")).toBe("0%");
    flip(view, "indeterminate");
    await settle();
    expect(readout(view, "readout")).toBe("…");
    expect(truth(view).readout).toBe("…");
    // The visible glyph has no announced counterpart: the attribute is the one
    // the component just removed.
    expect(readout(view, "text")).toBe("omitted");
  });

  it("takes away the width style entirely while sweeping", async () => {
    const view = await open();
    setNumber(view, "value", 45);
    await settle();
    expect(readout(view, "fill")).toBe("45%");
    flip(view, "indeterminate");
    await settle();
    // No width at all — the sweep is positioned by the stylesheet, not by a
    // percentage the component could be accused of still publishing.
    expect(fill(view).getAttribute("style") ?? "").not.toMatch(/width/);
    expect(readout(view, "fill")).toBe("no width style");
    expect(fill(view).getAttribute("class")).toContain("progress-indeterminate");
  });
});

// ── Where the props land ─────────────────────────────────────────────────────

describe("where the props land", () => {
  it("moves the bar under a wrapper the moment a caption exists", async () => {
    const view = await open();
    expect(bar(view).parentElement).toBe(plate(view));
    typeInto(view, "label", SAMPLE_LABEL);
    await settle();
    expect(bar(view).parentElement).not.toBe(plate(view));
    expect(bar(view).parentElement?.getAttribute("class")).toContain("w-full");
    expect(readout(view, "host")).toBe("wrapper · row + bar");
    expect(truth(view).host).toBe("wrapper · row + bar");
  });

  it("names the bar with the caption, through the id on the caption", async () => {
    const view = await open();
    typeInto(view, "label", "Restoring image");
    await settle();
    const labelledBy = bar(view).getAttribute("aria-labelledby");
    expect(labelledBy).not.toBeNull();
    expect(document.getElementById(labelledBy ?? "")?.textContent).toBe(
      "Restoring image",
    );
    expect(readout(view, "name")).toBe("Restoring image");
  });

  it("renders an empty caption and points the name at it", async () => {
    const view = await open();
    const input = fieldBox(view, "label").querySelector<HTMLInputElement>(
      "input:not([type]), input[type='text']",
    );
    if (!input) throw new Error("the label field lost its input");
    // The placeholder is not a value: typing a space is the only way to reach a
    // `label` the component still considers defined.
    fireEvent.change(input, { target: { value: " " } });
    await settle();
    expect(bar(view).hasAttribute("aria-labelledby")).toBe(true);
    expect(readout(view, "host")).toBe("wrapper · row + bar");
    // A caption of one space is a name of one space — announced as nothing.
    expect(readout(view, "name")).toBe("");
  });

  it("keeps the caption out of the readout row's way", async () => {
    const view = await open();
    typeInto(view, "label", "Restoring image");
    await settle();
    expect(readout(view, "readout")).toBe("no readout");
    flip(view, "showValue");
    await settle();
    expect(readout(view, "readout")).toBe("0%");
    expect(readout(view, "name")).toBe("Restoring image");
  });
});

// ── The motion ───────────────────────────────────────────────────────────────

describe("the motion", () => {
  it("shimmers with no motion set, because the deprecated prop decides", async () => {
    const view = await open();
    await settle();
    expect(readout(view, "overlays")).toBe("shimmer");
    expect(fill(view).querySelector('[class*="progress-shimmer"]')).not.toBeNull();
  });

  it("goes still when the deprecated prop is turned off", async () => {
    const view = await open();
    flip(view, "showShimmer");
    await settle();
    expect(readout(view, "overlays")).toBe("none");
    // …and the component prints the one line that says so.
    expect(PROGRESS_SOURCE).toMatch(/showShimmer = true/);
  });

  it("beats for pulse, which is the motion reduced-motion does not stop", async () => {
    const view = await open();
    choose(view, "motion", "pulse");
    await settle();
    expect(readout(view, "overlays")).toBe("pulse");
    expect(fill(view).getAttribute("class")).toContain("animate-pulse");
    // The claim the page makes in prose: the stylesheet's reduced-motion block
    // names the three kit classes and not Tailwind's.
    const reduced = STYLES_SOURCE.split("@media (prefers-reduced-motion")
      .slice(1)
      .find((chunk) => chunk.includes(".progress-shimmer")) ?? "";
    expect(reduced).toContain(".progress-shimmer");
    expect(reduced).toContain(".progress-stripes");
    expect(reduced).toContain(".progress-indeterminate");
    expect(reduced).not.toContain("animate-pulse");
  });

  it("keeps the stripes and drops the shimmer when the extent is unknown", async () => {
    const view = await open();
    choose(view, "motion", "stripes-shimmer");
    await settle();
    expect(readout(view, "overlays")).toBe("shimmer + stripes");
    flip(view, "indeterminate");
    await settle();
    expect(readout(view, "overlays")).toBe("sweep + stripes");
    expect(truth(view).overlays).toBe("sweep + stripes");
  });

  it("runs the sweep on its own speed table", async () => {
    const view = await open();
    await settle();
    expect(readout(view, "duration")).toBe("1.8s");
    choose(view, "motionSpeed", "fast");
    await settle();
    expect(readout(view, "duration")).toBe("1.2s");
    flip(view, "indeterminate");
    await settle();
    expect(readout(view, "duration")).toBe("1.3s");
    choose(view, "motionSpeed", "normal");
    await settle();
    expect(readout(view, "duration")).toBe("1.9s");
  });

  it("writes normal and reverse, never the word forward", async () => {
    const view = await open();
    await settle();
    expect(readout(view, "direction")).toBe("normal");
    choose(view, "motionDirection", "reverse");
    await settle();
    expect(readout(view, "direction")).toBe("reverse");
    choose(view, "motionDirection", "forward");
    await settle();
    expect(readout(view, "direction")).toBe("normal");
  });

  it("leaves the bar in nobody's tab order", async () => {
    const view = await open();
    await settle();
    expect(bar(view).hasAttribute("tabindex")).toBe(false);
    expect(truth(view).focusable).toBe(0);
  });
});

// ── The formatter ────────────────────────────────────────────────────────────

describe("the caller's formatter", () => {
  it("feeds the readout and the announcement from one function", async () => {
    const view = await open();
    flip(view, "showValue");
    setNumber(view, "value", 45);
    flip(view, "useFormatter");
    await settle();
    const expected = formatStorage(45, 45);
    expect(readout(view, "readout")).toBe(expected);
    expect(bar(view).getAttribute("aria-valuetext")).toBe(expected);
    expect(readout(view, "text")).toBe(expected);
    expect(expected).toContain(`${SAMPLE_CAPACITY_GB} GB`);
  });

  it("is not called at all while the extent is unknown", async () => {
    const view = await open();
    flip(view, "showValue");
    flip(view, "useFormatter");
    await settle();
    expect(readout(view, "readout")).toBe(formatStorage(0, 0));
    flip(view, "indeterminate");
    await settle();
    expect(readout(view, "readout")).toBe("…");
    expect(readout(view, "text")).toBe("omitted");
  });

  it("mounts the function the Code view names", async () => {
    const view = await open();
    flip(view, "useFormatter");
    await settle();
    // The plate takes the fixture from the config's own data source, which is the
    // only route that keeps `formatValue={formatStorage}` honest.
    expect(PROGRESS_CONFIG.data?.[0]?.id).toBe(FORMAT_ID);
    const mounted = PROGRESS_CONFIG.data?.[0]?.value({}) as (
      value: number,
      percent: number,
    ) => string;
    expect(mounted(7, 7)).toBe(formatStorage(7, 7));
  });
});

// ── The demo's own levers ────────────────────────────────────────────────────

describe("the demo's levers", () => {
  it("starts no timer while the animation is off", async () => {
    const intervals = vi.spyOn(window, "setInterval");
    const view = await open();
    await settle(4);
    expect(readout(view, "now")).toBe("0");
    expect(intervals).not.toHaveBeenCalled();
    intervals.mockRestore();
  });

  it("moves the panel's surface without moving the code", async () => {
    const view = await open();
    flip(view, "onGlass");
    await settle();
    const section = stage(view).querySelector("section");
    expect(section?.getAttribute("data-variant")).toBe("liquid-glass");
    // A preview lever: the config says so, and the printer obeys it.
    const glass = PROGRESS_FIELDS.find((field) => field.id === "onGlass");
    expect(glass?.prop).toBeNull();
  });

  it("keeps the three levers out of the printed props", () => {
    const levers = PROGRESS_FIELDS.filter((field) => field.prop === null);
    expect(levers.map((field) => field.id).sort()).toEqual([
      "animate",
      "onGlass",
      "useFormatter",
    ]);
    for (const lever of levers) {
      expect(lever.emit === undefined).toBe(true);
    }
  });
});

// ── The keyboard table, checked against the file it describes ────────────────

describe("the keyboard table lists only bindings the source has", () => {
  it("finds no key handling in the component to justify another row", () => {
    expect(PROGRESS_SOURCE).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
    expect(PROGRESS_SOURCE).not.toMatch(/tabIndex/);
    expect(PROGRESS_SOURCE).not.toMatch(/\.focus\(/);
  });

  it("lists the two native facts and nothing invented", () => {
    expect(KEYBOARD_BINDINGS.map((binding) => binding.keys.join("+"))).toEqual([
      "Tab",
      "Any",
    ]);
  });

  it("does not claim a role the component does not write", () => {
    expect(PROGRESS_SOURCE).toMatch(/role="progressbar"/);
    expect(PROGRESS_SOURCE).not.toMatch(/aria-label=/);
  });
});

// ── The API table, checked against the interface ─────────────────────────────

describe("the API table is the interface", () => {
  // Brace-matched, with the doc comments removed first: the `@default` lines in
  // them carry colons and numbers of their own.
  const declared = (() => {
    const start = PROGRESS_SOURCE.indexOf("export interface ProgressProps");
    const open = PROGRESS_SOURCE.indexOf("{", start);
    let depth = 0;
    let end = open;
    for (; end < PROGRESS_SOURCE.length; end += 1) {
      if (PROGRESS_SOURCE[end] === "{") depth += 1;
      else if (PROGRESS_SOURCE[end] === "}" && (depth -= 1) === 0) break;
    }
    const body = PROGRESS_SOURCE.slice(open + 1, end)
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/[^\n]*/g, "");
    return Array.from(body.matchAll(/^\s*([A-Za-z_][A-Za-z0-9_]*)\??:/gm)).map(
      (match) => match[1],
    );
  })();

  it("has one row per declared member, in declaration order", () => {
    const rows = PROGRESS_PROPS.filter((row) => !row.name.startsWith("…")).map(
      (row) => row.name,
    );
    expect(rows).toEqual(declared);
  });

  it("says which members are inherited rather than declared", () => {
    const last = PROGRESS_PROPS[PROGRESS_PROPS.length - 1];
    expect(last.name).toBe("…rest");
    expect(last.description).toBeTruthy();
    expect(PROGRESS_SOURCE).toMatch(/Omit<React\.HTMLAttributes<HTMLDivElement>/);
  });

  it("prints a default only where the destructure applies one", () => {
    const withDefault = PROGRESS_PROPS.filter(
      (row) => row.default !== undefined,
    ).map((row) => row.name);
    const initialised = Array.from(
      PROGRESS_SOURCE.matchAll(/^ {6}(\w+) = [^,]+,/gm),
    ).map((match) => match[1]);
    expect(withDefault.sort()).toEqual([...initialised].sort());
  });

  it("takes each default from the runtime, not from prose", () => {
    for (const row of PROGRESS_PROPS) {
      if (row.default === undefined) continue;
      expect(PROGRESS_SOURCE, row.name).toContain(`${row.name} = ${row.default}`);
    }
  });

  it("leaves the five un-initialised props without a default", () => {
    for (const name of ["color", "tone", "motion", "label", "formatValue"]) {
      const row = PROGRESS_PROPS.find((each) => each.name === name);
      expect(row, name).toBeDefined();
      expect(row?.default, name).toBeUndefined();
      expect(PROGRESS_SOURCE, name).not.toMatch(new RegExp(`^ {6}${name} = `, "m"));
    }
  });

  it("names the palette fallback the colour chain really reaches", () => {
    expect(PROGRESS_SOURCE).toMatch(/color \?\? tone \?\? "blue"/);
    expect(PROGRESS_SOURCE).toMatch(/motion \?\? \(showShimmer \? "shimmer" : "none"\)/);
  });

  it("spreads the caller's attributes after the aria numbers it claims can be overridden", () => {
    const style = PROGRESS_SOURCE.indexOf("style={motionVars}");
    const role = PROGRESS_SOURCE.indexOf('role="progressbar"');
    const spread = PROGRESS_SOURCE.indexOf("{...(hasHeader ? {} : rest)}");
    expect(style).toBeGreaterThan(-1);
    expect(role).toBeGreaterThan(-1);
    expect(spread).toBeGreaterThan(role);
    expect(spread).toBeGreaterThan(style);
  });

  it("renders one API heading, not two", async () => {
    const view = render(<ProgressPage />);
    await settle();
    const headings = Array.from(view.container.querySelectorAll("h2")).filter(
      (node) => (node.textContent ?? "").trim().startsWith("API"),
    );
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toContain("ProgressProps");
  });
});

// ── The vocabulary the page advertises ───────────────────────────────────────

describe("the motion vocabulary is the kit's", () => {
  it("offers every motion the component exports, plus saying nothing", () => {
    const motion = PROGRESS_FIELDS.find((field) => field.id === "motion");
    expect(motion?.kind).toBe("choice");
    const values = motion?.kind === "choice" ? motion.options.map((o) => o.value) : [];
    expect(values).toEqual(["", ...PROGRESS_MOTIONS]);
  });

  it("offers the speeds and directions the kit exports, unchanged", () => {
    const speed = PROGRESS_FIELDS.find((field) => field.id === "motionSpeed");
    const direction = PROGRESS_FIELDS.find(
      (field) => field.id === "motionDirection",
    );
    expect(
      speed?.kind === "choice" ? speed.options.map((o) => o.value) : [],
    ).toEqual([...PROGRESS_MOTION_SPEEDS]);
    expect(
      direction?.kind === "choice" ? direction.options.map((o) => o.value) : [],
    ).toEqual([...PROGRESS_MOTION_DIRECTIONS]);
  });

  it("offers the corners the kit exports", () => {
    const corner = PROGRESS_FIELDS.find((field) => field.id === "corner");
    expect(
      corner?.kind === "choice" ? corner.options.map((o) => o.value) : [],
    ).toEqual([...PROGRESS_CORNERS]);
  });

  it("opens each ladder on the component's own default", () => {
    for (const id of ["size", "corner", "motionSpeed", "motionDirection"]) {
      const field = fieldOf(id);
      expect(field.default, id).toBeTruthy();
    }
    expect(fieldOf("showShimmer").default).toBe(true);
    expect(fieldOf("indeterminate").default).toBe(false);
    expect(fieldOf("showValue").default).toBe(false);
    expect(fieldOf("value").default).toBe(0);
    expect(fieldOf("min").default).toBe(0);
    expect(fieldOf("max").default).toBe(100);
    // The three props with no initializer open unset rather than on a fallback.
    for (const id of ["color", "tone", "motion", "label"]) {
      expect(fieldOf(id).default, id).toBe("");
    }
  });
});

// ── Nothing the reader reads carries a citation ──────────────────────────────

describe("reader-facing text carries no source citation", () => {
  it("keeps the citations out of the controls and their options", () => {
    for (const group of PROGRESS_GROUPS) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
    for (const field of PROGRESS_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      if (field.kind === "text" && field.placeholder !== undefined) {
        expect(hasCitation(field.placeholder), field.id).toBe(false);
      }
      for (const option of field.kind === "choice" ? field.options : []) {
        expect(hasCitation(String(option.label ?? option.value)), field.id).toBe(false);
      }
    }
  });

  it("keeps them out of the fixture's own comments and captions", () => {
    for (const source of PROGRESS_CONFIG.data ?? []) {
      expect(hasCitation(source.label), source.id).toBe(false);
      expect(hasCitation(source.note ?? ""), source.id).toBe(false);
    }
    expect(hasCitation(STAGE_CAPTION)).toBe(false);
    expect(hasCitation(SAMPLE_LABEL)).toBe(false);
  });

  it("keeps them out of the shipped example files", () => {
    for (const [name, code] of EXAMPLES) {
      expect(hasCitation(code), name).toBe(false);
    }
  });

  it("keeps them out of the three files that build the playground", () => {
    // Not only the labels: a note in the config, or a comment in the stage, ends
    // up in front of a reader too, and neither has a `react/src` to open.
    expect(hasCitation(configSource)).toBe(false);
    expect(hasCitation(stageSource)).toBe(false);
    expect(hasCitation(fixtureSource)).toBe(false);
  });

  // The citations belong in the prop table and the page's own prose. Everything
  // the playground prints — the control column, the hint, the generated snippet —
  // is the part a reader operates, and it may not carry one.
  it("renders the whole playground without one", async () => {
    const view = await open();
    await settle();
    const flat = (view.container.textContent ?? "").replace(/\s+/g, " ");
    expect(hasCitation(flat)).toBe(false);
    // The page, by contrast, is expected to carry them: an API table with no
    // line references is an API table nobody can check.
    expect(pageSource).toContain("<C>");
    expect(PROGRESS_PROPS.length).toBeGreaterThan(10);
  });

  // The prop table decodes a documented list of entities and prints anything else
  // verbatim, which is how a page ends up shipping `group&apos;s` to a reader. The
  // list lives in A11ySections.tsx; this copy fails when the two drift.
  const DECODED = new Set([
    "rsquo", "lsquo", "ldquo", "quot", "rdquo", "mdash", "ndash", "hellip",
    "rarr", "larr", "harr", "times", "middot", "nbsp", "amp", "lt", "gt",
  ]);

  it("prints no entity the prop table cannot decode", async () => {
    const table = pageSource.slice(
      0,
      pageSource.indexOf("export const ProgressPage"),
    );
    for (const found of table.matchAll(/&([a-z]+);/g)) {
      expect(DECODED.has(found[1]), `&${found[1]};`).toBe(true);
    }
    const view = render(<ProgressPage />);
    await settle();
    const flat = (view.container.textContent ?? "").replace(/\s+/g, " ");
    expect(flat).not.toMatch(/&[a-z]+;/);
  });
});

// ── The examples the page ships ──────────────────────────────────────────────

describe("the shipped examples are still the ones the page had", () => {
  const CARDS = [
    ["Every motion", "All six overlays — none, shimmer, pulse, shimmer-pulse, stripes and stripes-shimmer — at the same value.", "EveryMotion.tsx"],
    ["Size ladder", "The shared control scale — the track runs from a hairline to a chunky bar.", "SizeLadder.tsx"],
    ["Indeterminate", "Extent unknown, so the bar sweeps and no percentage is shown — and no aria-valuenow is published.", "Indeterminate.tsx"],
    ["Custom range", "An arbitrary min–max with its own units, formatted for the label and for aria-valuetext.", "CustomRange.tsx"],
  ] as const;

  it("shows each card with the title and copy it has always had", async () => {
    const view = render(<ProgressPage />);
    await settle();
    const flat = (view.container.textContent ?? "").replace(/\s+/g, " ");
    for (const [title, description, filename] of CARDS) {
      expect(flat, title).toContain(title);
      expect(flat, filename).toContain(description);
      expect(pageSource, filename).toContain(`filename="${filename}"`);
    }
  });

  it("keeps the four raw imports the cards print from", () => {
    for (const filename of ["EveryMotion", "SizeLadder", "Indeterminate", "CustomRange"]) {
      expect(pageSource).toContain(`./examples/${filename}.tsx?raw`);
    }
  });
});

// ── The readout against an independent read ──────────────────────────────────

describe("the readout agrees with a second reader", () => {
  const STATES: ((view: View) => void | Promise<void>)[] = [
    async () => undefined,
    async (view) => {
      typeInto(view, "label", "Restoring image");
      flip(view, "showValue");
    },
    async (view) => {
      flip(view, "indeterminate");
    },
    async (view) => {
      choose(view, "motion", "stripes");
      choose(view, "motionSpeed", "slow");
    },
    async (view) => {
      setNumber(view, "min", 10);
      setNumber(view, "max", 90);
      setNumber(view, "value", 55);
    },
  ];

  it("row for row, through five different states", async () => {
    const view = await open();
    for (const apply of STATES) {
      await apply(view);
      await settle();
      const expected = truth(view);
      if (!expected) continue;
      const rows = {
        host: readout(view, "host"),
        role: readout(view, "role"),
        now: readout(view, "now"),
        text: readout(view, "text"),
        range: readout(view, "range"),
        fill: readout(view, "fill"),
        overlays: readout(view, "overlays"),
        readout: readout(view, "readout"),
      };
      expect(rows, JSON.stringify(rows)).toEqual({
        host: expected.host,
        role: expected.role,
        now: expected.now,
        text: expected.text,
        range: expected.range,
        fill: expected.width,
        overlays: expected.overlays,
        readout: expected.readout,
      });
    }
  });

  it("is not driven by a state it merely mirrors", async () => {
    const view = await open();
    // The plate says the bar is a progressbar even when the reader never touched
    // the one control that could change it; the row is a reading, not a restatement.
    expect(readout(view, "role")).toBe("progressbar");
    expect(PROGRESS_FIELDS.every((field) => field.label !== "role")).toBe(true);
    expect(stateOf(view, "indeterminate")).toBe(false);
  });
});

const stateOf = (view: View, id: string): boolean => {
  const field = fieldOf(id);
  if (field.kind !== "toggle") throw new Error(`"${id}" is not a toggle`);
  const box = fieldBox(view, id);
  const switchNode = box.querySelector<HTMLElement>('[role="switch"]');
  if (switchNode) return switchNode.getAttribute("aria-checked") === "true";
  const checkbox = box.querySelector<HTMLInputElement>("input[type='checkbox']");
  if (!checkbox) throw new Error(`"${id}" has no switch to read`);
  return checkbox.checked === true;
};
