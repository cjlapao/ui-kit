import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { PillCorner, TrueColor } from "@cjlapao/ui-kit";
import {
  controlSizeOptions,
  glowIntensityOptions,
  otpVariantOptions,
} from "../../shared/options";
import {
  PRESET_LABELS,
  DEFAULT_PRESET,
  codeOf,
  isGradient,
} from "./inputOtpFixture";

/**
 * One description of every option this component has: it builds the controls
 * column, decides what the preview shows and prints the source in the Code view.
 * A control whose label names a prop moves exactly that prop and nothing else —
 * `inputOtpSnippet.test.ts` is what holds each of them to that promise.
 */

const CORNER_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "none", label: "None" },
  { value: "sm", label: "Sm" },
  { value: "md", label: "Md" },
  { value: "lg", label: "Lg" },
  { value: "full", label: "Full" },
];

const PRESET_OPTIONS = Object.entries(PRESET_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const inputOtpConfig: PlaygroundConfig = {
  groups: [
    { id: "code", title: "The code and its cells", defaultOpen: true },
    { id: "surface", title: "The surface every cell wears", defaultOpen: true },
    { id: "state", title: "The state the cells are in" },
    { id: "words", title: "What a screen reader is told" },
  ],
  fields: [
    // ── The code. ───────────────────────────────────────────────────────────
    {
      id: "preset",
      label: "what the cells hold on load",
      group: "code",
      kind: "choice",
      prop: null,
      default: DEFAULT_PRESET,
      options: PRESET_OPTIONS,
    },
    {
      id: "length",
      label: "length — how many cells the code is made of",
      group: "code",
      kind: "number",
      prop: "length",
      default: 6,
      docDefault: 4,
      min: 1,
      max: 20,
    },
    {
      id: "mask",
      label: "mask — hide each character behind the browser’s mask",
      group: "code",
      kind: "toggle",
      prop: "mask",
      default: false,
    },
    {
      id: "integerOnly",
      label: "integerOnly — 0–9 only, and hint a numeric keypad",
      group: "code",
      kind: "toggle",
      prop: "integerOnly",
      default: false,
    },
    {
      id: "fieldName",
      label: "name — the field the code posts as",
      group: "code",
      kind: "text",
      prop: "name",
      default: "code",
      docDefault: "",
      placeholder: "no name",
    },

    // ── The surface. ────────────────────────────────────────────────────────
    {
      id: "variant",
      label: "variant — which of the six input surfaces",
      group: "surface",
      kind: "choice",
      prop: "variant",
      default: "flat",
      options: otpVariantOptions,
    },
    {
      id: "size",
      label: "size — the shared xs–xl rung, cells and gap together",
      group: "surface",
      kind: "choice",
      prop: "size",
      default: "md",
      options: controlSizeOptions,
    },
    {
      id: "corner",
      label: "corner — cell radius, on the pill scale",
      group: "surface",
      kind: "choice",
      prop: "corner",
      default: "auto",
      options: CORNER_OPTIONS,
    },
    {
      id: "tone",
      label: "tone — the hue focus, the ring and the glow follow",
      group: "surface",
      kind: "custom",
      prop: "tone",
      default: "blue",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.tone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("tone", hue ?? ""),
          autoLabel: "Blue — the kit’s own default",
        }),
      // Empty *and* `blue` both print nothing: the component lands on blue
      // without being told, and the fill recipe treats an explicit blue as a
      // decision — which is why the control still offers it.
      emit: (value, _state, h) =>
        value === "" || value === "blue" ? null : `tone=${h.lit(value)}`,
    },
    {
      id: "fillTone",
      label: "fillTone — a hue for the fill alone",
      group: "surface",
      kind: "custom",
      prop: "fillTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: (state.fillTone || undefined) as TrueColor | undefined,
          onSelect: (hue) => set("fillTone", hue ?? ""),
          autoLabel: "The variant’s own fill",
        }),
      emit: (value, _state, h) =>
        value === "" || value === "none" ? null : `fillTone=${h.lit(value)}`,
    },
    {
      id: "glowIntensity",
      label: "glowIntensity — how loud the halo is at rest",
      group: "surface",
      kind: "choice",
      prop: "glowIntensity",
      default: "subtle",
      options: glowIntensityOptions,
      when: isGradient,
    },
    {
      id: "gradientFrom",
      label: "gradientFrom — the colour on the left of the group",
      group: "surface",
      kind: "text",
      prop: "gradientFrom",
      default: "",
      placeholder: "the tone’s 600 shade",
      when: isGradient,
    },
    {
      id: "gradientTo",
      label: "gradientTo — the colour on the right of the group",
      group: "surface",
      kind: "text",
      prop: "gradientTo",
      default: "",
      placeholder: "the tone’s 400 shade",
      when: isGradient,
    },

    // ── State. ──────────────────────────────────────────────────────────────
    {
      id: "invalid",
      label: "invalid — the error border, and aria-invalid on every cell",
      group: "state",
      kind: "toggle",
      prop: "invalid",
      default: false,
    },
    {
      id: "disabled",
      label: "disabled — off, and out of the tab order",
      group: "state",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "readOnly",
      label: "readOnly — readable and selectable, but uneditable",
      group: "state",
      kind: "toggle",
      prop: "readOnly",
      default: false,
    },

    // ── Words. ──────────────────────────────────────────────────────────────
    {
      id: "ariaLabel",
      label: "ariaLabel — a name for the group of cells",
      group: "words",
      kind: "text",
      prop: "ariaLabel",
      default: "",
      placeholder: "One-time password",
    },
  ],
};

/** Every field that prints an attribute of its own, in the order the tag lists them. */
export const INPUT_OTP_FIELDS = inputOtpConfig.fields as PlaygroundField[];

/** The attributes the config owns, so the test can ask one control to move one thing. */
export const inputOtpEmitter = (state: PlaygroundState) =>
  createEmitter(inputOtpConfig, state);

export function inputOtpCode({ state, h }: PlaygroundCodeContext): string {
  const lines: string[] = [
    'import { useState } from "react";',
    'import { InputOtp } from "@cjlapao/ui-kit";',
    "",
    "export default function Demo() {",
    `  const [code, setCode] = useState(${h.lit(codeOf(state))});`,
    "",
    "  return (",
  ];

  const tag = h.element(
    "InputOtp",
    [
      "value={code}",
      "onChange={setCode}",
      ...h.props({ fields: INPUT_OTP_FIELDS }),
    ],
    0,
  );
  lines.push(h.indent(tag, 4));
  lines.push("  );", "}");
  return lines.join("\n");
}

/** The corner the control column is holding, typed for the preview. */
export const cornerValue = (state: PlaygroundState): PillCorner | "auto" =>
  String(state.corner ?? "auto") as PillCorner | "auto";
