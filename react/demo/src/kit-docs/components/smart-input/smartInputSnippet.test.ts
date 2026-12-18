import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { smartInputCode, smartInputConfig } from "./smartInputPlayground";
import {
  ARIA_LABEL,
  CUSTOM_VALUES,
  GROUPS,
  PLACEHOLDER,
  SAMPLES,
  SEED_VALUE,
  UNRESOLVED_NAME,
  defaultGroupsInUse,
  missingTokens,
  tokensIn,
} from "./smartInputFixture";
import {
  FIELD_PROPS,
  SURFACE_PROPS,
  VALUE_PROPS,
} from "./SmartInputPage";
import customResolverCode from "./examples/CustomResolver.tsx?raw";
import environmentConfigCode from "./examples/EnvironmentConfig.tsx?raw";
import missingVariablesCode from "./examples/MissingVariables.tsx?raw";
import readonlyTwinCode from "./examples/ReadonlyTwin.tsx?raw";
import surfacesCode from "./examples/Surfaces.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never
 * pixels. One config prints one component, which keeps the question narrow:
 * does each control move the attribute its label names, and only that one?
 *
 *   • the tag carries only attributes some table on the page documents;
 *   • a prop at its documented default is not printed at all, so the snippet at
 *     rest is the smallest honest call rather than a transcription of the type;
 *   • the string is the value — the snippet prints the value the stage opens
 *     with and only the groups its tokens actually name;
 *   • a switch prints as a bare flag when on and as `={false}` when it is a
 *     default being refused, which are different claims.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of smartInputConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(smartInputConfig, state);
  return smartInputCode({ state, data: {}, h });
};

/** The opening tag of one component, brace- and quote-aware. */
const openingTag = (code: string, tag: string): string => {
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

const TABLES = [VALUE_PROPS, FIELD_PROPS, SURFACE_PROPS];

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
  placeholder: "Branch name, or press + to insert",
  ariaLabel: "Release branch",
};
const CUSTOM_PROBE: Record<string, string> = {
  tone: "amber",
  fillTone: "rose",
};
/** A `when` cannot be derived, so the state its gate wants is spelled out. */
const DEPENDS: Record<string, Partial<PlaygroundState>> = {
  rows: { multiline: true },
  glow: { variant: "gradient" },
  specular: { host: "glass" },
  vibrancy: { host: "glass" },
  glassOpacity: { host: "glass" },
};

const probe = (field: PlaygroundField): PlaygroundValue | undefined => {
  if (field.kind === "choice") {
    const other = (field.options ?? []).find(
      (option) => option.value !== field.default,
    );
    return other?.value ?? field.default;
  }
  if (field.kind === "toggle") return !(field.default ?? false);
  if (field.kind === "number") return 6;
  if (field.kind === "text") return TEXT_PROBE[field.id] ?? "probe";
  return CUSTOM_PROBE[field.id];
};

