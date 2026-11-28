/**
 * The Detail Item Card playground's schema, and the demo the Code view prints.
 *
 * Twenty-one props, one of them required, and the interesting ones are the four
 * that decide whether the row is a control at all. Every `default` here is the
 * component's own — `variant` really is `"plain"`, `padding` really is `"sm"`,
 * `badgesAlignment` really is `"right"` — and the four props the component has
 * no default for (`glassOpacity`, `transparency`, `vibrancy`, `specularMode`) say
 * so with an explicit "leave it to the treatment" option rather than a value
 * invented to fill a select. Fields the component never names (`detail`,
 * `clickable`, `expansion`, `icon`, `badges`) carry `prop: null`, because they
 * drive the demo rather than the element: those are the ones the printer below
 * has to write out by hand.
 */
import {
  PLAIN_SURFACE_VARIANTS,
  SURFACE_CORNERS,
  SURFACE_PADDINGS,
} from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground";
import {
  BADGE_TEXTS,
  DETAIL_COPY,
  DETAIL_IMAGE,
  DESCRIPTION_DEFAULT,
  ICON_NAMES,
  SUBTITLE_DEFAULT,
  TONE_CONTROL,
  TITLE_DEFAULT,
} from "./detailItemCardFixture";

const str = (state: PlaygroundState, id: string, fallback: string) => {
  const value = state[id];
  return typeof value === "string" ? value : fallback;
};

/* ── the option lists, straight off the kit's own unions ───────────────────── */

/** The kit's own union — every container treatment plus `plain` — so a variant
 *  can never be invented here and quietly go missing from the picker. */
const VARIANT_LABELS: Record<string, string> = {
  "liquid-glass": "Liquid glass",
};

const variantLabel = (value: string): string =>
  VARIANT_LABELS[value] ?? value.replace(/-/g, " ").replace(/^./, (letter) => letter.toUpperCase());

const VARIANT_OPTIONS = PLAIN_SURFACE_VARIANTS.map((value) => ({
  label: variantLabel(value),
  value: value as string,
}));

export const DIC_VARIANTS: string[] = VARIANT_OPTIONS.map((option) => option.value);

const ALIGNMENT_OPTIONS = [
  { label: "Right", value: "right" },
  { label: "Bottom", value: "bottom" },
  { label: "Bottom end", value: "bottom-end" },
];

const ICON_OPTIONS = [
  ...ICON_NAMES.map((name) => ({ label: name, value: name })),
  { label: "No icon", value: "none" },
];

const EXPANSION_OPTIONS = [
  { label: "Uncontrolled", value: "uncontrolled" },
  { label: "Held open", value: "open" },
  { label: "Held shut", value: "closed" },
];

/** Both lists are the kit's own unions, so a value can never be invented here and
 *  quietly do nothing — which is what a hand-typed radius would have done. */
const CORNER_LABELS: Record<string, string> = {
  auto: "Theme",
  none: "Square",
  rounded: "Rounded",
  "rounded-sm": "Small",
  "rounded-md": "Medium",
  "rounded-lg": "Large",
  "rounded-xl": "Extra large",
};

const CORNER_OPTIONS = SURFACE_CORNERS.map((value) => ({
  label: CORNER_LABELS[value] ?? String(value),
  value: value as string,
}));

const PADDING_LABELS: Record<string, string> = {
  none: "None",
  xs: "Extra small",
  sm: "Small",
  md: "Medium",
  lg: "Large",
  xl: "Extra large",
};

const PADDING_OPTIONS = SURFACE_PADDINGS.map((value) => ({
  label: PADDING_LABELS[value] ?? String(value),
  value: value as string,
}));

const OPACITY_OPTIONS = [
  { label: "Frosted", value: "frosted" },
  { label: "Light", value: "light" },
  { label: "Clear", value: "clear" },
];

