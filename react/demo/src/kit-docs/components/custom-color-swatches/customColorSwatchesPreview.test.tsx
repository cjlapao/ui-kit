/**
 * The Custom Color Swatches preview, driven the way a reader drives it: a mode is
 * chosen, a swatch clicked, the chip pressed, a colour committed through one of the
 * hidden native inputs — and the numbers beside the row are read back.
 *
 * Every claim here is something the rendered row itself says, through the same
 * selectors the stage measures with. What jsdom cannot do is lay the row out: its
 * `scrollHeight` is 0 and `inert` is unimplemented, so this file asserts counts,
 * attributes, aria and the marks the component leaves behind — never pixels, and
 * never a focus model the browser has to complete.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import CustomColorSwatchesPlayground from "./CustomColorSwatchesPlayground";
import {
  CAPTION_ATTR,
  CHOSEN_REPORT,
  CHIP_REPORT,
  CHROME_ATTR,
  CUSTOMS_REPORT,
  FOLD_REPORT,
  FRAME_ATTR,
  HEADLINE,
  HIDDEN_REPORT,
  INPUTS_REPORT,
  LAST_REPORT,
  LOG_ATTR,
  LOG_EMPTY_TEXT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  STOPS_REPORT,
  STRIP_CAPTION,
  SWATCHES_REPORT,
  stageFactsOf,
} from "./customColorSwatchesFixture";
import { customSwatchConfig } from "./customColorSwatchesPlayground";

afterEach(cleanup);

/**
 * The stage reads the row on a frame after it changes, so a test has to let
 * jsdom's animation frame fire before it believes the numbers beside it.
 */
const settle = async (ms = 20): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground and every collapsed control group with it. */
const open = (): ReturnType<typeof render> => {
  const view = render(<CustomColorSwatchesPlayground />);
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

/** The component's own root, one level inside the stage's watched wrapper. */
/** The element the component itself decorates with `data-expanded`. */
const frame = (view: ReturnType<typeof render>): HTMLElement => {
  const node = row(view).parentElement?.parentElement;
  if (!node) throw new Error("no rendered row");
  return node;
};

const row = (view: ReturnType<typeof render>): HTMLElement => {
  const node =
    root(view).querySelector<HTMLElement>(SELECTORS.row) ??
    root(view).querySelector<HTMLElement>(SELECTORS.rowDual);
  if (!node) throw new Error("no rendered row");
  return node;
};

const nodesIn = (scope: Element | null, selector: string): HTMLElement[] =>
  scope ? Array.from(scope.querySelectorAll<HTMLElement>(selector)) : [];

const swatches = (view: ReturnType<typeof render>): HTMLElement[] =>
  nodesIn(row(view), SELECTORS.swatch);

const labelled = (view: ReturnType<typeof render>, name: string): HTMLElement => {
  const found = swatches(view).find(
    (node) => node.getAttribute("aria-label") === name,
  );
  if (!found) throw new Error(`no swatch named ${name}`);
  return found;
};

const chip = (view: ReturnType<typeof render>): HTMLElement | null =>
  row(view).querySelector<HTMLElement>(SELECTORS.chip);

const chipLabel = (view: ReturnType<typeof render>): string =>
  chip(view)?.getAttribute("aria-label") ?? "";

const folded = (view: ReturnType<typeof render>): HTMLElement[] =>
  nodesIn(row(view), SELECTORS.wrapper);

const nativeInputs = (view: ReturnType<typeof render>): HTMLElement[] =>
  nodesIn(root(view), SELECTORS.nativeInput);

const facts = (view: ReturnType<typeof render>) => stageFactsOf(root(view));

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)
    ?.textContent ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const chrome = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "";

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
  const found = customSwatchConfig.fields.find((each) => each.id === id);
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

