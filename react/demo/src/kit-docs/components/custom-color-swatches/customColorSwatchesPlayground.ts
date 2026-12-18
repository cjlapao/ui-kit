/**
 * The Custom Color Swatches playground's declarative layer: one field list that
 * produces the controls column, the preview's props and the printed snippet.
 *
 * The row has sixteen props and fifteen of them are here. The one left out is
 * `storage` — swapping the storage backend is invisible in a preview, and a
 * reader who needs it reads it in the API table. The demo is always controlled,
 * because the row's whole story is what it reports on `onChange`; `Arrives
 * chosen` therefore seeds the state rather than printing a dead `defaultValue`.
 * The language control is a preview-only lever with `prop: null`: the row has no
 * locale prop and its strings are literals in the component, so showing a reader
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
  ARRIVES_CUSTOM_HEX,
  ARRIVES_TONE,
  ARRIVES_TONE_HEX,
  EXTRAS,
  PALETTE_COLORS,
  PALETTE_LABEL,
  SEED_HEX,
  START_PHRASE,
  STORAGE_PREFIX,
  type ArrivesId,
  type SwatchPaletteId,
} from "./customColorSwatchesFixture";

/* ── option lists, in the order the controls show them ────────────────────── */

const option = (value: string, label?: string) => ({
  value,
  label: label ?? value[0].toUpperCase() + value.slice(1),
});

const SIZES = ["xs", "sm", "md", "lg", "xl"];
const PALETTES: SwatchPaletteId[] = ["theme", "warm", "cool"];
const ARRIVES: ArrivesId[] = ["nothing", "tone", "custom"];
const EXPAND_ON = ["click", "hover"];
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

export const paletteOf = (state: PlaygroundState): SwatchPaletteId => {
  const value = text(state, "palette", "theme") as SwatchPaletteId;
  return PALETTES.includes(value) ? value : "theme";
};

export const colorsOf = (state: PlaygroundState): readonly string[] | undefined => {
  const palette = paletteOf(state);
  return palette === "theme" ? undefined : PALETTE_COLORS[palette];
};

export const modeOf = (state: PlaygroundState): "single" | "dual" =>
  text(state, "mode", "single") === "dual" ? "dual" : "single";

export const arrivesOf = (state: PlaygroundState): ArrivesId => {
  const value = text(state, "arrives", "nothing") as ArrivesId;
  return ARRIVES.includes(value) ? value : "nothing";
};

export const maxVisibleOf = (state: PlaygroundState): number | null => {
  const value = numberOf(state, "maxVisible");
  return value !== null && value > 0 ? value : null;
};

/* ── what the tag is allowed to carry ─────────────────────────────────────── */

/** Every attribute name the emitter may print, so a test can refuse the rest. */
export const printedAttributes = (): string[] => [
  "mode",
  "colors",
  "size",
  "extraColors",
  "disabled",
  "value",
  "onChange",
  "defaultCustomHex",
  "storageKey",
  "storagePrefix",
  "onCustomColorsChange",
  "maxVisible",
  "expandOn",
  "defaultExpanded",
];

/** The props whose printed value is a string literal rather than an attribute. */
const lit = (value: string): string => `"${value}"`;

/** `{ tone: "amber", hex: "#f59e0b" }`, or the custom one, in single shape. */
const singleValue = (state: PlaygroundState): string =>
  arrivesOf(state) === "custom"
    ? `{ tone: "custom", hex: "${ARRIVES_CUSTOM_HEX}" }`
    : `{ tone: "${ARRIVES_TONE}", hex: "${ARRIVES_TONE_HEX}" }`;

/** The same colour, wearing the shape dual mode reports. */
const dualValue = (state: PlaygroundState): string =>
  `{ border: ${singleValue(state)}, text: { mode: "auto" } }`;

const valueOf = (state: PlaygroundState): string =>
  modeOf(state) === "dual" ? dualValue(state) : singleValue(state);

/**
 * The attributes to print, in the order a reader should read them: what the
 * row offers, then what it holds, then where the saved colours go, then the
 * fold.
 */
