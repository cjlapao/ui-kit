import { createElement } from "react";
import { ColorSwatches, type SurfaceTone, type TrueColor } from "@cjlapao/ui-kit";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import {
  controlSizeOptions,
  panelCornerOptions,
  panelPaddingOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  CLICKABLE_AUTO,
  CLICKABLE_OPTIONS,
  CLICKABLE_YES,
  DESCRIPTION_TEXT,
  GLYPH_NAME,
  GLYPH_SOURCE,
  ICON_CUSTOM,
  ICON_NONE,
  ICON_OPTIONS,
  SUBTITLE_TEXT,
  TITLE_TEXT,
  UNSET,
  FIXTURE_NAMES,
  actionsOf,
  actionCountOf,
  iconChoiceOf,
  hueOf,
  isRichTitle,
  loadingOf,
  onClickOn,
  richTitleNode,
  showActionsOf,
} from "./actionPanelFixture";

/**
 * The Action Panel playground: one field list that produces the controls column,
 * the stage's props and the source the Code view prints.
 *
 * Three decisions are worth stating because they are what this page is for.
 *
 * The content props default to *absent* in the component, but a panel with
 * nothing in it teaches a reader nothing — so the three text fields open with
 * copy in them and carry `docDefault: ""`, which is the engine's way of saying
 * "print what the reader is looking at". Clear a box and its attribute leaves the
 * snippet with it, which is the claim the snippet test measures.
 *
 * `tone` and `accentColor` kept the swatch controls the hand-written column had,
 * as `custom` fields with an explicit `emit`: a blank swatch choice means the
 * prop is absent, and no `choice` option list can say that.
 *
 * The action column is not a prop you can type, so it is a data source: the two
 * buttons the stage mounts are the buttons the Code view prints, walked out of
 * the same element objects.
 */

// ── Option lists ─────────────────────────────────────────────────────────────

const options = (list: readonly { label?: string; value?: string | number }[]): PlaygroundOption[] =>
  list.map((option) => ({
    label: typeof option.label === "string" ? option.label : String(option.value ?? ""),
    value: String(option.value ?? ""),
  }));

// ── Groups and fields ────────────────────────────────────────────────────────

export const ACTION_PANEL_GROUPS: PlaygroundGroup[] = [
  { id: "surface", title: "Surface", defaultOpen: true },
  { id: "content", title: "Content", defaultOpen: true },
  { id: "actions", title: "Actions" },
  { id: "behaviour", title: "Behaviour" },
];

/** A hue control whose blank means the prop is absent. */
const hueField = (
  id: string,
  label: string,
  group: string,
  withNone: boolean,
): PlaygroundField => ({
  id,
  label,
  group,
  kind: "custom",
  prop: id,
  default: withNone ? "none" : UNSET,
  emit: (value) =>
    value === "" || value === "none" ? null : `${id}=${JSON.stringify(String(value))}`,
  render: ({ state, set }) =>
    withNone
      ? createElement(SurfaceToneSwatches, {
          value: String(state[id] ?? "none") as SurfaceTone,
          onSelect: (hue) => set(id, hue),
        })
      : createElement(ColorSwatches, {
          selectable: true,
          size: "sm",
          value: String(state[id] ?? "") as TrueColor,
          onSelect: (hue) => set(id, hue),
        }),
});

