/**
 * The Breakdown Card playground's preview, driven the way a reader drives it: a
 * deck is chosen, the strip and the button are switched off, the card is put in
 * flight — and the numbers beside it are read back out of the rendered card.
 *
 * Every claim here is something the card itself says through the same selectors
 * the stage measures with, so a caption that agreed with the knobs but not with
 * the DOM fails. What jsdom cannot do is lay the card out or hand it a real
 * `ResizeObserver`: the chart keeps its own fallback width, hover needs a pointer
 * this file has no way to complete, and `inert` is unimplemented. So this counts
 * nodes, attributes, aria and text — never pixels.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import BreakdownCardPlayground, { hintFor } from "./BreakdownCardPlayground";
import {
  CAPTION_ATTR,
  CHROME_ATTR,
  CTA_REPORT,
  DATASETS,
  DATASET_ORDER,
  DONUT_REPORT,
  FRAME_ATTR,
  HEADLINE,
  LAST_REPORT,
  LOG_ATTR,
  LOG_EMPTY_TEXT,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS,
  SHARES_REPORT,
  SKELETON_REPORT,
  SLICES_REPORT,
  STAGE_CLASS,
  STAGE_HINT,
  STATS_REPORT,
  STOPS_REPORT,
  STRIP_CAPTION,
  TITLE_REPORT,
  stageFactsOf,
} from "./breakdownCardFixture";
import type { PlaygroundState } from "../../shared/playground";
import { breakdownConfig } from "./breakdownCardPlayground";

afterEach(cleanup);

/**
 * The stage reads the card on a frame after it mutates, so a test has to let
 * jsdom's animation frame fire twice before it believes the numbers beside the
 * card: once for the observer's own schedule, once for the render it triggers.
 */
const settle = async (ms = 20): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground and every collapsed control group with it. */
const open = (): ReturnType<typeof render> => {
  const view = render(<BreakdownCardPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

/** The card itself: Panel's `<section>`, inside the stage's watched wrapper. */
const card = (view: ReturnType<typeof render>): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.card);
  if (!node) throw new Error("no rendered card");
  return node;
};

const nodesIn = (scope: Element | null, selector: string): HTMLElement[] =>
  scope ? Array.from(scope.querySelectorAll<HTMLElement>(selector)) : [];

const rows = (view: ReturnType<typeof render>): HTMLElement[] =>
  nodesIn(card(view), SELECTORS.row).filter(
    (node) => node.closest(".animate-pulse") === null,
  );

const realNodes = (view: ReturnType<typeof render>, selector: string) =>
  nodesIn(card(view), selector).filter(
    (node) => node.closest(".animate-pulse") === null,
  );

const facts = (view: ReturnType<typeof render>) => stageFactsOf(root(view));

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)
    ?.textContent ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const chrome = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "";

const frame = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
  if (!node) throw new Error("no frame");
  return node;
};

const logLines = (view: ReturnType<typeof render>): string[] => {
  const list = view.container.querySelector<HTMLElement>(`[${LOG_ATTR}]`);
  if (!list) return [];
  return Array.from(list.querySelectorAll("li")).map((li) => li.textContent ?? "");
};

