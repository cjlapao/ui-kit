import { createElement } from "react";
import { ColorSwatches, type TrueColor } from "@cjlapao/ui-kit";
import type {
  EmitHelpers,
  PlaygroundCodeContext,
  PlaygroundControlContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  buttonVariantOptions,
  buttonWeightOptions,
  controlSizeOptions,
  glassOpacityOptions,
  glassVibrancyOptions,
  panelCornerOptions,
  panelPaddingOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import { HueSwatches } from "../../shared/HueControl";
import {
  ARM_OPTIONS,
  CHIP_VARIANT_OPTIONS,
  DEVICES,
  DISPLAY_OPTIONS,
  FILTERS_OVERFLOW_OPTIONS,
  FULL_WIDTH_OPTIONS,
  FORMAT_OPTIONS,
  ITEM_LABEL,
  LOADER_OPTIONS,
  MODE_OPTIONS,
  RING_OPTIONS,
  RING_VALUE,
  SEARCH_PLACEHOLDER,
  SEED_OPTIONS,
  SPRING_OPTIONS,
  TRANSPARENCY_OPTIONS,
  TRAILING_LABEL,
  LOADING_MESSAGE,
  autoSearchOf,
  debounceOf,
  filtersFor,
  isGlass,
  isControlled,
  searchTextOf,
  seededValueOf,
  showLeadingOf,
  showTrailingOf,
} from "./filterBarFixture";

/* -------------------------------------------------------------------------- *
 * Filter Bar as data.
 *
 * The bar has forty-odd props and most of them are treatment, so the list below
 * is long on purpose: one control, one value, one printed line. What it does not
 * do is print a prop the component cannot see. The two arms, the seeded value and
 * the slot content are levers over the *fixture*, so they surface inside
 * `FILTERS`, inside `searchProps`, or as the state a page has to keep anyway —
 * never as an attribute the reader never asked for.
 * -------------------------------------------------------------------------- */

const GROUPS = [
  { id: "strip", title: "The strip", defaultOpen: true },
  { id: "search", title: "The search half" },
  { id: "categories", title: "The categories" },
  { id: "surface", title: "Surface, size and motion" },
  { id: "treatment", title: "Buttons, chips and the popup" },
  { id: "busy", title: "While results are in flight" },
];

const options = (list: readonly { value: string; label: string }[]) =>
  list.map((option) => ({ value: option.value, label: option.label }));

const hueOf = (state: PlaygroundState, id: string): TrueColor | undefined => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? (value as TrueColor) : undefined;
};

/** A swatch row for a hue that may be absent, with Auto naming the fallback. */
const hueField = (
  id: string,
  label: string,
  autoLabel: string,
  prop: string = id,
): PlaygroundField => ({
  id,
  label,
  group: "treatment",
  kind: "custom" as const,
  prop,
  default: "",
  emit: (value, _state, h) =>
    typeof value === "string" && value !== "" ? `${prop}=${h.lit(value)}` : null,
  render: ({ state, set }: PlaygroundControlContext) =>
    createElement(HueSwatches, {
      value: hueOf(state, id),
      autoLabel,
      onSelect: (hue?: TrueColor) => set(id, hue ?? ""),
    }),
});

/**
 * `searchProps` is one object the bar hands straight to SearchBar, so one lever
 * owns printing it — the field the reader is likeliest to touch. The other
 * search knobs return `null` and only reshape what this line writes.
 */
const printSearchProps = (state: PlaygroundState, h: EmitHelpers): string => {
  const entries: string[] = ["onSearch: setQuery"];
  const text = searchTextOf(state);
  if (text !== "") entries.push(`initialValue: ${h.lit(text)}`);
  entries.push(`placeholder: ${h.lit(SEARCH_PLACEHOLDER)}`);
  const debounce = debounceOf(state);
  if (debounce !== 400) entries.push(`debounceMs: ${debounce}`);
  if (!autoSearchOf(state)) entries.push("autoSearch: false");
  if (state.searchBusy === true) entries.push("loading: true");
  return `searchProps={${h.object(entries)}}`;
};

/* --------------------------------- fields --------------------------------- */

