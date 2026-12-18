import type { ComponentFormat, ControlSize } from "../theme";
import {
  SHEET_LIST_MAX_HEIGHT,
  SHEET_LIST_MAX_VH,
  SHEET_WRAPPER_CLASS,
  THUMB_FLOOR,
} from "./thumbRung";

/**
 * What the three dropdown pickers — `Picker`, `TagPicker`, `VariablePicker` —
 * draw on each rung of the theme's format ladder.
 *
 * The ladder itself is the theme's (`common/theme/ComponentFormat.ts`); this
 * file is only the *dressing table* those three read, so that "thumb-sized"
 * means one thing across a family that otherwise has three independent popup
 * implementations. Nothing here decides whether a component has views — the
 * spec does that, in `docs/superpowers/specs/`.
 *
 * Every field is a *default*: a rung moves what a component uses when the
 * caller stayed silent, and never overrides what the caller pinned. Desktop
 * entries are today's literals verbatim — the desktop render must stay
 * byte-identical, and the way to guarantee that is for the desktop rung to
 * ask for exactly what the code already said.
 */

export type PickerRung = {
  isMobile: boolean;
  isTablet: boolean;
  /**
   * Appended to the option, group-header and create rows. The mobile rung
   * adds the thumb floor; a row with a subtitle grows past it, a bare one
   * still clears 44px.
   */
  rowClass: string;
  /** The search + filter row's padding. */
  searchRowClass: string;
  /**
   * The search input's size. `text-base` on mobile is not a style choice:
   * below 16px iOS zooms the viewport on focus and the sheet ends up
   * half off-screen.
   */
  searchInputClass: string;
  /** The `defaultFilter` chip's size. */
  filterChipClass: string;
  /**
   * Pills in the trigger before "+N" — the *rung* default. Resolution is
   * `maxPillsShown ?? rung.pillCap ?? 3`, so a caller's number always wins.
   */
  pillCap: number | undefined;
  /**
   * Trigger floor, applied only when nothing taller already applies —
   * `triggerMinHeight || rung.triggerFloor`, so an explicit `lines` wins.
   */
  triggerFloor: string | undefined;
  /**
   * Set on the mobile rung only: the popup is a bottom sheet rather than an
   * anchored card, and the anchor hook's position is not read.
   */
  sheet: { wrapperClass: string; listMaxHeight: string } | undefined;
};

const DESKTOP: PickerRung = {
  isMobile: false,
  isTablet: false,
  rowClass: "",
  searchRowClass: "px-3 py-2",
  searchInputClass: "text-sm",
  filterChipClass: "text-[10px]",
  pillCap: undefined,
  triggerFloor: undefined,
  sheet: undefined,
};

const TABLET: PickerRung = {
  ...DESKTOP,
  isTablet: true,
  // Same card, one notch tighter: the row keeps its scale so a subtitle is
  // still readable, the chrome around it gives a quarter-rem back.
  searchRowClass: "px-3 py-1.5",
  pillCap: 2,
};

const MOBILE: PickerRung = {
  ...DESKTOP,
  isMobile: true,
  isTablet: false,
  rowClass: THUMB_FLOOR,
  searchInputClass: "text-base",
  filterChipClass: "text-xs",
  pillCap: 1,
  triggerFloor: THUMB_FLOOR,
  sheet: {
    // The shape is the kit's, not the picker's — `thumbRung.ts` owns it so a
    // calendar sheet and a picker sheet cannot drift apart.
    wrapperClass: SHEET_WRAPPER_CLASS,
    listMaxHeight: SHEET_LIST_MAX_HEIGHT,
  },
};

/** The rung a picker draws. `undefined` is `desktop` — the ladder's default. */
export function pickPickerRung(
  format: ComponentFormat | undefined,
): PickerRung {
  if (format === "mobile") return MOBILE;
  if (format === "tablet") return TABLET;
  return DESKTOP;
}

/**
 * The sheet list's cap in px, for the one picker whose list height is a
 * number rather than a style string (`VariableMenu`'s `listMaxHeight`).
 * Same 56% of the viewport the CSS `56vh` cap asks for, and the same
 * reasoning: the header, the tabs and the footer stay visible because the
 * list is what gives way.
 */
export function pickerSheetListMaxHeightPx(): number {
  const vh =
    typeof window !== "undefined" && window.innerHeight
      ? window.innerHeight
      : 800;
  return Math.round((vh * SHEET_LIST_MAX_VH) / 100);
}

/**
 * The sizes whose own field height already clears a thumb — a `min-h-11`
 * floor on those would make an `xl` field *smaller*, which is the opposite
 * of what a rung is for. `lg` is 46px and `xl` 50, both over the 44 the
 * floor asks for; `xs` (26), `sm` (30) and `md` (38) are not.
 */
const SIZES_ALREADY_THUMB_SIZED: ControlSize[] = ["lg", "xl"];

/**
 * The trigger's thumb floor on the mobile rung, or `undefined` when the
 * field is already tall enough to need none.
 *
 * Callers put this at the *end* of a chain — `triggerMinHeight ||
 * pickTriggerFloorClass(...)` for a field that may have been told to reserve
 * lines, `pickTriggerFloorClass(...) || getFieldMinHeightClass(...)` for one
 * that derives its height from the scale — so the rung lifts a stubby field
 * to 44px and never pushes an already-tall one down.
 */
export function pickTriggerFloorClass(
  format: ComponentFormat | undefined,
  size: ControlSize,
): string | undefined {
  if (format !== "mobile") return undefined;
  if (SIZES_ALREADY_THUMB_SIZED.includes(size)) return undefined;
  return MOBILE.triggerFloor;
}
