import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { IconToggleGroupPlayground } from "./IconToggleGroupPlayground";
import IconToggleGroupPage from "./IconToggleGroupPage";
import { iconToggleGroupConfig } from "./iconToggleGroupPlayground";
import {
  NAMES_REPORT,
  SELECTION_REPORT,
  STAGE_CLASS,
  TRACK_CLASS,
  TRACK_REPORT,
  VARIANTS_REPORT,
} from "./iconToggleGroupFixture";

/**
 * The stage is this page's claim about what an icon group does, so every test reads
 * what the DOM really says: how many options became radios, which one carries
 * `aria-checked`, which one the component made the single tab stop, what each button
 * says it is wearing (`data-variant`), how each one is named (`aria-label`, and
 * whether a native `title` survived) and what the track is painting.
 *
 * Nothing trusts the stage's own props. The selected button is *not* the variant the
 * `buttonVariant` control selected — the component overrides it to `icon` — so the
 * only honest source for what a button wears is the button. A switched-off option
 * stays in the tree as a named, unchecked radio, which no prop list shows. And a
 * track set to `none` is a `role="radiogroup"` div that paints nothing at all: the
 * class list has to say so, not the caption.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<IconToggleGroupPlayground />);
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

/** The track — the element that carries the group's role. */
const track = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(
    `[role="radiogroup"][class~="${TRACK_CLASS}"]`,
  );
  if (!node) throw new Error("the stage renders no track");
  return node;
};

const radios = (view: View): HTMLButtonElement[] =>
  Array.from(track(view).querySelectorAll<HTMLButtonElement>('[role="radio"]'));

const nameOf = (node: Element): string =>
  (node.getAttribute("aria-label") ?? "").trim() ||
  (node.textContent ?? "").trim() ||
  "(unnamed)";

const button = (view: View, name: string): HTMLButtonElement => {
  const node = radios(view).find((each) => nameOf(each) === name);
  if (!node) throw new Error(`no button named "${name}"`);
  return node;
};

const checkedButton = (view: View): HTMLButtonElement | null =>
  radios(view).find((each) => each.getAttribute("aria-checked") === "true") ?? null;

const checkedName = (view: View): string | null => {
  const node = checkedButton(view);
  return node ? nameOf(node) : null;
};

/** A keystroke on the button that currently holds the selection. */
const press = (view: View, key: string): boolean => {
  const node = checkedButton(view) ?? radios(view)[0];
  act(() => {
    node.focus();
  });
  return fireEvent.keyDown(node, { key });
};

const clickButton = (view: View, name: string): void => {
  fireEvent.click(button(view, name));
};

const classListOf = (node: Element): string[] =>
  (node.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

const token = (node: Element, name: string): boolean =>
  classListOf(node).includes(name);

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = iconToggleGroupConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const holder = node.parentElement;
    if (holder) seen.add(holder);
  }
  return Array.from(seen);
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const boxes = labelBoxes(view, label);
  const node = boxes.find((each) => each.querySelector(CONTROL_ROW)) ?? boxes[0];
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, labelOf(id)).length > 0;

/** Choices of four or more render as a dropdown; shorter ones as a segmented row. */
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
  const btn = Array.from(node.querySelectorAll("button")).find(
    (each) =>
      (each.textContent ?? "").trim() === wanted ||
      each.getAttribute("aria-label")?.toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === wanted.toLowerCase(),
  );
  if (!btn) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(btn);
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

const swatch = (view: View, id: string, tone: string): void => {
  const node = Array.from(fieldBox(view, id).querySelectorAll("button")).find(
    (each) =>
      each.getAttribute("aria-label")?.toLowerCase() === tone.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === tone.toLowerCase(),
  );
  if (!node) throw new Error(`no ${tone} swatch under "${id}"`);
  fireEvent.click(node);
};

// ── The row the stage opens with ─────────────────────────────────────────────

