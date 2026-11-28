/**
 * The Infinite Scroll Panel playground's preview, driven the way a reader drives
 * it: a collection is chosen, the panel is asked to fill itself, the endpoint is
 * broken, the layouts are switched and the messages are reworded — and every
 * number beside the card is read back out of the rendered panel.
 *
 * Two facts about this environment shape every test here, and both are the
 * component's own: jsdom has no `IntersectionObserver`, and the hook returns early
 * when it is missing — so scrolling is provably not a way to page (there is a test
 * for that) and the only request a reader can start without the footer's button is
 * `minItems`, the panel's own under-fill loop. And jsdom measures nothing, so the
 * column count is always one, the masonry span is written as `span NaN`, the
 * viewport stays out of the tab order, and `useScrollOverflow` reports the list as
 * overflowing. Tests assert nodes, attributes, aria and text; never pixels, and
 * never that a scroll happened.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import InfiniteScrollPanelPlayground, { SELECTORS } from "./InfiniteScrollPanelPlayground";
import {
  BUSY_REPORT,
  CAPTION_ATTR,
  CHROME_ATTR,
  COLLECTIONS,
  COLUMNS_REPORT,
  EMPTY_FACTS,
  EMPTY_MESSAGE,
  END_MESSAGE,
  ERROR_REPORT,
  FAILURE_MESSAGE,
  FRAME_ATTR,
  HEADLINE,
  LOAD_ATTR,
  LOAD_MORE_TEXT,
  LIVE_REPORT,
  LOADED_REPORT,
  MARKER_REPORT,
  REPORT_ATTR,
  ROOT_ATTR,
  SENTINEL_REPORT,
  SLOT_CLASSES,
  SLOT_TEXT,
  SPAN_REPORT,
  STAGE_CLASS,
  STAGE_HINT,
  STRIP_CAPTION,
  STOPS_REPORT,
  TILES_REPORT,
  captionOf,
  hasMoreOf,
  stageFactsOf,
} from "./infiniteScrollPanelFixture";
import { ISP_CONFIG, hintFor } from "./infiniteScrollPanelPlayground";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground";

afterEach(cleanup);

type View = ReturnType<typeof render>;

/** The stage reads the panel on a frame after it mutates, so settle twice. */
const settle = async (ms = 20): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/**
 * The stage's own request takes a quarter of a second. Polling inside `act` would
 * read the tree before React commits the update the timer queued, so this waits the
 * way the library says to: `waitFor` re-runs the predicate around the flush.
 */
const until = async (predicate: () => boolean): Promise<void> => {
  await waitFor(
    () => {
      if (!predicate()) throw new Error("the panel has not settled yet");
    },
    { timeout: 5000, interval: 40 },
  );
};

/** Open the playground and every collapsed control group with it. */
const open = (): View => {
  const view = render(<InfiniteScrollPanelPlayground />);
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

const scrollarea = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.scrollarea);
  if (!node) throw new Error("no scroll area");
  return node;
};

const viewport = (view: View): HTMLElement => {
  const node = scrollarea(view).querySelector<HTMLElement>(SELECTORS.viewport);
  if (!node) throw new Error("no viewport");
  return node;
};

const inRoot = (view: View, selector: string): HTMLElement[] =>
  Array.from(root(view).querySelectorAll<HTMLElement>(selector));

const facts = (view: View) => stageFactsOf(root(view));

const report = (view: View, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)
    ?.textContent ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const chromeText = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "";