const choose = (view: ReturnType<typeof render>, id: string, wanted: string): void => {
  const picked = field(id);
  const options = picked.kind === "choice" ? picked.options : [];
  if (options.length === 0) throw new Error(`${id} is not a choice`);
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

const flipTo = async (view: ReturnType<typeof render>, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const setNumber = async (
  view: ReturnType<typeof render>,
  id: string,
  value: number,
): Promise<void> => {
  const node = holder(view, id).querySelector<HTMLInputElement>(
    'input[type="number"]',
  );
  if (!node) throw new Error(`${id} is not a number box`);
  fireEvent.change(node, { target: { value: String(value) } });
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

const pick = async (view: ReturnType<typeof render>, name: string): Promise<void> => {
  await act(async () => {
    fireEvent.click(labelled(view, name));
  });
  await settle();
};

/** The document-level press that calls a pick off: the caption under the row,
 *  which is off the row but still inside the stage the reader is looking at. */
const pressOffRow = async (view: ReturnType<typeof render>): Promise<void> => {
  const off =
    view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`) ??
    document.body;
  await act(async () => {
    fireEvent.pointerDown(off);
  });
  await settle();
};

const popovers = (): string[] =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="group"]'))
    .map((node) => node.getAttribute("aria-label") ?? "")
    .filter((name) => name !== "" && !name.startsWith("Playground"));

const popoverButtons = (view: ReturnType<typeof render>): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>("button[aria-pressed]")).filter(
    (node) => !row(view).contains(node),
  );

/* ── the frame the page gives the row ─────────────────────────────────────── */

describe("the frame", () => {
  it("dresses the row in the stage the page describes", () => {
    const view = open();
    expect(
      view.container.querySelector<HTMLElement>(`.${STAGE_CLASS}`) === null,
    ).toBe(false);
    expect(
      view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`) === null,
    ).toBe(false);
    expect(
      view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`) === null,
    ).toBe(false);
    expect(
      view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`) === null,
    ).toBe(false);
    expect(
      view.container.querySelector<HTMLElement>(`[${LOG_ATTR}]`) === null,
    ).toBe(false);
  });

  it("keeps the mono caption and the headline over the row", () => {
    const view = open();
    expect(root(view).parentElement?.textContent ?? "").toContain(STRIP_CAPTION);
    expect(root(view).parentElement?.textContent ?? "").toContain(HEADLINE);
  });

  it("prints the nine facts a reader can check against the row", () => {
    const view = open();
    const spans = view.container.querySelectorAll<HTMLElement>(`[${REPORT_ATTR}]`);
    expect(spans.length).toBe(9);
    const printed = Array.from(spans).map((node) => node.getAttribute(REPORT_ATTR));
    expect(printed).toEqual([
      SWATCHES_REPORT,
      HIDDEN_REPORT,
      CHIP_REPORT,
      FOLD_REPORT,
      CHOSEN_REPORT,
      CUSTOMS_REPORT,
      STOPS_REPORT,
      INPUTS_REPORT,
      LAST_REPORT,
    ]);
  });

  it("says so when nothing has been picked yet", async () => {
    const view = open();
    await settle();
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });
});

/* ── the row as it arrives ────────────────────────────────────────────────── */

describe("the row as it arrives", () => {
  it("names the group for the mode it is in", () => {
    const view = open();
    expect(row(view).getAttribute("aria-label")).toBe("Colour swatches");
  });

  it("offers the whole theme palette and folds nothing", async () => {
    const view = open();
    await settle();
    expect(swatches(view).length).toBe(21);
    expect(folded(view).length).toBe(0);
    expect(chip(view)).toBe(null);
    expect(report(view, SWATCHES_REPORT)).toBe("21 swatches");
    expect(report(view, HIDDEN_REPORT)).toBe("0 folded");
    expect(report(view, CHIP_REPORT)).toBe("chip: none");
    expect(report(view, STOPS_REPORT)).toBe("21 tab stops");
  });

  it("writes what it sees into the caption, not what it was told", async () => {
    const view = open();
    await settle();
    const line = caption(view);
    expect(line).toContain("All tones");
    expect(line).toContain("21 swatches in the row");
    expect(line).toContain("the whole row showing, no chip");
    expect(line).toContain("nothing chosen");
    expect(line).toContain("1 native picker behind the doors");
  });

  it("hides a real colour input behind the one door", async () => {
    const view = open();
    await settle();
    expect(nativeInputs(view).length).toBe(1);
    expect(nativeInputs(view)[0].getAttribute("aria-label")).toBe("Custom colour");
    expect(report(view, INPUTS_REPORT)).toBe("1 native inputs");
  });

  it("starts with nothing pressed", () => {
    const view = open();
    expect(
      swatches(view).filter((node) => node.getAttribute("aria-pressed") === "true")
        .length,
    ).toBe(0);
    expect(facts(view).customs).toBe(0);
  });
});

/* ── choosing ─────────────────────────────────────────────────────────────── */