describe("the row the stage opens with", () => {
  it("is one radiogroup, named once by the caller", () => {
    const view = open();
    const el = track(view);
    expect(el.getAttribute("role")).toBe("radiogroup");
    expect(el.getAttribute("aria-disabled")).toBe("false");
    expect(el.getAttribute("aria-label")).toBe("View mode");
    expect(el.querySelector('[role="radiogroup"]')).toBeNull();
  });

  it("turns every option into a real button that cannot submit", () => {
    const view = open();
    const list = radios(view);
    expect(list).toHaveLength(5);
    for (const node of list) {
      expect(node.tagName).toBe("BUTTON");
      expect(node.getAttribute("type")).toBe("button");
      expect(node.getAttribute("role")).toBe("radio");
      expect(node.getAttribute("aria-checked")).not.toBeNull();
      // The group is a radiogroup: a button that also announced aria-pressed would
      // say the same thing twice, in two vocabularies.
      expect(node.hasAttribute("aria-pressed")).toBe(false);
    }
  });

  it("hands the keyboard to exactly one button — the selected one", () => {
    const view = open();
    const stops = radios(view).filter((each) => each.tabIndex === 0);
    expect(stops).toHaveLength(1);
    expect(nameOf(stops[0])).toBe("Rows");
    expect(stops[0].getAttribute("aria-checked")).toBe("true");
    for (const other of radios(view).filter((each) => each !== stops[0])) {
      expect(other.tabIndex).toBe(-1);
    }
  });

  it("draws no indicator and no sliding anything", () => {
    const view = open();
    expect(
      stage(view).querySelector('[class~="multi-toggle-indicator"]'),
    ).toBeNull();
    expect(stage(view).querySelector("[data-mt-jump]")).toBeNull();
    for (const node of radios(view)) {
      expect(node.querySelector("[data-multi-toggle-label]")).toBeNull();
    }
  });

  it("says in its own words what the row reports about itself", () => {
    const view = open();
    expect(report(view, SELECTION_REPORT)).toContain(
      "5 of the 5 options handed over are radios",
    );
    expect(report(view, SELECTION_REPORT)).toContain('aria-checked="true"');
    expect(report(view, VARIANTS_REPORT)).toContain("data-variant");
    expect(report(view, NAMES_REPORT)).toContain("aria-label");
    expect(report(view, TRACK_REPORT)).toContain('role="radiogroup"');
  });

  it("names the selection in the caption by its accessible name", () => {
    const view = open();
    expect(captionOf(view)).toContain("“Rows” is the one carrying aria-checked");
  });
});

// ── The keys the page promises ───────────────────────────────────────────────

