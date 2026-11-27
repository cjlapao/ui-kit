import { createElement } from "react";
import type { TrueColor } from "@cjlapao/ui-kit";
import { controlSizeOptions } from "../../shared/options";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundGroup,
  PlaygroundValue,
} from "../../shared/playground/schema";
import {
  CASE_OPTIONS,
  CUSTOM_LABEL,
  DEFAULT_CASE,
  DEFAULT_PLACEHOLDER,
  DEFAULT_SEPARATOR,
  DEFAULT_TITLE,
  ERROR_TEXT,
  HELP_TEXT,
  HINT_TEXT,
  MODE_OPTIONS,
  SEPARATOR_OPTIONS,
  SLUGIFY_SOURCE,
  SLUG_LABEL_OPTIONS,
  STATUS_OPTIONS,
  SURFACE_OPTIONS,
  TRANSFORM_OPTIONS,
  VARIANT_OPTIONS,
  isControlled,
  isUncontrolled,
  rulesApply,
  rulesAreDefault,
} from "./slugFixture";

/**
 * Slug Input’s controls.
 *
 * The component is `Input` with a derived line under it, so the controls are grouped
 * the way the answer arrives: what the field is, what the rules do to the text, what
 * the field says about itself, and the surface `Input` brings with it. Two of them are
 * honest about being fictions: `mode` decides who holds the text and `surface` decides
 * what the notes are drawn on, so neither prints an attribute — they print their own
 * markup instead, or nothing at all.
 */

export const SLUG_GROUPS: PlaygroundGroup[] = [
  { id: "field", title: "The field", defaultOpen: true },
  { id: "slug", title: "The derived slug", defaultOpen: true },
  { id: "notes", title: "What the field says about itself" },
  { id: "surface", title: "The surface Input brings" },
];

/** A text field where a blank literal means “no attribute”, not `placeholder=""`. */
const printIfFilled = (
  name: string,
  value: unknown,
  h: PlaygroundCodeContext["h"],
): string | null => (value === "" ? null : `${name}=${h.lit(value)}`);

/** One of the three notes: a fixed sentence, printed only when the reader asked. */
const printNote = (
  name: string,
  text: string,
  value: PlaygroundValue,
  h: PlaygroundCodeContext["h"],
): string | null => (value === true ? `${name}=${h.lit(text)}` : null);

