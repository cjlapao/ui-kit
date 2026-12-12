import type { MultiToggleOption } from "@cjlapao/ui-kit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import type {
  ControlSize,
  MultiToggleIndicator,
  MultiToggleShape,
  MultiToggleVariant,
  TrueColor,
} from "@cjlapao/ui-kit";

/**
 * The specimen the Multi Toggle page drives, and the words it writes about it.
 *
 * A segmented control is easy to document badly, because the interesting facts are
 * about *memberships*: which segments are in the row, which of those are radios,
 * which one is the tab stop, and where the indicator thinks the selection is. None
 * of that is readable from the props — a `hidden` option is simply absent, a
 * separator was never a radio, and the pill is positioned by measurement — so the
 * stage reads all four answers off the DOM after the commit.
 */

export const STAGE_CLASS = "kit-docs-multi-toggle-stage";
/** Handed to `className`, which lands on the track — the radiogroup itself. */
export const TRACK_CLASS = "kit-docs-track";

export const SELECTION_REPORT = "selection";
export const INDICATOR_REPORT = "indicator";
export const LABELS_REPORT = "labels";
export const GROUP_REPORT = "group";

/** The one vocabulary every shape shares, so `value` is always a real option. */
export const VALUES = ["day", "week", "month", "quarter", "year"] as const;
export const DEFAULT_VALUE: string = "month";
export const HIDDEN_VALUE: string = "quarter";
export const DISABLED_VALUE: string = "month";

const SHORT_LABELS: Record<string, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
  quarter: "Quarter",
  year: "Year",
};

const LONG_LABELS: Record<string, string> = {
  day: "Everything since sunrise",
  week: "The last seven days",
  month: "The month we are standing in",
  quarter: "Three months at a time",
  year: "The whole calendar year",
};

/** Registry names, so the glyphs scale with `size` like everything else. */
const ICONS: Record<string, string> = {
  day: "Calendar",
  week: "Clock",
  month: "List",
  quarter: "Star",
  year: "ViewGrid",
};

/** Where the hairline sits when the row is split into two groups. */
export const SEPARATOR_AFTER: string = "month";

export const SHAPES = {
  plain: "plain",
  icons: "icons",
  split: "split",
  long: "long",
  permission: "permission",
} as const;

export const SHAPE_LABELS: Record<string, string> = {
  [SHAPES.plain]: "Five plain labels",
  [SHAPES.icons]: "A glyph on every segment",
  [SHAPES.split]: "Two groups, one hairline",
  [SHAPES.long]: "Labels too long for the row",
  [SHAPES.permission]: "Allow / Deny / Ask, each toned",
};

export const DEFAULT_SHAPE: string = SHAPES.plain;

/**
 * The permission row: one vocabulary where each segment *means* something, so
 * per-option `tone` has a job. Green yes, red no, amber "decide later" — each
 * segment keeps its dot, and the chosen one lends its tone to the pill, the
 * active ink and the focus ring while the track stays on the group's tone.
 */
export const PERMISSION_VALUES = ["allow", "deny", "ask"] as const;
export const PERMISSION_LABELS: Record<string, string> = {
  allow: "Allow",
  deny: "Deny",
  ask: "Ask",
};
export const PERMISSION_TONES: Record<string, TrueColor> = {
  allow: "green",
  deny: "red",
  ask: "amber",
};
/** Registry names, so the glyphs scale with `size` like everything else. */
const PERMISSION_ICONS: Record<string, string> = {
  allow: "Check",
  deny: "Blocked",
  ask: "Help",
};
export const DEFAULT_PERMISSION: string = "ask";

// ── Readers ─────────────────────────────────────────────────────────────────

const text = (state: PlaygroundState, id: string): string =>
  String(state[id] ?? "");

const hue = <T,>(state: PlaygroundState, id: string): T | undefined => {
  const raw = text(state, id);
  return raw === "" ? undefined : (raw as T);
};

const whole = (state: PlaygroundState, id: string): number => {
  const raw = Number(state[id] ?? 0);
  return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
};

export const shapeOf = (state: PlaygroundState): string =>
  String(state.shape ?? DEFAULT_SHAPE);

export const isPermissionShape = (state: PlaygroundState): boolean =>
  shapeOf(state) === SHAPES.permission;

export const valueOf = (state: PlaygroundState): string =>
  isPermissionShape(state)
    ? String(state.permissionValue ?? DEFAULT_PERMISSION)
    : String(state.value ?? DEFAULT_VALUE);

