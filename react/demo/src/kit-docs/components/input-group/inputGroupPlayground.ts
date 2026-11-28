import { createElement } from "react";
import { HueSwatches } from "../../shared/HueControl";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundState,
} from "../../shared/playground/schema";
import type { TrueColor } from "@cjlapao/ui-kit";
import { controlSizeOptions } from "../../shared/options";
import {
  ADDON_SHAPE_LABELS,
  ADDON_SHAPES,
  DEFAULT_ADDON_SHAPE,
  DEFAULT_HOLDER,
  DEFAULT_INSIDE,
  HOLDER_LABELS,
  INSIDE_LABELS,
  PREFIX,
  SECOND_UNIT,
  SUFFIX,
  VALUE_SEED,
  ariaLabelOf,
  disabledOf,
  hasButton,
  hasSecondField,
  isGradient,
  isLockedAlone,
  isPageHeld,
  nameOf,
  sideOf,
  sizeOf,
} from "./inputGroupFixture";

/**
 * One description of every option this component has: it builds the controls
 * column, decides what the preview shows and prints the source in the Code view.
 *
 * A group is two promises at once — the box it wears, and what it does to the
 * elements handed to it. The first lives in `prop`-bearing controls; the second
 * belongs to the *shape* of the demo, so those controls carry `prop: null` and
 * move the children rather than an attribute. `leadingAddon` and `trailingAddon`
 * are the interesting pair: whether a side is passed at all, and as what, changes
 * the markup, which is why their `emit` reads the shape control too.
 */

const fixed = <T extends string>(values: readonly { label: string; value: T }[]) =>
  values.map((option) => ({ label: option.label, value: option.value as string }));

const labelled = (table: Record<string, string>) =>
  Object.entries(table).map(([value, label]) => ({ value, label }));

/** The six group surfaces, named for what they do rather than what they are called. */
const VARIANT_OPTIONS = [
  { value: "flat", label: "Flat — a bordered box on the page" },
  { value: "elevated", label: "Elevated — the same box with a shadow" },
  { value: "ghost", label: "Ghost — a wash, no border at rest" },
  { value: "underline", label: "Underline — a rule, no box at all" },
  { value: "glass", label: "Glass — a sheer, blurred substrate" },
  { value: "gradient", label: "Gradient — a box with a glowing emitter" },
];

/** The corner tokens, each labelled with the radius it really produces. */
const CORNER_OPTIONS = [
  { value: "auto", label: "auto — the theme’s control corner" },
  { value: "none", label: "none — square, 0" },
  { value: "rounded", label: "rounded — 0.125rem" },
  { value: "rounded-sm", label: "rounded-sm — 0.5rem" },
  { value: "rounded-md", label: "rounded-md — 1rem" },
  { value: "rounded-lg", label: "rounded-lg — 1.5rem" },
  { value: "rounded-xl", label: "rounded-xl — 2rem" },
];

const STATUS_OPTIONS = [
  { value: "none", label: "No status" },
  { value: "error", label: "Error — a rose edge" },
  { value: "success", label: "Success — an emerald edge" },
];

const GLOW_OPTIONS = [
  { value: "subtle", label: "Subtle" },
  { value: "soft", label: "Soft" },
  { value: "medium", label: "Medium" },
  { value: "strong", label: "Strong" },
];

