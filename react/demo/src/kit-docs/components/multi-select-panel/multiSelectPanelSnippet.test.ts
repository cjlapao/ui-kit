import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  multiSelectPanelCode,
  multiSelectPanelConfig,
} from "./multiSelectPanelPlayground";
import {
  DEFAULT_PRESET,
  GROUP_DESCRIPTION,
  GROUP_LABEL,
  OPTIONS,
  PRESETS,
} from "./multiSelectPanelFixture";
import { multiSelectPanelCaption } from "./multiSelectPanelStage";
import capabilitiesCode from "./examples/Capabilities.tsx?raw";
import huesCode from "./examples/Hues.tsx?raw";
import formSubmitCode from "./examples/FormSubmit.tsx?raw";
import labelAlignCode from "./examples/LabelAlign.tsx?raw";
import overridesCode from "./examples/Overrides.tsx?raw";
import singleChoiceCode from "./examples/SingleChoice.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never
 * pixels: one config prints one component, which keeps the question narrow —
 * does each control move the attribute its label names, and only that one?
 *
 *   • the snippet at rest is the smallest honest call — the field name, the
 *     cards, the selection and its handler, plus the heading and helper the
 *     stage brings because the component promises none of its own;
 *   • a `prop: null` control — the preset and the card the grid sits on — is
 *     the stage's business and never reaches the snippet;
 *   • a control whose answer the component cannot use stays out of the print;
 *   • what the tag says, the tables on the page say too.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of multiSelectPanelConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(multiSelectPanelConfig, state);
  return multiSelectPanelCode({ state, data: {}, h });
};

/** The `<MultiSelectPanel … />` element alone, without the demo scaffolding. */
const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  const start = text.indexOf("<MultiSelectPanel");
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
  for (const flag of ["disabled", "pulse", "raisedSurface"]) {
    if (new RegExp(`\\s${flag}(?=[\\s>/])`).test(text)) names.add(flag);
  }
  return [...names].sort();
};

const REST = [
  "name",
  "options",
  "value",
  "onChange",
  "label",
  "description",
].sort();