/** Every control pushed away from its default at once. */
const EVERY_STATE: Partial<PlaygroundState> = (() => {
  const state: Partial<PlaygroundState> = {};
  for (const field of smartInputConfig.fields) {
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

describe("smart-input snippet", () => {
  it("prints a component a reader can paste, with the value in it", () => {
    const code = snippet();
    expect(code.startsWith('import { useState } from "react";')).toBe(true);
    expect(code).toContain("  SmartInput,");
    expect(code).toContain('} from "@cjlapao/ui-kit";');
    expect(code).toContain("const GROUPS: SmartVariableGroup[] = [");
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain(`useState(${JSON.stringify(SEED_VALUE)})`);
    expect(code).toContain("<SmartInput");
    expect(code).toContain("value={value}");
    expect(code).toContain("onChange={setValue}");
  });

  it("prints at rest the smallest call that says what the stage shows", () => {
    // The stage opens with a prompt and a name the component does not promise;
    // every other prop sits at its documented default and is therefore absent.
    expect(attributes(snippet(), "SmartInput")).toEqual([
      "value",
      "onChange",
      "placeholder",
      "aria-label",
    ]);
    expect(snippet()).toContain(`placeholder="${PLACEHOLDER}"`);
    expect(snippet()).toContain(`aria-label="${ARIA_LABEL}"`);
    expect(snippet()).not.toContain("variant");
    expect(snippet()).not.toContain("panelVariant");
    expect(snippet()).not.toContain("size=");
  });

  it("prints only the groups the value actually names", () => {
    const url = snippet({ sample: "url" });
    expect(url).toContain('id: "global"');
    expect(url).toContain('id: "deploy"');
    expect(url).toContain('key: "APP_NAME"');
    expect(url).toContain('key: "REGION"');
    // The service group is nowhere in that value, and neither is a deploy
    // variable the value does not mention.
    expect(url).not.toContain('id: "service"');
    expect(url).not.toContain('key: "REPLICAS"');
    expect(snippet({ sample: "env" })).toContain('id: "service"');
  });

  it("counts the tokens the way the kit reads them", () => {
    // The scanner behind the stage's report has to agree with the kit's own
    // grammar: every sample token splits into a group and a name, and the one
    // planted typo is the only name in any sample no group declares.
    for (const value of Object.values(SAMPLES)) {
      for (const sight of tokensIn(value)) {
        expect(sight.group, sight.token).not.toBe("");
        expect(sight.name, sight.token).not.toBe("");
      }
    }
    expect(missingTokens(SEED_VALUE).map((sight) => sight.name)).toEqual([
      UNRESOLVED_NAME,
    ]);
    // A picker needs something to offer, so a token-free value still gets the
    // first group the caller declared rather than an empty card.
    expect(defaultGroupsInUse("")).toEqual([GROUPS[0]]);
    expect(defaultGroupsInUse(SEED_VALUE).map((group) => group.id)).toEqual([
      "global",
      "deploy",
    ]);
  });

  it("hands the component the resolver the stage is holding", () => {
    const code = snippet({ resolver: true });
    expect(code).toContain("  type SmartVariableResolver,");
    expect(code).toContain("const resolve: SmartVariableResolver = (variable) => {");
    expect(code).toContain("resolve={resolve}");
    // A resolver always answers, so the unknown name is answered, not skipped.
    expect(code).toContain('state: "missing"');
    expect(code).toContain('state: "runtime"');
    expect(code).toContain(`BUILD_ID: "${CUSTOM_VALUES.BUILD_ID}"`);
    expect(snippet()).not.toContain("resolve={resolve}");
    expect(snippet()).not.toContain("SmartVariableResolver");
  });

  it("prints a prop only when the reader moved it", () => {
    for (const field of smartInputConfig.fields) {
      const prop = field.prop;
      if (!prop) continue;
      const value = probe(field);
      if (value === undefined) continue;
      const code = snippet(
        Object.assign({ [field.id]: value }, DEPENDS[field.id] ?? {}),
      );
      expect(
        attributes(code, "SmartInput"),
        `${field.id} prints nothing`,
      ).toContain(prop);
    }
  });

  it("refuses a default-true prop with an explicit false", () => {
    // Autocomplete and the missing flag are on unless the reader says so, and
    // "off" is a different claim from "absent".
    expect(snippet({ autocomplete: false })).toContain("autocomplete={false}");
    expect(snippet({ flagMissing: false })).toContain("flagMissing={false}");
    expect(snippet({ autocomplete: true })).not.toContain("autocomplete");
    expect(snippet({ flagMissing: true })).not.toContain("flagMissing");
  });

  it("prints a switch that defaults off as a bare flag", () => {
    expect(snippet({ multiline: true })).toContain("multiline");
    expect(snippet({ multiline: true })).not.toContain("multiline={true}");
    expect(snippet({ disabled: true })).toContain("disabled");
    expect(snippet({ disabled: true })).not.toContain("disabled={true}");
  });

  it("prints a line count only for a textarea that was resized", () => {
    // Hidden while the field is single-line, and at four lines it is only the
    // component's own default, so neither case prints anything.
    expect(snippet({ rows: 6 })).not.toContain("rows");
    expect(snippet({ multiline: true })).not.toContain("rows");
    expect(snippet({ multiline: true, rows: 6 })).toContain("rows={6}");
    expect(snippet({ multiline: true, rows: 6 })).not.toContain('rows="6"');
  });

  it("prints the copy the reader typed and nothing for the copy they cleared", () => {
    // The documented default for both is no copy at all, so clearing either one
    // prints neither — and the preview falls back to the kit's own words.
    expect(snippet({ placeholder: "" })).not.toContain("placeholder");
    expect(snippet({ ariaLabel: "" })).not.toContain("aria-label");
    expect(snippet({ placeholder: TEXT_PROBE.placeholder })).toContain(
      `placeholder="${TEXT_PROBE.placeholder}"`,
    );
    expect(snippet({ ariaLabel: TEXT_PROBE.ariaLabel })).toContain(
      `aria-label="${TEXT_PROBE.ariaLabel}"`,
    );
  });

  it("prints a hue only when one was picked", () => {
    expect(snippet()).not.toContain("tone=");
    expect(snippet()).not.toContain("inputFillTone");
    expect(snippet({ tone: "" })).not.toContain("tone=");
    expect(snippet({ tone: "blue" })).not.toContain("tone=");
    expect(snippet({ tone: "amber" })).toContain('tone="amber"');
    expect(snippet({ fillTone: "rose" })).toContain('inputFillTone="rose"');
  });

  it("keeps the picker card silent while the field decides it", () => {
    // All three are `auto`, which is the component's answer, not a value it
    // needs to be told; and the demo's card is not the component's business.
    expect(snippet()).not.toContain("panelTone");
    expect(snippet()).not.toContain("panelCorner");
    const moved = snippet({
      panelVariant: "glass",
      panelTone: "teal",
      panelCorner: "rounded-lg",
    });
    expect(moved).toContain('panelVariant="glass"');
    expect(moved).toContain('panelTone="teal"');
    expect(moved).toContain('panelCorner="rounded-lg"');
    expect(snippet({ host: "glass" })).not.toContain("host");
    expect(snippet({ host: "glass" })).not.toContain("vibrancy");
    expect(snippet({ host: "glass", vibrancy: "low" })).not.toContain("vibrancy");
  });

  it("documents every attribute it prints", () => {
    const names = documented();
    const printed = new Set<string>();
    for (const code of [snippet(), snippet(EVERY_STATE)]) {
      for (const name of attributes(code, "SmartInput")) printed.add(name);
    }
    for (const name of printed) {
      expect(names.has(name), `${name} is printed but documented nowhere`).toBe(true);
    }
    expect(printed.size).toBeGreaterThan(10);
  });

  it("documents every prop its controls can reach", () => {
    const names = documented();
    for (const field of smartInputConfig.fields) {
      if (!field.prop) continue;
      expect(names.has(field.prop), `${field.prop} has a control but no row`).toBe(true);
    }
  });

  it("leads every labelled control with the prop it moves", () => {
    for (const field of smartInputConfig.fields) {
      if (!field.prop) continue;
      expect(field.label.startsWith(`${field.prop} —`), field.label).toBe(true);
    }
  });

  it("keeps source references out of the snippet and out of the examples", () => {
    expect(CODE_CITATION.test(snippet())).toBe(false);
    expect(CODE_CITATION.test(snippet(EVERY_STATE))).toBe(false);
    const examples = [
      customResolverCode,
      environmentConfigCode,
      missingVariablesCode,
      readonlyTwinCode,
      surfacesCode,
    ];
    expect(examples).toHaveLength(5);
    for (const code of examples) {
      expect(CODE_CITATION.test(code), "an example carries a line reference").toBe(false);
      expect(code).toContain("from \"@cjlapao/ui-kit\"");
    }
  });

  it("keeps source references out of every reader-facing word", () => {
    for (const field of smartInputConfig.fields) {
      expect(hasCitation(field.label), field.label).toBe(false);
    }
    for (const group of smartInputConfig.groups) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
  });
});
