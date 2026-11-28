import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  VARIABLE_PICKER_FIELDS,
  variablePickerCode,
  variablePickerConfig,
} from "./variablePickerPlayground";
import { MASK, PICKER, variableCaption } from "./variablePickerFixture";
import basicsCode from "./examples/Basics.tsx?raw";
import dockedCode from "./examples/Docked.tsx?raw";
import secretsCode from "./examples/SecretsAndMissing.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels. The
 * Variable Picker documents badly in five specific ways, and all five are checked here:
 *
 *   • at rest the call is the smallest honest one — `groups` and `onSelect`, plus the two
 *     callbacks the stage wires — because everything else sits at its documented default
 *     and the emitter keeps quiet there;
 *   • `groups` is data the caller owns, so it is printed as a module-level literal with
 *     its real `SmartVariableGroup[]` type, not as an invented attribute on the tag;
 *   • the two things that look like props but are not — whether the header has a close
 *     button and whether rows print values — are the *presence* of `onClose` and
 *     `resolve`, so they print as functions or not at all, never as booleans;
 *   • a control whose label names a prop moves that attribute and only it;
 *   • what the component owns — `role`, `aria-selected`, `tabindex`, its own `search`,
 *     `activeTab` and the token it builds — never appears, because no caller can pass one.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of variablePickerConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(variablePickerConfig, state);
  return variablePickerCode({ state, data: {}, h });
};

/** The end of the `<VariablePicker …>` tag, quotes and braces respected. */
const openEnd = (text: string): number => {
  const start = text.indexOf("<VariablePicker");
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
  throw new Error(`the card tag never closes:\n${text}`);
};

const element = (changes: Partial<PlaygroundState> = {}): string => {
  const text = snippet(changes);
  return text.slice(text.indexOf("<VariablePicker"), openEnd(text));
};

const attributesOf = (text: string): string[] => {
  const names = new Set<string>();
  const pattern = /(?:^|\s)([a-zA-Z][a-zA-Z0-9-]*)=/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) names.add(match[1]);
  return Array.from(names);
};

/** Every prop `VariablePickerProps` really has, copied from the component's interface. */
const REAL_PROPS = [
  "groups",
  "onSelect",
  "onClose",
  "resolve",
  "tone",
  "optionHoverTone",
  "size",
  "variant",
  "panelTone",
  "inputFillTone",
  "corner",
  "raisedSurface",
  "initialSearch",
  "title",
  "className",
];

/** What the component decides for itself; a printed one of these would be a lie. */
const FORBIDDEN = [
  "role=",
  "aria-label=",
  "aria-selected",
  "aria-modal",
  "aria-labelledby=",
  "aria-multiselectable",
  "tabIndex=",
  "activeTab",
  "search=",
  "open=",
  "hidden=",
  "data-vp-card",
  "SearchBar",
  "ScrollArea",
  "<Tabs",
  "<Panel",
  "PANEL_TONE_FOR_FIELD",
  "POPUP_ROW_WASH",
  "whitespace-nowrap",
  "fullToken=",
];

const PROBES: Record<string, { value: PlaygroundValue; prints: string }> = {
  initialSearch: { value: "region", prints: 'initialSearch="region"' },
  tone: { value: "amber", prints: 'tone="amber"' },
  optionHoverTone: { value: "selected", prints: 'optionHoverTone="selected"' },
  inputFillTone: { value: "emerald", prints: 'inputFillTone="emerald"' },
  variant: { value: "glass", prints: 'variant="glass"' },
  panelTone: { value: "rose", prints: 'panelTone="rose"' },
  corner: { value: "rounded-md", prints: 'corner="rounded-md"' },
  size: { value: "lg", prints: 'size="lg"' },
  raisedSurface: { value: true, prints: "raisedSurface" },
  title: { value: "Pick one", prints: 'title="Pick one"' },
  className: { value: "mt-4", prints: 'className="mt-4"' },
};

