import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  COMBOBOX_FIELDS,
  comboboxCode,
  comboboxConfig,
} from "./comboboxPlayground";
import { KIT } from "./comboboxFixture";
import basicsCode from "./examples/Basics.tsx?raw";
import inRowCode from "./examples/InRow.tsx?raw";
import richOptionsCode from "./examples/RichOptions.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import variantsCode from "./examples/Variants.tsx?raw";

/**
 * The Code view is this page's promise, so this file reads text and never pixels. What a
 * loose Combobox page gets wrong, in five ways:
 *
 *   • at rest the call is the smallest honest one — `options`, `value`, `onChange` — because
 *     every other control sits at its documented default and the emitter keeps quiet;
 *   • the option list is the thing a reader most needs to see, so it prints in full, in the
 *     shorthand the component itself documents, and is never truncated;
 *   • the levers that look like props but are not — which list is on screen, what the field
 *     opens holding, whether the page listens for a chosen row — print as data or as a
 *     callback, never as a stray `options=` or `value="…"` on the tag;
 *   • one control, one attribute: the accent control moves `tone` or `color` or both, and a
 *     control the reader cannot see (a wash hue behind the "Its own hue" choice, the loading
 *     copy while nothing is loading) cannot print at all;
 *   • what the component owns — the `Input` underneath, the portaled `Panel`, the listbox,
 *     the aria wiring, the resolved card surface — never appears, because no caller can pass
 *     one of those.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of comboboxConfig.fields) {
    if (field.default !== undefined) {
      state[field.id] = field.default as PlaygroundValue;
    }
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(comboboxConfig, state);
  return comboboxCode({ state, h });
};

/** The end of the `<Combobox …>` tag, respecting quotes and braces. */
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
    if (depth === 0 && text.slice(i, i + 2) === "/>") return i + 2;
    if (depth === 0 && text[i] === ">") return i + 1;
  }
  throw new Error(`the field tag never closes:\n${text}`);
};

/** Anchored on the element, not on `ComboboxOption` in the type annotation. */
const tagStart = (text: string): number => {
  const start = text.search(/<Combobox[\s/>]/);
  if (start === -1) throw new Error(`no element printed:\n${text}`);
  return start;
};

const tagText = (text: string): string =>
  text.slice(tagStart(text), openEnd(text));

/** The attributes printed on the field, as `name` strings. */
const attributesOf = (text: string): string[] => {
  const tag = tagText(text);
  return (tag.match(/(?:^|\s)([A-Za-z][A-Za-z0-9_]*)=/g) ?? []).map((match) =>
    match.trim().replace(/=$/, ""),
  );
};

/** Everything the component builds internally and no caller may pass. */
const FORBIDDEN = [
  "role=",
  "aria-",
  "onMouseDown",
  "onKeyDown",
  "onFocus=",
  "onBlur=",
  "setOpen",
  "setActiveIndex",
  "setCursorByKeyboard",
  "skipNextFocusOpen",
  "activeIndex",
  "selectableIndexes",
  "normaliseOption",
  "SURFACE_VARIANT_FOR_FIELD",
  "PANEL_TONE_FOR_FIELD",
  "POPUP_ROW_WASH",
  "resolveOptionRowWash",
  "getComboboxToneClasses",
  "SIZE_ROW",
  "buildToneClasses",
  "useAnchoredPopupPosition",
  "createPortal",
  "data-slot",
  "<Panel",
  "<Input",
  "<ScrollArea",
  "<Spinner",
  "placeholder=",
];

/** Every name in `ComboboxProps` — the only attributes the tag may carry. */
const REAL_PROPS = [
  "options",
  "value",
  "onChange",
  "onSelect",
  "size",
  "tone",
  "color",
  "optionSelectedTone",
  "optionHoverTone",
  "variant",
  "inputFillTone",
  "validationStatus",
  "error",
  "placeholder",
  "disabled",
  "readOnly",
  "loading",
  "loadingMessage",
  "emptyMessage",
  "clearable",
  "leadingIcon",
  "visibleRows",
  "panelVariant",
  "panelTone",
  "panelCorner",
  "raisedSurface",
  "className",
  "listClassName",
  "lines",
];

/**
 * What each control is moved to for the one-control-one-attribute check: a value that is
 * *not* the default and does produce a line. The gate is satisfied for the controls that sit
 * behind one, since a hidden control can never emit whatever it holds.
 */
const PROBES: Record<
  string,
  { value: PlaygroundValue; context?: Partial<PlaygroundState>; attribute?: string }
