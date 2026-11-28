import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  ICON_TOGGLE_GROUP_FIELDS,
  iconToggleGroupCode,
  iconToggleGroupConfig,
} from "./iconToggleGroupPlayground";
import { iconToggleGroupCaption } from "./iconToggleGroupFixture";
import sizesCode from "./examples/Sizes.tsx?raw";
import tonesCode from "./examples/Tones.tsx?raw";
import tooltipsCode from "./examples/TooltipsAndDisabled.tsx?raw";
import trackVariantsCode from "./examples/TrackVariants.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels.
 * An icon group documents badly in four specific ways, and all four are checked:
 *
 *   • at rest the tag is the smallest honest call — an options list, the selection
 *     and the listener that makes it movable — because every surface prop already
 *     sits at its documented default and the emitter keeps quiet about those;
 *   • the four controls that decide *which buttons are in the row* are shape
 *     controls: what they change is printed inside the options array, never as an
 *     attribute on the tag;
 *   • a control whose label names a prop moves that attribute and only it;
 *   • the attributes the component owns on each button — `role`, `aria-checked`,
 *     `tabIndex`, `active` — and the deprecated `IconButton` spellings it takes
 *     instead (`color`, `accentColor`) never appear in the printed page at all.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of iconToggleGroupConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(iconToggleGroupConfig, state);
  return iconToggleGroupCode({ state, data: {}, h });
};

/** The end of the `<IconToggleGroup …>` tag, quotes and braces respected. */
const openEnd = (text: string): number => {
  const start = text.indexOf("<IconToggleGroup");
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
    if (char === ">" && depth === 0) return i + 1;
  }
  throw new Error(`the field tag never closes:\n${text}`);
};

const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  return text.slice(text.indexOf("<IconToggleGroup"), openEnd(text));
};

/** The options array exactly as printed, so a test can ask what is inside it. */
const optionsBlock = (changes: Partial<PlaygroundState> = {}): string => {
  const text = element(changes);
  const start = text.indexOf("options={[");
  const end = text.indexOf("]}", start);
  if (start === -1 || end === -1) throw new Error(`no options printed:\n${text}`);
  return text.slice(start, end + 2);
};

/** Attributes the toggles can print without a value. */
const TOGGLES = ICON_TOGGLE_GROUP_FIELDS.filter(
  (field) => field.kind === "toggle" && field.prop !== null,
).map((field) => String(field.prop));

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

/** What the tag carries with nobody having touched a control. */
const AT_REST = ["aria-label", "onChange", "options", "value"];

/** The controls that decide membership, and so must never print an attribute. */
const BUILDER_OWNED = ["shape", "value", "disableBoard", "tooltipPosition"];

/** Source citations belong in tables and prose, never in generated code. */
const CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;

const EXAMPLES: Array<[string, string]> = [
  ["Sizes.tsx", sizesCode],
  ["Tones.tsx", tonesCode],
  ["TooltipsAndDisabled.tsx", tooltipsCode],
  ["TrackVariants.tsx", trackVariantsCode],
];

