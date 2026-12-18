import { COMPONENT_FORMATS, type ComponentFormat } from "../../theme/Theme";
import type { IconSize } from "../../types/Icon";
import { pickSquareFloor, pickThumbFloor } from "../thumbRung";

/**
 * What `DatePicker` draws on each rung of the theme's format ladder.
 *
 * The ladder is the theme's (`common/theme/ComponentFormat.ts`); this is the
 * dressing table this one component reads. Every field is a *default*: a rung
 * moves what the component uses when the caller stayed silent and never
 * overrides what the caller pinned — which is why every desktop entry is
 * `undefined`. `undefined` is how "the desktop render is today's render, byte
 * for byte" is guaranteed instead of hoped for: the desktop rung asks for
 * nothing, so the classes in the file are the classes that render.
 *
 * Nothing is dropped at any rung. `showOtherMonths` days, the weekday header,
 * the Today/Clear bar and the month and year pickers all ride into `mobile`,
 * where the card changes anchoring instead of changing its contents. What the
 * rung does is put every target on a thumb-sized box and — the one typographic
 * change in the whole batch — set the input to `text-base`, because below 16px
 * iOS zooms the viewport when a field takes focus.
 */
export type DatePickerRung = {
  isMobile: boolean;
  isTablet: boolean;
  /**
   * Day cells — the control a thumb actually hits, so it gets the full 44px of
   * height. The width is not floored here: seven cells at 44px plus the panel's
   * own 24px of padding is 332px, which a 390px phone affords and a 320px one
   * does not, and a grid that overflows its sheet clips a whole weekday column
   * behind the sheet's `overflow-hidden`. So the height is the rung's promise and
   * the width is the sheet's: the bottom sheet lets the grid fill the row
   * (`w-full`, added by `DayGrid`), and each of the seven columns is then as wide
   * as the phone can spare — 53px on a 400px screen, 44px from 332px up, and on
   * anything narrower, the widest cell that phone has ever had. The anchored
   * card keeps `h-8 w-8` at `desktop` and `min-h-10 min-w-10` at `tablet`, where
   * 7 × 40 + 24 = 304 fits the 320px card the card is capped at.
   */
  dayCellClass: string | undefined;
  /** Month and year picker cells, which are tiles and so need both dimensions. */
  viewCellClass: string | undefined;
  /** The prev/next `IconButton`s. Square, and the glyph is deliberately left alone
   * where the field's glyphs are not: a chevron floating in a header is chrome, and
   * 20px in a 44px box is what iOS's own month picker draws. Against the field's
   * text it reads differently — see `fieldGlyph`. */
  navFloorClass: string | undefined;
  /** The month and year title buttons that switch views. Linear: they are as
   * wide as their text, and a wide-enough button is already half the target. */
  titleFloorClass: string | undefined;
  /** The field's trailing buttons — clear and calendar toggle, both `h-5 w-5`
   * (20px) at the default size, the two smallest targets in the component. The
   * glyphs inside them grow with the box: see `fieldGlyph`. */
  fieldButtonClass: string | undefined;
  /**
   * The field's three glyphs — the leading icon and the clear and toggle glyphs —
   * one step up the icon scale at `tablet` and `mobile`, and `undefined` at
   * `desktop`, where they are `sizeToken.icon`.
   *
   * This is the half of flooring a box that is easy to forget. At the default size
   * the toggle is a 20px box around a 20px glyph: it fills it. Floored to 44px with
   * the glyph left at 20px, the glyph floats with 12px of air on each side, and the
   * field reads as one with more padding inside it than the desktop version — which
   * is what a reader sees and calls out, not `min-h-11`. Growing the glyph to 24px
   * (the kit's `md`, and what a `lg` field already draws) puts it back to the same
   * proportion a control glyph has everywhere else in the kit.
   */
  fieldGlyph: IconSize | undefined;
  /**
   * The trailing buttons' gap from the text. `ml-2` separates two 20px boxes; a
   * floored box carries its own air, so at the rungs the margin collapses to
   * nothing instead of stacking on top of it. The dead band between the text and
   * the glyph is then ~10px on a phone against the desktop field's 8px, rather
   * than the ~20px a floored box with its gap still attached produces.
   */
  fieldGapClass: string | undefined;
  /** The field's own box. Linear, so a caller's `className` height still wins. */
  fieldFloorClass: string | undefined;
  /**
   * The field's vertical padding at the rungs: `py-0`, replacing the size token's
   * `py-*` rather than sitting beside it — two `py-*` classes are a
   * same-specificity fight the stylesheet's order decides, so appending would
   * silently lose. `undefined` at `desktop`.
   *
   * This is the difference between a 44px field and a 60px one. The rung floors the
   * trailing button to 44px, and that button sits *inside* the field's padding, so
   * the field's height was the button's floor plus `py-2` on the outside of it:
   * 44 + 8 + 8 = 60, with 24px of air above the text where desktop has 13. The
   * field's own `min-h-11` never got to be the answer, because the floored child
   * already overflowed it. At the rungs the floor is the height and the padding is
   * nothing: the text sits 10px from the top of a 44px field, against desktop's
   * 12px in a 36px one, and the floored button fills the field edge to edge so the
   * whole right-hand band is the tap target — which is what a floor is for.
   */
  fieldPadClass: string | undefined;
  /**
   * The input's text size. `text-base` at `mobile` is not a style choice: iOS
   * zooms the page on focus when a text field is below 16px, and a zoomed page
   * behind a bottom sheet is unusable. The input is `inputMode="none"` and so
   * does not summon a keyboard, but it is still focusable, and typing is still
   * possible unless `readonly` was set.
   */
  inputTextClass: string | undefined;
};

