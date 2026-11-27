import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { KeyValueArrayFieldPlayground } from "./KeyValueArrayFieldPlayground";
import KeyValueArrayFieldPage from "./KeyValueArrayFieldPage";
import {
  CATALOG_ADD,
  CATALOG_DUPLICATE,
  CATALOG_EMPTY,
  CATALOG_KEY,
  CATALOG_VALUE,
  DUPLICATE_REPORT,
  EMPTY_STATE_OVERRIDE,
  ERROR,
  FIELD_CLASS,
  HELP,
  HELP_COLLAPSE,
  HELP_EXPAND,
  HINT,
  KEY_LABEL_OVERRIDE,
  LABEL,
  LIMIT_REPORT,
  REPEATED_KEY,
  ROWS_REPORT,
  SEED_ROWS,
  STAGE_CLASS,
  limitNote,
  removeName,
} from "./keyValueArrayFieldFixture";
import { keyValueArrayFieldConfig } from "./keyValueArrayFieldPlayground";

/**
 * The stage is the page's claim about a row editor, so these tests read the
 * attributes off the elements the kit itself drew — the group, its two inputs,
 * the icon buttons, the card's section, the alert and the disclosure — rather
 * than trusting that a control exists. jsdom fires no animation and types no
 * keystroke on its own, so nothing here pretends to have seen a pixel.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<KeyValueArrayFieldPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const openPage = (): View => render(<KeyValueArrayFieldPage />);

// ── Stage pieces ────────────────────────────────────────────────────────────

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

const fieldEl = (view: View): HTMLElement | null =>
  stage(view).querySelector<HTMLElement>(`[class~="${FIELD_CLASS}"]`);

const card = (view: View): HTMLElement => {
  const node = fieldEl(view);
  if (!node) throw new Error("the stage renders no field at all");
  return node;
};

const textbox = (view: View, name: string): HTMLInputElement => {
  const node = within(card(view)).getByRole("textbox", { name }) as HTMLInputElement;
  return node;
};

const textboxes = (view: View): HTMLInputElement[] =>
  Array.from(card(view).querySelectorAll<HTMLInputElement>("input"));

const groupBox = (view: View): HTMLElement => {
  const node = card(view).querySelector<HTMLElement>('[role="group"]');
  if (!node) throw new Error("the field renders no group");
  return node;
};

const addButton = (view: View): HTMLButtonElement => {
  const node = Array.from(card(view).querySelectorAll<HTMLButtonElement>("button")).find(
    (each) => (each.textContent ?? "").includes(CATALOG_ADD),
  );
  if (!node) throw new Error(`no button reads "${CATALOG_ADD}"`);
  return node;
};

const removeButton = (view: View, name: string): HTMLButtonElement => {
  const node = Array.from(card(view).querySelectorAll<HTMLButtonElement>("button")).find(
    (each) => each.getAttribute("aria-label") === name,
  );
  if (!node) throw new Error(`no row is named "${name}"`);
  return node;
};

/** Leaf nodes only: a wrapper around the text is the same statement twice. */
const textIn = (view: View, text: string): number =>
  Array.from(card(view).querySelectorAll("span, div, p")).filter(
    (node) => node.childElementCount === 0 && (node.textContent ?? "").trim() === text,
  ).length;

/** Everything the field drew, for the cases where a class lands on a shell. */
const snapshot = (view: View): string => card(view).innerHTML;

const report = (view: View, name: string): string =>
  stage(view)
    .querySelector<HTMLElement>(`[data-report="${name}"]`)
    ?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  stage(view)
    .querySelector<HTMLElement>("[data-stage-caption]")
    ?.textContent?.trim() ?? "";

