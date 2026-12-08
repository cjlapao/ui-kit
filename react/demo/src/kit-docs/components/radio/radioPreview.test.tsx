import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { RadioPlayground } from "./RadioPlayground";
import { RADIOGROUP_PROPS } from "./RadioPage";
import {
  DESCRIPTION_EXAMPLE,
  FIRST_OPTION,
  MESSAGE_EXAMPLE,
  OPTIONS,
  STAGE_CLASS,
} from "./radioStage";

/**
 * The preview is the page's claim that the tag it prints is the thing that
 * paints, so these tests read the DOM the pair really produces rather than
 * trusting the prose: one native radio per option, all under one `name`, a
 * `<label>` row that wraps instead of pointing, and a selection the browser —
 * through the group — decides.
 */

const open = (): ReturnType<typeof render> => {
  const view = render(<RadioPlayground />);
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

const theGroup = (view: ReturnType<typeof render>): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>('[role="radiogroup"]');
  if (!node) throw new Error("no radiogroup in the preview");
  return node;
};

const theInputs = (view: ReturnType<typeof render>): HTMLInputElement[] =>
  Array.from(
    stage(view).querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  );

const theInput = (view: ReturnType<typeof render>): HTMLInputElement => {
  const inputs = theInputs(view);
  if (inputs.length !== OPTIONS.length) {
    throw new Error(`expected ${OPTIONS.length} radios, saw ${inputs.length}`);
  }
  return inputs[0];
};

/** The drawn circle — the input's first `aria-hidden` sibling (:324-351). */
const theBox = (view: ReturnType<typeof render>): HTMLElement => {
  const node = theInput(view).nextElementSibling as HTMLElement | null;
  if (!node || node.getAttribute("aria-hidden") !== "true") {
    throw new Error("no drawn circle beside the input");
  }
  return node;
};

/** The dot — the circle's next sibling, the last drawn layer (:353-366). */
const theDot = (view: ReturnType<typeof render>): HTMLElement => {
  const node = theBox(view).nextElementSibling as HTMLElement | null;
  if (!node || node.getAttribute("aria-hidden") !== "true") {
    throw new Error("no drawn dot after the circle");
  }
  return node;
};

/** The option's row is a real `<label>` containing the input (:426-437). */
const theRow = (view: ReturnType<typeof render>): HTMLElement => {
  const node = theInput(view).closest("label");
  if (!node) throw new Error("the input is not inside a label row");
  return node;
};

const boxClasses = (view: ReturnType<typeof render>): string =>
  theBox(view).getAttribute("class") ?? "";

const dotClasses = (view: ReturnType<typeof render>): string =>
  theDot(view).getAttribute("class") ?? "";

const rowClasses = (view: ReturnType<typeof render>): string =>
  theRow(view).getAttribute("class") ?? "";

/** The options wrapper inside the provider (`:236-245`). */
const optionsClasses = (view: ReturnType<typeof render>): string => {
  // The heading wrapper is a `flex-col` span too, so the discriminator is
  // *holding the radios* — and the wrapper precedes the option rows.
  const node = Array.from(theGroup(view).querySelectorAll("span")).find(
    (candidate) =>
      candidate.querySelector('input[type="radio"]') !== null &&
      /flex-(row|col)/.test(candidate.getAttribute("class") ?? ""),
  );
  if (!node) throw new Error("no options wrapper");
  return node.getAttribute("class") ?? "";
};

const captions = (view: ReturnType<typeof render>): string =>
  Array.from(stage(view).querySelectorAll("p"))
    .map((node) => node.textContent ?? "")
    .join(" ");

/**
 * The controls column prints a field label in a `<span>`, and an accordion
 * group title is a `<span>` too — but a group title lives inside the
 * disclosure button; a field label never does.
 */
const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelBoxes = (
  view: ReturnType<typeof render>,
  label: string,
): HTMLElement[] =>
  Array.from(view.container.querySelectorAll("span"))
    .filter(
      (node) =>
        (node.textContent ?? "").trim() === label &&
        !node.closest("button") &&
        !node.closest("[aria-expanded]"),
    )
    .map((span) => span.parentElement)
    .filter((box): box is HTMLElement => box !== null);

const controlBox = (
  view: ReturnType<typeof render>,
  label: string,
): HTMLElement | undefined => {
  const boxes = labelBoxes(view, label);
  return boxes.find((box) => box.querySelector(CONTROL_ROW)) ?? boxes[0];
};

const fieldBox = (view: ReturnType<typeof render>, label: string): HTMLElement => {
  const box = controlBox(view, label);
  if (!box) throw new Error(`no control labelled "${label}" in the controls`);
  return box;
};

