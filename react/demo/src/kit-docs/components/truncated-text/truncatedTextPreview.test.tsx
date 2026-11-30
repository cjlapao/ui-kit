/**
 * The Truncated Text playground's stage, driven the way a reader drives it: the
 * knobs in the control column, the width of the box, and the focus ring.
 *
 * Three rules hold here. Every sentence in the report under the frame is a reading
 * of the rendered document by the same `textFactsOf` the stage uses, so a row
 * cannot repeat a knob back to the reader. jsdom lays nothing out — every element
 * measures zero — so the cut-off branch is reached by lending the element the two
 * numbers the component actually reads, `scrollWidth` and `clientWidth`, and then
 * changing the text so the measuring effect runs again; everything else is claimed
 * about published attributes, class names, and which overlay elements the document
 * holds, never about where a label sits on a screen. And the strings the kit prints
 * are compared against the fixture's copies, never retyped.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import TruncatedTextPage from "./TruncatedTextPage";
import TruncatedTextPlayground from "./TruncatedTextPlayground";
import {
  APP_COPY,
  CAPTION_ATTR,
  EMPTY_FACTS,
  FACT_ATTR,
  FACT_LABELS,
  FRAME_ATTR,
  HINT_ATTR,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  SIBLING_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  TEXT_KEYLESS,
  TEXT_KEYS,
  TEXT_TABLES,
  TEXT_TABLE_TITLES,
  TOOLTIP_SELECTORS,
  captionOf,
  factRowsOf,
  sameFacts,
  textFactsOf,
} from "./truncatedTextFixture";
import {
  FIELDS,
  GROUPS,
  TRUNCATED_TEXT_CONFIG,
  frameWidthOf,
  truncatedTextPropsOf,
} from "./truncatedTextPlayground";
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
  const view = render(<TruncatedTextPlayground />);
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

const frame = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
  if (!node) throw new Error("no frame");
  return node;
};

const label = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(SELECTORS.text);
  if (!node) throw new Error("no text element");
  return node;
};

const facts = (view: View) => textFactsOf(root(view));

const report = (view: View, which: string): string =>
  view.container
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const field = (id: string): PlaygroundField => {
  const found = TRUNCATED_TEXT_CONFIG.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const holder = (view: View, id: string): HTMLElement => {
  const text = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== text) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${text}`);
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

/* jsdom gives every element a zero box, so the component's own measurement can
   only be exercised by handing it the two numbers it reads and then re-running
   the effect — which depends on `text`, so a new string is the honest trigger. */
const measure = (node: HTMLElement, scrollWidth: number, clientWidth: number): void => {
  Object.defineProperty(node, "scrollWidth", {
    configurable: true,
    get: () => scrollWidth,
  });
  Object.defineProperty(node, "clientWidth", {
    configurable: true,
    get: () => clientWidth,
  });
};

const unmeasure = (node: HTMLElement): void => {
  delete (node as unknown as Record<string, unknown>).scrollWidth;
  delete (node as unknown as Record<string, unknown>).clientWidth;
};

/** Put the label over its own width and take the measurement again. */
const cutOff = async (view: View, text: string): Promise<HTMLElement> => {
  await typeInto(view, "text", text);
  const node = label(view);
  measure(node, 480, 160);
  await typeInto(view, "text", `${text}.`);
  await settle();
  return node;
};

const tooltip = (): HTMLElement | null => document.querySelector<HTMLElement>(TOOLTIP_SELECTORS.box);

/* React derives onMouseEnter from a delegated mouseover, so a plain mouseEnter
   never reaches the wrapper: this is how a pointer gets onto the label. */
const hover = async (node: HTMLElement, ms = 200): Promise<void> => {
  fireEvent.mouseOver(node, { clientX: 30, clientY: 10, bubbles: true });
  await settle(ms);
};

const focusOn = async (node: HTMLElement, ms = 200): Promise<void> => {
  fireEvent.focus(node);
  await settle(ms);
};

const focusOff = async (node: HTMLElement): Promise<void> => {
  fireEvent.blur(node);
  await settle();
};

/* ---------------------------------------------------- the frame it opens with */

