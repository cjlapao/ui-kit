import { BADGE_VARIANTS, BUTTON_VARIANTS, type MultiToggleOption } from "@cjlapao/ui-kit";
import { controlSizeOptions, trueColorOptions } from "../../shared/options";
import { defaultDeclarations } from "../../shared/playground";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
} from "../../shared/playground/schema";
import {
  DECORATIVE_AUTO,
  DECORATIVE_ON,
  DECORATIVE_OFF,
  badgePropsEntriesOf,
  customBadge,
  customOnOf,
  hasBadgeProps,
} from "./badgeIconFixture";

/**
 * The Badge Icon playground: one field list that produces the controls column,
 * the stage's props and the source the Code view prints.
 *
 * `BadgeIcon` is two components wearing one name — an `IconButton` with a `Badge`
 * pinned at a corner — so the list is its own six props plus the button props the
 * reader can actually see working, and three things that are not props at all:
 *
 *   - `withCustom` turns on the badge markup the demo writes itself. It is the
 *     `badgeContent` prop, but a React node is not a value a control can hold, so
 *     the switch is the lever and the node is a data source the stage mounts and
 *     the Code view prints.
 *   - the five `badgeProps` members are levers too. `badgeProps` is one object
 *     with five members; five controls printing five attributes would describe a
 *     prop that does not exist, so they compose into one printed object.
 *   - `badgeDecorative` holds a sentinel for *unset*. `Badge` settles
 *     `decorative ?? dot` before it looks at a label, so leaving it alone hides a
 *     dot that the reader may have given a name.
 *
 * Every field's `default` is what the components destructure. `BadgeIcon` itself
 * defaults `badgeDot = false`, `badgePosition = "top-end"` and `fullWidth = false`
 * (`react/src/components/BadgeIcon.tsx:68-73`); it passes `accent={true}` to the
 * button ahead of the spread, so `accent` defaults to true here while `IconButton`
 * alone defaults it false (`react/src/components/IconButton.tsx:111`); `Badge`
 * behind `badgeProps` defaults `tone = "neutral"`, `variant = "solid"` and
 * `maxCount = 99`. The props with no default — `icon`, `badgeCount`, `srLabel`,
 * `tooltip`, `iconColor` — start blank or zero and print nothing until the reader
 * moves them.
 */

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: typeof option.label === "string" ? option.label : String(option.value ?? ""),
  }));

const titleCase = (list: readonly string[]): PlaygroundOption[] =>
  list.map((value) => ({
    label: value.charAt(0).toUpperCase() + value.slice(1),
    value,
  }));

const POSITION_OPTIONS: PlaygroundOption[] = [
  { label: "Top start", value: "top-start" },
  { label: "Top end", value: "top-end" },
  { label: "Bottom start", value: "bottom-start" },
  { label: "Bottom end", value: "bottom-end" },
];

// The four corners of `POSITION_CLASSES`, and the only values that position
// anything: an unlisted one is typed out of existence, but the map lookup has no
// fallback, so the overlay would keep `absolute` with no offsets at all.
const ROUNDED_OPTIONS: PlaygroundOption[] = titleCase(["md", "lg", "xl", "full"]);

// ── Groups and fields ────────────────────────────────────────────────────────

export const BADGE_ICON_GROUPS: PlaygroundGroup[] = [
  { id: "button", title: "The button", defaultOpen: true },
  { id: "badge", title: "The badge", defaultOpen: true },
  { id: "vocabulary", title: "Badge vocabulary" },
  { id: "naming", title: "Naming" },
  { id: "demo", title: "In the demo" },
];

