import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { FormPlayground } from "./FormPlayground";
import FormPage from "./FormPage";
import {
  FIELD_DESCRIPTION,
  FIELD_HELP,
  GRID_REPORT,
  HINT,
  LABEL_ACTION,
  NOTES_REPORT,
  OPTIONAL_LABEL,
  SECOND_LABEL,
  SECTION_CLASS,
  SECTION_DESCRIPTION,
  SECTION_TITLE,
  STAGE_CLASS,
  WIRING_REPORT,
} from "./formFixture";

/**
 * The stage is the page's claim about association, so these tests read the
 * attributes off the real elements rather than trusting a control that exists:
 * where the id landed, which paragraphs `aria-describedby` names, which of them
 * are actually in the document, and what `aria-invalid` / `aria-required` say.
 * jsdom's limits are left alone — no computed style, no layout, no assumption
 * that a label click focuses anything.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<FormPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<FormPage />);

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`.${STAGE_CLASS.split(" ").join(".")}`);
  if (!node) throw new Error("no preview stage");
  return node;
};

/** Panel's own root, which is what a `variant` or a `tone` writes onto. */
const sectionEl = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`.${SECTION_CLASS}`);
  if (!node) throw new Error("the stage renders no section");
  return node;
};

const gridEl = (view: View): HTMLElement => {
  const node = sectionEl(view).querySelector<HTMLElement>('div[class*="grid-cols"]');
  if (!node) throw new Error("the stage renders no grid");
  return node;
};

/** The first FormField's own root element. */
const fieldEl = (view: View): HTMLElement => {
  const node = gridEl(view).children[0];
  if (!node) throw new Error("the grid holds no field");
  return node as HTMLElement;
};

const input = (view: View, index = 0): HTMLInputElement => {
  const nodes = stage(view).querySelectorAll<HTMLInputElement>("input");
  const node = nodes[index];
  if (!node) throw new Error(`the stage renders no input at ${String(index)}`);
  return node;
};

const inputCount = (view: View): number => stage(view).querySelectorAll("input").length;

/** The label of the field under test — the second field has one of its own. */
const labelEl = (view: View): HTMLLabelElement | null =>
  fieldEl(view).querySelector<HTMLLabelElement>("label");

/** A note paragraph by the id its control is meant to point at. */
const noteById = (view: View, suffix: string): HTMLElement | null => {
  const id = input(view).getAttribute("id") ?? "";
  return stage(view).querySelector<HTMLElement>(`#${CSS.escape(`${id}-${suffix}`)}`);
};

const describedBy = (view: View): string[] =>
  (input(view).getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);

