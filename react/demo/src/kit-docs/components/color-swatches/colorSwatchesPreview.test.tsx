/**
 * The Color Swatches preview, driven the way a reader drives it: a palette is
 * picked, a switch flipped, the chip clicked, a dot chosen — and the numbers
 * beside the strip are read back. Every claim is something the rendered strip
 * itself says, through the same helpers the stage measures with.
 *
 * What jsdom cannot do is lay the strip out: `getBoundingClientRect()` reports a
 * width of 0, so the component's width rule never fires and only the count rule
 * condenses. That is the component's own documented behaviour for an unmeasured
 * root, and it is what this file asserts — counts, attributes, aria and class
 * names, never pixels.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import ColorSwatchesPlayground from "./ColorSwatchesPlayground";
import {
  BEHIND_REPORT,
  CAPTION_ATTR,
  CHOSEN_REPORT,
  CHIP_REPORT,
  CHROME_ATTR,
  FOLD_REPORT,
  FRAME_ATTR,
  HEADLINE,
  LAST_REPORT,
  LINE_REPORT,
  LOG_ATTR,
  LOG_EMPTY_TEXT,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  STOPS_REPORT,
  STRIP_CAPTION,
  TONES_REPORT,
  stageFactsOf,
} from "./colorSwatchesFixture";
import { SWATCH_FIELDS, SWATCH_GROUPS, swatchConfig } from "./colorSwatchesPlayground";

afterEach(cleanup);

/**
 * The stage reads the strip on a frame after it changes, so a test has to let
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
  const view = render(<ColorSwatchesPlayground />);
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

const group = (view: ReturnType<typeof render>): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.group);
  if (!node) throw new Error("no rendered strip");
  return node;
};

const nodesIn = (scope: Element | null, selector: string): HTMLElement[] =>
  scope ? Array.from(scope.querySelectorAll<HTMLElement>(selector)) : [];

const dots = (view: ReturnType<typeof render>): HTMLElement[] =>
  nodesIn(group(view), SELECTORS.dot);

const hiddenDots = (view: ReturnType<typeof render>): HTMLElement[] =>
  dots(view).filter((dot) => (dot.getAttribute("style") ?? "").includes("scale(0)"));

const dotButtons = (view: ReturnType<typeof render>): HTMLElement[] =>
  nodesIn(group(view), SELECTORS.dotButton);

const chip = (view: ReturnType<typeof render>): HTMLElement | null =>
  group(view).querySelector<HTMLElement>(SELECTORS.chip);

const chipLabel = (view: ReturnType<typeof render>): string =>
  chip(view)?.getAttribute("aria-label") ?? "";

const facts = (view: ReturnType<typeof render>) => stageFactsOf(root(view));

const report = (view: ReturnType<typeof render>, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${REPORT_ATTR}="${which}"]`)?.textContent ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

/** The sentence under the controls, which the engine prints last in the column. */
const hint = (view: ReturnType<typeof render>): string => {
  const column = view.container.querySelector<HTMLElement>(".space-y-3");
  return column?.lastChild?.textContent ?? "";
};

const logLines = (view: ReturnType<typeof render>): string[] => {
  const list = view.container.querySelector<HTMLElement>(`[${LOG_ATTR}]`);
  if (!list) return [];
  return Array.from(list.querySelectorAll("li")).map((li) => li.textContent ?? "");
};

const field = (id: string) => {
  const found = swatchConfig.fields.find((each) => each.id === id);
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
  const node = holder(view, id).querySelector<HTMLInputElement>('input[type="number"]');
  if (!node) throw new Error(`${id} is not a number box`);
  fireEvent.change(node, { target: { value: String(value) } });
  await settle();
};

const classOf = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

/** The visible dot inside a wrapper: the span that carries size and shape. */
const paintOf = (dot: HTMLElement): string => {
  const spans = Array.from(dot.querySelectorAll("span"));
  const painted = spans.filter((span) => /size-\d/.test(classOf(span)));
  return painted.map((span) => classOf(span)).join(" ");
};

const openTheChip = async (view: ReturnType<typeof render>): Promise<void> => {
  const node = chip(view);
  if (!node) throw new Error("no chip to open");
  fireEvent.click(node);
  await settle();
};

