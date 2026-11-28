import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  DYNAMIC_FORM_FIELD_FIELDS,
  dynamicFormFieldCode,
  dynamicFormFieldConfig,
} from "./dynamicFormFieldPlayground";
import {
  MAP_SEED,
  PARAMETERS,
  UNKNOWN_TYPE,
  caption,
} from "./dynamicFormFieldFixture";
import plainFormCode from "./examples/PlainForm.tsx?raw";
import validationCode from "./examples/Validation.tsx?raw";
import valueTypesCode from "./examples/ValueTypes.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels. What the
 * Dynamic Form Field gets wrong when it is documented loosely, in five ways:
 *
 *   • at rest the call is the smallest honest one — `parameter`, `value` and `onChange` —
 *     because everything else sits at its documented default and the emitter keeps quiet;
 *   • the control is chosen by the *parameter*, so switching branch must rewrite the
 *     printed parameter object and nothing else; a `value_type` never becomes an attribute;
 *   • the levers that look like props but are not — which entry appears, what it holds —
 *     are the parameter and the seeded value, so they print as data, never as `type=` or
 *     `rows=` or `label=` on the tag;
 *   • a control whose label names a prop moves that attribute and only it, and a control the
 *     reader cannot see (glass props on an elevated card, list rows on a text field) cannot
 *     print at all;
 *   • what the component owns — `FormField`, the inner `Input`/`Select`/`Textarea`/`Checkbox`,
 *     the key/value editor, the help block, the aria wiring and the resolved entry style —
 *     never appears, because no caller can pass one.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of dynamicFormFieldConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(dynamicFormFieldConfig, state);
  return dynamicFormFieldCode({ state, h });
};

/** The end of the `<DynamicFormField …>` tag, respecting quotes and braces. */
const openEnd = (text: string): number => {
  const start = text.search(/<DynamicFormField[\s/>]/);
  if (start === -1) throw new Error(`no element printed:\n${text}`);
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i += 1) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0 && text.slice(i, i + 2) === "/>") return i + 2;
    if (depth === 0 && text[i] === ">") return i + 1;
  }
  throw new Error(`the field tag never closes:\n${text}`);
};

/** The attributes printed on the field, as `name` strings. */
const attributesOf = (text: string): string[] => {
  const end = openEnd(text);
  const tag = text.slice(text.search(/<DynamicFormField[\s/>]/), end);
  return (tag.match(/(?:^|\s)([A-Za-z][A-Za-z0-9_]*)=/g) ?? []).map((match) =>
    match.trim().replace(/=$/, ""),
  );
};

const tagText = (text: string): string => {
  const start = text.search(/<DynamicFormField[\s/>]/);
  return text.slice(start, openEnd(text));
};

/** Everything the component builds internally and no caller may pass. */
const FORBIDDEN = [
  "label=",
  "hint=",
  "help=",
  "htmlFor",
  "aria-",
  "role=",
  "required=",
  "aria-required",
  "validationStatus",
  "normalizeOptions",
  "INPUT_VARIANT_FOR_SURFACE",
  "getSurfaceAccentColor",
  "resolvedInputVariant",
  "fieldTone",
  "<Panel",
  "<FormField",
  "<Input",
  "<Select",
  "<Textarea",
  "<Checkbox",
  "<KeyValueArrayField",
  "<CollapsibleHelpText",
  "service_name=",
  "onBlur",
  "onFocus",
  "onKeyDown",
];

/** Every prop the interface declares, so nothing else is ever allowed on the tag. */
const REAL_PROPS = [
  "parameter",
  "value",
  "onChange",
  "error",
  "isVisible",
  "size",
  "variant",
  "tone",
  "corner",
  "padding",
  "inputVariant",
  "inputFillTone",
  "inputTone",
  "disabled",
  "readOnly",
  "helpTitle",
  "helpTone",
  "listRows",
  "className",
  "glassOpacity",
  "transparency",
  "vibrancy",
  "specularMode",
  "raisedSurface",
];

