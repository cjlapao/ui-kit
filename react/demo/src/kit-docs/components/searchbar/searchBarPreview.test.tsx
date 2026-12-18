import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { findDocComponent } from "../../registry";
import { SearchBarPlayground } from "./SearchBarPlayground";
import SearchBarPage, { KEYBOARD, SEARCH_BAR_PROPS } from "./SearchBarPage";
import toolbarCode from "./examples/Toolbar.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import glowIntensitiesCode from "./examples/GlowIntensities.tsx?raw";
import customGlowCode from "./examples/CustomGlow.tsx?raw";
import manualSearchCode from "./examples/ManualSearch.tsx?raw";
import inGlassPanelCode from "./examples/InGlassPanel.tsx?raw";
import loadingCode from "./examples/Loading.tsx?raw";
import {
  FIRED_REPORT,
  KIT_PLACEHOLDER,
  MESSAGES,
  NEVER_FIRED,
  PANEL_CLASS,
  PLACEHOLDER,
  STAGE_CLASS,
} from "./searchBarFixture";

/**
 * The stage is this page's claim: a real kit `SearchBar`, driven by the same
 * state the Code view prints, feeding the same predicate the snippet prints. So
 * these tests read what the component produced — the attributes it wrote, the
 * classes it put on the bar, the query it handed over and when — rather than
 * trusting that a control which exists must do something.
 *
 * jsdom's limits are left alone: no computed style is claimed, only the
 * attributes and classes the kit itself writes.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<SearchBarPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<SearchBarPage />);

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`.${STAGE_CLASS.split(" ").join(".")}`);
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The bar's own root: every class the variant writes lands here. */
const bar = (view: View): HTMLElement => {
  const node = field(view).parentElement;
  if (!node) throw new Error("the stage renders no field");
  return node;
};

const field = (view: View): HTMLInputElement => {
  const node = stage(view).querySelector<HTMLInputElement>('input[type="text"]');
  if (!node) throw new Error("the stage renders no text field");
  return node;
};

const glowDiv = (view: View): HTMLElement | null =>
  Array.from(stage(view).querySelectorAll<HTMLElement>("div[aria-hidden]")).find((node) =>
    (node.getAttribute("style") ?? "").includes("box-shadow"),
  ) ?? null;

const readout = (view: View): string =>
  stage(view).querySelector<HTMLElement>(`[data-report="${FIRED_REPORT}"]`)?.textContent?.trim() ??
  "";

const callCount = (view: View): number =>
  Number(
    (
      stage(view).querySelector<HTMLElement>("[data-fire-count]")?.textContent ?? ""
    ).split(" ")[0] || "0",
  );

const caption = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent?.trim() ?? "";

const rows = (view: View): HTMLElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLElement>("[data-row]"));

const rowTexts = (view: View): string[] => rows(view).map((row) => (row.textContent ?? "").trim());

const emptyMessage = (view: View): string | null =>
  Array.from(stage(view).querySelectorAll("li"))
    .filter((row) => !row.hasAttribute("data-row"))
    .map((row) => (row.textContent ?? "").trim())[0] ?? null;

const clearButton = (view: View): HTMLElement | null =>
  within(stage(view) as HTMLElement).queryByRole("button", { name: "Clear search" }) as
    | HTMLElement
    | null;

const typeText = (view: View, value: string): void => {
  fireEvent.change(field(view), { target: { value } });
};

const pressEnter = (view: View): void => {
  fireEvent.keyDown(field(view), { key: "Enter" });
};

const pressEscape = (view: View): void => {
  fireEvent.keyDown(field(view), { key: "Escape" });
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const box = node.parentElement;
    if (box) seen.add(box);
  }
  return Array.from(seen);
};

