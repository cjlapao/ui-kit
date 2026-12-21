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
  inputValidationOptions,
  inputVariantOptions,
} from "../../shared/options";
import { HueSwatches } from "../../shared/HueControl";
import {
  DEFAULT_TEXT,
  FIELD_LABEL,
  HELP,
  HOLDS_OPTIONS,
  LIMIT,
  PANEL_OPTIONS,
  PLACEHOLDER,
  RESIZE_OPTIONS,
  SPECULAR_OPTIONS,
  isAutoGrow,
  glassOpacityOf,
  isControlled,
  isGradient,
  isSendArmed,
  onGlassPanel,
  panelOf,
  specularOf,
  textOfState,
  vibrancyOf,
} from "./textareaFixture";

/* -------------------------------------------------------------------------- *
 * Textarea as data.
 *
 * Sixteen named props on top of the native attribute set, and the only levers
 * here that do not print onto the field are the ones that shape the page around
 * it: who holds the value, and the Panel the page draws. Both are said out loud
 * in the caption rather than smuggled in as attributes the component cannot read.
 * -------------------------------------------------------------------------- */

const GROUPS = [
  { id: "value", title: "The value and who holds it", defaultOpen: true },
  { id: "words", title: "The words around it" },
  { id: "surface", title: "The surface" },
  { id: "height", title: "The height it takes" },
  { id: "glow", title: "The gradient halo" },
  { id: "panel", title: "The box it sits in" },
  { id: "states", title: "States" },
];

const options = (list: readonly { value: string; label: string }[]) =>
  list.map((option) => ({ value: option.value, label: option.label }));

const hueOf = (state: PlaygroundState, id: string): TrueColor | undefined => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? (value as TrueColor) : undefined;
};

/** A swatch row for a hue that may be absent, with Auto naming the fallback. */
const hueField = (
  id: string,
  label: string,
  autoLabel: string,
  group: string,
): PlaygroundField => ({
  id,
  label,
  group,
  kind: "custom" as const,
  prop: id,
  default: "",
  emit: (value, _state, h) =>
    typeof value === "string" && value !== "" ? `${id}=${h.lit(value)}` : null,
  render: ({ state, set }: PlaygroundControlContext) =>
    createElement(HueSwatches, {
      value: hueOf(state, id),
      autoLabel,
      onSelect: (hue?: TrueColor) => set(id, hue ?? ""),
    }),
});

const LIMIT_OPTIONS = [
  { value: "none", label: "No limit" },
  { value: String(LIMIT), label: String(LIMIT) },
  { value: "80", label: "80" },
  { value: "500", label: "500" },
];

/* --------------------------------- fields --------------------------------- */