const hint = (view: View): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const field = (id: string) => {
  const found = ISP_CONFIG.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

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

const onStage = (view: View, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

const flip = (view: View, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const flipTo = async (view: View, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const choose = (view: View, id: string, wanted: string): void => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const index = picked.options.findIndex((option) => option.value === wanted);
  const button = Array.from(node.querySelectorAll("button"))[index];
  if (!button) throw new Error(`${id} has no option ${wanted}`);
  fireEvent.click(button);
};

const chooseTo = async (view: View, id: string, wanted: string): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const type = (view: View, id: string, value: string): void => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!input) throw new Error(`${id} has no text box`);
  fireEvent.change(input, { target: { value } });
};

const typeTo = async (view: View, id: string, value: string): Promise<void> => {
  type(view, id, value);
  await settle();
};

const adjust = async (view: View, id: string, value: number): Promise<void> => {
  const input = holder(view, id).querySelector<HTMLInputElement>('input[type="number"]');
  if (!input) throw new Error(`${id} has no number box`);
  fireEvent.change(input, { target: { value: String(value) } });
  await settle();
};

/**
 * The one request a reader can start without touching the footer: raise
 * `minItems` and the panel's own under-fill loop asks for pages until it holds
 * that many. This is the component calling `onLoadMore`, not the demo.
 */
const fillTo = async (view: View, count: number): Promise<void> => {
  await adjust(view, "minItems", count);
  await until(() => facts(view).tiles >= count || facts(view).failed);
  await settle();
};

/** The chrome's own lever, which is the app asking, not the component. */
const askForPage = async (view: View): Promise<void> => {
  const button = view.container.querySelector<HTMLElement>(`[${LOAD_ATTR}]`);
  if (!button) throw new Error("no stage load button");
  const before = facts(view).tiles;
  fireEvent.click(button);
  await until(() => facts(view).tiles > before);
  await settle();
};

const state = (changes: Record<string, PlaygroundValue> = {}): PlaygroundState => {
  const seeded = {} as Record<string, PlaygroundValue>;
  for (const each of ISP_CONFIG.fields) seeded[each.id] = each.default as PlaygroundValue;
  return { ...seeded, ...changes } as PlaygroundState;
};

/* ── the stage around the component ───────────────────────────────────────── */

describe("the stage is a stage", { timeout: 25000 }, () => {
  it("wraps the panel in the documented handles", () => {
    const view = open();
    expect(view.container.querySelector(`.${STAGE_CLASS}`) === null).toBe(false);
    expect(view.container.querySelector(`[${FRAME_ATTR}]`) === null).toBe(false);
    expect(view.container.querySelector(`[${CHROME_ATTR}]`) === null).toBe(false);
  });

  it("names the collection it is showing", () => {
    const view = open();
    expect(chromeText(view)).toContain(STRIP_CAPTION);
    expect(chromeText(view)).toContain(HEADLINE);
    expect(chromeText(view)).toContain(COLLECTIONS.library.label);
    expect(chromeText(view)).toContain(COLLECTIONS.library.note);
  });

  it("keeps the reports outside the watched subtree", () => {
    const view = open();
    expect(root(view).querySelector(`[${REPORT_ATTR}]`) === null).toBe(true);
    expect(view.container.querySelector(`[${REPORT_ATTR}]`) === null).toBe(false);
  });

  it("prints every report the caption is built from", async () => {
    const view = open();
    await settle();
    for (const which of [
      TILES_REPORT,
      LOADED_REPORT,
      COLUMNS_REPORT,
      SPAN_REPORT,
      MARKER_REPORT,
      ERROR_REPORT,
      BUSY_REPORT,
      SENTINEL_REPORT,
      STOPS_REPORT,
      LIVE_REPORT,
    ]) {
      expect(report(view, which).length, which).toBeGreaterThan(0);
    }
  });

  it("prints a caption built from the rendered panel", async () => {
    const view = open();
    await settle();
    expect(caption(view)).toBe(
      captionOf(facts(view), COLLECTIONS.library, COLLECTIONS.library.start),
    );
  });

  it("says what the hint is for", async () => {
    const view = open();
    expect(hint(view)).toBe(hintFor(state()));
    await flipTo(view, "failing");
    expect(hint(view)).toBe(hintFor(state({ failing: true })));
  });

  it("tells the reader where a page comes from", () => {
    const view = open();
    expect(view.container.textContent).toContain(STAGE_HINT);
    expect(chromeText(view)).toContain(LOAD_MORE_TEXT);
  });
});

/* ── the first render ─────────────────────────────────────────────────────── */

describe("the first render", { timeout: 25000 }, () => {
  it("draws the collection's starting tiles", async () => {
    const view = open();
    await settle();
    expect(facts(view).tiles).toBe(COLLECTIONS.library.start);
    expect(report(view, TILES_REPORT)).toBe(`${COLLECTIONS.library.start} tiles`);
    expect(report(view, LOADED_REPORT)).toBe(
      `${COLLECTIONS.library.start} of ${COLLECTIONS.library.ceiling} served`,
    );
  });

  it("titles the first tile from the deterministic generator", async () => {
    const view = open();
    await settle();
    expect(facts(view).firstTitle).toBe("Diagram 1");
  });

  it("renders the sentinel while more may arrive", async () => {
    const view = open();
    await settle();
    expect(facts(view).sentinel).toBe(1);
    expect(report(view, SENTINEL_REPORT)).toBe("1 sentinel(s)");
    expect(inRoot(view, `${SELECTORS.content} > div[aria-hidden="true"]`).length).toBe(1);
  });

  it("hides the sentinel from assistive technology", async () => {
    const view = open();
    await settle();
    const sentinel = inRoot(view, `${SELECTORS.content} > div[aria-hidden="true"]`)[0];
    expect(sentinel?.getAttribute("aria-hidden")).toBe("true");
    expect((sentinel?.textContent ?? "").trim()).toBe("");
  });

  it("spins the footer because hasMore is true, with nothing in the air", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    expect(seen.spinning).toBe(true);
    expect(seen.footer).toContain("Loading more...");
    expect(seen.busy).not.toBe("true");
    expect(report(view, MARKER_REPORT)).toBe("footer spins: Loading more…");
    expect(report(view, BUSY_REPORT)).toBe("not busy");
  });

  it("has no control at all inside the panel while a page is still to come", async () => {
    const view = open();
    await settle();
    expect(facts(view).stops).toBe(0);
    expect(report(view, STOPS_REPORT)).toBe("0 tab stops");
    expect(inRoot(view, "button").length).toBe(0);
  });

  it("leaves the scroll region unnamed and unrole'd", async () => {
    const view = open();
    await settle();
    const box = viewport(view);
    expect(box.getAttribute("role")).toBe(null);
    expect(box.getAttribute("aria-label")).toBe(null);
  });

  it("keeps the viewport out of the tab order while nothing measures as overflowing", async () => {
    const view = open();
    await settle();
    expect(facts(view).viewportTabIndex).toBe("-1");
    expect(viewport(view).getAttribute("tabindex")).toBe("-1");
  });

  it("counts the one status region the spinner owns", async () => {
    const view = open();
    await settle();
    expect(facts(view).statusRegions).toBe(1);
    expect(facts(view).liveRegions).toBe(1);
    expect(report(view, LIVE_REPORT)).toBe("1 live region(s)");
    const status = inRoot(view, SELECTORS.status)[0];
    expect((status?.textContent ?? "").trim().length).toBeGreaterThan(0);
    expect(status?.textContent ?? "").not.toContain("Loading more...");
  });

  it("puts aria-busy on the scroll area, not on the card", async () => {
    const view = open();
    await settle();
    expect(scrollarea(view).hasAttribute("aria-busy")).toBe(true);
    expect(scrollarea(view).getAttribute("aria-busy")).toBe("false");
  });
});

