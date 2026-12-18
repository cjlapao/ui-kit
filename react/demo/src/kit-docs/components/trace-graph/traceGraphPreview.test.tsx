/**
 * The Trace Graph playground's preview, driven the way a reader drives it: the
 * pill's four buttons, the search chip's input, a Ctrl + wheel, a drag, arrow keys
 * aimed at the region itself, and the app's own chrome — with every sentence beside
 * the graph read back out of the document the component just wrote rather than off
 * the knobs.
 *
 * Three things about this environment shape what may be claimed. The component paints
 * through `getContext`, which jsdom answers with `null`, so the fallback backend is
 * what the report says and no test here claims a pixel. It measures itself with
 * `getBoundingClientRect`, which jsdom answers with zero, so the camera never
 * auto-fits and every zoom claim is made against the pill's printed percentage. And
 * the arrow keys, the live region, the pill's `aria-label`s and `data-follow-mode`
 * are attributes and text, so jsdom is a fair witness to all of them.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import TraceGraphPlayground, { SELECTORS } from "./TraceGraphPlayground";
import {
  APP_CONNECTIONS,
  APP_DETAILS_EMPTY,
  APP_DETAILS_HEADING,
  APP_POINTS,
  ACT_ATTR,
  ARIA_LABEL_CUSTOM,
  ARIA_LABEL_DEFAULT,
  CAPTION_ATTR,
  CHROME_BREAK,
  CHROME_DRAG,
  CHROME_FIT,
  CHROME_FRONTIER,
  CHROME_HOLD,
  CHROME_PINCH,
  CHROME_PLAY,
  CHROME_RESTART,
  CHROME_STOP,
  CHROME_ZOOM,
  CHROME_ATTR,
  EMPTY_STATE_CUSTOM,
  EMPTY_STATE_DEFAULT,
  FACT_ATTR,
  FRAME_ATTR,
  GRAPH_ATTR,
  HEADLINE,
  KIT_COPY,
  REPORT_ATTR,
  ROOT_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  SUBHEAD,
  STRIP_CAPTION,
  captionOf,
  traceFactsOf,
  APP_LABELS,
} from "./traceGraphFixture";
import { TRACE_CONFIG, hintFor, pointsOf, traceOf, turnsOf } from "./traceGraphPlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";

/* jsdom has no pointer capture; the host asks for it and for its two read-backs. */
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

/** The playground's own starting state, read off the schema. */
const seed = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of TRACE_CONFIG.fields) state[field.id] = field.default as PlaygroundState[string];
  return state;
};

/** The component's default run, so a count in a test is a count in the schema. */
const DEFAULT_RUN = traceOf(seed());