describe("the stage the page opens with", { timeout: 30000 }, () => {
  it("is still the frame the page had: a bordered box at the width the control sets", () => {
    const view = open();
    const box = frame(view);
    expect(box.style.width).toBe("280px");
    expect(box.className).toContain("rounded-lg");
    expect(box.className).toContain("border-neutral-200");
    expect(box.className).toContain(STAGE_CLASS);
    expect(stage(view).className).toContain("justify-center");
  });

  it("renders the component exactly once, from the derived props", () => {
    const view = open();
    expect(root(view).querySelectorAll(SELECTORS.text)).toHaveLength(1);
    expect(label(view).tagName).toBe("DIV");
    expect(label(view).textContent).toBe(APP_COPY.digest);
  });

  it("puts the truncate utility on the element whether or not anything is cut", () => {
    const view = open();
    expect(label(view).className).toContain("truncate");
    expect(facts(view).clipped).toBe(true);
  });

  it("leaves a label that fits out of the tab order", () => {
    const view = open();
    const node = label(view);
    expect(node.tabIndex).toBe(-1);
    expect(node.className).not.toContain("focus-visible:ring-2");
    expect(node.getAttribute("aria-describedby") === null).toBe(true);
  });

  it("mounts the wrapper without a word to say", async () => {
    const view = open();
    await settle();
    expect(label(view).textContent).toBe(APP_COPY.digest);
    expect(tooltip()).toBe(null);
    expect(document.querySelectorAll(TOOLTIP_SELECTORS.box)).toHaveLength(0);
  });

  it("stands the min-w-0 div between the box and the text", () => {
    const view = open();
    const wrapper = label(view).parentElement;
    expect(wrapper).not.toBe(frame(view));
    expect(wrapper?.className).toContain("min-w-0");
    expect(facts(view).wrapper).toBe(true);
  });

  it("fills every report line and reads the caption off the same document", async () => {
    const view = open();
    await settle();
    const rows = factRowsOf(facts(view));
    expect(rows).toHaveLength(Object.values(FACT_LABELS).length);
    const list = root(view).querySelector<HTMLElement>(`[${REPORT_ATTR}]`);
    expect(list?.tagName).toBe("DL");
    expect(list?.querySelectorAll(":scope > div")).toHaveLength(rows.length);
    for (const row of rows) {
      expect(report(view, row.label), row.label).not.toBe("");
    }
    expect(caption(view)).toBe(captionOf(facts(view)));
    expect(caption(view)).toContain("div");
  });

  it("says what the hover is for, in the page's own words", () => {
    const view = open();
    const hint = root(view).querySelector<HTMLElement>(`[${HINT_ATTR}]`);
    expect(hint?.textContent).toBe(APP_COPY.frameHint);
    expect(hasCitation(hint?.textContent ?? "")).toBe(false);
  });
});

/* --------------------------------------------------- the verdict, once measured */