export const hidesOne = (state: PlaygroundState): boolean =>
  state.hideQuarter === true;
export const disablesOne = (state: PlaygroundState): boolean =>
  state.disableMonth === true;

export const backgroundOf = (state: PlaygroundState): boolean =>
  state.background !== false;
export const variantOf = (state: PlaygroundState): MultiToggleVariant =>
  (text(state, "variant") || "subtle") as MultiToggleVariant;
export const indicatorOf = (state: PlaygroundState): MultiToggleIndicator =>
  (text(state, "indicator") || "solid") as MultiToggleIndicator;
export const roundedOf = (state: PlaygroundState): MultiToggleShape =>
  (text(state, "rounded") || "lg") as MultiToggleShape;
export const toneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "tone");
export const accentToneOf = (state: PlaygroundState): TrueColor | undefined =>
  hue<TrueColor>(state, "accentTone");

/** The segments the per-item tone picker offers: the shared day vocabulary. */
export const TONE_PICKER_ROWS = VALUES.map((value) => ({
  value,
  label: SHORT_LABELS[value],
}));

/**
 * The queued tones: `optionTones` holds one JSON map of segment value → tone,
 * so a single state key owns every dot and Reset clears them all at once.
 * Parsing is defensive — a malformed value is data, never a crash.
 */
export const optionTonesOf = (
  state: PlaygroundState,
): Record<string, TrueColor> => {
  const raw = state.optionTones;
  if (typeof raw !== "string" || raw === "") return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const tones: Record<string, TrueColor> = {};
    for (const [value, tone] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof tone === "string" && tone !== "") tones[value] = tone as TrueColor;
    }
    return tones;
  } catch {
    return {};
  }
};

/** The shared encoder: sorted keys, so one map is one deterministic string. */
const encodeToneMap = (map: Record<string, unknown>): string => {
  const keys = Object.keys(map).sort();
  return keys.length === 0
    ? ""
    : JSON.stringify(Object.fromEntries(keys.map((key) => [key, map[key]])));
};

/**
 * Write one segment's tone — or hand it back, which is what removes its dot.
 * The map prints sorted and collapses to `""` when empty, so the field reads
 * untouched exactly when no segment queues anything. Clearing the tone also
 * clears the segment's dot suppression: the row is back to having nothing to
 * say, and a stale `showToneDot` must not wait to resurface under a new hue.
 */
export const setOptionTone = (
  state: PlaygroundState,
  set: (id: string, value: PlaygroundValue) => void,
  value: string,
  tone: TrueColor | undefined,
): void => {
  const next = { ...optionTonesOf(state) };
  if (tone === undefined) {
    delete next[value];
    const dots = { ...optionToneDotsOf(state) };
    if (value in dots) {
      delete dots[value];
      set("optionToneDots", encodeToneMap(dots));
    }
  } else {
    next[value] = tone;
  }
  set("optionTones", encodeToneMap(next));
};

/**
 * Segments whose permanent dot the caller has switched off — `showToneDot:
 * false` in the printed object, the tone itself still spent on selection.
 */
export const optionToneDotsOf = (
  state: PlaygroundState,
): Record<string, true> => {
  const raw = state.optionToneDots;
  if (typeof raw !== "string" || raw === "") return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const dots: Record<string, true> = {};
    for (const [value, off] of Object.entries(parsed as Record<string, unknown>)) {
      if (off === true) dots[value] = true;
    }
    return dots;
  } catch {
    return {};
  }
};

export const setOptionToneDot = (
  state: PlaygroundState,
  set: (id: string, value: PlaygroundValue) => void,
  value: string,
  show: boolean,
): void => {
  const next = { ...optionToneDotsOf(state) };
  if (show) {
    delete next[value];
  } else {
    next[value] = true;
  }
  set("optionToneDots", encodeToneMap(next));
};

export const sizeOf = (state: PlaygroundState): ControlSize =>
  (text(state, "size") || "md") as ControlSize;
export const fullWidthOf = (state: PlaygroundState): boolean =>
  state.fullWidth === true;
export const truncateOf = (state: PlaygroundState): boolean =>
  state.truncateOverflow !== false;
export const onlyActiveLabelOf = (state: PlaygroundState): boolean =>
  state.showOnlyActiveLabel === true;
export const adaptiveWidthOf = (state: PlaygroundState): boolean =>
  state.adaptiveWidth === true;