export const filterBarConfig: PlaygroundConfig = {
  groups: GROUPS,
  data: [
    {
      id: "devices",
      constName: "DEVICES",
      // Both count props are printed by this page's own `code`, so the numbers
      // on screen and the numbers in the snippet come off one list.
      prop: null,
      label: "The dataset the bar filters",
      emit: "literal",
      value: () => DEVICES,
      source: (_state, h) => h.jsx(DEVICES),
    },
    {
      id: "filters",
      constName: "FILTERS",
      prop: null,
      label: "The categories, counted from that same list",
      // Built from the two category levers, so it prints as generated.
      emit: "source",
      value: (state) => filtersFor(state),
      source: (state, h) => h.jsx(filtersFor(state)),
    },
    {
      id: "rings",
      constName: "RING_OPTIONS",
      prop: null,
      label: "What the slot's own dropdown offers",
      emit: "literal",
      value: () => RING_OPTIONS,
      source: (_state, h) => h.jsx(RING_OPTIONS),
    },
  ],
  fields: [
    /* ---- the two things the bar cannot render without ---- */
    {
      id: "searchText",
      label: "searchProps — what the field starts with",
      group: "search",
      kind: "text",
      prop: null,
      default: "",
      placeholder: SEARCH_PLACEHOLDER,
      alwaysEmit: true,
      emit: (_value, state, h) => `${printSearchProps(state, h)}\nfilters={FILTERS}`,
    },
    {
      // The view the strip draws itself for. Not a FilterBar-private list: the
      // theme's ladder, with each label saying what that rung does to *this*
      // strip — the same promise the prop's JSDoc makes, in the reader's words.
      id: "format",
      label: "format — which view the strip draws",
      group: "strip",
      kind: "choice",
      prop: "format",
      docDefault: "desktop",
      default: "desktop",
      options: options(FORMAT_OPTIONS),
    },
    {
      id: "itemLabel",
      label: "itemLabel — the noun the summary counts",
      group: "strip",
      kind: "text",
      prop: null,
      default: ITEM_LABEL,
      alwaysEmit: true,
      // The counts are the caller's own arithmetic, so this field prints the
      // whole summary line: two numbers read off the list, plus the noun.
      emit: (value, _state, h) => {
        const lines = ["filteredCount={results.length}", "totalCount={DEVICES.length}"];
        const noun = String(value);
        if (noun !== ITEM_LABEL) lines.push(`itemLabel=${h.lit(noun)}`);
        return lines.join("\n");
      },
    },
    {
      id: "seed",
      label: "What is already applied",
      group: "strip",
      kind: "choice",
      prop: null,
      default: "status",
      options: SEED_OPTIONS,
      alwaysEmit: true,
      // Whichever half of the pair the mode asks for: `value` when the page
      // holds it, `defaultValue` when the bar does. Both name `INITIAL`, the one
      // literal the page declares, so no two lines of the snippet can disagree.
      emit: (_value, state) => {
        const seeded = Object.values(seededValueOf(state)).some((picked) => picked.length > 0);
        return seeded ? `${isControlled(state) ? "value" : "defaultValue"}={INITIAL}` : null;
      },
    },
    {
      id: "mode",
      label: "Who holds the applied value",
      group: "strip",
      kind: "choice",
      prop: null,
      default: "uncontrolled",
      options: MODE_OPTIONS,
      emit: () => null,
    },
    {
      // The one layout promise the bar makes, and the reason the strip's height
      // is worth a control: `wrap` is what the bar has always done, so this is
      // the line that says the strip will stay one row tall.
      id: "filtersOverflow",
      label: "filtersOverflow — when the chip row runs out of room",
      group: "strip",
      kind: "choice",
      prop: "filtersOverflow",
      default: "wrap",
      options: options(FILTERS_OVERFLOW_OPTIONS),
    },
    {
      // The other half of "the chips do not fit": how much of the container the
      // bar claims before it has anything to say. `fit` is the footprint that
      // starts at the search trigger and the funnel and grows itself when the
      // search opens or a chip arrives — and past the container, the answer
      // above still decides.
      id: "fullWidth",
      label: "fullWidth — how much of the container the bar takes",
      group: "strip",
      kind: "choice",
      prop: "fullWidth",
      default: "fill",
      options: options(FULL_WIDTH_OPTIONS),
      emit: (value) => (value === "fit" ? "fullWidth={false}" : null),
    },

    /* ---- what the strip shows ---- */
    { id: "showSearch", label: "The search control", group: "strip", kind: "toggle", prop: "showSearch", default: true },
    // The bar is condensed by default, so the field starts off — and the reader
    // sees the glyph arrive on its own when the first chip is applied.
    { id: "showFilterLabel", label: "The Filters caption, word and all", group: "strip", kind: "toggle", prop: "showFilterLabel", default: false },
    { id: "showEmptyState", label: "The empty-selection message", group: "strip", kind: "toggle", prop: "showEmptyState", default: true },
    { id: "showClearAll", label: "Clear all, once a chip exists", group: "strip", kind: "toggle", prop: "showClearAll", default: true },
    {
      // Three positions, not two: a toggle cannot hold *no opinion*, and the rung
      // needs someone to yield to. `Auto` leaves the prop off and lets the view
      // answer — desktop and tablet paint the summary, mobile does not.
      id: "showResultCount",
      label: "The filtered/total summary",
      group: "strip",
      kind: "choice",
      prop: "showResultCount",
      docDefault: "true, or off on the mobile view",
      default: "auto",
      options: [
        { value: "auto", label: "Auto — the view decides" },
        { value: "shown", label: "Shown — even on the mobile view" },
        { value: "hidden", label: "Hidden — even on the desktop view" },
      ],
      emit: (value) =>
        value === "shown" ? "showResultCount" : value === "hidden" ? "showResultCount={false}" : null,
    },
    {
      id: "showLeading",
      label: "A dropdown of the page's own at the head",
      group: "strip",
      kind: "toggle",
      prop: null,
      default: false,
      alwaysEmit: true,
      emit: (value) =>
        value === true
          ? 'leading={<DropdownButton label={`Ring: ${ring}`} options={RING_OPTIONS} onOptionSelect={(option) => setRing(option.value)} />}'
          : null,
    },
    {
      id: "showTrailing",
      label: "A toggle of the page's own at the tail",
      group: "strip",
      kind: "toggle",
      prop: null,
      default: false,
      alwaysEmit: true,
      emit: (value) =>
        value === true
          ? `trailing={<Toggle label="${TRAILING_LABEL}" checked={dense} onChange={(event) => setDense(event.target.checked)} />}`
          : null,
    },

    /* ---- the categories ---- */
    { id: "showMenuCounts", label: "Counts beside categories and options", group: "categories", kind: "toggle", prop: "showMenuCounts", default: true },
    {
      id: "enrollmentArm",
      label: "Enrollment — how its valueset behaves",
      group: "categories",
      kind: "choice",
      prop: null,
      default: "options",
      options: ARM_OPTIONS,
      emit: () => null,
    },
    {
      id: "textDisplay",
      label: "Name — where its field lives",
      group: "categories",
      kind: "choice",
      prop: null,
      default: "inline",
      options: DISPLAY_OPTIONS,
      emit: () => null,
    },

    /* ---- the search knobs that live inside searchProps ---- */
    {
      id: "debounceMs",
      label: "searchProps.debounceMs — the wait after the last keystroke",
      group: "search",
      kind: "number",
      prop: null,
      default: 400,
      min: 0,
      max: 2000,
      step: 50,
      emit: () => null,
    },
    { id: "autoSearch", label: "searchProps.autoSearch — type and it searches", group: "search", kind: "toggle", prop: null, default: true, emit: () => null },
    { id: "searchBusy", label: "searchProps.loading — a search is in flight", group: "search", kind: "toggle", prop: null, default: false, emit: () => null },

    /* ---- surface, size, motion ---- */
    {
      // `Auto` is the prop absent, which is the only way the rung gets heard: a
      // scale pinned here outranks the ladder, in the bar *and* in the popup.
      id: "size",
      label: "size — the shared control scale, or the view's own",
      group: "surface",
      kind: "choice",
      prop: "size",
      default: "",
      options: [
        { value: "", label: "Auto — the scale the view hands the controls" },
        ...options(controlSizeOptions),
      ],
      emit: (value, _state, h) =>
        typeof value === "string" && value !== "" ? `size=${h.lit(value)}` : null,
    },
    { id: "variant", label: "variant — the strip's own surface", group: "surface", kind: "choice", prop: "variant", default: "outlined", options: options(surfaceVariantOptions) },
    {
      id: "tone",
      label: "tone — the tint that surface wears",
      group: "surface",
      kind: "custom",
      prop: "tone",
      default: "",
      emit: (value, _state, h) => (typeof value === "string" && value !== "" ? `tone=${h.lit(value)}` : null),
      render: ({ state, set }: PlaygroundControlContext) =>
        createElement("div", { className: "space-y-3" }, [
          createElement(
            "button",
            {
              key: "neutral",
              type: "button",
              "aria-pressed": hueOf(state, "tone") === undefined,
              onClick: () => set("tone", ""),
              className: `rounded-md border px-3 py-1 text-xs ${
                hueOf(state, "tone") === undefined
                  ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                  : "border-neutral-300 dark:border-neutral-700"
              }`,
            },
            "Neutral — the kit's own tint",
          ),
          createElement(
            "button",
            {
              key: "none",
              type: "button",
              "aria-pressed": state.tone === "none",
              onClick: () => set("tone", "none"),
              className: `rounded-md border px-3 py-1 text-xs ${
                state.tone === "none"
                  ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                  : "border-neutral-300 dark:border-neutral-700"
              }`,
            },
            "none — no surface at all",
          ),
          createElement(ColorSwatches, {
            key: "hues",
            selectable: true,
            size: "sm",
            defaultExpanded: true,
            value: state.tone === "none" ? undefined : hueOf(state, "tone"),
            onSelect: (hue: TrueColor) => set("tone", hue),
          }),
        ]),
    },
    hueField("color", "color — the accent search, chips and buttons share", "Blue — the kit's own default"),
    { id: "corner", label: "corner — the container's corner scale", group: "surface", kind: "choice", prop: "corner", default: "rounded-sm", options: options(panelCornerOptions) },
    { id: "padding", label: "padding — the shared inset scale", group: "surface", kind: "choice", prop: "padding", default: "xs", options: options(panelPaddingOptions) },
    { id: "transparency", label: "transparency", group: "surface", kind: "choice", prop: "transparency", default: "auto", options: options(TRANSPARENCY_OPTIONS) },
    {
      id: "glassOpacity",
      label: "glassOpacity",
      group: "surface",
      kind: "choice",
      prop: "glassOpacity",
      default: "frosted",
      options: options(glassOpacityOptions),
      when: (state) => isGlass(state),
    },
    {
      id: "vibrancy",
      label: "vibrancy",
      group: "surface",
      kind: "choice",
      prop: "vibrancy",
      default: "medium",
      options: options(glassVibrancyOptions),
      when: (state) => isGlass(state),
    },
    { id: "spring", label: "spring — the motion search, chips and the popup share", group: "surface", kind: "choice", prop: "spring", default: "snappy", options: options(SPRING_OPTIONS) },

    /* ---- buttons and chips ---- */
    { id: "buttonVariant", label: "buttonVariant — Add filter", group: "treatment", kind: "choice", prop: "buttonVariant", default: "outline", options: options(buttonVariantOptions) },
    { id: "secondaryButtonVariant", label: "secondaryButtonVariant — Clear all, Back, Clear", group: "treatment", kind: "choice", prop: "secondaryButtonVariant", default: "ghost", options: options(buttonVariantOptions) },
    { id: "applyButtonVariant", label: "applyButtonVariant — Done", group: "treatment", kind: "choice", prop: "applyButtonVariant", default: "solid", options: options(buttonVariantOptions) },
    { id: "searchButtonVariant", label: "searchButtonVariant — the magnifier", group: "treatment", kind: "choice", prop: "searchButtonVariant", default: "icon", options: options(buttonVariantOptions) },
    hueField("buttonTone", "buttonTone — actions, otherwise the color prop", "The color prop — the kit's own answer"),
    { id: "buttonWeight", label: "buttonWeight", group: "treatment", kind: "choice", prop: "buttonWeight", default: "normal", options: options(buttonWeightOptions) },
    { id: "buttonDashed", label: "buttonDashed — the dashed ring on Add filter", group: "treatment", kind: "toggle", prop: "buttonDashed", default: true },
    { id: "chipVariant", label: "chipVariant — applied-filter chips", group: "treatment", kind: "choice", prop: "chipVariant", default: "soft", options: options(CHIP_VARIANT_OPTIONS) },
    hueField("chipTone", "chipTone — the chips' hue, otherwise the color prop", "The color prop — the kit's own answer"),

    /* ---- busy ---- */
    { id: "loading", label: "loading — results are in flight", group: "busy", kind: "toggle", prop: "loading", default: false },
    {
      id: "loaderType",
      label: "loaderType — which of the three shapes",
      group: "busy",
      kind: "choice",
      prop: "loaderType",
      default: "skeleton",
      options: options(LOADER_OPTIONS),
      when: (state) => state.loading === true,
    },
    {
      id: "loaderProgress",
      label: "loaderProgress — the overlay's fill, 0 to 100",
      group: "busy",
      kind: "number",
      prop: "loaderProgress",
      default: 62,
      min: 0,
      max: 100,
      step: 1,
      when: (state) => state.loading === true && state.loaderType === "progress",
    },
    {
      id: "loadingMessage",
      label: "loadingMessage — what the overlay publishes",
      group: "busy",
      kind: "text",
      prop: "loadingMessage",
      default: "",
      placeholder: LOADING_MESSAGE,
      when: (state) => state.loading === true && state.loaderType !== "skeleton",
    },
    { id: "disabled", label: "disabled — the bar stops taking input", group: "busy", kind: "toggle", prop: "disabled", default: false },
  ],
};

