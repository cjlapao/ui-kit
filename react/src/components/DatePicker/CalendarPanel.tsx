import type { SurfaceTone } from "../../theme/Theme";
import React, { useEffect, useRef } from "react";
import classNames from "classnames";
import Panel from "../Panel";
import Button, { type ButtonVariant } from "../Button";
import IconButton from "../IconButton";
import {
  getDecadeRange,
  isDateSelectable,
  isValueEmpty,
  type DateConstraints,
  type DatePickerSelectionMode,
  type DatePickerValue,
  type DayCell,
} from "../../../../common/utils/dates";
import { getMonthNames } from "../../../../common/i18n/dates";
import { useKitEngine } from "../../i18n";
import { useSurfaceText } from "../../contexts/SurfaceContext";
import {
  DEFAULT_SURFACE_CORNER,
  isGlassSurface,
  type ControlSize,
  type InputVariant,
  type SurfaceCorner,
  type SurfaceVariant,
  type TrueColor,
} from "../../theme/Theme";
import DayGrid from "./DayGrid";
import { useRovingGrid } from "./useRovingGrid";
import type { DatePickerRung } from "./datePickerFormat";
import { SHEET_GRABBER_CLASS, SHEET_GRABBER_ROW_CLASS } from "../thumbRung";

export type CalendarView = "date" | "month" | "year";

export interface CalendarPanelProps {
  /** DOM id of the panel — the input's `aria-controls` target. */
  id: string;
  panelVariant: SurfaceVariant;
  panelTone: SurfaceTone;
  panelCorner: SurfaceCorner;
  panelClassName?: string;
  /** Forwarded to the body Panel — forces at least the first nested-panels depth step so a tinted card stays visible on a matching background. See Panel's `raisedSurface`. @default false */
  raisedSurface?: boolean;
  /** Field accent — selected cells, focus rings and the button bar. */
  tone: TrueColor;
  /**
   * The field's own surface, so the Today/Clear buttons read as part of the
   * field (same idea as SplitView's search mapping): solid for the boxed
   * surfaces, ghost for ghost, outline for underline. When the *panel* is a
   * glass surface the buttons go glass or ghost instead — a solid chip on
   * glass reads as a mistake, whatever the field's own variant is.
   */
  fieldVariant: InputVariant;
  /** The field's size — the button bar follows it, `xs` riding up to `sm`. */
  fieldSize: ControlSize;
  view: CalendarView;
  viewMonth: number;
  viewYear: number;
  weekStartsOn: 0 | 1;
  showOtherMonths?: boolean;
  cells: DayCell[];
  constraints: DateConstraints;
  value: DatePickerValue;
  selectionMode: DatePickerSelectionMode;
  today: Date;
  disabled?: boolean;
  inline?: boolean;
  /**
   * The `mobile` rung's bottom sheet. Turns the anchored card into the sheet's
   * card: square top corners off the viewport edge, full width instead of
   * `max-content`, `aria-modal` because the scrim and the scroll lock really do
   * make the page behind unreachable, and the grabber on top. `inline` never
   * becomes a sheet, so this is false there whatever the rung says.
   */
  isSheet?: boolean;
  showButtonBar?: boolean;
  ariaLabel?: string;
  todayButtonLabel?: React.ReactNode;
  clearButtonLabel?: React.ReactNode;
  onMonthNav: (delta: number) => void;
  onYearNav: (delta: number) => void;
  /** Title buttons — switch between the date/month/year views. */
  onSwitchView: (view: CalendarView) => void;
  /** Month cell click — navigate to that month (v1: never selects). */
  onPickMonth: (month: number) => void;
  /** Year cell click — navigate to that year's month view (v1: never selects). */
  onPickYear: (year: number) => void;
  onPickDate: (date: Date) => void;
  onToday: () => void;
  onClear: () => void;
  onEscape: () => void;
  /**
   * The format ladder's rung, resolved once by `DatePicker` and handed down —
   * see `DATEPICKER_FORMATS` in ./types. Required rather than defaulted so the
   * calendar and the field can never be reading different rungs; at `desktop`
   * every floor in it is `undefined`, which is what keeps the card today's card.
   */
  rung: DatePickerRung;
}

