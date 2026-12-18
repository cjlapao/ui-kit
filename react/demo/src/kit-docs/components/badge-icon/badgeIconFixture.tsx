import React from "react";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The one source for everything the Badge Icon playground shows or prints that is
 * not a prop of its own: the readers the stage mounts with, the entries the
 * `badgeProps` object is composed from, the demo's own badge markup, and the two
 * sentences underneath the picture.
 *
 * The readers exist because the engine hands the stage a flat `Record<string,
 * string | number | boolean>` while the component wants a `number`, a
 * `BadgePosition` union and an object. Choice controls deliver strings, so every
 * typed value is converted here — once — and both the stage and the printer read
 * the same function. That is what keeps the Code view describing the badge that
 * is actually pinned to the button.
 */

/** The line above the plate. Asserted verbatim by the preview test. */
export const STAGE_CAPTION = "An icon button with a badge at one corner";

/** What the hint under the controls says the plate will do. */
export const HINT_NOTHING_TO_SHOW =
  "With no count and no dot there is nothing to pin, so the button renders alone.";

// ── Sentinels ────────────────────────────────────────────────────────────────
// A `choice` cannot hold `undefined`, and `undefined` is a behaviour here rather
// than a value: `badgeProps.decorative` absent lets `Badge` decide from `dot`,
// while passing `false` forces a dot to be announced. Three states, so the
// control has three options and the sentinel never reaches the component.

export const DECORATIVE_AUTO = "auto";
export const DECORATIVE_ON = "hidden";
export const DECORATIVE_OFF = "announced";

// ── Readers ──────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

/** Blank in the box means *not passed*, which is what the component expects. */
const optionalText = (state: PlaygroundState, id: string): string | undefined => {
  const value = text(state, id).trim();
  return value === "" ? undefined : value;
};

const bool = (state: PlaygroundState, id: string): boolean => state[id] === true;

const num = (state: PlaygroundState, id: string, fallback = 0): number => {
  if (state[id] === undefined) return fallback;
  const value = Number(state[id]);
  return Number.isFinite(value) ? value : fallback;
};

export const iconOf = (state: PlaygroundState): string => text(state, "icon");
export const variantOf = (state: PlaygroundState): string => text(state, "variant");
export const colorOf = (state: PlaygroundState): string => text(state, "color");
export const sizeOf = (state: PlaygroundState): string => text(state, "size");
export const roundedOf = (state: PlaygroundState): string => text(state, "rounded");
export const accentOf = (state: PlaygroundState): boolean => bool(state, "accent");
export const activeOf = (state: PlaygroundState): boolean => bool(state, "active");
export const loadingOf = (state: PlaygroundState): boolean => bool(state, "loading");
export const iconColorOf = (state: PlaygroundState): string | undefined =>
  optionalText(state, "iconColor");
export const srLabelOf = (state: PlaygroundState): string | undefined =>
  optionalText(state, "srLabel");
export const tooltipOf = (state: PlaygroundState): string | undefined =>
  optionalText(state, "tooltip");

export const badgeCountOf = (state: PlaygroundState): number =>
  num(state, "badgeCount");
export const badgeDotOf = (state: PlaygroundState): boolean => bool(state, "badgeDot");
export const badgePositionOf = (state: PlaygroundState): string =>
  text(state, "badgePosition");
export const fullWidthOf = (state: PlaygroundState): boolean => bool(state, "fullWidth");

// ── The badgeProps object ────────────────────────────────────────────────────
// One prop, five members, so the five controls are levers and the object is
// composed here. An entry appears only when it differs from what `Badge` itself
// destructures — `tone = "neutral"`, `variant = "solid"`, `maxCount = 99`, no
// label and no `decorative` — which is the same test the Code view uses, so the
// printed object never carries a member the reader did not move.

export const BADGE_DEFAULT_TONE = "neutral";
export const BADGE_DEFAULT_VARIANT = "solid";
export const BADGE_DEFAULT_MAX_COUNT = 99;

export interface BadgeOverrides {
  tone?: string;
  variant?: string;
  maxCount?: number;
  label?: string;
  decorative?: boolean;
}

const overridesOf = (state: PlaygroundState): BadgeOverrides => {
  const next: BadgeOverrides = {};
  const tone = text(state, "badgeTone");
  if (tone !== "" && tone !== BADGE_DEFAULT_TONE) next.tone = tone;
  const variant = text(state, "badgeVariant");
  if (variant !== "" && variant !== BADGE_DEFAULT_VARIANT) next.variant = variant;
  const maxCount = num(state, "badgeMaxCount", BADGE_DEFAULT_MAX_COUNT);
  if (maxCount !== BADGE_DEFAULT_MAX_COUNT) next.maxCount = maxCount;
  const label = optionalText(state, "badgeLabel");
  if (label !== undefined) next.label = label;
  const decorative = text(state, "badgeDecorative");
  if (decorative === DECORATIVE_ON) next.decorative = true;
  if (decorative === DECORATIVE_OFF) next.decorative = false;
  return next;
};

/** The object the stage mounts with. `Badge` sees the same values either way. */
export const badgePropsOf = (state: PlaygroundState): BadgeOverrides =>
  overridesOf(state);

/** The same object as source entries, quoted the way they are typed. */
export const badgePropsEntriesOf = (state: PlaygroundState): string[] => {
  const next = overridesOf(state);
  const entries: string[] = [];
  if (next.tone !== undefined) entries.push(`tone: "${next.tone}"`);
  if (next.variant !== undefined) entries.push(`variant: "${next.variant}"`);
  if (next.maxCount !== undefined) entries.push(`maxCount: ${next.maxCount}`);
  if (next.label !== undefined) entries.push(`label: ${JSON.stringify(next.label)}`);
  if (next.decorative !== undefined)
    entries.push(`decorative: ${String(next.decorative)}`);
  return entries;
};

export const hasBadgeProps = (state: PlaygroundState): boolean =>
  badgePropsEntriesOf(state).length > 0;

// ── Whether a badge appears at all ───────────────────────────────────────────
// Mirrors `shouldRenderBadge` in the component so the caption can say what the
// plate is doing; the preview test asserts the caption against the mounted DOM
// rather than trusting this.

export const customOnOf = (state: PlaygroundState): boolean =>
  bool(state, "withCustom");

export const showsBadge = (state: PlaygroundState): boolean => {
  if (customOnOf(state)) return true;
  if (badgeDotOf(state)) return true;
  return typeof badgeCountOf(state) === "number" && badgeCountOf(state) !== 0;
};

/** The demo's own badge markup — a data source, never a prop a control holds. */
export const customBadge = (): React.ReactNode => (
  <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-white">
    New
  </span>
);

/** How the overlay reads, used for the caption and asserted by the test. */
export const captionOf = (state: PlaygroundState): string => {
  if (customOnOf(state)) return "custom markup in the corner";
  if (badgeDotOf(state)) return "a dot in the corner";
  if (badgeCountOf(state) === 0) return HINT_NOTHING_TO_SHOW;
  return `count ${String(badgeCountOf(state))} in the corner`;
};
