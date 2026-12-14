import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter, defaultDeclarations } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { inputMaskConfig } from "./inputMaskPlayground";
import {
  DEFAULT_MASK,
  ENTRY_NONE,
  MASK_PRESETS,
  PRESET_CUSTOM,
  PRESET_OPTIONS,
  SAMPLES,
  inputMaskCaption,
  presetOf,
} from "./inputMaskFixture";
import { INPUT_MASK_PROPS } from "./InputMaskPage";
import basicSource from "./examples/Basic.tsx?raw";
import formatPatternsSource from "./examples/FormatPatterns.tsx?raw";
import optionalSource from "./examples/Optional.tsx?raw";
import slotCharSource from "./examples/SlotChar.tsx?raw";
import unmaskSource from "./examples/Unmask.tsx?raw";
import autoClearSource from "./examples/AutoClear.tsx?raw";
import definitionsCaseSource from "./examples/DefinitionsCase.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never
 * pixels:
 *
 *   • the snippet at rest is the smallest honest call — one attribute, the
 *     required `mask`, because everything else the component already defaults;
 *   • every control moves exactly the attribute its label names, and a flag
 *     switched back off prints nothing rather than `={false}` noise;
 *   • the seeded entry is a declared data source: the `const` and the
 *     `defaultValue={SEED}` arrive and leave together;
 *   • what the tag prints, the API table on the page documents; and no control
 *     label, group title, caption or example comment quotes a source line.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of inputMaskConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

/** Exactly what `<Playground component={…}>` builds for the Code view. */
const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(inputMaskConfig, state);
  return h.snippet({
    imports: ["InputMask"],
    decls: defaultDeclarations(inputMaskConfig, state, h),
    body: h.demo(h.element("InputMask", h.props(), 2)),
  });
};

/** The `<InputMask … />` element alone, without the demo scaffolding. */
const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const start = text.indexOf("<InputMask");
  const end = text.indexOf("/>", start);
  if (start === -1 || end === -1) throw new Error(`no element printed:\n${text}`);
  return text.slice(start, end + 2);
};

/** Attribute names the printed element carries, bare flags included. */
const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  for (const match of text.matchAll(/\s([a-zA-Z][a-zA-Z0-9]*)=/g)) {
    names.add(match[1]);
  }
  for (const flag of ["unmask", "disabled", "readOnly", "caseSensitive"]) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

/** The attribute set the config produces with nobody having touched a control. */
const AT_REST = ["mask"];

const beyond = (changes: Partial<PlaygroundState>, extra: string[]): string[] => {
  const got = attributesOf(element(changes));
  expect(got.filter((name) => !AT_REST.includes(name)).sort()).toEqual(
    [...extra].sort(),
  );
  return got;
};

const CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;

