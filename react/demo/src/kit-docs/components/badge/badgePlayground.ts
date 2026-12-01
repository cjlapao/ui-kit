import { BADGE_VARIANTS, type MultiToggleOption } from "@cjlapao/ui-kit";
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
  DECORATIVE_OFF,
  DECORATIVE_ON,
  countValueOf,
  customContent,
  customOnOf,
} from "./badgeFixture";

/**
 * The Badge playground: one field list that produces the controls column, the
 * stage's props and the source the Code view prints.
 *
 * The list is the component's prop list, with three deliberate non-props:
 *
 *   - `withCustom` turns on the badge's own markup. `children` is a prop, but it
 *     is not a value a control can hold, so the switch is the lever and the
 *     content is a data source the stage mounts and the Code view prints.
 *   - `onGlass` is the stage's frame, which was a switch in the hand-written
 *     panel too. It changes what is behind the badge, never the badge.
 *   - `decorative` holds a sentinel for *unset*, which is a third behaviour
 *     rather than a value: the component writes `decorative ?? dot`, so passing
 *     nothing hides a dot and announces a count, while passing `false` announces
 *     a dot that has no text to announce.
 *
 * Every field's `default` is what `Badge` destructures, taken from
 * `react/src/components/Badge.tsx`: `dot = false`, `maxCount = 99`,
 * `showZero = false`, `tone = "neutral"`, `variant = "solid"`, `size = "sm"`,
 * `ring = true`, `pulse = false`. The four with no default — `count`, `label`,
 * `decorative` and `children` — start blank or sentinel and print nothing until
 * the reader moves them, which is exactly what the component is handed then.
 */

/** The shared lists are typed for `MultiToggle`; the engine wants both strings. */
const choices = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list.map((option) => ({
    ...option,
    value: String(option.value ?? ""),
    label: typeof option.label === "string" ? option.label : String(option.value ?? ""),
  }));

