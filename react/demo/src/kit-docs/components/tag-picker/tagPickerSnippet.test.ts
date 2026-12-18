import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { TAG_PICKER_FIELDS, tagPickerCode, tagPickerConfig } from "./tagPickerPlayground";
import { IDS, tagPickerCaption } from "./tagPickerFixture";
import createCode from "./examples/Create.tsx?raw";
import fillVsPillsCode from "./examples/FillVsPills.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels. A
 * TagPicker documents badly in five specific ways, and all five are checked here:
 *
 *   • at rest the tag is the smallest honest call — `items`, `value`, `onChange` — because
 *     everything else sits at its documented default and the emitter keeps quiet there;
 *   • the array is the selection in *both* modes. A printed single-select that dropped
 *     the array, or kept `multi` while promising one id, would be code that does not
 *     compile or a field that cannot be filled, so the pair is checked as a pair;
 *   • the props that decide *what the rows are* live inside the items array, never as an
 *     attribute on the tag;
 *   • a control whose label names a prop moves that attribute and only it;
 *   • what the component owns — `role`, `aria-selected`, `aria-expanded`,
 *     `aria-multiselectable`, `aria-activedescendant` — and its private state (`open`,
 *     `query`, `focusedIndex`, `showAllTags`) never appear, because no caller can pass one.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of tagPickerConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(tagPickerConfig, state);
  return tagPickerCode({ state, data: {}, h });
};

/** The end of the `<TagPicker …>` tag, quotes and braces respected. */
const openEnd = (text: string): number => {
  const start = text.indexOf("<TagPicker");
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
  return text.slice(text.indexOf("<TagPicker"), openEnd(text));
};

/** The bare-flag props: true prints the word, false prints nothing at all. */
const TOGGLES = TAG_PICKER_FIELDS.filter(
  (field) =>
    field.kind === "toggle" &&
    field.prop !== null &&
    field.docDefault !== true &&
    field.default !== true,
).map((field) => String(field.prop));

/** The props whose documented default is *on*, so it is `false` that prints. */
const DEFAULTED_ON = ["multi", "highlightNew"];

const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9-]*)=/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) names.add(match[1]);
  return Array.from(names);
};

/** The narrow check: a line reference, not a sentence with a colon in it. */
const CITATION = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;

const commentsOnly = (source: string): string =>
  source
    .split("\n")
    .filter((line) => line.trimStart().startsWith("//") || line.trimStart().startsWith("*"))
    .join("\n");

const EXAMPLES: [string, string][] = [
  ["Create.tsx", createCode],
  ["FillVsPills.tsx", fillVsPillsCode],
  ["States.tsx", statesCode],
  ["Variants.tsx", variantsCode],
];

describe("the printed page is a file a reader can paste", () => {
  it("opens with the two imports a controlled field needs", () => {
    const text = snippet();
    expect(text.split("\n")[0]).toBe('import { useState } from "react";');
    expect(text).toContain(
      'import { CustomIcon, TagPicker, type TagPickerItem } from "@cjlapao/ui-kit";',
    );
  });

  it("declares the options above the component, typed", () => {
    expect(snippet()).toContain("const OPTIONS: TagPickerItem[] = [");
  });

  it("closes the component it opened", () => {
    const text = snippet();
    expect(text).toContain("export default function Demo() {");
    expect(text.trimEnd().endsWith("  );\n}")).toBe(true);
  });

  it("keeps the array the API asks for in both modes", () => {
    expect(snippet()).toContain("const [value, setValue] = useState<string[]>(");
    expect(element()).toContain("value={value}");
    expect(element()).toContain("onChange={setValue}");
    expect(element({ multi: false })).toContain("value={value}");
  });
});

