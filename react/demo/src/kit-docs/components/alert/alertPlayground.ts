import {
  alertIconAlignOptions,
  alertIconSizeOptions,
  alertIntentOptions,
  alertVariantOptions,
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  panelCornerOptions,
  panelSpecularOptions,
  trueColorOptions,
} from "../../shared/options";
import { Button, type MultiToggleOption } from "@cjlapao/ui-kit";
import { defaultDeclarations } from "../../shared/playground";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
} from "../../shared/playground/schema";
import {
  FROM_INTENT,
  ICON_CUSTOM,
  ICON_NONE,
  UNCONTROLLED,
  UNSET,
  UNKNOWN_ICON_NAME,
  ICON_PLACEHOLDER,
  actionsOnOf,
  actionsRow,
  descriptionOf,
  iconOf,
  isGlassVariant,
} from "./alertFixture";

/**
 * The Alert playground: one field list that produces the controls column, the
 * stage's props and the source the Code view prints.
 *
 * The list is the component's prop list, with three deliberate exceptions, and
 * each one is here because the control is not a prop:
 *
 *   - `iconMode` + `iconName` are two controls for the single `icon` prop, which
 *     the type allows to be a registry name, a node, or `false`. A text box can
 *     say a name and a switch can say *none*, but neither can say *both*, so the
 *     pair is levers and `icon` is printed by one `emit`.
 *   - `longBody` stretches `description` with the demo's own copy. It is not a
 *     prop, and the line it produces is still `description="…"` — the full string
 *     the stage was handed, not a suggestion.
 *   - `openMode` is `open`, which has no default at all: unset means *the
 *     component owns its own visibility*. A segmented control cannot express
 *     "unset" as a value, so it spells it `uncontrolled` and prints nothing.
 *
 * Every other field's `default` is what `Alert` destructures, taken from
 * `react/src/components/Alert.tsx`: `intent = "neutral"`, `variant = "subtle"`,
 * `size = "md"`, `corner = DEFAULT_SURFACE_CORNER`, `iconAlign = "top"`,
 * `dismissible = false`, `dismissLabel = "Dismiss alert"`,
 * `glassOpacity = "frosted"`, `vibrancy = "medium"`, `specularMode = "none"`.
 * The four props with no default — `color`, `live`, `iconSize` and `open` — hold
 * a sentinel here and print nothing until the reader moves them, which is what
 * the component is handed when nothing is passed.
 */

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: typeof option.label === "string" ? option.label : String(option.value ?? ""),
  }));

// ── Groups and fields ────────────────────────────────────────────────────────

export const ALERT_GROUPS: PlaygroundGroup[] = [
  { id: "meaning", title: "Meaning", defaultOpen: true },
  { id: "surface", title: "Surface" },
  { id: "copy", title: "Copy" },
  { id: "icon", title: "Icon" },
  { id: "dismiss", title: "Dismiss" },
  { id: "glass", title: "Glass" },
  { id: "demo", title: "In the demo" },
];

