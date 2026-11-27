import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import { dropdownButtonCode, dropdownButtonConfig } from "./dropdownButtonPlayground";
import { DROPDOWN_BUTTON_PROPS } from "./DropdownButtonPage";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";

/**
 * The printed tag is the page's claim about a control made of two buttons and a
 * portalled menu, so it is tested as a claim: at rest the tag carries the two
 * required props and nothing else, every attribute on it is a row of this page's
 * own `PropsTable`, the workbench levers (`locale`, the two report fields) and the
 * fixture picker never reach it, and no attribute is ever printed for a knob the
 * controls column had hidden.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of dropdownButtonConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(dropdownButtonConfig, state);
  return dropdownButtonCode({ state, data: {}, h });
};

/** The `<DropdownButton … />` tag itself, so the wrapper cannot read as its own. */
const openingTag = (code: string, tag = "<DropdownButton"): string => {
  const start = code.indexOf(tag);
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  const head = tag.length;
  let depth = 0;
  for (let index = head; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${rest}`);
};

/** Attribute names on the opening tag, braced- and quote-aware. */
const attributes = (code: string, tag = "<DropdownButton"): string[] => {
  const opening = openingTag(code, tag);
  const names: string[] = [];
  let depth = 0;
  let quote = "";
  let token = "";
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && /^[A-Za-z][A-Za-z0-9-]*$/.test(token)) {
      names.push(token);
    }
    token = "";
  };
  for (let index = 0; index < opening.length; index += 1) {
    const char = opening[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") {
      push();
      depth += 1;
      continue;
    }
    if (char === "}") {
      push();
      depth -= 1;
      continue;
    }
    if (depth === 0 && /[A-Za-z0-9-]/.test(char)) {
      token += char;
      continue;
    }
    if (depth === 0 && char === "=") {
      push();
      continue;
    }
    if (depth === 0 && /\s/.test(char)) {
      push();
      precededBySpace = true;
      continue;
    }
    precededBySpace = false;
  }
  push();
  return names;
};

/** What this page's own table documents — an undocumented attribute is a lie. */
const documented = (): Set<string> => {
  const names = new Set<string>();
  for (const prop of DROPDOWN_BUTTON_PROPS) {
    if (prop.name.startsWith("…")) continue;
    for (const part of prop.name.split(/[/,]/)) {
      const name = part.trim();
      if (/^[A-Za-z][A-Za-z0-9]*$/.test(name)) names.add(name);
    }
  }
  return names;
};

const field = (id: string) => {
  const found = dropdownButtonConfig.fields.find((entry) => entry.id === id);
  if (!found) throw new Error(`no field "${id}" in the config`);
  return found;
};

/** The values a choice knob offers, in the order it offers them. */
const optionsOf = (id: string): string[] => {
  const entry = field(id);
  if (entry.kind !== "choice") throw new Error(`${id} is not a choice`);
  return entry.options.map((option) => option.value);
};

/** One decision per knob — the states a reader can actually arrive at. */
const EVERY_STATE: Array<[string, Partial<PlaygroundState>]> = [
  ["three items", { options: "three" }],
  ["adorned items", { options: "adorned" }],
  ["a locked and a destructive item", { options: "flagged" }],
  ["no items", { options: "empty" }],
  ["no items, caret kept", { options: "empty", hideDropdownTriggerWhenEmpty: false }],
  ["soft", { variant: optionsOf("variant").find((v) => v !== "solid") ?? "soft" }],
  ["emerald", { color: "emerald" }],
  ["xs", { size: "xs" }],
  ["xl", { size: "xl" }],
  ["other caret glyph", { dropdownIcon: "ChevronRight" }],
  ["named caret", { caretLabel: "Deploy options" }],
  ["single trigger", { split: false }],
  ["full width", { fullWidth: true }],
  ["pinned to 240", { width: "240" }],
  ["full-width control", { width: "100%", maxWidth: "auto" }],
  ["capped at 200", { maxWidth: "200" }],
  ["menu matches the trigger", { menuWidth: "trigger" }],
  ["menu at 280", { menuWidth: "280" }],
  ["disabled", { disabled: true }],
  ["loading", { loading: true }],
  ["tooltip", { tooltip: "Ship it" }],
  ["primary action", { onPrimaryClick: true }],
  ["menu action", { onOptionSelect: true }],
  ["both actions, french", { onPrimaryClick: true, onOptionSelect: true, locale: "fr" }],
  [
    "everything",
    {
      options: "flagged",
      variant: optionsOf("variant").find((v) => v !== "solid") ?? "soft",
      color: "fuchsia",
      size: "lg",
      dropdownIcon: "Cog",
      caretLabel: "Row actions",
      split: false,
      fullWidth: true,
      width: "100%",
      maxWidth: "140",
      menuWidth: "trigger",
      disabled: true,
      loading: true,
      tooltip: "Careful",
      onPrimaryClick: true,
      onOptionSelect: true,
      locale: "de",
    },
  ],
];

describe("dropdown button snippet", () => {
  it("prints the two required props at rest", () => {
    const code = snippet();
    expect(openingTag(code)).toBe('<DropdownButton options={MENU_OPTIONS} label="Deploy" />');
    expect(code).toContain('import { DropdownButton } from "@cjlapao/ui-kit";');
    expect(code).toContain("const MENU_OPTIONS = [");
    expect(code).toContain("export default function Demo() {");
  });

  it("says where the menu's content came from", () => {
    const code = snippet();
    expect(code).toContain("plain data, in render order");
    expect(code).toContain('label: "Deploy latest"');
    expect(code).toContain('value: "latest"');
    expect(code).toContain('description: "Use the newest stable build"');
  });

  it("prints no attribute that sits on its documented default", () => {
    const code = snippet();
    for (const name of [
      "variant",
      "color",
      "size",
      "dropdownIcon",
      "split",
      "fullWidth",
      "width",
      "maxWidth",
      "menuWidth",
      "caretLabel",
      "tooltip",
      "disabled",
      "loading",
      "onPrimaryClick",
      "onOptionSelect",
    ]) {
      expect(attributes(code)).not.toContain(name);
    }
  });

  it("prints variant only once it leaves solid", () => {
    const off = optionsOf("variant").find((value) => value !== "solid");
    expect(attributes(snippet({ variant: off }))).toContain("variant");
    expect(snippet({ variant: off })).toContain(`variant=${JSON.stringify(off)}`);
  });

  it("prints the tone only when a swatch moves off blue", () => {
    expect(attributes(snippet({ color: "emerald" }))).toContain("color");
    expect(snippet({ color: "emerald" })).toContain('color="emerald"');
  });

  it("prints the caret glyph only when it is not the documented ArrowDown", () => {
    expect(attributes(snippet())).not.toContain("dropdownIcon");
    expect(snippet({ dropdownIcon: "ChevronRight" })).toContain(
      'dropdownIcon="ChevronRight"',
    );
  });

  it("keeps an empty caretLabel out of the tag, since absent is the default", () => {
    expect(attributes(snippet({ caretLabel: "" }))).not.toContain("caretLabel");
    expect(snippet({ caretLabel: "Deploy options" })).toContain(
      'caretLabel="Deploy options"',
    );
  });

  it("prints split only for the inverse of its default", () => {
    expect(attributes(snippet({ split: true }))).not.toContain("split");
    expect(snippet({ split: false })).toContain("split={false}");
  });

  it("prints fullWidth as a bare flag, never as fullWidth={false}", () => {
    expect(snippet({ fullWidth: true })).toContain("fullWidth />");
    expect(attributes(snippet({ fullWidth: false }))).not.toContain("fullWidth");
  });

  it("prints a numeric width as an expression and a CSS length as a string", () => {
    expect(snippet({ width: "240" })).toContain("width={240}");
    expect(snippet({ width: "100%" })).toContain('width="100%"');
    expect(attributes(snippet({ width: "auto" }))).not.toContain("width");
  });

  it("caps the control with maxWidth on its own", () => {
    expect(snippet({ maxWidth: "200" })).toContain("maxWidth={200}");
    expect(snippet({ maxWidth: "140" })).toContain("maxWidth={140}");
  });

  it("prints menuWidth only away from the component's 220", () => {
    expect(attributes(snippet())).not.toContain("menuWidth");
    expect(snippet({ menuWidth: "trigger" })).toContain('menuWidth="trigger"');
    expect(snippet({ menuWidth: "280" })).toContain("menuWidth={280}");
  });

  it("prints options exactly once, from the data source", () => {
    const code = snippet({ options: "adorned" });
    expect((code.match(/options=/g) ?? []).length).toBe(1);
    expect(field("options").prop).toBeNull();
    expect(field("options").emit?.("" as PlaygroundValue, seeds(), createEmitter(dropdownButtonConfig, seeds()))).toBeNull();
  });

  it("prints the empty fixture as an empty array", () => {
    const code = snippet({ options: "empty" });
    expect(code).toContain("const MENU_OPTIONS = [];");
    expect(openingTag(code)).toBe('<DropdownButton options={MENU_OPTIONS} label="Deploy" />');
  });

  it("prints nothing for a knob the controls column has hidden", () => {
    // No items: no caret, so no glyph, no caret name, nothing to split (:117,:205),
    // and no popup, so no menu width and nothing to select (:118).
    const code = snippet({
      options: "empty",
      dropdownIcon: "Cog",
      caretLabel: "Ignored",
      split: false,
      menuWidth: "trigger",
      onOptionSelect: true,
    });
    for (const name of ["dropdownIcon", "caretLabel", "split", "menuWidth", "onOptionSelect"]) {
      expect(attributes(code)).not.toContain(name);
    }
  });

  it("prints hideDropdownTriggerWhenEmpty only while the answer matters", () => {
    expect(attributes(snippet({ options: "three" }))).not.toContain(
      "hideDropdownTriggerWhenEmpty",
    );
    expect(
      attributes(snippet({ options: "empty", hideDropdownTriggerWhenEmpty: false })),
    ).toContain("hideDropdownTriggerWhenEmpty");
    expect(
      snippet({ options: "empty", hideDropdownTriggerWhenEmpty: false }),
    ).toContain("hideDropdownTriggerWhenEmpty={false}");
  });

  it("keeps the workbench levers out of the tag", () => {
    for (const id of ["locale", "clickReport", "pickReport", "options"]) {
      expect(field(id).prop).toBeNull();
      expect(field(id).emit?.("" as PlaygroundValue, seeds(), createEmitter(dropdownButtonConfig, seeds()))).toBeNull();
    }
    const code = snippet({ locale: "fr", clickReport: "3", pickReport: "prod" });
    for (const name of ["locale", "clickReport", "pickReport", "runs", "picked"]) {
      expect(attributes(code)).not.toContain(name);
    }
    expect(code).not.toContain("Preview locale");
    expect(code).not.toContain("Last pick");
  });

  it("wraps in a provider only for a locale that needs one", () => {
    expect(snippet()).not.toContain("I18nProvider");
    const french = snippet({ locale: "fr" });
    expect(french).toContain('import { DropdownButton, I18nProvider } from "@cjlapao/ui-kit";');
    expect(openingTag(french, "<I18nProvider")).toBe('<I18nProvider locale="fr">');
    expect(attributes(french)).not.toContain("locale");
  });

  it("declares host state only for the handlers that are wired", () => {
    expect(snippet()).not.toContain("useState");
    const primary = snippet({ onPrimaryClick: true });
    expect(primary).toContain('import { useState } from "react";');
    expect(primary).toContain("const [runs, setRuns] = useState(0);");
    expect(primary).not.toContain("setPicked");

    const picked = snippet({ onOptionSelect: true });
    expect(picked).toContain("const [picked, setPicked] = useState<string | null>(null);");
    expect(picked).not.toContain("setRuns");

    // Nothing can be picked from an empty menu, so no host state either.
    expect(snippet({ options: "empty", onOptionSelect: true })).not.toContain("setPicked");
  });

  it("prints the attributes in the order the props are declared", () => {
    const code = snippet({
      variant: optionsOf("variant").find((v) => v !== "solid") ?? "soft",
      color: "emerald",
      size: "lg",
      dropdownIcon: "ChevronRight",
      caretLabel: "Deploy options",
      split: false,
      fullWidth: true,
      width: "240",
      maxWidth: "200",
      menuWidth: "trigger",
      disabled: true,
      loading: true,
      tooltip: "Ship it",
      onPrimaryClick: true,
      onOptionSelect: true,
    });
    expect(attributes(code)).toEqual([
      "options",
      "label",
      "variant",
      "color",
      "size",
      "dropdownIcon",
      "caretLabel",
      "split",
      "fullWidth",
      "width",
      "maxWidth",
      "menuWidth",
      "disabled",
      "loading",
      "tooltip",
      "onPrimaryClick",
      "onOptionSelect",
    ]);
  });

  it("agrees with this page's own prop table in every state", () => {
    const rows = documented();
    for (const [name, changes] of EVERY_STATE) {
      for (const attribute of attributes(snippet(changes))) {
        expect(rows, `${name}: <DropdownButton ${attribute}=… />`).toContain(attribute);
      }
    }
  });

  it("never prints a value the reader could not have typed", () => {
    for (const [name, changes] of EVERY_STATE) {
      const code = snippet(changes);
      expect(code, name).not.toContain("[object Object]");
      expect(code, name).not.toMatch(/undefined|NaN|=null|"null"/);
      expect(openingTag(code), name).not.toContain("null");
    }
  });

  it("keeps a self-closing tag, since the control renders its own label", () => {
    for (const [, changes] of EVERY_STATE) {
      expect(openingTag(snippet(changes))).toMatch(/\/>$/);
    }
  });
});