/** The sentence under the controls, which the engine prints last in the column. */
const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const field = (id: string) => {
  const found = breakdownConfig.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const holder = (view: ReturnType<typeof render>, id: string): HTMLElement => {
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

const onStage = (view: ReturnType<typeof render>, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const flip = (view: ReturnType<typeof render>, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const flipTo = async (view: ReturnType<typeof render>, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const choose = (view: ReturnType<typeof render>, id: string, wanted: string): void => {
  const picked = field(id);
  const options =
    picked.kind === "choice"
      ? picked.options
      : DATASET_ORDER.map((each) => ({ value: each, label: each }));
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const index = options.findIndex((option) => option.value === wanted);
  const button = Array.from(node.querySelectorAll("button"))[index];
  if (!button) throw new Error(`${id} has no option ${wanted}`);
  fireEvent.click(button);
};

const chooseTo = async (
  view: ReturnType<typeof render>,
  id: string,
  wanted: string,
): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const setText = async (
  view: ReturnType<typeof render>,
  id: string,
  value: string,
): Promise<void> => {
  const node = holder(view, id).querySelector<HTMLInputElement>("input");
  if (!node) throw new Error(`${id} is not a text box`);
  fireEvent.change(node, { target: { value } });
  await settle();
};

/** Pick a surface tone out of the swatches the custom field renders. */
const pickTone = async (
  view: ReturnType<typeof render>,
  tone: string,
): Promise<void> => {
  const node = Array.from(holder(view, "tone").querySelectorAll("button")).find(
    (button) => button.getAttribute("aria-label") === tone,
  );
  if (!node) throw new Error(`no ${tone} swatch`);
  fireEvent.click(node);
  await settle();
};

const pressCta = async (view: ReturnType<typeof render>, times = 1): Promise<void> => {
  const button = realNodes(view, SELECTORS.cta)[0];
  if (!button) throw new Error("no button to press");
  for (let index = 0; index < times; index += 1) {
    fireEvent.click(button);
  }
  await settle();
};

/* ── the frame the card is shown in ───────────────────────────────────────── */

describe("the frame the card is shown in", () => {
  it("names the deck it is previewing", async () => {
    const view = open();
    await settle();
    expect(chrome(view)).toContain("Preview · Spend deck");
  });

  it("keeps the strip caption and the headline the page has always had", async () => {
    const view = open();
    await settle();
    const strip = frame(view);
    expect(strip.textContent).toContain(STRIP_CAPTION);
    expect(strip.textContent).toContain(HEADLINE);
  });

  it("opens the log with its own empty line, not an empty box", async () => {
    const view = open();
    await settle();
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });

  it("keeps every report and the log outside the card it measures", async () => {
    const view = open();
    await settle();
    expect(root(view).querySelector(`[${REPORT_ATTR}]`)).toBe(null);
    expect(root(view).querySelector(`[${LOG_ATTR}]`)).toBe(null);
    expect(root(view).querySelector(`[${CAPTION_ATTR}]`)).toBe(null);
    expect(card(view).querySelector("ul")).not.toBe(null);
  });

  it("marks the stage with its own class", async () => {
    const view = open();
    await settle();
    expect(view.container.querySelector(`.${STAGE_CLASS}`)).not.toBe(null);
  });
});

/* ── what the rendered card actually holds ────────────────────────────────── */

describe("the spend deck, read off the card", () => {
  it("announces the donut by the chart's fallback name, not the title", async () => {
    const view = open();
    await settle();
    const svg = card(view).querySelector(SELECTORS.donut);
    expect(svg === null).toBe(false);
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBe("Chart");
  });

  it("says its own words as HTML over the ring, not inside the picture", async () => {
    const view = open();
    await settle();
    const svg = card(view).querySelector(SELECTORS.donut);
    // The centre readout is an absolutely positioned overlay, so its words live
    // outside the image — which is what makes them reachable to a reader.
    expect(svg?.textContent ?? "").not.toContain("TOTAL");
    expect(card(view).textContent).toContain("TOTAL");
    expect(card(view).textContent).toContain("5 parts");
  });

  it("lists one labelled row per part, and the shares agree", async () => {
    const view = open();
    await settle();
    const lines = rows(view);
    expect(lines).toHaveLength(5);
    expect(
      lines.map((line) => line.querySelectorAll("span")[3]?.textContent?.trim()),
    ).toEqual(["56%", "24%", "12%", "6%", "3%"]);
  });

  it("hides the colour dots from a reader", async () => {
    const view = open();
    await settle();
    const dots = rows(view).map((line) => line.querySelectorAll("span")[0]);
    expect(dots.every((dot) => dot.getAttribute("aria-hidden") === "true")).toBe(
      true,
    );
  });

  it("prints the formatted values the caller passed, not the raw ones", async () => {
    const view = open();
    await settle();
    expect(card(view).textContent).toContain("$42.8k");
    expect(card(view).textContent).not.toContain("42800");
  });

  it("lets the reader retitle the card from the text box", async () => {
    const view = open();
    await settle();
    await setText(view, "title", "Costs by team");
    expect(card(view).querySelector(SELECTORS.heading)?.textContent).toBe(
      "Costs by team",
    );
    expect(report(view, TITLE_REPORT)).toBe("Costs by team");
  });

  it("drops the caption paragraph when the box is emptied", async () => {
    const view = open();
    await settle();
    expect(card(view).querySelector(SELECTORS.sub) === null).toBe(false);
    await setText(view, "caption", "");
    expect(card(view).querySelector(SELECTORS.sub)).toBe(null);
  });

  it("writes the caption under the heading", async () => {
    const view = open();
    await settle();
    expect(card(view).querySelector(SELECTORS.sub)?.textContent).toBe(
      DATASETS.spend.caption,
    );
  });

  it("lays the summary strip out as three cells in three columns", async () => {
    const view = open();
    await settle();
    const grid = realNodes(view, SELECTORS.stats);
    expect(grid).toHaveLength(1);
    expect(grid[0].className).toContain("grid-cols-3");
    expect(grid[0].children).toHaveLength(3);
  });

  it("renders the button as the browser's own button", async () => {
    const view = open();
    await settle();
    const button = realNodes(view, SELECTORS.cta)[0];
    expect(button?.textContent).toBe("See the whole story");
    expect(facts(view).stops).toBe(1);
  });

  it("reports the same numbers the DOM holds", async () => {
    const view = open();
    await settle();
    expect(report(view, TITLE_REPORT)).toBe("Cloud spend by service");
    expect(report(view, ROWS_REPORT)).toBe("5 parts");
    expect(report(view, SLICES_REPORT)).toBe("5 slices");
    expect(report(view, DONUT_REPORT)).toBe("ring: Chart");
    expect(report(view, SHARES_REPORT)).toBe("shares 56%, 24%, 12%, 6%, 3%");
    expect(report(view, STATS_REPORT)).toBe("3 stats");
    expect(report(view, CTA_REPORT)).toBe("\u201cSee the whole story\u201d");
    expect(report(view, STOPS_REPORT)).toBe("1 tab stops");
    expect(report(view, SKELETON_REPORT)).toBe("no skeleton");
  });

  it("writes its caption from those numbers rather than from the knobs", async () => {
    const view = open();
    await settle();
    const line = caption(view);
    expect(line).toContain("\u201cCloud spend by service\u201d (Spend)");
    expect(line).toContain("5 parts — 56%, 24%, 12%, 6%, 3%");
    expect(line).toContain("a 5-slice ring named \u201cChart\u201d");
    expect(line).toContain("3 cells in the strip");
    expect(line).toContain("one button: \u201cSee the whole story\u201d");
  });
});

/* ── the deck knob ────────────────────────────────────────────────────────── */

describe("the deck knob", () => {
  it("moves the heading, the caption and the parts together", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "leads");
    expect(report(view, TITLE_REPORT)).toBe("Leads by source");
    expect(card(view).querySelector(SELECTORS.sub)?.textContent).toBe(
      "rolling 30 days",
    );
    expect(report(view, ROWS_REPORT)).toBe("4 parts");
    expect(report(view, SHARES_REPORT)).toBe("shares 47%, 28%, 15%, 10%");
    expect(report(view, STATS_REPORT)).toBe("1 stats");
  });

  it("rewrites the text boxes it owns, so they never contradict the card", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "leads");
    const title = holder(view, "title").querySelector<HTMLInputElement>("input");
    const captionBox = holder(view, "caption").querySelector<HTMLInputElement>(
      "input",
    );
    expect(title?.value).toBe("Leads by source");
    expect(captionBox?.value).toBe("rolling 30 days");
  });

  it("lets a formatted value say something the number cannot", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "leads");
    expect(card(view).textContent).toContain("402 ✨");
  });

  it("shows the empty deck as dashes, not as a division by zero", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "empty");
    expect(report(view, ROWS_REPORT)).toBe("1 part");
    expect(report(view, SHARES_REPORT)).toBe("shares —");
    expect(rows(view)[0].querySelectorAll("span")[3]?.textContent?.trim()).toBe("—");
  });

  it("draws no arc for a value of nothing", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "empty");
    expect(report(view, SLICES_REPORT)).toBe("0 slices");
    expect(nodesIn(card(view), SELECTORS.slices)).toHaveLength(0);
  });

  it("keeps the heading telling the truth about the deck it replaced", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "empty");
    expect(card(view).querySelector(SELECTORS.heading)?.textContent).toBe(
      "Booked by tier",
    );
    expect(chrome(view)).toContain("Empty deck");
  });
});