describe("MultiSelectPanel snippet", () => {
  it("prints the smallest honest call at rest", () => {
    const text = element();
    expect(text).toContain("<MultiSelectPanel");
    expect(text).toContain('name="modality"');
    expect(text).toContain("options={OPTIONS}");
    expect(text).toContain("value={selected}");
    expect(text).toContain("onChange={setSelected}");
    expect(attributesOf(text)).toEqual(REST);
  });

  it("prints the copy the stage supplies, because the component has none", () => {
    const text = element();
    // Neither of these is a documented default — the props tables say so.
    expect(text).toContain(`label="${GROUP_LABEL}"`);
    expect(text).toContain(`description="${GROUP_DESCRIPTION}"`);
    // And every attribute the component does default is left off.
    for (const absent of [
      "selectionMode=",
      "columns=",
      "gap=",
      "size=",
      "variant=",
      "tone=",
      "corner=",
      "padding=",
      "checkboxVariant=",
      "checkboxTone=",
      "activeTone=",
      "pulseTone=",
      "hoverColor=",
      "labelTone=",
      "labelVariant=",
      "labelAlign=",
      "glassOpacity=",
      "vibrancy=",
      "specularMode=",
      "disabled",
      "pulse",
      "raisedSurface",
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
      disabled: true,
      pulse: true,
      raisedSurface: true,
      columns: "4",
      gap: "lg",
      size: "xs",
      variant: "tonal",
      corner: "rounded-lg",
      padding: "lg",
      checkboxVariant: "elevated",
      checkboxTone: "emerald",
      activeTone: "amber",
      pulseTone: "rose",
      hoverColor: "sky",
      labelTone: "rose",
      labelVariant: "soft",
      labelAlign: "right",
      tone: "emerald",
    };
    for (const [id, value] of Object.entries(probes)) {
      const field = multiSelectPanelConfig.fields.find((each) => each.id === id);
      if (!field) throw new Error(`no field "${id}" in the config`);
      const text = element({ [id]: value });
      const prop = field.prop ?? field.id;
      // A boolean on is a bare flag, not `name={true}` — two different claims.
      const printed =
        value === true
          ? attributesOf(text).includes(prop)
          : text.includes(`${prop}=`);
      expect(printed, `"${id}" prints nothing of its own`).toBe(true);
      const extra = attributesOf(text).filter(
        (name) => !REST.includes(name) && name !== prop,
      );
      expect(extra, `"${id}" dragged in more than its own attribute`).toEqual([]);
    }
  });

  it("writes a number as a number and a refusal as a bare flag", () => {
    // `columns` is a number in the props, so a quoted 4 would be the wrong type.
    expect(element({ columns: "4" })).toContain("columns={4}");
    expect(element({ columns: "4" })).not.toContain('columns="4"');
    expect(element({ disabled: true })).toMatch(/\sdisabled(?=[\s>/])/);
    expect(element({ disabled: true })).not.toContain("disabled={true}");
    expect(element({ selectionMode: "single", allowDeselect: false })).toContain(
      "allowDeselect={false}",
    );
  });

  it("asks the questions the component does not answer itself", () => {
    // `tone` has a documented default, so the Auto swatch prints nothing.
    expect(element()).not.toContain("tone=");
    expect(element({ tone: "blue" })).not.toContain("tone=");
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');
    // The four hues Panel resolves from the card all pass nothing when Auto.
    expect(element()).not.toContain("checkboxTone=");
    expect(element({ checkboxTone: "emerald" })).toContain('checkboxTone="emerald"');
    // The glass trio belongs to Panel, so Auto passes nothing at all.
    expect(element({ variant: "glass" })).not.toContain("glassOpacity=");
    expect(element({ variant: "glass", glassOpacity: "clear" })).toContain(
      'glassOpacity="clear"',
    );
    expect(element({ variant: "liquid-glass", vibrancy: "high" })).toContain(
      'vibrancy="high"',
    );
    expect(element({ variant: "default", specularMode: "halo" })).toContain(
      'specularMode="halo"',
    );
  });

  it("asks a question only when its answer can matter", () => {
    // allowDeselect is read in single mode alone, so multiple mode never prints it.
    expect(element({ allowDeselect: false })).not.toContain("allowDeselect");
    expect(element({ selectionMode: "single", allowDeselect: false })).toContain(
      "allowDeselect={false}",
    );
    // The glass trio is invisible behind an opaque card.
    expect(
      element({ glassOpacity: "clear", vibrancy: "high", specularMode: "halo" }),
    ).not.toContain("glassOpacity=");
    // …and the trio becomes askable the moment the card is see-through, whether
    // the card itself is glass or the demo has set it on a glass one.
    expect(element({ variant: "glass", glassOpacity: "clear" })).toContain(
      'glassOpacity="clear"',
    );
    expect(element({ host: "glass", glassOpacity: "clear" })).toContain(
      'glassOpacity="clear"',
    );
  });

  it("prints the cards the stage draws, and the seed it opens on", () => {
    const text = snippet();
    for (const option of OPTIONS) {
      expect(text).toContain(`"${option.value}"`);
      expect(text).toContain(`"${String(option.title)}"`);
    }
    expect(text).toContain('"disabled": true');
    expect(text).toContain('"icon": "File"');
    // Pretty-printed, so the array is only checked for being there at all.
    expect(text).toContain('"labels"');
    expect(text).toContain('"Premium"');
    expect(text).toContain(
      `useState<string[]>(${JSON.stringify(PRESETS[DEFAULT_PRESET])})`,
    );
    expect(snippet({ preset: "none" })).toContain("useState<string[]>([])");
    expect(snippet({ preset: "one" })).toContain('useState<string[]>(["text"])');
  });

  it("hands the radio group one value, which the component will not do itself", () => {
    // The stage clamps a wider preset, because a radio group posts one field.
    expect(snippet({ selectionMode: "single" })).toContain(
      'useState<string[]>(["text"])',
    );
    expect(snippet({ selectionMode: "single", preset: "all" })).toContain(
      'useState<string[]>(["text"])',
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
    for (const field of multiSelectPanelConfig.fields as PlaygroundField[]) {
      expect(
        hasCitation(field.label),
        `label "${field.label}" cites the source`,
      ).toBe(false);
    }
    for (const group of multiSelectPanelConfig.groups) {
      expect(
        hasCitation(group.title),
        `group "${group.title}" cites the source`,
      ).toBe(false);
    }
    // The caption is reader-facing copy too, and the examples are read as code.
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(
      citation.test(multiSelectPanelCaption(seeds(), PRESETS[DEFAULT_PRESET])),
    ).toBe(false);
    for (const source of [
      capabilitiesCode,
      huesCode,
      formSubmitCode,
      labelAlignCode,
      overridesCode,
      singleChoiceCode,
    ]) {
      expect(citation.test(source)).toBe(false);
    }
  });
});