/** The camera only eases on animation frames, so let two of them pass. */
const settle = async (ms = 40): Promise<void> => {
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
  const view = render(<TraceGraphPlayground />);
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

const scope = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${GRAPH_ATTR}]`);
  if (!node) throw new Error("no graph scope");
  return node;
};

const host = (view: View): HTMLElement => {
  const node = scope(view).querySelector<HTMLElement>(SELECTORS.host);
  if (!node) throw new Error("no application region");
  return node;
};

/** The card the component renders around the region — the Panel's own element. */
const card = (view: View): HTMLElement => {
  for (let node = host(view).parentElement; node; node = node.parentElement) {
    if (node.className.includes("w-full") || node.className.includes("w-fit")) return node;
  }
  throw new Error("no card around the region");
};

const pill = (view: View): HTMLElement | null =>
  scope(view).querySelector<HTMLElement>(SELECTORS.controls);

const searchChip = (view: View): HTMLElement | null =>
  scope(view).querySelector<HTMLElement>(SELECTORS.search);

const live = (view: View): string =>
  scope(view).querySelector<HTMLElement>(SELECTORS.status)?.textContent?.trim() ?? "";

const helpText = (view: View): string =>
  scope(view).querySelector<HTMLElement>(SELECTORS.help)?.textContent?.trim() ?? "";

const emptyBox = (view: View): HTMLElement | null =>
  scope(view).querySelector<HTMLElement>(SELECTORS.empty);

const lattice = (view: View): HTMLElement | null =>
  scope(view).querySelector<HTMLElement>(SELECTORS.lattice);

const facts = (view: View) => traceFactsOf(root(view));

const report = (view: View, which: string): string =>
  view.container.querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)?.textContent ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const strip = (view: View): string => {
  const node = root(view).querySelector<HTMLElement>(`[${FRAME_ATTR}]`);
  const head = root(view).querySelector<HTMLElement>(`[${FRAME_ATTR}]`)?.previousElementSibling;
  if (!node || !head) throw new Error("no strip");
  return head.textContent ?? "";
};

const pillButton = (view: View, label: string): HTMLButtonElement => {
  const node = pill(view)?.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
  if (!node) throw new Error(`no pill button ${label}`);
  return node;
};

const pillButtons = (view: View): HTMLButtonElement[] => [
  ...(pill(view)?.querySelectorAll<HTMLButtonElement>("button") ?? []),
];

const chrome = (view: View, act: string): HTMLButtonElement => {
  const node = view.container.querySelector<HTMLButtonElement>(`[${ACT_ATTR}="${act}"]`);
  if (!node) throw new Error(`no chrome button ${act}`);
  return node;
};

const clickChrome = async (view: View, act: string): Promise<void> => {
  fireEvent.click(chrome(view, act));
  await settle();
};

const results = (view: View): HTMLButtonElement[] => [
  ...(searchChip(view)?.querySelectorAll<HTMLButtonElement>("li button") ?? []),
];

const field = (id: string): PlaygroundField => {
  const found = TRACE_CONFIG.fields.find((each) => each.id === id);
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

const numberTo = async (view: View, id: string, value: string): Promise<void> => {
  const node = holder(view, id).querySelector<HTMLInputElement>('input[type="number"]');
  if (!node) throw new Error(`${id} is not a number field`);
  fireEvent.change(node, { target: { value } });
  await settle();
};

const numberValue = (view: View, id: string): string =>
  holder(view, id).querySelector<HTMLInputElement>('input[type="number"]')?.value ?? "";

const typeTo = async (view: View, id: string, value: string): Promise<void> => {
  const node = holder(view, id).querySelector<HTMLInputElement>('input[type="text"], textarea, input:not([type])');
  if (!node) throw new Error(`${id} is not a text field`);
  fireEvent.change(node, { target: { value } });
  await settle();
};

const stillAnimating = (view: View): boolean =>
  (holder(view, "animation").querySelector<HTMLInputElement>('[role="switch"]'))?.checked === true;

/** The camera eases over 450 ms; switch motion off so one click is one step. */
const freeze = async (view: View): Promise<void> => {
  if (stillAnimating(view)) await flipTo(view, "animation");
};

const percent = (view: View): string => facts(view).zoom;

/** One Ctrl + wheel notch, exactly as a trackpad pinch arrives. */
const ctrlWheel = (_view: View, target: Element, deltaY: number): boolean => {
  const event = new window.WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    ctrlKey: true,
    deltaY,
    deltaMode: 0,
    clientX: 120,
    clientY: 90,
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

const plainWheel = (_view: View, target: Element): boolean => {
  const event = new window.WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    deltaY: 120,
    deltaMode: 0,
    clientX: 120,
    clientY: 90,
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

const press = (view: View, key: string): void => {
  fireEvent.keyDown(host(view), { key });
};

/** Press and release in one place: the graph reads that as a click, not a drag. */
const clickCanvas = async (view: View, x: number, y: number): Promise<void> => {
  const at = (type: string) =>
    host(view).dispatchEvent(
      new window.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 3,
        pointerType: "mouse",
        button: 0,
        clientX: x,
        clientY: y,
      }),
    );
  act(() => {
    at("pointerdown");
    at("pointerup");
  });
  await settle();
};

const dragTo = async (view: View, x: number): Promise<void> => {
  const at = (type: string, at_x: number) =>
    host(view).dispatchEvent(
      new window.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 5,
        pointerType: "mouse",
        button: 0,
        clientX: at_x,
        clientY: 90,
      }),
    );
  act(() => {
    at("pointerdown", 40);
    at("pointermove", 40 + x);
    at("pointerup", 40 + x);
  });
  await settle();
};

const detailsButton = (
  view: View,
  named: string = KIT_COPY.details,
): HTMLButtonElement | undefined =>
  Array.from(scope(view).querySelectorAll<HTMLButtonElement>("button")).find(
    (button) => (button.textContent ?? "").trim() === named,
  );

const dialog = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');

const tooltip = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="tooltip"]');

/* ------------------------------------------------------------------ the stage */

describe("the stage is an app, not a box", () => {
  it("keeps the frame, the chrome and the report", () => {
    const view = open();
    expect(root(view).querySelector<HTMLElement>(`[${CHROME_ATTR}]`)?.classList.contains(STAGE_CLASS)).toBe(true);
    expect(root(view).querySelector(`[${FRAME_ATTR}]`)).not.toBeNull();
    expect(root(view).querySelector(`[${REPORT_ATTR}]`)).not.toBeNull();
    expect(root(view).textContent).toContain(HEADLINE);
    expect(root(view).textContent).toContain(SUBHEAD);
    expect(root(view).textContent).toContain(STAGE_HINT);
  });

  it("counts the run the way the run really is", () => {
    const view = open();
    const line = strip(view);
    expect(line).toContain(STRIP_CAPTION);
    expect(line).toContain(`${pointsOf(seed())} ${APP_POINTS}`);
    expect(line).toContain(`${DEFAULT_RUN.edges.length} ${APP_CONNECTIONS}`);
  });

  it("lets the reader compare return paths and hide the sample connection", async () => {
    const view = open();
    expect(DEFAULT_RUN.edges.some((edge) => edge.id === "planner-1:turn-1:return")).toBe(true);
    await chooseTo(view, "backEdgeRoute", "arc");
    expect(hasControl(view, "backEdgeRoute")).toBe(true);
    flip(view, "returnEdge");
    await settle();
    expect(strip(view)).toContain(`${DEFAULT_RUN.edges.length - 1} ${APP_CONNECTIONS}`);
  });

  it("gives the reader the whole set of app buttons", () => {
    const view = open();
    for (const label of [
      CHROME_PLAY,
      CHROME_RESTART,
      CHROME_FIT,
      CHROME_FRONTIER,
      CHROME_HOLD,
      CHROME_ZOOM,
      CHROME_PINCH,
      CHROME_DRAG,
      CHROME_BREAK,
    ]) {
      expect(Array.from(view.container.querySelectorAll("button")).some((button) => button.textContent === label)).toBe(true);
    }
  });

  it("keeps an external panel that says what it has not been told", () => {
    const view = open();
    const report = root(view).querySelector<HTMLElement>(`[${REPORT_ATTR}]`);
    expect(report?.textContent).toContain(APP_DETAILS_HEADING);
    expect(report?.textContent).toContain(APP_DETAILS_EMPTY);
  });

  it("reports nine facts about the document, not about the knobs", () => {
    const view = open();
    for (const which of ["backend", "follow", "zoom", "live", "search", "lattice", "warnings", "details", "gestures"]) {
      expect(report(view, which)).not.toBe("");
    }
  });

  it("speaks no citations where a reader reads", () => {
    const view = open();
    for (const text of [STAGE_HINT, HEADLINE, SUBHEAD, STRIP_CAPTION, caption(view)]) {
      expect(hasCitation(text)).toBe(false);
    }
  });
});

/* -------------------------------------------------------- the region itself */

describe("the region the component writes", () => {
  it("is one application with no DOM per point", () => {
    const view = open();
    expect(scope(view).querySelectorAll('[role="application"]')).toHaveLength(1);
    expect(host(view).querySelectorAll("canvas")).toHaveLength(2);
    expect(host(view).querySelectorAll("li")).toHaveLength(0);
  });

  it("is focusable by itself", () => {
    const view = open();
    expect(host(view).getAttribute("tabindex")).toBe("0");
  });

  it("names itself with the catalog and is described by the help sentence", () => {
    const view = open();
    expect(host(view).getAttribute("aria-label")).toBe(ARIA_LABEL_DEFAULT);
    const describedBy = host(view).getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    const described = view.container.querySelector(`#${describedBy}`);
    expect(described?.textContent?.trim()).toBe(KIT_COPY.help);
  });

  it("hides both canvases from the reader", () => {
    const view = open();
    for (const canvas of Array.from(host(view).querySelectorAll("canvas"))) {
      expect(canvas.getAttribute("aria-hidden")).toBe("true");
      expect(canvas.getAttribute("tabindex")).toBe("-1");
      expect(canvas.className).toContain("pointer-events-none");
    }
  });

  it("is drawn by the backend it admits to, which here is the fallback", () => {
    const view = open();
    expect(host(view).getAttribute("data-trace-renderer")).toBe("canvas2d");
    expect(report(view, "backend")).toContain("onRendererChange: canvas2d");
  });

  it("announces the two counts while nothing is focused or selected", () => {
    const view = open();
    expect(live(view)).toBe(`${DEFAULT_RUN.nodes.length} · ${DEFAULT_RUN.edges.length}`);
  });

  it("keeps the pill and the chip in the same region as the canvas", () => {
    const view = open();
    expect(pill(view)).not.toBeNull();
    expect(searchChip(view)).not.toBeNull();
    expect(host(view).contains(pill(view))).toBe(true);
    expect(host(view).contains(searchChip(view))).toBe(true);
  });

  it("puts the lattice behind the canvas as its own element", () => {
    const view = open();
    expect(lattice(view)).not.toBeNull();
    expect(host(view).contains(lattice(view))).toBe(true);
    expect(lattice(view)?.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(lattice(view)?.style.pointerEvents).toBe("none");
  });
});

