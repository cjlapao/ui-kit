import type { PlaygroundState } from "../../shared/playground/schema";
import {
  controlSizeOptions,
  panelCornerOptions,
  panelPaddingOptions,
  surfaceVariantOptions,
} from "../../shared/options";
import {
  describeIdentity,
  describeModes,
  flag,
  IMAGE_KINDS,
  isBare,
  isLocked,
  modesOf,
  passed,
  PRESET_EMOJIS,
} from "./identityPickerFixture";

/**
 * What the stage shows and says.
 *
 * The caption describes the card the reader is looking at in the reader’s own
 * words: prop names yes, because those are what the controls are labelled with,
 * but no line numbers and no file paths — those live in the tables and the prose
 * below the playground, where a citation belongs.
 */

export const STAGE_CLASS = "kit-docs-identity-picker-stage";

/** `[data-report=…]` on the stage’s own furniture, never on the specimen. */
export const READOUT_VALUE = "value";

export const DEFAULT_NAME = "Project Atlas";

/** The message the examples and the reader both reach for. */
export const DEFAULT_ERROR = "That identity is already taken. Choose another.";

const VARIANT_WORDS: Record<string, string> = {
  outlined: "outlined",
  soft: "soft",
  ghost: "ghost",
  glass: "glass",
};

/** The options lists, un-annotated so they satisfy `PlaygroundOption`. */
export const KIND_OPTIONS = [
  { label: "An emoji, as the card’s mark", value: "emoji" },
  { label: "An image the app already stores", value: "image" },
  { label: "Monogram initials", value: "monogram" },
  { label: "Nothing chosen yet", value: "none" },
];

export const EMOJI_OPTIONS = PRESET_EMOJIS.map((entry) => ({
  label: `${entry.emoji} ${entry.label}`,
  value: entry.emoji,
}));

export const IMAGE_OPTIONS = [
  { label: "A src the app saved", value: IMAGE_KINDS.stored },
  { label: "A src that cannot load", value: IMAGE_KINDS.broken },
];

/** `surfaceVariantOptions` carries every variant the panel can wear. */
export const VARIANT_OPTIONS = [
  ...surfaceVariantOptions.map((option) => ({
    label: String(option.label),
    value: String(option.value ?? option.label),
  })),
];

export const SIZE_OPTIONS = controlSizeOptions.map((option) => ({
  label: String(option.label),
  value: String(option.value ?? option.label),
}));

/** `iconSize` has an explicit rung back to following the card. */
export const ICON_SIZE_OPTIONS = [
  { label: "Same as the card", value: "" },
  ...SIZE_OPTIONS,
];

export const PADDING_OPTIONS = [
  { label: "Follow compact", value: "" },
  ...panelPaddingOptions.map((option) => ({
    label: String(option.label),
    value: String(option.value ?? option.label),
  })),
];

export const CORNER_OPTIONS = [
  { label: "Leave it to the card", value: "" },
  ...panelCornerOptions.map((option) => ({
    label: String(option.label),
    value: String(option.value ?? option.label),
  })),
];

/** The variants the card may be told about, for the caption’s first words. */
export const variantWord = (state: PlaygroundState): string => {
  const variant = String(state.variant ?? "outlined");
  return VARIANT_WORDS[variant] ?? variant;
};

/**
 * One sentence per decision the reader has made, in the order the card shows
 * them: what it offers, what it carries, what it wears, how it is behaving.
 */
export const stageCaption = (state: PlaygroundState): string => {
  const modes = modesOf(state);
  const size = String(state.size ?? "md");
  const iconSize = passed(state, "iconSize");
  const tone = String(state.tone ?? "none");

  const parts = [
    `A ${variantWord(state)} card ${
      tone === "none" ? "with no hue of its own" : `tinted ${tone}`
    }, built at ${size}${
      iconSize ? ` with its header avatar on the ${iconSize} rung of its own` : ""
    }.`,
    `It offers ${describeModes(modes)}.`,
    `Its identity is ${describeIdentity(state)}.`,
  ];

  if (isBare(state)) {
    parts.push(
      "Because that identity is an image and bareImagePreview is on, the avatar has shed the tone wash and the hairline around it — an emoji or a monogram would keep both.",
    );
  } else if (identityOfIsImage(state)) {
    parts.push(
      "The image sits on the tone wash inside the hairline; turn bareImagePreview on to see it sit as drawn.",
    );
  }

  if (passed(state, "inputTone") || passed(state, "inputFillTone")) {
    parts.push(
      "The fields inside the card answer their own accents, not the card’s.",
    );
  }

  const trackBits: string[] = [];
  const trackVariant = String(state.trackVariant ?? "subtle");
  if (trackVariant !== "subtle") trackBits.push(`wears a ${trackVariant} track`);
  const trackTone = passed(state, "trackTone");
  if (trackTone) trackBits.push(`takes its accent from ${trackTone} rather than the card’s`);
  if (state.trackBackground === false)
    trackBits.push("has no track at all — the segments sit on the card itself");
  if (trackBits.length > 0) {
    parts.push(`The segmented selector ${trackBits.join(", ")}.`);
  }

  if (isLocked(state)) {
    parts.push(
      flag(state, "disabled") && flag(state, "loading")
        ? "Both disabled and loading are on, so nothing inside answers and the card reports itself busy."
        : flag(state, "loading")
          ? "Loading is on, so every control inside is locked and the card reports itself busy."
          : "Disabled is on, so every control inside is locked.",
    );
  }

  if (passed(state, "error")) {
    parts.push("The card is also reporting an error below the controls.");
  }

  return parts.join(" ");
};

const identityOfIsImage = (state: PlaygroundState): boolean =>
  String(state.kind ?? "emoji") === "image";

/**
 * The readout that keeps the stage honest: what the card last handed back, in
 * the same shape the app would receive. `null` is a value, so it is printed as
 * one rather than treated as “nothing yet”.
 */
export const emittedText = (value: unknown): string =>
  value === undefined
    ? "nothing yet — the card is still showing the identity it was given"
    : value === null
      ? "null, which is what Reset hands back"
      : JSON.stringify(value);

/** Whether the reader has changed anything the card seeds itself from. */
export const resetKeyOf = (state: PlaygroundState): string =>
  [
    String(state.kind ?? "emoji"),
    String(state.emoji ?? "⚡"),
    String(state.monogram ?? "PA"),
    String(state.image ?? IMAGE_KINDS.stored),
    String(state.name ?? DEFAULT_NAME),
    modesOf(state).join("+"),
  ].join(":");

/** Whether the segmented mode selector is on show: more than one kind offered. */
export const offersSelector = (state: PlaygroundState): boolean =>
  modesOf(state).length > 1;
