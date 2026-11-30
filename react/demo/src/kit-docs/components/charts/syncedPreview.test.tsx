import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { SyncedChartPlayground } from "./SyncedChartPlayground";
import { SYNCED_CONFIG } from "./syncedPlayground";
import {
  A_NAME_DEFAULT,
  AUTO_DOMAIN_A,
  A_REPORT_ATTR,
  B_NAME_DEFAULT,
  B_REPORT_ATTR,
  C_NAME,
  C_REPORT_ATTR,
  CARD_SELECTOR,
  CELL_A_ATTR,
  CELL_B_ATTR,
  CELL_C_ATTR,
  GROUP_REPORT_ATTR,
  HINT_CLEAR,
  HINT_CLOCKS,
  HINT_JOIN,
  HINT_LEAD,
  HINT_LEGENDS,
  HINT_MID_HEIGHT,
  HINT_STALE,
  HINT_TALK_AND_LISTEN,
  KIT_ARIA_FALLBACK,
  KIT_EMPTY_WORDS,
  MONTH_LABELS,
  PANEL_HINT_ATTR,
  PAIR_REPORT_ATTR,
  PLOT_SELECTOR,
  SCOPE_REPORT_ATTR,
  STAGE_ATTR,
  X_AXIS_SELECTOR,
  Y_AXIS_SELECTOR,
  ariaLabelFor,
  cardHeaderOf,
  cardOf,
  cardRowsOf,
  cardStyleOf,
  cellOf,
  clipWidthsOf,
  crosshairShapeOf,
  crosshairStrokeOf,
  emptyCoverOf,
  legendChipsOf,
  markCountOf,
  plotOf,
  pointerLayerOf,
  seriesGroupsOf,
  tickXOf,
  valueAt,
} from "./syncedFixture";

/**
 * Guards for the synced-charts stage.
 *
 * Every claim below is a fact about elements the kit painted in jsdom, read
 * through the fixture's scrapers. The page is about what one chart *does* after
 * another one was pointed at, so the assertions are mostly about two cells at
 * once: a card that appeared on a chart nobody touched, a crosshair standing at
 * the pixel that chart's own scale chose for a name it was told, a card that
 * stayed up naming a month nobody is pointing at any more. Nothing is asserted
 * from a model of the join; the numbers come out of the document.
 *
 * Three measured things the tests keep returning to, all read off
 * `react/src/components/chart/react/`:
 *
 *   - `ChartGroup.tsx` hands a broadcast to every member **except the sender**,
 *     which shows up here as the chart under the pointer keeping the pointer's
 *     own height while its neighbour is anchored at the middle of its own plot.
 *   - `ChartRoot.tsx`'s inbound path needs an x scale and returns before
 *     touching the hover state when it has none — so a category a member has
 *     never been given is not a clear, and two members can be naming two months
 *     at once.
 *   - The crosshair is painted by the root whenever it holds hover state, with
 *     no reference to the hover flag, while the pointer layer is behind that
 *     flag: a member can be prevented from asking and not from answering.
 *
 * jsdom shapes the rest. There is no layout, so a plot is laid out at the kit's
 * 800-px fallback and only its own height moves it; a pointer is put on a plot
 * by giving its image a rectangle, which is how the hover claims are measured.
 * Nearly every test starts from `still()`, which asks the kit for
 * `animation={false}` first, because the entrance runs on a clock jsdom does not
 * advance between `act()` calls; the motion tests are the exception.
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
  for (let round = 0; round < rounds; round++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
  }
};

/** The panel keeps its groups collapsed and mounts a group's controls only once
 * it is open, so opening means clicking until the last group has arrived. */
const open = async (): Promise<View> => {
  const view = render(<SyncedChartPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "motion")) break;
  }
  return view;
};

/** The stage with the kit's own entrance switched off. */
const still = async (): Promise<View> => {
  const view = await open();
  choose(view, "motion", "none");
  await settle();
  return view;
};

// ── Stage pieces ─────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const cell = (view: View, attribute: string): HTMLElement => cellOf(stage(view), attribute);

