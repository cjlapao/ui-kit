import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MultiSelectPillsPlayground } from "./MultiSelectPillsPlayground";
import MultiSelectPillsPage from "./MultiSelectPillsPage";
import { multiSelectPillsConfig } from "./multiSelectPillsPlayground";
import type { PlaygroundState } from "../../shared/playground/schema";
import { createEmitter } from "../../shared/playground/emit";
import { multiSelectPillsCode } from "./multiSelectPillsPlayground";
import {
  DESCRIPTION,
  DISABLED_VALUE,
  FIELD_CLASS,
  LABELS,
  LEGEND,
  OPTIONS,
  PRESETS,
  ROLE_REPORT,
  STAGE_CLASS,
  SUBMIT_REPORT,
  TABSTOP_REPORT,
} from "./multiSelectPillsFixture";

/**
 * The stage is the page's claim about what a pill group is, so these tests read
 * the attributes off the elements the kit itself drew — the fieldset, the
 * legend, the hidden inputs, the buttons — rather than trusting that a control
 * exists. jsdom lays no card out, paints no class and clicks no pill on its
 * own, so nothing here pretends to have seen a pixel: a sentence about what a
 * key does is tested by firing that key, and one about a class list by reading
 * the class list.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<MultiSelectPillsPlayground />);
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

const group = (view: View): HTMLFieldSetElement => {
  const node = stage(view).querySelector<HTMLFieldSetElement>(
    `[class~="${FIELD_CLASS}"]`,
  );
  if (!node) throw new Error("the stage renders no group at all");
  return node;
};

const pills = (view: View): HTMLButtonElement[] =>
  Array.from(group(view).querySelectorAll<HTMLButtonElement>("button"));

const pillFor = (view: View, value: string): HTMLButtonElement => {
  const label = LABELS[value] ?? value;
  const node = pills(view).find((each) => (each.textContent ?? "").includes(label));
  if (!node) throw new Error(`no pill for "${label}"`);
  return node;
};

/** The `sr-only` inputs the value actually travels on. */
const carriers = (view: View): HTMLInputElement[] =>
  Array.from(group(view).querySelectorAll<HTMLInputElement>("input"));

const row = (view: View): HTMLElement => {
  const node = group(view).querySelector<HTMLElement>("div");
  if (!node) throw new Error("the group draws no pill row");
  return node;
};

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const rawValue = (view: View): string =>
  stage(view).querySelector("pre")?.textContent?.trim() ?? "";

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

// ── Controls ────────────────────────────────────────────────────────────────

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = multiSelectPillsConfig.fields.find((each) => each.id === id);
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

/** Choose by the option's value; a short list answers to its label instead. */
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
      // A long option label answers to the word that opens it: the view ladder
      // spells out what each rung does — "Mobile — the same row, every pill on
      // the thumb's 44px floor" — and a test should not have to recite the
      // sentence to select the rung.
      (each.textContent ?? "").trim().toLowerCase().startsWith(`${wanted.toLowerCase()} —`) ||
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

const MODE = "One — radios";

// ── What the group is at rest ───────────────────────────────────────────────

