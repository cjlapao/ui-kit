import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { TextareaPlayground } from "./TextareaPlayground";
import TextareaPage, { KEYBOARD, TEXTAREA_PROPS } from "./TextareaPage";
import descriptionCode from "./examples/Description.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import validationStatesCode from "./examples/ValidationStates.tsx?raw";
import resizeModesCode from "./examples/ResizeModes.tsx?raw";
import characterCountCode from "./examples/CharacterCount.tsx?raw";
import uncontrolledCountCode from "./examples/UncontrolledCount.tsx?raw";
import gradientGlowCode from "./examples/GradientGlow.tsx?raw";
import autoGrowCode from "./examples/AutoGrow.tsx?raw";
import {
  COUNTER_REPORT,
  DEFAULT_TEXT,
  DESCRIBED_REPORT,
  DRIFT_REPORT,
  FIELD_LABEL,
  HELP,
  LIMIT,
  NOTHING_DESCRIBED,
  PANEL_CLASS,
  PLACEHOLDER,
  STAGE_CLASS,
  SEND_REPORT,
  counterText,
  kitCounterLength,
} from "./textareaFixture";

/**
 * The stage is this page's claim: a real kit `Textarea`, driven by the same
 * state the Code view prints, with the kit's own counter and `aria-describedby`
 * read back off the element rather than recomputed from the playground's
 * opinion of what they should say.
 *
 * jsdom's limits are left alone: no computed style is claimed, only the
 * attributes, classes and text the kit itself writes.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<TextareaPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<TextareaPage />);

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`.${STAGE_CLASS.split(" ").join(".")}`);
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The `<textarea>` itself — the only one on the page. */
const field = (view: View): HTMLTextAreaElement => {
  const node = stage(view).querySelector<HTMLTextAreaElement>("textarea");
  if (!node) throw new Error("the stage renders no textarea");
  return node;
};

/** The wrapper the kit owns: `w-full`, the gap and the row height live here. */
const root = (view: View): HTMLElement => {
  const node = field(view).parentElement?.parentElement;
  if (!node) throw new Error("the stage renders no field wrapper");
  return node;
};

/** The kit's own counter, read from the span the kit writes. */
const kitCounter = (view: View): string | null => {
  const span = stage(view).querySelector<HTMLElement>("span.tabular-nums");
  return span ? (span.textContent ?? "").trim() : null;
};

const kitHelp = (view: View): HTMLElement | null => {
  const described = field(view).getAttribute("aria-describedby");
  if (!described) return null;
  return stage(view).querySelector<HTMLElement>(`#${described}`);
};

const labelBox = (view: View): HTMLLabelElement | null =>
  stage(view).querySelector<HTMLLabelElement>("label");

const glowDiv = (view: View): HTMLElement | null =>
  Array.from(stage(view).querySelectorAll<HTMLElement>("div[aria-hidden]")).find((node) =>
    (node.getAttribute("style") ?? "").includes("box-shadow"),
  ) ?? null;

const report = (view: View, which: string): string =>
  stage(view).querySelector<HTMLElement>(`[data-report="${which}"]`)?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent?.trim() ?? "";

const typeText = (view: View, value: string): void => {
  fireEvent.change(field(view), { target: { value } });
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

/** A hue from a swatch row, or its Auto button to hand the decision back. */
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
  const radio = within(view.container as HTMLElement).getByRole("radio", {
    name: "Code",
  });
  fireEvent.click(radio);
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view printed nothing");
  return pre.textContent ?? "";
};

/* --------------------------------- labels --------------------------------- */