const report = (view: View, attribute: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[${attribute}]`);
  if (!node) throw new Error(`no report under ${attribute}`);
  return (node.textContent ?? "").replace(/\s+/g, " ").trim();
};

const groupReport = (view: View): string => report(view, GROUP_REPORT_ATTR);
const aReport = (view: View): string => report(view, A_REPORT_ATTR);
const bReport = (view: View): string => report(view, B_REPORT_ATTR);
const cReport = (view: View): string => report(view, C_REPORT_ATTR);
const pairReport = (view: View): string => report(view, PAIR_REPORT_ATTR);
const scopeReport = (view: View): string => report(view, SCOPE_REPORT_ATTR);

const hint = (view: View): string => {
  const node = view.container.querySelector<HTMLElement>(`[${PANEL_HINT_ATTR}]`);
  if (!node) throw new Error("no panel hint");
  return (node.textContent ?? "").replace(/\s+/g, " ").trim();
};

const flat = (value: string): string => value.replace(/\s+/g, " ").trim();

const plotTag = (view: View, attribute: string): string => {
  const node = plotOf(cell(view, attribute));
  return node ? node.tagName.toLowerCase() : "";
};

const plotHeight = (view: View, attribute: string): number =>
  Number(plotOf(cell(view, attribute))?.getAttribute("height") ?? 0);

const cardsUp = (view: View, attribute: string): HTMLElement | null =>
  cardOf(cell(view, attribute));

const cardsUpCount = (view: View): number =>
  stage(view).querySelectorAll(CARD_SELECTOR).length;

const crosshair = (view: View, attribute: string) => crosshairShapeOf(cell(view, attribute));

// ── Controls ─────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = SYNCED_CONFIG.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const box = node.parentElement;
    if (box) seen.add(box);
  }
  return Array.from(seen);
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const box = labelBoxes(view, labelOf(id)).find((node) => node.querySelector(CONTROL_ROW));
  if (!box) throw new Error(`no control labelled "${labelOf(id)}"`);
  return box;
};

const has = (view: View, id: string): boolean => labelBoxes(view, labelOf(id)).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const field = SYNCED_CONFIG.fields.find((each) => each.id === id);
  const option =
    field?.kind === "choice"
      ? field.options?.find((each) => each.value === wanted)
      : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted || (each.textContent ?? "").trim() === option.label,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: found.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`"${wanted}" is not offered for "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const box = fieldBox(view, id);
  const toggle =
    box.querySelector<HTMLElement>('[role="switch"]') ??
    box.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    "input[type='number'], input[type='text'], input:not([type])",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

// ── The pointer ──────────────────────────────────────────────────────────────

/**
 * Put the pointer over a named category of one member. The kit reads the event
 * against the plot element's own box, and jsdom gives every box zero, so the
 * box is supplied: 800 wide, which is the width the kit falls back to, and as
 * tall as the member's own `height`.
 */
const pointAt = (view: View, attribute: string, label: string, y?: number): boolean => {
  const box = cell(view, attribute);
  const layer = pointerLayerOf(box);
  if (!layer) return false;
  const height = Number(layer.getAttribute("height") ?? 0) || plotHeight(view, attribute);
  const x = tickXOf(box, label);
  const px = x === null ? Math.round(height > 0 ? 400 : 400) : x;
  Object.defineProperty(layer, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      width: 800,
      height,
      right: 800,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }),
  });
  fireEvent.pointerMove(layer, { clientX: px, clientY: y ?? Math.round(height / 2) });
  return true;
};

/** Put the pointer somewhere on a member without caring which category. */
const pointSomewhere = (view: View, attribute: string, fraction = 0.5): boolean => {
  const box = cell(view, attribute);
  const layer = pointerLayerOf(box);
  if (!layer) return false;
  const height = Number(layer.getAttribute("height") ?? 0) || plotHeight(view, attribute);
  Object.defineProperty(layer, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: 0,
      top: 0,
      width: 800,
      height,
      right: 800,
      bottom: height,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }),
  });
  fireEvent.pointerMove(layer, {
    clientX: Math.round(800 * 0.55),
    clientY: Math.round(height * fraction),
  });
  return true;
};

const leave = (view: View, attribute: string): void => {
  const layer = pointerLayerOf(cell(view, attribute));
  if (!layer) throw new Error(`no pointer layer to leave under ${attribute}`);
  fireEvent.pointerLeave(layer);
};

// ── What the stage opens with ────────────────────────────────────────────────

