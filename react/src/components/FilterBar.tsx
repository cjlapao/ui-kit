import React, { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import classNames from "classnames";
import SearchBar, { type SearchBarProps } from "./SearchBar";
import Button, { type ButtonProps } from "./Button";
import Input, { type InputProps } from "./Input";
import Badge, { type BadgeVariant } from "./Badge";
import Menu, { type MenuItem } from "./Menu";
import CustomIcon from "./CustomIcon";
import { COMPONENT_FORMATS, type ComponentFormat, type ControlSize, type TrueColor } from "../theme/Theme";
import { SkeletonBar, type PanelProps } from "./Panel";
import Loader from "./Loader";
import ScrollArea, { SCROLLAREA_MASK_FADE_PX } from "./ScrollArea";
import { getSurfaceVariantClasses, getSurfaceCornerClass, getSurfaceCornerRem, getSurfacePaddingClass } from "../theme";
import { getGlassVibrancyClass, getSurfaceGlassFillClass } from "../theme/glass";
import { CONTROL_SPRING_TOKENS, type ControlSpring } from "../../../common/theme/springs";
import { useKitT } from "../i18n";
import "./FilterBar.css";

export interface FilterBarOption {
  value: string;
  label: string;
  count?: number;
  disabled?: boolean;
}
interface FilterBarFilterBase {
  /** Unique within the bar. */
  id: string;
  /** Category label, used by the menu rows, chips and drill-down header. */
  label: string;
  disabled?: boolean;
}
/** Multi-select checkbox category — the original arm, `type` optional. */
export interface FilterBarOptionFilter extends FilterBarFilterBase {
  /** @default "options" */
  type?: "options";
  count?: number;
  options: FilterBarOption[];
}
/**
 * Single-select category — the valueset is a radio group drawn as a checkmark
 * menu: exactly one option is checked and activating a row applies it on the
 * spot, so the bar never stages a selection here. Activating the checked row
 * again omits the key, which is how the category goes back to "no filter".
 */
export interface FilterBarSingleFilter extends FilterBarFilterBase {
  type: "single";
  /** Category-row badge, same rule as the options arm. */
  count?: number;
  /** The valueset. Reuses `FilterBarOption`: value, label, optional count/disabled. */
  options: FilterBarOption[];
}
/** Category whose value is typed: one trimmed term, emitted as `[term]`. */
export interface FilterBarTextFilter extends FilterBarFilterBase {
  type: "text";
  /**
   * Where the entry UI appears. `"inline"` renders a text field in the bar's
   * filter area; `"menu"` drills into the Add filter popup with an input.
   * @default "inline"
   */
  display?: "inline" | "menu";
  /**
   * Forwarded to the kit Input (placeholder, variant, inputMode…). The
   * value/onChange/disabled and Enter/blur/Escape keys stay owned by the bar.
   */
  inputProps?: Omit<InputProps, "value" | "defaultValue" | "onChange">;
}
export type FilterBarFilter = FilterBarOptionFilter | FilterBarTextFilter | FilterBarSingleFilter;
export type FilterBarValue = Record<string, string[]>;
/**
 * The three loading styles a bar can show, matching Table and ActivityFeed.
 * `"spinner"` and `"progress"` dim the live bar under a Loader overlay;
 * `"skeleton"` rewrites its pieces in pulsing placeholder ink.
 */
export type FilterBarLoaderType = "spinner" | "progress" | "skeleton";
export interface FilterBarProps {
  /** Forwarded unchanged to the existing SearchBar. */
  searchProps: SearchBarProps;
  filters: FilterBarFilter[];
  /**
   * Content at the start of the bar, before the search region — e.g. a
   * `DropdownButton` single-select facet. Consumer-owned: the bar's
   * `disabled` does not reach it, and it stays mounted (hidden and inert)
   * through the skeleton rewrite.
   */
  leading?: ReactNode;
  /**
   * Content at the end of the bar, after the action group — e.g. an
   * "Include retracted" `Toggle`. Consumer-owned, same mounted-hidden-inert
   * contract as `leading`.
   */
  trailing?: ReactNode;
  value?: FilterBarValue;
  defaultValue?: FilterBarValue;
  onChange?: (value: FilterBarValue) => void;
  filteredCount: number;
  totalCount: number;
  itemLabel?: string;
  /** Show the expandable search control. Hidden search retains its query. @default true */
  showSearch?: boolean;
  /**
   * The caption block as a whole: the funnel glyph, the word "Filters", the
   * divider before them, and the empty message painted rather than spoken.
   * Off by default — a bar with nothing applied spends no width naming itself,
   * and the glyph arrives on its own the moment the row has content. Pass it
   * when the bar has to introduce its own section.
   * @default false
   */
  showFilterLabel?: boolean;
  /** Show the Add filter action. @default true */
  showAddFilter?: boolean;
  /**
   * Keep "No filters applied" in the DOM while nothing is applied. A screen
   * reader is told it (`role="status"`, which is what makes the removal of the
   * last chip worth hearing) and it is painted only when `showFilterLabel`
   * asks for the caption. `false` drops it from the DOM altogether.
   * @default true
   */
  showEmptyState?: boolean;
  /** Show the Clear all action when filters are applied. @default true */
  showClearAll?: boolean;
  /**
   * The trailing filtered/total result summary and its divider. Left unset, the
   * `format` rung decides: shown on `desktop` and `tablet`, left out on
   * `mobile` — a phone spends its width on the chips. Passing it wins on every
   * rung.
   * @default true on desktop and tablet, false on mobile
   */
  showResultCount?: boolean;
  /** Show counts beside categories and options in the filter menu. @default true */
  showMenuCounts?: boolean;
  /**
   * How the filter area behaves when the chips outgrow the bar.
   * - `"wrap"` (default) — today's bar: the area re-wraps and the strip grows
   *   a row. The DOM is exactly what it is now — no scroller, no wrapper.
   * - `"scroll"` — one row, always. Search, the Filters caption, the actions
   *   and both slots keep their natural width, and the filter area is the only
   *   thing that gives: a chip lands in the free space beside the search, and
   *   once that space is gone the chip row scrolls sideways instead of the bar
   *   growing a row. The caption stays put and the row fades at the edge it
   *   can still scroll toward.
  * @default "wrap"
  */
  filtersOverflow?: "wrap" | "scroll";
  /**
   * How the bar spends the width its container offers. `true` — the bar, and
   * every bar written so far — fills it. `false` makes the bar as wide as what
   * it holds, up to that width: an empty one is the search trigger and the
   * funnel, and it grows when the search opens or a chip arrives. Past the
   * container the decision stays with `filtersOverflow`: a second row, or the
   * chip row scrolling. Growth is the content's, and instant — the search's own
   * box still animates inside it.
   * @default true
   */
  fullWidth?: boolean;
  /**
   * The view the bar draws — the theme engine's ladder, not a bar-private list.
   *
   * `desktop` and `tablet` are one composition: search, chips, inline fields and
   * every action at the `sm` control rung, the filtered/total summary shown.
   * `mobile` keeps every one of those parts at `xs` and leaves the summary out.
   *
   * The Add-filter popup is not a bar control and is where the rung stops: its
   * rows stay at the roomy `md` scale, so a thumb tapping checkboxes is not
   * reading 24px rows. Pin `size` and the popup follows it, as it always did —
   * and an explicit `size`, `buttonSize` or `showResultCount` wins on every rung.
   * @default "desktop"
   */
  format?: FilterBarFormat;
  /**
   * The shared control scale for the bar's own pieces — search, chips, inline
   * fields, actions. Left unset, the `format` rung decides it (`sm` on desktop
   * and tablet, `xs` on mobile); passing it wins on every rung, and moves the
   * filter popup with it, as it does today.
   * @default "sm" on desktop and tablet, "xs" on mobile
   */
  size?: ControlSize;
  /** Search and chip accent; also the fallback for buttonTone. @default "blue" */
  color?: TrueColor;
  /** Shared surface treatment. @default "outlined" */
  variant?: PanelProps["variant"];
  /** Surface tint, independent of control accents. @default "neutral" */
  tone?: PanelProps["tone"];
  corner?: PanelProps["corner"];
  /** Shared container inset scale. @default "xs" */
  padding?: PanelProps["padding"];
  transparency?: PanelProps["transparency"];
  glassOpacity?: PanelProps["glassOpacity"];
  vibrancy?: PanelProps["vibrancy"];
  /** Add filter action treatment. @default "outline" */
  buttonVariant?: ButtonProps["variant"];
  /** Clear all, Back and menu Clear treatment. @default "ghost" */
  secondaryButtonVariant?: ButtonProps["variant"];
  /** Menu Done treatment. @default "solid" */
  applyButtonVariant?: ButtonProps["variant"];
  /**
   * Treatment of the expand-search trigger. It always keeps its compact
   * icon-only footprint (`iconOnly` sizing), so no variant widens the
   * collapsed control; the 2.5rem .fb-search box in FilterBar.css holds.
   * @default "icon"
   */
  searchButtonVariant?: ButtonProps["variant"];
  /** Tone of action buttons, search trigger and chip remove buttons. Defaults to color. */
  buttonTone?: TrueColor;
  /**
   * Action button size. Defaults to `size`, which the `format` rung owns; chip
   * remove buttons retain their compact size.
   */
  buttonSize?: ControlSize;
  /** Explicit shared corner override for buttons; omitted preserves each button's shape. */
  buttonCorner?: PanelProps["corner"];
  buttonWeight?: ButtonProps["weight"];
  /** Dashed border on the outline Add filter button. @default true */
  buttonDashed?: boolean;
  /** Filter popup treatment. @default "outlined" */
  menuVariant?: PanelProps["variant"];
  /** Filter popup tint. @default "none" */
  menuTone?: PanelProps["tone"];
  menuCorner?: PanelProps["corner"];
  menuPadding?: PanelProps["padding"];
  /** Applied-chip treatment. @default "soft" */
  chipVariant?: BadgeVariant;
  /** Applied-chip tone. Defaults to color. */
  chipTone?: TrueColor;
  /** Shared spring preset used for search, chips and menu transitions. */
  spring?: ControlSpring;
  /**
   * Draws the bar in placeholder ink (skeleton) or dims the live bar under
   * a Loader overlay (spinner/progress) while results are in flight — same
   * shape either way, nothing jumps when they land. The filter popup
   * closes the moment the bar goes busy.
   * @default false
   */
  loading?: boolean;
  /**
   * Style of the loading indicator, matching Table and ActivityFeed:
   * - `"skeleton"` (default) — the contents are replaced by pulsing
   *   placeholders shaped like the bar's own pieces.
   * - `"spinner"` / `"progress"` — a Loader overlay pinned to the bar;
   *   the real controls stay beneath it behind the scrim.
   * @default "skeleton"
   */
  loaderType?: FilterBarLoaderType;
  /** The bar fill for `loaderType="progress"`, 0–100. */
  loaderProgress?: number;
  /** The label the overlay publishes. @default the kit's "Loading" */
  loadingMessage?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

/**
 * The format ladder as `FilterBar` wears it. Every rung moves a **default** and
 * drops nothing: the bar is the same composition at every rung, wearing one
 * control scale or another.
 *
 * `desktop` and `tablet` are the same view — the whole claim `tablet` makes is
 * that it draws what `desktop` draws, and its test reads the two renders against
 * each other rather than trusting the table. `mobile` is the same parts one rung
 * tighter: `xs` controls, and the filtered/total summary left out, because on a
 * phone that line is width the chips were promised.
 *
 * What no rung reaches is the Add-filter popup: its rows keep the roomy `md`
 * scale, because a thumb tapping a checkbox list is not a bar control.
 */
export const FILTER_BAR_FORMATS = COMPONENT_FORMATS;
export type FilterBarFormat = ComponentFormat;

/** What each rung moves. A rung never drops a part — it wears it smaller. */
const FILTER_BAR_RUNGS: Record<ComponentFormat, {
  /** The bar's own controls: search, chips, inline fields, actions. */
  size: ControlSize;
  /** The trailing filtered/total summary. */
  resultCount: boolean;
  /** Height utility for the skeleton's control-shaped bars, in step with the strip. */
  skeletonBar: string;
}> = {
  desktop: { size: "sm", resultCount: true, skeletonBar: "h-7" },
  tablet: { size: "sm", resultCount: true, skeletonBar: "h-7" },
  mobile: { size: "xs", resultCount: false, skeletonBar: "h-6" },
};

function normalize(filters: FilterBarFilter[], value: FilterBarValue): FilterBarValue {
  return Object.assign(Object.create(null) as FilterBarValue, Object.fromEntries(filters.flatMap(filter => {
    const selected = new Set(Object.prototype.hasOwnProperty.call(value, filter.id) ? value[filter.id] : []);
    if (filter.type === "text") {
      const term = selected.size ? ([...selected][0] ?? "").trim() : "";
      return term ? [[filter.id, [term]]] as [string, string[]][] : [];
    }
    const values = filter.options.filter(option => selected.has(option.value)).map(option => option.value);
    if (filter.type === "single") {
      // One value out of the valueset, and the first *supplied* one wins: a
      // consumer handing over two can never light up two rows.
      const known = new Set(values);
      const first = [...selected].find(entry => known.has(entry));
      return first !== undefined ? [[filter.id, [first]]] as [string, string[]][] : [];
    }
    return values.length ? [[filter.id, values]] : [];
  })));
}

/** Caller-owned filtering with staged menu selections and the existing search API. */
export function FilterBar({
  searchProps, filters, leading, trailing, value, defaultValue = {}, onChange,
  filteredCount, totalCount, itemLabel, color = "blue",
  showSearch = true, showFilterLabel = false, showAddFilter = true, showEmptyState = true,
  showClearAll = true, showResultCount, showMenuCounts = true,
  filtersOverflow = "wrap",
  fullWidth = true,
  format = "desktop",
  size,
  variant = "outlined", tone = "neutral", corner = "rounded-sm", padding = "xs",
  transparency, glassOpacity = "frosted", vibrancy = "medium",
  buttonVariant = "outline", secondaryButtonVariant = "ghost", applyButtonVariant = "solid",
  searchButtonVariant = "icon",
  buttonTone = color, buttonSize, buttonCorner, buttonWeight = "normal", buttonDashed = true,
  menuVariant = "outlined", menuTone = "none", menuCorner, menuPadding,
  chipVariant = "soft", chipTone = color, spring = "snappy",
  loading = false, loaderType = "skeleton", loaderProgress, loadingMessage,
  disabled = false, className, "aria-label": ariaLabel,
}: FilterBarProps) {
  const t = useKitT();
  /* The rung moves *defaults*, never parts — so what it owns is resolved here and
     nowhere else. Destructuring `size = "md"` would make "the caller said md" and
     "nobody said anything" the same value by the time the render runs, and the rung
     could never tell them apart. */
  const rung = FILTER_BAR_RUNGS[format];
  const controlSize = size ?? rung.size;
  const actionSize = buttonSize ?? controlSize;
  /* The popup is not a bar control: the rung stops at the bar's edge, so its rows
     keep the roomy scale a thumb can hit. A caller who pins `size` still moves it,
     exactly as they always did — the rung alone cannot shrink it. */
  const menuSize = size ?? "md";
  const resultCount = showResultCount ?? rung.resultCount;
  const buttonStyle: React.CSSProperties | undefined = buttonCorner === undefined
    ? undefined : { borderRadius: getSurfaceCornerRem(buttonCorner) };
  const actionStyle = { color: buttonTone, size: actionSize, weight: buttonWeight, style: buttonStyle };
  const surfaceClasses = getSurfaceVariantClasses(variant, tone, {
    transparency,
    liquidExtras: classNames(getGlassVibrancyClass(vibrancy), getSurfaceGlassFillClass(tone, glassOpacity)),
  });
  const [internal, setInternal] = useState(defaultValue);
  const applied = normalize(filters, value ?? internal);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [draftText, setDraftText] = useState("");
  const anchor = useRef<HTMLButtonElement>(null);
  const searchRegion = useRef<HTMLDivElement>(null);
  const filtersScroller = useRef<HTMLDivElement>(null);
  const chipRow = useRef<HTMLDivElement>(null);
  const textFieldRefs = useRef(new Map<string, HTMLInputElement | null>());
  const registerTextField = (id: string, element: HTMLInputElement | null) => { textFieldRefs.current.set(id, element); };
  const searchId = useId();
  const [expanded, setExpanded] = useState(Boolean(searchProps.initialValue));
  const searchDisabled = disabled || searchProps.disabled;
  const active = filters.find(filter => filter.id === category);
  const singleActive = active?.type === "single";
  const inlineTextFilters = filters.filter((filter): filter is FilterBarTextFilter => filter.type === "text" && filter.display !== "menu");
  const menuFilters = filters.filter(filter => filter.type !== "text" || filter.display === "menu");
  const motion = CONTROL_SPRING_TOKENS[spring];
  const style = {
    "--fb-duration": `${motion.duration}ms`, "--fb-easing": motion.easing,
    // The scroll edge fade, in step with the kit's own rather than a copy of it.
    "--fb-fade": `${SCROLLAREA_MASK_FADE_PX / 16}rem`,
  } as React.CSSProperties;

  const commit = (next: FilterBarValue) => {
    const normalized = normalize(filters, next);
    if (value === undefined) setInternal(normalized);
    onChange?.(normalized);
  };
  const commitText = (filter: FilterBarTextFilter, term: string) => {
    const next = { ...applied };
    if (term) next[filter.id] = [term]; else delete next[filter.id];
    commit(next);
  };
  const close = (restore = false) => {
    setOpen(false);
    setCategory(null);
    setDraft([]);
    setDraftText("");
    if (restore) anchor.current?.focus();
  };
  const edit = (filter: FilterBarFilter) => {
    setDraft([...(applied[filter.id] ?? [])]);
    setDraftText(applied[filter.id]?.[0] ?? "");
    setCategory(filter.id);
    setOpen(true);
  };
  /** A single-select has no draft: the row activation is the commit, and the
   * popup closes with focus back on the trigger — Done's contract, in one click. */
  const pickSingle = (filter: FilterBarSingleFilter, option: FilterBarOption) => {
    const next = { ...applied };
    if (applied[filter.id]?.[0] === option.value) delete next[filter.id]; else next[filter.id] = [option.value];
    commit(next);
    close(true);
  };
  /** The drill-down's Clear. Text and single carry no staging, so their Clear
   * acts on the value (and closes); the staged arm only empties its draft. */
  const clearActive = (filter: FilterBarFilter) => {
    if (filter.type === "text") { setDraftText(""); return; }
    if (filter.type === "single") {
      const next = { ...applied };
      delete next[filter.id];
      commit(next);
      close(true);
      return;
    }
    setDraft(current => current.filter(entry => filter.options.some(option => option.value === entry && option.disabled)));
  };
  const singleRows = (filter: FilterBarSingleFilter): MenuItem[] => {
    const selected = applied[filter.id]?.[0];
    return filter.options.map(option => ({
      id: option.value, label: option.label, type: "radio",
      checked: selected === option.value, disabled: option.disabled,
      badge: showMenuCounts ? option.count : undefined,
      onCheckedChange: () => pickSingle(filter, option),
    }));
  };
  const previouslyExpanded = useRef(expanded);
  useLayoutEffect(() => {
    if (showSearch && expanded && !previouslyExpanded.current && !searchDisabled) searchRegion.current?.querySelector("input")?.focus();
    previouslyExpanded.current = expanded;
  }, [expanded, searchDisabled, showSearch]);
  useEffect(() => {
    // `loading` joins `disabled`: the overlay does not reach the portal, so
    // a checkbox popup must not float over a bar that has gone busy. The
    // same yield covers a text drill-down whose filter switched to inline.
    if (loading || disabled || !showAddFilter || (category !== null && (!active || active.disabled
      || (active.type === "text" && active.display !== "menu")))) {
      setOpen(false);
      setCategory(null);
      setDraft([]);
      setDraftText("");
    }
  }, [loading, disabled, showAddFilter, category, active]);

  const items: MenuItem[] = active
    ? active.type === "text" ? [] : active.type === "single" ? singleRows(active) : active.options.map(option => ({
      id: option.value, label: option.label, type: "checkbox",
      checked: draft.includes(option.value), disabled: option.disabled,
      badge: showMenuCounts ? option.count : undefined,
      onCheckedChange: checked => setDraft(current => checked
        ? [...new Set([...current, option.value])]
        : current.filter(entry => entry !== option.value)),
    }))
    // An inline text filter needs no menu row — its field is already in the bar.
    : menuFilters.map(filter => ({
      id: filter.id, label: filter.label,
      badge: showMenuCounts && filter.type !== "text" ? filter.count ?? filter.options.length : undefined,
      disabled: filter.disabled, trailing: <CustomIcon icon="ChevronRight" size="sm" />,
      closeOnSelect: false, command: () => edit(filter),
    }));

  const chips = filters.filter(filter => applied[filter.id]?.length).map(filter => ({
    id: filter.id,
    label: filter.type === "text"
      ? `${filter.label}: ${applied[filter.id][0]}`
      : `${filter.label}: ${filter.options.filter(option => applied[filter.id].includes(option.value)).map(option => option.label).join(", ")}`,
    disabled: disabled || filter.disabled,
    edit: () => {
      if (filter.type === "text" && filter.display !== "menu") textFieldRefs.current.get(filter.id)?.focus();
      else edit(filter);
    },
    remove: () => {
      const next = { ...applied };
      delete next[filter.id];
      commit(next);
      anchor.current?.focus();
    },
  }));

  // Only the skeleton mode rewrites the bar; spinner/progress keep the real
  // controls mounted beneath the overlay, so the bar holds its shape from the
  // first frame to the last.
  const showSkeleton = loading && loaderType === "skeleton";

  /* One-row mode: the viewport reports where the row stands, and the stylesheet
     fades the edge there is still content behind. Written to the element rather
     than to state — a scroll must not cost a render, and the fade is paint, not
     data. The content and the viewport are both observed: the row can also be
     squeezed by the search opening beside it, which changes nothing inside. */
  const chipIds = chips.map(chip => chip.id).join("\u0000");
  /* What the caption is made of, and what the row is made of, decided once and
     read in the two places each. The glyph marks a row that *has* content — a
     chip, or an inline field the caller put in the row instead of the menu — so
     it arrives with the first of them and asks for no width before that. The
     word, the divider and a painted empty message are the part a caller pays
     for with `showFilterLabel`, and the group's `aria-label` names the region
     whether or not any of it is on screen. */
  /* A compact bar is the exception, and pays for it: at a footprint of two
     icons, a magnifier beside a dashed button is a toolbar for anything. The
     funnel is what says *this is where the filters are*, and here it is worth
     the 18px and the divider it costs. A full-width bar still spends nothing
     on naming itself until the row has something in it. */
  const showGlyph = showFilterLabel || chips.length > 0 || inlineTextFilters.length > 0 || !fullWidth;
  /* A row's content is what is *painted* in it. A spoken-only empty message is
     not content: an empty row reports itself empty whatever `showEmptyState`
     says, so the scroller's one-chip floor stays off. */
  const rowHasContent = chips.length > 0 || inlineTextFilters.length > 0 || (showEmptyState && showFilterLabel);
  useLayoutEffect(() => {
    if (filtersOverflow !== "scroll" || showSkeleton) return;
    const viewport = filtersScroller.current;
    const row = chipRow.current;
    if (!viewport || !row) return;
    const publish = () => {
      // 1px of slack: fractional layout must not read as a scrollable pixel.
      const max = viewport.scrollWidth - viewport.clientWidth;
      if (max <= 1) { viewport.dataset.fbScroll = "fit"; return; }
      const left = viewport.scrollLeft;
      viewport.dataset.fbScroll = left <= 1 ? "start" : left >= max - 1 ? "end" : "both";
    };
    publish();
    viewport.addEventListener("scroll", publish, { passive: true });
    if (typeof ResizeObserver === "undefined") return () => { viewport.removeEventListener("scroll", publish); };
    const observer = new ResizeObserver(publish);
    observer.observe(row);
    observer.observe(viewport);
    return () => { observer.disconnect(); viewport.removeEventListener("scroll", publish); };
  }, [filtersOverflow, showSkeleton, chipIds, inlineTextFilters.length, showEmptyState, showFilterLabel]);

  /* The chip row's content, in both layouts: chips, the empty message, then the
     inline fields in declaration order. Wrap mode gets it as today's direct
     children of the region; one-row mode puts it under the scroller, leaving the
     divider and the heading outside so a scrolled row never loses its caption. */
  const chipRowContent = <>
    <FilterChips chips={chips} color={chipTone} variant={chipVariant} size={controlSize} buttonTone={buttonTone}
      buttonStyle={buttonStyle} removeLabel={label => t("kit.filterbar.remove", { label })} motion={motion}
      scroller={filtersOverflow === "scroll" ? filtersScroller : undefined} />
    {/* `sr-only` rather than absent: the message is the reader's notice that the
        last chip has gone. Absolute and 1px, it joins neither the row's gap nor
        its height, so a hidden line costs the condensed bar nothing at all.
        (Written as `//` here for a while, it became a text child of the row and
        the bar shipped its own source comment as copy.) */}
    {showEmptyState && !chips.length && <span role="status" className={showFilterLabel ? "text-neutral-400" : "sr-only"}>{t("kit.filterbar.empty")}</span>}
    <div className="fb-text-fields">
      {inlineTextFilters.map(filter => <FilterTextField
        key={filter.id} filter={filter} value={applied[filter.id]?.[0]}
        size={controlSize} color={color} disabled={disabled}
        registerRef={registerTextField} onCommit={term => commitText(filter, term)} />)}
    </div>
  </>;

  return <div role="group" aria-label={ariaLabel ?? t("kit.filterbar.filters")}
    aria-busy={loading || undefined}
    data-fb-overflow={filtersOverflow}
    data-fb-format={format}
    data-fb-width={fullWidth ? undefined : "fit"}
    className={classNames("kit-filter-bar flex min-w-0 flex-wrap items-center gap-2 text-sm", surfaceClasses, getSurfaceCornerClass(corner), getSurfacePaddingClass(padding), loading && "relative", className)} style={style}
    onBlurCapture={event => {
      const menu = (event.target as HTMLElement).closest("[data-menu-owner]");
      const next = event.relatedTarget as Node | null;
      if (open && menu && !menu.contains(next) && !event.currentTarget.contains(next)) close();
    }}
    onKeyDownCapture={event => {
      // Let native Tab reach the footer instead of Menu closing on the first option.
      if (open && active && event.key === "Tab") event.stopPropagation();
      // ArrowLeft means caret in a text input, Back in the drill-down.
      if (open && category && event.key === "ArrowLeft" && !(event.target instanceof HTMLInputElement)) {
        event.preventDefault(); event.stopPropagation(); setCategory(null); setDraft([]);
      }
      if (open && event.key === "Escape") {
        event.preventDefault(); event.stopPropagation(); close(true);
      }
    }}>
    {leading !== undefined && <div className="fb-slot" hidden={showSkeleton} inert={showSkeleton}>{leading}</div>}
    {/* The search field stays mounted (hidden) under the skeleton exactly
        the way collapse keeps its query — unmounting SearchBar would drop
        what the user typed just because results are being refetched. */}
    <div ref={searchRegion} className="fb-search" data-expanded={expanded} hidden={!showSearch || showSkeleton} inert={!showSearch || showSkeleton}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)
          && !event.currentTarget.querySelector("input")?.value) setExpanded(false);
      }}>
      {/* iconOnly is deliberate for every variant: it pins the compact
          icon sizing so the trigger always fits the collapsed .fb-search
          footprint — the treatment may change, the footprint never does. */}
      <Button {...actionStyle} variant={searchButtonVariant} iconOnly leadingIcon="Search"
        aria-label={t("kit.filterbar.search")} aria-expanded={expanded} aria-controls={searchId}
        disabled={searchDisabled} className="fb-search-trigger" hidden={expanded}
        onClick={() => setExpanded(true)} />
      <div id={searchId} className="fb-search-input" inert={!expanded} aria-hidden={!expanded}>
        <SearchBar size={controlSize} color={color} {...searchProps} disabled={searchDisabled} />
      </div>
    </div>
    {showSkeleton && <FilterBarSkeleton bar={rung.skeletonBar} summary={resultCount} />}
    {/* The filters region and the action group stay mounted (hidden + inert)
        under the skeleton too — the search region's contract, widened:
        uncommitted typing in a text field and consumer state inside the
        slots survive the refetch. */}
    <div className="fb-filters" hidden={showSkeleton} inert={showSkeleton}>
      {showSearch && showGlyph && <span aria-hidden="true" className="h-5 border-l border-neutral-200 dark:border-neutral-700" />}
      {showGlyph && <span data-fb-caption className="flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M3 4h18l-7 8v8l-4-2v-6Z" /></svg>{showFilterLabel && t("kit.filterbar.filters")}</span>}
      {filtersOverflow === "scroll"
        ? <ScrollArea horizontal vertical={false} className="fb-filters-scroll" viewportRef={filtersScroller}
          // With nothing in the row there is nothing to scroll, and the floor
          // would read as a void beside the caption. It applies to a row that
          // has content, and to nothing else.
          data-fb-row={rowHasContent ? "content" : "empty"}>
          <div className="fb-chip-row" ref={chipRow}>{chipRowContent}</div>
        </ScrollArea>
        : chipRowContent}
    </div>
    <div className="fb-actions" hidden={showSkeleton} inert={showSkeleton}>
      {showAddFilter && <Button {...actionStyle} ref={anchor} variant={buttonVariant} leadingIcon="Add"
        disabled={disabled || !menuFilters.length} className={classNames(buttonCorner === undefined && "rounded-full", buttonDashed && buttonVariant === "outline" && "border-dashed")}
        aria-haspopup="menu" aria-expanded={open}
        onClick={() => { if (open) close(); else { setCategory(null); setOpen(true); } }}
        onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); setCategory(null); setOpen(true); } }}>
        {t("kit.filterbar.add")}
      </Button>}
      {showClearAll && chips.length > 0 && <Button {...actionStyle} variant={secondaryButtonVariant} disabled={disabled} onClick={() => { commit({}); anchor.current?.focus(); }}>{t("kit.filterbar.clearAll")}</Button>}
      {/* `self-center` opts out of the group's stretch (FilterBar.css): the
          divider is a rule between the actions and the count, not a control,
          and pulling it to the group's full height would outshout them. */}
      {resultCount && <span className="self-center border-l border-neutral-200 pl-2 text-neutral-400 dark:border-neutral-700" role="status">
        {t("kit.filterbar.summary", { filtered: filteredCount, total: totalCount, items: itemLabel ?? t("kit.filterbar.items") })}
      </span>}
    </div>
    <Menu key={category ?? "categories"} popup anchorRef={anchor} open={open && !disabled && showAddFilter}
      onOpenChange={next => { if (!next) close(); }} items={items} width={320} size={menuSize}
      variant={menuVariant} tone={menuTone} corner={menuCorner} padding={menuPadding}
      className="fb-menu" style={style} aria-label={active?.label ?? t("kit.filterbar.filterBy")}
      renderItem={active && active.type !== "text" ? item => <>
        {/* The checkbox arm paints a box for its multi-pick; the single arm
            drops the border and keeps only the check, so the valueset reads
            as a checkmark menu with both arms' labels and counts aligned. */}
        <span aria-hidden="true" className={classNames("inline-flex h-4 w-4 shrink-0 items-center justify-center", !singleActive && "rounded border border-neutral-300 dark:border-neutral-600")}>{item.checked && <CustomIcon icon="Check" size="xs" />}</span>
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.badge != null && <span className="shrink-0 text-xs text-neutral-400">{item.badge}</span>}
      </> : undefined}
      header={active ? active.type === "text"
        ? <div className="flex flex-col gap-2">
          <Button {...actionStyle} variant={secondaryButtonVariant} leadingIcon="ChevronLeft" onClick={() => { setCategory(null); setDraft([]); setDraftText(""); }} aria-label={t("kit.filterbar.back")}><span className="uppercase tracking-wide">{active.label}</span></Button>
          <FilterMenuInput filter={active} draft={draftText} onChangeDraft={setDraftText}
            size={menuSize} color={color} disabled={disabled} onCommit={() => { commit({ ...applied, [active.id]: [draftText] }); close(true); }} />
        </div>
        : <Button {...actionStyle} variant={secondaryButtonVariant} leadingIcon="ChevronLeft" onClick={() => { setCategory(null); setDraft([]); }} aria-label={t("kit.filterbar.back")}><span className="uppercase tracking-wide">{active.label}</span></Button>
        : <span className="px-3 text-xs uppercase tracking-wide text-neutral-400">{t("kit.filterbar.filterBy")}</span>}
      footer={active ? <div className="flex items-center justify-between">
        <Button {...actionStyle} variant={secondaryButtonVariant} onClick={() => clearActive(active)}>{t("kit.filterbar.clear")}</Button>
        {/* Nothing is staged on the single arm — a row already applied itself,
            so there is nothing for Done to confirm. */}
        {active.type !== "single" && <Button {...actionStyle} variant={applyButtonVariant} onClick={() => { commit(active.type === "text" ? { ...applied, [active.id]: [draftText] } : { ...applied, [active.id]: draft }); close(true); }}>{t("kit.filterbar.done")}</Button>}
      </div> : undefined} />
    {trailing !== undefined && <div className="fb-slot" hidden={showSkeleton} inert={showSkeleton}>{trailing}</div>}

    {/* The overlay pins to the root itself — no wrapper node: the root is
        the flex-wrap layout, and an extra box would sit between the flex
        container and its items. Being absolute, the Loader's own padding can
        neither stretch nor clip the strip, and its `rounded-[inherit]` picks
        up the bar's corner. The scrim node is also the interaction floor;
        `aria-busy` on the root carries the signal, so the controls are not
        inerted (same contract as Table and the feed). */}
    {loading && loaderType !== "skeleton" && (
      <Loader
        overlay
        variant={loaderType === "progress" ? "progress" : "spinner"}
        color={color}
        progress={loaderProgress}
        aria-label={loadingMessage ?? t("kit.spinner.loading")}
      />
    )}
  </div>;
}

