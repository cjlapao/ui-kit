/**
 * The Multi Progress Bar playground's stage, driven the way a reader drives it:
 * the knobs in the control column, and nothing else — there is no key handler in
 * this component to drive it with.
 *
 * Three rules hold here. Every sentence in the report under the bar is a reading
 * of the rendered document by the same `meterFactsOf` the stage uses, so a row
 * cannot repeat a knob back to the reader. jsdom lays nothing out, so the claims
 * are about published ARIA, the inline widths and heights the component itself
 * sets, the classes it puts on the track and the dots, and which overlay elements
 * a prop drew — never about where a bar appears on a screen. And the strings the
 * kit prints itself, the fallback name and the separator in the tooltip, are
 * compared against the fixture's copies, never retyped.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import MultiProgressBarPage from "./MultiProgressBarPage";
import MultiProgressBarPlayground from "./MultiProgressBarPlayground";
import {
  APP_COPY,
  CAPTION_ATTR,
  CUSTOM_ATTR,
  EMPTY_FACTS,
  FACT_ATTR,
  FACT_LABELS,
  KIT_COPY,
  METER_ATTR,
  METER_KEYS,
  METER_KEYLESS,
  NAMED_TONES,
  RAW_CLASSES,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  SERIES_ICONS,
  STAGE_ATTR,
  STAGE_CLASS,
  captionOf,
  factRowsOf,
  meterFactsOf,
} from "./multiProgressBarFixture";
import {
  GROUPS,
  MULTI_PROGRESS_BAR_CONFIG,
  multiProgressBarPropsOf,
  seriesOf,
} from "./multiProgressBarPlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

afterEach(cleanup);

type View = ReturnType<typeof render>;

const settle = async (ms = 20): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground with every control group expanded. */
const open = (): View => {
  const view = render(<MultiProgressBarPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

const stage = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const mount = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${METER_ATTR}]`);
  if (!node) throw new Error("no meter mount");
  return node;
};

const meterEl = (view: View): HTMLElement => {
  const node = mount(view).querySelector<HTMLElement>(SELECTORS.meter);
  if (!node) throw new Error("no meter element");
  return node;
};

const facts = (view: View) => meterFactsOf(root(view));

const report = (view: View, which: string): string =>
  view.container
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const field = (id: string): PlaygroundField => {
  const found = MULTI_PROGRESS_BAR_CONFIG.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const holder = (view: View, id: string): HTMLElement => {
  const label = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${label}`);
};

const flip = async (view: View, id: string): Promise<void> => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
  await settle();
};

