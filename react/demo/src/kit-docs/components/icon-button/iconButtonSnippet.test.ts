import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import { iconButtonCode, iconButtonConfig } from "./iconButtonPlayground";
import { ICON_BUTTON_PROPS } from "./IconButtonPage";
import { ELEMENT_ICON_SOURCE, NONE } from "./iconButtonStage";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";

/**
 * The printed tag is this page's claim about a control that is one `<button>`, so
 * it is tested as a claim: at rest the tag carries the required `icon` and nothing
 * else; every attribute on it is a row of this page's own `PropsTable`; a knob the
 * controls column has hidden never leaves a line behind; and the two stage-only
 * levers (`iconStyle`, `backdrop`) are invisible to the Code view.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of iconButtonConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(iconButtonConfig, state);
  return iconButtonCode({ state, data: {}, h });
};

/** The `<IconButton … />` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<IconButton");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<IconButton".length; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${rest}`);
};

/** Attribute names on the opening tag, braced- and quote-aware. */
const attributes = (code: string): string[] => {
  const opening = openingTag(code);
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
  for (const prop of ICON_BUTTON_PROPS) {
    if (prop.name.startsWith("…")) continue;
    for (const part of prop.name.split(/[/,]/)) {
      const name = part.trim();
      if (/^[A-Za-z][A-Za-z0-9-]*$/.test(name)) names.add(name);
    }
  }
  return names;
};

const field = (id: string) => {
  const found = iconButtonConfig.fields.find((entry) => entry.id === id);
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
  ["an element icon", { iconStyle: "element" }],
  ["an element icon, tinted", { iconStyle: "element", iconColor: "#e11d48" }],
  ["another glyph", { icon: "Trash" }],
  ["solid", { variant: "solid" }],
  ["link", { variant: "link" }],
  ["glass by variant", { variant: "glass" }],
  ["emerald", { color: "emerald" }],
  ["xs", { size: "xs" }],
  ["xl", { size: "xl" }],
  ["square corners", { rounded: "md" }],
  ["a hand-sized box", { customSizeClass: "h-14 w-14" }],
  ["a submit button", { type: "submit" }],
  ["accent", { accent: true }],
  ["accent in rose", { accent: true, accentColor: "rose" }],
  ["active", { active: true }],
  ["active, colour overridden", { active: true, accentColor: "amber" }],
  ["a tinted glyph", { iconColor: "#e11d48" }],
  ["loading", { loading: true }],
  ["a solid spinner", { loading: true, spinnerVariant: "solid" }],
  ["a spinner of its own colour", { loading: true, spinnerColor: "rose" }],
  ["disabled", { disabled: true }],
  ["a screen-reader name", { srLabel: "Send the message" }],
  ["an aria name", { ariaLabel: "Ship it" }],
  ["both names", { srLabel: "ignored", ariaLabel: "Ship it" }],
  ["a native title", { title: "Send now" }],
  ["a tooltip", { tooltip: "Send the message" }],
  [
    "a tooltip on the right, fast",
    { tooltip: "Send", tooltipPosition: "right", tooltipDelay: 200 },
  ],
  ["a tooltip held back", { tooltip: "Send", tooltipDisabled: true }],
  ["glass", { glass: true }],
  ["glass, frosted and haloed", { glass: true, glassOpacity: "frosted", specularMode: "halo" }],
  ["glass, high vibrancy", { glass: true, vibrancy: "high" }],
  [
    "everything at once",
    {
      icon: "Cog",
      variant: "soft",
      color: "fuchsia",
      size: "lg",
      rounded: "xl",
      customSizeClass: "size-6",
      type: "submit",
      accent: true,
      accentColor: "amber",
      active: true,
      iconColor: "#e11d48",
      loading: true,
      spinnerVariant: "solid",
      spinnerColor: "rose",
      disabled: true,
      srLabel: "Settings",
      ariaLabel: "Open settings",
      title: "Settings",
      tooltip: "Open the settings panel",
      tooltipPosition: "bottom",
      tooltipDelay: 300,
      tooltipDisabled: true,
      glass: true,
      vibrancy: "high",
      glassOpacity: "frosted",
      specularMode: "classic",
    },
  ],
];

