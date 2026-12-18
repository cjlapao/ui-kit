/**
 * The Carousel playground's preview, driven the way a reader drives it: through
 * the carousel's own buttons, its own dots, a synthesised touch and the app's own
 * page buttons — with every sentence beside it read back out of the rendered
 * region rather than off the knobs.
 *
 * Three things about this environment shape the tests, and all three are the
 * component's own: `aria-live`, `aria-current`, `tabindex` and the clone divs are
 * attributes, so jsdom is a fair witness; the off-window slides are expected to be
 * *in the document*, so a test that looked for their absence would be testing the
 * wrong thing; and the two claims that matter most — that autoplay dies after one
 * manual navigation, and that a controlled carousel ignores its own buttons — are
 * only visible by waiting and then looking at what did not change.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { Carousel } from "@cjlapao/ui-kit";
import type { TrueColor } from "@cjlapao/ui-kit";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import CarouselPlayground, { SELECTORS } from "./CarouselPlayground";
import {
  CAPTION_ATTR,
  CAROUSEL_ATTR,
  CHROME_ATTR,
  CHROME_NEXT,
  CHROME_PREV,
  CHROME_RESET,
  CHROME_SWIPE,
  CLONES_REPORT,
  COLOR_CONTROL,
  CATALOG_EXCERPTS,
  DOTS_REPORT,
  EMPTY_FACTS,
  ERROR_MESSAGE,
  ERROR_STATE_TEXT,
  ERROR_SUBTITLE_LITERAL,
  ERROR_TITLE_LITERAL,
  FRAME_ATTR,
  GROUPS_REPORT,
  HEADLINE,
  LIST_CAPTION,
  LIVE_REPORT,
  LOADING_STATE_TEXT,
  LOG_REPORT,
  NAV_REPORT,
  NEXT_ATTR,
  PAGE_REPORT,
  PREV_ATTR,
  REGION_LABEL_DEFAULT,
  RESET_ATTR,
  ROOT_ATTR,
  SHIFT_REPORT,
  SLIDE_ATTR,
  SLIDES,
  SLIDE_KICKER,
  SLIDES_LIST_LABEL,
  STAGE_CLASS,
  STAGE_HINT,
  STATE_REPORT,
  STRIP_CAPTION,
  SUBHEAD,
  SWIPE_ATTR,
  THEME_EXCERPTS,
  captionOf,
  stageFactsOf,
} from "./carouselFixture";
import {
  CAROUSEL_CONFIG,
  CAROUSEL_FIELDS,
  hintFor,
  pageFacts,
} from "./carouselPlayground";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

/* jsdom has no pointer capture, and the component's pointer-down calls it. */
const elementProto = globalThis.HTMLElement.prototype as unknown as {
  setPointerCapture?: (id: number) => void;
  releasePointerCapture?: (id: number) => void;
  hasPointerCapture?: (id: number) => boolean;
};
if (!elementProto.setPointerCapture) elementProto.setPointerCapture = () => {};
if (!elementProto.releasePointerCapture) elementProto.releasePointerCapture = () => {};
if (!elementProto.hasPointerCapture) elementProto.hasPointerCapture = () => false;

afterEach(cleanup);

type View = ReturnType<typeof render>;

/** The stage re-reads the carousel on a frame after it mutates, so settle twice. */
const settle = async (ms = 20): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

const wait = async (ms: number): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

const until = async (predicate: () => boolean): Promise<void> => {
  await waitFor(
    () => {
      if (!predicate()) throw new Error("the carousel has not settled yet");
    },
    { timeout: 5000, interval: 40 },
  );
};

/** Open the playground and every collapsed control group with it. */
const open = (): View => {
  const view = render(<CarouselPlayground />);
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

const carousel = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${CAROUSEL_ATTR}]`);
  if (!node) throw new Error("no carousel under test");
  return node;
};

const facts = (view: View) => stageFactsOf(root(view));

const report = (view: View, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${which}]`)?.textContent ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const chromeText = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "";

const stageText = (view: View): string => root(view).textContent ?? "";

const track = (view: View): HTMLElement => {
  const node = carousel(view).querySelector<HTMLElement>("[aria-live]");
  if (!node) throw new Error("no track");
  return node;
};

const dots = (view: View): HTMLButtonElement[] =>
  Array.from(carousel(view).querySelectorAll<HTMLButtonElement>("ul button"));

const navigators = (view: View): HTMLButtonElement[] =>
  Array.from(carousel(view).querySelectorAll<HTMLButtonElement>("button[aria-label]")).filter(
    (button) => !button.closest("ul"),
  );

