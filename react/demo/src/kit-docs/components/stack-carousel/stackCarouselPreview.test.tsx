/**
 * The Stack Carousel playground's preview, driven the way a reader drives it: the
 * component's own navigators, a peeking card's full-face button, the app's jump
 * buttons, a synthesised wheel and a synthesised swipe, arrow keys aimed at the
 * region itself — with every sentence beside the deck read back out of the rendered
 * deck rather than off the knobs.
 *
 * Three things about this environment shape the tests, and all three are the
 * component's own: `inert`, `aria-hidden`, `data-stack-rank`, `data-expanded` and
 * the live-region attributes are attributes, so jsdom is a fair witness; the height
 * is measured with `getBoundingClientRect`, which jsdom answers with zero, so no
 * test here claims a card has a height; and the two claims that matter most — that a
 * wheel gesture is swallowed after it moves, and that the keys answer the region and
 * nobody else — are only visible by looking at what did not change.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import StackCarouselPlayground, { SELECTORS } from "./StackCarouselPlayground";
import {
  ACTIVE_REPORT,
  CAPTION_ATTR,
  CHROME_ATTR,
  CHROME_CAPTION,
  CHROME_EXPAND,
  CHROME_JUMP,
  CHROME_RESET,
  CHROME_SWIPE_DOWN,
  CHROME_SWIPE_UP,
  CHROME_WHEEL_DOWN,
  CHROME_WHEEL_UP,
  COLLAPSE_LABEL_DEFAULT,
  DECK,
  DECK_ATTR,
  EXPAND_ATTR,
  EXPAND_LABEL_DEFAULT,
  FACT_ATTR,
  FRAME_ATTR,
  GESTURE_REPORT,
  HEADLINE,
  INERT_REPORT,
  ITEM_LABEL_PREFIX,
  JUMP_ATTR,
  LIVE_REPORT,
  NAVS_REPORT,
  NEXT_LABEL_DEFAULT,
  PEEK_LABEL_PREFIX,
  PEEK_REPORT,
  PREV_LABEL_DEFAULT,
  RANK_ATTR,
  RANKS_REPORT,
  REGION_LABEL_DEFAULT,
  REGION_REPORT,
  RESET_ATTR,
  ROOT_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  STATE_REPORT,
  STRIP_CAPTION,
  SUBHEAD,
  SWIPE_ATTR,
  TRACK_ATTR,
  WHEEL_ATTR,
  stageFactsOf,
} from "./stackCarouselFixture";
import { STACK_CONFIG, hintFor } from "./stackCarouselPlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

/* jsdom has no pointer capture, and cards inside the deck call for it. */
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

/** The stage re-reads the deck on a frame after it mutates, so settle twice. */
const settle = async (ms = 20): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

/** Open the playground and every collapsed control group with it. */
const open = (): View => {
  const view = render(<StackCarouselPlayground />);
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

const deck = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${DECK_ATTR}]`);
  if (!node) throw new Error("no deck under test");
  return node;
};

const region = (view: View): HTMLElement => {
  const node = deck(view).querySelector<HTMLElement>('[role="region"]');
  if (!node) throw new Error("no region");
  return node;
};

const track = (view: View): HTMLElement | null =>
  deck(view).querySelector<HTMLElement>(`[${TRACK_ATTR}]`);

const status = (view: View): HTMLElement | null =>
  deck(view).querySelector<HTMLElement>('[role="status"]');

const statusText = (view: View): string => (status(view)?.textContent ?? "").trim();

const facts = (view: View) => stageFactsOf(root(view));

const report = (view: View, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)?.textContent ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const frameText = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${FRAME_ATTR}]`)?.textContent ?? "";

const chromeText = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.textContent ?? "";

const cards = (view: View): HTMLElement[] => {
  const node = track(view);
  return node ? [...node.querySelectorAll<HTMLElement>(`[${RANK_ATTR}]`)] : [];
};

const rankOf = (card: Element): number => Number(card.getAttribute(RANK_ATTR));

const peekButtons = (view: View): HTMLButtonElement[] => {
  const node = track(view);
  return node
    ? [...node.querySelectorAll<HTMLButtonElement>("button[aria-label]")].filter((button) =>
        (button.getAttribute("aria-label") ?? "").startsWith(`${PEEK_LABEL_PREFIX} `),
      )
    : [];
};

const navigatorButtons = (view: View): HTMLButtonElement[] =>
  [...region(view).querySelectorAll<HTMLButtonElement>("button")].filter(
    (button) => button.textContent === "↑" || button.textContent === "↓",
  );