describe("choosing", () => {
  it("presses the swatch it was clicked on and says so twice over", async () => {
    const view = open();
    await pick(view, "sky");
    expect(labelled(view, "sky").getAttribute("aria-pressed")).toBe("true");
    expect(report(view, CHOSEN_REPORT)).toBe("sky chosen");
    expect(report(view, LAST_REPORT)).toBe("onChange → sky");
    expect(logLines(view)).toEqual(["onChange → sky"]);
  });

  it("calls the pick off when the chosen swatch is clicked again", async () => {
    const view = open();
    await pick(view, "sky");
    await pick(view, "sky");
    expect(report(view, CHOSEN_REPORT)).toBe("nothing chosen");
    expect(logLines(view)).toEqual(["onChange → sky", "onChange → none"]);
  });

  it("calls the pick off when the pointer goes down off the row", async () => {
    const view = open();
    await pick(view, "amber");
    await pressOffRow(view);
    expect(report(view, CHOSEN_REPORT)).toBe("nothing chosen");
    expect(report(view, LAST_REPORT)).toBe("onChange → none");
  });

  it("keeps the value moving when the log is switched off", async () => {
    const view = open();
    await flipTo(view, "report");
    await pick(view, "rose");
    expect(report(view, CHOSEN_REPORT)).toBe("rose chosen");
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });

  it("keeps the log to its last five picks", async () => {
    const view = open();
    for (const tone of ["red", "orange", "amber", "yellow", "lime", "green"]) {
      await pick(view, tone);
    }
    expect(logLines(view).length).toBe(5);
    expect(logLines(view)[0]).toBe("onChange → orange");
    expect(logLines(view)[4]).toBe("onChange → green");
  });

  it("arrives with a tone already chosen", async () => {
    const view = open();
    await chooseTo(view, "arrives", "tone");
    expect(report(view, CHOSEN_REPORT)).toBe("amber chosen");
    expect(labelled(view, "amber").getAttribute("aria-pressed")).toBe("true");
  });

  it("arrives with a custom colour, which rides as its own pill", async () => {
    const view = open();
    await chooseTo(view, "arrives", "custom");
    expect(report(view, CHOSEN_REPORT)).toBe("Custom colour #7c3aed chosen");
    expect(report(view, CUSTOMS_REPORT)).toBe("1 custom pills");
  });

  it("names a custom colour by the hex it paints, not by a tone", () => {
    const view = open();
    choose(view, "arrives", "custom");
    const pill = labelled(view, "Custom colour #7c3aed");
    expect(pill.getAttribute("title")).toBe("#7c3aed");
  });
});

/* ── dual mode ────────────────────────────────────────────────────────────── */

describe("dual mode", () => {
  it("renames the group and the door", async () => {
    const view = open();
    await chooseTo(view, "mode", "dual");
    expect(row(view).getAttribute("aria-label")).toBe("Border colour");
    expect(nativeInputs(view)[0].getAttribute("aria-label")).toBe(
      "Custom border colour",
    );
    expect(chrome(view)).toContain("dual pills");
  });

  it("says which end of the pill a swatch paints", async () => {
    const view = open();
    await chooseTo(view, "mode", "dual");
    expect(swatches(view).length).toBe(21);
    expect(labelled(view, "sky border").getAttribute("aria-pressed")).toBe("false");
  });

  it("hands the chosen pill a pen that opens the text-colour popover", async () => {
    const view = open();
    await chooseTo(view, "mode", "dual");
    await pick(view, "sky border");
    await act(async () => {
      fireEvent.click(labelled(view, "sky border"));
    });
    await settle();
    expect(popovers()).toContain("Text colour");
    const names = popoverButtons(view).map((node) =>
      node.getAttribute("aria-label"),
    );
    expect(names).toContain("Automatic text colour");
    expect(names).toContain("red text colour");
    expect(
      Array.from(document.querySelectorAll<HTMLElement>('button[title^="Automatic"]'))
        .length,
    ).toBe(1);
  });

  it("closes that popover on the one key the component listens for", async () => {
    const view = open();
    await chooseTo(view, "mode", "dual");
    await pick(view, "sky border");
    await act(async () => {
      fireEvent.click(labelled(view, "sky border"));
    });
    await settle();
    expect(popovers()).toContain("Text colour");
    await act(async () => {
      fireEvent.keyDown(document, { key: "Escape", bubbles: true });
    });
    await settle();
    expect(popovers()).not.toContain("Text colour");
  });

  it("leaves the popover alone for a key it does not handle", async () => {
    const view = open();
    await chooseTo(view, "mode", "dual");
    await pick(view, "sky border");
    await act(async () => {
      fireEvent.click(labelled(view, "sky border"));
    });
    await settle();
    await act(async () => {
      fireEvent.keyDown(document, { key: "Enter", bubbles: true });
    });
    await settle();
    expect(popovers()).toContain("Text colour");
  });

  it("presses the text colour a reader picks out of the popover", async () => {
    const view = open();
    await chooseTo(view, "mode", "dual");
    await pick(view, "sky border");
    await act(async () => {
      fireEvent.click(labelled(view, "sky border"));
    });
    await settle();
    const amber = popoverButtons(view).find(
      (node) => node.getAttribute("aria-label") === "amber text colour",
    );
    if (!amber) throw new Error("no amber in the popover");
    await act(async () => {
      fireEvent.click(amber);
    });
    await settle();
    expect(
      popoverButtons(view)
        .filter((node) => node.getAttribute("aria-pressed") === "true")
        .map((node) => node.getAttribute("aria-label")),
    ).toContain("amber text colour");
  });

  it("drops the pick when the mode changes, because the shape would not fit", async () => {
    const view = open();
    await pick(view, "sky");
    await chooseTo(view, "mode", "dual");
    expect(report(view, CHOSEN_REPORT)).toBe("nothing chosen");
  });
});