const NavButton: React.FC<{
  label: string;
  icon: string;
  onClick: () => void;
  disabled?: boolean;
  tone: TrueColor;
  /** The panel surface decides glass vs ghost — tone stays the field's. */
  panelVariant: SurfaceVariant;
  /** The rung's floor for this square target; `undefined` at desktop. */
  floorClass?: string;
}> = ({ label, icon, onClick, disabled, tone, panelVariant, floorClass }) => (
  <IconButton
    icon={icon}
    variant={isGlassSurface(panelVariant) ? "glass" : "ghost"}
    color={tone}
    size="sm"
    // The rung floors the box; `size="sm"` still owns the glyph inside it.
    className={floorClass}
    tooltip={label}
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
  />
);

/**
 * The calendar surface. The chrome is a real `Panel` (brief objective 1):
 * `panelVariant`/`panelTone`/`panelCorner` ride the surface family, and the
 * `SurfaceProvider` it publishes is what lets the weekday row and titles pick
 * copy that survives a glass or liquid-glass fill.
 */
/**
 * Which `Button` variant the Today/Clear buttons take for the field's own
 * surface — the same "reads as part of the thing it belongs to" idea as
 * SplitView's search mapping. The boxed field surfaces (flat, elevated,
 * gradient) all mean "solid control", so they land on `solid`; ghost stays
 * ghost, the underline's single rule matches `outline`. The field's `glass`
 * is `ghost` on the button scale — and whatever the field is, a *glass
 * panel* wins the override below: solids and dark fills float on glass
 * surfaces like debris.
 */
const BUTTON_VARIANT_FOR_FIELD: Record<InputVariant, ButtonVariant> = {
  flat: "solid",
  elevated: "solid",
  gradient: "solid",
  ghost: "ghost",
  underline: "outline",
  glass: "glass",
};