/* ------------------------------------------------- the strip as it arrives */

describe("the strip as it arrives", () => {
  it("paints one named group, and only one", async () => {
    const view = open();
    await settle();
    expect(nodesIn(root(view), SELECTORS.group)).toHaveLength(1);
    expect(group(view).getAttribute("role")).toBe("group");
    expect(group(view).getAttribute("aria-label")).toBe("Colour swatches");
    expect(group(view).id).not.toBe("");
  });

  it("keeps all twenty-one tones in the DOM, in the palette's own order", async () => {
    const view = open();
    await settle();
    expect(dots(view).map((dot) => dot.getAttribute("title"))).toEqual([
      "red",
      "orange",
      "amber",
      "yellow",
      "lime",
      "green",
      "emerald",
      "teal",
      "cyan",
      "sky",
      "blue",
      "indigo",
      "violet",
      "purple",
      "fuchsia",
      "rose",
      "slate",
      "gray",
      "zinc",
      "neutral",
      "stone",
    ]);
  });

  it("shows five and holds sixteen back, because that is maxVisible", async () => {
    const view = open();
    await settle();
    expect(facts(view).tones).toBe(21);
    expect(facts(view).onLine).toBe(5);
    expect(facts(view).behind).toBe(16);
    expect(hiddenDots(view)).toHaveLength(16);
  });

  it("lets the chip say what it is hiding", async () => {
    const view = open();
    await settle();
    const node = chip(view);
    expect(node === null).toBe(false);
    expect(chipLabel(view)).toBe("Show 16 more colours");
    expect(node!.getAttribute("aria-expanded")).toBe("false");
    expect(node!.getAttribute("aria-controls")).toBe(group(view).id);
  });

  it("is not a picker until it is asked to be", async () => {
    const view = open();
    await settle();
    expect(dotButtons(view)).toHaveLength(0);
    expect(group(view).querySelector('[aria-pressed="true"]')).toBe(null);
    // The chip is the group's only button.
    expect(nodesIn(group(view), "button")).toHaveLength(1);
  });

  it("names every dot to a hovering pointer, folded or not", async () => {
    const view = open();
    await settle();
    for (const dot of dots(view)) expect(dot.getAttribute("title")).toBeTruthy();
    expect(hiddenDots(view).every((dot) => !!dot.getAttribute("title"))).toBe(true);
  });

  it("writes its own fold marker only when it is open", async () => {
    const view = open();
    await settle();
    expect(root(view).querySelector(SELECTORS.open)).toBe(null);
    expect(facts(view).open).toBe(false);
  });

  it("arrives in the frame the page was built around", async () => {
    const view = open();
    await settle();
    expect(view.container.querySelector(`[${CHROME_ATTR}]`)).not.toBe(null);
    const frame = view.container.querySelector(`[${FRAME_ATTR}]`);
    expect(frame).not.toBe(null);
    expect(frame!.textContent).toContain(STRIP_CAPTION);
    expect(frame!.textContent).toContain(HEADLINE);
    expect(view.container.querySelector(`.${STAGE_CLASS.split(" ")[0]}`)).not.toBe(null);
  });

  it("says plainly that nothing has happened yet", async () => {
    const view = open();
    await settle();
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });

  it("writes the caption from the numbers it measured", async () => {
    const view = open();
    await settle();
    const said = caption(view);
    expect(said).toContain("21 dots");
    expect(said).toContain("5 on the line");
    expect(said).toContain("16 held back by the chip");
    expect(said).toContain("folded");
    expect(said).toContain(report(view, TONES_REPORT));
  });
});

/* --------------------------------------------------- what the controls do */

