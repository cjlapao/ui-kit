import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { multiSelectPillsCode, multiSelectPillsConfig } from "./multiSelectPillsPlayground";
import {
  DEFAULT_PRESET,
  DESCRIPTION,
  LEGEND,
  OPTIONS,
  PRESETS,
} from "./multiSelectPillsFixture";
import { multiSelectPillsCaption } from "./multiSelectPillsStage";
import formSubmitCode from "./examples/FormSubmit.tsx?raw";
import resourceFilterCode from "./examples/ResourceFilter.tsx?raw";
import singleChoiceCode from "./examples/SingleChoice.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import uncontrolledAndGlassCode from "./examples/UncontrolledAndGlass.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never
 * pixels. One config prints one component, which keeps the question narrow:
 * does each control move the attribute its label names, and only that one?
 *
 *   • the snippet at rest is the smallest honest call — name, options, the
 *     selection and its handler, plus the two lines of copy the stage supplies
 *     because the component promises none of its own;
 *   • every attribute printed is one the page documents, and no attribute
 *     printed belongs to a control the reader never touched;
 *   • a `prop: null` control — the preset and the card the group sits on — is
 *     the stage's business and never reaches the snippet;
 *   • what the tag says, the tables on the page say too.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of multiSelectPillsConfig.fields) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(multiSelectPillsConfig, state);
  return multiSelectPillsCode({ state, data: {}, h });
};

/** The `<MultiSelectPills … />` element alone, without the demo scaffolding. */
const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const start = text.indexOf("<MultiSelectPills");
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
  for (const flag of ["disabled", "checkmark", "allowDeselect"]) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

const REST = ["name", "options", "value", "onChange", "legend", "description"].sort();