const report = (view: View, name: string): string =>
  stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`)?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent?.trim() ?? "";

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

const hasControl = (view: View, label: string): boolean => controlBox(view, label) !== undefined;

const fieldBox = (view: View, label: string): HTMLElement => {
  const node = controlBox(view, label);
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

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
  const box = node.querySelector("input, textarea");
  if (box) fireEvent.change(box, { target: { value } });
};

const pickTone = (view: View, tone: string): void => {
  const node = fieldBox(view, TONE);
  const swatch = node.querySelector<HTMLElement>(`button[aria-label="${tone}"]`);
  if (!swatch) throw new Error(`no ${tone} swatch under the tone control`);
  fireEvent.click(swatch);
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
const TITLE = "title — the heading above the body";
const SECTION_DESCRIPTION_CONTROL = "description — the line under the heading";
const FOOTER = "footer — the action row under a divider";
const PADDING = "padding — header, body and footer";
const VARIANT = "variant — the surface, which is Panel's";
const TONE = "tone — the tint on the surface";
const CORNER = "corner — the rounding";
const RAISED = "raisedSurface — force the first depth step";
const GLASS_OPACITY = "glassOpacity — how sheer the glass is";
const VIBRANCY = "vibrancy — how much of what is behind shows";
const SPECULAR = "specularMode — the sheen across it";
const COLUMNS = "columns — how many across";
const ALIGN = "align — what a row does with its height";
const GAP = "gap — the gutters";
const VERTICAL_PADDING = "verticalPadding — the block's own padding";
const COUNT = "fields in the grid";
const LABEL = "label — the name above the control";
const LABEL_FOR = "labelFor — an id the page already owns";
const FIELD_DESCRIPTION_CONTROL = "description — the line under the label";
const HINT_CONTROL = "hint — the note under the control";
const HELP_TEXT = "helpText — the note that is never replaced";
const OPTIONAL = "optionalLabel — the mark when it is not required";
const LABEL_ACTION_CONTROL = "labelAction — a button in the label row";
const STATUS = "validationStatus — what the notes and the control answer in";
const ERROR = "error — the reason, which also invalidates";
const REQUIRED = "required — the asterisk and aria-required";
const LAYOUT = "layout — stacked, or label beside the control";
const SIZE = "size — the type scale of label and notes";
const WIDTH = "width — fill the column or not";
const CHILD = "what the field wraps";

const REASON = "This field needs attention.";

describe("form stage", () => {
  it("mounts the three components in the order the reader meets them", () => {
    const view = open();
    expect(
      within(sectionEl(view)).getByRole("heading", { name: SECTION_TITLE, level: 2 }),
    ).toBeTruthy();
    expect(sectionEl(view).textContent).toContain(SECTION_DESCRIPTION);
    expect(within(stage(view)).getByRole("button", { name: "Cancel" })).toBeTruthy();
    expect(within(stage(view)).getByRole("button", { name: "Save changes" })).toBeTruthy();
    expect(labelEl(view)?.textContent).toContain("First name");
    expect(inputCount(view)).toBe(2);
  });

  it("names the second field, which is the page's own copy", () => {
    const view = open();
    const labels = Array.from(stage(view).querySelectorAll("label")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(labels).toContain(SECOND_LABEL);
  });

  it("drops a field when the grid is asked for one", () => {
    const view = open();
    choose(view, COUNT, "One field");
    expect(inputCount(view)).toBe(1);
  });

  describe("the association", () => {
    it("points a real label at an id that exists on the control", () => {
      const view = open();
      const htmlFor = labelEl(view)?.htmlFor ?? "";
      expect(htmlFor).toMatch(/^field-/);
      expect(input(view).id).toBe(htmlFor);
    });

    it("honours an id the page says it owns", () => {
      const view = open();
      typeInto(view, LABEL_FOR, "email");
      expect(labelEl(view)?.htmlFor).toBe("email");
      expect(input(view).id).toBe("email");
    });

    it("lists every note the page wrote on aria-describedby, in the kit's order", () => {
      const view = open();
      const ids = describedBy(view);
      expect(ids).toEqual([
        `${input(view).id}-description`,
        `${input(view).id}-hint`,
      ]);
      expect(noteById(view, "description")?.textContent).toBe(FIELD_DESCRIPTION);
      expect(noteById(view, "hint")?.textContent).toBe(HINT);
    });

    it("adds the help text without displacing anything", () => {
      const view = open();
      typeInto(view, HELP_TEXT, "You can change this later.");
      const ids = describedBy(view);
      expect(ids).toEqual([
        `${input(view).id}-description`,
        `${input(view).id}-help`,
        `${input(view).id}-hint`,
      ]);
      expect(noteById(view, "help")?.textContent).toBe("You can change this later.");
    });

    it("marks the control invalid on the strength of an error alone", () => {
      const view = open();
      choose(view, ERROR, "Needs attention");
      expect(input(view).getAttribute("aria-invalid")).toBe("true");
      const ids = describedBy(view);
      expect(ids).toContain(`${input(view).id}-error`);
      expect(noteById(view, "error")?.textContent).toBe(REASON);
      expect(noteById(view, "error")?.className).toContain("text-rose-600");
    });

    it("replaces the hint on screen while its id stays on the control", () => {
      const view = open();
      choose(view, ERROR, "Needs attention");
      const hintId = `${input(view).id}-hint`;
      expect(describedBy(view)).toContain(hintId);
      expect(stage(view).querySelector(`#${CSS.escape(hintId)}`)).toBeNull();
      expect(sectionEl(view).textContent).not.toContain(HINT);
    });

    it("keeps help text beside the error, above it", () => {
      const view = open();
      typeInto(view, HELP_TEXT, "Eight characters is the minimum.");
      choose(view, ERROR, "Needs attention");
      const paragraphs = Array.from(sectionEl(view).querySelectorAll("p"));
      const help = paragraphs.findIndex((node) =>
        (node.textContent ?? "").includes("Eight characters"),
      );
      const error = paragraphs.findIndex((node) => (node.textContent ?? "").includes(REASON));
      expect(help).toBeGreaterThanOrEqual(0);
      expect(error).toBeGreaterThanOrEqual(0);
      expect(help).toBeLessThan(error);
    });

    it("colours a hint on success without touching the control", () => {
      const view = open();
      choose(view, STATUS, "Success");
      expect(input(view).hasAttribute("aria-invalid")).toBe(false);
      expect(noteById(view, "hint")?.className).toContain("text-emerald-600");
    });

    it("invalidates on validationStatus even with no reason to read", () => {
      const view = open();
      choose(view, STATUS, "Error");
      expect(input(view).getAttribute("aria-invalid")).toBe("true");
      expect(noteById(view, "error")).toBeNull();
      // The hint is still what is on screen, only in rose.
      expect(noteById(view, "hint")?.textContent).toBe(HINT);
      expect(noteById(view, "hint")?.className).toContain("text-rose-600");
    });

    it("makes required announce itself on the control, not through the asterisk", () => {
      const view = open();
      flip(view, REQUIRED);
      expect(input(view).getAttribute("aria-required")).toBe("true");
      const star = stage(view).querySelector<HTMLSpanElement>("label span[aria-hidden]");
      expect(star?.textContent).toBe("*");
      expect(star?.className).toContain("text-rose-500");
    });

    it("drops the optional mark the moment the field is required", () => {
      const view = open();
      expect(stage(view).textContent).toContain(OPTIONAL_LABEL);
      flip(view, REQUIRED);
      expect(stage(view).textContent).not.toContain(OPTIONAL_LABEL);
    });

    it("leaves the control unmarked when nothing was required of it", () => {
      const view = open();
      expect(input(view).hasAttribute("aria-required")).toBe(false);
      expect(input(view).hasAttribute("aria-invalid")).toBe(false);
    });

    it("takes a note off the control when its box is emptied", () => {
      const view = open();
      typeInto(view, FIELD_DESCRIPTION_CONTROL, "");
      expect(describedBy(view)).toEqual([`${input(view).id}-hint`]);
      expect(sectionEl(view).textContent).not.toContain(FIELD_DESCRIPTION);
      typeInto(view, HINT_CONTROL, "");
      expect(describedBy(view)).toEqual([]);
    });

    it("says in its own words what the wiring claims", () => {
      const view = open();
      const wiring = report(view, WIRING_REPORT);
      expect(wiring).toContain("the label points at the id FormField generates");
      expect(wiring).toContain("aria-describedby");
      expect(report(view, NOTES_REPORT)).toContain("wired notes: description, hint");
    });
  });

  describe("the child that is not the control", () => {
    const wrap = (view: View): void => choose(view, CHILD, "A div wrapped around it");

    it("puts every attribute on the wrapper instead of the input", () => {
      const view = open();
      choose(view, STATUS, "Error");
      flip(view, REQUIRED);
      wrap(view);
      const box = input(view).closest("div");
      expect(box?.tagName).toBe("DIV");
      expect(box?.parentElement?.tagName).toBe("DIV");
      expect(input(view).hasAttribute("id")).toBe(false);
      expect(input(view).hasAttribute("aria-describedby")).toBe(false);
      expect(input(view).hasAttribute("aria-invalid")).toBe(false);
      expect(input(view).hasAttribute("aria-required")).toBe(false);
      expect(box?.getAttribute("aria-invalid")).toBe("true");
      expect(box?.getAttribute("aria-required")).toBe("true");
      expect((box?.getAttribute("aria-describedby") ?? "").split(/\s+/).length).toBe(2);
    });

    it("leaves the label pointing at an id nothing answers to", () => {
      const view = open();
      wrap(view);
      const htmlFor = labelEl(view)?.htmlFor ?? "";
      expect(htmlFor).toMatch(/^field-/);
      expect(stage(view).querySelector(`#${CSS.escape(htmlFor)}`)?.tagName).toBe("DIV");
      expect(input(view).id).toBe("");
    });

    it("says so in the readout and in the caption", () => {
      const view = open();
      wrap(view);
      expect(report(view, WIRING_REPORT)).toContain("it is the wrapper div that answers to it");
      expect(caption(view)).toContain("the input underneath is a nameless box");
    });
  });

  describe("the grid", () => {
    it("makes every column count collapse to one on narrow screens", () => {
      const view = open();
      choose(view, COLUMNS, "4");
      const classes = gridEl(view).className;
      expect(classes).toContain("grid-cols-1");
      expect(classes).toContain("lg:grid-cols-4");
    });

    it("keeps the row stretched until the page says otherwise", () => {
      const view = open();
      expect(gridEl(view).className).toContain("items-stretch");
      choose(view, ALIGN, "Start");
      expect(gridEl(view).className).toContain("items-start");
    });

    it("grows a spacer only where the alignment is being spent on it", () => {
      const view = open();
      expect(fieldEl(view).querySelector('div[aria-hidden="true"]')).not.toBeNull();
      choose(view, ALIGN, "Start");
      // The spacer is still there — it is the layout that decides, not the row.
      expect(fieldEl(view).querySelector('div[aria-hidden="true"]')).not.toBeNull();
      choose(view, LAYOUT, "Inline");
      expect(fieldEl(view).querySelector('div[aria-hidden="true"]')).toBeNull();
    });

    it("takes gutters and vertical padding from one shared ladder", () => {
      const view = open();
      choose(view, GAP, "xl");
      expect(gridEl(view).className).toContain("gap-x-10");
      choose(view, VERTICAL_PADDING, "md");
      expect(gridEl(view).className).toContain("py-4");
    });

    it("is a grid of divs — no form, no role, nothing to submit", () => {
      const view = open();
      expect(stage(view).querySelector("form")).toBeNull();
      expect(sectionEl(view).hasAttribute("role")).toBe(false);
      expect(gridEl(view).hasAttribute("role")).toBe(false);
    });

    it("reports what it is doing to the row", () => {
      const view = open();
      expect(report(view, GRID_REPORT)).toBe(
        "2 fields in 2 columns, rows stretched, so every field spends the spare height on a spacer and the controls start on one line",
      );
      choose(view, COUNT, "One field");
      expect(report(view, GRID_REPORT)).toContain("1 field in 2 columns");
    });
  });

  describe("the field box", () => {
    it("fills the column only when asked to", () => {
      const view = open();
      expect(fieldEl(view).className).toContain("w-auto");
      choose(view, WIDTH, "Full");
      expect(fieldEl(view).className).toContain("w-full");
    });

    it("sizes the label and the notes, and never the control", () => {
      const view = open();
      const labelBefore = labelEl(view)?.className ?? "";
      expect(labelBefore).toContain("text-sm");
      choose(view, SIZE, "xl");
      expect(labelEl(view)?.className).toContain("text-lg");
      const own = input(view).className;
      choose(view, SIZE, "xs");
      expect(input(view).className).toBe(own);
    });

    it("turns an inline field into three columns, one for the label", () => {
      const view = open();
      choose(view, LAYOUT, "Inline");
      expect(fieldEl(view).className).toContain("sm:grid-cols-3");
      expect(fieldEl(view).children[0].className).toContain("sm:col-span-1");
      expect(fieldEl(view).children[1].className).toContain("sm:col-span-2");
    });

    it("puts the label's action before the field it acts on", () => {
      const view = open();
      flip(view, LABEL_ACTION_CONTROL);
      const action = within(stage(view)).getByRole("button", { name: LABEL_ACTION });
      const all = Array.from(stage(view).querySelectorAll("*"));
      expect(all.indexOf(action)).toBeLessThan(all.indexOf(input(view)));
      expect(report(view, WIRING_REPORT)).toContain("the label points at");
    });

    it("shows compact field help alongside the label action", () => {
      const view = open();
      flip(view, "Compact help button");
      flip(view, LABEL_ACTION_CONTROL);
      const trigger = within(stage(view)).getByRole("button", { name: /show help/i });
      expect(trigger.className).toContain("h-6 w-6");
      expect(within(stage(view)).getByRole("button", { name: LABEL_ACTION })).toBeTruthy();
      fireEvent.click(trigger);
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(document.body.textContent).toContain(FIELD_HELP);
    });

    it("rewords the optional mark without touching the control", () => {
      const view = open();
      typeInto(view, OPTIONAL, "If you like");
      const marks = Array.from(fieldEl(view).querySelectorAll("span")).map((node) =>
        (node.textContent ?? "").trim(),
      );
      expect(marks).toContain("If you like");
      expect(input(view).hasAttribute("aria-required")).toBe(false);
    });

    it("leaves a field with no label element unannounced, and says so", () => {
      const view = open();
      typeInto(view, LABEL, "");
      expect(labelEl(view)).toBeNull();
      expect(report(view, WIRING_REPORT)).toContain("there is no label element");
      expect(caption(view)).toContain("a screen reader reaches an input with no name");
    });
  });

  describe("the section", () => {
    it("is a Panel, and says which variant it is", () => {
      const view = open();
      expect(sectionEl(view).getAttribute("data-variant")).toBe("elevated");
      choose(view, VARIANT, "outlined");
      expect(sectionEl(view).getAttribute("data-variant")).toBe("outlined");
    });

    it("tints itself only when the page picks a colour", () => {
      const view = open();
      expect(sectionEl(view).getAttribute("data-tone")).toBe("none");
      pickTone(view, "slate");
      expect(sectionEl(view).getAttribute("data-tone")).toBe("slate");
      const none = within(fieldBox(view, TONE)).getByRole("button", { name: "None — no tint" });
      fireEvent.click(none);
      expect(sectionEl(view).getAttribute("data-tone")).toBe("none");
    });

    it("pads header, body and footer as one set", () => {
      const view = open();
      const header = sectionEl(view).querySelector<HTMLElement>('[class~="border-b"]');
      expect(header?.className).toContain("px-6");
      choose(view, PADDING, "lg");
      expect(sectionEl(view).querySelector<HTMLElement>('[class~="border-b"]')?.className).toContain(
        "px-8",
      );
    });

    it("rounds its corners from Panel's own list", () => {
      const view = open();
      choose(view, CORNER, "rounded-xl");
      expect(sectionEl(view).className).toContain("rounded-4xl");
      choose(view, CORNER, "none");
      expect(sectionEl(view).className).toContain("rounded-none");
    });

    it("keeps its glass levers hidden until the surface is glass", () => {
      const view = open();
      expect(hasControl(view, GLASS_OPACITY)).toBe(false);
      choose(view, VARIANT, "liquid-glass");
      expect(hasControl(view, GLASS_OPACITY)).toBe(true);
      expect(hasControl(view, VIBRANCY)).toBe(true);
      expect(hasControl(view, SPECULAR)).toBe(true);
      expect(sectionEl(view).getAttribute("data-variant")).toBe("liquid-glass");
    });

    it("lifts the surface on request", () => {
      const view = open();
      flip(view, RAISED);
      const raised = fieldBox(view, RAISED).querySelector<HTMLInputElement>('[role="switch"]');
      expect(raised?.checked).toBe(true);
      expect(sectionEl(view).textContent).toContain(SECTION_TITLE);
    });

    it("draws no footer, and no divider above it", () => {
      const view = open();
      flip(view, FOOTER);
      expect(within(stage(view)).queryByRole("button", { name: "Cancel" })).toBeNull();
      expect(sectionEl(view).querySelector('[class~="border-t"]')).toBeNull();
    });

    it("draws no header at all when there is nothing to put in it", () => {
      const view = open();
      typeInto(view, TITLE, "");
      typeInto(view, SECTION_DESCRIPTION_CONTROL, "");
      expect(sectionEl(view).querySelector("h2")).toBeNull();
      expect(sectionEl(view).querySelector('[class~="border-b"]')).toBeNull();
      expect(sectionEl(view).textContent).not.toContain(SECTION_TITLE);
    });

    it("keeps the header when only the description is left", () => {
      const view = open();
      typeInto(view, TITLE, "");
      expect(sectionEl(view).querySelector("h2")).toBeNull();
      expect(sectionEl(view).textContent).toContain(SECTION_DESCRIPTION);
      expect(sectionEl(view).querySelector('[class~="border-b"]')).not.toBeNull();
    });
  });

  describe("the chrome around it", () => {
    it("opens every group and none of them carries a source citation", () => {
      const view = open();
      for (const title of [
        "The section",
        "The grid",
        "The label and the notes",
        "The state",
        "What is inside the field",
      ]) {
        const headers = Array.from(
          view.container.querySelectorAll<HTMLElement>("[role=button][aria-expanded]"),
        ).map((node) => (node.textContent ?? "").trim());
        expect(headers.some((text) => text.startsWith(title))).toBe(true);
      }
      const offenders = Array.from(view.container.querySelectorAll("span, div, p")).filter(
        (node) =>
          node.childElementCount === 0 &&
          !node.closest("button") &&
          hasCitation((node.textContent ?? "").trim()),
      );
      expect(offenders.map((node) => node.textContent?.trim())).toEqual([]);
    });

    it("prints the same form the stage is showing, without a single line number", () => {
      const view = open();
      choose(view, ERROR, "Needs attention");
      flip(view, REQUIRED);
      choose(view, CHILD, "A div wrapped around it");
      const code = showCode(view);
      expect(code).toContain("<FormSection");
      expect(code).toContain("<FormLayout");
      expect(code).toContain("<FormField");
      expect(code).toContain("<div>");
      expect(code).toContain("required");
      expect(code).toContain(`error="${REASON}"`);
      expect(hasCitation(code)).toBe(false);
    });

    it("describes the stage in the reader's language", () => {
      const view = open();
      const text = caption(view);
      expect(text).toContain("The section is a “elevated” panel at the “md” padding");
      expect(text).toContain("2 fields in a grid of 2 columns");
      expect(text).toContain("A real <label> points at an id FormField generates");
      expect(text).toContain("its aria-describedby lists “description”, “hint”");
      expect(text).toContain("mark sits beside the label in muted copy");
    });

    it("says what an error does to the hint, in the caption too", () => {
      const view = open();
      choose(view, ERROR, "Needs attention");
      expect(caption(view)).toContain(
        "one of those ids belongs to the hint the error just replaced",
      );
      expect(caption(view)).toContain("with no validationStatus written anywhere");
    });

    it("carries the whole page: three API tables, a keyboard table, and i18n", () => {
      const view = openPage();
      const headings = Array.from(view.container.querySelectorAll("h2")).map((node) =>
        (node.textContent ?? "").trim(),
      );
      for (const title of [
        "Examples",
        "API — FormField",
        "API — FormLayout",
        "API — FormSection",
        "Key Accessibility",
      ]) {
        expect(headings).toContain(title);
      }
      const tables = Array.from(view.container.querySelectorAll("table"));
      const keyboard = tables.find((table) => table.querySelector("th")?.textContent === "Key");
      expect(keyboard).toBeDefined();
      const rows = Array.from(keyboard?.querySelectorAll("tbody tr") ?? []);
      expect(rows).toHaveLength(3);
      const text = view.container.textContent ?? "";
      expect(text).toContain("no catalog key");
      expect(text).toContain('role="status"');
      // The keyboard table names only what a browser already does.
      expect(text).toContain("none of the three components attaches a key handler");
    });
  });
});
