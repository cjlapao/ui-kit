import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { formCode, formConfig } from "./formPlayground";
import {
  FIELD_DESCRIPTION,
  FIELD_LABEL,
  FIRST_PLACEHOLDER,
  HINT,
  OPTIONAL_LABEL,
  SECOND_LABEL,
  SECTION_DESCRIPTION,
  SECTION_TITLE,
} from "./formFixture";
import {
  FORM_FIELD_PROPS,
  FORM_LAYOUT_PROPS,
  FORM_SECTION_PROPS,
} from "./FormPage";
import wrapperChildCode from "./examples/WrapperChild.tsx?raw";

/**
 * The Code view is this page's promise, so these tests read text rather than
 * pixels. Three tags are printed by one config, which makes one mistake
 * possible in a way no other page can make it: a prop landing on the wrong
 * component. So every rule is checked per tag.
 *
 *   • each tag carries only props its own API table documents, and every
 *     attribute printed is a row of that table;
 *   • an attribute appears only where the reader moved — except the copy, which
 *     is the page's own words and prints whatever it says;
 *   • a number is an expression: `columns={2}`, never `columns="2"`;
 *   • the two attributes that can only be elements — `footer` and `labelAction`
 *     — are printed as the elements they are, off a named const, and vanish with
 *     the lever;
 *   • a lever hidden by `when` prints nothing even when it holds a value.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of formConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(formConfig, state);
  return formCode({ state, data: {}, h });
};

/** The opening tag of one of the three, brace- and quote-aware. */
const openingTag = (code: string, tag: string): string => {
  const match = new RegExp(`<${tag}[\\s>].*?</${tag}>`, "s").exec(code);
  if (!match) throw new Error(`the snippet prints no <${tag} tag`);
  const rest = match[0];
  let depth = 0;
  for (let index = tag.length + 1; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > on <${tag}`);
};

const attributes = (code: string, tag: string): string[] => {
  const opening = openingTag(code, tag);
  const names: string[] = [];
  let quote = "";
  let token = "";
  let depth = 0;
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && depth === 0) {
      if (/^[A-Za-z][A-Za-z0-9-]*$/.test(token)) names.push(token);
    }
    token = "";
  };
  for (let index = 0; index < opening.length; index += 1) {
    const char = opening[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") {
      push();
      depth += 1;
      continue;
    }
    if (char === "}") {
      push();
      depth -= 1;
      continue;
    }
    if (/\s/.test(char)) {
      push();
      precededBySpace = true;
      continue;
    }
    if (char === "=" || char === "/") {
      push();
      precededBySpace = false;
      continue;
    }
    token += char;
  }
  push();
  return names;
};

/** Every prop name one API table documents. */
const documented = (rows: typeof FORM_FIELD_PROPS): Set<string> =>
  new Set(rows.map((row) => row.name.trim()));

const EVERY_STATE: Partial<PlaygroundState>[] = [
  { title: "Billing address" },
  { sectionDescription: "Where the invoices go." },
  { footer: false },
  { padding: "xl" },
  { variant: "outlined" },
  { tone: "slate" },
  { corner: "rounded-xl" },
  { raisedSurface: true },
  { variant: "liquid-glass", glassOpacity: "clear", vibrancy: "high", specularMode: "halo" },
  { columns: "4" },
  { align: "start" },
  { gap: "xs" },
  { verticalPadding: "lg" },
  { count: "1" },
  { label: "Nickname" },
  { labelFor: "email" },
  { fieldDescription: "As it appears on the badge." },
  { hint: "" },
  { helpText: "You can change this later." },
  { optionalLabel: "" },
  { labelAction: true },
  { status: "success" },
  { error: "This field needs attention." },
  { required: true },
  { layout: "inline" },
  { fieldSize: "xl" },
  { width: "full" },
  { child: "wrapped" },
];

describe("form snippet", () => {
  it("prints all three tags, inside out", () => {
    const code = snippet();
    for (const tag of ["FormSection", "FormLayout", "FormField", "Input"]) {
      expect(code).toContain(`<${tag}`);
    }
    expect(code.indexOf("<FormSection")).toBeLessThan(code.indexOf("<FormLayout"));
    expect(code.indexOf("<FormLayout")).toBeLessThan(code.indexOf("<FormField"));
    expect(code.indexOf("<FormField")).toBeLessThan(code.indexOf("<Input"));
  });

  it("imports only the names it uses, sorted", () => {
    const code = snippet({ footer: false, labelAction: false });
    expect(code).toContain('import { FormField, FormLayout, FormSection, Input } from "@cjlapao/ui-kit";');
    expect(code).not.toContain("Button");
    const withButtons = snippet({ labelAction: true });
    expect(withButtons).toMatch(/import \{ Button, FormField, FormLayout, FormSection, Input \}/);
  });

  it("keeps every attribute on the tag whose table documents it", () => {
    for (const changes of EVERY_STATE) {
      const code = snippet(changes);
      const section = attributes(code, "FormSection");
      const layout = attributes(code, "FormLayout");
      const field = attributes(code, "FormField");
      const sectionRows = documented(FORM_SECTION_PROPS);
      const layoutRows = documented(FORM_LAYOUT_PROPS);
      const fieldRows = documented(FORM_FIELD_PROPS);
      for (const name of section) expect(sectionRows.has(name)).toBe(true);
      for (const name of layout) expect(layoutRows.has(name)).toBe(true);
      for (const name of field) expect(fieldRows.has(name)).toBe(true);
    }
  });

  it("never lets a prop cross onto the wrong component", () => {
    const code = snippet({
      variant: "liquid-glass",
      columns: "3",
      error: "Pick one",
      required: true,
      labelAction: true,
      footer: true,
    });
    // The section knows nothing about fields, and a field nothing about surfaces.
    expect(attributes(code, "FormSection").some((n) => ["label", "error", "required", "columns", "align"].includes(n))).toBe(false);
    // `align` is at the kit's own default here, so it is not written at all.
    expect(attributes(code, "FormLayout")).toEqual(["columns"]);
    expect(attributes(snippet({ align: "start" }), "FormLayout")).toEqual(["columns", "align"]);
    expect(
      attributes(code, "FormField").some((n) => ["variant", "tone", "corner", "padding", "footer"].includes(n)),
    ).toBe(false);
    expect(attributes(code, "FormField")).toContain("error");
  });

  it("prints the copy the page wrote, and nothing it did not write", () => {
    const code = snippet();
    expect(code).toContain(`title=${JSON.stringify(SECTION_TITLE)}`);
    expect(code).toContain(`description=${JSON.stringify(SECTION_DESCRIPTION)}`);
    expect(code).toContain(`label=${JSON.stringify(FIELD_LABEL)}`);
    expect(code).toContain(`hint=${JSON.stringify(HINT)}`);
    expect(code).toContain(`optionalLabel=${JSON.stringify(OPTIONAL_LABEL)}`);
    expect(code).toContain(FIELD_DESCRIPTION);
    // What each tag carries at rest: only the page's own words, which the kit
    // has no default for, plus the column count this page opens on.
    expect(attributes(code, "FormSection")).toEqual(["title", "description", "footer"]);
    expect(attributes(code, "FormLayout")).toEqual(["columns"]);
    expect(attributes(code, "FormField")).toEqual([
      "label",
      "description",
      "hint",
      "optionalLabel",
    ]);
  });

  it("writes columns as a number, not a string", () => {
    expect(snippet({ columns: "4" })).toContain("columns={4}");
    expect(snippet({ columns: "4" })).not.toContain('columns="4"');
    // The kit's own default is one column, so the page still says it out loud.
    expect(snippet({ columns: "1" })).toContain("columns={1}");
  });

  it("says nothing for the error sentinel and quotes the reason when there is one", () => {
    expect(snippet({ error: "none" })).not.toMatch(/\berror=/);
    const code = snippet({ error: "Choose at least one option." });
    expect(code).toContain('error="Choose at least one option."');
  });

  it("leaves validationStatus out unless the reader sets it", () => {
    expect(snippet({ status: "auto" })).not.toMatch(/\bvalidationStatus=/);
    expect(snippet({ status: "success" })).toContain('validationStatus="success"');
  });

  it("prints the footer as the element it is, or not at all", () => {
    const code = snippet({ footer: true });
    expect(code).toContain("footer={formFooter}");
    expect(code).toContain("const formFooter = (");
    expect(code).toContain("Save changes");
    const off = snippet({ footer: false });
    expect(off).not.toContain("footer=");
    expect(off).not.toContain("formFooter");
    expect(off).not.toContain("Cancel");
  });

  it("prints the label action as a button, above the demo", () => {
    const code = snippet({ labelAction: true });
    expect(code).toContain("labelAction={fieldAction}");
    expect(code).toContain("const fieldAction = (");
    expect(code.indexOf("const fieldAction")).toBeLessThan(code.indexOf("<FormSection"));
    expect(snippet({ labelAction: false })).not.toContain("fieldAction");
  });

  it("includes compact field help in the label action and generated imports", () => {
    const code = snippet({ fieldHelp: true });
    expect(code).toContain("HelpButton");
    expect(code).toContain("<HelpButton compact");
    expect(code).toContain("labelAction={fieldAction}");
    const both = snippet({ fieldHelp: true, labelAction: true });
    expect(both).toContain("<HelpButton compact");
    expect(both).toContain('variant="ghost"');
  });

  it("wraps the control in a div only when the page asked for one", () => {
    const bare = snippet({ child: "input" });
    expect(bare).toContain(`<Input placeholder=${JSON.stringify(FIRST_PLACEHOLDER)} />`);
    expect(bare).not.toContain("<div>");
    const wrapped = snippet({ child: "wrapped" });
    expect(wrapped).toMatch(/<FormField[\s\S]*?<div>[\s\S]*?<Input[\s\S]*?<\/div>[\s\S]*?<\/FormField>/);
  });

  it("prints one field or two, and the second is the page's own copy", () => {
    expect(snippet({ count: "1" }).match(/<FormField/g) ?? []).toHaveLength(1);
    const two = snippet({ count: "2" });
    expect(two.match(/<FormField/g) ?? []).toHaveLength(2);
    expect(two).toContain(`label=${JSON.stringify(SECOND_LABEL)}`);
  });

  it("drops an attribute the moment its text is emptied", () => {
    const code = snippet({ label: "", title: "", hint: "", optionalLabel: "", fieldDescription: "" });
    expect(attributes(code, "FormField")).toEqual([]);
    expect(attributes(code, "FormSection")).toEqual(["description", "footer"]);
    // …but the field still renders its control.
    expect(code).toContain("<Input");
  });

  it("hands the glass levers back to Panel, and hides them off glass", () => {
    const elevated = snippet({ variant: "elevated", glassOpacity: "clear", vibrancy: "high" });
    expect(elevated).not.toMatch(/\bglassOpacity=/);
    expect(elevated).not.toMatch(/\bvibrancy=/);
    const glass = snippet({ variant: "liquid-glass", glassOpacity: "clear" });
    expect(glass).toContain('glassOpacity="clear"');
    expect(glass).not.toMatch(/\bvibrancy=/);
  });

  it("writes a tint only when there is one, and never the none that is already default", () => {
    expect(snippet({ tone: "none" })).not.toMatch(/\btone=/);
    expect(snippet({ tone: "slate" })).toContain('tone="slate"');
  });

  it("writes required and raisedSurface as bare flags", () => {
    expect(snippet({ required: true })).toMatch(/^\s+required$/m);
    expect(snippet({ required: false })).not.toMatch(/^\s+required$/m);
    expect(snippet({ raisedSurface: true })).toMatch(/^\s+raisedSurface$/m);
  });

  it("keeps the code view free of source citations", () => {
    for (const changes of EVERY_STATE) {
      const code = snippet(changes);
      expect(hasCitation(code)).toBe(false);
      expect(code).not.toMatch(/\.tsx:/);
    }
  });

  it("shows the wrapper that swallows the label, in the example too", () => {
    expect(wrapperChildCode).toMatch(/<FormField[\s\S]*?<div>[\s\S]*?<Input[\s\S]*?<\/div>[\s\S]*?<\/FormField>/);
    expect(wrapperChildCode).toMatch(/<FormField[^>]*label="Nickname"[\s\S]*?<Input defaultValue="Ada" \/>/);
    expect(hasCitation(wrapperChildCode)).toBe(false);
  });
});
