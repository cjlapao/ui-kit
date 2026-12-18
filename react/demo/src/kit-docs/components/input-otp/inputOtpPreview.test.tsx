import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { InputOtpPlayground } from "./InputOtpPlayground";
import InputOtpPage from "./InputOtpPage";
import { inputOtpConfig } from "./inputOtpPlayground";
import {
  CELLS_REPORT,
  DONE_REPORT,
  GROUP_CLASS,
  STAGE_CLASS,
  SUBMIT_REPORT,
} from "./inputOtpFixture";

/**
 * The stage is this page's claim about what an OTP field is, so these tests read
 * the attributes off the elements the kit drew and fire the keys the component
 * claims to read. jsdom paints no pixel and blurs no backdrop, so nothing here
 * pretends to have seen the design: a sentence about a key is tested by firing
 * that key, one about a class list by reading the class list, and one about a
 * submit by handing the form to `FormData`.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<InputOtpPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

// ── Stage pieces ────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const group = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(
    `[class~="${GROUP_CLASS}"]`,
  );
  if (!node) throw new Error("the stage renders no group of cells");
  return node;
};

const form = (view: View): HTMLFormElement => {
  const node = stage(view).querySelector<HTMLFormElement>("form");
  if (!node) throw new Error("the stage puts the cells in no form");
  return node;
};

const inputs = (view: View): HTMLInputElement[] =>
  Array.from(group(view).querySelectorAll<HTMLInputElement>("input"));

const cell = (view: View, index: number): HTMLInputElement => {
  const node = inputs(view)[index];
  if (!node) throw new Error(`no cell at index ${index}`);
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

const submitted = (view: View): string =>
  Array.from(new FormData(form(view)).entries())
    .map(([key, value]) => `${key}=${String(value)}`)
    .join("&");

const type = (view: View, index: number, value: string): void => {
  fireEvent.change(cell(view, index), { target: { value } });
};

const press = (view: View, index: number, key: string): boolean => {
  const node = cell(view, index);
  act(() => node.focus());
  return fireEvent.keyDown(node, { key, target: node });
};

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = inputOtpConfig.fields.find((each) => each.id === id);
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

/** The hue control's "the kit decides" button, which is a decision of its own. */
const kitDecides = (view: View, id: string): void => {
  const node = fieldBox(view, id);
  const auto = Array.from(node.querySelectorAll("button")).find((each) =>
    (each.textContent ?? "").startsWith("Blue —"),
  );
  if (!auto) throw new Error(`no "kit decides" button for "${id}"`);
  fireEvent.click(auto);
};

// ── What the field is at rest ───────────────────────────────────────────────

describe("the group of cells the stage opens with", () => {
  it("is one named group of single-character fields, named position by position", () => {
    const view = open();
    const node = group(view);
    expect(node.getAttribute("role")).toBe("group");
    const groupName = node.getAttribute("aria-label");
    expect(groupName).toBeTruthy();

    const cells = inputs(view);
    expect(cells).toHaveLength(6);
    for (const [index, input] of cells.entries()) {
      expect(input.tagName).toBe("INPUT");
      expect(input.getAttribute("type")).toBe("text");
      expect(input.getAttribute("maxlength")).toBe("1");
      expect(input.getAttribute("aria-label")).toBe(
        `${groupName}, character ${index + 1} of 6`,
      );
    }
    expect(report(view, CELLS_REPORT)).toContain(
      `names itself “${groupName}, character 1 of 6”`,
    );
  });

  it("names one cell for the form and one cell for the platform", () => {
    const view = open();
    expect(cell(view, 0).getAttribute("name")).toBe("code");
    expect(cell(view, 0).getAttribute("autocomplete")).toBe("one-time-code");
    for (const index of [1, 2, 3, 4, 5]) {
      expect(cell(view, index).getAttribute("name")).toBeFalsy();
      expect(cell(view, index).getAttribute("autocomplete")).toBe("off");
    }
    // The numeric hint is not there until integerOnly asks for it.
    expect(cell(view, 0).getAttribute("inputmode")).toBeNull();
  });

  it("holds one character per cell, in order, and says so in the readout", () => {
    const view = open();
    expect(inputs(view).map((input) => input.value)).toEqual([
      "4",
      "8",
      "2",
      "",
      "",
      "",
    ]);
    expect(typed(view)).toBe('"482"');
    // The report is not a claim about the component: it is what `FormData`
    // really returns, which is one character because `name` sits on the cell
    // that can only ever hold one.
    expect(submitted(view)).toBe("code=4");
    expect(report(view, SUBMIT_REPORT)).toBe(
      "a submit would post code=4 — one character, where the readout holds 3",
    );
  });

  it("selects a cell's character on focus, so the next keystroke replaces it", () => {
    const view = open();
    const node = cell(view, 0);
    act(() => node.focus());
    expect(node.selectionStart).toBe(0);
    expect(node.selectionEnd).toBe(1);
  });

  it("posts the key even when the code is empty, because a text field does", () => {
    const view = open();
    choose(view, "preset", "Nothing typed yet");
    expect(submitted(view)).toBe("code=");
    expect(report(view, SUBMIT_REPORT)).toContain(
      "a submit would post code= — a text field posts its key even when nothing has been typed",
    );
    expect(captionOf(view).toLowerCase()).toContain(
      "posts its key whatever it holds",
    );
  });

  it("posts nothing at all once the cell has no name", () => {
    const view = open();
    write(view, "fieldName", "");
    expect(new FormData(form(view)).entries().next().done).toBe(true);
    expect(report(view, SUBMIT_REPORT)).toBe(
      "a submit would post nothing — a cell without a name is not a form field",
    );
    expect(cell(view, 0).getAttribute("name")).toBeFalsy();
  });
});