describe("InputMask snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const text = element();
    expect(text).toContain("<InputMask");
    expect(text).toContain(`mask="${DEFAULT_MASK}"`);
    expect(attributesOf(text)).toEqual(AT_REST);
    expect(snippet()).toContain('import { InputMask } from "@cjlapao/ui-kit";');
  });

  it("leaves off everything the component already defaults", () => {
    const text = element();
    for (const absent of [
      "slotChar=",
      "autoClear",
      "unmask",
      "defaultValue",
      "size=",
      "tone=",
      "variant=",
      "disabled",
      "readOnly",
      "const ",
    ]) {
      expect(text, `the snippet prints ${absent} at rest`).not.toContain(absent);
    }
  });

  it("moves exactly the attribute each control names", () => {
    expect(element({ mask: "999-99-9999" })).toContain('mask="999-99-9999"');
    expect(attributesOf(element({ mask: "999-99-9999" }))).toEqual(AT_REST);

    beyond({ slotChar: "." }, ["slotChar"]);
    expect(element({ slotChar: "." })).toContain('slotChar="."');

    beyond({ size: "lg" }, ["size"]);
    expect(element({ size: "lg" })).toContain('size="lg"');

    beyond({ variant: "ghost" }, ["variant"]);
    expect(element({ variant: "ghost" })).toContain('variant="ghost"');
  });

  it("keeps the example picker a macro that never reaches the code", () => {
    // The picker writes the mask box — the element still prints one attribute,
    // whatever example was clicked.
    expect(element()).not.toContain("preset");
    for (const preset of MASK_PRESETS) {
      const text = element({ mask: preset.mask });
      expect(text, `mask for "${preset.label}"`).toContain(`mask="${preset.mask}"`);
      expect(attributesOf(text)).toEqual(AT_REST);
      expect(presetOf(preset.mask)).toBe(preset.value);
    }
    expect(presetOf("99-99")).toBe(PRESET_CUSTOM);
  });

  it("prints the whole profile an example picked", () => {
    // An example that needs a dictionary prints it as a JSX object, quoted
    // and copy-pasteable; one that insists on case prints the bare flag.
    const hex = element({ mask: "#hhhhhh", definitions: '{"h":"[0-9a-fA-F]"}' });
    expect(hex).toContain('mask="#hhhhhh"');
    expect(hex).toContain('definitions={{ "h": "[0-9a-fA-F]" }}');
    expect(attributesOf(hex)).toEqual(["definitions", "mask"]);

    const licence = element({ mask: "A*-999-A999", caseSensitive: true });
    expect(licence).toContain("caseSensitive");
    expect(licence).not.toContain("caseSensitive={false}");
    expect(attributesOf(licence)).toEqual(["caseSensitive", "mask"]);

    // A field nobody touched speaks the default language only.
    expect(element()).not.toContain("definitions");
    expect(element()).not.toContain("caseSensitive");
    // And text that is not a JSON dictionary prints nothing, not garbage.
    expect(element({ definitions: "not json" })).not.toContain("definitions");
  });

  it("prints flags on and off the way a reader left them", () => {
    // A default-true flag prints only as its inverse; a default-false flag
    // prints bare when on and nothing when back off.
    beyond({ autoClear: false }, ["autoClear"]);
    expect(element({ autoClear: false })).toContain("autoClear={false}");
    expect(element({ autoClear: true })).not.toContain("autoClear");

    for (const flag of ["unmask", "disabled", "readOnly"] as const) {
      const got = beyond({ [flag]: true }, [flag]);
      expect(got).toContain(flag);
      expect(element({ [flag]: false })).not.toContain(`${flag}={false}`);
    }
  });

  it("prints no hue for the decision the kit already makes", () => {
    expect(element({ tone: "" })).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    beyond({ tone: "emerald" }, ["tone"]);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');
  });

  it("seeds the field only while a sample is chosen, const and attribute together", () => {
    const phone = snippet({ entry: "phone" });
    expect(phone).toContain(`const SEED = "${SAMPLES.phone}";`);
    expect(phone).toContain("defaultValue={SEED}");

    const atRest = snippet({ entry: ENTRY_NONE });
    expect(atRest).not.toContain("defaultValue");
    expect(atRest).not.toContain("const SEED");

    // The same read the field takes: a serial seeded under a serial pattern.
    const serial = snippet({ entry: "serial", mask: "a*-999-a999" });
    expect(serial).toContain(`const SEED = "${SAMPLES.serial}";`);
    expect(serial).toContain("defaultValue={SEED}");
  });

  it("keeps every printed attribute documented on the page", () => {
    const documented = INPUT_MASK_PROPS.map((prop) => prop.name);
    const rich = attributesOf(
      element({
        slotChar: ".",
        autoClear: false,
        unmask: true,
        disabled: true,
        readOnly: true,
        size: "lg",
        variant: "ghost",
        tone: "emerald",
        entry: "phone",
      }),
    );
    expect(rich.filter((name) => !documented.includes(name))).toEqual([]);
    // And every control with a prop has a row to explain it.
    for (const field of inputMaskConfig.fields as PlaygroundField[]) {
      if (field.prop) {
        expect(documented, `no API row for ${field.prop}`).toContain(field.prop);
      }
    }
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of inputMaskConfig.fields as PlaygroundField[]) {
      expect(hasCitation(field.label), `label "${field.label}"`).toBe(false);
      if (field.prop) {
        expect(CITATION.test(field.label), `label "${field.label}"`).toBe(false);
      }
    }
    for (const group of inputMaskConfig.groups) {
      expect(hasCitation(group.title), `group "${group.title}"`).toBe(false);
    }
    for (const source of inputMaskConfig.data ?? []) {
      expect(hasCitation(source.label), `data label "${source.label}"`).toBe(false);
      expect(
        CITATION.test(`${source.label} ${source.note ?? ""}`),
        `data "${source.label}"`,
      ).toBe(false);
    }
    for (const option of PRESET_OPTIONS) {
      expect(hasCitation(option.label), `option "${option.label}"`).toBe(false);
    }
    expect(CITATION.test(inputMaskCaption(seeds()))).toBe(false);
    expect(
      CITATION.test(
        inputMaskCaption({
          ...seeds(),
          entry: "phone",
          unmask: true,
          autoClear: false,
          slotChar: ".",
          disabled: true,
          caseSensitive: true,
          definitions: '{"h":"[0-9a-fA-F]"}',
        } as PlaygroundState),
      ),
    ).toBe(false);
    for (const example of [
      basicSource,
      formatPatternsSource,
      definitionsCaseSource,
      optionalSource,
      slotCharSource,
      unmaskSource,
      autoClearSource,
    ]) {
      expect(CITATION.test(example)).toBe(false);
    }
  });
});
