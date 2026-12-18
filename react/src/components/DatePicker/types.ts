import { COMPONENT_FORMATS } from "../../theme/Theme";
import type { ComponentFormat, SurfaceTone } from "../../theme/Theme";
import type React from "react";
import type {
  ControlSize,
  GlowIntensity,
  InputVariant,
  SurfaceCorner,
  SurfaceVariant,
  TrueColor,
  ValidationStatus,
} from "../../theme/Theme";
import type {
  DatePickerSelectionMode,
  DatePickerValue,
} from "../../../../common/utils/dates";

export type { DatePickerValue, DatePickerSelectionMode };

/**
 * The selection shapes the kit ships today. PrimeVue's `multiple` mode and the
 * time picker are deliberately out of v1 — see the design spec
 * (`docs/superpowers/specs/2026-08-28-datepicker-design.md`); the value type
 * already leaves room for a `Date[]` to be added without breaking callers.
 */
export const DATEPICKER_SELECTION_MODES: readonly DatePickerSelectionMode[] = [
  "single",
  "range",
];

export const DATEPICKER_APPEND_TO = ["body", "self"] as const;
export type DatePickerAppendTo = (typeof DATEPICKER_APPEND_TO)[number];

/**
 * The format ladder as `DatePicker` wears it — see
 * `DatePicker/datePickerFormat.ts` for what each rung renders.
 *
 * `desktop` is the field and the anchored card exactly as drawn today: `h-8`
 * day cells, `h-9` month and year cells, the `h-5` trailing buttons, the
 * field's own `sizeToken` heights, and the panel positioned by
 * `useOverlayPosition`. `tablet` keeps all of that and stands every one of those
 * targets on a 40px box, for a pointer that is not a thumb. `mobile` puts the
 * targets on the kit's 44px thumb floor, sets the input to `text-base` so iOS
 * does not zoom the page when the field takes focus, and — the one structural
 * change — turns the anchored card into a full-bleed bottom sheet with a
 * grabber, because a card anchored under a field near the bottom of a phone has
 * no room to open into.
 *
 * Nothing is dropped at any rung. `showOtherMonths` days, the weekday header,
 * the Today/Clear bar, the month and the year picker ride into `mobile`: the
 * sheet changes where the calendar lives, not what is in it. The grabber is the
 * sheet's only addition, and it is `aria-hidden` decoration — the dialog already
 * has its name.
 */
export const DATEPICKER_FORMATS = COMPONENT_FORMATS;
export type DatePickerFormat = ComponentFormat;

/**
 * The native `value`/`defaultValue`/`onChange` are the component's own
 * (value-based) props, so they are `Omit`ted from the input attributes rather
 * than shadowed — a shadowed name would spread the native one over the
 * component's (brief §5.9).
 */
