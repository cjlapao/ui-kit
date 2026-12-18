import React, { useEffect, useMemo, useRef, useState } from "react";
import classNames from "classnames";
import IconButton from "./IconButton";
import Panel from "./Panel";
import SearchBar from "./SearchBar";
import ScrollArea from "./ScrollArea";
import Spinner from "./Spinner";
import Tabs, { type TabItem } from "./Tabs";
import { SmartVariableBadge } from "./SmartVariableParts";
import { useSurfaceText } from "../contexts/SurfaceContext";
import { useKitT } from "../i18n";
import {
  PANEL_TONE_FOR_FIELD,
  type OptionRowTone,
  resolveOptionRowWash,
  getSurfaceTriggerTokens,
  isGlassSurface,
} from "../theme/Theme";
import { groupToVariables } from "../utils/smartVariables";
import { SHEET_GRABBER_CLASS, SHEET_GRABBER_ROW_CLASS } from "./thumbRung";
import type {
  ControlSize,
  SurfaceCorner,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "../theme/Theme";
import type {
  SmartVariable,
  SmartVariableGroup,
  SmartVariableResolver,
} from "../types/Variables";

/**
 * The rows a group shows under a query — the one filter the card and its
 * field host agree on. Exported because `VariablePicker` counts the same
 * rows to move its keyboard cursor and must never count them differently.
 */
export const filterGroupVariables = (
  group: SmartVariableGroup | undefined,
  query: string,
): SmartVariable[] => {
  if (!group) return [];
  const variables = groupToVariables(group);
  const term = query.trim().toLowerCase();
  if (!term) return variables;
  return variables.filter(
    (v) =>
      v.name.toLowerCase().includes(term) ||
      (v.label ?? "").toLowerCase().includes(term) ||
      (v.description ?? "").toLowerCase().includes(term),
  );
};

export interface VariableMenuProps {
  /** The groups to offer, one tab each. */
  groups: SmartVariableGroup[];
  onSelect: (variable: SmartVariable) => void;
  onClose?: () => void;
  /** Shows each variable's resolved value beside it. */
  resolve?: SmartVariableResolver;
  /** Accent colour. @default "blue" */
  tone?: TrueColor;
  /**
   * The hue the variable rows wear under the pointer. Unset keeps the
   * neutral `POPUP_ROW_WASH` blend — the list doctrine: a per-group tone
   * wash would read as selection across a menu. An explicit hue (or
   * `"selected"`, which follows the row's effective tone — the group hue
   * when it names one) is the caller overruling that doctrine on purpose.
   * @default undefined
   */
  optionHoverTone?: OptionRowTone;
  /**
   * Scale of the search field, matched to the control that opened the menu
   * so the two do not look like different widgets stacked on each other.
   * Only visible with `searchBar`. @default "md"
   */
  size?: ControlSize;
  /**
   * The card's own surface. Standalone callers pick one directly;
   * composites like `SmartInput` resolve their `"auto"` through
   * `SURFACE_VARIANT_FOR_FIELD` and hand over the winner — a glass field
   * gets a glass card, a flat one an outlined card.
   * @default "elevated"
   */
  variant?: SurfaceVariant;
  /**
   * The card's tone. `"auto"` keeps the field default (neutral); an
   * explicit tone tints the card.
   * @default "auto"
   */
  panelTone?: "auto" | SurfaceTone;
  /**
   * The hue the *search field's* fill wears, when it should disagree with
   * `tone`. It is not the card's fill — that is `variant` and `panelTone`.
   * @default "none" — whatever the variant paints today
   */
  inputFillTone?: TrueColor;
  /**
   * The card's radius, on the shared corner scale — `"auto"` resolves to
   * the theme's container corner through `Panel`; composites pass their
   * `panelCorner` straight through.
   * @default "auto"
   */
  corner?: SurfaceCorner;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;

  // ── Query & host driving ───────────────────────────────────────────────────
  /**
   * The card's filter, controlled. The `VariablePicker` field owns the one
   * query (its input filters this card live); docked hosts leave it unset
   * and use the built-in `SearchBar` instead. `initialSearch` seeds the
   * uncontrolled variant, exactly as the docked card always did.
   */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** Pre-fills the built-in search box — used when the card is opened by typing. */
  initialSearch?: string;
  /**
   * Show the card's own `SearchBar`. The field host turns it off — the
   * field *is* the search — while `SmartInput`/`MarkdownEditor` keep it.
   * @default true
   */
  searchBar?: boolean;
  /**
   * Spinner row in place of the list — the caller is still fetching groups.
   * @default false
   */
  loading?: boolean;
  /**
   * Controlled group tab — the field host keeps tab state so it knows which
   * rows are on screen (and can light the right one). Unset: the card
   * remembers its own tab, as it always did docked.
   */
  activeSource?: string;
  onActiveSourceChange?: (id: string) => void;
  /**
   * The keyboard cursor row within the active group's visible list, when a
   * host drives it (the field's combobox). Unset: no cursor — a docked card
   * under a SearchBar is clicked, not arrowed.
   */
  activeIndex?: number;
  /** Option element ids, so the host's `aria-activedescendant` can point here. */
  getOptionId?: (index: number) => string;
  /** Id for the listbox element — the target of a field host's `aria-controls`. */
  listId?: string;
  /**
   * Pixel cap for the rows' scroll region — a viewport-aware host (the
   * field, through `useAnchoredPopupPosition`) tightens the card's 16rem
   * when the popup opens near the bottom edge. Unset keeps `max-h-64`.
   */
  listMaxHeight?: number;

  title?: string;
  /**
   * Draw the card as a bottom sheet: full-bleed instead of the 26rem card,
   * square corners so the host's wrapper clip owns the radius, a grabber
   * above the header, and thumb-height rows.
   *
   * Only a host that has opened the card as a sheet sets this — today that is
   * `VariablePicker` on its `mobile` rung. It is additive on purpose: the
   * card's composition does not change and `SmartInput` and `MarkdownEditor`,
   * which dock this same card beside their carets, never pass it and keep
   * rendering exactly what they render today.
   * @default false
   */
  sheet?: boolean;
  className?: string;
}

const VariableRow: React.FC<{
  variable: SmartVariable;
  tone: TrueColor;
  optionHoverTone?: OptionRowTone;
  resolve?: SmartVariableResolver;
  onSelect: (variable: SmartVariable) => void;
  /** The keyboard cursor, when a host drives one (see `activeIndex`). */
  active?: boolean;
  optionId?: string;
  /** Thumb-height rows, for the sheet rung (see `VariableMenuProps.sheet`). */
  thumb?: boolean;
}> = ({
  variable,
  tone,
  optionHoverTone,
  resolve,
  onSelect,
  active,
  optionId,
  thumb,
}) => {
  const surface = useSurfaceText();
  const trigger = getSurfaceTriggerTokens(tone);
  const resolution = resolve?.(variable);
  // Resolved against the row's effective tone — the group hue when it names
  // one — so `"selected"` follows the colour the badge and tab already wear.
  const rowWash = resolveOptionRowWash({ optionHoverTone, tone });

  return (
    <button
      type="button"
      role="option"
      id={optionId}
      aria-selected={active || undefined}
      data-active={active || undefined}
      // Combobox doctrine: presses never move focus — the field host owns
      // it. A docked card loses nothing: its hosts dismiss on the document's
      // pointer, not on blur.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onSelect(variable)}
      className={classNames(
        "flex w-full cursor-pointer flex-col items-start gap-1 rounded-lg px-3 py-2.5 text-left transition",
        // The thumb floor, and only on the sheet: a row the finger has to hit
        // on a phone clears 44px. A row with a resolved value grows past it.
        thumb && "min-h-11",
        // The list doctrine, not the surface-trigger family: option rows
        // wash neutral on hover. A tone wash here - tinted per group, so
        // one tab hovers green and the next purple - reads as selection
        // across a menu. The colour identity already rides the badge, the
        // tab and the focus ring. An explicit `optionHoverTone` is the
        // caller overruling that doctrine on purpose.
        rowWash.hover,
        // The cursor's wash is the keyboard's marker — a mouse click already
        // answered itself, so the host parks the cursor at -1 on mouse and
        // this only ever lights rows the arrows moved to (Picker's doctrine).
        active && rowWash.cursor,
        trigger.focusRing,
      )}
    >
      <span className="flex w-full items-center gap-2">
        <span
          className={classNames(
            "truncate text-sm font-medium",
            surface.heading,
          )}
        >
          {variable.label || variable.name}
        </span>
        {resolution && (
          <span
            className={classNames(
              "ml-auto max-w-[45%] shrink-0 truncate font-mono text-xs",
              resolution.state === "missing" ? "text-rose-500" : surface.muted,
            )}
          >
            {variable.secret ? "••••••" : resolution.value || "—"}
          </span>
        )}
      </span>
      {variable.description && (
        <span className={classNames("line-clamp-2 text-xs", surface.muted)}>
          {variable.description}
        </span>
      )}
      <SmartVariableBadge
        variable={variable}
        mode="token"
        flagMissing={false}
      />
    </button>
  );
};

/**
 * The complex variable card — header, per-group tabs, scrollable rows with
 * token badges and resolved values. `VariablePicker` attaches it under its
 * field (query controlled, `searchBar` off); `SmartInput` and
 * `MarkdownEditor` dock it beside their carets with their own SearchBar.
 * One card, one level of dropdown, every consumer.
 */
export const VariableMenu: React.FC<VariableMenuProps> = ({
  groups,
  onSelect,
  onClose,
  resolve,
  tone = "blue",
  optionHoverTone,
  size = "md",
  variant = "elevated",
  panelTone = "auto",
  inputFillTone,
  corner = "auto",
  raisedSurface = false,
  query,
  onQueryChange,
  initialSearch = "",
  searchBar = true,
  loading = false,
  activeSource: activeSourceProp,
  onActiveSourceChange,
  activeIndex,
  getOptionId,
  listId,
  listMaxHeight,
  title,
  sheet = false,
  className,
}) => {
  const t = useKitT();
  // The query is controlled when a field host owns it; the docked hosts
  // never pass one and keep the card's own state, seeded by initialSearch.
  const [ownQuery, setOwnQuery] = useState(initialSearch);
  const search = query ?? ownQuery;
  const setSearch = onQueryChange ?? setOwnQuery;
  const searchRef = useRef(search);
  useEffect(() => {
    searchRef.current = search;
  }, [search]);
  // Reopening with a typed filter has to replace the previous search — the
  // uncontrolled variant only (a controlled host sets its own query).
  useEffect(() => {
    if (query === undefined) setOwnQuery(initialSearch);
  }, [initialSearch, query]);

  // The tab is controlled by a field host that needs to know which rows are
  // on screen; self-remembered otherwise, surviving group-list identity
  // changes like the card always did.
  const [ownTab, setOwnTab] = useState(groups[0]?.id ?? "");
  const activeTab = activeSourceProp ?? ownTab;
  useEffect(() => {
    if (!groups.some((group) => group.id === activeTab)) {
      setOwnTab(groups[0]?.id ?? "");
    }
  }, [groups, activeTab]);

  const tabs = useMemo<TabItem[]>(() => {
    return groups.map((group) => {
      const variables = filterGroupVariables(group, search);
      // Only the tab on screen is the combobox's listbox — a hidden panel
      // must not offer ids the host's aria-activedescendant could point to.
      const isActive = group.id === activeTab;

      return {
        id: group.id,
        label: group.label,
        icon: group.icon,
        badge: variables.length ? String(variables.length) : undefined,
        panel: (
          // The kit's own scroll area — the same virtual overlay bars the
          // tab lanes get — capped at 16rem here, which a `max-h` frame
          // only can because the ScrollArea viewport inherits the cap.
          <ScrollArea
            className="max-h-64"
            variant="hover"
            tabIndex={-1}
            contentClassName="p-2"
            // A viewport-aware host tightens the 16rem cap near the bottom
            // edge; the inline cap only ever sits under the class ceiling.
            style={
              listMaxHeight != null
                ? { maxHeight: listMaxHeight }
                : undefined
            }
          >
            {loading ? (
              <EmptyRow>
                <span className="inline-flex items-center justify-center gap-2">
                  <Spinner
                    size="xs"
                    color={tone}
                    thickness="thin"
                    aria-hidden="true"
                  />
                  {t("kit.variablepicker.loading")}
                </span>
              </EmptyRow>
            ) : variables.length === 0 ? (
              <EmptyRow>
                {group.emptyMessage ??
                  (search.trim()
                    ? t("kit.variablepicker.noMatches", { term: search })
                    : t("kit.variablepicker.noGroupVariables", {
                        label: group.label.toLowerCase(),
                      }))}
              </EmptyRow>
            ) : (
              <div
                className="flex flex-col gap-0.5"
                role="listbox"
                id={isActive ? listId : undefined}
                aria-label={title ?? t("kit.variablepicker.title")}
              >
                {variables.map((variable, index) => (
                  <VariableRow
                    key={variable.fullToken}
                    variable={variable}
                    tone={group.tone ?? tone}
                    optionHoverTone={optionHoverTone}
                    resolve={resolve}
                    onSelect={onSelect}
                    active={isActive && activeIndex === index}
                    optionId={isActive ? getOptionId?.(index) : undefined}
                    thumb={sheet}
                  />
                ))}
              </div>
            )}
          </ScrollArea>
        ),
      };
    });
  }, [
    groups,
    search,
    activeTab,
    loading,
    resolve,
    tone,
    optionHoverTone,
    onSelect,
    activeIndex,
    getOptionId,
    listId,
    listMaxHeight,
    title,
    t,
  ]);

  // Escape closes - unless the search box still holds text, where the key
  // belongs to SearchBar's clear. The ladder: first Escape empties the
  // box (its handler runs first, no stopPropagation), the next closes.
  // Inside SmartInput this stays inert - its own Escape handler closes
  // the docked card regardless.
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && onClose) {
      if (searchRef.current) return;
      e.preventDefault();
      onClose();
    }
  };

  return (
    // A Panel, so the card is one of the kit's own rather than a hard-coded
    // `bg-white border-slate-200` box with no dark mode — and it takes the
    // container family's surfaces, so a composite can make it read as the
    // field's own furniture.
    <Panel
      variant={variant}
      tone={panelTone === "auto" ? PANEL_TONE_FOR_FIELD : panelTone}
      // On the sheet the host's wrapper clips a top-only radius; a card
      // rounded at its bottom edge against the screen edge shows a gap.
      corner={sheet ? "none" : corner}
      padding="none"
      raisedSurface={raisedSurface}
      scrollable={false}
      className={classNames(
        // Full-bleed on the sheet — a sheet that keeps a 26rem card floating
        // in the middle of it is a dropdown with a scrim over it.
        sheet ? "w-full max-w-full" : "w-[26rem] max-w-[calc(100vw-2rem)]",
        className,
      )}
      onKeyDown={handleKeyDown}
    >
      {sheet && (
        // The drag affordance, and deliberately not a control: this cut does
        // not drag-to-dismiss, and a grabber that promises a gesture it does
        // not perform is worse than none. `aria-hidden` so a reader is never
        // told about a thing they cannot use.
        <div aria-hidden="true" className={SHEET_GRABBER_ROW_CLASS}>
          <span className={SHEET_GRABBER_CLASS} />
        </div>
      )}
      <Header
        title={title ?? t("kit.variablepicker.title")}
        onClose={onClose}
      />

      {searchBar && (
        <div className="px-4 py-3">
          <SearchBar
            size={size}
            color={tone}
            fillTone={inputFillTone}
            // The same pairing every composite observes from the other side:
            // an input inside glass is glass, so the search box takes the
            // glass treatment when the card it lives in is glass.
            variant={isGlassSurface(variant) ? "glass" : undefined}
            autoSearch
            debounceMs={0}
            initialValue={initialSearch}
            placeholder={t("kit.variablepicker.searchPlaceholder")}
            onSearch={setSearch}
          />
        </div>
      )}

      {groups.length === 0 ? (
        <EmptyRow>
          {loading
            ? t("kit.variablepicker.loading")
            : t("kit.variablepicker.noVariables")}
        </EmptyRow>
      ) : (
        <div className="px-2 pb-2">
          <Tabs
            items={tabs}
            // The controlled tab is the field host's; uncontrolled hosts
            // read and write the card's own remembered tab.
            value={activeTab}
            onChange={(id) =>
              onActiveSourceChange ? onActiveSourceChange(id) : setOwnTab(id)
            }
            variant="minimal"
            color={tone}
          />
        </div>
      )}
    </Panel>
  );
};

VariableMenu.displayName = "VariableMenu";

const Header: React.FC<{ title: string; onClose?: () => void }> = ({
  title,
  onClose,
}) => {
  const t = useKitT();
  const surface = useSurfaceText();
  return (
    <div className="flex items-center justify-between gap-2 border-b border-black/5 px-4 py-3 dark:border-white/10">
      <h3 className={classNames("text-sm font-semibold", surface.heading)}>
        {title}
      </h3>
      {onClose && (
        <IconButton
          icon="Close"
          size="xs"
          variant="ghost"
          color="neutral"
          onClick={onClose}
          srLabel={t("kit.variablepicker.close")}
        />
      )}
    </div>
  );
};

const EmptyRow: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const surface = useSurfaceText();
  return (
    <div className={classNames("p-6 text-center text-sm", surface.muted)}>
      {children}
    </div>
  );
};

export default VariableMenu;
