import type {
  BadgeVariant,
  ControlSize,
  FilterBarFilter,
  FilterBarLoaderType,
  FilterBarOption,
  FilterBarValue,
  PanelPadding,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * The fixture this page plays with.
 *
 * One device list, read by the preview and printed by the Code view, so the
 * counts the popup badges show are the counts the list actually holds. Nothing
 * here is random and nothing is dated: the same click always yields the same
 * chips, the same snippet and the same summary line.
 * -------------------------------------------------------------------------- */

export interface Device {
  name: string;
  user: string;
  status: "online" | "offline";
  enrollment: "enabled" | "disabled";
}

/** Five machines: three online, two offline; two Carlos, two Elena, one Dmytro. */
export const DEVICES: Device[] = [
  { name: "MacBook-Pro.homelab.local", user: "Carlos", status: "online", enrollment: "enabled" },
  { name: "USAAL2ELEKORP.local", user: "Elena", status: "offline", enrollment: "enabled" },
  { name: "CANAL1DMYKORP.local", user: "Dmytro", status: "online", enrollment: "enabled" },
  { name: "Design workstation", user: "Carlos", status: "offline", enrollment: "enabled" },
  { name: "Build server", user: "Elena", status: "online", enrollment: "disabled" },
];

export const SEARCH_PLACEHOLDER = "Search devices";
export const ITEM_LABEL = "devices";
export const TEXT_FILTER_PLACEHOLDER = "Name contains";
export const RING_LABEL = "Ring: stable";
export const TRAILING_LABEL = "Dense rows";

/** The slot's own dropdown: consumer state the bar lays out and never owns. */
export const RING_OPTIONS: { value: string; label: string }[] = [
  { value: "stable", label: "stable" },
  { value: "beta", label: "beta" },
  { value: "canary", label: "canary" },
];

export const RING_VALUE = "stable";
export const LOADING_MESSAGE = "Fetching devices";

export const STAGE_CLASS = "kit-docs-fb-stage";
export const COMMIT_REPORT = "last-commit";

/** What the bar has committed, spelled the way the readout spells it. */
export const NOTHING_COMMITTED = "nothing yet — no category is applied";

export const MODE_OPTIONS = [
  { value: "uncontrolled", label: "Uncontrolled — the bar holds it" },
  { value: "controlled", label: "Controlled — the page holds it" },
];

/**
 * The seeded value, as the small set of shapes worth seeing: none, one chip,
 * two categories on one chip each, the single arm, and a typed term. Each is
 * also what `defaultValue`/`value` prints, so the chips on screen are the chips
 * in the snippet.
 */
export const SEED_OPTIONS = [
  { value: "none", label: "Nothing applied" },
  { value: "status", label: "Status: Online" },
  { value: "two", label: "Status: Online + User: Carlos" },
  { value: "enrollment", label: "Enrollment: Enabled" },
  { value: "name", label: "Name typed: mac" },
];

export const SEED_VALUES: Record<string, FilterBarValue> = {
  none: {},
  status: { status: ["online"] },
  two: { status: ["online"], user: ["Carlos"] },
  enrollment: { enrollment: ["enabled"] },
  name: { name: ["mac"] },
};

export const ARM_OPTIONS = [
  { value: "options", label: "options — checkboxes, staged until Done" },
  { value: "single", label: "single — one value, applied on the click" },
];

export const DISPLAY_OPTIONS = [
  { value: "inline", label: "inline — a field in the bar" },
  { value: "menu", label: "menu — a draft inside the drill-down" },
];

export const TRANSPARENCY_OPTIONS = [
  { value: "auto", label: "Variant default" },
  { value: "none", label: "none" },
  { value: "low", label: "low" },
  { value: "medium", label: "medium" },
  { value: "high", label: "high" },
];

export const SPRING_OPTIONS = [
  { value: "snappy", label: "snappy — the kit's own" },
  { value: "bouncy", label: "bouncy" },
  { value: "gentle", label: "gentle" },
  { value: "precise", label: "precise" },
];

export const CHIP_VARIANT_OPTIONS: { value: BadgeVariant; label: string }[] = [
  { value: "soft", label: "soft — the kit's own" },
  { value: "solid", label: "solid" },
  { value: "outline", label: "outline" },
];

/**
 * The two answers to "the chips do not fit". `wrap` is the bar's own history —
 * the strip grows a row — and the only thing `scroll` promises is that it never
 * does, so the row scrolls into the space beside the search instead.
 */
export const FILTERS_OVERFLOW_OPTIONS: { value: "wrap" | "scroll"; label: string }[] = [
  { value: "wrap", label: "wrap — the strip grows a row" },
  { value: "scroll", label: "scroll — one row, the chips scroll sideways" },
];

/**
 * The other axis of the same question: how much of the container the bar claims
 * before it has anything to say. `fill` is the block the bar has always been;
 * `fit` takes only the width its content needs — and spends more the moment the
 * search opens or a chip arrives.
 */
export const FULL_WIDTH_OPTIONS: { value: "fill" | "fit"; label: string }[] = [
  { value: "fill", label: "fill — the container's width, the bar's history" },
  { value: "fit", label: "fit — as wide as what it holds" },
];

export const LOADER_OPTIONS: { value: FilterBarLoaderType; label: string }[] = [
  { value: "skeleton", label: "skeleton — the kit's own" },
  { value: "spinner", label: "spinner over the live bar" },
  { value: "progress", label: "progress over the live bar" },
];

/**
 * The theme engine's ladder, spelled out. Not a FilterBar-private list — the same
 * three rungs every component with views answers to — and each label says what
 * the rung does to *this* strip instead of restating the word.
 */
export const FORMAT_OPTIONS: { value: string; label: string }[] = [
  { value: "desktop", label: "Desktop — the full strip, sm controls" },
  { value: "tablet", label: "Tablet — the same strip, drawn identically" },
  { value: "mobile", label: "Mobile — xs controls, the summary left out" },
];

/* What a rung hands the bar when the caller has no opinion. The kit keeps
   `FILTER_BAR_RUNGS` private to the component; the page quotes the table, the
   way the picker page quotes its per-rung pill cap. */
const RUNG_SIZE: Record<string, ControlSize> = { desktop: "sm", tablet: "sm", mobile: "xs" };
const RUNG_SUMMARY: Record<string, boolean> = { desktop: true, tablet: true, mobile: false };

/* ------------------------------- readers ---------------------------------- */

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flagOf = (state: PlaygroundState, id: string): boolean => state[id] === true;

const choiceOf = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

/** A hue in state: the empty string means "the prop is absent". */
export const hueOf = (state: PlaygroundState, id: string): TrueColor | undefined => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? (value as TrueColor) : undefined;
};