/**
 * Placeholder drawn by `loaderType="skeleton"`: the bar's own pieces in
 * placeholder ink — search capsule, divider, "Filters" label bar, two chip
 * pills, the add-button ring and the summary bar. The control-shaped bars take
 * their height from the rung, and the summary bar is painted only on a rung that
 * will paint the real one: the promise is that the shape does not change when
 * results land, and a bar standing in for a 24px `xs` strip at 28px — or holding
 * the room where no summary is ever going to be — breaks it. The row's own line
 * box holds the strip height steady while results are in flight.
 */
const FilterBarSkeleton: React.FC<{ bar: string; summary: boolean }> = ({ bar, summary }) => (
  <div aria-hidden="true" className="flex min-w-0 flex-1 flex-wrap items-center gap-2 animate-pulse motion-reduce:animate-none">
    <SkeletonBar width="2.5rem" height={bar} />
    <SkeletonBar width="1px" height="h-5" />
    <SkeletonBar width="4rem" />
    <SkeletonBar width="5rem" height={bar} />
    <SkeletonBar width="6rem" height={bar} />
    <span className="flex-1" />
    <SkeletonBar width="6rem" height={bar} />
    {summary && <SkeletonBar width="5rem" />}
  </div>
);

interface FilterTextFieldProps {
  filter: FilterBarTextFilter;
  /** The applied term, if any. */
  value: string | undefined;
  size: ControlSize;
  color: TrueColor;
  disabled: boolean;
  registerRef: (id: string, element: HTMLInputElement | null) => void;
  onCommit: (term: string) => void;
}

