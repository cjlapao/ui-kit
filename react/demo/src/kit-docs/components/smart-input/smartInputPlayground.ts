import { createElement } from "react";
import type { MultiToggleOption, TrueColor } from "@cjlapao/ui-kit";
import { SURFACE_TONES } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundControlContext,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { HueSwatches } from "../../shared/HueControl";
import {
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  glowIntensityOptions,
  inputVariantOptions,
  panelCornerOptions,
  panelSpecularOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import {
  ARIA_LABEL,
  CUSTOM_VALUES,
  PLACEHOLDER,
  SAMPLES,
  SAMPLE_LABELS,
  customResolverOf,
  defaultGroupsInUse,
  isGlassHost,
  multilineOf,
  seedOf,
  variantOf,
} from "./smartInputFixture";

/**
 * Smart Input’s controls, in the order a reader meets the component: the string
 * it holds and what that string says, the field they type it into, the surface
 * that field wears, the picker the <em>+</em> button opens, and the card the demo
 * puts the whole thing in.
 *
 * Every default here is the component’s own default, so the snippet at rest is
 * the smallest honest call: the value, the handler, the groups the tokens name,
 * and the two words that name the control. Where the stage opens with copy the
 * component does not promise — the prompt, the accessible name — that is said
 * with `docDefault`, so the printed line and the documented default never
 * quietly disagree.
 */

export const SMART_INPUT_GROUPS: PlaygroundGroup[] = [
  { id: "value", title: "The value and its tokens", defaultOpen: true },
  { id: "field", title: "The field you type into", defaultOpen: true },
  { id: "surface", title: "The box it sits in" },
  { id: "picker", title: "The picker the + button opens" },
  { id: "host", title: "The card the demo puts it in" },
];

/** The shared lists carry a looser option type than the schema wants. */
const fixed = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    label: String(option.label),
    value: option.value ?? "",
  }));

const SAMPLE_OPTIONS: PlaygroundOption[] = Object.keys(SAMPLES).map((key) => ({
  label: SAMPLE_LABELS[key] ?? key,
  value: key,
}));

const VIEW_OPTIONS: PlaygroundOption[] = [
  { label: "Tokens", value: "token" },
  { label: "Values", value: "value" },
];

/** `auto` is a member of these unions, not the absence of one. */
const PANEL_VARIANT_OPTIONS: PlaygroundOption[] = [
  { label: "Auto — follow the field", value: "auto" },
  ...fixed(surfaceVariantOptions),
];

const PANEL_TONE_OPTIONS: PlaygroundOption[] = [
  { label: "Auto — the picker’s own tone", value: "auto" },
  ...SURFACE_TONES.map((tone) => ({ label: tone, value: tone })),
];

const CORNER_OPTIONS: PlaygroundOption[] = fixed(panelCornerOptions);

const HOST_OPTIONS: PlaygroundOption[] = [
  { label: "Nothing — on the page", value: "none" },
  { label: "A card", value: "card" },
  { label: "A glass card", value: "glass" },
];

/** A hue the component treats as absent; empty is a decision, not a gap. */
const hueEmit = (name: string, fallback?: string) =>
  (value: PlaygroundValue): string | null => {
    const hue = typeof value === "string" ? value : "";
    if (!hue) return null;
    if (fallback !== undefined && hue === fallback) return null;
    return `${name}="${hue}"`;
  };

const hueControl =
  (id: string, autoLabel: string) =>
  ({ state, set }: PlaygroundControlContext) =>
    createElement(HueSwatches, {
      value: ((state[id] as string) || undefined) as TrueColor | undefined,
      onSelect: (next: string | undefined) => set(id, next ?? ""),
      autoLabel,
    });

