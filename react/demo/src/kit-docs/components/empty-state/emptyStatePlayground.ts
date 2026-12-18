/**
 * The empty state's playground, described once.
 *
 * Every field's `default` is the value the component itself uses when the prop
 * is absent — read off the render's own destructure, not off what the panel
 * happened to open with. Where the component forwards a prop to `Panel` and
 * `Panel` owns the fallback, the documented default is `Panel`'s and the prose
 * says so.
 *
 * Two props earn their keep here because they are read in ways the type does
 * not suggest:
 *
 * - `color` is documented as an alias of `tone` "matching Panel", and it is —
 *   but the chain is `tone ?? color ?? "none"`, so setting both leaves `color`
 *   doing nothing. Both are on the plate so the precedence is visible.
 * - `variant="plain"` (or the two deprecated flags together, which collapse to
 *   it) renders a bare `<section>` instead of the `Panel`. The corner, padding,
 *   raised-surface, dashed-rule and see-through props are accepted and
 *   discarded, so their controls — and their lines of code — go away with it.
 */
import React from "react";
import {
  Button,
  DEFAULT_SURFACE_CORNER,
  SURFACE_TONES,
  SURFACE_TRANSPARENCIES,
  type MultiToggleOption,
} from "@cjlapao/ui-kit";
import { defaultDeclarations } from "../../shared/playground";
import type {
  EmitHelpers,
  PlaygroundOption,
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundControlContext,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import {
  buttonVariantOptions,
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  panelCornerOptions,
  panelPaddingOptions,
  panelSpecularOptions,
  emptyStateVariantOptions,
  trueColorOptions,
} from "../../shared/options";
import {
  ACTION_LABEL_TEXT,
  ICON_NAMES,
  ICON_SIZE_LADDER,
  SUBTITLE_TEXT,
  TITLE_TEXT,
  UNKNOWN_ICON_NAME,
  customFooterOnOf,
  footerActions,
  isGlassVariant,
  isPlainVariant,
  textOf,
} from "./emptyStateFixture";

/** The ten surfaces: the nine container variants plus `plain`. */
export const EMPTY_STATE_VARIANT_OPTIONS = emptyStateVariantOptions;

/*
 * The engine wants `value` and `label` as plain strings; the shared option lists
 * are the kit's `MultiToggleOption`, whose label may be a node. One adapter, so a
 * field can never be handed an option the control column could not render — or the
 * code generator could not print.
 */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: typeof option.label === "string" ? option.label : String(option.value ?? ""),
  }));

const labelise = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

/** `SURFACE_TONES` is the union, so the control cannot offer a tone the type rejects. */
export const TONE_OPTIONS: MultiToggleOption[] = SURFACE_TONES.map((tone) => ({
  label: tone === "none" ? "None" : labelise(tone),
  value: tone,
}));

export const ICON_OPTIONS: MultiToggleOption[] = [
  ...ICON_NAMES.map((name) => ({ label: name, value: name })),
  { label: "Not in the registry", value: UNKNOWN_ICON_NAME },
];

const PREPEND = (label: string, value = "") => (options: MultiToggleOption[]): MultiToggleOption[] => [
  { label, value },
  ...options,
];

export const ACTION_COLOR_OPTIONS = PREPEND("From the empty state's tone")(
  trueColorOptions,
);
export const ACTION_SIZE_OPTIONS = PREPEND("From size")(controlSizeOptions);
export const ACTION_LEADING_ICON_OPTIONS = PREPEND("None")([
  { label: "Add", value: "Add" },
  { label: "Search", value: "Search" },
]);
export const ICON_COLOR_OPTIONS = PREPEND("From the tone")(trueColorOptions);
/*
 * `color` is typed `TrueColor`, not a free string, so the plate will not let a
 * reader type one. It was a text box, which meant the Code view could cheerfully
 * hand out `color="banana"` — a value the compiler rejects and the component only
 * happens to survive. Note there is no "none" in the list either: `tone` may be
 * none, `color` may not.
 */