describe("the stage opens on a pair that is meant to answer one another", () => {
  it("frames two charts and no more", async () => {
    const view = await still();
    expect(stage(view).querySelectorAll(`[${CELL_A_ATTR}]`).length).toBe(1);
    expect(stage(view).querySelectorAll(`[${CELL_B_ATTR}]`).length).toBe(1);
    expect(stage(view).querySelectorAll(`[${CELL_C_ATTR}]`).length).toBe(0);
  });

  it("paints one image per member rather than one for the pair", async () => {
    const view = await still();
    expect(plotTag(view, CELL_A_ATTR)).toBe("svg");
    expect(plotTag(view, CELL_B_ATTR)).toBe("svg");
    expect(stage(view).querySelectorAll(PLOT_SELECTOR).length).toBe(2);
  });

  it("names each member after the series it draws, not after its neighbour", async () => {
    const view = await still();
    const a = plotOf(cell(view, CELL_A_ATTR));
    const b = plotOf(cell(view, CELL_B_ATTR));
    expect(a?.getAttribute("role")).toBe("img");
    expect(a?.getAttribute("aria-label")).toBe(ariaLabelFor(A_NAME_DEFAULT));
    expect(b?.getAttribute("aria-label")).toBe(ariaLabelFor(B_NAME_DEFAULT));
    expect(a?.getAttribute("aria-label")).not.toBe(b?.getAttribute("aria-label"));
  });

  it("announces no member with the kit's one-word fallback", async () => {
    const view = await still();
    for (const attribute of [CELL_A_ATTR, CELL_B_ATTR]) {
      expect(plotOf(cell(view, attribute))?.getAttribute("aria-label")).not.toBe(KIT_ARIA_FALLBACK);
    }
  });

  it("gives the two charts heights of their own", async () => {
    const view = await still();
    expect(plotHeight(view, CELL_A_ATTR)).toBe(250);
    typeInto(view, "heightB", "310");
    await settle();
    expect(plotHeight(view, CELL_A_ATTR)).toBe(250);
    expect(plotHeight(view, CELL_B_ATTR)).toBe(310);
  });

  it("draws one series group inside each member", async () => {
    const view = await still();
    expect(seriesGroupsOf(cell(view, CELL_A_ATTR))).toBe(1);
    expect(seriesGroupsOf(cell(view, CELL_B_ATTR))).toBe(1);
  });

  it("writes two chips, one per chart, each naming its own series", async () => {
    const view = await still();
    expect(legendChipsOf(cell(view, CELL_A_ATTR))).toEqual([A_NAME_DEFAULT]);
    expect(legendChipsOf(cell(view, CELL_B_ATTR))).toEqual([B_NAME_DEFAULT]);
  });

  it("draws both charts with their own x axis and their own y axis", async () => {
    const view = await still();
    for (const attribute of [CELL_A_ATTR, CELL_B_ATTR]) {
      expect(cell(view, attribute).querySelector(X_AXIS_SELECTOR)).not.toBeNull();
      expect(cell(view, attribute).querySelector(Y_AXIS_SELECTOR)).not.toBeNull();
    }
  });

  it("names twelve months on the first chart and the same twelve on the second", async () => {
    const view = await still();
    const aTicks = Array.from(cell(view, CELL_A_ATTR)
      .querySelector(`${X_AXIS_SELECTOR}`)!
      .querySelectorAll("text")).map((node) => (node.textContent ?? "").trim());
    expect(aTicks).toEqual([...MONTH_LABELS]);
    expect(aReport(view)).toContain("a line");
    expect(bReport(view)).toContain("columns");
  });

  it("starts with nothing said by either chart", async () => {
    const view = await still();
    expect(cardsUpCount(view)).toBe(0);
    expect(pairReport(view)).toBe("No card is up on any member.");
  });

  it("starts with no crosshair standing in either chart", async () => {
    const view = await still();
    expect(crosshair(view, CELL_A_ATTR)).toBeNull();
    expect(crosshair(view, CELL_B_ATTR)).toBeNull();
  });

  it("registers both members with the group that wraps them", async () => {
    const view = await still();
    expect(groupReport(view)).toContain("2 of 2 members ask to join");
    expect(groupReport(view)).toContain("a Chart.Group wraps them");
    expect(groupReport(view)).toContain("2 members are registered");
  });

  it("says plainly that each member paints its own marks", async () => {
    const view = await still();
    expect(aReport(view)).toMatch(/marks drawn/);
    expect(markCountOf(cell(view, CELL_A_ATTR))).toBeGreaterThan(0);
    expect(markCountOf(cell(view, CELL_B_ATTR))).toBeGreaterThan(0);
  });

  it("tells the reader what each member can do in each direction", async () => {
    const view = await still();
    expect(scopeReport(view)).toContain("names the category under the pointer");
    expect(scopeReport(view)).toContain("answers one with its own scale");
  });

  it("says in the panel that only a category name travels", async () => {
    const view = await still();
    expect(flat(hint(view))).toContain(flat(HINT_LEAD));
    expect(flat(hint(view))).toContain(flat(HINT_JOIN));
  });

  it("keeps the panel's honest lines about what a member is told", async () => {
    const view = await still();
    expect(flat(hint(view))).toContain(flat(HINT_MID_HEIGHT));
    expect(flat(hint(view))).toContain(flat(HINT_TALK_AND_LISTEN));
    expect(flat(hint(view))).toContain(flat(HINT_CLEAR));
    expect(flat(hint(view))).toContain(flat(HINT_LEGENDS));
    expect(flat(hint(view))).toContain(flat(HINT_CLOCKS));
    expect(flat(hint(view))).toContain(flat(HINT_STALE));
  });
});

// ── Pointing at one chart puts a card on the other ───────────────────────────