export const BADGE_ICON_FIELDS: PlaygroundField[] = [
  // ── The button ─────────────────────────────────────────────────────────────
  {
    id: "icon",
    label: "Icon",
    group: "button",
    kind: "text",
    prop: "icon",
    default: "Notification",
    // `icon` is required and has no default, so the box cannot open empty: the
    // document default is recorded as *nothing*, which keeps the line printed
    // from the first render instead of promising a button with no glyph.
    docDefault: "",
    placeholder: "A registry name, or blank for no glyph",
  },
  {
    id: "variant",
    label: "Variant",
    group: "button",
    kind: "choice",
    prop: "variant",
    default: "icon",
    control: "select",
    options: titleCase(BUTTON_VARIANTS),
  },
  {
    id: "color",
    label: "Colour",
    group: "button",
    kind: "choice",
    prop: "color",
    default: "blue",
    control: "select",
    options: choices(trueColorOptions),
  },
  {
    id: "size",
    label: "Size",
    group: "button",
    kind: "choice",
    prop: "size",
    default: "md",
    control: "select",
    options: choices(controlSizeOptions),
  },
  {
    id: "rounded",
    label: "Button corner",
    group: "button",
    kind: "choice",
    prop: "rounded",
    default: "full",
    options: ROUNDED_OPTIONS,
  },
  {
    id: "accent",
    label: "Accent ring",
    group: "button",
    kind: "toggle",
    prop: "accent",
    // True here, false on `IconButton`: the wrapper writes `accent={true}` ahead
    // of the spread, so it is on unless the caller says otherwise.
    default: true,
  },
  {
    id: "active",
    label: "Active",
    group: "button",
    kind: "toggle",
    prop: "active",
    default: false,
  },
  {
    id: "loading",
    label: "Loading",
    group: "button",
    kind: "toggle",
    prop: "loading",
    default: false,
  },
  {
    id: "iconColor",
    label: "Icon tint",
    group: "button",
    kind: "text",
    prop: "iconColor",
    default: "",
    placeholder: "Blank lets the glyph inherit the button text colour",
  },

  // ── The badge ──────────────────────────────────────────────────────────────
  {
    id: "badgeCount",
    label: "Count",
    group: "badge",
    kind: "number",
    prop: "badgeCount",
    // Zero is the honest opening value: `shouldRenderBadge` only paints a number
    // badge for a number that is not zero, so an untouched playground shows a
    // bare button and prints a snippet with no count in it.
    default: 0,
    min: 0,
    max: 999,
  },
  {
    id: "badgeDot",
    label: "Dot",
    group: "badge",
    kind: "toggle",
    prop: "badgeDot",
    default: false,
  },
  {
    id: "badgePosition",
    label: "Badge corner",
    group: "badge",
    kind: "choice",
    prop: "badgePosition",
    default: "top-end",
    options: POSITION_OPTIONS,
  },
  {
    id: "fullWidth",
    label: "Full width",
    group: "badge",
    kind: "toggle",
    prop: "fullWidth",
    default: false,
  },

  // ── Badge vocabulary ───────────────────────────────────────────────────────
  {
    id: "badgeTone",
    label: "Badge tone",
    group: "vocabulary",
    kind: "choice",
    prop: null,
    default: "neutral",
    control: "select",
    options: choices(trueColorOptions),
  },
  {
    id: "badgeVariant",
    label: "Badge style",
    group: "vocabulary",
    kind: "choice",
    prop: null,
    default: "solid",
    options: titleCase(BADGE_VARIANTS),
  },
  {
    id: "badgeMaxCount",
    label: "Overflow cap",
    group: "vocabulary",
    kind: "number",
    prop: null,
    default: 99,
    min: 0,
    max: 999,
  },
  {
    id: "badgeLabel",
    label: "Badge label",
    group: "vocabulary",
    kind: "text",
    prop: null,
    default: "",
    placeholder: "Blank lets the badge announce its own digits",
  },
  {
    id: "badgeDecorative",
    label: "Badge announcement",
    group: "vocabulary",
    kind: "choice",
    prop: null,
    default: DECORATIVE_AUTO,
    options: [
      { label: "Let the badge decide", value: DECORATIVE_AUTO },
      { label: "Hidden", value: DECORATIVE_ON },
      { label: "Announced", value: DECORATIVE_OFF },
    ],
  },

  // ── Naming ─────────────────────────────────────────────────────────────────
  {
    id: "srLabel",
    label: "Spoken name",
    group: "naming",
    kind: "text",
    prop: "srLabel",
    default: "",
    placeholder: "Blank leaves the button named Icon button",
  },
  {
    id: "tooltip",
    label: "Tooltip",
    group: "naming",
    kind: "text",
    prop: "tooltip",
    default: "",
    placeholder: "Blank leaves only the native title",
  },

  // ── The stage's own lever ──────────────────────────────────────────────────
  {
    id: "withCustom",
    label: "Custom badge node",
    group: "demo",
    kind: "toggle",
    prop: null,
    default: false,
  },
];

export const BADGE_ICON_CONFIG: PlaygroundConfig = {
  groups: BADGE_ICON_GROUPS,
  fields: BADGE_ICON_FIELDS,
  data: [
    {
      id: "custom",
      constName: "CUSTOM_BADGE",
      prop: "badgeContent",
      label: "The demo's own badge",
      note: "markup this page writes, not something the kit produces",
      when: customOnOf,
      value: () => customBadge(),
      emit: "source",
      source: (_state, h) => h.jsx(customBadge()),
    },
  ],
};

// ── The Code view ────────────────────────────────────────────────────────────

export const BADGE_ICON_FILENAME = "BadgeIcon.tsx";

/**
 * The printed `<BadgeIcon />`.
 *
 * `h.props()` prints the fields that are props of their own, skipping anything
 * sitting on its documented default, so an untouched playground prints the
 * required `icon` and nothing else — which is the bare button on the plate.
 * `badgeProps` is composed rather than read off one field: five levers owe the
 * reader one object, and an object with a member nobody moved would describe a
 * badge that is not pinned to the button. The custom node is a data source, so it
 * prints as `badgeContent={CUSTOM_BADGE}` with its declaration hoisted above.
 */
export const badgeIconCode = ({ state, h }: PlaygroundCodeContext): string => {
  const attributes = h.props();
  if (hasBadgeProps(state)) {
    attributes.push(`badgeProps={{ ${badgePropsEntriesOf(state).join(", ")} }}`);
  }
  const element = h.element("BadgeIcon", attributes, 2);
  const decls = defaultDeclarations(BADGE_ICON_CONFIG, state, h);
  return h.snippet({
    imports: ["BadgeIcon"],
    decls,
    body: h.demo(element),
  });
};

/** Dumped from the field list — never hand-written. */
export const BADGE_ICON_FIELD_IDS: readonly string[] = BADGE_ICON_FIELDS.map(
  (field) => field.id,
);

/** Fields that shape the picture but are not attributes of their own. */
export const BADGE_ICON_LEVER_IDS: readonly string[] = BADGE_ICON_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/** Fields whose printed line comes from an `emit`, not from the prop mechanism. */
export const BADGE_ICON_EMITTED_IDS: readonly string[] = BADGE_ICON_FIELDS.filter(
  (field) => field.emit !== undefined,
).map((field) => field.id);