// ── Controls ────────────────────────────────────────────────────────────────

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
  const byText = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim().toLowerCase() === value.toLowerCase(),
  );
  const byName = Array.from(node.querySelectorAll("button")).find(
    (each) => each.getAttribute("aria-label")?.toLowerCase() === value.toLowerCase(),
  );
  const button = byText ?? byName;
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
  if (!box) throw new Error(`no text box labelled "${label}"`);
  fireEvent.change(box, { target: { value } });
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
const ROWS = "rows — how many pairs the field opens with";
const DUPLICATE = "duplicate a key — the last row repeats the first one’s";
const MAX_ROWS = "maxRows — the most rows allowed; 0 leaves it uncapped";
const FLAG = "flagDuplicateKeys — mark the rows whose key repeats an earlier one";
const DISABLED = "disabled — the inputs, both buttons, and everything added later";
const VISIBLE = "isVisible — false returns nothing at all, not an empty box";
const LABEL_CONTROL = "label — the words the whole group is named by";
const HINT_CONTROL = "hint — one quiet line under the label";
const HELP_CONTROL = "help — the collapsible explainer under the label";
const ERROR_CONTROL = "error — the field-level message, read out as an alert";
const KEY_LABEL_CONTROL = "keyLabel — the key column’s heading, prompt and row names";
const VALUE_LABEL_CONTROL = "valueLabel — the value column’s heading and prompt";
const ADD_LABEL_CONTROL = "addLabel — the add button’s words";
const EMPTY_CONTROL = "emptyState — what the dashed box says when there are no rows";
const VARIANT = "variant — the surface the rows sit in; plain skips the card";
const TONE = "tone — the card’s tint, and the accent its furniture follows";
const CORNER = "corner — the card’s radius; auto follows the theme";
const PADDING = "padding — the space the card keeps inside itself";
const RAISED = "raisedSurface — lift the card off a surface of the same tint";
const GLASS_OPACITY = "glassOpacity — how see-through a glass card is";
const VIBRANCY = "vibrancy — how much a glass card saturates what is behind it";
const SPECULAR = "specularMode — the sheen a glass card paints along its edge";
const INPUT_VARIANT = "inputVariant — the two inputs’ own surface";
const INPUT_TONE = "inputTone — a hue for the inputs alone";
const FILL_TONE = "inputFillTone — a hue for the inputs’ fill only";
const SIZE = "size — the shared control scale, inputs and both buttons";

const LEVERS = [
  ROWS,
  DUPLICATE,
  MAX_ROWS,
  FLAG,
  DISABLED,
  VISIBLE,
  LABEL_CONTROL,
  HINT_CONTROL,
  HELP_CONTROL,
  ERROR_CONTROL,
  KEY_LABEL_CONTROL,
  VALUE_LABEL_CONTROL,
  ADD_LABEL_CONTROL,
  EMPTY_CONTROL,
  VARIANT,
  TONE,
  CORNER,
  PADDING,
  RAISED,
  INPUT_VARIANT,
  INPUT_TONE,
  FILL_TONE,
  SIZE,
];