describe("pointing at one chart puts a card on the other", () => {
  it("lifts a card on the chart nobody touched", async () => {
    const view = await still();
    expect(pointAt(view, CELL_A_ATTR, "Mar")).toBe(true);
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
    expect(cardsUpCount(view)).toBe(2);
  });

  it("names the same month on both charts", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_A_ATTR)!)).toBe("Mar");
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Mar");
    expect(pairReport(view)).toContain("2 cards are up");
  });

  it("lists on the second chart the figure that belongs to the second chart", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    const rows = cardRowsOf(cardsUp(view, CELL_B_ATTR)!);
    expect(rows).toEqual([B_NAME_DEFAULT]);
    expect(cardsUp(view, CELL_B_ATTR)!.textContent).toContain(String(valueAt("rain", "Mar")));
    expect(cardsUp(view, CELL_B_ATTR)!.textContent).not.toContain(String(valueAt("temp", "Mar")));
  });

  it("stands a crosshair in both charts", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Jul");
    await settle();
    expect(crosshair(view, CELL_A_ATTR)).not.toBeNull();
    expect(crosshair(view, CELL_B_ATTR)).not.toBeNull();
  });

  it("stands the second chart's crosshair at the pixel its own scale chose", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Jul");
    await settle();
    const own = tickXOf(cell(view, CELL_B_ATTR), "Jul");
    const painted = crosshair(view, CELL_B_ATTR);
    expect(own).not.toBeNull();
    expect(painted).not.toBeNull();
    expect(painted!.x).toBe(own);
  });

  it("spans each crosshair over the plot of its own chart", async () => {
    const view = await still();
    typeInto(view, "heightB", "330");
    await settle();
    pointAt(view, CELL_A_ATTR, "May");
    await settle();
    const a = crosshair(view, CELL_A_ATTR);
    const b = crosshair(view, CELL_B_ATTR);
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(b!.y2 - b!.y1).toBeGreaterThan(a!.y2 - a!.y1);
  });

  it("paints the crosshair in the kit's own grey", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "May");
    await settle();
    expect(crosshairStrokeOf(cell(view, CELL_B_ATTR))).toBe("#9ca3af");
  });

  it("keeps the chart under the pointer at the pointer's own height", async () => {
    const view = await still();
    expect(pointAt(view, CELL_A_ATTR, "Jun", 40)).toBe(true);
    await settle();
    const high = Number(cardStyleOf(cardsUp(view, CELL_A_ATTR)!).top.replace("px", ""));
    pointAt(view, CELL_A_ATTR, "Jun", 200);
    await settle();
    const low = Number(cardStyleOf(cardsUp(view, CELL_A_ATTR)!).top.replace("px", ""));
    expect(high).not.toBe(low);
    expect(high).toBeCloseTo(52, 0);
  });

  it("anchors the card a member is told to show at its own middle, whoever pointed where", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Jun", 40);
    await settle();
    const first = Number(cardStyleOf(cardsUp(view, CELL_B_ATTR)!).top.replace("px", ""));
    pointAt(view, CELL_A_ATTR, "Jun", 200);
    await settle();
    const second = Number(cardStyleOf(cardsUp(view, CELL_B_ATTR)!).top.replace("px", ""));
    expect(second).toBe(first);
    expect(first).toBeGreaterThan(250 * 0.3);
    expect(first).toBeLessThan(250 * 0.75);
  });

  it("never drives the chart under the pointer from itself", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Jun", 40);
    await settle();
    const asked = Number(cardStyleOf(cardsUp(view, CELL_A_ATTR)!).top.replace("px", ""));
    const told = Number(cardStyleOf(cardsUp(view, CELL_B_ATTR)!).top.replace("px", ""));
    expect(asked).not.toBe(told);
    expect(aReport(view)).toContain("a card naming “Jun”");
  });

  it("lets the second chart ask as well", async () => {
    const view = await still();
    expect(pointAt(view, CELL_B_ATTR, "Sep")).toBe(true);
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Sep");
    expect(cardHeaderOf(cardsUp(view, CELL_A_ATTR)!)).toBe("Sep");
    expect(cardsUp(view, CELL_A_ATTR)!.textContent).toContain(String(valueAt("temp", "Sep")));
  });

  it("brings both cards down when the pointer leaves", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    leave(view, CELL_A_ATTR);
    await settle();
    expect(cardsUpCount(view)).toBe(0);
    expect(pairReport(view)).toBe("No card is up on any member.");
  });

  it("brings both crosshairs down with them", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    leave(view, CELL_A_ATTR);
    await settle();
    expect(crosshair(view, CELL_A_ATTR)).toBeNull();
    expect(crosshair(view, CELL_B_ATTR)).toBeNull();
  });

  it("counts in the readout exactly the cards the kit painted", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Oct");
    await settle();
    const painted = Array.from(stage(view).querySelectorAll(CARD_SELECTOR)).map((node) =>
      cardHeaderOf(node as HTMLElement),
    );
    expect(painted).toEqual(["Oct", "Oct"]);
    expect(pairReport(view)).toContain("Oct on the first chart");
    expect(pairReport(view)).toContain("Oct on the second chart");
  });
});

// ── A name the other chart has never heard ───────────────────────────────────