describe("what the controls change", () => {
  it("swaps the palette for the designer set, eight tones deep", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "colors", "designer");
    expect(dots(view).map((dot) => dot.getAttribute("title"))).toEqual([
      "indigo",
      "violet",
      "fuchsia",
      "rose",
      "amber",
      "emerald",
      "teal",
      "sky",
    ]);
    expect(chipLabel(view)).toBe("Show 3 more colours");
    expect(report(view, TONES_REPORT)).toBe("8 dots");
    expect(report(view, BEHIND_REPORT)).toBe("3 behind");
  });

  it("drops the chip entirely when a short strip has nothing to open", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "colors", "neutrals");
    expect(dots(view)).toHaveLength(5);
    expect(facts(view).behind).toBe(0);
    expect(chip(view)).toBe(null);
  });

  it("grows the dots on the shared size scale", async () => {
    const view = open();
    await settle();
    const before = paintOf(dots(view)[0]);
    expect(before).toContain("size-5");
    await chooseTo(view, "size", "xl");
    expect(paintOf(dots(view)[0])).toContain("size-9");
  });

  it("turns the corners square, halo included", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "shape", "square");
    const painted = dots(view)
      .slice(0, 5)
      .map((dot) => paintOf(dot))
      .join(" ");
    expect(painted).toContain("rounded-md");
    expect(painted).not.toContain("rounded-full");
  });

  it("puts the padding on the strip's own root, not on the group", async () => {
    const view = open();
    await settle();
    const strip = root(view).querySelector<HTMLElement>("div.relative");
    expect(classOf(strip)).toContain("p-0");
    await chooseTo(view, "padding", "sm");
    const after = root(view).querySelector<HTMLElement>("div.relative");
    expect(classOf(after)).toContain("p-4");
    expect(classOf(group(view))).not.toContain("p-4");
  });

  it("counts the dots before the chip, one at a time", async () => {
    const view = open();
    await settle();
    await setNumber(view, "maxVisible", 1);
    expect(facts(view).onLine).toBe(1);
    expect(facts(view).behind).toBe(20);
    expect(chipLabel(view)).toBe("Show 20 more colours");
    await setNumber(view, "maxVisible", 12);
    expect(facts(view).onLine).toBe(12);
    expect(chipLabel(view)).toBe("Show 9 more colours");
  });

  it("opens on the pointer when it is told to", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "expandOn", "hover");
    const strip = root(view).querySelector<HTMLElement>("div.relative")!;
    fireEvent.pointerEnter(strip);
    await settle();
    expect(facts(view).open).toBe(true);
    expect(hiddenDots(view)).toHaveLength(0);
    fireEvent.pointerLeave(strip);
    await settle();
    // The retract is a hold, not a snap: the strip has stopped being open, its
    // dots are scaled away, and for 300ms the chip still has nothing to hide.
    expect(facts(view).open).toBe(false);
    expect(hiddenDots(view)).toHaveLength(16);
    expect(chipLabel(view)).toBe("Expand colours");
    await settle(340);
    expect(chipLabel(view)).toBe("Show 16 more colours");
  });

  it("starts unfolded, and only at the mount", async () => {
    const view = open();
    await settle();
    await flipTo(view, "defaultExpanded");
    expect(facts(view).open).toBe(true);
    expect(chipLabel(view)).toBe("Collapse colours");
    expect(facts(view).behind).toBe(0);
  });

  it("prints a name under every dot when asked, hidden ones too", async () => {
    const view = open();
    await settle();
    expect(facts(view).names).toBe(0);
    await flipTo(view, "showNames");
    expect(facts(view).names).toBe(21);
    expect(facts(view).chip).toBe("Show 16 more colours");
  });

  it("makes the dots buttons the moment the strip is a picker", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    expect(dotButtons(view)).toHaveLength(21);
    expect(nodesIn(group(view), 'button[aria-pressed="true"]')).toHaveLength(1);
    expect(report(view, CHOSEN_REPORT)).toBe("blue chosen");
  });

  it("moves the ring and writes the log when a dot is clicked", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    const red = dotButtons(view).find((node) => node.getAttribute("aria-label") === "red");
    expect(red === undefined).toBe(false);
    fireEvent.click(red!);
    await settle();
    expect(group(view).querySelector('[aria-pressed="true"]')?.getAttribute("aria-label")).toBe(
      "red",
    );
    expect(report(view, CHOSEN_REPORT)).toBe("red chosen");
    expect(logLines(view)).toContain("onSelect → red");
    expect(report(view, LAST_REPORT)).toBe("onSelect → red");
  });

  it("moves the ring from the control, without anyone clicking the strip", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    await chooseTo(view, "value", "amber");
    expect(group(view).querySelector('[aria-pressed="true"]')?.getAttribute("aria-label")).toBe(
      "amber",
    );
    // The control's choice is not an event: the log stays empty.
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });

  it("keeps the log quiet when the reader switches the report off", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    await flipTo(view, "logChoices");
    const red = dotButtons(view).find((node) => node.getAttribute("aria-label") === "red");
    fireEvent.click(red!);
    await settle();
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
    // The tone still moves: the picker works, only the log is silent.
    expect(group(view).querySelector('[aria-pressed="true"]')?.getAttribute("aria-label")).toBe(
      "red",
    );
  });

  it("counts the tab stops a folded picker really has", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    expect(facts(view).stops).toBe(5);
    expect(
      hiddenDots(view).every((dot) => dot.querySelector("button")?.getAttribute("tabindex") === "-1"),
    ).toBe(true);
  });

  it("hands those stops to the hidden dots once the strip is open", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    await openTheChip(view);
    expect(facts(view).stops).toBe(21);
    expect(
      dots(view).every((dot) => dot.querySelector("button")?.getAttribute("tabindex") === "0"),
    ).toBe(true);
  });
});

