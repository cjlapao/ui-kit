import type { IdentityEmoji, IdentityValue } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The things an `IdentityPicker` can be handed.
 *
 * The card is driven by one discriminated union — `{type:"emoji"}`,
 * `{type:"image"}`, `{type:"monogram"}` or `null` — so the playground needs
 * real members of that union, not strings it hopes to convert. Each one here is
 * a value a reader could type themselves, and the Code view prints the very
 * object this file produces.
 */

/**
 * A transparent mark drawn inline: no asset, no network. The transparency is
 * the point — it is what makes `bareImagePreview` visible, since the card's
 * tone wash shows through the artwork rather than behind a white square.
 */
export const LOGO_SRC =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><rect x='14' y='14' width='36' height='36' rx='9' fill='none' stroke='#0ea5e9' stroke-width='7'/></svg>",
  );

/** A `src` that cannot load, so the preview's own fallback is on show. */
export const BROKEN_SRC = "https://example.invalid/logo.png";

/**
 * Five entries copied out of the bundled 128-entry catalogue verbatim — label,
 * category, keywords and flags and all, so the tiles the controls offer are
 * really in the grid the card draws. Chosen so the reader can watch each rule the
 * filter has: three recommended marks, two that the Recommended filter visibly
 * hides, and one whose keyword — not its label — is what a search finds.
 */
export const PRESET_EMOJIS: IdentityEmoji[] = [
  {
    emoji: "⚡",
    label: "Lightning",
    category: "Symbols",
    keywords: ["fast", "energy"],
    recommended: true,
  },
  {
    emoji: "🚀",
    label: "Rocket",
    category: "Work & Tech",
    keywords: ["launch", "space"],
    recommended: true,
  },
  {
    emoji: "🎯",
    label: "Target",
    category: "Objects",
    keywords: ["goal", "focus"],
  },
  {
    emoji: "📁",
    label: "Folder",
    category: "Work & Tech",
    keywords: ["files", "project"],
  },
  {
    emoji: "🛰️",
    label: "Satellite",
    category: "Work & Tech",
    keywords: ["space", "signal"],
    recommended: true,
  },
];

/** The `emoji` control's value is the character itself, as the union holds it. */
export const PRESET_EMOJI_VALUES = PRESET_EMOJIS.map((entry) => entry.emoji);

export const labelOf = (emoji: string): string =>
  PRESET_EMOJIS.find((entry) => entry.emoji === emoji)?.label ?? emoji;

/** Which of the two image shapes the reader is drawing. */
export const IMAGE_KINDS = { stored: "stored", broken: "broken" } as const;

export type ImageKind = (typeof IMAGE_KINDS)[keyof typeof IMAGE_KINDS];

/** True while the card is showing the image member of the union. */
export const isImageKind = (state: PlaygroundState): boolean =>
  String(state.kind ?? "emoji") === "image";

/**
 * The `defaultValue` the specimen is mounted with — the object the Code view
 * prints. A monogram arrives already upper-cased because the field that made it
 * upper-cases what you type into it.
 */
export const identityOf = (state: PlaygroundState): IdentityValue => {
  const kind = String(state.kind ?? "emoji");
  if (kind === "none") return null;
  if (kind === "monogram") {
    return {
      type: "monogram",
      text: String(state.monogram ?? "PA").toLocaleUpperCase(),
    };
  }
  if (kind === "image") {
    return {
      type: "image",
      src:
        String(state.image ?? "stored") === IMAGE_KINDS.broken
          ? BROKEN_SRC
          : LOGO_SRC,
    };
  }
  return { type: "emoji", emoji: String(state.emoji ?? "⚡") };
};

/**
 * The identity as a reader would read it aloud in the stage readout: the shape
 * they typed, not the shape the component emitted.
 */
export const describeIdentity = (state: PlaygroundState): string => {
  const value = identityOf(state);
  if (value === null) return "nothing chosen yet";
  if (value.type === "emoji") {
    return `the emoji ${value.emoji} — ${labelOf(value.emoji)}`;
  }
  if (value.type === "monogram") return `the monogram “${value.text}”`;
  return String(state.image ?? "stored") === IMAGE_KINDS.broken
    ? "an image whose link cannot load"
    : "an image carried by its saved src";
};

/** The three kinds the card can offer, in the order the component lists them. */
export const MODE_ORDER = ["emoji", "image", "monogram"] as const;
export type Mode = (typeof MODE_ORDER)[number];

/**
 * `modes` travels as a comma-joined string because a playground value is a
 * string, a number or a boolean. The order is canonical whatever order the
 * boxes were ticked in, exactly as the component canonicalises what it is given.
 */
export const modesOf = (state: PlaygroundState): Mode[] => {
  const raw = String(state.modes ?? MODE_ORDER.join(","));
  const wanted = new Set(raw.split(",").map((entry) => entry.trim()));
  return MODE_ORDER.filter((mode) => wanted.has(mode));
};

export const modesValue = (modes: Mode[]): string => modes.join(",");

/** What the offer row should say about the current selection. */
export const describeModes = (modes: Mode[]): string => {
  if (modes.length === 0) return "no kind at all — only the preview and Reset remain";
  if (modes.length === 1) return `only ${modes[0]}, offered without a segmented selector`;
  if (modes.length === 2) return `${modes[0]} and ${modes[1]}`;
  return "all three kinds, so the segmented selector offers them side by side";
};

/** `iconSize`, `padding`, `corner`, `inputTone` … all use "" for “not passed”. */
export const passed = (state: PlaygroundState, id: string): string | undefined => {
  const raw = state[id];
  const text = typeof raw === "string" ? raw.trim() : "";
  return text === "" ? undefined : text;
};

export const flag = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

/**
 * Whether the header avatar is sitting bare: only ever while the value is an
 * image, which is the value's kind, not the segment the reader happens to be on.
 */
export const isBare = (state: PlaygroundState): boolean =>
  flag(state, "bareImagePreview") && identityOf(state)?.type === "image";

/** `disabled` and `loading` lock the same way, and the card says so to AT. */
export const isLocked = (state: PlaygroundState): boolean =>
  flag(state, "disabled") || flag(state, "loading");