describe("key-value-array-field stage", () => {
  it("offers every lever the page promises", () => {
    const view = open();
    for (const label of LEVERS) {
      expect(controlBox(view, label), label).toBeDefined();
    }
    // The three glass levers are gated behind a glass surface.
    for (const label of [GLASS_OPACITY, VIBRANCY, SPECULAR]) {
      expect(controlBox(view, label), "visible on an opaque card").toBeUndefined();
    }
    choose(view, VARIANT, "Glass");
    for (const label of [GLASS_OPACITY, VIBRANCY, SPECULAR]) {
      expect(controlBox(view, label), label).toBeDefined();
    }
  });

  it("draws one group named by the label, and nothing else names the inputs", () => {
    const view = open();
    const group = groupBox(view);
    const labelId = group.getAttribute("aria-labelledby");
    expect(labelId).toBeTruthy();
    const named = card(view).querySelector<HTMLElement>(`#${labelId as string}`);
    expect(named?.textContent).toBe(LABEL);
    // The hint sits under the label, not inside the group's name.
    expect(named?.textContent).not.toContain(HINT);
  });

  it("names each input by its column and row, and hides the headings", () => {
    const view = open();
    for (const name of ["Key 1", "Value 1", "Key 4", "Value 4"]) {
      expect(textbox(view, name)).toBeTruthy();
    }
    const headings = Array.from(card(view).querySelectorAll("div")).find((node) =>
      (node.textContent ?? "").includes(CATALOG_KEY) &&
      (node.textContent ?? "").includes(CATALOG_VALUE) &&
      node.querySelectorAll("input").length === 0,
    );
    expect(headings?.getAttribute("aria-hidden")).toBe("true");
    expect(textbox(view, "Key 1").getAttribute("placeholder")).toBe(CATALOG_KEY);
  });

  it("shows the seeded pairs, and reports them", () => {
    const view = open();
    expect(textbox(view, "Key 1").value).toBe(SEED_ROWS[0].key);
    expect(textbox(view, "Value 4").value).toBe(SEED_ROWS[3].value);
    expect(report(view, ROWS_REPORT)).toContain("4 rows");
    expect(report(view, ROWS_REPORT)).toContain(`${SEED_ROWS[0].key}=${SEED_ROWS[0].value}`);
  });

  it("hands the whole array out on a keystroke, and keeps the caret", () => {
    const view = open();
    const input = textbox(view, "Key 2");
    // Focus alone puts the kit's Input into its focused state, which is itself
    // an update worth wrapping.
    act(() => {
      input.focus();
    });
    fireEvent.change(input, { target: { value: "REPLICAS_MAX" } });
    expect(report(view, ROWS_REPORT)).toContain("REPLICAS_MAX=3");
    // Stable row ids: the input is not remounted, so the caret survives.
    expect(document.activeElement).toBe(input);
    expect(textbox(view, "Key 3").value).toBe(SEED_ROWS[2].key);
  });

  it("appends an empty row through the add button", () => {
    const view = open();
    fireEvent.click(addButton(view));
    expect(textbox(view, "Key 5").value).toBe("");
    expect(report(view, ROWS_REPORT)).toContain("5 rows");
  });

  it("drops one row and renumbers the ones below it", () => {
    const view = open();
    fireEvent.click(removeButton(view, removeName(2)));
    expect(textbox(view, "Key 2").value).toBe(SEED_ROWS[2].key);
    expect(textbox(view, "Key 3").value).toBe(SEED_ROWS[3].key);
    expect(report(view, ROWS_REPORT)).toContain("3 rows");
    expect(report(view, ROWS_REPORT)).toContain(`${SEED_ROWS[0].key}=${SEED_ROWS[0].value}`);
  });

  it("names a remove button by its row, not by the word Remove", () => {
    const view = open();
    expect(removeButton(view, removeName(1)).getAttribute("aria-label")).toBe("Remove key 1");
    expect(removeButton(view, removeName(4))).toBeTruthy();
    expect(textIn(view, "Remove")).toBe(0);
  });

  it("marks both halves of a repeated key, and no others", () => {
    const view = open();
    flip(view, DUPLICATE);
    expect(textIn(view, CATALOG_DUPLICATE)).toBe(2);
    const invalid = textboxes(view).filter(
      (node) => node.getAttribute("aria-invalid") === "true",
    );
    // The two key inputs of the colliding pair — the value inputs are untouched.
    expect(invalid.map((node) => node.getAttribute("aria-label"))).toEqual([
      "Key 1",
      "Key 4",
    ]);
    expect(report(view, DUPLICATE_REPORT)).toContain("row 1 and row 4");
  });

  it("leaves a repeated key unmarked when the flag is refused", () => {
    const view = open();
    flip(view, DUPLICATE);
    flip(view, FLAG);
    expect(textIn(view, CATALOG_DUPLICATE)).toBe(0);
    expect(
      textboxes(view).filter((node) => node.getAttribute("aria-invalid") === "true"),
    ).toEqual([]);
    // The collision is still there in the data; only the marking went away.
    expect(textbox(view, "Key 4").value).toBe(REPEATED_KEY);
    expect(report(view, DUPLICATE_REPORT)).toContain("flagging is off");
  });

  it("disables the add button at the cap and says why", () => {
    const view = open();
    typeInto(view, MAX_ROWS, "3");
    expect(addButton(view).disabled).toBe(true);
    expect(card(view).textContent).toContain(limitNote(3));
    expect(report(view, LIMIT_REPORT)).toContain("capped at 3");
  });

  it("keeps adding while there is room and stops at the cap", () => {
    const view = open();
    choose(view, ROWS, "One row");
    typeInto(view, MAX_ROWS, "3");
    expect(addButton(view).disabled).toBe(false);
    fireEvent.click(addButton(view));
    fireEvent.click(addButton(view));
    expect(report(view, ROWS_REPORT)).toContain("3 rows");
    expect(addButton(view).disabled).toBe(true);
  });

  it("replaces the rows with the dashed box when the array empties", () => {
    const view = open();
    choose(view, ROWS, "No rows");
    expect(card(view).querySelector("input")).toBeNull();
    expect(card(view).textContent).toContain(CATALOG_EMPTY);
    typeInto(view, EMPTY_CONTROL, EMPTY_STATE_OVERRIDE);
    expect(card(view).textContent).toContain(EMPTY_STATE_OVERRIDE);
    expect(card(view).textContent).not.toContain(CATALOG_EMPTY);
  });

  it("keeps the add button while the rows are gone", () => {
    // The empty box is a placeholder, not a dead end.
    const view = open();
    choose(view, ROWS, "No rows");
    fireEvent.click(addButton(view));
    expect(report(view, ROWS_REPORT)).toContain("1 row");
  });

  it("makes every control inert when the field is disabled", () => {
    const view = open();
    flip(view, DISABLED);
    expect(textboxes(view).every((node) => node.disabled)).toBe(true);
    expect(addButton(view).disabled).toBe(true);
    expect(removeButton(view, removeName(1)).disabled).toBe(true);
  });

  it("returns nothing at all when isVisible is refused", () => {
    const view = open();
    flip(view, VISIBLE);
    expect(fieldEl(view)).toBeNull();
    expect(stage(view).querySelector('[role="group"]')).toBeNull();
    expect(caption(view)).toContain("returns nothing");
  });

  it("moves the headings, the prompts and the row names with keyLabel", () => {
    const view = open();
    typeInto(view, KEY_LABEL_CONTROL, KEY_LABEL_OVERRIDE);
    expect(textbox(view, "Setting 1").getAttribute("placeholder")).toBe(
      KEY_LABEL_OVERRIDE,
    );
    expect(removeButton(view, "Remove setting 1")).toBeTruthy();
    expect(card(view).textContent).toContain(KEY_LABEL_OVERRIDE);
    // The value column is a separate word and did not move.
    expect(textbox(view, "Value 1")).toBeTruthy();
  });

  it("renames the add button without touching its icon button status", () => {
    const view = open();
    typeInto(view, ADD_LABEL_CONTROL, "Add setting");
    const node = Array.from(card(view).querySelectorAll<HTMLButtonElement>("button")).find(
      (each) => (each.textContent ?? "").includes("Add setting"),
    );
    expect(node).toBeTruthy();
    expect(node?.getAttribute("aria-label")).toBeNull();
  });

  it("wires a field-level error to the group as an alert", () => {
    const view = open();
    const before = groupBox(view).getAttribute("aria-describedby");
    expect(before).toBeNull();
    typeInto(view, ERROR_CONTROL, ERROR);
    const alert = card(view).querySelector<HTMLElement>('[role="alert"]');
    expect(alert?.textContent).toBe(ERROR);
    expect(groupBox(view).getAttribute("aria-describedby")).toBe(alert?.id);
  });

  it("folds a long explainer behind a disclosure and a short one not at all", () => {
    const view = open();
    const button = card(view).querySelector<HTMLButtonElement>(
      `[aria-label="${HELP_EXPAND}"]`,
    );
    if (!button) throw new Error("a 249-character explainer drew no disclosure");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(
      card(view).querySelector<HTMLButtonElement>(`[aria-label="${HELP_EXPAND}"]`)?.getAttribute(
        "aria-expanded",
      ) ?? null,
    ).toBeNull();
    expect(card(view).querySelector(`[aria-label="${HELP_COLLAPSE}"]`)).toBeTruthy();
    typeInto(view, HELP_CONTROL, "Short enough to show whole.");
    // Under the cut there is nothing to fold, so no disclosure — the add button
    // is still there, which is why the probe asks for the disclosure by name.
    expect(
      card(view).querySelector(`[aria-label="${HELP_EXPAND}"], [aria-label="${HELP_COLLAPSE}"]`),
    ).toBeNull();
    expect(card(view).textContent).toContain("Short enough to show whole.");
    expect(addButton(view)).toBeTruthy();
  });

  it("draws a card, and stops drawing it for plain", () => {
    const view = open();
    expect(card(view).tagName).toBe("SECTION");
    expect(card(view).getAttribute("data-variant")).toBe("outlined");
    expect(card(view).getAttribute("data-tone")).toBe("none");
    choose(view, VARIANT, "Plain");
    expect(card(view).tagName).toBe("DIV");
    expect(card(view).getAttribute("data-variant")).toBeNull();
    expect(caption(view)).toContain("no card at all");
  });

  it("reports the card's tone, and the neutral default underneath none", () => {
    const view = open();
    expect(addButton(view).getAttribute("data-color")).toBe("neutral");
    choose(view, TONE, "amber");
    expect(card(view).getAttribute("data-tone")).toBe("amber");
    expect(addButton(view).getAttribute("data-color")).toBe("amber");
  });

  it("makes a glass card a glass card, and its button too", () => {
    const view = open();
    choose(view, VARIANT, "Glass");
    expect(card(view).getAttribute("data-variant")).toBe("glass");
    expect(addButton(view).getAttribute("data-variant")).toBe("glass");
    choose(view, GLASS_OPACITY, "Clear");
    expect(card(view).className).not.toBe("");
  });

  it("takes the inputs' surface from the card, and lets the reader overrule it", () => {
    const view = open();
    const flat = snapshot(view);
    // The card is flat, so the field's own recipe makes the button solid.
    expect(addButton(view).getAttribute("data-variant")).toBe("solid");
    choose(view, INPUT_VARIANT, "Ghost");
    expect(snapshot(view)).not.toBe(flat);
    expect(addButton(view).getAttribute("data-variant")).toBe("ghost");
  });

  it("gives the inputs a hue of their own without moving the card's", () => {
    const view = open();
    const before = snapshot(view);
    choose(view, INPUT_TONE, "rose");
    // The variant and the hue are painted on the field's shell rather than on
    // the <input>, so the row as a whole is what has to look different.
    expect(snapshot(view)).not.toBe(before);
    expect(card(view).getAttribute("data-tone")).toBe("none");
    choose(view, FILL_TONE, "emerald");
    expect(snapshot(view)).not.toBe(before);
    // The card never took a hue, so neither the button nor the card moved.
    expect(addButton(view).getAttribute("data-color")).toBe("neutral");
  });

  it("puts every control on the one size the reader picks", () => {
    const view = open();
    expect(addButton(view).getAttribute("data-size")).toBe("sm");
    choose(view, SIZE, "xl");
    expect(addButton(view).getAttribute("data-size")).toBe("xl");
    expect(removeButton(view, removeName(1)).getAttribute("data-size")).toBe("xl");
  });

  it("prints the array the stage opens with, and follows the rows control", () => {
    const view = open();
    fireEvent.click(addButton(view));
    fireEvent.change(textbox(view, "Key 5"), { target: { value: "tier" } });
    // The stage holds the edits; the snippet is the array the field was handed,
    // so what it prints is what the rows control seeds and not the live copy.
    expect(report(view, ROWS_REPORT)).toContain("tier");
    const code = showCode(view);
    expect(code).toContain("const ENTRIES: KeyValuePair[] = [");
    expect(code).not.toContain("tier");
  });

  it("prints as few pairs as the rows control seeds", () => {
    const view = open();
    choose(view, ROWS, "Two rows");
    const code = showCode(view);
    expect(code).toContain(`{ key: "${SEED_ROWS[0].key}", value: "${SEED_ROWS[0].value}" }`);
    expect(code).toContain(`{ key: "${SEED_ROWS[1].key}", value: "${SEED_ROWS[1].value}" }`);
    // Two pairs in, and no third — counted, because `import` alone is enough to
    // fool a substring search for a seed key.
    expect(code.split("key: ").length - 1).toBe(2);
  });

  it("says in the caption what the attributes claim", () => {
    const view = open();
    const said = caption(view);
    expect(said).toContain("4 rows");
    expect(said).toContain(`“${LABEL}”`);
    expect(said).toContain("never runs out of room");
    expect(said).toContain("Show more");
    typeInto(view, MAX_ROWS, "3");
    expect(caption(view)).toContain("capped at 3");
    flip(view, DISABLED);
    // The caption is prose, so it opens with a capital the clause does not have.
    expect(caption(view).toLowerCase()).toContain("disabled reaches every input");
  });

  it("keeps source references out of the caption and the hint", () => {
    const view = open();
    expect(hasCitation(caption(view))).toBe(false);
    flip(view, DUPLICATE);
    expect(hasCitation(caption(view))).toBe(false);
    choose(view, ROWS, "No rows");
    expect(hasCitation(caption(view))).toBe(false);
  });

  it("carries the copy the reader typed, not the copy the catalog holds", () => {
    const view = open();
    expect(card(view).textContent).toContain(HINT);
    expect(card(view).textContent).toContain(HELP.slice(0, 40));
    typeInto(view, HINT_CONTROL, "");
    expect(card(view).textContent).not.toContain(HINT);
  });

  it("renders the page's tables and topics around the playground", () => {
    const view = openPage();
    const headings = Array.from(view.container.querySelectorAll("h2")).map(
      (node) => node.textContent ?? "",
    );
    expect(headings).toContain("API — The array and its words");
    expect(headings).toContain("API — Rows, limits and copy");
    expect(headings).toContain("API — The card and the two inputs");
    expect(headings).toContain("Key Accessibility");
    const topics = Array.from(view.container.querySelectorAll("h3")).map(
      (node) => node.textContent ?? "",
    );
    expect(topics.some((title) => title.toLowerCase().includes("screen reader"))).toBe(true);
    expect(topics).toContain("Keyboard support");
    expect(topics).toContain("Internationalization");
    const heads = Array.from(view.container.querySelectorAll("th")).map(
      (node) => node.textContent ?? "",
    );
    expect(heads).toContain("Key");
    expect(heads).toContain("Function");
  });

  it("documents exactly the controls the config ships", () => {
    // A field added to the config without a label here is a page that stopped
    // telling the truth about itself.
    const labelled = keyValueArrayFieldConfig.fields.map((field) => field.label);
    expect(labelled).toEqual(expect.arrayContaining(LEVERS));
    expect(labelled).toHaveLength(LEVERS.length + 3);
  });
});