export const COLOR_OPTIONS = PREPEND("Unset — tone decides")(trueColorOptions);
export const SPECULAR_OPTIONS = PREPEND("From the theme")(panelSpecularOptions);
export const TRANSPARENCY_OPTIONS = PREPEND("From the variant")(
  SURFACE_TRANSPARENCIES.filter((value) => value !== "none").map((value) => ({
    label: labelise(value),
    value,
  })),
);
export const TEXT_SIZE_OPTIONS = PREPEND("Ignored — size drives it")(
  controlSizeOptions,
);

/** The action props only do something while a generated button exists. */
const hasGeneratedAction = (state: PlaygroundState): boolean =>
  !customFooterOnOf(state) && textOf(state, "actionLabel") !== undefined;

const showsCard = (state: PlaygroundState): boolean => !isPlainVariant(state);
const showsGlass = (state: PlaygroundState): boolean =>
  showsCard(state) && isGlassVariant(state);

export const EMPTY_STATE_GROUPS: PlaygroundGroup[] = [
  { id: "surface", title: "Surface", defaultOpen: true },
  { id: "copy", title: "Copy", defaultOpen: true },
  { id: "action", title: "Action" },
  { id: "layout", title: "Layout" },
  { id: "fill", title: "See-through fill" },
  { id: "legacy", title: "Deprecated, still read" },
  { id: "demo", title: "In the demo" },
];

