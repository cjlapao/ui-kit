/**
 * The Stat Card playground's preview, driven the way a reader drives it: the
 * switches in the control column, the card's own click, Enter and Space aimed at
 * the card element, Escape aimed at the document, and the drilldown's rows once
 * they arrive.
 *
 * Three things shape what may be claimed here. Every sentence in the report
 * beside the card is read back out of the rendered document by the same
 * `statFactsOf` the stage itself uses, so a line cannot flatter the knobs. The
 * drilldown's rows come from a fake endpoint that waits 260 ms, so the row
 * assertions wait for them rather than assume them. And jsdom lays nothing out:
 * `getBoundingClientRect` and `offsetWidth` are zero, so the menu's measured
 * width is asserted as a *class* change on the stage, never as a pixel.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import StatCardPlayground from "./StatCardPlayground";
import {
  CARD_ATTR,
  APP_COPY,
  CARD_COPY,
  CAPTION_ATTR,
  DRILLDOWN_LATENCY,
  FACT_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CAPTION,
  STAGE_CLASS,
  STAGE_HINT,
  SELECTORS,
  statFactsOf,
} from "./statCardFixture";
import { STAT_CONFIG } from "./statCardPlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

afterEach(cleanup);

type View = ReturnType<typeof render>;

/** The playground's starting state, read off the schema rather than retyped. */
const seed = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of STAT_CONFIG.fields) state[field.id] = field.default as PlaygroundState[string];
  return state;
};

/** The fetcher's own latency plus a couple of React commits. */
const settle = async (ms = 60): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground and every collapsed control group with it. */
const open = (): View => {
  const view = render(<StatCardPlayground />);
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

/** The card's own root element: the Panel's, inside the wrapper we own. */
const card = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.card);
  if (!node) throw new Error("no card");
  return node;
};

const facts = (view: View) => statFactsOf(root(view));

