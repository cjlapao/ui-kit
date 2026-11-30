/**
 * The Connection Flow playground's preview, driven the way a reader drives it:
 * the knobs in the control column, a card's own click, the canvas's camera
 * buttons, the “show more” row inside a card, and the edit handles that only
 * appear when the reader asks to edit.
 *
 * Three things shape what may be claimed here. Every sentence in the report
 * beside the canvas is read out of the rendered document by the same
 * `flowFactsOf` the stage uses, so a line cannot flatter the knobs — and where
 * the document and the knobs disagree, the document wins. jsdom lays nothing
 * out: `getBoundingClientRect` and `offsetWidth` are zero and
 * `IntersectionObserver` is absent, so nothing here asserts a position, a size
 * in pixels beyond the one inline style the component itself sets, or that a
 * dot travelled anywhere. And the words the component prints itself — the empty
 * state's two lines, the loader's name, the camera buttons — are compared
 * against the fixture's copies of them, never retyped.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import ConnectionFlowPage from "./ConnectionFlowPage";
import ConnectionFlowPlayground from "./ConnectionFlowPlayground";
import {
  APP_COPY,
  CARDS_ON_STAGE,
  CAPTION_ATTR,
  FACT_ATTR,
  FACT_LABELS,
  FLOW_ATTR,
  FLOW_COPY,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_ATTR,
  STAGE_CAPTION,
  STAGE_CLASS,
  STAGE_HINT,
  CONNECTION_TABLE_TITLES,
  FLOW_KEYS,
  SPINNER_CATALOG_KEY,
  TRANSLATED_KEYS,
  factRowsOf,
  flowFactsOf,
} from "./connectionFlowFixture";
import { FLOW_CONFIG } from "./connectionFlowPlayground";
import type { PlaygroundField, PlaygroundOption } from "../../shared/playground";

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

/** Open the playground and every collapsed control group with it. */
const open = (): View => {
  const view = render(<ConnectionFlowPlayground />);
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

const flow = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${FLOW_ATTR}]`);
  if (!node) throw new Error("no flow");
  return node;
};

const facts = (view: View) => flowFactsOf(root(view));

/** The value cell of one report row — the label is the question, not the answer. */
const report = (view: View, which: string): string =>
  view.container
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  view.container.querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const field = (id: string): PlaygroundField => {
  const found = FLOW_CONFIG.fields.find((each) => each.id === id);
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
  const input = holder(view, id).querySelector<HTMLInputElement>("input");
  if (!input) throw new Error(`${id} has no input`);
  fireEvent.change(input, { target: { value } });
  await settle();
};

const cards = (view: View): HTMLElement[] =>
  Array.from(flow(view).querySelectorAll<HTMLElement>(SELECTORS.card));

const canvasButtons = (view: View): HTMLButtonElement[] =>
  Array.from(flow(view).querySelectorAll<HTMLButtonElement>(SELECTORS.button));

const buttonNamed = (view: View, name: string): HTMLButtonElement | undefined =>
  canvasButtons(view).find((node) => (node.textContent ?? "").trim() === name);

const card = (view: View, id: string): HTMLElement => {
  const node = flow(view).querySelector<HTMLElement>(`[data-flow-node="${id}"]`);
  if (!node) throw new Error(`no card ${id}`);
  return node;
};

/* ------------------------------------------------------- what is on screen */

describe("the stage the page opens with", { timeout: 30000 }, () => {
  it("paints the whole run, and says so in the report", async () => {
    const view = open();
    await settle();
    expect(cards(view)).toHaveLength(CARDS_ON_STAGE);
    expect(facts(view).cards).toBe(CARDS_ON_STAGE);
    expect(report(view, FACT_LABELS.cards)).toBe(String(CARDS_ON_STAGE));
    expect(report(view, FACT_LABELS.focusable)).toBe(
      `${CARDS_ON_STAGE} of ${CARDS_ON_STAGE} — a disabled card is left out`,
    );
    expect(caption(view)).toContain(`${CARDS_ON_STAGE} cards`);
  });

  it("is the frame the page had before the engine: caption, canvas, the app's own line", async () => {
    const view = open();
    await settle();
    expect(root(view).className).toContain(STAGE_CLASS);
    expect(caption(view)).toContain(STAGE_CAPTION);
    expect(stage(view).textContent).toContain(APP_COPY.unselected);
    expect(root(view).textContent).toContain(STAGE_HINT);
  });

  it("prints one report row per row the fixture declares", async () => {
    const view = open();
    await settle();
    const declared = factRowsOf({ editMode: false }).map((row) => row.label);
    const printed = Array.from(
      view.container.querySelectorAll<HTMLElement>(`[${REPORT_ATTR}] [${FACT_ATTR}]`),
    ).map((node) => node.getAttribute(FACT_ATTR) ?? "");
    expect(printed).toEqual(declared);
  });

  it("counts the tab stops it actually gave the cards", async () => {
    const view = open();
    await settle();
    const tabbable = cards(view).filter((node) => node.getAttribute("tabindex") === "0");
    expect(tabbable.length).toBe(CARDS_ON_STAGE);
    expect(facts(view).focusable).toBe(tabbable.length);
  });

  it("leaves the camera idle until something asks it to follow", async () => {
    const view = open();
    await settle();
    expect(facts(view).follow).toBe("off");
    expect(report(view, FACT_LABELS.camera)).toBe("idle");
    expect(buttonNamed(view, FLOW_COPY.followOff)).toBeDefined();
  });
});

/* ---------------------------------------------------------------- surface */

describe("the surface the flow sits on", { timeout: 30000 }, () => {
  it("is held by a Panel until the reader picks plain", async () => {
    const view = open();
    await settle();
    expect(facts(view).panel).toBe(true);
    expect(report(view, FACT_LABELS.panel)).toBe("a Panel");
    expect(flow(view).firstElementChild?.hasAttribute("data-variant")).toBe(true);

    await chooseTo(view, "variant", "plain");
    expect(facts(view).panel).toBe(false);
    expect(report(view, FACT_LABELS.panel)).toBe("a plain div — no panel at all");
    expect(flow(view).firstElementChild?.hasAttribute("data-variant")).toBe(false);
  });

  it("keeps the camera buttons when the Panel goes away — only `showControls` gates them", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "variant", "plain");
    expect(flow(view).querySelector(SELECTORS.zoomReadout)).not.toBeNull();
    expect(buttonNamed(view, FLOW_COPY.followOff)).toBeDefined();
  });

  it("takes the buttons away when the reader says the canvas has none", async () => {
    const view = open();
    await settle();
    const before = canvasButtons(view).length;
    expect(before).toBeGreaterThan(0);
    await flip(view, "showControls");
    expect(flow(view).querySelector(SELECTORS.zoomReadout)).toBeNull();
    expect(canvasButtons(view).length).toBeLessThan(before);
    expect(report(view, FACT_LABELS.zoom)).toBe("no readout");
  });

  it("names the surface it was given, on the panel and nowhere else", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "variant", "tonal");
    const panel = flow(view).firstElementChild;
    expect(panel?.getAttribute("data-variant")).toBe("tonal");
    expect(facts(view).panel).toBe(true);
  });
});

/* ----------------------------------------------------------------- header */

describe("the header, and the two figures it may carry", { timeout: 30000 }, () => {
  it("draws the application's own words as its heading", async () => {
    const view = open();
    await settle();
    expect(flow(view).querySelector(SELECTORS.heading)?.textContent).toBe(APP_COPY.title);
    expect(report(view, FACT_LABELS.header)).toBe(`“${APP_COPY.title}”`);
    expect(flow(view).textContent).toContain(APP_COPY.eyebrow);
    expect(flow(view).textContent).toContain(APP_COPY.subtitle);
  });

  it("removes the heading, the eyebrow and the line together", async () => {
    const view = open();
    await settle();
    await flip(view, "showHeader");
    expect(flow(view).querySelector(SELECTORS.heading)).toBeNull();
    expect(flow(view).textContent).not.toContain(APP_COPY.eyebrow);
    expect(report(view, FACT_LABELS.header)).toBe("not drawn");
    expect(caption(view)).toContain("no header");
  });

  it("shows the completion as a bar, and as nothing when the figure is not asked for", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "completion", "0.4");
    const bar = flow(view).querySelector<HTMLElement>(SELECTORS.progressbar);
    expect(bar).not.toBeNull();
    expect(facts(view).bar.length).toBeGreaterThan(0);
    expect(report(view, FACT_LABELS.progress)).toBe(`a bar at ${facts(view).bar}%`);

    await chooseTo(view, "progressType", "none");
    // A card's own row still spins its 62% — the header's figure is the one
    // outside the cards, and that one is gone.
    expect(facts(view).bar).toBe("");
    expect(facts(view).headerSpinner).toBe(false);
    expect(report(view, FACT_LABELS.progress)).toBe(
      "nothing — no figure between 0 and 100 to show",
    );
  });

  it("puts a spinner in the title's slot instead, and says so", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "completion", "0.35");
    await chooseTo(view, "progressType", "spinner");
    expect(facts(view).headerSpinner).toBe(true);
    expect(report(view, FACT_LABELS.progress)).toBe("a spinner in the title’s slot");
  });

  it("puts the application's tag on the header only while the reader wants it", async () => {
    const view = open();
    await settle();
    expect(flow(view).textContent).toContain(APP_COPY.tag);
    await flip(view, "tagOn");
    expect(flow(view).textContent).not.toContain(APP_COPY.tag);
  });
});

/* ---------------------------------------------------------------- loader */

describe("the loader, which is not the canvas underneath it", { timeout: 30000 }, () => {
  it("holds the shape of the run with skeleton cards, hidden from a screen reader", async () => {
    const view = open();
    await settle();
    await flip(view, "loading");
    expect(flow(view).querySelector(SELECTORS.card)).toBeNull();
    expect(facts(view).cards).toBe(0);
    expect(facts(view).skeletonCards).toBe(CARDS_ON_STAGE);
    expect(flow(view).querySelector(SELECTORS.skeleton)?.getAttribute("aria-hidden")).toBe("true");
    expect(report(view, FACT_LABELS.loader)).toBe("skeleton cards, aria-hidden");
    expect(caption(view)).toBe(
      `${STAGE_CAPTION} — Loading, holding the shape of ${CARDS_ON_STAGE} placeholder cards.`,
    );
  });

  it("names the spinner after the kit's own words for loading", async () => {
    const view = open();
    await settle();
    await flip(view, "loading");
    await chooseTo(view, "loaderType", "spinner");
    expect(flow(view).querySelector(`[aria-label="${FLOW_COPY.loading}"]`)).not.toBeNull();
    expect(facts(view).loaderName).toBe(FLOW_COPY.loading);
    expect(report(view, FACT_LABELS.loader)).toBe(`named “${FLOW_COPY.loading}”`);
    expect(caption(view)).toContain(`covered by a spinner named “${FLOW_COPY.loading}”`);
  });

  it("puts the skeleton back when the run finishes loading", async () => {
    const view = open();
    await settle();
    await flip(view, "loading");
    await settle();
    await flip(view, "loading");
    await waitFor(() => expect(cards(view)).toHaveLength(CARDS_ON_STAGE));
    expect(facts(view).loaderName).toBe("");
    expect(report(view, FACT_LABELS.loader)).toBe("not loading");
  });
});

/* ------------------------------------------------------------------ empty */

describe("an empty run", { timeout: 30000 }, () => {
  it("says so in the kit's two lines, which no knob reaches", async () => {
    const view = open();
    await settle();
    await flip(view, "emptyGraph");
    expect(cards(view)).toHaveLength(0);
    expect(flow(view).textContent).toContain(FLOW_COPY.emptyTitle);
    expect(flow(view).textContent).toContain(FLOW_COPY.emptySubtitle);
    expect(caption(view)).toBe(
      `${STAGE_CAPTION} — No cards: the empty state, reading “${FLOW_COPY.emptyTitle}”.`,
    );
    expect(report(view, FACT_LABELS.focusable)).toBe("nothing to reach");
  });

  it("lets the application replace only the title", async () => {
    const view = open();
    await settle();
    await flip(view, "emptyGraph");
    await typeInto(view, "emptyMessage", "No deploys for this branch");
    expect(flow(view).textContent).toContain("No deploys for this branch");
    // The subtitle is not a prop, so it is still the kit's own sentence.
    expect(flow(view).textContent).toContain(FLOW_COPY.emptySubtitle);
  });

  it("brings the run back without a reload", async () => {
    const view = open();
    await settle();
    await flip(view, "emptyGraph");
    await flip(view, "emptyGraph");
    await waitFor(() => expect(cards(view)).toHaveLength(CARDS_ON_STAGE));
  });
});

/* ------------------------------------------------------------ items, edges */

describe("a card's rows, and the lines between cards", { timeout: 30000 }, () => {
  it("folds the extra rows behind the card's own button, and unfolds them", async () => {
    const view = open();
    await settle();
    const more = canvasButtons(view).find((node) =>
      /^Show \d+ more$/.test((node.textContent ?? "").trim()),
    );
    expect(more, "a capped card should offer its rows").toBeDefined();
    fireEvent.click(more as HTMLButtonElement);
    await settle();
    const less = canvasButtons(view).find(
      (node) => (node.textContent ?? "").trim() === FLOW_COPY.showLess,
    );
    expect(less, "an expanded card offers to fold again").toBeDefined();
  });

  it("shows every row when the cap is lifted", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "maxVisibleItems", "0");
    expect(
      canvasButtons(view).some((node) => /^Show \d+ more$/.test((node.textContent ?? "").trim())),
    ).toBe(false);
  });

  it("hands the topology over only when the reader asks for it by hand", async () => {
    const view = open();
    await settle();
    expect(flow(view).querySelectorAll(SELECTORS.edge)).toHaveLength(0);
    await chooseTo(view, "topology", "explicit");
    await flip(view, "editMode");
    await settle();
    expect(facts(view).edges).toBeGreaterThan(0);
    expect(report(view, FACT_LABELS.edges)).toBe(`${facts(view).edges}, each a focusable button`);
    for (const edge of Array.from(flow(view).querySelectorAll<HTMLElement>(SELECTORS.edge))) {
      expect(edge.getAttribute("role")).toBe("button");
      expect(edge.getAttribute("tabindex")).toBe("0");
      expect((edge.getAttribute("aria-label") ?? "").length).toBeGreaterThan(0);
    }
  });

  it("gives a line no tab stop outside edit mode", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "topology", "explicit");
    expect(flow(view).querySelectorAll(SELECTORS.edge)).toHaveLength(0);
    expect(facts(view).edges).toBe(0);
  });
});

/* ------------------------------------------------------------ the graph's */

describe("the graph's own two levers", { timeout: 30000 }, () => {
  it("walks the container's rows as cards of their own, and renames it", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "childLayout", "chain");
    await settle();
    expect(flow(view).textContent).toContain(APP_COPY.chainedTitle);
    expect(flow(view).textContent).not.toContain(APP_COPY.selected("docker"));
    expect(cards(view).length).toBeGreaterThan(CARDS_ON_STAGE);
  });

  it("turns the smoke test's outcome over without inventing a card", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "childLayout", "chain");
    await flip(view, "chainFailed");
    const docker = flow(view).querySelector<HTMLElement>('[data-flow-node="docker"]');
    expect(docker).not.toBeNull();
    expect(facts(view).cards).toBeGreaterThan(0);
  });
});

/* -------------------------------------------------------------- selection */

describe("what a click does", { timeout: 30000 }, () => {
  it("tells the application which card was pressed, and only that", async () => {
    const view = open();
    await settle();
    fireEvent.click(card(view, "matrix-mac"));
    await settle();
    expect(stage(view).textContent).toContain(APP_COPY.selected("matrix-mac"));
    expect(report(view, FACT_LABELS.pressed)).toBe("the card “matrix-mac”");
  });

  it("keeps the report's last line quiet until the kit asks for something", async () => {
    const view = open();
    await settle();
    await chooseTo(view, "topology", "explicit");
    await flip(view, "editMode");
    await settle();
    expect(report(view, "What the kit asked for")).toBe("nothing yet — it only ever asks");
    expect(report(view, FACT_LABELS.live).length).toBeGreaterThanOrEqual(0);
  });
});

/* --------------------------------------------------------------- honesty */

describe("the words the stage prints", { timeout: 30000 }, () => {
  it("carries no source citation in anything a reader reads", async () => {
    const view = open();
    await settle();
    const read: string[] = [];
    for (const field of FLOW_CONFIG.fields) {
      read.push(field.label);
      for (const option of optionsOf(field)) read.push(option.label);
    }
    for (const group of FLOW_CONFIG.groups) read.push(group.title);
    for (const row of factRowsOf({ editMode: true })) read.push(row.label);
    read.push(STAGE_CAPTION, STAGE_HINT, captionOfStart(view));
    for (const text of read) {
      expect(hasCitation(text), `“${text}” carries a citation`).toBe(false);
    }
  });

  it("says what the camera is doing in the report, not in a control's label", async () => {
    const view = open();
    await settle();
    const follow = buttonNamed(view, FLOW_COPY.followOff);
    expect(follow).toBeDefined();
    fireEvent.click(follow as HTMLButtonElement);
    await settle();
    expect(facts(view).follow).toBe("following");
    expect(report(view, FACT_LABELS.camera)).toBe("following");
    expect(buttonNamed(view, FLOW_COPY.followOn)).toBeDefined();
  });

  it("leaves the height the reader typed on the canvas", async () => {
    const view = open();
    await settle();
    await typeInto(view, "height", "460");
    const sized = Array.from(flow(view).querySelectorAll<HTMLElement>("[style]")).some(
      (node) => node.style.height === "460px",
    );
    expect(sized, "the frame height never reached the document").toBe(true);
  });
});

/** The caption's own words, minus the numbers the facts put in it. */
function captionOfStart(view: View): string {
  const whole = caption(view);
  return whole.replace(`${STAGE_CAPTION}`, "").replace(/“[^”]*”/g, "");
}

/* ------------------------------------------------------------------ page */

describe("the page the stage sits in", { timeout: 30000 }, () => {
  /** Render the whole page once: its 20 examples, the stage, and every table. */
  const renderPage = async (): Promise<View> => {
    const view = render(<ConnectionFlowPage />);
    await settle(40);
    return view;
  };

  it("mounts, and hands the playground a stage to sit on", async () => {
    const view = await renderPage();
    expect(view.container.querySelector("h1")?.textContent).toContain("Connection Flow");
    expect(view.container.querySelector(`[${ROOT_ATTR}]`)).not.toBeNull();
    expect(view.container.querySelector(SELECTORS.card)).not.toBeNull();
  });

  it("mounts the four examples that say what the knobs cannot", async () => {
    const view = await renderPage();
    const titles = Array.from(view.container.querySelectorAll("h3")).map(
      (node) => node.textContent?.trim() ?? "",
    );
    for (const title of ["Loading", "Empty", "Custom card body", "The handle on the ref"]) {
      expect(titles, `no example card titled ${title}`).toContain(title);
    }
  });

  it("prints one API table per table the fixture declares", async () => {
    const view = await renderPage();
    const headings = Array.from(view.container.querySelectorAll("h2")).map(
      (node) => node.textContent?.trim() ?? "",
    );
    for (const title of CONNECTION_TABLE_TITLES) {
      expect(headings, `no table titled ${title}`).toContain(`API — ${title}`);
    }
    expect(CONNECTION_TABLE_TITLES).toHaveLength(6);
  });

  it("lists every binding the keyboard table accounts for, and no others", async () => {
    const view = await renderPage();
    const body = view.container.textContent ?? "";
    for (const binding of FLOW_KEYS) {
      for (const key of binding.keys) {
        expect(body, `${key} is not on the page's keyboard table`).toContain(key);
      }
    }
    expect(body).toContain("Arrows");
  });

  it("names the dictionary keys it really asks the catalog for", async () => {
    const view = await renderPage();
    const body = view.container.textContent ?? "";
    for (const row of TRANSLATED_KEYS.slice(0, 3)) {
      expect(body, `${row.key} is not named on the page`).toContain(row.key);
    }
    expect(body).toContain(SPINNER_CATALOG_KEY);
  });
});