describe("the Code view at rest", () => {
  it("is the smallest honest call", () => {
    const printed = element();
    expect(attributesOf(printed).sort()).toEqual(
      ["groups", "onClose", "onSelect", "resolve"].sort(),
    );
  });

  it("names the two required props every time", () => {
    for (const shape of ["full", "one", "blank", "none"] as const) {
      const printed = element({ shape });
      expect(printed).toContain("groups={GROUPS}");
      expect(printed).toContain("onSelect={(variable) => setChosen(variable.fullToken)}");
    }
  });

  it("keeps every surface prop out until a control moves it", () => {
    const printed = element();
    for (const prop of [
      "tone",
      "optionHoverTone",
      "inputFillTone",
      "variant",
      "panelTone",
      "corner",
      "size",
      "raisedSurface",
      "title",
      "initialSearch",
      "className",
    ]) {
      expect(printed).not.toContain(`${prop}=`);
    }
  });

  it("imports the type the data is annotated with", () => {
    const text = snippet();
    expect(text).toContain("type SmartVariableGroup");
    expect(text).toContain("const GROUPS: SmartVariableGroup[] = [");
    expect(text).toContain('from "@cjlapao/ui-kit"');
  });

  it("prints the groups as data the caller owns, semicolon and all", () => {
    const text = snippet();
    const literal = text.slice(
      text.indexOf("const GROUPS"),
      text.indexOf("];", text.indexOf("const GROUPS")) + 2,
    );
    expect(literal).toContain('id: "app"');
    expect(literal).toContain('label: "Environment",');
    expect(literal).toContain('tone: "violet",');
    expect(literal).toContain('key: "REGION"');
    expect(literal).toContain("secret: true");
    expect(literal.trim().endsWith("];")).toBe(true);
    expect(literal).not.toContain("runtime");
  });

  it("keeps the empty array honest rather than dropping the prop", () => {
    expect(element({ shape: "none" })).toContain("groups={GROUPS}");
    expect(snippet({ shape: "none" })).toContain(
      "const GROUPS: SmartVariableGroup[] = [];",
    );
  });

  it("prints the page's own line for what onSelect reported", () => {
    const text = snippet();
    expect(text).toContain('chosen || "Nothing chosen yet"');
    expect(text).toContain('<p className="mt-3 font-mono text-xs">');
  });
});

describe("the two callbacks that are not props", () => {
  it("arms the header and Escape only while onClose is wired", () => {
    const armed = snippet();
    expect(armed).toContain("onClose={() => setOpen(false)}");
    expect(armed).toContain("const [open, setOpen] = useState(true);");
    expect(armed).toContain("<button type=\"button\" onClick={() => setOpen(true)}>");
  });

  it("drops the whole open state when the card cannot be closed", () => {
    const text = snippet({ closable: false });
    expect(text).not.toContain("onClose=");
    expect(text).not.toContain("setOpen");
    expect(text).toContain("no close button");
    expect(text).toContain("Escape");
  });

  it("prints resolve as a function the page wrote, never a boolean", () => {
    const text = snippet();
    expect(text).toContain("resolve={resolveVariable}");
    expect(text).toContain("const resolveVariable = (variable: SmartVariable) =>");
    expect(text).toContain('{ state: "resolved", value: variable.value }');
    expect(text).toContain('{ state: "missing", value: "" }');
    expect(text).not.toContain("resolve={true}");
  });

  it("leaves the resolver out entirely when rows are asked to print nothing", () => {
    const text = snippet({ resolve: false });
    expect(text).not.toContain("resolve=");
    expect(text).not.toContain("resolveVariable");
    expect(text).not.toContain("SmartVariable,");
    expect(text).toContain("token badge");
  });
});

describe("the data the caller hands over", () => {
  it("trims the catalogue to what the shape control asked for", () => {
    const one = snippet({ shape: "one" });
    expect(one).toContain('id: "app"');
    expect(one).not.toContain('id: "secrets"');
    expect(one).not.toContain('id: "infra"');

    const blank = snippet({ shape: "blank" });
    expect(blank).toContain('id: "drafts"');
    expect(blank).toContain("variables: []");
    expect(blank).toContain("No drafts variables.");
  });

  it("keeps a group's hue with the group, not on the tag", () => {
    const text = snippet();
    const literal = text.slice(text.indexOf("const GROUPS"), text.indexOf("];"));
    expect(literal).toContain('tone: "rose"');
    expect(literal.indexOf('tone: "rose"')).toBeLessThan(
      literal.indexOf('id: "infra"'),
    );
    expect(element()).not.toContain("tone=");
  });

  it("types the secret and the env token where they belong", () => {
    const text = snippet();
    expect(text).toContain("secret: true");
    expect(text).toContain('type: "env"');
    expect(text).not.toContain(MASK);
  });
});