describe("at rest the tag says the minimum", () => {
  it("carries exactly items, value and onChange", () => {
    expect(attributesOf(element()).sort()).toEqual(
      ["items", "onChange", "value"].sort(),
    );
  });

  it("keeps every documented default out of the page", () => {
    const text = snippet();
    for (const silent of [
      "multi=",
      "tagLimit=",
      "highlightNew=",
      "readOnly=",
      "allowCreate=",
      "variant=",
      "size=",
      "tone=",
      "itemColor=",
      "panelVariant=",
      "panelCorner=",
      "raisedSurface=",
      "validationStatus=",
      "glowIntensity=",
      "placeholder=",
      "searchPlaceholder=",
      "emptyMessage=",
      "loadingMessage=",
      "normalizeValue=",
      "onCreateItem=",
    ]) {
      expect(text, `${silent} should not be printed at its default`).not.toContain(silent);
    }
  });

  it("seeds the array with the leading rows the count control asked for", () => {
    expect(snippet()).toContain(
      'const [value, setValue] = useState<string[]>(["prod","staging"]);',
    );
    expect(snippet({ pickedCount: 4 })).toContain(
      'const [value, setValue] = useState<string[]>(["prod","staging","preview","gpu-a100"]);',
    );
    expect(snippet({ pickedCount: 0 })).toContain(
      "const [value, setValue] = useState<string[]>([]);",
    );
  });

  it("says what multi is doing, in prose the code cannot express", () => {
    expect(snippet()).toContain("// multi is the default");
    expect(snippet({ multi: false })).toContain("// multi off:");
  });

  it("keeps one comment block where the code cannot speak", () => {
    const comments = commentsOnly(snippet());
    expect(comments.split("\n\n").length).toBe(1);
  });
});

describe("the two modes print as two fields", () => {
  it("off, one id in the array and multi={false} on the tag", () => {
    const text = snippet({ multi: false, selection: "docker" });
    expect(text).toContain('const [value, setValue] = useState<string[]>(["docker"]);');
    expect(text).toContain("multi={false}");
  });

  it("off, the count control is not offered and the single choice is", () => {
    // A control hidden by `when` cannot emit, whatever its value claims.
    expect(
      snippet({ multi: false, pickedCount: 6, selection: "beta" }),
    ).not.toContain('useState<string[]>(["prod","staging","preview","gpu-a100","docker","beta"])');
    expect(snippet({ multi: false, selection: "beta" })).toContain('["beta"]');
  });

  it("on, the count control drives the array and multi stays unprinted", () => {
    const text = snippet({ multi: true, pickedCount: 3 });
    expect(text).not.toContain("multi=");
    expect(text).toContain('["prod","staging","preview"]');
  });

  it("single mode still holds one id in the array, not a bare string", () => {
    expect(element({ multi: false, selection: "none" })).not.toContain("undefined");
    expect(snippet({ multi: false, selection: "none" })).toContain(
      "const [value, setValue] = useState<string[]>([]);",
    );
  });
});

describe("what the rows are lives in the array, not on the tag", () => {
  it("plain rows carry a label and nothing else", () => {
    const text = snippet({ shape: "plain" });
    expect(text).toContain('{ id: "prod", label: "prod" },');
    expect(text).not.toContain("tags:");
    expect(text).not.toContain("icon:");
  });

  it("tagged rows print their trailing pill, which is also searchable", () => {
    const text = snippet({ shape: "tagged" });
    expect(text).toContain('tags: [{ label: "protected" }]');
    expect(text).not.toContain("icon:");
  });

  it("icon rows print the element the kit will render", () => {
    const text = snippet({ shape: "icons" });
    expect(text).toContain('icon: <CustomIcon icon="Server" size="sm" />');
    expect(text).not.toContain("tags:");
  });

  it("rich rows print both", () => {
    const text = snippet({ shape: "rich" });
    expect(text).toContain('icon: <CustomIcon icon="Server" size="sm" />');
    expect(text).toContain('tags: [{ label: "container" }]');
  });

  it("an empty list is an empty array, and the page says what that means", () => {
    const text = snippet({ shape: "empty" });
    expect(text).toContain("const OPTIONS: TagPickerItem[] = [\n];");
    expect(text).toContain("// Nothing was handed over");
  });
});