const controlBox = (view: View, label: string): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((node) => node.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const hasField = (view: View, label: string): boolean => controlBox(view, label) !== undefined;

const fieldBox = (view: View, label: string): HTMLElement => {
  const node = controlBox(view, label);
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

/** A choice, however the chrome rendered it: a `MultiToggle` or a `<select>`. */
const choose = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase() ||
        each.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, { target: { value: option.getAttribute("value") ?? value } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

const flip = (view: View, label: string): void => {
  const node = fieldBox(view, label).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  fireEvent.click(node);
};

const typeInto = (view: View, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const input = node.querySelector("input, textarea");
  if (!input) throw new Error(`no text box for "${label}"`);
  fireEvent.change(input, { target: { value } });
};

/** A hue from the swatch row, or `Auto` to hand the decision back to the kit. */
const pickHue = (view: View, label: string, hue: string): void => {
  const node = fieldBox(view, label);
  const swatch = node.querySelector<HTMLElement>(`button[aria-label="${hue}"]`);
  if (!swatch) throw new Error(`no ${hue} swatch under "${label}"`);
  fireEvent.click(swatch);
};

const pickAuto = (view: View, label: string, autoLabel: string): void => {
  const node = fieldBox(view, label);
  const auto = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === autoLabel,
  );
  if (!auto) throw new Error(`no "${autoLabel}" option under "${label}"`);
  fireEvent.click(auto);
};

const showCode = (view: View): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

// The reader-facing labels, spelled exactly as the config spells them.
const QUERY = "initialValue — what the field starts with";
const PLACEHOLDER_CONTROL = "placeholder — the words inside the empty field";
const DEBOUNCE = "debounceMs — the wait after the last keystroke";
const AUTO_SEARCH = "autoSearch — type and it searches";
const SHOULD_CLEAR = "shouldClear — empty the field from outside";
const VARIANT = "variant — the surface";
const SIZE = "size — the shared control scale";
const COLOR = "color — the hue the field's state wears";
const FILL_TONE = "fillTone — the hue the fill wears";
const LEADING_ICON = "leadingIcon — the glyph at the head";
const LINES = "lines — the control band it asks for";
const GLOW = "glowIntensity — how loud the halo is";
const GRADIENT_FROM = "gradientFrom — the near edge of the halo";
const GRADIENT_TO = "gradientTo — the far edge of the halo";
const PANEL = "The box around the bar";
const SPECULAR = "specularMode — the Panel's sheen";
const GLASS_OPACITY = "glassOpacity — the Panel's fill";
const VIBRANCY = "vibrancy — what shows through the Panel";
const LOADING = "loading — a search is in flight";
const DISABLED = "disabled — the field stops taking input";

describe("Search Bar preview — the field on the stage", () => {
  it("renders a real text field, named by the catalog's words", () => {
    const view = open();
    const input = field(view);
    expect(input.getAttribute("type")).toBe("text");
    expect(input.getAttribute("placeholder")).toBe(KIT_PLACEHOLDER);
    // The honest gap the page documents: the field carries no name of its own,
    // so the placeholder is the only words a reader has to go on.
    expect(input.getAttribute("aria-label")).toBeNull();
    expect(stage(view).querySelector("label[for]")).toBeNull();
    // The bar adds no landmark of its own, whatever a search box is told to have.
    expect(stage(view).querySelector('[role="search"]')).toBeNull();
    expect(bar(view).getAttribute("aria-busy")).toBeNull();
  });

  it("follows the page when it writes its own words, which are not translated", () => {
    const view = open();
    typeInto(view, PLACEHOLDER_CONTROL, PLACEHOLDER);
    const input = field(view);
    expect(input.getAttribute("placeholder")).toBe(PLACEHOLDER);
    // Writing the words yourself is how the page opts out of the catalog, and it
    // is still the only name the field has.
    expect(input.getAttribute("aria-label")).toBeNull();
    expect(caption(view)).toContain(`the page's own “${PLACEHOLDER}”`);
  });

  it("hands the empty query to the page as soon as it mounts", () => {
    const view = open();
    // Not a bug the page hides: the effect reports an empty field on mount, so a
    // page that fetches here loads its unfiltered list without being asked twice.
    expect(readout(view)).toContain("the empty query");
    expect(rows(view)).toHaveLength(MESSAGES.length);
  });

  it("counts the calls it takes, including the ones nobody asked for", () => {
    const view = open();
    expect(callCount(view)).toBeGreaterThanOrEqual(1);
    typeText(view, "elena");
    pressEnter(view);
    expect(callCount(view)).toBeGreaterThan(1);
  });

  it("holds a seeded query back for one full wait, then reports it", async () => {
    const view = open();
    typeInto(view, QUERY, "ana");
    // The field was created with the seed, so the bar starts holding text — and
    // has not said a word about it yet.
    expect(readout(view)).toBe(NEVER_FIRED);
    expect(field(view).value).toBe("ana");
    await waitFor(() => expect(readout(view)).toContain("ana"));
    expect(rowTexts(view)).toHaveLength(1);
    expect(rowTexts(view)[0]).toContain("Ana");
    expect(rowTexts(view)[0]).toContain("Dinner on Friday?");
  });

  it("does not report a keystroke until the wait has run, and Enter cuts it short", () => {
    const view = open();
    typeText(view, "elena");
    expect(readout(view)).not.toContain("elena");
    expect(rows(view)).toHaveLength(MESSAGES.length);
    pressEnter(view);
    expect(readout(view)).toContain("elena");
    expect(rowTexts(view)).toHaveLength(1);
    expect(rowTexts(view)[0]).toContain("Elena");
    expect(rowTexts(view)[0]).toContain("Quarterly budget draft");
  });

  it("reports what was typed once the wait has run, without anyone pressing anything", async () => {
    const view = open();
    typeInto(view, DEBOUNCE, "0");
    typeText(view, "carlos");
    await waitFor(() => expect(rowTexts(view)).toHaveLength(2));
    expect(readout(view)).toContain("carlos");
  });

  it("trims the query before the page ever sees it", () => {
    const view = open();
    typeText(view, "   ana   ");
    pressEnter(view);
    expect(readout(view)).toContain("“ana”");
    expect(rowTexts(view)).toHaveLength(1);
    expect(rowTexts(view)[0]).toContain("Ana");
  });

  it("sends nothing from typing when auto search is off", () => {
    const view = open();
    flip(view, AUTO_SEARCH);
    // The bar remounts when the firing rules change, so nothing has been reported.
    expect(readout(view)).toBe(NEVER_FIRED);
    typeText(view, "elena");
    expect(readout(view)).toBe(NEVER_FIRED);
    expect(rows(view)).toHaveLength(MESSAGES.length);
    pressEnter(view);
    expect(readout(view)).toContain("elena");
  });

  it("still reports the empty query when the last character goes, even with auto search off", () => {
    const view = open();
    flip(view, AUTO_SEARCH);
    typeText(view, "ana");
    pressEnter(view);
    expect(readout(view)).toContain("ana");
    typeText(view, "");
    // The gate is on the timer, not on the keystroke: emptying is the one edit
    // that reports itself immediately, whatever `autoSearch` says.
    expect(readout(view)).toContain("the empty query");
    expect(rows(view)).toHaveLength(MESSAGES.length);
  });

  it("grows a clear button out of the field, and gives the caret back when it is used", () => {
    const view = open();
    expect(clearButton(view)).toBeNull();
    typeText(view, "ana");
    const button = clearButton(view);
    expect(button).not.toBeNull();
    expect(button?.getAttribute("type")).toBe("button");
    fireEvent.click(button!);
    expect(field(view).value).toBe("");
    expect(document.activeElement).toBe(field(view));
    expect(readout(view)).toContain("the empty query");
  });

  it("empties on Escape and leaves the caret where the next query is typed", () => {
    const view = open();
    typeText(view, "ana");
    pressEscape(view);
    expect(field(view).value).toBe("");
    expect(document.activeElement).toBe(field(view));
    expect(readout(view)).toContain("the empty query");
  });

  it("does nothing else when Escape finds an empty field", () => {
    const view = open();
    const before = callCount(view);
    pressEscape(view);
    expect(field(view).value).toBe("");
    expect(readout(view)).toContain("the empty query");
    // `onClear` is the only thing that can answer here; no query goes out again.
    expect(callCount(view)).toBe(before);
  });

  it("empties the field from outside when the page raises the flag", () => {
    const view = open();
    typeText(view, "ana");
    expect(field(view).value).toBe("ana");
    flip(view, SHOULD_CLEAR);
    expect(field(view).value).toBe("");
    expect(readout(view)).toContain("the empty query");
  });

  it("keeps the field typable and clearable while a search is in flight", () => {
    const view = open();
    flip(view, LOADING);
    const input = field(view);
    expect(input.disabled).toBe(false);
    typeText(view, "ana");
    expect(input.value).toBe("ana");
    const button = clearButton(view);
    expect(button).not.toBeNull();
    fireEvent.click(button!);
    expect(field(view).value).toBe("");
  });

  it("puts the spinner in the leading slot and publishes aria-busy", () => {
    const view = open();
    flip(view, LOADING);
    expect(bar(view).getAttribute("aria-busy")).toBe("true");
    // The spinner's own status wrapper survives the intended aria-hidden, which
    // lands on the ring inside it.
    expect(within(bar(view)).getAllByRole("status").length).toBeGreaterThanOrEqual(1);
    expect(bar(view).querySelector("span")?.textContent).toContain("Loading");
  });

  it("says nothing about busy when no search is running", () => {
    const view = open();
    expect(bar(view).hasAttribute("aria-busy")).toBe(false);
    expect(bar(view).querySelector('[role="status"]')).toBeNull();
  });

  it("takes the field away when disabled, and the clear button with it", () => {
    const view = open();
    typeInto(view, QUERY, "ana");
    flip(view, DISABLED);
    expect(field(view).disabled).toBe(true);
    expect(bar(view).className).toContain("opacity-60");
    // Not merely untabbable: the button is not rendered at all.
    expect(clearButton(view)).toBeNull();
  });
});

describe("Search Bar preview — the surface the levers ask for", () => {
  it("paints the elevated box at rest and the inset ring that survives a clipped panel", () => {
    const view = open();
    expect(bar(view).className).toContain("shadow-sm");
    expect(bar(view).className).toContain("focus-within:ring-inset");
    expect(bar(view).className).toContain("focus-within:ring-2");
  });

  it("drops the ring for an underlined field, because a ring reads as a stray box", () => {
    const view = open();
    choose(view, VARIANT, "underline");
    expect(bar(view).className).toContain("border-b");
    expect(bar(view).className).not.toContain("focus-within:ring-2");
  });

  it("follows the hue the page picks and hands it back to blue on Auto", () => {
    const view = open();
    pickHue(view, COLOR, "emerald");
    expect(bar(view).className).toContain("focus-within:border-emerald-400");
    pickAuto(view, COLOR, "Accent blue");
    expect(bar(view).className).toContain("focus-within:border-blue-400");
  });

  it("lets the fill disagree with the accent, which still focuses blue", () => {
    const view = open();
    pickHue(view, FILL_TONE, "rose");
    expect(bar(view).className).toContain("rose");
    expect(bar(view).className).toContain("focus-within:border-blue-400");
  });

  it("says so when an underlined field is asked for a fill it cannot paint", () => {
    const view = open();
    choose(view, VARIANT, "underline");
    pickHue(view, FILL_TONE, "rose");
    expect(caption(view)).toContain("an underlined field has no box to paint");
  });

  it("sizes every rung from the shared control scale", () => {
    const view = open();
    const atMd = bar(view).className;
    choose(view, SIZE, "xs");
    expect(bar(view).className).toMatch(/px-\d/);
    expect(bar(view).className).not.toBe(atMd);
  });

  it("paints glass with its own tint until the accent says otherwise", () => {
    const view = open();
    choose(view, VARIANT, "glass");
    expect(bar(view).className).toContain("backdrop-blur-md");
    expect(bar(view).className).toContain("bg-white/45");
    pickHue(view, COLOR, "emerald");
    expect(bar(view).className).toContain("bg-emerald-100/45");
    expect(bar(view).className).not.toContain("bg-white/45");
  });

  it("draws the halo only for the gradient variant, and lights it when the field is focused", () => {
    const view = open();
    expect(glowDiv(view)).toBeNull();
    choose(view, VARIANT, "gradient");
    const glow = glowDiv(view);
    expect(glow).not.toBeNull();
    expect(glow?.getAttribute("aria-hidden")).toBe("true");
    expect(glow?.style.opacity).toBe("0.1");
    fireEvent.focus(field(view));
    expect(glowDiv(view)?.style.opacity).toBe("0.22");
    fireEvent.blur(field(view));
    expect(glowDiv(view)?.style.opacity).toBe("0.1");
  });

  it("sizes the halo by the intensity the page asks for", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    choose(view, GLOW, "strong");
    expect(glowDiv(view)?.style.opacity).toBe("0.45");
    expect(glowDiv(view)?.getAttribute("style") ?? "").toContain("32px");
    expect(caption(view)).toContain("“strong”");
  });

  it("takes the halo's edges from the accent until the page names its own colours", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    const derived = glowDiv(view)?.getAttribute("style") ?? "";
    expect(derived).toContain("var(--color-blue-600)");
    expect(derived).toContain("var(--color-blue-400)");
    typeInto(view, GRADIENT_FROM, "#059669");
    typeInto(view, GRADIENT_TO, "#d946ef");
    const owned = glowDiv(view)?.getAttribute("style") ?? "";
    expect(owned).toContain("#059669");
    expect(owned).toContain("#d946ef");
    expect(caption(view)).toContain("“#059669”");
  });

  it("shows the halo's own levers only on the variant that paints them", () => {
    const view = open();
    expect(hasField(view, GLOW)).toBe(false);
    expect(hasField(view, GRADIENT_FROM)).toBe(false);
    choose(view, VARIANT, "gradient");
    expect(hasField(view, GLOW)).toBe(true);
    expect(hasField(view, GRADIENT_FROM)).toBe(true);
    expect(hasField(view, GRADIENT_TO)).toBe(true);
  });

  it("reserves the control band a two-line row asks for", () => {
    const view = open();
    expect(bar(view).className).not.toContain("min-h-");
    choose(view, LINES, "Two lines");
    expect(bar(view).className).toContain("min-h-[54px]");
    choose(view, LINES, "Auto — the field's own height");
    expect(bar(view).className).not.toContain("min-h-");
  });

  it("leaves nothing where an icon name the registry does not know", () => {
    const view = open();
    expect(bar(view).querySelector("span svg")).not.toBeNull();
    typeInto(view, LEADING_ICON, "NoSuchGlyphAtAll");
    expect(bar(view).querySelector("span svg")).toBeNull();
  });

  it("keeps the leading glyph's slot while a search is running, so nothing shifts", () => {
    const view = open();
    const slots = bar(view).querySelectorAll("span");
    expect(slots.length).toBeGreaterThan(0);
    flip(view, LOADING);
    expect(bar(view).querySelectorAll("span").length).toBeGreaterThanOrEqual(slots.length);
  });
});