describe("one control, one attribute", () => {
  const fields = VARIABLE_PICKER_FIELDS.filter(
    (field: PlaygroundField) => field.prop !== null,
  );

  for (const field of fields) {
    const prop = String(field.prop);
    const probe = PROBES[field.id];

    it(`moves ${prop} and nothing else`, () => {
      expect(probe).toBeTruthy();
      if (field.kind === "toggle") {
        // A flag has no `name=` for the attribute scan to find, so it is checked as
        // a word: present when on, gone entirely when off.
        expect(element({ [field.id]: probe.value })).toContain(prop);
        expect(element({ [field.id]: false })).not.toContain(prop);
        return;
      }
      const before = attributesOf(element());
      const after = attributesOf(element({ [field.id]: probe.value }));
      expect(element({ [field.id]: probe.value })).toContain(probe.prints);
      expect(after.filter((name) => !before.includes(name))).toEqual([prop]);
      expect(before.filter((name) => !after.includes(name))).toEqual([]);
    });
  }

  it("asks only for props the component really declares", () => {
    for (const field of variablePickerConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(REAL_PROPS).toContain(field.prop);
    }
  });

  it("prints a flag as a flag", () => {
    expect(element({ raisedSurface: true })).toMatch(/\sraisedSurface\s/);
    expect(element({ raisedSurface: true })).not.toContain("raisedSurface={true}");
    expect(element({ raisedSurface: false })).not.toContain("raisedSurface");
  });

  it("says nothing at all for a hue that was never picked", () => {
    for (const id of ["tone", "optionHoverTone", "inputFillTone"]) {
      expect(element({ [id]: "" })).not.toContain(`${id}=`);
    }
  });

  it("lets the row wash follow the row's own hue without naming a colour", () => {
    expect(element({ optionHoverTone: "selected" })).toContain(
      'optionHoverTone="selected"',
    );
  });

  it("empties a text control by leaving the prop out", () => {
    expect(element({ title: "Pick one" })).toContain('title="Pick one"');
    expect(element({ title: "" })).not.toContain("title=");
    expect(element({ initialSearch: "region" })).toContain('initialSearch="region"');
    expect(element({ initialSearch: "" })).not.toContain("initialSearch=");
    expect(element({ className: "mt-4" })).toContain('className="mt-4"');
    expect(element({ className: "" })).not.toContain("className=");
  });

  it("quotes a caller's sentence rather than interpolating it", () => {
    expect(element({ title: "Insert into the greeting" })).toContain(
      'title="Insert into the greeting"',
    );
  });
});

describe("what the component owns", () => {
  it("never prints a thing no caller can pass", () => {
    for (const shape of ["full", "one", "blank", "none"] as const) {
      for (const resolve of [true, false]) {
        for (const closable of [true, false]) {
          const text = snippet({ shape, resolve, closable });
          const where = `shape=${shape} resolve=${resolve} closable=${closable}`;
          for (const forbidden of FORBIDDEN) {
            expect(text, `${where} leaked ${forbidden}`).not.toContain(forbidden);
          }
        }
      }
    }
  });

  it("keeps the kit's own words out of the attributes", () => {
    const text = element();
    expect(text).not.toContain(PICKER.title);
    expect(text).not.toContain(PICKER.searchPlaceholder);
    expect(text).not.toContain(PICKER.noVariables);
  });
});

describe("the text itself", () => {
  it("balances its braces, brackets and quotes", () => {
    const text = snippet({
      variant: "glass",
      panelTone: "rose",
      raisedSurface: true,
      optionHoverTone: "amber",
    });
    for (const [open, close] of [
      ["{", "}"],
      ["[", "]"],
      ["(", ")"],
    ]) {
      const count = (char: string) =>
        text.split(char).length - 1;
      expect(count(open)).toBe(count(close));
    }
    expect(text.split('"').length % 2).toBe(1);
  });

  it("declares every field it can print, once, with a real label", () => {
    const ids = variablePickerConfig.fields.map((field) => field.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const field of variablePickerConfig.fields) {
      expect(field.label.trim().length).toBeGreaterThan(0);
      expect(field.label).not.toMatch(/\s{2,}/);
    }
  });

  it("keeps every line citation off the controls and the caption", () => {
    for (const field of variablePickerConfig.fields) {
      expect(`${field.id} label carries a citation`).not.toContain("(:");
      expect(hasCitation(field.label)).toBe(false);
    }
    for (const group of variablePickerConfig.groups ?? []) {
      expect(hasCitation(group.title)).toBe(false);
    }
    const caption = variableCaption(seeds()).join(" ");
    expect(caption).not.toMatch(/\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/);
  });

  it("keeps the examples' comments citation-free", () => {
    const commentsOnly = (source: string): string =>
      source
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/\/\/[^\n]*/g, " ")
        .split("\n")
        .join("\n");
    for (const [name, source] of [
      ["Basics.tsx", basicsCode],
      ["SecretsAndMissing.tsx", secretsCode],
      ["Docked.tsx", dockedCode],
    ]) {
      expect(`${name} cites a line`).not.toMatch(
        /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/,
      );
      expect(commentsOnly(source)).not.toMatch(/\.tsx?:\d/);
    }
  });
});
