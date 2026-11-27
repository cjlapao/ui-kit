import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  keyValueArrayFieldCode,
  keyValueArrayFieldConfig,
} from "./keyValueArrayFieldPlayground";
import {
  EMPTY_STATE_OVERRIDE,
  HELP,
  HINT,
  KEY_LABEL_OVERRIDE,
  LABEL,
  REPEATED_KEY,
  REPEATED_VALUE,
  SEED_ROWS,
} from "./keyValueArrayFieldFixture";
import {
  ARRAY_PROPS,
  ROW_PROPS,
  SURFACE_PROPS,
} from "./KeyValueArrayFieldPage";
import duplicateKeysCode from "./examples/DuplicateKeys.tsx?raw";
import environmentVariablesCode from "./examples/EnvironmentVariables.tsx?raw";
import rowHuesCode from "./examples/RowHues.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import surfacesCode from "./examples/Surfaces.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never
 * pixels. One config prints one component, which makes the question narrow:
 * does each control move the attribute its label names, and only that one?
 *
 *   • the tag carries only attributes some table on the page documents;
 *   • a prop at its documented default is not printed at all, so the snippet at
 *     rest is the smallest honest call rather than a transcription of the type;
 *   • the array is the value — the rows print as the pairs the stage is holding,
 *     and never as the text of their inputs;
 *   • a switch prints as a bare flag when on and as `={false}` when it is a
 *     default being refused, which are different claims.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of keyValueArrayFieldConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(keyValueArrayFieldConfig, state);
  return keyValueArrayFieldCode({ state, data: {}, h });
};