export const inputGroupConfig: PlaygroundConfig = {
  groups: [
    {
      id: "edges",
      title: "What is welded to the sides",
      defaultOpen: true,
    },
    {
      id: "inside",
      title: "What sits inside, and who rewrites it",
      defaultOpen: true,
    },
    { id: "surface", title: "What the box wears" },
    { id: "state", title: "Whether the group answers" },
    { id: "words", title: "What a reader is told" },
  ],

  fields: [
    // ── The edges. ──────────────────────────────────────────────────────────
    {
      id: "addonShape",
      label: "shape — whether a side is passed at all, and as what",
      group: "edges",
      kind: "choice",
      prop: null,
      default: DEFAULT_ADDON_SHAPE,
      options: labelled(ADDON_SHAPE_LABELS),
      // The shape, not the text boxes, prints the `null` sides: a text control
      // the reader cannot see is filtered out before it may speak, and `null` is
      // a call the source still has to make — it is what draws an empty bordered
      // span instead of nothing.
      emit: (value) =>
        value === ADDON_SHAPES.leadingNull
          ? "leadingAddon={null}"
          : value === ADDON_SHAPES.trailingNull
            ? "trailingAddon={null}"
            : null,
    },
    {
      id: "leading",
      label: "leadingAddon — the text welded to the left edge",
      group: "edges",
      kind: "text",
      prop: "leadingAddon",
      default: PREFIX,
      placeholder: PREFIX,
      alwaysEmit: true,
      when: (state) => sideOf(state, "leading") === "text",
      emit: (value, state, h) =>
        sideOf(state, "leading") === "text" && value !== ""
          ? `leadingAddon=${h.lit(value)}`
          : null,
    },
    {
      id: "trailing",
      label: "trailingAddon — the text welded to the right edge",
      group: "edges",
      kind: "text",
      prop: "trailingAddon",
      default: SUFFIX,
      placeholder: SUFFIX,
      alwaysEmit: true,
      when: (state) => sideOf(state, "trailing") === "text",
      emit: (value, state, h) =>
        sideOf(state, "trailing") === "text" && value !== ""
          ? `trailingAddon=${h.lit(value)}`
          : null,
    },

    // ── What is inside. ─────────────────────────────────────────────────────
    {
      id: "inside",
      label: "inside — the elements handed to the group",
      group: "inside",
      kind: "choice",
      prop: null,
      default: DEFAULT_INSIDE,
      options: labelled(INSIDE_LABELS),
    },
    {
      id: "holder",
      label: "value — who keeps what is typed",
      group: "inside",
      kind: "choice",
      prop: null,
      default: DEFAULT_HOLDER,
      options: labelled(HOLDER_LABELS),
    },
    {
      id: "lockOneChild",
      label: "one field’s own disabled — lock half the group",
      group: "inside",
      kind: "toggle",
      prop: null,
      default: false,
      when: (state) => !disabledOf(state),
    },

    // ── The surface. ────────────────────────────────────────────────────────
    {
      id: "variant",
      label: "variant — the surface the group itself wears",
      group: "surface",
      kind: "choice",
      prop: "variant",
      default: "elevated",
      options: VARIANT_OPTIONS,
    },
    {
      id: "size",
      label: "size — the scale pushed into every field inside",
      group: "surface",
      kind: "choice",
      prop: "size",
      default: "md",
      options: fixed(controlSizeOptions),
    },
    {
      id: "tone",
      label: "tone — the hue the edge and the addons wear",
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
      id: "corner",
      label: "corner — the radius of the whole box",
      group: "surface",
      kind: "choice",
      prop: "corner",
      default: "auto",
      options: CORNER_OPTIONS,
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
        value === "" || !isGradient(state)
          ? null
          : `gradientTo=${h.lit(value)}`,
    },
    {
      id: "validationStatus",
      label: "validationStatus — the group’s own verdict",
      group: "surface",
      kind: "choice",
      prop: "validationStatus",
      default: "none",
      options: STATUS_OPTIONS,
    },

    // ── Whether it answers. ─────────────────────────────────────────────────
    {
      id: "disabled",
      label: "disabled — freeze the box and everything in it",
      group: "state",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "className",
      label: "className — classes for the box",
      group: "state",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "mt-4",
      emit: (value, _state, h) =>
        value === "" ? null : `className=${h.lit(value)}`,
    },

    // ── The words. ──────────────────────────────────────────────────────────
    {
      id: "name",
      label: "name — the name the field submits under",
      group: "words",
      kind: "text",
      prop: "name",
      default: "website",
      placeholder: "website",
      alwaysEmit: true,
      emit: (value, _state, h) => (value === "" ? null : `name=${h.lit(value)}`),
    },
    {
      id: "ariaLabel",
      label: "aria-label — what a reader is told the field is",
      group: "words",
      kind: "text",
      prop: "aria-label",
      default: "Website",
      placeholder: "Website",
      alwaysEmit: true,
      emit: (value, _state, h) =>
        value === "" ? null : `aria-label=${h.lit(value)}`,
    },
  ],
};

