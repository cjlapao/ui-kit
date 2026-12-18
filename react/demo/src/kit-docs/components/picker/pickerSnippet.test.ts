import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { PICKER_FIELDS, pickerCode, pickerConfig } from "./pickerPlayground";
import { IDS, ROWS, pickerCaption } from "./pickerFixture";
import customBodyCode from "./examples/CustomBody.tsx?raw";
import inRowCode from "./examples/InRow.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import tonesCode from "./examples/Tones.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";
import workspaceCode from "./examples/Workspace.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels.
 * A Picker documents badly in five specific ways, and all five are checked:
 *
 *   • at rest the tag is the smallest honest call — an items array, the selection and
 *     the listener that makes it movable — because every surface prop sits at its
 *     documented default and the emitter keeps quiet about those;
 *   • the two halves of the selection contract belong together. A printed page that
 *     offers `selectedId` while `multi` is on is a field that cannot be filled, so
 *     the pair is checked as a pair, in both modes;
 *   • the controls that decide *what the rows are* are list controls: their effect is
 *     printed inside the items array, never as an attribute on the tag;
 *   • a control whose label names a prop moves that attribute and only it;
 *   • the attributes the component owns — `role`, `aria-selected`, `aria-expanded`,
 *     `aria-activedescendant` — and the popup's own state (`open`, `query`, the
 *     keyboard cursor) never appear in the printed page, because a caller cannot
 *     pass a single one of them.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of pickerConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(pickerConfig, state);
  return pickerCode({ state, data: {}, h });
};

/**
 * Where the element begins. Not `indexOf("<Picker")`: the printed page now names
 * the type in a declaration too — `useState<PickerItem[]>(ITEMS)` — and that is a
 * false `<Picker` waiting for anyone who searches for the tag by prefix.
 */
const tagStart = (text: string): number => {
  const start = text.search(/<Picker(?=[\s/>])/);
  if (start === -1) throw new Error(`no element printed:\n${text}`);
  return start;
};

/** The end of the `<Picker …>` tag, quotes and braces respected. */
const openEnd = (text: string): number => {
  const start = tagStart(text);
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
  return text.slice(tagStart(text), openEnd(text));
};

/** Attributes the toggles can print without a value. */
const TOGGLES = PICKER_FIELDS.filter(
  (field) => field.kind === "toggle" && field.prop !== null,
).map((field) => String(field.prop));

const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9-]*)=/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) names.add(match[1]);
  return Array.from(names);
};

/** Every `?raw` example, with their comments kept and their strings dropped. */
const EXAMPLES: [string, string][] = [
  ["Variants.tsx", variantsCode],
  ["Workspace.tsx", workspaceCode],
  ["CustomBody.tsx", customBodyCode],
  ["States.tsx", statesCode],
  ["Tones.tsx", tonesCode],
  ["InRow.tsx", inRowCode],
];

const CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;

const commentsOnly = (source: string): string =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block)
    .split("\n")
    .filter((line) => line.trimStart().startsWith("//"))
    .join("\n");

// ── The shape of the printed page ────────────────────────────────────────────

