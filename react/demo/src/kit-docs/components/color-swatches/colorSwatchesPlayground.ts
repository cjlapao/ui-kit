/**
 * The Color Swatches playground's declarative layer: one field list that
 * produces the controls column, the preview's props and the printed snippet.
 *
 * The component has twelve props, so almost every one is here — the only levers
 * left out are the ones a reader cannot see (`className`) and the ones that do
 * nothing on their own (`value` without `selectable`, `onSelect` without
 * buttons to fire it), which are gated by a `when` that says so. The language
 * control is a preview-only lever with `prop: null`: the strip has no locale
 * prop and its strings do not come from the dictionary, and showing a reader
 * that the German wrapper changes nothing is the honest version of an
 * Internationalization section.
 */
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import {
  PRESET_COLORS,
  PRESET_LABEL,
  START_TONE,
  VALUE_OPTIONS,
  type SwatchPresetId,
} from "./colorSwatchesFixture";

/* ── option lists, in the order the controls show them ────────────────────── */

const option = (value: string, label?: string) => ({
  value,
  label: label ?? value[0].toUpperCase() + value.slice(1),
});

const SIZES = ["xs", "sm", "md", "lg", "xl"];
const PADDINGS = ["none", "xs", "sm", "md", "lg", "xl"];
const SHAPES = ["circle", "square"];
const EXPAND_ON = ["click", "hover"];
const PRESETS: SwatchPresetId[] = ["palette", "designer", "neutrals"];
export const PLAIN = PRESETS;
export const LOCALES = ["en", "de", "fr"];

export const LOCALE_LABEL: Record<string, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
};

/* ── reading the state ────────────────────────────────────────────────────── */

export const text = (
  state: PlaygroundState,
  id: string,
  fallback: string,
): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

export const isOn = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

export const numberOf = (state: PlaygroundState, id: string): number | null =>
  typeof state[id] === "number" ? state[id] : null;

export const presetOf = (state: PlaygroundState): SwatchPresetId => {
  const value = text(state, "colors", "palette") as SwatchPresetId;
  return PRESETS.includes(value) ? value : "palette";
};

export const colorsOf = (state: PlaygroundState): readonly string[] =>
  PRESET_COLORS[presetOf(state)];

/* ── what the tag is allowed to carry ─────────────────────────────────────── */

/** Every attribute name the emitter may print, so a test can refuse the rest. */
export const printedAttributes = (): string[] => [
  "colors",
  "size",
  "padding",
  "maxVisible",
  "expandOn",
  "defaultExpanded",
  "shape",
  "showNames",
  "selectable",
  "value",
  "onSelect",
];

/** The props whose printed value is a string literal rather than an attribute. */
const lit = (value: string): string => `"${value}"`;

/**
 * The attributes to print, in the order a reader should read them: the data
 * first, then the shape of a dot, then the fold, then the picker.
 */
export function swatchAttributes(state: PlaygroundState): string[] {
  const out: string[] = [];
  const preset = presetOf(state);
  if (preset !== "palette") out.push("colors={PALETTE}");
  const size = text(state, "size", "md");
  if (size !== "md") out.push(`size=${lit(size)}`);
  const padding = text(state, "padding", "none");
  if (padding !== "none") out.push(`padding=${lit(padding)}`);
  const shape = text(state, "shape", "circle");
  if (shape !== "circle") out.push(`shape=${lit(shape)}`);
  const maxVisible = numberOf(state, "maxVisible");
  if (maxVisible !== null && maxVisible !== 5) out.push(`maxVisible={${maxVisible}}`);
  const expandOn = text(state, "expandOn", "click");
  if (expandOn !== "click") out.push(`expandOn=${lit(expandOn)}`);
  if (isOn(state, "defaultExpanded")) out.push("defaultExpanded");
  if (isOn(state, "showNames")) out.push("showNames");
  if (isOn(state, "selectable")) {
    out.push("selectable");
    out.push("value={tone}");
    // A controlled picker needs a handler either way; the knob only decides
    // whether that handler also writes the choice down.
    out.push(isOn(state, "logChoices") ? "onSelect={choose}" : "onSelect={setTone}");
  }
  return out;
}

/** The lines above the component: the palette literal, when there is one. */
export function dataDecls(state: PlaygroundState): string[] {
  const preset = presetOf(state);
  if (preset === "palette") return [];
  const tones = PRESET_COLORS[preset]
    .map((tone) => `"${tone}"`)
    .join(", ");
  return [`const PALETTE: TrueColor[] = [${tones}];`];
}

/* ── the snippet ──────────────────────────────────────────────────────────── */