describe("MultiSelectPills snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const text = element();
    expect(text).toContain('<MultiSelectPills');
    expect(text).toContain('name="resources"');
    expect(text).toContain("options={OPTIONS}");
    expect(text).toContain("value={selected}");
    expect(text).toContain("onChange={setSelected}");
    expect(attributesOf(text)).toEqual(REST);
  });

  it("prints the copy the stage supplies, because the component has none", () => {
    const text = element();
    // Neither of these is a documented default — the props tables say so.
    expect(text).toContain(`legend="${LEGEND}"`);
    expect(text).toContain(`description="${DESCRIPTION}"`);
    // And every attribute the component does default is left off.
    for (const absent of [
      "selectionMode=",
      "variant=",
      "unselectedVariant=",
      "tone=",
      "size=",
      "corner=",
      "gap=",
      "glassOpacity=",
      "vibrancy=",
      "specularMode=",
      "disabled",
      "checkmark",
      "allowDeselect",
    ]) {
      expect(text).not.toContain(absent);
    }
  });

  it("keeps the two stage-only controls out of the snippet", () => {
    const text = element({ preset: "all", host: "glass" });
    expect(text).not.toContain("preset=");
    expect(text).not.toContain("host=");
    expect(attributesOf(text)).toEqual(REST);
  });

  it("moves exactly the attribute each control names", () => {
    const probes: Record<string, PlaygroundValue> = {
      selectionMode: "single",
      checkmark: true,
      fieldName: "collect",
      gap: "lg",
      variant: "soft",
      unselectedVariant: "solid",
      tone: "emerald",
      size: "xl",
      corner: "md",
    };
    for (const [id, value] of Object.entries(probes)) {
      const field = multiSelectPillsConfig.fields.find((each) => each.id === id);
      if (!field) throw new Error(`no field "${id}" in the config`);
      const text = element({ [id]: value });
      const prop = field?.prop ?? field?.id;
      // A boolean on is a bare flag, not `name={true}` — two different claims.
      const printed =
        value === true
          ? attributesOf(text).includes(prop)
          : text.includes(`${prop}=`);
      expect(printed, `"${id}" prints nothing of its own`).toBe(true);
      // Nothing else from the resting set moved, and nothing else appeared.
      const extra = attributesOf(text).filter(
        (name) => !REST.includes(name) && name !== prop,
      );
      expect(extra, `"${id}" dragged in more than its own attribute`).toEqual([]);
    }
  });

  it("refuses a default rather than printing it bare", () => {
    expect(element({ checkmark: true })).toMatch(/\scheckmark(?=[\s>/])/);
    expect(element({ checkmark: true })).not.toContain("checkmark={true}");
    expect(element({ disabled: true })).toMatch(/\sdisabled(?=[\s>/])/);
    // A boolean default being refused is a different claim than one being set.
    expect(element({ selectionMode: "single", allowDeselect: false })).toContain(
      "allowDeselect={false}",
    );
  });

  it("asks the questions the component does not answer itself", () => {
    // `tone` has no destructured default: nothing printed is what the group does.
    expect(element()).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');
    // The glass trio belongs to Pill, so Auto passes nothing at all.
    expect(element({ variant: "glass" })).not.toContain("glassOpacity=");
    expect(element({ variant: "glass", glassOpacity: "clear" })).toContain(
      'glassOpacity="clear"',
    );
    expect(element({ unselectedVariant: "liquid-glass", vibrancy: "high" })).toContain(
      'vibrancy="high"',
    );
    expect(element({ variant: "glass", specularMode: "halo" })).toContain(
      'specularMode="halo"',
    );
  });

  it("asks a question only when its answer can matter", () => {
    // allowDeselect is read in single mode alone, so multiple mode never prints it.
    expect(element({ allowDeselect: false })).not.toContain("allowDeselect");
    expect(element({ selectionMode: "single", allowDeselect: false })).toContain(
      "allowDeselect={false}",
    );
    // The glass trio is invisible behind an opaque pair of variants.
    expect(element({ glassOpacity: "clear", vibrancy: "high", specularMode: "halo" })).not.toContain(
      "glassOpacity=",
    );
  });

  it("prints the options the stage draws, and the seed it opens on", () => {
    const text = snippet();
    for (const option of OPTIONS) {
      expect(text).toContain(`"${option.value}"`);
      expect(text).toContain(`"${option.label}"`);
    }
    expect(text).toContain('"disabled": true');
    expect(text).toContain(`useState<string[]>(${JSON.stringify(PRESETS[DEFAULT_PRESET])})`);
    expect(snippet({ preset: "none" })).toContain('useState<string[]>([])');
    expect(snippet({ preset: "one" })).toContain('useState<string[]>(["logs"])');
  });

  it("hands the radio group one value, which the component will not do itself", () => {
    // The stage clamps a wider preset, because a radiogroup submits one field.
    expect(snippet({ selectionMode: "single" })).toContain(
      'useState<string[]>(["logs"])',
    );
    expect(snippet({ selectionMode: "single", preset: "all" })).toContain(
      'useState<string[]>(["logs"])',
    );
    expect(snippet({ selectionMode: "single", preset: "none" })).toContain(
      "useState<string[]>([])",
    );
    // Multiple mode keeps the whole row, in click order.
    expect(snippet({ preset: "all" })).toContain(
      `useState<string[]>(${JSON.stringify(PRESETS.all)})`,
    );
  });

  it("keeps source line numbers out of the reader's copy", () => {
    for (const field of multiSelectPillsConfig.fields as PlaygroundField[]) {
      expect(hasCitation(field.label), `label "${field.label}" cites the source`).toBe(
        false,
      );
    }
    for (const group of multiSelectPillsConfig.groups) {
      expect(hasCitation(group.title), `group "${group.title}" cites the source`).toBe(
        false,
      );
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(citation.test(multiSelectPillsCaption(seeds(), PRESETS[DEFAULT_PRESET]))).toBe(
      false,
    );
    for (const source of [
      formSubmitCode,
      resourceFilterCode,
      singleChoiceCode,
      statesCode,
      uncontrolledAndGlassCode,
    ]) {
      expect(citation.test(source)).toBe(false);
    }
  });
});