> = {
  size: { value: "lg" },
  variant: { value: "ghost" },
  inputFillTone: { value: "emerald" },
  optionSelectedTone: { value: "amber" },
  // One prop with three shapes: "Its own hue" and a hue of its own both print `optionHoverTone`.
  optionHoverMode: { value: "selected", attribute: "optionHoverTone" },
  optionHoverTone: { value: "violet", context: { optionHoverMode: "hue" } },
  validationStatus: { value: "warning" },
  error: { value: true },
  leadingIcon: { value: "Globe" },
  lines: { value: "2" },
  clearable: { value: false },
  panelVariant: { value: "tonal" },
  panelTone: { value: "sky" },
  panelCorner: { value: "rounded-lg" },
  raisedSurface: { value: true },
  visibleRows: { value: 3 },
  listClassName: { value: "max-w-80" },
  className: { value: "w-64" },
  loading: { value: true },
  loadingMessage: { value: "Fetching…", context: { loading: true } },
  emptyMessage: { value: "Nothing here" },
  disabled: { value: true },
  readOnly: { value: true },
};

/** The attribute names the emitter would print, for a given state. */
const attrs = (changes: Partial<PlaygroundState> = {}): string[] => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(comboboxConfig, state);
  return h.props({ fields: COMBOBOX_FIELDS }).map((line) => line.trim().split(/[={\s]/)[0]);
};