describe("IconButton snippet — the tag the Code view prints", () => {
  it("prints the required icon and nothing else at rest", () => {
    const code = snippet();
    expect(openingTag(code)).toBe("<IconButton icon=\"Send\" />");
    expect(code).toContain('import { IconButton } from "@cjlapao/ui-kit";');
    expect(code).toContain("export default function Demo()");
  });

  it("prints icon even at its most common value, because it is required", () => {
    // Every other knob can go quiet at its default; a snippet that compiles cannot.
    expect(attributes(snippet())).toEqual(["icon"]);
    expect(field("icon").alwaysEmit).toBe(true);
  });

  it("prints no attribute for a knob left at the component's own default", () => {
    for (const entry of iconButtonConfig.fields) {
      if (entry.alwaysEmit) continue;
      if (entry.prop === null) continue;
      const code = snippet({ [entry.id]: entry.default as PlaygroundValue });
      expect(attributes(code), `${entry.id} at its default`).toEqual(["icon"]);
    }
  });

  it("never prints the sentinel that stands for an absent prop", () => {
    for (const id of ["iconColor", "accentColor", "spinnerColor", "customSizeClass"]) {
      for (const value of optionsOf(id)) {
        if (value !== NONE) continue;
        expect(attributes(snippet({ [id]: value })), id).toEqual(["icon"]);
      }
    }
  });

  it("quotes strings and bare-numbers the delay, as the props demand", () => {
    expect(snippet({ color: "emerald" })).toContain('color="emerald"');
    expect(snippet({ srLabel: "Send it" })).toContain('srLabel="Send it"');
    expect(snippet({ tooltip: "Send", tooltipDelay: 200 })).toContain(
      'tooltipDelay={200}',
    );
    expect(snippet({ type: "submit" })).toContain('type="submit"');
  });

  it("prints booleans as bare attributes, and their false as nothing", () => {
    for (const id of ["accent", "active", "loading", "disabled", "glass", "tooltipDisabled"]) {
      const changes: Partial<PlaygroundState> = { [id]: true };
      if (id === "tooltipDisabled") changes.tooltip = "Send";
      expect(openingTag(snippet(changes)), id).toContain(id);
      expect(attributes(snippet({ [id]: false })), id).toEqual(["icon"]);
    }
  });

  it("keeps the spinner's knobs out of the tag until something is loading", () => {
    expect(attributes(snippet({ spinnerVariant: "solid" }))).toEqual(["icon"]);
    expect(attributes(snippet({ spinnerColor: "rose" }))).toEqual(["icon"]);
    const on = attributes(snippet({ loading: true, spinnerVariant: "solid", spinnerColor: "rose" }));
    expect(on).toContain("spinnerVariant");
    expect(on).toContain("spinnerColor");
  });

  it("keeps the glass knobs out of the tag until there is glass to paint", () => {
    for (const id of ["vibrancy", "glassOpacity", "specularMode"]) {
      const value = optionsOf(id).find((option) => option !== field(id).default) ?? "high";
      expect(attributes(snippet({ [id]: value })), id).toEqual(["icon"]);
    }
    // `variant="glass"` turns the same path on, so it opens the knobs too.
    const byVariant = attributes(
      snippet({ variant: "glass", vibrancy: "high", glassOpacity: "frosted", specularMode: "halo" }),
    );
    expect(byVariant).toContain("vibrancy");
    expect(byVariant).toContain("glassOpacity");
    expect(byVariant).toContain("specularMode");
    expect(byVariant).toContain("variant");
  });

  it("keeps the tooltip's knobs out of the tag until the tooltip has words", () => {
    expect(
      attributes(snippet({ tooltipPosition: "right", tooltipDelay: 100, tooltipDisabled: true })),
    ).toEqual(["icon"]);
    const on = attributes(
      snippet({ tooltip: "Send it", tooltipPosition: "left", tooltipDelay: 100, tooltipDisabled: true }),
    );
    expect(on).toEqual(
      expect.arrayContaining(["tooltip", "tooltipPosition", "tooltipDelay", "tooltipDisabled"]),
    );
  });

  it("prints the element icon as the hoisted constant the preview renders", () => {
    const code = snippet({ iconStyle: "element" });
    expect(code).toContain(`const ICON_ELEMENT = ${ELEMENT_ICON_SOURCE};`);
    expect(openingTag(code)).toContain("icon={ICON_ELEMENT}");
    // One `icon` attribute, whichever way the glyph arrives.
    expect(attributes(code).filter((name) => name === "icon")).toEqual(["icon"]);
    expect(code).toContain('import { CustomIcon, IconButton } from "@cjlapao/ui-kit";');
  });

  it("never prints both ways of saying `icon`", () => {
    const code = snippet({ iconStyle: "element", icon: "Trash", iconColor: "#e11d48" });
    expect((openingTag(code).match(/icon=/g) ?? []).length).toBe(1);
    expect(openingTag(code)).toContain('iconColor="#e11d48"');
  });

  it("keeps the stage's own levers out of the snippet entirely", () => {
    for (const id of ["iconStyle", "backdrop"]) {
      const entry = field(id);
      expect(entry.prop, id).toBeNull();
      const flip = entry.kind === "toggle" ? true : optionsOf(id)[1];
      const code = snippet({ [id]: flip });
      expect(attributes(code)).toEqual(["icon"]);
      expect(code).not.toContain(id === "backdrop" ? "backdrop" : "iconStyle=\"");
    }
  });

  it("prints attributes in the order the config lists its fields", () => {
    const [, changes] = EVERY_STATE[EVERY_STATE.length - 1];
    const printed = attributes(snippet(changes));
    const expected = iconButtonConfig.fields
      .filter((entry) => entry.prop !== null && entry.id !== "element")
      .map((entry) => entry.id === "ariaLabel" ? "aria-label" : entry.prop as string)
      .filter((name) => printed.includes(name));
    expect(printed).toEqual(expected);
  });

  it("names only props this page's PropsTable documents, in every reachable state", () => {
    const rows = documented();
    for (const [label, changes] of EVERY_STATE) {
      for (const name of attributes(snippet(changes))) {
        expect(rows.has(name), `${label}: undocumented attribute ${name}`).toBe(true);
      }
    }
  });

  it("never prints an undefined, a NaN or an object into the tag", () => {
    for (const [label, changes] of EVERY_STATE) {
      const code = snippet(changes);
      expect(code, label).not.toContain("[object Object]");
      expect(code, label).not.toMatch(/undefined|NaN|=null|"null"/);
      expect(openingTag(code), label).not.toContain("null");
    }
  });

  it("always leaves a self-closing tag with a glyph in it", () => {
    for (const [label, changes] of EVERY_STATE) {
      const opening = openingTag(snippet(changes));
      expect(opening.endsWith("/>"), label).toBe(true);
      expect(opening, label).toContain("icon=");
    }
  });

  it("documents every knob the controls column can turn on", () => {
    // A knob whose prop has no PropsTable row is a prop nobody can look up.
    const rows = documented();
    for (const entry of iconButtonConfig.fields) {
      if (!entry.prop) continue;
      expect(rows.has(entry.prop), entry.id).toBe(true);
    }
  });

  it("gives every field its component's own default, not a convenient one", () => {
    // The bar the whole page leans on: the suppression comparison and the source
    // destructure have to be the same number.
    const expected: Record<string, PlaygroundValue> = {
      icon: "Send",
      iconStyle: "name",
      iconColor: NONE,
      variant: "icon",
      size: "md",
      rounded: "full",
      customSizeClass: NONE,
      type: "button",
      color: "blue",
      accent: false,
      accentColor: NONE,
      active: false,
      loading: false,
      spinnerVariant: "segments",
      spinnerColor: NONE,
      disabled: false,
      srLabel: "",
      ariaLabel: "",
      title: "",
      tooltip: "",
      tooltipPosition: "top",
      tooltipDelay: 1000,
      tooltipDisabled: false,
      glass: false,
      vibrancy: "medium",
      glassOpacity: "clear",
      specularMode: "none",
      backdrop: false,
    };
    for (const [id, value] of Object.entries(expected)) {
      expect(field(id).default, id).toBe(value);
    }
    expect(iconButtonConfig.fields.map((entry) => entry.id)).toEqual(
      Object.keys(expected),
    );
  });
});