/** The value cell of one report row — the label is the question, not the answer. */
const report = (view: View, which: string): string =>
  view.container
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const field = (id: string): PlaygroundField => {
  const found = STAT_CONFIG.fields.find((each) => each.id === id);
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

const hasControl = (view: View, id: string): boolean => {
  try {
    return !!holder(view, id);
  } catch {
    return false;
  }
};

const flip = (view: View, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
};

const chooseTo = async (view: View, id: string, value: string): Promise<void> => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value } });
    await settle(10);
    return;
  }
  const option = picked.options?.find((each) => each.value === value);
  if (!option) throw new Error(`no option ${value} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
  await settle(10);
};

const typeInto = async (view: View, id: string, value: string): Promise<void> => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input");
  if (!input) throw new Error(`${id} has no input`);
  fireEvent.change(input, { target: { value } });
  await settle(10);
};

const pagerButton = (view: View, name: string): HTMLButtonElement | null =>
  card(view).querySelector<HTMLButtonElement>(
    name === "prev" ? SELECTORS.prev : SELECTORS.next,
  );

const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>(SELECTORS.dialog);

const rows = (): HTMLElement[] => [
  ...(dialog()?.querySelectorAll<HTMLElement>(SELECTORS.rows) ?? []),
];

const openDrilldown = async (view: View): Promise<void> => {
  fireEvent.click(card(view));
  await waitFor(() => expect(rows().length).toBeGreaterThan(0), { timeout: 4000 });
};

/* ---------------------------------------------------------------- the frame */

describe("the stage the card is previewed in", () => {
  it("keeps the narrow slot a metric card is sized in", { timeout: 30000 }, async () => {
    const view = open();
    expect(stage(view).className).toContain("max-w-xs");
    expect(root(view).className).toContain(STAGE_CLASS);
    await settle();
    // The card is a real element in that slot, not a box drawn around nothing.
    expect(card(view).textContent).toContain(APP_COPY.label);
    expect(card(view).textContent).toContain(String(APP_COPY.value));
  });

  it("widens the slot, and only the slot, when the list is asked to fill it", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "drilldownOn");
    await settle();
    flip(view, "ddFill");
    await settle();
    expect(stage(view).className).not.toContain("max-w-xs");
    const wrapper = view.container.querySelector<HTMLElement>(`[${CARD_ATTR}]`);
    expect(wrapper?.className).toContain("w-full");
    expect(wrapper?.className).toContain("max-w-xs");
  });

  it("says what the card is, in prose with no source citations in it", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(caption(view)).toContain(STAGE_CAPTION);
    expect(caption(view)).toContain("one div, no role");
    expect(hasCitation(caption(view))).toBe(false);
    expect(hasCitation(STAGE_HINT)).toBe(false);
    const labels = Array.from(view.container.querySelectorAll(`[${FACT_ATTR}]`)).map(
      (node) => node.getAttribute(FACT_ATTR) ?? "",
    );
    expect(root(view).querySelector(`[${REPORT_ATTR}]`)).not.toBeNull();
    expect(labels).toContain("The card itself");
    expect(labels).toContain("Live counter");
    expect(labels.some((text) => hasCitation(text))).toBe(false);
  });

  it("keeps the report honest about a card it has not touched", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(facts(view).role).toBeNull();
    expect(facts(view).tabIndex).toBeNull();
    expect(facts(view).hasPopup).toBeNull();
    expect(report(view, "In the tab order")).toBe("no");
    expect(report(view, "Rows fetched")).toBe("none");
    expect(report(view, "Last activation")).toBe("nothing yet");
  });
});

/* -------------------------------------------------------- the card's identity */

describe("what makes the card a control", () => {
  it("leaves an ordinary card out of the tab order", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(card(view).hasAttribute("role")).toBe(false);
    expect(card(view).hasAttribute("tabindex")).toBe(false);
    fireEvent.keyDown(card(view), { key: "Enter" });
    fireEvent.keyDown(card(view), { key: " " });
    await settle();
    expect(report(view, "Last activation")).toBe("nothing yet");
  });

  it("makes a clickable one a button that answers Enter and Space", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "clickable");
    await settle();
    expect(card(view).getAttribute("role")).toBe("button");
    expect(facts(view).tabIndex).toBe("0");
    expect(report(view, "In the tab order")).toContain("Enter and Space");
    fireEvent.keyDown(card(view), { key: "Enter" });
    await settle();
    expect(report(view, "Last activation")).toBe("the card itself");
    fireEvent.keyDown(card(view), { key: " " });
    await settle();
    expect(report(view, "Last activation")).toBe("the card itself");
  });

  it("drops the click the moment the list is attached", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "clickable");
    flip(view, "drilldownOn");
    await settle();
    expect(card(view).getAttribute("aria-haspopup")).toBe("dialog");
    expect(card(view).getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(card(view));
    await settle();
    // The press opened the overlay; it did not also fire the card's own click.
    expect(report(view, "Last activation")).toBe("nothing yet");
    expect(card(view).getAttribute("aria-expanded")).toBe("true");
  });

  it("hands the overlay's Escape to the overlay, not the card", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "drilldownOn");
    await settle();
    await openDrilldown(view);
    expect(card(view).getAttribute("aria-expanded")).toBe("true");
    expect(report(view, "The overlay")).toContain("it is open");
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(card(view).getAttribute("aria-expanded")).toBe("false"),
    );
  });

  it("renders the rows it can act on as real buttons", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "drilldownOn");
    await settle();
    await openDrilldown(view);
    expect(rows().length).toBe(8);
    // The row wrapper is the animated div; the thing inside it is a real
    // button, because the stage gave the list an `onItemClick`.
    expect(rows()[0]?.tagName).toBe("DIV");
    expect(rows()[0]?.querySelector("button")).not.toBeNull();
    expect(card(view).querySelectorAll(SELECTORS.rowButton).length).toBe(0);
    fireEvent.click(rows()[0]!.querySelector("button")!);
    await settle();
    expect(report(view, "Last activation")).toContain("Capsule 001");
  });

  it("fetches nothing until the card is opened, then waits for the page", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "drilldownOn");
    await settle();
    expect(dialog()).toBeNull();
    expect(report(view, "Rows fetched")).toBe("none");
    fireEvent.click(card(view));
    await settle(DRILLDOWN_LATENCY / 4);
    // Half way through the endpoint's own wait: the menu is open, empty.
    expect(card(view).getAttribute("aria-expanded")).toBe("true");
    expect(report(view, "Rows fetched")).toBe("none");
    await waitFor(() => expect(rows().length).toBe(8), { timeout: 4000 });
    expect(report(view, "Rows fetched")).toBe("8 in the open list");
  });
});

/* ------------------------------------------------------------------- paging */

describe("the pager", () => {
  it("names its arrows and counts politely", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "paged");
    await settle();
    expect(pagerButton(view, "prev")).not.toBeNull();
    expect(pagerButton(view, "next")).not.toBeNull();
    expect(card(view).textContent).toContain(APP_COPY.region[0]);
    expect(facts(view).live).toBe(`1 / ${APP_COPY.region.length}`);
    expect(report(view, "Live counter")).toContain("announcing 1 / 3");
  });

  it("disables the end that has run out, and its click does nothing", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "paged");
    await settle();
    const prev = pagerButton(view, "prev")!;
    expect(prev.disabled).toBe(true);
    fireEvent.click(pagerButton(view, "next")!);
    await settle();
    expect(facts(view).live).toBe("2 / 3");
    fireEvent.click(pagerButton(view, "next")!);
    await settle();
    expect(facts(view).live).toBe("3 / 3");
    const next = pagerButton(view, "next")!;
    expect(next.disabled).toBe(true);
    // A dead arrow is a disabled button, not a link that only looks tired: the
    // press is inert, so the counter cannot walk off the end of the pages.
    fireEvent.click(next);
    await settle();
    expect(facts(view).live).toBe("3 / 3");
  });

  it("wraps when it is told to loop and stops when it is not", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "paged");
    await settle();
    fireEvent.click(pagerButton(view, "next")!);
    fireEvent.click(pagerButton(view, "next")!);
    await settle();
    expect(facts(view).live).toBe("3 / 3");
    fireEvent.click(pagerButton(view, "next")!);
    await settle();
    expect(facts(view).live).toBe("3 / 3");
    flip(view, "loopPages");
    await settle();
    fireEvent.click(pagerButton(view, "next")!);
    await settle();
    expect(facts(view).live).toBe("1 / 3");
  });

  it("keeps the arrows and drops the counter when the reader asks it to", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "paged");
    await settle();
    flip(view, "showPageIndicator");
    await settle();
    expect(card(view).querySelector(SELECTORS.status)).toBeNull();
    expect(pagerButton(view, "next")).not.toBeNull();
  });

  it("moves the strip under the content, and its click never reaches the card", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "paged");
    flip(view, "clickable");
    await settle();
    const counter = () => card(view).querySelector<HTMLElement>(SELECTORS.status)!;
    // The deepest element whose whole text is the subtitle — the last line of
    // the block the strip is placed around.
    const subtitle = () => {
      const matches = Array.from(card(view).querySelectorAll<HTMLElement>("div,span,p")).filter(
        (node) => (node.textContent ?? "").trim() === APP_COPY.subtitle,
      );
      const node = matches[matches.length - 1];
      if (!node) throw new Error("no subtitle in the card");
      return node;
    };
    // `top` is its own branch, rendered between the header and the figures;
    // `bottom` is another, rendered under everything. One strip, two places in
    // the document — not one strip nudged along by CSS.
    const before =
      subtitle().compareDocumentPosition(counter()) & Node.DOCUMENT_POSITION_PRECEDING;
    expect(before).not.toBe(0);
    await chooseTo(view, "pagerPlacement", "bottom");
    const after =
      subtitle().compareDocumentPosition(counter()) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(after).not.toBe(0);
    fireEvent.click(pagerButton(view, "next")!);
    await settle();
    // The arrow paged; the card underneath it did not activate.
    expect(facts(view).live).toBe("2 / 3");
    expect(report(view, "Last activation")).toBe("nothing yet");
  });
});

/* ----------------------------------------------------------------- progress */

describe("the progress", () => {
  it("draws the corner ring as an indeterminate bar named Progress", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "progressOn");
    await settle();
    expect(facts(view).progressValues).toEqual([""]);
    expect(facts(view).progressNames).toEqual([CARD_COPY.progressLabel]);
    expect(report(view, "Progress")).toContain("indeterminate");
  });

  it("reads the figure as the percentage only when asked", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "progressOn");
    await settle();
    flip(view, "syncValueToProgress");
    await settle();
    expect(facts(view).progressValues).toEqual([String(APP_COPY.value)]);
    await typeInto(view, "value", "150");
    expect(facts(view).progressValues).toEqual(["100"]);
    await typeInto(view, "value", "-8");
    expect(facts(view).progressValues).toEqual(["0"]);
  });

  it("draws the bar with the caption as its name", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "progressOn");
    await settle();
    await chooseTo(view, "progressType", "bar");
    expect(facts(view).progressValues.length).toBe(1);
    expect(facts(view).progressNames).toContain(CARD_COPY.progressLabel);
    await typeInto(view, "progressLabel", "Used of quota");
    expect(facts(view).progressNames).toContain("Used of quota");
  });
});

/* ------------------------------------------------------------- loading/error */

describe("loading and failure", () => {
  it("replaces the card with placeholders hidden from the tree", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    expect(card(view).querySelector(SELECTORS.skeleton)).not.toBeNull();
    expect(report(view, "Loader")).toBe("placeholders, hidden from the tree");
    // The figure is gone: the skeleton is the card's own body, not a cover.
    expect(card(view).textContent).not.toContain(APP_COPY.label);
  });

  it("covers the card instead when the loader is a spinner, keeping the figure", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "loading");
    await settle();
    await chooseTo(view, "loaderType", "spinner");
    expect(card(view).querySelector(SELECTORS.skeleton)).toBeNull();
    expect(card(view).textContent).toContain(APP_COPY.label);
    expect(card(view).textContent).toContain(String(APP_COPY.value));
  });

  it("reports the app's own sentence and keeps the retry off the card's click", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "errorOn");
    flip(view, "progressOn");
    flip(view, "metaOn");
    flip(view, "clickable");
    await settle();
    expect(card(view).textContent).toContain(APP_COPY.errorMessage);
    expect(card(view).textContent).toContain(CARD_COPY.retryLabel);
    // The failure silences the figure, the progress and the strip beneath it.
    expect(card(view).textContent).not.toContain(APP_COPY.footer);
    expect(facts(view).progressValues.length).toBe(0);
    // A failed card is not a dead one: the press still reaches the app.
    fireEvent.click(card(view));
    await settle();
    expect(report(view, "Last activation")).toBe("the card itself");
    // The retry is its own control inside the failure and it stops the press,
    // so refetching never activates the card around it.
    const retry = Array.from(card(view).querySelectorAll<HTMLButtonElement>("button")).find(
      (node) => (node.textContent ?? "").trim() === CARD_COPY.retryLabel,
    );
    expect(retry).toBeTruthy();
    fireEvent.click(retry!);
    await settle();
    expect(report(view, "Last activation")).toBe("the card itself");
  });

  it("falls back to the card's own English when the app says nothing", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "errorOn");
    await settle();
    await typeInto(view, "errorMessage", "");
    expect(card(view).textContent).toContain(CARD_COPY.errorMessage);
    expect(card(view).textContent).not.toContain(APP_COPY.errorMessage);
  });
});

/* ------------------------------------------------------------------ surface */

describe("the surface", () => {
  it("paints its own wash over whatever surface it is on", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(card(view).hasAttribute("data-gradient")).toBe(false);
    flip(view, "gradient");
    await settle();
    expect(card(view).hasAttribute("data-gradient")).toBe(true);
    // The copy follows the wash rather than the surface: title, figure and
    // chip all turn white, which is the only reason the wash is dark.
    const whitened = Array.from(card(view).querySelectorAll<HTMLElement>("span,div")).filter(
      (node) => node.className.includes("text-white"),
    );
    expect(whitened.length).toBeGreaterThan(0);
    // The wash does not care which `Panel` surface sits underneath it: the
    // same stops arrive on an elevated card and on a translucent one. What
    // changes there is only their alpha, which the card mixes in itself.
    await chooseTo(view, "variant", "glass");
    expect(card(view).hasAttribute("data-gradient")).toBe(true);
    await chooseTo(view, "variant", "elevated");
    expect(card(view).hasAttribute("data-gradient")).toBe(true);
    flip(view, "gradient");
    await settle();
    expect(card(view).hasAttribute("data-gradient")).toBe(false);
  });

  it("keeps a square card square and a lifted one lifting", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "square");
    await settle();
    expect(card(view).className).toContain("aspect-square");
    flip(view, "clickable");
    await settle();
    expect(card(view).className).toContain("hover:shadow-md");
    flip(view, "hoverEffect");
    await settle();
    expect(card(view).className).toContain("hover:-translate-y-1");
  });

  it("marks a chosen card in the document", { timeout: 30000 }, async () => {
    const view = open();
    flip(view, "active");
    await settle();
    expect(facts(view).active).toBe(true);
    flip(view, "active");
    await settle();
    expect(facts(view).active).toBe(false);
  });
});

/* ------------------------------------------------------------- the controls */

describe("the controls that only exist when they mean something", () => {
  it("hides the icon's hue, chip and side with the icon", { timeout: 30000 }, async () => {
    const view = open();
    await settle();
    expect(hasControl(view, "iconTone")).toBe(true);
    expect(hasControl(view, "iconBackground")).toBe(true);
    expect(hasControl(view, "iconPlacement")).toBe(true);
    flip(view, "iconOn");
    await settle();
    expect(hasControl(view, "iconTone")).toBe(false);
    expect(hasControl(view, "iconBackground")).toBe(false);
    expect(hasControl(view, "iconPlacement")).toBe(false);
  });

  it("offers the bar's caption only with the bar", { timeout: 30000 }, async () => {
    const view = open();
    expect(hasControl(view, "progressLabel")).toBe(false);
    flip(view, "progressOn");
    await settle();
    expect(hasControl(view, "progressLabel")).toBe(false);
    await chooseTo(view, "progressType", "bar");
    expect(hasControl(view, "progressLabel")).toBe(true);
  });

  it("offers the loader's hue only for the loaders that use one", { timeout: 30000 }, async () => {
    const view = open();
    expect(hasControl(view, "spinnerTone")).toBe(false);
    flip(view, "loading");
    await settle();
    expect(hasControl(view, "spinnerTone")).toBe(false);
    await chooseTo(view, "loaderType", "spinner");
    expect(hasControl(view, "spinnerTone")).toBe(true);
  });

  it("offers the pager's own controls only with the pager", { timeout: 30000 }, async () => {
    const view = open();
    expect(hasControl(view, "pagerPlacement")).toBe(false);
    expect(hasControl(view, "showPageIndicator")).toBe(false);
    expect(hasControl(view, "loopPages")).toBe(false);
    flip(view, "paged");
    await settle();
    expect(hasControl(view, "pagerPlacement")).toBe(true);
    expect(hasControl(view, "showPageIndicator")).toBe(true);
    expect(hasControl(view, "loopPages")).toBe(true);
  });

  it("offers the hover hue only once the hover is promised", { timeout: 30000 }, async () => {
    const view = open();
    expect(hasControl(view, "hoverColor")).toBe(false);
    await chooseTo(view, "hoverable", "on");
    expect(hasControl(view, "hoverColor")).toBe(true);
  });

  it("offers the list's geometry only with the list", { timeout: 30000 }, async () => {
    const view = open();
    expect(hasControl(view, "ddAlign")).toBe(false);
    expect(hasControl(view, "ddMinHeight")).toBe(false);
    expect(hasControl(view, "ddMatch")).toBe(false);
    expect(hasControl(view, "ddFill")).toBe(false);
    flip(view, "drilldownOn");
    await settle();
    expect(hasControl(view, "ddAlign")).toBe(true);
    expect(hasControl(view, "ddMinHeight")).toBe(true);
    expect(hasControl(view, "ddMatch")).toBe(true);
  });

  it("starts from the component's own defaults, not invented ones", { timeout: 30000 }, () => {
    const state = seed();
    expect(state.variant).toBe("elevated");
    expect(state.tone).toBe("none");
    expect(state.size).toBe("md");
    expect(state.corner).toBe("rounded-lg");
    expect(state.padding).toBe("md");
    expect(state.loaderType).toBe("skeleton");
    expect(state.progressType).toBe("spinner");
    expect(state.pagerPlacement).toBe("top");
    expect(state.showPageIndicator).toBe(true);
    expect(state.hoverable).toBe("auto");
    expect(state.ddAlign).toBe("start");
    expect(state.ddMinHeight).toBe("0");
    // Every stated default is a choice the control actually offers.
    for (const each of STAT_CONFIG.fields) {
      if (each.kind !== "choice") continue;
      const values = optionsOf(each).map((option) => option.value);
      expect(values, `${each.id} default`).toContain(String(each.default));
    }
  });
});