/** The opening tag of one component, brace- and quote-aware. */
const openingTag = (code: string, tag: string): string => {
  // `<KeyValuePair[]` in the two annotations is not the tag, so an occurrence
  // whose next character is still part of a word is skipped.
  let start = -1;
  for (
    let at = code.indexOf(`<${tag}`);
    at !== -1;
    at = code.indexOf(`<${tag}`, at + 1)
  ) {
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

const TABLES = [ARRAY_PROPS, ROW_PROPS, SURFACE_PROPS];

/** Every prop name the three tables document between them. */
const documented = (): Set<string> => {
  const names = new Set<string>();
  for (const rows of TABLES) {
    for (const row of rows) {
      for (const part of row.name.split("/")) {
        const name = part.trim();
        if (name) names.add(name);
      }
    }
  }
  return names;
};

/** What a control is pushed to so that it differs from its own default. */
const TEXT_PROBE: Record<string, string> = {
  label: "Release notes",
  hint: HINT,
  help: HELP,
  error: "At least one entry is required.",
  keyLabel: KEY_LABEL_OVERRIDE,
  valueLabel: "Setting value",
  addLabel: "Add setting",
  emptyState: EMPTY_STATE_OVERRIDE,
};
const CUSTOM_PROBE: Record<string, string> = {
  tone: "amber",
  inputTone: "rose",
  fillTone: "emerald",
};
/** A `when` cannot be derived, so the state its gate wants is spelled out. */
const DEPENDS: Record<string, Partial<PlaygroundState>> = {
  glassOpacity: { variant: "glass" },
  vibrancy: { variant: "glass" },
  specularMode: { variant: "glass" },
};

const probe = (field: PlaygroundField): PlaygroundValue | undefined => {
  if (field.kind === "choice") {
    const other = (field.options ?? []).find(
      (option) => option.value !== field.default,
    );
    return other?.value ?? field.default;
  }
  if (field.kind === "toggle") return !(field.default ?? false);
  if (field.kind === "number") return 5;
  if (field.kind === "text") return TEXT_PROBE[field.id] ?? "probe";
  return CUSTOM_PROBE[field.id];
};

/** Every control pushed away from its default at once. */
const EVERY_STATE: Partial<PlaygroundState> = (() => {
  const state: Partial<PlaygroundState> = {};
  for (const field of keyValueArrayFieldConfig.fields) {
    const value = probe(field);
    if (value === undefined) continue;
    state[field.id] = value as PlaygroundValue;
    Object.assign(state, DEPENDS[field.id] ?? {});
  }
  return state;
})();

/**
 * `hasCitation` is a label rule and reads source code as a citation when a call
 * takes a number, so generated code and the examples are swept for the shapes
 * that are only ever citations: a parenthesised colon-digit, a file name with a
 * line, or a bare range.
 */
const CODE_CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;

describe("key-value-array-field snippet", () => {
  it("prints a component a reader can paste, with the array in it", () => {
    const code = snippet();
    expect(code.startsWith('import { useState } from "react";')).toBe(true);
    expect(code).toContain(
      'import { KeyValueArrayField, type KeyValuePair } from "@cjlapao/ui-kit";',
    );
    expect(code).toContain("const ENTRIES: KeyValuePair[] = [");
    expect(code).toContain(`{ key: "${SEED_ROWS[0].key}", value: "${SEED_ROWS[0].value}" }`);
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain("const [pairs, setPairs] = useState<KeyValuePair[]>(ENTRIES);");
    expect(code).toContain("<KeyValueArrayField");
    expect(code).toContain("value={pairs}");
    expect(code).toContain("onChange={setPairs}");
  });

  it("prints at rest the smallest call that says what the stage shows", () => {
    // The stage opens with a label, a hint and an explainer, so the snippet
    // owes all three words; every other prop is at its documented default and
    // therefore absent.
    expect(attributes(snippet(), "KeyValueArrayField")).toEqual([
      "value",
      "onChange",
      "label",
      "hint",
      "help",
    ]);
    expect(snippet()).toContain(`label="${LABEL}"`);
    expect(snippet()).toContain(`hint="${HINT}"`);
    expect(snippet()).not.toContain("variant");
    expect(snippet()).not.toContain("size");
  });

  it("names the group even when the reader empties the label", () => {
    // `label` is required and is the group's only name, so it is always printed
    // — including as the empty string the stage is then showing.
    expect(snippet({ label: "" })).toContain('label=""');
  });

  it("prints the rows the stage is holding, as pairs", () => {
    expect(snippet({ rows: "0" })).toContain("const ENTRIES: KeyValuePair[] = [];");
    const one = snippet({ rows: "1" });
    expect(one).toContain(`{ key: "${SEED_ROWS[0].key}", value: "${SEED_ROWS[0].value}" }`);
    expect(one).not.toContain(SEED_ROWS[1].key);
  });

  it("makes the repeated key visible in the array it prints", () => {
    const code = snippet({ duplicate: true });
    const repeats = code.split(`key: "${REPEATED_KEY}"`).length - 1;
    expect(repeats).toBe(2);
    expect(code).toContain(`value: "${REPEATED_VALUE}"`);
  });

  it("prints a prop only when the reader moved it", () => {
    for (const field of keyValueArrayFieldConfig.fields) {
      const prop = field.prop;
      if (!prop) continue;
      const value = probe(field);
      if (value === undefined) continue;
      const code = snippet(
        Object.assign({ [field.id]: value }, DEPENDS[field.id] ?? {}),
      );
      // The words the stage opens with are in the resting tag already; for the
      // rest this is the diff, and either way the question is the same: does
      // this control reach the attribute its label names?
      expect(
        attributes(code, "KeyValueArrayField"),
        `${field.id} prints nothing`,
      ).toContain(prop);
    }
  });

  it("refuses a default-true prop with an explicit false", () => {
    // `flagDuplicateKeys` and `isVisible` are on unless the reader says so, and
    // "off" is a different claim from "absent".
    expect(snippet({ flag: false })).toContain("flagDuplicateKeys={false}");
    expect(snippet({ visible: false })).toContain("isVisible={false}");
    expect(snippet({ flag: true })).not.toContain("flagDuplicateKeys");
    expect(snippet({ visible: true })).not.toContain("isVisible");
  });

  it("prints a switch that defaults off as a bare flag", () => {
    expect(snippet({ disabled: true })).toContain("disabled");
    expect(snippet({ disabled: true })).not.toContain("disabled={true}");
    expect(snippet({ raised: true })).toContain("raisedSurface");
  });

  it("leaves the cap out until there is one, then prints a number", () => {
    expect(snippet()).not.toContain("maxRows");
    expect(snippet({ maxRows: 0 })).not.toContain("maxRows");
    expect(snippet({ maxRows: 3 })).toContain("maxRows={3}");
    expect(snippet({ maxRows: 3 })).not.toContain('maxRows="3"');
  });

  it("prints the copy the reader typed and nothing for the copy they cleared", () => {
    expect(snippet({ keyLabel: "" })).not.toContain("keyLabel");
    expect(snippet({ keyLabel: KEY_LABEL_OVERRIDE })).toContain(
      `keyLabel="${KEY_LABEL_OVERRIDE}"`,
    );
    expect(snippet({ error: "" })).not.toContain("error");
    expect(snippet({ addLabel: "Add setting" })).toContain('addLabel="Add setting"');
    expect(snippet({ emptyState: EMPTY_STATE_OVERRIDE })).toContain(
      `emptyState="${EMPTY_STATE_OVERRIDE}"`,
    );
  });

  it("keeps the glass props off an opaque card", () => {
    const state = { glassOpacity: "clear", vibrancy: "low", specularMode: "classic" };
    expect(snippet(state)).not.toContain("glassOpacity");
    expect(snippet(state)).not.toContain("vibrancy");
    expect(snippet(state)).not.toContain("specularMode");
    const glass = snippet(Object.assign({ variant: "glass" }, state));
    expect(glass).toContain('glassOpacity="clear"');
    expect(glass).toContain('vibrancy="low"');
    expect(glass).toContain('specularMode="classic"');
  });

  it("lets the card decide the sheen without saying so", () => {
    const glass = snippet({ variant: "glass", specularMode: "" });
    expect(glass).not.toContain("specularMode");
  });

  it("prints a hue only when one was picked", () => {
    expect(snippet()).not.toContain("inputTone");
    expect(snippet()).not.toContain("inputFillTone");
    expect(snippet({ inputTone: "rose" })).toContain('inputTone="rose"');
    expect(snippet({ fillTone: "emerald" })).toContain('inputFillTone="emerald"');
    expect(snippet({ tone: "none" })).not.toContain("tone=");
    expect(snippet({ tone: "amber" })).toContain('tone="amber"');
  });

  it("documents every attribute it prints", () => {
    const names = documented();
    const printed = new Set<string>();
    for (const code of [snippet(), snippet(EVERY_STATE)]) {
      for (const name of attributes(code, "KeyValueArrayField")) printed.add(name);
    }
    for (const name of printed) {
      expect(names.has(name), `${name} is printed but documented nowhere`).toBe(true);
    }
    expect(printed.size).toBeGreaterThan(10);
  });

  it("documents every prop its controls can reach", () => {
    const names = documented();
    for (const field of keyValueArrayFieldConfig.fields) {
      if (!field.prop) continue;
      expect(names.has(field.prop), `${field.prop} has a control but no row`).toBe(true);
    }
  });

  it("leads every labelled control with the prop it moves", () => {
    for (const field of keyValueArrayFieldConfig.fields) {
      if (!field.prop) continue;
      expect(field.label.startsWith(`${field.prop} —`), field.label).toBe(true);
    }
  });

  it("keeps source references out of the snippet and out of the examples", () => {
    expect(CODE_CITATION.test(snippet())).toBe(false);
    expect(CODE_CITATION.test(snippet(EVERY_STATE))).toBe(false);
    const examples = [
      duplicateKeysCode,
      environmentVariablesCode,
      rowHuesCode,
      statesCode,
      surfacesCode,
    ];
    expect(examples).toHaveLength(5);
    for (const code of examples) {
      expect(CODE_CITATION.test(code), "an example carries a line reference").toBe(false);
      expect(code).toContain("from \"@cjlapao/ui-kit\"");
    }
  });

  it("keeps source references out of every reader-facing word", () => {
    for (const field of keyValueArrayFieldConfig.fields) {
      expect(hasCitation(field.label), field.label).toBe(false);
    }
    for (const group of keyValueArrayFieldConfig.groups) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
  });
});