const TEXT = "text — what the field says";
const HOLDS = "who holds the value";
const LIMIT_CONTROL = "maxLength — the limit the counter measures";
const SHOW_COUNT = "showCount — draw the used/limit counter";
const LABEL = "label — the name above the field";
const HELP_TEXT = "helpText — the hint under the field";
const PLACEHOLDER_CONTROL = "placeholder — the grey words inside";
const VARIANT = "variant — the surface it wears";
const SIZE = "size — padding, type and starting height";
const TONE = "tone — the accent the states answer in";
const FILL_TONE = "fillTone — the hue the fill wears";
const RESIZE = "resize — which way the corner drags";
const STATUS = "validationStatus — the state the surface and hint answer in";
const GLOW = "glowIntensity — how loud the halo is";
const GRADIENT_FROM = "gradientFrom — the left lobe";
const PANEL = "the box around it";
const SPECULAR = "specularMode — the panel's sheen";
const GLASS_OPACITY = "glassOpacity — how sheer the panel is";
const VIBRANCY = "vibrancy — how much of what is behind it shows";
const DISABLED = "disabled — no caret, no typing";
const READ_ONLY = "readOnly — readable, not editable";
const ON_SEND = "onSend — plain Enter sends, Shift+Enter drafts";
const FULL_WIDTH = "fullWidth — stretch to the container";
const AUTO_GROW = "autoGrow — grow with the text instead of wearing the size floor";
const MIN_ROWS = "minRows — the lines it starts on";
const MAX_ROWS = "maxRows — where it stops and scrolls";

const AUTO_TONE = "Blue — what the kit resolves to";

/* -------------------------------------------------------------------------- */