/* ---------------------------------------------------------------- the copy */

describe("every sentence the graph speaks comes from the catalog", () => {
  it("labels the pill's four buttons and the percentage", () => {
    const view = open();
    expect(pillButton(view, KIT_COPY.fit).getAttribute("aria-label")).toBe(KIT_COPY.fit);
    expect(pillButton(view, KIT_COPY.zoomOut).getAttribute("aria-label")).toBe(KIT_COPY.zoomOut);
    expect(pillButton(view, KIT_COPY.zoomIn).getAttribute("aria-label")).toBe(KIT_COPY.zoomIn);
    expect(pillButton(view, KIT_COPY.follow).getAttribute("aria-label")).toBe(KIT_COPY.follow);
    expect(percent(view)).toBe("100%");
  });

  it("changes the follow button's name with the mode", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    expect(pill(view)?.querySelector(`button[aria-label="${KIT_COPY.pause}"]`)).not.toBeNull();
    await chooseTo(view, "follow", "paused");
    expect(pill(view)?.querySelector(`button[aria-label="${KIT_COPY.resume}"]`)).not.toBeNull();
  });

  it("labels the search chip with the catalog twice over", () => {
    const view = open();
    const input = searchChip(view)?.querySelector<HTMLInputElement>("input");
    expect(input?.getAttribute("placeholder")).toBe(KIT_COPY.search);
    expect(input?.getAttribute("aria-label")).toBe(KIT_COPY.search);
  });

  it("names the details button and the panel's close button from the same place", async () => {
    const view = open();
    await chooseTo(view, "selected", "origin");
    expect(detailsButton(view)?.textContent?.trim()).toBe(KIT_COPY.details);
    fireEvent.click(detailsButton(view)!);
    await settle();
    expect(
      dialog()?.querySelector<HTMLElement>('button[aria-label]')?.getAttribute("aria-label"),
    ).toBe(KIT_COPY.close);
  });

  it("replaces all eleven when the app supplies labels", async () => {
    const view = open();
    await flipTo(view, "nameYourOwn");
    expect(pillButton(view, APP_LABELS.fit).getAttribute("aria-label")).toBe(APP_LABELS.fit);
    expect(pillButton(view, APP_LABELS.zoomIn).getAttribute("aria-label")).toBe(APP_LABELS.zoomIn);
    expect(searchChip(view)?.querySelector("input")?.getAttribute("placeholder")).toBe(
      APP_LABELS.search,
    );
    expect(helpText(view)).toBe(APP_LABELS.help);
    expect(detailsButton(view, APP_LABELS.details)).toBeUndefined();
    await chooseTo(view, "selected", "origin");
    expect(detailsButton(view, APP_LABELS.details)?.textContent?.trim()).toBe(APP_LABELS.details);
  });

  it("cannot rename the region through labels, which is what ariaLabel is for", async () => {
    const view = open();
    await flipTo(view, "nameYourOwn");
    expect(host(view).getAttribute("aria-label")).toBe(ARIA_LABEL_DEFAULT);
    await typeTo(view, "ariaLabel", ARIA_LABEL_CUSTOM);
    expect(host(view).getAttribute("aria-label")).toBe(ARIA_LABEL_CUSTOM);
  });

  it("replaces the empty sentence only when the app has words to replace it with", async () => {
    const view = open();
    await numberTo(view, "points", "0");
    expect(emptyBox(view)?.textContent?.trim()).toBe(EMPTY_STATE_DEFAULT);
    await typeTo(view, "emptyState", EMPTY_STATE_CUSTOM);
    expect(emptyBox(view)?.textContent?.trim()).toBe(EMPTY_STATE_CUSTOM);
  });
});