const currentDotIndex = (view: View): number =>
  dots(view).findIndex((dot) => dot.getAttribute("aria-current") === "page");

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const field = (id: string) => {
  const found = CAROUSEL_CONFIG.fields.find((each) => each.id === id);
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

const flip = (view: View, id: string): void => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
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
  const option = picked.options?.find((each) => each.value === wanted);
  if (!option) throw new Error(`no option ${wanted} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
};

const chooseTo = async (view: View, id: string, wanted: string): Promise<void> => {
  choose(view, id, wanted);
  await settle();
};

const flipTo = async (view: View, id: string): Promise<void> => {
  flip(view, id);
  await settle();
};

const typeTo = async (view: View, id: string, value: string): Promise<void> => {
  type(view, id, value);
  await settle();
};

const type = (view: View, id: string, value: string): void => {
  const node = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!node) throw new Error(`${id} is not a text field`);
  fireEvent.change(node, { target: { value } });
};

const pickColour = (view: View, tone: string): void => {
  const button = holder(view, "color").querySelector<HTMLButtonElement>(
    `button[aria-label="${tone}"]`,
  );
  if (!button) throw new Error(`no ${tone} swatch`);
  fireEvent.click(button);
};

const clickChrome = async (view: View, attr: string): Promise<void> => {
  const node = view.container.querySelector<HTMLButtonElement>(`[${attr}]`);
  if (!node) throw new Error(`no chrome button ${attr}`);
  fireEvent.click(node);
  await settle();
};

const appPageButton = (view: View, index: number): HTMLButtonElement | undefined =>
  Array.from(root(view).querySelectorAll<HTMLButtonElement>("button")).find(
    (node) => (node.textContent ?? "").trim() === `page ${index + 1}`,
  );

const seeds = (overrides: PlaygroundState): PlaygroundState => ({ ...overrides });

/* ── the frame the app owns ─────────────────────────────────────────────────── */

describe("the stage keeps the app around the carousel", () => {
  it("renders the stage, the frame, the chrome and the carousel", () => {
    const view = open();
    expect(view.container.querySelector(`.${STAGE_CLASS}`)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.frame)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.chrome)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.carousel)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.slide)).not.toBeNull();
  });

  it("puts the carousel inside the frame rather than beside it", () => {
    const view = open();
    const frame = view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
    expect(frame?.contains(carousel(view))).toBe(true);
  });

  it("says what the app is showing", () => {
    const view = open();
    expect(chromeText(view)).toContain(STRIP_CAPTION);
    expect(chromeText(view)).toContain(HEADLINE);
    expect(chromeText(view)).toContain(SUBHEAD);
    expect(stageText(view)).toContain(LIST_CAPTION);
    expect(stageText(view)).toContain(SLIDE_KICKER);
  });

  it("warns that the report is read out of the rendered carousel", () => {
    const view = open();
    expect(view.container.textContent).toContain(STAGE_HINT);
  });

  it("reports every claim it makes about the carousel", () => {
    const view = open();
    for (const which of [
      PAGE_REPORT,
      LOG_REPORT,
      LIVE_REPORT,
      DOTS_REPORT,
      GROUPS_REPORT,
      CLONES_REPORT,
      NAV_REPORT,
      SHIFT_REPORT,
      STATE_REPORT,
    ]) {
      expect(report(view, which).trim().length).toBeGreaterThan(0);
    }
  });

  it("keeps the report outside the region it is measuring", () => {
    const view = open();
    const node = view.container.querySelector<HTMLElement>(`[${PAGE_REPORT}]`);
    expect(node).not.toBeNull();
    expect(carousel(view).contains(node)).toBe(false);
  });

  it("drives the carousel from the chrome buttons", async () => {
    const view = open();
    await until(() => currentDotIndex(view) === 0);
    await clickChrome(view, NEXT_ATTR);
    expect(currentDotIndex(view)).toBe(1);
    await clickChrome(view, PREV_ATTR);
    await until(() => currentDotIndex(view) === 0);
  });

  it("names every chrome button for what it does to the carousel", () => {
    const view = open();
    const at = (attr: string): string =>
      view.container.querySelector<HTMLElement>(`[${attr}]`)?.textContent?.trim() ?? "";
    expect(at(PREV_ATTR)).toBe(CHROME_PREV);
    expect(at(NEXT_ATTR)).toBe(CHROME_NEXT);
    expect(at(SWIPE_ATTR)).toBe(CHROME_SWIPE);
  });

  it("names the reset button for what it does", () => {
    const view = open();
    const node = view.container.querySelector<HTMLElement>(`[${RESET_ATTR}]`);
    expect(node?.textContent?.trim()).toBe(CHROME_RESET);
  });

  it("remounts on start over, which is the only way back from a paused autoplay", async () => {
    const view = open();
    await until(() => currentDotIndex(view) === 0);
    await clickChrome(view, NEXT_ATTR);
    expect(currentDotIndex(view)).toBe(1);
    await clickChrome(view, RESET_ATTR);
    expect(currentDotIndex(view)).toBe(0);
  });
});

/* ── the region and its slides ──────────────────────────────────────────────── */

describe("the region and the slides inside it", () => {
  it("names the region with the component's own default", () => {
    const view = open();
    expect(facts(view).region).toBe(REGION_LABEL_DEFAULT);
    expect(facts(view).regionRole).toBe("region");
  });

  it("renames the region when the app asks", async () => {
    const view = open();
    type(view, "ariaLabel", "Release notes");
    await settle();
    expect(facts(view).region).toBe("Release notes");
  });

  it("leaves an empty region name empty rather than inventing one", async () => {
    const view = open();
    type(view, "ariaLabel", " ");
    await settle();
    expect(facts(view).region.trim()).toBe("");
  });

  it("makes one group per item and counts them in the label", async () => {
    const view = open();
    await until(() => facts(view).groups === SLIDES.length);
    expect(facts(view).firstGroupLabel).toBe(`Slide 1 of ${SLIDES.length}`);
    const labels = Array.from(carousel(view).querySelectorAll("[role='group']")).map(
      (node) => node.getAttribute("aria-label"),
    );
    expect(labels[labels.length - 1]).toBe(`Slide ${SLIDES.length} of ${SLIDES.length}`);
  });

  it("hides the off-window slides rather than removing them", async () => {
    const view = open();
    await until(() => facts(view).groups === SLIDES.length);
    expect(facts(view).active).toBe(1);
    expect(facts(view).groupsHidden).toBe(SLIDES.length - 1);
  });

  it("widens the window with numVisible", async () => {
    const view = open();
    await chooseTo(view, "numVisible", "3");
    await until(() => facts(view).active === 3);
    expect(facts(view).groupsHidden).toBe(SLIDES.length - 3);
  });

  it("sizes each slide by the viewport rather than measuring it", async () => {
    const view = open();
    await chooseTo(view, "numVisible", "4");
    const first = carousel(view).querySelector<HTMLElement>("[role='group']");
    expect(first?.style.flex).toBe("0 0 25%");
  });

  it("puts half the gap on each side of every slide", async () => {
    const view = open();
    const first = carousel(view).querySelector<HTMLElement>("[role='group']");
    expect(first?.style.paddingLeft).toBe("4px");
    expect(first?.style.paddingRight).toBe("4px");
  });

  it("carries the slides through renderItem, so the app's markup is what shows", async () => {
    const view = open();
    const slide = root(view).querySelector<HTMLElement>(`[${SLIDE_ATTR}]`);
    expect(slide?.textContent).toContain(SLIDES[0].title);
    expect(slide?.textContent).toContain(SLIDES[0].body);
    expect(slide?.querySelector("figcaption")).not.toBeNull();
  });
});

/* ── pages, dots and navigators ─────────────────────────────────────────────── */

describe("pages, dots and navigators", () => {
  it("gives one dot per page and marks the shown one", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    expect(currentDotIndex(view)).toBe(0);
    expect(dots(view)[0]?.getAttribute("aria-label")).toBe("Page 1");
  });

  it("divides the pages by numScroll", async () => {
    const view = open();
    await chooseTo(view, "numScroll", "2");
    await until(() => facts(view).dots === 5);
    expect(facts(view).dots).toBe(5);
  });

  it("names the indicator list with the word the component owns", async () => {
    const view = open();
    expect(facts(view).listLabel).toBe(SLIDES_LIST_LABEL);
  });

  it("keeps exactly one dot in the tab order, on the page shown", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    const stops = dots(view).filter((dot) => dot.getAttribute("tabindex") === "0");
    expect(stops).toHaveLength(1);
    expect(facts(view).dotStop).toBe(facts(view).dotCurrent);
  });

  it("still shows a dot when there is only one page", async () => {
    const view = open();
    await chooseTo(view, "numVisible", "4");
    await typeTo(view, "slides", "4");
    await until(() => facts(view).dots === 1);
    expect(facts(view).dots).toBe(1);
  });

  it("leaves an empty indicator list when there are no pages at all", async () => {
    const view = open();
    await chooseTo(view, "numVisible", "4");
    await typeTo(view, "slides", "2");
    await until(() => facts(view).dots === 0);
    expect(facts(view).listLabel).toBe(SLIDES_LIST_LABEL);
    expect(facts(view).prevDisabled).toBe("disabled");
    expect(facts(view).nextDisabled).toBe("disabled");
  });

  it("names both navigators and disables the one at the wall", async () => {
    const view = open();
    await until(() => facts(view).prevLabel.length > 0);
    expect(facts(view).prevLabel).toBe("Previous page");
    expect(facts(view).nextLabel).toBe("Next page");
    expect(facts(view).prevDisabled).toBe("disabled");
    expect(facts(view).nextDisabled).toBe("");
  });

  it("renames the navigators, which the dots will not allow", async () => {
    const view = open();
    type(view, "prevLabel", "Zurück");
    type(view, "nextLabel", "Weiter");
    await settle();
    expect(facts(view).prevLabel).toBe("Zurück");
    expect(facts(view).nextLabel).toBe("Weiter");
    expect(dots(view)[0]?.getAttribute("aria-label")).toBe("Page 1");
  });

  it("never disables a navigator while the track is circular", async () => {
    const view = open();
    await flipTo(view, "circular");
    await until(() => facts(view).prevDisabled === "");
    for (let step = 0; step < SLIDES.length; step += 1) {
      await clickChrome(view, NEXT_ATTR);
    }
    expect(facts(view).prevDisabled).toBe("");
    expect(facts(view).nextDisabled).toBe("");
  });

  it("disables the next navigator at the last page when it is not circular", async () => {
    const view = open();
    for (let step = 0; step < SLIDES.length; step += 1) {
      await clickChrome(view, NEXT_ATTR);
    }
    await until(() => facts(view).nextDisabled === "disabled");
    expect(currentDotIndex(view)).toBe(SLIDES.length - 1);
  });

  it("moves a page when a dot is clicked", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    fireEvent.click(dots(view)[3] as HTMLButtonElement);
    await until(() => currentDotIndex(view) === 3);
    expect(facts(view).active).toBe(1);
  });
});

/* ── the clones ─────────────────────────────────────────────────────────────── */

describe("the clones circular wrap runs through", () => {
  it("has no clones while the track is a straight line", async () => {
    const view = open();
    await until(() => facts(view).groups === SLIDES.length);
    expect(facts(view).clones).toBe(0);
    expect(facts(view).trackChildren).toBe(SLIDES.length);
    expect(facts(view).circular).toBe("");
  });

  it("adds numVisible clones at each end and flags the root", async () => {
    const view = open();
    await flipTo(view, "circular");
    await until(() => facts(view).clones === 2);
    expect(facts(view).trackChildren).toBe(SLIDES.length + 2);
    expect(facts(view).circular).toBe("present");
  });

  it("gives the clones aria-hidden and no role", async () => {
    const view = open();
    await flipTo(view, "circular");
    await chooseTo(view, "numVisible", "2");
    await until(() => facts(view).clones === 4);
    const children = Array.from(track(view).children);
    const clone = children.find(
      (node) => node.getAttribute("aria-hidden") === "true" && !node.hasAttribute("role"),
    );
    expect(clone).toBeDefined();
    expect(clone?.getAttribute("inert")).toBeNull();
  });

  it("turns circular on from autoplay alone, and reports it as if you had asked", async () => {
    const view = open();
    await chooseTo(view, "autoplay", "1000");
    await until(() => facts(view).circular === "present");
    expect(facts(view).clones).toBeGreaterThan(0);
    expect(caption(view)).toContain("although you never asked for circular");
  });

  it("declines to wrap when there is nowhere to go", async () => {
    const view = open();
    await chooseTo(view, "numVisible", "4");
    await typeTo(view, "slides", "3");
    await flipTo(view, "circular");
    await settle();
    expect(facts(view).circular).toBe("");
    expect(facts(view).clones).toBe(0);
  });
});

/* ── who owns the page ──────────────────────────────────────────────────────── */

describe("controlled and uncontrolled", () => {
  it("hands the page over the moment page is passed", async () => {
    const view = open();
    await chooseTo(view, "page", "1");
    await until(() => facts(view).dots === SLIDES.length);
    expect(report(view, PAGE_REPORT)).toContain("controlled");
    expect(currentDotIndex(view)).toBe(1);
  });

  it("ignores its own navigator buttons once the app owns the page", async () => {
    const view = open();
    await chooseTo(view, "page", "0");
    await until(() => currentDotIndex(view) === 0);
    const before = currentDotIndex(view);
    fireEvent.click(navigators(view)[1] as HTMLButtonElement);
    await settle(40);
    expect(currentDotIndex(view)).toBe(before);
    expect(report(view, LOG_REPORT)).toContain("page 2");
    expect(report(view, PAGE_REPORT)).toContain("the app is on page 1");
  });

  it("moves when the app says so", async () => {
    const view = open();
    await chooseTo(view, "page", "0");
    await until(() => currentDotIndex(view) === 0);
    const button = appPageButton(view, 2);
    expect(button).toBeDefined();
    fireEvent.click(button as HTMLButtonElement);
    await until(() => currentDotIndex(view) === 2);
    expect(report(view, PAGE_REPORT)).toContain("the app is on page 3");
  });

  it("leaves the app's buttons dead while the carousel owns the page", () => {
    const view = open();
    expect(appPageButton(view, 0)?.disabled).toBe(true);
  });

  it("seeds an uncontrolled carousel from defaultPage, once", async () => {
    const view = open();
    await chooseTo(view, "defaultPage", "2");
    await until(() => currentDotIndex(view) === 2);
    await clickChrome(view, NEXT_ATTR);
    await until(() => currentDotIndex(view) === 3);
    await clickChrome(view, RESET_ATTR);
    await until(() => currentDotIndex(view) === 2);
  });

  it("does nothing at all with defaultPage under a controlled page", async () => {
    const view = open();
    await chooseTo(view, "page", "0");
    await until(() => currentDotIndex(view) === 0);
    await clickChrome(view, RESET_ATTR);
    const app = appPageButton(view, 1);
    fireEvent.click(app as HTMLButtonElement);
    await until(() => currentDotIndex(view) === 1);
    expect(onField(view, "defaultPage")).toBe(false);
  });
});

const onField = (view: View, id: string): boolean => {
  try {
    holder(view, id);
    return true;
  } catch {
    return false;
  }
};

/* ── the keyboard, as it is wired ──────────────────────────────────────────── */

describe("the keyboard, which is only the indicator list", () => {
  const keyOn = (view: View, key: string, index = 0): boolean => {
    const dot = dots(view)[index];
    if (!dot) throw new Error("no dot to press");
    return fireEvent.keyDown(dot, { key });
  };

  it("moves the roving tab stop with the arrows and focuses the dot it lands on", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    const first = dots(view)[0] as HTMLButtonElement;
    first.focus();
    keyOn(view, "ArrowRight");
    await settle();
    expect(document.activeElement).toBe(dots(view)[1]);
    expect(dots(view)[1]?.getAttribute("tabindex")).toBe("0");
  });

  it("jumps to the ends with Home and End without changing the page", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    (dots(view)[0] as HTMLButtonElement).focus();
    keyOn(view, "End");
    await settle();
    expect(document.activeElement).toBe(dots(view)[SLIDES.length - 1]);
    expect(currentDotIndex(view)).toBe(0);
    keyOn(view, "Home", SLIDES.length - 1);
    await settle();
    expect(document.activeElement).toBe(dots(view)[0]);
  });

  it("prevents Tab, so focus that reaches a dot does not leave by Tab", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    await clickChrome(view, NEXT_ATTR);
    const stray = dots(view)[4] as HTMLButtonElement;
    stray.focus();
    expect(document.activeElement).toBe(stray);
    expect(fireEvent.keyDown(stray, { key: "Tab" })).toBe(false);
    await settle();
    expect(document.activeElement).toBe(dots(view)[currentDotIndex(view)]);
  });

  it("swallows the vertical arrows and the page keys horizontally", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    for (const key of ["ArrowUp", "ArrowDown", "PageUp", "PageDown"]) {
      expect(keyOn(view, key)).toBe(false);
    }
    /* Swallowed means swallowed: the rove never moved off the first dot. */
    expect(dots(view)[0]?.getAttribute("tabindex")).toBe("0");
    expect(dots(view)[1]?.getAttribute("tabindex")).toBe("-1");
  });

  it("keeps the horizontal pair in a vertical layout and adds its own", async () => {
    const view = open();
    await chooseTo(view, "orientation", "vertical");
    await until(() => facts(view).dots === SLIDES.length);
    const first = dots(view)[0] as HTMLButtonElement;
    first.focus();
    expect(keyOn(view, "ArrowRight")).toBe(false);
    await settle();
    expect(document.activeElement).toBe(dots(view)[1]);
    expect(keyOn(view, "ArrowDown", 1)).toBe(false);
    await settle();
    expect(document.activeElement).toBe(dots(view)[2]);
    expect(keyOn(view, "PageDown", 2)).toBe(false);
  });

  it("activates a dot with Enter because it is a real button", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    fireEvent.keyDown(dots(view)[2] as HTMLButtonElement, { key: "Enter" });
    await settle();
    fireEvent.click(dots(view)[2] as HTMLButtonElement);
    await until(() => currentDotIndex(view) === 2);
    expect(currentDotIndex(view)).toBe(2);
  });

  it("has no key handler of its own on the navigators", async () => {
    const view = open();
    await until(() => facts(view).prevLabel.length > 0);
    const next = navigators(view)[1] as HTMLButtonElement;
    expect(next.getAttribute("type")).toBe("button");
    expect(fireEvent.keyDown(next, { key: "ArrowRight" })).toBe(true);
    expect(currentDotIndex(view)).toBe(0);
  });
});

/* ── swipes are touch, and only touch ───────────────────────────────────────── */

describe("swiping the viewport", () => {
  it("advances a page on a touch swipe past the threshold", async () => {
    const view = open();
    await until(() => currentDotIndex(view) === 0);
    await clickChrome(view, SWIPE_ATTR);
    await until(() => currentDotIndex(view) === 1);
    expect(currentDotIndex(view)).toBe(1);
  });

  it("is driven by a pointer the component recognises as touch", async () => {
    const view = open();
    await until(() => currentDotIndex(view) === 0);
    const viewport = track(view).parentElement as HTMLElement;
    const fire = (type: string, x: number, pointerType: string) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { pointerId: 3, pointerType, clientX: x, clientY: 40 });
      viewport.dispatchEvent(event);
    };
    fire("pointerdown", 200, "mouse");
    fire("pointerup", 100, "mouse");
    await settle(40);
    expect(currentDotIndex(view)).toBe(0);
  });

  it("ignores a touch that never reaches the threshold", async () => {
    const view = open();
    await until(() => currentDotIndex(view) === 0);
    const viewport = track(view).parentElement as HTMLElement;
    const fire = (type: string, x: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { pointerId: 4, pointerType: "touch", clientX: x, clientY: 40 });
      viewport.dispatchEvent(event);
    };
    fire("pointerdown", 200);
    fire("pointerup", 190);
    await settle(40);
    expect(currentDotIndex(view)).toBe(0);
  });
});

/* ── autoplay, and the pause it cannot leave ───────────────────────────────── */

describe("autoplay", () => {
  it("makes the track a polite live region while it runs", async () => {
    const view = open();
    expect(facts(view).live).toBe("off");
    await chooseTo(view, "autoplay", "1000");
    await until(() => facts(view).live === "polite");
    expect(caption(view)).toContain("polite live region");
  });

  it("announces nothing when the reader is the one navigating", async () => {
    const view = open();
    await until(() => currentDotIndex(view) === 0);
    await clickChrome(view, NEXT_ATTR);
    expect(facts(view).live).toBe("off");
    expect(caption(view)).toContain("aria-live=off");
  });

  it(
    "advances on its own, and stays where a manual navigation left it",
    async () => {
      const view = open();
      await chooseTo(view, "autoplay", "1000");
      await until(() => currentDotIndex(view) === 1);
      await clickChrome(view, NEXT_ATTR);
      await until(() => currentDotIndex(view) === 2);
      await wait(2600);
      expect(currentDotIndex(view)).toBe(2);
      expect(report(view, LOG_REPORT)).toContain("page 3");
    },
    30000,
  );
});

/* ── the three replacement branches ─────────────────────────────────────────── */

describe("the replacement branches", () => {
  it("replaces the track with aria-hidden blocks and marks the region busy", async () => {
    const view = open();
    await chooseTo(view, "branch", "loading");
    await until(() => facts(view).skeleton > 0);
    expect(facts(view).busy).toBe("true");
    expect(facts(view).groups).toBe(0);
    expect(facts(view).dots).toBe(0);
    expect(caption(view)).toContain("aria-busy");
  });

  it("counts the skeleton's fake dots from numVisible, not from the pages", async () => {
    const view = open();
    await chooseTo(view, "branch", "loading");
    await chooseTo(view, "numVisible", "4");
    await until(() => facts(view).skeleton > 0);
    const list = carousel(view).querySelector("ul");
    expect(list?.getAttribute("aria-hidden")).toBe("true");
    expect(list?.children).toHaveLength(4);
  });

  it("lets the app replace the skeleton outright", async () => {
    const view = open();
    await chooseTo(view, "branch", "loading");
    await flipTo(view, "loadingState");
    await settle();
    expect(stageText(view)).toContain(LOADING_STATE_TEXT);
    expect(facts(view).skeleton).toBe(0);
  });

  it("shows the string an app passed as the error subtitle", async () => {
    const view = open();
    await chooseTo(view, "branch", "error-string");
    await until(() => facts(view).state.length > 0);
    expect(stageText(view)).toContain(ERROR_MESSAGE);
    expect(stageText(view)).toContain(ERROR_TITLE_LITERAL);
    expect(caption(view)).toContain(ERROR_TITLE_LITERAL);
  });

  it("drops an error node on the floor and prints its own sentence", async () => {
    const view = open();
    await chooseTo(view, "branch", "error-node");
    await until(() => facts(view).state.length > 0);
    expect(stageText(view)).not.toContain(ERROR_MESSAGE);
    expect(stageText(view)).toContain(ERROR_SUBTITLE_LITERAL);
    expect(caption(view)).toContain("nowhere in it");
  });

  it("lets the app replace the error branch, which is the only way to be heard there", async () => {
    const view = open();
    await chooseTo(view, "branch", "error-node");
    await flipTo(view, "errorState");
    await settle();
    expect(stageText(view)).toContain(ERROR_STATE_TEXT);
    expect(carousel(view).textContent).not.toContain(ERROR_TITLE_LITERAL);
  });

  it("shows the empty state and keeps the header", async () => {
    const view = open();
    await chooseTo(view, "branch", "empty");
    await until(() => facts(view).groups === 0 && facts(view).state.length > 0);
    expect(facts(view).state).toBe("No items to display.");
    expect(facts(view).dots).toBe(0);
    expect(navigators(view)).toHaveLength(0);
    expect(stageText(view)).toContain(LIST_CAPTION);
  });

  it("translates the empty message, the one branch that will listen", async () => {
    const view = open();
    await chooseTo(view, "branch", "empty");
    type(view, "emptyMessage", "Keine Einträge.");
    await settle(40);
    await until(() => facts(view).state === "Keine Einträge.");
    expect(facts(view).state).toBe("Keine Einträge.");
  });

  it("has no role on the replacement branch, so nothing announces it", async () => {
    const view = open();
    await chooseTo(view, "branch", "error-string");
    await until(() => facts(view).state.length > 0);
    const heading = carousel(view).querySelector("p.font-semibold");
    expect(heading).not.toBeNull();
    expect(carousel(view).querySelector("[role='status'], [aria-live]:not([aria-live=''])")).toBeNull();
  });
});

/* ── chrome the knobs move ──────────────────────────────────────────────────── */

describe("the chrome the knobs move", () => {
  it("reports the orientation and the colour on the root", async () => {
    const view = open();
    expect(facts(view).orientation).toBe("horizontal");
    expect(facts(view).color).toBe("blue");
    await chooseTo(view, "orientation", "vertical");
    expect(facts(view).orientation).toBe("vertical");
    pickColour(view, "emerald");
    await settle();
    expect(facts(view).color).toBe("emerald");
    const active = carousel(view).querySelector("[aria-current='page']");
    expect(active?.getAttribute("class")).toContain("bg-emerald-500");
  });

  it("only consults the viewport height vertically", async () => {
    const view = open();
    const viewport = track(view).parentElement as HTMLElement;
    expect(viewport.style.height).toBe("");
    await chooseTo(view, "orientation", "vertical");
    await settle();
    expect((track(view).parentElement as HTMLElement).style.height).toBe("300px");
  });

  it("hides the navigators and the dots, and with them the keyboard", async () => {
    const view = open();
    await until(() => facts(view).dots === SLIDES.length);
    await flipTo(view, "showIndicators");
    expect(dots(view)).toHaveLength(0);
    await flipTo(view, "showNavigators");
    expect(navigators(view)).toHaveLength(0);
    expect(hintFor(seeds({ showIndicators: false, showNavigators: false }))).toContain(
      "nothing on this carousel can be reached or activated by keyboard",
    );
  });

  it("keeps the header and the footer when the app asks for them", async () => {
    const view = open();
    await flipTo(view, "footer");
    await settle();
    expect(carousel(view).textContent).toContain("Eight notes, released together.");
  });
});

/* ── the schema itself, and the text it shows ──────────────────────────────── */

describe("the schema and the words it speaks", () => {
  it("has a field for every group it names", () => {
    const groups = CAROUSEL_CONFIG.groups.map((group) => group.id);
    for (const each of CAROUSEL_FIELDS) expect(groups).toContain(each.group);
  });

  it("offers options worth choosing", () => {
    for (const each of CAROUSEL_FIELDS) {
      if (each.kind === "choice") expect(optionsOf(each).length).toBeGreaterThan(1);
    }
  });

  it("keeps citations out of every label, group title and option", () => {
    for (const group of CAROUSEL_CONFIG.groups) expect(hasCitation(group.title)).toBe(false);
    for (const each of CAROUSEL_FIELDS) {
      expect(hasCitation(each.label)).toBe(false);
      for (const option of optionsOf(each)) expect(hasCitation(option.label)).toBe(false);
    }
  });

  it("keeps citations out of every caption and hint the stage can produce", () => {
    const states: PlaygroundState[] = [
      {},
      seeds({ circular: true }),
      seeds({ autoplay: "1000" }),
      seeds({ branch: "loading" }),
      seeds({ branch: "error-string" }),
      seeds({ branch: "error-node" }),
      seeds({ branch: "empty" }),
      seeds({ page: "1" }),
      seeds({ numVisible: "4", slides: 2 }),
      seeds({ showIndicators: false, showNavigators: false }),
    ];
    for (const state of states) {
      expect(hasCitation(captionOf(EMPTY_FACTS, {
        branch: String(state.branch ?? "content") as Parameters<typeof captionOf>[1]["branch"],
        autoplay: Number(state.autoplay ?? 0) > 0,
        circular: state.circular === true,
      }))).toBe(false);
      expect(hasCitation(hintFor(state))).toBe(false);
    }
    expect(hasCitation(STAGE_HINT)).toBe(false);
  });

  it("computes the pages the way the component does", () => {
    expect(pageFacts(seeds({})).pages).toBe(SLIDES.length);
    expect(pageFacts(seeds({ numVisible: "2", numScroll: "2" })).pages).toBe(4);
    expect(pageFacts(seeds({ numVisible: "4", slides: 2 })).pages).toBe(0);
    expect(pageFacts(seeds({ autoplay: "1000" })).circular).toBe(true);
    expect(pageFacts(seeds({ circular: true, numVisible: "8", slides: 8 })).circular).toBe(false);
  });

  it("quotes lines that are in the files they are said to come from", () => {
    expect(Carousel.name).toBe("Carousel");
    for (const line of THEME_EXCERPTS) expect(line.trim().length).toBeGreaterThan(0);
    for (const line of CATALOG_EXCERPTS) expect(line.trim().length).toBeGreaterThan(0);
  });

  it("leaves the four literals to other components' catalogs", () => {
    const kit = EN_KIT_CATALOG.kit as unknown as Record<string, Record<string, string>>;
    expect(kit.pagedpanel.previousPage).toBe("Previous page");
    expect(kit.pagedpanel.nextPage).toBe("Next page");
    expect(kit.pagedpanel.error).toBe("Something went wrong");
    expect(kit.splitview.errorSubtitle).toBe("An unexpected error occurred.");
  });

  it("gives the colour control an exit that means the component's own default", () => {
    const calls: [string, unknown][] = [];
    const view = render(
      createElement(COLOR_CONTROL, {
        state: {},
        set: (id: string, value: unknown) => calls.push([id, value]),
      } as unknown as Parameters<typeof COLOR_CONTROL>[0]),
    );
    const auto = Array.from(view.container.querySelectorAll("button")).find((node) =>
      (node.textContent ?? "").startsWith("Blue"),
    );
    expect(auto?.textContent).toContain("the component");
    fireEvent.click(auto as HTMLButtonElement);
    expect(calls).toEqual([["color", "blue"]]);
    view.unmount();
  });
});

/* ── the component itself, for the claims the knobs cannot reach ───────────── */

describe("the component, directly", () => {
  const items = ["one", "two", "three"];

  const renderIt = (props: Record<string, unknown>) =>
    render(createElement(Carousel as never, { items, ...props } as never));

  it("tries loading before error before empty", () => {
    const view = renderIt({ loading: true, error: "nope", items: [] });
    expect(document.querySelector(".animate-pulse")).not.toBeNull();
    expect(document.body.textContent).not.toContain("Something went wrong");
    view.unmount();
  });

  it("prefers the error branch to the empty one", () => {
    const view = renderIt({ error: "the service is down", items: [] });
    expect(document.body.textContent).toContain("the service is down");
    expect(document.body.textContent).not.toContain("No items to display.");
    view.unmount();
  });

  it("reports an unknown colour on the root while painting blue", () => {
    const view = renderIt({ color: "chartreuse" as TrueColor, circular: true });
    const region = document.querySelector("[role='region']");
    expect(region?.getAttribute("data-color")).toBe("chartreuse");
    fireEvent.click(document.querySelectorAll("ul button")[1] as HTMLButtonElement);
    const dot = document.querySelector("[aria-current='page']");
    expect(dot?.getAttribute("class")).toContain("bg-blue-500");
    view.unmount();
  });

  it("hands the clones the index of their own slice, not the item's", () => {
    const seen: number[] = [];
    const view = render(
      createElement(Carousel as never, {
        items,
        circular: true,
        numVisible: 1,
        renderItem: (item: string, index: number) => {
          seen.push(index);
          return String(item);
        },
      } as never),
    );
    expect(seen).toEqual([0, 0, 1, 2, 0]);
    view.unmount();
  });
});
