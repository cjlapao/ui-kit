import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { InputMaskPlayground } from "./InputMaskPlayground";
import InputMaskPage from "./InputMaskPage";
import { inputMaskConfig } from "./inputMaskPlayground";
import {
  MODEL_REPORT,
  SHOWN_REPORT,
  STAGE_CLASS,
  SAMPLES,
} from "./inputMaskFixture";
import Basic from "./examples/Basic";
import FormatPatterns from "./examples/FormatPatterns";
import Optional from "./examples/Optional";
import DefinitionsCase from "./examples/DefinitionsCase";
import SlotChar from "./examples/SlotChar";
import Unmask from "./examples/Unmask";
import AutoClear from "./examples/AutoClear";

/**
 * The stage is this page's claim about what a masked field is, so these tests
 * read the attributes off the element the kit drew and fire the keys the
 * component claims to read. jsdom paints no pixel and moves no caret on its own,
 * so nothing here pretends to have seen the design: a sentence about a key is
 * tested by firing that key, one about a commit by blurring the field, and one
 * about the model by reading what `onValueChange` last reported.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<InputMaskPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const PHONE = "(555) 123-4567";

// ── Stage pieces ────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const input = (view: View): HTMLInputElement => {
  const node = stage(view).querySelector<HTMLInputElement>("input");
  if (!node) throw new Error("the stage renders no field");
  return node;
};

const typed = (view: View): string =>
  stage(view).querySelector("pre")?.textContent?.trim() ?? "";

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

/** One printable keystroke, optionally after parking the caret. */
const press = (el: HTMLInputElement, char: string, at?: number): boolean => {
  if (at !== undefined) el.setSelectionRange(at, at);
  return fireEvent.keyPress(el, { key: char, charCode: char.charCodeAt(0) });
};

const typeKeys = (view: View, text: string, at = 0): void => {
  const el = input(view);
  act(() => el.focus());
  text.split("").forEach((char, index) => press(el, char, index === 0 ? at : undefined));
};

const paste = (view: View, text: string): void => {
  const el = input(view);
  act(() => el.focus());
  fireEvent.change(el, { target: { value: text } });
};

const key = (view: View, name: string, at?: number): void => {
  const el = input(view);
  act(() => el.focus());
  if (at !== undefined) el.setSelectionRange(at, at);
  fireEvent.keyDown(el, { key: name });
};

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = inputMaskConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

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

const fieldBox = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const boxes = labelBoxes(view, label);
  const box = boxes.find((node) => node.querySelector(CONTROL_ROW)) ?? boxes[0];
  if (!box) throw new Error(`no control labelled "${label}" in the controls`);
  return box;
};