export const ALERT_FIELDS: PlaygroundField[] = [
  // ── Meaning: what the callout is for ───────────────────────────────────────
  {
    id: "intent",
    label: "Intent",
    group: "meaning",
    kind: "choice",
    prop: "intent",
    default: "neutral",
    options: choices(alertIntentOptions),
  },
  {
    id: "color",
    label: "Tone override",
    group: "meaning",
    kind: "choice",
    prop: "color",
    default: FROM_INTENT,
    control: "select",
    options: [{ label: "From the intent", value: FROM_INTENT }, ...choices(trueColorOptions)],
  },
  {
    id: "live",
    label: "Announcement",
    group: "meaning",
    kind: "choice",
    prop: "live",
    default: UNSET,
    options: [
      { label: "From the intent", value: UNSET },
      { label: "Assertive", value: "assertive" },
      { label: "Polite", value: "polite" },
      { label: "Off", value: "off" },
    ],
  },

  // ── Surface ────────────────────────────────────────────────────────────────
  {
    id: "variant",
    label: "Variant",
    group: "surface",
    kind: "choice",
    prop: "variant",
    default: "subtle",
    options: choices(alertVariantOptions),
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
  {
    id: "corner",
    label: "Corner",
    group: "surface",
    kind: "choice",
    prop: "corner",
    default: "rounded-md",
    options: choices(panelCornerOptions),
  },

  // ── Copy ───────────────────────────────────────────────────────────────────
  {
    id: "title",
    label: "Title",
    group: "copy",
    kind: "text",
    prop: "title",
    default: "",
    placeholder: "Blank leaves the callout unnamed",
  },
  {
    id: "description",
    label: "Description",
    group: "copy",
    kind: "text",
    prop: "description",
    default: "",
    multiline: true,
    placeholder: "Blank prints no body at all",
    emit: (_value, state, h) => {
      const body = descriptionOf(state);
      return body === undefined ? null : `description=${h.lit(body)}`;
    },
  },
  {
    id: "longBody",
    label: "Long body",
    group: "copy",
    kind: "toggle",
    prop: null,
    default: false,
  },
  {
    id: "withActions",
    label: "Actions row",
    group: "copy",
    kind: "toggle",
    prop: null,
    default: false,
  },

  // ── Icon ───────────────────────────────────────────────────────────────────
  {
    id: "iconMode",
    label: "Icon",
    group: "icon",
    kind: "choice",
    prop: null,
    default: FROM_INTENT,
    options: [
      { label: "From the intent", value: FROM_INTENT },
      { label: "No icon", value: ICON_NONE },
      { label: "Custom name", value: ICON_CUSTOM },
    ],
    emit: (_value, state, h) => {
      const icon = iconOf(state);
      if (icon === undefined) return null;
      if (icon === false) return "icon={false}";
      return `icon=${h.lit(icon)}`;
    },
  },
  {
    id: "iconName",
    label: "Icon name",
    group: "icon",
    kind: "text",
    prop: null,
    default: "",
    placeholder: ICON_PLACEHOLDER,
    when: (state) => state.iconMode === ICON_CUSTOM,
  },
  {
    id: "iconSize",
    label: "Icon size",
    group: "icon",
    kind: "choice",
    prop: "iconSize",
    default: UNSET,
    options: choices(alertIconSizeOptions),
  },
  {
    id: "iconAlign",
    label: "Icon alignment",
    group: "icon",
    kind: "choice",
    prop: "iconAlign",
    default: "top",
    options: choices(alertIconAlignOptions),
  },

  // ── Dismiss ────────────────────────────────────────────────────────────────
  {
    id: "dismissible",
    label: "Dismissible",
    group: "dismiss",
    kind: "toggle",
    prop: "dismissible",
    default: false,
  },
  {
    id: "dismissLabel",
    label: "Dismiss label",
    group: "dismiss",
    kind: "text",
    prop: "dismissLabel",
    default: "Dismiss alert",
    when: (state) => state.dismissible === true,
  },
  {
    id: "openMode",
    label: "Visibility",
    group: "dismiss",
    kind: "choice",
    prop: "open",
    default: UNCONTROLLED,
    options: [
      { label: "Uncontrolled", value: UNCONTROLLED },
      { label: "Kept open", value: "kept" },
      { label: "Dismissed", value: "hidden" },
    ],
    emit: (value) =>
      value === UNCONTROLLED ? null : `open={${value === "kept" ? "true" : "false"}}`,
  },

  // ── Glass: only the two variants whose fill is see-through ─────────────────
  {
    id: "specularMode",
    label: "Specular",
    group: "glass",
    kind: "choice",
    prop: "specularMode",
    default: "none",
    options: choices(panelSpecularOptions),
    when: isGlassVariant,
  },
  {
    id: "vibrancy",
    label: "Vibrancy",
    group: "glass",
    kind: "choice",
    prop: "vibrancy",
    default: "medium",
    options: choices(glassVibrancyOptions),
    when: isGlassVariant,
  },
  {
    id: "glassOpacity",
    label: "Glass opacity",
    group: "glass",
    kind: "choice",
    prop: "glassOpacity",
    default: "frosted",
    options: choices(glassOpacityOptions),
    when: isGlassVariant,
  },

  // ── The stage's own frame ──────────────────────────────────────────────────
  {
    id: "onGlass",
    label: "On a glass panel",
    group: "demo",
    kind: "toggle",
    prop: null,
    default: false,
  },
];

export const ALERT_CONFIG: PlaygroundConfig = {
  groups: ALERT_GROUPS,
  fields: ALERT_FIELDS,
  data: [
    {
      id: "actions",
      constName: "ACTIONS",
      prop: "actions",
      label: "Actions row",
      note: "the demo's own buttons; the kit only places them",
      when: actionsOnOf,
      value: () => actionsRow(),
      emit: "source",
      source: (_state, h) => h.jsx(actionsRow(), { names: { Button } }),
    },
  ],
};

/** Dumped from the field list — never hand-written. */
export const ALERT_FIELD_IDS: readonly string[] = ALERT_FIELDS.map((field) => field.id);

/** Fields that shape the picture but are not attributes of their own. */
export const ALERT_LEVER_IDS: readonly string[] = ALERT_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/** Fields whose printed line comes from an `emit`, not from the prop mechanism. */
export const ALERT_EMITTED_IDS: readonly string[] = ALERT_FIELDS.filter(
  (field) => field.emit !== undefined,
).map((field) => field.id);

// ── The Code view ────────────────────────────────────────────────────────────

export const ALERT_FILENAME = "Alert.tsx";

/**
 * The printed `<Alert />`.
 *
 * `h.props()` is the whole list: a field on its documented default is absent, so
 * an untouched playground prints `<Alert />` — which is exactly the component the
 * stage is rendering. Three lines are composed rather than read off a prop, and
 * they are composed by the fixture's readers, the same functions the stage calls:
 * the `icon` the two icon controls add up to, the `description` with the long
 * body folded in, and `open` in its three states. The actions row is a data
 * source, hoisted as `const ACTIONS = …`, because a `ReactNode` prop has to be
 * shown as the markup it is.
 */
export const alertCode = ({ state, h }: PlaygroundCodeContext): string => {
  const attributes = h.props();
  const element = h.element("Alert", attributes, 2);
  const imports = ["Alert"];
  if (attributes.some((line) => line.startsWith("actions={"))) imports.push("Button");
  return h.snippet({
    imports,
    decls: defaultDeclarations(ALERT_CONFIG, state, h),
    body: h.demo(element),
  });
};

/** The name an unknown registry icon prints a chip for. Kept out of the UI text. */
export const UNKNOWN_ICON = UNKNOWN_ICON_NAME;