export const slugConfig: PlaygroundConfig = {
  groups: SLUG_GROUPS,
  fields: [
    // ── The field. ──────────────────────────────────────────────────────────
    {
      id: "defaultValue",
      label: "defaultValue — the text the field opens with",
      group: "field",
      kind: "text",
      prop: null,
      default: DEFAULT_TITLE,
      alwaysEmit: true,
      when: isUncontrolled,
      emit: (value, _state, h) => printIfFilled("defaultValue", value, h),
    },
    {
      id: "mode",
      label: "who holds the text — the browser, or the app",
      group: "field",
      kind: "choice",
      prop: null,
      default: "uncontrolled",
      options: MODE_OPTIONS,
      alwaysEmit: true,
      // The controlled form is the app holding the text, which the snippet can only
      // say by handing the field a `value`.
      emit: (value) => (value === "controlled" ? "value={text}" : null),
    },
    {
      id: "placeholder",
      label: "placeholder — what an empty field hints",
      group: "field",
      kind: "text",
      prop: null,
      default: DEFAULT_PLACEHOLDER,
      alwaysEmit: true,
      emit: (value, _state, h) => printIfFilled("placeholder", value, h),
    },
    {
      id: "disabled",
      label: "disabled — off, and out of the tab order",
      group: "field",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "readOnly",
      label: "readOnly — readable, selectable, uneditable",
      group: "field",
      kind: "toggle",
      prop: "readOnly",
      default: false,
    },
    {
      id: "required",
      label: "required — the browser insists on a value",
      group: "field",
      kind: "toggle",
      prop: "required",
      default: false,
    },
    {
      id: "ariaLabel",
      label: "aria-label — the field’s name, when no label element carries it",
      group: "field",
      kind: "text",
      prop: "aria-label",
      default: "",
      placeholder: "Post title",
    },

    // ── The derived slug. ───────────────────────────────────────────────────
    {
      id: "showSlug",
      label: "showSlug — the line under the box",
      group: "slug",
      kind: "toggle",
      prop: "showSlug",
      default: true,
    },
    {
      id: "slugLabelMode",
      label: "slugLabel — a prefix in front of the slug",
      group: "slug",
      kind: "choice",
      prop: null,
      default: "off",
      options: SLUG_LABEL_OPTIONS,
      alwaysEmit: true,
      emit: (value) => (value === "kit" ? "slugLabel" : null),
    },
    {
      id: "slugLabelText",
      label: "the prefix’s own text",
      group: "slug",
      kind: "text",
      prop: null,
      default: CUSTOM_LABEL,
      alwaysEmit: true,
      when: (state) => state.slugLabelMode === "custom",
      emit: (value, _state, h) => printIfFilled("slugLabel", value, h),
    },
    {
      id: "customSlugify",
      label: "slugify — replace the whole algorithm",
      group: "slug",
      kind: "toggle",
      prop: null,
      default: false,
      alwaysEmit: true,
      emit: (value) =>
        value === true ? `slugify={${SLUGIFY_SOURCE}}` : null,
    },
    {
      // One control, one object: the four rules are a single prop, so the rule the
      // reader is most likely to turn owns printing the whole `slugifyOptions`.
      id: "separator",
      label: "separator — what whitespace runs collapse to",
      group: "slug",
      kind: "choice",
      prop: null,
      default: DEFAULT_SEPARATOR,
      options: SEPARATOR_OPTIONS,
      alwaysEmit: true,
      when: rulesApply,
      emit: (_value, state, h) => {
        if (rulesAreDefault(state)) return null;
        const entries = [`separator: ${h.lit(state.separator ?? DEFAULT_SEPARATOR)}`];
        const casing = state.casing || DEFAULT_CASE;
        entries.push(`case: ${h.lit(casing)}`);
        const allowed = state.allowed;
        if (typeof allowed === "string" && allowed !== "") {
          entries.push(`allowed: ${h.lit(allowed)}`);
        }
        if (state.transform === "and") {
          entries.push('transform: (value) => value.replace(/&/g, " and ")');
        }
        // The whole prop is one object literal, so it needs both pairs of braces.
        return `slugifyOptions={${h.object(entries)}}`;
      },
    },
    {
      id: "casing",
      label: "case — applied last, so it can keep what was typed",
      group: "slug",
      kind: "choice",
      prop: null,
      default: DEFAULT_CASE,
      options: CASE_OPTIONS,
      when: rulesApply,
      emit: () => null,
    },
    {
      id: "allowed",
      label: "allowed — extra characters kept beside letters and digits",
      group: "slug",
      kind: "text",
      prop: null,
      default: "",
      placeholder: "-.",
      when: rulesApply,
      emit: () => null,
    },
    {
      id: "transform",
      label: "transform — a rewrite before the rules run",
      group: "slug",
      kind: "choice",
      prop: null,
      default: "",
      options: TRANSFORM_OPTIONS,
      when: rulesApply,
      emit: () => null,
    },

    // ── The notes. ──────────────────────────────────────────────────────────
    {
      id: "showError",
      label: "error — the rose note that also implies the error state",
      group: "notes",
      kind: "toggle",
      prop: null,
      default: false,
      alwaysEmit: true,
      emit: (value, _state, h) => printNote("error", ERROR_TEXT, value, h),
    },
    {
      id: "showHint",
      label: "hint — the muted note an error takes the place of",
      group: "notes",
      kind: "toggle",
      prop: null,
      default: false,
      alwaysEmit: true,
      emit: (value, _state, h) => printNote("hint", HINT_TEXT, value, h),
    },
    {
      id: "showHelpText",
      label: "helpText — the note that survives an error",
      group: "notes",
      kind: "toggle",
      prop: null,
      default: false,
      alwaysEmit: true,
      emit: (value, _state, h) => printNote("helpText", HELP_TEXT, value, h),
    },

    // ── The surface Input brings. ───────────────────────────────────────────
    {
      id: "variant",
      label: "variant — which of the six surfaces",
      group: "surface",
      kind: "choice",
      prop: "variant",
      default: "flat",
      options: VARIANT_OPTIONS,
    },
    {
      id: "size",
      label: "size — the shared rung, and the notes’ type scale",
      group: "surface",
      kind: "choice",
      prop: "size",
      default: "md",
      options: controlSizeOptions,
    },
    {
      id: "tone",
      label: "tone — the hue focus and the glow follow",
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
      id: "validationStatus",
      label: "validationStatus — the field’s own verdict",
      group: "surface",
      kind: "choice",
      prop: "validationStatus",
      default: "none",
      options: STATUS_OPTIONS,
    },
    {
      id: "surface",
      label: "the surface the notes are drawn on",
      group: "surface",
      kind: "choice",
      prop: null,
      default: "solid",
      options: SURFACE_OPTIONS,
      emit: () => null,
    },
  ],
};

/**
 * The snippet. Uncontrolled unless the reader said otherwise, because that is the
 * form a field is for in a demo: the page seeds the text, the browser keeps what is
 * typed, and the app only listens — through `onValueChange`, which is the one prop
 * here with something to print for the readout under the field.
 */
export const slugCode = ({ state, h }: PlaygroundCodeContext): string => {
  const controlled = isControlled(state);
  const glass = state.surface === "glass";

  const kit = glass ? "SlugInput, SurfaceProvider" : "SlugInput";
  const imports = `import { ${kit} } from "@cjlapao/ui-kit";`;

  const attributes = [...h.props()];
  attributes.push(
    "onValueChange={(next, slug) => setPair({ value: next, slug })}",
  );
  if (controlled) {
    attributes.push("onChange={(event) => setText(event.target.value)}");
  }

  const tag = h.element("SlugInput", attributes, 0);

  const body = [
    "export default function Demo() {",
    '  const [pair, setPair] = useState({ value: "", slug: "" });',
    controlled
      ? `  const [text, setText] = useState(${h.lit(state.defaultValue ?? "")});`
      : null,
    "",
    "  return (",
    glass
      ? [
          '    <SurfaceProvider variant="glass">',
          h.indent(tag, 4),
          "    </SurfaceProvider>",
        ].join("\n")
      : h.indent(tag, 2),
    "  );",
    "}",
  ]
    .filter((line) => line !== null)
    .join("\n");

  return `${imports}\nimport { useState } from "react";\n\n${body}\n`;
};