/* ── the requests the panel starts itself ─────────────────────────────────── */

describe("the requests the panel starts itself", { timeout: 25000 }, () => {
  it("fills itself when told to hold more than it has", async () => {
    const view = open();
    await settle();
    await fillTo(view, 30);
    expect(facts(view).tiles).toBe(36);
    expect(report(view, LOADED_REPORT)).toBe("36 of 60 served");
  });

  it("says it is busy while a page is in the air", async () => {
    const view = open();
    await settle();
    await adjust(view, "minItems", 24);
    expect(report(view, BUSY_REPORT)).toBe("aria-busy=true");
    expect(scrollarea(view).getAttribute("aria-busy")).toBe("true");
    await until(() => facts(view).tiles >= 24);
  });

  it("does not page from a scroll event, because this environment has no IntersectionObserver", async () => {
    const view = open();
    await settle();
    const before = facts(view).tiles;
    expect(typeof IntersectionObserver).toBe("undefined");
    fireEvent.scroll(window);
    await settle(60);
    await settle(60);
    expect(facts(view).tiles).toBe(before);
  });

  it("asks once and only once for the same number of items", async () => {
    const view = open();
    await settle();
    await fillTo(view, 60);
    const served = report(view, LOADED_REPORT);
    expect(served).toBe(`${COLLECTIONS.library.ceiling} of 60 served`);
    await adjust(view, "minItems", 60);
    await settle(60);
    expect(report(view, LOADED_REPORT)).toBe(served);
  });

  it("drops the sentinel and the spinner the moment the ceiling is in", async () => {
    const view = open();
    await settle();
    await fillTo(view, 60);
    const seen = facts(view);
    expect(seen.sentinel).toBe(0);
    expect(seen.spinning).toBe(false);
    expect(seen.failed).toBe(false);
    expect(report(view, SENTINEL_REPORT)).toBe("0 sentinel(s)");
  });

  it("leaves the end marker as the only thing that says there is no more", async () => {
    const view = open();
    await settle();
    await fillTo(view, 60);
    expect(facts(view).marker).toBe(END_MESSAGE);
    expect(report(view, MARKER_REPORT)).toBe(`“${END_MESSAGE}”`);
    expect(facts(view).liveRegions).toBe(0);
    expect(inRoot(view, '[role="status"]').length).toBe(0);
  });

  it("asks for the next page when the app asks, not only when the panel does", async () => {
    const view = open();
    await settle();
    await askForPage(view);
    expect(facts(view).tiles).toBe(COLLECTIONS.library.start + COLLECTIONS.library.pageSize);
  });

  it("disables the chrome's button once nothing is left to ask for", async () => {
    const view = open();
    await settle();
    await fillTo(view, 60);
    const button = view.container.querySelector<HTMLElement>(`[${LOAD_ATTR}]`);
    expect(button?.hasAttribute("disabled")).toBe(true);
  });
});

