import { createElement } from "react";
import { ColorSwatches } from "@cjlapao/ui-kit";
import type { TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundGroup,
  PlaygroundField,
} from "../../shared/playground/schema";
import {
  glassOpacityOptions,
  glassVibrancyOptions,
  panelSpecularOptions,
  tabsJustifyOptions,
  tabsOrientationOptions,
  tabsRadiusOptions,
  tabsSizeOptions,
  tabsVariantOptions,
  surfaceVariantOptions,
  panelCornerOptions,
  panelPaddingOptions,
  trueColorOptions,
} from "../../shared/options";
import { overflowMenuOf } from "./tabsOverflowMenu";
import { FIXTURE_NAMES, TAB_IDS, tabsOf } from "./tabsFixture";
import {
  ACTIONS_COLOR_OPTIONS,
  ACTION_OPTIONS,
  DISABLED_OPTIONS,
  MODE_OPTIONS,
  initialTabId,
  isControlled,
  showsDefaultValue,
  showsGlass,
  showsOnChange,
  showsUnderlineContainer,
  showsValue,
  str,
  tabOptions,
  tabOptionsOrNone,
} from "./tabsStage";

/**
 * Tabs on the schema engine: one list of entries that produces the controls
 * column, the values the stage renders and the source the Code view prints.
 *
 * Two things make this page need more than the default one-element emission, and
 * both are the component’s own shape rather than a flourish:
 *
 *   • `items` is the content *and* a prop. It is declared once as a data source
 *     (`tabsFixture.tsx`), so the array printed in the Code view is the array the
 *     bar mounts — same object, same render, one builder.
 *   • A controlled `Tabs` cannot be pasted as a bare element: `value` needs
 *     somewhere to come from. So the page passes its own `code` and prints the
 *     `useState` line the pattern requires, which is also why `value` prints as
 *     `value={active}` rather than as the string the picker is holding.
 *
 * `fields` below is print order: the attributes come out in this sequence, which
 * follows the order the props are declared in `TabsProps`
 * (`react/src/components/Tabs.tsx:74-116`) as far as a playground can — the
 * chrome-only levers (`prop: null`, `emit: () => null`) print nothing at all, so
 * they sit at the end where the reader finds the knobs without meeting them
 * twice. The API table in `TabsPage.tsx` keeps the source’s declaration order
 * independently; the two lists are checked against each other by
 * `tabsSnippet.test.ts`.
 */

const swatches = (value: string, onSelect: (next: string) => void) =>
  createElement(ColorSwatches, {
    selectable: true,
    size: "sm",
    defaultExpanded: true,
    value: value as TrueColor,
    onSelect: (next: TrueColor) => onSelect(next),
  });



export const TABS_GROUPS: PlaygroundGroup[] = [
  { id: "bar", title: "The bar", defaultOpen: true },
  { id: "overflowMenu", title: "Overflow menu", defaultOpen: true },
  { id: "selection", title: "Who owns the selection", defaultOpen: true },
  { id: "content", title: "Tab content" },
  { id: "glass", title: "Glass" },
  { id: "hooks", title: "Ids & class hooks" },
];

export const tabsData: PlaygroundDataSource[] = [
  {
    id: "items",
    constName: "TAB_ITEMS",
    prop: "items",
    label: "Four tabs, built from the Content knobs",
    note: "keys a knob turns off are left undefined, so they vanish from this array as they vanish from the bar",
    emit: "source",
    value: (state) => tabsOf(state),
    source: (state, h) => h.jsx(tabsOf(state), { names: FIXTURE_NAMES }),
  },
];

