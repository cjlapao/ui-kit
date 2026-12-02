import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import { fieldRowCode, fieldRowConfig } from "./fieldRowPlayground";
import {
  BUTTON_LABEL,
  DESCRIPTION,
  FIRST_LABEL,
  HELP_TEXT,
  HINT,
  SECOND_LABEL,
  THIRD_LABEL,
  TWO_LINE_FLOOR,
} from "./fieldRowFixture";
import {
  FIELD_CHILD_PROPS,
  FIELD_COPY_PROPS,
  FIELD_ROW_PROPS,
} from "./FieldRowPage";
import bandsCode from "./examples/Bands.tsx?raw";
import escapeHatchCode from "./examples/EscapeHatch.tsx?raw";
import explorerRowCode from "./examples/ExplorerRow.tsx?raw";

/**
 * The Code view is the page's promise, so these tests read text, never pixels.
 * One config prints a row, two or three fields and their controls, which makes
 * one particular mistake available: a row prop landing on a field, or a field's
 * copy landing on the row. Every rule is therefore checked per tag.
 *
 *   • a tag carries only attributes some table on the page documents;
 *   • the row prints its two movable props and nothing else — and at `md`, its
 *     documented default, it prints nothing at all;
 *   • the copy prints whatever it says, including the empty string, which is
 *     the lever that removes a label from the document;
 *   • the two levers that are JSX rather than props — a field behind a div, and
 *     no row at all — change the tree, not an attribute.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of fieldRowConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(fieldRowConfig, state);
  return fieldRowCode({ state, data: {}, h });
};

/** The opening tag of one component, brace- and quote-aware. */
const openingTag = (code: string, tag: string): string => {
  const start = code.indexOf(`<${tag}`);
  if (start === -1) throw new Error(`the snippet prints no <${tag} tag`);
  let depth = 0;
  let quote = "";
  for (let index = start + tag.length + 1; index < code.length; index += 1) {
    const char = code[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return code.slice(start, index + 1);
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

/** Every prop name the three tables document between them. */
const documented = (): Set<string> =>
  new Set(
    [...FIELD_ROW_PROPS, ...FIELD_CHILD_PROPS, ...FIELD_COPY_PROPS].map((row) =>
      row.name.trim(),
    ),
  );

const rows = [
  FIELD_ROW_PROPS,
  FIELD_CHILD_PROPS,
  FIELD_COPY_PROPS,
];

/** The tags the emitter may print, and the only table each is checked against. */
const TAGS = ["FieldRow", "FormField", "Picker", "Combobox", "Select", "Input", "Button"];

const EVERY_STATE: Partial<PlaygroundState>[] = [
  { gap: "xs" },
  { gap: "xl" },
  { className: "items-start" },
  { inRow: false },
  { count: "3" },
  { second: "input" },
  { second: "select" },
  { withButton: false },
  { wrapped: true },
  { subtitle: false },
  { label1: "" },
  { label2: "" },
  { label3: "" },
  { description: "" },
  { hint: "" },
  { helpText: "" },
  { fieldSize: "xl" },
  { width: "full" },
  { required: true },
];

describe("field-row snippet", () => {
  it("prints the row, then the fields, then the controls inside them", () => {
    const code = snippet();
    for (const tag of ["FieldRow", "FormField", "Picker", "Combobox", "Button"]) {
      expect(code).toContain(`<${tag}`);
    }
    expect(code.indexOf("<FieldRow")).toBeLessThan(code.indexOf("<FormField"));
    expect(code.indexOf("<FormField")).toBeLessThan(code.indexOf("<Picker"));
    expect(code.indexOf("<Picker")).toBeLessThan(code.indexOf("<Combobox"));
    expect(code.indexOf("<Combobox")).toBeLessThan(code.indexOf("<Button"));
  });

  it("imports only the names it uses, sorted, with the hook first", () => {
    const code = snippet({ withButton: false });
    expect(code.startsWith('import { useState } from "react";')).toBe(true);
    expect(code).toContain(
      'import { Combobox, FieldRow, FormField, Picker, type PickerItem } from "@cjlapao/ui-kit";',
    );
    expect(code).not.toContain("<Button");
    expect(code).not.toContain("Button,");
  });

  it("brings the control the reader chose, and only it", () => {
    expect(snippet({ second: "input" })).toContain(
      'import { Button, FieldRow, FormField, Input, Picker, type PickerItem } from "@cjlapao/ui-kit";',
    );
    expect(snippet({ second: "input" })).not.toContain("<Combobox");
    const select = snippet({ second: "select" });
    expect(select).toContain(
      'import { Button, FieldRow, FormField, Picker, Select, type PickerItem } from "@cjlapao/ui-kit";',
    );
    expect(select).toContain("<Select");
    expect(select).toContain("<option value=\"function\">function</option>");
    expect(select).not.toContain("<Combobox");
    const three = snippet({ count: "3" });
    expect(three).toContain("Input,");
    expect(three).toContain('<Input defaultValue="2"');
  });

  it("prints the row's own props and nothing else on the row", () => {
    expect(attributes(snippet(), "FieldRow")).toEqual([]);
    expect(attributes(snippet({ gap: "xl" }), "FieldRow")).toEqual(["gap"]);
    expect(snippet({ gap: "xl" })).toContain('gap="xl"');
    expect(attributes(snippet({ className: "items-start" }), "FieldRow")).toEqual([
      "className",
    ]);
    expect(snippet({ className: "items-start" })).toContain('className="items-start"');
  });

  it("keeps every attribute on the tag whose table documents it", () => {
    const names = documented();
    for (const changes of EVERY_STATE) {
      const code = snippet(changes);
      for (const tag of TAGS) {
        if (!code.includes(`<${tag}`)) continue;
        for (const attribute of attributes(code, tag)) {
          expect(names.has(attribute), `${tag} prints ${attribute}`).toBe(true);
        }
      }
    }
  });

  it("documents every prop it prints, in a table it actually renders", () => {
    for (const table of rows) {
      expect(table.length).toBeGreaterThan(2);
      for (const row of table) {
        expect(String(row.description).length).toBeGreaterThan(20);
      }
    }
    expect(rows.flat().some((row) => row.name === "gap")).toBe(true);
  });

  it("prints the copy exactly as the reader wrote it", () => {
    const code = snippet();
    expect(code).toContain(`label=${JSON.stringify(FIRST_LABEL)}`);
    expect(code).toContain(`label=${JSON.stringify(SECOND_LABEL)}`);
    expect(code).toContain(`description=${JSON.stringify(DESCRIPTION)}`);
    expect(code).toContain(`hint=${JSON.stringify(HINT)}`);
    expect(openingTag(code, "FormField")).toContain(`className="w-72 max-w-full"`);
  });

  it("drops the label attribute when the box is emptied, and only that field's", () => {
    const code = snippet({ label1: "" });
    expect(openingTag(code, "FormField")).not.toContain("label=");
    expect(code).toContain(`label=${JSON.stringify(SECOND_LABEL)}`);
    expect(snippet({ label2: "" })).not.toContain(`label=${JSON.stringify(SECOND_LABEL)}`);
    expect(snippet({ count: "3" })).toContain(`label=${JSON.stringify(THIRD_LABEL)}`);
    expect(snippet({ count: "3", label3: "" })).not.toContain(`label=${JSON.stringify(THIRD_LABEL)}`);
  });

  it("prints a note only when there is one to print", () => {
    expect(snippet()).not.toContain("helpText=");
    const three = snippet({ count: "3" });
    expect(three).toContain(`helpText=${JSON.stringify(HELP_TEXT)}`);
    expect(snippet({ count: "3", helpText: "" })).not.toContain("helpText=");
    expect(snippet({ description: "" })).not.toContain("description=");
    expect(snippet({ hint: "" })).not.toContain("hint=");
  });

  it("prints required as a flag, and the size only when it moved", () => {
    expect(snippet()).not.toContain("required");
    const code = snippet({ required: true });
    expect(openingTag(code, "FormField")).toContain(" required");
    expect(code).not.toContain("required={true}");
    expect(openingTag(snippet(), "FormField")).not.toContain("size=");
    expect(openingTag(snippet({ fieldSize: "xl" }), "FormField")).toContain('size="xl"');
    expect(snippet({ width: "full" })).toContain('width="full"');
  });

  it("prints the field behind a div as the page wrote it", () => {
    expect(snippet()).not.toContain(`<div className=${JSON.stringify("w-40 shrink-0")}>`);
    const code = snippet({ wrapped: true });
    expect(code).toContain(`<div className=${JSON.stringify("w-40 shrink-0")}>`);
    expect(code).toMatch(/<div className="w-40 shrink-0">\s*<FormField/);
    expect(attributes(code, "FormField")).toContain("label");
  });

  it("prints the plain flex line when the row is taken away", () => {
    const code = snippet({ inRow: false });
    expect(code).not.toContain("<FieldRow");
    expect(code).toContain('<div className="flex flex-wrap items-end gap-3">');
    expect(code).not.toContain("gap=");
    expect(code).toContain("</div>");
  });

  it("keeps the gap prop with the row it belongs to", () => {
    expect(snippet({ inRow: false, gap: "xl" })).not.toContain('gap="xl"');
    expect(snippet({ inRow: false, className: "items-start" })).toContain("items-start");
  });

  it("prints the items with their second line, or without it", () => {
    const code = snippet();
    expect(code).toContain("const REGION: PickerItem[] = [");
    expect(code).toContain('subtitle: "Ireland"');
    expect(code).toContain("items={REGION}");
    const plain = snippet({ subtitle: false });
    expect(plain).not.toContain("subtitle:");
    expect(plain).toContain('title: "eu-west-1"');
  });

  it("names the button's own copy and the action it is", () => {
    const code = snippet();
    expect(code).toContain('color="blue"');
    expect(code).toContain(BUTTON_LABEL);
    const noButton = snippet({ withButton: false });
    expect(noButton).not.toContain("<Button");
    expect(noButton).not.toContain("</Button>");
  });

  it("carries no line number and no file name in anything it prints", () => {
    for (const changes of EVERY_STATE) {
      const code = snippet(changes);
      expect(hasCitation(code), "the snippet carries a citation").toBe(false);
    }
  });

  it("carries no line number in the examples it renders", () => {
    for (const code of [bandsCode, escapeHatchCode, explorerRowCode]) {
      expect(hasCitation(code)).toBe(false);
    }
  });

  it("says what the two-line trigger reserves, in the readouts rather than the code", () => {
    // The floor is the kit's, not the page's; the snippet stays the page's code.
    const code = snippet({ inRow: false });
    expect(code).not.toContain(TWO_LINE_FLOOR);
    expect(code).not.toContain("min-h-");
  });
});


describe("explicit FieldRow columns", () => {
  it("prints tracks and action alignment without fixed-width child classes", () => {
    const code = snippet({ columns: "minmax(0, 1fr) 5rem auto", actionAlign: "center" });
    expect(openingTag(code, "FieldRow")).toContain('columns="minmax(0, 1fr) 5rem auto"');
    expect(openingTag(code, "FieldRow")).toContain('actionAlign="center"');
    expect(documented().has("columns")).toBe(true);
    expect(documented().has("actionAlign")).toBe(true);
    expect(code).not.toContain("w-72");
    expect(code).not.toContain("w-40");
  });
});