const footerExpand = (view: View): HTMLButtonElement | undefined =>
  [...region(view).querySelectorAll<HTMLButtonElement>("button")].find(
    (button) => button.hasAttribute("aria-expanded"),
  );

const chrome = (view: View, selector: string): HTMLButtonElement => {
  const node = view.container.querySelector<HTMLButtonElement>(`[${selector}]`);
  if (!node) throw new Error(`no chrome button ${selector}`);
  return node;
};

const clickChrome = async (view: View, selector: string): Promise<void> => {
  fireEvent.click(chrome(view, selector));
  await settle();
};

const jumpButtons = (view: View): HTMLButtonElement[] =>
  [...root(view).querySelectorAll<HTMLButtonElement>(`[${JUMP_ATTR}]`)];

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const field = (id: string) => {
  const found = STACK_CONFIG.fields.find((each) => each.id === id);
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
  const node = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!node) throw new Error(`${id} is not a text field`);
  fireEvent.change(node, { target: { value } });
  await settle();
};

const numberTo = async (view: View, id: string, value: string): Promise<void> => {
  const node = holder(view, id).querySelector<HTMLInputElement>('input[type="number"]');
  if (!node) throw new Error(`${id} is not a number field`);
  fireEvent.change(node, { target: { value } });
  await settle();
};

const uncontrol = async (view: View): Promise<void> => {
  await chooseTo(view, "active", "uncontrolled");
};

/** One wheel event, aimed at whatever the reader would have been pointing at. */
const wheelOver = async (
  view: View,
  target: Element,
  init: { deltaY?: number; deltaX?: number; ctrlKey?: boolean; metaKey?: boolean } = {},
): Promise<void> => {
  const { deltaY = 120, deltaX = 0, ctrlKey = false, metaKey = false } = init;
  // A gesture only counts where a reader could have been pointing.
  expect(view.container.contains(target)).toBe(true);
  const event = new window.WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    deltaY,
    deltaX,
    deltaMode: 0,
    ctrlKey,
    metaKey,
  });
  target.dispatchEvent(event);
  await settle();
};

/** The three touch events a swipe is made of, aimed at the track. */
const swipeOver = async (
  view: View,
  fingerUp: boolean,
  travel = 100,
  target?: Element,
): Promise<void> => {
  const node = target ?? track(view);
  if (!node) throw new Error("no track to swipe");
  const build = (type: string, y: number, ending: boolean) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const point = { clientX: 40, clientY: y };
    Object.defineProperty(event, "touches", { value: ending ? [] : [point] });
    Object.defineProperty(event, "changedTouches", { value: ending ? [point] : [] });
    return event;
  };
  node.dispatchEvent(build("touchstart", 200, false));
  node.dispatchEvent(build("touchmove", fingerUp ? 200 - travel : 200 + travel, false));
  node.dispatchEvent(build("touchend", fingerUp ? 200 - travel : 200 + travel, true));
  await settle();
};

const press = async (view: View, key: string, target?: Element): Promise<void> => {
  fireEvent.keyDown(target ?? region(view), { key });
  await settle();
};

const seeds = (overrides: PlaygroundState): PlaygroundState => ({ ...overrides });

/* ── the frame the app owns ─────────────────────────────────────────────────── */