describe("Textarea preview — the field on the stage", () => {
  it("renders a real textarea, named by a label that is wired to it", () => {
    const view = open();
    const control = field(view);
    expect(within(stage(view)).getByRole("textbox")).toBe(control);
    expect(within(stage(view)).getByLabelText(FIELD_LABEL)).toBe(control);
    const label = labelBox(view);
    expect(label?.getAttribute("for")).toBe(control.id);
    expect(control.id).not.toBe("");
  });

  it("wires the hint with aria-describedby so it is announced with the name", () => {
    const view = open();
    const help = kitHelp(view);
    expect(help?.textContent?.trim()).toBe(HELP.none);
    expect(help?.id).toBe(`${field(view).id}-help`);
    expect(report(view, DESCRIBED_REPORT)).toContain(HELP.none);
  });

  it("takes aria-describedby away with the hint, and says so", () => {
    const view = open();
    typeInto(view, HELP_TEXT, "");
    expect(field(view).getAttribute("aria-describedby")).toBeNull();
    expect(report(view, DESCRIBED_REPORT)).toBe(NOTHING_DESCRIBED);
  });

  it("keeps the placeholder out of the name", () => {
    const view = open();
    expect(field(view).getAttribute("placeholder")).toBeNull();
    typeInto(view, PLACEHOLDER_CONTROL, PLACEHOLDER);
    expect(field(view).getAttribute("placeholder")).toBe(PLACEHOLDER);
    expect(field(view).getAttribute("aria-label")).toBeNull();
  });

  it("counts what the page holds, in the kit's own counter", () => {
    const view = open();
    expect(kitCounter(view)).toBe(`${DEFAULT_TEXT.length}/${LIMIT}`);
    expect(report(view, COUNTER_REPORT)).toContain(`${DEFAULT_TEXT.length}/${LIMIT}`);
    typeText(view, "hello");
    expect(kitCounter(view)).toBe(`5/${LIMIT}`);
  });

  it("keeps counting what it was handed once the field holds its own value", () => {
    const view = open();
    choose(view, HOLDS, "The field holds its own value");
    const frozen = `${DEFAULT_TEXT.length}/${LIMIT}`;
    expect(kitCounter(view)).toBe(frozen);
    typeText(view, "an entirely different and considerably longer answer");
    expect(kitCounter(view)).toBe(frozen);
    // …and the stage says the two numbers apart instead of hiding one of them.
    expect(report(view, DRIFT_REPORT)).toContain(
      "an entirely different and considerably longer answer".length.toString(),
    );
    expect(kitCounter(view)).not.toBe(`56/${LIMIT}`);
  });

  it("prints no counter at all when the page asks for one without a limit", () => {
    const view = open();
    choose(view, LIMIT_CONTROL, "No limit");
    expect(kitCounter(view)).toBeNull();
    expect(field(view).maxLength).toBe(-1);
    expect(caption(view)).toContain("needs a maximum");
  });

  it("turns the counter rose the moment the value reaches the limit", () => {
    const view = open();
    typeText(view, "a".repeat(LIMIT));
    expect(kitCounter(view)).toBe(`${LIMIT}/${LIMIT}`);
    expect(stage(view).querySelector("span.tabular-nums")?.className).toContain("text-rose-600");
  });

  it("hands the limit to the browser, which is the one enforcing it", () => {
    const view = open();
    expect(field(view).maxLength).toBe(LIMIT);
    choose(view, LIMIT_CONTROL, "80");
    expect(field(view).maxLength).toBe(80);
  });

  it("makes an error heard, and a success only seen", () => {
    const view = open();
    choose(view, STATUS, "error");
    expect(field(view).getAttribute("aria-invalid")).toBe("true");
    // The kit does not write the reason: the words are the page's, and only the
    // colour answers to the status.
    expect(kitHelp(view)?.textContent?.trim()).toBe(HELP.none);
    expect(kitHelp(view)?.className).toContain("text-rose-600");
    choose(view, STATUS, "success");
    expect(field(view).hasAttribute("aria-invalid")).toBe(false);
    expect(kitHelp(view)?.className).toContain("text-emerald-600");
    // …and the page can put the reason in the hint, which is what the kit cannot.
    typeInto(view, HELP_TEXT, HELP.error);
    expect(kitHelp(view)?.textContent?.trim()).toBe(HELP.error);
  });

  it("disables the control and leaves the words around it alone", () => {
    const view = open();
    flip(view, DISABLED);
    expect(field(view).disabled).toBe(true);
    expect(field(view).className).toContain("disabled:cursor-not-allowed");
    expect(labelBox(view)?.textContent?.trim()).toBe(FIELD_LABEL);
    expect(kitHelp(view)?.textContent?.trim()).toBe(HELP.none);
  });

  it("makes a read-only field selectable without pretending it is disabled", () => {
    const view = open();
    flip(view, READ_ONLY);
    expect(field(view).readOnly).toBe(true);
    expect(field(view).disabled).toBe(false);
  });

  it("binds no keys and offers no button of its own", () => {
    const view = open();
    typeText(view, "two lines\nof text");
    fireEvent.keyDown(field(view), { key: "Enter" });
    expect(field(view).value).toBe("two lines\nof text");
    expect(field(view).getAttribute("aria-expanded")).toBeNull();
    // Unlike SearchBar, the kit adds no control beside the field at all.
    expect(within(stage(view)).queryAllByRole("button")).toHaveLength(0);
  });

  it("sends on plain Enter once the page arms onSend — and nothing on blank", () => {
    const view = open();
    flip(view, ON_SEND);
    typeText(view, "ship it");
    fireEvent.keyDown(field(view), { key: "Enter" });
    expect(report(view, SEND_REPORT)).toContain("ship it");
    // The caption tells the same story the field acts out.
    expect(caption(view)).toContain("The page handed it a send");
    // A modified Enter drafts — the last send stays the last send.
    fireEvent.keyDown(field(view), { key: "Enter", shiftKey: true });
    expect(report(view, SEND_REPORT)).toContain("ship it");
    // Blank Enter is nothing at all: no send, and the kit never clears.
    typeText(view, "");
    fireEvent.keyDown(field(view), { key: "Enter" });
    expect(report(view, SEND_REPORT)).toContain("ship it");
    expect(field(view).value).toBe("");
  });
});

