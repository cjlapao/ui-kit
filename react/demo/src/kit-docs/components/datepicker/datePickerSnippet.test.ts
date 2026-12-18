import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { datePickerCode, datePickerConfig } from "./datePickerPlayground";
import {
  ARIA_LABEL,
  DATE_FORMAT,
  MAX_DATE,
  MIN_DATE,
  PLACEHOLDER,
  RANGE_PLACEHOLDER,
} from "./datePickerFixture";
import { CATALOG_PROPS, FIELD_PROPS, VALUE_PROPS } from "./DatePickerPage";
import constraintsCode from "./examples/Constraints.tsx?raw";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import formFieldCode from "./examples/FormField.tsx?raw";
import inlineCode from "./examples/Inline.tsx?raw";
import singleAndRangeCode from "./examples/SingleAndRange.tsx?raw";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import validationCode from "./examples/Validation.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";

/**
 * The Code view is the page's promise, so this file reads text and never pixels.
 * One config prints one component, which puts a narrower question than most
 * pages face: does each control move the attribute the label names, and only
 * that one? So every rule here is a rule about the single tag:
 *
 *   • the tag carries only attributes some table on the page documents;
 *   • a prop at its documented default is not printed at all, so the snippet at
 *     rest is the smallest honest call, not a transcription of the type;
 *   • a switch prints as a bare flag when on and as `={false}` when it is a
 *     default being refused — the two are different claims;
 *   • the value is a `Date`, or the pair a range is, and the text of the field
 *     is never printed as though it were the value.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of datePickerConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(datePickerConfig, state);
  return datePickerCode({ state, data: {}, h });
};

/** The opening tag of one component, brace- and quote-aware. */
const openingTag = (code: string, tag: string): string => {
  // `<DatePicker` is also the prefix of `useState<DatePickerValue>`, so an
  // occurrence whose next character is still part of a word is not the tag.
  let start = -1;
  for (let at = code.indexOf(`<${tag}`); at !== -1; at = code.indexOf(`<${tag}`, at + 1)) {
    const next = code[at + tag.length + 1];
    if (next === undefined || /[\s/>]/.test(next)) {
      start = at;
      break;
    }
  }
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
    [...VALUE_PROPS, ...FIELD_PROPS, ...CATALOG_PROPS].map((row) => row.name.trim()),
  );

const TABLES = [VALUE_PROPS, FIELD_PROPS, CATALOG_PROPS];

/** What a control is pushed to so that it differs from its own default. */
const TEXT_PROBE: Record<string, string> = {
  dateFormat: "yyyy-MM-dd",
  placeholder: "Ship on",
  ariaLabel: ARIA_LABEL,
  minDate: MIN_DATE,
  maxDate: MAX_DATE,
};
const CUSTOM_PROBE: Record<string, string> = { tone: "rose", fillTone: "rose" };
/** A `when` cannot be derived, so the state its gate wants is spelled out. */
const DEPENDS: Record<string, Partial<PlaygroundState>> = {
  selectOther: { otherMonths: true },
};

const probe = (field: PlaygroundField): PlaygroundValue | undefined => {
  if (field.kind === "choice") {
    const other = (field.options ?? []).find(
      (option) => option.value !== field.default,
    );
    return other?.value ?? field.default;
  }
  if (field.kind === "toggle") return !(field.default ?? false);
  if (field.kind === "text") return TEXT_PROBE[field.id] ?? "probe";
  return CUSTOM_PROBE[field.id];
};

/** Every control pushed away from its default at once. */
const EVERY_STATE: Partial<PlaygroundState> = (() => {
  const state: Partial<PlaygroundState> = {};
  for (const field of datePickerConfig.fields) {
    const value = probe(field);
    if (value === undefined) continue;
    state[field.id] = value as PlaygroundValue;
    Object.assign(state, DEPENDS[field.id] ?? {});
  }
  return state;
})();

/**
 * `hasCitation` is a label rule and reads source code as a citation when a call
 * takes a number — `new Date(2026, 5, 12)` looks like a line range to it. Code
 * is therefore swept for the shapes that are only ever citations: a parenthesised
 * colon-digit, a file name with a line, or a bare range.
 */
const CODE_CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;

