import type {
  PlaygroundOption,
  PlaygroundState,
} from "../../shared/playground/schema";
import {
  browseSettingsOf,
  filesOf,
  isLocked,
  isMultiple,
  isRejectedCopy,
  labelsOf,
  maxSizeOf,
  acceptOf,
} from "./fileUploadFixture";

/**
 * What the File Upload stage shows and says about itself.
 *
 * The caption is the reader’s sentence, not the source’s: it names the layout, the
 * wear, the list the card opens with and the lock, and cites nothing — citations
 * belong to the tables and the prose.
 */

export const STAGE_CLASS = "kit-docs-file-upload-stage";
export const READOUT_FILES = "files";
export const READOUT_REJECTIONS = "rejections";

/** What the error box says when the reader just wants to see the shape of one. */
export const DEFAULT_ERROR =
  "The scanned copy is unreadable. Please choose another file.";

/** What the copy box offers as a placeholder, so an empty field means English. */
export const COPY_PLACEHOLDER = "Leave blank for the kit’s English";

export const SIZE_OPTIONS: PlaygroundOption[] = [
  { value: "xs", label: "Xs" },
  { value: "sm", label: "Sm" },
  { value: "md", label: "Md" },
  { value: "lg", label: "Lg" },
  { value: "xl", label: "Xl" },
];

export const VARIANT_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "Leave it to the uploader — outlined" },
  { value: "none", label: "None" },
  { value: "elevated", label: "Elevated" },
  { value: "outlined", label: "Outlined" },
  { value: "subtle", label: "Subtle" },
  { value: "tonal", label: "Tonal" },
  { value: "default", label: "Default" },
  { value: "glass", label: "Glass" },
  { value: "simple", label: "Simple" },
  { value: "liquid-glass", label: "Liquid glass" },
];

export const PADDING_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "Leave it to the uploader — sm" },
  { value: "none", label: "None" },
  { value: "xs", label: "Xs" },
  { value: "sm", label: "Sm" },
  { value: "md", label: "Md" },
  { value: "lg", label: "Lg" },
  { value: "xl", label: "Xl" },
];

export const CORNER_OPTIONS: PlaygroundOption[] = [
  { value: "", label: "Leave it to the uploader — rounded-md" },
  { value: "none", label: "Square" },
  { value: "rounded", label: "Rounded" },
  { value: "rounded-sm", label: "Soft" },
  { value: "rounded-md", label: "Medium" },
  { value: "rounded-lg", label: "Large" },
  { value: "rounded-xl", label: "Extra large" },
];

/** The reader’s word for the wear, so “outlined with no hue of its own” reads. */
const wearWord = (variant: unknown): string => {
  const value = typeof variant === "string" ? variant.trim() : "";
  if (!value) return "outlined";
  return value === "liquid-glass" ? "liquid glass" : value;
};

const sizeWord = (size: unknown): string => {
  const value = typeof size === "string" ? size.trim() : "";
  return value ? value : "md";
};

/** One sentence per fact the reader can see, in the order the eye meets them. */
export const stageCaption = (state: PlaygroundState): string => {
  const files = filesOf(state);
  const browse = browseSettingsOf(state);
  const labels = labelsOf(state);
  const parts: string[] = [];

  parts.push(
    state.embedded === true
      ? "sits inside a surface the app already drew, with no Panel of its own"
      : `wears the ${wearWord(state.variant)} drawing${
          typeof state.tone === "string" && state.tone.trim() && state.tone !== "none"
            ? `, tinted ${state.tone}`
            : " with no hue of its own"
        }`,
  );
  parts.push(
    state.compact === true
      ? "keeps the prompt, the glyph and the action in one row"
      : "stacks the prompt, the glyph and the action in a column",
  );
  parts.push(
    `draws its drop zone at the ${sizeWord(state.size)} rung${
      typeof state.corner === "string" && state.corner.trim()
        ? `, corners pinned to ${state.corner}`
        : ", corners left to the uploader"
    }${
      typeof state.padding === "string" && state.padding.trim()
        ? ` and padding pinned to ${state.padding}`
        : ""
    }`,
  );
  parts.push(
    files.length === 0
      ? "opens with nothing picked, so the empty caption is showing"
      : `opens with ${files.length === 1 ? "one attachment" : `${files.length} attachments`}: ${files
          .map((file) => `${file.name}, ${Math.ceil(file.size / 1024)} KB`)
          .join("; ")}`,
  );
  parts.push(
    isMultiple(state)
      ? `accepts a batch, up to ${Math.max(0, Math.floor(Number(state.maxFiles ?? 20)))} files`
      : "accepts one file at a time, replacing what is there",
  );
  const ceiling = maxSizeOf(state);
  const accept = acceptOf(state);
  parts.push(
    `with ${ceiling ? `a ${Math.floor(ceiling / 1024)} KB ceiling per file` : "no size ceiling"}` +
      (accept ? ` and only ${accept} getting through` : " and any type getting through"),
  );
  if (state.preview === false) {
    parts.push("leaves previews off, so every row carries the file glyph");
  } else if (files.length > 0) {
    parts.push("draws an image preview where it can");
  }
  if (browse) {
    const named = [
      browse.variant ? `${browse.variant} button` : null,
      browse.color ? `in ${browse.color}` : null,
      browse.weight ? `${browse.weight} of text` : null,
      browse.fullWidth ? "stretching the row" : null,
      browse.leadingIcon ? `led by the ${browse.leadingIcon} glyph` : null,
    ].filter(Boolean);
    parts.push(
      named.length
        ? `and the browse action is its own ${named.join(", ")}`
        : "and the browse action is its own thing",
    );
  }
  if (labels) {
    parts.push(
      `wears ${Object.keys(labels).length} of its seven strings in the app’s own words`,
    );
  }
  if (isRejectedCopy(state)) {
    parts.push("turns files away in the app’s own sentences");
  }
  if (state.raisedSurface === true) {
    parts.push("sits on a background of its own tint");
  }
  if (isLocked(state)) {
    parts.push(
      state.loading === true
        ? "is busy, says so, and takes nothing"
        : "is locked, and takes nothing — prompt, action and removes all disabled",
    );
  }
  return parts.join(", ") + ".";
};