describe("a category the other chart was never given", () => {
  it("counts months on both charts and follows all the same", async () => {
    const view = await still();
    choose(view, "categories", "numbers");
    await settle();
    expect(pointAt(view, CELL_A_ATTR, "")).toBe(true);
    await settle();
    expect(crosshair(view, CELL_A_ATTR)).not.toBeNull();
    expect(cardsUpCount(view)).toBe(2);
  });

  it("counts the second chart's months and stops following it", async () => {
    const view = await still();
    flip(view, "mismatch");
    await settle();
    expect(pointAt(view, CELL_A_ATTR, "Mar")).toBe(true);
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_A_ATTR)!)).toBe("Mar");
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
    expect(pairReport(view)).toContain("1 card is up");
  });

  it("never stands a crosshair in the chart that did not recognise the name", async () => {
    const view = await still();
    flip(view, "mismatch");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(crosshair(view, CELL_B_ATTR)).toBeNull();
    expect(bReport(view)).toContain("no crosshair");
  });

  it("asks in vain the other way too, from a number to a set of names", async () => {
    const view = await still();
    flip(view, "mismatch");
    await settle();
    expect(pointSomewhere(view, CELL_B_ATTR)).toBe(true);
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).toBeNull();
  });

  it("keeps showing a month it was told earlier when the new one is missing", async () => {
    const view = await still();
    choose(view, "coverage", "short");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Mar");
    pointAt(view, CELL_A_ATTR, "Nov");
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_A_ATTR)!)).toBe("Nov");
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Mar");
  });

  it("lets two charts name two different months at once and says so", async () => {
    const view = await still();
    choose(view, "coverage", "short");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    pointAt(view, CELL_A_ATTR, "Nov");
    await settle();
    expect(cardsUpCount(view)).toBe(2);
    expect(pairReport(view)).toContain("Nov on the first chart");
    expect(pairReport(view)).toContain("Mar on the second chart");
  });

  it("keeps the stale card's own figures while it is being stale", async () => {
    const view = await still();
    choose(view, "coverage", "short");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    pointAt(view, CELL_A_ATTR, "Nov");
    await settle();
    const card = cardsUp(view, CELL_B_ATTR)!;
    expect(card.textContent).toContain(String(valueAt("rain", "Mar")));
    expect(card.textContent).not.toContain(String(valueAt("rain", "Nov")));
  });

  it("drops three months and then goes quiet for the dropped ones", async () => {
    const view = await still();
    choose(view, "coverage", "gaps");
    await settle();
    pointAt(view, CELL_A_ATTR, "Apr");
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
  });

  it("keeps following for the months the short chart still has", async () => {
    const view = await still();
    choose(view, "coverage", "gaps");
    await settle();
    pointAt(view, CELL_A_ATTR, "Aug");
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Aug");
  });

  it("covers a member with no rows in the kit's own English", async () => {
    const view = await still();
    choose(view, "coverage", "empty");
    await settle();
    expect(emptyCoverOf(cell(view, CELL_B_ATTR))).toBe(true);
    expect(cell(view, CELL_B_ATTR).textContent).toContain(KIT_EMPTY_WORDS);
    expect(seriesGroupsOf(cell(view, CELL_B_ATTR))).toBe(0);
  });

  it("paints a card on the chart with rows while its empty neighbour stays bare", async () => {
    const view = await still();
    choose(view, "coverage", "empty");
    await settle();
    pointAt(view, CELL_A_ATTR, "May");
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_A_ATTR)!)).toBe("May");
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
    expect(bReport(view)).toContain(KIT_EMPTY_WORDS);
  });

  it("agrees on four quarters when both charts are given four", async () => {
    const view = await still();
    choose(view, "categories", "quarters");
    await settle();
    expect(pointAt(view, CELL_A_ATTR, "Q3")).toBe(true);
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_A_ATTR)!)).toBe("Q3");
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Q3");
  });
});

// ── The four children decide who asks and who shows ──────────────────────────

describe("what a member may ask, show and answer", () => {
  it("mounts a pointer layer only where Chart.Hover was written", async () => {
    const view = await still();
    expect(pointerLayerOf(cell(view, CELL_A_ATTR))).not.toBeNull();
    flip(view, "hoverB");
    await settle();
    expect(pointerLayerOf(cell(view, CELL_B_ATTR))).toBeNull();
  });

  it("refuses to ask from a chart with no pointer layer", async () => {
    const view = await still();
    flip(view, "hoverB");
    await settle();
    expect(pointSomewhere(view, CELL_B_ATTR)).toBe(false);
    await settle();
    expect(cardsUpCount(view)).toBe(0);
  });

  it("still paints a crosshair on a member that was never allowed to ask", async () => {
    const view = await still();
    flip(view, "hoverB");
    await settle();
    pointAt(view, CELL_A_ATTR, "Jul");
    await settle();
    expect(pointerLayerOf(cell(view, CELL_B_ATTR))).toBeNull();
    expect(crosshair(view, CELL_B_ATTR)).not.toBeNull();
    expect(bReport(view)).toMatch(/a crosshair on x=\d+/);
  });

  it("still lifts a card on a member that was never allowed to ask", async () => {
    const view = await still();
    flip(view, "hoverB");
    await settle();
    pointAt(view, CELL_A_ATTR, "Feb");
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Feb");
  });

  it("leaves the neighbour bare when the card is not mounted on it", async () => {
    const view = await still();
    flip(view, "cardB");
    await settle();
    pointAt(view, CELL_A_ATTR, "Feb");
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
  });

  it("keeps the crosshair of a member whose card was taken away", async () => {
    const view = await still();
    flip(view, "cardB");
    await settle();
    pointAt(view, CELL_A_ATTR, "Feb");
    await settle();
    expect(crosshair(view, CELL_B_ATTR)).not.toBeNull();
  });

  it("lists every series on a shared card and the nearest one on a following card", async () => {
    const view = await still();
    expect(cardRowsOf(cardsUpAfterPoint(view, "Jan")!).length).toBe(1);
    choose(view, "cardMode", "follow");
    await settle();
    expect(pointAt(view, CELL_A_ATTR, "Jan")).toBe(true);
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
  });

  it("names the series it lists on the card it puts up", async () => {
    const view = await still();
    pointAt(view, CELL_A_ATTR, "Jan");
    await settle();
    expect(cardRowsOf(cardsUp(view, CELL_A_ATTR)!)).toEqual([A_NAME_DEFAULT]);
    expect(cardRowsOf(cardsUp(view, CELL_B_ATTR)!)).toEqual([B_NAME_DEFAULT]);
  });

  it("renames a series on one chart without renaming the other", async () => {
    const view = await still();
    typeInto(view, "nameA", "Daylight hours");
    await settle();
    expect(legendChipsOf(cell(view, CELL_A_ATTR))).toEqual(["Daylight hours"]);
    expect(legendChipsOf(cell(view, CELL_B_ATTR))).toEqual([B_NAME_DEFAULT]);
    pointAt(view, CELL_A_ATTR, "Apr");
    await settle();
    expect(cardRowsOf(cardsUp(view, CELL_A_ATTR)!)).toEqual(["Daylight hours"]);
  });

  it("hides a series on one chart and leaves the same series drawn on the other", async () => {
    const view = await still();
    const chip = Array.from(cell(view, CELL_A_ATTR).querySelectorAll("button[aria-pressed]"))[0];
    fireEvent.click(chip);
    await settle();
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    expect(
      cell(view, CELL_B_ATTR).querySelector("button[aria-pressed]")?.getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      (cell(view, CELL_A_ATTR).querySelector("[data-chart-series]") as HTMLElement).getAttribute(
        "style",
      ),
    ).toContain("opacity: 0");
  });

  it("keeps a hidden series out of the card it is still told to show", async () => {
    const view = await still();
    const chip = Array.from(cell(view, CELL_A_ATTR).querySelectorAll("button[aria-pressed]"))[0];
    fireEvent.click(chip);
    await settle();
    pointAt(view, CELL_B_ATTR, "Feb");
    await settle();
    const card = cardsUp(view, CELL_A_ATTR);
    expect(card).toBeNull();
  });
});