/**
 * Inline entry field for a `type: "text"` filter. Typing stays local —
 * nothing is emitted per keystroke — until Enter or blur commits the
 * trimmed term (empty omits the key); Escape reverts to the applied value.
 * Externally driven changes (Clear all, chip remove, controlled value)
 * sync the field while it is not being edited.
 */
const FilterTextField: React.FC<FilterTextFieldProps> = ({ filter, value, size, color, disabled, registerRef, onCommit }) => {
  const [editing, setEditing] = useState<string | null>(null);
  const text = editing ?? value ?? "";
  const commitField = () => {
    const term = text.trim();
    if ((value ?? "") !== term) onCommit(term);
    setEditing(null);
  };
  const { className, ...inputProps } = filter.inputProps ?? {};
  return <span className="fb-text-field">
    <Input
      ref={element => { registerRef(filter.id, element); }}
      size={size} color={color}
      {...inputProps}
      className={classNames("w-full", className)}
      aria-label={inputProps["aria-label"] ?? filter.label}
      disabled={disabled || filter.disabled || inputProps.disabled}
      value={text}
      onChange={event => setEditing(event.target.value)}
      onBlur={event => { commitField(); inputProps.onBlur?.(event); }}
      onKeyDown={event => {
        inputProps.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Enter") { event.preventDefault(); commitField(); }
        else if (event.key === "Escape") { event.preventDefault(); setEditing(null); }
      }}
    />
  </span>;
};