describe("Textarea preview — the surface the levers ask for", () => {
  it("rings the elevated box from the tone the kit resolves to", () => {
    const view = open();
    const classes = field(view).className;
    expect(classes).toContain("focus:ring-2");
    expect(classes).toContain("focus:ring-inset");
    expect(classes).toContain("focus:ring-blue-400/60");
    expect(classes).toContain("shadow-sm");
  });

  it("follows the hue the page picks and hands it back on Auto", () => {
    const view = open();
    pickHue(view, TONE, "emerald");
    expect(field(view).className).toContain("focus:ring-emerald-400/60");
    pickAuto(view, TONE, AUTO_TONE);
    expect(field(view).className).toContain("focus:ring-blue-400/60");
  });

  it("drops the ring on an underline, which has no box to ring", () => {
    const view = open();
    choose(view, VARIANT, "underline");
    const classes = field(view).className;
    expect(classes).toContain("border-b");
    expect(classes).toContain("rounded-none");
    expect(classes).toContain("px-0");
    expect(classes).not.toContain("focus:ring-2");
    expect(classes).toContain("focus:border-blue-400");
  });

  it("has nothing for fillTone to paint on an underline", () => {
    const view = open();
    choose(view, VARIANT, "underline");
    const before = field(view).className;
    pickHue(view, FILL_TONE, "rose");
    expect(field(view).className).toBe(before);
  });

  it("keeps the wash and the hover rim of a ghost field answering to two things", () => {
    const view = open();
    choose(view, VARIANT, "ghost");
    pickHue(view, FILL_TONE, "neutral");
    const classes = field(view).className;
    expect(classes).toContain("bg-neutral-200");
    expect(classes).toContain("hover:bg-neutral-300");
    // The rim is an affordance, so it stays with the accent.
    expect(classes).toContain("hover:border-blue-300");
  });

  it("tints glass from the accent and lets the fill have the last word", () => {
    const view = open();
    choose(view, VARIANT, "glass");
    expect(field(view).className).toContain("backdrop-blur-md");
    pickHue(view, TONE, "amber");
    expect(field(view).className).toContain("bg-amber-100/45");
    pickHue(view, FILL_TONE, "rose");
    expect(field(view).className).toContain("bg-rose-100/45");
  });

  it("paints the halo only for the gradient branch, and only at the set geometry", () => {
    const view = open();
    expect(glowDiv(view)).toBeNull();
    choose(view, VARIANT, "gradient");
    const halo = glowDiv(view);
    expect(halo).not.toBeNull();
    expect(halo?.getAttribute("style") ?? "").toContain("var(--color-blue-600)");
    expect(halo?.getAttribute("style") ?? "").toContain("opacity: 0.1");
    choose(view, GLOW, "strong");
    expect(glowDiv(view)?.getAttribute("style") ?? "").toContain("32px");
    expect(glowDiv(view)?.getAttribute("style") ?? "").toContain("opacity: 0.45");
  });

  it("takes a colour the page writes for the halo verbatim", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    typeInto(view, GRADIENT_FROM, "#059669");
    expect(glowDiv(view)?.getAttribute("style") ?? "").toContain("#059669");
  });

  it("moves the starting height with the rung, and only upward", () => {
    const view = open();
    choose(view, SIZE, "xl");
    const classes = field(view).className;
    expect(classes).toContain("min-h-40");
    expect(classes).toContain("text-base");
    choose(view, SIZE, "xs");
    expect(field(view).className).toContain("min-h-20");
    expect(field(view).className).toContain("text-xs");
  });

  it("maps resize onto the property it names, and says the grip is pointer-only", () => {
    const view = open();
    expect(field(view).className).toContain("resize-y");
    choose(view, RESIZE, "none");
    expect(field(view).className).toContain("resize-none");
    choose(view, RESIZE, "both");
    expect(field(view).className).toContain("resize");
    expect(caption(view)).toContain("no key resizes a field");
  });

  it("lets the container decide the width when fullWidth is off", () => {
    const view = open();
    expect(root(view).className).toContain("w-full");
    flip(view, FULL_WIDTH);
    expect(root(view).className).not.toContain("w-full");
  });

  it("says whose box the page put it in", () => {
    const view = open();
    expect(view.container.querySelector(`.${PANEL_CLASS}`)).toBeNull();
    choose(view, PANEL, "Outlined panel");
    const boxed = view.container.querySelector(`.${PANEL_CLASS}`);
    expect(boxed).not.toBeNull();
    expect(boxed?.contains(field(view))).toBe(true);
    expect(caption(view)).toContain("the page's own box");
    choose(view, PANEL, "Liquid-glass panel");
    expect(caption(view)).toContain("none of it to the field");
    choose(view, PANEL, "Plain — no panel around it");
    expect(view.container.querySelector(`.${PANEL_CLASS}`)).toBeNull();
  });

  it("keeps the panel levers out of the way until the panel is glass", () => {
    const view = open();
    expect(hasField(view, SPECULAR)).toBe(false);
    choose(view, PANEL, "Liquid-glass panel");
    expect(hasField(view, SPECULAR)).toBe(true);
    expect(hasField(view, GLASS_OPACITY)).toBe(true);
    expect(hasField(view, VIBRANCY)).toBe(true);
    choose(view, SPECULAR, "Halo sheen");
    choose(view, GLASS_OPACITY, "Light");
    choose(view, VIBRANCY, "High");
    expect(caption(view)).toContain("“light”");
    expect(caption(view)).toContain("“high”");
    expect(caption(view)).toContain("“halo”");
  });
});