describe("the keys the page promises", () => {
  it("moves and commits with ArrowRight, taking the tab stop along", () => {
    const view = open();
    expect(press(view, "ArrowRight")).toBe(false);
    expect(checkedName(view)).toBe("Board");
    expect(button(view, "Board").tabIndex).toBe(0);
    expect(button(view, "Rows").tabIndex).toBe(-1);
    expect(report(view, SELECTION_REPORT)).toContain("ArrowRight");
    expect(report(view, SELECTION_REPORT)).toContain(
      "the tab stop travelled with it",
    );
  });

  it("walks backwards and wraps at the end", () => {
    const view = open();
    press(view, "Home");
    expect(checkedName(view)).toBe("Grid");
    press(view, "ArrowLeft");
    expect(checkedName(view)).toBe("Calendar");
    press(view, "End");
    expect(checkedName(view)).toBe("Calendar");
    press(view, "ArrowRight");
    expect(checkedName(view)).toBe("Grid");
  });

  it("treats the vertical arrows as the same walk", () => {
    const view = open();
    press(view, "ArrowDown");
    expect(checkedName(view)).toBe("Board");
    press(view, "ArrowUp");
    expect(checkedName(view)).toBe("Rows");
  });

  it("lets the rest of the page have every other key", () => {
    const view = open();
    const before = checkedName(view);
    for (const key of ["a", "Escape", "PageDown", "Tab", "Enter", " "]) {
      expect(press(view, key), key).toBe(true);
    }
    expect(checkedName(view)).toBe(before);
  });

  it("steps over a switched-off option", () => {
    const view = open();
    flip(view, "disableBoard");
    expect(press(view, "ArrowRight")).toBe(false);
    expect(checkedName(view)).toBe("List");
    press(view, "ArrowLeft");
    expect(checkedName(view)).toBe("Rows");
  });

  it("keeps a switched-off option in the tree, named and unchecked", () => {
    const view = open();
    flip(view, "disableBoard");
    const dimmed = button(view, "Board");
    expect(dimmed.disabled).toBe(true);
    expect(dimmed.tabIndex).toBe(-1);
    expect(dimmed.getAttribute("aria-checked")).toBe("false");
    expect(dimmed.getAttribute("aria-label")).toBe("Board");
    expect(report(view, SELECTION_REPORT)).toContain(
      "stays in the tree as an unchecked radio",
    );
  });

  it("ignores a click on a switched-off option", () => {
    const view = open();
    flip(view, "disableBoard");
    clickButton(view, "Board");
    expect(checkedName(view)).toBe("Rows");
  });

  it("ignores a click on the option that is already selected", () => {
    const view = open();
    clickButton(view, "Rows");
    expect(checkedName(view)).toBe("Rows");
    expect(report(view, SELECTION_REPORT)).toContain(
      '“Rows” carries aria-checked="true"',
    );
  });

  it("leaves the selection alone while the whole row is locked", () => {
    const view = open();
    flip(view, "disabled");
    expect(track(view).getAttribute("aria-disabled")).toBe("true");
    for (const node of radios(view)) {
      expect(node.disabled).toBe(true);
      expect(node.tabIndex).toBe(-1);
    }
    press(view, "ArrowRight");
    expect(checkedName(view)).toBe("Rows");
    expect(report(view, SELECTION_REPORT)).toContain(
      'the group itself says aria-disabled="true"',
    );
    expect(report(view, SELECTION_REPORT)).toContain("no tab stop at all");
  });

  it("answers Home and End with the first and last that can be chosen", () => {
    const view = open();
    flip(view, "disableBoard");
    press(view, "End");
    expect(checkedName(view)).toBe("Calendar");
    press(view, "Home");
    expect(checkedName(view)).toBe("Grid");
  });
});

// ── How each button is named ─────────────────────────────────────────────────

describe("how each button is named", () => {
  it("names every button by its label, and carries no native title", () => {
    const view = open();
    for (const node of radios(view)) {
      expect(node.getAttribute("aria-label")).not.toBe("");
      expect(node.hasAttribute("title")).toBe(false);
    }
    expect(report(view, NAMES_REPORT)).toContain(
      "no button carries a native title",
    );
  });

  it("keeps the name when a tooltip is added, and still drops the title", () => {
    const view = open();
    choose(view, "shape", "named");
    expect(button(view, "Grid").getAttribute("aria-label")).toBe("Grid");
    for (const node of radios(view)) {
      expect(node.hasAttribute("title")).toBe(false);
    }
  });

  it("falls back to the value when the option carries no label at all", () => {
    const view = open();
    choose(view, "shape", "unnamed");
    expect(radios(view).map(nameOf)).toEqual([
      "grid",
      "rows",
      "board",
      "list",
      "calendar",
    ]);
    // With no styled tooltip to replace it, the native title is back.
    for (const node of radios(view)) {
      expect(node.getAttribute("title")).toBe(node.getAttribute("aria-label"));
    }
    expect(report(view, NAMES_REPORT)).toContain(
      "named by the value they were handed",
    );
    expect(captionOf(view)).toContain("named by the value it was given");
  });

  it("never leaves a button nameless, whichever shape the row is in", () => {
    const view = open();
    for (const shape of ["views", "named", "unnamed", "wide"]) {
      choose(view, "shape", shape);
      flip(view, "disableBoard");
      for (const node of radios(view)) {
        expect(node.getAttribute("aria-label"), shape).toBeTruthy();
      }
    }
  });

  it("stretches the longer labels the wide shape is there for", () => {
    const view = open();
    choose(view, "shape", "wide");
    expect(button(view, "Calendar view").getAttribute("aria-label")).toBe(
      "Calendar view",
    );
  });

  it("reports an unnamed group from the element, not from the control", () => {
    const view = open();
    write(view, "ariaLabel", "");
    expect(track(view).getAttribute("aria-label")).toBe("");
    expect(report(view, TRACK_REPORT)).toContain("unlabelled radiogroup");
  });
});