const defaultOption = { label: "Menu default", value: "__default" };
const toneOptions = [defaultOption, { label: "None", value: "none" }, ...trueColorOptions];
const menuChoices: Array<{ id: string; label: string; options: Array<{ label: string; value: string }> }> = [
  { id: "menuVariant", label: "Menu variant", options: surfaceVariantOptions },
  { id: "menuTone", label: "Menu tone", options: toneOptions.slice(1) },
  { id: "menuCorner", label: "Menu corner", options: panelCornerOptions },
  { id: "menuPadding", label: "Menu padding", options: panelPaddingOptions },
  { id: "menuTransparency", label: "Menu transparency", options: ["none", "low", "medium", "high"].map(value => ({ label: value, value })) },
  { id: "menuGlassOpacity", label: "Glass opacity", options: glassOpacityOptions },
  { id: "menuVibrancy", label: "Glass vibrancy", options: glassVibrancyOptions },
  { id: "menuSpecularMode", label: "Specular highlight", options: panelSpecularOptions },
  { id: "menuPlacement", label: "Menu placement", options: ["bottom", "top", "left", "right"].map(value => ({ label: value, value })) },
  { id: "menuAlign", label: "Menu alignment", options: ["grow", "start", "end"].map(value => ({ label: value, value })) },
  { id: "itemTone", label: "Item tone", options: toneOptions.slice(1) },
  { id: "itemPadding", label: "Item padding", options: panelPaddingOptions },
  { id: "itemCorner", label: "Item corner", options: panelCornerOptions },
];

const menuFields: PlaygroundField[] = menuChoices.map(({ id, label, options }, index) => ({
  id, label, group: "overflowMenu", kind: "choice", default: "__default", control: "select",
  options: [defaultOption, ...options],
  when: state => str(state, "overflow", "scroll") === "menu" && str(state, "orientation", "horizontal") === "horizontal",
  prop: index === 0 ? "overflowMenuProps" : null,
  emit: index === 0 ? (_value, state, h) => {
    const menu = overflowMenuOf(state);
    return menu ? `overflowMenuProps={${h.lit(menu)}}` : null;
  } : () => null,
}));
const menuSizingFields: PlaygroundField[] = [
  ...[
    { id: "menuWidth", label: "Minimum menu width (px; 0 = default)" },
    { id: "menuMaxWidth", label: "Maximum menu width (px; 0 = default)" },
    { id: "menuMaxHeight", label: "Maximum menu height (px; 0 = default)" },
  ].map(({ id, label }): PlaygroundField => ({
    id, label, group: "overflowMenu", kind: "number", default: 0, min: 0, max: 1000, step: 10,
    prop: null, when: state => str(state, "overflow", "scroll") === "menu" && str(state, "orientation", "horizontal") === "horizontal",
  })),
  { id: "washSelected", label: "Highlight selected menu item", group: "overflowMenu", kind: "toggle", default: false, prop: null,
    when: state => str(state, "overflow", "scroll") === "menu" && str(state, "orientation", "horizontal") === "horizontal" },
];

