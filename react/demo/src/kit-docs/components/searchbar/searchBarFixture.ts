import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * The fixture this page plays with.
 *
 * One inbox, read by the preview and printed by the Code view, so the number of
 * rows under the bar is the number the printed predicate produces. Nothing is
 * random and nothing is dated: the same query always yields the same rows.
 *
 * The whole point of this component is *when* it fires rather than what it
 * fires, so the list below answers only the query the bar has reported — never
 * what the field happens to be holding. That is the debounce made visible.
 * -------------------------------------------------------------------------- */

export type MessageTag = "work" | "personal" | "alerts";

export interface Message {
  from: string;
  subject: string;
  tag: MessageTag;
}

/** Seven messages: three work, two alerts, two personal; Carlos writes twice. */
export const MESSAGES: Message[] = [
  { from: "Carlos", subject: "Staging deploy failed", tag: "work" },
  { from: "Elena", subject: "Quarterly budget draft", tag: "work" },
  { from: "Dmytro", subject: "Review the login retry patch", tag: "work" },
  { from: "Build bot", subject: "Pipeline 4412 green", tag: "alerts" },
  { from: "Alerts", subject: "Disk usage on nas01 at 91%", tag: "alerts" },
  { from: "Ana", subject: "Dinner on Friday?", tag: "personal" },
  { from: "Carlos", subject: "Lunch tomorrow", tag: "personal" },
];

/** The reader's own words: passing a placeholder opts out of the catalog one. */
export const PLACEHOLDER = "Search messages";
/** What the kit itself puts there when nobody says (en.ts `kit.searchbar.placeholder`). */
export const KIT_PLACEHOLDER = "Search...";

export const STAGE_CLASS = "kit-docs-sb-stage";

/** Marks the Panel this page draws around the bar — its box, not the kit's. */
export const PANEL_CLASS = "kit-docs-sb-panel";
export const FIRED_REPORT = "last-query";

/** The readout before the bar has reported anything at all. */
export const NEVER_FIRED = "nothing yet — no query has fired";

/* --------------------------------- levers --------------------------------- */

export const PANEL_OPTIONS = [
  { value: "plain", label: "Plain — no panel around it" },
  { value: "outlined", label: "Outlined panel" },
  { value: "glass", label: "Liquid-glass panel" },
];

export const SPECULAR_OPTIONS = [
  { value: "none", label: "none" },
  { value: "classic", label: "classic" },
  { value: "halo", label: "halo" },
];

export const LINES_OPTIONS = [
  { value: "auto", label: "Auto — the field's own height" },
  { value: "1", label: "One line" },
  { value: "2", label: "Two lines" },
];

/* -------------------------------- readers --------------------------------- */

const textOf = (state: PlaygroundState, id: string): string => {
  const value = state[id];
  return typeof value === "string" ? value : "";
};

const flagOf = (state: PlaygroundState, id: string): boolean => state[id] === true;

const choiceOf = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

/** A hue in state: the empty string means "the prop is absent". */
export const hueOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : undefined;
};

const numOf = (state: PlaygroundState, id: string): number | undefined => {
  const value = state[id];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
};

/** What the field starts holding — the one-shot `initialValue`. */
export const initialQueryOf = (state: PlaygroundState): string => textOf(state, "query");

export const placeholderOf = (state: PlaygroundState): string => textOf(state, "placeholder");

export const showsKitPlaceholder = (state: PlaygroundState): boolean =>
  placeholderOf(state) === "";

export const debounceOf = (state: PlaygroundState): number =>
  numOf(state, "debounceMs") ?? 400;

export const autoSearchOf = (state: PlaygroundState): boolean => state.autoSearch !== false;

export const isManual = (state: PlaygroundState): boolean => !autoSearchOf(state);

export const variantOf = (state: PlaygroundState): string =>
  choiceOf(state, "variant", "elevated");

export const isGradient = (state: PlaygroundState): boolean => variantOf(state) === "gradient";

export const isUnderline = (state: PlaygroundState): boolean => variantOf(state) === "underline";

export const sizeOf = (state: PlaygroundState): string => choiceOf(state, "size", "md");

export const colorOf = (state: PlaygroundState): string | undefined => hueOf(state, "color");

export const fillToneOf = (state: PlaygroundState): string | undefined => hueOf(state, "fillTone");

export const leadingIconOf = (state: PlaygroundState): string =>
  textOf(state, "leadingIcon") || "Search";

export const linesOf = (state: PlaygroundState): 1 | 2 | undefined => {
  const value = choiceOf(state, "lines", "auto");
  return value === "1" ? 1 : value === "2" ? 2 : undefined;
};

export const glowIntensityOf = (state: PlaygroundState): string =>
  choiceOf(state, "glowIntensity", "subtle");

export const gradientFromOf = (state: PlaygroundState): string | undefined =>
  isGradient(state) ? hueTextOf(state, "gradientFrom") : undefined;

export const gradientToOf = (state: PlaygroundState): string | undefined =>
  isGradient(state) ? hueTextOf(state, "gradientTo") : undefined;

/** A CSS colour the reader typed, or nothing — the kit then derives one. */
const hueTextOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = textOf(state, id);
  return value === "" ? undefined : value;
};

export const isLoading = (state: PlaygroundState): boolean => flagOf(state, "loading");

export const isDisabled = (state: PlaygroundState): boolean => flagOf(state, "disabled");

/**
 * `shouldClear` is not self-resetting — the parent owns the flag, and the bar
 * clears whenever it is truthy and its dependencies change. The stage therefore
 * treats it as a lever the page holds, not an event it fires once.
 */
export const shouldClearOf = (state: PlaygroundState): boolean => flagOf(state, "shouldClear");

export const panelOf = (state: PlaygroundState): string => choiceOf(state, "panel", "plain");

export const onGlassPanel = (state: PlaygroundState): boolean => panelOf(state) === "glass";

export const specularOf = (state: PlaygroundState): string =>
  choiceOf(state, "specularMode", "none");

export const glassOpacityOf = (state: PlaygroundState): string =>
  choiceOf(state, "glassOpacity", "frosted");

export const vibrancyOf = (state: PlaygroundState): string =>
  choiceOf(state, "vibrancy", "medium");

/* -------------------------------- the query -------------------------------- */

/** What the bar has reported, spelled the way the readout spells it. */
export const firedReadout = (fired: string | null): string =>
  fired === null ? NEVER_FIRED : fired === "" ? "— the empty query, so every row is back" : `“${fired}”`;

/**
 * The caller's own job, printed verbatim in the snippet: the bar filters
 * nothing, it only reports a query. Sender and subject both answer to it, which
 * is why the predicate joins them.
 */
export const resultsFor = (fired: string | null): Message[] => {
  const needle = (fired ?? "").trim().toLowerCase();
  if (needle === "") return MESSAGES;
  return MESSAGES.filter((message) =>
    `${message.from} ${message.subject}`.toLowerCase().includes(needle),
  );
};

/** The row text the stage and the snippet both print. */
export const rowText = (message: Message): string => `${message.from} — ${message.subject}`;

/**
 * The preview remounts when the one-shot seed or the firing rules change:
 * `initialValue` is read once when the field is created, so a fixture that
 * changed underneath it would show text the reader never typed.
 */
export const resetKeyOf = (state: PlaygroundState): string =>
  [
    initialQueryOf(state),
    autoSearchOf(state) ? "auto" : "manual",
    String(debounceOf(state)),
    isLoading(state) ? "busy" : "idle",
    isDisabled(state) ? "off" : "on",
    shouldClearOf(state) ? "clear" : "keep",
  ].join("|");