// ── What the buttons and the track wear ─────────────────────────────────────

describe("what the buttons and the track wear", () => {
  it("overrides the selected button to the icon variant, whatever the row wears", () => {
    const view = open();
    expect(checkedButton(view)?.getAttribute("data-variant")).toBe("icon");
    for (const node of radios(view).filter((each) => each !== checkedButton(view))) {
      expect(node.getAttribute("data-variant")).toBe("ghost");
    }
    expect(report(view, VARIANTS_REPORT)).toContain("the selected one is overridden");
  });

  it("changes the resting buttons only, when buttonVariant moves", () => {
    const view = open();
    choose(view, "buttonVariant", "soft");
    expect(button(view, "Grid").getAttribute("data-variant")).toBe("soft");
    expect(checkedButton(view)?.getAttribute("data-variant")).toBe("icon");
    expect(report(view, VARIANTS_REPORT)).toContain("“soft”");
  });

  it("says out loud when the resting row wears the selection’s own variant", () => {
    const view = open();
    choose(view, "buttonVariant", "icon");
    for (const node of radios(view)) {
      expect(node.getAttribute("data-variant")).toBe("icon");
    }
    expect(report(view, VARIANTS_REPORT)).toContain(
      "the very variant the selection wears",
    );
  });

  it("puts the accent on the selected button alone", () => {
    const view = open();
    swatch(view, "accentTone", "fuchsia");
    expect(checkedButton(view)?.getAttribute("class")).toContain("fuchsia");
    for (const node of radios(view).filter((each) => each !== checkedButton(view))) {
      expect(node.getAttribute("class")).not.toContain("fuchsia");
    }
  });

  it("moves the whole row’s accent with tone", () => {
    const view = open();
    swatch(view, "tone", "emerald");
    expect(checkedButton(view)?.getAttribute("class")).toContain("emerald");
    expect(track(view).getAttribute("class")).toContain("emerald");
    expect(button(view, "Grid").getAttribute("class")).toContain("emerald");
  });

  it("gives the track and its buttons the same corner", () => {
    const view = open();
    expect(token(track(view), "rounded-lg")).toBe(true);
    expect(token(checkedButton(view)!, "rounded-lg")).toBe(true);
    choose(view, "rounded", "full");
    expect(token(track(view), "rounded-full")).toBe(true);
    for (const node of radios(view)) {
      expect(token(node, "rounded-full")).toBe(true);
    }
    expect(report(view, TRACK_REPORT)).toContain("“rounded-full”");
  });

  it("sizes the buttons through IconButton’s own scale", () => {
    const view = open();
    for (const node of radios(view)) {
      expect(node.getAttribute("data-size")).toBe("md");
    }
    choose(view, "size", "xs");
    for (const node of radios(view)) {
      expect(node.getAttribute("data-size")).toBe("xs");
    }
    expect(token(track(view), "gap-0.5")).toBe(true);
  });

  it("stretches the buttons to share the parent when asked", () => {
    const view = open();
    flip(view, "fullWidth");
    expect(token(track(view), "w-full")).toBe(true);
    for (const node of radios(view)) {
      expect(token(node, "flex-1")).toBe(true);
    }
    expect(captionOf(view)).toContain("stretched across the parent");
  });

  it("paints a surface for every variant but none", () => {
    const view = open();
    expect(report(view, TRACK_REPORT)).toContain("paints a surface of its own");
    choose(view, "variant", "glass");
    expect(report(view, TRACK_REPORT)).toContain("paints a surface of its own");
    expect(track(view).getAttribute("class")).toMatch(/(^|\s)bg-/);
  });

  it("leaves a bare radiogroup div when the track is set to none", () => {
    const view = open();
    choose(view, "variant", "none");
    const classes = classListOf(track(view));
    for (const token of classes) {
      expect(token).not.toMatch(/^(bg-|border|ring-|shadow-|backdrop-|divide-)/);
    }
    expect(report(view, TRACK_REPORT)).toContain("paints nothing at all");
    expect(captionOf(view)).toContain("the buttons sit directly on the page");
    // The group is still a group: the buttons did not go anywhere.
    expect(radios(view)).toHaveLength(5);
  });

  it("dims the whole row, and says so, when it is locked", () => {
    const view = open();
    flip(view, "disabled");
    expect(token(track(view), "opacity-60")).toBe(true);
    expect(token(track(view), "cursor-not-allowed")).toBe(true);
    expect(report(view, TRACK_REPORT)).toContain(
      "dimmed with the not-allowed cursor",
    );
  });

  it("puts the caller's classes on the group element itself", () => {
    const view = open();
    write(view, "className", "mt-4");
    expect(token(track(view), "mt-4")).toBe(true);
    expect(report(view, TRACK_REPORT)).toContain(
      "landed on the group element itself",
    );
    for (const node of radios(view)) {
      expect(token(node, "mt-4")).toBe(false);
    }
  });

  it("hides the tooltip position with the tooltips that own it", () => {
    const view = open();
    expect(has(view, "tooltipPosition")).toBe(false);
    choose(view, "shape", "named");
    expect(has(view, "tooltipPosition")).toBe(true);
  });
});

