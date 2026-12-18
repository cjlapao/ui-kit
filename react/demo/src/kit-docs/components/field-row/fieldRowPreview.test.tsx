import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { FieldRowPlayground } from "./FieldRowPlayground";
import FieldRowPage from "./FieldRowPage";
import {
  ACTION_CLASS,
  BANDS_REPORT,
  BUTTON_LABEL,
  CELLS_REPORT,
  COMBO_PLACEHOLDER,
  DESCRIPTION,
  FIELD_CLASS,
  FILL_REPORT,
  FIRST_LABEL,
  GAP_COLUMN,
  HINT,
  INPUT_PLACEHOLDER,
  PLAIN_CLASS,
  ROW_CLASS,
  SECOND_LABEL,
  STAGE_CLASS,
  TWO_LINE_FLOOR,
} from "./fieldRowFixture";

/**
 * The stage is the page's claim about a layout, so these tests read the class
 * list and the attributes off the real elements rather than trusting a control
 * that exists: whether the row is a grid at all, which children the row
 * recognised, which ones it had to park in a control-band cell, and what the
 * same fields do once there is no row to join. jsdom lays no grid out and
 * measures nothing, so nothing here pretends to have seen a pixel line up.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<FieldRowPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<FieldRowPage />);

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`.${STAGE_CLASS}`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const rowEl = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[data-field-row].${ROW_CLASS}`);
  if (!node) throw new Error("the stage renders no row");
  return node;
};

const plainEl = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`.${PLAIN_CLASS}`);
  if (!node) throw new Error("the stage renders no plain flex line");
  return node;
};

const line = (view: View): HTMLElement => {
  try {
    return rowEl(view);
  } catch {
    return plainEl(view);
  }
};

const fieldEls = (view: View): HTMLElement[] =>
  Array.from(stage(view).querySelectorAll<HTMLElement>(`.${FIELD_CLASS}`));

const fieldEl = (view: View, index = 0): HTMLElement => {
  const node = fieldEls(view)[index];
  if (!node) throw new Error(`the row holds no field at ${String(index)}`);
  return node;
};

const wrapEl = (view: View): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>(`.${WRAP_SELECTOR}`);

const WRAP_SELECTOR = "kit-docs-fieldrow-wrap";

const actionEl = (view: View): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>(`.${ACTION_CLASS}`);

/** The kit's own control-band cells: the wrapper it gives a non-field child. */
const cells = (view: View): HTMLElement[] =>
  Array.from(line(view).querySelectorAll<HTMLElement>('[class*="grid-row:2"]'));

const labelEl = (view: View, index = 0): HTMLLabelElement | null =>
  fieldEl(view, index).querySelector<HTMLLabelElement>("label");

const boxOf = (view: View, index = 1): HTMLElement => {
  const field = fieldEl(view, index);
  const box = field.querySelector<HTMLElement>("input, select, button, [role=combobox]");
  if (!box) throw new Error(`field ${String(index)} holds no control`);
  return box;
};

/** The id a field's label points at, whether or not anything carries it. */
const labelFor = (view: View, index = 0): string =>
  labelEl(view, index)?.getAttribute("for") ?? "";

const noteById = (view: View, id: string, suffix: string): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>(`#${CSS.escape(`${id}-${suffix}`)}`);

/**
 * How hard the control is being asked to fill the band: the control element
 * itself and the wrapper it renders inside, which is where the kit's
 * `growsFull` lands. Out of a row neither of them carries `h-full`.
 */
const fills = (view: View, index: number): number => {
  const box = boxOf(view, index);
  return [box, box.parentElement]
    .filter((node): node is HTMLElement => node !== null)
    .filter((node) => node.classList.contains("h-full")).length;
};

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

const showCode = (view: View): string => {
  const group = view.container.querySelector('[aria-label="Playground view"]');
  if (!group) throw new Error("no view switch on the playground");
  fireEvent.click(within(group as HTMLElement).getByRole("radio", { name: "Code" }));
  const pre = view.container.querySelector("pre");
  if (!pre) throw new Error("the Code view rendered no <pre>");
  return pre.textContent ?? "";
};