/* ── the palette, the extras and the size ─────────────────────────────────── */

describe("what the row offers", () => {
  it("swaps the whole palette for the warm set", async () => {
    const view = open();
    await chooseTo(view, "palette", "warm");
    expect(swatches(view).length).toBe(6);
    expect(report(view, SWATCHES_REPORT)).toBe("6 swatches");
    expect(chrome(view)).toContain("Warm set");
    expect(labelled(view, "orange").getAttribute("aria-pressed")).toBe("false");
  });

  it("merges brand colours after the palette, unpersisted", async () => {
    const view = open();
    await flipTo(view, "extras");
    expect(report(view, CUSTOMS_REPORT)).toBe("3 custom pills");
    expect(labelled(view, "Custom colour #4b2e83") === null).toBe(false);
    expect(chrome(view)).toContain("brand colours");
  });

  it("keeps an extra a screen reader can name", async () => {
    const view = open();
    await flipTo(view, "extras");
    expect(labelled(view, "Custom colour #d84f76").getAttribute("title")).toBe(
      "#d84f76",
    );
  });

  it("sizes the swatches on the shared control scale", async () => {
    const view = open();
    await chooseTo(view, "size", "xl");
    const style = swatches(view)[0].getAttribute("style") ?? "";
    expect(style).toContain("width: 36px");
    expect(style).toContain("height: 36px");
  });
});

/* ── condensing and folding ───────────────────────────────────────────────── */