const FIELDS: PlaygroundField[] = [
  /* ── The value ────────────────────────────────────────────────────────── */
  {
    id: "sample",
    label: "value — the string the field opens with",
    group: "value",
    kind: "choice",
    prop: null,
    default: "missing",
    options: SAMPLE_OPTIONS,
  },
  {
    id: "view",
    label: "defaultViewMode — which view the preview opens in",
    group: "value",
    kind: "choice",
    prop: "defaultViewMode",
    default: "token",
    options: VIEW_OPTIONS,
  },
  {
    id: "autocomplete",
    label: "autocomplete — typing the opening braces opens the picker",
    group: "value",
    kind: "toggle",
    prop: "autocomplete",
    default: true,
  },
  {
    id: "flagMissing",
    label: "flagMissing — dash the tokens that name nothing, and count them",
    group: "value",
    kind: "toggle",
    prop: "flagMissing",
    default: true,
  },
  {
    id: "resolver",
    label: "resolve — hand the component a resolver of the demo’s own",
    group: "value",
    kind: "toggle",
    prop: null,
    default: false,
    // The prop is a function, so the control prints the reference to the
    // resolver declared above the component rather than a literal — and only
    // while the reader has actually asked for one.
    emit: (value: PlaygroundValue) => (value ? "resolve={resolve}" : null),
  },

  /* ── The field ────────────────────────────────────────────────────────── */
  {
    id: "multiline",
    label: "multiline — a textarea instead of a single-line field",
    group: "field",
    kind: "toggle",
    prop: "multiline",
    default: false,
  },
  {
    id: "rows",
    label: "rows — how many lines tall the textarea is",
    group: "field",
    kind: "number",
    prop: "rows",
    default: 4,
    min: 2,
    max: 10,
    step: 1,
    when: (state: PlaygroundState) => multilineOf(state),
  },
  {
    id: "disabled",
    label: "disabled — nothing opens, and the control leaves the tab order",
    group: "field",
    kind: "toggle",
    prop: "disabled",
    default: false,
  },
  {
    id: "placeholder",
    label: "placeholder — the prompt, the empty preview and its name",
    group: "field",
    kind: "text",
    prop: "placeholder",
    default: PLACEHOLDER,
    docDefault: "",
  },
  {
    id: "ariaLabel",
    label: "aria-label — the name the preview button carries",
    group: "field",
    kind: "text",
    prop: "aria-label",
    default: ARIA_LABEL,
    docDefault: "",
  },

  /* ── The surface ──────────────────────────────────────────────────────── */
  {
    id: "variant",
    label: "variant — the shared field surface, glass and gradient included",
    group: "surface",
    kind: "choice",
    prop: "variant",
    default: "flat",
    options: fixed(inputVariantOptions),
  },
  {
    id: "tone",
    label: "tone — the accent focus, the icons and the trigger follow",
    group: "surface",
    kind: "custom",
    prop: "tone",
    render: hueControl("tone", "Blue — what the kit picks"),
    emit: hueEmit("tone", "blue"),
    default: "blue",
    docDefault: "blue",
  },
  {
    id: "fillTone",
    label: "inputFillTone — a hue for the field’s fill alone",
    group: "surface",
    kind: "custom",
    prop: "inputFillTone",
    render: hueControl("fillTone", "None — the variant’s own fill"),
    emit: hueEmit("inputFillTone"),
    default: "",
  },
  {
    id: "size",
    label: "size — the shared control scale, field and both buttons",
    group: "surface",
    kind: "choice",
    prop: "size",
    default: "md",
    options: fixed(controlSizeOptions),
  },
  {
    id: "corner",
    label: "corner — the field’s radius; auto is the theme’s control corner",
    group: "surface",
    kind: "choice",
    prop: "corner",
    default: "auto",
    options: CORNER_OPTIONS,
  },
  {
    id: "glow",
    label: "glowIntensity — how loud the gradient’s two-lobe halo is",
    group: "surface",
    kind: "choice",
    prop: "glowIntensity",
    default: "subtle",
    options: fixed(glowIntensityOptions),
    when: (state: PlaygroundState) => variantOf(state) === "gradient",
  },

  /* ── The picker ───────────────────────────────────────────────────────── */
  {
    id: "panelVariant",
    label: "panelVariant — the picker card’s surface; auto follows the field",
    group: "picker",
    kind: "choice",
    prop: "panelVariant",
    default: "auto",
    options: PANEL_VARIANT_OPTIONS,
  },
  {
    id: "panelTone",
    label: "panelTone — the picker card’s tint; auto leaves it to the picker",
    group: "picker",
    kind: "choice",
    prop: "panelTone",
    default: "auto",
    options: PANEL_TONE_OPTIONS,
  },
  {
    id: "panelCorner",
    label: "panelCorner — the picker card’s radius; auto is the container corner",
    group: "picker",
    kind: "choice",
    prop: "panelCorner",
    default: "auto",
    options: CORNER_OPTIONS,
  },

  /* ── The demo’s own card ──────────────────────────────────────────────── */
  {
    id: "host",
    label: "host — what the demo puts the field inside",
    group: "host",
    kind: "choice",
    prop: null,
    default: "none",
    options: HOST_OPTIONS,
  },
  {
    id: "specular",
    label: "specularMode — the sheen the demo’s glass card paints",
    group: "host",
    kind: "choice",
    prop: null,
    default: "classic",
    options: fixed(panelSpecularOptions),
    when: (state: PlaygroundState) => isGlassHost(state),
  },
  {
    id: "vibrancy",
    label: "vibrancy — how much the demo’s glass card saturates",
    group: "host",
    kind: "choice",
    prop: null,
    default: "medium",
    options: fixed(glassVibrancyOptions),
    when: (state: PlaygroundState) => isGlassHost(state),
  },
  {
    id: "glassOpacity",
    label: "glassOpacity — how sheer the demo’s glass card is",
    group: "host",
    kind: "choice",
    prop: null,
    default: "frosted",
    options: fixed(glassOpacityOptions),
    when: (state: PlaygroundState) => isGlassHost(state),
  },
];