export function swatchAttributes(state: PlaygroundState): string[] {
  const out: string[] = [];
  const mode = modeOf(state);
  if (mode !== "single") out.push("mode=" + lit("dual"));
  if (paletteOf(state) !== "theme") out.push("colors={PALETTE}");
  const size = text(state, "size", "md");
  if (size !== "md") out.push(`size=${lit(size)}`);
  if (isOn(state, "extras")) out.push("extraColors={EXTRAS}");
  if (isOn(state, "disabled")) out.push("disabled");
  out.push("value={pick}");
  out.push(isOn(state, "report") ? "onChange={choose}" : "onChange={setPick}");
  const seed = text(state, "seed", SEED_HEX);
  if (seed !== SEED_HEX) out.push(`defaultCustomHex=${lit(seed)}`);
  if (isOn(state, "persist")) {
    out.push('storageKey="playground"');
    const prefix = text(state, "namespace", STORAGE_PREFIX);
    if (prefix !== STORAGE_PREFIX) out.push(`storagePrefix=${lit(prefix)}`);
  }
  if (isOn(state, "observe")) out.push("onCustomColorsChange={setSaved}");
  const maxVisible = maxVisibleOf(state);
  if (maxVisible !== null) {
    out.push(`maxVisible={${maxVisible}}`);
    const expandOn = text(state, "expandOn", "click");
    if (expandOn !== "click") out.push(`expandOn=${lit(expandOn)}`);
    if (isOn(state, "defaultExpanded")) out.push("defaultExpanded");
  }
  return out;
}

/** The lines above the component: the palettes and extras, when there are any. */
export function dataDecls(state: PlaygroundState): string[] {
  const decls: string[] = [];
  const palette = paletteOf(state);
  if (palette !== "theme") {
    decls.push(
      `const PALETTE: TrueColor[] = [${PALETTE_COLORS[palette]
        .map((tone) => `"${tone}"`)
        .join(", ")}];`,
    );
  }
  if (isOn(state, "extras")) {
    decls.push(`const EXTRAS = [${EXTRAS.map((hex) => `"${hex}"`).join(", ")}];`);
  }
  return decls;
}

/** The state the demo starts a controlled row in, or `null` for an empty one. */
export const seedValue = (state: PlaygroundState): string | null =>
  arrivesOf(state) === "nothing" ? null : valueOf(state);

/* ── the snippet ──────────────────────────────────────────────────────────── */