export const INPUT_GROUP_FIELDS = inputGroupConfig.fields;

/** Whether the halo controls have anything to control. */
export const showsGlow = isGradient;

// ── The children the demo writes ────────────────────────────────────────────

/** The field the group recognises, spelled the way the caller has to spell it. */
const fieldLines = (state: PlaygroundState, held: boolean): string[] => {
  const lines = ["<Input"];
  const name = nameOf(state);
  const label = ariaLabelOf(state);
  if (name !== "") lines.push(`  name=${JSON.stringify(name)}`);
  if (label !== "") lines.push(`  aria-label=${JSON.stringify(label)}`);
  lines.push(`  placeholder=${JSON.stringify(VALUE_SEED)}`);
  // Only a field locked *by its own hand* is written here. When the group is
  // disabled the component pushes the prop down, so the caller never types it.
  if (isLockedAlone(state) && !disabledOf(state)) {
    lines.push("  disabled");
  }
  if (held) {
    lines.push("  value={value}");
    lines.push("  onChange={(event) => setValue(event.target.value)}");
  } else {
    lines.push(`  defaultValue=${JSON.stringify(VALUE_SEED)}`);
  }
  lines.push("/>");
  return lines;
};

const SELECT_UNITS = ["USD", "EUR", "GBP"];

const secondFieldLines = (): string[] => [
  `<Select name="unit" aria-label="Currency" defaultValue=${JSON.stringify(SECOND_UNIT)}>`,
  ...SELECT_UNITS.map((unit) => `  <option>${unit}</option>`),
  "</Select>",
];

const buttonLines = (state: PlaygroundState): string[] => [
  `<Button size=${JSON.stringify(sizeOf(state))} variant="solid">`,
  "  Go",
  "</Button>",
];

const childrenSource = (state: PlaygroundState, held: boolean): string => {
  const lines = [...fieldLines(state, held)];
  if (hasSecondField(state)) lines.push("", ...secondFieldLines());
  if (hasButton(state)) lines.push("", ...buttonLines(state));
  return lines.join("\n");
};

/** Controls whose prop belongs to the field inside, not to the group. */
const CHILD_ONLY = new Set(["name", "ariaLabel"]);

// ── The Code view ───────────────────────────────────────────────────────────

/**
 * The printed source is the demo the stage renders, children included. That
 * matters more here than anywhere else: the group's whole second half is what it
 * does to its children, and a Code view that showed a bare `<Input />` while the
 * preview showed a rewritten one would document a component nobody has written.
 */
export function inputGroupCode({ state, h }: PlaygroundCodeContext): string {
  const held = isPageHeld(state);
  const kit = ["Input", "InputGroup"];
  if (hasSecondField(state)) kit.push("Select");
  if (hasButton(state)) kit.push("Button");
  kit.sort();

  // `name` and `aria-label` name the *field*, so they are printed on the child by
  // `fieldLines`. Handed to the group they would document a prop the group does
  // not read, next to a field that would then be anonymous.
  const attrs = h.props({
    fields: INPUT_GROUP_FIELDS.filter((field) => !CHILD_ONLY.has(field.id)),
  });

  const lines: string[] = [
    ...(held ? ['import { useState } from "react";'] : []),
    `import { ${kit.join(", ")} } from "@cjlapao/ui-kit";`,
    "",
    "export default function Demo() {",
  ];
  if (held) {
    lines.push(`  const [value, setValue] = useState(${h.lit(VALUE_SEED)});`);
  } else {
    lines.push(
      "  // The field keeps its own value: the group rewrites its children, but it",
      "  // never takes the value away from them.",
    );
  }
  lines.push("", "  return (");
  lines.push(h.indent(h.element("InputGroup", attrs, 0, childrenSource(state, held)), 4));
  lines.push("  );", "}");
  return lines.join("\n");
}