describe("the stage keeps the app around the deck", () => {
  it("renders the stage, the frame, the chrome, the deck and its reports", () => {
    const view = open();
    expect(root(view).className).toContain(STAGE_CLASS);
    expect(view.container.querySelector(`[${FRAME_ATTR}]`)).not.toBeNull();
    expect(view.container.querySelector(`[${CHROME_ATTR}]`)).not.toBeNull();
    expect(view.container.querySelector(`[${DECK_ATTR}] [role="region"]`)).not.toBeNull();
    expect(view.container.querySelector(`[${FACT_ATTR}="${ACTIVE_REPORT}"]`)).not.toBeNull();
  });

  it("keeps the sprint review panel the page shipped with", () => {
    const view = open();
    expect(frameText(view)).toContain(STRIP_CAPTION);
    expect(frameText(view)).toContain(HEADLINE);
    expect(frameText(view)).toContain(SUBHEAD);
  });

  it("gives the app buttons that say what they synthesise", () => {
    const view = open();
    expect(chromeText(view)).toContain(CHROME_EXPAND);
    expect(chromeText(view)).toContain(CHROME_WHEEL_UP);
    expect(chromeText(view)).toContain(CHROME_WHEEL_DOWN);
    expect(chromeText(view)).toContain(CHROME_SWIPE_UP);
    expect(chromeText(view)).toContain(CHROME_SWIPE_DOWN);
    expect(chromeText(view)).toContain(CHROME_RESET);
  });

  it("gives the app five buttons for the five cards", () => {
    const view = open();
    const buttons = jumpButtons(view);
    expect(buttons).toHaveLength(5);
    expect(buttons.map((button) => (button.textContent ?? "").trim())).toEqual(
      [0, 1, 2, 3, 4].map((each) => `${CHROME_JUMP} ${each + 1}`),
    );
    expect(root(view).textContent).toContain(CHROME_CAPTION);
  });

  it("keeps every label, hint and caption free of source citations", async () => {
    const view = open();
    const lines = [STAGE_HINT, caption(view), chromeText(view), frameText(view)];
    for (const line of lines) expect(hasCitation(line)).toBe(false);
    for (const each of STACK_CONFIG.fields) {
      expect(hasCitation(each.label)).toBe(false);
      for (const option of optionsOf(each)) expect(hasCitation(option.label)).toBe(false);
    }
    for (const group of STACK_CONFIG.groups) expect(hasCitation(group.title)).toBe(false);
  });

  it("puts the reports beside the deck rather than inside it", () => {
    const view = open();
    const line = view.container.querySelector<HTMLElement>(`[${FACT_ATTR}="${RANKS_REPORT}"]`);
    if (!line) throw new Error("no ranks report");
    expect(line.closest(`[${DECK_ATTR}]`)).toBeNull();
  });

  it("exports the selectors the docs router reads", () => {
    expect(SELECTORS.root).toBe(`[${ROOT_ATTR}]`);
    expect(SELECTORS.deck).toBe(`[${DECK_ATTR}]`);
  });
});

/* ── what the component itself puts in the document ─────────────────────────── */