export const ACTION_PANEL_FIELDS: PlaygroundField[] = [
  /* ------------------------------------------------------------------ surface */
  {
    id: "variant",
    label: "Variant",
    group: "surface",
    kind: "choice",
    prop: "variant",
    default: "elevated",
    control: "select",
    options: options(surfaceVariantOptions),
  },
  hueField("tone", "Surface tone", "surface", true),
  hueField("accentColor", "Accent colour", "surface", false),
  {
    id: "corner",
    label: "Corners",
    group: "surface",
    kind: "choice",
    prop: "corner",
    default: "rounded-md",
    control: "select",
    options: options(panelCornerOptions),
  },
  {
    id: "padding",
    label: "Padding",
    group: "surface",
    kind: "choice",
    prop: "padding",
    default: "xs",
    options: options(panelPaddingOptions),
  },
  {
    id: "accent",
    label: "Accent edge",
    group: "surface",
    kind: "toggle",
    prop: "accent",
    default: true,
  },
  {
    id: "animateAccent",
    label: "Reveal the edge on hover",
    group: "surface",
    kind: "toggle",
    prop: "animateAccent",
    default: false,
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    kind: "toggle",
    prop: "raisedSurface",
    default: false,
  },
  /* ------------------------------------------------------------------ content */
  {
    id: "size",
    label: "Content size",
    group: "content",
    kind: "choice",
    prop: "size",
    default: "sm",
    options: options(controlSizeOptions),
  },
  {
    id: "iconSize",
    label: "Icon size",
    group: "content",
    kind: "choice",
    prop: "iconSize",
    default: "sm",
    options: options(controlSizeOptions),
  },
  {
    id: "icon",
    label: "Icon",
    group: "content",
    kind: "choice",
    prop: "icon",
    default: "Warning",
    /*
     * The kit's own default is no icon at all, so the field must not be treated as
     * sitting on its default: the stage opens with a Warning glyph, and a Code view
     * that omitted it would describe a different panel from the one on the plate.
     */
    docDefault: UNSET,
    options: options(ICON_OPTIONS),
    emit: (value, _state, h) => {
      const choice = String(value);
      if (choice === ICON_NONE) return null;
      if (choice === ICON_CUSTOM) return `icon={<${GLYPH_NAME} />}`;
      return `icon=${h.lit(choice)}`;
    },
  },
  {
    id: "richTitle",
    label: "Compose the title from nodes",
    group: "content",
    kind: "toggle",
    prop: null,
    default: true,
  },
  {
    id: "title",
    label: "Title",
    group: "content",
    kind: "text",
    prop: "title",
    default: TITLE_TEXT,
    docDefault: UNSET,
    placeholder: "Blank leaves the panel unlabelled",
    emit: (value, state, h) => {
      const typed = String(value);
      if (typed === "") return null;
      if (isRichTitle(state)) {
        const accent = hueOf(state, "accentColor") || "amber";
        return `title={${h.jsx(richTitleNode(accent), { names: FIXTURE_NAMES })}}`;
      }
      return `title=${h.lit(typed)}`;
    },
  },
  {
    id: "subtitle",
    label: "Subtitle",
    group: "content",
    kind: "text",
    prop: "subtitle",
    default: SUBTITLE_TEXT,
    docDefault: UNSET,
    placeholder: "Blank removes the second line",
  },
  {
    id: "description",
    label: "Description",
    group: "content",
    kind: "text",
    prop: "description",
    default: DESCRIPTION_TEXT,
    docDefault: UNSET,
    placeholder: "Blank removes the third line",
  },
  /* ------------------------------------------------------------------ actions */
  {
    id: "showActions",
    label: "Show the action column",
    group: "actions",
    kind: "toggle",
    prop: null,
    default: true,
  },
  {
    id: "actionCount",
    label: "Action count",
    group: "actions",
    kind: "choice",
    prop: null,
    default: "2",
    options: [
      { label: "One", value: "1" },
      { label: "Two", value: "2" },
      { label: "Three", value: "3" },
    ],
    when: (state: PlaygroundState) => showActionsOf(state),
  },
  {
    id: "actionLayout",
    label: "Action layout",
    group: "actions",
    kind: "choice",
    prop: "actionLayout",
    default: "inline",
    options: [
      { label: "Inline", value: "inline" },
      { label: "Stacked", value: "stacked" },
    ],
  },
  /* ---------------------------------------------------------------- behaviour */
  {
    id: "onClick",
    label: "Give the panel a click handler",
    group: "behaviour",
    kind: "toggle",
    prop: null,
    default: false,
  },
  {
    id: "clickable",
    label: "Clickable",
    group: "behaviour",
    kind: "choice",
    prop: "clickable",
    default: CLICKABLE_AUTO,
    options: options(CLICKABLE_OPTIONS),
    emit: (value) => {
      const choice = String(value);
      if (choice === CLICKABLE_AUTO) return null;
      return choice === CLICKABLE_YES ? "clickable" : "clickable={false}";
    },
  },
  {
    id: "disabled",
    label: "Disabled",
    group: "behaviour",
    kind: "toggle",
    prop: "disabled",
    default: false,
  },
  {
    id: "loading",
    label: "Loading",
    group: "behaviour",
    kind: "toggle",
    prop: "loading",
    default: false,
  },
  {
    id: "skeletonLines",
    label: "Skeleton lines",
    group: "behaviour",
    kind: "number",
    prop: "skeletonLines",
    default: 3,
    min: 1,
    max: 8,
    when: (state: PlaygroundState) => loadingOf(state),
  },
];