// ── Typing, pasting and the three keys ──────────────────────────────────────

describe("what the cells do with a keystroke", () => {
  it("writes into the cell and hands focus to the next one", () => {
    const view = open();
    type(view, 3, "9");
    expect(typed(view)).toBe('"4829"');
    expect(document.activeElement).toBe(cell(view, 4));
  });

  it("replaces the character of a cell that already has one", () => {
    const view = open();
    type(view, 0, "9");
    expect(typed(view)).toBe('"982"');
  });

  it("writes at the end when the cell clicked is past the end of the code", () => {
    const view = open();
    type(view, 5, "7");
    // The last cell stays empty: the string cannot hold a gap.
    expect(typed(view)).toBe('"4827"');
    expect(cell(view, 5).value).toBe("");
    expect(captionOf(view).toLowerCase()).toContain("writes at the end instead");
  });

  it("refuses everything but 0–9 once integerOnly is on", () => {
    const view = open();
    flip(view, "integerOnly");
    for (const input of inputs(view)) {
      expect(input.getAttribute("inputmode")).toBe("numeric");
      expect(input.getAttribute("pattern")).toBe("[0-9]*");
    }
    type(view, 3, "a");
    expect(typed(view)).toBe('"482"');
    type(view, 3, "7");
    expect(typed(view)).toBe('"4827"');
    expect(captionOf(view).toLowerCase()).toContain("numeric keypad");
  });

  it("hides the characters when mask is on, in the browser’s own way", () => {
    const view = open();
    flip(view, "mask");
    for (const input of inputs(view)) {
      expect(input.getAttribute("type")).toBe("password");
    }
    expect(captionOf(view).toLowerCase()).toContain("password field");
  });

  it("walks the row with the arrows and swallows the key either way", () => {
    const view = open();
    expect(press(view, 2, "ArrowLeft")).toBe(false);
    expect(document.activeElement).toBe(cell(view, 1));
    expect(press(view, 1, "ArrowRight")).toBe(false);
    expect(document.activeElement).toBe(cell(view, 2));

    // At the ends nothing moves — and the key is still swallowed, which is the
    // part a table row has to state out loud.
    expect(press(view, 0, "ArrowLeft")).toBe(false);
    expect(document.activeElement).toBe(cell(view, 0));
    expect(press(view, 5, "ArrowRight")).toBe(false);
    expect(document.activeElement).toBe(cell(view, 5));
  });

  it("clears with Backspace, stepping back over an empty cell", () => {
    const view = open();
    // Filled: clear this one and stay.
    expect(press(view, 2, "Backspace")).toBe(false);
    expect(typed(view)).toBe('"48"');
    expect(document.activeElement).toBe(cell(view, 2));
    // Empty: clear the one before and move there.
    expect(press(view, 2, "Backspace")).toBe(false);
    expect(typed(view)).toBe('"4"');
    expect(document.activeElement).toBe(cell(view, 1));
  });

  it("distributes a paste from the cell it landed in, and completes the code", () => {
    const view = open();
    const node = cell(view, 0);
    const handled = fireEvent.paste(node, {
      clipboardData: { getData: () => "918273" },
    });
    expect(handled).toBe(false);
    expect(typed(view)).toBe('"918273"');
    expect(document.activeElement).toBe(cell(view, 5));
    expect(report(view, DONE_REPORT)).toBe('onComplete fired with "918273"');
  });

  it("refuses a paste while the group is read-only", () => {
    const view = open();
    flip(view, "readOnly");
    const node = cell(view, 0);
    expect(node.readOnly).toBe(true);
    expect(
      fireEvent.paste(node, { clipboardData: { getData: () => "999999" } }),
    ).toBe(true);
    expect(typed(view)).toBe('"482"');
    expect(captionOf(view).toLowerCase()).toContain("read-only");
  });

  it("fires onComplete once, on the way into a full code", () => {
    const view = open();
    expect(report(view, DONE_REPORT)).toBe(
      "onComplete has not fired — 3 of 6 cells are filled",
    );
    type(view, 3, "9");
    type(view, 4, "1");
    type(view, 5, "3");
    expect(typed(view)).toBe('"482913"');
    expect(report(view, DONE_REPORT)).toBe('onComplete fired with "482913"');
    // Still full, so the callback has no reason to speak again.
    type(view, 5, "4");
    expect(typed(view)).toBe('"482914"');
    expect(report(view, DONE_REPORT)).toBe('onComplete fired with "482913"');
  });

  it("leaves every key to the browser while the group is disabled", () => {
    const view = open();
    flip(view, "disabled");
    for (const input of inputs(view)) expect(input.disabled).toBe(true);
    expect(press(view, 2, "ArrowLeft")).toBe(true);
    type(view, 3, "9");
    expect(typed(view)).toBe('"482"');
    expect(captionOf(view).toLowerCase()).toContain("natively disabled");
  });

  it("marks every cell invalid, and none of them at rest", () => {
    const view = open();
    for (const input of inputs(view)) {
      expect(input.getAttribute("aria-invalid")).toBeNull();
    }
    flip(view, "invalid");
    for (const input of inputs(view)) {
      expect(input.getAttribute("aria-invalid")).toBe("true");
    }
    expect(captionOf(view).toLowerCase()).toContain("aria-invalid");
  });
});