function cardsUpAfterPoint(view: View, label: string): HTMLElement | null {
  pointAt(view, CELL_A_ATTR, label);
  return cardsUp(view, CELL_A_ATTR);
}

// ── The group is the other half of membership ────────────────────────────────

describe("the group is the other half of membership", () => {
  it("takes the group away and leaves the prop standing", async () => {
    const view = await still();
    flip(view, "groupOn");
    await settle();
    expect(groupReport(view)).toContain("nothing wraps them");
    expect(groupReport(view)).toContain("0 members are registered");
  });

  it("stops the pair talking once nothing wraps them", async () => {
    const view = await still();
    flip(view, "groupOn");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
    expect(pairReport(view)).toContain("1 card is up");
  });

  it("keeps each chart's own card and crosshair when the group is gone", async () => {
    const view = await still();
    flip(view, "groupOn");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(crosshair(view, CELL_A_ATTR)).not.toBeNull();
    expect(crosshair(view, CELL_B_ATTR)).toBeNull();
  });

  it("says so in the panel when there is no group above the pair", async () => {
    const view = await still();
    flip(view, "groupOn");
    await settle();
    expect(flat(hint(view))).toContain("a prop nobody is listening for");
  });

  it("unregisters one member without unregistering the other", async () => {
    const view = await still();
    flip(view, "syncB");
    await settle();
    expect(groupReport(view)).toContain("1 of 2 members ask to join");
    expect(groupReport(view)).toContain("1 member is registered");
  });

  it("leaves an unjoined member deaf", async () => {
    const view = await still();
    flip(view, "syncB");
    await settle();
    pointAt(view, CELL_A_ATTR, "Jun");
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
  });

  it("leaves an unjoined member mute as well", async () => {
    const view = await still();
    flip(view, "syncA");
    await settle();
    pointAt(view, CELL_B_ATTR, "Jun");
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).toBeNull();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
  });

  it("adds a third member to the same broadcast", async () => {
    const view = await still();
    flip(view, "thirdOn");
    await settle();
    expect(groupReport(view)).toContain("3 of 3 members ask to join");
    pointAt(view, CELL_A_ATTR, "Sep");
    await settle();
    expect(cardsUpCount(view)).toBe(3);
    expect(cReport(view)).toContain("a card naming “Sep”");
  });

  it("leaves an unjoined third chart deaf while the pair goes on", async () => {
    const view = await still();
    flip(view, "thirdOn");
    await settle();
    flip(view, "thirdSync");
    await settle();
    expect(groupReport(view)).toContain("2 of 3 members ask to join");
    pointAt(view, CELL_A_ATTR, "Sep");
    await settle();
    expect(cardsUp(view, CELL_C_ATTR)).toBeNull();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
  });

  it("counts the third chart in the pair readout once it is mounted", async () => {
    const view = await still();
    flip(view, "thirdOn");
    await settle();
    pointAt(view, CELL_A_ATTR, "Dec");
    await settle();
    expect(pairReport(view)).toContain("Dec on the third chart");
    expect(legendChipsOf(cell(view, CELL_C_ATTR))).toEqual([C_NAME]);
    expect(scopeReport(view).split(" · ").length).toBe(3);
  });
});

// ── Members with no x scale ─────────────────────────────────────────────────