const PROBES: Record<string, PlaygroundValue> = {
  error: "Pick a region first",
  isVisible: false,
  disabled: true,
  readOnly: true,
  variant: "tonal",
  tone: "rose",
  corner: "rounded-lg",
  padding: "lg",
  size: "sm",
  inputVariant: "underline",
  inputTone: "rose",
  inputFillTone: "emerald",
  helpTitle: "Why it matters",
  helpTone: "amber",
  listRows: 7,
  className: "mt-4",
  glassOpacity: "frosted",
  transparency: "high",
  vibrancy: "low",
  specularMode: "halo",
  raisedSurface: true,
};

describe("the Code view at rest", () => {
  it("prints the three props a page genuinely has to supply", () => {
    const text = snippet();
    expect(attributesOf(text)).toEqual(["parameter", "value", "onChange"]);
    expect(text).toContain("parameter={PARAMETER}");
    expect(text).toContain("value={value}");
    expect(text).toContain("onChange={(service, key, next, trigger) =>");
  });

  it("prints the parameter as data, with its type spelled the kit's way", () => {
    const text = snippet();
    expect(text).toContain("const PARAMETER: CapsuleBlueprintParameter = {");
    expect(text).toContain('name: "Service name"');
    expect(text).toContain("value_type: CapsuleBlueprintValueType.String,");
    expect(text).toContain("is_required: true,");
    expect(text).toContain('hint: "Lowercase, no spaces.",');
    expect(text).toContain('help: "The name the service registers under.');
    // A blueprint field is never an attribute on the tag.
    expect(tagText(text)).not.toContain("value_type");
    expect(tagText(text)).not.toContain("is_required");
  });

  it("seeds the controlled value the branch is showing", () => {
    expect(snippet()).toContain('useState<DynamicFormFieldValue>("payments-api")');
    expect(snippet({ parameter: "replicas" })).toContain(
      "useState<DynamicFormFieldValue>(2)",
    );
    expect(snippet({ parameter: "tls" })).toContain(
      "useState<DynamicFormFieldValue>(true)",
    );
    expect(snippet({ parameter: "origins" })).toContain(
      'useState<DynamicFormFieldValue>(["https://app.example", "https://admin.example"])',
    );
    // An optional select genuinely opens with nothing chosen, which is the honest seed.
    expect(snippet({ parameter: "region" })).toContain('useState<DynamicFormFieldValue>("")');
    expect(snippet({ parameter: "region", selectValue: "eu-west-1" })).toContain(
      'useState<DynamicFormFieldValue>("eu-west-1")',
    );
  });

  it("hands a Map field its entries as their own typed constant", () => {
    const text = snippet({ parameter: "env" });
    expect(text).toContain("const ENTRIES: KeyValuePair[] = [");
    expect(text).toContain("useState<DynamicFormFieldValue>(ENTRIES)");
    expect(text).toContain('key: "NODE_ENV"');
    expect(text).toContain("import type { CapsuleBlueprintParameter, DynamicFormFieldValue, KeyValuePair }");
    expect(MAP_SEED).toHaveLength(1);
  });

  it("keeps the value type out of the imports when there is no value type", () => {
    const text = snippet({ parameter: "untyped" });
    expect(text).not.toContain("CapsuleBlueprintValueType");
    expect(text).toContain("import { DynamicFormField } from \"@cjlapao/ui-kit\";");
    expect(text).toContain("Nothing is drawn for this parameter");
  });

  it("casts an unknown value type rather than inventing an enum member", () => {
    const text = snippet({ parameter: "unknown" });
    expect(text).toContain(`value_type: "${UNKNOWN_TYPE}" as CapsuleBlueprintValueType,`);
    expect(text).toContain("CapsuleBlueprintValueType");
  });

  it("prints the line that reports what the page was told", () => {
    const text = snippet();
    expect(text).toContain('const [last, setLast] = useState("Nothing reported yet");');
    expect(text).toContain('<p className="mt-3 font-mono text-xs">{last}</p>');
    expect(text).toContain("import { useState } from \"react\";");
  });
});

/** The attributes the emitter would print, as `name=value` strings. */
const attrs = (changes: Partial<PlaygroundState> = {}): string[] => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(dynamicFormFieldConfig, state);
  return h.props({ fields: DYNAMIC_FORM_FIELD_FIELDS });
};

