import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { InputPlayground } from "./InputPlayground";
import InputPage, { INPUT_PROPS, KEYBOARD } from "./InputPage";
import Variants from "./examples/Variants";
import SizeLadder from "./examples/SizeLadder";
import EveryTone from "./examples/EveryTone";
import Password from "./examples/Password";
import Labeled from "./examples/Labeled";
import Validation from "./examples/Validation";
import Icons from "./examples/Icons";
import FillVsTone from "./examples/FillVsTone";
import InRow from "./examples/InRow";
import {
  DEFAULT_PLACEHOLDER,
  DEFAULT_TEXT,
  READOUT_ACTION,
  READOUT_TYPED,
  STAGE_CLASS,
  UNTYPED,
} from "./inputFixture";

/**
 * The preview is this page’s claim: the field on screen is the field the Code view
 * prints, the two elements it draws take the two class props, and the states the kit
 * owns (surface, hue, status, glyph-as-button) are visible in the DOM rather than
 * asserted from the caption.
 *
 * So these tests read what the component produced — `aria-*`, `disabled`,
 * `boxShadow`, the class list of each element — and jsdom’s limits are left alone:
 * no computed style is claimed, and `:focus-within` is exercised by moving focus,
 * which the emitter reads directly for the glow’s opacity.
 */

afterEach(cleanup);

const open = (): ReturnType<typeof render> => {
  const view = render(<InputPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: ReturnType<typeof render>): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `.${STAGE_CLASS.split(" ").join(".")}`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const field = (view: ReturnType<typeof render>): HTMLInputElement => {
  const node = stage(view).querySelector<HTMLInputElement>("input");
  if (!node) throw new Error("the stage renders no input element");
  return node;
};

/** The presentational box the surface is painted on. */
const box = (view: ReturnType<typeof render>): HTMLElement => {
  const parent = field(view).parentElement;
  if (!parent) throw new Error("the input has no field box");
  return parent;
};

const leading = (view: ReturnType<typeof render>): HTMLElement | null => {
  const first = box(view).firstElementChild;
  return first && first.tagName === "SPAN" ? (first as HTMLElement) : null;
};

const trailingButton = (view: ReturnType<typeof render>): HTMLButtonElement | null =>
  box(view).querySelector<HTMLButtonElement>("button");

const emitter = (view: ReturnType<typeof render>): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>('span[aria-hidden="true"][style]');

const readout = (view: ReturnType<typeof render>, which: string): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${which}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: ReturnType<typeof render>): string =>
  stage(view)
    .querySelector<HTMLElement>("[data-stage-caption]")
    ?.textContent?.trim() ?? "";

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (view: ReturnType<typeof render>, label: string): HTMLElement[] => {
  // One leaf <span> per label above one control, so the label is matched on a
  // childless node — a container whose whole text happens to equal a lone
  // field’s label would otherwise answer for it.
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const boxNode = node.parentElement;
    if (boxNode) seen.add(boxNode);
  }
  return Array.from(seen);
};