export const widthStrategyOf = (state: PlaygroundState): string =>
  String(state.activeWidthStrategy || "auto");
export const optionMaxWidthOf = (state: PlaygroundState): number =>
  whole(state, "optionMaxWidth");
export const gapOf = (state: PlaygroundState): number => whole(state, "gap");
export const separatorPaddingOf = (state: PlaygroundState): number =>
  whole(state, "separatorPadding");
export const springOf = (state: PlaygroundState): string =>
  String(state.spring || "bouncy");
export const springDurationOf = (state: PlaygroundState): number =>
  whole(state, "springDuration");

export const disabledOf = (state: PlaygroundState): boolean =>
  state.disabled === true;
export const ariaLabelOf = (state: PlaygroundState): string =>
  text(state, "ariaLabel");
export const classOf = (state: PlaygroundState): string => text(state, "className");

/** Whether the row has a hairline in it at all. */
export const hasSeparator = (state: PlaygroundState): boolean =>
  shapeOf(state) === SHAPES.split;

/**
 * The options array the stage hands over. One vocabulary for every shape, so the
 * `value` control can never name an option that is not in the row — except through
 * `hidden`, which is exactly the case the component is interesting about.
 */
export const optionsOf = (state: PlaygroundState): MultiToggleOption[] => {
  const shape = shapeOf(state);
  if (shape === SHAPES.permission) {
    // Three answers, each permanently queued by its tone — the dot is never
    // contingent on selection, only the pill's colour is.
    return PERMISSION_VALUES.map((value) => ({
      value,
      label: PERMISSION_LABELS[value],
      icon: PERMISSION_ICONS[value],
      tone: PERMISSION_TONES[value],
    }));
  }
  const list: MultiToggleOption[] = [];
  const queued = optionTonesOf(state);
  const dotsOff = optionToneDotsOf(state);
  for (const value of VALUES) {
    const label =
      shape === SHAPES.long ? LONG_LABELS[value] : SHORT_LABELS[value];
    const option: MultiToggleOption = { value, label };
    if (shape === SHAPES.icons) option.icon = ICONS[value];
    if (value === DISABLED_VALUE && disablesOne(state)) option.disabled = true;
    if (value === HIDDEN_VALUE && hidesOne(state)) option.hidden = true;
    // The tone the picker handed this segment: a permanent dot that queues
    // what it does, and — while it is the checked one — the hue the pill, the
    // active ink and the focus ring wear. `showToneDot: false` keeps the
    // spending and drops the queueing; it is only ever meaningful on a toned
    // segment, so a stale dot-off on an untoned one stays unprinted.
    if (queued[value]) {
      option.tone = queued[value];
      if (dotsOff[value]) option.showToneDot = false;
    }
    list.push(option);
    if (hasSeparator(state) && value === SEPARATOR_AFTER) {
      list.push({ type: "separator" });
    }
  }
  return list;
};

/** The values the arrow keys can actually reach. */
export const reachableValues = (state: PlaygroundState): string[] =>
  (isPermissionShape(state) ? [...PERMISSION_VALUES] : [...VALUES]).filter(
    (value) =>
      !(value === HIDDEN_VALUE && hidesOne(state)) &&
      !(value === DISABLED_VALUE && disablesOne(state)) &&
      !disabledOf(state),
  );

// ── The sentences the stage writes ──────────────────────────────────────────

const quote = (value: string): string => `“${value}”`;

const labelFor = (state: PlaygroundState, value: string): string =>
  (isPermissionShape(state) ? PERMISSION_LABELS[value] : SHORT_LABELS[value]) ??
  value;

const selectionSentence = (state: PlaygroundState): string => {
  const permission = isPermissionShape(state);
  const hidden = !permission && hidesOne(state)
    ? `, with ${quote(SHORT_LABELS[HIDDEN_VALUE])} out of the row entirely`
    : "";
  const disabled = !permission && disablesOne(state)
    ? ` and ${quote(SHORT_LABELS[DISABLED_VALUE])} dimmed in place`
    : "";
  const locked = disabledOf(state) ? ", and the whole group is disabled" : "";
  return `the row is holding ${quote(
    labelFor(state, valueOf(state)),
  )}${hidden}${disabled}${locked}`;
};

/**
 * The one sentence the permission row exists to teach: dots queue, the
 * selection spends. Written from the fixture because it is the fixture's
 * promise; the stage separately reads the worn tone off the pill's classes.
 */
