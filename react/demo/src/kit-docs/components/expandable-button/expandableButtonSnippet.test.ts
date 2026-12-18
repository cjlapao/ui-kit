import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import {
  expandableButtonCode,
  expandableButtonConfig,
  nameNote,
} from "./expandableButtonPlayground";
import { EXPANDABLE_BUTTON_PROPS } from "./ExpandableButtonPage";
import {
  ELEMENT_ICON_SOURCE,
  EXPANDED_OPTIONS,
  ICON_COLOR_OPTIONS,
  NONE,
} from "./expandableButtonStage";
import type {
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";

/**
 * The printed tag is this page's claim about a control that is one `<button>` and
 * one clipped label, so it is tested as a claim: at rest the tag carries the two
 * required props and nothing else; every attribute on it is a row of this page's
 * own `PropsTable`; a knob the controls column has hidden never leaves a line
 * behind; and the three stage-only levers (`iconStyle`, `rail`, `backdrop`) are
 * invisible to the Code view.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of expandableButtonConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(expandableButtonConfig, state);
  return expandableButtonCode({ state, data: {}, h });
};

/** The `<ExpandableButton … />` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<ExpandableButton");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<ExpandableButton".length; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${rest}`);
};

/** Attribute names on the opening tag, quote- and brace-aware. */
const attributes = (code: string): string[] => {
  const opening = openingTag(code);
  const names: string[] = [];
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
      continue;
    }
    if (/\s/.test(char)) {
      push();
      precededBySpace = true;
      continue;
    }
    if (char === "=" || char === "/") {
      push();
      precededBySpace = false;
      continue;
    }
    token += char;
  }
  push();
  return names;
};

const documented = new Set(EXPANDABLE_BUTTON_PROPS.map((prop) => prop.name));

describe("Expandable Button snippet — the tag at rest", () => {
  it("prints the two props the component requires and nothing else", () => {
    const code = snippet();
    expect(openingTag(code)).toContain('icon="Send"');
    expect(openingTag(code)).toContain('label="New message"');
    expect(attributes(code).sort()).toEqual(["icon", "label"]);
  });

  it("wraps the tag in a component the reader can paste", () => {
    const code = snippet({ expandOn: "click" });
    expect(code).toContain('import { ExpandableButton } from "@cjlapao/ui-kit";');
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain("<ExpandableButton");
  });

  it("prints no attribute the page does not document", () => {
    const code = snippet({
      variant: "soft",
      accent: true,
      accentColor: "indigo",
      iconColor: "#e11d48",
      loading: true,
      spinnerVariant: "solid",
      spinnerColor: "amber",
      disabled: true,
      elevate: true,
      squish: false,
      iconMotion: "lift",
      labelGap: "1em",
      labelSlide: "0",
      glass: true,
      tooltip: "Open the composer",
      tooltipPosition: "right",
      spring: "snappy",
      springDuration: "600",
      fadeDuration: "150",
      customSizeClass: "h-14 w-14",
      type: "submit",
      srLabel: "Compose",
      ariaLabel: "Compose a new message",
      title: "New message",
      expandOn: "hover+focus",
      collapseDelay: 900,
      labelPlacement: "before",
    });
    for (const name of attributes(code)) {
      expect(documented.has(name), `${name} is not in the props table`).toBe(true);
    }
  });

  it("prints attributes in the order the controls are listed, fixtures first", () => {
    const state = Object.assign(seeds(), {
      iconStyle: "element",
      variant: "soft",
      loading: true,
      elevate: true,
    }) as PlaygroundState;
    const code = snippet({ iconStyle: "element", variant: "soft", loading: true, elevate: true });
    const expected = (expandableButtonConfig.data ?? [])
      .filter((source) => (source.when ? source.when(state) : true))
      .map((source) => source.prop ?? source.id)
      .concat(
        // The emitter's own two rules, spelled out: a field prints when it is
        // visible and either `alwaysEmit` or off its documented default. A
        // sentinel value is the docs' way of saying "the prop stays absent".
        expandableButtonConfig.fields
          .filter(
            (field) =>
              field.prop !== null &&
              !(expandableButtonConfig.data ?? []).some((source) => (source.prop ?? source.id) === (field.prop ?? field.id)) &&
              (field.when ? field.when(state) : true) &&
              (field.alwaysEmit === true ||
                (state[field.id] !== (field.docDefault ?? field.default) &&
                  state[field.id] !== NONE)),
          )
          .map((field) => field.prop as string),
      );
    expect(attributes(code)).toEqual(expected);
  });
});