describe("the checkbox group the stage opens with", () => {
  it("is a fieldset named by its legend, with a helper nothing points at", () => {
    const view = open();
    const node = group(view);
    expect(node.tagName).toBe("FIELDSET");
    expect(node.getAttribute("role")).toBeNull();

    const legendNode = node.querySelector("legend");
    expect(legendNode?.textContent).toBe(LEGEND);
    const labelledBy = node.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    expect(node.querySelector(`#${CSS.escape(String(labelledBy))}`)).toBe(legendNode);

    // The helper line is there, and it is wired to nothing.
    expect(node.textContent).toContain(DESCRIPTION);
    expect(stage(view).querySelector("[aria-describedby]")).toBeNull();
  });

  it("draws one role=checkbox pill per option, and marks what is picked", () => {
    const view = open();
    const nodes = pills(view);
    expect(nodes).toHaveLength(OPTIONS.length);
    for (const node of nodes) expect(node.tagName).toBe("BUTTON");
    expect(pillFor(view, "logs").getAttribute("aria-checked")).toBe("true");
    expect(pillFor(view, "uptime").getAttribute("aria-checked")).toBe("false");
    for (const value of PRESETS.some) {
      expect(pillFor(view, value).getAttribute("aria-checked")).toBe("true");
    }
  });

  it("carries the value on hidden inputs that no one is meant to reach", () => {
    const view = open();
    const inputs = carriers(view);
    expect(inputs).toHaveLength(OPTIONS.length);
    for (const input of inputs) {
      expect(input.getAttribute("type")).toBe("checkbox");
      expect(input.getAttribute("name")).toBe("resources[]");
      expect(input.getAttribute("aria-hidden")).toBe("true");
      expect(input.tabIndex).toBe(-1);
      expect(input.className).toContain("sr-only");
    }
    const checked = inputs.filter((input) => input.checked).map((input) => input.value);
    expect(checked).toEqual(PRESETS.some);
  });

  it("hands the whole next array back, in click order", () => {
    const view = open();
    fireEvent.click(pillFor(view, "uptime"));
    expect(JSON.parse(rawValue(view))).toEqual([...PRESETS.some, "uptime"]);
    expect(pillFor(view, "uptime").getAttribute("aria-checked")).toBe("true");
    expect(carriers(view).find((each) => each.value === "uptime")?.checked).toBe(true);

    fireEvent.click(pillFor(view, "logs"));
    expect(JSON.parse(rawValue(view))).toEqual(["metrics", "traces", "uptime"]);
    expect(report(view, SUBMIT_REPORT)).toBe(
      "a submit would carry resources[]=metrics&resources[]=traces&resources[]=uptime",
    );
  });

  it("answers nothing for a pill that is disabled per-option", () => {
    const view = open();
    const node = pillFor(view, DISABLED_VALUE);
    expect(node.disabled).toBe(true);
    expect(node.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(node);
    expect(JSON.parse(rawValue(view))).toEqual(PRESETS.some);
  });

  it("says in the reports what it put in the DOM", () => {
    const view = open();
    expect(report(view, ROLE_REPORT)).toContain('role="checkbox"');
    expect(report(view, TABSTOP_REPORT)).toContain("every pill is a tab stop");
    expect(report(view, SUBMIT_REPORT)).toContain("resources[]=logs");
  });
});

// ── What the controls change ────────────────────────────────────────────────

describe("the controls and the group they decide", () => {
  it("turns the stack into a radiogroup with exactly one tab stop", () => {
    const view = open();
    choose(view, "selectionMode", MODE);
    const node = group(view);
    expect(node.getAttribute("role")).toBe("radiogroup");
    expect(node.getAttribute("aria-labelledby")).toBeTruthy();

    const nodes = pills(view);
    for (const each of nodes) expect(each.getAttribute("role")).toBe("radio");
    const stops = nodes.filter((each) => each.getAttribute("tabindex") === "0");
    expect(stops).toHaveLength(1);
    expect(stops[0]?.textContent).toContain(LABELS.logs);

    // A radio group submits a plain field, so the brackets go.
    for (const input of carriers(view)) {
      expect(input.getAttribute("type")).toBe("radio");
      expect(input.getAttribute("name")).toBe("resources");
    }
  });

  it("walks the row with arrows, picking as it goes and keeping the key", () => {
    const view = open();
    choose(view, "selectionMode", MODE);
    const picked = pillFor(view, "logs");
    act(() => picked.focus());

    // The handler calls preventDefault itself, so the event comes back refused.
    expect(fireEvent.keyDown(picked, { key: "ArrowRight" })).toBe(false);
    expect(JSON.parse(rawValue(view))).toEqual(["metrics"]);
    expect(document.activeElement).toBe(pillFor(view, "metrics"));

    // The disabled pill is stepped over, and the row wraps at the end.
    fireEvent.keyDown(pillFor(view, "metrics"), { key: "End" });
    expect(document.activeElement).toBe(pillFor(view, "uptime"));
    fireEvent.keyDown(pillFor(view, "uptime"), { key: "ArrowRight" });
    expect(JSON.parse(rawValue(view))).toEqual(["logs"]);

    fireEvent.keyDown(pillFor(view, "logs"), { key: "ArrowUp" });
    expect(JSON.parse(rawValue(view))).toEqual(["uptime"]);
    fireEvent.keyDown(pillFor(view, "uptime"), { key: "ArrowDown" });
    expect(JSON.parse(rawValue(view))).toEqual(["logs"]);

    // Nothing is clearable by arrow, whatever the mode's other settings.
    fireEvent.keyDown(pillFor(view, "logs"), { key: "Home" });
    expect(JSON.parse(rawValue(view))).toEqual(["logs"]);
  });

  it("leaves a key it does not own alone, and a group it is not in alone", () => {
    const view = open();
    // Multiple mode installs no key handler at all.
    const logs = pillFor(view, "logs");
    act(() => logs.focus());
    expect(fireEvent.keyDown(logs, { key: "ArrowRight" })).toBe(true);
    expect(JSON.parse(rawValue(view))).toEqual(PRESETS.some);
    expect(fireEvent.keyDown(logs, { key: "Escape" })).toBe(true);
    expect(JSON.parse(rawValue(view))).toEqual(PRESETS.some);
  });

  it("can make the single choice one the pointer cannot empty", () => {
    const view = open();
    choose(view, "selectionMode", MODE);
    fireEvent.click(pillFor(view, "logs"));
    expect(JSON.parse(rawValue(view))).toEqual([]);

    flip(view, "allowDeselect");
    fireEvent.click(pillFor(view, "logs"));
    expect(JSON.parse(rawValue(view))).toEqual(["logs"]);
    // …and nothing about it is announced: no aria-required anywhere.
    expect(stage(view).querySelector("[aria-required]")).toBeNull();
    expect(group(view).getAttribute("aria-required")).toBeNull();
  });

  it("keeps both states' icons the same until checkmark is asked for", () => {
    const view = open();
    const iconOf = (value: string): string =>
      pillFor(view, value).querySelector("span")?.innerHTML ?? "";
    const twoGlyphsApart = iconOf("logs") !== iconOf("uptime");
    expect(twoGlyphsApart).toBe(true);

    // With checkmark off the glyph belongs to the option, not to the state.
    const picked = iconOf("logs");
    choose(view, "preset", "none");
    expect(iconOf("logs")).toBe(picked);

    // On, the selected pill wears the registry's Check instead.
    choose(view, "preset", "one");
    flip(view, "checkmark");
    const withCheck = iconOf("logs");
    choose(view, "preset", "none");
    expect(iconOf("logs")).not.toBe(withCheck);
  });

  it("paints each state with the surface it is given", () => {
    const view = open();
    choose(view, "variant", "liquid-glass");
    choose(view, "unselectedVariant", "glass");
    choose(view, "tone", "emerald");
    choose(view, "size", "xl");
    choose(view, "corner", "md");
    choose(view, "gap", "lg");

    const picked = pillFor(view, "logs");
    const plain = pillFor(view, "uptime");
    expect(picked.className).toContain("backdrop-blur-md");
    expect(plain.className).toContain("backdrop-blur-sm");
    expect(picked.className).toContain("emerald");
    expect(picked.className).toContain("rounded-md");
    expect(picked.className).toContain("h-8");
    expect(row(view).className).toContain("gap-4");
  });

  it("keeps glass chrome off an opaque pair, and gives it a sheen only when named", () => {
    const view = open();
    expect(stage(view).innerHTML).not.toContain("backdrop-blur");
    expect(stage(view).innerHTML).not.toContain("absolute inset-0");

    choose(view, "variant", "glass");
    expect(pillFor(view, "logs").className).toContain("backdrop-blur-sm");
    // Auto leaves Pill to its own rule: plain glass gets no sheen.
    expect(pillFor(view, "logs").innerHTML).not.toContain("absolute inset-0");
    choose(view, "specularMode", "classic");
    expect(pillFor(view, "logs").innerHTML).toContain("absolute inset-0");
  });

  it("takes the whole group out of the form when it is disabled", () => {
    const view = open();
    flip(view, "disabled");
    const node = group(view);
    expect(node.disabled).toBe(true);
    expect(node.hasAttribute("disabled")).toBe(true);
    for (const each of pills(view)) expect(each.disabled).toBe(true);
    // The carriers get no attribute of their own: they are inert because the
    // fieldset that wraps them is, which is the browser&rsquo;s rule, not the kit&rsquo;s.
    for (const each of carriers(view)) {
      expect(each.disabled).toBe(false);
      expect(each.closest("fieldset")?.hasAttribute("disabled")).toBe(true);
    }
    expect(report(view, TABSTOP_REPORT)).toContain("nothing is in the tab order");
  });

  it("lets the two lines of copy be taken away entirely", () => {
    const view = open();
    write(view, "legend", "");
    write(view, "description", "");
    const node = group(view);
    expect(node.querySelector("legend")).toBeNull();
    expect(node.getAttribute("aria-labelledby")).toBeNull();
    expect(node.textContent).not.toContain(DESCRIPTION);
    // The name is still the one the reader can see on the control.
    expect(carriers(view)[0]?.getAttribute("name")).toBe("resources[]");
  });

  it("renames the field the request is filed under", () => {
    const view = open();
    write(view, "fieldName", "collect");
    expect(carriers(view)[0]?.getAttribute("name")).toBe("collect[]");
    expect(report(view, SUBMIT_REPORT)).toContain("collect[]=logs");
  });

  it("sits on a card the demo owns, not one the component has", () => {
    const view = open();
    choose(view, "host", "A glass card");
    const node = group(view);
    expect(node.className).not.toContain("backdrop-blur");
    const card = node.closest<HTMLElement>("[class*='backdrop-blur']");
    expect(card).not.toBeNull();
    expect(card?.contains(node)).toBe(true);
  });

  it("tells the reader what it just did", () => {
    const view = open();
    const text = captionOf(view);
    expect(text).toContain('role="checkbox"');
    expect(text).toContain("aria-labelledby");
    expect(text).toContain("no aria-describedby");
    expect(text.toLowerCase()).toContain("checkmark is off");

    choose(view, "selectionMode", MODE);
    expect(captionOf(view)).toContain('role="radio"');
    expect(captionOf(view)).toContain("clicking the picked pill clears the group");
  });
});

// ── The view a thumb is given ───────────────────────────────────────────────

describe("the view a thumb is given", () => {
  it("floors every pill at the thumb’s 44px without touching the box size draws", () => {
    const view = open();
    // At rest the row is what `size` drew, floors and all — nothing floored.
    expect(pills(view)[0].className).not.toContain("min-h-1");

    choose(view, "format", "tablet");
    expect(pills(view)[0].className).toContain("min-h-10");

    choose(view, "format", "mobile");
    expect(pills(view)[0].className).toContain("min-h-11");
    expect(pills(view)[0].className).not.toContain("min-h-10");
    // A floor, not a replacement: the pill keeps the box the scale drew.
    expect(pills(view)[0].className).toContain("h-6");
    expect(captionOf(view)).toContain("mobile rung");
  });

  it("floors the picked and the unpicked pill alike, and folds nothing behind a +N", () => {
    const view = open();
    const before = pills(view).length;
    choose(view, "format", "mobile");
    fireEvent.click(pillFor(view, "logs"));
    const row = pills(view);
    expect(row).toHaveLength(before);
    for (const node of row) expect(node.className).toContain("min-h-11");
  });

  it("changes nothing at all on the desktop rung", () => {
    const view = open();
    const before = pills(view).map((node) => node.className);
    choose(view, "format", "desktop");
    expect(pills(view).map((node) => node.className)).toEqual(before);
    expect(captionOf(view)).not.toContain("rung");
  });
});

// ── The two views agree with the tables ─────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly the three topics, and no binding the source lacks", () => {
    const view = render(<MultiSelectPillsPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    // ExampleCard titles are h3 too; the three topics close the page.
    expect(titles.slice(-3)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Internationalization",
    ]);

    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter((table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key")
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys.length).toBeGreaterThan(0);
    const spoken = keys.join(" ");
    for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"]) {
      expect(spoken, `the table is missing ${key}`).toContain(key);
    }
    // The rows the component answers no key for must not appear as bindings.
    for (const absent of ["Escape", "PageUp", "PageDown", "Delete", "Backspace", "Shift"]) {
      expect(spoken, `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every attribute the snippet can print", () => {
    const view = render(<MultiSelectPillsPage />);
    const documented = new Set<string>();
    for (const table of view.container.querySelectorAll("table")) {
      for (const rowNode of table.querySelectorAll("tbody tr")) {
        const cell = rowNode.querySelector("td");
        if (!cell) continue;
        for (const part of (cell.textContent ?? "").split("/")) {
          const name = part.trim();
          if (name) documented.add(name);
        }
      }
    }
    view.unmount();

    const state = Object.fromEntries(
      multiSelectPillsConfig.fields.map((field) => [field.id, field.default]),
    ) as PlaygroundState;
    Object.assign(state, {
      selectionMode: "single",
      allowDeselect: false,
      checkmark: true,
      gap: "lg",
      variant: "glass",
      unselectedVariant: "liquid-glass",
      tone: "emerald",
      size: "xl",
      corner: "md",
      glassOpacity: "clear",
      vibrancy: "high",
      specularMode: "halo",
    });
    const printed = multiSelectPillsCode({
      state,
      data: {},
      h: createEmitter(multiSelectPillsConfig, state),
    });
    const names = new Set<string>();
    for (const match of printed.matchAll(/\s([a-zA-Z][a-zA-Z0-9]*)=/g)) {
      names.add(match[1]);
    }
    for (const flag of ["disabled", "checkmark", "allowDeselect"]) {
      if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(printed)) names.add(flag);
    }
    // Drop the demo scaffolding, which is not a prop of anything.
    const props = [...names].filter(
      (name) => name !== "const" && name !== "return" && name !== "useState",
    );
    expect(props.length).toBeGreaterThan(10);
    for (const name of props) {
      expect(documented, `the snippet prints ${name}, no table documents it`).toContain(
        name,
      );
    }
  });
});