const numOf = (state: PlaygroundState, id: string): number | undefined => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

export const modeOf = (state: PlaygroundState): string =>
  choiceOf(state, "mode", "uncontrolled");

export const isControlled = (state: PlaygroundState): boolean =>
  modeOf(state) === "controlled";

export const isUncontrolled = (state: PlaygroundState): boolean => !isControlled(state);

/** The value the bar starts with — and, when controlled, is held to. */
export const seededValueOf = (state: PlaygroundState): FilterBarValue =>
  SEED_VALUES[choiceOf(state, "seed", "status")] ?? {};

export const seedIsDefault = (state: PlaygroundState): boolean =>
  choiceOf(state, "seed", "status") === "status";

export const searchTextOf = (state: PlaygroundState): string => textOf(state, "searchText");

export const debounceOf = (state: PlaygroundState): number =>
  numOf(state, "debounceMs") ?? 400;

export const autoSearchOf = (state: PlaygroundState): boolean =>
  state.autoSearch !== false;

export const searchBusyOf = (state: PlaygroundState): boolean => flagOf(state, "searchBusy");

export const showSearchOf = (state: PlaygroundState): boolean => state.showSearch !== false;

/* The one `strip` toggle whose absence means *off*: the caption is no longer the
   bar's default, so the demo has to ask for it rather than inherit it. */
export const showFilterLabelOf = (state: PlaygroundState): boolean =>
  state.showFilterLabel === true;

export const showEmptyStateOf = (state: PlaygroundState): boolean =>
  state.showEmptyState !== false;

export const showClearAllOf = (state: PlaygroundState): boolean =>
  state.showClearAll !== false;

export const showMenuCountsOf = (state: PlaygroundState): boolean =>
  state.showMenuCounts !== false;

export const showLeadingOf = (state: PlaygroundState): boolean => flagOf(state, "showLeading");

export const showTrailingOf = (state: PlaygroundState): boolean => flagOf(state, "showTrailing");

export const itemLabelOf = (state: PlaygroundState): string =>
  textOf(state, "itemLabel") || ITEM_LABEL;

export const isSingleArm = (state: PlaygroundState): boolean =>
  choiceOf(state, "enrollmentArm", "options") === "single";

export const isMenuTextFilter = (state: PlaygroundState): boolean =>
  choiceOf(state, "textDisplay", "inline") === "menu";