interface FilterMenuInputProps {
  filter: FilterBarTextFilter;
  draft: string;
  onChangeDraft: (value: string) => void;
  size: ControlSize;
  color: TrueColor;
  disabled: boolean;
  onCommit: () => void;
}

/**
 * The drill-down's draft field, stacked under the Back button in the Menu
 * header — outside the keyboard-handled list, so typing is never menu
 * typeahead. Enter commits, exactly like the footer Done.
 */
const FilterMenuInput: React.FC<FilterMenuInputProps> = ({ filter, draft, onChangeDraft, size, color, disabled, onCommit }) => {
  const { className, ...inputProps } = filter.inputProps ?? {};
  // The Menu remounts this header per drill-down (keyed view), so focusing on
  // mount is the autoFocus equivalent without the a11y-lint violation.
  const fieldRef = useRef<HTMLInputElement>(null);
  useEffect(() => { fieldRef.current?.focus(); }, []);
  return <Input
    ref={fieldRef}
    size={size} color={color}
    {...inputProps}
    className={classNames("w-full", className)}
    aria-label={inputProps["aria-label"] ?? filter.label}
    disabled={disabled || filter.disabled || inputProps.disabled}
    value={draft}
    onChange={event => onChangeDraft(event.target.value)}
    onKeyDown={event => {
      inputProps.onKeyDown?.(event);
      if (!event.defaultPrevented && event.key === "Enter") { event.preventDefault(); onCommit(); }
    }}
  />;
};

