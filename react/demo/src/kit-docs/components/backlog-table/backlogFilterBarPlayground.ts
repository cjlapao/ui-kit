import type { BacklogFilterBarProps } from "@cjlapao/ui-kit";
import type { PlaygroundField, PlaygroundState } from "../../shared/playground/schema";
import { buttonVariantOptions, buttonWeightOptions, controlSizeOptions, glassOpacityOptions, glassVibrancyOptions, panelCornerOptions, panelPaddingOptions, surfaceVariantOptions, trueColorOptions } from "../../shared/options";
import { CHIP_VARIANT_OPTIONS, SPRING_OPTIONS, TRANSPARENCY_OPTIONS } from "../filter-bar/filterBarFixture";

type Option = { value: string; label: string };
type Setting = { field: PlaygroundField; target: string; search?: boolean };
const settings: Setting[] = [];
const add = (target: string, field: PlaygroundField, search = false) => settings.push({ target, field, search });
const toggle = (target: string, label: string, group: string, value: boolean, search = false) => add(target, { id: `fb_${search ? "search_" : ""}${target}`, label, group, kind: "toggle", default: value, prop: null }, search);
const choice = (target: string, label: string, group: string, value: string, options: readonly Option[]) => add(target, { id: `fb_${target}`, label, group, kind: "choice", default: value, options: [...options], control: "select", prop: null });
const text = (target: string, label: string, group: string, value: string, search = false) => add(target, { id: `fb_${search ? "search_" : ""}${target}`, label, group, kind: "text", default: value, prop: null }, search);
const number = (target: string, label: string, group: string, value: number, min: number, max: number, search = false) => add(target, { id: `fb_${search ? "search_" : ""}${target}`, label, group, kind: "number", default: value, min, max, step: 1, prop: null }, search);
const auto = (options: readonly Option[]) => [{ label: "Auto", value: "auto" }, ...options.filter(option => option.value !== "auto")];
const colors = auto(trueColorOptions);

for (const [name, label, value] of [
  ["showFilterLabel", "Show filter label", false], ["showAddFilter", "Show add filter", true],
  ["showEmptyState", "Show empty state", true], ["showClearAll", "Show clear all", true],
  ["showResultCount", "Show result count", false], ["showMenuCounts", "Show menu counts", false],
] as const) toggle(name, label, "filterBarDisplay", value);
choice("filtersOverflow", "Filter overflow", "filterBarDisplay", "scroll", [{ label: "Scroll", value: "scroll" }, { label: "Wrap", value: "wrap" }]);
toggle("fullWidth", "Full width", "filterBarDisplay", false);
text("itemLabel", "Result count item label", "filterBarDisplay", "work items");
toggle("overrideCounts", "Override result counts", "filterBarDisplay", false);
number("filteredCount", "Filtered count", "filterBarDisplay", 0, 0, 100000);
number("totalCount", "Total count", "filterBarDisplay", 0, 0, 100000);
text("aria-label", "Accessible label", "filterBarDisplay", "Backlog filters");
text("className", "CSS class", "filterBarDisplay", "");
choice("size", "Size", "filterBarSurface", "sm", controlSizeOptions);
choice("color", "Control color", "filterBarSurface", "auto", colors);
choice("variant", "Variant", "filterBarSurface", "none", surfaceVariantOptions);
choice("tone", "Tone", "filterBarSurface", "none", [{ label: "None", value: "none" }, ...trueColorOptions]);
choice("corner", "Corner", "filterBarSurface", "none", panelCornerOptions);
choice("padding", "Padding", "filterBarSurface", "none", panelPaddingOptions);
choice("transparency", "Transparency", "filterBarSurface", "auto", TRANSPARENCY_OPTIONS);
choice("glassOpacity", "Glass opacity", "filterBarSurface", "auto", auto(glassOpacityOptions));
choice("vibrancy", "Glass vibrancy", "filterBarSurface", "auto", auto(glassVibrancyOptions));
choice("spring", "Motion", "filterBarSurface", "snappy", SPRING_OPTIONS);
for (const [name, label, value] of [["buttonVariant", "Add filter button", "outline"], ["secondaryButtonVariant", "Secondary button", "ghost"], ["applyButtonVariant", "Apply button", "solid"], ["searchButtonVariant", "Search button", "icon"]] as const) choice(name, label, "filterBarActions", value, buttonVariantOptions);
choice("buttonTone", "Button tone", "filterBarActions", "auto", colors);
choice("buttonSize", "Button size", "filterBarActions", "auto", auto(controlSizeOptions));
choice("buttonCorner", "Button corner", "filterBarActions", "auto", auto(panelCornerOptions));
choice("buttonWeight", "Button weight", "filterBarActions", "normal", buttonWeightOptions);
toggle("buttonDashed", "Dashed add button", "filterBarActions", true);
choice("chipVariant", "Chip variant", "filterBarActions", "soft", CHIP_VARIANT_OPTIONS);
choice("chipTone", "Chip tone", "filterBarActions", "auto", colors);
choice("menuVariant", "Menu variant", "filterBarActions", "outlined", surfaceVariantOptions);
choice("menuTone", "Menu tone", "filterBarActions", "none", [{ label: "None", value: "none" }, ...trueColorOptions]);
choice("menuCorner", "Menu corner", "filterBarActions", "auto", auto(panelCornerOptions));
choice("menuPadding", "Menu padding", "filterBarActions", "auto", auto(panelPaddingOptions));
toggle("loading", "Loading", "filterBarLoading", false);
toggle("disabled", "Disabled", "filterBarLoading", false);
choice("loaderType", "Loader type", "filterBarLoading", "skeleton", ["skeleton", "spinner", "progress"].map(value => ({ label: value, value })));
number("loaderProgress", "Loader progress", "filterBarLoading", 0, 0, 100);
text("loadingMessage", "Loading message", "filterBarLoading", "");
text("placeholder", "Search placeholder", "filterBarSearch", "Search work items...", true);
text("initialValue", "Initial search", "filterBarSearch", "", true);
text("ariaLabel", "Search accessible label", "filterBarSearch", "Search work items", true);
number("debounceMs", "Search debounce (ms)", "filterBarSearch", 0, 0, 10000, true);
toggle("autoSearch", "Search while typing", "filterBarSearch", true, true);
toggle("loading", "Search loading", "filterBarSearch", false, true);
toggle("disabled", "Search disabled", "filterBarSearch", false, true);

export const backlogFilterBarGroups = [
  { id: "filterBarDisplay", title: "Filter bar display" }, { id: "filterBarSearch", title: "Filter bar search" },
  { id: "filterBarSurface", title: "Filter bar appearance" }, { id: "filterBarActions", title: "Filter bar actions and menu" },
  { id: "filterBarLoading", title: "Filter bar loading" },
];
export const backlogFilterBarFields = settings.map(({ field }) => field);
export function backlogFilterBarProps(state: PlaygroundState): BacklogFilterBarProps {
  const props: Record<string, unknown> = {};
  const search: Record<string, unknown> = {};
  for (const { field, target, search: isSearch } of settings) {
    const value = state[field.id];
    if (target === "overrideCounts" || target === "filteredCount" || target === "totalCount") continue;
    if (value !== undefined && value !== field.default) (isSearch ? search : props)[target] = value;
  }
  if (state.fb_overrideCounts === true) {
    props.filteredCount = Number(state.fb_filteredCount ?? 0);
    props.totalCount = Number(state.fb_totalCount ?? 0);
  }
  if (Object.keys(search).length) props.searchProps = search;
  return props as BacklogFilterBarProps;
}