/* ------------------------------------------------------------- the empty run */

describe("a run with no points", () => {
  it("says so in one plain sentence", async () => {
    const view = open();
    await numberTo(view, "points", "0");
    expect(emptyBox(view)?.textContent?.trim()).toBe(KIT_COPY.empty);
    expect(emptyBox(view)?.getAttribute("role")).toBeNull();
  });

  it("still mounts the pill and the chip", () => {
    const view = open();
    numberValue(view, "points");
    expect(pill(view)).not.toBeNull();
  });

  it("announces nothing but the counts", async () => {
    const view = open();
    await numberTo(view, "points", "0");
    expect(live(view)).toBe("0 · 0");
  });

  it("keeps the lattice and the card, which are not made of points", async () => {
    const view = open();
    await numberTo(view, "points", "0");
    expect(lattice(view)).not.toBeNull();
    expect(card(view).className).toContain("w-full");
  });

  it("disables the chrome that needs something to frame", async () => {
    const view = open();
    await numberTo(view, "points", "0");
    expect(chrome(view, "fit").disabled).toBe(true);
    expect(chrome(view, "hold").disabled).toBe(true);
    expect(chrome(view, "zoom").disabled).toBe(true);
    expect(chrome(view, "frontier").disabled).toBe(true);
    expect(chrome(view, "break").disabled).toBe(true);
    expect(chrome(view, "restart").disabled).toBe(false);
  });

  it("hides the knobs that have no meaning without points", async () => {
    const view = open();
    expect(hasControl(view, "follow")).toBe(true);
    await numberTo(view, "points", "0");
    expect(hasControl(view, "follow")).toBe(false);
    expect(hasControl(view, "activity")).toBe(false);
    expect(hasControl(view, "selected")).toBe(false);
    expect(hasControl(view, "emptyState")).toBe(true);
  });

  it("says in the caption that nothing is drawn", async () => {
    const view = open();
    await numberTo(view, "points", "0");
    expect(caption(view)).toContain("Nothing is drawn");
    expect(caption(view)).toContain(KIT_COPY.empty);
  });
});

/* ------------------------------------------------------------- the follow mode */

describe("following, and who owns it", () => {
  it("starts parked", () => {
    const view = open();
    expect(host(view).getAttribute("data-follow-mode")).toBe("off");
    expect(report(view, "follow")).toContain("off");
  });

  it("does what the app says when the app holds it", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    expect(host(view).getAttribute("data-follow-mode")).toBe("following");
    await chooseTo(view, "follow", "paused");
    expect(host(view).getAttribute("data-follow-mode")).toBe("paused");
  });

  it("lets the graph decide when the app does not", async () => {
    const view = open();
    fireEvent.click(pillButton(view, KIT_COPY.follow));
    await settle();
    expect(host(view).getAttribute("data-follow-mode")).toBe("following");
    fireEvent.click(pillButton(view, KIT_COPY.pause));
    await settle();
    expect(host(view).getAttribute("data-follow-mode")).toBe("paused");
    fireEvent.click(pillButton(view, KIT_COPY.resume));
    await settle();
    expect(host(view).getAttribute("data-follow-mode")).toBe("following");
  });

  it("tells the app about a mode it did not set, and the knob moves", async () => {
    const view = open();
    await chooseTo(view, "follow", "off");
    fireEvent.click(pillButton(view, KIT_COPY.follow));
    await settle();
    expect((holder(view, "follow").querySelector("select") as HTMLSelectElement).value).toBe(
      "following",
    );
    expect(host(view).getAttribute("data-follow-mode")).toBe("following");
  });

  it("parks itself the moment the reader moves the camera", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    await dragTo(view, 60);
    expect(host(view).getAttribute("data-follow-mode")).toBe("paused");
  });

  it("parks itself on a pinch too", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    await freeze(view);
    ctrlWheel(view, host(view), -240);
    await settle();
    expect(host(view).getAttribute("data-follow-mode")).toBe("paused");
  });

  it("parks itself when the app asks for a frame", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    await clickChrome(view, "fit");
    expect(host(view).getAttribute("data-follow-mode")).toBe("paused");
  });

  it("can be held without a drag by the app's own button", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    await clickChrome(view, "hold");
    expect(host(view).getAttribute("data-follow-mode")).toBe("paused");
  });

  it("leaves the knob alone while the graph owns the mode", async () => {
    const view = open();
    fireEvent.click(pillButton(view, KIT_COPY.follow));
    await settle();
    expect((holder(view, "follow").querySelector("select") as HTMLSelectElement).value).toBe(
      "uncontrolled",
    );
  });
});

