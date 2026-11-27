import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { inputCode, inputConfig } from "./inputPlayground";
import { DEFAULT_PLACEHOLDER, DEFAULT_TEXT } from "./inputFixture";
import { INPUT_PROPS } from "./InputPage";

/**
 * The Code view is this page’s promise: the snippet is the field on screen, and every
 * attribute it prints is a row of the API table. These tests drive the emitter
 * directly — no DOM — because the promise is about text.
 *
 * Five rules are checked rather than assumed:
 *   • the field is printed uncontrolled, so `defaultValue` is the only text attribute
 *     and a `value=` that would freeze the specimen never appears;
 *   • an attribute appears only where the reader deviated from the documented default
 *     — a `size` left on `md`, a `tone` left blue, a `validationStatus` left at none
 *     all print nothing;
 *   • the native half prints as the browser spells it: `maxLength={24}` as a number,
 *     `readOnly` and `unstyled` as bare flags;
 *   • the hue split prints as two props, `tone` and `fillTone`, and never as one
 *     invented colour prop;
 *   • a field hidden by `when` prints nothing at all, even when its state is set —
 *     which is how a `glowIntensity` on a flat field, and a trailing label on a
 *     glyph with no click handler, stay out of the page.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of inputConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(inputConfig, state);
  return inputCode({ state, data: {}, h });
};

/** The `<Input …>` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<Input");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<Input".length; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${rest}`);
};

/** Attribute names on the opening tag, quote- and brace-aware. */
const attributes = (code: string): string[] => {
  const opening = openingTag(code);
  const names: string[] = [];
  let quote = "";
  let token = "";
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && /^[A-Za-z][A-Za-z0-9-]*$/.test(token)) {
      names.push(token);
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

/** The value part of one printed attribute. */
const valueOf = (code: string, name: string): string | null => {
  const opening = openingTag(code);
  const equal = opening.indexOf(`${name}=`);
  if (equal < 0) return null;
  let index = equal + name.length + 1;
  if (opening[index] === "{") {
    let depth = 0;
    const from = index;
    for (; index < opening.length; index += 1) {
      if (opening[index] === "{") depth += 1;
      else if (opening[index] === "}") {
        depth -= 1;
        if (depth === 0) return opening.slice(from, index + 1);
      }
    }
    throw new Error(`unbalanced braces after ${name}`);
  }
  const quote = opening[index];
  const end = opening.indexOf(quote, index + 1);
  return opening.slice(index, end + 1);
};

/** Everything after the second quote — the words inside a string attribute. */
const words = (code: string, name: string): string | null => {
  const literal = valueOf(code, name);
  return literal === null ? null : literal.slice(1, -1);
};

/** The full state: one control set off its documented default. */
const EVERY_LEVER = {
  defaultValue: "harbour@kelp.test",
  type: "email",
  placeholder: "you@example.com",
  name: "email",
  maxLength: "24",
  readOnly: true,
  required: true,
  disabled: true,
  size: "xl",
  lines: "2",
  variant: "gradient",
  tone: "rose",
  fillTone: "amber",
  glowIntensity: "strong",
  gradientFrom: "#123456",
  gradientTo: "#654321",
  validationStatus: "error",
  leadingIcon: "Search",
  trailingIcon: "EyeOpen",
  trailingClickable: true,
  trailingIconLabel: "Reveal the code",
  unstyled: true,
  fullHeight: true,
  className: "max-w-sm",
  inputClassName: "tabular-nums",
  ariaLabel: "Work email",
};

describe("Input snippet — the field as printed", () => {
  it("imports what the snippet actually uses", () => {
    const code = snippet();
    expect(code).toContain('import { Input } from "@cjlapao/ui-kit";');
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain("onChange={(event) => setTyped(event.target.value)}");
  });

  it("opens with nothing but the text it holds, its hint and the listener", () => {
    expect(attributes(snippet())).toEqual([
      "defaultValue",
      "placeholder",
      "onChange",
    ]);
  });

  it("prints the field uncontrolled, so the specimen stays typeable", () => {
    const code = snippet();
    expect(openingTag(code)).not.toMatch(/\svalue=/);
    expect(code).not.toContain("setValue");
  });

  it("quotes the seeded text exactly as the stage mounted it", () => {
    const code = snippet();
    expect(valueOf(code, "defaultValue")).toBe(`"${DEFAULT_TEXT}"`);
    expect(valueOf(code, "placeholder")).toBe(`"${DEFAULT_PLACEHOLDER}"`);
    expect(words(code, "name")).toBeNull();
  });

  it("keeps a cleared hint out of the page instead of printing an empty one", () => {
    expect(valueOf(snippet({ placeholder: "" }), "placeholder")).toBeNull();
    expect(valueOf(snippet({ defaultValue: "" }), "defaultValue")).toBeNull();
  });

  it("leaves the native type unmentioned while it is still text", () => {
    expect(valueOf(snippet(), "type")).toBeNull();
    expect(valueOf(snippet({ type: "email" }), "type")).toBe('"email"');
  });

  it("prints the native plumbing as the browser spells it", () => {
    const code = snippet({
      type: "number",
      name: "seats",
      maxLength: "24",
      readOnly: true,
      required: true,
      disabled: true,
    });
    expect(valueOf(code, "name")).toBe('"seats"');
    expect(valueOf(code, "maxLength")).toBe("{24}");
    for (const flag of ["readOnly", "required", "disabled"]) {
      expect(openingTag(code)).toContain(` ${flag}`);
      expect(openingTag(code)).not.toContain(`${flag}=`);
    }
  });

  it("prints the rung as a word and the reserved lines as a number", () => {
    expect(valueOf(snippet({ size: "xl" }), "size")).toBe('"xl"');
    expect(valueOf(snippet(), "size")).toBeNull();
    expect(valueOf(snippet({ lines: "2" }), "lines")).toBe("{2}");
    expect(valueOf(snippet({ lines: "" }), "lines")).toBeNull();
  });

  it("names the surface only when it is not the flat one", () => {
    expect(valueOf(snippet(), "variant")).toBeNull();
    expect(valueOf(snippet({ variant: "underline" }), "variant")).toBe('"underline"');
  });

  it("prints the hue split as two props, and neither when both are the default", () => {
    expect(attributes(snippet())).not.toContain("tone");
    expect(attributes(snippet())).not.toContain("fillTone");
    const code = snippet({ tone: "rose", fillTone: "amber" });
    expect(valueOf(code, "tone")).toBe('"rose"');
    expect(valueOf(code, "fillTone")).toBe('"amber"');
    // Blue is the documented tone, so choosing it back is not a deviation.
    expect(attributes(snippet({ tone: "blue" }))).not.toContain("tone");
  });

  it("keeps the glow props for the one variant that has an emitter", () => {
    const flat = snippet({
      variant: "flat",
      glowIntensity: "strong",
      gradientFrom: "#123456",
    });
    expect(flat).not.toContain("glowIntensity");
    expect(flat).not.toContain("gradientFrom");
    const gradient = snippet({
      variant: "gradient",
      glowIntensity: "strong",
      gradientFrom: "#123456",
      gradientTo: "#654321",
    });
    expect(valueOf(gradient, "glowIntensity")).toBe('"strong"');
    expect(valueOf(gradient, "gradientFrom")).toBe('"#123456"');
    expect(valueOf(gradient, "gradientTo")).toBe('"#654321"');
    // The kit’s own standing intensity, so choosing it back prints nothing.
    expect(
      attributes(snippet({ variant: "gradient", glowIntensity: "subtle" })),
    ).not.toContain("glowIntensity");
  });

  it("prints the verdict the field wears, and not the absence of one", () => {
    expect(attributes(snippet())).not.toContain("validationStatus");
    expect(valueOf(snippet({ validationStatus: "error" }), "validationStatus")).toBe(
      '"error"',
    );
  });

  it("turns the trailing glyph into a button with one handler, not three props", () => {
    const decoration = snippet({ trailingIcon: "EyeOpen", trailingClickable: false });
    expect(valueOf(decoration, "trailingIcon")).toBe('"EyeOpen"');
    expect(decoration).not.toContain("onTrailingIconClick");
    const button = snippet({ trailingIcon: "EyeOpen", trailingClickable: true });
    const handler = valueOf(button, "onTrailingIconClick");
    expect(handler).toContain("setLastAction(");
    expect(handler).toContain("=>");
    // One handler for the whole affordance, however many levers set it.
    expect(openingTag(button).match(/onTrailingIconClick/g)).toHaveLength(1);
  });

  it("keeps a label for a button that does not exist out of the snippet", () => {
    const code = snippet({ trailingIcon: "EyeOpen", trailingIconLabel: "Reveal" });
    expect(code).not.toContain("trailingIconLabel");
    const labelled = snippet({
      trailingIcon: "EyeOpen",
      trailingClickable: true,
      trailingIconLabel: "Reveal the code",
    });
    expect(valueOf(labelled, "trailingIconLabel")).toBe('"Reveal the code"');
  });

  it("hands the classes to the two different elements they belong to", () => {
    const code = snippet({ className: "max-w-sm", inputClassName: "tabular-nums" });
    expect(valueOf(code, "className")).toBe('"max-w-sm"');
    expect(valueOf(code, "inputClassName")).toBe('"tabular-nums"');
  });

  it("names the field when no label element can", () => {
    expect(valueOf(snippet({ ariaLabel: "Work email" }), "aria-label")).toBe(
      '"Work email"',
    );
  });

  it("prints the two structural flags as bare flags", () => {
    const code = snippet({ unstyled: true, fullHeight: true });
    expect(openingTag(code)).toContain(" unstyled");
    expect(openingTag(code)).toContain(" fullHeight");
    expect(openingTag(code)).not.toContain("unstyled=");
    expect(openingTag(code)).not.toContain("fullHeight=");
  });

  it("wraps the field in the row it is actually sitting in", () => {
    const code = snippet({ ...EVERY_LEVER, inFieldRow: true });
    expect(code).toContain('import { FieldRow, Input } from "@cjlapao/ui-kit";');
    expect(code).toContain('<FieldRow gap="md">');
    expect(code).toContain("</FieldRow>");
    // And the row is markup, never an invented prop.
    expect(attributes(code)).not.toContain("inFieldRow");
    expect(attributes(code)).not.toContain("inRow");
    expect(snippet({ inFieldRow: false })).not.toContain("FieldRow");
  });

  it("prints every lever in the order the reader meets them", () => {
    const code = snippet({ ...EVERY_LEVER, inFieldRow: true });
    expect(attributes(code)).toEqual([
      "defaultValue",
      "type",
      "placeholder",
      "name",
      "maxLength",
      "readOnly",
      "required",
      "disabled",
      "size",
      "lines",
      "variant",
      "tone",
      "fillTone",
      "glowIntensity",
      "gradientFrom",
      "gradientTo",
      "validationStatus",
      "leadingIcon",
      "trailingIcon",
      "onTrailingIconClick",
      "trailingIconLabel",
      "unstyled",
      "fullHeight",
      "className",
      "inputClassName",
      "aria-label",
      "onChange",
    ]);
  });

  it("keeps every printed attribute a documented row of the table it is read with", () => {
    const code = snippet({ ...EVERY_LEVER, inFieldRow: true });
    const rows = new Set(
      INPUT_PROPS.flatMap((row) =>
        row.name
          .split("/")
          .map((token) => token.trim().replace(/ .*/, ""))
          .filter(Boolean),
      ),
    );
    for (const prop of attributes(code)) {
      if (prop === "onChange") continue;
      expect(rows.has(prop), `${prop} has no PropsTable row`).toBe(true);
    }
  });

  it("documents every prop the playground can print, and nothing it cannot", () => {
    const printable = new Set<string>();
    for (const field of inputConfig.fields) {
      if (field.prop === null) continue;
      printable.add(field.prop ?? field.id);
    }
    const documented = new Set(
      INPUT_PROPS.flatMap((row) =>
        row.name
          .split("/")
          .map((token) => token.trim().replace(/ .*/, ""))
          .filter(Boolean),
      ),
    );
    for (const prop of printable) {
      expect(documented.has(prop), `${prop} is printed but not documented`).toBe(true);
    }
    // The props the page documents that the playground leaves alone.
    expect(documented.has("color")).toBe(true);
    expect(documented.has("wrapperClassName")).toBe(true);
    expect(documented.has("ref")).toBe(true);
  });

  it("prints no citation anywhere a reader copies from", () => {
    const code = snippet({ ...EVERY_LEVER, inFieldRow: true });
    expect(code).not.toMatch(/\(:\d+\)/);
    expect(code).not.toMatch(/\.tsx?:\d+/);
  });
});