const choose = (view: View, id: string, wanted: string): void => {
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted ||
        (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase(),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) =>
      (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("aria-label")?.toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === wanted.toLowerCase(),
  );
  if (!button) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no text box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

// ── The stage ───────────────────────────────────────────────────────────────

describe("InputMask stage", () => {
  it("opens as the smallest honest field", () => {
    const view = open();
    const el = input(view);
    expect(el.type).toBe("text");
    expect(el.getAttribute("autocomplete")).toBe("off");
    expect(el.value).toBe("");
    expect(el.disabled).toBe(false);
    expect(el.readOnly).toBe(false);
    expect(report(view, MODEL_REPORT)).toContain("onValueChange has not fired");
    expect(report(view, SHOWN_REPORT)).toContain("shows nothing at all");
    expect(typed(view)).toBe('""');
  });

  it("seeds a chosen sample laid out over the pattern", () => {
    const view = open();
    choose(view, "entry", "A phone number");
    expect(input(view).value).toBe(PHONE);
    expect(report(view, SHOWN_REPORT)).toContain(PHONE);
    expect(captionOf(view)).toContain(SAMPLES.phone);
    // The seed is not typed: the model still waits for the first keystroke.
    expect(report(view, MODEL_REPORT)).toContain("onValueChange has not fired");
  });

  it("the example picker re-shapes the field in one hop", () => {
    const view = open();
    const picker = fieldBox(view, "preset").querySelector("select");
    expect(picker, "the picker opens on the example the mask box holds").not.toBeNull();
    expect(picker!.value).toBe("phone");

    // One pick re-lays the whole field: the stage remounts under the new mask.
    choose(view, "preset", "card");
    expect(picker!.value).toBe("card");
    typeKeys(view, "4111111111111111");
    expect(input(view).value).toBe("4111 1111 1111 1111");

    // A macro, not a second axis: typing your own pattern reads back Custom.
    const maskBox = fieldBox(view, "mask").querySelector("input");
    expect(maskBox).not.toBeNull();
    fireEvent.change(maskBox!, { target: { value: "99-99" } });
    expect(picker!.value).toBe("custom");
    expect(captionOf(view)).toContain('"99-99"');
  });

  it("dictionary presets bring their own character classes", () => {
    const view = open();
    choose(view, "preset", "hex");
    typeKeys(view, "ff00AAg");
    expect(input(view).value).toBe("#ff00AA");
    expect(captionOf(view)).toContain('"h" takes a character class of your own');

    // One pick swaps the whole profile: the dictionary clears with the mask.
    choose(view, "preset", "licence");
    expect(captionOf(view)).not.toContain("definitions dictionary");
    expect(captionOf(view)).toContain("a takes a lowercase letter and A an uppercase one");
    typeKeys(view, "a9-123-a999");
    // lowercase letters at the uppercase-only slots: nothing lands.
    expect(input(view).value).not.toBe("a9-123-a999");
    typeKeys(view, "A9-123-A999");
    expect(input(view).value).toBe("A9-123-A999");
  });

  it("the caseSensitive flip reaches the field", () => {
    const view = open();
    write(view, "mask", "A9");
    typeKeys(view, "9");
    // Off, A is an ordinary literal painted in — the digit is the only slot.
    expect(input(view).value).toBe("A9");
    flip(view, "caseSensitive");
    // The field re-keys: empty, now with two letter-and-digit slots.
    typeKeys(view, "z9");
    expect(input(view).value).toBe("");
    typeKeys(view, "Z9");
    expect(input(view).value).toBe("Z9");
  });

  it("fills slots by typing, auto-skips literals and swallows refusals", () => {
    const view = open();
    typeKeys(view, "5551234567");
    expect(input(view).value).toBe(PHONE);
    expect(typed(view)).toBe(JSON.stringify(PHONE));
    expect(report(view, MODEL_REPORT)).toContain(`value ${JSON.stringify(PHONE)}`);
    expect(report(view, MODEL_REPORT)).toContain(
      `rawValue ${JSON.stringify(SAMPLES.phone)}`,
    );
    // An invalid character is consumed — it never reaches the field.
    const el = input(view);
    expect(press(el, "x")).toBe(false);
    expect(el.value).toBe(PHONE);
    // Tab is not intercepted: the field is an ordinary input in the tab order.
    expect(fireEvent.keyPress(el, { key: "Tab" })).toBe(true);
  });

  it("re-lays-out a paste through the same placement as typing", () => {
    const view = open();
    paste(view, "555 123 4567");
    expect(input(view).value).toBe(PHONE);
    expect(typed(view)).toBe(JSON.stringify(PHONE));
  });

  it("Backspace clears the slot before the caret and compacts", () => {
    const view = open();
    choose(view, "entry", "A phone number");
    const el = input(view);
    act(() => el.focus());
    key(view, "Backspace", el.value.length);
    expect(el.value).toBe("(555) 123-456_");
  });

  it("Delete clears the slot after the caret and compacts", () => {
    const view = open();
    choose(view, "entry", "A phone number");
    const el = input(view);
    act(() => el.focus());
    key(view, "Delete", 1);
    expect(el.value).toBe("(551) 234-567_");
  });

  it("Escape reverts to the value held when focus arrived", () => {
    const view = open();
    choose(view, "entry", "A phone number");
    paste(view, "1");
    expect(input(view).value).not.toBe(PHONE);
    key(view, "Escape");
    expect(input(view).value).toBe(PHONE);
  });

  it("Enter blurs the field, and blur runs the commit", () => {
    const view = open();
    typeKeys(view, "55");
    const el = input(view);
    expect(document.activeElement).toBe(el);
    key(view, "Enter");
    expect(document.activeElement).not.toBe(el);
    // The commit is the autoClear decision, made by the blur Enter caused.
    expect(el.value).toBe("");
  });

  it("blur clears an incomplete entry — unless autoClear is off", () => {
    const cleared = open();
    typeKeys(cleared, "55");
    fireEvent.blur(input(cleared));
    expect(input(cleared).value).toBe("");
    expect(report(cleared, SHOWN_REPORT)).toContain("shows nothing at all");
    expect(typed(cleared)).toBe('""');

    const kept = open();
    flip(kept, "autoClear");
    typeKeys(kept, "55");
    fireEvent.blur(input(kept));
    expect(input(kept).value).toBe("(55_) ___-____");
    expect(report(kept, SHOWN_REPORT)).toContain("(55_) ___-____");
  });

  it("unmask hands the model the raw entry while the field stays masked", () => {
    const view = open();
    flip(view, "unmask");
    paste(view, SAMPLES.phone);
    expect(input(view).value).toBe(PHONE);
    expect(typed(view)).toBe(JSON.stringify(SAMPLES.phone));
    expect(report(view, MODEL_REPORT)).toContain(
      `value ${JSON.stringify(SAMPLES.phone)}`,
    );
  });

  it("disabled and readOnly arrive as the real input attributes", () => {
    const view = open();
    flip(view, "disabled");
    expect(input(view).disabled).toBe(true);
    flip(view, "disabled");
    flip(view, "readOnly");
    expect(input(view).readOnly).toBe(true);
    expect(input(view).disabled).toBe(false);
  });

  it("the surface controls reach the field", () => {
    const view = open();
    choose(view, "size", "lg");
    choose(view, "variant", "ghost");
    const el = input(view);
    // The size ladder and the surface family are classes on the rendered input,
    // read off the DOM rather than from a string this test wrote.
    expect(el.className.length).toBeGreaterThan(0);
    expect(el.className).not.toBe(
      // Ghost must at least differ from the flat default.
      (() => {
        const rest = open();
        return input(rest).className;
      })(),
    );
  });

  it("the caption keeps its promises", () => {
    const view = open();
    expect(captionOf(view)).toContain("10 required slots");
    expect(captionOf(view)).toContain("default _");
    expect(captionOf(view)).toContain("blur before the required slots are full clears");

    flip(view, "autoClear");
    expect(captionOf(view)).toContain("leaves a half-typed entry visible");

    write(view, "slotChar", ".");
    expect(captionOf(view)).toContain('"."');

    write(view, "mask", "(999) 999-9999? x99999");
    choose(view, "entry", "A phone number with an extension");
    expect(captionOf(view)).toContain("past the ? is optional");
    expect(input(view).value).toBe("(555) 123-4567 x12345");
  });
});

// ── The page ────────────────────────────────────────────────────────────────

describe("InputMask page", () => {
  it("names only keys the field actually reads", () => {
    const view = render(<InputMaskPage />);
    const spoken = Array.from(view.container.querySelectorAll("kbd")).map(
      (node) => (node.textContent ?? "").trim(),
    );
    for (const binding of [
      "Type",
      "Backspace",
      "Delete",
      "Enter",
      "Escape",
      "Tab",
    ]) {
      expect(spoken, `no row for ${binding}`).toContain(binding);
    }
    for (const absent of [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "PageUp",
      "PageDown",
      "Home",
      "End",
      "Insert",
    ]) {
      expect(spoken, `the table promises ${absent}`).not.toContain(absent);
    }
  });

  it("renders every example", () => {
    const basic = render(<Basic />);
    expect(
      (basic.container.querySelector("input") as HTMLInputElement).value,
    ).toBe(PHONE);

    const formats = render(<FormatPatterns />);
    expect(formats.container.querySelectorAll("input")).toHaveLength(3);

    const optional = render(<Optional />);
    expect(
      (optional.container.querySelector("input") as HTMLInputElement).value,
    ).toBe(PHONE);

    const card = render(<SlotChar />);
    expect(
      (card.container.querySelector("input") as HTMLInputElement).placeholder,
    ).toBe("Card number");

    const unmask = render(<Unmask />);
    expect(unmask.container.querySelector("pre")?.textContent).toContain("rawValue");

    const autoClear = render(<AutoClear />);
    expect(autoClear.container.querySelectorAll("input")).toHaveLength(2);

    const defs = render(<DefinitionsCase />);
    const fields = Array.from(
      defs.container.querySelectorAll("input"),
    ) as HTMLInputElement[];
    expect(fields.map((field) => field.placeholder)).toEqual([
      "Hex colour",
      "Licence key",
    ]);
  });
});