describe("Icon Toggle Group snippet — the smallest honest call", () => {
  it("prints an options list, a selection and the listener that makes it movable", () => {
    expect(attributesOf(element())).toEqual(AT_REST);
    expect(element()).toContain("options={[");
    expect(optionsBlock()).toContain('{ value: "grid", icon: "ViewGrid", label: "Grid" }');
  });

  it("keeps the selection in the page, because value and onChange are required", () => {
    const text = snippet();
    expect(text).toContain('const [value, setValue] = useState("rows");');
    expect(element()).toContain("value={value}");
    expect(element()).toContain("onChange={setValue}");
  });

  it("names the row once, on the group", () => {
    expect(element()).toContain('aria-label="View mode"');
  });

  it("hands over five buttons, each with an icon", () => {
    const block = optionsBlock();
    expect((block.match(/value: "/g) ?? []).length).toBe(5);
    expect((block.match(/icon: "/g) ?? []).length).toBe(5);
  });

  it("stays silent about the props the component already defaults", () => {
    const text = element();
    for (const prop of [
      "variant",
      "buttonVariant",
      "rounded",
      "size",
      "tone",
      "fullWidth",
      "disabled",
      "className",
    ]) {
      expect(text).not.toMatch(new RegExp(`\\s${prop}[={\\s>/]`));
    }
  });

  it("keeps the four membership controls off the tag", () => {
    const text = element({
      shape: "named",
      value: "board",
      disableBoard: true,
      tooltipPosition: "bottom",
    });
    for (const id of BUILDER_OWNED) {
      if (id === "value") continue;
      expect(text, id).not.toMatch(new RegExp(`\\s${id}[={\\s>/]`));
    }
    // `value` is the one builder-owned control that does reach the tag — as the
    // state variable, never as the literal the control happens to hold.
    expect(text).toContain("value={value}");
    expect(text).not.toMatch(/value="(board|grid|list)"/);
    // …and puts what they decide where the caller would write it: in the array.
    expect(optionsBlock({ shape: "named", disableBoard: true, tooltipPosition: "bottom" })).toContain(
      "disabled: true",
    );
    expect(optionsBlock({ shape: "named", tooltipPosition: "left" })).toContain(
      'tooltipPosition: "left"',
    );
  });

  it("prints a tooltip only for the shape that has them", () => {
    expect(optionsBlock()).not.toContain("tooltip:");
    expect(optionsBlock({ shape: "views" })).not.toContain("tooltip:");
    const named = optionsBlock({ shape: "named" });
    expect(named).toContain('tooltip: "Switch to the grid"');
    expect((named.match(/tooltip: "/g) ?? []).length).toBe(5);
  });

  it("hides the tooltip position with the tooltips, so it cannot print alone", () => {
    const field = ICON_TOGGLE_GROUP_FIELDS.find(
      (each: PlaygroundField) => each.id === "tooltipPosition",
    );
    expect(field?.when).toBeTypeOf("function");
    const visible = (changes: Partial<PlaygroundState>) =>
      field?.when?.(Object.assign(seeds(), changes) as PlaygroundState);
    expect(visible({ shape: "views" })).toBeFalsy();
    expect(visible({ shape: "named" })).toBe(true);
    expect(element({ shape: "views", tooltipPosition: "right" })).not.toContain("right");
  });

  it("drops the labels entirely for the shape that carries none", () => {
    const block = optionsBlock({ shape: "unnamed" });
    expect(block).not.toContain("label:");
    expect(block).toContain('{ value: "grid", icon: "ViewGrid" }');
  });

  it("explains the fallback once, and only where the labels are gone", () => {
    expect(snippet({ shape: "unnamed" })).toContain("then the value");
    expect(snippet()).not.toContain("then the value");
  });

  it("uses the longer names the stretched shape is there for", () => {
    expect(optionsBlock({ shape: "wide" })).toContain('label: "Calendar view"');
  });
});

describe("Icon Toggle Group snippet — one control, one attribute", () => {
  it("moves the surface and nothing else", () => {
    expect(element({ variant: "glass" })).toContain('variant="glass"');
    expect(element({ variant: "none" })).toContain('variant="none"');
    expect(element({ variant: "glass" })).not.toContain("buttonVariant");
  });

  it("names what the resting buttons wear, including the two that hide the selection", () => {
    expect(element({ buttonVariant: "solid" })).toContain('buttonVariant="solid"');
    expect(element({ buttonVariant: "icon" })).toContain('buttonVariant="icon"');
    expect(element({ buttonVariant: "ghost" })).not.toContain("buttonVariant");
  });

  it("moves the corner and the scale, each on its own", () => {
    expect(element({ rounded: "full" })).toContain('rounded="full"');
    expect(element({ rounded: "lg" })).not.toContain("rounded");
    expect(element({ size: "xs" })).toContain('size="xs"');
    expect(element({ size: "md" })).not.toContain("size");
  });

  it("prints the tones the swatches pick, and nothing for the defaults", () => {
    expect(element({ tone: "emerald" })).toContain('tone="emerald"');
    expect(element({ tone: "blue" })).not.toContain("tone");
    expect(element({ accentTone: "fuchsia" })).toContain('accentTone="fuchsia"');
    expect(element({ accentTone: "" })).not.toContain("accentTone");
  });

  it("prints fullWidth as a bare flag, like a boolean should be", () => {
    expect(element({ fullWidth: true })).toMatch(/\sfullWidth(?=[\s>/])/);
    expect(element({ fullWidth: false })).not.toContain("fullWidth");
    expect(element({ disabled: true })).toMatch(/\sdisabled(?=[\s>/])/);
  });

  it("quotes the caller's classes and keeps an empty field empty", () => {
    expect(element({ className: "mt-4" })).toContain('className="mt-4"');
    expect(element({ className: "" })).not.toContain("className");
  });

  it("keeps the group's own button attributes out of the printed page", () => {
    const text = snippet({
      shape: "named",
      buttonVariant: "solid",
      variant: "glass",
      fullWidth: true,
      disabled: true,
      accentTone: "teal",
    });
    for (const forbidden of [
      "aria-checked=",
      "aria-pressed=",
      "tabIndex=",
      "role=",
      "active=",
      "color=",
      "accentColor=",
      "tooltipPosition=",
      "type=",
      "defaultValue=",
    ]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

describe("Icon Toggle Group snippet — the page's own hygiene", () => {
  it("never wears a source citation as a control's name", () => {
    for (const field of ICON_TOGGLE_GROUP_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
    }
    for (const group of iconToggleGroupConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("keeps citations out of the caption, the snippet and the examples", () => {
    const states: Partial<PlaygroundState>[] = [
      {},
      { shape: "named" },
      { shape: "unnamed" },
      { shape: "wide", fullWidth: true },
      { variant: "none", buttonVariant: "icon" },
    ];
    for (const changes of states) {
      expect(CITATION.test(iconToggleGroupCaption(changes as PlaygroundState))).toBe(false);
      expect(CITATION.test(snippet(changes))).toBe(false);
    }
    for (const [name, code] of EXAMPLES) {
      expect(CITATION.test(code), name).toBe(false);
    }
  });
});