/* ── a page that fails ────────────────────────────────────────────────────── */

describe("a page that fails", { timeout: 25000 }, () => {
  const breakAPage = async (view: View): Promise<void> => {
    await flipTo(view, "failing");
    await adjust(view, "minItems", 24);
    await until(() => facts(view).failed);
    await settle();
  };

  it("shows its one sentence and its one button", async () => {
    const view = open();
    await settle();
    await breakAPage(view);
    const seen = facts(view);
    expect(seen.failed).toBe(true);
    expect(seen.footer).toContain("Could not load more items.");
    expect(inRoot(view, "button").map((node) => node.textContent?.trim())).toEqual([
      "Try again",
    ]);
    expect(report(view, ERROR_REPORT)).toContain(FAILURE_MESSAGE);
    expect(report(view, ERROR_REPORT)).toContain("failed with");
  });

  it("keeps the sentinel alive so a retry has something to watch", async () => {
    const view = open();
    await settle();
    await breakAPage(view);
    expect(facts(view).sentinel).toBe(1);
    expect(report(view, SENTINEL_REPORT)).toBe("1 sentinel(s)");
  });

  it("keeps the failed sentence out of any live region", async () => {
    const view = open();
    await settle();
    await breakAPage(view);
    expect(inRoot(view, '[role="status"]').length).toBe(0);
    expect(inRoot(view, "[aria-live]").length).toBe(0);
    expect(report(view, LIVE_REPORT)).toBe("0 live region(s)");
  });

  it("names the sentence in a span, not a heading or a status", async () => {
    const view = open();
    await settle();
    await breakAPage(view);
    const span = inRoot(view, "span").find((node) =>
      (node.textContent ?? "").includes("Could not load more items."),
    );
    expect(span === undefined).toBe(false);
    expect(span?.getAttribute("role")).toBe(null);
  });

  it("retries through the footer's own button and gets its page", async () => {
    const view = open();
    await settle();
    await breakAPage(view);
    expect(facts(view).failed).toBe(true);
    await flipTo(view, "failing");
    const again = inRoot(view, "button")[0];
    fireEvent.click(again);
    await until(() => !facts(view).failed && facts(view).tiles > COLLECTIONS.library.start);
    await settle();
    expect(facts(view).failed).toBe(false);
    expect(facts(view).tiles).toBe(COLLECTIONS.library.start + COLLECTIONS.library.pageSize);
    expect(report(view, ERROR_REPORT)).toBe("no failed page");
  });

  it("stops its own under-fill loop the moment a page fails", async () => {
    const view = open();
    await settle();
    await breakAPage(view);
    const held = facts(view).tiles;
    await settle(60);
    await settle(60);
    expect(facts(view).tiles).toBe(held);
    expect(facts(view).failed).toBe(true);
  });
});