describe("a member can talk without being able to listen", () => {
  it("makes a radar member deaf to a category the first chart names", async () => {
    const view = await still();
    choose(view, "seriesB", "radar");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
  });

  it("lets a radar member name the axis the pointer is on", async () => {
    const view = await still();
    choose(view, "seriesB", "radar");
    await settle();
    expect(pointSomewhere(view, CELL_B_ATTR)).toBe(true);
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
    expect(scopeReport(view)).toContain("names the axis it stands on");
  });

  it("makes a heatmap member deaf to a month", async () => {
    const view = await still();
    choose(view, "seriesB", "heatmap");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)).toBeNull();
  });

  it("lets a heatmap member name an hour the first chart has never heard", async () => {
    const view = await still();
    choose(view, "seriesB", "heatmap");
    await settle();
    expect(pointSomewhere(view, CELL_B_ATTR, 0.4)).toBe(true);
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_A_ATTR)).toBeNull();
    expect(scopeReport(view)).toContain("names the hour of the cell under the pointer");
  });

  it("lets a pie member name the category of its wedge and still not hear one", async () => {
    const view = await still();
    choose(view, "seriesB", "pie");
    await settle();
    expect(pointSomewhere(view, CELL_B_ATTR, 0.5)).toBe(true);
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
    expect(scopeReport(view)).toContain("names the category of the wedge under the pointer");
  });

  it("switches every sibling off when a hit comes back empty", async () => {
    const view = await still();
    choose(view, "seriesB", "pie");
    await settle();
    expect(pointSomewhere(view, CELL_B_ATTR, 0.5)).toBe(true);
    await settle();
    expect(cardsUpCount(view)).toBe(2);
    expect(pointSomewhere(view, CELL_B_ATTR, 0.02)).toBe(true);
    await settle();
    expect(cardsUpCount(view)).toBe(0);
  });

  it("reports a non-cartesian member as having no x scale to answer with", async () => {
    const view = await still();
    choose(view, "seriesB", "radar");
    await settle();
    expect(scopeReport(view)).toContain("no x scale to answer one with");
  });

  it("keeps a radar member in the group even though it answers nothing", async () => {
    const view = await still();
    choose(view, "seriesB", "radar");
    await settle();
    expect(groupReport(view)).toContain("2 members are registered");
  });
});

// ── Two scales that stay apart ───────────────────────────────────────────────

describe("two scales that stay apart", () => {
  const yTicks = (view: View, attribute: string): string[] =>
    Array.from(cell(view, attribute).querySelectorAll(`${Y_AXIS_SELECTOR} text`)).map((node) =>
      (node.textContent ?? "").trim(),
    );

  it("leaves the y domain to the kit while nobody has moved a lever", async () => {
    const view = await still();
    expect(yTicks(view, CELL_A_ATTR)).toEqual(["10", "15", "20", "25", "30"]);
    expect(yTicks(view, CELL_B_ATTR)).toEqual(["0", "20", "40", "60", "80"]);
  });

  it("changes nothing when the two levers are set to the numbers the kit chose", async () => {
    const view = await still();
    const before = yTicks(view, CELL_A_ATTR);
    typeInto(view, "minA", String(AUTO_DOMAIN_A[0]));
    typeInto(view, "maxA", String(AUTO_DOMAIN_A[1]));
    await settle();
    expect(yTicks(view, CELL_A_ATTR)).toEqual(before);
    expect(yTicks(view, CELL_A_ATTR)).toEqual(["10", "15", "20", "25", "30"]);
  });

  it("moves one chart's figures without moving the other's", async () => {
    const view = await still();
    const before = yTicks(view, CELL_B_ATTR);
    typeInto(view, "maxA", "120");
    await settle();
    expect(yTicks(view, CELL_B_ATTR)).toEqual(before);
    expect(yTicks(view, CELL_A_ATTR)).not.toEqual(before);
  });

  it("moves the second chart's floor without touching the first", async () => {
    const view = await still();
    const before = yTicks(view, CELL_A_ATTR);
    typeInto(view, "minB", "-100");
    await settle();
    expect(yTicks(view, CELL_A_ATTR)).toEqual(before);
    expect(yTicks(view, CELL_B_ATTR)).not.toEqual(before);
  });

  it("writes a degree sign on one chart's figures and none on the other's", async () => {
    const view = await still();
    choose(view, "formatA", "degrees");
    await settle();
    const a = yTicks(view, CELL_A_ATTR);
    expect(a.some((label) => label.includes("\u00b0"))).toBe(true);
    expect(yTicks(view, CELL_B_ATTR).some((label) => label.includes("\u00b0"))).toBe(false);
  });

  it("writes percent signs instead, when asked", async () => {
    const view = await still();
    choose(view, "formatA", "percent");
    await settle();
    expect(yTicks(view, CELL_A_ATTR).every((label) => label.endsWith("%"))).toBe(true);
  });

  it("gives the pair different heights and lets both answer", async () => {
    const view = await still();
    typeInto(view, "heightA", "180");
    typeInto(view, "heightB", "300");
    await settle();
    expect(plotHeight(view, CELL_A_ATTR)).toBe(180);
    expect(plotHeight(view, CELL_B_ATTR)).toBe(300);
    pointAt(view, CELL_A_ATTR, "Apr");
    await settle();
    expect(cardsUpCount(view)).toBe(2);
  });

  it("keeps the second chart's own figures on the card it is told to show", async () => {
    const view = await still();
    typeInto(view, "maxB", "200");
    await settle();
    pointAt(view, CELL_A_ATTR, "Jan");
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)!.textContent).toContain(String(valueAt("rain", "Jan")));
  });

  it("hides the scales' own controls when neither chart can use them", async () => {
    const view = await still();
    choose(view, "seriesB", "pie");
    await settle();
    expect(has(view, "maxB")).toBe(false);
    expect(has(view, "minB")).toBe(false);
    expect(has(view, "maxA")).toBe(true);
  });
});