describe("Search Bar preview — the box around it belongs to the page", () => {
  it("leaves the bar bare until a box is asked for", () => {
    const view = open();
    expect(stage(view).querySelector(`.${PANEL_CLASS}`)).toBeNull();
    expect(hasField(view, GLASS_OPACITY)).toBe(false);
    expect(hasField(view, VIBRANCY)).toBe(false);
    expect(hasField(view, SPECULAR)).toBe(false);
  });

  it("puts it in an outlined Panel of the page's own", () => {
    const view = open();
    choose(view, PANEL, "Outlined panel");
    const panel = stage(view).querySelector<HTMLElement>(`.${PANEL_CLASS}`);
    expect(panel).not.toBeNull();
    expect(panel?.contains(field(view))).toBe(true);
    // Still the Panel's business: glass levers stay put.
    expect(hasField(view, GLASS_OPACITY)).toBe(false);
  });

  it("asks the Panel for glass, and says whose props those are", () => {
    const view = open();
    choose(view, PANEL, "Liquid-glass panel");
    const panel = stage(view).querySelector<HTMLElement>(`.${PANEL_CLASS}`);
    expect(panel).not.toBeNull();
    expect(panel?.className).toContain("backdrop-blur");
    expect(hasField(view, SPECULAR)).toBe(true);
    expect(hasField(view, GLASS_OPACITY)).toBe(true);
    expect(hasField(view, VIBRANCY)).toBe(true);
    expect(caption(view)).toContain("not the bar's");
  });

  it("moves the Panel's sheen without touching the bar's own classes", () => {
    const view = open();
    choose(view, PANEL, "Liquid-glass panel");
    const before = bar(view).className;
    choose(view, SPECULAR, "halo");
    choose(view, VIBRANCY, "low");
    expect(bar(view).className).toBe(before);
    expect(caption(view)).toContain("“halo”");
    expect(caption(view)).toContain("“low”");
  });
});