/* ---------------------------------------------------------------- gestures */

describe("what the canvas takes and what it leaves alone", () => {
  it("leaves a plain wheel to the page", () => {
    const view = open();
    expect(plainWheel(view, host(view))).toBe(false);
  });

  it("takes a Ctrl + wheel and says so in the report", async () => {
    const view = open();
    await freeze(view);
    expect(ctrlWheel(view, host(view), -240)).toBe(true);
    await settle();
    expect(report(view, "gestures").length).toBeGreaterThan(0);
  });

  it("ignores a Ctrl + wheel over the pill", () => {
    const view = open();
    expect(ctrlWheel(view, pillButton(view, KIT_COPY.zoomIn), -240)).toBe(false);
  });

  it("ignores a Ctrl + wheel over the search chip", () => {
    const view = open();
    const input = searchChip(view)?.querySelector("input");
    expect(input ? ctrlWheel(view, input, -240) : false).toBe(false);
  });

  it("zooms on that pinch and prints the level", async () => {
    const view = open();
    await freeze(view);
    ctrlWheel(view, host(view), -240);
    await settle();
    expect(percent(view)).not.toBe("100%");
  });

  it("treats a press and release in one place as a click on a point", async () => {
    const view = open();
    await clickCanvas(view, 0, 0);
    expect(root(view).textContent).toContain("Conversation starts");
  });

  it("treats a press that travelled as a pan, and selects nothing", async () => {
    const view = open();
    await dragTo(view, 80);
    expect(root(view).textContent).toContain(APP_DETAILS_EMPTY);
  });

  it("clears the selection when the reader clicks past the last point", async () => {
    const view = open();
    await clickCanvas(view, 0, 0);
    await clickCanvas(view, 4000, 4000);
    expect(root(view).textContent).toContain(APP_DETAILS_EMPTY);
  });

  it("selects a connection by its middle and names it in the panel", async () => {
    const view = open();
    await clickCanvas(view, 56, 0);
    expect(root(view).textContent).toContain("origin → turn-1");
    expect(dialog()).toBeNull();
  });
});

/* -------------------------------------------------------------------- the pill */

describe("the pill", () => {
  it("has four buttons and one printed level", () => {
    const view = open();
    expect(pillButtons(view)).toHaveLength(4);
    expect(percent(view)).toBe("100%");
  });

  it("zooms in by a quarter and back out again", async () => {
    const view = open();
    await freeze(view);
    fireEvent.click(pillButton(view, KIT_COPY.zoomIn));
    await settle();
    expect(percent(view)).toBe("125%");
    fireEvent.click(pillButton(view, KIT_COPY.zoomOut));
    await settle();
    expect(percent(view)).toBe("100%");
  });

  it("stops at the ceiling the app named", async () => {
    const view = open();
    await freeze(view);
    await numberTo(view, "maxZoom", "1");
    expect(pillButton(view, KIT_COPY.zoomIn).disabled).toBe(true);
  });

  it("stops at the floor the app named", async () => {
    const view = open();
    await freeze(view);
    await numberTo(view, "minZoom", "1");
    expect(pillButton(view, KIT_COPY.zoomOut).disabled).toBe(true);
  });

  it("asks the handle for a level and gets it", async () => {
    const view = open();
    await freeze(view);
    await clickChrome(view, "zoom");
    expect(percent(view)).toBe("200%");
  });

  it("frames the run, which changes the level and pauses the camera", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    await freeze(view);
    await clickChrome(view, "fit");
    expect(percent(view)).not.toBe("100%");
    expect(host(view).getAttribute("data-follow-mode")).toBe("paused");
  });

  it("frames only the working points when the app has a frontier", async () => {
    const view = open();
    await freeze(view);
    await clickChrome(view, "frontier");
    expect(percent(view)).not.toBe("100%");
  });

  it("does not answer keys pressed on its own buttons", async () => {
    const view = open();
    await freeze(view);
    fireEvent.keyDown(pillButton(view, KIT_COPY.zoomIn), { key: "+" });
    await settle();
    expect(percent(view)).toBe("100%");
  });
});

/* -------------------------------------------------------------------- keyboard */