export const textareaConfig: PlaygroundConfig = {
  groups: GROUPS,
  data: [],
  fields: [
    /* ---- the value, and the one decision that moves the counter ---- */
    {
      id: "text",
      label: "text — what the field says",
      group: "value",
      kind: "text",
      prop: null,
      default: DEFAULT_TEXT,
      alwaysEmit: true,
      // The kit cannot know what has been typed unless the page tells it, so
      // this lever prints the whole wiring: `value` + `onChange` when the page
      // holds the text, one `defaultValue` when the field does.
      emit: (_value, state) =>
        isControlled(state)
          ? "value={text}\nonChange={(event) => setText(event.target.value)}"
          : "defaultValue={INITIAL_TEXT}",
    },
    {
      id: "holds",
      label: "who holds the value",
      group: "value",
      kind: "choice" as const,
      prop: null,
      default: "page",
      options: options(HOLDS_OPTIONS),
    },
    {
      id: "limit",
      label: "maxLength — the limit the counter measures",
      group: "value",
      kind: "choice" as const,
      prop: "maxLength",
      default: String(LIMIT),
      options: options(LIMIT_OPTIONS),
      // The kit has no default here, and a value as a number is what the prop
      // wants: `maxLength={200}`, never `maxLength="200"`.
      emit: (value) =>
        value === "none" ? null : `maxLength={${Number(String(value))}}`,
    },
    {
      id: "showCount",
      label: "showCount — draw the used/limit counter",
      group: "value",
      kind: "toggle",
      prop: "showCount",
      default: true,
      // The kit leaves the counter off, and this page starts it on because the
      // counter is the thing the page is about. So the line prints either way:
      // the snippet has to draw what the stage draws.
      alwaysEmit: true,
    },

    /* ---- the words the caller brings ---- */
    {
      id: "label",
      label: "label — the name above the field",
      group: "words",
      kind: "text",
      prop: "label",
      default: FIELD_LABEL,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `label=${h.lit(String(value))}`,
    },
    {
      id: "helpText",
      label: "helpText — the hint under the field",
      group: "words",
      kind: "text",
      prop: "helpText",
      default: HELP.none,
      alwaysEmit: true,
      emit: (value, _state, h) =>
        String(value) === "" ? null : `helpText=${h.lit(String(value))}`,
    },
    {
      id: "placeholder",
      label: "placeholder — the grey words inside",
      group: "words",
      kind: "text",
      prop: "placeholder",
      default: "",
      placeholder: PLACEHOLDER,
    },

    /* ---- the surface ---- */
    {
      id: "variant",
      label: "variant — the surface it wears",
      group: "surface",
      kind: "choice" as const,
      prop: "variant",
      default: "elevated",
      options: options(inputVariantOptions),
    },
    {
      id: "size",
      label: "size — padding, type and starting height",
      group: "surface",
      kind: "choice" as const,
      prop: "size",
      default: "md",
      options: options(controlSizeOptions),
    },
    hueField("tone", "tone — the accent the states answer in", "Blue — what the kit resolves to", "surface"),
    hueField("fillTone", "fillTone — the hue the fill wears", "The variant's own fill", "surface"),
    {
      id: "resize",
      label: "resize — which way the corner drags",
      group: "surface",
      kind: "choice" as const,
      prop: "resize",
      default: "vertical",
      options: options(RESIZE_OPTIONS),
    },
    {
      id: "validationStatus",
      label: "validationStatus — the state the surface and hint answer in",
      group: "surface",
      kind: "choice" as const,
      prop: "validationStatus",
      default: "none",
      options: options(inputValidationOptions),
    },

    /* ---- the height it takes, once the field starts measuring itself ---- */
    {
      id: "autoGrow",
      label: "autoGrow — grow with the text instead of wearing the size floor",
      group: "height",
      kind: "toggle",
      prop: "autoGrow",
      default: false,
      // A bare `autoGrow` when on, nothing when off — the printer's own toggle
      // rule, which is exactly the prop's shape.
    },
    {
      id: "minRows",
      label: "minRows — the lines it starts on",
      group: "height",
      kind: "number" as const,
      prop: "minRows",
      default: 1,
      min: 1,
      max: 10,
      // Hidden — and silent in the snippet — until the kit is asked to
      // measure; the stepper's value holds while it is away.
      when: isAutoGrow,
    },
    {
      id: "maxRows",
      label: "maxRows — where it stops and scrolls",
      group: "height",
      kind: "number" as const,
      prop: "maxRows",
      default: 8,
      min: 0,
      max: 20,
      // `0` differs from the documented 8, so the printer says `maxRows={0}`
      // literally — the uncapped case is the one the reader must be able to
      // copy.
      when: isAutoGrow,
    },

    /* ---- the halo, which only the gradient branch paints ---- */
    {
      id: "glowIntensity",
      label: "glowIntensity — how loud the halo is",
      group: "glow",
      kind: "choice" as const,
      prop: "glowIntensity",
      default: "subtle",
      options: options(glowIntensityOptions),
      when: isGradient,
    },
    {
      id: "gradientFrom",
      label: "gradientFrom — the left lobe",
      group: "glow",
      kind: "text",
      prop: "gradientFrom",
      default: "",
      placeholder: "#4f46e5",
      when: isGradient,
    },
    {
      id: "gradientTo",
      label: "gradientTo — the right lobe",
      group: "glow",
      kind: "text",
      prop: "gradientTo",
      default: "",
      placeholder: "#d946ef",
      when: isGradient,
    },

    /* ---- the page's own box ---- */
    {
      id: "panel",
      label: "the box around it",
      group: "panel",
      kind: "choice" as const,
      prop: null,
      default: "plain",
      options: options(PANEL_OPTIONS),
    },
    {
      id: "specularMode",
      label: "specularMode — the panel's sheen",
      group: "panel",
      kind: "choice" as const,
      prop: null,
      default: "classic",
      options: options(SPECULAR_OPTIONS),
      when: onGlassPanel,
    },
    {
      id: "glassOpacity",
      label: "glassOpacity — how sheer the panel is",
      group: "panel",
      kind: "choice" as const,
      prop: null,
      default: "frosted",
      options: options(glassOpacityOptions),
      when: onGlassPanel,
    },
    {
      id: "vibrancy",
      label: "vibrancy — how much of what is behind it shows",
      group: "panel",
      kind: "choice" as const,
      prop: null,
      default: "medium",
      options: options(glassVibrancyOptions),
      when: onGlassPanel,
    },

    /* ---- states ---- */
    {
      id: "disabled",
      label: "disabled — no caret, no typing",
      group: "states",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "readOnly",
      label: "readOnly — readable, not editable",
      group: "states",
      kind: "toggle",
      prop: "readOnly",
      default: false,
    },
    {
      id: "onSend",
      label: "onSend — plain Enter sends, Shift+Enter drafts",
      group: "states",
      kind: "toggle",
      prop: "onSend",
      default: false,
      // A callback has no literal: the armed snippet prints the page's own
      // one-line send — whose declaration `textareaCode` writes above the
      // tag, so the identifier the attribute leans on exists.
      emit: (value) => (value === true ? "onSend={(text) => send(text)}" : null),
    },
    {
      id: "fullWidth",
      label: "fullWidth — stretch to the container",
      group: "states",
      kind: "toggle",
      prop: "fullWidth",
      default: true,
      // Same deal as `showCount`: the kit leaves the width to the container, the
      // stage stretches the field, so the attribute is printed rather than
      // assumed.
      alwaysEmit: true,
    },
  ],
};