/* ── the levers ───────────────────────────────────────────────────────────── */

describe("the levers", () => {
  it("prints raw values when the formatting is switched off", async () => {
    const view = open();
    await settle();
    await flipTo(view, "format");
    expect(card(view).textContent).toContain("42800");
    expect(card(view).textContent).not.toContain("$42.8k");
    expect(chrome(view)).toContain("raw values");
  });

  it("changes only the text when it switches formatting off", async () => {
    const view = open();
    await settle();
    const before = report(view, SHARES_REPORT);
    const slices = report(view, SLICES_REPORT);
    await flipTo(view, "format");
    expect(report(view, SHARES_REPORT)).toBe(before);
    expect(report(view, SLICES_REPORT)).toBe(slices);
  });

  it("takes the whole strip away with the summary switch", async () => {
    const view = open();
    await settle();
    await flipTo(view, "stats");
    expect(realNodes(view, SELECTORS.stats)).toHaveLength(0);
    expect(report(view, STATS_REPORT)).toBe("0 stats");
    expect(caption(view)).toContain("no strip");
  });

  it("leaves the placeholder strip out of the skeleton too", async () => {
    const view = open();
    await settle();
    await flipTo(view, "stats");
    await flipTo(view, "loading");
    expect(nodesIn(card(view), SELECTORS.stats)).toHaveLength(0);
    expect(report(view, SKELETON_REPORT)).toContain("skeleton rows");
  });

  it("has nothing to tab to once the button is switched off", async () => {
    const view = open();
    await settle();
    await flipTo(view, "cta");
    expect(realNodes(view, SELECTORS.cta)).toHaveLength(0);
    expect(report(view, CTA_REPORT)).toBe("no button");
    expect(report(view, STOPS_REPORT)).toBe("0 tab stops");
    expect(facts(view).stops).toBe(0);
  });

  it("hides the CTA variant knob with the button it belongs to", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "ctaVariant")).toBe(true);
    await flipTo(view, "cta");
    expect(onStage(view, "ctaVariant")).toBe(false);
  });

  it("replaces the body with its own shape while loading", async () => {
    const view = open();
    await settle();
    await flipTo(view, "loading");
    expect(report(view, ROWS_REPORT)).toBe("0 parts");
    expect(report(view, CTA_REPORT)).toBe("no button");
    expect(report(view, STOPS_REPORT)).toBe("0 tab stops");
    expect(report(view, SKELETON_REPORT)).toBe("5 skeleton rows");
    expect(card(view).querySelector(SELECTORS.skeleton)?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("keeps the heading while the rest of the card is placeholder ink", async () => {
    const view = open();
    await settle();
    await flipTo(view, "loading");
    expect(card(view).querySelector(SELECTORS.heading)?.textContent).toBe(
      "Cloud spend by service",
    );
    expect(nodesIn(card(view), SELECTORS.skeletonRow)).toHaveLength(5);
  });

  it("counts placeholder rows as no parts at all", async () => {
    const view = open();
    await settle();
    await flipTo(view, "loading");
    expect(facts(view).rows).toBe(0);
    expect(facts(view).stats).toBe(0);
    expect(facts(view).cta).toBe(null);
  });

  it("keeps telling a reader the surface is not busy while it loads", async () => {
    const view = open();
    await settle();
    await flipTo(view, "loading");
    // The card holds its `loading` to itself and never forwards it to the
    // surface, so the `<section>` goes on claiming the opposite of the truth.
    expect(card(view).getAttribute("aria-busy")).toBe("false");
  });

  it("fills the placeholder with three rows when there is nothing to fill it with", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "empty");
    await flipTo(view, "loading");
    expect(nodesIn(card(view), SELECTORS.skeletonRow)).toHaveLength(3);
  });

  it("names the surface it is wearing in the chrome", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "variant", "tonal");
    expect(chrome(view)).toContain("tonal");
    expect(chrome(view)).not.toContain("outlined");
  });

  it("shows the tint a reader would see, and takes it away again", async () => {
    const view = open();
    await settle();
    expect(chrome(view)).not.toContain("blue");
    await pickTone(view, "blue");
    expect(chrome(view)).toContain("blue");
    const none = Array.from(holder(view, "tone").querySelectorAll("button")).find(
      (button) => (button.textContent ?? "").trim() === "None — no tint",
    );
    if (!none) throw new Error("no way back to no tint");
    fireEvent.click(none);
    await settle();
    expect(chrome(view)).not.toContain("blue");
  });

  it("still computes the same shares under a raised surface and a new corner", async () => {
    const view = open();
    await settle();
    const before = report(view, SHARES_REPORT);
    await flipTo(view, "raisedSurface");
    await chooseTo(view, "corner", "rounded-lg");
    expect(report(view, SHARES_REPORT)).toBe(before);
    expect(card(view).tagName).toBe("SECTION");
  });
});