/** The rung being drawn — the ladder's own word for it, so nothing here has to
 *  guess which view the strip is wearing. */
export const formatOf = (state: PlaygroundState): string =>
  choiceOf(state, "format", "desktop");

/**
 * The reader's `size`, or *nothing*: `Auto` is the prop being absent rather than
 * a size, and an absent size is the only thing that lets the rung speak. A
 * control that had to answer with `"md"` here would silently outrank the ladder.
 */
export const sizeOf = (state: PlaygroundState): ControlSize | undefined => {
  const value = state.size;
  return typeof value === "string" && value !== "" ? (value as ControlSize) : undefined;
};

/** The scale the controls actually wear: the pin first, then the rung. */
export const effectiveSizeOf = (state: PlaygroundState): ControlSize =>
  sizeOf(state) ?? RUNG_SIZE[formatOf(state)] ?? "sm";

/**
 * The reader's answer about the summary, or nothing when they have not given
 * one. A toggle cannot hold that third state — it has two positions and the rung
 * needs a listener — so the control is a three-way choice and this is the reader
 * behind it: `shown`/`hidden` are the prop, `auto` is the prop absent.
 */
export const showResultCountOf = (state: PlaygroundState): boolean | undefined => {
  const value = state.showResultCount;
  if (value === true || value === "shown") return true;
  if (value === false || value === "hidden") return false;
  return undefined;
};

/** Whether the summary is on screen: the caller's answer, then the rung's. */
export const resultCountShownOf = (state: PlaygroundState): boolean =>
  showResultCountOf(state) ?? RUNG_SUMMARY[formatOf(state)] ?? true;

export const colorOf = (state: PlaygroundState): TrueColor | undefined =>
  hueOf(state, "color");

export const variantOf = (state: PlaygroundState): SurfaceVariant =>
  choiceOf(state, "variant", "outlined") as SurfaceVariant;

export const toneOf = (state: PlaygroundState): SurfaceTone | undefined => {
  const value = state.tone;
  return typeof value === "string" && value !== "" ? (value as SurfaceTone) : undefined;
};

export const cornerOf = (state: PlaygroundState): string =>
  choiceOf(state, "corner", "rounded-sm");

export const paddingOf = (state: PlaygroundState): PanelPadding =>
  choiceOf(state, "padding", "xs") as PanelPadding;

export const transparencyOf = (state: PlaygroundState): string | undefined => {
  const value = state.transparency;
  return typeof value === "string" && value !== "" && value !== "auto" ? value : undefined;
};

export const isGlass = (state: PlaygroundState): boolean =>
  variantOf(state) === "glass" || variantOf(state) === "liquid-glass";

export const glassOpacityOf = (state: PlaygroundState): string | undefined =>
  isGlass(state) ? choiceOf(state, "glassOpacity", "frosted") : undefined;

export const vibrancyOf = (state: PlaygroundState): string | undefined =>
  isGlass(state) ? choiceOf(state, "vibrancy", "medium") : undefined;

export const springOf = (state: PlaygroundState): string =>
  choiceOf(state, "spring", "snappy");

export const buttonVariantOf = (state: PlaygroundState): string =>
  choiceOf(state, "buttonVariant", "outline");

export const chipVariantOf = (state: PlaygroundState): BadgeVariant =>
  choiceOf(state, "chipVariant", "soft") as BadgeVariant;

/** The one layout promise the bar makes; `wrap` is what it has always done. */
export const filtersOverflowOf = (state: PlaygroundState): "wrap" | "scroll" =>
  choiceOf(state, "filtersOverflow", "wrap") === "scroll" ? "scroll" : "wrap";

/** `true` is the prop's default, and it is what the bar was before this prop. */
export const fullWidthOf = (state: PlaygroundState): boolean =>
  choiceOf(state, "fullWidth", "fill") !== "fit";

export const buttonDashedOf = (state: PlaygroundState): boolean =>
  state.buttonDashed !== false;

export const isLoading = (state: PlaygroundState): boolean => flagOf(state, "loading");

export const loaderTypeOf = (state: PlaygroundState): FilterBarLoaderType =>
  choiceOf(state, "loaderType", "skeleton") as FilterBarLoaderType;

/** `true` when the bar is busy *and* painting the live strip under an overlay. */
export const showsOverlay = (state: PlaygroundState): boolean =>
  isLoading(state) && loaderTypeOf(state) !== "skeleton";

export const loaderProgressOf = (state: PlaygroundState): number | undefined =>
  showsOverlay(state) && loaderTypeOf(state) === "progress"
    ? numOf(state, "loaderProgress")
    : undefined;