describe("Textarea preview — the caption says what the stage shows", () => {
  it("names the surface, the rung and what the corner can do", () => {
    const view = open();
    const text = caption(view);
    expect(text).toContain("The field is a “elevated” box at the “md” rung");
    expect(text).toContain("the corner can be dragged vertical");
  });

  it("names the counter and who is feeding it", () => {
    const view = open();
    expect(caption(view)).toContain("the counter tells the truth as the reader types");
    choose(view, HOLDS, "The field holds its own value");
    expect(caption(view)).toContain("however much the reader types");
  });

  it("says what names the field and what the hint does", () => {
    const view = open();
    expect(caption(view)).toContain("A real <label> sits above the field");
    expect(caption(view)).toContain("aria-describedby points at the very span");
    typeInto(view, LABEL, "");
    expect(caption(view)).toContain("the placeholder is not that name");
  });

  it("names the halo only when something paints one", () => {
    const view = open();
    expect(caption(view)).not.toContain("two-lobe halo");
    choose(view, VARIANT, "gradient");
    expect(caption(view)).toContain("two-lobe halo behind it at “subtle”");
  });

  it("names a read-only field without claiming it looks like one", () => {
    const view = open();
    flip(view, READ_ONLY);
    expect(caption(view)).toContain("The field is read-only");
    expect(caption(view)).toContain("a hint or a label has to");
  });

  it("keeps the inset ring lesson beside the clipping panel", () => {
    const view = open();
    choose(view, PANEL, "Outlined panel");
    expect(caption(view)).toContain("inset focus ring");
  });
});

describe("Textarea preview — nothing points at the source", () => {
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
    expect(keys.length).toBeGreaterThanOrEqual(1);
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
    choose(view, STATUS, "error");
    typeInto(view, TEXT, "a longer answer than before");
    expect(hasCitation(caption(view))).toBe(false);
  });

  it("keeps them out of the example files, which render as raw code", () => {
    for (const source of [
      descriptionCode,
      variantsCode,
      validationStatesCode,
      resizeModesCode,
      characterCountCode,
      uncontrolledCountCode,
      gradientGlowCode,
      autoGrowCode,
    ]) {
      expect(hasCitation(source)).toBe(false);
    }
  });
});