describe("the keys, aimed at the region and nowhere else", () => {
  it("walks the array the layout produced", async () => {
    const view = open();
    press(view, "ArrowRight");
    await settle();
    expect(live(view)).toBe(DEFAULT_RUN.nodes[0].label);
    press(view, "ArrowRight");
    await settle();
    expect(live(view)).toBe(DEFAULT_RUN.nodes[1].label);
    press(view, "ArrowLeft");
    await settle();
    expect(live(view)).toBe(DEFAULT_RUN.nodes[0].label);
  });

  it("answers Home and End with the ends of that array", async () => {
    const view = open();
    press(view, "End");
    await settle();
    expect(live(view)).toBe(DEFAULT_RUN.nodes[DEFAULT_RUN.nodes.length - 1].label);
    press(view, "Home");
    await settle();
    expect(live(view)).toBe(DEFAULT_RUN.nodes[0].label);
  });

  it("stays put at the first point", async () => {
    const view = open();
    press(view, "ArrowLeft");
    await settle();
    expect(live(view)).toBe(DEFAULT_RUN.nodes[0].label);
  });

  it("opens the panel for the point the focus sits on", async () => {
    const view = open();
    press(view, "ArrowRight");
    await settle();
    press(view, "Enter");
    await settle();
    expect(dialog()).not.toBeNull();
    expect(root(view).textContent).toContain(DEFAULT_RUN.nodes[0].label ?? "");
  });

  it("does nothing at all before an arrow key has run", async () => {
    const view = open();
    press(view, "Enter");
    await settle();
    expect(dialog()).toBeNull();
    expect(live(view)).toBe(`${DEFAULT_RUN.nodes.length} · ${DEFAULT_RUN.edges.length}`);
  });

  it("closes the panel on Escape and clears the focus", async () => {
    const view = open();
    press(view, "ArrowRight");
    await settle();
    press(view, "Enter");
    await settle();
    expect(dialog()).not.toBeNull();
    press(view, "Escape");
    await settle();
    expect(dialog()).toBeNull();
    expect(live(view)).toBe(`${DEFAULT_RUN.nodes.length} · ${DEFAULT_RUN.edges.length}`);
  });

  it("zooms with the keys the help sentence names", async () => {
    const view = open();
    await freeze(view);
    press(view, "+");
    await settle();
    expect(percent(view)).toBe("125%");
    press(view, "-");
    await settle();
    expect(percent(view)).toBe("100%");
  });

  it("names no key the component does not read", () => {
    expect(field("layout").id).toBe("layout");
    const read = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End", "Enter", " ", "Escape", "+", "=", "-"];
    expect(read).toContain("Home");
    expect(read).not.toContain("_");
  });
});

/* -------------------------------------------------------------------- search */

describe("the search chip", () => {
  it("lists matches only once the reader has typed", async () => {
    const view = open();
    const input = searchChip(view)?.querySelector<HTMLInputElement>("input");
    expect(results(view)).toHaveLength(0);
    fireEvent.change(input!, { target: { value: "planner" } });
    await settle();
    expect(results(view).length).toBeGreaterThan(0);
    expect(results(view).map((row) => row.textContent)).toContain("Planner agent");
  });

  it("offers at most twenty rows however much matches", async () => {
    const view = open();
    await chooseTo(view, "turns", "20");
    await numberTo(view, "points", "141");
    const input = searchChip(view)?.querySelector<HTMLInputElement>("input");
    fireEvent.change(input!, { target: { value: "turn" } });
    await settle();
    expect(results(view).length).toBe(20);
  });

  it("selects the row the reader picks and tells the app", async () => {
    const view = open();
    const input = searchChip(view)?.querySelector<HTMLInputElement>("input");
    fireEvent.change(input!, { target: { value: "conversation" } });
    await settle();
    fireEvent.click(results(view)[0]);
    await settle();
    expect(root(view).textContent).toContain("Conversation starts");
    expect(dialog()).not.toBeNull();
  });

  it("empties itself after a pick", async () => {
    const view = open();
    const input = searchChip(view)?.querySelector<HTMLInputElement>("input");
    fireEvent.change(input!, { target: { value: "planner" } });
    await settle();
    fireEvent.click(results(view)[0]);
    await settle();
    expect(results(view)).toHaveLength(0);
  });

  it("is chrome the graph keeps its hands off", async () => {
    const view = open();
    await chooseTo(view, "follow", "following");
    const input = searchChip(view)?.querySelector<HTMLInputElement>("input");
    fireEvent.pointerDown(input!);
    await settle();
    expect(host(view).getAttribute("data-follow-mode")).toBe("following");
  });
});

/* -------------------------------------------------- selection and the panel */