describe("condensing", () => {
  it("leaves the whole row showing until a count is asked for", async () => {
    const view = open();
    await settle();
    expect(chip(view)).toBe(null);
    await setNumber(view, "maxVisible", 8);
    expect(chip(view) !== null).toBe(true);
    expect(chipLabel(view)).toBe("Show 14 more colours");
  });

  it("folds twenty-two items down to eight and marks the rest inert", async () => {
    const view = open();
    await setNumber(view, "maxVisible", 8);
    expect(folded(view).length).toBe(14);
    expect(report(view, HIDDEN_REPORT)).toBe("14 folded");
    expect(report(view, FOLD_REPORT)).toBe("folded");
    expect(caption(view)).toContain("14 folded behind a chip");
  });

  it("only leaves the visible swatches standing in the tab order", async () => {
    const view = open();
    await setNumber(view, "maxVisible", 8);
    expect(report(view, STOPS_REPORT)).toBe("8 tab stops");
    expect(folded(view).every((node) => node.hasAttribute("aria-hidden"))).toBe(
      true,
    );
  });

  it("unfolds on the chip and changes its label with it", async () => {
    const view = open();
    await setNumber(view, "maxVisible", 8);
    await act(async () => {
      fireEvent.click(chip(view)!);
    });
    await settle();
    expect(chipLabel(view)).toBe("Collapse colours");
    expect(folded(view).length).toBe(0);
    expect(report(view, FOLD_REPORT)).toBe("unfolded");
    expect(chip(view)!.getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps the chosen swatch out of the fold", async () => {
    const view = open();
    await pick(view, "violet");
    await setNumber(view, "maxVisible", 4);
    expect(folded(view).some((node) => node.contains(labelled(view, "violet")))).toBe(
      false,
    );
    expect(report(view, CHOSEN_REPORT)).toBe("violet chosen");
  });

  it("gates the fold's two extra levers on a count being set", async () => {
    const view = open();
    expect(onStage(view, "expandOn")).toBe(false);
    expect(onStage(view, "defaultExpanded")).toBe(false);
    await setNumber(view, "maxVisible", 6);
    expect(onStage(view, "expandOn")).toBe(true);
    expect(onStage(view, "defaultExpanded")).toBe(true);
  });

  it("starts unfolded when the row is told to", async () => {
    const view = open();
    await setNumber(view, "maxVisible", 6);
    await flipTo(view, "defaultExpanded");
    expect(report(view, FOLD_REPORT)).toBe("unfolded");
    expect(folded(view).length).toBe(0);
  });

  it("opens on the pointer and folds a beat after it leaves", async () => {
    const view = open();
    await setNumber(view, "maxVisible", 6);
    await chooseTo(view, "expandOn", "hover");
    const surface = frame(view);
    await act(async () => {
      fireEvent.pointerEnter(surface);
    });
    await settle();
    expect(report(view, FOLD_REPORT)).toBe("unfolded");
    await act(async () => {
      fireEvent.pointerLeave(surface);
    });
    // A second of grace, then the retract hold before the layout folds.
    await settle(1150);
    await settle(500);
    expect(report(view, FOLD_REPORT)).toBe("folded");
  });
});

/* ── saving ───────────────────────────────────────────────────────────────── */

describe("saved colours", () => {
  it("watches the saved list only when the reader asks it to", async () => {
    const view = open();
    await flipTo(view, "observe");
    expect(chrome(view)).toContain("watched");
  });

  it("opts into persistence by name, and shows which key it used", async () => {
    const view = open();
    await flipTo(view, "persist");
    expect(chrome(view)).toContain("keeps saves");
    expect(onStage(view, "namespace")).toBe(true);
    expect(holder(view, "namespace").textContent ?? "").toContain("Storage namespace");
  });

  it("carries a namespace the reader typed into the row", async () => {
    const view = open();
    await flipTo(view, "persist");
    await setText(view, "namespace", "brand:swatches");
    const box = holder(view, "namespace").querySelector("input");
    expect(box?.getAttribute("value") ?? box?.value).toBe("brand:swatches");
    expect(chrome(view)).toContain("keeps saves");
  });

  it("seeds the native picker from the reader's hex", () => {
    const view = open();
    expect(nativeInputs(view)[0].getAttribute("value")).toBe("#6366f1");
  });
});

/* ── disabled ─────────────────────────────────────────────────────────────── */

describe("disabled", () => {
  it("disables the group without removing it from the aural row", async () => {
    const view = open();
    await flipTo(view, "disabled");
    expect(row(view).getAttribute("aria-disabled")).toBe("true");
    expect(swatches(view).every((node) => node.hasAttribute("disabled"))).toBe(true);
    expect(report(view, STOPS_REPORT)).toBe("0 tab stops");
    expect(swatches(view).length).toBe(21);
  });

  it("answers nothing while disabled", async () => {
    const view = open();
    await flipTo(view, "disabled");
    await pick(view, "sky");
    expect(report(view, CHOSEN_REPORT)).toBe("nothing chosen");
  });
});

/* ── language ─────────────────────────────────────────────────────────────── */

describe("language", () => {
  it("changes nothing in the row when the provider speaks another language", async () => {
    const view = open();
    await chooseTo(view, "language", "de");
    expect(row(view).getAttribute("aria-label")).toBe("Colour swatches");
    expect(nativeInputs(view)[0].getAttribute("aria-label")).toBe("Custom colour");
  });

  it("still folds in English with a German provider around it", async () => {
    const view = open();
    await chooseTo(view, "language", "de");
    await setNumber(view, "maxVisible", 8);
    expect(chipLabel(view)).toBe("Show 14 more colours");
  });

  it("says so in the hint, rather than pretending otherwise", async () => {
    const view = open();
    await chooseTo(view, "language", "de");
    expect(hint(view)).toContain("no locale prop");
  });
});

/* ── the hint follows the knobs ───────────────────────────────────────────── */

describe("the hint under the controls", () => {
  it("points at Escape when the pills are out", async () => {
    const view = open();
    await chooseTo(view, "mode", "dual");
    expect(hint(view)).toContain("Escape");
  });

  it("explains dedupe when brand colours are loaded", async () => {
    const view = open();
    await flipTo(view, "extras");
    expect(hint(view)).toContain("dedupe");
  });

  it("warns that a hover fold is a pointer-only route", async () => {
    const view = open();
    await setNumber(view, "maxVisible", 6);
    await chooseTo(view, "expandOn", "hover");
    expect(hint(view)).toContain("pointer-only");
  });

  it("keeps to the standing sentence at rest", async () => {
    const view = open();
    await settle();
    expect(hint(view)).toContain("click it again to call the pick off");
  });
});