export interface DatePickerProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "size" | "color" | "className" | "value" | "defaultValue" | "onChange"
> {
  // ── Selection ─────────────────────────────────────────────────────────────
  /** @default "single" */
  selectionMode?: DatePickerSelectionMode;
  /** Controlled value. `Date | null` (single) or `[Date, Date | null] | null` (range). */
  value?: DatePickerValue;
  /** Initial value when uncontrolled. */
  defaultValue?: DatePickerValue;
  /** Fires on every commit: calendar pick, valid typed date, Today, Clear. */
  onChange?: (value: DatePickerValue) => void;
  /**
   * date-fns token format for the input text — the *date* format, not the
   * format ladder. This component's `format` is the kit's shared view prop
   * (`ComponentFormat`), and the ladder's name is not forkable per component;
   * the token format moved here so both can exist.
   *
   * @default "MMM d, yyyy"
   */
  dateFormat?: string;
  /**
   * The kit's shared view prop — see `DATEPICKER_FORMATS` for what each rung
   * renders. `undefined` is `desktop`, which is the component as drawn today.
   *
   * `tablet` and `mobile` put every target on the pointer's 40px and the thumb's
   * 44px floor, grow the field's glyphs one step with the boxes they sit in — a
   * floored box holding a 20px glyph reads as a padded field rather than a
   * thumb-sized one — and take the field's own vertical padding out, so its height
   * is the floor rather than the floor plus padding — while `mobile` additionally
   * lays the calendar on the bottom edge as a sheet and takes the input to
   * `text-base`. Nothing is dropped at any rung.
   *
   * It also still accepts the **deprecated** date-fns token format, because this
   * prop used to be only that: a caller mid-migration may pass `"d MMMM yyyy"`,
   * and a value that is not a rung name is read as the token. The two cannot be
   * confused — date-fns throws on an unrecognised word, so no legal token has
   * ever been `"desktop"`, `"tablet"` or `"mobile"`.
   *
   * @deprecated for the token meaning: use `dateFormat`, which wins when both
   * are given. The rung meaning is not deprecated; it is the reason this name was
   * freed.
   */
  format?: ComponentFormat | string;

  // ── Constraints ───────────────────────────────────────────────────────────
  /** Earliest selectable day. `Date` or ISO-ish string. */
  minDate?: Date | string;
  /** Latest selectable day. `Date` or ISO-ish string. */
  maxDate?: Date | string;
  /** Never-selectable weekdays, `getDay()` numbering (0 = Sunday). */
  disabledDays?: number[];
  /** Never-selectable dates, or a predicate. */
  disabledDates?: Date[] | ((date: Date) => boolean);
  /** First column of the grid. @default 1 (Monday) */
  weekStartsOn?: 0 | 1;

  // ── Calendar display ──────────────────────────────────────────────────────
  /** Draw leading/trailing other-month days. @default true */
  showOtherMonths?: boolean;
  /** Make other-month days selectable. @default false */
  selectOtherMonths?: boolean;
  /** Clear icon in the field while a value is set. @default false */
  showClear?: boolean;
  /**
   * Today + Clear footer row. The buttons follow the field's surface, tone
   * and size — with the glass *panel* taking precedence — see
   * `BUTTON_VARIANT_FOR_FIELD` in `CalendarPanel`.
   * @default false
   */
  showButtonBar?: boolean;
  /** Render the panel in place — no input, no portal. @default false */
  inline?: boolean;
  /** Focus of the input opens the overlay. @default true */
  showOnFocus?: boolean;
  /** Where the overlay mounts. @default "body" (portal, Picker positioning) */
  appendTo?: DatePickerAppendTo;
  /** Close after a single pick. @default true */
  hideOnSelect?: boolean;
  /** Close after a range is completed. @default false */
  hideOnRangeSelection?: boolean;

  // ── Field system — the same box `Input` draws ─────────────────────────────
  /** @default "md" */
  size?: ControlSize;
  /** Accent for the focus border/ring and the selected days. @default "blue" */
  tone?: TrueColor;
  /** Alias for `tone`, matching `Input` and `SearchBar`. */
  color?: TrueColor;
  /** @default "flat" */
  variant?: InputVariant;
  /**
   * The hue the field's *fill* wears, when it should disagree with `tone`.
   *
   * State colours stay with `tone` — focus border, ring, icons and the glow all
   * follow it — while the fill follows this hue through the variant's own
   * recipe: `glass` keeps its sheerness, `gradient` its blur, `flat` and
   * `elevated` their border, and `underline` has no box to paint. `neutral`
   * means the variant's own resting fill.
   * In `ghost`, only the washes follow this hue — the hover rim is an
   * affordance the pointer asks for, so it stays in `tone`. The calendar popup
   * is a `Panel` and keeps its own `panelTone`/`panelVariant`, which this does
   * not touch.
   * It is the field's own surface: today's date, the selected day and the range
   * ends keep following `tone`, so a rose field still marks the calendar in
   * blue.
   * @default "none" — whatever the variant paints today
   */
  inputFillTone?: TrueColor;
  /** How prominent the gradient glow is. @default `"subtle"` (`DEFAULT_GLOW_INTENSITY`). */
  glowIntensity?: GlowIntensity;
  /** Start colour of the gradient glow. Defaults to the tone's 600 shade. */
  gradientFrom?: string;
  /** End colour of the gradient glow. Defaults to the tone's 400 shade. */
  gradientTo?: string;
  /** @default "none" */
  validationStatus?: ValidationStatus;
  leadingIcon?: string | React.ReactElement;
  /** Classes for the field box — the element carrying border, fill and radius. */
  className?: string;
  /** Classes for the inner `<input>` itself. */
  inputClassName?: string;
  /** Drop the surface entirely — used by `InputGroup`. */
  unstyled?: boolean;

  // ── States ────────────────────────────────────────────────────────────────
  // (No `loading`: a date is chosen, not fetched. The calendar has no state
  // to wait into — an async value arrives through `value` like any other.)
  /** @default false */
  readonly?: boolean;
  /** @default false */
  disabled?: boolean;

  // ── Panel family — the calendar surface ───────────────────────────────────
  /**
   * The calendar's surface. `"auto"` follows the field's own variant through
   * `SURFACE_VARIANT_FOR_FIELD` — a glass field gets a glass calendar, a
   * flat field an outlined one.
   * @default "auto" (the calendar reads as the field's own furniture)
   */
  panelVariant?: "auto" | SurfaceVariant;
  /**
   * Panel fill tone; the selected days use the field `tone` instead.
   * `"auto"` resolves to neutral — the field's accent already lives in the
   * selected days, so a following panel does not stack another tint.
   * @default "auto"
   */
  panelTone?: "auto" | SurfaceTone;
  /** @default `"auto"` — the theme's container corner (no radius pinned) */
  panelCorner?: SurfaceCorner;
  panelClassName?: string;
  /**
   * Forwarded to the calendar's Panel — forces at least the first
   * nested-panels depth step so a tinted calendar stays visible on a
   * matching background. See Panel's `raisedSurface`.
   * @default false
   */
  raisedSurface?: boolean;

  // ── Events & copy ─────────────────────────────────────────────────────────
  onShow?: () => void;
  onHide?: () => void;
  /** Fires with the raw text while it cannot be parsed. */
  onInvalidInputChange?: (text: string) => void;
  /** Accessible name for the input. @default the `placeholder` or "Date" */
  ariaLabel?: string;
  /** Accessible name for the calendar panel. Derived from the mode by default. */
  panelAriaLabel?: string;
  /** Button bar copy. @default "Today" / "Clear" */
  todayButtonLabel?: React.ReactNode;
  clearButtonLabel?: React.ReactNode;
}