/* ------------------------------------------------------- what a reader does */

describe("what a reader does with it", () => {
  it("unfolds the whole palette on one click of the chip", async () => {
    const view = open();
    await settle();
    await openTheChip(view);
    expect(facts(view).open).toBe(true);
    expect(hiddenDots(view)).toHaveLength(0);
    expect(chipLabel(view)).toBe("Collapse colours");
    expect(chip(view)!.getAttribute("aria-expanded")).toBe("true");
  });

  it("folds it back on the next", async () => {
    const view = open();
    await settle();
    await openTheChip(view);
    await openTheChip(view);
    expect(facts(view).open).toBe(false);
    expect(facts(view).behind).toBe(16);
    // The chip only goes back to counting once the retract's hold is over.
    await settle(340);
    expect(chipLabel(view)).toBe("Show 16 more colours");
  });

  it("keeps the fold the reader made when an unrelated knob moves", async () => {
    const view = open();
    await settle();
    await openTheChip(view);
    await chooseTo(view, "size", "lg");
    expect(facts(view).open).toBe(true);
    expect(paintOf(dots(view)[0])).toContain("size-7");
  });

  it("remounts only for the knobs the component cannot change its mind about", async () => {
    const view = open();
    await settle();
    await openTheChip(view);
    // defaultExpanded is a mount value, so flipping it starts the strip over.
    await flipTo(view, "defaultExpanded");
    expect(facts(view).open).toBe(true);
    await flipTo(view, "defaultExpanded");
    expect(facts(view).open).toBe(false);
  });

  it("does nothing at all to a key the component never listens for", async () => {
    const view = open();
    await settle();
    const before = facts(view);
    for (const key of ["ArrowRight", "Home", "End", "PageDown", "Escape"]) {
      fireEvent.keyDown(group(view), { key });
      fireEvent.keyDown(root(view), { key });
    }
    await settle();
    const after = facts(view);
    expect(after.open).toBe(before.open);
    expect(after.behind).toBe(before.behind);
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });

  it("opens nothing from a dot that is only a span", async () => {
    const view = open();
    await settle();
    fireEvent.click(dots(view)[0]);
    fireEvent.keyDown(dots(view)[0], { key: "Enter" });
    await settle();
    expect(facts(view).open).toBe(false);
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
  });

  it("announces the last thing the reader did, in the log and in the report", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    for (const tone of ["red", "amber", "green"]) {
      const node = dotButtons(view).find((dot) => dot.getAttribute("aria-label") === tone);
      fireEvent.click(node!);
      await settle();
    }
    const lines = logLines(view);
    expect(lines[lines.length - 1]).toBe("onSelect → green");
    expect(lines).toHaveLength(3);
  });

  it("keeps the log to the last handful of choices", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    for (const tone of ["red", "orange", "amber", "yellow", "lime", "green", "teal"]) {
      const node = dotButtons(view).find((dot) => dot.getAttribute("aria-label") === tone);
      fireEvent.click(node!);
      await settle();
    }
    expect(logLines(view)).toHaveLength(5);
    expect(logLines(view)[4]).toBe("onSelect → teal");
  });

  it("starts the log over when the strip is mounted again", async () => {
    const view = open();
    await settle();
    await flipTo(view, "selectable");
    const red = dotButtons(view).find((dot) => dot.getAttribute("aria-label") === "red");
    fireEvent.click(red!);
    await settle();
    expect(logLines(view)).toHaveLength(1);
    // A new palette is a new strip, not the old one repainted: the key changes
    // and the log goes back to saying nothing.
    await chooseTo(view, "colors", "designer");
    expect(logLines(view)).toEqual([LOG_EMPTY_TEXT]);
    expect(facts(view).tones).toBe(8);
  });
});