const chooseTo = async (view: View, id: string, value: string): Promise<void> => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value } });
    await settle();
    return;
  }
  const option = optionsOf(picked).find((each) => each.value === value);
  if (!option) throw new Error(`no option ${value} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
  await settle();
};

const typeInto = async (view: View, id: string, value: string): Promise<void> => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!input) throw new Error(`${id} has no input`);
  fireEvent.change(input, { target: { value } });
  await settle();
};

const hasControl = (view: View, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const sliceNodes = (view: View): HTMLElement[] =>
  Array.from(mount(view).querySelectorAll<HTMLElement>(SELECTORS.slice));

const rowNodes = (view: View): HTMLElement[] =>
  Array.from(mount(view).querySelectorAll<HTMLElement>(SELECTORS.legendRow));

/* React fires onMouseEnter from a delegated mouseover, so a plain mouseEnter
   never reaches the component: this is how a pointer gets onto a slice. */
const pointAt = async (node: HTMLElement): Promise<void> => {
  fireEvent.mouseOver(node, { clientX: 40, clientY: 20, bubbles: true });
  await settle();
};

const pointAway = async (node: HTMLElement): Promise<void> => {
  fireEvent.mouseOut(node, { bubbles: true });
  await settle();
};

/* The tooltip is the only thing this component puts directly on the body, as a
   portal; the control column has its own pointer-events-none furniture. */
const tooltip = (): HTMLElement | null =>
  (Array.from(document.body.children).find(
    (node) => node.className.includes("z-[9999]") && node.className.includes("pointer-events-none"),
  ) as HTMLElement | null) ?? null;

/* ---------------------------------------------------- the frame it opens with */

describe("the stage the page opens with", { timeout: 30000 }, () => {
  it("is still the frame the page had: a capsule breakdown under a max-w-lg", async () => {
    const view = open();
    await settle();
    expect(stage(view).querySelector("div.max-w-lg")).not.toBeNull();
    expect(view.container.querySelector(`.${STAGE_CLASS}`)).not.toBeNull();
    const heading = meterEl(view).firstElementChild;
    expect(heading?.textContent ?? "").toContain(APP_COPY.heading);
    expect(heading?.textContent ?? "").toContain(APP_COPY.secondary);
    expect(heading?.textContent ?? "").toContain(APP_COPY.total);
    expect(root(view).textContent).toContain(APP_COPY.tooltipHint);
  });

  it("publishes a named meter at the capsule total, with every slice in the sentence", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    expect(seen.present).toBe(true);
    expect(seen.name).toBe(APP_COPY.heading);
    expect(seen.min).toBe("0");
    expect(seen.max).toBe("20");
    expect(seen.now).toBe("20");
    expect(seen.published).toBe(
      "Running: 12 (60.0%), Paused: 4 (20.0%), Stopped: 3 (15.0%), Failed: 1 (5.0%)",
    );
    expect(seen.busy).toBe("");
    expect(seen.orientation).toBe("horizontal");
  });

  it("stacks four slices in palette order at the shares the ceiling gives them", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    expect(seen.slices.map((slice) => slice.fill)).toEqual([
      "bg-red-500",
      "bg-orange-500",
      "bg-amber-500",
      "bg-yellow-500",
    ]);
    expect(seen.slices.map((slice) => slice.size)).toEqual([
      "width: 60%",
      "width: 20%",
      "width: 15%",
      "width: 5%",
    ]);
    expect(seen.slices.every((slice) => slice.hoverable)).toBe(true);
  });

  it("draws a track whose thickness comes from the md token, and reports it", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    expect(seen.track).toBe("height: 10px");
    expect(seen.trackClass).toContain("rounded-full");
    expect(seen.trackClass).toContain("shadow-inner");
    expect(report(view, FACT_LABELS.track)).toBe("height: 10px");
  });

  it("lists four legend rows that read the value, then the name", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    expect(seen.rows.map((row) => row.text)).toEqual([
      "12Running",
      "4Paused",
      "3Stopped",
      "1Failed",
    ]);
    expect(seen.rows.every((row) => row.hasDot)).toBe(true);
    expect(seen.legendClass).toContain("flex-row");
  });

  it("answers with one row per fact the reader is owed", async () => {
    const view = open();
    await settle();
    const rows = factRowsOf(facts(view));
    // One row per fact, and the id row only once there is an id to name.
    expect(rows).toHaveLength(Object.values(FACT_LABELS).length - 1);
    for (const row of rows) {
      expect(report(view, row.label)).toBe(row.read);
    }
    expect(view.container.querySelectorAll(`[${REPORT_ATTR}]`)).toHaveLength(1);
  });

  it("says what the picture is, in the caption, from the same reading", async () => {
    const view = open();
    await settle();
    expect(caption(view)).toBe(captionOf(facts(view)));
    expect(caption(view)).toContain("4 slices for 4 legend rows");
  });
});

/* ------------------------------------------------------- the ceiling and sum */

describe("the ceiling, the floor and the figure", { timeout: 30000 }, () => {
  it("takes the ceiling under its older name and still measures to it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "upperVia", "total");
    expect(facts(view).max).toBe("20");
    expect(report(view, FACT_LABELS.ceiling)).toBe("20");
  });

  it("falls back to the component's own hundred when neither is passed", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "upperVia", "neither");
    expect(facts(view).max).toBe("100");
    expect(facts(view).now).toBe("20");
  });

  it("measures shares from a raised floor but keeps the figure the raw sum", async () => {
    const view = open();
    await settle();
    await typeInto(view, "min", "10");
    const seen = facts(view);
    expect(seen.min).toBe("10");
    expect(seen.now).toBe("20");
    expect(seen.slices.map((slice) => slice.size)).toEqual([
      "width: 20%",
      "width: 0%",
      "width: 0%",
      "width: 0%",
    ]);
  });

  it("keeps every slice drawn at the floor, because zero is a value and not a filter", async () => {
    const view = open();
    await settle();
    await typeInto(view, "min", "10");
    expect(sliceNodes(view)).toHaveLength(4);
    expect(facts(view).slices.every((slice) => slice.hoverable)).toBe(true);
  });

  it("shrinks the whole stack together when the values overflow the ceiling", async () => {
    const view = open();
    await settle();
    await flip(view, "overflow");
    const seen = facts(view);
    expect(seen.slices).toHaveLength(4);
    expect(seen.now).toBe("60");
    expect(seen.slices.map((slice) => Number(slice.size.replace(/[^0-9.]/g, "")))).toEqual([
      45.45454545454545, 27.272727272727273, 20.454545454545453, 6.818181818181818,
    ]);
    expect(caption(view)).toContain("4 slices for 4 legend rows");
  });

  it("drops a series under the floor from the stack while the figure still counts it", async () => {
    const view = open();
    await settle();
    await flip(view, "negativeFirst");
    const seen = facts(view);
    expect(seen.slices).toHaveLength(3);
    expect(seen.rows).toHaveLength(4);
    expect(seen.now).toBe("5");
    expect(seen.published).not.toContain("Running");
    expect(report(view, FACT_LABELS.slices)).toContain("3");
  });

  it("keeps a series at zero in the legend and gives it no slice at all", async () => {
    const view = open();
    await settle();
    await flip(view, "zeroLast");
    const seen = facts(view);
    expect(seen.slices).toHaveLength(3);
    expect(seen.rows).toHaveLength(4);
    expect(seen.rows[3]?.text).toBe("0Failed");
    expect(seen.published).not.toContain("Failed");
    expect(caption(view)).toContain("the rows with no slice are the ones at or below the floor");
  });

  it("counts the series the reader asks for and stops at the pool", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "seriesCount", "2");
    expect(facts(view).rows).toHaveLength(2);
    await chooseTo(view, "seriesCount", "5");
    expect(facts(view).rows).toHaveLength(5);
    expect(facts(view).slices).toHaveLength(5);
  });
});

/* -------------------------------------------------------------- the legend */

describe("the legend, which is not the same list as the stack", { timeout: 30000 }, () => {
  it("can be switched off, and off the older way too", async () => {
    const view = open();
    await settle();
    await flip(view, "showLabels");
    expect(mount(view).querySelector(SELECTORS.legend)).toBeNull();
    expect(report(view, FACT_LABELS.legend)).toBe("No legend");
    expect(sliceNodes(view)).toHaveLength(4);

    const other = open();
    await settle();
    await flip(other, "hideLegend");
    expect(mount(other).querySelector(SELECTORS.legend)).toBeNull();
  });

  it("rounds the share it prints while the published sentence keeps a decimal", async () => {
    const view = open();
    await settle();
    await flip(view, "showPercent");
    expect(rowNodes(view)[0]?.textContent).toContain("(60%)");
    expect(facts(view).published).toContain("60.0%");
  });

  it("prints a formatted value where the raw figure stood, in the legend only", async () => {
    const view = open();
    await settle();
    await flip(view, "displayValues");
    expect(rowNodes(view)[0]?.textContent).toContain("12 of 20");
    expect(facts(view).published).toContain("Running: 12 ");
  });

  it("puts the legend before the bar by reversing the column, not by moving nodes", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "labelPosition", "start");
    expect(meterEl(view).querySelector("div.flex-col-reverse")).not.toBeNull();
  });

  it("lays the legend out as a column without touching the bar's axis", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "labelOrientation", "vertical");
    expect(facts(view).legendClass).toContain("flex-col");
    expect(facts(view).orientation).toBe("horizontal");
    expect(facts(view).slices[0]?.size).toContain("width:");
  });

  it("stands an icon where the dot would have been, tinted with the series accent", async () => {
    const view = open();
    await settle();
    await flip(view, "icons");
    const seen = facts(view);
    expect(seen.rows.every((row) => row.hasIcon)).toBe(true);
    expect(seen.rows.some((row) => row.hasDot)).toBe(false);
    const wrap = rowNodes(view)[0]?.querySelector("span.flex.items-center");
    expect(wrap).toBeDefined();
    expect(wrap?.className).toContain("text-red-600");
    expect((wrap?.childElementCount ?? 0)).toBeGreaterThan(0);
  });

  it("names a tone the page chose instead of the one the palette would have picked", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "toning", "named");
    expect(facts(view).slices.map((slice) => slice.fill)).toEqual(
      NAMED_TONES.slice(0, 4).map((tone) => `bg-${tone}-500`),
    );
  });

  it("lets a raw class win over the tone, which is the trouble with raw classes", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "toning", "raw");
    expect(facts(view).slices.map((slice) => slice.fill)).toEqual(
      RAW_CLASSES.slice(0, 4),
    );
  });
});

/* ------------------------------------------------ the legend that reads on */

/**
 * The five-series breakdown, opened at a page of three: the one shape the
 * playground can reach in which rows exist in the data and not in the document.
 */
describe("the legend that reads on", { timeout: 30000 }, () => {
  const openCapped = async (rowsOpen = "3"): Promise<View> => {
    const view = open();
    await settle();
    await chooseTo(view, "seriesCount", "5");
    await typeInto(view, "maxVisibleLabels", rowsOpen);
    return view;
  };

  const pane = (view: View): HTMLElement | null =>
    mount(view).querySelector<HTMLElement>(SELECTORS.capFrame);

  const control = (view: View): HTMLElement => {
    const node = mount(view).querySelector<HTMLElement>("button");
    if (!node) throw new Error("no control under the legend");
    return node;
  };

  it("opens at the page the knob set and leaves the rest out of the document", async () => {
    const view = await openCapped("3");
    expect(rowNodes(view).map((row) => row.textContent?.trim())).toEqual([
      "12Running",
      "4Paused",
      "3Stopped",
    ]);
    // The bar is uncapped: every share is drawn, folded or not.
    expect(sliceNodes(view)).toHaveLength(5);
    expect(pane(view)).not.toBeNull();
  });

  it("keeps the folded rows in the sentence the meter publishes", async () => {
    const view = await openCapped("3");
    // The window is a sight, not a filter: what is folded is still announced.
    expect(facts(view).published.split(", ")).toHaveLength(5);
    expect(facts(view).published).toContain("Queued: 2");
    expect(facts(view).rows.map((row) => row.text)).not.toContain("2Queued");
  });

  it("puts the control outside the window, so the page keeps all of its height", async () => {
    const view = await openCapped("3");
    const box = pane(view);
    if (!box) throw new Error("no legend window");
    // Inside the frame: the list. Beside it: the control. Never the reverse.
    expect(box.querySelector(SELECTORS.legend)).not.toBeNull();
    expect(box.querySelector("button")).toBeNull();
    expect(box.parentElement?.querySelector("button")?.textContent?.trim()).toBe(
      KIT_COPY.loadMore,
    );
    expect(control(view).textContent?.trim()).toBe(KIT_COPY.loadMore);
    expect(control(view).getAttribute("aria-expanded")).toBe("false");
    expect(control(view).getAttribute("aria-controls")).toBe(
      mount(view).querySelector(SELECTORS.legend)?.id,
    );
    expect(facts(view).cap.windowed).toBe(true);
  });

  it("opens the next page under the same window, and renames its own control", async () => {
    const view = await openCapped("3");
    fireEvent.click(control(view));
    await settle();
    expect(rowNodes(view).map((row) => row.textContent?.trim())).toEqual([
      "12Running",
      "4Paused",
      "3Stopped",
      "1Failed",
      "2Queued",
    ]);
    expect(control(view).textContent?.trim()).toBe(KIT_COPY.showLess);
    expect(control(view).getAttribute("aria-expanded")).toBe("true");
    // Still a window, not the bare list: four at a time was the ask, not three.
    expect(pane(view)).not.toBeNull();
  });

  it("folds back to the first page, which is the one place the window moves", async () => {
    const view = await openCapped("2");
    fireEvent.click(control(view));
    await settle();
    expect(rowNodes(view)).toHaveLength(4);
    // Two at a time against five series: the second press is the last page,
    // and only a third one has anything to fold.
    fireEvent.click(control(view));
    await settle();
    expect(rowNodes(view)).toHaveLength(5);
    expect(control(view).textContent?.trim()).toBe(KIT_COPY.showLess);
    fireEvent.click(control(view));
    await settle();
    expect(rowNodes(view)).toHaveLength(2);
    expect(control(view).textContent?.trim()).toBe(KIT_COPY.loadMore);
  });

  it("says in the report what is open, in the same words the caption uses", async () => {
    const view = await openCapped("3");
    expect(report(view, FACT_LABELS.cap)).toContain("3 open rows");
    expect(caption(view)).toContain("3 of them open in a window");
    expect(caption(view)).toContain(KIT_COPY.loadMore);
    expect(caption(view)).toBe(captionOf(facts(view)));
  });

  it("takes the control's words from the page when the page has its own", async () => {
    const view = await openCapped("3");
    await typeInto(view, "loadMoreLabel", "Read on");
    expect(control(view).textContent?.trim()).toBe("Read on");
    expect(mount(view).textContent).not.toContain(KIT_COPY.loadMore);
  });

  it("renders the whole legend, and no control at all, when the cap is not a cap", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "seriesCount", "5");
    // Four open of five is not a page: the list stands as it always did.
    await typeInto(view, "maxVisibleLabels", "5");
    expect(pane(view)).toBeNull();
    expect(mount(view).querySelector("button")).toBeNull();
    expect(rowNodes(view)).toHaveLength(5);
    expect(report(view, FACT_LABELS.cap)).toContain("nothing folded");

    await typeInto(view, "maxVisibleLabels", "0");
    expect(pane(view)).toBeNull();
    expect(rowNodes(view)).toHaveLength(5);
  });
});

/* ------------------------------------------------------------------ the bar */

describe("the bar itself", { timeout: 30000 }, () => {
  it("takes the thickness the size token carries, and an override over it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "size", "xl");
    expect(facts(view).track).toBe("height: 16px");
    await chooseTo(view, "thickness", "6");
    expect(facts(view).track).toBe("height: 6px");
  });

  it("turns the stack into heights when the axis is vertical", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "orientation", "vertical");
    const seen = facts(view);
    expect(seen.orientation).toBe("vertical");
    expect(seen.slices[0]?.size).toContain("height: 60%");
    expect(seen.track).toContain("width: 10px");
    expect(seen.track).toContain("height: 200px");
  });

  it("takes a track length that only a vertical bar can use", async () => {
    const view = open();
    await settle();
    expect(hasControl(view, "trackLength")).toBe(false);
    await chooseTo(view, "orientation", "vertical");
    expect(hasControl(view, "trackLength")).toBe(true);
    await typeInto(view, "trackLength", "320px");
    expect(facts(view).track).toContain("height: 320px");
  });

  it("keeps the track when the bar has nothing to draw, because a track is not a slice", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "seriesCount", "1");
    await typeInto(view, "min", "20");
    const seen = facts(view);
    expect(seen.slices).toHaveLength(1);
    expect(seen.slices[0]?.size).toBe("width: 0%");
    expect(seen.block).toBe("bar");
  });
});

/* ---------------------------------------------------------------- the blocks */

describe("the blocks that stand where the bar was", { timeout: 30000 }, () => {
  it("pulses a skeleton that keeps the meter published and marks it busy", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataState", "loading");
    const seen = facts(view);
    expect(seen.block).toBe("skeleton");
    expect(seen.busy).toBe("true");
    expect(seen.slices).toHaveLength(0);
    expect(seen.pulse).toBeGreaterThan(0);
    expect(seen.now).toBe("20");
    expect(mount(view).querySelector(SELECTORS.meter)).not.toBeNull();
  });

  it("replaces the bar with the kit's error block and prints the reason the page gave", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataState", "error");
    const seen = facts(view);
    expect(seen.block).toBe("error");
    expect(meterEl(view).textContent).toContain(APP_COPY.error);
    expect(meterEl(view).textContent).toContain(KIT_COPY.errorTitle);
    expect(seen.now).toBe("20");
  });

  it("brings the bar back when the reason is emptied, because an empty string is not an error", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataState", "error");
    await typeInto(view, "errorText", "");
    expect(facts(view).block).toBe("bar");
  });

  it("shows the component's own line when the page has nothing to say about the empty", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataState", "empty");
    const seen = facts(view);
    expect(seen.block).toBe("empty");
    expect(meterEl(view).textContent).toContain(KIT_COPY.empty);
    expect(seen.present).toBe(true);
  });

  it("takes the empty line from the page when the page has one", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataState", "empty");
    await typeInto(view, "emptyMessage", "No capsules in this run");
    expect(meterEl(view).textContent).toContain("No capsules in this run");
    expect(meterEl(view).textContent).not.toContain(KIT_COPY.empty);
  });

  it("hands a block over to the page and leaves the meter alone", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataState", "loading");
    await flip(view, "customFallback");
    const seen = facts(view);
    expect(seen.block).toBe("custom");
    expect(mount(view).querySelector(`[${CUSTOM_ATTR}]`)).not.toBeNull();
    expect(seen.present).toBe(true);
    expect(seen.name).toBe(APP_COPY.heading);
  });

  it("says in the caption that the block is not the bar", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataState", "loading");
    expect(caption(view)).not.toContain("slices for");
  });
});

/* --------------------------------------------------------------- the meter */

describe("what the meter publishes, and what the reader can overwrite", { timeout: 30000 }, () => {
  it("names itself Breakdown when the page gives it no heading and no name", async () => {
    const view = open();
    await settle();
    await typeInto(view, "heading", "");
    await typeInto(view, "secondary", "");
    await typeInto(view, "totalLabel", "");
    const seen = facts(view);
    expect(seen.name).toBe(KIT_COPY.fallbackName);
    expect(seen.header).toBe("");
    expect(report(view, FACT_LABELS.header)).toBe("No heading block");
  });

  it("prefers the name the page supplies over the heading it was given", async () => {
    const view = open();
    await settle();
    await typeInto(view, "ariaLabel", "Capsule usage by state");
    expect(facts(view).name).toBe("Capsule usage by state");
    expect(meterEl(view).firstElementChild?.textContent).toContain(APP_COPY.heading);
  });

  it("puts an id and the page's classes on the meter element itself", async () => {
    const view = open();
    await settle();
    await typeInto(view, "meterId", "capsule-meter");
    await typeInto(view, "wrapperClassName", "mt-6");
    expect(meterEl(view).id).toBe("capsule-meter");
    expect(meterEl(view).className).toContain("mt-6");
    expect(meterEl(view).className).toContain("w-full");
    expect(report(view, FACT_LABELS.nameless)).not.toBe("");
  });

  it("hides the id row when there is no id to name", async () => {
    const view = open();
    await settle();
    expect(facts(view).idOnMeter).toBe("");
    expect(factRowsOf(EMPTY_FACTS).some((row) => row.read === "No meter element")).toBe(true);
  });
});

/* ------------------------------------------------------------------- hover */

describe("hover, which only a pointer produces", { timeout: 30000 }, () => {
  it("follows the cursor with the slice's value and share, outside the bar", async () => {
    const view = open();
    await settle();
    await pointAt(sliceNodes(view)[1] as HTMLElement);
    const seen = tooltip();
    expect(seen).not.toBeNull();
    expect(seen?.textContent).toContain("Paused");
    expect(seen?.textContent).toContain("4");
    expect(seen?.textContent).toContain("20.0%");
    expect(seen?.textContent).toContain(KIT_COPY.separator);
    expect(mount(view).contains(seen)).toBe(false);
  });

  it("dims the neighbours and raises the hovered slice's own dot", async () => {
    const view = open();
    await settle();
    const first = sliceNodes(view)[0] as HTMLElement;
    await pointAt(first);
    expect(first.className).toContain("brightness-110");
    expect(sliceNodes(view)[1]?.className).toContain("opacity-25");
    expect(facts(view).rows[0]?.dotRaised).toBe(true);
    expect(facts(view).rows[1]?.dotRaised).toBe(false);
  });

  it("lights the legend row of the same key, from the bar", async () => {
    const view = open();
    await settle();
    await pointAt(sliceNodes(view)[2] as HTMLElement);
    expect(rowNodes(view)[2]?.className).toContain("text-neutral-900");
    expect(rowNodes(view)[1]?.className).toContain("opacity-40");
    expect(tooltip()?.textContent).toContain("Stopped");
  });

  it("is gone the moment the pointer leaves", async () => {
    const view = open();
    await settle();
    const first = sliceNodes(view)[0] as HTMLElement;
    await pointAt(first);
    expect(tooltip()).not.toBeNull();
    await pointAway(first);
    expect(tooltip()).toBeNull();
    expect(facts(view).rows[0]?.dotRaised).toBe(false);
  });

  it("answers a legend row without a tooltip, because the row is not the slice", async () => {
    const view = open();
    await settle();
    await pointAt(rowNodes(view)[0] as HTMLElement);
    expect(tooltip()).toBeNull();
    expect(facts(view).rows[0]?.dotRaised).toBe(true);
  });

  it("reports that nothing in the bar answers the keyboard", async () => {
    const view = open();
    await settle();
    expect(report(view, FACT_LABELS.hover)).toContain("none of them answers the keyboard");
    expect(meterEl(view).querySelector("button, a, [tabindex]")).toBeNull();
  });
});

/* --------------------------------------------------------------- the props */

describe("what the knobs actually hand the component", { timeout: 30000 }, () => {
  it("starts from the shape the page opened with", () => {
    const props = multiProgressBarPropsOf({} as PlaygroundState);
    expect(props.label).toBe(APP_COPY.heading);
    expect(props.secondaryLabel).toBe(APP_COPY.secondary);
    expect(props.totalLabel).toBe(APP_COPY.total);
    expect(props.size).toBe("md");
    expect(props.max).toBe(20);
    expect(props.orientation).toBe("horizontal");
    expect(props.showLabels).toBeUndefined();
    expect(props.height).toBeUndefined();
    expect(props.barSize).toBeUndefined();
    expect(props.error).toBeUndefined();
    expect((props.series as unknown[]).length).toBe(4);
  });

  it("builds the breakdown the reader described, in one call", () => {
    const series = seriesOf({
      seriesCount: "3",
      toning: "named",
      icons: true,
      displayValues: true,
    } as PlaygroundState);
    expect(series).toHaveLength(3);
    expect(series[0]).toEqual({
      key: "running",
      label: "Running",
      value: 12,
      tone: NAMED_TONES[0],
      icon: SERIES_ICONS[0],
      displayValue: "12 of 20",
    });
    expect(seriesOf({ dataState: "empty" } as PlaygroundState)).toEqual([]);
  });

  it("keeps the levers that only shape the data out of the props", () => {
    const props = multiProgressBarPropsOf({
      seriesCount: "2",
      overflow: true,
      toning: "raw",
      upperVia: "total",
    } as PlaygroundState);
    expect(props).not.toHaveProperty("seriesCount");
    expect(props).not.toHaveProperty("overflow");
    expect(props).not.toHaveProperty("toning");
    expect(props).toHaveProperty("total", 20);
    expect(props).not.toHaveProperty("max");
  });

  it("leaves the controls the state hides out of the column", async () => {
    const view = open();
    await settle();
    expect(hasControl(view, "max")).toBe(true);
    expect(hasControl(view, "total")).toBe(false);
    await chooseTo(view, "upperVia", "total");
    expect(hasControl(view, "max")).toBe(false);
    expect(hasControl(view, "total")).toBe(true);
    expect(hasControl(view, "errorText")).toBe(false);
    await chooseTo(view, "dataState", "error");
    expect(hasControl(view, "errorText")).toBe(true);
  });
});

/* --------------------------------------------------------------- the labels */

describe("what the page and its controls promise", { timeout: 30000 }, () => {
  it("keeps every citation out of the control column", () => {
    for (const group of GROUPS) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
    for (const each of MULTI_PROGRESS_BAR_CONFIG.fields) {
      expect(hasCitation(each.label), each.label).toBe(false);
      for (const option of optionsOf(each)) {
        expect(hasCitation(option.label), option.label).toBe(false);
      }
      if ("placeholder" in each && typeof each.placeholder === "string") {
        expect(hasCitation(each.placeholder), each.placeholder).toBe(false);
      }
    }
    for (const source of MULTI_PROGRESS_BAR_CONFIG.data ?? []) {
      expect(hasCitation(source.label), source.label).toBe(false);
      expect(hasCitation(source.note ?? ""), source.note ?? "").toBe(false);
    }
  });

  it("keeps the reader-facing copy free of source line numbers", async () => {
    const view = open();
    await settle();
    for (const label of Object.values(FACT_LABELS)) {
      expect(hasCitation(label), label).toBe(false);
      expect(hasCitation(report(view, label)), label).toBe(false);
    }
    expect(hasCitation(caption(view))).toBe(false);
    expect(hasCitation(APP_COPY.tooltipHint)).toBe(false);
    const page = render(<MultiProgressBarPage />);
    expect(page.container.textContent).toContain("Multi Progress Bar");
    expect(page.container.textContent).toContain("meter");
  });

  it("puts exactly one binding in the keyboard table, and it is the one that exists", () => {
    expect(METER_KEYS).toHaveLength(1);
    expect(METER_KEYS[0]?.keys).toEqual(["Tab"]);
    for (const row of METER_KEYLESS) {
      expect(row.keys.length).toBeGreaterThan(0);
    }
  });
});