describe("Textarea page — the tables tell the truth", () => {
  it("lists every prop the component names, and the rest it spreads", () => {
    const names = TEXTAREA_PROPS.map((row) => row.name);
    for (const prop of [
      "size",
      "variant",
      "tone",
      "fillTone",
      "validationStatus",
      "resize",
      "label",
      "helpText",
      "showCount",
      "maxLength",
      "fullWidth",
      "glowIntensity",
      "autoGrow",
      "minRows",
      "maxRows",
    ]) {
      expect(names, prop).toContain(prop);
    }
    expect(names.join(" ")).toContain("gradientFrom");
    expect(names.join(" ")).toContain("…rest");
  });

  it("says what is not a prop, so nobody invents one", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    for (const claim of ["color", "hint", "error", "status", "counter", "minHeight"]) {
      expect(text, claim).toContain(claim);
    }
  });

  it("renders the API table with a heading and a type for every row", () => {
    const view = openPage();
    expect(within(view.container as HTMLElement).getByRole("heading", { name: "API" })).toBeTruthy();
    for (const row of TEXTAREA_PROPS) {
      expect(row.type.length, row.name).toBeGreaterThan(0);
      expect(String(row.description).length, row.name).toBeGreaterThan(20);
    }
  });

  it("shows a keyboard table of native behaviour only, and says so", () => {
    const view = openPage();
    expect(KEYBOARD.length).toBeGreaterThanOrEqual(4);
    const headings = Array.from(view.container.querySelectorAll("th")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(headings).toContain("Key");
    expect(headings).toContain("Function");
    const keyTable = Array.from(view.container.querySelectorAll("table")).find(
      (node) => (node.querySelector("th")?.textContent ?? "").trim() === "Key",
    );
    if (!keyTable) throw new Error("the page prints no keyboard table");
    const firstCells = Array.from(keyTable.querySelectorAll("tbody tr")).map(
      (row) => row.querySelector("td") ?? null,
    );
    expect(firstCells.length).toBe(KEYBOARD.length);
    for (const binding of KEYBOARD) {
      expect(
        firstCells.some((node) => (node?.textContent ?? "").trim() === binding.keys.join("+")),
        binding.keys.join("+"),
      ).toBe(true);
    }
    const text = view.container.textContent ?? "";
    expect(text).toContain("binds no keys");
    expect(text).toContain("pointer affordance");
  });

  it("shows the tree a screen reader actually walks", () => {
    const view = openPage();
    const pre = Array.from(view.container.querySelectorAll("pre")).find((node) =>
      (node.textContent ?? "").includes("describedby"),
    );
    if (!pre) throw new Error("the page prints no accessibility tree");
    const tree = pre.textContent ?? "";
    expect(tree).toContain('textbox "Description"');
    expect(tree).toContain("41/200");
    expect(tree).toContain("no live region");
  });

  it("says the counter is never announced, and the hint is", () => {
    const view = openPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("nothing points at");
    expect(text).toContain("aria-describedby");
  });

  it("has an Internationalization topic that admits the component speaks no strings", () => {
    const view = openPage();
    const titles = Array.from(view.container.querySelectorAll("h2, h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(titles).toContain("Internationalization");
    const text = view.container.textContent ?? "";
    expect(text).toContain("contributes no words");
    expect(text).toContain("tabular-nums");
    expect(text).toContain("no directional classes");
  });

  it("renders eight worked examples", () => {
    const view = openPage();
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    for (const title of [
      "Description field",
      "All variants",
      "Validation states",
      "Character count, controlled and not",
      "Resize modes",
      "Grows with the answer",
      "Character count",
      "Gradient glow",
    ]) {
      expect(titles, title).toContain(title);
    }
  });

  it("shows the counter trap worked, with the same seed on both sides", () => {
    const view = openPage();
    expect(uncontrolledCountCode).toContain("defaultValue={SEED}");
    expect(uncontrolledCountCode).toContain("value={text}");
    const fields = Array.from(view.container.querySelectorAll("textarea"));
    const seeds = fields.filter((node) => node.value === DEFAULT_TEXT);
    // Description.tsx and CharacterCount.tsx hold their own seeds, so the pair
    // from this example is the only one sharing this text.
    expect(seeds.length).toBeGreaterThanOrEqual(2);
  });
});

describe("Textarea preview — the fixture and the kit agree", () => {
  it("predicts the counter the kit prints, before and after a keystroke", () => {
    const view = open();
    expect(kitCounter(view)).toBe(counterText({ text: DEFAULT_TEXT, limit: String(LIMIT) }));
    // Controlled here, so the kit is told: its counter is the typed length.
    expect(kitCounterLength({ text: DEFAULT_TEXT, limit: String(LIMIT) }, "abc")).toBe(3);
    typeText(view, "abc");
    expect(kitCounter(view)).toBe("3/200");
  });

  it("predicts the counter for a field the page does not hold", () => {
    const view = open();
    choose(view, HOLDS, "The field holds its own value");
    const state = { text: DEFAULT_TEXT, limit: String(LIMIT), holds: "field" };
    expect(kitCounter(view)).toBe(counterText(state));
    expect(kitCounterLength(state, "typed past it")).toBe(DEFAULT_TEXT.length);
  });

  it("keeps the counter hidden exactly when the kit hides it", () => {
    const view = open();
    flip(view, SHOW_COUNT);
    expect(kitCounter(view)).toBeNull();
    expect(caption(view)).toContain("No counter is drawn");
  });
});

/* -------------------------------------------------------------------------- *
 * The height the kit measures for itself.
 *
 * jsdom lays out nothing, so every measurement lands on the fallback line box:
 * an empty font size reads as 16px and a line-height of 1.5, which puts one
 * row at exactly 24px. That is the ruler these tests assert against — and
 * `scrollHeight`, which jsdom leaves at 0, is stubbed where growth is claimed,
 * the same way the kit's own unit tests stub it.
 * -------------------------------------------------------------------------- */

describe("Textarea preview — the height it measures", () => {
  it("takes the size floor off and the grip off once it grows", () => {
    const view = open();
    expect(field(view).className).toMatch(/min-h-\d+/);
    flip(view, AUTO_GROW);
    const classes = field(view).className;
    expect(classes).not.toMatch(/min-h-\d+/);
    const resizeTokens = classes.split(/\s+/).filter((token) => token.startsWith("resize"));
    expect(resizeTokens).toEqual(["resize-none"]);
    expect(field(view).getAttribute("rows")).toBe("1");
    // Measured on attach: one fallback row, and nothing to scroll yet.
    expect(field(view).style.height).toBe("24px");
    expect(field(view).style.overflowY).toBe("hidden");
    const words = caption(view);
    expect(words).toContain("grows with the text to 8 rows and then scrolls");
    expect(words).toContain("measured, not dragged");
    // The caption names whose bar scrolls it past the ceiling — and the
    // unit suite pins that bar's classes against the ScrollArea format.
    expect(words).toContain("the bar that scrolls it is the kit's own");
    expect(words).toContain("the ScrollArea format, steady while the field is scrollable");
  });

  it("shows the steppers only while it grows, and the element obeys them", () => {
    const view = open();
    expect(hasField(view, MIN_ROWS)).toBe(false);
    expect(hasField(view, MAX_ROWS)).toBe(false);
    flip(view, AUTO_GROW);
    expect(hasField(view, MIN_ROWS)).toBe(true);
    expect(hasField(view, MAX_ROWS)).toBe(true);
    typeInto(view, MIN_ROWS, "3");
    // `rows={3}` on the element and a floor of 3 fallback rows on the height.
    expect(field(view).getAttribute("rows")).toBe("3");
    expect(field(view).style.height).toBe("72px");
  });

  it("clamps the measured height at maxRows and turns to scroll past it", () => {
    const view = open();
    flip(view, AUTO_GROW);
    const el = field(view);
    Object.defineProperty(el, "scrollHeight", { configurable: true, value: 400 });
    // Controlled by default, so the typed value re-renders and the measure
    // effect re-runs against the stubbed content box.
    typeText(view, "a longer answer than the floor has room for");
    expect(el.style.height).toBe("192px"); // 8 fallback rows
    expect(el.style.overflowY).toBe("auto");
    typeInto(view, MAX_ROWS, "3");
    expect(el.style.height).toBe("72px");
    // `0` — the uncapped house idiom: the ceiling is off and nothing scrolls.
    typeInto(view, MAX_ROWS, "0");
    expect(el.style.height).toBe("400px");
    expect(el.style.overflowY).toBe("hidden");
  });
});