/* --------------------------------------------------------- another language */

describe("another language", () => {
  it("leaves every string the strip speaks in English, in German", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "de");
    expect(group(view).getAttribute("aria-label")).toBe("Colour swatches");
    expect(chipLabel(view)).toBe("Show 16 more colours");
    expect(view.container.textContent).not.toContain("Farben");
  });

  it("leaves them in English in French too", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "fr");
    expect(group(view).getAttribute("aria-label")).toBe("Colour swatches");
    expect(chipLabel(view)).toBe("Show 16 more colours");
    expect(view.container.textContent).not.toContain("couleurs");
  });

  it("says so, in the sentence under the controls", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "language", "de");
    expect(hint(view)).toContain("no locale prop");
  });

  it("keeps a folded strip folded across the switch, and re-mounts for it", async () => {
    const view = open();
    await settle();
    await openTheChip(view);
    expect(facts(view).open).toBe(true);
    await chooseTo(view, "language", "fr");
    // The provider swap is a remount: the strip starts at its default again.
    expect(facts(view).open).toBe(false);
  });
});

/* --------------------------------------------------------- the surface */

describe("the surface around the strip", () => {
  it("names the palette it is showing in the chrome", async () => {
    const view = open();
    await settle();
    expect(
      view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent,
    ).toContain("All tones");
    await chooseTo(view, "colors", "designer");
    expect(
      view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent,
    ).toContain("Designer set");
  });

  it("carries seven report lines, each of them a read-out and not a guess", async () => {
    const view = open();
    await settle();
    expect(view.container.querySelectorAll(`[${REPORT_ATTR}]`)).toHaveLength(8);
    expect(report(view, TONES_REPORT)).toBe("21 dots");
    expect(report(view, LINE_REPORT)).toBe("5 on the line");
    expect(report(view, BEHIND_REPORT)).toBe("16 behind");
    expect(report(view, CHIP_REPORT)).toBe("chip: Show 16 more colours");
    expect(report(view, FOLD_REPORT)).toBe("folded");
    expect(report(view, STOPS_REPORT)).toBe("0 tab stops");
    expect(report(view, CHOSEN_REPORT)).toBe("nothing chosen");
  });

  it("keeps the mono caption the page arrived with over the strip", async () => {
    const view = open();
    await settle();
    const frame = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
    const captionNode = Array.from(frame?.querySelectorAll("span") ?? []).find(
      (node) => (node.textContent ?? "").trim() === STRIP_CAPTION,
    );
    expect(captionNode === undefined).toBe(false);
    expect(classOf(captionNode)).toContain("font-mono");
  });
});

/* ------------------------------------------------------ the controls themselves */

describe("the controls themselves", () => {
  it("never wears a source citation as a label", () => {
    for (const group of SWATCH_GROUPS) expect(hasCitation(group.title)).toBe(false);
    for (const control of SWATCH_FIELDS) {
      expect(hasCitation(control.label), control.id).toBe(false);
      if (control.kind === "choice") {
        for (const option of control.options) {
          expect(hasCitation(option.label), control.id).toBe(false);
        }
      }
    }
  });

  it("keeps its prose free of file and line numbers", async () => {
    const view = open();
    await settle();
    const said = `${caption(view)} ${hint(view)}`;
    expect(said).not.toMatch(/\(:\d/);
    expect(said).not.toMatch(/\.tsx?:\d/);
    expect(said).not.toContain("react/src");
  });

  it("shows the picker's two extra controls only when there is a picker", async () => {
    const view = open();
    await settle();
    expect(onStage(view, "value")).toBe(false);
    expect(onStage(view, "logChoices")).toBe(false);
    await flipTo(view, "selectable");
    expect(onStage(view, "value")).toBe(true);
    expect(onStage(view, "logChoices")).toBe(true);
  });
});