const VIBRANCY_OPTIONS = [
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

/** `undefined` is a real answer here, so it gets its own option. */
const SPECULAR_OPTIONS = [
  { label: "Let the treatment choose", value: "unset" },
  { label: "None", value: "none" },
  { label: "Classic", value: "classic" },
  { label: "Halo", value: "halo" },
];

const TRANSPARENCY_OPTIONS = [
  { label: "Let the treatment choose", value: "unset" },
  { label: "Opaque", value: "none" },
  { label: "Low", value: "low" },
  { label: "Medium", value: "medium" },
  { label: "High", value: "high" },
];

/** Anything but `plain` is a Panel, which is the only thing that reads surface. */
const CARDED = (state: PlaygroundState) => str(state, "variant", "plain") !== "plain";

const GLASSY_VARIANTS = ["glass", "liquid-glass", "default"];
const GLASSY = (state: PlaygroundState) =>
  CARDED(state) && GLASSY_VARIANTS.includes(str(state, "variant", "plain"));

const UNCONTROLLED = (state: PlaygroundState) =>
  str(state, "expansion", "uncontrolled") === "uncontrolled";

/* ── the fields ────────────────────────────────────────────────────────────── */

export const DIC_FIELDS: PlaygroundField[] = [
  {
    kind: "text",
    id: "title",
    label: "Title",
    group: "content",
    default: TITLE_DEFAULT,
    // Required, with no default of the component's own: a demo that leaves it out
    // is a demo that does not compile, off-default or not.
    alwaysEmit: true,
  },
  {
    kind: "text",
    id: "subtitle",
    label: "Subtitle",
    group: "content",
    default: SUBTITLE_DEFAULT,
  },
  {
    kind: "text",
    id: "description",
    label: "Description",
    group: "content",
    default: DESCRIPTION_DEFAULT,
  },
  {
    kind: "choice",
    id: "icon",
    label: "Icon",
    group: "content",
    default: "Container",
    options: ICON_OPTIONS,
    control: "select",
    prop: null,
    emit: (value) =>
      value === "none" ? null : `icon="${String(value)}"`,
  },
  {
    kind: "toggle",
    id: "badges",
    label: "Badges",
    group: "content",
    default: true,
    prop: null,
  },
  {
    kind: "choice",
    id: "badgesAlignment",
    label: "Badges alignment",
    group: "content",
    default: "right",
    docDefault: "right",
    options: ALIGNMENT_OPTIONS,
    control: "select",
  },
  {
    kind: "toggle",
    id: "detail",
    label: "Expandable detail",
    group: "behaviour",
    default: true,
    prop: null,
  },
  {
    kind: "choice",
    id: "expansion",
    label: "Who owns the detail",
    group: "behaviour",
    default: "uncontrolled",
    options: EXPANSION_OPTIONS,
    control: "select",
    prop: null,
  },
  {
    kind: "toggle",
    id: "defaultExpanded",
    label: "Start open",
    group: "behaviour",
    default: false,
    docDefault: false,
    when: UNCONTROLLED,
  },
  {
    kind: "toggle",
    id: "clickable",
    label: "Row is activatable",
    group: "behaviour",
    default: false,
    prop: null,
  },
  {
    kind: "toggle",
    id: "disabled",
    label: "Disabled",
    group: "behaviour",
    default: false,
    docDefault: false,
  },
  {
    kind: "choice",
    id: "variant",
    label: "Variant",
    group: "surface",
    default: "plain",
    docDefault: "plain",
    options: VARIANT_OPTIONS,
    control: "select",
  },
  {
    kind: "custom",
    id: "tone",
    label: "Tone",
    group: "surface",
    default: "none",
    docDefault: "none",
    render: TONE_CONTROL,
  },
  {
    kind: "choice",
    id: "corner",
    label: "Corner",
    group: "surface",
    default: "rounded-md",
    docDefault: "rounded-md",
    options: CORNER_OPTIONS,
    control: "select",
    when: CARDED,
  },
  {
    kind: "choice",
    id: "padding",
    label: "Padding",
    group: "surface",
    default: "sm",
    docDefault: "sm",
    options: PADDING_OPTIONS,
    control: "select",
    when: CARDED,
  },
  {
    kind: "choice",
    id: "glassOpacity",
    label: "Glass opacity",
    group: "surface",
    default: "frosted",
    options: OPACITY_OPTIONS,
    control: "segments",
    when: GLASSY,
  },
  {
    kind: "choice",
    id: "vibrancy",
    label: "Vibrancy",
    group: "surface",
    default: "medium",
    options: VIBRANCY_OPTIONS,
    control: "segments",
    when: GLASSY,
  },
  {
    kind: "choice",
    id: "specularMode",
    label: "Specular",
    group: "surface",
    default: "unset",
    options: SPECULAR_OPTIONS,
    control: "select",
    when: GLASSY,
    emit: (value) => (value === "unset" ? null : `specularMode="${String(value)}"`),
  },
  {
    kind: "choice",
    id: "transparency",
    label: "Transparency",
    group: "surface",
    default: "unset",
    options: TRANSPARENCY_OPTIONS,
    control: "select",
    emit: (value) => (value === "unset" ? null : `transparency="${String(value)}"`),
  },
  {
    kind: "toggle",
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    default: false,
    docDefault: false,
    when: CARDED,
  },
];

export const DIC_CONFIG: PlaygroundConfig = {
  groups: [
    { id: "content", title: "Content", defaultOpen: true },
    { id: "behaviour", title: "Behaviour", defaultOpen: true },
    { id: "surface", title: "Surface" },
  ],
  fields: DIC_FIELDS,
};

/* ── readers the stage, the emitter and the tests share ────────────────────── */

export function titleOf(state: PlaygroundState): string {
  return str(state, "title", TITLE_DEFAULT);
}

export function subtitleOf(state: PlaygroundState): string | undefined {
  const value = str(state, "subtitle", SUBTITLE_DEFAULT);
  return value === "" ? undefined : value;
}

export function descriptionOf(state: PlaygroundState): string | undefined {
  const value = str(state, "description", DESCRIPTION_DEFAULT);
  return value === "" ? undefined : value;
}

export function iconOf(state: PlaygroundState): string | undefined {
  const value = str(state, "icon", "Container");
  return value === "none" ? undefined : value;
}

export function expansionOf(state: PlaygroundState): "uncontrolled" | "open" | "closed" {
  const value = str(state, "expansion", "uncontrolled");
  return value === "open" || value === "closed" ? value : "uncontrolled";
}

export function expandedOf(state: PlaygroundState): boolean | undefined {
  const expansion = expansionOf(state);
  if (expansion === "open") return true;
  if (expansion === "closed") return false;
  return undefined;
}

export function hasDetail(state: PlaygroundState): boolean {
  return state.detail === true;
}

export function variantOf(state: PlaygroundState): string {
  return str(state, "variant", "plain");
}

/** The surface props only reach the component once a Panel exists to read them. */
export function surfacePropsOf(state: PlaygroundState): {
  corner?: string;
  padding?: string;
  glassOpacity?: string;
  vibrancy?: string;
  specularMode?: string;
  transparency?: string;
  raisedSurface?: boolean;
} {
  if (!CARDED(state)) return {};
  const corner = str(state, "corner", "rounded-md");
  const padding = str(state, "padding", "sm");
  const glassOpacity = GLASSY(state) ? str(state, "glassOpacity", "frosted") : undefined;
  const vibrancy = GLASSY(state) ? str(state, "vibrancy", "medium") : undefined;
  const specular = str(state, "specularMode", "unset");
  const transparency = str(state, "transparency", "unset");
  return {
    corner,
    padding,
    glassOpacity,
    vibrancy,
    specularMode: specular === "unset" ? undefined : specular,
    transparency: transparency === "unset" ? undefined : transparency,
    raisedSurface: state.raisedSurface === true ? true : undefined,
  };
}

/* ── the printed demo ──────────────────────────────────────────────────────── */

const REACT_IMPORT = `import { useState } from "react";`;

const BADGES_ATTRIBUTE = [
  "badges={",
  "  <>",
  `    <Pill tone="emerald" size="xs">${BADGE_TEXTS[0]}</Pill>`,
  `    <Pill tone="amber" size="xs">${BADGE_TEXTS[1]}</Pill>`,
  "  </>",
  "}",
].join("\n");

const DETAIL_CHILDREN = [
  "<p>",
  `  ${DETAIL_COPY}`,
  "</p>",
  '<p className="font-mono text-xs opacity-70">',
  `  ${DETAIL_IMAGE}`,
  "</p>",
].join("\n");

export function dicCode({ state, h }: PlaygroundCodeContext): string {
  const title = titleOf(state);
  const badges = state.badges === true;
  const clickable = state.clickable === true;
  const detail = hasDetail(state);
  const controlled = expansionOf(state) !== "uncontrolled";

  const attributes = h.props();
  if (badges) attributes.push(BADGES_ATTRIBUTE);
  if (!controlled && state.defaultExpanded === true) attributes.push("defaultExpanded");
  if (controlled) {
    // The knob says who owns the detail; the demo shows the pair that has to be
    // written together, because `expanded` without `onToggle` is a stuck card.
    attributes.push("expanded={expanded}");
    attributes.push("onToggle={(next) => setExpanded(next)}");
  }
  if (clickable) attributes.push(`onClick={() => setSelected("${title}")}`);

  const card = h.element("DetailItemCard", attributes, 2, detail ? DETAIL_CHILDREN : undefined);

  const lines = ["export default function ServiceRow() {"];
  if (clickable) lines.push("  const [selected, setSelected] = useState<string | null>(null);");
  if (controlled) lines.push("  const [expanded, setExpanded] = useState(true);");
  if (clickable || controlled) lines.push("");
  lines.push("  return (");
  lines.push("    // The list this row sits in is a plain div with a divider between its");
  lines.push("    // rows, so a stack of these is not a list to a screen reader either.");
  lines.push('    <div className="flex w-full flex-col gap-2">');
  lines.push(h.indent(card, 6));
  if (clickable) {
    lines.push('      {selected && <p className="text-xs opacity-70">Selected: {selected}</p>}');
  }
  lines.push("    </div>");
  lines.push("  );");
  lines.push("}");

  const imports = ["DetailItemCard", ...(badges ? ["Pill"] : [])];
  const decls = clickable || controlled ? [REACT_IMPORT, lines.join("\n")] : [lines.join("\n")];

  return h.snippet({ imports, decls, body: "" });
}

/** The line under the code view, in the component's own terms. */
export function hintFor(state: PlaygroundState): string {
  if (state.disabled === true && state.clickable === true)
    return "Disabled took the role, the tab stop and the key handler with it — aria-disabled is left on an element no keyboard can reach.";
  if (variantOf(state) === "plain" && CARDED(state) === false)
    return "Plain returns before Panel is ever rendered, so the corner, the padding and the glass trio are accepted and then dropped.";
  if (expansionOf(state) !== "uncontrolled")
    return "expanded is a boolean, so the card is controlled now: only your state opens it, and onToggle still reports what happened.";
  if (!hasDetail(state))
    return "No children, so no disclosure button is rendered — the row has nothing to open and says so by showing nothing.";
  if (state.clickable === true)
    return "The row is a role=button with a tab stop; Enter and Space fire it only while the row itself has focus.";
  return "The detail stays in the document while collapsed — inert, aria-hidden, and animating a grid row from 0fr to 1fr.";
}