describe("Search Bar preview — the caption says what the stage shows", () => {
  it("names the surface, the rung, the glyph and whose placeholder is on screen", () => {
    const view = open();
    const text = caption(view);
    expect(text).toContain("“elevated”");
    expect(text).toContain("“md”");
    expect(text).toContain("The leading glyph is the kit's own magnifier");
    expect(text).toContain(`the kit's own “${KIT_PLACEHOLDER}” stands in`);
  });

  it("says when a query goes out, in the numbers the page chose", () => {
    const view = open();
    expect(caption(view)).toContain("400ms after the last keystroke");
    typeInto(view, DEBOUNCE, "900");
    expect(caption(view)).toContain("900ms after the last keystroke");
    typeInto(view, DEBOUNCE, "0");
    expect(caption(view)).toContain("on the next tick after the last keystroke");
  });

  it("says plainly that typing fires nothing when the page asked for manual", () => {
    const view = open();
    flip(view, AUTO_SEARCH);
    expect(caption(view)).toContain("typing never fires");
  });

  it("keeps the list and the field apart, which is the whole lesson", () => {
    const view = open();
    expect(caption(view)).toContain(
      "The list under the bar answers the query the bar has fired",
    );
  });

  it("owns the halo when the variant asks for one", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    expect(caption(view)).toContain("gradient halo");
    expect(caption(view)).toContain("derived from the accent");
  });

  it("names a busy bar and a disabled one, and what each leaves working", () => {
    const view = open();
    flip(view, LOADING);
    expect(caption(view)).toContain("The bar is busy");
    expect(caption(view)).toContain("aria-busy");
    flip(view, LOADING);
    flip(view, DISABLED);
    expect(caption(view)).toContain("The bar is disabled");
  });

  it("says who the box around it belongs to", () => {
    const view = open();
    expect(caption(view)).toContain("No Panel surrounds it");
    choose(view, PANEL, "Outlined panel");
    expect(caption(view)).toContain("It sits in an outlined Panel");
  });

  it("reads the seed back, and says what the bar does with it", () => {
    const view = open();
    expect(caption(view)).toContain("The field starts empty");
    typeInto(view, QUERY, "ana");
    expect(caption(view)).toContain("“ana” is in the field from the start");
  });
});