describe("the cut-off branch", { timeout: 30000 }, () => {
  it("arrives with a tab stop and a focus ring, from the measurement alone", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.sentence);
    expect(node.tabIndex).toBe(0);
    expect(node.className).toContain("focus-visible:ring-2");
    expect(node.className).toContain("rounded-sm");
    expect(facts(view).tabbable).toBe(true);
    expect(facts(view).ring).toBe(true);
    unmeasure(node);
  });

  it("reports the verdict it measured rather than the length of the string", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.short);
    expect(report(view, FACT_LABELS.tab)).toContain("cut off");
    expect(report(view, FACT_LABELS.element)).toBe("DIV");
    unmeasure(node);
  });

  it("reveals the full string on focus, once the delay has passed", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.sentence);
    await focusOn(node);
    const tip = tooltip();
    expect(tip).not.toBe(null);
    expect(tip?.textContent).toBe(APP_COPY.sentence + ".");
    expect(tip?.getAttribute("role")).toBe("tooltip");
    expect(tip?.className).toContain("pointer-events-none");
    unmeasure(node);
  });

  it("declares the relationship only while the tip exists", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.sentence);
    await focusOn(node);
    const tip = tooltip();
    const described = node.getAttribute("aria-describedby");
    expect(described).toBeTruthy();
    expect(tip?.id).toBe(described);
    expect(report(view, FACT_LABELS.described)).toContain("aria-describedby");
    await focusOff(node);
    expect(node.getAttribute("aria-describedby") === null).toBe(true);
    expect(tooltip()).toBe(null);
    unmeasure(node);
  });

  it("reveals on a pointer too, through the same handler", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.sentence);
    await hover(node);
    expect(tooltip()?.textContent).toBe(APP_COPY.sentence + ".");
    fireEvent.mouseOut(node, { bubbles: true });
    await settle();
    expect(tooltip()).toBe(null);
    unmeasure(node);
  });

  it("waits for the delay instead of popping the moment the pointer arrives", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.sentence);
    fireEvent.mouseOver(node, { clientX: 10, clientY: 10, bubbles: true });
    await settle(10);
    expect(tooltip()).toBe(null);
    await settle(200);
    expect(tooltip()).not.toBe(null);
    unmeasure(node);
  });

  it("cancels a reveal that was still pending when the pointer left", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.sentence);
    fireEvent.mouseOver(node, { clientX: 10, clientY: 10, bubbles: true });
    await settle(10);
    fireEvent.mouseOut(node, { bubbles: true });
    await settle(260);
    expect(tooltip()).toBe(null);
    unmeasure(node);
  });

  it("answers nothing at all to a focus on a label that fits", async () => {
    const view = open();
    const node = label(view);
    await focusOn(node);
    expect(tooltip()).toBe(null);
    expect(node.tabIndex).toBe(-1);
  });

  it("names the side the tip was given, and puts the caret out of the way", async () => {
    const view = open();
    const node = await cutOff(view, APP_COPY.sentence);
    await chooseTo(view, "tooltipPosition", "bottom");
    await focusOn(node);
    const tip = tooltip();
    expect(tip?.getAttribute("data-side")).toBe("bottom");
    expect(tip?.querySelector('span[aria-hidden="true"]')).not.toBe(null);
    expect(facts(view).tooltip?.side).toBe("bottom");
    unmeasure(node);
  });
});

/* ------------------------------------------------------------------ controls */

describe("the control column", { timeout: 30000 }, () => {
  it("switches the tag without switching anything else", async () => {
    const view = open();
    await chooseTo(view, "as", "span");
    expect(label(view).tagName).toBe("SPAN");
    expect(label(view).className).toContain("truncate");
    expect(report(view, FACT_LABELS.element)).toBe("SPAN");
    await chooseTo(view, "as", "p");
    expect(label(view).tagName).toBe("P");
  });

  it("takes the wrapper away when the page says it will size the element itself", async () => {
    const view = open();
    await flip(view, "noWrapper");
    expect(label(view).parentElement).toBe(frame(view));
    expect(facts(view).wrapper).toBe(false);
    expect(report(view, FACT_LABELS.wrapper)).toContain("No wrapper");
    await flip(view, "noWrapper");
    expect(facts(view).wrapper).toBe(true);
  });

  it("appends the page's classes after the utility", async () => {
    const view = open();
    await typeInto(view, "className", "text-xs");
    const classes = label(view).className;
    expect(classes).toContain("truncate");
    expect(classes.indexOf("text-xs")).toBeGreaterThan(classes.indexOf("truncate"));
    await typeInto(view, "className", "");
    expect(label(view).className).not.toContain("text-xs");
  });

  it("offers all four preferred sides, and only four", async () => {
    const view = open();
    const picked = field("tooltipPosition");
    expect(optionsOf(picked).map((each) => each.value)).toEqual(["top", "bottom", "left", "right"]);
    const select = holder(view, "tooltipPosition").querySelector("select");
    expect(select).not.toBe(null);
    expect(select?.querySelectorAll("option")).toHaveLength(4);
  });

  it("moves the box the label is measured inside, and keeps it inside its rails", async () => {
    const view = open();
    await typeInto(view, "width", "420");
    expect(frame(view).style.width).toBe("420px");
    await typeInto(view, "width", "9999");
    expect(frame(view).style.width).toBe("640px");
    await typeInto(view, "width", "10");
    expect(frame(view).style.width).toBe("120px");
  });

  it("lays the box out as a row, and only then offers a neighbour", async () => {
    const view = open();
    expect(hasControl(view, "neighbour")).toBe(false);
    await chooseTo(view, "frame", "row");
    expect(frame(view).className).toContain("flex");
    expect(hasControl(view, "neighbour")).toBe(true);
    expect(hasControl(view, "siblingShrink")).toBe(false);
    await flip(view, "neighbour");
    expect(hasControl(view, "siblingShrink")).toBe(true);
    const sibling = root(view).querySelector<HTMLElement>(`[${SIBLING_ATTR}]`);
    expect(sibling?.textContent).toBe(APP_COPY.sibling);
    expect(sibling?.className).toContain("shrink-0");
    await flip(view, "siblingShrink");
    expect(root(view).querySelector<HTMLElement>(`[${SIBLING_ATTR}]`)?.className).not.toContain(
      "shrink-0",
    );
  });

  it("keeps the row label beside the text when the row is on", async () => {
    const view = open();
    await chooseTo(view, "frame", "row");
    expect(frame(view).textContent).toContain(APP_COPY.frameLabel);
    expect(facts(view).sibling).toBe(false);
  });

  it("asks for the reveal delay in the rails the schema declares", () => {
    const view = open();
    const input = holder(view, "delay").querySelector<HTMLInputElement>("input");
    expect(input?.getAttribute("type")).toBe("number");
    expect(input?.getAttribute("min")).toBe("0");
    expect(input?.getAttribute("max")).toBe("4000");
    expect(input?.getAttribute("step")).toBe("100");
  });

  it("prints the truth about a label that fits, and refuses an empty one", async () => {
    const view = open();
    await typeInto(view, "text", APP_COPY.short);
    expect(report(view, FACT_LABELS.says)).toBe(APP_COPY.short);
    expect(caption(view)).toContain("it fits");
    await typeInto(view, "text", "");
    // An empty box tells a reader nothing about the component, so the stage keeps
    // the digest it opened with rather than mounting a blank element.
    expect(label(view).textContent).toBe(APP_COPY.digest);
    expect(report(view, FACT_LABELS.says)).toBe(APP_COPY.digest);
  });
});

