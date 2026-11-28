import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { VariablePickerPlayground } from "./VariablePickerPlayground";
import VariablePickerPage from "./VariablePickerPage";
import { variablePickerConfig } from "./variablePickerPlayground";
import {
  CARD_ATTR,
  CARD_REPORT,
  DEAD_WORD,
  DESCRIPTION_WORD,
  HEADER_REPORT,
  MASK,
  NAME_WORD,
  PICKER,
  ROWS_REPORT,
  SEARCH_REPORT,
  STAGE_CLASS,
  TABS_REPORT,
  variableCaption,
} from "./variablePickerFixture";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";

/**
 * The stage is this page's claim about what the card does to the document, so every test
 * below asks the DOM instead of the props: whether the card is a portal, whether a row is
 * an option, how many tabs are tab stops, which key a keystroke moved, what the badges
 * were counting after a search, and how many times the two callbacks the caller supplies
 * actually fired.
 *
 * Four things could not be read off a prop list and are why this file exists: the rows are
 * plain buttons in a tab panel with no listbox anywhere; the tab badges count the filtered
 * set and disappear at zero rather than printing `0`; the secret is masked inside the
 * component while `missing` is the only thing painted in colour; and `Escape` is answered
 * by the search box first, so the card closes on the second press — and on neither without
 * `onClose`.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<VariablePickerPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The card itself — the element Panel renders inside the stage's marker div. */