const hasField = (view: ReturnType<typeof render>, label: string): boolean =>
  controlBox(view, label) !== undefined;

/** A choice, however the chrome chose to render it: a `MultiToggle` or a `Select`. */
const choose = (
  view: ReturnType<typeof render>,
  label: string,
  value: string,
): void => {
  const box = fieldBox(view, label);
  const select = box.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (node) =>
        node.textContent?.trim() === value || node.getAttribute("value") === value,
    );
    if (!option) throw new Error(`"${value}" is not an option of "${label}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? value },
    });
    return;
  }
  const button = Array.from(box.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  if (!button) throw new Error(`"${value}" is not an option of "${label}"`);
  fireEvent.click(button);
};

const chooseSwatch = (
  view: ReturnType<typeof render>,
  tone: string,
  label = "Tone",
): void => {
  fireEvent.click(
    within(fieldBox(view, label)).getByRole("button", { name: tone }),
  );
};

/** The chrome puts one knob's label and its switch in the same `<label>` row. */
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
  const input = fieldBox(view, label).querySelector("input");
  if (!input) throw new Error(`no text box for "${label}"`);
  fireEvent.change(input, { target: { value } });
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Radio preview", () => {
  it("is one native radio per option, all sharing one name (:148, :242,:309)", () => {
    const view = open();
    const inputs = theInputs(view);
    expect(inputs).toHaveLength(OPTIONS.length);
    for (const input of inputs) {
      expect(input.type).toBe("radio");
      // An invisible overlay, not `sr-only` — and still pointer-enabled, or
      // the tone hover rim would never fire (Radio.tsx:303-307).
      expect(input.getAttribute("class")).toContain("opacity-0");
      expect(input.getAttribute("class")).toContain("appearance-none");
      expect(input.getAttribute("class")).not.toContain("pointer-events-none");
    }
    const names = new Set(inputs.map((input) => input.getAttribute("name")));
    expect(names.size).toBe(1);
    expect([...names][0]).toMatch(/^radiogroup-/);
  });

  it("draws circle and dot as siblings a reader never hears (:324-366)", () => {
    const view = open();
    const input = theInput(view);
    expect(theBox(view).tagName).toBe("SPAN");
    expect(theDot(view).tagName).toBe("SPAN");
    // Siblings, never children — `peer-*` is a general-sibling selector.
    expect(input.nextElementSibling).toBe(theBox(view));
    expect(theBox(view).nextElementSibling).toBe(theDot(view));
    expect(boxClasses(view)).toContain("border-2");
    expect(dotClasses(view)).toContain("scale-50");
    expect(dotClasses(view)).toContain("peer-checked:opacity-100");
    // Nothing under the control is a second control or a second name.
    expect(stage(view).querySelectorAll('[aria-hidden="true"]')).toHaveLength(
      OPTIONS.length * 2,
    );
  });

  it("names the group through the heading, not the options (:210,:225)", () => {
    const view = open();
    const group = theGroup(view);
    const labelledBy = group.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const heading = view.container.querySelector(`#${CSS.escape(labelledBy ?? "")}`);
    expect(heading?.textContent).toContain("Billing cycle");
    // Each option is named by its own wrapping row, not by pointing.
    expect(theInput(view).closest("label")).not.toBeNull();
    expect(theInput(view).getAttribute("aria-labelledby")).toBeNull();
  });

  it("stays quiet when a description alone names the group (:146)", () => {
    // Before the warning test: the development warning is deduplicated per
    // component, so the quiet case has to be heard first.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const view = open();
    typeInto(view, "Description", DESCRIPTION_EXAMPLE);
    typeInto(view, "Heading", "");
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes("<RadioGroup> has no accessible name"),
      ),
    ).toBe(false);
  });

  it("warns in development when the group has no name at all (:146)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const view = open();
    typeInto(view, "Heading", "");
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes("<RadioGroup> has no accessible name"),
      ),
    ).toBe(true);
  });

  it("hands a reader the description and the message in one aria-describedby (:203-204,:211)", () => {
    const view = open();
    typeInto(view, "Description", DESCRIPTION_EXAMPLE);
    choose(view, "Validation", "error");
    const group = theGroup(view);
    // The div is not given an `id` by the playground, so the base of every
    // generated id is read back off the heading's own (`{base}-label`, :135-137).
    const labelledBy = group.getAttribute("aria-labelledby") ?? "";
    const base = labelledBy.replace(/-label$/, "");
    expect(base).not.toBe(labelledBy);
    expect(group.getAttribute("aria-describedby")).toBe(
      `${base}-description ${base}-message`,
    );
    expect(group.getAttribute("aria-invalid")).toBe("true");
    // Options keep their own describedby — their ids are per option.
    expect(theInput(view).getAttribute("aria-describedby")).toBeNull();
  });

  it("selects through the group and reports it once (:164-170)", () => {
    const view = open();
    const inputs = theInputs(view);
    fireEvent.click(inputs[2]);
    expect(inputs[2].checked).toBe(true);
    expect(inputs[0].checked).toBe(false);
    expect(captions(view)).toContain("Selected: Annual");
    // One selection event, from one activation.
    fireEvent.click(inputs[2]);
    expect(captions(view)).toContain("Selected: Annual");
  });

  it("seeds the uncontrolled group and lets it go (:73,:155-157)", () => {
    const view = open();
    flip(view, "Starts selected");
    expect(theInput(view).checked).toBe(true);
    expect(captions(view)).toContain(`Opens on ${FIRST_OPTION}`);
  });

  it("moves a controlled group only through the app's own state (:154-158)", () => {
    const view = open();
    flip(view, "Controlled by state");
    expect(theInput(view).checked).toBe(true); // plan opens on Monthly
    const inputs = theInputs(view);
    fireEvent.click(inputs[1]);
    expect(inputs[1].checked).toBe(true);
    expect(inputs[0].checked).toBe(false);
    expect(captions(view)).toContain('plan is "Quarterly"');
  });

  it("puts the real attribute on every input when disabled, and dims each row (:317)", () => {
    const view = open();
    flip(view, "Disabled");
    for (const input of theInputs(view)) {
      expect(input.disabled).toBe(true);
    }
    expect(rowClasses(view)).toContain("opacity-60");
    expect(rowClasses(view)).toContain("cursor-not-allowed");
  });

  it("marks every option required, the group aria-required, and hides the asterisk (:318,:213)", () => {
    const view = open();
    flip(view, "Required");
    for (const input of theInputs(view)) {
      expect(input.required).toBe(true);
    }
    expect(theGroup(view).getAttribute("aria-required")).toBe("true");
    // The row contains the circle and the dot too — both `aria-hidden`. The
    // asterisk is the one hiding inside the label's own span (:404-411).
    const asterisk = theRow(view).querySelector<HTMLElement>(
      'span[class*="font-medium"] span[aria-hidden="true"]',
    );
    expect(asterisk?.textContent).toBe("*");
  });

  it("marks the group, not every circle, when validation says error (:212)", () => {
    const view = open();
    choose(view, "Variant", "elevated");
    expect(boxClasses(view)).toContain("border-");
    choose(view, "Validation", "error");
    // The error is about *the choice*, which is a group fact: the group is
    // marked and its message tints; a circle keeps its variant's border.
    expect(theGroup(view).getAttribute("aria-invalid")).toBe("true");
    expect(theInput(view).getAttribute("aria-invalid")).toBeNull();
    expect(boxClasses(view)).not.toContain("border-rose");
  });

  it("tints circle, dot, ring and hover rim with the tone — checked steps, not mid-tones", () => {
    const view = open();
    chooseSwatch(view, "emerald");
    expect(boxClasses(view)).toContain("peer-checked:border-emerald-700");
    expect(boxClasses(view)).toContain("dark:peer-checked:border-emerald-400");
    expect(boxClasses(view)).toContain("peer-focus-visible:ring-emerald-500");
    expect(dotClasses(view)).toContain("peer-checked:bg-emerald-700");
    expect(dotClasses(view)).toContain("dark:peer-checked:bg-emerald-400");
    // The hover rim follows the tone too — guarded, because `peer-hover`
    // rules emit after `peer-checked` in the built stylesheet and an
    // unguarded one would lighten a checked circle's ring under the cursor.
    expect(boxClasses(view)).toContain(
      "peer-[:not(:checked):not(:disabled):hover]:border-emerald-500",
    );
    expect(boxClasses(view)).toContain(
      "dark:peer-[:not(:checked):not(:disabled):hover]:border-emerald-400",
    );
    expect(boxClasses(view)).not.toMatch(/(^| )peer-hover:border-/);
  });

  it("keeps the frost and goes opaque on the dot when the variant is glass (:244-251)", () => {
    const view = open();
    chooseSwatch(view, "emerald");
    choose(view, "Variant", "glass");
    // The frost edge stays; the opaque checked ring is dropped.
    expect(boxClasses(view)).toContain("border-white/50");
    expect(boxClasses(view)).not.toContain("peer-checked:border-emerald");
    // The dot survives being seen *through* the blur: full opacity steps.
    expect(dotClasses(view)).toContain("peer-checked:bg-emerald-500");
    expect(dotClasses(view)).toContain("dark:peer-checked:bg-emerald-400");
    // And the resting frost itself wears the tone — a glass circle asked
    // for emerald stays sheer emerald, like the kit's glass fields.
    expect(boxClasses(view)).toContain("bg-emerald-100/45");
    expect(boxClasses(view)).toContain("dark:bg-emerald-500/10");
  });

  it("washes the resting circle on the two quiet surfaces, and only there", () => {
    const view = open();
    chooseSwatch(view, "emerald");
    // The opaque rests keep their own paint.
    expect(boxClasses(view)).not.toContain("bg-emerald");
    choose(view, "Variant", "ghost");
    expect(boxClasses(view)).toContain("bg-emerald-200");
    expect(boxClasses(view)).toContain("dark:bg-emerald-500/15");
    // `neutral` stays achromatic — a neutral tone asked for a grey radio.
    choose(view, "Variant", "glass");
    chooseSwatch(view, "neutral");
    expect(boxClasses(view)).toContain("bg-white/45");
    expect(boxClasses(view)).not.toContain("bg-neutral-100");
  });

  it("pins the checked and hover hues away from the tone when asked (:228-235)", () => {
    const view = open();
    chooseSwatch(view, "violet");
    chooseSwatch(view, "emerald", "Active colour");
    chooseSwatch(view, "amber", "Hover colour");
    // The checked family left the accent; the rim answers to its own knob.
    expect(dotClasses(view)).toContain("peer-checked:bg-emerald-700");
    expect(boxClasses(view)).toContain("peer-focus-visible:ring-emerald-500");
    expect(boxClasses(view)).toContain(
      "peer-[:not(:checked):not(:disabled):hover]:border-amber-500",
    );
    expect(boxClasses(view)).not.toContain("hover]:border-violet");
    // The checked border answers to the same knob as the dot — one hue for
    // the whole checked family.
    expect(boxClasses(view)).toContain("peer-checked:border-emerald-700");
    // And the caption says the picture no longer matches the tone swatch.
    choose(view, "Variant", "glass");
    expect(boxClasses(view)).toContain("bg-violet-100/45");
    expect(captions(view)).toContain("checks in emerald");
    expect(captions(view)).toContain("hovers to amber");
  });

  it("steps circle, dot and label together on the shared scale (:127-169)", () => {
    const view = open();
    // The size lives on the control wrapper — the box fills it with
    // `inset-0`, and the dot centres inside it (:281-287).
    const wrap = theInput(view).parentElement as HTMLElement;
    choose(view, "Size", "xl");
    expect(wrap.getAttribute("class")).toContain("h-7");
    expect(wrap.getAttribute("class")).toContain("w-7");
    expect(wrap.getAttribute("class")).toContain("rounded-full");
    expect(dotClasses(view)).toContain("h-3.5");
    choose(view, "Size", "xs");
    expect(wrap.getAttribute("class")).toContain("h-3.5");
    expect(dotClasses(view)).toContain("h-1.5");
  });

  it("lays the options in a wrapping row when the direction flips (:256-258)", () => {
    const view = open();
    expect(optionsClasses(view)).toContain("flex-col");
    choose(view, "Direction", "horizontal");
    expect(optionsClasses(view)).toContain("flex-row");
    expect(optionsClasses(view)).toContain("flex-wrap");
  });

  it("grows the label column, not just the wrapper, when asked to fill (:386-389)", () => {
    const view = open();
    flip(view, "Full width");
    expect(rowClasses(view)).toContain("w-full");
    const labelBlock = theRow(view).querySelector<HTMLElement>(
      'span[class*="min-w-0"]',
    );
    expect(labelBlock?.getAttribute("class")).toContain("grow");
  });

  it("tints the message the status says and shows its control only then (:266-274)", () => {
    const view = open();
    expect(hasField(view, "Message")).toBe(false);
    choose(view, "Validation", "error");
    expect(hasField(view, "Message")).toBe(true);
    const message = Array.from(stage(view).querySelectorAll("span")).find(
      (node) => (node.textContent ?? "").trim() === MESSAGE_EXAMPLE,
    );
    expect(message?.getAttribute("class")).toContain("text-rose-500");
  });

  it("hands a typed aria-label to the group, where a reader will find it (:214)", () => {
    const view = open();
    typeInto(view, "aria-label", "Pick a cycle");
    expect(theGroup(view).getAttribute("aria-label")).toBe("Pick a cycle");
  });

  it("documents in the table every prop the preview is driven by", () => {
    const names = new Set(
      RADIOGROUP_PROPS.map((prop) => prop.name.trim()),
    );
    for (const field of [
      "variant",
      "size",
      "direction",
      "fullWidth",
      "tone",
      "activeColor",
      "hoverColor",
      "label",
      "description",
      "required",
      "validationStatus",
      "disabled",
    ]) {
      expect(names.has(field), `preview drives undocumented ${field}`).toBe(
        true,
      );
    }
  });
});