// ── The other painter ────────────────────────────────────────────────────────

describe("the second chart can be painted on a canvas", () => {
  it("swaps the image for a canvas with the same name", async () => {
    const view = await still();
    choose(view, "rendererB", "canvas");
    await settle();
    const node = plotOf(cell(view, CELL_B_ATTR));
    expect(node?.tagName.toLowerCase()).toBe("canvas");
    expect(node?.getAttribute("role")).toBe("img");
    expect(node?.getAttribute("aria-label")).toBe(ariaLabelFor(B_NAME_DEFAULT));
  });

  it("puts a card over a canvas just as plainly as over a picture", async () => {
    const view = await still();
    choose(view, "rendererB", "canvas");
    await settle();
    pointAt(view, CELL_A_ATTR, "Mar");
    await settle();
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Mar");
    expect(cardsUp(view, CELL_B_ATTR)!.textContent).toContain(String(valueAt("rain", "Mar")));
  });

  it("takes the pointer on a canvas and tells the other chart", async () => {
    const view = await still();
    choose(view, "rendererB", "canvas");
    await settle();
    expect(pointSomewhere(view, CELL_B_ATTR)).toBe(true);
    await settle();
    expect(cardsUp(view, CELL_A_ATTR)).not.toBeNull();
  });

  it("promises the crosshair cursor only where the pointer is wanted", async () => {
    const view = await still();
    choose(view, "rendererB", "canvas");
    await settle();
    const canvas = plotOf(cell(view, CELL_B_ATTR));
    expect(canvas?.getAttribute("style")).toContain("cursor: crosshair");
    flip(view, "hoverB");
    await settle();
    expect(plotOf(cell(view, CELL_B_ATTR))?.getAttribute("style")).toContain("cursor: default");
  });

  it("draws no svg axis in a canvas chart", async () => {
    const view = await still();
    choose(view, "rendererB", "canvas");
    await settle();
    expect(cell(view, CELL_B_ATTR).querySelector(X_AXIS_SELECTOR)).toBeNull();
    expect(cell(view, CELL_A_ATTR).querySelector(X_AXIS_SELECTOR)).not.toBeNull();
  });

  it("paints both charts on canvases and still joins them", async () => {
    const view = await still();
    choose(view, "rendererA", "canvas");
    choose(view, "rendererB", "canvas");
    await settle();
    expect(stage(view).querySelectorAll("canvas[role='img']").length).toBe(2);
    expect(pointSomewhere(view, CELL_A_ATTR)).toBe(true);
    await settle();
    expect(cardsUpCount(view)).toBe(2);
  });
});

// ── A covered member ─────────────────────────────────────────────────────────

describe("a chart nobody can see goes on taking part", () => {
  it("marks the covered member busy and keeps it a member", async () => {
    const view = await still();
    flip(view, "loadingB");
    await settle();
    expect(cell(view, CELL_B_ATTR).querySelector("[aria-busy='true']")).not.toBeNull();
    expect(groupReport(view)).toContain("2 members are registered");
  });

  it("answers the pointer from behind its own cover", async () => {
    const view = await still();
    flip(view, "loadingB");
    await settle();
    pointAt(view, CELL_A_ATTR, "Jul");
    await settle();
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("Jul");
  });

  it("says in the panel that a covered member still answers", async () => {
    const view = await still();
    flip(view, "loadingB");
    await settle();
    expect(flat(hint(view))).toContain("still a member");
  });

  it("hides the covered chart's own pointer layer behind the cover", async () => {
    const view = await still();
    flip(view, "loadingB");
    await settle();
    expect(pointerLayerOf(cell(view, CELL_B_ATTR))).toBeNull();
  });
});

// ── Each member keeps its own clock ──────────────────────────────────────────

describe("each member keeps its own clock", () => {
  it("takes the entrance away from both charts at once when asked", async () => {
    const view = await open();
    choose(view, "motion", "none");
    await settle();
    const first = clipWidthsOf(cell(view, CELL_A_ATTR));
    await settle(6);
    expect(clipWidthsOf(cell(view, CELL_A_ATTR))).toEqual(first);
  });

  it("lifts a card on a chart whose marks are still arriving", async () => {
    const view = await open();
    choose(view, "motion", "slow");
    await settle(2);
    expect(pointAt(view, CELL_A_ATTR, "May")).toBe(true);
    await settle(2);
    expect(cardsUp(view, CELL_B_ATTR)).not.toBeNull();
    const arriving = clipWidthsOf(cell(view, CELL_A_ATTR));
    expect(arriving.length).toBeGreaterThan(0);
    expect(arriving.some((width) => width < 700)).toBe(true);
  });

  it("leaves the card standing once the marks have arrived", async () => {
    const view = await open();
    choose(view, "motion", "slow");
    await settle(2);
    pointAt(view, CELL_A_ATTR, "May");
    await settle(30);
    expect(cardHeaderOf(cardsUp(view, CELL_B_ATTR)!)).toBe("May");
    expect(clipWidthsOf(cell(view, CELL_A_ATTR)).every((width) => width > 700)).toBe(true);
  });

  it("prints no animation prop at all for the kit's own entrance", async () => {
    const view = await still();
    choose(view, "motion", "kit");
    await settle();
    expect(aReport(view)).toContain("a line");
  });
});
