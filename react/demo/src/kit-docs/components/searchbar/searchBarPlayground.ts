import { createElement } from "react";
import type { TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundControlContext,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  glowIntensityOptions,
  inputVariantOptions,
} from "../../shared/options";
import { HueSwatches } from "../../shared/HueControl";
import {
  initialQueryOf,
  LINES_OPTIONS,
  MESSAGES,
  PANEL_OPTIONS,
  SPECULAR_OPTIONS,
  glassOpacityOf,
  isGradient,
  onGlassPanel,
  panelOf,
  specularOf,
  vibrancyOf,
} from "./searchBarFixture";

/* -------------------------------------------------------------------------- *
 * Search Bar as data.
 *
 * The bar has eighteen props, and unlike most components every one of them is
 * real: no lever here prints an attribute the component cannot see. The Panel
 * levers are the exception that proves the rule — they print, but on the Panel
 * around the bar, which is the page's own box, and the caption says so.
 * -------------------------------------------------------------------------- */

const GROUPS = [
  { id: "query", title: "The query", defaultOpen: true },
  { id: "field", title: "The field" },
  { id: "glow", title: "The gradient halo" },
  { id: "panel", title: "The box it sits in" },
  { id: "states", title: "Busy and disabled" },
];

const options = (list: readonly { value: string; label: string }[]) =>
  list.map((option) => ({ value: option.value, label: option.label }));

const hueOf = (state: Record<string, unknown>, id: string): TrueColor | undefined => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? (value as TrueColor) : undefined;
};

/** A swatch row for a hue that may be absent, with Auto naming the fallback. */
const hueField = (
  id: string,
  label: string,
  autoLabel: string,
  group: string,
  prop: string = id,
): PlaygroundField => ({
  id,
  label,
  group,
  kind: "custom" as const,
  prop,
  default: "",
  emit: (value, _state, h) =>
    typeof value === "string" && value !== "" ? `${prop}=${h.lit(value)}` : null,
  render: ({ state, set }: PlaygroundControlContext) =>
    createElement(HueSwatches, {
      value: hueOf(state, id),
      autoLabel,
      onSelect: (hue?: TrueColor) => set(id, hue ?? ""),
    }),
});

/* --------------------------------- fields --------------------------------- */

