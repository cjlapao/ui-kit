import { createElement } from "react";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The copy behind the Badge playground, and the readers both the stage and the
 * Code view use to turn the field list into props.
 *
 * Two rules hold this page together.
 *
 * **A field's opening value is the component's own default.** `count` has none —
 * the component destructures `count` with no fallback — so the playground opens
 * with the count blank, the Code view prints a bare `<Badge />`, and the stage
 * shows the empty pill that call actually renders. The number the hand-written
 * panel opened with, 7, is still here as the count the reader types and as the
 * value in the page's own samples; it simply stopped pretending to be a default.
 *
 * **What the stage passes is what the snippet prints.** `count` is one text box
 * for a prop typed `number | string`, because that union is the whole point of
 * the overflow rule — the digits are compared, anything else is passed straight
 * through — and a slider could only ever have said a number. `withCustom` is a
 * `prop: null` lever and `custom` a data source, so the markup the badge holds
 * and the markup the Code view prints are the same elements.
 */

// ── The demo's own copy ──────────────────────────────────────────────────────

/** The label above the badge in the stage. */
export const STAGE_CAPTION = "Live preview";

/**
 * The line beside the badge. The hand-written panel said `count 7` whatever the
 * state was, including when the badge had rendered nothing at all; `captionOf`
 * below derives it from the same readers the stage mounts, and the preview test
 * asserts it says what is actually on the plate.
 */
export const captionOf = (state: PlaygroundState): string => {
  if (dotOf(state)) return "dot";
  if (customOnOf(state)) return "custom content";
  const value = countValueOf(state);
  if (value === undefined) return "no count passed";
  return `showing ${displayOf(state) ?? "nothing — the badge unmounts"}`;
};

/** What the playground prints for `count`, hoisted into the page's own samples. */
export const SAMPLE_COUNT = 7;

/** The overflow sample: over `maxCount` collapses to `maxCount` plus the sign. */
export const SAMPLE_OVERFLOW_COUNT = 150;
export const SAMPLE_OVERFLOW_MAX = 20;
export const SAMPLE_OVERFLOW_TEXT = "99+";

/**
 * The two readings of zero that the page's Screen reader topic rests on: the
 * number unmounts the badge, the string renders it. Both are in the component.
 */
export const SAMPLE_ZERO_TEXT = "0";

/** The custom content's own word. The demo wrote it; the kit never does. */
export const CUSTOM_WORD = "NEW";

// ── Sentinels ────────────────────────────────────────────────────────────────

/** `decorative` has no default: unset means *the dot decides*. */
export const DECORATIVE_AUTO = "auto";
export const DECORATIVE_ON = "hidden";
export const DECORATIVE_OFF = "announced";

// ── Readers shared by the stage and the printer ──────────────────────────────

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flagOf = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

const numOf = (state: PlaygroundState, id: string): number => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};

/**
 * `count` as the component receives it. Blank means the caller passed nothing;
 * an all-digits entry arrives as a number, and anything else stays the string
 * the component was handed, which is what the overflow rule then ignores.
 */
export const countValueOf = (state: PlaygroundState): number | string | undefined => {
  const typed = textOf(state, "count").trim();
  if (typed === "") return undefined;
  return /^-?\d+$/.test(typed) ? Number(typed) : typed;
};

/** `maxCount`, which the component defaults to 99. */
export const maxCountOf = (state: PlaygroundState): number => numOf(state, "maxCount");

/** `dot`. */
export const dotOf = (state: PlaygroundState): boolean => flagOf(state, "dot");

/** `showZero`. */
export const showZeroOf = (state: PlaygroundState): boolean =>
  flagOf(state, "showZero");

/** `tone` and `size` as the component receives them. */
export const toneOf = (state: PlaygroundState): string =>
  textOf(state, "tone") || "neutral";

export const sizeOf = (state: PlaygroundState): string =>
  textOf(state, "size") || "sm";

export const variantOf = (state: PlaygroundState): string =>
  textOf(state, "variant") || "solid";

/** `ring` — the one boolean whose component default is `true`. */
export const ringOf = (state: PlaygroundState): boolean => flagOf(state, "ring");

/** `pulse`. */
export const pulseOf = (state: PlaygroundState): boolean => flagOf(state, "pulse");

/** `label`, or `undefined`: the component has no default for it. */
export const labelOf = (state: PlaygroundState): string | undefined => {
  const label = textOf(state, "label").trim();
  return label === "" ? undefined : label;
};

/**
 * `decorative`, or `undefined` — which is not the same as `false`, because the
 * component writes `decorative ?? dot`: unset hides a dot and announces a count,
 * while `false` announces a dot that has no text to announce.
 */
export const decorativeOf = (state: PlaygroundState): boolean | undefined => {
  const value = textOf(state, "decorative") || DECORATIVE_AUTO;
  if (value === DECORATIVE_ON) return true;
  if (value === DECORATIVE_OFF) return false;
  return undefined;
};

/** Whether the reader asked the badge to hold markup of its own. */
export const customOnOf = (state: PlaygroundState): boolean => flagOf(state, "withCustom");

/** Whether the badge sits on a glass panel in the stage. Preview chrome only. */
export const onGlassOf = (state: PlaygroundState): boolean => flagOf(state, "onGlass");

/**
 * The character sequence the badge would show, computed the way the component
 * computes it: children first, then the overflow rule on finite numbers only,
 * then the value as passed. `null` means the component returns nothing at all.
 *
 * Mirrored here rather than imported because the stage's caption and the page's
 * claims need it, and the preview test asserts it against the mounted text — the
 * two cannot drift without one of them failing.
 */
export const displayOf = (state: PlaygroundState): string | null => {
  const dot = dotOf(state);
  const count = countValueOf(state);
  const hasCustom = customOnOf(state);
  if (!dot && !hasCustom && count === 0 && !showZeroOf(state)) return null;
  if (hasCustom) return CUSTOM_WORD;
  if (dot) return "";
  if (count === undefined) return "";
  const numeric = typeof count === "string" ? Number(count) : count;
  const overflowed =
    typeof numeric === "number" &&
    Number.isFinite(numeric) &&
    numeric > maxCountOf(state);
  return String(overflowed ? `${maxCountOf(state)}+` : count);
};

/** Whether an element is mounted at all — the zero case returns `null`. */
export const mountedOf = (state: PlaygroundState): boolean =>
  dotOf(state) || customOnOf(state) || countValueOf(state) !== 0 || showZeroOf(state);

/** `aria-hidden` as the component writes it: `isDecorative || undefined`. */
export const ariaHiddenOf = (state: PlaygroundState): "true" | null => {
  const decorative = decorativeOf(state);
  const isDecorative = decorative ?? dotOf(state);
  return isDecorative ? "true" : null;
};

/** Whether the badge carries `role="img"` and an `aria-label` of its own. */
export const labelledOf = (state: PlaygroundState): boolean => {
  const hidden = ariaHiddenOf(state) === "true";
  return !hidden && labelOf(state) !== undefined;
};

// ── The custom content ───────────────────────────────────────────────────────

/**
 * The markup the badge holds when `withCustom` is on. One object: the stage
 * renders it and `h.jsx` prints it, so the word on the plate and the word in the
 * snippet cannot disagree. The kit ignores this prop entirely in the dot branch,
 * which the page says plainly and the preview test pins.
 */
export const customContent = () =>
  createElement(
    "span",
    { className: "text-[9px] font-bold uppercase tracking-wide" },
    CUSTOM_WORD,
  );

/** The class list the custom span carries, for the stage's own readout. */
export const CUSTOM_CLASS = "text-[9px] font-bold uppercase tracking-wide";