describe("Search Bar preview — nothing points at the source", () => {
  /** The reader's rule: a label, note, caption or hint never cites a file. */
  const everyReaderFacingSpan = (view: View): string[] =>
    Array.from(view.container.querySelectorAll("span, p, legend, label, td, th, option"))
      .filter((node) => node.childElementCount === 0)
      .filter((node) => !node.closest("button"))
      .map((node) => (node.textContent ?? "").trim())
      .filter((text) => text.length > 0);

  it("keeps line numbers out of every control label and note", () => {
    const view = open();
    for (const text of everyReaderFacingSpan(view)) {
      expect(hasCitation(text), text).toBe(false);
    }
  });

  it("keeps them out of the group headings too", () => {
    const view = open();
    for (const node of Array.from(view.container.querySelectorAll("button[aria-expanded]"))) {
      expect(hasCitation((node.textContent ?? "").trim()), node.textContent ?? "").toBe(false);
    }
  });

  it("teaches the keys in the hint without citing where they came from", () => {
    const view = open();
    const keys = Array.from(view.container.querySelectorAll("kbd"));
    expect(keys.length).toBeGreaterThanOrEqual(2);
    expect(keys.map((node) => node.textContent?.trim())).toContain("Enter");
    for (const node of keys) expect(hasCitation(node.textContent ?? "")).toBe(false);
  });

  it("prints a snippet with no citation in it either", () => {
    const view = open();
    expect(hasCitation(showCode(view))).toBe(false);
  });

  it("keeps the stage's own prose clean, however loud it gets", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    choose(view, PANEL, "Liquid-glass panel");
    flip(view, LOADING);
    typeInto(view, QUERY, "ana");
    expect(hasCitation(caption(view))).toBe(false);
  });

  it("keeps them out of the example files, which render as raw code", () => {
    for (const source of [
      toolbarCode,
      variantsCode,
      glowIntensitiesCode,
      customGlowCode,
      manualSearchCode,
      inGlassPanelCode,
      loadingCode,
    ]) {
      expect(hasCitation(source)).toBe(false);
    }
  });
});