/* ---------------------------------- code ---------------------------------- */

/** One element's worth of Panel attributes — the page's box, not the field's. */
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

const panelOpenTag = (state: PlaygroundState): string => {
  const attributes = panelAttributes(state);
  const flat = `<Panel ${attributes.join(" ")}>`;
  if (flat.length <= 96) return flat;
  return ["<Panel", ...attributes.map((attribute) => `  ${attribute}`), ">"].join("\n");
};

export const textareaCode = ({ state, h }: PlaygroundCodeContext): string => {
  const panel = panelOf(state) !== "plain";
  const controlled = isControlled(state);
  const imports = ["Textarea"];
  if (panel) imports.push("Panel");
  imports.sort();

  const seed = textOfState(state);
  const decls = controlled
    ? null
    : h.const("INITIAL_TEXT", { value: seed, label: "What the field starts with" });

  // The send the armed tag references is declared right above it — the
  // page's own one-liner, clearing what it holds in the controlled case
  // and simply hearing the text in the field's own hands.
  const sendLine = isSendArmed(state)
    ? controlled
      ? '  const send = (text: string) => setText("");'
      : "  const send = (text: string) => console.log(text);"
    : null;
  const hooks = [
    ...(controlled ? [`  const [text, setText] = useState(${h.lit(seed)});`] : []),
    ...(sendLine !== null ? [sendLine] : []),
    "",
  ].join("\n");

  const tag = h.indent(h.element("Textarea", h.props(), 0), panel ? 6 : 4);
  const body = panel
    ? [h.indent(panelOpenTag(state), 4), tag, "    </Panel>"]
    : [tag];

  return [
    `import { ${imports.join(", ")} } from "@cjlapao/ui-kit";`,
    ...(controlled ? ['import { useState } from "react";'] : []),
    "",
    decls ?? "",
    "",
    "export default function Demo() {",
    hooks,
    "  return (",
    ...body,
    "  );",
    "}",
    "",
  ]
    .filter((line, index, lines) => !(line === "" && lines[index - 1] === ""))
    .join("\n");
};