describe("the Combobox snippet", () => {
  it("asks for nothing at all beyond the three the component needs", () => {
    const text = snippet();
    expect(attributesOf(text)).toEqual(["options", "value", "onChange"]);
    expect(tagText(text)).toContain("options={OPTIONS}");
    expect(tagText(text)).toContain("value={value}");
    expect(tagText(text)).toContain("onChange={setValue}");
  });

  it("prints the option list in the shorthand the component documents", () => {
    const text = snippet({ optionSet: "fruit" });
    expect(text).toContain('const OPTIONS: ComboboxOption[] = [\n    "Apple",');
    expect(text).toContain('"Fig",');
    // Bare strings, not invented objects: the label is the value.
    expect(text).not.toContain("label:");
  });

  it("prints a rich row with every field it carries", () => {
    const text = snippet({ optionSet: "regions" });
    expect(text).toContain('value: "eu-west-1"');
    expect(text).toContain('label: "Ireland"');
    expect(text).toContain('description: "eu-west-1"');
    expect(text).toContain('icon: "Globe"');
    expect(text).toContain("disabled: true");
    // Six rows, none of them hidden behind an ellipsis.
    expect(text.split("{ value:").length - 1).toBe(6);
  });

  it("keeps the list honest when there is nothing to choose", () => {
    const text = snippet({ optionSet: "none" });
    expect(text).toContain("const OPTIONS: ComboboxOption[] = [];");
    expect(text).toContain("the field stays a free-text entry");
  });

  it("seeds the field with what the reader typed, not with an attribute", () => {
    expect(snippet()).toContain('useState("")');
    const text = snippet({ value: "eu-west-1" });
    expect(text).toContain('useState("eu-west-1")');
    expect(tagText(text)).toContain("value={value}");
    expect(tagText(text)).not.toContain('value="eu-west-1"');
  });

  it("binds the page's own state variable and keeps the callback a callback", () => {
    const text = snippet();
    expect(text).toContain("const [value, setValue] = useState(");
    expect(text).toContain("onChange={setValue}");
    // The listener is opt-in, and when it is on it is the component's real signature.
    expect(text).not.toContain("onSelect");
    expect(snippet({ withOnSelect: true })).toContain("onSelect={(option) =>");
  });

  it("leaves out a wash hue nobody asked for and prints the one they did", () => {
    expect(snippet()).not.toContain("optionHoverTone");
    expect(snippet({ optionHoverMode: "selected" })).toContain(
      'optionHoverTone="selected"',
    );
    expect(snippet({ optionHoverMode: "hue", optionHoverTone: "violet" })).toContain(
      'optionHoverTone="violet"',
    );
  });

  it("says nothing for an accent left at the kit default", () => {
    expect(snippet()).not.toContain("tone=");
    expect(snippet()).not.toContain("color=");
    expect(snippet({ accent: "" })).not.toContain("tone=");
  });

  it("prints the accent through whichever prop the reader is exercising", () => {
    expect(snippet({ accent: "rose" })).toContain('tone="rose"');
    expect(snippet({ accent: "rose", accentSource: "color" })).toContain('color="rose"');
    expect(snippet({ accent: "rose", accentSource: "color" })).not.toContain('tone="rose"');
    const both = snippet({ accent: "rose", accentSource: "both" });
    expect(both).toContain('tone="rose"');
    expect(both).toContain('color="rose"');
    const neither = snippet({ accent: "rose", accentSource: "neither" });
    expect(neither).not.toContain('tone="rose"');
    expect(neither).not.toContain('color="rose"');
  });

  it("writes the two numeric props the way JSX wants them", () => {
    const text = snippet({ visibleRows: 4, lines: "2" });
    expect(tagText(text)).toContain("visibleRows={4}");
    expect(tagText(text)).not.toContain('visibleRows="4"');
    expect(tagText(text)).toContain("lines={2}");
    expect(tagText(text)).not.toContain('lines="2"');
  });

  it("prints the deprecated flag bare and the opt-out of a default-true prop as an expression", () => {
    expect(tagText(snippet({ error: true }))).toMatch(/\berror\b(?!=)/);
    expect(tagText(snippet({ clearable: false }))).toContain("clearable={false}");
    expect(tagText(snippet({ raisedSurface: true }))).toMatch(/raisedSurface(?!=)/);
  });

  it("keeps a hidden control out of the code, whatever it holds", () => {
    // The loading copy belongs to a list that is not fetching, the wash hue to a choice
    // that is not "Its own hue" — neither can print, however full the state is.
    expect(snippet({ loadingMessage: "Fetching…", loading: false })).not.toContain(
      "loadingMessage",
    );
    expect(snippet({ optionHoverTone: "violet", optionHoverMode: "auto" })).not.toContain(
      "optionHoverTone",
    );
  });

  it("says nothing at all for an empty text control", () => {
    const atRest = tagText(snippet());
    expect(atRest).not.toContain("placeholder=");
    expect(atRest).not.toContain("listClassName=");
    expect(atRest).not.toContain("className=");
    expect(snippet({ placeholder: "Region" })).toContain('placeholder="Region"');
    expect(snippet({ listClassName: "max-w-80" })).toContain('listClassName="max-w-80"');
    expect(snippet({ className: "w-64" })).toContain('className="w-64"');
  });

  it("moves one attribute and nothing else, control by control", () => {
    for (const [id, probe] of Object.entries(PROBES)) {
      // The baseline carries the gate: a control that only appears once another is set needs
      // that other control held steady while this one moves.
      const rest = attrs(probe.context ?? {});
      const moved = attrs({ ...probe.context, [id]: probe.value });
      const added = moved.filter((name) => !rest.includes(name));
      const removed = rest.filter((name) => !moved.includes(name));
      expect(removed, `${id} took something away`).toEqual([]);
      expect(added.length, `${id} added ${added.join(", ")}`).toBe(1);
      const expected = probe.attribute ?? id;
      expect(added[0], `${id} moved the wrong prop`).toBe(expected);
    }
  });

  it("names only props the component declares", () => {
    const text = snippet({
      accent: "rose",
      withOnSelect: true,
      loading: true,
      error: true,
      lines: "1",
    });
    for (const name of attributesOf(text)) {
      expect(REAL_PROPS, `no prop called ${name}`).toContain(name);
    }
  });

  it("keeps the component's own machinery out of the reader's snippet", () => {
    const text = snippet({ accent: "rose", optionSet: "regions", loading: true });
    for (const needle of FORBIDDEN) {
      expect(text, `the snippet leaks ${needle}`).not.toContain(needle);
    }
  });

  it("imports what the snippet actually uses", () => {
    const text = snippet();
    expect(text).toContain('import { Combobox } from "@cjlapao/ui-kit";');
    expect(text).toContain('import type { ComboboxOption } from "@cjlapao/ui-kit";');
    expect(text).toContain('import { useState } from "react";');
  });

  it("keeps every control label free of a source citation", () => {
    for (const field of comboboxConfig.fields) {
      expect(hasCitation(field.label), `${field.id} label cites`).toBe(false);
      if (field.kind === "choice") {
        for (const option of field.options) {
          expect(hasCitation(option.label), `${field.id}/${option.value}`).toBe(false);
        }
      }
    }
    for (const group of comboboxConfig.groups) {
      expect(hasCitation(group.title), group.id).toBe(false);
    }
  });

  it("keeps the option list and the callbacks out of the reader's way in the examples", () => {
    for (const code of [
      basicsCode,
      richOptionsCode,
      variantsCode,
      statesCode,
      inRowCode,
    ]) {
      expect(hasCitation(code), "an example comment cites").toBe(false);
    }
  });

  it("quotes the kit's own copy, so the code view and the DOM agree", () => {
    // The page's caption and the component's fallbacks are the same words, and the snippet
    // never invents a message of its own to stand in for them.
    const text = snippet({ optionSet: "none" });
    expect(text).not.toContain(KIT.emptyMessage);
    expect(text).not.toContain(KIT.showOptions);
  });
});