const controlBox = (
  view: ReturnType<typeof render>,
  label: string,
): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((node) => node.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const fieldBox = (view: ReturnType<typeof render>, label: string): HTMLElement => {
  const node = controlBox(view, label);
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

const hasField = (view: ReturnType<typeof render>, label: string): boolean =>
  controlBox(view, label) !== undefined;

/** A choice, however the chrome chose to render it: a `MultiToggle` or a `Select`. */
const choose = (view: ReturnType<typeof render>, label: string, value: string): void => {
  const node = fieldBox(view, label);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase() ||
        each.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? value },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

const flip = (view: ReturnType<typeof render>, label: string): void => {
  const node = fieldBox(view, label).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch labelled "${label}"`);
  fireEvent.click(node);
};

const typeInto = (
  view: ReturnType<typeof render>,
  label: string,
  value: string,
): void => {
  const node = fieldBox(view, label);
  const input = node.querySelector("input, textarea");
  if (!input) throw new Error(`no text box for "${label}"`);
  fireEvent.change(input, { target: { value } });
};

const pickSwatch = (view: ReturnType<typeof render>, label: string, hue: string): void => {
  fireEvent.click(within(fieldBox(view, label)).getByRole("button", { name: hue }));
};

const showCode = (view: ReturnType<typeof render>): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

// The reader-facing labels, spelled exactly as the config spells them.
const VALUE = "defaultValue — the text the field opens with";
const TYPE = "type — what the browser treats the field as";
const PLACEHOLDER = "placeholder — what an empty field hints";
const NAME = "name — the key the value is submitted under";
const MAX_LENGTH = "maxLength — where the browser stops the reader";
const READ_ONLY = "readOnly — readable, selectable, uneditable";
const REQUIRED = "required — the browser insists on a value";
const DISABLED = "disabled — off, and out of the tab order";
const SIZE = "size — the shared xs–xl rung";
const LINES = "lines — reserve room for two lines of text";
const VARIANT = "variant — which of the six surfaces";
const TONE = "tone — the hue focus, icons and the glow follow";
const FILL_TONE = "fillTone — a hue for the fill alone";
const GLOW = "glowIntensity — how loud the emitter is at rest";
const FROM = "gradientFrom — the lobe on the left";
const TO = "gradientTo — the lobe on the right";
const STATUS = "validationStatus — the field’s own verdict";
const LEADING = "leadingIcon — a glyph before the text";
const TRAILING = "trailingIcon — a glyph after the text";
const CLICKABLE = "onTrailingIconClick — make that glyph a button";
const TRAILING_LABEL = "trailingIconLabel — the name that button is announced by";
const UNSTYLED = "unstyled — no surface at all, only the classes handed over";
const FULL_HEIGHT = "fullHeight — stretch to the height the parent gives";
const IN_ROW = "in a FieldRow — the row’s control band decides the width";
const CLASS = "className — added to the field box";
const INPUT_CLASS = "inputClassName — added to the inner input element";
const ARIA_LABEL = "aria-label — the field’s name, when no label element carries it";

describe("Input preview — the field on the stage", () => {
  it("mounts a native input seeded with the text the snippet prints", () => {
    const view = open();
    const input = field(view);
    expect(input.tagName).toBe("INPUT");
    expect(input.value).toBe(DEFAULT_TEXT);
    expect(input.getAttribute("readonly")).toBeNull();
  });

  it("presents the box as a span and keeps the input the only text element", () => {
    const view = open();
    expect(box(view).tagName).toBe("SPAN");
    expect(box(view).className).toContain("group");
    expect(box(view).className).toContain("flex");
    expect(stage(view).querySelectorAll("input")).toHaveLength(1);
  });

  it("lets the reader type, and reports what the browser handed back", () => {
    const view = open();
    expect(readout(view, READOUT_TYPED)).toBe(UNTYPED);
    fireEvent.change(field(view), { target: { value: "harbour@kelp.test" } });
    expect(readout(view, READOUT_TYPED)).toContain("harbour@kelp.test");
  });

  it("opens with the hint it was handed", () => {
    const view = open();
    expect(field(view).placeholder).toBe(DEFAULT_PLACEHOLDER);
    typeInto(view, PLACEHOLDER, "");
    expect(field(view).placeholder).toBe("");
  });

  it("says what it drew, in the reader’s language", () => {
    const view = open();
    const said = caption(view);
    expect(said).toContain("flat bordered box");
    expect(said).toContain("blue, the kit’s own default");
    expect(said).toContain("md rung");
    expect(said).toContain(`opens holding “${DEFAULT_TEXT}”`);
  });

  it("starts a new field when the text it opens with changes", () => {
    const view = open();
    fireEvent.change(field(view), { target: { value: "typed then forgot" } });
    typeInto(view, VALUE, "");
    expect(field(view).value).toBe("");
    expect(readout(view, READOUT_TYPED)).toBe(UNTYPED);
  });
});

describe("Input preview — the half the browser owns", () => {
  it("hands the type straight to the element", () => {
    const view = open();
    choose(view, TYPE, "Password");
    expect(field(view).type).toBe("password");
    choose(view, TYPE, "Email");
    expect(field(view).type).toBe("email");
  });

  it("carries the name, the ceiling and the two refusals to the element", () => {
    const view = open();
    expect(field(view).maxLength).toBe(-1);
    typeInto(view, NAME, "email");
    choose(view, MAX_LENGTH, "24 characters");
    flip(view, READ_ONLY);
    flip(view, REQUIRED);
    expect(field(view).name).toBe("email");
    expect(field(view).maxLength).toBe(24);
    expect(field(view).readOnly).toBe(true);
    expect(field(view).required).toBe(true);
    expect(field(view).disabled).toBe(false);
  });

  it("switches the field off without repainting it", () => {
    const view = open();
    flip(view, DISABLED);
    expect(field(view).disabled).toBe(true);
    expect(box(view).className).toContain("opacity-60");
    expect(box(view).className).toContain("cursor-not-allowed");
  });

  it("masks the text when the type asks for it, and the caption says so", () => {
    const view = open();
    choose(view, TYPE, "Password");
    expect(field(view).type).toBe("password");
    expect(caption(view)).toContain("masking whatever is typed");
  });
});

describe("Input preview — the six surfaces", () => {
  it("draws the flat box the theme defines", () => {
    const view = open();
    expect(box(view).className).toContain("border-neutral-300");
    expect(box(view).className).toContain("bg-white");
    expect(box(view).className).toContain("rounded-lg");
  });

  it("gives the elevated box a shadow and the ghost box its rung ladder", () => {
    const view = open();
    choose(view, VARIANT, "elevated");
    expect(box(view).className).toContain("shadow-sm");
    choose(view, VARIANT, "ghost");
    const said = box(view).className;
    // Ghost has no border to speak of at rest; the ladder comes from the tone,
    // and the rim stays one rung under the fill’s hover step.
    expect(said).toContain("border-transparent");
    expect(said).toContain("bg-blue-100");
    expect(said).toContain("hover:bg-blue-200");
    expect(said).toContain("hover:border-blue-300");
    // An achromatic hue rides the whole ladder one rung up.
    pickSwatch(view, TONE, "gray");
    const grey = box(view).className;
    expect(grey).toContain("bg-gray-200");
    expect(grey).toContain("hover:bg-gray-300");
    expect(grey).toContain("hover:border-gray-400");
  });

  it("leaves the underline as a rule with no box and no stray ring", () => {
    const view = open();
    choose(view, VARIANT, "underline");
    const said = box(view).className;
    expect(said).toContain("rounded-none");
    expect(said).toContain("border-b");
    expect(said).toContain("bg-transparent");
    expect(said).not.toContain("focus-within:ring-2");
    // It keeps the tone’s focus border, which is the only hint it can give.
    expect(said).toContain("focus-within:border-blue-400");
  });

  it("makes the glass field sheer and blurred", () => {
    const view = open();
    choose(view, VARIANT, "glass");
    expect(box(view).className).toContain("bg-white/45");
    expect(box(view).className).toContain("backdrop-blur-md");
  });

  it("steps the padding, the text and the icon together up the ladder", () => {
    const view = open();
    expect(box(view).className).toContain("px-3 py-2");
    expect(field(view).className).toContain("text-sm");
    choose(view, SIZE, "xl");
    expect(box(view).className).toContain("px-5 py-3");
    expect(field(view).className).toContain("text-base");
    expect(caption(view)).toContain("xl rung");
  });

  it("gives the underline its own vertical pair at the same rung", () => {
    const view = open();
    choose(view, SIZE, "xl");
    choose(view, VARIANT, "underline");
    expect(box(view).className).toContain("pt-3 pb-4");
    expect(box(view).className).not.toContain("px-5");
  });

  it("floors the box at two lines when they are reserved", () => {
    const view = open();
    expect(box(view).className).not.toContain("min-h-");
    choose(view, LINES, "Two lines — a floor, not a textarea");
    expect(box(view).className).toContain("min-h-[54px]");
  });
});

describe("Input preview — the hue, and the fill that may disagree with it", () => {
  it("keeps the tone’s three announcements inset and in the tone", () => {
    const view = open();
    choose(view, LEADING, "Search");
    pickSwatch(view, TONE, "rose");
    expect(box(view).className).toContain("focus-within:border-rose-400");
    expect(box(view).className).toContain("focus-within:ring-inset");
    expect(box(view).className).toContain("focus-within:ring-rose-400/60");
    expect(leading(view)!.className).toContain("group-focus-within:text-rose-500");
  });

  it("moves the fill alone, so a rose field still focuses blue", () => {
    const view = open();
    pickSwatch(view, FILL_TONE, "rose");
    const said = box(view).className;
    // The flat recipe is the pale `-50` rung, not `ghost`’s `-100`.
    expect(said).toContain("bg-rose-50");
    expect(said).toContain("dark:bg-rose-500/10");
    expect(said).not.toContain("bg-white");
    expect(said).toContain("focus-within:border-blue-400");
  });

  it("lets the two hues disagree with each other", () => {
    const view = open();
    pickSwatch(view, TONE, "rose");
    pickSwatch(view, FILL_TONE, "amber");
    const said = box(view).className;
    expect(said).toContain("focus-within:border-rose-400");
    expect(said).toContain("bg-amber-50");
  });

  it("promises nothing on the variant that paints no box", () => {
    const view = open();
    choose(view, VARIANT, "underline");
    const before = box(view).className;
    pickSwatch(view, FILL_TONE, "amber");
    expect(box(view).className).toBe(before);
  });

  it("tints the glass wash only once a tone is asked for", () => {
    const view = open();
    choose(view, VARIANT, "glass");
    expect(box(view).className).toContain("bg-white/45");
    pickSwatch(view, TONE, "violet");
    expect(box(view).className).toContain("bg-violet-100/45");
    expect(caption(view)).toContain("violet owns focus");
  });
});

describe("Input preview — the verdict the field wears", () => {
  it("paints the status border and takes the variant’s colour out of the fight", () => {
    const view = open();
    choose(view, STATUS, "Error — a rose border and ring");
    const said = box(view).className;
    expect(said).toContain("border-rose-500");
    expect(said).not.toContain("border-neutral-300");
  });

  it("sets aria-invalid on the element, and leaves it off with no status", () => {
    const view = open();
    expect(field(view).getAttribute("aria-invalid")).toBeNull();
    choose(view, STATUS, "Error — a rose border and ring");
    expect(field(view).getAttribute("aria-invalid")).toBe("true");
  });

  it("hands the focus ring to the status, so only one of them speaks", () => {
    const view = open();
    expect(box(view).className).toContain("focus-within:ring-blue-400/60");
    choose(view, STATUS, "Error — a rose border and ring");
    const said = box(view).className;
    expect(said).not.toContain("focus-within:ring-blue-400/60");
    expect(said).toContain("focus-within:ring-rose-500/60");
  });

  it("is emerald on the way out", () => {
    const view = open();
    choose(view, STATUS, "Success — an emerald border and ring");
    expect(box(view).className).toContain("border-emerald-500");
    expect(caption(view)).toContain("success border");
  });
});

describe("Input preview — the one variant with an emitter", () => {
  it("wraps the field in its own padded, clipped box", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    const wrap = box(view).parentElement!;
    expect(wrap.className).toContain("overflow-hidden");
    expect(wrap.className).toContain("rounded-[28px]");
    expect(wrap.className).toContain("p-4");
  });

  it("glows in the tone’s two Tailwind shades, and says nothing to a reader", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    const glow = emitter(view)!;
    expect(glow.getAttribute("aria-hidden")).toBe("true");
    expect(glow.style.boxShadow).toContain("var(--color-blue-600)");
    expect(glow.style.boxShadow).toContain("var(--color-blue-400)");
    expect(glow.style.opacity).toBe("0.1");
  });

  it("makes intensity the shadow’s geometry and opacity, not a different colour", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    choose(view, GLOW, "strong");
    const glow = emitter(view)!;
    expect(glow.style.opacity).toBe("0.45");
    expect(box(view).parentElement!.className).toContain("p-10");
    expect(glow.className).toContain("inset-10");
  });

  it("brightens when the field takes focus, and settles when it loses it", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    const glow = emitter(view)!;
    expect(glow.style.opacity).toBe("0.1");
    fireEvent.focus(field(view));
    expect(emitter(view)!.style.opacity).toBe("0.22");
    fireEvent.blur(field(view));
    expect(emitter(view)!.style.opacity).toBe("0.1");
  });

  it("lets the app overrule the two shades", () => {
    const view = open();
    choose(view, VARIANT, "gradient");
    typeInto(view, FROM, "#123456");
    typeInto(view, TO, "#654321");
    const glow = emitter(view)!;
    expect(glow.style.boxShadow).toContain("#123456");
    expect(glow.style.boxShadow).toContain("#654321");
    expect(glow.style.boxShadow).not.toContain("var(--color-blue-600)");
  });

  it("keeps the emitter for the gradient alone", () => {
    const view = open();
    expect(emitter(view)).toBeNull();
    choose(view, VARIANT, "glass");
    expect(emitter(view)).toBeNull();
  });

  it("hides the emitter’s own levers until they mean something", () => {
    const view = open();
    expect(hasField(view, GLOW)).toBe(false);
    expect(hasField(view, FROM)).toBe(false);
    choose(view, VARIANT, "gradient");
    expect(hasField(view, GLOW)).toBe(true);
    expect(hasField(view, FROM)).toBe(true);
  });
});

describe("Input preview — what sits at either end", () => {
  it("draws the leading glyph as a flex sibling before the text", () => {
    const view = open();
    expect(leading(view)).toBeNull();
    choose(view, LEADING, "Search");
    const glyph = leading(view)!;
    expect(glyph.className).toContain("mr-2");
    expect(glyph.querySelector("svg")).not.toBeNull();
  });

  it("keeps an idle trailing glyph out of the accessibility tree", () => {
    const view = open();
    choose(view, TRAILING, "EyeOpen");
    expect(trailingButton(view)).toBeNull();
    const glyph = box(view).lastElementChild as HTMLElement;
    expect(glyph.className).toContain("pointer-events-none");
    expect(glyph.tagName).toBe("SPAN");
  });

  it("makes it a real button once it has something to do", () => {
    const view = open();
    choose(view, TRAILING, "EyeOpen");
    flip(view, CLICKABLE);
    const button = trailingButton(view)!;
    expect(button.getAttribute("type")).toBe("button");
    // Unnamed, the kit’s translated default is the only name it can have.
    expect(button.getAttribute("aria-label")).toBe("Input action");
    expect(readout(view, READOUT_TYPED)).toBeDefined();
  });

  it("announces the button by the app’s words when it is given any", () => {
    const view = open();
    choose(view, TRAILING, "EyeOpen");
    flip(view, CLICKABLE);
    typeInto(view, TRAILING_LABEL, "Reveal the code");
    expect(trailingButton(view)!.getAttribute("aria-label")).toBe("Reveal the code");
    fireEvent.click(trailingButton(view)!);
    expect(readout(view, READOUT_ACTION)).toBe("Reveal the code");
  });

  it("falls back to the glyph’s own name when the button is unnamed", () => {
    const view = open();
    choose(view, TRAILING, "EyeClosed");
    flip(view, CLICKABLE);
    fireEvent.click(trailingButton(view)!);
    expect(readout(view, READOUT_ACTION)).toBe("EyeClosed pressed");
  });

  it("hides the name field while there is no button to name", () => {
    const view = open();
    choose(view, TRAILING, "EyeOpen");
    expect(hasField(view, TRAILING_LABEL)).toBe(false);
    flip(view, CLICKABLE);
    expect(hasField(view, TRAILING_LABEL)).toBe(true);
  });

  it("makes the button follow the field it lives in", () => {
    const view = open();
    choose(view, TRAILING, "EyeOpen");
    flip(view, CLICKABLE);
    expect(trailingButton(view)!.disabled).toBe(false);
    flip(view, DISABLED);
    expect(trailingButton(view)!.disabled).toBe(true);
  });

  it("sizes the button off the same rung as everything else", () => {
    const view = open();
    choose(view, TRAILING, "EyeOpen");
    flip(view, CLICKABLE);
    expect(trailingButton(view)!.className).toContain("h-5 w-5");
    choose(view, SIZE, "xl");
    expect(trailingButton(view)!.className).toContain("h-6 w-6");
    expect(trailingButton(view)!.className).toContain("focus-visible:ring-blue-400/60");
  });
});

describe("Input preview — fit", () => {
  it("strips the surface without stripping the layout", () => {
    const view = open();
    flip(view, UNSTYLED);
    const said = box(view).className;
    expect(said).not.toContain("rounded-lg");
    expect(said).not.toContain("border-neutral-300");
    expect(said).not.toContain("focus-within:ring-2");
    // Padding and the disabled dimming belong to the layout, not the paint.
    expect(said).toContain("px-3 py-2");
    flip(view, DISABLED);
    expect(box(view).className).toContain("opacity-60");
  });

  it("stretches when the parent, or the row, asks for it", () => {
    const view = open();
    expect(box(view).className).not.toContain("h-full");
    flip(view, FULL_HEIGHT);
    expect(box(view).className).toContain("h-full");
  });

  it("lets a FieldRow own the width, and says so in the snippet’s own markup", () => {
    const view = open();
    expect(stage(view).querySelector("[data-field-row]")).toBeNull();
    flip(view, IN_ROW);
    const row = stage(view).querySelector("[data-field-row]");
    expect(row).not.toBeNull();
    expect(row!.contains(box(view))).toBe(true);
    // Inside the row the box opts into the band the same way fullHeight does.
    expect(box(view).className).toContain("h-full");
  });

  it("hands each class to the element it was written for", () => {
    const view = open();
    typeInto(view, CLASS, "max-w-sm");
    typeInto(view, INPUT_CLASS, "tabular-nums");
    expect(box(view).className).toContain("max-w-sm");
    expect(field(view).className).toContain("tabular-nums");
    expect(box(view).className).not.toContain("tabular-nums");
  });

  it("names the field when no label element can", () => {
    const view = open();
    expect(field(view).getAttribute("aria-label")).toBeNull();
    typeInto(view, ARIA_LABEL, "Work email");
    expect(field(view).getAttribute("aria-label")).toBe("Work email");
  });
});

describe("Input preview — the Code view is the same field", () => {
  it("prints the surface, the hue and the glyphs the stage is showing", () => {
    const view = open();
    choose(view, VARIANT, "glass");
    pickSwatch(view, TONE, "teal");
    choose(view, LEADING, "Key");
    choose(view, TRAILING, "EyeOpen");
    flip(view, CLICKABLE);
    const code = showCode(view);
    expect(code).toContain('variant="glass"');
    expect(code).toContain('tone="teal"');
    expect(code).toContain('leadingIcon="Key"');
    expect(code).toContain('trailingIcon="EyeOpen"');
    expect(code).toContain("onTrailingIconClick=");
    expect(code).toContain(`defaultValue="${DEFAULT_TEXT}"`);
  });

  it("prints the row as markup, never as a prop", () => {
    const view = open();
    flip(view, IN_ROW);
    const code = showCode(view);
    expect(code).toContain("<FieldRow");
    expect(code).not.toContain("inFieldRow");
  });
});

describe("Input page — the tables the playground is read with", () => {
  const openPage = (): ReturnType<typeof render> => {
    const view = render(<InputPage />);
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    return view;
  };

  it("lists the props the component declares, one row each", () => {
    const view = openPage();
    const table = Array.from(view.container.querySelectorAll("table")).find(
      (each) =>
        Array.from(each.querySelectorAll("th")).some(
          (head) => (head.textContent ?? "").trim().toLowerCase() === "prop",
        ),
    );
    if (!table) throw new Error("no props table on the page");
    const rows = Array.from(table.querySelectorAll("tbody tr")).map(
      (row) => row.querySelector("code")?.textContent?.trim() ?? "",
    );
    expect(rows).toHaveLength(INPUT_PROPS.length);
    for (const name of [
      "size",
      "lines",
      "variant",
      "tone",
      "color",
      "fillTone",
      "validationStatus",
      "unstyled",
      "fullHeight",
      "wrapperClassName",
    ]) {
      expect(rows).toContain(name);
    }
  });

  it("lists exactly the keys the source binds, and no invented ones", () => {
    const view = openPage();
    const keyboard = Array.from(view.container.querySelectorAll("table")).find(
      (table) =>
        Array.from(table.querySelectorAll("th")).some(
          (head) => (head.textContent ?? "").trim().toLowerCase() === "key",
        ),
    );
    if (!keyboard) throw new Error("no keyboard table on the page");
    expect(
      Array.from(keyboard.querySelectorAll("tbody tr")).map(
        (row) => row.querySelector("td")?.textContent?.trim(),
      ),
    ).toEqual(["Tab", "Enter+Space", "Any other key"]);
    expect(KEYBOARD).toHaveLength(3);
    const said = keyboard.textContent ?? "";
    // The component attaches no key handler, so it may not claim any binding.
    expect(said).not.toContain("Escape");
    expect(said).not.toContain("Arrow");
    expect(said).not.toContain("Ctrl+");
    expect(said).not.toContain("Tab+");
  });

  it("keeps source citations out of the controls the reader clicks", () => {
    const view = openPage();
    const labels = Array.from(view.container.querySelectorAll("span")).filter(
      (node) => node.childElementCount === 0 && !node.closest("button"),
    );
    const texts = labels.map((node) => (node.textContent ?? "").trim());
    expect(texts.length).toBeGreaterThan(20);
    for (const text of texts) {
      // The same definition the inventory audit applies, so a label cannot pass
      // one and fail the other: `(:44,:139)` is scaffolding, not a name.
      expect(hasCitation(text), `label "${text}" carries a citation`).toBe(false);
    }
    expect(hasCitation(caption(view))).toBe(false);
  });
});

describe("Input examples — the claims the page makes", () => {
  it("draws six surfaces, and tints the glass one only when a tone is asked for", () => {
    const view = render(<Variants />);
    const boxes = Array.from(view.container.querySelectorAll("span")).filter((node) =>
      node.className.includes("items-center"),
    );
    expect(boxes.length).toBeGreaterThanOrEqual(7);
    const classes = boxes.map((node) => node.className);
    expect(classes.some((said) => said.includes("bg-white/45"))).toBe(true);
    expect(classes.some((said) => said.includes("bg-blue-100/45"))).toBe(true);
    expect(view.container.querySelector('[class*="rounded-[28px]"]')).not.toBeNull();
  });

  it("steps the whole ladder, not three rungs of it", () => {
    const view = render(<SizeLadder />);
    const inputs = Array.from(view.container.querySelectorAll("input"));
    expect(inputs).toHaveLength(5);
    expect(inputs[0].parentElement!.className).toContain("px-2");
    expect(inputs[4].parentElement!.className).toContain("px-5");
    expect(inputs[0].className).toContain("text-xs");
    expect(inputs[4].className).toContain("text-base");
  });

  it("carries all 21 true colours, each one’s own focus border", () => {
    const view = render(<EveryTone />);
    expect(view.container.querySelectorAll("input")).toHaveLength(21);
    const emerald = Array.from(view.container.querySelectorAll("input")).find(
      (each) => each.placeholder === "emerald",
    )!;
    expect(emerald.parentElement!.className).toContain("focus-within:border-emerald-400");
  });

  it("pairs the field with FormField, which is what gives it a name", () => {
    const view = render(<Labeled />);
    const inputs = Array.from(view.container.querySelectorAll("input"));
    expect(inputs).toHaveLength(2);
    const described = inputs[1].getAttribute("aria-describedby");
    expect(described).toBeTruthy();
    expect(view.container.querySelector(`#${described}`)?.textContent).toContain(
      "exact matches",
    );
    expect(inputs[0].parentElement!.querySelector("svg")).toBeNull();
    expect(inputs[1].parentElement!.querySelector("svg")).not.toBeNull();
  });

  it("paints the verdict and lets FormField explain it in words", () => {
    const view = render(<Validation />);
    const inputs = Array.from(view.container.querySelectorAll("input"));
    expect(inputs[0].getAttribute("aria-invalid")).toBe("true");
    expect(inputs[0].parentElement!.className).toContain("border-rose-500");
    expect(inputs[1].parentElement!.className).toContain("border-emerald-500");
    expect(view.container.textContent).toContain("does not look valid");
    expect(view.container.textContent).toContain("You can change this later.");
  });

  it("shows icons leading and trailing, and keeps the idle one silent", () => {
    const view = render(<Icons />);
    const inputs = Array.from(view.container.querySelectorAll("input"));
    expect(inputs).toHaveLength(2);
    expect(inputs[0].parentElement!.querySelectorAll("svg")).toHaveLength(1);
    const password = inputs[1].parentElement!;
    expect(password.querySelectorAll("svg")).toHaveLength(2);
    expect(password.querySelector("button")).toBeNull();
    expect(password.lastElementChild!.className).toContain("pointer-events-none");
  });

  it("moves only the fill, leaving every state colour with the tone", () => {
    const view = render(<FillVsTone />);
    const inputs = Array.from(view.container.querySelectorAll("input"));
    expect(inputs).toHaveLength(4);
    // Each variant paints the rose fill in its own depth: the bordered boxes
    // take the pale `-50`, glass the `100/45` wash, ghost the `-100` rung of
    // its ladder, gradient a sheer `50/80` under the glow.
    const fill = (input: HTMLInputElement): string => {
      const nodes = [input.parentElement, input.parentElement?.parentElement];
      for (const node of nodes) {
        const said = node?.className.match(/bg-rose-\S+/)?.[0];
        if (said) return said;
      }
      return "";
    };
    expect(fill(inputs[0])).toBe("bg-rose-50");
    expect(fill(inputs[1])).toBe("bg-rose-100/45");
    expect(fill(inputs[2])).toBe("bg-rose-100");
    expect(fill(inputs[3])).toBe("bg-rose-50/80");
    // And every one of them still focuses blue, because the affordances are
    // the tone’s, not the fill’s.
    for (const input of inputs) {
      expect(input.parentElement!.className).toContain("focus-within:border-blue-400");
    }
  });

  it("gives the password field a reveal button that actually reveals", () => {
    const view = render(<Password />);
    const input = view.container.querySelector<HTMLInputElement>("input")!;
    expect(input.type).toBe("password");
    const button = view.container.querySelector<HTMLButtonElement>("button")!;
    expect(button.getAttribute("aria-label")).toBeTruthy();
    fireEvent.click(button);
    expect(input.type).toBe("text");
  });

  it("lets the row own the height when the field is not alone", () => {
    const view = render(<InRow />);
    const row = view.container.querySelector("[data-field-row]");
    expect(row).not.toBeNull();
    const input = Array.from(view.container.querySelectorAll("input")).find(
      (each) => each.placeholder === "name…",
    )!;
    expect(input.parentElement!.className).toContain("h-full");
    expect(row!.contains(input)).toBe(true);
  });
});