describe("Expandable Button snippet — the open state", () => {
  it("names the trigger and nothing else for the default hover mode", () => {
    expect(attributes(snippet({ expandOn: "focus" }))).toContain("expandOn");
    expect(snippet({ expandOn: "focus" })).toContain('expandOn="focus"');
  });

  it("gives the grace period only to the modes that start its timer", () => {
    expect(snippet({ expandOn: "hover+focus", collapseDelay: 900 })).toContain(
      "collapseDelay={900}",
    );
    for (const expandOn of ["click", "always", "focus"]) {
      const code = snippet({ expandOn, collapseDelay: 900 });
      expect(code, `${expandOn} never starts the collapse timer`).not.toContain(
        "collapseDelay",
      );
    }
  });

  it("prints the tri-state as a boolean, or not at all", () => {
    expect(EXPANDED_OPTIONS.map((option) => option.value)).toEqual([
      NONE,
      "true",
      "false",
    ]);
    expect(snippet({ expanded: "true" })).toContain("expanded={true}");
    expect(snippet({ expanded: "false" })).toContain("expanded={false}");
    expect(snippet({ expanded: NONE })).not.toContain("expanded=");
  });

  it("offers the seed to the mode that reads it at mount", () => {
    expect(snippet({ expandOn: "click", defaultExpanded: true })).toContain(
      "defaultExpanded",
    );
    expect(snippet({ expandOn: "hover", defaultExpanded: true })).not.toContain(
      "defaultExpanded",
    );
    expect(snippet({ expandOn: "click", defaultExpanded: false })).not.toContain(
      "defaultExpanded",
    );
  });
});