/* ------------------------------------------------------------- what it prints */

describe("the props the stage renders", { timeout: 30000 }, () => {
  const atRest: PlaygroundState = Object.fromEntries(
    TRUNCATED_TEXT_CONFIG.fields.map((each) => [each.id, each.default ?? ""]),
  ) as PlaygroundState;

  it("hands over the text and a quicker delay, and nothing else", () => {
    expect(truncatedTextPropsOf(atRest)).toEqual({
      text: APP_COPY.digest,
      delay: 300,
    });
  });

  it("keeps the documented defaults out of the props it builds", () => {
    expect(
      truncatedTextPropsOf({ ...atRest, delay: 2000, as: "div", tooltipPosition: "top" }),
    ).toEqual({ text: APP_COPY.digest });
  });

  it("says about the element, the side and the wrapper when the page departs from them", () => {
    expect(truncatedTextPropsOf({ ...atRest, as: "span" })).toMatchObject({ as: "span" });
    expect(truncatedTextPropsOf({ ...atRest, tooltipPosition: "left" })).toMatchObject({
      tooltipPosition: "left",
    });
    expect(truncatedTextPropsOf({ ...atRest, noWrapper: true })).toMatchObject({
      noWrapper: true,
    });
    expect(truncatedTextPropsOf({ ...atRest, className: "min-w-0 flex-1" })).toMatchObject({
      className: "min-w-0 flex-1",
    });
  });

  it("never lets a stage lever reach the component", () => {
    const props = truncatedTextPropsOf({
      ...atRest,
      width: 640,
      frame: "row",
      neighbour: true,
      siblingShrink: false,
    });
    for (const key of ["width", "frame", "neighbour", "siblingShrink"]) {
      expect(key in props, `${key} reached the component`).toBe(false);
    }
  });

  it("keeps the box width between the rails the schema sets", () => {
    expect(frameWidthOf({ ...atRest, width: 9999 })).toBe(640);
    expect(frameWidthOf({ ...atRest, width: 1 })).toBe(120);
    expect(frameWidthOf({ ...atRest, width: 300 })).toBe(300);
    expect(frameWidthOf({})).toBe(280);
  });

  it("falls back to the digest when the box holds nothing but spaces", () => {
    expect(truncatedTextPropsOf({ ...atRest, text: "   " })).toMatchObject({
      text: APP_COPY.digest,
    });
  });
});

/* -------------------------------------------------------------- the readings */