const card = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[${CARD_ATTR}] > *`);
  if (!node) throw new Error("the stage renders no card");
  return node;
};

const report = (view: View, which: string): string => {
  const node = stage(view).querySelector<HTMLElement>(
    `[data-report="${which}"]`,
  );
  if (!node) throw new Error(`no ${which} report`);
  return node.textContent ?? "";
};

const caption = (view: View): string => {
  const node = stage(view).querySelector<HTMLElement>("[data-stage-caption]");
  return node?.textContent ?? "";
};

const chosen = (view: View): string => {
  const node = stage(view).querySelector<HTMLElement>("[data-chosen]");
  return (node?.textContent ?? "").trim();
};

const box = (view: View): HTMLInputElement => {
  const node = card(view).querySelector<HTMLInputElement>('input[type="text"]');
  if (!node) throw new Error("the card holds no search box");
  return node;
};

const bar = (view: View): HTMLElement => box(view).parentElement as HTMLElement;

const tabs = (view: View): HTMLElement[] =>
  Array.from(card(view).querySelectorAll<HTMLElement>('[role="tab"]'));

const panels = (view: View): HTMLElement[] =>
  Array.from(card(view).querySelectorAll<HTMLElement>('[role="tabpanel"]'));

const openPanel = (view: View): HTMLElement => {
  const node = panels(view).find((each) => !each.hasAttribute("hidden"));
  if (!node) throw new Error("no panel is open");
  return node;
};

const rows = (view: View): HTMLElement[] =>
  Array.from(openPanel(view).querySelectorAll<HTMLElement>('button[type="button"]'));

const row = (view: View, label: string): HTMLElement => {
  const node = rows(view).find((each) => (each.textContent ?? "").includes(label));
  if (!node) throw new Error(`no row for "${label}"`);
  return node;
};

const clickTab = (view: View, label: string): void => {
  const node = tabs(view).find((tab) =>
    (tab.querySelector("span.truncate")?.textContent ?? "").includes(label),
  );
  if (!node) throw new Error(`no tab named "${label}"`);
  fireEvent.click(node);
};

const press = (node: HTMLElement, key: string): void => {
  fireEvent.keyDown(node, { key });
};

/** Let the search bar's own debounce land, then ask the stage to read again. */
/**
 * Wait until the card itself has the term: the search bar hands it to the picker through
 * its own debounced callback, and until that lands the badges, the rows and the card's
 * Escape handler are all still reading the previous query.
 */
const settled = async (view: View, wanted: string): Promise<void> => {
  await waitFor(
    () => {
      expect(report(view, TABS_REPORT)).toContain(wanted);
    },
    { timeout: 2000 },
  );
};

// ── The controls, driven by the label the config gives them. ────────────────────────

const labelOf = (id: string): string => {
  const field = variablePickerConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const control = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const seen: HTMLElement[] = [];
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const holder = node.parentElement;
    if (holder) seen.push(holder);
  }
  const node =
    seen.find((each) => each.querySelector(CONTROL_ROW)) ?? seen[0];
  if (!node) throw new Error(`no control labelled "${label}"`);
  return node;
};

const suits = (node: HTMLElement, wanted: string): boolean => {
  const text = (node.textContent ?? "").trim().toLowerCase();
  const wanted_ = wanted.toLowerCase();
  return (
    text === wanted_ ||
    text.startsWith(`${wanted_} —`) ||
    node.getAttribute("aria-label")?.toLowerCase() === wanted_ ||
    node.getAttribute("title")?.toLowerCase() === wanted_
  );
};

const choose = (view: View, id: string, wanted: string): void => {
  const node = control(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === wanted || suits(each, wanted),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const btn = Array.from(node.querySelectorAll("button")).find((each) =>
    suits(each, wanted),
  );
  if (!btn) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(btn);
};

const flip = (view: View, id: string): void => {
  const node = control(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = control(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

const swatch = (view: View, id: string, tone: string): void => {
  const node = Array.from(control(view, id).querySelectorAll("button")).find(
    (each) =>
      each.getAttribute("aria-label")?.toLowerCase() === tone.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === tone.toLowerCase(),
  );
  if (!node) throw new Error(`no ${tone} swatch under "${id}"`);
  fireEvent.click(node);
};

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of variablePickerConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

// ── At rest ─────────────────────────────────────────────────────────────────────────

describe("the card at rest", () => {
  it("is a section the page rendered, not a portalled dialog", () => {
    const view = open();
    const node = card(view);
    expect(node.tagName).toBe("SECTION");
    expect(node.getAttribute("role") === null).toBe(true);
    expect(node.getAttribute("aria-modal") === null).toBe(true);
    // Still in the stage, so nothing escaped to document.body.
    expect(node.closest(`[data-stage="${STAGE_CLASS}"]`) !== null).toBe(true);
    expect(node.getAttribute("data-variant")).toBe("elevated");
    expect(node.getAttribute("data-tone")).toBe("none");
    expect(node.getAttribute("class")).toContain("rounded-2xl");
  });

  it("has the header the kit names, plus the close button onClose arms", () => {
    const view = open();
    const heading = card(view).querySelector("h3");
    expect(heading?.textContent).toBe(PICKER.title);
    const close = card(view).querySelector('button[aria-label="Close"]');
    expect(close === null).toBe(false);
    expect(report(view, HEADER_REPORT)).toContain("onClose is wired");
  });

  it("gives the search box nothing but a placeholder to be read by", () => {
    const view = open();
    const input = box(view);
    expect(input.getAttribute("type")).toBe("text");
    expect(input.getAttribute("placeholder")).toBe(PICKER.searchPlaceholder);
    expect(input.getAttribute("aria-label") === null).toBe(true);
    expect(input.getAttribute("role") === null).toBe(true);
    expect(report(view, SEARCH_REPORT)).toContain("no name of its own");
  });

  it("builds one tab per group and counts what is showing", () => {
    const view = open();
    expect(tabs(view)).toHaveLength(3);
    expect(report(view, TABS_REPORT)).toContain("Environment 3, Secrets 2, Runtime 2");
    const stops = tabs(view).filter((tab) => tab.getAttribute("tabindex") === "0");
    expect(stops).toHaveLength(1);
    expect(stops[0].getAttribute("aria-selected")).toBe("true");
  });

  it("keeps every group's panel in the document, hiding the ones not on", () => {
    const view = open();
    expect(panels(view)).toHaveLength(3);
    expect(panels(view).filter((panel) => panel.hasAttribute("hidden"))).toHaveLength(2);
    expect(openPanel(view).getAttribute("aria-labelledby")).toBe("tab-app");
  });

  it("paints the rows as buttons, three of them, with the values the caller resolved", () => {
    const view = open();
    expect(rows(view)).toHaveLength(3);
    for (const each of rows(view)) {
      expect(each.tagName).toBe("BUTTON");
      expect(each.getAttribute("type")).toBe("button");
      expect(each.getAttribute("role") === null).toBe(true);
      expect(each.getAttribute("aria-selected") === null).toBe(true);
    }
    expect(card(view).querySelector('[role="listbox"]') === null).toBe(true);
    expect(report(view, ROWS_REPORT)).toContain("no listbox");
    expect(report(view, ROWS_REPORT)).toContain("“Region” prints eu-west-1");
  });

  it("masks a secret and paints an unanswered variable in rose", () => {
    const view = open();
    clickTab(view, "Secrets");
    const masked = row(view, "API key").querySelector("span > span[class*='font-mono']");
    expect(masked?.textContent).toBe(MASK);
    expect(masked?.getAttribute("class")).not.toContain("rose");
    const missing = row(view, "Webhook secret").querySelector(
      "span > span[class*='font-mono']",
    );
    expect(missing?.getAttribute("class")).toContain("text-rose-500");
  });

  it("hands the whole variable to onSelect and says so in both places", () => {
    const view = open();
    expect(chosen(view)).toBe("Nothing chosen yet");
    fireEvent.click(row(view, "Region"));
    expect(chosen(view)).toBe("{{ var::app::REGION }}");
    expect(report(view, ROWS_REPORT)).toContain(
      "onSelect last reported {{ var::app::REGION }}",
    );
  });

  it("reports five things, each of them read off this document", () => {
    const view = open();
    for (const which of [CARD_REPORT, HEADER_REPORT, SEARCH_REPORT, TABS_REPORT, ROWS_REPORT]) {
      const text = report(view, which);
      expect(text.length, `${which} is empty`).toBeGreaterThan(30);
      expect(text).not.toMatch(/undefined|NaN|\[object/);
    }
    expect(report(view, CARD_REPORT)).toContain("not a portal");
  });

  it("says under the card what the controls were set to", () => {
    const view = open();
    expect(caption(view)).toBe(variableCaption(seeds()).join(" "));
  });
});

// ── The search box ──────────────────────────────────────────────────────────────────

describe("the search box", () => {
  it("filters the rows and the badges with whatever the reader types", async () => {
    const view = open();
    fireEvent.change(box(view), { target: { value: DEAD_WORD } });
    await waitFor(
      () => {
        expect(report(view, TABS_REPORT)).toContain("no badge");
      },
      { timeout: 2000 },
    );
    expect(rows(view)).toHaveLength(0);
    expect(report(view, ROWS_REPORT)).toContain(
      `${PICKER.noMatches.replace("{term}", DEAD_WORD)}`,
    );
    expect(report(view, ROWS_REPORT)).toContain("when a search runs dry");
  });

  it("matches the description, not just the name the reader can see", async () => {
    const view = open();
    clickTab(view, "Secrets");
    fireEvent.change(box(view), { target: { value: DESCRIPTION_WORD } });
    await waitFor(() => expect(rows(view)).toHaveLength(1), { timeout: 2000 });
    expect(row(view, "API key") !== null).toBe(true);
  });

  it("matches on the name, which no row prints", async () => {
    const view = open();
    clickTab(view, "Runtime");
    fireEvent.change(box(view), { target: { value: NAME_WORD } });
    await waitFor(() => expect(report(view, TABS_REPORT)).toContain("Runtime 1"), {
      timeout: 2000,
    });
    expect(rows(view)).toHaveLength(1);
  });

  it("offers a clear button only while the box holds text", () => {
    const view = open();
    const clear = () =>
      card(view).querySelector('button[aria-label="Clear search"]');
    expect(clear() === null).toBe(true);
    fireEvent.change(box(view), { target: { value: "region" } });
    fireEvent.keyDown(box(view), { key: "Shift" });
    expect(clear() === null).toBe(false);
    expect(report(view, SEARCH_REPORT)).toContain("Clear search");
    fireEvent.click(clear() as HTMLElement);
    expect(box(view).value).toBe("");
  });

  it("is what the reader types into, not what the initialSearch control writes", async () => {
    const view = open();
    write(view, "initialSearch", "region");
    // The word is a mount-time seed: the stage remounts the card with it, which is what
    // a page does when it opens the card on a half-typed word.
    await waitFor(() => expect(box(view).value).toBe("region"), { timeout: 2000 });
    expect(report(view, SEARCH_REPORT)).toContain("it holds “region”");
    await waitFor(() => expect(report(view, TABS_REPORT)).toContain("Environment 1"), {
      timeout: 2000,
    });
  });

  it("rings and borders itself in the hue the tone control picks", () => {
    const view = open();
    expect(bar(view).getAttribute("class")).toContain("focus-within:ring-blue-400/60");
    swatch(view, "tone", "amber");
    const classes = bar(view).getAttribute("class") ?? "";
    expect(classes).toContain("focus-within:border-amber-400");
    expect(classes).toContain("focus-within:ring-amber-400/60");
  });

  it("tints itself without touching the card it sits in", () => {
    const view = open();
    swatch(view, "inputFillTone", "emerald");
    expect(bar(view).getAttribute("class")).toContain("bg-emerald-50");
    const cardClasses = card(view).getAttribute("class") ?? "";
    expect(cardClasses).toContain("bg-white");
    expect(cardClasses).not.toContain("emerald");
  });

  it("takes the glass treatment when the card it lives in is glass", () => {
    const view = open();
    expect(bar(view).getAttribute("class")).not.toContain("backdrop-blur");
    choose(view, "variant", "glass");
    expect(card(view).getAttribute("class")).toContain("backdrop-blur-xl");
    expect(bar(view).getAttribute("class")).toContain("backdrop-blur-md");
  });

  it("scales with `size` while the rows and tabs keep their own", () => {
    const view = open();
    const before = rows(view)[0].getAttribute("class") ?? "";
    choose(view, "size", "lg");
    expect(bar(view).getAttribute("class")).toContain("px-4");
    expect(box(view).getAttribute("class")).toContain("text-base");
    expect(rows(view)[0].getAttribute("class")).toBe(before);
  });
});

// ── Escape ────────────────────────────────────────────────────────────────────────────

describe("the Escape ladder", () => {
  it("closes on the first press while the box is empty", async () => {
    const view = open();
    press(box(view), "Escape");
    await waitFor(() => expect(report(view, HEADER_REPORT)).toContain("used once"), {
      timeout: 2000,
    });
  });

  it("lets the box have the key first, and only closes on the second press", async () => {
    const view = open();
    fireEvent.change(box(view), { target: { value: "region" } });
    // Wait for the search bar's own debounced callback: until it lands the card has not
    // been told the box holds anything, and it would close one press early.
    await settled(view, "Environment 1");
    // The first press belongs to the box: it empties it and the card never hears about it.
    press(box(view), "Escape");
    expect(box(view).value).toBe("");
    expect(report(view, HEADER_REPORT)).not.toContain("used");
    // The second finds the box empty, which is the card's own cue to ask to close.
    press(box(view), "Escape");
    await waitFor(() => expect(report(view, HEADER_REPORT)).toContain("used once"), {
      timeout: 2000,
    });
  });

  it("answers nothing at all once onClose is unwired", () => {
    const view = open();
    flip(view, "closable");
    expect(card(view).querySelector('button[aria-label="Close"]') === null).toBe(true);
    expect(report(view, HEADER_REPORT)).toContain("no close button at all");
    press(box(view), "Escape");
    press(box(view), "Escape");
    expect(report(view, HEADER_REPORT)).not.toContain("used");
  });
});

// ── The tab strip ───────────────────────────────────────────────────────────────────

describe("the tab strip", () => {
  it("moves the selection and the open panel together on a click", () => {
    const view = open();
    clickTab(view, "Secrets");
    expect(openPanel(view).getAttribute("aria-labelledby")).toBe("tab-secrets");
    expect(rows(view)).toHaveLength(2);
    expect(tabs(view).filter((tab) => tab.getAttribute("aria-selected") === "true")).toHaveLength(1);
  });

  it("walks the tabs with the arrows the kit's Tabs reads", async () => {
    const view = open();
    press(tabs(view)[0], "ArrowRight");
    await waitFor(() => expect(report(view, TABS_REPORT)).toContain('on “Secrets”'), {
      timeout: 2000,
    });
    press(card(view).querySelector('[role="tab"][aria-selected="true"]') as HTMLElement, "ArrowLeft");
    await waitFor(() => expect(report(view, TABS_REPORT)).toContain('on “Environment”'), {
      timeout: 2000,
    });
  });

  it("jumps to either end with Home and End", async () => {
    const view = open();
    press(tabs(view)[0], "End");
    await waitFor(() => expect(rows(view)[0]?.textContent).toContain("Port"), {
      timeout: 2000,
    });
    press(card(view).querySelector('[role="tab"][aria-selected="true"]') as HTMLElement, "Home");
    await waitFor(() => expect(rows(view)[0]?.textContent).toContain("Region"), {
      timeout: 2000,
    });
  });

  it("wraps from the last tab to the first", async () => {
    const view = open();
    press(tabs(view)[0], "End");
    await waitFor(() => expect(report(view, TABS_REPORT)).toContain('on “Runtime”'), {
      timeout: 2000,
    });
    press(card(view).querySelector('[role="tab"][aria-selected="true"]') as HTMLElement, "ArrowRight");
    await waitFor(() => expect(report(view, TABS_REPORT)).toContain('on “Environment”'), {
      timeout: 2000,
    });
  });

  it("drops a badge rather than printing 0 when a search empties a group", async () => {
    const view = open();
    expect(report(view, TABS_REPORT)).toContain("Secrets 2");
    fireEvent.change(box(view), { target: { value: DESCRIPTION_WORD } });
    await settled(view, "Secrets 1");
    expect(report(view, TABS_REPORT)).toContain("Environment — no badge");
  });
});

// ── The rows ────────────────────────────────────────────────────────────────────────

describe("a row", () => {
  it("carries its token in the badge a row is built around", () => {
    const view = open();
    const badge = row(view, "Region").querySelector("span[title]");
    expect(badge?.getAttribute("title")).toBe("{{ var::app::REGION }}");
    expect(badge?.textContent).toContain("VAR:REGION");
  });

  it("keeps the token badge blue whatever hue the controls are set to", () => {
    const view = open();
    swatch(view, "tone", "amber");
    swatch(view, "optionHoverTone", "amber");
    const badge = row(view, "Region").querySelector("span[title]");
    const classes = badge?.getAttribute("class") ?? "";
    expect(classes).toContain("blue");
    expect(classes).not.toContain("amber");
    expect(report(view, ROWS_REPORT)).toContain("fallback blue pill");
  });

  it("washes neutral until optionHoverTone overrules the blend", () => {
    const view = open();
    expect(rows(view)[0].getAttribute("class")).toContain("hover:bg-neutral-900/5");
    choose(view, "optionHoverTone", "selected");
    expect(rows(view)[0].getAttribute("class")).toContain("hover:bg-violet-500/15");
    expect(report(view, ROWS_REPORT)).toContain("overrules the list doctrine");
    swatch(view, "optionHoverTone", "amber");
    expect(rows(view)[0].getAttribute("class")).toContain("hover:bg-amber-500/15");
  });

  it("is ringed by the hue its group wears, not the picker's", () => {
    const view = open();
    expect(rows(view)[0].getAttribute("class")).toContain("focus-visible:ring-violet-400");
    clickTab(view, "Runtime");
    expect(rows(view)[0].getAttribute("class")).toContain("focus-visible:ring-blue-400");
    swatch(view, "tone", "amber");
    clickTab(view, "Environment");
    expect(rows(view)[0].getAttribute("class")).toContain("focus-visible:ring-violet-400");
    clickTab(view, "Runtime");
    expect(rows(view)[0].getAttribute("class")).toContain("focus-visible:ring-amber-400");
  });

  it("prints no value at all when the page hands over no resolver", () => {
    const view = open();
    flip(view, "resolve");
    for (const each of rows(view)) {
      expect(each.querySelector("span > span[class*='font-mono']") === null).toBe(true);
    }
    expect(report(view, ROWS_REPORT)).toContain("prints no value at all, because resolve was not passed");
    expect(caption(view)).toContain("no resolve, so a row shows its label");
  });

  it("follows the tab that was handed a tone, and the picker when it was not", () => {
    const view = open();
    // The violet group's rows are violet-ringed; the toneless Runtime group inherits the
    // picker's tone. Same component, two hues, decided entirely by `groups`.
    expect(report(view, ROWS_REPORT)).toContain("the hue its group wears");
  });
});

// ── What the card was handed ──────────────────────────────────────────────────────────

describe("what the card was handed", () => {
  it("builds one tab per group and nothing at all for none", () => {
    const view = open();
    choose(view, "shape", "one");
    expect(tabs(view)).toHaveLength(1);
    expect(report(view, TABS_REPORT)).toContain("tablist of 1 tab");

    choose(view, "shape", "none");
    expect(tabs(view)).toHaveLength(0);
    expect(panels(view)).toHaveLength(0);
    expect(report(view, TABS_REPORT)).toContain(PICKER.noVariables);
    // The card is the same furniture either way: header, box and all.
    expect(box(view) !== null).toBe(true);
    expect(report(view, SEARCH_REPORT)).toContain("even with nothing to filter");
  });

  it("keeps a tab for a group that was handed nothing", () => {
    const view = open();
    choose(view, "shape", "blank");
    expect(tabs(view)).toHaveLength(1);
    expect(rows(view)).toHaveLength(0);
    expect(report(view, ROWS_REPORT)).toContain("No drafts variables.");
    expect(report(view, ROWS_REPORT)).toContain("for a group that was handed nothing");
    expect(caption(view)).toContain("the one group holds no variables");
  });
});

// ── The card's own surface ────────────────────────────────────────────────────────────

describe("the card's own surface", () => {
  it("tints itself through panelTone and says so in the data Panel paints", () => {
    const view = open();
    choose(view, "panelTone", "rose");
    expect(card(view).getAttribute("data-tone")).toBe("rose");
    expect(report(view, CARD_REPORT)).toContain("panelTone rose tints the card itself");
  });

  it("resolves the corner token rather than pasting it", () => {
    const view = open();
    choose(view, "corner", "rounded-md");
    // The scale is indirect on purpose: `rounded-md` is what a caller writes and
    // `rounded-2xl` is what the card wears.
    expect(card(view).getAttribute("class")).toContain("rounded-2xl");
    expect(report(view, CARD_REPORT)).toContain("corner rounded-md resolves to rounded-2xl");
    choose(view, "corner", "none");
    expect(card(view).getAttribute("class")).toContain("rounded-none");
  });

  it("says out loud when raisedSurface is asked for", () => {
    const view = open();
    expect(report(view, CARD_REPORT)).not.toContain("raisedSurface");
    flip(view, "raisedSurface");
    expect(report(view, CARD_REPORT)).toContain("raisedSurface forces at least the first");
  });

  it("reaches the card and nowhere else with className", () => {
    const view = open();
    write(view, "className", "mt-4");
    expect(card(view).getAttribute("class")).toContain("mt-4");
    expect(card(view).querySelector("h3")?.getAttribute("class")).not.toContain("mt-4");
    expect(box(view).getAttribute("class")).not.toContain("mt-4");
    expect(report(view, CARD_REPORT)).toContain("the only place className reaches");
  });

  it("writes the caller's words into the header when title is set", () => {
    const view = open();
    write(view, "title", "Pick one");
    expect(card(view).querySelector("h3")?.textContent).toBe("Pick one");
    expect(report(view, HEADER_REPORT)).toContain("the caller’s own words");
    expect(caption(view)).toContain("the header says “Pick one”");
  });
});

// ── The page around the stage ─────────────────────────────────────────────────────────

describe("the page", () => {
  it("closes with the four accessibility topics, in order", () => {
    const view = render(<VariablePickerPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(titles.slice(-4)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Contrast",
      "Internationalization",
    ]);
    view.unmount();
  });

  it("claims only the keys the three handlers actually read", () => {
    const view = render(<VariablePickerPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter(
        (table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key",
      )
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys).toEqual([
      "Escape",
      "Enter",
      "ArrowRight",
      "ArrowDown",
      "ArrowLeft",
      "ArrowUp",
      "Home",
      "End",
    ]);
    for (const absent of ["Space", "Tab", "Backspace", "PageUp", "PageDown"]) {
      expect(keys.join(" "), `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print, and the pair the page must supply", () => {
    const view = render(<VariablePickerPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of variablePickerConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(documented, `${field.prop} is undocumented`).toContain(String(field.prop));
    }
    for (const required of ["groups", "onSelect", "onClose", "resolve", "SmartVariableGroup"]) {
      expect(documented).toContain(required);
    }
    view.unmount();
  });
});
