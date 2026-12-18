import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { SELECT_FIELDS, selectCode, selectConfig } from "./selectPlayground";
import { PRESETS, selectCaption } from "./selectFixture";
import inRowCode from "./examples/InRow.tsx?raw";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import tonesCode from "./examples/Tones.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels.
 * A select is the field most easily documented dishonestly: the interesting
 * behaviour belongs to the browser, so a snippet can look right while printing a
 * field that is not the one on the screen.
 *
 *   • the snippet at rest carries the three things a select cannot be a field
 *     without — a name, a placeholder and a label — and nothing the component
 *     already defaults;
 *   • the one preset that exists to show the browser's own seed prints neither a
 *     value nor a handler, because the honest source passes neither;
 *   • a control whose label names a prop moves that attribute and only it;
 *   • the glow controls stay hidden while the surface has no emitter to feed,
 *     including for a gradient that was also asked to be unstyled.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of selectConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(selectConfig, state);
  return selectCode({ state, data: {}, h });
};

/** The opening `<Select …>` only — the option children would add foreign attributes. */
const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const start = text.indexOf("<Select");
  const body = text.indexOf("{REGIONS.map", start);
  if (start === -1 || body === -1) throw new Error(`no element printed:\n${text}`);
  return text.slice(start, body).replace(/\s+$/, "");
};

/** Attributes the config can print without a value, all of them flags. */
const TOGGLES = SELECT_FIELDS.filter((field) => field.kind === "toggle").map(
  (field) => String(field.prop),
);

const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  for (const match of text.matchAll(/\s([a-zA-Z][a-zA-Z0-9-]*)=/g)) {
    names.add(match[1]);
  }
  for (const flag of TOGGLES) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

/** What the config produces with nobody having touched a control. */
const AT_REST = ["aria-label", "name", "onChange", "placeholder", "value"];

const beyond = (changes: Partial<PlaygroundState>, extra: string[]): string[] => {
  const got = attributesOf(element(changes));
  expect(got.filter((name) => !AT_REST.includes(name)).sort()).toEqual(
    [...extra].sort(),
  );
  return got;
};