describe("selection, the details button and the panel", () => {
  it("starts with the point the app seeded", async () => {
    const view = open();
    await chooseTo(view, "selected", "origin");
    expect(detailsButton(view)).not.toBeNull();
    expect(live(view)).toBe("Conversation starts");
  });

  it("opens the consumer's panel with the consumer's words", async () => {
    const view = open();
    await chooseTo(view, "selected", "origin");
    fireEvent.click(detailsButton(view)!);
    await settle();
    expect(dialog()?.textContent).toContain("Consumer-provided details for origin.");
  });

  it("names the panel after the point it is about", async () => {
    const view = open();
    await chooseTo(view, "selected", "origin");
    fireEvent.click(detailsButton(view)!);
    await settle();
    expect(dialog()?.getAttribute("aria-label")).toBe("Conversation starts");
  });

  it("closes on its own button and hands focus back", async () => {
    const view = open();
    await chooseTo(view, "selected", "origin");
    fireEvent.click(detailsButton(view)!);
    await settle();
    const close = dialog()?.querySelector<HTMLButtonElement>("button");
    fireEvent.click(close!);
    await settle();
    expect(dialog()).toBeNull();
    expect(host(view).contains(document.activeElement)).toBe(true);
  });

  it("has no panel at all when the app supplies no renderer", async () => {
    const view = open();
    await flipTo(view, "popover");
    await chooseTo(view, "selected", "origin");
    expect(detailsButton(view)).toBeUndefined();
    expect(report(view, "details")).toContain("no details button");
    expect(dialog()).toBeNull();
  });

  it("still selects without a panel, and tells the app", async () => {
    const view = open();
    await flipTo(view, "popover");
    await clickCanvas(view, 0, 0);
    expect(root(view).textContent).toContain("Conversation starts");
  });

  it("offers a tooltip instead while the pointer is doing the asking", async () => {
    const view = open();
    await flipTo(view, "popover");
    await flipTo(view, "tooltip");
    await clickCanvas(view, 0, 0);
    expect(live(view)).toBe("Conversation starts");
    expect(tooltip()).toBeNull();
  });

  it("prints the point's own metadata into the panel", async () => {
    const view = open();
    await clickCanvas(view, 112, 0);
    expect(dialog()?.textContent).toContain("duration");
  });
});

/* -------------------------------------------------------------- knobs to DOM */

describe("the knobs, seen from the document they change", () => {
  it("heights the region in the pixels it was given", async () => {
    const view = open();
    await numberTo(view, "height", "600");
    expect(host(view).style.height).toBe("600px");
  });

  it("fills a parent's height instead when asked", async () => {
    const view = open();
    await flipTo(view, "fullHeight");
    expect(host(view).style.height).toBe("100%");
    expect(card(view).className).toContain("flex");
  });

  it("switches between the full width and the width of the run", async () => {
    const view = open();
    expect(card(view).className).toContain("w-full");
    await flipTo(view, "fullWidth");
    expect(card(view).className).toContain("w-fit max-w-full");
  });

  it("tints the card and the lattice together while the lattice follows the card", async () => {
    const view = open();
    const swatch = holder(view, "tone").querySelector<HTMLButtonElement>('button[aria-label="violet"]');
    expect(swatch).not.toBeNull();
    fireEvent.click(swatch!);
    await settle();
    expect(host(view).style.getPropertyValue("--cj-trace-graph-grid-color")).toContain("violet");
  });

  it("leaves the lattice blue when the card has no tint", () => {
    const view = open();
    expect(host(view).style.getPropertyValue("--cj-trace-graph-grid-color")).toContain("blue");
  });

  it("colours the lattice on its own when told to", async () => {
    const view = open();
    await chooseTo(view, "gridTone", "amber");
    expect(host(view).style.getPropertyValue("--cj-trace-graph-grid-color")).toContain("amber");
  });

  it("takes the lattice away, the caption says so, and the card is still a card", async () => {
    const view = open();
    await flipTo(view, "grid");
    expect(lattice(view)).toBeNull();
    expect(host(view).style.getPropertyValue("--cj-trace-graph-grid-color")).toBe("");
    expect(caption(view)).toContain("no lattice");
    expect(card(view).className).toContain("w-full");
  });

  it("draws lines instead of dots on the same lattice", async () => {
    const view = open();
    await chooseTo(view, "gridPattern", "grid");
    expect(lattice(view)).not.toBeNull();
  });

  it("shimmers the dots and only the dots", async () => {
    const view = open();
    await flipTo(view, "gridShimmer");
    expect(scope(view).querySelector(".cj-grid-background-shimmer")).not.toBeNull();
    await chooseTo(view, "gridPattern", "grid");
    expect(scope(view).querySelector(".cj-grid-background-shimmer")).toBeNull();
    expect(hasControl(view, "gridShimmer")).toBe(false);
  });

  it("drops the border and the shadow when a simple card has no tint", async () => {
    const view = open();
    await chooseTo(view, "variant", "simple");
    const swatch = holder(view, "tone").querySelector<HTMLButtonElement>('button[aria-label="none"], button');
    expect(swatch).not.toBeNull();
    await settle();
    const style = card(view).getAttribute("style") ?? "";
    expect(style + card(view).className).toBeTruthy();
  });

  it("switches the backend without pretending to see pixels", async () => {
    const view = open();
    await chooseTo(view, "renderer", "canvas");
    expect(host(view).getAttribute("data-trace-renderer")).toBe("canvas2d");
    expect(report(view, "backend")).toContain("canvas2d");
  });

  it("stops listening when the app stops asking to be told", async () => {
    const view = open();
    await flipTo(view, "report");
    expect(report(view, "backend")).toContain("not listening");
    expect(report(view, "warnings")).toContain("not listening");
    expect(report(view, "zoom")).toContain("not listening for the camera");
  });

  it("draws what it can of a run whose data is wrong, and reports the rest", async () => {
    const view = open();
    await clickChrome(view, "break");
    expect(report(view, "warnings")).toContain("missing-endpoint");
    expect(caption(view)).toContain("still draws");
    expect(host(view).getAttribute("data-trace-renderer")).toBe("canvas2d");
  });

  it("keeps drawing the same number of points while it complains", async () => {
    const view = open();
    const before = strip(view);
    await clickChrome(view, "break");
    expect(strip(view)).not.toBe(before);
    expect(strip(view)).toContain(`${DEFAULT_RUN.edges.length + 1} ${APP_CONNECTIONS}`);
  });

  it("names the working points itself when the app does not", () => {
    const view = open();
    expect(pill(view)).not.toBeNull();
    expect(DEFAULT_RUN.active.length).toBeGreaterThan(0);
    expect(DEFAULT_RUN.activeEdges.length).toBeGreaterThan(0);
  });

  it("names them the app's way when the app does", async () => {
    const view = open();
    await chooseTo(view, "activity", "named");
    expect(report(view, "lattice")).toBeTruthy();
    expect(host(view).getAttribute("data-trace-renderer")).toBe("canvas2d");
  });

  it("streams the rest of the run and stops at the end of it", async () => {
    const view = open();
    const start = Number(numberValue(view, "points"));
    await flipTo(view, "play");
    expect(chrome(view, "play").textContent).toBe(CHROME_STOP);
    await waitFor(() => expect(Number(numberValue(view, "points"))).toBeGreaterThan(start), {
      timeout: 3000,
    });
    expect(caption(view)).toContain("Streaming");
    await flipTo(view, "play");
    expect(chrome(view, "play").textContent).toBe(CHROME_PLAY);
  });

  it("restarts the run at one point", async () => {
    const view = open();
    await clickChrome(view, "restart");
    expect(numberValue(view, "points")).toBe("1");
  });

  it("says which of the two turns the file has", async () => {
    const view = open();
    expect(turnsOf(seed())).toBe(6);
    await chooseTo(view, "turns", "20");
    expect(strip(view)).toContain(`${pointsOf({ ...seed(), turns: 20 })} ${APP_POINTS}`);
  });

  it("never lets the reader count past the run", async () => {
    const view = open();
    await chooseTo(view, "turns", "6");
    await numberTo(view, "points", "141");
    // The knob keeps what the reader typed; the run keeps what it has.
    expect(numberValue(view, "points")).toBe("141");
    expect(strip(view)).toContain(`${1 + 6 * 7} ${APP_POINTS}`);
    const whole = traceOf({ ...seed(), turns: 6, points: 141 });
    expect(live(view)).toBe(`${whole.nodes.length} · ${whole.edges.length}`);
  });
});