/* --------------------------------- snippet -------------------------------- */

/**
 * The caller's own filtering, printed as the page writes it. Same predicate the
 * stage runs, so the number in the summary is the number this code produces.
 */
const resultsDecl = (state: PlaygroundState, h: EmitHelpers): string => {
  const clauses = [
    "device.name.toLowerCase().includes(query.toLowerCase())",
    // Each arm is an OR of its own, so it needs its own parentheses before the
    // AND — printed without them, the predicate would mean something else.
    ...filtersFor(state).map((filter) =>
      filter.type === "text"
        ? `(!applied.${filter.id}?.length ||\n        device.name.toLowerCase().includes(applied.${filter.id}[0].toLowerCase()))`
        : `(!applied.${filter.id}?.length || applied.${filter.id}.includes(device.${filter.id}))`,
    ),
  ];
  const body = clauses.map((clause, index) => (index === 0 ? clause : `&& ${clause}`)).join("\n    ");
  return h.const("results", {
    source: `DEVICES.filter(\n  (device) =>\n    ${body},\n)`,
  });
};

/** The list under the bar — which is where a trailing toggle finally means something. */
const resultsList = (state: PlaygroundState): string => {
  const row = showTrailingOf(state)
    ? '<li key={device.name} className={dense ? "p-2" : "p-4"}>'
    : "<li key={device.name}>";
  return [
    '<ul className="space-y-2 text-sm">',
    "  {results.map((device) => (",
    `    ${row}`,
    "      {device.name} · {device.user} · {device.status}",
    "    </li>",
    "  ))}",
    "</ul>",
  ].join("\n");
};