export const loadingMessageOf = (state: PlaygroundState): string | undefined => {
  if (!showsOverlay(state)) return undefined;
  const message = textOf(state, "loadingMessage");
  return message === "" ? undefined : message;
};

export const isDisabled = (state: PlaygroundState): boolean => flagOf(state, "disabled");

/* ------------------------------ the facets -------------------------------- */

const countMatching = (key: keyof Omit<Device, "name">, value: string): number =>
  DEVICES.filter((device) => device[key] === value).length;

const facetOptions = (
  key: keyof Omit<Device, "name">,
  labels: Record<string, string>,
): FilterBarOption[] =>
  Object.entries(labels).map(([value, label]) => ({
    value,
    label,
    count: countMatching(key, value),
  }));

/**
 * The categories, derived from `DEVICES` so a badge can never disagree with the
 * list beneath the bar. The two levers that reshape it — the enrollment arm and
 * where the text filter's field lives — are playground levers, not props, which
 * is why they print nothing themselves and only ever show up inside `FILTERS`.
 */
export const filtersFor = (state: PlaygroundState): FilterBarFilter[] => {
  const enrollment: FilterBarFilter = {
    id: "enrollment",
    label: "Enrollment",
    ...(isSingleArm(state) ? { type: "single" as const } : {}),
    options: facetOptions("enrollment", { enabled: "Enabled", disabled: "Disabled" }),
  };
  const nameFilter: FilterBarFilter = {
    id: "name",
    label: "Name",
    type: "text",
    ...(isMenuTextFilter(state) ? { display: "menu" as const } : {}),
    inputProps: { placeholder: TEXT_FILTER_PLACEHOLDER },
  };
  return [
    {
      id: "status",
      label: "Status",
      options: facetOptions("status", { online: "Online", offline: "Offline" }),
    },
    {
      id: "user",
      label: "User",
      options: facetOptions("user", { Carlos: "Carlos", Elena: "Elena", Dmytro: "Dmytro" }),
    },
    enrollment,
    nameFilter,
  ];
};

/**
 * The caller's own job: the bar filters nothing, it only reports. The predicate
 * below is the one the snippet prints alongside the bar, so the result count in
 * the summary and the rows under the bar come from the same lines.
 */
export const resultsFor = (
  _state: PlaygroundState,
  query: string,
  value: FilterBarValue,
): Device[] => {
  const needle = query.trim().toLowerCase();
  const term = (value.name?.[0] ?? "").trim().toLowerCase();
  return DEVICES.filter((device) => {
    if (needle && !device.name.toLowerCase().includes(needle)) return false;
    if (term && !device.name.toLowerCase().includes(term)) return false;
    for (const key of ["status", "user", "enrollment"] as const) {
      const picked = value[key];
      if (picked?.length && !picked.includes(device[key])) return false;
    }
    return true;
  });
};

/** How many chips the bar will draw for `value` — one per category holding something. */
export const chipsFor = (state: PlaygroundState, value: FilterBarValue): string[] => {
  const filters = filtersFor(state);
  return filters
    .filter((filter) => (value[filter.id]?.length ?? 0) > 0)
    .map((filter) =>
      filter.type === "text"
        ? `${filter.label}: ${value[filter.id]?.[0] ?? ""}`
        : `${filter.label}: ${(value[filter.id] ?? [])
            .map((picked) => {
              const option = "options" in filter ? filter.options.find((entry) => entry.value === picked) : undefined;
              return option?.label ?? picked;
            })
            .join(", ")}`,
    );
};

/** The readout under the bar: what the last `onChange` handed over. */
export const commitReadout = (value: FilterBarValue | null): string => {
  if (value === null) return NOTHING_COMMITTED;
  const entries = Object.entries(value).filter(([, picked]) => picked.length > 0);
  if (entries.length === 0) return NOTHING_COMMITTED;
  return entries.map(([key, picked]) => `${key}=${picked.join("+")}`).join(", ");
};

/**
 * The preview remounts when the seeded content changes: the bar holds its own
 * value when uncontrolled, and a fixture that changes underneath an uncontrolled
 * component would leave the chips describing a state the reader never chose.
 */
export const resetKeyOf = (state: PlaygroundState): string =>
  [
    choiceOf(state, "seed", "status"),
    modeOf(state),
    choiceOf(state, "enrollmentArm", "options"),
    choiceOf(state, "textDisplay", "inline"),
    searchTextOf(state),
    isLoading(state) ? "busy" : "idle",
    isDisabled(state) ? "off" : "on",
  ].join("|");