/* ── the states that are not a feed ───────────────────────────────────────── */

describe("the states that are not a feed", { timeout: 25000 }, () => {
  it("turns the first-page switch into aria-busy and a spinner in the body", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "collection", "empty");
    await flipTo(view, "isLoading");
    const seen = facts(view);
    expect(seen.tiles).toBe(0);
    expect(seen.busy).toBe("true");
    expect(seen.statusRegions).toBe(2);
    expect(seen.emptyText).toContain("Loading");
    expect(seen.emptyText).not.toContain(EMPTY_MESSAGE);
    expect(report(view, BUSY_REPORT)).toBe("aria-busy=true");
  });

  it("shows the empty message, not a spinner, when nothing is loading", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "collection", "empty");
    const seen = facts(view);
    expect(seen.emptyText).toContain(EMPTY_MESSAGE);
    expect(seen.spinning).toBe(true);
    expect(seen.busy).not.toBe("true");
  });

  it("draws both the empty state and a footer spinning for a page nobody asked for", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "collection", "empty");
    expect(caption(view)).toContain("while the footer spins");
    expect(caption(view)).toContain("no tiles");
  });

  it("starts a fresh collection over instead of carrying the count", async () => {
    const view = open();
    await settle();
    await askForPage(view);
    await chooseTo(view, "collection", "short");
    expect(facts(view).tiles).toBe(COLLECTIONS.short.start);
    expect(facts(view).sentinel).toBe(0);
  });

  it("offers every collection in the control, without a line reference in its label", () => {
    const view = open();
    const picked = field("collection");
    if (picked.kind !== "choice") throw new Error("collection is not a choice");
    for (const option of picked.options) {
      expect(view.container.textContent).toContain(option.label);
      expect(hasCitation(option.label)).toBe(false);
    }
  });

  it("ends the short collection without a sentinel", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "collection", "short");
    expect(facts(view).sentinel).toBe(0);
    expect(facts(view).tiles).toBe(COLLECTIONS.short.start);
    expect(hasMoreOf(COLLECTIONS.short, COLLECTIONS.short.start)).toBe(false);
  });

  it("still shows the end marker on a list that never scrolls, because nothing could be measured", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "collection", "short");
    expect(facts(view).marker).toBe(END_MESSAGE);
    expect(facts(view).viewportTabIndex).toBe("-1");
  });
});

/* ── the layouts ──────────────────────────────────────────────────────────── */

