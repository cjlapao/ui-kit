import { createElement } from "react";
import { Button } from "@cjlapao/ui-kit";
import type { AlertIntent, TrueColor } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The copy behind the Alert playground, and the readers both the stage and the
 * Code view use to turn the field list into props.
 *
 * Two rules hold this page together.
 *
 * **A field's opening value is the component's own default**, so a reader who has
 * touched nothing gets `<Alert />` in the Code view — an empty neutral callout
 * with the intent's glyph and `role="status"`. The copy is therefore *typed in*,
 * not pre-filled: `title` and `description` start empty because the component
 * starts empty. The sentences the hand-written panel used to open with are still
 * here, as the long body and as the heading in the page's own code sample, so no
 * shipped copy was lost — it simply stopped pretending to be a default.
 *
 * **What the stage passes is what the snippet prints.** `iconMode`/`iconName`
 * become one `icon` attribute, `longBody` stretches the `description`, and both
 * the preview and the printer call the same reader in this file, so the two can
 * not drift. `iconMode` and `iconName` are `prop: null` levers for exactly that
 * reason: neither is a prop of `Alert`, and a control that is not a prop must not
 * be able to print one.
 */

// ── The demo's own copy ──────────────────────────────────────────────────────

/** The sentence the previous panel opened with. Now typed in, or switched on. */
export const PAUSE_SENTENCE =
  "We paused the rollout while we investigate a spike in error rates.";

/**
 * Padding for the alignment demo — a short callout cannot show the difference
 * between the three places the glyph can sit. Kept word-for-word from the
 * hand-written panel; `iconAlign` only reads against a body this long.
 */
export const LONG_BODY =
  "Rollout is held at 12% of traffic. The error budget for this window is " +
  "spent, so the next attempt needs either a fix or an explicit override from " +
  "someone on the release rota. Nothing is being served from the new build.";

/** What the long-body switch appends: the sentence the panel used to open with, then the padding. */
export const SCENARIO_BODY = `${PAUSE_SENTENCE} ${LONG_BODY}`;

/** The heading the previous panel opened with, now used in the page's code sample. */
export const SCENARIO_TITLE = "Deployment paused";

/** The buttons the actions row holds. The demo's content, not the kit's. */
export const PRIMARY_ACTION = "Resume rollout";
export const SECONDARY_ACTION = "Snooze";

/**
 * The line under the callout in the stage. Kept verbatim from the hand-written
 * panel, and asserted there: with `open` unset the component hides itself, which
 * is the behaviour the sentence describes.
 */
export const STAGE_DISMISS_HINT =
  "Dismiss it — it hides itself with no state on your side.";

/** The stage's own label above the callout. */
export const STAGE_CAPTION = "Live preview";

/** Brings a self-dismissed callout back. The kit has no reopen prop — see the hint. */
export const RESTAGE_BUTTON = "Show it again";

// ── Sentinels ────────────────────────────────────────────────────────────────

/** A `choice` whose value means "the caller passed nothing". */
export const FROM_INTENT = "from-intent";
export const UNSET = "auto";
export const UNCONTROLLED = "uncontrolled";

/** How `iconMode` spells its three settings. Only one of them is a prop value. */
export const ICON_FROM_INTENT = FROM_INTENT;
export const ICON_NONE = "none";
export const ICON_CUSTOM = "custom";

/**
 * The dismiss button's accessible name, exactly as the kit writes it in
 * `react/src/components/Alert.tsx`. It is the only sentence the component
 * authors for the reader, and it is in no catalogue.
 */
export const KIT_DISMISS_LABEL = "Dismiss alert";

/** The icon name the copy field suggests. Verified present in the icon registry. */
export const ICON_PLACEHOLDER = "Registry icon name, e.g. CheckCircle";

/** What an unknown registry name does: a chip with its initial, plus a warning. */
export const UNKNOWN_ICON_NAME = "Zephyr";

// ── Readers shared by the stage and the printer ──────────────────────────────

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flagOf = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