// The reader-facing labels, spelled exactly as the config spells them.
const GAP = "gap — the gutter between children";
const CLASS_NAME = "className — extra classes on the grid root";
const IN_ROW = "in a FieldRow — or on a plain flex line";
const COUNT = "how many fields";
const SECOND = "the control beside the picker";
const WITH_BUTTON = "a label-less button at the end";
const WRAPPED = "put the second field behind a div";
const SUBTITLE = "subtitle on the picker's items";
const LABEL_ONE = "label — the name above the picker";
const LABEL_TWO = "label 2 — the name above the second field";
const DESCRIPTION_CONTROL = "description — the line under the label";
const HINT_CONTROL = "hint — the note under the control";
const SIZE = "size — the type scale of the first field";
const WIDTH = "width — the field's own width, not the band's";
const REQUIRED = "required — the asterisk and aria-required";

describe("field-row stage", () => {
  describe("the row", () => {
    it("is one grid that lays its children out in columns", () => {
      const view = open();
      const classes = rowEl(view).className;
      expect(classes).toContain("grid");
      expect(classes).toContain("grid-flow-col");
      expect(classes).toContain("items-stretch");
      expect(classes).toContain("auto_1fr_auto");
    });

    it("carries data, not a role", () => {
      const view = open();
      const node = rowEl(view);
      expect(node.tagName).toBe("DIV");
      expect(node.hasAttribute("data-field-row")).toBe(true);
      expect(node.getAttribute("role")).toBeNull();
      expect(node.getAttribute("aria-label")).toBeNull();
    });

    it("is not a form and submits nothing", () => {
      const view = open();
      expect(stage(view).querySelector("form")).toBeNull();
      expect(line(view).hasAttribute("onsubmit")).toBe(false);
    });

    it("takes the column gutter from the control scale", () => {
      const view = open();
      for (const size of ["xs", "sm", "md", "lg", "xl"] as const) {
        choose(view, GAP, size);
        const classes = rowEl(view).className;
        expect(classes, size).toContain(GAP_COLUMN[size]);
      }
    });

    it("keeps the row gutter where it is at every size", () => {
      const view = open();
      for (const size of ["xs", "lg", "xl"] as const) {
        choose(view, GAP, size);
        expect(rowEl(view).className, size).toContain("gap-y-2");
      }
    });

    it("adds the page's own classes to the grid root", () => {
      const view = open();
      typeInto(view, CLASS_NAME, "items-start");
      expect(rowEl(view).className).toContain("items-start");
      expect(rowEl(view).className).toContain(ROW_CLASS);
    });
  });

  describe("the children the row can see", () => {
    it("lays two fields and a button on the one line", () => {
      const view = open();
      expect(fieldEls(view)).toHaveLength(2);
      expect(line(view).children).toHaveLength(3);
    });

    it("grows a third field when the row is asked for one", () => {
      const view = open();
      choose(view, COUNT, "three fields");
      expect(fieldEls(view)).toHaveLength(3);
      expect(labelEl(view, 2)?.textContent).toBe("Replicas");
    });

    it("drops the button, and with it every band cell of its own", () => {
      const view = open();
      flip(view, WITH_BUTTON);
      expect(actionEl(view)).toBeNull();
      expect(cells(view)).toHaveLength(0);
      expect(line(view).children).toHaveLength(2);
    });

    it("spans every field across the three bands", () => {
      const view = open();
      for (const field of fieldEls(view)) {
        expect(field.className).toContain("[grid-row:span_3]");
        expect(field.className).toContain("[grid-template-rows:subgrid]");
      }
    });

    it("gives a label-less button a cell in the control band only", () => {
      const view = open();
      const action = actionEl(view);
      if (!action) throw new Error("no action in the row");
      expect(action.tagName).toBe("BUTTON");
      expect(action.textContent).toContain(BUTTON_LABEL);
      const cell = action.parentElement;
      expect(cell?.className).toContain("[grid-row:2]");
      expect(cell?.className).toContain("self-stretch");
      expect(cell?.className).toContain("flex");
    });

    it("puts a wrapped field in that same cell, and says so", () => {
      const view = open();
      flip(view, WRAPPED);
      const wrap = wrapEl(view);
      if (!wrap) throw new Error("the page wrapped nothing");
      const cell = wrap.parentElement;
      expect(cell?.parentElement).toBe(line(view));
      expect(cell?.className).toContain("[grid-row:2]");
      expect(wrap.querySelector(`.${FIELD_CLASS}`)).not.toBeNull();
      expect(fieldEls(view)).toHaveLength(2);
      expect(report(view, CELLS_REPORT)).toContain("the field inside a div");
      expect(caption(view)).toContain("its label never reaches the label band");
    });

    it("keeps a wrapped field's label working, because only the bands broke", () => {
      const view = open();
      flip(view, WRAPPED);
      const wrapped = wrapEl(view)?.querySelector<HTMLElement>(`.${FIELD_CLASS}`);
      const label = wrapped?.querySelector<HTMLLabelElement>("label");
      const box = wrapped?.querySelector<HTMLElement>("input");
      expect(label?.getAttribute("for")).toBe(box?.getAttribute("id"));
    });
  });

  describe("outside the row", () => {
    it("is an ordinary flex line with no bands in it", () => {
      const view = open();
      flip(view, IN_ROW);
      expect(stage(view).querySelector("[data-field-row]")).toBeNull();
      const classes = plainEl(view).className;
      expect(classes).toContain("flex");
      expect(classes).toContain("items-end");
      expect(stage(view).querySelector('[class*="subgrid"]')).toBeNull();
    });

    it("puts the field back to laying out its own three rows", () => {
      const view = open();
      flip(view, IN_ROW);
      expect(fieldEl(view).className).toContain("flex-col");
      expect(fieldEl(view).className).not.toContain("subgrid");
    });

    it("grows the decorative spacer only when nothing else aligns the field", () => {
      const view = open();
      expect(fieldEl(view).querySelector('div[aria-hidden="true"]')).toBeNull();
      flip(view, IN_ROW);
      expect(fieldEl(view).querySelector('div[aria-hidden="true"]')).not.toBeNull();
    });

    it("floors the two-line trigger itself, and nothing else", () => {
      const view = open();
      flip(view, IN_ROW);
      expect(fieldEl(view).innerHTML).toContain(TWO_LINE_FLOOR);
      flip(view, SUBTITLE);
      expect(fieldEl(view).innerHTML).not.toContain(TWO_LINE_FLOOR);
    });

    it("hands the height back to the band when the row comes back", () => {
      const view = open();
      expect(fills(view, 0)).toBe(2);
      flip(view, IN_ROW);
      expect(fills(view, 0)).toBe(0);
      flip(view, IN_ROW);
      expect(fills(view, 0)).toBe(2);
    });

    it("says that nothing fills and nothing floors once the subtitles go", () => {
      const view = open();
      flip(view, IN_ROW);
      flip(view, SUBTITLE);
      expect(report(view, FILL_REPORT)).toContain("sit at their own content height");
      expect(report(view, BANDS_REPORT)).toContain("no row, no bands");
    });
  });

  describe("the controls inside the fields", () => {
    it("swaps the control beside the picker", () => {
      const view = open();
      expect(boxOf(view).getAttribute("placeholder")).toBe(COMBO_PLACEHOLDER);
      choose(view, SECOND, "an input");
      expect(boxOf(view).getAttribute("placeholder")).toBe(INPUT_PLACEHOLDER);
      choose(view, SECOND, "a native select");
      const select = fieldEl(view, 1).querySelector("select");
      const options = Array.from(select?.querySelectorAll("option") ?? []).map(
        (node) => node.textContent ?? "",
      );
      expect(options).toEqual(
        expect.arrayContaining(["function", "method", "type", "file"]),
      );
    });

    it("names every field, and stops naming one when the box is emptied", () => {
      const view = open();
      expect(labelEl(view)?.textContent).toBe(FIRST_LABEL);
      expect(labelEl(view, 1)?.textContent).toBe(SECOND_LABEL);
      typeInto(view, LABEL_TWO, "");
      expect(labelEl(view, 1)).toBeNull();
      expect(labelEl(view)?.textContent).toBe(FIRST_LABEL);
    });

    it("leaves a field the row still lays out, label or no label", () => {
      const view = open();
      typeInto(view, LABEL_ONE, "");
      expect(labelEl(view)).toBeNull();
      expect(fieldEl(view).className).toContain("[grid-template-rows:subgrid]");
      expect(report(view, BANDS_REPORT)).toContain("2 fields span all three");
    });

    it("attaches the label to a control that prints the props it is handed", () => {
      const view = open();
      const box = fieldEl(view, 1).querySelector<HTMLElement>("input");
      expect(box?.getAttribute("id")).toBeTruthy();
      expect(labelFor(view, 1)).toBe(box?.getAttribute("id") ?? "");
    });

    it("leaves a Picker's notes unreferenced, and shares none of the blame", () => {
      const view = open();
      const field = fieldEl(view);
      const id = labelFor(view);
      expect(id.startsWith("field-")).toBe(true);
      expect(field.querySelector<HTMLElement>(`#${CSS.escape(id)}`)).toBeNull();
      expect(field.querySelector("[aria-describedby]")).toBeNull();
      expect(noteById(view, id, "description")?.textContent).toBe(DESCRIPTION);
      expect(noteById(view, id, "hint")?.textContent).toBe(HINT);
      expect(stage(view).querySelector(`[aria-describedby]`)).toBeNull();
    });

    it("prints a note paragraph only while its box holds text", () => {
      const view = open();
      expect(noteById(view, labelFor(view), "description")?.textContent).toBe(DESCRIPTION);
      typeInto(view, DESCRIPTION_CONTROL, "");
      expect(noteById(view, labelFor(view), "description")).toBeNull();
      expect(noteById(view, labelFor(view), "hint")?.textContent).toBe(HINT);
    });

    it("sizes the label and the notes, never the control", () => {
      const view = open();
      expect(labelEl(view)?.className).toContain("text-sm");
      choose(view, SIZE, "xl");
      expect(labelEl(view)?.className).toContain("text-lg");
    });

    it("marks required with a decorative asterisk, and with nothing the Picker prints", () => {
      const view = open();
      expect(fieldEl(view).querySelector("[aria-required]")).toBeNull();
      flip(view, REQUIRED);
      const star = Array.from(fieldEl(view).querySelectorAll("span")).find((node) =>
        (node.className ?? "").includes("text-rose-500"),
      );
      expect(star?.textContent).toBe("*");
      expect(star?.getAttribute("aria-hidden")).toBe("true");
      expect(fieldEl(view).querySelector("[aria-required]")).toBeNull();
    });

    it("fills the width it is told to, and only its own", () => {
      const view = open();
      expect(fieldEl(view).className).toContain("w-auto");
      choose(view, WIDTH, "the width it is given");
      expect(fieldEl(view).className).toContain("w-full");
      expect(fieldEl(view, 1).className).toContain("w-40");
    });
  });

  describe("the readouts and the caption", () => {
    it("states what the bands are doing, in numbers", () => {
      const view = open();
      expect(report(view, BANDS_REPORT)).toContain("auto · 1fr · auto");
      expect(report(view, BANDS_REPORT)).toContain("2 fields span all three with subgrid");
      expect(report(view, CELLS_REPORT)).toContain("the label-less button");
      expect(report(view, FILL_REPORT)).toContain("3 children ride one height");
    });

    it("admits a field the row could not recognise", () => {
      const view = open();
      flip(view, WRAPPED);
      expect(report(view, BANDS_REPORT)).toContain("1 field span all three");
      expect(report(view, BANDS_REPORT)).toContain("one field hidden behind a div");
    });

    it("describes the row in the reader's language", () => {
      const view = open();
      const text = caption(view);
      expect(text).toContain("three bands");
      expect(text).toContain("span all three with subgrid");
      expect(text).toContain("labels at “auto”");
      expect(text).toContain("the row gave it a cell of its own");
      expect(text).toContain("the row gutter stays “gap-y-2”");
    });

    it("describes what an error costs nothing here, but the notes band does", () => {
      const view = open();
      typeInto(view, DESCRIPTION_CONTROL, "");
      typeInto(view, HINT_CONTROL, "");
      expect(caption(view)).toContain("the notes band is present and empty");
      typeInto(view, HINT_CONTROL, HINT);
      expect(caption(view)).toContain("something to size itself by");
    });
  });

  describe("the chrome around it", () => {
    it("opens every group and none of them carries a source citation", () => {
      const view = open();
      for (const title of ["The row", "The children", "The first field"]) {
        const headers = Array.from(
          view.container.querySelectorAll<HTMLElement>("[role=button][aria-expanded]"),
        ).map((node) => (node.textContent ?? "").trim());
        expect(headers.some((text) => text.startsWith(title))).toBe(true);
      }
      const offenders = Array.from(view.container.querySelectorAll("span, div, p, label"))
        .filter((node) => node.childElementCount === 0)
        .filter((node) => hasCitation(node.textContent ?? ""));
      expect(offenders.map((node) => node.textContent)).toEqual([]);
    });

    it("prints the row the stage is showing, without a single line number", () => {
      const view = open();
      const code = showCode(view);
      expect(code).toContain("<FieldRow>");
      expect(code).toContain("<FormField");
      expect(code).toContain("Deploy");
      expect(hasCitation(code)).toBe(false);
    });

    it("prints the plain line once the row is off", () => {
      const view = open();
      flip(view, IN_ROW);
      const code = showCode(view);
      expect(code).not.toContain("<FieldRow");
      expect(code).toContain("flex flex-wrap items-end gap-3");
    });
  });

  describe("the whole page", () => {
    it("carries three API tables, a keyboard table, and i18n", () => {
      const view = openPage();
      const headings = Array.from(view.container.querySelectorAll("h2, h3")).map(
        (node) => node.textContent?.trim() ?? "",
      );
      expect(headings).toContain("Examples");
      expect(headings).toContain("API — FieldRow");
      expect(headings).toContain("API — What a child brings");
      expect(headings).toContain("API — The copy the row lays out");
      expect(headings).toContain("Key Accessibility");
      expect(headings).toContain("Screen reader");
      expect(headings).toContain("Keyboard support");
      expect(headings).toContain("Internationalization");
      const text = view.container.textContent ?? "";
      expect(text).toContain("Key");
      expect(text).toContain("Function");
      expect(text).toContain("no onKeyDown");
      expect(text).toContain("grid-flow-col");
      expect(text).toContain("subgrid");
    });

    it("lists only the keys the browser brings", () => {
      const view = openPage();
      const rows = Array.from(view.container.querySelectorAll<HTMLTableRowElement>("tbody tr"));
      expect(rows.length).toBeGreaterThanOrEqual(3);
      const keys = rows.map((row) => row.cells[0]?.textContent?.trim() ?? "");
      expect(keys).toContain("Tab");
      expect(keys).toContain("Space");
      expect(keys).toContain("Enter");
      expect(keys.some((key) => /Escape|Arrow/.test(key))).toBe(false);
    });

    it("says where each printed attribute is documented", () => {
      const view = openPage();
      const text = view.container.textContent ?? "";
      expect(text).toContain("child.type === FormField");
      expect(text).toContain("displayName");
      expect(text).toContain("data-field-row");
      expect(text).toContain("min-h-[54px]");
      expect(text).toContain("grid-row 2");
    });

    it("renders the three examples it ships", () => {
      const view = openPage();
      const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
        node.textContent?.trim() ?? "",
      );
      expect(titles).toContain("The row that motivated it");
      expect(titles).toContain("Shared bands");
      expect(titles).toContain("Outside a row — the lines escape hatch");
    });
  });
});


describe("FieldRow track controls", () => {
  it("applies tracks and centers the action in the live preview and code", () => {
    const view = open();
    typeInto(view, "columns — CSS grid tracks", "minmax(0, 1fr) 5rem auto");
    choose(view, "actionAlign — bare controls", "center");
    expect(rowEl(view).style.gridTemplateColumns).toBe("minmax(0, 1fr) 5rem auto");
    expect(actionEl(view)?.parentElement).toHaveClass("items-center");
    expect(fieldEl(view).className).not.toContain("w-72");
    expect(fieldEl(view, 1).className).not.toContain("w-40");
    expect(report(view, FILL_REPORT)).toContain("centered");
    const code = showCode(view);
    expect(code).toContain('columns="minmax(0, 1fr) 5rem auto"');
    expect(code).toContain('actionAlign="center"');
  });
});