describe("the report is a reading, not an echo", { timeout: 30000 }, () => {
  it("says nothing at all before there is a document", () => {
    expect(textFactsOf(null)).toEqual(EMPTY_FACTS);
    const rows = factRowsOf(EMPTY_FACTS).map((row) => row.read);
    expect(rows).toContain(EMPTY_FACTS.tag);
    expect(rows).toContain("Nothing — no element to read");
    expect(rows).toContain("Nothing is on screen to read");
    expect(rows).toContain("Not placed");
  });

  it("recognises an unchanged document", () => {
    const view = open();
    const first = facts(view);
    expect(sameFacts(first, facts(view))).toBe(true);
    expect(sameFacts(first, { ...first, tabbable: true })).toBe(false);
    expect(sameFacts(first, { ...first, tag: "SPAN" })).toBe(false);
    expect(sameFacts(first, { ...first, tooltip: { present: true, text: "x", side: "top", arrow: true } })).toBe(
      false,
    );
  });

  it("names the wrapper by what it found, not by what the switch says", async () => {
    const view = open();
    expect(report(view, FACT_LABELS.wrapper)).toContain("min-w-0");
    await flip(view, "noWrapper");
    expect(report(view, FACT_LABELS.wrapper)).toContain("No wrapper");
  });

  it("keeps the tooltip row honest while nothing is on screen", () => {
    const view = open();
    expect(report(view, FACT_LABELS.tooltip)).toBe("Nothing is on screen to read");
    expect(report(view, FACT_LABELS.side)).toBe("Not placed");
  });

  it("puts the frame's own width in the box row", async () => {
    const view = open();
    await typeInto(view, "width", "360");
    expect(report(view, FACT_LABELS.box)).toBe("360px");
  });
});

/* --------------------------------------------------------------- the labels */

describe("the reader-facing column", { timeout: 30000 }, () => {
  it("never wears a source citation as a label", () => {
    for (const group of GROUPS) expect(hasCitation(group.title), group.title).toBe(false);
    for (const each of FIELDS) {
      expect(hasCitation(each.label), each.label).toBe(false);
      if (each.kind === "choice") {
        for (const option of each.options ?? []) {
          expect(hasCitation(option.label), option.label).toBe(false);
        }
      }
      if ("placeholder" in each && typeof each.placeholder === "string") {
        expect(hasCitation(each.placeholder), each.placeholder).toBe(false);
      }
    }
  });

  it("keeps citations out of the caption, the rows and the hint", () => {
    const view = open();
    expect(hasCitation(caption(view))).toBe(false);
    for (const row of factRowsOf(facts(view))) {
      expect(hasCitation(row.label), row.label).toBe(false);
      expect(hasCitation(row.read), row.read).toBe(false);
    }
    const hint = root(view).querySelector<HTMLElement>(`[${HINT_ATTR}]`);
    expect(hasCitation(hint?.textContent ?? "")).toBe(false);
    for (const value of Object.values(APP_COPY)) {
      expect(hasCitation(value), value).toBe(false);
    }
  });

  it("has a group for every field, and no group without one", () => {
    const ids = GROUPS.map((group) => group.id);
    for (const each of FIELDS) expect(ids, each.id).toContain(each.group);
    for (const group of GROUPS) {
      expect(FIELDS.some((each) => each.group === group.id), group.id).toBe(true);
    }
  });

  it("renders the page around the stage, including the tables it promises", () => {
    const view = render(<TruncatedTextPage />);
    const text = view.container.textContent ?? "";
    expect(text).toContain("Truncated Text");
    expect(text).toContain("Only when cut off");
    expect(text).toContain("Which element, and what that costs");
    expect(text).toContain("The wrapper, and life without it");
    expect(text).toContain("Four sides, no promises");
    for (const title of TEXT_TABLE_TITLES) expect(text).toContain(title);
    for (const row of TEXT_TABLES.flat()) expect(text).toContain(row.name);
    for (const binding of [...TEXT_KEYS, ...TEXT_KEYLESS]) {
      expect(text).toContain(binding.action.slice(0, 24));
    }
  });

  it("says the one binding there is, and lists the keys that do nothing", () => {
    expect(TEXT_KEYS.map((each) => each.keys.join("+"))).toEqual(["Tab", "Shift+Tab"]);
    expect(TEXT_KEYLESS.length).toBeGreaterThan(2);
    expect(TEXT_KEYLESS[0]?.keys).toContain("Esc");
  });
});
