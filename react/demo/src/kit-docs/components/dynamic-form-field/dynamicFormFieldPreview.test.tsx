import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { DynamicFormFieldPlayground } from "./DynamicFormFieldPlayground";
import DynamicFormFieldPage from "./DynamicFormFieldPage";
import { dynamicFormFieldConfig } from "./dynamicFormFieldPlayground";
import {
  CHANGES_REPORT,
  CHROME_REPORT,
  ENTRY_REPORT,
  FIELD_ATTR,
  FIELD_REPORT,
  HELP_LIMIT,
  HELP_REPORT,
  KIT,
  PARAMETERS,
  STAGE_CLASS,
  UNKNOWN_TYPE,
  caption,
} from "./dynamicFormFieldFixture";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The stage is this page's claim about what the component does to the document, so every
 * test below asks the DOM rather than the props: which element a value type actually
 * produced, whether the label points at it, which words `aria-describedby` names, whether a
 * card was drawn at all, what the help disclosure's button is called, and what the last
 * call through `onChange` carried.
 *
 * Five things could not be read off a prop list and are why this file exists: the control
 * is chosen by the *parameter* and no prop of this component; the checkbox and the key/value
 * editor name themselves and skip `FormField` so a reader hears the field once; a parameter
 * the kit cannot draw leaves the marker div empty rather than drawing an empty box; the help
 * block keeps 180 characters in the document until the button opens it; and blur only
 * re-triggers for a text or number field that names a dependency — which is a rule about
 * calls, not about markup.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<DynamicFormFieldPlayground />);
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

/** The div the stage wraps around whatever the component decides to draw. */
const marker = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[${FIELD_ATTR}]`);
  if (!node) throw new Error("the stage renders no marker");
  return node;
};

/** The element the component drew — the card, the plain wrapper, or nothing. */
const fieldEl = (view: View): HTMLElement => {
  // Queried from the stage, not from the marker: an element's own `querySelector` will not
  // reach a child of the scoped element itself.
  const node = stage(view).querySelector<HTMLElement>(`[${FIELD_ATTR}] > *`);
  if (!node) throw new Error("the component drew nothing");
  return node;
};

const drewAnything = (view: View): boolean =>
  stage(view).querySelector(`[${FIELD_ATTR}] > *`) !== null;

const report = (view: View, which: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${which}"]`);
  if (!node) throw new Error(`no ${which} report`);
  return node.textContent ?? "";
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const toldLine = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-reported]")?.textContent ?? "";

const entry = (view: View): HTMLElement => {
  const node = fieldEl(view).querySelector<HTMLElement>(
    'input:not([type="hidden"]), textarea, select',
  );
  if (!node) throw new Error("the field holds no entry");
  return node;
};

const classes = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

/** The class strings from the entry up to the card, so a hue can be found wherever it lands. */
const ancestry = (view: View, node: Element): string => {
  const parts: string[] = [];
  let current: Element | null = node;
  const stop = marker(view);
  while (current) {
    parts.push(classes(current));
    if (current === stop) break;
    current = current.parentElement;
  }
  return parts.join(" ");
};

const labelsOf = (view: View): HTMLLabelElement[] =>
  Array.from(fieldEl(view).querySelectorAll<HTMLLabelElement>("label"));

const helpButton = (view: View): HTMLButtonElement | null =>
  Array.from(fieldEl(view).querySelectorAll<HTMLButtonElement>('button[type="button"]')).find(
    (node) => {
      const name = node.getAttribute("aria-label") ?? "";
      return name === KIT.expand || name === KIT.collapse;
    },
  ) ?? null;

/** Let the stage's post-commit reading land before asserting on a report. */
const settled = async (view: View, which: string, wanted: string): Promise<void> => {
  await waitFor(() => expect(report(view, which)).toContain(wanted), { timeout: 2000 });
};

const told = async (view: View, wanted: string): Promise<void> => {
  await waitFor(() => expect(toldLine(view)).toContain(wanted), { timeout: 2000 });
};