describe("what the deck puts in the document", () => {
  it("makes the region a carousel the file itself named", () => {
    const view = open();
    const node = region(view);
    expect(node.getAttribute("role")).toBe("region");
    expect(node.getAttribute("aria-roledescription")).toBe("carousel");
    expect(node.getAttribute("tabindex")).toBe("0");
    expect(node.getAttribute("aria-label")).toBe(REGION_LABEL_DEFAULT);
  });

  it("speaks one status line, politely and atomically", () => {
    const view = open();
    const node = status(view);
    if (!node) throw new Error("no status line");
    expect(node.getAttribute("role")).toBe("status");
    expect(node.getAttribute("aria-live")).toBe("polite");
    expect(node.getAttribute("aria-atomic")).toBe("true");
    expect(node.textContent ?? "").toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("mounts one card per layer, in rank order", () => {
    const view = open();
    expect(cards(view).map(rankOf)).toEqual([0, 1, 2]);
  });

  it("makes only the front card reachable", () => {
    const view = open();
    const mounted = cards(view);
    expect(mounted.some((card) => rankOf(card) === 0)).toBe(true);
    expect(facts(view).inert).toBe(2);
    expect(facts(view).hidden).toBe(2);
    expect(facts(view).invisible).toBe(2);
    const front = mounted.find((card) => rankOf(card) === 0);
    expect(front?.firstElementChild?.hasAttribute("inert")).toBe(false);
    expect(front?.firstElementChild?.getAttribute("aria-hidden")).toBeNull();
  });

  it("puts a full-face button over every card that is not in front", () => {
    const view = open();
    expect(peekButtons(view).map((button) => button.getAttribute("aria-label"))).toEqual([
      `${PEEK_LABEL_PREFIX} ${DECK[1].title}`,
      `${PEEK_LABEL_PREFIX} ${DECK[2].title}`,
    ]);
  });

  it("leaves the front card's own controls alone", () => {
    const view = open();
    const front = cards(view).find((card) => rankOf(card) === 0);
    const button = front?.querySelector("button:not([aria-label])");
    if (!button) throw new Error("the front card has no button of its own");
    expect(button.textContent).toContain("Review");
  });

  it("renders the two navigators as buttons the app can name", () => {
    const view = open();
    const buttons = navigatorButtons(view);
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual([
      PREV_LABEL_DEFAULT,
      NEXT_LABEL_DEFAULT,
    ]);
    expect(buttons.every((button) => !button.disabled)).toBe(true);
  });

  it("stacks the layers with the component's own transform", () => {
    const view = open();
    expect(facts(view).transforms).toEqual([
      "translateY(0px) scaleX(1)",
      "translateY(12px) scaleX(0.96)",
      "translateY(24px) scaleX(0.92)",
    ]);
  });

  it("says in the report what the deck is being asked for", () => {
    const view = open();
    expect(report(view, RANKS_REPORT)).toContain("where the deck is asking for 3 layers");
    expect(report(view, STATE_REPORT)).toContain("controlled");
    expect(report(view, LIVE_REPORT)).toContain("aria-live=polite");
    expect(report(view, REGION_REPORT)).toContain(`named “${REGION_LABEL_DEFAULT}”`);
  });
});

/* ── how many cards, and how many layers ───────────────────────────────────── */

describe("the deck's size", () => {
  it("replaces everything with the emptyState at zero items", async () => {
    const view = open();
    await numberTo(view, "items", "0");
    expect(track(view)).toBeNull();
    expect(status(view)).toBeNull();
    expect(navigatorButtons(view)).toHaveLength(0);
    expect(deck(view).textContent).toContain("No items to display.");
    expect(caption(view)).toContain("no track, no status line and no navigator");
    expect(report(view, ACTIVE_REPORT)).toContain("no status line at all");
  });

  it("lets the app's own content stand in for the empty sentence", async () => {
    const view = open();
    await numberTo(view, "items", "0");
    await chooseTo(view, "emptyState", "custom");
    expect(deck(view).textContent).toContain("Nothing is queued for this sprint.");
    expect(deck(view).textContent).not.toContain("No items to display.");
    expect(deck(view).querySelector('[role="status"]')).toBeNull();
  });

  it("refuses to be a deck of one", async () => {
    const view = open();
    await numberTo(view, "items", "1");
    expect(cards(view).map(rankOf)).toEqual([0]);
    expect(navigatorButtons(view)).toHaveLength(0);
    expect(peekButtons(view)).toHaveLength(0);
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 1`);
    expect(hintFor(seeds({ items: 1 }))).toContain("One card is not a deck");
  });

  it("mounts two cards when the deck holds two", async () => {
    const view = open();
    await numberTo(view, "items", "2");
    expect(cards(view).map(rankOf)).toEqual([0, 1]);
    expect(navigatorButtons(view)).toHaveLength(2);
  });

  it("mounts one layer when only one layer is asked for", async () => {
    const view = open();
    await chooseTo(view, "visibleCount", "1");
    expect(cards(view).map(rankOf)).toEqual([0]);
    expect(peekButtons(view)).toHaveLength(0);
  });

  it("never mounts more than three layers", async () => {
    const view = open();
    await chooseTo(view, "visibleCount", "3");
    expect(cards(view)).toHaveLength(3);
    expect(cards(view).filter((card) => rankOf(card) === 0)).toHaveLength(1);
  });

  it("pushes each layer down by the offset the app named", async () => {
    const view = open();
    await numberTo(view, "stackOffset", "24");
    expect(cards(view).map((card) => card.style.transform)).toEqual([
      "translateY(0px) scaleX(1)",
      "translateY(24px) scaleX(0.96)",
      "translateY(48px) scaleX(0.92)",
    ]);
  });

  it("flattens the stack at a zero offset without hiding the layers", async () => {
    const view = open();
    await numberTo(view, "stackOffset", "0");
    expect(cards(view).map((card) => card.style.transform)).toContain("translateY(0px) scaleX(0.96)");
    expect(cards(view)).toHaveLength(3);
  });
});

/* ── wrapping, and the ends of a finite deck ───────────────────────────────── */

describe("wrapping and the ends", () => {
  it("wraps past the last card while loop is on", async () => {
    const view = open();
    await uncontrol(view);
    await chooseTo(view, "defaultActiveIndex", "2");
    await clickChrome(view, `${WHEEL_ATTR}="down"`);
    await settle(200);
    await clickChrome(view, `${WHEEL_ATTR}="down"`);
    await settle(200);
    expect(statusText(view)).toBe(`${DECK[4].title} · 5 / 5`);
    await clickChrome(view, `${WHEEL_ATTR}="down"`);
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("clamps at the last card and disables its navigator when loop is off", async () => {
    const view = open();
    await numberTo(view, "items", "3");
    await uncontrol(view);
    await chooseTo(view, "defaultActiveIndex", "2");
    await flipTo(view, "loop");
    expect(cards(view).map(rankOf)).toEqual([0]);
    expect(navigatorButtons(view)[1]?.disabled).toBe(true);
    expect(caption(view)).toContain("its navigator");
  });

  it("thins the layers to what is left ahead of the front card", async () => {
    const view = open();
    await numberTo(view, "items", "4");
    await uncontrol(view);
    await chooseTo(view, "defaultActiveIndex", "2");
    await flipTo(view, "loop");
    expect(cards(view).map(rankOf)).toEqual([0, 1]);
    expect(hintFor(seeds({ items: 4, loop: false, defaultActiveIndex: 2 }))).toContain(
      "cannot peek past the end of the array",
    );
  });

  it("disables the previous button at the first card of a finite deck", async () => {
    const view = open();
    await flipTo(view, "loop");
    expect(navigatorButtons(view)[0]?.disabled).toBe(true);
    expect(hintFor(seeds({ loop: false }))).toContain("A finite deck disables its previous button");
  });

  it("ignores a click on a disabled navigator", async () => {
    const view = open();
    await flipTo(view, "loop");
    const before = statusText(view);
    const button = navigatorButtons(view)[0];
    if (button) fireEvent.click(button);
    await settle();
    expect(statusText(view)).toBe(before);
  });

  it("leaves both navigators live while the deck wraps", () => {
    const view = open();
    expect(navigatorButtons(view).map((button) => button.disabled)).toEqual([false, false]);
  });
});

/* ── the wheel, the swipe, and what they refuse ────────────────────────────── */

describe("gestures the app dispatches", () => {
  it("moves on a wheel over the deck", async () => {
    const view = open();
    await uncontrol(view);
    await clickChrome(view, `${WHEEL_ATTR}="down"`);
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    expect(report(view, GESTURE_REPORT)).toContain("wheel 1");
    await settle(200);
    await clickChrome(view, `${WHEEL_ATTR}="up"`);
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
    expect(report(view, GESTURE_REPORT)).toContain("wheel 2");
  });

  it("waits for twenty-four pixels before it moves", async () => {
    const view = open();
    const node = track(view);
    if (!node) throw new Error("no track");
    await wheelOver(view, node, { deltaY: 10 });
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("accumulates small notches into one move", async () => {
    const view = open();
    const node = track(view);
    if (!node) throw new Error("no track");
    await wheelOver(view, node, { deltaY: 10 });
    await wheelOver(view, node, { deltaY: 10 });
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
    await wheelOver(view, node, { deltaY: 10 });
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
  });

  it("swallows the rest of a gesture it has already acted on", async () => {
    const view = open();
    const node = track(view);
    if (!node) throw new Error("no track");
    await wheelOver(view, node, { deltaY: 120 });
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    await wheelOver(view, node, { deltaY: 120 });
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
  });

  it("leaves a pinch zoom alone", async () => {
    const view = open();
    const node = track(view);
    if (!node) throw new Error("no track");
    await wheelOver(view, node, { deltaY: 120, ctrlKey: true });
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
    await wheelOver(view, node, { deltaY: 120, metaKey: true });
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("leaves a horizontal scroll alone", async () => {
    const view = open();
    const node = track(view);
    if (!node) throw new Error("no track");
    await wheelOver(view, node, { deltaY: 120, deltaX: 400 });
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("heeds nothing when the wheel is off", async () => {
    const view = open();
    await flipTo(view, "wheel");
    await clickChrome(view, `${WHEEL_ATTR}="down"`);
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
    expect(caption(view)).toContain("Wheel navigation is off");
    expect(report(view, GESTURE_REPORT)).toContain("wheel 1");
  });

  it("lets a card's own text field keep the wheel", async () => {
    const view = open();
    await flipTo(view, "holdsInput");
    const front = cards(view).find((card) => rankOf(card) === 0);
    const input = front?.querySelector("input");
    if (!input) throw new Error("the front card has no input");
    await wheelOver(view, input, { deltaY: 120 });
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("moves on a swipe and counts it", async () => {
    const view = open();
    await uncontrol(view);
    await clickChrome(view, `${SWIPE_ATTR}="up"`);
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    expect(report(view, GESTURE_REPORT)).toContain("touch 1");
    await clickChrome(view, `${SWIPE_ATTR}="down"`);
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
    await clickChrome(view, `${SWIPE_ATTR}="up"`);
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
  });

  it("refuses a drag shorter than thirty-five pixels", async () => {
    const view = open();
    await swipeOver(view, true, 20);
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("does nothing on a swipe when swipes are off", async () => {
    const view = open();
    await flipTo(view, "swipe");
    await swipeOver(view, true);
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
    expect(caption(view)).toContain("Swipes are off");
  });
});

/* ── the app's own buttons ─────────────────────────────────────────────────── */

describe("the app around the deck", () => {
  it("cannot jump to a card it does not own", async () => {
    const view = open();
    await uncontrol(view);
    expect(jumpButtons(view).every((button) => button.disabled)).toBe(true);
  });

  it("moves the deck when it owns the front card", async () => {
    const view = open();
    const third = jumpButtons(view)[2];
    if (!third) throw new Error("no third jump button");
    expect(third.disabled).toBe(false);
    fireEvent.click(third);
    await settle();
    expect(statusText(view)).toBe(`${DECK[2].title} · 3 / 5`);
  });

  it("is told when the deck moves itself", async () => {
    const view = open();
    const next = navigatorButtons(view)[1];
    if (next) fireEvent.click(next);
    await settle();
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    expect(jumpButtons(view)[1]?.getAttribute("aria-pressed")).toBe("true");
    expect(report(view, GESTURE_REPORT)).toContain("onActiveIndexChange 1");
  });

  it("opens the list with its own button while it owns the expansion", async () => {
    const view = open();
    const button = chrome(view, EXPAND_ATTR);
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await settle();
    expect(track(view)?.getAttribute("data-expanded")).toBe("true");
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  it("has a disabled consumer button when the deck owns the expansion", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    expect(chrome(view, EXPAND_ATTR).disabled).toBe(true);
  });

  it("opens the list with the footer's own toggle", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    const button = footerExpand(view);
    if (!button) throw new Error("no expand button in the footer");
    expect(button.textContent).toBe(EXPAND_LABEL_DEFAULT);
    fireEvent.click(button);
    await settle();
    expect(track(view)?.getAttribute("data-expanded")).toBe("true");
    expect(footerExpand(view)?.textContent).toBe(COLLAPSE_LABEL_DEFAULT);
  });

  it("makes every card reachable once the deck is a list", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    const button = footerExpand(view);
    if (button) fireEvent.click(button);
    await settle();
    expect(cards(view)).toHaveLength(5);
    expect(facts(view).inert).toBe(0);
    expect(facts(view).hidden).toBe(0);
    expect(peekButtons(view)).toHaveLength(0);
    expect(navigatorButtons(view)).toHaveLength(0);
    expect(caption(view)).toContain("none of them inert");
  });

  it("throws an expanded prop away when the deck is not expandable", async () => {
    const view = open();
    await flipTo(view, "expandable");
    expect(track(view)?.getAttribute("data-expanded")).toBe("false");
    expect(footerExpand(view)).toBeUndefined();
  });

  it("seeds an uncontrolled deck open with defaultExpanded", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    await flipTo(view, "defaultExpanded");
    expect(track(view)?.getAttribute("data-expanded")).toBe("true");
  });

  it("starts on the card the app seeded it on", async () => {
    const view = open();
    await uncontrol(view);
    await chooseTo(view, "defaultActiveIndex", "2");
    expect(statusText(view)).toBe(`${DECK[2].title} · 3 / 5`);
  });

  it("starts over, which is the only way back to a seed", async () => {
    const view = open();
    await uncontrol(view);
    await chooseTo(view, "defaultActiveIndex", "1");
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    await clickChrome(view, `${RESET_ATTR}`);
    expect(report(view, GESTURE_REPORT)).toContain("wheel 0");
    await settle();
    expect(statusText(view)).toContain("· 2 / 5");
  });
});

/* ── the one key handler ───────────────────────────────────────────────────── */

describe("the keyboard", () => {
  it("steps forward on ArrowDown and on ArrowRight", async () => {
    const view = open();
    await press(view, "ArrowDown");
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    await press(view, "ArrowDown");
    await press(view, "ArrowRight");
    expect(statusText(view)).toBe(`${DECK[3].title} · 4 / 5`);
  });

  it("steps back on ArrowUp and on ArrowLeft", async () => {
    const view = open();
    await press(view, "ArrowDown");
    await press(view, "ArrowDown");
    expect(statusText(view)).toBe(`${DECK[2].title} · 3 / 5`);
    await press(view, "ArrowUp");
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    await press(view, "ArrowLeft");
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("jumps to either end with Home and End", async () => {
    const view = open();
    await press(view, "End");
    expect(statusText(view)).toBe(`${DECK[4].title} · 5 / 5`);
    await press(view, "Home");
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("answers nothing to a key the handler does not name", async () => {
    const view = open();
    await press(view, "PageDown");
    await press(view, "Escape");
    await press(view, "a");
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("answers nothing to a key pressed inside the card in front", async () => {
    const view = open();
    const front = cards(view).find((card) => rankOf(card) === 0);
    const button = front?.querySelector("button:not([aria-label])");
    if (!button) throw new Error("the front card has no button of its own");
    fireEvent.keyDown(button, { key: "ArrowDown" });
    await settle();
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
  });

  it("puts the keys away while the deck is a list", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    const toggle = footerExpand(view);
    if (toggle) fireEvent.click(toggle);
    await settle();
    await press(view, "ArrowDown");
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 5`);
    expect(hintFor(seeds({ expandable: true, expanded: "expanded" }))).toContain(
      "the deck is a list",
    );
  });

  it("moves itself when nobody owns the index", async () => {
    const view = open();
    await uncontrol(view);
    await press(view, "ArrowDown");
    expect(statusText(view)).toBe(`${DECK[1].title} · 2 / 5`);
    expect(report(view, STATE_REPORT)).toContain("uncontrolled");
  });

  it("answers a deck of one with nothing at all", async () => {
    const view = open();
    await numberTo(view, "items", "1");
    await press(view, "ArrowDown");
    await press(view, "End");
    expect(statusText(view)).toBe(`${DECK[0].title} · 1 / 1`);
  });
});

/* ── the peeking cards, and where focus goes ───────────────────────────────── */

describe("the peeking cards", () => {
  it("promotes a card and moves focus to the deck", async () => {
    const view = open();
    const button = peekButtons(view)[1];
    if (!button) throw new Error("no second peek button");
    fireEvent.click(button);
    await settle();
    expect(statusText(view)).toBe(`${DECK[2].title} · 3 / 5`);
    expect(root(view).contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(region(view));
  });

  it("keeps the card that just left at rank minus one", async () => {
    const view = open();
    const button = peekButtons(view)[0];
    if (button) fireEvent.click(button);
    expect(cards(view).map(rankOf)).toContain(-1);
    const leaving = cards(view).find((card) => rankOf(card) === -1);
    expect(leaving?.style.opacity).toBe("0");
    expect(leaving?.style.pointerEvents).toBe("none");
    expect(leaving?.firstElementChild?.hasAttribute("inert")).toBe(true);
    expect(
      (leaving?.firstElementChild?.firstElementChild?.getAttribute("class") ?? "").includes(
        "invisible",
      ),
    ).toBe(false);
  });

  it("lets the leaving card go after its animation", async () => {
    const view = open();
    const button = peekButtons(view)[0];
    if (button) fireEvent.click(button);
    await settle(400);
    expect(cards(view).map(rankOf)).not.toContain(-1);
  });

  it("gives a back card's own controls nowhere to go", () => {
    const view = open();
    const back = cards(view).find((card) => rankOf(card) === 1);
    expect(back?.firstElementChild?.hasAttribute("inert")).toBe(true);
    expect(back?.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  });
});

/* ── what the knobs take away, and what they leave ─────────────────────────── */

describe("the switches that remove things", () => {
  it("hides the status line without taking the announcement away", async () => {
    const view = open();
    await flipTo(view, "showStatus");
    const node = status(view);
    if (!node) throw new Error("the status line is gone");
    expect(node.getAttribute("class")).toContain("sr-only");
    expect(node.getAttribute("aria-live")).toBe("polite");
    expect(node.getAttribute("aria-atomic")).toBe("true");
    expect(caption(view)).toContain("visually hidden but still a polite live region");
  });

  it("takes the navigators away and says so", async () => {
    const view = open();
    await flipTo(view, "showNavigators");
    expect(navigatorButtons(view)).toHaveLength(0);
    expect(caption(view)).toContain("There is no navigator row");
    expect(hintFor(seeds({ showNavigators: false }))).toContain("the entire pointer route");
  });

  it("leaves a pointer user with nothing when both are off", async () => {
    const view = open();
    await flipTo(view, "showNavigators");
    await flipTo(view, "showStatus");
    expect(navigatorButtons(view)).toHaveLength(0);
    expect(status(view)?.getAttribute("class")).toContain("sr-only");
    expect(hintFor(seeds({ showNavigators: false, showStatus: false }))).toContain(
      "nothing to click",
    );
  });

  it("falls back to the file's own naming when getItemLabel is off", async () => {
    const view = open();
    await flipTo(view, "getItemLabel");
    expect(statusText(view)).toBe(`${ITEM_LABEL_PREFIX} 1 · 1 / 5`);
    expect(peekButtons(view)[0]?.getAttribute("aria-label")).toBe(
      `${PEEK_LABEL_PREFIX} ${ITEM_LABEL_PREFIX} 2`,
    );
  });

  it("keeps the deck's own cards when renderItem is off", async () => {
    const view = open();
    await flipTo(view, "renderItem");
    const front = cards(view).find((card) => rankOf(card) === 0);
    expect(front?.textContent).toContain(DECK[0].title);
    expect(front?.querySelector("button:not([aria-label])")).toBeNull();
  });

  it("puts the app's words on the region and the two buttons", async () => {
    const view = open();
    await typeTo(view, "ariaLabel", "Review deck");
    await typeTo(view, "previousLabel", "Earlier card");
    await typeTo(view, "nextLabel", "Later card");
    expect(region(view).getAttribute("aria-label")).toBe("Review deck");
    expect(navigatorButtons(view).map((button) => button.getAttribute("aria-label"))).toEqual([
      "Earlier card",
      "Later card",
    ]);
  });

  it("renames the footer's toggle in the app's own words", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    await typeTo(view, "expandLabel", "Open the review");
    await typeTo(view, "collapseLabel", "Fold the review");
    expect(footerExpand(view)?.textContent).toBe("Open the review");
    const toggle = footerExpand(view);
    if (toggle) fireEvent.click(toggle);
    await settle();
    expect(footerExpand(view)?.textContent).toBe("Fold the review");
  });

  it("hands a tint to every card at once", async () => {
    const view = open();
    const tone = holder(view, "tone");
    expect(tone.querySelector('button[aria-label="emerald"]')).not.toBeNull();
    expect(tone.querySelector('[aria-pressed="true"]')).not.toBeNull();
  });
});

/* ── hover, which is a timer ───────────────────────────────────────────────── */

describe("a still pointer", { timeout: 30000 }, () => {
  it("opens the list after the delay the app named", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    await flipTo(view, "expandOnHover");
    await chooseTo(view, "hoverExpandDelay", "1000");
    fireEvent.pointerMove(region(view), { pointerType: "mouse" });
    await waitFor(
      () => {
        if (track(view)?.getAttribute("data-expanded") !== "true") {
          throw new Error("the deck has not opened");
        }
      },
      { timeout: 8000, interval: 50 },
    );
    expect(hintFor(seeds({ expandable: true, expandOnHover: true }))).toContain(
      "A still pointer opens this deck",
    );
  });

  it("does not open for a touch, which has no such thing as hovering", async () => {
    const view = open();
    await chooseTo(view, "expanded", "uncontrolled");
    await flipTo(view, "expandOnHover");
    await chooseTo(view, "hoverExpandDelay", "1000");
    fireEvent.pointerMove(region(view), { pointerType: "touch" });
    await settle(600);
    expect(track(view)?.getAttribute("data-expanded")).toBe("false");
  });

  it("keeps the hover timer wired even with the wheel off", async () => {
    const view = open();
    await flipTo(view, "wheel");
    expect(caption(view)).toContain("keeps the hover timer wired anyway");
  });
});

/* ── the reports beside the deck ───────────────────────────────────────────── */

describe("the reports read the deck, not the knobs", () => {
  it("fills every report line", () => {
    const view = open();
    for (const which of [
      ACTIVE_REPORT,
      RANKS_REPORT,
      PEEK_REPORT,
      INERT_REPORT,
      LIVE_REPORT,
      REGION_REPORT,
      NAVS_REPORT,
      GESTURE_REPORT,
      STATE_REPORT,
    ]) {
      expect(report(view, which).trim().length).toBeGreaterThan(0);
    }
  });

  it("counts what the deck is not showing", async () => {
    const view = open();
    await flipTo(view, "showStatus");
    expect(report(view, INERT_REPORT)).toContain("2 inert");
    expect(report(view, PEEK_REPORT)).toContain(`“${PEEK_LABEL_PREFIX} ${DECK[1].title}”`);
    expect(report(view, PEEK_REPORT)).toContain(`“${PEEK_LABEL_PREFIX} ${DECK[2].title}”`);
    expect(report(view, NAVS_REPORT)).toContain("live");
  });

  it("says what an empty deck left behind", async () => {
    const view = open();
    await numberTo(view, "items", "0");
    expect(report(view, RANKS_REPORT)).toBe("no cards mounted");
    expect(report(view, PEEK_REPORT)).toContain("no peeking card");
    expect(report(view, LIVE_REPORT)).toContain("no status element");
    expect(report(view, STATE_REPORT)).toContain("navigate returns before it normalises");
  });
});