describe("the shape of the printed page", () => {
  it("prints a whole file a reader could paste", () => {
    const text = snippet();
    expect(text).toContain('import { useState } from "react";');
    expect(text).toContain(
      'import { CustomIcon, Picker, type PickerItem } from "@cjlapao/ui-kit";',
    );
    expect(text).toContain("const ITEMS: PickerItem[] = [");
    expect(text).toContain("export default function Demo() {");
    expect(text.trimEnd().endsWith("}")).toBe(true);
  });

  it("prints the six rows the stage is holding, tags included", () => {
    const text = snippet();
    for (const row of ROWS) {
      expect(text, row.id).toContain(`id: ${JSON.stringify(row.id)}`);
      expect(text, row.title).toContain(`title: ${JSON.stringify(row.title)}`);
    }
    // The tags are what the filter slice reads, so they are part of the data.
    expect((text.match(/tags: \[/g) ?? []).length).toBe(ROWS.length);
    expect(text).toContain('label: "Stable"');
  });

  it("at rest asks for nothing beyond the items and the selection", () => {
    const attrs = attributesOf(element());
    expect(attrs.sort()).toEqual(
      ["items", "onSelect", "selectedId"].sort(),
    );
  });

  it("says nothing about a prop that already sits at its documented default", () => {
    const text = element();
    for (const name of [
      "variant",
      "size",
      "tone",
      "corner",
      "panelVariant",
      "panelCorner",
      "glowIntensity",
      "leadingIcon",
      "hideCaret",
      "lines",
      "placeholder",
      "searchPlaceholder",
      "emptyMessage",
      "className",
      "loading",
      "disabled",
      "validationStatus",
      "maxPillsShown",
      "groupSelectable",
      "multi",
      "allowCreate",
      "onCreateItem",
    ]) {
      expect(text, `the tag prints ${name} at rest`).not.toContain(`${name}=`);
    }
  });

  it("keeps the four list controls off the tag, where they belong in the data", () => {
    const text = element({ shape: "grouped", defaultFilter: true });
    for (const id of ["shape", "selection", "pickedCount"]) {
      expect(text, id).not.toMatch(new RegExp(`\\s${id}=`));
    }
  });
});

// ── The selection contract ───────────────────────────────────────────────────

describe("the value the list may be told to offer", () => {
  it("prints the flag with the hook that keeps the value, never on its own", () => {
    const text = snippet({ allowCreate: true });
    expect(element({ allowCreate: true })).toMatch(/\sallowCreate(?=[\s>])/);
    // `allowCreate` alone is a promise nobody keeps: the component remembers the
    // value for the session, but the catalogue is the caller's, so the printed page
    // holds one and appends to it.
    expect(text).toContain(
      "const [items, setItems] = useState<PickerItem[]>(ITEMS);",
    );
    expect(text).toContain("items={items}");
    expect(text).toContain("onCreateItem={(item) =>");
    expect(text).toContain("prev.some((each) => each.id === item.id)");
    expect(text).toContain("[...prev, item]");
  });

  it("leaves the items a plain const while the offer is off", () => {
    const text = snippet();
    expect(text).toContain("items={ITEMS}");
    expect(text).not.toMatch(/\sallowCreate/);
    expect(text).not.toContain("onCreateItem");
    expect(text).not.toMatch(/const \[items,/);
  });

  it("keeps the pair together in multi mode, where a value is added not replaced", () => {
    const text = snippet({ multi: true, pickedCount: 1, allowCreate: true });
    expect(text).toContain("selectedIds={selectedIds}");
    expect(text).toContain("onMultiChange={setSelectedIds}");
    expect(text).toContain("allowCreate");
    expect(text).toContain("onCreateItem");
    // Two states, printed in the order the reader reads them: the catalogue, then
    // the selection.
    expect(text.indexOf("const [items,")).toBeLessThan(
      text.indexOf("const [selectedIds,"),
    );
  });
});

describe("the selection contract", () => {
  it("prints the single-select pair, state and listener together", () => {
    const text = snippet();
    expect(text).toContain(
      'const [selectedId, setSelectedId] = useState<string | undefined>("api-gateway");',
    );
    expect(text).toContain("selectedId={selectedId}");
    expect(text).toContain("onSelect={(item) => setSelectedId(item.id)}");
    expect(text).not.toMatch(/selectedIds=/);
    expect(text).not.toContain("onMultiChange");
  });

  it("swaps to the multi pair and drops the single one altogether", () => {
    const text = snippet({ multi: true, pickedCount: 2 });
    expect(text).toContain(
      'const [selectedIds, setSelectedIds] = useState<string[]>(["api-gateway","auth-service"]);',
    );
    expect(text).toContain("selectedIds={selectedIds}");
    expect(text).toContain("onMultiChange={setSelectedIds}");
    expect(text).toContain("multi");
    expect(text).not.toMatch(/selectedId=\{/);
    expect(text).not.toContain("onSelect=");
  });

  it("names no row when nothing is picked, and no chips when none are picked", () => {
    const single = snippet({ selection: "none" });
    expect(single).toContain(
      "const [selectedId, setSelectedId] = useState<string | undefined>(undefined);",
    );
    expect(single).toContain("selectedId={selectedId}");
    const multi = snippet({ multi: true, pickedCount: 0 });
    expect(multi).toContain("useState<string[]>([]);");
  });

  it("counts the chips the trigger is holding from the picked count", () => {
    for (const count of [1, 3, 6]) {
      const text = snippet({ multi: true, pickedCount: count });
      const printed = /useState<string\[\]>\(\[(.*?)\]\);/.exec(text)?.[1] ?? "";
      expect(
        printed.split('"').filter((part) => IDS.includes(part.trim())).length,
        `${count} picked`,
      ).toBe(count);
    }
  });
});

// ── The list the controls describe ───────────────────────────────────────────

describe("the list the controls describe", () => {
  it("adds the second line only when the rows are detailed", () => {
    expect(snippet({ shape: "plain" })).not.toContain("subtitle:");
    expect(snippet({ shape: "detailed" })).toContain("subtitle:");
    expect(snippet({ shape: "detailed" })).toContain("description:");
  });

  it("adds headers only for the shapes that carry them", () => {
    expect(snippet({ shape: "detailed" })).not.toContain("group:");
    expect(snippet({ shape: "grouped" })).toContain('group: "Running"');
    expect(snippet({ shape: "grouped" })).toContain('group: "Archived"');
  });

  it("hands an icon element over for the rich shapes, and none for the plain ones", () => {
    expect(snippet({ shape: "plain" })).not.toContain("<CustomIcon");
    expect(snippet({ shape: "rich" })).toContain(
      'icon: <CustomIcon icon="Server" size="sm" />',
    );
  });

  it("prints a body and its textValue only for the shape that needs them", () => {
    const plain = snippet({ shape: "rich" });
    expect(plain).not.toContain("body:");
    expect(plain).not.toContain("textValue:");
    const custom = snippet({ shape: "custom" });
    expect(custom).toContain("textValue:");
    expect(custom).toContain('body: <span data-body="api-gateway"');
    // The comment that explains the fallback appears where the fallback is needed.
    expect(custom).toContain("textValue is what search and a reader are left with");
    expect(plain).not.toContain("textValue is what search and a reader are left with");
  });

  it("hands over an empty array for the empty shape, and says why once", () => {
    const text = snippet({ shape: "empty" });
    expect(text).toContain("const ITEMS: PickerItem[] = [\n];");
    expect(text).toContain("the popup renders the kit’s own empty");
    expect(snippet({ shape: "plain" })).not.toContain(
      "the popup renders the kit’s own empty",
    );
  });

  it("prints the filter object only while the toggle is on", () => {
    const off = snippet();
    expect(off).not.toContain("defaultFilter");
    const on = snippet({ defaultFilter: true });
    expect(on).toContain('defaultFilter={{ label: "Stable"');
    expect(on).toContain(
      'predicate: (item) => Boolean(item.tags?.some((tag) => tag.label === "Stable"))',
    );
  });
});

// ── One control, one attribute ───────────────────────────────────────────────

describe("one control, one attribute", () => {
  const singles: [Partial<PlaygroundState>, string][] = [
    [{ variant: "glass" }, 'variant="glass"'],
    [{ variant: "underline" }, 'variant="underline"'],
    [{ size: "xs" }, 'size="xs"'],
    [{ corner: "rounded-lg" }, 'corner="rounded-lg"'],
    [{ panelVariant: "elevated" }, 'panelVariant="elevated"'],
    [{ panelCorner: "none" }, 'panelCorner="none"'],
    [{ tone: "emerald" }, 'tone="emerald"'],
    [{ inputFillTone: "rose" }, 'inputFillTone="rose"'],
    [{ optionSelectedTone: "amber" }, 'optionSelectedTone="amber"'],
    [{ optionHoverTone: "selected" }, 'optionHoverTone="selected"'],
    [{ validationStatus: "error" }, 'validationStatus="error"'],
    [{ leadingIcon: "Server" }, 'leadingIcon="Server"'],
    [{ className: "mt-4" }, 'className="mt-4"'],
    [{ placeholder: "Pick a workspace" }, 'placeholder="Pick a workspace"'],
    [
      { searchPlaceholder: "Filter workspaces…" },
      'searchPlaceholder="Filter workspaces…"',
    ],
    [{ emptyMessage: "Nothing here yet." }, 'emptyMessage="Nothing here yet."'],
  ];

  for (const [changes, printed] of singles) {
    it(`moves exactly one attribute for ${Object.keys(changes)[0]}`, () => {
      const text = element(changes);
      expect(text).toContain(printed);
      const name = printed.split("=")[0];
      expect((text.match(new RegExp(`\\s${name}=`, "g")) ?? []).length).toBe(1);
    });
  }

  it("prints the toggles as bare flags", () => {
    expect(element({ multi: true })).toMatch(/\smulti(?=[\s>])/);
    expect(element({ hideCaret: true })).toMatch(/\shideCaret(?=[\s>])/);
    expect(element({ loading: true })).toMatch(/\sloading(?=[\s>])/);
    expect(element({ disabled: true })).toMatch(/\sdisabled(?=[\s>])/);
    expect(element({ multi: true, groupSelectable: true, shape: "grouped" })).toMatch(
      /\sgroupSelectable(?=[\s>])/,
    );
    for (const name of TOGGLES) {
      expect(element({ [name]: false })).not.toMatch(
        new RegExp(`\\s${name}(?=[\\s>])`),
      );
    }
  });

  it("prints numbers as numbers", () => {
    expect(element({ multi: true, maxPillsShown: 2 })).toContain(
      "maxPillsShown={2}",
    );
  });

  it("prints the line reservation only when it is asked for", () => {
    expect(element({ lines: "" })).not.toContain("lines=");
    expect(element({ lines: "1" })).toContain("lines={1}");
    expect(element({ lines: "2" })).toContain("lines={2}");
  });

  it("keeps the glow with the only variant that paints one", () => {
    expect(element({ glowIntensity: "strong" })).not.toContain("glowIntensity");
    const gradient = element({ variant: "gradient", glowIntensity: "strong" });
    expect(gradient).toContain('variant="gradient"');
    expect(gradient).toContain('glowIntensity="strong"');
  });
});

// ── What a caller cannot pass ────────────────────────────────────────────────

describe("what a caller cannot pass", () => {
  const FORBIDDEN = [
    "role",
    "aria-selected",
    "aria-multiselectable",
    "aria-expanded",
    "aria-haspopup",
    "aria-controls",
    "aria-busy",
    "aria-invalid",
    "aria-activedescendant",
    "aria-label",
    "tabIndex",
    "type",
    "open",
    "query",
    "activeIndex",
    "filterActive",
    "escapeBoundary",
    "color",
    "panelTone",
    "raisedSurface",
  ];

  it("never prints an attribute the component owns or ignores", () => {
    const states: Partial<PlaygroundState>[] = [
      {},
      { multi: true, pickedCount: 4 },
      { shape: "grouped", multi: true, groupSelectable: true },
      { shape: "custom", variant: "glass", tone: "violet" },
      { shape: "empty", validationStatus: "error" },
      { variant: "gradient", glowIntensity: "strong", lines: "2" },
    ];
    for (const changes of states) {
      const text = element(changes);
      for (const name of FORBIDDEN) {
        expect(
          new RegExp(`\\s${name}=`).test(text),
          `${JSON.stringify(changes)} prints ${name}=`,
        ).toBe(false);
      }
    }
  });

  it("keeps the popup’s own state out of the tag entirely", () => {
    const text = snippet({ shape: "rich" });
    expect(text).not.toMatch(/\sopen[={]/);
    expect(text).not.toMatch(/\squery[={]/);
    expect(text).not.toContain("useId");
  });
});

// ── The `when` rules ─────────────────────────────────────────────────────────

describe("the when rules", () => {
  const field = (id: string): PlaygroundField => {
    const found = PICKER_FIELDS.find((each) => each.id === id);
    if (!found) throw new Error(`no field "${id}"`);
    return found;
  };

  it("shows the count and the chips only while the field multi-selects", () => {
    const pickedCount = field("pickedCount").when;
    const maxPills = field("maxPillsShown").when;
    expect(pickedCount && pickedCount(seeds())).toBe(false);
    expect(
      pickedCount &&
        pickedCount(Object.assign(seeds(), { multi: true }) as PlaygroundState),
    ).toBe(true);
    expect(maxPills && maxPills(seeds())).toBe(false);
  });

  it("shows the group toggle only where a clickable header could exist", () => {
    const when = field("groupSelectable").when;
    const at = (changes: Partial<PlaygroundState>) =>
      Boolean(when && when(Object.assign(seeds(), changes) as PlaygroundState));
    expect(at({})).toBe(false);
    expect(at({ multi: true })).toBe(false);
    expect(at({ shape: "grouped" })).toBe(false);
    expect(at({ multi: true, shape: "grouped" })).toBe(true);
    expect(at({ multi: true, shape: "custom" })).toBe(true);
  });

  it("shows the glow only for the gradient variant", () => {
    const when = field("glowIntensity").when;
    const at = (variant: string) =>
      Boolean(when && when(Object.assign(seeds(), { variant }) as PlaygroundState));
    expect(at("flat")).toBe(false);
    expect(at("glass")).toBe(false);
    expect(at("gradient")).toBe(true);
  });

  it("shows one half of the selection contract at a time", () => {
    const selection = field("selection").when;
    const picked = field("pickedCount").when;
    const at = (changes: Partial<PlaygroundState>) =>
      Object.assign(seeds(), changes) as PlaygroundState;
    expect(selection && selection(at({}))).toBe(true);
    expect(selection && selection(at({ multi: true }))).toBe(false);
    expect(picked && picked(at({ multi: true }))).toBe(true);
  });
});

// ── What the page never says ────────────────────────────────────────────────

describe("what the page never says", () => {
  it("keeps source lines out of every control label and group title", () => {
    for (const field of PICKER_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
    }
    for (const group of pickerConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("keeps them out of the caption and the printed page too", () => {
    for (const changes of [
      {},
      { multi: true, pickedCount: 3 },
      { shape: "empty", emptyMessage: "Nothing here." },
      { shape: "custom" },
      { variant: "gradient", glowIntensity: "strong" },
    ] as Partial<PlaygroundState>[]) {
      const state = Object.assign(seeds(), changes) as PlaygroundState;
      expect(CITATION.test(pickerCaption(state)), JSON.stringify(changes)).toBe(
        false,
      );
      expect(CITATION.test(snippet(changes)), JSON.stringify(changes)).toBe(false);
    }
  });

  it("keeps them out of the examples' comments", () => {
    for (const [name, source] of EXAMPLES) {
      expect(CITATION.test(commentsOnly(source)), name).toBe(false);
    }
  });
});

// ── The rung the Code view names ─────────────────────────────────────────────

describe("the rung the Code view prints", () => {
  it("says nothing while the field draws the rung it draws by default", () => {
    expect(element({})).not.toMatch(/\sformat=/);
  });

  it("names the rung once the reader moves off it", () => {
    expect(element({ format: "tablet" })).toContain('format="tablet"');
    expect(element({ format: "mobile" })).toContain('format="mobile"');
  });
});
