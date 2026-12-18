import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { SLIDER_FIELDS, sliderCode, sliderConfig } from "./sliderPlayground";
import { DEFAULT_PRESET, PRESETS } from "./sliderFixture";
import { sliderCaption } from "./sliderFixture";
import basicCode from "./examples/Basic.tsx?raw";
import controlledCode from "./examples/Controlled.tsx?raw";
import disabledCode from "./examples/Disabled.tsx?raw";
import filterCode from "./examples/Filter.tsx?raw";
import handlesDistanceCode from "./examples/HandlesDistance.tsx?raw";
import rangeCode from "./examples/Range.tsx?raw";
import stepCode from "./examples/Step.tsx?raw";
import valueChangeCode from "./examples/ValueChange.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import verticalCode from "./examples/Vertical.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels.
 * One config prints one component, which keeps the question narrow: does each
 * control move the attribute its label names, and only that one?
 *
 *   • the snippet at rest is the smallest honest call — a value and its handler,
 *     because every other prop already sits where the reader is being shown it;
 *   • the one preset that exists to show the kit's own seed prints neither, nor
 *     the state that would have held it — the source says what the stage does;
 *   • the three range-only attributes stay hidden while `range` is off, because a
 *     snippet showing them there would describe a slider the reader is not
 *     looking at;
 *   • what the tag says, the tables on the page say too.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of sliderConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(sliderConfig, state);
  return sliderCode({ state, data: {}, h });
};

/** The `<Slider … />` element alone, without the demo scaffolding. */
const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const start = text.indexOf("<Slider");
  const end = text.indexOf(" />", start);
  if (start === -1 || end === -1) throw new Error(`no element printed:\n${text}`);
  return text.slice(start, end + 3);
};

/** Attributes the config can print without a value, all of them flags. */
const TOGGLES = SLIDER_FIELDS.filter((field) => field.kind === "toggle").map(
  (field) => String(field.prop),
);

const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  for (const match of text.matchAll(/\s([a-zA-Z][a-zA-Z0-9]*)=/g)) {
    names.add(match[1]);
  }
  for (const flag of TOGGLES) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

/** The attribute set the config produces with nobody having touched a control. */
const AT_REST = ["onChange", "value"];

const beyond = (changes: Partial<PlaygroundState>, extra: string[]): string[] => {
  const got = attributesOf(element(changes));
  expect(got.filter((name) => !AT_REST.includes(name)).sort()).toEqual(
    [...extra].sort(),
  );
  return got;
};

describe("Slider snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const text = element();
    expect(text).toContain("<Slider");
    expect(text).toContain("value={value}");
    expect(text).toContain("onChange={setValue}");
    expect(attributesOf(text)).toEqual(AT_REST);
  });

  it("leaves off everything the component already defaults", () => {
    const text = element();
    for (const absent of [
      "min=",
      "max=",
      "step=",
      "range",
      "minStepsBetweenHandles",
      "orientation=",
      "variant=",
      "tone=",
      "invalid",
      "disabled",
      "readOnly",
      "ariaLabel=",
    ]) {
      expect(text, `the snippet prints ${absent} at rest`).not.toContain(absent);
    }
  });

  it("keeps the stage-only control out of the snippet, and seeds from it", () => {
    expect(element({ preset: PRESETS.end })).not.toContain("preset=");
    // Halfway over the default axis is 50, and it is printed as a number.
    expect(snippet()).toContain("useState(50)");
    expect(snippet({ preset: PRESETS.start })).toContain("useState(0)");
    expect(snippet({ preset: PRESETS.end })).toContain("useState(100)");
    // A pair is printed as a pair, not as the words the stage speaks.
    expect(snippet({ range: true, preset: PRESETS.middle })).toContain(
      "useState([25, 75])",
    );
    // Off the grid: the number handed over is the one asked for, and the
    // component is what rounds it.
    expect(snippet({ step: 7 })).toContain("useState(50)");
  });

  it("prints the kit's own seed by passing nothing at all", () => {
    const text = snippet({ preset: PRESETS.untouched });
    expect(text).toContain("<Slider");
    const tag = element({ preset: PRESETS.untouched });
    expect(tag).not.toContain("value=");
    expect(tag).not.toContain("onChange=");
    expect(text).not.toContain("useState");
    expect(text).not.toContain('from "react"');
    expect(text).toContain('import { Slider } from "@cjlapao/ui-kit";');
    expect(text).toContain("//");
  });

  it("moves exactly the attribute each control names", () => {
    beyond({ min: 10 }, ["min"]);
    expect(element({ min: 10 })).toContain("min={10}");

    beyond({ max: 50 }, ["max"]);
    expect(element({ max: 50 })).toContain("max={50}");

    beyond({ step: 5 }, ["step"]);
    expect(element({ step: 5 })).toContain("step={5}");

    beyond({ range: true }, ["range"]);
    expect(element({ range: true })).not.toContain("range={true}");

    beyond({ orientation: "vertical" }, ["orientation"]);
    expect(element({ orientation: "vertical" })).toContain(
      'orientation="vertical"',
    );

    beyond({ variant: "soft" }, ["variant"]);
    expect(element({ variant: "glass" })).toContain('variant="glass"');

    beyond({ ariaLabel: "Volume" }, ["ariaLabel"]);
    expect(element({ ariaLabel: "Volume" })).toContain('ariaLabel="Volume"');

    for (const toggle of ["invalid", "disabled", "readOnly"] as const) {
      beyond({ [toggle]: true }, [toggle]);
      expect(element({ [toggle]: false })).not.toContain(`${toggle}={false}`);
    }
  });

  it("hides the three range-only attributes until range is asked for", () => {
    expect(element({ minStepsBetweenHandles: 5, disabledMinHandle: true })).not.toContain(
      "minStepsBetweenHandles",
    );
    expect(element({ disabledMaxHandle: true })).not.toContain("disabledMaxHandle");

    beyond(
      {
        range: true,
        minStepsBetweenHandles: 5,
        disabledMinHandle: true,
        disabledMaxHandle: true,
      },
      ["range", "minStepsBetweenHandles", "disabledMinHandle", "disabledMaxHandle"],
    );
    expect(element({ range: true, minStepsBetweenHandles: 5 })).toContain(
      "minStepsBetweenHandles={5}",
    );
  });

  it("prints no tone for the decision the kit already makes", () => {
    expect(element({ tone: "" })).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    beyond({ tone: "emerald" }, ["tone"]);
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of sliderConfig.fields as PlaygroundField[]) {
      expect(
        hasCitation(field.label),
        `label "${field.label}" cites the source`,
      ).toBe(false);
    }
    for (const group of sliderConfig.groups) {
      expect(
        hasCitation(group.title),
        `group "${group.title}" cites the source`,
      ).toBe(false);
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(citation.test(sliderCaption(seeds()))).toBe(false);
    expect(DEFAULT_PRESET).toBeTruthy();
    for (const source of [
      basicCode,
      controlledCode,
      disabledCode,
      filterCode,
      handlesDistanceCode,
      rangeCode,
      stepCode,
      valueChangeCode,
      variantsCode,
      verticalCode,
    ]) {
      expect(citation.test(source)).toBe(false);
    }
  });
});