describe("Expandable Button snippet — knobs that only mean something sometimes", () => {
  it("hides the spinner's own knobs with the spinner", () => {
    const plain = snippet({ loading: true, spinnerVariant: "solid", spinnerColor: "amber" });
    expect(plain).toContain("loading");
    expect(plain).toContain('spinnerVariant="solid"');
    expect(plain).toContain('spinnerColor="amber"');
    const idle = snippet({ loading: false, spinnerVariant: "solid", spinnerColor: "amber" });
    expect(idle).not.toContain("spinnerVariant");
    expect(idle).not.toContain("spinnerColor");
    expect(idle).not.toContain("loading");
  });

  it("hides the frost knobs until there is frost", () => {
    const off = snippet({ glass: true, vibrancy: "low", glassOpacity: "frosted", specularMode: "halo" });
    for (const name of ["vibrancy", "glassOpacity", "specularMode"]) {
      expect(off, `${name} paints on glass`).toContain(`${name}=`);
    }
    const opaque = snippet({ variant: "soft", glass: false, vibrancy: "low", specularMode: "halo" });
    expect(opaque).not.toContain("vibrancy");
    expect(opaque).not.toContain("specularMode");
  });

  it("lets the variant turn the glass path on without the toggle", () => {
    const code = snippet({ variant: "glass", specularMode: "classic" });
    // `variant="glass"` is enough for the preview (`isGlass`), and it prints
    // itself; the `glass` prop stays absent because the reader never set it.
    expect(code).toContain('variant="glass"');
    expect(code).toContain('specularMode="classic"');
    expect(code).not.toContain("\n  glass");
  });

  it("hides the tooltip's position with the tooltip", () => {
    expect(snippet({ tooltip: "Open", tooltipPosition: "left" })).toContain(
      'tooltipPosition="left"',
    );
    expect(snippet({ tooltip: "", tooltipPosition: "left" })).not.toContain(
      "tooltipPosition",
    );
  });

  it("prints a colour the browser can parse, and nothing for inherit", () => {
    expect(ICON_COLOR_OPTIONS.every((option) => option.value === NONE || /^(#|var\(|currentColor|rgb)/.test(option.value))).toBe(
      true,
    );
    expect(snippet({ iconColor: "#e11d48" })).toContain('iconColor="#e11d48"');
    expect(snippet({ iconColor: NONE })).not.toContain("iconColor");
  });

  it("keeps an absent custom size class absent", () => {
    expect(snippet({ customSizeClass: NONE })).not.toContain("customSizeClass");
    expect(snippet({ customSizeClass: "h-14 w-14" })).toContain(
      'customSizeClass="h-14 w-14"',
    );
  });
});

describe("Expandable Button snippet — numbers, lengths and booleans", () => {
  it("prints durations bare and CSS lengths quoted", () => {
    expect(snippet({ springDuration: "600" })).toContain("springDuration={600}");
    expect(snippet({ fadeDuration: "150" })).toContain("fadeDuration={150}");
    expect(snippet({ springDuration: NONE })).not.toContain("springDuration");
    expect(snippet({ labelGap: "1em" })).toContain('labelGap="1em"');
    expect(snippet({ labelSlide: "0" })).toContain('labelSlide="0"');
  });

  it("prints a default-true prop as its inverse and a default-false one as a flag", () => {
    expect(snippet({ squish: false })).toContain("squish={false}");
    expect(snippet({ squish: true })).not.toContain("squish");
    expect(snippet({ elevate: true })).toContain("elevate");
    expect(snippet({ elevate: false })).not.toContain("elevate");
  });

  it("omits the tone at its documented default and prints it otherwise", () => {
    expect(snippet({ color: "blue" })).not.toContain("color=");
    expect(snippet({ color: "emerald" })).toContain('color="emerald"');
  });

  it("keeps the spring preset's name and the override's number apart", () => {
    const code = snippet({ spring: "precise", springDuration: "1500" });
    expect(code).toContain('spring="precise"');
    expect(code).toContain("springDuration={1500}");
  });
});

describe("Expandable Button snippet — the icon as markup", () => {
  it("swaps the name for the element, its declaration and the import", () => {
    const code = snippet({ iconStyle: "element" });
    expect(code).toContain(`const ICON_ELEMENT = ${ELEMENT_ICON_SOURCE};`);
    expect(code).toContain("icon={ICON_ELEMENT}");
    expect(code).not.toContain('icon="Send"');
    expect(code).toContain("CustomIcon");
  });

  it("prints the data source before the fields", () => {
    const code = snippet({ iconStyle: "element", variant: "soft" });
    expect(code.indexOf("ICON_ELEMENT")).toBeLessThan(
      code.indexOf('variant="soft"'),
    );
  });

  it("keeps the element's own name out of the tag while it is a name", () => {
    expect(snippet({ iconStyle: "name" })).not.toContain("ICON_ELEMENT");
  });
});

describe("Expandable Button snippet — the stage does not leak", () => {
  it("hides the three levers that only move pixels on the stage", () => {
    const code = snippet({
      iconStyle: "element",
      rail: false,
      backdrop: true,
    } as Partial<PlaygroundState>);
    for (const name of ["rail", "backdrop", "iconStyle"]) {
      expect(code, `${name} is stage wiring`).not.toContain(name);
    }
  });

  it("has a control for every prop the page says is settable, or a reason not to", () => {
    const undocumented = expandableButtonConfig.fields
      .filter((field) => field.prop !== null)
      .map((field) => field.prop as string)
      .filter((name) => !documented.has(name));
    expect(undocumented).toEqual([]);
  });
});

describe("Expandable Button snippet — reader text", () => {
  it("never wears a source citation as a control label or group title", () => {
    const cited = /:[0-9]+/;
    for (const field of expandableButtonConfig.fields) {
      expect(field.label, `${field.id} label`).not.toMatch(cited);
    }
    for (const source of expandableButtonConfig.data ?? []) {
      expect(source.label, `${source.id} label`).not.toMatch(cited);
    }
    for (const group of expandableButtonConfig.groups) {
      expect(group.title, group.id).not.toMatch(cited);
    }
  });

  it("says which name won, and whether aria-expanded is on the button", () => {
    expect(nameNote(Object.assign(seeds(), { ariaLabel: "Ship it", srLabel: "Ignore me" }))).toContain(
      "“Ship it”",
    );
    expect(nameNote(Object.assign(seeds(), { srLabel: "Compose" }))).toContain(
      "srLabel",
    );
    expect(nameNote(Object.assign(seeds(), { srLabel: "", label: "" }))).toContain(
      "Expandable button",
    );
    const hover = nameNote(Object.assign(seeds(), { expandOn: "hover" }));
    expect(hover).toContain("No aria-expanded");
    const click = nameNote(Object.assign(seeds(), { expandOn: "click" }));
    expect(click).toContain("aria-expanded is on the button");
  });
});
