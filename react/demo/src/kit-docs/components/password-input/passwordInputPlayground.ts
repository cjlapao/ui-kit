import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
} from "../../shared/playground/schema";
import type { TrueColor } from "@cjlapao/ui-kit";
import { controlSizeOptions } from "../../shared/options";
import {
  CALLER_EYE_LABEL,
  DEFAULT_LABEL,
  DEFAULT_NAME,
  HOLDER_LABELS,
  LEADING_ICON_OPTIONS,
  SEED,
  isControlled,
  isGradient,
  revealedOf,
} from "./passwordInputFixture";

/**
 * The controls for the Password Input page.
 *
 * Three of them are the component's whole own API — `revealable`, `revealed` and
 * the reveal callback the page holds — and the rest are the `Input` it forwards to,
 * because that is the point of the component: it *is* a field, with a mask and an
 * eye. So the surface controls are here for the same reason they are on the Input
 * page, and the reader can watch the mask survive all of them.
 */

/** The shared field surfaces, with what each one actually paints. */
const VARIANT_OPTIONS = [
  { value: "flat", label: "flat — a bordered box" },
  { value: "elevated", label: "elevated — a raised box" },
  { value: "ghost", label: "ghost — a wash that reads the tone" },
  { value: "underline", label: "underline — a rule, no box" },
  { value: "glass", label: "glass — sheer and blurred" },
  { value: "gradient", label: "gradient — with a focus halo" },
];

const STATUS_OPTIONS = [
  { value: "none", label: "No status" },
  { value: "error", label: "Error" },
  { value: "success", label: "Success" },
];

const GLOW_OPTIONS = [
  { value: "subtle", label: "Subtle" },
  { value: "soft", label: "Soft" },
  { value: "medium", label: "Medium" },
  { value: "strong", label: "Strong" },
];

/** Shared option lists, pinned to the shape the engine wants. */
const fixed = (options: readonly { value: string; label: string }[]) =>
  options.map((option) => ({ value: option.value, label: option.label }));