const badgeVariantOptions: PlaygroundOption[] = BADGE_VARIANTS.map((value) => ({
  label: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

// ── Groups and fields ────────────────────────────────────────────────────────

export const BADGE_GROUPS: PlaygroundGroup[] = [
  { id: "value", title: "What it shows", defaultOpen: true },
  { id: "shape", title: "Shape", defaultOpen: true },
  { id: "edge", title: "Ring & pulse" },
  { id: "naming", title: "Naming" },
  { id: "demo", title: "In the demo" },
];

export const BADGE_FIELDS: PlaygroundField[] = [
  // ── What it shows ──────────────────────────────────────────────────────────
  {
    id: "count",
    label: "Count",
    group: "value",
    kind: "text",
    prop: "count",
    default: "",
    placeholder: "Digits count, anything else is shown as written",
    // One box for a prop typed `number | string`, printed the way it was typed:
    // digits go out as a number so the overflow rule can compare them, and a
    // non-numeric entry keeps its quotes because that is the value the component
    // passes straight through.
    emit: (value, state, h) => {
      const typed = String(value ?? "").trim();
      if (typed === "") return null;
      return typeof countValueOf(state) === "number"
        ? `count={${typed}}`
        : `count=${h.lit(typed)}`;
    },
  },
  {
    id: "maxCount",
    label: "Max count",
    group: "value",
    kind: "number",
    prop: "maxCount",
    default: 99,
    min: 0,
    max: 999,
  },
  {
    id: "showZero",
    label: "Show zero",
    group: "value",
    kind: "toggle",
    prop: "showZero",
    default: false,
  },
  {
    id: "dot",
    label: "Dot",
    group: "value",
    kind: "toggle",
    prop: "dot",
    default: false,
  },

  // ── Shape ──────────────────────────────────────────────────────────────────
  {
    id: "variant",
    label: "Variant",
    group: "shape",
    kind: "choice",
    prop: "variant",
    default: "solid",
    options: badgeVariantOptions,
  },
  {
    id: "tone",
    label: "Tone",
    group: "shape",
    kind: "choice",
    prop: "tone",
    default: "neutral",
    control: "select",
    options: choices(trueColorOptions),
  },
  {
    id: "size",
    label: "Size",
    group: "shape",
    kind: "choice",
    prop: "size",
    default: "sm",
    control: "select",
    options: choices(controlSizeOptions),
  },

  // ── Ring & pulse ───────────────────────────────────────────────────────────
  {
    id: "ring",
    label: "Ring",
    group: "edge",
    kind: "toggle",
    prop: "ring",
    default: true,
  },
  {
    id: "pulse",
    label: "Pulse",
    group: "edge",
    kind: "toggle",
    prop: "pulse",
    default: false,
  },

  // ── Naming ─────────────────────────────────────────────────────────────────
  {
    id: "label",
    label: "Label",
    group: "naming",
    kind: "text",
    prop: "label",
    default: "",
    placeholder: "Blank leaves the badge to announce its own text",
  },
  {
    id: "decorative",
    label: "Announcement",
    group: "naming",
    kind: "choice",
    prop: "decorative",
    default: DECORATIVE_AUTO,
    options: [
      { label: "Let the dot decide", value: DECORATIVE_AUTO },
      { label: "Hidden", value: DECORATIVE_ON },
      { label: "Announced", value: DECORATIVE_OFF },
    ],
    emit: (value) => {
      const picked = String(value ?? DECORATIVE_AUTO);
      if (picked === DECORATIVE_ON) return "decorative={true}";
      if (picked === DECORATIVE_OFF) return "decorative={false}";
      return null;
    },
  },

  // ── The stage's own levers ─────────────────────────────────────────────────
  {
    id: "withCustom",
    label: "Custom content",
    group: "demo",
    kind: "toggle",
    prop: null,
    default: false,
  },
  {
    id: "onGlass",
    label: "On a glass panel",
    group: "demo",
    kind: "toggle",
    prop: null,
    default: false,
  },
];

export const BADGE_CONFIG: PlaygroundConfig = {
  groups: BADGE_GROUPS,
  fields: BADGE_FIELDS,
  data: [
    {
      id: "custom",
      constName: "CUSTOM_CONTENT",
      prop: null,
      label: "Custom content",
      note: "the demo's own markup; the badge only renders it",
      when: customOnOf,
      value: () => customContent(),
      emit: "source",
      source: (_state, h) => h.jsx(customContent()),
    },
  ],
};

// ── The Code view ────────────────────────────────────────────────────────────

export const BADGE_FILENAME = "Badge.tsx";

/**
 * The printed `<Badge />`.
 *
 * `h.props()` is the whole list, so a field sitting on its documented default is
 * absent: an untouched playground prints `<Badge />`, which is the empty pill the
 * stage is rendering. The custom markup is composed, not read off a prop — the
 * badge holds it as children, so the Code view prints the open and close tags the
 * reader is looking at rather than a `children=` attribute no one writes — and it
 * hoists its own `const`, because `prop: null` leaves it out of the default
 * declarations and a snippet that referenced an undeclared name would not run.
 */
export const badgeCode = ({ state, h }: PlaygroundCodeContext): string => {
  const attributes = h.props();
  const children = customOnOf(state) ? h.source("custom") : undefined;
  const element = h.element("Badge", attributes, 2, children);
  const decls = defaultDeclarations(BADGE_CONFIG, state, h);
  if (children !== undefined) decls.push(h.decl("custom"));
  return h.snippet({
    imports: ["Badge"],
    decls,
    body: h.demo(element),
  });
};

/** Dumped from the field list — never hand-written. */
export const BADGE_FIELD_IDS: readonly string[] = BADGE_FIELDS.map((field) => field.id);

/** Fields that shape the picture but are not attributes of their own. */
export const BADGE_LEVER_IDS: readonly string[] = BADGE_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

/** Fields whose printed line comes from an `emit`, not from the prop mechanism. */
export const BADGE_EMITTED_IDS: readonly string[] = BADGE_FIELDS.filter(
  (field) => field.emit !== undefined,
).map((field) => field.id);