export function colorSwatchesCode(context: PlaygroundCodeContext): string {
  const { state, h } = context;
  const language = text(state, "language", "en");
  const picking = isOn(state, "selectable");
  const wantsLog = picking && isOn(state, "logChoices");
  const wantsHooks = picking;

  const names: string[] = ["ColorSwatches"];
  if (language !== "en") names.push("I18nProvider");
  const types: string[] = [];
  if (presetOf(state) !== "palette" || wantsHooks) types.push("TrueColor");

  const imports = [...names, ...types.map((name) => `type ${name}`)];
  const decls: string[] = [...dataDecls(state)];
  if (wantsHooks) decls.push('import { useState } from "react";');

  const body: string[] = ["export default function SwatchesDemo() {"];
  if (wantsHooks) {
    const chosen = text(state, "value", START_TONE);
    body.push(`  const [tone, setTone] = useState<TrueColor>("${chosen}");`);
    if (wantsLog) {
      body.push("  const [events, setEvents] = useState<string[]>([]);");
      body.push("  const log = (line: string) => setEvents((prev) => [...prev.slice(-4), line]);");
    }
    body.push("");
  }
  if (wantsLog) {
    body.push(
      "  const choose = (chosen: TrueColor) => {",
      "    setTone(chosen);",
      "    log(`onSelect → ${chosen}`);",
      "  };",
      "",
    );
  }
  body.push("  return (");
  if (language !== "en") {
    body.push(
      `    <I18nProvider locales={{}} locale="${language}" detect={false} updateDocument={false}>`,
    );
  }
  body.push('    <div className="flex w-full flex-col gap-3">');
  body.push("      <ColorSwatches");
  swatchAttributes(state).forEach((attribute) => {
    body.push(`        ${attribute}`);
  });
  body.push("      />");
  if (wantsLog) {
    body.push(
      '      <ul className="flex min-h-[72px] w-full flex-col gap-1 rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700">',
    );
    body.push("        {events.map((line, index) => (");
    body.push(
      '          <li className="font-mono text-neutral-500 dark:text-neutral-400" key={`${index}:${line}`}>',
    );
    body.push("            {line}");
    body.push("          </li>");
    body.push("        ))}");
    body.push("      </ul>");
  }
  body.push("    </div>");
  if (language !== "en") body.push("    </I18nProvider>");
  body.push("  );");
  body.push("}");

  return h.snippet({ imports, decls, body: body.join("\n") });
}

/* ── the fields ───────────────────────────────────────────────────────────── */

export const SWATCH_FIELDS: PlaygroundField[] = [
  {
    id: "colors",
    label: "Palette",
    group: "strip",
    kind: "choice",
    default: "palette",
    prop: "colors",
    options: PRESETS.map((id) => option(id, PRESET_LABEL[id])),
  },
  {
    id: "size",
    label: "Dot size",
    group: "strip",
    kind: "choice",
    default: "md",
    docDefault: "md",
    prop: "size",
    options: SIZES.map((value) => option(value)),
    control: "select",
  },
  {
    id: "shape",
    label: "Shape",
    group: "strip",
    kind: "choice",
    default: "circle",
    docDefault: "circle",
    prop: "shape",
    options: SHAPES.map((value) => option(value)),
  },
  {
    id: "padding",
    label: "Padding",
    group: "strip",
    kind: "choice",
    default: "none",
    docDefault: "none",
    prop: "padding",
    options: PADDINGS.map((value) => option(value)),
    control: "select",
  },
  {
    id: "maxVisible",
    label: "Dots before the chip",
    group: "condensing",
    kind: "number",
    default: 5,
    docDefault: 5,
    min: 1,
    max: 12,
    step: 1,
    prop: "maxVisible",
  },
  {
    id: "expandOn",
    label: "Opens on",
    group: "condensing",
    kind: "choice",
    default: "click",
    docDefault: "click",
    prop: "expandOn",
    options: EXPAND_ON.map((value) => option(value)),
  },
  {
    id: "defaultExpanded",
    label: "Arrives unfolded",
    group: "condensing",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "defaultExpanded",
  },
  {
    id: "showNames",
    label: "Names under the dots",
    group: "condensing",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "showNames",
  },
  {
    id: "selectable",
    label: "Pick a tone",
    group: "picking",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "selectable",
  },
  {
    id: "value",
    label: "Chosen tone",
    group: "picking",
    kind: "choice",
    default: START_TONE,
    prop: "value",
    options: VALUE_OPTIONS.map((value) => option(value)),
    control: "select",
    when: (state) => state.selectable === true,
  },
  {
    id: "logChoices",
    label: "Report the choice",
    group: "picking",
    kind: "toggle",
    default: true,
    prop: null,
    when: (state) => state.selectable === true,
  },
  {
    id: "language",
    label: "Provider language",
    group: "language",
    kind: "choice",
    default: "en",
    prop: null,
    options: LOCALES.map((id) => option(id, LOCALE_LABEL[id])),
    control: "select",
  },
];

export const SWATCH_GROUPS: PlaygroundGroup[] = [
  { id: "strip", title: "The strip" },
  { id: "condensing", title: "Condensing and folding" },
  { id: "picking", title: "Choosing a tone" },
  { id: "language", title: "Language" },
];

export const swatchConfig: PlaygroundConfig = {
  groups: SWATCH_GROUPS,
  fields: SWATCH_FIELDS,
};

export { PRESET_LABEL };