// ── The controls, measured against the DOM ──────────────────────────────────

describe("the controls move what their labels say they move", () => {
  it("adds cells, and the catalog counts them in every cell name", () => {
    const view = open();
    write(view, "length", "8");
    expect(inputs(view)).toHaveLength(8);
    expect(cell(view, 7).getAttribute("aria-label")).toContain("character 8 of 8");
    expect(captionOf(view)).toContain("8 cells");

    write(view, "length", "3");
    expect(inputs(view)).toHaveLength(3);
    // The stage re-seeds with the shorter code rather than leaving a long one:
    // half of three cells is one character.
    expect(typed(view)).toBe('"4"');
  });

  it("refuses to draw a wall, whatever the reader types", () => {
    const view = open();
    write(view, "length", "99");
    expect(inputs(view).length).toBeLessThanOrEqual(20);
    expect(captionOf(view)).toBeTruthy();
  });

  it("sizes the cells and the gap on the shared ladder", () => {
    const view = open();
    expect(cell(view, 0).className).toContain("h-11");
    expect(cell(view, 0).className).toContain("w-11");
    expect(group(view).className).toContain("gap-2");
    choose(view, "size", "lg");
    expect(cell(view, 0).className).toContain("h-14");
    expect(cell(view, 0).className).toContain("w-14");
    // The ladder is not a straight multiply: a bigger cell keeps the same gap,
    // and only the top rung loosens it.
    expect(group(view).className).toContain("gap-2");
    choose(view, "size", "xl");
    expect(cell(view, 0).className).toContain("h-16");
    expect(group(view).className).toContain("gap-2.5");
  });

  it("rounds the cells on the pill scale, or leaves the ladder to decide", () => {
    const view = open();
    // auto at md is the size ladder's own rounding, not the container's.
    expect(cell(view, 0).className).toContain("rounded-lg");
    choose(view, "corner", "full");
    expect(cell(view, 0).className).toContain("rounded-full");
    choose(view, "corner", "none");
    expect(cell(view, 0).className).toContain("rounded-none");
  });

  it("tints glass only when a tone was actually named", () => {
    const view = open();
    choose(view, "variant", "glass");
    // The playground opens holding `blue`, which is a decision the recipe reads.
    expect(cell(view, 0).className).toContain("backdrop-blur");
    expect(cell(view, 0).className).toContain("bg-blue-100/45");
    kitDecides(view, "tone");
    const cls = cell(view, 0).className;
    expect(cls).not.toContain("bg-blue-100/45");
    expect(cls).toContain("bg-white/45");
    expect(captionOf(view).toLowerCase()).toContain("blur");
  });

  it("paints one halo behind the group, from the tone’s own pair", () => {
    const view = open();
    choose(view, "variant", "gradient");
    const glow = group(view).parentElement?.querySelector<HTMLElement>(
      "[aria-hidden]",
    );
    if (!glow) throw new Error("no halo behind the gradient group");
    expect(glow.style.boxShadow).toContain("--color-blue-600");
    expect(glow.style.boxShadow).toContain("--color-blue-400");
    expect(glow.className).toContain("transition-opacity");

    write(view, "gradientFrom", "#ff0000");
    write(view, "gradientTo", "#00ff00");
    const painted = group(view).parentElement?.querySelector<HTMLElement>(
      "[aria-hidden]",
    );
    expect(painted?.style.boxShadow).toContain("#ff0000");
    expect(painted?.style.boxShadow).toContain("#00ff00");
    expect(captionOf(view).toLowerCase()).toContain("one halo");
  });

  it("keeps the halo controls out of the accordion until the cells are a gradient", () => {
    const view = open();
    expect(labelBoxes(view, labelOf("glowIntensity"))).toHaveLength(0);
    expect(labelBoxes(view, labelOf("gradientFrom"))).toHaveLength(0);
    choose(view, "variant", "gradient");
    expect(labelBoxes(view, labelOf("glowIntensity")).length).toBeGreaterThan(0);
  });

  it("hands a caller-given name to the catalog instead of replacing it", () => {
    const view = open();
    write(view, "ariaLabel", "Authentication code");
    expect(group(view).getAttribute("aria-label")).toBe("Authentication code");
    expect(cell(view, 2).getAttribute("aria-label")).toBe(
      "Authentication code, character 3 of 6",
    );
    expect(captionOf(view)).toContain("Authentication code");
  });

  it("re-seeds the code with the preset, and the readout follows", () => {
    const view = open();
    choose(view, "preset", "Filled in");
    expect(typed(view)).toBe('"482913"');
    expect(report(view, DONE_REPORT)).toBe(
      'onComplete has fired once, with "482913"',
    );
    choose(view, "preset", "Nothing typed yet");
    expect(typed(view)).toBe('""');
    expect(report(view, DONE_REPORT)).toContain("has not fired");
  });
});

// ── What the page itself promises ───────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly three topics", () => {
    const view = render(<InputOtpPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    // ExampleCard titles are h3 too; the topics close the page.
    expect(titles.slice(-3)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Internationalization",
    ]);
    view.unmount();
  });

  it("names no binding the component does not read", () => {
    const view = render(<InputOtpPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter((table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key")
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys.length).toBeGreaterThan(0);
    const spoken = keys.join(" ");
    for (const key of ["Tab", "ArrowLeft", "ArrowRight", "Backspace"]) {
      expect(spoken, `the table is missing ${key}`).toContain(key);
    }
    // The component answers no key for these, so no row may name them.
    for (const absent of [
      "Escape",
      "Delete",
      "Home",
      "End",
      "ArrowUp",
      "ArrowDown",
      "PageUp",
    ]) {
      expect(spoken, `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<InputOtpPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of inputOtpConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    view.unmount();
  });
});