const DESKTOP: DatePickerRung = {
  isMobile: false,
  isTablet: false,
  dayCellClass: undefined,
  viewCellClass: undefined,
  navFloorClass: undefined,
  titleFloorClass: undefined,
  fieldButtonClass: undefined,
  fieldGlyph: undefined,
  fieldGapClass: undefined,
  fieldPadClass: undefined,
  fieldFloorClass: undefined,
  inputTextClass: undefined,
};

const TABLET: DatePickerRung = {
  isMobile: false,
  isTablet: true,
  dayCellClass: pickSquareFloor("tablet"),
  viewCellClass: pickSquareFloor("tablet"),
  navFloorClass: pickSquareFloor("tablet"),
  titleFloorClass: pickThumbFloor("tablet"),
  fieldButtonClass: pickSquareFloor("tablet"),
  fieldGlyph: "md",
  fieldGapClass: "ml-0",
  fieldPadClass: "py-0",
  fieldFloorClass: pickThumbFloor("tablet"),
  // A tablet's viewport does not zoom on a focused field the way iOS's phone
  // Safari does, and `text-sm` is what the field has always been.
  inputTextClass: undefined,
};

const MOBILE: DatePickerRung = {
  isMobile: true,
  isTablet: false,
  // Height only: see the note on the field. The width is the sheet's business.
  dayCellClass: pickThumbFloor("mobile"),
  viewCellClass: pickSquareFloor("mobile"),
  navFloorClass: pickSquareFloor("mobile"),
  titleFloorClass: pickThumbFloor("mobile"),
  fieldButtonClass: pickSquareFloor("mobile"),
  fieldGlyph: "md",
  fieldGapClass: "ml-0",
  fieldPadClass: "py-0",
  fieldFloorClass: pickThumbFloor("mobile"),
  inputTextClass: "text-base",
};

/** The rung the calendar draws. `undefined` is `desktop` — the ladder's default. */
export function pickDatePickerRung(
  format: ComponentFormat | undefined,
): DatePickerRung {
  if (format === "mobile") return MOBILE;
  if (format === "tablet") return TABLET;
  return DESKTOP;
}

/**
 * Is this value one of the ladder's three names?
 *
 * `DatePickerProps.format` is a union, and only for one reason: the prop used to
 * be the date-fns token format — `"MMM d, yyyy"` and friends — and a caller
 * mid-migration can still be passing that. So the component has to be able to
 * tell which of the two the prop is speaking, and the token moved to
 * `dateFormat`. Nothing can collide: a date-fns token is built from letters
 * date-fns recognises, and an unrecognised word like `desktop` throws rather
 * than formatting, so no legal token has ever been a rung name.
 */
export function isLadderFormat(
  value: string | undefined,
): value is ComponentFormat {
  return (
    value !== undefined &&
    (COMPONENT_FORMATS as readonly string[]).includes(value)
  );
}

/** The ladder's rung, if the prop is naming one. Anything else is the token. */
export function pickLadderFormat(
  value: string | undefined,
): ComponentFormat | undefined {
  return isLadderFormat(value) ? value : undefined;
}

/** The inverse: a value that is a date token rather than a rung. */
export function isDateTokenFormat(
  value: string | undefined,
): value is string {
  return value !== undefined && !isLadderFormat(value);
}