// ── The page's own account of itself ─────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly four topics", () => {
    const view = render(<IconToggleGroupPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    // ExampleCard titles are h3 too; the topics close the page.
    expect(titles.slice(-4)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Contrast",
      "Internationalization",
    ]);
    view.unmount();
  });

  it("claims only the keys the group's own handler and the native button answer to", () => {
    const view = render(<IconToggleGroupPage />);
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
      "ArrowRight+ArrowDown",
      "ArrowLeft+ArrowUp",
      "Home",
      "End",
      "Tab",
      "Enter+Space",
    ]);
    // The handler reads no other key, so the table may not invent one.
    for (const absent of ["Escape", "PageUp", "PageDown", "Shift", "Space "]) {
      expect(keys.join(" "), `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<IconToggleGroupPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of iconToggleGroupConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    for (const extra of [
      "options",
      "value",
      "onChange",
      "tooltip",
      "tooltipPosition",
      "className",
      // What the group sets on each button and no caller can override.
      "aria-checked",
      "tabIndex",
    ]) {
      expect(documented, `the props tables never name "${extra}"`).toContain(extra);
    }
    view.unmount();
  });

  it("says plainly that the component owns no strings", () => {
    const view = render(<IconToggleGroupPage />);
    const text = view.container.textContent ?? "";
    expect(text).toContain("kit.icontogglegroup.");
    expect(text).toContain("Localise the options, not the component.");
    view.unmount();
  });

  it("tells the truth about the arrow keys under a mirrored page", () => {
    const view = render(<IconToggleGroupPage />);
    const text = view.container.textContent ?? "";
    expect(text).toContain("next option");
    expect(text).toContain("in the array");
    expect(text).toContain("dir=");
    view.unmount();
  });

  it("keeps source citations out of the controls, the caption and the examples", () => {
    for (const field of iconToggleGroupConfig.fields) {
      expect(field.label, field.id).not.toMatch(/:\d/);
    }
    const view = open();
    const CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(CITATION.test(captionOf(view))).toBe(false);
    for (const node of Array.from(stage(view).querySelectorAll("p"))) {
      expect(CITATION.test(node.textContent ?? "")).toBe(false);
    }
  });
});
