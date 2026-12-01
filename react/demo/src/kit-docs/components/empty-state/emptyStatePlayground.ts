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
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundControlContext,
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
  plainSurfaceVariantOptions,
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
export const EMPTY_STATE_VARIANT_OPTIONS = plainSurfaceVariantOptions;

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

export const EMPTY_STATE_GROUPS = [
  { id: "surface", title: "Surface", defaultOpen: true },
  { id: "copy", title: "Copy", defaultOpen: true },
  { id: "action", title: "Action" },
  { id: "layout", title: "Layout" },
  { id: "fill", title: "See-through fill" },
  { id: "legacy", title: "Deprecated, still read" },
  { id: "demo", title: "In the demo" },
] as const;

export const EMPTY_STATE_FIELDS = [
  // ── Surface ───────────────────────────────────────────────────────────────
  {
    id: "variant",
    label: "Variant",
    group: "surface",
    kind: "choice",
    prop: "variant",
    default: "outlined",
    options: EMPTY_STATE_VARIANT_OPTIONS,
    control: "select",
  },
  {
    id: "tone",
    label: "Tone",
    group: "surface",
    kind: "choice",
    prop: "tone",
    default: "none",
    options: TONE_OPTIONS,
    control: "select",
  },
  {
    id: "color",
    label: "Colour alias",
    group: "surface",
    kind: "text",
    prop: "color",
    default: "",
    placeholder: "amber",
  },
  {
    id: "corner",
    label: "Corner",
    group: "surface",
    kind: "choice",
    prop: "corner",
    default: DEFAULT_SURFACE_CORNER,
    options: panelCornerOptions,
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
    options: panelPaddingOptions,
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
    options: controlSizeOptions,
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
    options: ICON_OPTIONS,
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
    options: ICON_SIZE_LADDER,
    control: "select",
  },
  {
    id: "iconColor",
    label: "Icon colour",
    group: "copy",
    kind: "choice",
    prop: "iconColor",
    default: "",
    options: ICON_COLOR_OPTIONS,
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
  },
  {
    id: "actionVariant",
    label: "Action variant",
    group: "action",
    kind: "choice",
    prop: "actionVariant",
    default: "soft",
    options: buttonVariantOptions,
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
    options: ACTION_COLOR_OPTIONS,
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
    options: ACTION_SIZE_OPTIONS,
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
    options: ACTION_LEADING_ICON_OPTIONS,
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
    options: glassOpacityOptions,
    when: showsGlass,
  },
  {
    id: "vibrancy",
    label: "Vibrancy",
    group: "fill",
    kind: "choice",
    prop: "vibrancy",
    default: "medium",
    options: glassVibrancyOptions,
    when: showsGlass,
  },
  {
    id: "specularMode",
    label: "Specular",
    group: "fill",
    kind: "choice",
    prop: "specularMode",
    default: "",
    options: SPECULAR_OPTIONS,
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
    options: TRANSPARENCY_OPTIONS,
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
    options: TEXT_SIZE_OPTIONS,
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
] as const;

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

export const EMPTY_STATE_CONFIG = {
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
    body: h.demo(h.element("EmptyState", printedAttributes(state, h), 2)),
  });
}

/** `props()` over the visible fields; the footer's own attribute comes from the data source. */
function printedAttributes(state: PlaygroundState, h: EmitHelpers): string[] {
  const visible = EMPTY_STATE_FIELDS.filter(
    (field) => field.prop !== null && (field.when ? field.when(state) : true),
  );
  return h.props({ fields: [...visible] });
}