const permissionSentence = (state: PlaygroundState): string => {
  if (!isPermissionShape(state)) return "";
  const queue = PERMISSION_VALUES.map(
    (value) =>
      `${quote(PERMISSION_LABELS[value])} queues ${PERMISSION_TONES[value]}`,
  ).join(", ");
  const chosen = labelFor(state, valueOf(state));
  const worn = PERMISSION_TONES[valueOf(state)] ?? "the group’s";
  return `each segment queues what it does — ${queue} — and while ${quote(
    chosen,
  )} is checked the pill, its label and the focus ring all wear ${worn}, while the track stays on the group’s`;
};

/**
 * The day-row counterpart of `permissionSentence`: the tone picker lets the
 * caller queue a meaning on *any* segment, so the caption names the queue and
 * what the selection spends. The permission row says the same thing from its
 * fixed fixture vocabulary, and never reaches here.
 */
const queueSentence = (state: PlaygroundState): string => {
  if (isPermissionShape(state)) return "";
  const tones = optionTonesOf(state);
  const dotsOff = optionToneDotsOf(state);
  const queued = VALUES.filter((value) => tones[value]);
  if (queued.length === 0) return "";
  const queue = queued
    .map(
      (value) =>
        `${quote(SHORT_LABELS[value])} queues ${tones[value]}${
          dotsOff[value] ? " with its dot hidden" : ""
        }`,
    )
    .join(", ");
  const chosen = valueOf(state);
  const worn = tones[chosen];
  // Nothing is claimed about the pill when the checked segment is an untoned
  // one, or a toned one hidden away — the stage reads those answers off the
  // DOM, and only the stage may state them.
  const spent =
    worn && !(chosen === HIDDEN_VALUE && hidesOne(state))
      ? `, and while ${quote(
          SHORT_LABELS[chosen],
        )} is checked the pill, its label and the focus ring all wear ${worn}, while the track stays on the group’s`
      : "";
  return `segments queue meaning of their own — ${queue}${spent}`;
};

const trackSentence = (state: PlaygroundState): string => {
  const surface = backgroundOf(state)
    ? `the track wears the ${variantOf(state)} surface`
    : "there is no track — `background` is off, so the segments float on the page";
  const tone = toneOf(state) ?? "blue";
  const accent = accentToneOf(state);
  const accentClause = accent
    ? ` while the active label wears ${accent}`
    : "";
  const corner =
    roundedOf(state) === "none"
      ? "with square corners"
      : `at ${roundedOf(state)} corners`;
  const separator = hasSeparator(state)
    ? ", and a hairline between the two groups that is not a radio"
    : "";
  return `${surface} in the ${tone} tone${accentClause}, ${corner}, with the ${indicatorOf(
    state,
  )} indicator under the chosen one${separator}`;
};

const labelsSentence = (state: PlaygroundState): string => {
  const parts = [`the ${sizeOf(state)} scale`];
  if (onlyActiveLabelOf(state)) {
    parts.push("only the active segment showing its label");
  } else if (shapeOf(state) === SHAPES.icons) {
    parts.push("every segment carrying glyph and label together");
  }
  if (fullWidthOf(state)) {
    parts.push("segments sharing the width evenly");
  } else if (truncateOf(state)) {
    parts.push("labels free to grow and ellipsised if the row runs out of room");
  } else {
    parts.push("labels kept on one line however wide they get");
  }
  const gap = gapOf(state);
  parts.push(gap ? `${gap}px of gap between segments` : "the size’s own gap");
  const spring = springDurationOf(state) || null;
  parts.push(
    spring
      ? `the ${springOf(state)} spring overridden to ${spring}ms`
      : `the ${springOf(state)} spring deciding how the indicator travels`,
  );
  return parts.join(", ");
};

const wordsSentence = (state: PlaygroundState): string => {
  const label = ariaLabelOf(state);
  const own = classOf(state);
  const nameClause = label
    ? `the group is named ${quote(label)} for a reader`
    : "the group carries no accessible name of its own";
  const classClause = own
    ? `, and the caller’s ${quote(own.split(/\s+/)[0])} lands on the track`
    : "";
  return `${nameClause}${classClause}`;
};

export const multiToggleCaption = (state: PlaygroundState): string =>
  [
    selectionSentence(state),
    trackSentence(state),
    labelsSentence(state),
    permissionSentence(state),
    queueSentence(state),
    wordsSentence(state),
  ]
    .filter(Boolean)
    .join(". ");