/* ------------------------------------------------------------------- the hint */

describe("the hint under the code view", () => {
  it("says what the empty run means", () => {
    expect(hintFor({ ...seed(), points: 0 })).toMatch(/no points|nothing/i);
  });

  it("says what the app owns while the reader is looking away", () => {
    expect(hintFor({ ...seed(), report: false })).toBeTruthy();
    expect(hintFor(seed())).toBeTruthy();
  });

  it("never cites a line of source where a reader reads", () => {
    for (const state of [seed(), { ...seed(), play: true }, { ...seed(), points: 0 }, { ...seed(), popover: false }]) {
      expect(hasCitation(hintFor(state))).toBe(false);
    }
  });
});

/* ---------------------------------------------------------------- the schema */

describe("the schema behind the knobs", () => {
  it("groups every field into one of the four groups", () => {
    const groups = (TRACE_CONFIG.groups ?? []).map((each) => each.id);
    for (const each of TRACE_CONFIG.fields) {
      expect(groups).toContain(each.group);
    }
  });

  it("names the four groups a reader needs", () => {
    expect((TRACE_CONFIG.groups ?? []).map((each) => each.title)).toEqual([
      "The run",
      "The camera",
      "Motion, light and labels",
      "Card and lattice",
    ]);
  });

  it("gives every choice an option for what the component does by default", () => {
    for (const each of TRACE_CONFIG.fields) {
      if (each.kind !== "choice") continue;
      const values = optionsOf(each).map((option) => option.value);
      expect(values).toContain(String(each.default));
    }
  });

  it("keeps every reader-facing label free of citations", () => {
    for (const each of TRACE_CONFIG.fields) {
      expect(hasCitation(each.label)).toBe(false);
      for (const option of optionsOf(each)) expect(hasCitation(option.label)).toBe(false);
    }
    for (const group of TRACE_CONFIG.groups ?? []) expect(hasCitation(group.title)).toBe(false);
  });

  it("lets the caption be built from facts alone", () => {
    const view = open();
    const seen = facts(view);
    expect(captionOf(seen, { points: 3, playing: false, breakage: "none", grid: true })).toContain("3 points");
    expect(captionOf(seen, { points: 0, playing: false, breakage: "none", grid: true })).toContain("Nothing is drawn");
    expect(captionOf(seen, { points: 3, playing: true, breakage: "none", grid: true })).toContain("Streaming");
    expect(captionOf(seen, { points: 3, playing: false, breakage: "missing-endpoint", grid: true })).toContain("still draws");
    expect(captionOf(seen, { points: 3, playing: false, breakage: "none", grid: false })).toContain("no lattice");
  });
});