describe("a control that names a prop moves that attribute and only it", () => {
  const SINGLES: [Partial<PlaygroundState>, string][] = [
    [{ tagLimit: 0 }, "tagLimit={0}"],
    [{ tagLimit: 5 }, "tagLimit={5}"],
    [{ validationStatus: "error" }, 'validationStatus="error"'],
    [{ variant: "glass" }, 'variant="glass"'],
    [{ size: "lg" }, 'size="lg"'],
    [{ tone: "emerald" }, 'tone="emerald"'],
    [{ itemColor: "amber" }, 'itemColor="amber"'],
    [{ optionSelectedTone: "rose" }, 'optionSelectedTone="rose"'],
    [{ optionHoverTone: "teal" }, 'optionHoverTone="teal"'],
    [{ panelVariant: "glass" }, 'panelVariant="glass"'],
    [{ panelCorner: "rounded-lg" }, 'panelCorner="rounded-lg"'],
    [{ className: "mt-4" }, 'className="mt-4"'],
    [{ placeholder: "Pick a target" }, 'placeholder="Pick a target"'],
    [{ searchPlaceholder: "Find a tag" }, 'searchPlaceholder="Find a tag"'],
    [{ emptyMessage: "Nothing here" }, 'emptyMessage="Nothing here"'],
    [{ loadingMessage: "Hold on" }, 'loadingMessage="Hold on"'],
  ];

  for (const [changes, printed] of SINGLES) {
    it(`prints ${printed} and nothing else`, () => {
      const text = element(changes);
      expect(text).toContain(printed);
      // The one attribute this change is allowed to add, and no others.
      const added = printed.slice(0, printed.indexOf("="));
      expect(attributesOf(text).sort()).toEqual(
        ["items", "onChange", "value", added].sort(),
      );
    });
  }

  it("prints each toggle as a bare flag when it is on", () => {
    for (const name of TOGGLES) {
      const text = element({ [name]: true } as Partial<PlaygroundState>);
      expect(text, `${name} should print bare`).toContain(` ${name}`);
      expect(text, `${name} should not print a value`).not.toContain(`${name}=`);
    }
  });

  it("prints a documented-on prop only when it is switched off", () => {
    for (const name of DEFAULTED_ON) {
      expect(element({ [name]: true } as Partial<PlaygroundState>)).not.toContain(name);
      expect(element({ [name]: false } as Partial<PlaygroundState>)).toContain(
        `${name}={false}`,
      );
    }
  });

  it("prints nothing for a toggle switched back off", () => {
    for (const name of TOGGLES) {
      expect(element({ [name]: false } as Partial<PlaygroundState>)).not.toContain(
        ` ${name}`,
      );
    }
  });

  it("keeps glowIntensity quiet until a gradient paints a glow", () => {
    expect(element({ glowIntensity: "strong" })).not.toContain("glowIntensity");
    expect(element({ variant: "gradient", glowIntensity: "strong" })).toContain(
      'glowIntensity="strong"',
    );
  });
});

describe("the create half of the contract", () => {
  it("without allowCreate there is no create row to configure", () => {
    // `keepNew` is hidden by `when`, so a stale true cannot print a listener.
    expect(element({ allowCreate: false, keepNew: true })).not.toContain("onCreateItem");
    expect(snippet({ allowCreate: false, keepNew: true })).not.toContain("setCreated");
  });

  it("allowCreate alone prints the flag and says where a new word goes", () => {
    const text = snippet({ allowCreate: true });
    expect(element({ allowCreate: true })).toContain(" allowCreate");
    expect(text).toContain("// No onCreateItem");
  });

  it("onCreateItem is printed with the state it needs", () => {
    const text = snippet({ allowCreate: true, keepNew: true });
    expect(text).toContain("const [created, setCreated] = useState<string[]>([]);");
    expect(text).toContain("onCreateItem={(label) => setCreated([...created, label])}");
    expect(text).not.toContain("// No onCreateItem");
  });

  it("normalizeValue prints the function the stage really runs", () => {
    expect(element({ normalize: true })).toContain(
      "normalizeValue={(v) => v.toUpperCase()}",
    );
    expect(element({ normalize: false })).not.toContain("normalizeValue");
  });
});