interface Chip { id: string; label: string; disabled?: boolean; edit: () => void; remove: () => void }
/** One frame of slack: the exit timer must never clip the tail of the collapse. */
const EXIT_GRACE_MS = 32;
type SpringTokens = (typeof CONTROL_SPRING_TOKENS)[keyof typeof CONTROL_SPRING_TOKENS];
function FilterChips({ chips, color, variant, size, buttonTone, buttonStyle, removeLabel, motion, scroller }: { chips: Chip[]; color: TrueColor; variant: BadgeVariant; size: ControlSize; buttonTone: TrueColor; buttonStyle?: React.CSSProperties; removeLabel: (label: string) => string; motion: SpringTokens; scroller?: React.RefObject<HTMLElement | null> }) {
  const [visible, setVisible] = useState(chips);
  const region = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<string, number>());
  const signature = chips.map(chip => chip.id).join("\u0000");
  // Two identities, two jobs. The ids say *who* is here — that is what an exit
  // waits for. The ids and their labels say what the row *looks* like — the only
  // thing the FLIP below is allowed to react to. A single signature for both is
  // what made a chip animate twice: the exit timer re-rendered, and an effect
  // with no dependencies replayed the row from positions captured mid-collapse.
  const layout = chips.map(chip => `${chip.id}\u0001${chip.label}`).join("\u0002");
  useEffect(() => {
    // A removed chip stays mounted for one motion so its column can collapse;
    // the grace frame keeps the timer from cutting the settle short.
    const live = new Set(chips.map(chip => chip.id));
    const timer = setTimeout(() => setVisible(current => current.filter(chip => live.has(chip.id))), motion.duration + EXIT_GRACE_MS);
    return () => clearTimeout(timer);
  }, [signature, motion]);
  useLayoutEffect(() => {
    setVisible(current => {
      // Live chips follow the caller's order; a chip that has left `chips` stays
      // in the row, right where it was, because that node is the one the
      // stylesheet collapses — dropping it here would cancel the exit. The
      // previous `[...chips, ...ghosts]` instead appended the ghosts, so removing
      // a middle chip teleported it to the end of the row and its neighbours
      // jumped a whole frame before anything had animated.
      const merged = [...chips];
      current
        .filter(old => !chips.some(next => next.id === old.id))
        .forEach(ghost => {
          // Re-insert after the last chip that was already to its left.
          const before = current.slice(0, current.indexOf(ghost)).map(entry => entry.id)
            .filter(id => merged.some(entry => entry.id === id)).pop();
          merged.splice(before ? merged.findIndex(entry => entry.id === before) + 1 : 0, 0, ghost);
        });
      return merged;
    });
  }, [layout]);
  // FLIP covers the one thing the CSS collapse cannot: a chip whose *label*
  // changed width ("Status: Online" → "Status: Online, Offline") slides its
  // neighbours over instead of snapping them. Two rules keep it from doubling
  // up with the stylesheet. It measures on every commit — FLIP's before-state
  // has to be the previous frame, or an unrelated reflow (the search expanding,
  // the actions rewrapping) leaves a stale `left` that the next chip change
  // then bills to the wrong chip as a 48px slide. And it only ever *animates*
  // on a commit that changed the row's shape, so the exit timer and any parent
  // re-render record quietly instead of replaying motion a second after the
  // chip had already arrived. A chip on its way out is the stylesheet's to
  // animate, never this one's.
  const previousLayout = useRef(layout);
  useLayoutEffect(() => {
    const reshaped = previousLayout.current !== layout;
    previousLayout.current = layout;
    if (typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = new Map<string, number>();
    // Positions are kept in the scroll content, not in the viewport: `left`
    // alone makes a scroll of the row look like every chip has slid, and the bar
    // would animate chips nobody touched. `left + scrollLeft` is invariant under
    // scrolling, mid-smooth-scroll included.
    const drift = scroller?.current?.scrollLeft ?? 0;
    region.current?.querySelectorAll<HTMLElement>("[data-chip]").forEach(element => {
      const key = element.dataset.chip!;
      const left = element.getBoundingClientRect().left + drift;
      const previous = positions.current.get(key);
      if (reshaped && previous !== undefined && previous !== left && element.dataset.exiting !== "true") {
        element.animate?.([{ transform: `translateX(${previous - left}px)` }, { transform: "translateX(0)" }], { duration: motion.duration, easing: motion.easing });
      }
      next.set(key, left);
    });
    positions.current = next;
  });
  /* One-row mode: the filter you just added is the most important thing on the
     bar, so the row brings it in. Only an *arrival* moves the row — a chip on its
     way out stays mounted a beat to collapse, and must not drag the row with it —
     and a row that already fits it scrolls not at all. The bar mounting with
     filters already applied saw nothing arrive, so it sits where it is.
     `scrollIntoView` is deliberately unused: it may scroll an ancestor, and the
     bar has no business moving the page. */
  const seen = useRef<Set<string> | null>(null);
  useLayoutEffect(() => {
    // What this watches is the row as *rendered*, not `chips`: a chip entering
    // the row first has to be admitted to `visible` by the merge above, and an
    // effect keyed on `chips` goes looking for a node the commit has not
    // inserted yet. Watching `visible` runs one commit later, when there is a
    // node to measure — and `visible` is also where a departing chip lingers its
    // one motion, which is precisely the frame that must not move the row, so a
    // ghost is dropped here rather than trusted.
    const before = seen.current;
    seen.current = new Set(visible.map(entry => entry.id));
    const viewport = scroller?.current;
    if (before === null || !viewport) return;
    const arrived = visible.filter(entry => !before.has(entry.id) && chips.some(chip => chip.id === entry.id));
    const last = arrived[arrived.length - 1];
    if (!last) return;
    const element = [...(region.current?.querySelectorAll<HTMLElement>("[data-chip]") ?? [])]
      .find(node => node.dataset.chip === last.id);
    if (!element) return;
    const bringIn = () => {
      // The chip may have left again, or the row with it, before this runs.
      if (!element.isConnected || !seen.current?.has(last.id)) return;
      const box = viewport.getBoundingClientRect();
      const edge = element.getBoundingClientRect();
      /* The least the window has to move to make room: forward by whatever hangs
         past the tail, backward by whatever fell behind the head — but never so
         far forward that the head ends up behind the window's own left edge. A
         window at its floor is narrower than a chip, and a chip whose start is
         hidden is a chip you cannot read, however neatly its tail is framed. */
      const delta = edge.right > box.right
        ? Math.min(edge.right - box.right, edge.left - box.left)
        : edge.left < box.left ? edge.left - box.left : 0;
      // Less than a pixel is rounding, not a chip the reader cannot see. The
      // check matters because of the entry below: a chip is inserted at
      // `@starting-style`'s collapsed width and spends one motion widening, so
      // the first read is the chip at nearly nothing — and scrolling the row by
      // that much is motion nobody asked for, leaving the chip still clipped.
      if (Math.abs(delta) < 1) return;
      const smooth = typeof matchMedia === "undefined" || !matchMedia("(prefers-reduced-motion: reduce)").matches;
      viewport.scrollTo({ left: viewport.scrollLeft + delta, behavior: smooth ? "smooth" : "auto" });
    };
    bringIn();
    // A row that has just gained a chip therefore has to read it twice: once now,
    // which is right for a chip that lands at full width (a re-mount, a row that
    // was already scrolled), and once when the widening transition ends, which is
    // the only reading of where the chip will actually sit. With motion reduced
    // the transition is switched off, no event ever arrives, and the reading
    // above was already the last one.
    element.addEventListener("transitionend", bringIn, { once: true });
    return () => element.removeEventListener("transitionend", bringIn);
  }, [visible, scroller]);
  return <div ref={region} className="contents">{visible.map(old => {
    const chip = chips.find(current => current.id === old.id);
    const entry = chip ?? old;
    return <span key={entry.id} data-chip={entry.id} className="fb-chip" data-exiting={!chip} inert={!chip} aria-hidden={!chip}>
      <Badge tone={color} variant={variant} size={size} ring={false} className="max-w-full py-1">
        <span className="flex min-w-0 items-center gap-1">
          <button type="button" disabled={entry.disabled} className="min-w-0 truncate rounded-full px-1 py-1 focus-visible:outline focus-visible:outline-2 disabled:opacity-50" onClick={entry.edit}>{entry.label}</button>
          <Button variant="icon" size="xs" color={buttonTone} style={buttonStyle} leadingIcon="Close" disabled={entry.disabled} aria-label={removeLabel(entry.label)} onClick={entry.remove} />
        </span>
      </Badge>
    </span>;
  })}</div>;
}
export default FilterBar;
