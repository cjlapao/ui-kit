import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { inputOtpCode, inputOtpConfig } from "./inputOtpPlayground";
import { DEFAULT_PRESET, PRESETS } from "./inputOtpFixture";
import { inputOtpCaption } from "./inputOtpStage";
import basicCode from "./examples/Basic.tsx?raw";
import controlledCode from "./examples/Controlled.tsx?raw";
import customCode from "./examples/Custom.tsx?raw";
import disabledCode from "./examples/Disabled.tsx?raw";
import ghostCode from "./examples/Ghost.tsx?raw";
import integerOnlyCode from "./examples/IntegerOnly.tsx?raw";
import maskCode from "./examples/Mask.tsx?raw";
import sampleCode from "./examples/Sample.tsx?raw";
import sizesCode from "./examples/Sizes.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never
 * pixels. One config prints one component, which keeps the question narrow: does
 * each control move the attribute its label names, and only that one?
 *
 *   • the snippet at rest is the smallest honest call — the code and its
 *     handler, the cell count the playground opens with and the field name;
 *   • every attribute printed is one the page documents, and none of them
 *     belongs to a control the reader never touched;
 *   • the preset is the stage's business and never reaches the snippet, while
 *     the seed it hands `useState` is the same string the cells show;
 *   • what the tag says, the tables on the page say too.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of inputOtpConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(inputOtpConfig, state);
  return inputOtpCode({ state, data: {}, h });
};

/** The `<InputOtp … />` element alone, without the demo scaffolding. */
const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const start = text.indexOf("<InputOtp");
  const end = text.indexOf(" />", start);
  if (start === -1 || end === -1) throw new Error(`no element printed:\n${text}`);
  return text.slice(start, end + 3);
};

/** Attribute names the printed element carries, bare flags included. */
const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  for (const match of text.matchAll(/\s([a-zA-Z][a-zA-Z0-9]*)=/g)) {
    names.add(match[1]);
  }
  for (const flag of ["mask", "integerOnly", "invalid", "disabled", "readOnly"]) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

/** The attribute set the config produces with nobody having touched a control. */
const AT_REST = ["length", "name", "onChange", "value"];

const beyond = (changes: Partial<PlaygroundState>, extra: string[]): string[] => {
  const got = attributesOf(element(changes));
  expect(got.filter((name) => !AT_REST.includes(name)).sort()).toEqual(
    [...extra].sort(),
  );
  return got;
};

describe("InputOtp snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const text = element();
    expect(text).toContain("<InputOtp");
    expect(text).toContain("value={code}");
    expect(text).toContain("onChange={setCode}");
    expect(text).toContain('name="code"');
    expect(text).toContain("length={6}");
    expect(attributesOf(text)).toEqual(AT_REST);
  });

  it("leaves off everything the component already defaults", () => {
    const text = element();
    for (const absent of [
      "variant=",
      "size=",
      "corner=",
      "tone=",
      "fillTone=",
      "glowIntensity=",
      "gradientFrom=",
      "gradientTo=",
      "ariaLabel=",
      "mask",
      "integerOnly",
      "invalid",
      "disabled",
      "readOnly",
    ]) {
      expect(text, `the snippet prints ${absent} at rest`).not.toContain(absent);
    }
  });

  it("prints the cell count bare, and not at all once it is the documented 4", () => {
    expect(element({ length: 8 })).toContain("length={8}");
    expect(element({ length: 4 })).not.toContain("length=");
    // A numeric ladder never comes back quoted.
    expect(element({ length: 8 })).not.toContain('length="8"');
  });

  it("keeps the stage-only preset out of the snippet, and seeds the code from it", () => {
    expect(element({ preset: PRESETS.full })).not.toContain("preset=");
    expect(snippet()).toContain('useState("482")');
    expect(snippet({ preset: PRESETS.blank })).toContain('useState("")');
    expect(snippet({ preset: PRESETS.full })).toContain('useState("482913")');
    // The same read the cells take: a shorter code is the same digits, cut down.
    expect(snippet({ preset: PRESETS.full, length: 4 })).toContain(
      'useState("4829")',
    );
    expect(snippet({ preset: PRESETS.part, length: 5 })).toContain(
      'useState("48")',
    );
  });

  it("moves exactly the attribute each control names", () => {
    beyond({ variant: "elevated" }, ["variant"]);
    expect(element({ variant: "elevated" })).toContain('variant="elevated"');

    beyond({ size: "lg" }, ["size"]);
    beyond({ corner: "full" }, ["corner"]);
    expect(element({ corner: "full" })).toContain('corner="full"');

    beyond({ tone: "emerald" }, ["tone"]);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');

    beyond({ fillTone: "emerald" }, ["fillTone"]);

    beyond({ ariaLabel: "Authentication code" }, ["ariaLabel"]);
    expect(element({ ariaLabel: "Authentication code" })).toContain(
      'ariaLabel="Authentication code"',
    );

    for (const toggle of [
      "mask",
      "integerOnly",
      "invalid",
      "disabled",
      "readOnly",
    ] as const) {
      const got = beyond({ [toggle]: true }, [toggle]);
      expect(got).toContain(toggle);
      // A flag the reader switched back off prints nothing, not `={false}`.
      expect(element({ [toggle]: false })).not.toContain(`${toggle}={false}`);
    }
  });

  it("prints no hue for the two decisions the kit already makes", () => {
    // Both controls offer a "the kit decides" swatch, and deciding that is the
    // documented default, so the line disappears rather than printing a hue.
    expect(element({ tone: "" })).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    expect(element({ fillTone: "" })).not.toContain("fillTone=");
    expect(element({ fillTone: "none" })).not.toContain("fillTone=");
  });

  it("asks for the gradient colours only while a cell is a gradient", () => {
    expect(element({ gradientFrom: "#f00" })).not.toContain("gradientFrom=");
    expect(element({ glowIntensity: "strong" })).not.toContain("glowIntensity=");

    const text = element({
      variant: "gradient",
      gradientFrom: "#f00",
      gradientTo: "#00f",
      glowIntensity: "strong",
    });
    expect(text).toContain('variant="gradient"');
    expect(text).toContain('gradientFrom="#f00"');
    expect(text).toContain('gradientTo="#00f"');
    expect(text).toContain('glowIntensity="strong"');

    // At rest the halo is the documented one, so only the variant is printed.
    expect(element({ variant: "gradient" })).not.toContain("glowIntensity=");
    expect(element({ variant: "gradient" })).not.toContain("gradientFrom=");
  });

  it("lets the field name go away, and says so by posting nothing", () => {
    const text = element({ fieldName: "" });
    expect(text).not.toContain("name=");
    expect(attributesOf(text)).toEqual(["length", "onChange", "value"]);
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of inputOtpConfig.fields as PlaygroundField[]) {
      expect(
        hasCitation(field.label),
        `label "${field.label}" cites the source`,
      ).toBe(false);
    }
    for (const group of inputOtpConfig.groups) {
      expect(
        hasCitation(group.title),
        `group "${group.title}" cites the source`,
      ).toBe(false);
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(
      citation.test(inputOtpCaption(seeds(), "482")),
    ).toBe(false);
    expect(DEFAULT_PRESET).toBeTruthy();
    for (const source of [
      basicCode,
      controlledCode,
      customCode,
      disabledCode,
      ghostCode,
      integerOnlyCode,
      maskCode,
      sampleCode,
      sizesCode,
    ]) {
      expect(citation.test(source)).toBe(false);
    }
  });
});