/* ── the language lever, which changes nothing ────────────────────────────── */

describe("the provider language", () => {
  it("leaves the card's own words alone", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "de");
    const svg = card(view).querySelector(SELECTORS.donut);
    expect(svg?.getAttribute("aria-label")).toBe("Chart");
    expect(card(view).textContent).toContain("56%");
    expect(rows(view)).toHaveLength(5);
    expect(card(view).querySelector(SELECTORS.heading)?.textContent).toBe(
      "Cloud spend by service",
    );
  });

  it("wraps the card in a provider without changing what it says", async () => {
    const view = open();
    await settle();
    const english = card(view).textContent ?? "";
    await chooseTo(view, "language", "fr");
    expect(card(view).textContent).toBe(english);
  });
});

/* ── the log the stage keeps ──────────────────────────────────────────────── */

describe("the event log", () => {
  it("writes a line when the button is pressed", async () => {
    const view = open();
    await settle();
    await pressCta(view);
    expect(logLines(view)).toEqual(["onCta → See the whole story"]);
    expect(report(view, LAST_REPORT)).toBe("onCta → See the whole story");
  });

  it("keeps the log to its last four presses", async () => {
    const view = open();
    await settle();
    await pressCta(view, 6);
    expect(logLines(view)).toHaveLength(4);
    expect(logLines(view)[3]).toBe("onCta → See the whole story");
  });

  it("writes nothing when the reader switches reporting off", async () => {
    const view = open();
    await settle();
    await flipTo(view, "report");
    await pressCta(view);
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
    expect(report(view, LAST_REPORT)).toBe("");
  });

  it("has nothing to write once the card has no button", async () => {
    const view = open();
    await settle();
    await pressCta(view);
    await flipTo(view, "cta");
    expect(realNodes(view, SELECTORS.cta)).toHaveLength(0);
    expect(logLines(view)).toEqual(["onCta → See the whole story"]);
  });

  it("keeps its log outside the card, where the card cannot see it", async () => {
    const view = open();
    await settle();
    await pressCta(view);
    expect(card(view).textContent).not.toContain("onCta →");
  });
});

