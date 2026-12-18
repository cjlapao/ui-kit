import type { ComponentFormat } from "../theme";

/**
 * The kit's thumb vocabulary: what "thumb-sized" and "bottom sheet" mean, said
 * once.
 *
 * Every component that wears a rung reads its own *dressing table* — a picker's
 * rows, a calendar's day cells, an option group's cards — but those tables keep
 * pointing here for the handful of values that are not component-specific at
 * all: the sheet's geometry, its scrim and grabber, and the two floors a
 * reachable target sits on. Before this file the sheet's wrapper string lived
 * in `pickerFormat.ts` and the 44px floor was spelled `min-h-11` at three call
 * sites; two places describing one visual result is how the CodeBlock header
 * ended up 60px tall on a phone while every test stayed green.
 *
 * The ladder itself stays the theme's (`common/theme/ComponentFormat.ts`).
 * Nothing here decides whether a component has views — the spec does that.
 */

/**
 * The sheet's own height cap and the list's share of it. A sheet shrinks to
 * its content under the cap; the list is what gives way, so the header and the
 * footer stay visible.
 *
 * `SHEET_LIST_MAX_VH` is the same number as a scalar because one consumer needs
 * px rather than a style string (a menu whose list height is a `number` prop)
 * and a parse would be a worse way to say "these two agree".
 */
export const SHEET_MAX_HEIGHT = "72vh";
export const SHEET_LIST_MAX_HEIGHT = "56vh";
export const SHEET_LIST_MAX_VH = 56;

/**
 * The sheet's wrapper: full-bleed, pinned to the bottom edge, top radius only
 * — a sheet that touches the screen edge cannot have a rounded bottom corner,
 * it just shows a gap. `overflow-hidden` is what makes the radius clip the
 * card, and the wrapper is what a component's own overlay class has to be
 * allowed to override (a calendar card caps itself at 320px, and the sheet
 * must not inherit that).
 */
export const SHEET_WRAPPER_CLASS =
  "fixed inset-x-0 bottom-0 max-h-[72vh] overflow-hidden rounded-t-2xl";

/**
 * The dim behind a sheet. It is a *sibling* of the popup, never its child:
 * dismissal is a document listener that exempts the popup's own subtree, and a
 * backdrop inside that subtree would be exempted along with it — it would look
 * like a scrim and stop closing the sheet.
 */
export const SHEET_SCRIM_CLASS = "fixed inset-0 bg-neutral-900/40";

/** The grabber's row and pill. `aria-hidden` at every use site: this cut does
 * not drag-to-dismiss, and an affordance that promises a gesture it does not
 * perform is worse than none. */
export const SHEET_GRABBER_ROW_CLASS = "flex justify-center pt-2";
export const SHEET_GRABBER_CLASS =
  "h-1 w-9 rounded-full bg-black/15 dark:bg-white/20";

/**
 * The two floors. `min-h-11` is the kit's thumb floor — 44px, the size a thumb
 * reliably hits; `min-h-10` is the tablet's, 40px, for a pointer that is not a
 * thumb on a screen with more room. Desktop gets *no* floor class at all: the
 * desktop render is today's render, byte for byte, and a rung that adds a class
 * at desktop has changed the desktop view.
 */
export const THUMB_FLOOR = "min-h-11";
export const THUMB_FLOOR_TABLET = "min-h-10";

/**
 * The floor a rung asks for, or `undefined` at desktop — which is the same as
 * "no floor", which is the same as "what the code already says".
 *
 * A component applies it by *appending* it to its own class list, and only as a
 * default: where the caller pinned a size, the caller's size still wins, which
 * is why this returns a class rather than a number and why the pickers resolve
 * `triggerMinHeight || rung.triggerFloor` rather than the other way round.
 */
export function pickThumbFloor(
  format: ComponentFormat | undefined,
): string | undefined {
  if (format === "mobile") return THUMB_FLOOR;
  if (format === "tablet") return THUMB_FLOOR_TABLET;
  return undefined;
}

/**
 * The floor for a target that should be *square* — a day cell, an icon button,
 * a checkbox card's tile.
 *
 * A linear floor is not enough there: a 44px-tall, 20px-wide clear button is
 * still a 20px-wide target, and the thumb lands beside it. Both dimensions carry
 * the floor, and both are spelled out here for the same reason as the linear
 * pair — Tailwind reads the literal, and a rung that builds its classes by
 * arithmetic has no output the stylesheet can see.
 */
export const SQUARE_FLOOR = "min-h-11 min-w-11";
export const SQUARE_FLOOR_TABLET = "min-h-10 min-w-10";

/** The square floor a rung asks for, or `undefined` at desktop. */
export function pickSquareFloor(
  format: ComponentFormat | undefined,
): string | undefined {
  if (format === "mobile") return SQUARE_FLOOR;
  if (format === "tablet") return SQUARE_FLOOR_TABLET;
  return undefined;
}