describe("Search Bar page — the tables tell the truth", () => {
  it("is the page the menu advertises", () => {
    const view = openPage();
    const entry = findDocComponent("searchbar");
    expect(view.container.querySelector("header h1")?.textContent).toBe("Search Bar");
    expect(view.container.querySelector("header p")?.textContent).toBe(entry?.description);
    expect(entry?.category).toBe("Forms");
  });

  it("documents every prop the interface has, with a type to match", () => {
    const documented = SEARCH_BAR_PROPS.flatMap((row) =>
      row.name.split("/").map((name) => name.trim()),
    );
    // The interface, read off react/src/components/SearchBar.tsx:68-134.
    const interfaceProps = [
      "placeholder",
      "onSearch",
      "onClear",
      "debounceMs",
      "autoSearch",
      "className",
      "disabled",
      "initialValue",
      "shouldClear",
      "leadingIcon",
      "variant",
      "fillTone",
      "size",
      "color",
      "gradientFrom",
      "gradientTo",
      "glowIntensity",
      "loading",
      "lines",
    ];
    for (const prop of interfaceProps) {
      expect(documented, prop).toContain(prop);
    }
    for (const row of SEARCH_BAR_PROPS) {
      expect(row.name.length).toBeGreaterThan(0);
      expect(row.type.length).toBeGreaterThan(0);
      expect(row.description).toBeTruthy();
    }
  });

  it("names the props that do not exist, so nobody looks for them", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("There is no");
    expect(text).toContain("suggestions");
    // The default people expect from the stale JSDoc is not the default that runs.
    expect(text).toContain("DEFAULT_GLOW_INTENSITY");
  });

  it("lists no key the source does not bind", () => {
    const view = openPage();
    const table = Array.from(view.container.querySelectorAll("table")).find((node) =>
      Array.from(node.querySelectorAll("th")).some(
        (head) => head.textContent?.trim().toLowerCase() === "key",
      ),
    );
    if (!table) throw new Error("the page renders no keyboard table");
    const heads = Array.from(table.querySelectorAll("th")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(heads).toEqual(["Key", "Function"]);
    const bodies = Array.from(table.querySelectorAll("tbody tr"));
    expect(bodies).toHaveLength(KEYBOARD.length);
    expect(bodies.map((row) => row.querySelector("td")?.textContent?.trim())).toEqual(
      KEYBOARD.map((binding) => binding.keys.join("+")),
    );
    // The bar binds two keys and nothing else: no arrows, no Home, no typeahead.
    const everyKey = KEYBOARD.flatMap((binding) => binding.keys);
    expect(everyKey).not.toContain("ArrowUp");
    expect(everyKey).not.toContain("ArrowDown");
    expect(everyKey).not.toContain("Home");
    expect(everyKey).not.toContain("End");
    expect(everyKey).toContain("Enter");
    expect(everyKey).toContain("Escape");
    expect(everyKey).toContain("Tab");
  });

  it("says which words are the kit's and which are the reader's", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("kit.searchbar.clearAria");
    expect(text).toContain("kit.searchbar.placeholder");
    expect(text).toContain("Clear search");
    expect(text).toContain("kit.spinner.loading");
    // The honest gaps: the placeholder is the field's only name, and the wait
    // itself is not announced.
    expect(text).toContain("aria-label");
    expect(text).toContain("announce it yourself");
  });

  it("shows the tree a screen reader actually walks", () => {
    const view = openPage();
    const pre = Array.from(view.container.querySelectorAll("pre")).find((node) =>
      (node.textContent ?? "").includes("kit.searchbar.clearAria"),
    );
    if (!pre) throw new Error("the page prints no accessibility tree");
    const tree = pre.textContent ?? "";
    expect(tree).toContain('type="text"');
    expect(tree).toContain('role="status"');
    expect(tree).toContain("kit.searchbar.clearAria");
  });

  it("walks the reader through all seven examples", () => {
    const view = openPage();
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    for (const title of [
      "In a toolbar",
      "Manual search",
      "Loading",
      "All variants",
      "Glow intensities",
      "Custom glow colors",
      "Inside a glass panel",
    ]) {
      expect(titles, title).toContain(title);
    }
  });
});

describe("Search Bar preview — the fixture and the screen agree", () => {
  it("lists every message and says so in the same breath", () => {
    const view = open();
    expect(rows(view)).toHaveLength(MESSAGES.length);
    expect(stage(view).textContent).toContain(`${MESSAGES.length} of ${MESSAGES.length} messages`);
  });

  it("shows its own empty message when the query matches nothing", () => {
    const view = open();
    typeText(view, "zzzz");
    pressEnter(view);
    expect(rows(view)).toHaveLength(0);
    expect(emptyMessage(view)).toContain("Nothing matches the query");
  });
});