export const searchBarConfig: PlaygroundConfig = {
  groups: GROUPS,
  data: [
    {
      id: "messages",
      constName: "MESSAGES",
      // The bar filters nothing: this list is what the page's own predicate —
      // printed alongside the tag — runs the fired query against.
      prop: null,
      label: "The inbox the query runs against",
      emit: "literal",
      value: () => MESSAGES,
      source: (_state, h) => h.jsx(MESSAGES),
    },
  ],
  fields: [
    /* ---- the callback the bar cannot render without ---- */
    {
      id: "query",
      label: "initialValue — what the field starts with",
      group: "query",
      kind: "text",
      prop: null,
      default: "",
      placeholder: "prod",
      alwaysEmit: true,
      // `onSearch` is the component's only output, so this lever prints it: the
      // page keeps the fired query in one piece of state, and the clear button
      // puts that state back to empty rather than to some second value.
      emit: (value) => {
        const lines = ["onSearch={setQuery}", 'onClear={() => setQuery("")}'];
        // One literal, referenced twice: the field is seeded from it and so is the
        // page's own state, so the two can never disagree about what was typed.
        if (String(value) !== "") lines.push("initialValue={INITIAL_QUERY}");
        return lines.join("\n");
      },
    },
    {
      id: "placeholder",
      label: "placeholder — the words inside the empty field",
      group: "query",
      kind: "text",
      prop: "placeholder",
      default: "",
      placeholder: "Search...",
    },
    {
      id: "debounceMs",
      label: "debounceMs — the wait after the last keystroke",
      group: "query",
      kind: "number",
      prop: "debounceMs",
      default: 400,
      min: 0,
      max: 3000,
      step: 50,
    },
    {
      id: "autoSearch",
      label: "autoSearch — type and it searches",
      group: "query",
      kind: "toggle",
      prop: "autoSearch",
      default: true,
    },
    {
      id: "shouldClear",
      label: "shouldClear — empty the field from outside",
      group: "query",
      kind: "toggle",
      prop: "shouldClear",
      default: false,
    },

    /* ---- the field itself ---- */
    {
      id: "variant",
      label: "variant — the surface",
      group: "field",
      kind: "choice",
      prop: "variant",
      default: "elevated",
      options: options(inputVariantOptions),
    },
    {
      id: "size",
      label: "size — the shared control scale",
      group: "field",
      kind: "choice",
      prop: "size",
      default: "md",
      options: options(controlSizeOptions),
    },
    hueField("color", "color — the hue the field's state wears", "Accent blue", "field"),
    hueField("fillTone", "fillTone — the hue the fill wears", "The variant's own fill", "field"),
    {
      id: "leadingIcon",
      label: "leadingIcon — the glyph at the head",
      group: "field",
      kind: "text",
      prop: "leadingIcon",
      default: "Search",
      placeholder: "Search",
    },
    {
      id: "lines",
      label: "lines — the control band it asks for",
      group: "field",
      kind: "choice",
      prop: "lines",
      default: "auto",
      options: options(LINES_OPTIONS),
      // A number prop, so the printed form is braces rather than quotes, and
      // "Auto" means the attribute is simply not there.
      emit: (value) => (value === "1" || value === "2" ? `lines={${value}}` : null),
    },

    /* ---- the halo only the gradient variant paints ---- */
    {
      id: "glowIntensity",
      label: "glowIntensity — how loud the halo is",
      group: "glow",
      kind: "choice",
      prop: "glowIntensity",
      default: "subtle",
      options: options(glowIntensityOptions),
      when: isGradient,
    },
    {
      id: "gradientFrom",
      label: "gradientFrom — the near edge of the halo",
      group: "glow",
      kind: "text",
      prop: "gradientFrom",
      default: "",
      placeholder: "#059669",
      when: isGradient,
    },
    {
      id: "gradientTo",
      label: "gradientTo — the far edge of the halo",
      group: "glow",
      kind: "text",
      prop: "gradientTo",
      default: "",
      placeholder: "#d946ef",
      when: isGradient,
    },

    /* ---- the box around it, which is the page's ---- */
    {
      id: "panel",
      label: "The box around the bar",
      group: "panel",
      kind: "choice",
      prop: null,
      default: "plain",
      options: options(PANEL_OPTIONS),
      // Printed by `searchBarCode`, which is the only place that can also print
      // the element it belongs to.
      emit: () => null,
    },
    {
      id: "specularMode",
      label: "specularMode — the Panel's sheen",
      group: "panel",
      kind: "choice",
      prop: null,
      default: "none",
      options: options(SPECULAR_OPTIONS),
      when: onGlassPanel,
      emit: () => null,
    },
    {
      id: "glassOpacity",
      label: "glassOpacity — the Panel's fill",
      group: "panel",
      kind: "choice",
      prop: null,
      default: "frosted",
      options: options(glassOpacityOptions),
      when: onGlassPanel,
      emit: () => null,
    },
    {
      id: "vibrancy",
      label: "vibrancy — what shows through the Panel",
      group: "panel",
      kind: "choice",
      prop: null,
      default: "medium",
      options: options(glassVibrancyOptions),
      when: onGlassPanel,
      emit: () => null,
    },

    /* ---- states ---- */
    {
      id: "loading",
      label: "loading — a search is in flight",
      group: "states",
      kind: "toggle",
      prop: "loading",
      default: false,
    },
    {
      id: "disabled",
      label: "disabled — the field stops taking input",
      group: "states",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
  ],
};

/* --------------------------------- snippet -------------------------------- */

const panelAttributes = (state: PlaygroundState): string[] =>
  onGlassPanel(state)
    ? [
        'variant="liquid-glass"',
        'tone="slate"',
        'corner="rounded-md"',
        'padding="sm"',
        `specularMode="${specularOf(state)}"`,
        `vibrancy="${vibrancyOf(state)}"`,
        `glassOpacity="${glassOpacityOf(state)}"`,
      ]
    : ['variant="outlined"', 'tone="neutral"', 'corner="rounded-md"', 'padding="sm"'];

/** The list the page renders beside the bar, written at column zero so the
 *  caller decides how deep it sits — inside a Panel or on its own. */
/** One line while it fits, one attribute per line once it does not. */
const panelOpenTag = (state: PlaygroundState): string => {
  const attributes = panelAttributes(state);
  const flat = `<Panel ${attributes.join(" ")}>`;
  if (flat.length <= 96) return flat;
  return ["<Panel", ...attributes.map((attribute) => `  ${attribute}`), ">"].join("\n");
};

const resultsList = (): string => [
  '<ul className="divide-y divide-neutral-200 text-sm dark:divide-neutral-800">',
  "  {results.map((message) => (",
  '    <li key={message.subject} className="flex items-baseline justify-between gap-4 py-2">',
  '      <span className="font-medium">{message.subject}</span>',
  '      <span className="text-neutral-400 dark:text-neutral-500">{message.from}</span>',
  "    </li>",
  "  ))}",
  "  {results.length === 0 && (",
  '    <li className="py-3 text-neutral-400 dark:text-neutral-500">',
  '      Nothing matches the query "{query}".',
  "    </li>",
  "  )}",
  "</ul>",
].join("\n");

/** The predicate the page writes, printed beside the tag that feeds it. */
const resultsDecl = (): string => [
  "  const results = MESSAGES.filter(",
  "    (message) =>",
  "      `${message.from} ${message.subject}`",
  "        .toLowerCase()",
  "        .includes(query.toLowerCase()),",
  "  );",
].join("\n");

export const searchBarCode = ({ state, h }: PlaygroundCodeContext): string => {
  const panel = panelOf(state) !== "plain";
  const imports = ["SearchBar"];
  if (panel) imports.push("Panel");
  imports.sort();

  const seed = initialQueryOf(state);
  const fixture = [
    h.decl("messages"),
    seed !== ""
      ? h.const("INITIAL_QUERY", { value: seed, label: "What the field starts with" })
      : null,
  ]
    .filter((line): line is string => line !== null)
    .join("\n\n");

  const hooks = [
    `  const [query, setQuery] = useState(${seed === "" ? '""' : "INITIAL_QUERY"});`,
    "",
    resultsDecl(),
  ].join("\n");

  const tag = h.indent(h.element("SearchBar", h.props(), 0), panel ? 8 : 6);
  const list = h.indent(resultsList(), panel ? 8 : 6);
  const body = panel
    ? [
        "    <>",
        h.indent(panelOpenTag(state), 6),
        tag,
        list,
        "      </Panel>",
        "    </>",
      ]
    : ["    <>", tag, list, "    </>"];

  return [
    `import { ${imports.join(", ")} } from "@cjlapao/ui-kit";`,
    "import { useState } from \"react\";",
    "",
    fixture,
    "",
    "export default function Demo() {",
    hooks,
    "",
    "  return (",
    ...body,
    "  );",
    "}",
    "",
  ].join("\n");
};