describe("the printed page asks for nothing the caller cannot pass", () => {
  const FORBIDDEN = [
    "role",
    "aria-selected",
    "aria-multiselectable",
    "aria-activedescendant",
    "aria-expanded",
    "aria-haspopup",
    "aria-busy",
    "aria-disabled",
    "aria-invalid",
    "tabIndex",
    "open",
    "query",
    "focusedIndex",
    "cursorByKeyboard",
    "showAllTags",
    "color",
    "panelTone",
    "escapeBoundary",
    "gradientFrom",
    "gradientTo",
    "style",
  ];

  const STATES: Partial<PlaygroundState>[] = [
    {},
    { multi: false },
    { shape: "empty" },
    { loading: true, disabled: true },
    { variant: "gradient", glowIntensity: "strong", allowCreate: true, keepNew: true },
    { readOnly: true, tagLimit: 0, highlightNew: false, validationStatus: "error" },
  ];

  for (const [index, changes] of STATES.entries()) {
    it(`state ${index} passes nothing the component owns`, () => {
      const text = element(changes);
      for (const name of FORBIDDEN) {
        expect(text, `${name} is not the caller's to pass`).not.toContain(`${name}=`);
        if (name !== "style" && name !== "open" && name !== "color") {
          expect(text, `${name} is not the caller's to pass`).not.toContain(
            ` ${name}`,
          );
        }
      }
    });
  }

  it("every prop a control names can actually be printed", () => {
    for (const field of TAG_PICKER_FIELDS) {
      if (!field.prop) continue;
      const printed = snippet(swing(field));
      expect(
        printed,
        `${field.id} can never print its own prop`,
      ).toContain(String(field.prop));
    }
  });
});

/** A value for `field` that is not its default, so its prop has a chance to print. */
function swing(field: PlaygroundField): Partial<PlaygroundState> {
  const changes: Partial<PlaygroundState> = {};
  if (field.kind === "toggle") {
    changes[field.id] = !field.default;
  } else if (field.kind === "choice") {
    const other = field.options.find((option) => option.value !== field.default);
    changes[field.id] = other ? other.value : field.default;
  } else if (field.kind === "number") {
    changes[field.id] = (field.default ?? 0) + 1;
  } else if (field.kind === "text") {
    changes[field.id] = "x";
  } else if (field.kind === "custom") {
    changes[field.id] = "emerald";
  }
  if (field.id === "glowIntensity") changes.variant = "gradient";
  if (field.id === "keepNew") changes.allowCreate = true;
  if (field.id === "selection") changes.multi = false;
  if (field.id === "pickedCount") changes.multi = true;
  return changes;
}

describe("the page's own words carry no line numbers", () => {
  it("keeps citations out of control labels and group titles", () => {
    for (const field of tagPickerConfig.fields) {
      expect(hasCitation(field.label), `the label "${field.label}" cites a line`).toBe(
        false,
      );
    }
    for (const group of tagPickerConfig.groups) {
      expect(hasCitation(group.title), `the group "${group.title}" cites a line`).toBe(
        false,
      );
    }
  });

  it("keeps them out of the caption, the printed page and the examples", () => {
    const states: Partial<PlaygroundState>[] = [
      {},
      { multi: false },
      { shape: "empty" },
      { allowCreate: true, keepNew: true, normalize: true },
      { loading: true },
      { tagLimit: 0, pickedCount: 6 },
    ];
    for (const changes of states) {
      const state = Object.assign(seeds(), changes) as PlaygroundState;
      for (const line of tagPickerCaption(state)) {
        expect(CITATION.test(line), `the caption says "${line}"`).toBe(false);
      }
      expect(CITATION.test(snippet(changes))).toBe(false);
    }
    for (const [name, source] of EXAMPLES) {
      expect(CITATION.test(commentsOnly(source)), `${name} cites a line`).toBe(false);
    }
  });

  it("names the rows it means, in the order the popup will show them", () => {
    expect(IDS).toEqual([
      "prod",
      "staging",
      "preview",
      "gpu-a100",
      "docker",
      "beta",
    ]);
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