/* ── the sentence under the controls ──────────────────────────────────────── */

describe("the hint under the controls", () => {
  it("states the rule the card is built on", async () => {
    const view = open();
    await settle();
    expect(hint(view)).toBe(STAGE_HINT);
  });

  it("explains the placeholder when the card is in flight", async () => {
    const view = open();
    await settle();
    await flipTo(view, "loading");
    expect(hint(view)).toContain("In flight");
    expect(hint(view)).toContain("aria-hidden");
  });

  it("explains the dashes when there is nothing to divide", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "dataset", "empty");
    expect(hint(view)).toContain("Nothing to divide");
  });

  it("says what changed when only the text changed", async () => {
    const view = open();
    await settle();
    await flipTo(view, "format");
    expect(hint(view)).toContain("raw numbers");
  });

  it("names what is missing when the strip goes away", async () => {
    const view = open();
    await settle();
    await flipTo(view, "stats");
    expect(hint(view)).toContain("No strip");
  });

  it("counts the focusable content when the button goes away", async () => {
    const view = open();
    await settle();
    await flipTo(view, "cta");
    expect(hint(view)).toContain("no focusable content");
  });

  it("names both variants when the reader pins the button", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "ctaVariant", "solid");
    expect(hint(view)).toContain("\u201csolid\u201d");
    expect(hint(view)).toContain("\u201coutline\u201d");
  });

  it("says plainly that the card has no locale prop", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "de");
    expect(hint(view)).toContain("no locale prop");
  });

  it("keeps citations out of every sentence it can print", async () => {
    const states: Record<string, unknown>[] = [
      {},
      { loading: true },
      { dataset: "empty" },
      { format: false },
      { stats: false },
      { cta: false },
      { ctaVariant: "solid" },
      { language: "de" },
    ];
    for (const changes of states) {
      const state: Record<string, unknown> = {};
      for (const control of breakdownConfig.fields) {
        state[control.id] = control.default;
      }
      Object.assign(state, changes);
      expect(hasCitation(hintFor(state as PlaygroundState)), JSON.stringify(changes)).toBe(
        false,
      );
    }
  });
});