/** `color` as the component receives it: the chosen tone, or nothing at all. */
export const colorOf = (state: PlaygroundState): TrueColor | undefined => {
  const value = textOf(state, "color");
  return value === "" || value === FROM_INTENT ? undefined : (value as TrueColor);
};

/** `live` as the component receives it. Anything but a documented value is unset. */
export const liveOf = (state: PlaygroundState): "assertive" | "polite" | "off" | undefined => {
  const value = textOf(state, "live");
  return value === "assertive" || value === "polite" || value === "off"
    ? value
    : undefined;
};

/** `iconSize` as the component receives it: unset means one step below the copy. */
export const iconSizeOf = (state: PlaygroundState): string | undefined => {
  const value = textOf(state, "iconSize");
  return value === "" || value === UNSET ? undefined : value;
};

/**
 * The `icon` prop the stage is handed and the snippet prints, from the two
 * controls that are not props. An empty custom name is the same as passing
 * nothing — the component falls back to the intent's glyph either way.
 */
export const iconOf = (
  state: PlaygroundState,
): string | false | undefined => {
  const mode = textOf(state, "iconMode") || ICON_FROM_INTENT;
  if (mode === ICON_NONE) return false;
  if (mode !== ICON_CUSTOM) return undefined;
  const name = textOf(state, "iconName").trim();
  return name === "" ? undefined : name;
};

/** `open`, or `undefined` when the demo lets the component own its visibility. */
export const openOf = (state: PlaygroundState): boolean | undefined => {
  const mode = textOf(state, "openMode") || UNCONTROLLED;
  if (mode === UNCONTROLLED) return undefined;
  return mode === "kept";
};

/** Whether the reader asked for the actions row. */
export const actionsOnOf = (state: PlaygroundState): boolean =>
  flagOf(state, "withActions");

/** The body the callout renders: the typed copy, stretched when asked. */
export const descriptionOf = (state: PlaygroundState): string | undefined => {
  const typed = textOf(state, "description");
  const body = flagOf(state, "longBody")
    ? typed === ""
      ? SCENARIO_BODY
      : `${typed} ${LONG_BODY}`
    : typed;
  return body === "" ? undefined : body;
};

/** The title, or `undefined` — an empty title also drops `aria-labelledby`. */
export const titleOf = (state: PlaygroundState): string | undefined => {
  const title = textOf(state, "title");
  return title === "" ? undefined : title;
};

/** The intent, for the stage's own captions. */
export const intentOf = (state: PlaygroundState): AlertIntent =>
  (textOf(state, "intent") || "neutral") as AlertIntent;

/** Whether the variant's fill is see-through, so the glass controls apply. */
export const GLASS_VARIANTS = ["glass", "liquid-glass"] as const;
export const isGlassVariant = (state: PlaygroundState): boolean =>
  (GLASS_VARIANTS as readonly string[]).includes(textOf(state, "variant"));

/** Whether the callout sits on a glass panel in the stage. Preview chrome only. */
export const onGlassOf = (state: PlaygroundState): boolean => flagOf(state, "onGlass");

// ── The actions row ──────────────────────────────────────────────────────────

/**
 * The actions row, as one object. The stage renders it and the Code view prints
 * it, so the buttons on screen and the buttons in the snippet are the same
 * elements — `emit: "source"` on the `actions` data source prints this.
 */
export const actionsRow = () =>
  createElement(
    "div",
    { className: "flex flex-wrap gap-2" },
    createElement(Button, { size: "xs", variant: "soft", color: "blue" }, PRIMARY_ACTION),
    createElement(Button, { size: "xs", variant: "ghost", color: "slate" }, SECONDARY_ACTION),
  );

/**
 * No hand-written TSX for the row: the Code view prints `actionsRow()` through
 * `h.jsx`, so the snippet is generated from the very elements the stage mounts.
 * A typed-out copy of a React tree is a second description of one thing, and
 * two descriptions are how docs drift.
 */