const CalendarPanel: React.FC<CalendarPanelProps> = ({
  id,
  panelVariant,
  panelTone,
  panelCorner = DEFAULT_SURFACE_CORNER,
  panelClassName,
  raisedSurface = false,
  tone,
  fieldVariant,
  fieldSize,
  view,
  viewMonth,
  viewYear,
  weekStartsOn,
  showOtherMonths = true,
  cells,
  constraints,
  value,
  selectionMode,
  today,
  disabled = false,
  inline = false,
  isSheet = false,
  showButtonBar = false,
  ariaLabel,
  todayButtonLabel,
  clearButtonLabel,
  onMonthNav,
  onYearNav,
  onSwitchView,
  onPickMonth,
  onPickYear,
  onPickDate,
  onToday,
  onClear,
  onEscape,
  rung,
}) => {
  const footerButtonVariant: ButtonVariant =
    isGlassSurface(panelVariant) &&
    BUTTON_VARIANT_FOR_FIELD[fieldVariant] !== "ghost"
      ? "glass"
      : BUTTON_VARIANT_FOR_FIELD[fieldVariant];

  const i18n = useKitEngine();
  const monthNames = getMonthNames(i18n.locale);
  const monthNamesShort = getMonthNames(i18n.locale, true);
  const surfaceText = useSurfaceText();
  const panelRef = useRef<HTMLDivElement>(null);

  // ── Month view ────────────────────────────────────────────────────────────

  const monthCells = Array.from({ length: 12 }, (_, index) => ({
    index,
    selectable: isDateSelectable(new Date(viewYear, index, 15), constraints),
  }));
  const isMonthSelected = (index: number): boolean => {
    const months: Date[] = [];
    if (Array.isArray(value)) {
      if (value[0]) months.push(value[0]);
      if (value[1]) months.push(value[1]);
    } else if (value) {
      months.push(value);
    }
    return months.some(
      (d) => d.getFullYear() === viewYear && d.getMonth() === index,
    );
  };
  const monthActiveKey = monthCells.findIndex((cell) =>
    isMonthSelected(cell.index),
  );

  // ── Year view ─────────────────────────────────────────────────────────────

  const [decadeStart] = getDecadeRange(viewYear);
  const yearCells = Array.from({ length: 10 }, (_, i) => {
    const year = decadeStart + i;
    return {
      year,
      selectable: isDateSelectable(new Date(year, 5, 15), constraints),
    };
  });
  const isYearSelected = (year: number): boolean => {
    const years: number[] = [];
    if (Array.isArray(value)) {
      if (value[0]) years.push(value[0].getFullYear());
      if (value[1]) years.push(value[1].getFullYear());
    } else if (value) {
      years.push(value.getFullYear());
    }
    return years.includes(year);
  };
  const yearActiveKey = yearCells.findIndex((cell) =>
    isYearSelected(cell.year),
  );

  // Roving tabindex per view — one active cell each.
  const monthRoving = useRovingGrid({
    keys: monthCells.map((c) => String(c.index)),
    isDisabled: (key) => !monthCells[Number(key)]?.selectable,
    activeKey: monthActiveKey >= 0 ? String(monthActiveKey) : null,
  });
  const yearRoving = useRovingGrid({
    keys: yearCells.map((c) => String(c.year)),
    isDisabled: (key) => !yearCells[Number(key) - decadeStart]?.selectable,
    activeKey:
      yearActiveKey >= 0 ? String(yearCells[yearActiveKey].year) : null,
  });

  // Landing focus after a view switch (title button click) or a decade/year
  // nav from the keyboard.
  const pendingFocus = useRef<CalendarView | null>(null);
  useEffect(() => {
    if (!pendingFocus.current) return;
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target === "month") monthRoving.focusActive();
    if (target === "year") yearRoving.focusActive();
  }, [view, viewYear, viewMonth]);

  const handleMonthKeydown = (event: React.KeyboardEvent, index: number) => {
    switch (event.key) {
      case "ArrowUp":
      case "ArrowDown": {
        event.preventDefault();
        const next = index + (event.key === "ArrowDown" ? 3 : -3);
        if (next < 0 || next > 11) {
          onYearNav(event.key === "ArrowDown" ? 1 : -1);
          pendingFocus.current = "month";
          return;
        }
        if (monthCells[next]?.selectable) monthRoving.move(String(next));
        return;
      }
      case "ArrowLeft":
      case "ArrowRight": {
        event.preventDefault();
        const next = index + (event.key === "ArrowRight" ? 1 : -1);
        if (next < 0 || next > 11) {
          onYearNav(event.key === "ArrowRight" ? 1 : -1);
          pendingFocus.current = "month";
          return;
        }
        if (monthCells[next]?.selectable) monthRoving.move(String(next));
        return;
      }
      case "PageUp":
      case "PageDown":
        event.preventDefault();
        onYearNav(event.key === "PageDown" ? 1 : -1);
        pendingFocus.current = "month";
        return;
      case "Escape":
        event.preventDefault();
        onEscape();
        return;
      default:
        return;
    }
  };

  const handleYearKeydown = (event: React.KeyboardEvent, index: number) => {
    switch (event.key) {
      case "ArrowUp":
      case "ArrowDown": {
        event.preventDefault();
        const next = index + (event.key === "ArrowDown" ? 2 : -2);
        if (next < 0 || next > 9) {
          onYearNav(event.key === "ArrowDown" ? 10 : -10);
          pendingFocus.current = "year";
          return;
        }
        if (yearCells[next]?.selectable)
          yearRoving.move(String(yearCells[next].year));
        return;
      }
      case "ArrowLeft":
      case "ArrowRight": {
        event.preventDefault();
        const next = index + (event.key === "ArrowRight" ? 1 : -1);
        if (next < 0 || next > 9) {
          onYearNav(event.key === "ArrowRight" ? 10 : -10);
          pendingFocus.current = "year";
          return;
        }
        if (yearCells[next]?.selectable)
          yearRoving.move(String(yearCells[next].year));
        return;
      }
      case "PageUp":
      case "PageDown":
        event.preventDefault();
        onYearNav(event.key === "PageDown" ? 10 : -10);
        pendingFocus.current = "year";
        return;
      case "Escape":
        event.preventDefault();
        onEscape();
        return;
      default:
        return;
    }
  };

  // Tab cycles inside the panel; Escape closes and refocuses the input.
  const handlePanelKeydown = (event: React.KeyboardEvent) => {
    if (event.key !== "Tab") return;
    const panelEl = panelRef.current;
    if (!panelEl) return;
    const focusables = Array.from(
      panelEl.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [tabindex="0"]',
      ),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    event.preventDefault();
    if (event.shiftKey) {
      (active === first || !active ? last : active).focus();
    } else {
      const index = active ? focusables.indexOf(active) : -1;
      const next =
        index < 0 || index === focusables.length - 1
          ? first
          : focusables[index + 1];
      next.focus();
    }
  };

  // ── Cell class helpers (same state system as the day grid) ────────────────

  const toneFocusRing = `focus-visible:ring-${tone}-400`;

  const viewCellClass = (selected: boolean, selectable: boolean) =>
    classNames(
      "flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors duration-200",
      // Month and year cells are tiles: both dimensions carry the floor, and the
      // three-column and two-column grids leave the phone ample room for it.
      rung.viewCellClass,
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset",
      toneFocusRing,
      selected
        ? `bg-${tone}-700 text-white dark:bg-${tone}-400 dark:text-neutral-950`
        : selectable
          ? "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          : "cursor-not-allowed text-neutral-300 dark:text-neutral-700",
    );

  const decadeEnd = decadeStart + 9;
  const headerTitle =
    view === "date" ? (
      <>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            onSwitchView("month");
            pendingFocus.current = "month";
          }}
          aria-label={i18n.t("kit.datepicker.chooseMonthNow", {
            month: monthNames[viewMonth],
            year: viewYear,
          })}
          className={classNames(
            "rounded-md px-2 py-1 text-sm font-semibold transition-colors duration-200",
            rung.titleFloorClass,
            surfaceText.heading,
            "hover:bg-neutral-100 dark:hover:bg-neutral-800",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset",
            toneFocusRing,
          )}
        >
          {monthNames[viewMonth]}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            onSwitchView("year");
            pendingFocus.current = "year";
          }}
          aria-label={i18n.t("kit.datepicker.chooseYearNow", {
            year: viewYear,
          })}
          className={classNames(
            "rounded-md px-2 py-1 text-sm font-semibold transition-colors duration-200",
            rung.titleFloorClass,
            surfaceText.heading,
            "hover:bg-neutral-100 dark:hover:bg-neutral-800",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset",
            toneFocusRing,
          )}
        >
          {viewYear}
        </button>
      </>
    ) : view === "month" ? (
      <span
        className={classNames(
          "px-2 text-sm font-semibold",
          surfaceText.heading,
        )}
      >
        {viewYear}
      </span>
    ) : (
      <span
        className={classNames(
          "px-2 text-sm font-semibold",
          surfaceText.heading,
        )}
      >
        {decadeStart} – {decadeEnd}
      </span>
    );

  const empty = isValueEmpty(value);
  const todayDisabled = !isDateSelectable(today, constraints);

  const content = (
    <>
      {view === "date" && (
        <DayGrid
          cells={cells}
          weekStartsOn={weekStartsOn}
          showOtherMonths={showOtherMonths}
          tone={tone}
          value={value}
          selectionMode={selectionMode}
          constraints={constraints}
          rung={rung}
          isSheet={isSheet}
          onPickDate={onPickDate}
          onMonthNav={onMonthNav}
          onYearNav={onYearNav}
          onEscape={onEscape}
        />
      )}
      {/* A flat set of month buttons is a labelled group of toggle
          buttons — not a grid (no rows/cells), and the selected state
          belongs on the button role as aria-pressed. */}
      {view === "month" && (
        <div
          className="grid grid-cols-3 gap-1.5"
          role="group"
          aria-label={i18n.t("kit.datepicker.chooseMonth")}
        >
          {monthCells.map((cell, index) => (
            <button
              key={cell.index}
              ref={monthRoving.registerRef(String(cell.index))}
              type="button"
              tabIndex={monthRoving.tabIndexFor(index)}
              disabled={disabled || !cell.selectable}
              aria-pressed={isMonthSelected(cell.index) || undefined}
              aria-disabled={!cell.selectable || undefined}
              onClick={() => onPickMonth(cell.index)}
              onKeyDown={(event) => handleMonthKeydown(event, index)}
              className={viewCellClass(
                isMonthSelected(cell.index),
                cell.selectable,
              )}
            >
              {monthNamesShort[cell.index]}
            </button>
          ))}
        </div>
      )}
      {view === "year" && (
        <div
          className="grid grid-cols-2 gap-1.5"
          role="group"
          aria-label={i18n.t("kit.datepicker.chooseYear")}
        >
          {yearCells.map((cell, index) => (
            <button
              key={cell.year}
              ref={yearRoving.registerRef(String(cell.year))}
              type="button"
              tabIndex={yearRoving.tabIndexFor(index)}
              disabled={disabled || !cell.selectable}
              aria-pressed={isYearSelected(cell.year) || undefined}
              aria-disabled={!cell.selectable || undefined}
              onClick={() => onPickYear(cell.year)}
              onKeyDown={(event) => handleYearKeydown(event, index)}
              className={viewCellClass(
                isYearSelected(cell.year),
                cell.selectable,
              )}
            >
              {cell.year}
            </button>
          ))}
        </div>
      )}
    </>
  );

  const navDisabled = disabled;

  return (
    <Panel
      variant={panelVariant}
      tone={panelTone}
      corner={isSheet ? "none" : panelCorner}
      padding="none"
      scrollable={false}
      raisedSurface={raisedSurface}
      className={classNames(
        // The card sizes to its content; the sheet takes the width it is given,
        // and the day grid inside is already `w-full`, so the seven columns share
        // the phone instead of crowding a 320px card.
        isSheet ? "w-full" : "w-[max-content] min-w-[236px]",
        panelClassName,
      )}
    >
      <div
        ref={panelRef}
        id={id}
        role={inline ? undefined : "dialog"}
        // Only the sheet is modal: the anchored card leaves the page behind
        // clickable and the field keeps its own focus, so claiming modality there
        // would be a lie the screen reader would repeat.
        aria-modal={isSheet ? true : undefined}
        aria-label={ariaLabel}
        onKeyDown={handlePanelKeydown}
        className="w-full"
      >
        {isSheet && (
          // The grabber says "this slides", and it is the sheet's only added
          // furniture. Decoration, so `aria-hidden` — the dialog already has its
          // name, and a second "Choose a date" read out would be noise.
          <div aria-hidden="true" className={SHEET_GRABBER_ROW_CLASS}>
            <span className={SHEET_GRABBER_CLASS} />
          </div>
        )}
        <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-1">
          <NavButton
            label={
              view === "date"
                ? "Previous month"
                : view === "month"
                  ? "Previous year"
                  : "Previous decade"
            }
            icon="ChevronLeft"
            disabled={navDisabled}
            tone={tone}
            panelVariant={panelVariant}
            floorClass={rung.navFloorClass}
            onClick={() =>
              view === "date"
                ? onMonthNav(-1)
                : view === "month"
                  ? onYearNav(-1)
                  : onYearNav(-10)
            }
          />
          <div className="flex min-w-0 items-center gap-1">{headerTitle}</div>
          <NavButton
            label={
              view === "date"
                ? "Next month"
                : view === "month"
                  ? "Next year"
                  : "Next decade"
            }
            icon="ChevronRight"
            disabled={navDisabled}
            tone={tone}
            panelVariant={panelVariant}
            floorClass={rung.navFloorClass}
            onClick={() =>
              view === "date"
                ? onMonthNav(1)
                : view === "month"
                  ? onYearNav(1)
                  : onYearNav(10)
            }
          />
        </div>
        <div className="px-3 pb-3">{content}</div>
        {showButtonBar && (
          <div
            className={classNames(
              "flex items-center justify-between gap-2 border-t px-3 py-2",
              surfaceText.divider,
            )}
          >
            <Button
              variant={footerButtonVariant}
              size={fieldSize === "xs" ? "sm" : fieldSize}
              color={tone}
              onClick={onToday}
              disabled={disabled || todayDisabled}
            >
              {todayButtonLabel ?? i18n.t("kit.datepicker.today")}
            </Button>
            <Button
              variant={footerButtonVariant}
              size={fieldSize === "xs" ? "sm" : fieldSize}
              color={tone}
              onClick={onClear}
              disabled={disabled || empty}
            >
              {clearButtonLabel ?? i18n.t("kit.datepicker.clear")}
            </Button>
          </div>
        )}
      </div>
    </Panel>
  );
};

export default CalendarPanel;