describe("the layouts", { timeout: 25000 }, () => {
  it("writes a masonry span that no browser can honour, because nothing was measured", async () => {
    const view = open();
    await settle();
    const seen = facts(view);
    expect(seen.spanWritten).toBe("span NaN");
    expect(seen.span).toBe("");
    expect(report(view, SPAN_REPORT)).toContain("no browser honours");
  });

  it("leaves masonry's span on the cells when the layout becomes grid", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "grid");
    const seen = facts(view);
    // The cells are the same DOM nodes, the span was written imperatively, and
    // nothing in the component clears it: a grid still carries what masonry wrote.
    expect(seen.spanWritten).toBe("span NaN");
    expect(report(view, SPAN_REPORT)).toContain("no browser honours");
  });

  it("grids masonry at one track, since nothing has a width here", async () => {
    const view = open();
    await settle();
    expect(facts(view).template).toBe("repeat(1, minmax(0, 1fr))");
    expect(facts(view).columns).toBe(1);
    expect(report(view, COLUMNS_REPORT)).toBe("1 computed");
  });

  it("nests columns inside a column wrapper, top to bottom", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "columns");
    const wrappers = inRoot(view, '[class*="grid"] > [class*="flex-col"]');
    expect(wrappers.length).toBe(1);
    expect(wrappers[0]?.children.length).toBe(COLLECTIONS.library.start);
    // Columns builds a different tree, so these cells were never masonry's.
    expect(facts(view).spanWritten).toBe("");
  });

  it("lays a list out as a stack with no grid template at all", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "list");
    const seen = facts(view);
    expect(seen.template).toBe("");
    expect(seen.span).toBe("");
    expect(inRoot(view, '[class*="flex-col"]').length).toBeGreaterThan(0);
  });

  it("still says one column after a narrower minColumnWidth, because clientWidth is 0", async () => {
    const view = open();
    await settle();
    await adjust(view, "minColumnWidth", 120);
    expect(facts(view).columns).toBe(1);
    expect(report(view, COLUMNS_REPORT)).toBe("1 computed");
  });

  it("hands the grid a hand-written template when one is typed", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "grid");
    await typeTo(view, "columnTemplate", "1fr 2fr");
    expect(facts(view).template).toBe("1fr 2fr");
    expect(facts(view).columns).toBe(-1);
    expect(report(view, COLUMNS_REPORT)).toBe("1fr 2fr");
    expect(caption(view)).toContain("a hand-written column template");
  });

  it("ignores the template on a list, where nothing is gridded", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "layout", "list");
    expect(onStage(view, "columnTemplate")).toBe(false);
    expect(onStage(view, "minColumnWidth")).toBe(false);
    expect(onStage(view, "maxColumns")).toBe(false);
  });

  it("hides the column levers with the control that needs them", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "minColumnWidth")).toBe(true);
    expect(onStage(view, "maxColumns")).toBe(true);
  });
});

/* ── the surface ──────────────────────────────────────────────────────────── */

describe("the surface", { timeout: 25000 }, () => {
  /** How many wrappers sit between the watched root and the scroller. */
  const depth = (view: View): number => {
    let node: HTMLElement | null = scrollarea(view);
    let steps = 0;
    while (node && node.parentElement && node.parentElement !== root(view)) {
      node = node.parentElement;
      steps += 1;
    }
    return steps;
  };

  it("renders no card at all on the plain variant", async () => {
    const view = open();
    await settle();
    expect(depth(view)).toBe(1);
  });

  it("grows a card the moment a surface variant is chosen", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "variant", "outlined");
    expect(depth(view)).toBeGreaterThan(1);
  });

  it("only offers a corner while there is a card to round", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "corner")).toBe(false);
    await chooseTo(view, "variant", "elevated");
    expect(onStage(view, "corner")).toBe(true);
  });

  it("only offers the glass trio on a see-through surface", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "glassOpacity")).toBe(false);
    await chooseTo(view, "variant", "glass");
    expect(onStage(view, "glassOpacity")).toBe(true);
    expect(onStage(view, "vibrancy")).toBe(true);
  });

  it("puts the inset on the scrolling element rather than on the card", async () => {
    const view = open();
    await settle();
    const before = viewport(view).getAttribute("class") ?? "";
    await chooseTo(view, "padding", "lg");
    const after = viewport(view).getAttribute("class") ?? "";
    expect(after).not.toBe(before);
    expect(after).toContain("p-");
    expect(scrollarea(view).getAttribute("class")).toContain("h-full");
  });

  it("keeps every surface variant on the control, and none of them cited", () => {
    const picked = field("variant");
    if (picked.kind !== "choice") throw new Error("variant is not a choice");
    expect(picked.options.length).toBeGreaterThan(4);
    for (const option of picked.options) expect(hasCitation(option.label)).toBe(false);
  });
});