const labelled = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const passwordInputConfig: PlaygroundConfig = {
  groups: [
    {
      id: "mask",
      title: "What is hidden, and who holds the key",
      defaultOpen: true,
    },
    {
      id: "offer",
      title: "Whether the eye is offered",
      defaultOpen: true,
    },
    { id: "surface", title: "What the field wears" },
    { id: "words", title: "What a reader is told" },
  ],

  fields: [
    // ── The mask. ───────────────────────────────────────────────────────────
    {
      id: "holder",
      label: "revealed — who holds the reveal flag",
      group: "mask",
      kind: "choice",
      prop: null,
      default: "eye",
      options: labelled(HOLDER_LABELS),
    },
    {
      id: "revealed",
      label: "revealed — what the page starts the field showing",
      group: "mask",
      kind: "toggle",
      prop: null,
      default: false,
      when: isControlled,
      // The variable, not the literal: the printed page holds the flag in state,
      // which is the only way `revealed` means anything.
      emit: (_value, state) =>
        isControlled(state)
          ? revealedOf(state)
            ? "revealed={revealed}"
            : "revealed={false}"
          : null,
    },
    {
      id: "revealable",
      label: "revealable — offer the eye at all",
      group: "mask",
      kind: "toggle",
      prop: "revealable",
      docDefault: true,
      default: true,
    },
    {
      id: "password",
      label: "defaultValue — the secret sitting in the field",
      group: "mask",
      kind: "text",
      prop: "defaultValue",
      default: SEED,
      placeholder: SEED,
      alwaysEmit: true,
    },

    // ── Whether the eye appears. ────────────────────────────────────────────
    {
      id: "disabled",
      label: "disabled — lock the field, and take the eye with it",
      group: "offer",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "readOnly",
      label: "readOnly — readable but not editable, so no eye either",
      group: "offer",
      kind: "toggle",
      prop: "readOnly",
      default: false,
    },
    {
      id: "eyeLabel",
      label: "trailingIconLabel — what the caller wants the eye called",
      group: "offer",
      kind: "text",
      prop: "trailingIconLabel",
      default: "",
      placeholder: CALLER_EYE_LABEL,
    },

    // ── The field it forwards to. ───────────────────────────────────────────
    {
      id: "variant",
      label: "variant — the surface the field wears",
      group: "surface",
      kind: "choice",
      prop: "variant",
      default: "flat",
      options: VARIANT_OPTIONS,
    },
    {
      id: "size",
      label: "size — the scale, and the eye’s own glyph size",
      group: "surface",
      kind: "choice",
      prop: "size",
      default: "md",
      options: fixed(controlSizeOptions),
    },
    {
      id: "tone",
      label: "tone — the hue the focus answer and the eye follow",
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
      emit: (value) =>
        value === "" || value === "blue" ? null : `tone=${JSON.stringify(value)}`,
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
      emit: (value) =>
        value === "" || value === "none"
          ? null
          : `fillTone=${JSON.stringify(value)}`,
    },
    {
      id: "leadingIcon",
      label: "leadingIcon — a glyph in front of the value",
      group: "surface",
      kind: "choice",
      prop: "leadingIcon",
      default: "none",
      options: LEADING_ICON_OPTIONS,
      // `none` is this page's word for *no icon*, which the prop does not take.
      emit: (value) =>
        value === "none" ? null : `leadingIcon=${JSON.stringify(value)}`,
    },
    {
      id: "glowIntensity",
      label: "glowIntensity — how lit the halo gets",
      group: "surface",
      kind: "choice",
      prop: "glowIntensity",
      default: "subtle",
      options: GLOW_OPTIONS,
      when: isGradient,
    },
    {
      id: "gradientFrom",
      label: "gradientFrom — where the halo starts",
      group: "surface",
      kind: "text",
      prop: "gradientFrom",
      default: "",
      placeholder: "the tone’s 600",
      when: isGradient,
      emit: (value, state, h) =>
        value === "" || !isGradient(state)
          ? null
          : `gradientFrom=${h.lit(value)}`,
    },
    {
      id: "gradientTo",
      label: "gradientTo — where the halo ends",
      group: "surface",
      kind: "text",
      prop: "gradientTo",
      default: "",
      placeholder: "the tone’s 400",
      when: isGradient,
      emit: (value, state, h) =>
        value === "" || !isGradient(state) ? null : `gradientTo=${h.lit(value)}`,
    },
    {
      id: "validationStatus",
      label: "validationStatus — the field’s own verdict",
      group: "surface",
      kind: "choice",
      prop: "validationStatus",
      default: "none",
      options: STATUS_OPTIONS,
    },

    // ── The words. ──────────────────────────────────────────────────────────
    {
      id: "name",
      label: "name — the name the field submits under",
      group: "words",
      kind: "text",
      prop: "name",
      default: DEFAULT_NAME,
      placeholder: DEFAULT_NAME,
      alwaysEmit: true,
    },
    {
      id: "ariaLabel",
      label: "aria-label — what a reader is told the field is",
      group: "words",
      kind: "text",
      prop: "aria-label",
      default: DEFAULT_LABEL,
      placeholder: DEFAULT_LABEL,
      alwaysEmit: true,
    },
    {
      id: "placeholder",
      label: "placeholder — the hint shown while it is empty",
      group: "words",
      kind: "text",
      prop: "placeholder",
      default: "",
      placeholder: "Your password",
    },
    {
      id: "className",
      label: "className — classes for the field box",
      group: "words",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "mt-4",
      emit: (value, _state, h) =>
        value === "" ? null : `className=${h.lit(value)}`,
    },
    {
      id: "inputClassName",
      label: "inputClassName — classes for the <input> inside it",
      group: "words",
      kind: "text",
      prop: "inputClassName",
      default: "",
      placeholder: "text-base",
      emit: (value, _state, h) =>
        value === "" ? null : `inputClassName=${h.lit(value)}`,
    },
  ],
};

export const PASSWORD_INPUT_FIELDS = passwordInputConfig.fields;

/** Whether the halo controls have anything to control. */
export const showsGlow = isGradient;

// ── The Code view ───────────────────────────────────────────────────────────

/**
 * The printed page is the page the stage mounts. When the flag is controlled that
 * means printing the `useState` the stage really keeps and the callback it really
 * hands over — a snippet showing `revealed={true}` with no listener would describe
 * an eye that does nothing when it is clicked.
 */
export function passwordInputCode({
  state,
  h,
}: PlaygroundCodeContext): string {
  const controlled = isControlled(state);

  const attrs = h.props({
    fields: PASSWORD_INPUT_FIELDS.filter((field: PlaygroundField) =>
      controlled ? true : field.id !== "revealed",
    ),
  });
  if (controlled) attrs.push("onRevealedChange={setRevealed}");

  const lines: string[] = [
    ...(controlled ? ['import { useState } from "react";'] : []),
    'import { PasswordInput } from "@cjlapao/ui-kit";',
    "",
    "export default function Demo() {",
  ];
  if (controlled) {
    lines.push(`  const [revealed, setRevealed] = useState(${revealedOf(state)});`);
  } else {
    lines.push(
      "  // Uncontrolled: the eye keeps its own flag, so this page holds nothing",
      "  // about the mask and never has to.",
    );
  }
  lines.push("", "  return (");
  lines.push(h.indent(h.element("PasswordInput", attrs, 0), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}