describe("datepicker snippet", () => {
  it("prints a component a reader can paste, with its value in it", () => {
    const code = snippet();
    expect(code.startsWith('import { useState } from "react";')).toBe(true);
    expect(code).toContain(
      'import { DatePicker, type DatePickerValue } from "@cjlapao/ui-kit";',
    );
    expect(code).toContain("const VALUE: DatePickerValue = new Date(2026, 5, 12);");
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain("const [value, setValue] = useState<DatePickerValue>(VALUE);");
    expect(code).toContain("<DatePicker");
    expect(code).toContain("/>");
  });

  it("keeps the value a date and the text out of the tag", () => {
    const code = snippet();
    expect(code).toContain("value={value}");
    expect(code).toContain("onChange={setValue}");
    expect(code).not.toContain("defaultValue=");
    expect(code).not.toContain(`value=${JSON.stringify(PLACEHOLDER)}`);
    // The single date is a Date; a range is the pair the field shows joined by
    // the kit's own separator, never a string.
    const range = snippet({ mode: "range" });
    expect(range).toContain("const VALUE: DatePickerValue = [new Date(2026, 5, 3), new Date(2026, 5, 9)];");
    expect(range).toContain('selectionMode="range"');
    expect(range).toContain(`placeholder="${RANGE_PLACEHOLDER}"`);
  });

  it("prints at rest the smallest call that says what the stage shows", () => {
    expect(attributes(snippet(), "DatePicker")).toEqual(["value", "onChange", "placeholder"]);
    expect(snippet()).toContain(`placeholder="${PLACEHOLDER}"`);
  });

  it("prints a prop only when the reader moved it", () => {
    const atRest = attributes(snippet(), "DatePicker");
    for (const field of datePickerConfig.fields) {
      if (!field.prop || field.prop === "placeholder") continue;
      const value = probe(field);
      if (value === undefined) continue;
      const code = snippet(Object.assign({ [field.id]: value }, DEPENDS[field.id] ?? {}));
      expect(
        attributes(code, "DatePicker").filter((name) => !atRest.includes(name)),
        `${field.id} prints nothing`,
      ).toContain(field.prop);
    }
  });

  it("names each control by the prop it moves", () => {
    for (const field of datePickerConfig.fields) {
      if (!field.prop) continue;
      expect(field.label.startsWith(`${field.prop} —`), field.label).toBe(true);
    }
  });

  it("prints a switch on as a flag and a refused default as a negation", () => {
    for (const id of ["readonly", "disabled", "inline", "showClear", "showButtonBar", "raised"]) {
      const field = datePickerConfig.fields.find((each) => each.id === id)!;
      const code = snippet({ [id]: true });
      expect(openingTag(code, "DatePicker"), id).toContain(` ${field.prop}`);
      expect(code, id).not.toContain(`${field.prop}={true}`);
    }
    // Two switches default to on, so printing them means refusing them.
    expect(openingTag(snippet({ showOnFocus: false }), "DatePicker")).toContain(
      "showOnFocus={false}",
    );
    expect(openingTag(snippet({ hideOnSelect: false }), "DatePicker")).toContain(
      "hideOnSelect={false}",
    );
    expect(openingTag(snippet({ showOnFocus: true }), "DatePicker")).not.toContain("showOnFocus");
    expect(openingTag(snippet({ hideOnSelect: true }), "DatePicker")).not.toContain("hideOnSelect");
  });

  it("prints a number where the prop is a number", () => {
    expect(snippet({ weekStart: "0" })).toContain("weekStartsOn={0}");
    expect(snippet({ weekStart: "1" })).not.toContain("weekStartsOn");
    expect(snippet({ weekStart: "0" })).not.toContain('weekStartsOn="0"');
  });

  it("keeps the calendar's two switches distinct, and one behind the other", () => {
    // Neighbour days are drawn by default, so refusing them is what prints.
    expect(snippet({ otherMonths: true })).not.toContain("showOtherMonths");
    expect(snippet({ otherMonths: false })).toContain("showOtherMonths={false}");
    expect(snippet({ otherMonths: false, selectOther: true })).not.toContain(
      "selectOtherMonths",
    );
    expect(snippet({ otherMonths: true, selectOther: true })).toContain("selectOtherMonths");
    // Turning the neighbour days off is the default, so it is the printing that
    // is the claim; the second switch can only ever be printed with the first.
    expect(snippet({ otherMonths: false, selectOther: true })).not.toContain(
      "selectOtherMonths",
    );
  });

  it("prints the field's own words and keeps the prompt the mode brings", () => {
    expect(snippet({ dateFormat: "yyyy-MM-dd" })).toContain(
      'dateFormat="yyyy-MM-dd"',
    );
    expect(snippet({ dateFormat: DATE_FORMAT })).not.toContain("dateFormat=");
    expect(snippet({ ariaLabel: ARIA_LABEL })).toContain(`ariaLabel="${ARIA_LABEL}"`);
    expect(snippet({ ariaLabel: "" })).not.toContain("ariaLabel=");
    expect(snippet({ placeholder: "" })).toContain(`placeholder="${PLACEHOLDER}"`);
    expect(snippet({ mode: "range", placeholder: "" })).toContain(
      `placeholder="${RANGE_PLACEHOLDER}"`,
    );
    expect(snippet({ placeholder: "Ship on" })).toContain('placeholder="Ship on"');
  });

  it("prints a hue only when it is not the kit's own", () => {
    expect(snippet({ tone: "blue" })).not.toContain("tone=");
    expect(snippet({ tone: "rose" })).toContain('tone="rose"');
    expect(snippet({ fillTone: "" })).not.toContain("inputFillTone");
    expect(snippet({ fillTone: "rose" })).toContain('inputFillTone="rose"');
    // `glowIntensity` only shows itself on the gradient variant, but the prop is
    // the reader's to print whenever they moved it.
    expect(snippet({ glow: "strong" })).toContain('glowIntensity="strong"');
  });

  it("prints the window as the strings the component accepts", () => {
    expect(snippet({ minDate: MIN_DATE })).toContain(`minDate="${MIN_DATE}"`);
    expect(snippet({ maxDate: MAX_DATE })).toContain(`maxDate="${MAX_DATE}"`);
    expect(snippet({ minDate: "", maxDate: "" })).not.toContain("minDate");
    expect(snippet({ minDate: "", maxDate: "" })).not.toContain("maxDate");
  });

  it("keeps the card's surface, tint and corner on the card", () => {
    const code = snippet({ panelVariant: "elevated", panelTone: "amber", panelCorner: "sharp" });
    const opening = openingTag(code, "DatePicker");
    expect(opening).toContain('panelVariant="elevated"');
    expect(opening).toContain('panelTone="amber"');
    expect(opening).toContain('panelCorner="sharp"');
    expect(snippet()).not.toContain("panelVariant");
    expect(snippet()).not.toContain("panelTone");
    expect(snippet()).not.toContain("panelCorner");
  });

  it("keeps every attribute on the tag whose table documents it", () => {
    const names = documented();
    const sweeps: Partial<PlaygroundState>[] = [
      {},
      { mode: "range" },
      EVERY_STATE,
      { mode: "range", inline: true, otherMonths: false },
    ];
    for (const changes of sweeps) {
      const code = snippet(changes);
      for (const attribute of attributes(code, "DatePicker")) {
        expect(names.has(attribute), `DatePicker prints ${attribute}`).toBe(true);
      }
    }
  });

  it("documents every prop it prints, in a table it actually renders", () => {
    for (const table of TABLES) {
      expect(table.length).toBeGreaterThan(4);
      for (const row of table) {
        expect(String(row.description).length).toBeGreaterThan(20);
      }
    }
    const names = documented();
    for (const field of datePickerConfig.fields) {
      if (!field.prop) continue;
      expect(names.has(field.prop), `${field.prop} is printed but never documented`).toBe(true);
    }
    for (const name of ["value", "onChange", "selectionMode", "minDate", "panelClassName"]) {
      expect(names.has(name), name).toBe(true);
    }
  });

  it("carries no line number and no file name in anything it prints", () => {
    const sweeps: Partial<PlaygroundState>[] = [
      {},
      EVERY_STATE,
      { mode: "range" },
      { inline: true },
      { appendTo: "self", showButtonBar: true, status: "error" },
    ];
    for (const changes of sweeps) {
      const code = snippet(changes);
      // `hasCitation` is a label rule; on source it reads `new Date(2026, 5, 12)`
      // as a line range, so generated code is swept for citation shapes only.
      expect(CODE_CITATION.test(code), "the snippet carries a line reference").toBe(false);
    }
  });

  it("carries no line number in the examples it renders", () => {
    const examples = [
      constraintsCode,
      everyToneCode,
      formFieldCode,
      inlineCode,
      singleAndRangeCode,
      sizeLadderCode,
      validationCode,
      variantsCode,
    ];
    expect(examples).toHaveLength(8);
    for (const code of examples) {
      expect(CODE_CITATION.test(code), "an example carries a line reference").toBe(false);
      expect(code).toContain("from \"@cjlapao/ui-kit\"");
    }
  });

  it("keeps source references out of every reader-facing word", () => {
    for (const field of datePickerConfig.fields) {
      expect(hasCitation(field.label), field.label).toBe(false);
      // `note` belongs to the shared half of the union, not to every member.
      const note = (field as { note?: string }).note;
      if (note) expect(hasCitation(note), field.label).toBe(false);
    }
    for (const group of datePickerConfig.groups) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
  });
});