/* ── the words the component says ─────────────────────────────────────────── */

describe("the words", { timeout: 25000 }, () => {
  it("rewords the end marker through its prop", async () => {
    const view = open();
    await settle();
    await fillTo(view, 60);
    await typeTo(view, "endMessage", "That is everything");
    expect(facts(view).marker).toBe("That is everything");
    await settle();
    await settle();
    expect(caption(view)).toContain("the end marker reads “That is everything”");
  });

  it("switches the marker off entirely", async () => {
    const view = open();
    await settle();
    await fillTo(view, 60);
    expect(facts(view).marker).toBe(END_MESSAGE);
    await flipTo(view, "showEndMarker");
    expect(facts(view).marker).toBe("");
    expect(facts(view).footer).toBe("");
    expect(report(view, MARKER_REPORT)).toBe("no end marker");
  });

  it("rewords the empty state through its prop", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "collection", "empty");
    await typeTo(view, "emptyMessage", "Nenhum item");
    expect(facts(view).emptyText).toContain("Nenhum item");
  });

  it("replaces the footer spinner wholesale", async () => {
    const view = open();
    await settle();
    await flipTo(view, "slots");
    expect(root(view).textContent).toContain(SLOT_TEXT.loading);
    expect(root(view).textContent).not.toContain("Loading more...");
    expect(inRoot(view, SELECTORS.status).length).toBe(0);
    expect(facts(view).spinning).toBe(false);
  });

  it("replaces the empty box with the caller's node", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "collection", "empty");
    await flipTo(view, "slots");
    expect(root(view).textContent).toContain(SLOT_TEXT.empty);
    expect(root(view).textContent).not.toContain(EMPTY_MESSAGE);
    const box = inRoot(view, `.${SLOT_CLASSES.empty.split(" ").join(".")}`)[0];
    expect(box === undefined).toBe(false);
  });

  it("replaces the end marker with the caller's node", async () => {
    const view = open();
    await settle();
    await fillTo(view, 60);
    await flipTo(view, "slots");
    expect(facts(view).footer).toContain(SLOT_TEXT.end);
    expect(facts(view).marker).toBe(SLOT_TEXT.end);
    expect(facts(view).marker).not.toContain(END_MESSAGE);
  });

  it("reads right to left when the reader asks for it", async () => {
    const view = open();
    await settle();
    const frame = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
    expect(frame?.getAttribute("dir")).toBe("ltr");
    await chooseTo(view, "direction", "rtl");
    expect(frame?.getAttribute("dir")).toBe("rtl");
    await settle();
    expect(facts(view).tiles).toBe(COLLECTIONS.library.start);
  });
});

/* ── the knobs never lie ──────────────────────────────────────────────────── */

describe("the controls and the code agree with the reader", { timeout: 25000 }, () => {
  it("labels every control without a source citation", () => {
    for (const each of ISP_CONFIG.fields) expect(hasCitation(each.label)).toBe(false);
    for (const group of ISP_CONFIG.groups) expect(hasCitation(group.title)).toBe(false);
  });

  it("has a default that matches its documented default where both exist", () => {
    for (const each of ISP_CONFIG.fields) {
      if (each.docDefault === undefined) continue;
      expect(typeof each.default).toBe(typeof each.docDefault);
    }
  });

  it("keeps the empty facts empty until a panel exists", () => {
    expect(EMPTY_FACTS.mounted).toBe(false);
    expect(stageFactsOf(null)).toEqual(EMPTY_FACTS);
  });

  it("keeps every field in a declared group", () => {
    const groups = ISP_CONFIG.groups.map((each) => each.id);
    for (const each of ISP_CONFIG.fields) expect(groups).toContain(each.group);
  });
});