export const EMPTY_STATE_FIELDS: PlaygroundField[] = [
  // ── Surface ───────────────────────────────────────────────────────────────
  {
    id: "variant",
    label: "Variant",
    group: "surface",
    kind: "choice",
    prop: "variant",
    default: "outlined",
    options: choices(EMPTY_STATE_VARIANT_OPTIONS),
    control: "select",
  },
  {
    id: "tone",
    label: "Tone",
    group: "surface",
    kind: "choice",
    prop: "tone",
    default: "none",
    options: choices(TONE_OPTIONS),
    control: "select",
  },
  {
    id: "color",
    label: "Colour alias",
    group: "surface",
    kind: "choice",
    prop: "color",
    default: "",
    options: choices(COLOR_OPTIONS),
    control: "select",
  },
  {
    id: "corner",
    label: "Corner",
    group: "surface",
    kind: "choice",
    prop: "corner",
    default: DEFAULT_SURFACE_CORNER,
    options: choices(panelCornerOptions),
    control: "select",
    when: showsCard,
  },
  {
    id: "padding",
    label: "Padding",
    group: "surface",
    kind: "choice",
    prop: "padding",
    default: "lg",
    options: choices(panelPaddingOptions),
    when: showsCard,
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    kind: "toggle",
    prop: "raisedSurface",
    default: false,
    when: showsCard,
  },
  {
    id: "dashed",
    label: "Dashed rule",
    group: "surface",
    kind: "toggle",
    prop: "dashed",
    default: true,
    when: showsCard,
  },
  {
    id: "size",
    label: "Size",
    group: "surface",
    kind: "choice",
    prop: "size",
    default: "md",
    options: choices(controlSizeOptions),
  },

  // ── Copy ──────────────────────────────────────────────────────────────────
  {
    id: "title",
    label: "Title",
    group: "copy",
    kind: "text",
    prop: "title",
    default: "",
    placeholder: TITLE_TEXT,
  },
  {
    id: "subtitle",
    label: "Subtitle",
    group: "copy",
    kind: "text",
    prop: "subtitle",
    default: "",
    placeholder: SUBTITLE_TEXT,
  },
  {
    id: "fillCopy",
    label: "Sample copy",
    group: "copy",
    kind: "custom",
    prop: null,
    // One click writes the two text fields, so what the plate shows and what
    // the Code view prints stay the same value. A lever that painted its own
    // copy behind the component's back would let the snippet describe words the
    // reader never set.
    render: ({ set }: PlaygroundControlContext) =>
      React.createElement(
        Button,
        {
          size: "xs",
          variant: "ghost",
          color: "neutral",
          onClick: () => {
            set("title", TITLE_TEXT);
            set("subtitle", SUBTITLE_TEXT);
            set("actionLabel", ACTION_LABEL_TEXT);
          },
        },
        "Fill the copy",
      ),
  },
  {
    id: "showIcon",
    label: "Show icon",
    group: "copy",
    kind: "toggle",
    prop: "showIcon",
    default: true,
  },
  {
    id: "icon",
    label: "Icon",
    group: "copy",
    kind: "choice",
    prop: "icon",
    default: "Add",
    options: choices(ICON_OPTIONS),
    control: "select",
  },
  {
    id: "iconBackground",
    label: "Icon disc",
    group: "copy",
    kind: "toggle",
    prop: "iconBackground",
    default: true,
  },
  {
    id: "iconSize",
    label: "Icon size",
    group: "copy",
    kind: "choice",
    prop: "iconSize",
    default: "",
    options: choices(ICON_SIZE_LADDER),
    control: "select",
  },
  {
    id: "iconColor",
    label: "Icon colour",
    group: "copy",
    kind: "choice",
    prop: "iconColor",
    default: "",
    options: choices(ICON_COLOR_OPTIONS),
    control: "select",
  },

  // ── Action ────────────────────────────────────────────────────────────────
  {
    id: "actionLabel",
    label: "Action label",
    group: "action",
    kind: "text",
    prop: "actionLabel",
    default: "",
    placeholder: ACTION_LABEL_TEXT,
    /*
     * With the footer on, `actions` wins and the label the reader typed is dead
     * text: the component reads `actions ?? (actionLabel ? …)`. The control stays
     * on the plate because it is what decides whether the footer replaced anything
     * — but a snippet that printed `actionLabel="…"` beside a footer would be
     * describing a prop with no effect, which is the one thing a Code view may not
     * do. Same reason an empty label prints nothing: an empty title is not a title.
     */
    emit: (value, state, h) => {
      const label = String(value ?? "");
      if (label === "" || customFooterOnOf(state)) return null;
      return `actionLabel=${h.lit(label)}`;
    },
  },
  {
    id: "actionVariant",
    label: "Action variant",
    group: "action",
    kind: "choice",
    prop: "actionVariant",
    default: "soft",
    options: choices(buttonVariantOptions),
    control: "select",
    when: hasGeneratedAction,
  },
  {
    id: "actionColor",
    label: "Action colour",
    group: "action",
    kind: "choice",
    prop: "actionColor",
    default: "",
    options: choices(ACTION_COLOR_OPTIONS),
    control: "select",
    when: hasGeneratedAction,
  },
  {
    id: "actionSize",
    label: "Action size",
    group: "action",
    kind: "choice",
    prop: "actionSize",
    default: "",
    options: choices(ACTION_SIZE_OPTIONS),
    control: "select",
    when: hasGeneratedAction,
  },
  {
    id: "actionLeadingIcon",
    label: "Action leading icon",
    group: "action",
    kind: "choice",
    prop: "actionLeadingIcon",
    default: "",
    options: choices(ACTION_LEADING_ICON_OPTIONS),
    when: hasGeneratedAction,
  },
  {
    id: "actionLoading",
    label: "Action loading",
    group: "action",
    kind: "toggle",
    prop: "actionLoading",
    default: false,
    when: hasGeneratedAction,
  },
  {
    id: "actionDisabled",
    label: "Action disabled",
    group: "action",
    kind: "toggle",
    prop: "actionDisabled",
    default: false,
    when: hasGeneratedAction,
  },
  {
    id: "onAction",
    label: "Wire the press",
    group: "action",
    kind: "toggle",
    prop: "onAction",
    default: false,
    when: hasGeneratedAction,
    // A handler is not a literal, so it prints as the call site rather than as
    // `onAction={true}`; the plate counts presses so the reader can see the
    // button answer the keyboard as well as the pointer.
    emit: (value) => (value === true ? "onAction={handleAction}" : null),
  },
  {
    id: "customFooter",
    label: "Custom footer instead of the button",
    group: "action",
    kind: "toggle",
    prop: null,
    default: false,
  },

  // ── Layout ────────────────────────────────────────────────────────────────
  {
    id: "fullWidth",
    label: "Full width",
    group: "layout",
    kind: "toggle",
    prop: "fullWidth",
    default: false,
    when: showsCard,
  },
  {
    id: "fullHeight",
    label: "Full height",
    group: "layout",
    kind: "toggle",
    prop: "fullHeight",
    default: false,
  },

  // ── See-through fill ──────────────────────────────────────────────────────
  {
    id: "glassOpacity",
    label: "Glass opacity",
    group: "fill",
    kind: "choice",
    prop: "glassOpacity",
    default: "frosted",
    options: choices(glassOpacityOptions),
    when: showsGlass,
  },
  {
    id: "vibrancy",
    label: "Vibrancy",
    group: "fill",
    kind: "choice",
    prop: "vibrancy",
    default: "medium",
    options: choices(glassVibrancyOptions),
    when: showsGlass,
  },
  {
    id: "specularMode",
    label: "Specular",
    group: "fill",
    kind: "choice",
    prop: "specularMode",
    default: "",
    options: choices(SPECULAR_OPTIONS),
    control: "select",
    when: showsGlass,
  },
  {
    id: "transparency",
    label: "Transparency",
    group: "fill",
    kind: "choice",
    prop: "transparency",
    default: "",
    options: choices(TRANSPARENCY_OPTIONS),
    when: showsGlass,
  },

  // ── Deprecated, still read ────────────────────────────────────────────────
  {
    id: "textSize",
    label: "Text size",
    group: "legacy",
    kind: "choice",
    prop: "textSize",
    default: "",
    options: choices(TEXT_SIZE_OPTIONS),
    control: "select",
  },
  {
    id: "disableBorder",
    label: "Disable border",
    group: "legacy",
    kind: "toggle",
    prop: "disableBorder",
    default: false,
  },
  {
    id: "transparentBackground",
    label: "Transparent background",
    group: "legacy",
    kind: "toggle",
    prop: "transparentBackground",
    default: false,
  },

  // ── In the demo ───────────────────────────────────────────────────────────
  {
    id: "onGlass",
    label: "Sit it on a glass panel",
    group: "demo",
    kind: "toggle",
    prop: null,
    default: false,
  },
];