// ── The controls, driven by the label the config gives them. ────────────────────────

const labelOf = (id: string): string => {
  const field = dynamicFormFieldConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const control = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const seen: HTMLElement[] = [];
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const holder = node.parentElement;
    if (holder) seen.push(holder);
  }
  const node = seen.find((each) => each.querySelector(CONTROL_ROW)) ?? seen[0];
  if (!node) throw new Error(`no control labelled "${label}"`);
  return node;
};

const suits = (node: HTMLElement, wanted: string): boolean => {
  const text = (node.textContent ?? "").trim().toLowerCase();
  const wanted_ = wanted.toLowerCase();
  return (
    text === wanted_ ||
    text.startsWith(`${wanted_} —`) ||
    node.getAttribute("aria-label")?.toLowerCase() === wanted_ ||
    node.getAttribute("title")?.toLowerCase() === wanted_
  );
};

const choose = (view: View, id: string, wanted: string): void => {
  const node = control(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === wanted || suits(each, wanted),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const btn = Array.from(node.querySelectorAll("button")).find((each) =>
    suits(each, wanted),
  );
  if (!btn) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(btn);
};

const flip = (view: View, id: string): void => {
  const node = control(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = control(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

const swatch = (view: View, id: string, tone: string): void => {
  const node = Array.from(control(view, id).querySelectorAll("button")).find(
    (each) =>
      each.getAttribute("aria-label")?.toLowerCase() === tone.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === tone.toLowerCase(),
  );
  if (!node) throw new Error(`no ${tone} swatch for "${id}"`);
  fireEvent.click(node);
};

const pick = (view: View, key: string): void => {
  choose(view, "parameter", key);
};

const LONG_HELP_LENGTH = PARAMETERS.find(
  (spec) => spec.key === "service_name",
)!.parameter.help!.length;

const type = (view: View, value: string): void => {
  fireEvent.change(entry(view), { target: { value } });
};

// ── The branch the parameter picks. ─────────────────────────────────────────────────

describe("the parameter chooses the control", () => {
  it("draws a text input for a string, holding the seed", () => {
    const view = open();
    const input = entry(view) as HTMLInputElement;
    expect(input.tagName).toBe("INPUT");
    expect(input.getAttribute("type")).toBe("text");
    expect(input.value).toBe("payments-api");
    expect(report(view, FIELD_REPORT)).toContain('<input type="text">');
  });

  it("wires the label to the entry and describes the hint to it", () => {
    const view = open();
    const input = entry(view);
    const label = labelsOf(view)[0];
    expect(label?.getAttribute("for")).toBe(input.getAttribute("id"));
    expect(report(view, ENTRY_REPORT)).toContain("points at the entry");
    expect(report(view, ENTRY_REPORT)).toContain("Lowercase, no spaces.");
  });

  it("marks a required parameter on the control, not just the label", () => {
    const view = open();
    const input = entry(view);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.hasAttribute("required")).toBe(true);
    expect(report(view, ENTRY_REPORT)).toContain("aria-required and the required attribute");
  });

  it("reads the other spelling of required the same way", () => {
    const view = open();
    pick(view, "tier");
    const select = entry(view) as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");
    expect(select.getAttribute("aria-required")).toBe("true");
  });

  it("enters a secret as a password", () => {
    const view = open();
    pick(view, "api_token");
    expect((entry(view) as HTMLInputElement).getAttribute("type")).toBe("password");
    expect(report(view, FIELD_REPORT)).toContain('type="password"');
  });

  it("draws a number box for an int", () => {
    const view = open();
    pick(view, "replicas");
    const input = entry(view) as HTMLInputElement;
    expect(input.getAttribute("type")).toBe("number");
    expect(input.value).toBe("2");
  });

  it("draws a real checkbox that names itself", () => {
    const view = open();
    pick(view, "tls");
    const input = entry(view) as HTMLInputElement;
    expect(input.getAttribute("type")).toBe("checkbox");
    expect(input.checked).toBe(true);
    // No FormField label above it: the checkbox carries its own, so a reader hears once.
    const labels = labelsOf(view);
    expect(labels).toHaveLength(1);
    expect(labels[0].contains(input)).toBe(true);
    expect(labels[0].textContent).toContain("Enable TLS");
    expect(report(view, FIELD_REPORT)).toContain("one label is drawn for it");
  });

  it("opens an optional select on the kit's own empty option", () => {
    const view = open();
    pick(view, "region");
    const select = entry(view) as HTMLSelectElement;
    const first = select.options[0];
    expect(first.textContent).toBe(KIT.selectPlaceholder);
    expect(first.getAttribute("value")).toBe("");
    expect(first.hasAttribute("disabled")).toBe(true);
    expect(select.options.length).toBe(4);
  });

  it("gives a required select nothing to land on", () => {
    const view = open();
    pick(view, "tier");
    const select = entry(view) as HTMLSelectElement;
    const blanks = Array.from(select.options).filter((each) => each.getAttribute("value") === "");
    expect(blanks).toHaveLength(0);
  });

  it("draws a textarea for a list, one entry per line", () => {
    const view = open();
    pick(view, "origins");
    const area = entry(view) as HTMLTextAreaElement;
    expect(area.tagName).toBe("TEXTAREA");
    expect(area.getAttribute("rows")).toBe("4");
    expect(area.getAttribute("placeholder")).toBe(KIT.listPlaceholder);
    expect(area.value.split("\n")).toHaveLength(2);
  });

  it("lets listRows decide how tall that textarea is", () => {
    const view = open();
    pick(view, "origins");
    write(view, "listRows", "7");
    expect((entry(view) as HTMLTextAreaElement).getAttribute("rows")).toBe("7");
  });

  it("drops an empty line instead of reporting it as an entry", async () => {
    const view = open();
    pick(view, "origins");
    type(view, "https://a.example\n\nhttps://b.example");
    await told(view, "https://a.example");
    expect(toldLine(view)).toContain('["https://a.example","https://b.example"]');
  });

  it("hands a map to the key/value editor, naming its own rows", () => {
    const view = open();
    pick(view, "env");
    const keys = fieldEl(view).querySelectorAll<HTMLInputElement>('input[aria-label^="Key"]');
    const values = fieldEl(view).querySelectorAll<HTMLInputElement>(
      'input[aria-label^="Value"]',
    );
    expect(keys).toHaveLength(1);
    expect(values).toHaveLength(1);
    expect(keys[0].getAttribute("aria-label")).toBe("Key 1");
    expect(values[0].getAttribute("aria-label")).toBe("Value 1");
    expect(report(view, ENTRY_REPORT)).toContain("named through the editor");
  });

  it("adds and removes entries through the editor's own buttons", () => {
    const view = open();
    pick(view, "env");
    const add = Array.from(fieldEl(view).querySelectorAll("button")).find((node) =>
      (node.textContent ?? "").includes(KIT.addEntry),
    );
    if (!add) throw new Error("no add button");
    fireEvent.click(add);
    expect(fieldEl(view).querySelectorAll<HTMLInputElement>('input[aria-label^="Key"]')).toHaveLength(
      2,
    );
    const remove = Array.from(fieldEl(view).querySelectorAll("button")).find((node) =>
      (node.getAttribute("aria-label") ?? "").startsWith(KIT.remove),
    );
    if (!remove) throw new Error("no remove button");
    // The editor names the row it is about to delete by position, not by its contents.
    expect(remove.getAttribute("aria-label")).toBe(`${KIT.remove} key 1`);
    fireEvent.click(remove);
    expect(fieldEl(view).querySelectorAll<HTMLInputElement>('input[aria-label^="Key"]')).toHaveLength(
      1,
    );
  });

  it("draws nothing at all for a value type the kit has no branch for", () => {
    const view = open();
    pick(view, "unknown");
    expect(drewAnything(view)).toBe(false);
    expect(report(view, FIELD_REPORT)).toContain("draws nothing at all");
    expect(report(view, FIELD_REPORT)).toContain(UNKNOWN_TYPE);
    expect(report(view, CHROME_REPORT)).toContain("no card either");
  });

  it("draws nothing at all for a parameter with no value type", () => {
    const view = open();
    pick(view, "untyped");
    expect(drewAnything(view)).toBe(false);
    expect(report(view, FIELD_REPORT)).toContain("draws nothing at all");
  });

  it("takes an invisible field out of the document, card and all", () => {
    const view = open();
    flip(view, "isVisible");
    expect(drewAnything(view)).toBe(false);
    expect(report(view, FIELD_REPORT)).toContain("isVisible is off");
    expect(report(view, CHROME_REPORT)).toContain("no card either");
  });

  it("switches the branch under the reader when the parameter changes", () => {
    const view = open();
    expect(entry(view).tagName).toBe("INPUT");
    pick(view, "origins");
    expect(entry(view).tagName).toBe("TEXTAREA");
    pick(view, "tls");
    expect((entry(view) as HTMLInputElement).type).toBe("checkbox");
  });
});

// ── What the caller is told. ────────────────────────────────────────────────────────

describe("what onChange is handed", () => {
  it("names the service, the key, the value and its type", async () => {
    const view = open();
    type(view, "billing-api");
    await told(view, "global.service_name");
    expect(toldLine(view)).toContain('"billing-api"');
    expect(toldLine(view)).toContain("(string)");
    expect(toldLine(view)).toContain("trigger=true");
  });

  it("reports a checkbox as a boolean", async () => {
    const view = open();
    pick(view, "tls");
    fireEvent.click(entry(view));
    await told(view, "global.tls");
    expect(toldLine(view)).toContain("false");
    expect(toldLine(view)).toContain("(boolean)");
  });

  it("reports again on blur only for a field that names a dependency", async () => {
    const view = open();
    pick(view, "replicas");
    type(view, "3");
    await told(view, "global.replicas");
    fireEvent.blur(entry(view));
    await settled(view, CHANGES_REPORT, "onChange has reported 2");
    expect(report(view, CHANGES_REPORT)).toContain("trigger=true");
    expect(report(view, CHANGES_REPORT)).toContain("names a dependency");
  });

  it("does not re-trigger for a text field that names none", async () => {
    const view = open();
    type(view, "billing-api");
    await told(view, "global.service_name");
    fireEvent.blur(entry(view));
    await settled(view, CHANGES_REPORT, "onChange has reported 1");
    expect(report(view, CHANGES_REPORT)).toContain("names none");
  });

  it("reports the entries a reader edits, not the seed it opened with", async () => {
    const view = open();
    pick(view, "env");
    const value = fieldEl(view).querySelector<HTMLInputElement>('input[aria-label="Value 1"]');
    if (!value) throw new Error("no value row");
    fireEvent.change(value, { target: { value: "staging" } });
    await told(view, "staging");
    expect(toldLine(view)).toContain("staging");
  });

  it("keeps a disabled field silent", () => {
    const view = open();
    flip(view, "disabled");
    expect(entry(view).hasAttribute("disabled")).toBe(true);
    fireEvent.click(entry(view));
    expect(toldLine(view)).toBe("Nothing reported yet");
    expect(report(view, ENTRY_REPORT)).toContain("the entry is disabled");
  });

  it("keeps a read-only field silent and locked", () => {
    const view = open();
    pick(view, "replicas");
    flip(view, "readOnly");
    expect(entry(view).hasAttribute("readonly")).toBe(true);
    fireEvent.change(entry(view), { target: { value: "9" } });
    expect(toldLine(view)).toBe("Nothing reported yet");
    expect(report(view, ENTRY_REPORT)).toContain("the entry is read-only");
  });
});

// ── The card around the field. ──────────────────────────────────────────────────────

describe("the card", () => {
  it("draws a Panel and says which recipe it is wearing", () => {
    const view = open();
    const card = fieldEl(view);
    expect(card.getAttribute("data-variant")).toBe("elevated");
    expect(report(view, CHROME_REPORT)).toContain("data-variant=“elevated”");
  });

  it("drops the card entirely for a plain form", () => {
    const view = open();
    choose(view, "variant", "plain");
    const card = fieldEl(view);
    expect(card.tagName).toBe("DIV");
    expect(card.hasAttribute("data-variant")).toBe(false);
    expect(report(view, CHROME_REPORT)).toContain('variant="plain"');
  });

  it("tints the card on demand and leaves it untinted by default", () => {
    const view = open();
    expect(fieldEl(view).getAttribute("data-tone")).toBe("none");
    swatch(view, "tone", "rose");
    expect(fieldEl(view).getAttribute("data-tone")).toBe("rose");
    expect(report(view, CHROME_REPORT)).toContain("data-tone=“rose”");
  });

  it("moves the radius and the padding classes with the card controls", () => {
    const view = open();
    const before = classes(fieldEl(view));
    choose(view, "corner", "rounded-lg");
    choose(view, "padding", "lg");
    const after = classes(fieldEl(view));
    expect(after).not.toBe(before);
    expect(report(view, CHROME_REPORT)).toContain("corner");
    expect(report(view, CHROME_REPORT)).toContain("padding");
  });

  it("reports the shadow a lone card actually paints", () => {
    const view = open();
    swatch(view, "tone", "emerald");
    const card = classes(fieldEl(view));
    expect(card).toContain("shadow-");
    expect(report(view, CHROME_REPORT)).toContain("the card paints shadow-");
    // The depth step raisedSurface takes belongs to a card inside another card, so on this
    // one the document does not move — and the stage says so instead of claiming otherwise.
    flip(view, "raisedSurface");
    expect(classes(fieldEl(view))).toBe(card);
    expect(report(view, CHROME_REPORT)).toContain("raisedSurface is on");
    expect(report(view, CHROME_REPORT)).toContain("sits inside another");
  });

  it("blurs only the see-through variants", () => {
    const view = open();
    expect(classes(fieldEl(view))).not.toContain("backdrop-blur");
    choose(view, "variant", "glass");
    expect(classes(fieldEl(view))).toContain("backdrop-blur");
    expect(report(view, CHROME_REPORT)).toContain("backdrop-blur");
  });

  it("follows the card for the entry until a style is forced", () => {
    const view = open();
    expect(report(view, CHROME_REPORT)).toContain("style follows the card");
    choose(view, "inputVariant", "underline");
    expect(report(view, CHROME_REPORT)).toContain("style is forced to underline");
  });

  it("lets the entry's accent disagree with the card", () => {
    const view = open();
    swatch(view, "inputTone", "rose");
    const entryClasses = ancestry(view, entry(view));
    expect(entryClasses).toContain("rose");
    expect(classes(fieldEl(view))).not.toContain("rose");
    expect(report(view, CHROME_REPORT)).toContain("its accent answers rose");
  });

  it("lets the entry's fill disagree with both", () => {
    const view = open();
    const before = ancestry(view, entry(view));
    swatch(view, "inputFillTone", "emerald");
    expect(ancestry(view, entry(view))).not.toBe(before);
    expect(ancestry(view, entry(view))).toContain("bg-emerald");
    expect(classes(fieldEl(view))).not.toContain("emerald");
    expect(report(view, CHROME_REPORT)).toContain("painted bg-emerald");
  });

  it("adds a class to the card and nowhere else", () => {
    const view = open();
    write(view, "className", "kit-docs-extra");
    expect(classes(fieldEl(view))).toContain("kit-docs-extra");
    expect(classes(entry(view))).not.toContain("kit-docs-extra");
  });
});

// ── The error. ──────────────────────────────────────────────────────────────────────

describe("an error", () => {
  it("is named to the entry and marks it invalid", async () => {
    const view = open();
    write(view, "error", "Service name is required");
    await settled(view, ENTRY_REPORT, "aria-invalid");
    expect(entry(view).getAttribute("aria-invalid")).toBe("true");
    expect(report(view, ENTRY_REPORT)).toContain("Service name is required");
  });

  it("reaches a checkbox, which is the branch that used to fail silently", async () => {
    const view = open();
    pick(view, "tls");
    write(view, "error", "TLS needs a certificate");
    await settled(view, ENTRY_REPORT, "aria-invalid");
    expect(entry(view).getAttribute("aria-invalid")).toBe("true");
    expect(fieldEl(view).textContent).toContain("TLS needs a certificate");
  });
});

// ── The help block. ─────────────────────────────────────────────────────────────────

describe("the help block", () => {
  it("keeps the long help cut until the reader opens it", () => {
    const view = open();
    const button = helpButton(view);
    const region = button ? document.getElementById(button.getAttribute("aria-controls") ?? "") : null;
    expect(button?.getAttribute("aria-label")).toBe(KIT.expand);
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    const shown = (region?.textContent ?? "").length;
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThanOrEqual(HELP_LIMIT + 1);
    expect(report(view, HELP_REPORT)).toContain(
      `of the ${LONG_HELP_LENGTH} characters the parameter carries`,
    );
  });

  it("opens behind a button that renames itself", () => {
    const view = open();
    const button = helpButton(view);
    if (!button) throw new Error("no disclosure");
    fireEvent.click(button);
    const opened = helpButton(view);
    expect(opened?.getAttribute("aria-expanded")).toBe("true");
    expect(opened?.getAttribute("aria-label")).toBe(KIT.collapse);
    const region = document.getElementById(opened?.getAttribute("aria-controls") ?? "");
    expect((region?.textContent ?? "").length).toBeGreaterThan(HELP_LIMIT);
  });

  it("is headed the kit's own question until helpTitle says otherwise", () => {
    const view = open();
    expect(fieldEl(view).textContent).toContain(KIT.helpTitle);
    write(view, "helpTitle", "Why it matters");
    expect(fieldEl(view).textContent).toContain("Why it matters");
    expect(report(view, HELP_REPORT)).toContain("Why it matters");
  });

  it("draws no disclosure for a parameter with no help", () => {
    const view = open();
    pick(view, "replicas");
    expect(helpButton(view)).toBeNull();
    expect(report(view, HELP_REPORT)).toContain("no help text");
  });

  it("hangs on no field at all when nothing was drawn", () => {
    const view = open();
    pick(view, "unknown");
    expect(report(view, HELP_REPORT)).toContain("no field to hang one on");
  });
});

// ── The keys, which the component never intercepts. ─────────────────────────────────

describe("the keyboard, which is the browser's", () => {
  it("has no key handler of its own to swallow anything", () => {
    const view = open();
    const input = entry(view);
    expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(true);
    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(true);
    expect(toldLine(view)).toBe("Nothing reported yet");
    expect(drewAnything(view)).toBe(true);
  });

  it("leaves the select branch a real select element", () => {
    const view = open();
    pick(view, "region");
    expect(entry(view).tagName).toBe("SELECT");
    expect(fieldEl(view).querySelectorAll('[role="listbox"], [role="option"]')).toHaveLength(0);
  });

  it("makes the help disclosure a button a keyboard can reach", () => {
    const view = open();
    const button = helpButton(view);
    expect(button?.getAttribute("type")).toBe("button");
    expect(button?.hasAttribute("aria-expanded")).toBe(true);
    expect(button?.hasAttribute("aria-controls")).toBe(true);
  });

  it("keeps a read-only entry in the tab order, unlike a disabled one", () => {
    const view = open();
    flip(view, "readOnly");
    expect(entry(view).tabIndex).toBeGreaterThanOrEqual(0);
    flip(view, "readOnly");
    flip(view, "disabled");
    expect(entry(view).hasAttribute("disabled")).toBe(true);
  });
});

// ── The stage's own honesty. ────────────────────────────────────────────────────────

describe("what the stage reports", () => {
  const EVERY_REPORT = [FIELD_REPORT, ENTRY_REPORT, CHROME_REPORT, HELP_REPORT, CHANGES_REPORT];

  it("has something to say for every parameter, and cites nothing", () => {
    for (const spec of PARAMETERS) {
      const view = open();
      if (spec.key !== "service_name") pick(view, spec.key);
      for (const which of EVERY_REPORT) {
        const line = report(view, which);
        expect(line, `${spec.key}: ${which} is empty`).not.toBe("");
        expect(line, `${spec.key}: ${which} cites`).not.toMatch(/\(:\s*\d|\.tsx?:\d|:\d+\s*[-–]\s*:\d/);
      }
      expect(captionOf(view), `${spec.key}: caption cites`).not.toMatch(
        /\(:\s*\d|\.tsx?:\d|:\d+\s*[-–]\s*:\d/,
      );
      cleanup();
    }
  });

  it("says something different for each branch", () => {
    const seen = new Set<string>();
    for (const spec of PARAMETERS) {
      const line = caption({ parameter: spec.key } as PlaygroundState);
      expect(seen.has(line), `caption repeats itself for ${spec.key}`).toBe(false);
      seen.add(line);
    }
  });

  it("answers the reader's edits in the reports, not just the props", async () => {
    const view = open();
    type(view, "billing-api");
    await told(view, "billing-api");
    expect(report(view, CHANGES_REPORT)).toContain("billing-api");
  });
});

// ── The page itself. ────────────────────────────────────────────────────────────────

describe("the page", () => {
  const renderPage = (): View => render(<DynamicFormFieldPage />);

  it("ends with the four accessibility topics", () => {
    const view = renderPage();
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(titles.slice(-4)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Contrast",
      "Internationalization",
    ]);
  });

  it("puts the API table under honest headings", () => {
    const view = renderPage();
    const headers = Array.from(view.container.querySelectorAll("table th")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    expect(headers.slice(0, 4)).toEqual(["Prop", "Type", "Default", "Description"]);
  });

  it("names the kit's three strings in the internationalization topic", () => {
    const view = renderPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain(KIT.helpTitle);
    expect(text).toContain(KIT.deHelpTitle);
    expect(text).toContain(KIT.selectPlaceholder);
    expect(text).toContain(KIT.deSelectPlaceholder);
    expect(text).toContain(KIT.listPlaceholder);
    expect(text).toContain(KIT.deListPlaceholder);
  });

  it("claims only the keys the browser answers, and no others", () => {
    const view = renderPage();
    const table = Array.from(view.container.querySelectorAll("table")).find(
      (node) => (node.textContent ?? "").includes("Function"),
    );
    if (!table) throw new Error("no keyboard table");
    const keys = Array.from(table.querySelectorAll("tbody tr")).map((row) =>
      Array.from(row.querySelectorAll("td")[0]?.querySelectorAll("kbd, span")).length,
    );
    expect(keys.length).toBe(4);
    const text = table.textContent ?? "";
    // No invented bindings: this component has no key handler anywhere in its chain.
    for (const absent of ["Escape", "Alt", "Ctrl", "Shift"]) {
      expect(text, `${absent} claimed`).not.toContain(absent);
    }
    expect(text).toContain("Tab");
  });

  it("shows the three examples", () => {
    const view = renderPage();
    const text = view.container.textContent ?? "";
    expect(text).toContain("Every value type");
    expect(text).toContain("A form, not a stack of boxes");
    expect(text).toContain("Required and errors");
  });
});