describe("Select snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const text = element();
    expect(text).toContain("<Select");
    expect(text).toContain('name="region"');
    expect(text).toContain('placeholder="Choose a region"');
    expect(text).toContain('aria-label="Region"');
    expect(text).toContain("value={picked}");
    expect(text).toContain("onChange={(event) => setPicked(event.target.value)}");
    expect(attributesOf(text)).toEqual(AT_REST);
  });

  it("leaves off everything the component already defaults", () => {
    const text = element();
    for (const absent of [
      "variant=",
      "size=",
      "tone=",
      "fillTone=",
      "corner=",
      "glowIntensity",
      "gradientFrom",
      "gradientTo",
      "validationStatus",
      "leadingIcon",
      "hideCaret",
      "disabled",
      "unstyled",
      "lines=",
      "multiple",
      "closeOnSelect",
    ]) {
      expect(text, `the snippet prints ${absent} at rest`).not.toContain(absent);
    }
  });

  it("keeps the stage-only control out of the snippet, and seeds from it", () => {
    expect(element({ preset: PRESETS.several })).not.toContain("preset=");
    expect(snippet()).toContain('useState("eu-west-1")');
    expect(snippet({ multiple: true, preset: PRESETS.several })).toContain(
      "useState<string[]>([",
    );
    expect(snippet({ multiple: true, preset: PRESETS.several })).toContain(
      '"us-east-2"',
    );
    // A list reads its selection off the DOM, which is the only honest handler.
    expect(snippet({ multiple: true })).toContain(
      "Array.from(event.target.selectedOptions, (option) => option.value)",
    );
  });

  it("prints the browser's own seed by passing nothing at all", () => {
    const text = snippet({ preset: PRESETS.untouched });
    const tag = element({ preset: PRESETS.untouched });
    expect(tag).not.toContain("value=");
    expect(tag).not.toContain("onChange=");
    expect(text).not.toContain("useState");
    expect(text).not.toContain('from "react"');
    expect(text).toContain('import { Select } from "@cjlapao/ui-kit";');
    // The comment is the whole reason the preset exists.
    expect(text).toContain('defaultValue=""');
  });

  it("says what an empty field really starts on", () => {
    const text = snippet({ preset: PRESETS.untouched, placeholder: "" });
    expect(text).toContain("no empty state of its own");
    expect(text).not.toContain("placeholder=");
    const list = snippet({ preset: PRESETS.untouched, multiple: true });
    expect(list).toContain("nothing ticked");
  });

  it("moves exactly the attribute each control names", () => {
    beyond({ variant: "glass" }, ["variant"]);
    expect(element({ variant: "glass" })).toContain('variant="glass"');

    beyond({ size: "xl" }, ["size"]);
    expect(element({ size: "xl" })).toContain('size="xl"');

    beyond({ corner: "rounded-md" }, ["corner"]);
    expect(element({ corner: "rounded-md" })).toContain('corner="rounded-md"');

    beyond({ validationStatus: "error" }, ["validationStatus"]);
    expect(element({ validationStatus: "error" })).toContain(
      'validationStatus="error"',
    );

    beyond({ leadingIcon: "Globe" }, ["leadingIcon"]);
    expect(element({ leadingIcon: "Globe" })).toContain('leadingIcon="Globe"');

    beyond({ lines: 2 }, ["lines"]);
    expect(element({ lines: 2 })).toContain("lines={2}");

    beyond({ tone: "emerald" }, ["tone"]);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');

    beyond({ fillTone: "rose" }, ["fillTone"]);
    expect(element({ fillTone: "rose" })).toContain('fillTone="rose"');

    // These three are printed at rest by design, so the probe is that the value
    // moves while the attribute set does not.
    expect(attributesOf(element({ name: "regions" }))).toEqual(AT_REST);
    expect(element({ name: "regions" })).toContain('name="regions"');

    expect(attributesOf(element({ placeholder: "Pick one" }))).toEqual(AT_REST);
    expect(element({ placeholder: "Pick one" })).toContain('placeholder="Pick one"');

    expect(attributesOf(element({ ariaLabel: "Deployment region" }))).toEqual(AT_REST);
    expect(element({ ariaLabel: "Deployment region" })).toContain(
      'aria-label="Deployment region"',
    );

    for (const toggle of [
      "multiple",
      "hideCaret",
      "disabled",
      "unstyled",
      "closeOnSelect",
    ] as const) {
      beyond({ [toggle]: true }, [toggle]);
      expect(element({ [toggle]: false })).not.toContain(`${toggle}={false}`);
    }
  });

  it("prints no attribute for the decisions the kit already makes", () => {
    expect(element({ tone: "" })).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    expect(element({ fillTone: "" })).not.toContain("fillTone=");
    expect(element({ fillTone: "none" })).not.toContain("fillTone=");
    expect(element({ name: "" })).not.toContain("name=");
    expect(element({ placeholder: "" })).not.toContain("placeholder=");
    expect(element({ ariaLabel: "" })).not.toContain("aria-label=");
  });

  it("hides the emitter until the surface has one to feed", () => {
    expect(element({ glowIntensity: "strong", gradientFrom: "red" })).not.toContain(
      "glowIntensity",
    );
    expect(element({ gradientTo: "blue" })).not.toContain("gradientTo");

    beyond({ variant: "gradient", glowIntensity: "strong" }, ["variant", "glowIntensity"]);
    expect(element({ variant: "gradient", glowIntensity: "strong" })).toContain(
      'glowIntensity="strong"',
    );
    beyond({ variant: "gradient", gradientFrom: "red", gradientTo: "blue" }, [
      "variant",
      "gradientFrom",
      "gradientTo",
    ]);
    expect(element({ variant: "gradient", gradientFrom: "red" })).toContain(
      'gradientFrom="red"',
    );

    // An unstyled gradient asks for two contradictory things; the component puts
    // no halo behind a field with no surface, so the snippet says so too.
    expect(
      element({ variant: "gradient", unstyled: true, glowIntensity: "strong" }),
    ).not.toContain("glowIntensity");
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of selectConfig.fields as PlaygroundField[]) {
      expect(
        hasCitation(field.label),
        `label "${field.label}" cites the source`,
      ).toBe(false);
    }
    for (const group of selectConfig.groups) {
      expect(
        hasCitation(group.title),
        `group "${group.title}" cites the source`,
      ).toBe(false);
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(citation.test(selectCaption(seeds()))).toBe(false);
    for (const source of [
      inRowCode,
      sizeLadderCode,
      statesCode,
      tonesCode,
      variantsCode,
    ]) {
      expect(citation.test(source)).toBe(false);
    }
  });
});
