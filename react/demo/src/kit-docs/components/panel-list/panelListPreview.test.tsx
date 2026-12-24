import { describe, it, expect, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import PanelListPlayground from "./PanelListPlayground";
import PagedReorder from "./examples/PagedReorder";
import { TASK_COUNT, reorderReports } from "./panelListFixture";
import {
  PAGING_MARGIN,
  PAGING_MIN_DEFAULT,
  PAGING_PAGES,
  PAGING_ROWS,
  PAGING_VIEWPORT,
  ROWS_DEFAULT,
} from "./panelListStage";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";

/**
 * The preview is the snippet's other half: it must mount the same rows the
 * Code view prints, keep the order in the page's own state, and obey the
 * rules the component actually makes — grips only on draggable rows (:774,
 * :901,:939-965), the drop reported through `onReorder` alone (:642,:646), and an
 * `Esc` that cancels in silence because the host never held the order.
 */

const stageOf = (view: HTMLElement): HTMLElement => {
  const node = view.querySelector(".min-h-44");
  if (!node) throw new Error("no Playground preview stage (.min-h-44)");
  return node as HTMLElement;
};

const rowIds = (view: HTMLElement): string[] =>
  [...stageOf(view).querySelectorAll("[data-pl-row]")].map((node) =>
    node.getAttribute("data-pl-row") as string,
  );

const grips = (view: HTMLElement): HTMLElement[] => [
  ...stageOf(view).querySelectorAll<HTMLElement>("[data-pl-grip]"),
];

const gripIn = (view: HTMLElement, id: string): HTMLElement | undefined => {
  const row = stageOf(view).querySelector(`[data-pl-row="${id}"]`);
  return (row?.querySelector("[data-pl-grip]") ?? undefined) as
    | HTMLElement
    | undefined;
};

/** The `Control` div that owns a field's label — so option clicks cannot
 * hit a same-worded option inside another field's `<select>`. */
const fieldControl = (fieldLabel: string): HTMLElement => {
  const control = screen.getByText(fieldLabel).closest("div");
  if (!control) throw new Error(`no control rendered for "${fieldLabel}"`);
  return control as HTMLElement;
};

const chooseOption = (
  fieldLabel: string,
  optionLabel: string,
  optionValue = optionLabel,
): void => {
  const control = fieldControl(fieldLabel);
  const button = [...control.querySelectorAll("button")].find(
    (node) => node.textContent === optionLabel,
  );
  if (button) {
    fireEvent.click(button);
    return;
  }
  const select = control.querySelector("select") as HTMLSelectElement | null;
  if (!select) throw new Error(`no control for "${fieldLabel}" → "${optionLabel}"`);
  fireEvent.change(select, { target: { value: optionValue } });
};

const flipToggle = (label: string): void => {
  fireEvent.click(screen.getByText(label));
};

/** The paging knob's two options, spelled the way the control renders them. */
const CAPPED = "yes — capped, scroll to load";
const UNCAPPED = "yes — uncapped, the misuse";

/**
 * One of the two number knobs, driven the way a reader drives it. They are the
 * only doors into `onLoadMore` this environment has: the options pick the
 * contract, the floor picks who walks through it.
 */
const setNumber = async (
  fieldLabel: string,
  value: number,
): Promise<void> => {
  const control = fieldControl(fieldLabel);
  const input = control.querySelector<HTMLInputElement>('input[type="number"]');
  if (!input) throw new Error(`${fieldLabel} has no number box`);
  fireEvent.change(input, { target: { value: String(value) } });
  await settle();
};

/**
 * The cap, read where it lands: PanelList hands `maxHeight` as a style to the
 * ScrollArea *frame*, and the viewport scrolls inside it on `max-h-[inherit]`
 * (ScrollArea.tsx:423-454). It is a style, not an attribute, so a test has to
 * read the box model rather than the markup.
 */
const capOf = (view: HTMLElement): string =>
  (stageOf(view).querySelector('[data-slot="scrollarea"]') as HTMLElement).style
    .maxHeight;
/**
 * This environment has no `IntersectionObserver` — jsdom never grows one — so
 * the hook returns before it creates any (`useInfiniteScroll.ts:69-78`) and
 * scrolling provably cannot page a list. The demo therefore ships its under-fill
 * floor at the hook's own default — zero — so a page is something the reader has
 * to earn by scrolling, not something that arrives to show off. A test that wants
 * pages opens the *other* door itself, the way a reader would: raise "Keep
 * loading until" and the under-fill loop asks until it holds that many
 * (`useInfiniteScroll.ts:81-83`). Nothing here asserts that a scroll happened,
 * and nothing here could make one: the sentinel is queried for
 * what it is — present while more may arrive, gone once the caller is done
 * (`PanelList.tsx:975-980`) — never for an intersection.
 */
const PAGED = (
  EN_KIT_CATALOG as unknown as { kit: { table: Record<string, string> } }
).kit.table;

/** Groups start collapsed, like the controls column; the paging knob lives in
 * one, so a test that reaches for it opens the accordion first. */
const expandGroups = (view: HTMLElement): void => {
  const expand = [...view.querySelectorAll("button")].find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
};

/** Rows and grips below any root — a standalone example has no stage. */
const rowIdsIn = (root: Element): string[] =>
  [...root.querySelectorAll("[data-pl-row]")].map((node) =>
    node.getAttribute("data-pl-row") as string,
  );

const gripInRoot = (root: Element, id: string): HTMLElement | undefined =>
  (root
    .querySelector(`[data-pl-row="${id}"]`)
    ?.querySelector("[data-pl-grip]") ?? undefined) as HTMLElement | undefined;

/** The host's timer is real (220ms a page), so wait the way the library says. */
const until = async (predicate: () => boolean): Promise<void> => {
  await waitFor(
    () => {
      if (!predicate()) throw new Error("the list has not settled yet");
    },
    { timeout: 5000, interval: 25 },
  );
};

const settle = async (ms = 30): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Whatever the list is saying below its rows — spinner, retry or marker. */
const tailText = (root: Element): string => root.textContent ?? "";

beforeEach(() => {
  reorderReports.length = 0;
});

describe("panel-list preview", () => {
  it("mounts the five rows the Code view opens on, in order", () => {
    const view = render(<PanelListPlayground />).container;
    expect(rowIds(view)).toEqual([
      "deploy",
      "review",
      "triage",
      "backup",
      "changelog",
    ]);
    // The row bodies are the fixture's, not placeholders.
    expect(stageOf(view).textContent).toContain("Review PR #482");
    expect(stageOf(view).textContent).toContain("Waiting");
    expect(Number(ROWS_DEFAULT)).toBe(5);
  });

  it("reorders through onReorder only — the page's state moves, nothing else does (:631-656)", () => {
    const view = render(<PanelListPlayground />).container;
    const grip = grips(view)[1]; // the review row's handle
    expect(grip.getAttribute("aria-label")).toBe("Reorder Review PR #482");

    fireEvent.keyDown(grip, { key: "Enter" });
    expect(stageOf(view).textContent).toContain(
      "Picked up Review PR #482, row 2 of 5",
    );

    fireEvent.keyDown(grip, { key: "ArrowDown" });
    expect(stageOf(view).textContent).toContain("Row 3 of 5");

    fireEvent.keyDown(grip, { key: "Enter" });
    // The host re-rendered from the callback — and the callback is the only
    // door: exactly one report, in the new order (:646).
    expect(rowIds(view)).toEqual([
      "deploy",
      "triage",
      "review",
      "backup",
      "changelog",
    ]);
    expect(reorderReports).toEqual([
      ["deploy", "triage", "review", "backup", "changelog"],
    ]);
  });

  it("Esc cancels in silence — there is no host order to put back (:730-736)", () => {
    const view = render(<PanelListPlayground />).container;
    const grip = grips(view)[1];
    fireEvent.keyDown(grip, { key: "Enter" });
    fireEvent.keyDown(grip, { key: "ArrowDown" });
    fireEvent.keyDown(grip, { key: "Escape" });

    expect(rowIds(view)).toEqual([
      "deploy",
      "review",
      "triage",
      "backup",
      "changelog",
    ]);
    // The pointer drop, the keyboard drop… and Esc reports nothing: the
    // array never left the host, so there is nothing to hand back.
    expect(reorderReports).toEqual([]);
    expect(stageOf(view).textContent).toContain("Reorder cancelled");
  });

  it("gives a locked row no grip and every other row one (:125-130,:901,:939-965)", () => {
    const view = render(<PanelListPlayground />).container;
    expect(grips(view)).toHaveLength(5);

    flipToggle("Lock the deploy row");
    expect(rowIds(view)).toEqual([
      "deploy",
      "review",
      "triage",
      "backup",
      "changelog",
    ]);
    expect(gripIn(view, "deploy")).toBeUndefined();
    expect(gripIn(view, "review")).toBeDefined();
    expect(grips(view)).toHaveLength(4);
  });

  it("off, sortable removes the gesture but leaves the rows themselves (:232-233,:774,:901)", () => {
    const view = render(<PanelListPlayground />).container;
    flipToggle("Sortable");

    expect(grips(view)).toHaveLength(0);
    // The list semantics survive — `sortable` is the DRAG affordance, not
    // the list. What is gone is the grip and everything hanging off it.
    expect(stageOf(view).querySelector('[role="list"]')).not.toBeNull();
    expect(rowIds(view)).toHaveLength(5);
    expect(stageOf(view).textContent).toContain("what remains is Panels");
  });

  it("resets the host rows when the data changes, not when a knob is nudged", () => {
    const view = render(<PanelListPlayground />).container;
    // Move a row…
    const grip = grips(view)[1];
    fireEvent.keyDown(grip, { key: "Enter" });
    fireEvent.keyDown(grip, { key: "ArrowDown" });
    fireEvent.keyDown(grip, { key: "Enter" });
    expect(rowIds(view)[1]).toBe("triage");

    // …changing the surface language keeps that order; the host owns it.
    chooseOption("Gap", "lg");
    expect(rowIds(view)[1]).toBe("triage");

    // …but changing the data remounts it: new rows, default order.
    chooseOption("Rows", `all ${String(TASK_COUNT)}`);
    expect(rowIds(view)).toHaveLength(TASK_COUNT);
    expect(rowIds(view)[1]).toBe("review");
  });

  it("leaves no tail at all while the knob sits at its sentinel (:209-223)", () => {
    const view = render(<PanelListPlayground />).container;
    expandGroups(view);

    // Off is not a hidden tail: no sentinel node, no spinner, no marker.
    expect(rowIds(view)).toHaveLength(5);
    expect(stageOf(view).querySelector("[data-pl-sentinel]")).toBeNull();
    expect(tailText(stageOf(view))).not.toContain(PAGED.endOfResults);
    expect(tailText(stageOf(view))).not.toContain(PAGED.loadingMore);
  });

  it("hands the asking to the sentinel, and asks nothing until it is asked (:209-223)", async () => {
    const view = render(<PanelListPlayground />).container;
    expandGroups(view);
    chooseOption("Append pages as the bottom nears", CAPPED);

    // The capped option is the one that scrolls: a real cap lands on the
    // viewport, the sentinel is mounted because more may arrive, and the floor
    // is left at the hook's own default — zero. This environment has no
    // IntersectionObserver at all, which is what turns the demo's honesty into
    // an assertion: a capped list with a sentinel and a shut floor loads
    // precisely nothing, because the sentinel is the only door and jsdom has no
    // way to walk through it (`useInfiniteScroll.ts:69-78`).
    expect(capOf(view)).toBe(`${String(PAGING_VIEWPORT)}px`);
    expect(stageOf(view).querySelector("[data-pl-sentinel]")).not.toBeNull();
    await settle(60);
    expect(rowIds(view)).toHaveLength(Number(ROWS_DEFAULT));
    // The tail still *promises* — `hasMore` is the caller's word, and the
    // spinner is its line (:827-835) — but nothing has been asked, which is the
    // signal a machine reads: the scroller frame is not busy (PanelList.tsx:862).
    expect(tailText(stageOf(view))).toContain(PAGED.loadingMore);
    expect(
      (
        stageOf(view).querySelector('[data-slot="scrollarea"]') as HTMLElement
      ).getAttribute("aria-busy"),
    ).not.toBe("true");
  });

  it("pages the rows in for real and runs out into the end marker (:812-845)", async () => {
    const view = render(<PanelListPlayground />).container;
    expandGroups(view);
    const before = rowIds(view);
    expect(before).toHaveLength(Number(ROWS_DEFAULT));

    chooseOption("Append pages as the bottom nears", CAPPED);
    // The floor is the one door this environment has, so the test opens it the
    // way a reader would: raise "Keep loading until" above the rows on screen
    // and the hook's under-fill loop asks until it holds that many
    // (`useInfiniteScroll.ts:81-83`). Nothing here scrolls, and nothing here
    // could.
    await setNumber("Keep loading until", 12);

    // The request starts on the spot: the hook is busy, so the tail's spinner
    // line is already on screen while the host's pretend network is in the air.
    expect(tailText(stageOf(view))).toContain(PAGED.loadingMore);

    const total = before.length + PAGING_ROWS * (PAGING_PAGES - 1);
    await until(() => rowIds(view).length === total);

    // The pages are the host's own rows re-keyed — the leading ids are
    // untouched, which is exactly the prefix an append has to keep (:520-544).
    expect(rowIds(view).slice(0, before.length)).toEqual(before);
    expect(rowIds(view).slice(before.length)).toEqual([
      "deploy-p2",
      "review-p2",
      "triage-p2",
      "deploy-p3",
      "review-p3",
      "triage-p3",
    ]);

    // Out of rows: the spinner is gone and the sentinel went with `hasMore`
    // (:975-980) — and the list simply stops. That is the whole point of the
    // line being opt-in: an ordinary finished list has no last word
    // (:836-844, common/types/InfiniteScroll.ts:36-48).
    expect(tailText(stageOf(view))).not.toContain(PAGED.loadingMore);
    expect(tailText(stageOf(view))).not.toContain(PAGED.endOfResults);
    expect(stageOf(view).querySelector("[data-pl-sentinel]")).toBeNull();

    // Ask, and the line arrives — same rows, same finished caller, one knob,
    // and no request in sight: `hasMore` has been false since the last page.
    flipToggle("End-of-results line");
    await settle();
    expect(tailText(stageOf(view))).toContain(PAGED.endOfResults);
    // And the tail is static text, not a second live region: the list keeps the
    // one polite box that narrates pick-up and drop, and a spinner shouting
    // "Loading more…" on every page would drown it (:803-810). `Spinner` brings
    // its own `role="status"` while it spins; the *marker* adds no region.
    expect(stageOf(view).querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
    expect(stageOf(view).querySelector('[role="status"]')).toBeNull();
    // Rows still reorder after the pages landed — they are rows, not a tail.
    expect(grips(view)).toHaveLength(total);
  });

  it("brings its own cap when the Scrolling knob left the list uncapped (:207-208)", async () => {
    const view = render(<PanelListPlayground />).container;
    expandGroups(view);
    chooseOption("Append pages as the bottom nears", CAPPED);

    // Paging without a cap is the misuse, so the capped option supplies one —
    // and says so, rather than letting the reader wonder where the scrollbar
    // came from. The number is a member of the Scrolling knob's own ladder, so
    // the next assertion is the same list from the other door.
    expect(capOf(view)).toBe(`${String(PAGING_VIEWPORT)}px`);
    expect(stageOf(view).textContent ?? "").toContain(
      `Paging brings its own ${String(PAGING_VIEWPORT)}px cap`,
    );

    // A different ladder member, so "the reader's cap wins" cannot pass by both
    // numbers being 240 by coincidence.
    chooseOption("Max height", "360");
    expect(capOf(view)).toBe("360px");
    expect(stageOf(view).textContent ?? "").toContain("Capped at 360px");
    expect(stageOf(view).textContent ?? "").not.toContain("Paging brings its own");
  });

  it("keeps the uncapped misuse reachable, and names it under the stage (:345-353)", () => {
    const view = render(<PanelListPlayground />).container;
    expandGroups(view);
    chooseOption("Append pages as the bottom nears", UNCAPPED);

    // The mistake the console warns about stays one click away, and the caption
    // says what it costs instead of hiding it behind a friendly default.
    expect(capOf(view)).toBe("");
    const said = stageOf(view).textContent ?? "";
    expect(said).toContain("no cap");
    expect(said).toContain("every page lands in one go");
    expect(said).not.toContain("Paging brings its own");
  });

  it("says which half of the contract is doing the work (:320-326)", async () => {
    const view = render(<PanelListPlayground />).container;
    expandGroups(view);
    chooseOption("Append pages as the bottom nears", CAPPED);

    // Floor at the hook's default: the caption tells the truth about a list
    // that will not load on its own.
    expect(stageOf(view).textContent ?? "").toContain(
      `starting ${String(PAGING_MARGIN)}px below the bottom`,
    );
    expect(stageOf(view).textContent ?? "").toContain(
      `The floor is at ${String(PAGING_MIN_DEFAULT)}, so nothing arrives until you scroll`,
    );
    expect(stageOf(view).textContent ?? "").not.toContain("Keep loading until 12");

    // Raise the floor and the caption follows the knob — the floor is now the
    // door, and it says so.
    await setNumber("Keep loading until", 12);
    await until(() => rowIds(view).length === 5 + PAGING_ROWS * (PAGING_PAGES - 1));
    let said = stageOf(view).textContent ?? "";
    expect(said).toContain("Keep loading until 12");
    expect(said).not.toContain("The floor is at 0");
    // The end-of-results line is still off, as it is on every fresh page, and
    // the caption says what that looks like: the list simply stops.
    expect(said).toContain("The end-of-results line is off");
    expect(said).not.toContain(PAGED.endOfResults);

    // Ask for it and both halves move together — the caption admits it was
    // asked, and the tail says it. One knob, no refetch.
    flipToggle("End-of-results line");
    await settle();
    said = stageOf(view).textContent ?? "";
    expect(said).toContain("You have asked for the end-of-results line");
    expect(said).toContain(PAGED.endOfResults);
  });
});

describe("the paged example", () => {
  it("grows to three pages and ends with the end-of-results line", async () => {
    const view = render(<PagedReorder />).container as HTMLElement;
    const first = rowIdsIn(view);
    expect(first).toEqual(["deploy-p1", "review-p1", "triage-p1"]);

    await until(() => rowIdsIn(view).length === 9);

    // Cycled from the eight specs, keyed by page — nine rows, no duplicate id
    // to confuse the reorder (:360-373).
    const ids = rowIdsIn(view);
    expect(new Set(ids).size).toBe(9);
    expect(ids[ids.length - 1]).toBe("deploy-p3");
    expect(tailText(view)).toContain(PAGED.endOfResults);
    expect(tailText(view)).not.toContain(PAGED.loadingMore);
    expect(view.querySelector("[data-pl-sentinel]")).toBeNull();
  });

  it("reorders an appended row through onReorder, like any other row", async () => {
    const view = render(<PagedReorder />).container as HTMLElement;
    await until(() => rowIdsIn(view).length === 9);

    // Page 2 is the *next* three specs — the example cycles the fixture, so an
    // appended row is a row like any other: grip, ghost, `onReorder`.
    const grip = gripInRoot(view, "backup-p2");
    expect(grip, "an appended row grows a grip too").toBeDefined();
    fireEvent.keyDown(grip as HTMLElement, { key: "Enter" });
    fireEvent.keyDown(grip as HTMLElement, { key: "ArrowDown" });
    fireEvent.keyDown(grip as HTMLElement, { key: "Enter" });

    const ids = rowIdsIn(view);
    expect(ids.indexOf("backup-p2")).toBeGreaterThan(ids.indexOf("changelog-p2"));
    // The row that moved is an appended one, and the list still reports through
    // `onReorder` — the pages are rows, not a second class of row.
    expect(ids).toHaveLength(9);
  });

  it("does not page from a scroll event, because this environment has no IntersectionObserver", async () => {
    const view = render(<PagedReorder />).container as HTMLElement;
    await until(() => rowIdsIn(view).length === 9);
    const before = rowIdsIn(view);

    expect(typeof IntersectionObserver).toBe("undefined");
    fireEvent.scroll(window);
    await settle();

    // No observer exists to notice, so nothing arrives: those three pages came
    // through `minItems`, and the example ships no button pretending otherwise.
    expect(rowIdsIn(view)).toEqual(before);
  });

  it("keeps the tail's copy out of a live region, so the reorder narration survives", async () => {
    const view = render(<PagedReorder />).container as HTMLElement;
    await until(() => rowIdsIn(view).length === 9);

    // The list owns the one polite region; the tail is static text (:803-810).
    expect(view.querySelectorAll('[aria-live="polite"]').length).toBe(1);
    expect(view.querySelector('[role="status"]')).toBeNull();
    expect(tailText(view)).toContain(PAGED.endOfResults);
  });
});