export const smartInputCode = ({ state, h }: PlaygroundCodeContext): string => {
  const value = seedOf(state);
  const groups = defaultGroupsInUse(value);
  const custom = customResolverOf(state);
  const attributes = [
    "value={value}",
    "onChange={setValue}",
    ...h.props({ set: "props" }),
  ];

  const lines: (string | null)[] = [
    'import { useState } from "react";',
    "import {",
    "  SmartInput,",
    "  type SmartVariableGroup,",
    custom ? "  type SmartVariableResolver," : null,
    '} from "@cjlapao/ui-kit";',
    "",
    "// The taxonomy is the caller's: a group's id is the token's middle",
    "// segment, so `deploy` is what makes `{{ var::deploy::REGION }}` mean",
    "// anything. Only the groups this value actually names are listed.",
    `const GROUPS: SmartVariableGroup[] = ${h.lit(groups)};`,
  ];

  if (custom) {
    lines.push(
      "",
      "// Product rules the kit cannot know, in front of the kit's own lookup.",
      "// A resolver always answers, so a name no group declares comes back",
      "// missing — the count beside the field survives this resolver too.",
      "const resolve: SmartVariableResolver = (variable) => {",
      `  const derived: Record<string, string> = ${h.lit(CUSTOM_VALUES)};`,
      "  const hit = derived[variable.name];",
      '  if (hit !== undefined) return { value: hit, state: "resolved" };',
      "  const definition = GROUPS.flatMap((group) =>",
      "    group.id === variable.source ? group.variables : [],",
      "  ).find((entry) => entry.key === variable.name);",
      '  if (!definition) return { value: "", state: "missing" };',
      '  if (definition.runtime) return { value: "", state: "runtime" };',
      "  const known = definition.value ?? definition.defaultValue ?? \"\";",
      '  return known ? { value: known, state: "resolved" } : { value: "", state: "missing" };',
      "};",
    );
  }

  lines.push(
    "",
    "export default function Demo() {",
    `  const [value, setValue] = useState(${JSON.stringify(value)});`,
    "",
    "  return (",
    h.indent(h.element("SmartInput", attributes, 0), 2),
    "  );",
    "}",
  );

  return lines.filter((line): line is string => line !== null).join("\n");
};

export const smartInputConfig: PlaygroundConfig = {
  groups: SMART_INPUT_GROUPS,
  fields: FIELDS,
};