export function customSwatchesCode(context: PlaygroundCodeContext): string {
  const { state, h } = context;
  const language = text(state, "language", "en");
  const dual = modeOf(state) === "dual";
  const reporting = isOn(state, "report");
  const observing = isOn(state, "observe");

  const names: string[] = ["CustomColorSwatches"];
  if (language !== "en") names.push("I18nProvider");
  const types: string[] = [dual ? "SwatchDualValue" : "SwatchColor"];
  if (paletteOf(state) !== "theme") types.push("TrueColor");

  const imports = [...names, ...types.map((name) => `type ${name}`)];
  const decls: string[] = [...dataDecls(state)];
  const wantsHooks = true; // the row is controlled, so it always needs useState
  if (wantsHooks) decls.push('import { useState } from "react";');

  const valueType = dual ? "SwatchDualValue" : "SwatchColor";
  const body: string[] = ["export default function SwatchesDemo() {"];
  const seeded = seedValue(state);
  body.push(
    `  const [pick, setPick] = useState<${valueType} | null>(${seeded ?? "null"});`,
  );
  if (reporting) {
    body.push("  const [events, setEvents] = useState<string[]>([]);");
    body.push(
      "  const log = (line: string) => setEvents((prev) => [...prev.slice(-4), line]);",
    );
  }
  if (observing) {
    body.push("  const [saved, setSaved] = useState<string[]>([]);");
  }
  if (reporting) {
    const spoken = dual
      ? "${next ? next.border.tone : \"none\"}"
      : "${next ? next.tone : \"none\"}";
    body.push("");
    body.push(
      `  const choose = (next: ${valueType} | null) => {`,
      "    setPick(next);",
      `    log(\`onChange → ${spoken}\`);`,
      "  };",
    );
  }
  body.push("");
  body.push("  return (");
  if (language !== "en") {
    body.push(
      `    <I18nProvider locales={{}} locale="${language}" detect={false} updateDocument={false}>`,
    );
  }
  body.push('    <div className="flex w-full flex-col gap-3">');
  body.push("      <CustomColorSwatches");
  swatchAttributes(state).forEach((attribute) => {
    body.push(`        ${attribute}`);
  });
  body.push("      />");
  body.push('      <p className="text-xs text-neutral-500 dark:text-neutral-400">');
  body.push(`        {pick ? JSON.stringify(pick) : "${START_PHRASE}"}`);
  body.push("      </p>");
  if (observing) {
    body.push(
      "      {saved.length > 0 && (",
      '        <p className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">',
      "          saved: {saved.join(\", \")}",
      "        </p>",
      "      )}",
    );
  }
  if (reporting) {
    body.push(
      '      <ul className="flex min-h-[64px] w-full flex-col gap-1 rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700">',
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

const folded = (state: PlaygroundState): boolean => maxVisibleOf(state) !== null;

export const CUSTOM_SWATCH_FIELDS: PlaygroundField[] = [
  {
    id: "mode",
    label: "Mode",
    group: "row",
    kind: "choice",
    default: "single",
    docDefault: "single",
    prop: "mode",
    options: [option("single", "One colour"), option("dual", "Filled pills")],
  },
  {
    id: "size",
    label: "Swatch size",
    group: "row",
    kind: "choice",
    default: "md",
    docDefault: "md",
    prop: "size",
    options: SIZES.map((value) => option(value)),
    control: "select",
  },
  {
    id: "palette",
    label: "Palette",
    group: "row",
    kind: "choice",
    default: "theme",
    prop: "colors",
    options: PALETTES.map((id) => option(id, PALETTE_LABEL[id])),
    control: "select",
  },
  {
    id: "extras",
    label: "Brand colours in the row",
    group: "row",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "extraColors",
  },
  {
    id: "disabled",
    label: "Disabled",
    group: "row",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "disabled",
  },
  {
    id: "arrives",
    label: "Arrives chosen",
    group: "picking",
    kind: "choice",
    default: "nothing",
    prop: "value",
    options: [
      option("nothing", "Nothing"),
      option("tone", "A palette tone"),
      option("custom", "A custom colour"),
    ],
    control: "select",
  },
  {
    id: "report",
    label: "Report every pick",
    group: "picking",
    kind: "toggle",
    default: true,
    prop: null,
  },
  {
    id: "seed",
    label: "Picker's seed colour",
    group: "picking",
    kind: "text",
    default: SEED_HEX,
    docDefault: SEED_HEX,
    prop: "defaultCustomHex",
  },
  {
    id: "persist",
    label: "Keep saved colours",
    group: "saving",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "storageKey",
  },
  {
    id: "namespace",
    label: "Storage namespace",
    group: "saving",
    kind: "text",
    default: STORAGE_PREFIX,
    docDefault: STORAGE_PREFIX,
    prop: "storagePrefix",
    when: (state) => isOn(state, "persist"),
  },
  {
    id: "observe",
    label: "Watch the saved list",
    group: "saving",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "onCustomColorsChange",
  },
  {
    id: "maxVisible",
    label: "Swatches before the chip",
    group: "condensing",
    kind: "number",
    default: 0,
    min: 0,
    max: 24,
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
    when: folded,
  },
  {
    id: "defaultExpanded",
    label: "Arrives unfolded",
    group: "condensing",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "defaultExpanded",
    when: folded,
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

export const CUSTOM_SWATCH_GROUPS: PlaygroundGroup[] = [
  { id: "row", title: "The row" },
  { id: "picking", title: "Choosing" },
  { id: "saving", title: "Saved colours" },
  { id: "condensing", title: "Condensing and folding" },
  { id: "language", title: "Language" },
];

export const customSwatchConfig: PlaygroundConfig = {
  groups: CUSTOM_SWATCH_GROUPS,
  fields: CUSTOM_SWATCH_FIELDS,
};