export const tabsConfig: PlaygroundConfig = {
  groups: TABS_GROUPS,
  data: tabsData,
  fields: [
    // ── The bar ──────────────────────────────────────────────────────────────
    {
      id: "overflow",
      label: "Overflow behavior",
      group: "bar",
      kind: "choice",
      prop: "overflow",
      default: "scroll",
      options: [{ label: "Scroll", value: "scroll" }, { label: "Responsive menu", value: "menu" }],
      control: "segments",
      when: (state) => str(state, "orientation", "horizontal") === "horizontal",
    },
    {
      id: "previewWidth",
      label: "Preview width (px)",
      group: "bar",
      kind: "number",
      prop: null,
      default: 380,
      min: 160,
      max: 1000,
      step: 20,
      when: (state) => str(state, "overflow", "scroll") === "menu" && str(state, "orientation", "horizontal") === "horizontal",
      emit: () => null,
    },
    {
      id: "variant",
      label: "Variant",
      group: "bar",
      kind: "choice",
      prop: "variant",
      default: "underline",
      options: tabsVariantOptions,
      control: "select",
    },
    {
      id: "size",
      label: "Size",
      group: "bar",
      kind: "choice",
      prop: "size",
      default: "md",
      options: tabsSizeOptions,
      control: "segments",
    },
    {
      id: "color",
      label: "Tone — the accent the text, the ring and the actions are painted in",
      group: "bar",
      kind: "custom",
      prop: "color",
      default: "blue",
      render: ({ state, set }) =>
        swatches(String(state.color ?? "blue"), (next) => set("color", next)),
      // A `custom` control prints nothing until it says so, and the rule it says
      // it with is the page’s own: the component’s default stays unprinted.
      emit: (value, _state, h) =>
        String(value) === "blue" ? null : `color=${h.lit(value)}`,
    },
    {
      id: "orientation",
      label: "Orientation",
      group: "bar",
      kind: "choice",
      prop: "orientation",
      default: "horizontal",
      options: tabsOrientationOptions,
      control: "segments",
    },
    {
      id: "justify",
      label: "Justify — how a horizontal bar distributes its tabs",
      group: "bar",
      kind: "choice",
      prop: "justify",
      default: "start",
      options: tabsJustifyOptions,
      control: "segments",
      // `justify` is only ever read on the horizontal branch (:532-536).
      when: (state) => str(state, "orientation", "horizontal") === "horizontal",
    },
    {
      id: "fullWidth",
      label: "Full width — every tab takes an equal share",
      group: "bar",
      kind: "toggle",
      prop: "fullWidth",
      default: false,
    },
    {
      id: "showDividers",
      label: "Dividers — a hairline between the tabs",
      group: "bar",
      kind: "toggle",
      prop: "showDividers",
      default: false,
      // Painted for two variants out of seven (:527-528); offering it elsewhere
      // would be a switch that does nothing.
      when: (state) =>
        ["underline", "minimal"].includes(str(state, "variant", "underline")),
    },
    {
      id: "hideUnderlineContainer",
      label: "Hide the underline’s baseline",
      group: "bar",
      kind: "toggle",
      prop: "hideUnderlineContainer",
      default: false,
      // Only the default variant has a container to withdraw, and a supplied
      // `containerClassName` replaces the variant’s whole container (:543-544).
      when: showsUnderlineContainer,
    },

    ...menuFields,
    ...menuSizingFields,

    // ── Who owns the selection ───────────────────────────────────────────────
    {
      id: "mode",
      label: "Who owns the selected tab",
      group: "selection",
      kind: "choice",
      prop: null,
      default: "uncontrolled",
      options: MODE_OPTIONS,
      control: "segments",
      emit: () => null,
    },
    {
      id: "value",
      label: "Selected tab — the id passed back as value",
      group: "selection",
      kind: "choice",
      prop: "value",
      default: TAB_IDS[0],
      options: tabOptions(),
      control: "segments",
      when: showsValue,
      // A controlled bar reads its index from the reader’s state, so the line
      // that says which tab is selected is the `useState` below, not a string.
      emit: () => "value={active}",
    },
    {
      id: "defaultValue",
      label: "Start on — where the uncontrolled bar opens",
      group: "selection",
      kind: "choice",
      prop: "defaultValue",
      default: "",
      options: tabOptionsOrNone(),
      control: "segments",
      when: showsDefaultValue,
      // An empty pick is “no defaultValue at all”, which is what the component
      // expects the reader to leave out (:392-394).
      emit: (value, _state, h) =>
        String(value ?? "").length === 0 ? null : `defaultValue=${h.lit(value)}`,
    },
    {
      id: "onChange",
      label: "Report the selection — the snippet wires onChange to that state",
      group: "selection",
      kind: "toggle",
      prop: "onChange",
      default: true,
      // In uncontrolled mode the bar keeps its own index and the callback is
      // pure bookkeeping, so the snippet stays a bare element; a controlled one
      // is the case where a missing handler means the bar cannot move.
      when: showsOnChange,
      emit: (value) =>
        value === true ? "onChange={(id) => setActive(id)}" : null,
    },
    {
      id: "allowReselect",
      label: "allowReselect — re-clicking the selected tab reports again",
      group: "selection",
      kind: "toggle",
      prop: "allowReselect",
      default: false,
    },

    // ── Tab content (chrome only: they edit the fixture, not the props) ──────
    {
      id: "withIcons",
      label: "Icons on every tab",
      group: "content",
      kind: "toggle",
      prop: null,
      default: true,
      emit: () => null,
    },
    {
      id: "withDescriptions",
      label: "Descriptions — a second line inside each tab",
      group: "content",
      kind: "toggle",
      prop: null,
      default: true,
      emit: () => null,
    },
    {
      id: "withBadges",
      label: "Badges — a count or a word on each tab",
      group: "content",
      kind: "toggle",
      prop: null,
      default: true,
      emit: () => null,
    },
    {
      id: "withPanels",
      label: "Panels — content below the bar",
      group: "content",
      kind: "toggle",
      prop: null,
      default: true,
      emit: () => null,
    },
    {
      id: "withTrailing",
      label: "Trailing chip on Analytics — rendered outside the tab button",
      group: "content",
      kind: "toggle",
      prop: null,
      default: false,
      emit: () => null,
    },
    {
      id: "disabledAt",
      label: "Disabled tab",
      group: "content",
      kind: "choice",
      prop: null,
      default: "none",
      options: DISABLED_OPTIONS,
      control: "segments",
      emit: () => null,
    },
    {
      id: "actions",
      label: "Actions on the selected tab",
      group: "content",
      kind: "choice",
      prop: null,
      default: "icon",
      options: ACTION_OPTIONS,
      control: "segments",
      emit: () => null,
    },
    {
      id: "actionPressed",
      label: "Press one action — it reports aria-pressed",
      group: "content",
      kind: "toggle",
      prop: null,
      default: false,
      when: (state) => str(state, "actions", "icon") === "icon",
      emit: () => null,
    },

    // ── Glass ────────────────────────────────────────────────────────────────
    {
      id: "vibrancy",
      label: "Vibrancy — how much the backdrop is blurred",
      group: "glass",
      kind: "choice",
      prop: "vibrancy",
      default: "medium",
      options: glassVibrancyOptions,
      control: "segments",
      when: showsGlass,
    },
    {
      id: "glassOpacity",
      label: "Glass fill — how much colour the surface keeps",
      group: "glass",
      kind: "choice",
      prop: "glassOpacity",
      default: "frosted",
      options: glassOpacityOptions,
      control: "segments",
      when: showsGlass,
    },
    {
      id: "specularMode",
      label: "Specular — the highlight painted over the fill",
      group: "glass",
      kind: "choice",
      prop: "specularMode",
      default: "none",
      options: panelSpecularOptions,
      control: "segments",
      when: showsGlass,
    },
    {
      id: "radius",
      label: "Corner — the glass pills only",
      group: "glass",
      kind: "choice",
      prop: "radius",
      default: "md",
      options: tabsRadiusOptions,
      control: "select",
      when: showsGlass,
    },

    // ── Ids & class hooks ────────────────────────────────────────────────────
    {
      id: "actionsColor",
      label: "Action colour — auto follows the bar’s tone",
      group: "hooks",
      kind: "choice",
      prop: "actionsColor",
      default: "auto",
      options: ACTIONS_COLOR_OPTIONS,
      control: "select",
    },
    {
      id: "panelIdPrefix",
      label: "panelIdPrefix — the prefix on every panel id",
      group: "hooks",
      kind: "text",
      prop: "panelIdPrefix",
      default: "tab-panel",
      placeholder: "tab-panel",
    },
    {
      id: "className",
      label: "className — added to the root",
      group: "hooks",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "extra classes on the outer element",
    },
    {
      id: "listClassName",
      label: "listClassName — added to the horizontal tablist",
      group: "hooks",
      kind: "text",
      prop: "listClassName",
      default: "",
      placeholder: "classes on the row of tabs",
    },
    {
      id: "containerClassName",
      label: "containerClassName — replaces the variant’s container",
      group: "hooks",
      kind: "text",
      prop: "containerClassName",
      default: "",
      placeholder: "overrides the variant container",
    },
    {
      id: "panelClassName",
      label: "panelClassName — added to the visible panel",
      group: "hooks",
      kind: "text",
      prop: "panelClassName",
      default: "",
      placeholder: "classes on the panel box",
    },
  ],
};

/**
 * The Code view. A controlled bar needs a `useState` to be pasteable at all, so
 * this page prints the small component the pattern is: the fixture the bar
 * renders, then the one piece of state that holds the id.
 */
export const tabsCode = ({ state, h }: PlaygroundCodeContext): string => {
  const lines: string[] = [];
  lines.push(`import { Tabs } from "@cjlapao/ui-kit";`);
  if (isControlled(state)) lines.push(`import { useState } from "react";`);
  lines.push("", h.decl("items"));

  const tag = h.element("Tabs", h.props(), 0);
  const body = [
    "export default function Demo() {",
    ...(isControlled(state)
      ? [`  const [active, setActive] = useState(${h.lit(initialTabId(state))});`, ""]
      : []),
    "  return (",
    h.indent(tag, 2),
    "  );",
    "}",
  ].join("\n");

  return `${lines.join("\n")}\n\n${body}\n`;
};