export const ACTION_PANEL_CONFIG: PlaygroundConfig = {
  groups: ACTION_PANEL_GROUPS,
  fields: ACTION_PANEL_FIELDS,
  data: [
    {
      id: "actions",
      constName: "panelActions",
      prop: "actions",
      label: "Your controls",
      note: "written for this demo, not generated",
      when: (state) => showActionsOf(state),
      value: (state) => actionsOf(state),
      emit: "source",
      source: (state, h) => h.jsx(actionsOf(state), { names: FIXTURE_NAMES }),
    },
  ],
};

/** Dumped from the field list — never hand-written. */
export const ACTION_PANEL_FIELD_IDS: readonly string[] = ACTION_PANEL_FIELDS.map(
  (field) => field.id,
);

/** Fields that shape the picture but are not attributes of their own. */
export const ACTION_PANEL_LEVER_IDS: readonly string[] = ACTION_PANEL_FIELDS.filter(
  (field) => field.prop === null,
).map((field) => field.id);

// ── The Code view ────────────────────────────────────────────────────────────

export const ACTION_PANEL_FILENAME = "ActionPanel.tsx";

/**
 * The printed `<ActionPanel />`.
 *
 * The engine's own attribute list does the ordinary work: a field sitting on its
 * documented default is absent, and the action column arrives as the reference
 * the data source declares. What the page adds is the handler — an activation
 * needs somewhere to go, so the demo owns a counter and the snippet says so
 * rather than printing a bare `onClick` that points at nothing.
 */
export const actionPanelCode = ({ state, h }: PlaygroundCodeContext): string => {
  const attributes = h.props();
  const decls: string[] = [];
  const imports = ["ActionPanel"];

  if (showActionsOf(state)) {
    decls.push(h.decl("actions"));
    imports.push("Button");
    if (actionCountOf(state) >= 3) imports.push("IconButton");
  }
  if (iconChoiceOf(state) === ICON_CUSTOM) {
    decls.push(h.const(GLYPH_NAME, { source: GLYPH_SOURCE }));
  }
  if (isRichTitle(state) && String(state.title ?? "") !== "") {
    imports.push("Badge");
  }

  const clicked = onClickOn(state);
  if (clicked) {
    attributes.push("onClick={activate}");
    /*
     * `h.snippet` writes every name it is handed into one kit import, so the hook
     * this demo needs is imported where it actually lives rather than added to
     * that list — a snippet that imported `useState` from the kit would be a
     * snippet that does not run.
     */
    decls.unshift(`import { useState } from "react";`);
  }

  const element = h.element("ActionPanel", attributes, 2);
  const body = clicked
    ? [
        "export default function Demo() {",
        "  const [activations, setActivations] = useState(0);",
        "  const activate = () => setActivations((count) => count + 1);",
        "  return (",
        h.indent(element, 2),
        "  );",
        "}",
      ].join("\n")
    : h.demo(element);

  return h.snippet({ imports, decls, body });
};