const attrName = (line: string): string => line.trim().split(/[={\s]/)[0];

/** The state a gated control needs before the reader can even see it. */
const CONTEXT: Record<string, Partial<PlaygroundState>> = {
  glassOpacity: { variant: "glass" },
  transparency: { variant: "glass" },
  vibrancy: { variant: "glass" },
  specularMode: { variant: "glass" },
  listRows: { parameter: "origins" },
};

describe("one control, one attribute", () => {
  for (const field of DYNAMIC_FORM_FIELD_FIELDS) {
    if (field.prop === null || field.prop === undefined) continue;
    const probe = PROBES[field.id];
    if (probe === undefined) continue;

    it(`moves ${field.prop} and nothing else`, () => {
      const name = String(field.prop);
      const context = CONTEXT[field.id] ?? {};
      const atRest = attrs(context);
      const moved = attrs({ ...context, [field.id]: probe });

      expect(atRest.some((line) => attrName(line) === name), `${name} printed at rest`).toBe(
        false,
      );
      const printed = moved.filter((line) => attrName(line) === name);
      expect(printed, `${name} never printed`).toHaveLength(1);
      expect(
        moved.filter((line) => !atRest.includes(line)),
        `more than ${name} moved`,
      ).toEqual(printed);
    });
  }

  it("prints the literals the way the props want them", () => {
    expect(tagText(snippet({ error: "Too short" }))).toContain('error="Too short"');
    expect(tagText(snippet({ isVisible: false }))).toContain("isVisible={false}");
    expect(tagText(snippet({ size: "sm" }))).toContain('size="sm"');
    expect(tagText(snippet({ variant: "plain" }))).toContain('variant="plain"');
    expect(tagText(snippet({ corner: "none" }))).toContain('corner="none"');
    expect(tagText(snippet({ inputVariant: "ghost" }))).toContain('inputVariant="ghost"');
    expect(tagText(snippet({ listRows: 9, parameter: "origins" }))).toContain("listRows={9}");
    expect(tagText(snippet({ className: "mt-4" }))).toContain('className="mt-4"');
    expect(tagText(snippet({ disabled: true }))).toMatch(/\sdisabled(\s|$)/);
    expect(tagText(snippet({ parameter: "replicas", readOnly: true }))).toMatch(
      /\sreadOnly(\s|$)/,
    );
  });

  it("leaves a hue alone while it is still the default", () => {
    expect(tagText(snippet({ tone: "none" }))).not.toContain("tone=");
    expect(tagText(snippet({ inputTone: "" }))).not.toContain("inputTone=");
    expect(tagText(snippet({ inputFillTone: "" }))).not.toContain("inputFillTone=");
    expect(tagText(snippet({ helpTone: "" }))).not.toContain("helpTone=");
    expect(tagText(snippet({ tone: "rose" }))).toContain('tone="rose"');
  });

  it("says nothing at all for an empty text control", () => {
    const text = tagText(snippet({ error: "", className: "", helpTitle: "" }));
    expect(text).not.toContain("error=");
    expect(text).not.toContain("className=");
    expect(text).not.toContain("helpTitle=");
  });
});

describe("a control the reader cannot see cannot print", () => {
  it("keeps the glass props off an opaque card", () => {
    const elevated = tagText(snippet({ glassOpacity: "frosted", vibrancy: "high" }));
    expect(elevated, "glass props reached an elevated card").not.toContain("glassOpacity");
    expect(elevated, "glass props reached an elevated card").not.toContain("vibrancy");

    const glass = tagText(
      snippet({ variant: "glass", glassOpacity: "frosted", vibrancy: "high" }),
    );
    expect(glass).toContain('glassOpacity="frosted"');
    expect(glass).toContain('vibrancy="high"');
  });

  it("keeps list rows off a field that is not a list", () => {
    const text = tagText(snippet({ listRows: 9 }));
    expect(text, "listRows reached a text field").not.toContain("listRows");
    expect(tagText(snippet({ listRows: 9, parameter: "origins" }))).toContain("listRows={9}");
  });

  it("keeps the help props off a parameter with no help", () => {
    const text = tagText(snippet({ parameter: "replicas", helpTitle: "Why", helpTone: "rose" }));
    expect(text, "help props reached a helpless parameter").not.toContain("helpTitle");
    expect(text, "help props reached a helpless parameter").not.toContain("helpTone");
    expect(tagText(snippet({ helpTitle: "Why", helpTone: "rose" }))).toContain('helpTitle="Why"');
    expect(tagText(snippet({ helpTitle: "Why", helpTone: "rose" }))).toContain('helpTone="rose"');
  });

  it("never prints the branch pickers or the seeded value as attributes", () => {
    for (const spec of PARAMETERS) {
      const text = tagText(snippet({ parameter: spec.key }));
      for (const id of [
        "parameter-choice",
        "textValue",
        "intValue",
        "flagValue",
        "selectValue",
        "listValue",
      ]) {
        expect(text, `${id} leaked onto the tag`).not.toContain(id);
      }
    }
  });
});

describe("what the component owns", () => {
  it("prints no invented prop for anything a branch builds itself", () => {
    for (const spec of PARAMETERS) {
      const text = snippet({
        parameter: spec.key,
        error: "Nope",
        tone: "rose",
        inputVariant: "glass",
        disabled: true,
      });
      for (const forbidden of FORBIDDEN) {
        expect(text, `${spec.key} leaked ${forbidden}`).not.toContain(forbidden);
      }
    }
  });

  it("keeps every printed attribute inside the prop list", () => {
    for (const spec of PARAMETERS) {
      for (const name of attributesOf(snippet({ parameter: spec.key }))) {
        expect(REAL_PROPS, `${spec.key} printed ${name}`).toContain(name);
      }
    }
  });

  it("routes the value through the page's own state, never a constant prop", () => {
    const text = snippet({ parameter: "tls" });
    expect(text).toContain("value={value}");
    expect(text).not.toContain("value={true}");
    expect(text).toContain("setValue(next)");
  });
});

describe("the text itself", () => {
  it("balances its braces, its parens and its quotes", () => {
    for (const spec of PARAMETERS) {
      const text = snippet({ parameter: spec.key, tone: "rose", variant: "glass" });
      const balance = (open: string, close: string): number =>
        text.split(open).length - text.split(close).length;
      expect(balance("{", "}"), `${spec.key} braces`).toBe(0);
      expect(balance("(", ")"), `${spec.key} parens`).toBe(0);
      expect(text.split('"').length % 2, `${spec.key} quotes`).toBe(1);
    }
  });

  it("names each control once, in a group the reader can find", () => {
    const seen = new Set<string>();
    for (const field of DYNAMIC_FORM_FIELD_FIELDS) {
      expect(seen.has(field.label.toLowerCase()), `duplicate label ${field.label}`).toBe(false);
      seen.add(field.label.toLowerCase());
      expect(
        dynamicFormFieldConfig.groups.some((group) => group.id === field.group),
        `${field.id} sits in no group`,
      ).toBe(true);
    }
  });

  it("keeps citations out of the controls, the caption and the examples", () => {
    for (const field of DYNAMIC_FORM_FIELD_FIELDS) {
      expect(hasCitation(field.label), `label ${field.label} cites`).toBe(false);
    }
    for (const group of dynamicFormFieldConfig.groups) {
      expect(hasCitation(group.title), `group ${group.title} cites`).toBe(false);
    }
    for (const spec of PARAMETERS) {
      const line = caption(seeds() as PlaygroundState);
      expect(hasCitation(line), `caption cites for ${spec.key}`).toBe(false);
    }
    for (const example of [plainFormCode, validationCode, valueTypesCode]) {
      const comments = example
        .split("\n")
        .filter((line) => line.trim().startsWith("*") || line.trim().startsWith("//"))
        .join("\n");
      const cited = comments
        .split("\n")
        .filter((line) => /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/.test(line));
      expect(cited, "an example comment cites").toEqual([]);
    }
  });
});