/** Fields that move the picture but must never reach the printed source. */
export const EMPTY_STATE_LEVER_IDS: readonly string[] = EMPTY_STATE_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/** Fields the printer renders by hand rather than as `name={value}`. */
export const EMPTY_STATE_EMITTED_IDS: readonly string[] = EMPTY_STATE_FIELDS.filter(
  (field) => (field as { emit?: unknown }).emit !== undefined,
).map((field) => field.id);

export const EMPTY_STATE_FIELD_IDS: readonly string[] = EMPTY_STATE_FIELDS.map(
  (field) => field.id,
);

export const EMPTY_STATE_CONFIG: PlaygroundConfig = {
  groups: [...EMPTY_STATE_GROUPS],
  fields: [...EMPTY_STATE_FIELDS],
  data: [
    {
      id: "footer",
      constName: "FOOTER_ACTIONS",
      prop: "actions",
      label: "The app's own footer",
      note: "written for this demo, not generated",
      when: customFooterOnOf,
      emit: "source",
      value: () => footerActions(),
      source: () =>
        [
          "[",
          '  <Button key="primary" size="sm" variant="solid" color="blue">',
          "    Import data",
          "  </Button>,",
          '  <Button key="secondary" size="sm" variant="ghost" color="neutral">',
          "    Read the guide",
          "  </Button>,",
          "]",
        ].join("\n"),
    },
  ],
} satisfies PlaygroundConfig;

export const EMPTY_STATE_FILENAME = "EmptyState.tsx";

const importsFor = (state: PlaygroundState): string[] =>
  customFooterOnOf(state) ? ["EmptyState", "Button"] : ["EmptyState"];

export function emptyStateCode({
  state,
  h,
}: PlaygroundCodeContext): string {
  return h.snippet({
    imports: importsFor(state),
    decls: defaultDeclarations(EMPTY_STATE_CONFIG, state, h),
    body: h.demo(h.element("EmptyState", printedAttributes(h), 2)),
  });
}

/*
 * Plain `props()`, on purpose. A hand-filtered field list would look equivalent —
 * same visible fields, same skips — but it is the argument that silences the data
 * sources: `props({ fields })` prints only those fields, so the hoisted
 * `const FOOTER_ACTIONS` would sit in the snippet with nothing mounting it. Left
 * to itself the printer also skips every field still on its default, hides the
 * ones whose `when` says no, and drops the levers, which have no `prop` to print.
 */
function printedAttributes(h: EmitHelpers): string[] {
  return h.props();
}