/**
 * The page a reader would copy: the two fixtures, the state the bar leaves to
 * its caller, the tag, and the list the counts were computed from.
 */
export const filterBarCode = ({ state, h }: PlaygroundCodeContext): string => {
  const imports = ["FilterBar"];
  if (showLeadingOf(state)) imports.push("DropdownButton");
  if (showTrailingOf(state)) imports.push("Toggle");
  imports.push("type FilterBarValue");

  const seed = seededValueOf(state);
  const hasSeed = Object.values(seed).some((picked) => picked.length > 0);
  const fixture = [
    h.decl("devices"),
    "",
    h.decl("filters"),
    showLeadingOf(state) ? h.decl("rings") : null,
    hasSeed ? "" : null,
    hasSeed ? h.const("INITIAL", { value: seed, label: "What the bar starts with" }) : null,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const hooks = [
    `const [query, setQuery] = useState(${h.lit(searchTextOf(state))});`,
    `const [applied, setApplied] = useState<FilterBarValue>(${hasSeed ? "INITIAL" : "{}"});`,
    showLeadingOf(state) ? `const [ring, setRing] = useState(${h.lit(RING_VALUE)});` : null,
    showTrailingOf(state) ? "const [dense, setDense] = useState(false);" : null,
    "",
    resultsDecl(state, h),
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const tag = h.element("FilterBar", h.props(), 0);

  const body = [
    "export default function Demo() {",
    h.indent(hooks, 2),
    "",
    "  return (",
    "    <>",
    h.indent(tag, 6),
    h.indent(resultsList(state), 6),
    "    </>",
    "  );",
    "}",
  ].join("\n");

  return [
    `import { ${imports.join(", ")} } from "@cjlapao/ui-kit";`,
    'import { useState } from "react";',
    "",
    fixture,
    "",
    body,
    "",
  ].join("\n");
};
